import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required." }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const imageColours = Array.isArray(body.imageColours)
      ? body.imageColours.map((value: unknown) => String(value ?? "").trim())
      : null;

    if (!imageColours) {
      return NextResponse.json({ error: "Photo colour links are required." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: { variants: { select: { colour: true } } },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    if (imageColours.length !== product.images.length) {
      return NextResponse.json(
        { error: "The photo list has changed. Refresh the page and try again." },
        { status: 409 }
      );
    }

    const existingColours = new Set(
      product.variants
        .map((variant) => variant.colour?.trim().toLowerCase())
        .filter((colour): colour is string => Boolean(colour))
    );

    if (imageColours.some((colour: string) => colour.length > 0 && !existingColours.has(colour.toLowerCase()))) {
      return NextResponse.json(
        { error: "Choose only colours that already have product variations." },
        { status: 400 }
      );
    }

    // Only photo metadata is updated here. Product variants are never written.
    const updated = await prisma.product.update({
      where: { id },
      data: { imageColours },
      select: { id: true, imageColours: true },
    });

    return NextResponse.json({ success: true, product: updated });
  } catch (error) {
    console.error("PHOTO COLOUR LINK SAVE ERROR:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not save photo colour links." },
      { status: 500 }
    );
  }
}