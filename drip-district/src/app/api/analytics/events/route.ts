import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const allowed = new Set(["PRODUCT_VIEW", "ADD_TO_CART", "CHECKOUT_STARTED"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const type = String(body.type || "");
    const visitorId = String(body.visitorId || "");
    const productId = typeof body.productId === "string" ? body.productId : null;
    if (!allowed.has(type) || visitorId.length < 8 || visitorId.length > 100) return NextResponse.json({ error: "Invalid analytics event." }, { status: 400 });
    await prisma.analyticsEvent.create({ data: { type, visitorId, productId } });
    return NextResponse.json({ success: true });
  } catch { return NextResponse.json({ error: "Unable to record event." }, { status: 500 }); }
}
