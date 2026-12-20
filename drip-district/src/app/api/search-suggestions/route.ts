import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { active: true },
      select: { title: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    });

    return NextResponse.json(products.map((product) => product.title));
  } catch (error) {
    console.error("Search suggestions error:", error);
    return NextResponse.json([], { status: 200 });
  }
}
