import { env as testEnv } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { __setWaFetch } from "../src/lib/whatsapp";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

type Sent = { url: string; body: any };
const APP_SECRET = "0123456789abcdef0123456789abcdef";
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
    enabled: true, phoneNumberId: "1234567890", wabaId: "9876543210", accessToken: "EAAG-test-token-1234567890", appSecret: APP_SECRET,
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
      { to: "966500000001", template: "yuki_admin_new_order", params: [String(co.json.number), "عميل", "هولك سنة", "245.00", "بانتظار التسليم"] },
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

async function sign(raw: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(APP_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  return "sha256=" + [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function inbound(from: string, text: string, id = `wamid.${crypto.randomUUID()}`, signed = true) {
  const { SELF } = await import("cloudflare:test");
  const raw = JSON.stringify({ entry: [{ changes: [{ value: { contacts: [{ wa_id: from, profile: { name: "سارة" } }], messages: [{ id, from, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: text } }] } }] }] });
  return SELF.fetch("https://api.test/v1/webhooks/whatsapp", { method: "POST", headers: { "content-type": "application/json", "x-hub-signature-256": signed ? await sign(raw) : "sha256=00" }, body: raw });
}
async function verifyWebhook(a: ReturnType<typeof client>) {
  const s = (await a.get("/v1/admin/whatsapp")).json;
  const { SELF } = await import("cloudflare:test");
  const r = await SELF.fetch(`https://api.test/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=${s.verifyToken}&hub.challenge=42`);
  expect(await r.text()).toBe("42");
  expect((await SELF.fetch("https://api.test/v1/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1")).status).toBe(403);
}

describe("free WhatsApp login (customer sends the code) & 24h window", () => {
  it("logs in from WhatsApp, rejects forged webhooks, and is idempotent", async () => {
    const a = await configured();
    expect((await client().get("/v1/store/auth/methods")).json.whatsappInbound).toBe(false); // webhook not verified yet
    await verifyWebhook(a);
    expect((await client().get("/v1/store/auth/methods")).json.whatsappInbound).toBe(true);

    const browser = client();
    const st = await browser.post("/v1/store/auth/wa/start");
    expect(st.json.link).toMatch(/^https:\/\/wa\.me\/966500000000\?text=/);
    expect(decodeURIComponent(st.json.link.split("text=")[1])).toContain(st.json.code);
    expect((await browser.get(`/v1/store/auth/wa/status/${st.json.challengeId}`)).json.status).toBe("pending");

    expect((await inbound("966551234567", st.json.text, "wamid.x", false)).status).toBe(401); // forged
    sent = [];
    expect((await inbound("966551234567", st.json.text, "wamid.1")).status).toBe(200);
    expect((await inbound("966551234567", st.json.text, "wamid.1")).status).toBe(200); // Meta retry
    const replies = sent.filter((x) => x.url.endsWith("/messages")).map((x) => x.body);
    expect(replies).toHaveLength(1);
    expect(replies[0].type).toBe("text"); // free service reply
    expect(replies[0].text.body).toContain("تم التحقق");

    const done = await browser.get(`/v1/store/auth/wa/status/${st.json.challengeId}`);
    expect(done.json).toMatchObject({ status: "ok", isNew: true, customer: { phone: "+966551234567" } });
    expect((await browser.get("/v1/store/auth/me")).json.phone).toBe("+966551234567");
    expect((await client().get(`/v1/store/auth/wa/status/${st.json.challengeId}`)).json.status).toBe("invalid"); // single use

    sent = [];
    await inbound("966551234567", "رمز الدخول: 000000");
    expect(sent.find((x) => x.url.endsWith("/messages"))!.body.text.body).toContain("غير صحيح");
    const stats = (await a.get("/v1/admin/whatsapp")).json.stats30d;
    expect(stats).toMatchObject({ paid: 0, inboundLogins: 1 });
  });

  it("sends order notifications free inside the 24h window, and as paid templates outside it", async () => {
    const a = await configured();
    await verifyWebhook(a);
    const p = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "تايقر", price: 179, deliveryMode: "manual" });
    const browser = client();
    const st = await browser.post("/v1/store/auth/wa/start");
    await inbound("966551234567", st.json.text);
    await browser.get(`/v1/store/auth/wa/status/${st.json.challengeId}`);
    const co = await browser.post("/v1/store/checkout", { items: [{ productId: p.json.id, qty: 1 }] });
    const ref = (await env.DB.prepare("SELECT provider_ref FROM payments LIMIT 1").first<{ provider_ref: string }>())!.provider_ref;
    sent = [];
    await client().post(`/v1/store/test-pay/${ref}/complete`);
    await browser.get(`/v1/store/orders/${co.json.number}`);
    const out = sent.filter((x) => x.url.endsWith("/messages")).map((x) => ({ to: x.body.to, type: x.body.type }));
    expect(out).toEqual([
      { to: "966551234567", type: "text" }, // customer: window open → free
      { to: "966500000001", type: "template" }, // staff never messaged → paid template
    ]);
    const log = await env.DB.prepare("SELECT provider FROM message_log WHERE purpose IN ('order_received','admin_new_order') ORDER BY purpose").all<{ provider: string }>();
    expect(log.results.map((r) => r.provider)).toEqual(["wa_template", "wa_service"]);
  });
});
