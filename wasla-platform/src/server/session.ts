import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export type SessionKind = "customer" | "supplier" | "admin";

const COOKIE: Record<SessionKind, string> = {
  customer: "wasla_c",
  supplier: "wasla_s",
  admin: "wasla_a",
};

const MAX_AGE: Record<SessionKind, number> = {
  customer: 60 * 60 * 24 * 30,
  supplier: 60 * 60 * 24 * 14,
  admin: 60 * 60 * 12,
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be set (32+ chars)");
  return new TextEncoder().encode(s);
}

export async function createSession(kind: SessionKind, subject: string) {
  const token = await new SignJWT({ k: kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE[kind]}s`)
    .setAudience(kind)
    .sign(secret());
  const jar = await cookies();
  jar.set(COOKIE[kind], token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && (process.env.APP_URL ?? "").startsWith("https"),
    path: "/",
    maxAge: MAX_AGE[kind],
  });
}

export async function readSession(kind: SessionKind): Promise<string | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE[kind])?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: kind });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function destroySession(kind: SessionKind) {
  const jar = await cookies();
  jar.delete(COOKIE[kind]);
}

export const sessionCookieNames = COOKIE;
