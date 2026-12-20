import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (body.consented !== true) return NextResponse.json({ error: "Basket reminder consent is required." }, { status: 403 });
    const items = Array.isArray(body.items) ? body.items : [];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !items.length || items.length > 40) return NextResponse.json({ error: "Valid email and basket items are required." }, { status: 400 });
    const cleanItems = items.map((item: { variantId?: unknown; quantity?: unknown }) => ({ variantId: String(item.variantId || ""), quantity: Number(item.quantity) }));
    if (cleanItems.some((item: { variantId: string; quantity: number }) => !item.variantId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20)) return NextResponse.json({ error: "Basket details are invalid." }, { status: 400 });
    const token = randomBytes(24).toString("hex");
    const saved = await prisma.cartRecovery.upsert({ where: { email }, create: { email, token, items: cleanItems }, update: { token, items: cleanItems, recoveredAt: null, sentAt: null }, select: { token: true } });
    return NextResponse.json({ success: true, token: saved.token });
  } catch { return NextResponse.json({ error: "Unable to save basket for recovery." }, { status: 500 }); }
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";
  if (!token || token.length > 100) return NextResponse.json({ error: "Recovery link is invalid." }, { status: 400 });
  const recovery = await prisma.cartRecovery.findUnique({ where: { token } });
  if (!recovery || recovery.recoveredAt || Date.now() - recovery.updatedAt.getTime() > 30 * 24 * 60 * 60 * 1000) return NextResponse.json({ error: "This basket recovery link has expired." }, { status: 404 });
  const saved = Array.isArray(recovery.items) ? recovery.items as { variantId: string; quantity: number }[] : [];
  const variants = await prisma.productVariant.findMany({ where: { id: { in: saved.map((item) => item.variantId) }, active: true }, include: { product: true } });
  const items = saved.flatMap((item) => {
    const variant = variants.find((candidate) => candidate.id === item.variantId);
    if (!variant || !variant.product.active || variant.stock < item.quantity) return [];
    return [{ id: variant.id, title: variant.product.title, price: variant.pricePence, quantity: item.quantity, delivery: variant.deliveryRegion, colour: variant.colour || undefined, size: variant.size || undefined, image: variant.product.images[0] || undefined }];
  });
  if (!items.length) return NextResponse.json({ error: "The saved items are no longer available." }, { status: 404 });
  return NextResponse.json({ items });
}
