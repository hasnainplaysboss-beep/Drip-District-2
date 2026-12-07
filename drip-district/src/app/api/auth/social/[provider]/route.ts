
import { NextResponse } from "next/server";
import {
  createOAuthStateToken,
  createOAuthValues,
  getAuthorizationUrl,
  type SocialProvider,
} from "@/lib/social-oauth";

export async function GET(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const { provider: rawProvider } = await context.params;

    if (rawProvider !== "google" && rawProvider !== "apple") {
      return NextResponse.json(
        { error: "Unsupported sign-in provider." },
        { status: 400 }
      );
    }

    const provider = rawProvider as SocialProvider;

    const { state, nonce } = createOAuthValues();

    const stateToken = await createOAuthStateToken(
      provider,
      state,
      nonce
    );

    const authorizationUrl = getAuthorizationUrl(
      provider,
      state,
      nonce
    );

    const response = NextResponse.redirect(authorizationUrl);

    response.cookies.set(`dd_oauth_${provider}`, stateToken, {
      httpOnly: true,
      secure:
        provider === "apple" ||
        process.env.NODE_ENV === "production",
      sameSite: provider === "apple" ? "none" : "lax",
      path: `/api/auth/social/${provider}/callback`,
      maxAge: 600,
    });

    return response;
  } catch (error) {
    console.error("Social login start error:", error);

    return NextResponse.redirect(
      new URL("/login?error=social", request.url)
    );
  }
}
