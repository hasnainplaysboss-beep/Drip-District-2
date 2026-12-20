import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdmin } from "@/lib/auth";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  return NextResponse.json(await prisma.discountCode.findMany({ orderBy: { createdAt: "desc" } }));
}

export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    const discountType = body.discountType === "amount" ? "amount" : "percent";
    const percentOff = discountType === "percent" ? Number(body.percentOff) : 0;
    const amountOffPence = discountType === "amount" ? Math.round(Number(body.amountOff) * 100) : null;
    const usageLimit = body.usageLimit === "" || body.usageLimit == null ? null : Number(body.usageLimit);
    const perCustomerLimit = body.perCustomerLimit === "" || body.perCustomerLimit == null ? null : Number(body.perCustomerLimit);
    const minSpendPence = Math.round(Number(body.minSpend || 0) * 100);
    const expiresAt = body.expiresAt ? new Date(String(body.expiresAt) + "T23:59:59.999Z") : null;
    const validDiscount = discountType === "percent" ? Number.isInteger(percentOff) && percentOff >= 1 && percentOff <= 90 : Number.isInteger(amountOffPence) && amountOffPence !== null && amountOffPence > 0;
    if (!/^[A-Z0-9_-]{3,40}$/.test(code) || !validDiscount || (usageLimit !== null && (!Number.isInteger(usageLimit) || usageLimit < 1)) || (perCustomerLimit !== null && (!Number.isInteger(perCustomerLimit) || perCustomerLimit < 1)) || !Number.isFinite(minSpendPence) || minSpendPence < 0 || (expiresAt && Number.isNaN(expiresAt.getTime()))) {
      return NextResponse.json({ error: "Check the code, discount value, expiry, usage limit and minimum spend." }, { status: 400 });
    }
    const created = await prisma.discountCode.create({ data: { code, percentOff, amountOffPence, usageLimit, perCustomerLimit, minSpendPence, expiresAt } });
    return NextResponse.json(created);
  } catch (error) {
    console.error("Discount code creation failed:", error);
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That discount code already exists." }, { status: 409 });
    return NextResponse.json({ error: "Unable to create discount code." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    const body = await request.json();
    if (typeof body.id !== "string" || typeof body.active !== "boolean") return NextResponse.json({ error: "Invalid discount update." }, { status: 400 });
    return NextResponse.json(await prisma.discountCode.update({ where: { id: body.id }, data: { active: body.active } }));
  } catch { return NextResponse.json({ error: "Unable to update discount code." }, { status: 500 }); }
}


export async function DELETE(request: Request) {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    const body = await request.json();
    if (typeof body.id !== "string" || !body.id.trim()) {
      return NextResponse.json({ error: "A valid discount code ID is required." }, { status: 400 });
    }
    await prisma.discountCode.delete({ where: { id: body.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json({ error: "That discount code no longer exists." }, { status: 404 });
    }
    return NextResponse.json({ error: "Unable to delete discount code." }, { status: 500 });
  }
}
