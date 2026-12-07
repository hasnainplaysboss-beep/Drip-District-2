

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createCustomerSession } from "@/lib/customer-auth";
import {
  exchangeOAuthCode,
  verifyOAuthStateToken,
  verifySocialIdentity,
  type SocialProvider,
} from "@/lib/social-oauth";

type CallbackData = {
  code: string | null;
  state: string | null;
  error: string | null;
  name: string | null;
};

function getAppleName(userValue: string | null) {
  if (!userValue) return null;

  try {
    const user = JSON.parse(userValue);
    const firstName =
      typeof user?.name?.firstName === "string"
        ? user.name.firstName.trim()
        : "";
    const lastName =
      typeof user?.name?.lastName === "string"
        ? user.name.lastName.trim()
        : "";

    const name = `${firstName} ${lastName}`.trim();

    return name || null;
  } catch {
    return null;
  }
}

async function handleCallback(
  request: Request,
  provider: SocialProvider,
  data: CallbackData
) {
  const cookieStore = await cookies();
  const cookieName = `dd_oauth_${provider}`;
  const stateToken = cookieStore.get(cookieName)?.value;

  const failure = () => {
    const response = NextResponse.redirect(
      new URL("/login?error=social", request.url)
    );

    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: provider === "apple" ? "none" : "lax",
      path: `/api/auth/social/${provider}/callback`,
      maxAge: 0,
    });

    return response;
  };

  try {
    if (data.error || !data.code || !data.state || !stateToken) {
      return failure();
    }

    const expectedNonce = await verifyOAuthStateToken(
      stateToken,
      provider,
      data.state
    );

    const idToken = await exchangeOAuthCode(provider, data.code);

    const identity = await verifySocialIdentity(
      provider,
      idToken,
      expectedNonce
    );

    const socialProvider =
      provider === "google" ? "GOOGLE" : "APPLE";

    const existingSocialAccount =
      await prisma.socialAccount.findUnique({
        where: {
          provider_providerAccountId: {
            provider: socialProvider,
            providerAccountId: identity.providerAccountId,
          },
        },
        include: {
          user: true,
        },
      });

    let user;

    if (existingSocialAccount) {
      user = existingSocialAccount.user;
    } else {
      user = await prisma.user.findUnique({
        where: { email: identity.email },
      });

      if (user) {
        if (user.role !== "CUSTOMER" || user.banned) {
          return failure();
        }

        await prisma.socialAccount.create({
          data: {
            userId: user.id,
            provider: socialProvider,
            providerAccountId: identity.providerAccountId,
            email: identity.email,
          },
        });
      } else {
        user = await prisma.user.create({
          data: {
            email: identity.email,
            name: data.name || identity.name,
            passwordHash: null,
            role: "CUSTOMER",
            socialAccounts: {
              create: {
                provider: socialProvider,
                providerAccountId: identity.providerAccountId,
                email: identity.email,
              },
            },
          },
        });
      }
    }

    if (!user || user.role !== "CUSTOMER" || user.banned) {
      return failure();
    }

    await createCustomerSession(user.id, user.email);

    const response = NextResponse.redirect(
      new URL("/account", request.url)
    );

    response.cookies.set(cookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: provider === "apple" ? "none" : "lax",
      path: `/api/auth/social/${provider}/callback`,
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Social authentication error:", error);
    return failure();
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;

  if (rawProvider !== "google" && rawProvider !== "apple") {
    return NextResponse.redirect(
      new URL("/login?error=social", request.url)
    );
  }

  const url = new URL(request.url);

  return handleCallback(request, rawProvider as SocialProvider, {
    code: url.searchParams.get("code"),
    state: url.searchParams.get("state"),
    error: url.searchParams.get("error"),
    name: null,
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;

  if (rawProvider !== "apple") {
    return NextResponse.redirect(
      new URL("/login?error=social", request.url)
    );
  }

  const formData = await request.formData();

  return handleCallback(request, "apple", {
    code: String(formData.get("code") ?? "") || null,
    state: String(formData.get("state") ?? "") || null,
    error: String(formData.get("error") ?? "") || null,
    name: getAppleName(
      String(formData.get("user") ?? "") || null
    ),
  });
}
