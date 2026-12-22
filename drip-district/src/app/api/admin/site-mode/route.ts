import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const seasonalThemes = new Set([
  "none", "christmas", "eid-fitr", "eid-adha", "ramadan", "diwali",
  "halloween", "valentines", "easter", "new-year", "bonfire", "summer",
  "holi", "lunar-new-year", "black-friday",
]);

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (Object.prototype.hasOwnProperty.call(body, "storeNotice")) {
      const message = typeof body.storeNotice.message === "string" ? body.storeNotice.message.trim() : "";
      const enabled = body.storeNotice.enabled === true;
      if (message.length > 600) return NextResponse.json({ error: "Notices must be 600 characters or fewer." }, { status: 400 });
      await prisma.siteSetting.upsert({ where: { key: "storeNoticeMessage" }, create: { key: "storeNoticeMessage", value: message }, update: { value: message } });
      await prisma.siteSetting.upsert({ where: { key: "storeNoticeEnabled" }, create: { key: "storeNoticeEnabled", value: String(enabled) }, update: { value: String(enabled) } });
      return NextResponse.json({ success: true, message, enabled });
    }

    if (typeof body.seasonalTheme === "string") {
      if (!seasonalThemes.has(body.seasonalTheme)) {
        return NextResponse.json({ error: "That seasonal theme is not supported." }, { status: 400 });
      }
      await prisma.siteSetting.upsert({
        where: { key: "storeSeasonalTheme" },
        create: { key: "storeSeasonalTheme", value: body.seasonalTheme },
        update: { value: body.seasonalTheme },
      });
      return NextResponse.json({ success: true, seasonalTheme: body.seasonalTheme });
    }

    if (Object.prototype.hasOwnProperty.call(body, "releaseAt")) {
      if (body.releaseAt === null || body.releaseAt === "") {
        await prisma.siteSetting.deleteMany({ where: { key: "storeReleaseAt" } });
        return NextResponse.json({ success: true, releaseAt: null });
      }
      if (typeof body.releaseAt !== "string" || !Number.isFinite(Date.parse(body.releaseAt))) {
        return NextResponse.json({ error: "Enter a valid release date and time." }, { status: 400 });
      }
      const releaseAt = new Date(body.releaseAt).toISOString();
      await prisma.siteSetting.upsert({
        where: { key: "storeReleaseAt" },
        create: { key: "storeReleaseAt", value: releaseAt },
        update: { value: releaseAt },
      });
      return NextResponse.json({ success: true, releaseAt });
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
