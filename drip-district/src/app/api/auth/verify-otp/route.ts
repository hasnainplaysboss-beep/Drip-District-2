import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createCustomerSession } from "@/lib/customer-auth";

const OTP_COOKIE = "dd_login_otp";

function clearOtpCookie(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  cookieStore.set(OTP_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}

function hashOtp(code: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be configured.");
  return createHmac("sha256", secret).update(code).digest("hex");
}

function safeRedirect(value: string) {
  return value.startsWith("/") && !value.startsWith("//") ? value : "/account";
}

function redirectToLogin(request: Request, error: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("step", "otp");
  url.searchParams.set("error", error);
  return NextResponse.redirect(url, 303);
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const challengeId = cookieStore.get(OTP_COOKIE)?.value;
  if (!challengeId) return redirectToLogin(request, "otp-expired");

  try {
    const formData = await request.formData();
    const code = String(formData.get("code") ?? "").trim();
    const challenge = await prisma.customerLoginOtp.findUnique({ where: { id: challengeId } });
    const now = new Date();

    if (!challenge || challenge.consumedAt || challenge.expiresAt <= now || challenge.attempts >= 5) {
      clearOtpCookie(cookieStore);
      if (challenge) await prisma.customerLoginOtp.deleteMany({ where: { id: challenge.id } });
      return redirectToLogin(request, "otp-expired");
    }

    if (!/^[0-9]{6}$/.test(code)) {
      await prisma.customerLoginOtp.updateMany({
        where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      });
      return redirectToLogin(request, "otp-invalid");
    }

    const submittedHash = Buffer.from(hashOtp(code), "hex");
    const storedHash = Buffer.from(challenge.codeHash, "hex");
    const matches = submittedHash.length === storedHash.length && timingSafeEqual(submittedHash, storedHash);

    if (!matches) {
      await prisma.customerLoginOtp.updateMany({
        where: { id: challenge.id, consumedAt: null, attempts: { lt: 5 } },
        data: { attempts: { increment: 1 } },
      });
      return redirectToLogin(request, "otp-invalid");
    }

    const consumed = await prisma.customerLoginOtp.updateMany({
      where: {
        id: challenge.id,
        codeHash: challenge.codeHash,
        consumedAt: null,
        expiresAt: { gt: now },
        attempts: { lt: 5 },
      },
      data: { consumedAt: now },
    });

    if (!consumed.count) {
      clearOtpCookie(cookieStore);
      return redirectToLogin(request, "otp-expired");
    }

    const user = await prisma.user.findUnique({ where: { id: challenge.userId } });
    if (!user || user.banned || user.role !== "CUSTOMER") {
      clearOtpCookie(cookieStore);
      await prisma.customerLoginOtp.deleteMany({ where: { id: challenge.id } });
      return NextResponse.redirect(new URL("/login?error=invalid", request.url), 303);
    }

    await createCustomerSession(user.id, user.email);
    clearOtpCookie(cookieStore);
    await prisma.customerLoginOtp.deleteMany({ where: { id: challenge.id } });

    return NextResponse.redirect(new URL(safeRedirect(challenge.redirectTo), request.url), 303);
  } catch (error) {
    console.error("Customer OTP verification error:", error);
    return redirectToLogin(request, "server");
  }
}
