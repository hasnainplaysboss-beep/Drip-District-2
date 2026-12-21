import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (typeof body.theme === "string") {
      const allowedThemes = ["default", "christmas", "halloween", "valentines", "easter", "summer"];
      if (!allowedThemes.includes(body.theme)) {
        return NextResponse.json({ error: "Choose a valid storefront theme." }, { status: 400 });
      }
      await prisma.siteSetting.upsert({
        where: { key: "storeTheme" },
        create: { key: "storeTheme", value: body.theme },
        update: { value: body.theme },
      });
      return NextResponse.json({ success: true, theme: body.theme });
    }

    if (body.clearPreviewPassword === true) {
      await prisma.siteSetting.deleteMany({ where: { key: "storePreviewPasswordHash" } });
      return NextResponse.json({ success: true, hasPreviewPassword: false });
    }

    if (typeof body.previewPassword === "string") {
      if (body.previewPassword.length < 8 || body.previewPassword.length > 200) {
        return NextResponse.json({ error: "Preview passwords must be between 8 and 200 characters." }, { status: 400 });
      }
      const hash = await bcrypt.hash(body.previewPassword, 12);
      await prisma.siteSetting.upsert({
        where: { key: "storePreviewPasswordHash" },
        create: { key: "storePreviewPasswordHash", value: hash },
        update: { value: hash },
      });
      return NextResponse.json({ success: true, hasPreviewPassword: true });
    }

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
    return NextResponse.json({ error: "Could not update the store settings. Please try again." }, { status: 500 });
  }
}
