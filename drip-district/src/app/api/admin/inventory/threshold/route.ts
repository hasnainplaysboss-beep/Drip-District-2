import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  const body = await request.json();
  const threshold = Number(body.threshold);
  if (!Number.isInteger(threshold) || threshold < 0 || threshold > 100) return NextResponse.json({ error: "Threshold must be between 0 and 100." }, { status: 400 });
  await prisma.siteSetting.upsert({ where: { key: "lowStockThreshold" }, create: { key: "lowStockThreshold", value: String(threshold) }, update: { value: String(threshold) } });
  return NextResponse.json({ success: true, threshold });
}
