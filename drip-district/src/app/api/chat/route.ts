import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const requestLog = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 12;

function isRateLimited(key: string) {
  const now = Date.now();
  const recent = (requestLog.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    requestLog.set(key, recent);
    return true;
  }
  recent.push(now);
  requestLog.set(key, recent);
  return false;
}

export async function POST(req: Request) {
  if (!process.env.GROQ_API_KEY) {
    console.error("[chat] GROQ_API_KEY is missing in this deployment.");
    return NextResponse.json(
      { reply: "AI support is being set up. Please use our Contact page for help in the meantime." },
      { status: 503 }
    );
  }

  const forwardedFor = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientKey = forwardedFor || req.headers.get("x-real-ip") || "unknown";
  if (isRateLimited(clientKey)) {
    return NextResponse.json(
      { reply: "You've sent quite a few messages. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 1200) {
    return NextResponse.json(
      { reply: "Please enter a message under 1,200 characters." },
      { status: 400 }
    );
  }

  const history: ChatMessage[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (item: unknown): item is ChatMessage =>
            item !== null &&
            typeof item === "object" &&
            "role" in item &&
            "content" in item &&
            ((item as ChatMessage).role === "user" || (item as ChatMessage).role === "assistant") &&
            typeof (item as ChatMessage).content === "string"
        )
        .slice(-8)
        .map((item: ChatMessage) => ({ role: item.role, content: item.content.slice(0, 1200) }))
    : [];

  let products: Array<{
    title: string;
    slug: string;
    description: string;
    category: string;
    subcategory: string | null;
    variants: Array<{
      size: string | null;
      colour: string | null;
      deliveryRegion: string;
      pricePence: number;
      stock: number;
    }>;
  }> = [];

  try {
    products = await prisma.product.findMany({
      where: { active: true },
      take: 35,
      orderBy: { updatedAt: "desc" },
      select: {
        title: true,
        slug: true,
        description: true,
        category: true,
        subcategory: true,
        variants: {
          where: { active: true },
          select: {
            size: true,
            colour: true,
            deliveryRegion: true,
            pricePence: true,
            stock: true,
          },
        },
      },
    });
  } catch {
    // The assistant can still answer general store questions if the catalogue is temporarily unavailable.
  }

  const catalogueContext = products.length
    ? products
        .map((product) => {
          const variants = product.variants
            .map((variant) => {
              const options = [variant.size, variant.colour].filter(Boolean).join(" / ");
              return `${options || "Standard"}; region ${variant.deliveryRegion}; £${(variant.pricePence / 100).toFixed(2)}; stock ${variant.stock}`;
            })
            .join(" | ");
          return `- ${product.title} (/product/${product.slug}) [${product.category}${product.subcategory ? ` / ${product.subcategory}` : ""}]: ${product.description.slice(0, 450)}. Options: ${variants || "No active variants listed"}`;
        })
        .join("\n")
    : "The live product catalogue is temporarily unavailable. Do not guess products, prices, sizes or stock.";

  const systemPrompt = `You are Drip Plugz AI, the helpful shopping assistant for the UK online store Drip Plugz (dripplugz.co.uk). Speak naturally, clearly and concisely in friendly UK English. You are a real AI assistant, not a scripted FAQ.

Your job:
- Help shoppers discover products and compare options using the live catalogue below.
- Answer questions about sizing, colours, stock, delivery, returns, checkout, discounts and using the website.
- Ask one short follow-up question when it is needed to make a useful recommendation.
- Recommend relevant products with their exact product links when the catalogue supports it.
- Explain that sizes and colours vary by item and must be checked on that product page.
- For orders, direct customers to My Orders / Track Order or the Contact page. Never claim to access an order, payment, account or personal customer data.
- Never invent products, prices, stock, delivery dates, discount codes, policies or guarantees. If the supplied information does not answer something, say so and point to /contact.
- Never ask for passwords, full payment-card details or security codes.
- Do not claim you have placed, changed or cancelled an order.
- Keep answers focused and useful. Use short paragraphs or bullets where helpful.

Verified store information:
- Drip Plugz sells clothing, electronics and accessories.
- Standard UK delivery is £3.99 on baskets below £75; standard UK delivery is free on qualifying baskets of £75 or more; next-day delivery is £4.99 where available. Checkout shows the options available for the basket.
- Delivery estimates depend on item, stock location, destination and selected service. Do not promise a delivery date.
- Customers should contact support promptly for order changes or cancellations; changes cannot be guaranteed once fulfilment or dispatch has started.
- For most online purchases, UK consumers can notify the retailer within 14 days of receiving goods to cancel, then normally have a further 14 days to return them. Legal exceptions apply. Faulty or misdescribed goods have separate statutory protections.
- Discount codes are subject to expiry, minimum spend, eligible products and usage limits. Never invent or reveal a code.
- Useful links: /shop, /mens, /womens, /electronics, /faq, /delivery, /returns, /track-order, /contact, /account.

Live product catalogue (prices are GBP; stock is the variant stock shown):
${catalogueContext}

If a customer asks for a specific item not in this catalogue, suggest browsing /shop or contacting the team rather than making it up.`;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.4,
        max_tokens: 500,
        messages: [
          { role: "system", content: systemPrompt },
          ...history,
          { role: "user", content: message },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });

    if (!response.ok) {
      const providerError = (await response.text()).slice(0, 1000);
      console.error("[chat] Groq request failed", {
        status: response.status,
        error: providerError,
      });
      if (response.status === 429) {
        return NextResponse.json(
          { reply: "I'm getting a lot of questions right now. Please wait a moment and try again." },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { reply: "Sorry, AI support is temporarily unavailable. Please use our Contact page and our team will help." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content;
    if (typeof reply !== "string" || !reply.trim()) {
      throw new Error("The AI provider returned an empty response.");
    }

    return NextResponse.json({ reply: reply.trim() });
  } catch (error) {
    console.error("[chat] Groq request threw an error", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { reply: "Sorry, I couldn't connect just now. Please try again or use our Contact page." },
      { status: 502 }
    );
  }
}
