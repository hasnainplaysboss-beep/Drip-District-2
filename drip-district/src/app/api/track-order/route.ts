import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const orderNumber = (typeof body.orderNumber === "string" ? body.orderNumber : "").trim().toUpperCase();
  const email = (typeof body.email === "string" ? body.email : "").trim().toLowerCase();
  if (!orderNumber || !email || orderNumber.length > 40 || email.length > 254) return NextResponse.json({ error: "Enter your order number and checkout email." }, { status: 400 });
  const order = await prisma.order.findFirst({
    where: { orderNumber, email },
    select: { orderNumber: true, status: true, createdAt: true, trackingNumber: true, trackingCarrier: true, items: { select: { productTitle: true, variantLabel: true, quantity: true } } },
  });
  if (!order) return NextResponse.json({ error: "We couldn't find an order matching those details." }, { status: 404 });
  return NextResponse.json(order);
}
