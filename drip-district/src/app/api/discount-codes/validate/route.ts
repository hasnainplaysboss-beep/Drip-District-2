import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const subtotalPence = Number(body.subtotalPence);
    if (!code || !Number.isInteger(subtotalPence) || subtotalPence < 0) return NextResponse.json({ error: "Enter a valid discount code." }, { status: 400 });
    const discount = await prisma.discountCode.findUnique({ where: { code } });
    if (!discount || !discount.active || (discount.expiresAt && discount.expiresAt <= new Date()) || (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) || subtotalPence < discount.minSpendPence) return NextResponse.json({ error: "That code is invalid, expired or doesn't meet its minimum spend." }, { status: 400 });
    const amount = discount.amountOffPence ?? Math.round(subtotalPence * discount.percentOff / 100);
    return NextResponse.json({ code: discount.code, discountPence: Math.min(subtotalPence, amount), percentOff: discount.percentOff, amountOffPence: discount.amountOffPence });
  } catch { return NextResponse.json({ error: "Unable to validate discount code." }, { status: 500 }); }
}
