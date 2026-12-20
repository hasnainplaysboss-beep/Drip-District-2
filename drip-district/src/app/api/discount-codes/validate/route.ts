import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getCustomerSession } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customer = await getCustomerSession();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const subtotalPence = Number(body.subtotalPence);
    const email = customer?.email || (typeof body.email === "string" ? body.email.trim().toLowerCase() : "");
    const cookieHeader = request.headers.get("cookie") || "";
    const cookieMatch = cookieHeader.match(/(?:^|;\s*)dd_discount_device=([a-zA-Z0-9-]{20,100})(?:;|$)/);
    const deviceId = cookieMatch?.[1] || randomUUID();
    if (!code || !Number.isInteger(subtotalPence) || subtotalPence < 0) return NextResponse.json({ error: "Enter a valid discount code." }, { status: 400 });
    const discount = await prisma.discountCode.findUnique({ where: { code } });
    if (!discount || !discount.active || (discount.expiresAt && discount.expiresAt <= new Date()) || (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) || subtotalPence < discount.minSpendPence) return NextResponse.json({ error: "That code is invalid, expired or doesn't meet its minimum spend." }, { status: 400 });
    if (discount.perCustomerLimit !== null) {
      if (!deviceId) return NextResponse.json({ error: "We could not verify this device. Refresh checkout and try again." }, { status: 400 });
      const identifiers = [
        { discountDeviceId: deviceId },
        ...(email ? [{ email }] : []),
        ...(customer?.id ? [{ userId: customer.id }] : []),
      ];
      const priorUses = await prisma.order.count({
        where: { discountCode: discount.code, status: { not: "CANCELLED" }, OR: identifiers },
      });
      if (priorUses >= discount.perCustomerLimit) return NextResponse.json({ error: "This person has already used the maximum number of times for this discount code." }, { status: 400 });
    }
    const amount = discount.amountOffPence ?? Math.round(subtotalPence * discount.percentOff / 100);
    const response = NextResponse.json({ code: discount.code, discountPence: Math.min(subtotalPence, amount), percentOff: discount.percentOff, amountOffPence: discount.amountOffPence });
    if (!cookieMatch) response.cookies.set("dd_discount_device", deviceId, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
    return response;
  } catch { return NextResponse.json({ error: "Unable to validate discount code." }, { status: 500 }); }
}
