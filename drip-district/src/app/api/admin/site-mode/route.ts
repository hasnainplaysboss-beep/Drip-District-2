import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (typeof body.comingSoon !== "boolean") {
      return NextResponse.json({ error: "A valid Coming Soon setting is required." }, { status: 400 });
    }
    await prisma.siteSetting.upsert({
      where: { key: "storeComingSoon" },
      create: { key: "storeComingSoon", value: String(body.comingSoon) },
      update: { value: String(body.comingSoon) },
    });
    return NextResponse.json({ success: true, comingSoon: body.comingSoon });
  } catch (error) {
    console.error("STORE MODE UPDATE ERROR:", error);
    return NextResponse.json({ error: "Could not update the store mode. Please try again." }, { status: 500 });
  }
}
