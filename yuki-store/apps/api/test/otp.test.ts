import { describe, expect, it } from "vitest";
import { client, loginStaff, setupOwner } from "./helpers";

describe("customer OTP login", () => {
  it("logs a customer in with phone + OTP and creates the account once", async () => {
    const c = client();
    const req = await c.post("/v1/store/auth/otp/request", { phone: "0551234567" });
    expect(req.status).toBe(200);
    expect(req.json.devCode).toMatch(/^\d{6}$/);
    const ver = await c.post("/v1/store/auth/otp/verify", { challengeId: req.json.challengeId, code: req.json.devCode, name: "سارة" });
    expect(ver.status).toBe(200);
    expect(ver.json.isNew).toBe(true);
    const me = await c.get("/v1/store/auth/me");
    expect(me.json.phone).toBe("+966551234567");
    expect(me.json.name).toBe("سارة");

    // code cannot be reused
    expect((await client().post("/v1/store/auth/otp/verify", { challengeId: req.json.challengeId, code: req.json.devCode })).status).toBe(410);

    // second login → same account
    const c2 = client();
    const r2 = await c2.post("/v1/store/auth/otp/request", { phone: "+966 55 123 4567" });
    const v2 = await c2.post("/v1/store/auth/otp/verify", { challengeId: r2.json.challengeId, code: r2.json.devCode });
    expect(v2.json.isNew).toBe(false);
    expect(v2.json.customer.id).toBe(ver.json.customer.id);

    // consent change is logged (PDPL)
    await c2.patch("/v1/store/auth/me", { marketingWhatsapp: true });
    const { env } = await import("cloudflare:test");
    const row = await env.DB.prepare("SELECT consent_log FROM customers WHERE phone = ?").bind("+966551234567").first<{ consent_log: string }>();
    expect(JSON.parse(row!.consent_log)[0].field).toBe("marketingWhatsapp");
  });

  it("locks a challenge after 5 wrong codes", async () => {
    const c = client();
    const req = await c.post("/v1/store/auth/otp/request", { phone: "0559999999" });
    const wrong = req.json.devCode === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect((await c.post("/v1/store/auth/otp/verify", { challengeId: req.json.challengeId, code: wrong })).status).toBe(401);
    expect((await c.post("/v1/store/auth/otp/verify", { challengeId: req.json.challengeId, code: req.json.devCode })).status).toBe(429);
  });

  it("rate-limits sends per phone and rejects bad / foreign numbers", async () => {
    const c = client();
    expect((await c.post("/v1/store/auth/otp/request", { phone: "12345" })).status).toBe(422);
    expect((await c.post("/v1/store/auth/otp/request", { phone: "+971501234567" })).status).toBe(422);
    for (let i = 0; i < 3; i++) expect((await c.post("/v1/store/auth/otp/request", { phone: "0550000001" })).status).toBe(200);
    expect((await c.post("/v1/store/auth/otp/request", { phone: "0550000001" })).status).toBe(429);
  });

  it("masks customer phones for staff without customers.pii", async () => {
    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0551112222" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode });

    const { c: owner } = await setupOwner();
    expect((await owner.get("/v1/admin/customers")).json.items[0].phone).toBe("+966551112222");
    const role = await owner.post("/v1/admin/roles", { name: "دعم", permissions: ["customers.view"] });
    const st = await owner.post("/v1/admin/staff", { name: "دعم فني", email: "support@yuki.test", roleId: role.json.id });
    const sup = await loginStaff("support@yuki.test", st.json.tempPassword);
    expect((await sup.get("/v1/admin/customers")).json.items[0].phone).toBe("+9665•••••222");
  });
});
