import { env as testEnv } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { __setWaFetch } from "../src/lib/whatsapp";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

type Sent = { url: string; body: any };
let sent: Sent[] = [];

beforeEach(() => {
  sent = [];
  __setWaFetch((async (url: string, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(init.body as string) : null;
    sent.push({ url, body });
    if (url.includes("?fields=display_phone_number")) return Response.json({ display_phone_number: "+966 50 000 0000", verified_name: "YUKI" });
    if (url.endsWith("/message_templates")) return Response.json({ id: "t1", status: "PENDING", category: body.category });
    if (url.endsWith("/messages")) return Response.json({ messages: [{ id: `wamid.${sent.length}` }] });
    return Response.json({ error: { message: "unexpected" } }, { status: 400 });
  }) as unknown as typeof fetch);
});
afterEach(() => __setWaFetch((...a) => fetch(...a)));

const messages = () => sent.filter((s) => s.url.endsWith("/messages")).map((s) => ({ to: s.body.to, template: s.body.template.name, params: s.body.template.components?.[0]?.parameters?.map((p: any) => p.text) }));

async function configured() {
  const { c: a } = await setupOwner();
  const r = await a.put("/v1/admin/whatsapp", {
    enabled: true, phoneNumberId: "1234567890", wabaId: "9876543210", accessToken: "EAAG-test-token-1234567890",
    storeUrl: "https://yuki-store.com", adminUrl: "https://admin.yuki-store.com", adminPhones: ["0500000001"],
    events: { otp: true, customerPaid: true, customerDelivered: true, adminNewOrder: true },
    templates: { otp: "yuki_login_code", orderReceived: "yuki_order_received", orderDelivered: "yuki_order_delivered", adminNewOrder: "yuki_admin_new_order" },
  });
  expect(r.status).toBe(200);
  await a.put("/v1/admin/settings/payments", { provider: "test" });
  return a;
}

async function customer(phone = "0551234567") {
  const c = client();
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  return { c, r };
}

describe("WhatsApp notifications", () => {
  it("stores the token encrypted, never returns it, and submits the 4 templates", async () => {
    const a = await configured();
    const s = (await a.get("/v1/admin/whatsapp")).json;
    expect(s.tokenConfigured).toBe(true);
    expect(JSON.stringify(s)).not.toContain("EAAG-test-token-1234567890");
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key='whatsapp'").first<{ value: string }>();
    expect(row!.value).not.toContain("EAAG-test-token");
    const sub = await a.post("/v1/admin/whatsapp/templates/submit");
    expect(sub.json.results.map((r: any) => [r.name, r.ok])).toEqual([["yuki_login_code", true], ["yuki_order_received", true], ["yuki_order_delivered", true], ["yuki_admin_new_order", true]]);
    const tpl = sent.filter((x) => x.url.endsWith("/message_templates")).map((x) => x.body);
    expect(tpl[0].category).toBe("AUTHENTICATION");
    expect(tpl[1].components[1].buttons[0].url).toBe("https://yuki-store.com/account/orders/{{1}}");
    expect(tpl[3].components[1].buttons[0].url).toBe("https://admin.yuki-store.com/orders/{{1}}");
  });

  it("sends the login code through the WhatsApp authentication template", async () => {
    await configured();
    sent = [];
    const { r } = await customer();
    expect(r.json.channel).toBe("whatsapp");
    expect(r.json.devCode).toBeUndefined(); // real channel: code never echoed
    const m = messages();
    expect(m).toHaveLength(1);
    expect(m[0]!.to).toBe("966551234567");
    expect(m[0]!.template).toBe("yuki_login_code");
    expect(m[0]!.params[0]).toMatch(/^\d{6}$/);
  });

  it("notifies customer + staff on payment, then once on delivery", async () => {
    const a = await configured();
    const p = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك سنة", price: 245, deliveryMode: "manual" });
    // log in (code captured from the WhatsApp call)
    const { c: cu } = await customer();
    const code = messages()[0]!.params[0];
    const ch = (await env.DB.prepare("SELECT id FROM otp_challenges ORDER BY created_at DESC LIMIT 1").first<{ id: string }>())!.id;
    expect((await cu.post("/v1/store/auth/otp/verify", { challengeId: ch, code })).status).toBe(200);

    const co = await cu.post("/v1/store/checkout", { items: [{ productId: p.json.id, qty: 1 }] });
    const ref = (await env.DB.prepare("SELECT provider_ref FROM payments LIMIT 1").first<{ provider_ref: string }>())!.provider_ref;
    sent = [];
    await client().post(`/v1/store/test-pay/${ref}/complete`);
    await cu.get(`/v1/store/orders/${co.json.number}`); // triggers settlement
    await cu.get(`/v1/store/orders/${co.json.number}`); // second check must not resend
    expect(messages()).toEqual([
      { to: "966551234567", template: "yuki_order_received", params: ["يوكي ستور", String(co.json.number), "245.00"] },
      { to: "966500000001", template: "yuki_admin_new_order", params: [String(co.json.number), "245.00", "بانتظار التسليم"] },
    ]);

    sent = [];
    const order = (await a.get("/v1/admin/orders")).json.items[0];
    const unit = (await a.get(`/v1/admin/orders/${order.id}`)).json.items[0].units[0];
    await a.post(`/v1/admin/orders/${order.id}/units/${unit.id}/deliver`, { data: "user: a / pass: b" });
    await a.post(`/v1/admin/orders/${order.id}/units/${unit.id}/deliver`, { data: "corrected" }); // edit after delivery
    const m = messages();
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ template: "yuki_order_delivered", params: [String(co.json.number)] });
    // delivered data is never sent over WhatsApp
    expect(JSON.stringify(sent)).not.toContain("pass: b");
  });

  it("does nothing when WhatsApp is disabled, and staff without owner role cannot change it", async () => {
    const { c: a } = await setupOwner();
    const r = await customer("0559990000");
    expect(r.r.json.channel).toBe("console");
    expect(sent).toHaveLength(0);
    const role = await a.post("/v1/admin/roles", { name: "إعدادات", permissions: ["settings.edit"] });
    const st = await a.post("/v1/admin/staff", { name: "موظف", email: "s@yuki.test", roleId: role.json.id });
    const { loginStaff } = await import("./helpers");
    const emp = await loginStaff("s@yuki.test", st.json.tempPassword);
    expect((await emp.put("/v1/admin/whatsapp", { enabled: false, phoneNumberId: "", wabaId: "", storeUrl: "", adminUrl: "", adminPhones: [], events: {}, templates: {} })).status).toBe(403);
  });
});
