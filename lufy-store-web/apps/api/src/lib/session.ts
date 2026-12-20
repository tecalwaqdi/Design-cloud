import { and, eq, gt } from "drizzle-orm";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { ALL_PERMISSIONS, type Permission } from "@lufy/shared";
import type { AppEnv } from "../env";
import { randomToken, sha256Hex } from "./crypto";
import { getDb, schema } from "./db";
import { ApiError } from "./http";

export const STAFF_COOKIE = "yk_admin";
export const CUSTOMER_COOKIE = "yk_sess";
/** Staff stay signed in on a device for 30 days, renewed while they keep using the panel (sliding). */
const STAFF_TTL = 30 * 24 * 3600_000;
const STAFF_RENEW_AFTER = 24 * 3600_000;
const STAFF_PENDING_TTL = 10 * 60_000;
/** Customers stay signed in on a device for 180 days, renewed while they keep visiting (sliding), so no new OTP each order. */
const CUSTOMER_TTL = 180 * 24 * 3600_000;
const CUSTOMER_RENEW_AFTER = 24 * 3600_000;

/** At most once a day, push the customer session (row + cookie) another CUSTOMER_TTL ahead. */
async function renewCustomerSession(c: Context<AppEnv>, sid: string, expiresAt: number, token: string) {
  if (expiresAt - Date.now() >= CUSTOMER_TTL - CUSTOMER_RENEW_AFTER) return;
  const next = Date.now() + CUSTOMER_TTL;
  await getDb(c.env.DB).update(schema.customerSessions).set({ expiresAt: next }).where(eq(schema.customerSessions.id, sid));
  setCookie(c, CUSTOMER_COOKIE, token, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/", maxAge: CUSTOMER_TTL / 1000 });
}

const secure = (c: Context<AppEnv>) => c.env.ENVIRONMENT !== "development";

export async function createStaffSession(c: Context<AppEnv>, staffId: string, stage: "2fa_pending" | "2fa_setup" | "active") {
  const token = randomToken();
  const ttl = stage === "active" ? STAFF_TTL : STAFF_PENDING_TTL;
  await getDb(c.env.DB).insert(schema.staffSessions).values({
    id: await sha256Hex(token),
    staffId,
    stage,
    ip: c.req.header("cf-connecting-ip") ?? null,
    userAgent: c.req.header("user-agent")?.slice(0, 300) ?? null,
    expiresAt: Date.now() + ttl,
  });
  setCookie(c, STAFF_COOKIE, token, { httpOnly: true, secure: secure(c), sameSite: "Strict", path: "/", maxAge: ttl / 1000 });
}

export async function loadStaffSession(c: Context<AppEnv>) {
  const token = getCookie(c, STAFF_COOKIE);
  if (!token) return null;
  const db = getDb(c.env.DB);
  const sid = await sha256Hex(token);
  const row = await db
    .select({ session: schema.staffSessions, staff: schema.staff, role: schema.roles })
    .from(schema.staffSessions)
    .innerJoin(schema.staff, eq(schema.staff.id, schema.staffSessions.staffId))
    .innerJoin(schema.roles, eq(schema.roles.id, schema.staff.roleId))
    .where(and(eq(schema.staffSessions.id, sid), gt(schema.staffSessions.expiresAt, Date.now())))
    .get();
  if (!row || !row.staff.isActive) return null;
  return row;
}

export async function endStaffSession(c: Context<AppEnv>) {
  const token = getCookie(c, STAFF_COOKIE);
  if (token) await getDb(c.env.DB).delete(schema.staffSessions).where(eq(schema.staffSessions.id, await sha256Hex(token)));
  deleteCookie(c, STAFF_COOKIE, { path: "/" });
}

/** Requires a fully authenticated (2FA-passed) staff session and, optionally, a permission. */
/** Any one of the listed permissions is enough. */
export function requireStaff(permission?: Permission | Permission[]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const row = await loadStaffSession(c);
    if (!row || row.session.stage !== "active") throw new ApiError(401, "unauthenticated", "يجب تسجيل الدخول");
    const perms = new Set<Permission>(row.role.isOwner ? ALL_PERMISSIONS : (row.role.permissions as Permission[]));
    const need = permission === undefined ? [] : Array.isArray(permission) ? permission : [permission];
    if (need.length && !need.some((p) => perms.has(p))) throw new ApiError(403, "forbidden", "ليست لديك صلاحية لهذا الإجراء");
    // Sliding expiry: at most once a day, push the session (and cookie) another 30 days ahead.
    if (row.session.expiresAt - Date.now() < STAFF_TTL - STAFF_RENEW_AFTER) {
      const expiresAt = Date.now() + STAFF_TTL;
      await getDb(c.env.DB).update(schema.staffSessions).set({ expiresAt }).where(eq(schema.staffSessions.id, row.session.id));
      const token = getCookie(c, STAFF_COOKIE);
      if (token) setCookie(c, STAFF_COOKIE, token, { httpOnly: true, secure: secure(c), sameSite: "Strict", path: "/", maxAge: STAFF_TTL / 1000 });
    }
    c.set("staff", {
      id: row.staff.id,
      name: row.staff.name,
      email: row.staff.email,
      roleId: row.role.id,
      isOwner: row.role.isOwner,
      permissions: perms,
      sessionId: row.session.id,
    });
    await next();
  };
}

export async function createCustomerSession(c: Context<AppEnv>, customerId: string) {
  const token = randomToken();
  await getDb(c.env.DB).insert(schema.customerSessions).values({ id: await sha256Hex(token), customerId, expiresAt: Date.now() + CUSTOMER_TTL });
  setCookie(c, CUSTOMER_COOKIE, token, { httpOnly: true, secure: secure(c), sameSite: "Lax", path: "/", maxAge: CUSTOMER_TTL / 1000 });
}

export async function endCustomerSession(c: Context<AppEnv>) {
  const token = getCookie(c, CUSTOMER_COOKIE);
  if (token) await getDb(c.env.DB).delete(schema.customerSessions).where(eq(schema.customerSessions.id, await sha256Hex(token)));
  deleteCookie(c, CUSTOMER_COOKIE, { path: "/" });
}

export function requireCustomer(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const token = getCookie(c, CUSTOMER_COOKIE);
    if (!token) throw new ApiError(401, "unauthenticated", "يجب تسجيل الدخول");
    const sid = await sha256Hex(token);
    const row = await getDb(c.env.DB)
      .select({ s: schema.customerSessions, cu: schema.customers })
      .from(schema.customerSessions)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.customerSessions.customerId))
      .where(and(eq(schema.customerSessions.id, sid), gt(schema.customerSessions.expiresAt, Date.now())))
      .get();
    if (!row || row.cu.isBlocked) throw new ApiError(401, "unauthenticated", "يجب تسجيل الدخول");
    await renewCustomerSession(c, sid, row.s.expiresAt, token);
    c.set("customer", { id: row.cu.id, phone: row.cu.phone, sessionId: sid });
    await next();
  };
}

/** Customer session if present (no error when anonymous). */
export async function optionalCustomer(c: Context<AppEnv>): Promise<{ id: string; phone: string } | null> {
  const token = getCookie(c, CUSTOMER_COOKIE);
  if (!token) return null;
  const sid = await sha256Hex(token);
  const row = await getDb(c.env.DB)
    .select({ cu: schema.customers, exp: schema.customerSessions.expiresAt })
    .from(schema.customerSessions)
    .innerJoin(schema.customers, eq(schema.customers.id, schema.customerSessions.customerId))
    .where(and(eq(schema.customerSessions.id, sid), gt(schema.customerSessions.expiresAt, Date.now())))
    .get();
  if (!row || row.cu.isBlocked) return null;
  await renewCustomerSession(c, sid, row.exp, token);
  return { id: row.cu.id, phone: row.cu.phone };
}
