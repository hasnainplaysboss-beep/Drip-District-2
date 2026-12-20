import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";

    if (query) {
      const products = await prisma.product.findMany({
        where: {
          active: true,
          title: { startsWith: query, mode: "insensitive" },
        },
        select: {
          id: true,
          title: true,
          slug: true,
          images: true,
          variants: {
            where: { active: true },
            select: { pricePence: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 7,
      });
      return NextResponse.json(products.map((product) => ({
        id: product.id,
        title: product.title,
        slug: product.slug,
        image: product.images[0] ?? null,
        pricePence: product.variants.length
          ? Math.min(...product.variants.map((variant) => variant.pricePence))
          : null,
      })));
    }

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
