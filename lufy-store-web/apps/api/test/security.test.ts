import { env as testEnv } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { client, setupOwner } from "./helpers";

describe("admin 2FA policy", () => {
  it("lets the owner switch to password-only login and back", async () => {
    const { c: a } = await setupOwner();
    expect((await a.get("/v1/admin/auth/security")).json).toEqual({ require2fa: true });
    expect((await a.put("/v1/admin/auth/security", { require2fa: false })).status).toBe(200);

    const b = client();
    const r = await b.post("/v1/admin/auth/login", { email: "owner@lufy.test", password: "OwnerPass123" });
    expect(r.json.next).toBe("active");
    expect((await b.get("/v1/admin/dashboard")).status).toBe(200);
    expect((await client().post("/v1/admin/auth/login", { email: "owner@lufy.test", password: "wrong-pass" })).status).toBe(401);

    // Re-enabling forces enrolment on the next login
    await b.put("/v1/admin/auth/security", { require2fa: true });
    const c = client();
    expect((await c.post("/v1/admin/auth/login", { email: "owner@lufy.test", password: "OwnerPass123" })).json.next).toBe("2fa_setup");
    expect((await c.get("/v1/admin/dashboard")).status).toBe(401);
  });
});

describe("staff session lifetime", () => {
  it("lasts 30 days and slides forward while the panel is used", async () => {
    const env = testEnv as unknown as Env;
    const { c: a } = await setupOwner();
    const first = await env.DB.prepare("SELECT max(expires_at) e FROM staff_sessions WHERE stage='active'").first<{ e: number }>();
    expect(first!.e - Date.now()).toBeGreaterThan(29 * 86400_000);
    // Pretend the session was created 3 days ago → the next request renews it
    await env.DB.prepare("UPDATE staff_sessions SET expires_at=? WHERE stage='active'").bind(Date.now() + 27 * 86400_000).run();
    expect((await a.get("/v1/admin/dashboard")).status).toBe(200);
    const after = await env.DB.prepare("SELECT max(expires_at) e FROM staff_sessions WHERE stage='active'").first<{ e: number }>();
    expect(after!.e - Date.now()).toBeGreaterThan(29 * 86400_000);
    // Expired sessions are rejected
    await env.DB.prepare("UPDATE staff_sessions SET expires_at=?").bind(Date.now() - 1000).run();
    expect((await a.get("/v1/admin/dashboard")).status).toBe(401);
  });
});
