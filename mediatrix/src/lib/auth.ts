import "server-only";
import { cookies } from "next/headers";
import { getAuth, setAuth } from "./store";
import { SESSION_COOKIE, readSession } from "./session";
import { getDoc, listDocs, putDoc, delDoc } from "./store";
import { ALL_PERMS, has, inCountry, type MeView, type Perm } from "./perms";

// PBKDF2-SHA256 via Web Crypto: runs natively on Cloudflare Workers and Node.
// (100k iterations is the maximum Workers allows.)
const ITER = 100_000;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iter: number) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256));
}

function equal(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return ["pbkdf2", ITER, b64(salt), b64(await derive(password, salt, ITER))].join("$");
}

export async function verifyHash(password: string, stored: string) {
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !salt || !hash) return false;
  return equal(await derive(password, unb64(salt), Number(iter)), unb64(hash));
}

export async function checkPassword(password: string): Promise<boolean> {
  const { passwordHash } = await getAuth();
  if (passwordHash) return verifyHash(password, passwordHash);
  const initial = process.env.ADMIN_PASSWORD;
  if (!initial) return false;
  const enc = new TextEncoder();
  return equal(enc.encode(password), enc.encode(initial));
}

export async function changePassword(newPassword: string) {
  await setAuth({ passwordHash: await hashPassword(newPassword) });
}

/* ------------------------------------------------------------ staff users */

export interface AdminUser {
  id: string;
  username: string;
  name: string;
  passwordHash: string;
  countries: string[];
  perms: Perm[];
  enabled: boolean;
  ver: number;
  createdAt: string;
  lastLogin: string;
}

export async function listUsers(): Promise<AdminUser[]> {
  return (await listDocs("admin_user")).map((r) => JSON.parse(r) as AdminUser).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export async function getUser(id: string): Promise<AdminUser | null> {
  const r = await getDoc("admin_user", id);
  return r ? (JSON.parse(r) as AdminUser) : null;
}
export async function saveUser(u: AdminUser) {
  await putDoc("admin_user", u.id, JSON.stringify(u));
}
export async function removeUser(id: string) {
  await delDoc("admin_user", id);
}
export async function findUser(username: string) {
  const name = username.trim().toLowerCase();
  return (await listUsers()).find((u) => u.username === name) ?? null;
}

const OWNER: MeView = { id: "owner", name: "المالك", username: "", owner: true, countries: ["*"], perms: ALL_PERMS };

/** The signed-in person, or null. Staff accounts that were disabled or changed lose their session. */
export async function getMe(): Promise<MeView | null> {
  const jar = await cookies();
  const s = await readSession(jar.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  if (s.sub === "owner") return OWNER;
  const u = await getUser(s.sub);
  if (!u || !u.enabled || u.ver !== s.ver) return null;
  return { id: u.id, name: u.name, username: u.username, owner: false, countries: u.countries, perms: u.perms.filter((p) => ALL_PERMS.includes(p)) };
}

export async function isAdmin(): Promise<boolean> {
  return !!(await getMe());
}

/** Returns the user if they hold every listed permission (and, if given, the country). */
export async function requireMe(perms: Perm | Perm[] = [], country?: string): Promise<MeView | null> {
  const me = await getMe();
  if (!me) return null;
  const list = Array.isArray(perms) ? perms : [perms];
  if (!list.every((p) => has(me, p))) return null;
  if (country && !inCountry(me, country)) return null;
  return me;
}

// Small per-instance brute-force guard for the login endpoint.
const attempts = new Map<string, { n: number; until: number }>();
export function loginAllowed(ip: string): boolean {
  const a = attempts.get(ip);
  return !a || a.until < Date.now() || a.n < 5;
}
export function recordLogin(ip: string, ok: boolean) {
  if (ok) return attempts.delete(ip);
  const a = attempts.get(ip);
  const fresh = !a || a.until < Date.now();
  attempts.set(ip, { n: fresh ? 1 : a!.n + 1, until: Date.now() + 15 * 60 * 1000 });
}

export const clientIp = (req: Request) =>
  req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** Returns the user if they hold at least one of the listed permissions. */
export async function requireAny(perms: Perm[]): Promise<MeView | null> {
  const me = await getMe();
  return me && perms.some((p) => has(me, p)) ? me : null;
}
