import { jwtVerify, SignJWT } from "jose";

/** Shared by proxy.ts and server code; must stay free of server-only imports. */
export const SESSION_COOKIE = "pk_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 ngày

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET phải có ít nhất 32 ký tự");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = { sub: string };

export async function signSession(username: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(username)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySessionToken(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    return payload.sub ? { sub: payload.sub } : null;
  } catch {
    return null;
  }
}
