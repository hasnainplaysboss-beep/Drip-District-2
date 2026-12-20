import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getCustomerSession();
  if (!user) return NextResponse.json({ error: "Please sign in to use your wishlist." }, { status: 401 });
  const productId = request.nextUrl.searchParams.get("productId");
  if (!productId) return NextResponse.json({ error: "A product ID is required." }, { status: 400 });
  const saved = await prisma.wishlistItem.findUnique({
    where: { userId_productId: { userId: user.id, productId } },
    select: { id: true },
  });
  return NextResponse.json({ saved: Boolean(saved) });
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCustomerSession();
    if (!user) return NextResponse.json({ error: "Please sign in to save products." }, { status: 401 });
    const body = await request.json();
    if (typeof body.productId !== "string" || !body.productId.trim()) {
      return NextResponse.json({ error: "A valid product is required." }, { status: 400 });
    }
    const product = await prisma.product.findFirst({
      where: { id: body.productId, active: true },
      select: { id: true },
    });
    if (!product) return NextResponse.json({ error: "This product is no longer available." }, { status: 404 });
    await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: user.id, productId: product.id } },
      create: { userId: user.id, productId: product.id },
      update: {},
    });
    return NextResponse.json({ success: true, saved: true });
  } catch {
    return NextResponse.json({ error: "Unable to save this product. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await getCustomerSession();
    if (!user) return NextResponse.json({ error: "Please sign in to manage your wishlist." }, { status: 401 });
    const body = await request.json();
    if (typeof body.productId !== "string" || !body.productId.trim()) {
      return NextResponse.json({ error: "A valid product is required." }, { status: 400 });
    }
    await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId: body.productId } });
    return NextResponse.json({ success: true, saved: false });
  } catch {
    return NextResponse.json({ error: "Unable to remove this product. Please try again." }, { status: 500 });
  }
}
