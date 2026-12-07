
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

function loginError(request: Request, provider: string) {
  const response = NextResponse.redirect(
    new URL("/login?error=social", request.url)
  );

  response.cookies.set(`dd_oauth_${provider}`, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/api/auth/social/${provider}/callback`,
    maxAge: 0,
  });

  return response;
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

  const provider = rawProvider as SocialProvider;

  try {
    const url = new URL(request.url);

    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const providerError = url.searchParams.get("error");

    if (providerError || !code || !state) {
      return loginError(request, provider);
    }

    const cookieStore = await cookies();

    const stateToken = cookieStore.get(
      `dd_oauth_${provider}`
    )?.value;

    if (!stateToken) {
      return loginError(request, provider);
    }

    const expectedNonce = await verifyOAuthStateToken(
      stateToken,
      provider,
      state
    );

    const idToken = await exchangeOAuthCode(provider, code);

    const identity = await verifySocialIdentity(
      provider,
      idToken,
      expectedNonce
    );

    const socialProvider =
      provider === "google" ? "GOOGLE" : "APPLE";

    let user = await prisma.user.findUnique({
      where: {
        email: identity.email,
      },
    });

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

    if (existingSocialAccount) {
      user = existingSocialAccount.user;
    } else if (user) {
      // Never allow social customer login to access admin accounts.
      if (user.role !== "CUSTOMER" || user.banned) {
        return loginError(request, provider);
      }

      // Link the verified social identity to the existing customer.
      await prisma.socialAccount.create({
        data: {
          userId: user.id,
          provider: socialProvider,
          providerAccountId: identity.providerAccountId,
          email: identity.email,
        },
      });
    } else {
      // Create a new customer and their social identity together.
      user = await prisma.user.create({
        data: {
          email: identity.email,
          name: identity.name,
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

    if (!user || user.role !== "CUSTOMER" || user.banned) {
      return loginError(request, provider);
    }

    await createCustomerSession(user.id, user.email);

    const response = NextResponse.redirect(
      new URL("/account", request.url)
    );

    response.cookies.set(`dd_oauth_${provider}`, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: `/api/auth/social/${provider}/callback`,
      maxAge: 0,
    });

    return response;
  } catch (error) {
    console.error("Social authentication error:", error);
    return loginError(request, provider);
  }
}
