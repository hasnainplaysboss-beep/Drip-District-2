import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createPreviewAccessToken } from "@/lib/preview-access";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const password = typeof body.password === "string" ? body.password : "";
    if (!password || password.length > 200) {
      return NextResponse.json({ error: "Enter the preview password." }, { status: 400 });
    }

    const setting = await prisma.siteSetting.findUnique({
      where: { key: "storePreviewPasswordHash" },
      select: { value: true },
    });

    if (!setting?.value || !(await bcrypt.compare(password, setting.value))) {
      return NextResponse.json({ error: "That password is incorrect." }, { status: 401 });
    }

    const token = await createPreviewAccessToken();
    (await cookies()).set("dd_preview_access", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PREVIEW ACCESS ERROR:", error);
    return NextResponse.json({ error: "Could not unlock the preview. Please try again." }, { status: 500 });
  }
}
