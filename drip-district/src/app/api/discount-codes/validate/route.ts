import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const subtotalPence = Number(body.subtotalPence);
    const deviceId = typeof body.deviceId === "string" && /^[a-zA-Z0-9-]{20,100}$/.test(body.deviceId) ? body.deviceId : null;
    if (!code || !Number.isInteger(subtotalPence) || subtotalPence < 0) return NextResponse.json({ error: "Enter a valid discount code." }, { status: 400 });
    const discount = await prisma.discountCode.findUnique({ where: { code } });
    if (!discount || !discount.active || (discount.expiresAt && discount.expiresAt <= new Date()) || (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) || subtotalPence < discount.minSpendPence) return NextResponse.json({ error: "That code is invalid, expired or doesn't meet its minimum spend." }, { status: 400 });
    if (discount.perCustomerLimit !== null) {
      if (!deviceId) return NextResponse.json({ error: "We could not verify this device. Refresh checkout and try again." }, { status: 400 });
      const deviceUses = await prisma.order.count({ where: { discountDeviceId: deviceId, discountCode: discount.code, status: { not: "CANCELLED" } } });
      if (deviceUses >= discount.perCustomerLimit) return NextResponse.json({ error: "This device has reached the maximum number of uses for this discount code." }, { status: 400 });
    }
    const amount = discount.amountOffPence ?? Math.round(subtotalPence * discount.percentOff / 100);
    return NextResponse.json({ code: discount.code, discountPence: Math.min(subtotalPence, amount), percentOff: discount.percentOff, amountOffPence: discount.amountOffPence });
  } catch { return NextResponse.json({ error: "Unable to validate discount code." }, { status: 500 }); }
}
