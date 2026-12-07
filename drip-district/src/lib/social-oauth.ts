

import {
  createRemoteJWKSet,
  importPKCS8,
  jwtVerify,
  SignJWT,
} from "jose";
import { randomBytes } from "node:crypto";

export type SocialProvider = "google" | "apple";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs")
);

const APPLE_JWKS = createRemoteJWKSet(
  new URL("https://appleid.apple.com/auth/keys")
);

function getAuthSecret() {
  const value = process.env.AUTH_SECRET;

  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters.");
  }

  return new TextEncoder().encode(value);
}

export function getSiteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL;

  if (!value) {
    throw new Error("NEXT_PUBLIC_SITE_URL is missing.");
  }

  return value.replace(/\/+$/, "");
}

export function getCallbackUrl(provider: SocialProvider) {
  return `${getSiteUrl()}/api/auth/social/${provider}/callback`;
}

export function createOAuthValues() {
  return {
    state: randomBytes(32).toString("hex"),
    nonce: randomBytes(32).toString("hex"),
  };
}

export async function createOAuthStateToken(
  provider: SocialProvider,
  state: string,
  nonce: string
) {
  return new SignJWT({ provider, state, nonce })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("10m")
    .sign(getAuthSecret());
}

export async function verifyOAuthStateToken(
  token: string,
  provider: SocialProvider,
  state: string
) {
  const { payload } = await jwtVerify(token, getAuthSecret());

  if (
    payload.provider !== provider ||
    payload.state !== state ||
    typeof payload.nonce !== "string"
  ) {
    throw new Error("Invalid OAuth state.");
  }

  return payload.nonce;
}

export function getAuthorizationUrl(
  provider: SocialProvider,
  state: string,
  nonce: string
) {
  const redirectUri = getCallbackUrl(provider);

  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
      throw new Error("Google OAuth credentials are missing.");
    }

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");

    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("scope", "openid email profile");
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    url.searchParams.set("prompt", "select_account");

    return url.toString();
  }

  const clientId = process.env.APPLE_CLIENT_ID;

  if (
    !clientId ||
    !process.env.APPLE_TEAM_ID ||
    !process.env.APPLE_KEY_ID ||
    !process.env.APPLE_PRIVATE_KEY
  ) {
    throw new Error("Apple OAuth credentials are missing.");
  }

  const url = new URL("https://appleid.apple.com/auth/authorize");

  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("response_mode", "form_post");
  url.searchParams.set("scope", "name email");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", nonce);

  return url.toString();
}

async function createAppleClientSecret() {
  const teamId = process.env.APPLE_TEAM_ID;
  const clientId = process.env.APPLE_CLIENT_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const privateKeyValue = process.env.APPLE_PRIVATE_KEY;

  if (!teamId || !clientId || !keyId || !privateKeyValue) {
    throw new Error("Apple OAuth credentials are missing.");
  }

  const privateKey = await importPKCS8(
    privateKeyValue.replace(/\\n/g, "\n"),
    "ES256"
  );

  return new SignJWT({})
    .setProtectedHeader({
      alg: "ES256",
      kid: keyId,
    })
    .setIssuer(teamId)
    .setSubject(clientId)
    .setAudience("https://appleid.apple.com")
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(privateKey);
}

export async function exchangeOAuthCode(
  provider: SocialProvider,
  code: string
) {
  const redirectUri = getCallbackUrl(provider);

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
  });

  let tokenUrl: string;

  if (provider === "google") {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials are missing.");
    }

    body.set("client_id", clientId);
    body.set("client_secret", clientSecret);

    tokenUrl = "https://oauth2.googleapis.com/token";
  } else {
    const clientId = process.env.APPLE_CLIENT_ID;

    if (!clientId) {
      throw new Error("Apple client ID is missing.");
    }

    body.set("client_id", clientId);
    body.set("client_secret", await createAppleClientSecret());

    tokenUrl = "https://appleid.apple.com/auth/token";
  }

  const response = await fetch(tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });

  const data = await response.json();

  if (!response.ok || typeof data.id_token !== "string") {
    throw new Error("Unable to exchange social login code.");
  }

  return data.id_token as string;
}

export async function verifySocialIdentity(
  provider: SocialProvider,
  idToken: string,
  expectedNonce: string
) {
  const clientId =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_ID
      : process.env.APPLE_CLIENT_ID;

  if (!clientId) {
    throw new Error("Social login client ID is missing.");
  }

  const jwks = provider === "google" ? GOOGLE_JWKS : APPLE_JWKS;

  const issuer =
    provider === "google"
      ? ["https://accounts.google.com", "accounts.google.com"]
      : "https://appleid.apple.com";

  const { payload } = await jwtVerify(idToken, jwks, {
    issuer,
    audience: clientId,
  });

  if (
    typeof payload.sub !== "string" ||
    payload.nonce !== expectedNonce
  ) {
    throw new Error("Invalid social identity.");
  }

  const email =
    typeof payload.email === "string"
      ? payload.email.trim().toLowerCase()
      : "";

  const emailVerified =
    payload.email_verified === true ||
    payload.email_verified === "true";

  const name =
    typeof payload.name === "string" ? payload.name : null;

  if (!email || !emailVerified) {
    throw new Error("A verified email address is required.");
  }

  return {
    providerAccountId: payload.sub,
    email,
    emailVerified,
    name,
  };
}
