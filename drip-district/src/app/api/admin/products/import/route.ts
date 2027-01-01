import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedHosts = ["1688.com", "weidian.com", "taobao.com"];

function isAllowedHost(host: string) {
  return allowedHosts.some((domain) => host === domain || host.endsWith("." + domain));
}

function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function meta(html: string, key: string) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const nameMatch = tag.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i);
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (nameMatch?.[1].toLowerCase() === key.toLowerCase() && contentMatch) {
      return decodeHtml(contentMatch[1]);
    }
  }
  return "";
}

function collectJsonLd(value: unknown, output: Record<string, unknown>[]) {
  if (Array.isArray(value)) return value.forEach((item) => collectJsonLd(item, output));
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  if (record["@type"] === "Product" || (Array.isArray(record["@type"]) && record["@type"].includes("Product"))) output.push(record);
  if (record["@graph"]) collectJsonLd(record["@graph"], output);
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    const body = await request.json().catch(() => ({}));
    const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
    let parsed: URL;
    try { parsed = new URL(rawUrl); } catch { return NextResponse.json({ error: "Enter a valid supplier product URL." }, { status: 400 }); }
    if (parsed.protocol !== "https:" || !isAllowedHost(parsed.hostname.toLowerCase())) {
      return NextResponse.json({ error: "Only HTTPS product links from 1688, Weidian or Taobao are supported." }, { status: 400 });
    }

    const response = await fetch(parsed.toString(), {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; DripPlugzProductImporter/1.0)", "Accept-Language": "en-GB,en;q=0.9,zh-CN;q=0.8" },
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
      cache: "no-store",
    });
    if (response.status >= 300 && response.status < 400) {
      return NextResponse.json({ error: "The supplier redirected or requires a browser session. Try a shareable product link without a login wall." }, { status: 422 });
    }
    if (!response.ok) return NextResponse.json({ error: "The supplier site blocked the request (HTTP " + response.status + "). Try a public product link." }, { status: 422 });
    const html = (await response.text()).slice(0, 2_500_000);
    const jsonLdProducts: Record<string, unknown>[] = [];
    for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
      try { collectJsonLd(JSON.parse(match[1]), jsonLdProducts); } catch { /* ignore malformed supplier metadata */ }
    }
    const structured = jsonLdProducts[0] || {};
    const offer = (Array.isArray(structured.offers) ? structured.offers[0] : structured.offers) as Record<string, unknown> | undefined;
    const title = String(structured.name || meta(html, "og:title") || meta(html, "twitter:title") || "");
    const description = String(structured.description || meta(html, "og:description") || meta(html, "description") || "");
    const imagesRaw = structured.image;
    const images = [...new Set([
      ...(Array.isArray(imagesRaw) ? imagesRaw : imagesRaw ? [imagesRaw] : []),
      meta(html, "og:image"),
    ].map(String).filter((image) => image.startsWith("https://") && !image.toLowerCase().includes(".svg")))].slice(0, 20);
    const text = decodeHtml(html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").slice(0, 12000);

    let ai: { category?: string; sizes?: string[]; colours?: string[]; description?: string; title?: string } = {};
    if (process.env.GROQ_API_KEY && (title || description || text)) {
      try {
        const aiResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: "Bearer " + process.env.GROQ_API_KEY, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
            temperature: 0.1,
            max_tokens: 700,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: 'Extract only facts supported by the supplier page. Return JSON with title, concise English description, category (one of: Mens Clothing, Womens Clothing, Electronics, Mens Accessories, Womens Accessories, Mens Footwear, Womens Footwear, UK), sizes array, colours array. Do not invent sizes or colours; use empty arrays if unknown. Translate Chinese product text to natural English without adding claims.' },
              { role: "user", content: JSON.stringify({ title, description, pageText: text }) },
            ],
          }),
          signal: AbortSignal.timeout(12000),
          cache: "no-store",
        });
        if (aiResponse.ok) {
          const data = await aiResponse.json();
          const content = data.choices?.[0]?.message?.content;
          if (typeof content === "string") ai = JSON.parse(content);
        }
      } catch { /* return the page metadata if AI enrichment is unavailable */ }
    }
    const finalTitle = String(ai.title || title).trim();
    const allowedCategories = ["Mens Clothing", "Womens Clothing", "Electronics", "Mens Accessories", "Womens Accessories", "Mens Footwear", "Womens Footwear", "UK"];
    const aiCategory = String(ai.category || "Mens Clothing");
    const finalCategory = allowedCategories.includes(aiCategory) ? aiCategory : "Mens Clothing";
    if (!finalTitle) return NextResponse.json({ error: "No product title or readable product data was found. This supplier page may require a logged-in browser." }, { status: 422 });
    return NextResponse.json({
      product: {
        title: finalTitle,
        description: String(ai.description || description || text.slice(0, 700)).trim(),
        category: finalCategory,
        sizes: Array.isArray(ai.sizes) ? ai.sizes.filter((x): x is string => typeof x === "string").slice(0, 40) : [],
        colours: Array.isArray(ai.colours) ? ai.colours.filter((x): x is string => typeof x === "string").slice(0, 40) : [],
        images,
        sourceUrl: parsed.toString(),
        notes: [
          offer?.price ? "Supplier page price detected: " + String(offer.price) + " " + String(offer.priceCurrency || "") + ". This is reference information only; enter your own selling price." : "No structured supplier price was detected.",
          images.length ? "Photo URLs were found, but have not been copied or background-edited." : "No public product photos were detected.",
          "Check sizes and colours against the live supplier options before creating the listing.",
        ],
      },
    });
  } catch (error) {
    console.error("[product-importer] request failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "The supplier page could not be analysed. Try again or use the manual product form." }, { status: 500 });
  }
}
