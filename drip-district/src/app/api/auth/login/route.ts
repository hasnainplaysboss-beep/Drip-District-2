import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { randomInt, createHmac } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const OTP_COOKIE = "dd_login_otp";
const OTP_LIFETIME_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

function hashOtp(code: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be configured.");
  return createHmac("sha256", secret).update(code).digest("hex");
}

function safeRedirect(value: string) {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/account";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const redirectTo = safeRedirect(String(formData.get("redirect") ?? "/account"));

    if (!email || !password) {
      return NextResponse.redirect(new URL("/login?error=missing", request.url), 303);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.banned || user.role !== "CUSTOMER" || !user.passwordHash) {
      return NextResponse.redirect(new URL("/login?error=invalid", request.url), 303);
    }

    const passwordMatches = await compare(password, user.passwordHash);
    if (!passwordMatches) {
      return NextResponse.redirect(new URL("/login?error=invalid", request.url), 303);
    }

    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.CONTACT_FROM_EMAIL;
    if (!apiKey || !from) {
      return NextResponse.redirect(new URL("/login?error=otp-config", request.url), 303);
    }

    const now = new Date();
    const recentOtp = await prisma.customerLoginOtp.findFirst({
      where: { userId: user.id, createdAt: { gt: new Date(now.getTime() - RESEND_COOLDOWN_MS) } },
      orderBy: { createdAt: "desc" },
    });
    if (recentOtp) {
      return NextResponse.redirect(new URL("/login?error=otp-wait", request.url), 303);
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const challenge = await prisma.customerLoginOtp.create({
      data: {
        userId: user.id,
        email: user.email,
        codeHash: hashOtp(code),
        redirectTo,
        expiresAt: new Date(now.getTime() + OTP_LIFETIME_MS),
      },
    });

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `Drip Plugz <${from}>`,
        to: [user.email],
        subject: "Your Drip Plugz sign-in code",
        text: `Your Drip Plugz verification code is: ${code}\n\nThis code expires in 10 minutes and can only be used once. If you did not try to sign in, you can ignore this email.`,
      }),
    });

    if (!response.ok) {
      console.error("Login OTP email error:", await response.text());
      await prisma.customerLoginOtp.delete({ where: { id: challenge.id } });
      return NextResponse.redirect(new URL("/login?error=otp-send", request.url), 303);
    }

    const cookieStore = await cookies();
    cookieStore.set(OTP_COOKIE, challenge.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/api/auth",
      maxAge: OTP_LIFETIME_MS / 1000,
    });

    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("step", "otp");
    return NextResponse.redirect(loginUrl, 303);
  } catch (error) {
    console.error("Customer login error:", error);
    return NextResponse.redirect(new URL("/login?error=server", request.url), 303);
  }
}
