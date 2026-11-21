import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { totpCode } from "../src/lib/crypto";
import { client, loginStaff, setupOwner } from "./helpers";

describe("admin setup & auth", () => {
  it("rejects a wrong setup token and only allows setup once", async () => {
    const c = client();
    expect((await c.get("/v1/admin/auth/setup")).json.needsSetup).toBe(true);
    expect((await c.post("/v1/admin/auth/setup", { token: "nope", name: "x y", email: "a@b.co", password: "OwnerPass123" })).status).toBe(403);
    await setupOwner();
    expect((await c.get("/v1/admin/auth/setup")).json.needsSetup).toBe(false);
    const again = await c.post("/v1/admin/auth/setup", { token: "test-setup-token", name: "x y", email: "z@b.co", password: "OwnerPass123" });
    expect(again.status).toBe(409);
  });

  it("enforces weak-password rules", async () => {
    const r = await client().post("/v1/admin/auth/setup", { token: "test-setup-token", name: "x y", email: "a@b.co", password: "short" });
    expect(r.status).toBe(422);
  });

  it("requires 2FA before granting access, and supports login with TOTP", async () => {
    const { secret } = await setupOwner();
    const c = client();
    const login = await c.post("/v1/admin/auth/login", { email: "OWNER@yuki.test", password: "OwnerPass123" });
    expect(login.json.next).toBe("2fa_pending");
    expect((await c.get("/v1/admin/auth/me")).status).toBe(401);
    expect((await c.post("/v1/admin/auth/2fa/verify", { code: "000000" })).status).toBe(401);
    expect((await c.post("/v1/admin/auth/2fa/verify", { code: await totpCode(secret) })).status).toBe(200);
    const me = await c.get("/v1/admin/auth/me");
    expect(me.json.isOwner).toBe(true);
    expect(me.json.permissions).toContain("staff.manage");
    await c.post("/v1/admin/auth/logout");
    expect((await c.get("/v1/admin/auth/me")).status).toBe(401);
  });

  it("locks the account after 5 wrong passwords", async () => {
    await setupOwner();
    const c = client();
    for (let i = 0; i < 5; i++) expect((await c.post("/v1/admin/auth/login", { email: "owner@yuki.test", password: "wrong-pass-1" })).status).toBe(401);
    expect((await c.post("/v1/admin/auth/login", { email: "owner@yuki.test", password: "OwnerPass123" })).status).toBe(423);
  });

  it("rejects non-JSON POSTs (CSRF guard)", async () => {
    const { SELF } = await import("cloudflare:test");
    const r = await SELF.fetch("https://api.test/v1/admin/auth/login", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "email=a" });
    expect(r.status).toBe(415);
  });
});

describe("roles, staff & permissions", () => {
  it("restricts a staff member to their role's permissions and audits changes", async () => {
    const { c: owner } = await setupOwner();
    const role = await owner.post("/v1/admin/roles", { name: "مدخل منتجات", permissions: ["products.view", "customers.view"] });
    expect(role.status).toBe(201);
    const st = await owner.post("/v1/admin/staff", { name: "موظف", email: "emp@yuki.test", roleId: role.json.id });
    expect(st.status).toBe(201);
    expect(st.json.tempPassword).toBeTruthy();

    const emp = await loginStaff("emp@yuki.test", st.json.tempPassword);
    expect((await emp.get("/v1/admin/products")).status).toBe(200);
    expect((await emp.post("/v1/admin/products", { type: "service", nameAr: "x", price: 1 })).status).toBe(403);
    expect((await emp.get("/v1/admin/staff")).status).toBe(403);
    expect((await emp.patch(`/v1/admin/roles/${role.json.id}`, { permissions: ["staff.manage"] })).status).toBe(403);

    // owner role cannot be edited or deleted
    const roles = await owner.get("/v1/admin/roles");
    const ownerRole = roles.json.find((r: any) => r.isOwner);
    expect((await owner.patch(`/v1/admin/roles/${ownerRole.id}`, { name: "x y" })).status).toBe(403);
    expect((await owner.del(`/v1/admin/roles/${role.json.id}`)).status).toBe(409); // in use

    // deactivating kills the session immediately
    await owner.patch(`/v1/admin/staff/${st.json.id}`, { isActive: false });
    expect((await emp.get("/v1/admin/products")).status).toBe(401);

    const audit = await owner.get("/v1/admin/audit");
    const actions = audit.json.items.map((i: any) => i.action);
    expect(actions).toEqual(expect.arrayContaining(["role.create", "staff.create", "staff.update", "staff.2fa_enabled"]));
    const row = await env.DB.prepare("SELECT before FROM audit_log WHERE action='staff.update'").first<{ before: string }>();
    expect(row!.before).not.toContain("pbkdf2");
  });
});
