import { SignJWT, jwtVerify } from "jose";

function getSecret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) {
    throw new Error("AUTH_SECRET must be configured with at least 32 characters.");
  }
  return new TextEncoder().encode(value);
}

export async function createPreviewAccessToken() {
  return new SignJWT({ scope: "STORE_PREVIEW" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecret());
}

export async function hasPreviewAccess(token?: string) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload.scope === "STORE_PREVIEW";
  } catch {
    return false;
  }
}
