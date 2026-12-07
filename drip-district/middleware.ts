
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("dd_admin")?.value;

  if (!token) {
    return NextResponse.redirect(
      new URL("/admin/login", request.url)
    );
  }

  try {
    const secret = process.env.AUTH_SECRET;

    if (!secret || secret.length < 32) {
      throw new Error("Missing authentication secret");
    }

    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret)
    );

    if (
      payload.role !== "ADMIN" ||
      typeof payload.email !== "string" ||
      payload.email.trim().toLowerCase() !==
        process.env.ADMIN_EMAIL?.trim().toLowerCase()
    ) {
      throw new Error("Invalid admin session");
    }

    return NextResponse.next();
  } catch {
    const response = NextResponse.redirect(
      new URL("/admin/login", request.url)
    );

    response.cookies.delete("dd_admin");

    return response;
  }
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
  ],
};
