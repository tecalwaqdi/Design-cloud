import { SELF } from "cloudflare:test";
import { expect } from "vitest";
import { totpCode } from "../src/lib/crypto";

/** Tiny cookie-jar client against the worker under test. */
export function client() {
  const jar = new Map<string, string>();
  async function call(method: string, path: string, body?: unknown) {
    const headers: Record<string, string> = { "cf-connecting-ip": "10.0.0.1" };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (jar.size) headers.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await SELF.fetch(`https://api.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const sc of res.headers.getSetCookie()) {
      const [pair] = sc.split(";");
      const [k, v] = pair!.split("=");
      if (/max-age=0/i.test(sc) || v === "") jar.delete(k!);
      else jar.set(k!, v!);
    }
    const text = await res.text();
    let json: any = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, json, text };
  }
  return {
    get: (p: string) => call("GET", p),
    post: (p: string, b: unknown = {}) => call("POST", p, b),
    put: (p: string, b: unknown) => call("PUT", p, b),
    patch: (p: string, b: unknown) => call("PATCH", p, b),
    del: (p: string) => call("DELETE", p, undefined),
    jar,
  };
}

export async function setupOwner() {
  const c = client();
  const r = await c.post("/v1/admin/auth/setup", { token: "test-setup-token", name: "المالك", email: "owner@yuki.test", password: "OwnerPass123" });
  expect(r.status).toBe(201);
  const s = await c.post("/v1/admin/auth/2fa/setup");
  expect(s.json.secret).toMatch(/^[A-Z2-7]+$/);
  const v = await c.post("/v1/admin/auth/2fa/verify", { code: await totpCode(s.json.secret) });
  expect(v.status).toBe(200);
  return { c, secret: s.json.secret as string };
}

export async function loginStaff(email: string, password: string) {
  const c = client();
  const r = await c.post("/v1/admin/auth/login", { email, password });
  expect(r.json.next).toBe("2fa_setup");
  const s = await c.post("/v1/admin/auth/2fa/setup");
  await c.post("/v1/admin/auth/2fa/verify", { code: await totpCode(s.json.secret) });
  return c;
}

