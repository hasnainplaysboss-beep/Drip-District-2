import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const allowedCategories = ["Mens Clothing", "Womens Clothing", "Electronics", "Mens Accessories", "Womens Accessories", "Mens Footwear", "Womens Footwear", "UK"];
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const category = typeof body.category === "string" ? body.category : "";
    const cleanStringList = (value: unknown): string[] => {
      if (!Array.isArray(value)) return [];
      const unique = new Set<string>();
      for (const item of value) {
        if (typeof item === "string" && item.trim()) unique.add(item.trim());
      }
      return Array.from(unique).slice(0, 30);
    };
    const sizes: string[] = cleanStringList(body.sizes);
    const colours: string[] = cleanStringList(body.colours);
    const price = Number(body.price);
    const stock = Number(body.stock);
    if (!title || !description || !allowedCategories.includes(category)) return NextResponse.json({ error: "Complete the product name, description and category first." }, { status: 400 });
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) return NextResponse.json({ error: "Enter a valid price and stock quantity for the draft variants." }, { status: 400 });
    let slug = slugify(title);
    if (!slug) return NextResponse.json({ error: "The product name cannot make a valid URL." }, { status: 400 });
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) slug = slug + "-" + Date.now().toString(36);
    const combinations = (sizes.length ? sizes : [""]).flatMap((size) => (colours.length ? colours : [""]).map((colour) => ({ size: size || null, colour: colour || null, deliveryRegion: "UK" as const, pricePence: Math.round(price * 100), stock })));
    const product = await prisma.product.create({
      data: {
        title, slug, category, description, colours, sizes, images: [], imageColours: [],
        featured: false, active: false,
        variants: { create: combinations },
      },
      include: { variants: true },
    });
    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error("[product-importer] draft save failed", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Could not save this draft. Please try again." }, { status: 500 });
  }
}
