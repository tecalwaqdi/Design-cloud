import { env as testEnv } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Env } from "../src/env";
import { buildPurchaseRequest, cookieValue } from "../src/lib/pixels";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

const off = { enabled: false, pixelId: "", testCode: "" };

afterEach(() => vi.restoreAllMocks());

describe("marketing pixels & conversions API", () => {
  it("keeps tokens server-side, exposes only enabled pixel ids, captures attribution and sends Purchase on payment", async () => {
    const { c: a } = await setupOwner();
    await a.put("/v1/admin/settings/payments", { provider: "test" });
    const prod = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك", price: 100, deliveryMode: "none" });

    const put = await a.put("/v1/admin/marketing", {
      meta: { enabled: true, pixelId: "1234567890", token: "META-SECRET", testCode: "TEST1" },
      tiktok: { enabled: true, pixelId: "CTIKTOK123", token: "TT-SECRET" },
      snap: { enabled: true, pixelId: "snap-uuid-1", token: "SNAP-SECRET" },
    });
    expect(put.status).toBe(200);
    const got = (await a.get("/v1/admin/marketing")).json;
    expect(got.settings.meta).toEqual({ enabled: true, pixelId: "1234567890", hasToken: true, testCode: "TEST1" });
    expect(JSON.stringify(got)).not.toContain("SECRET");
    const raw = await env.DB.prepare("SELECT value FROM settings WHERE key='marketing'").first<{ value: string }>();
    expect(raw!.value).not.toContain("SECRET"); // encrypted at rest

    // Omitting the token keeps it; the storefront sees ids only
    await a.put("/v1/admin/marketing", { meta: { enabled: true, pixelId: "1234567890", testCode: "TEST1" }, tiktok: { enabled: true, pixelId: "CTIKTOK123" }, snap: { ...off, pixelId: "snap-uuid-1" } });
    expect((await a.get("/v1/admin/marketing")).json.settings.tiktok.hasToken).toBe(true);
    const boot = (await client().get("/v1/store/bootstrap")).json;
    expect(boot.pixels).toEqual({ meta: "1234567890", tiktok: "CTIKTOK123" });
    expect(JSON.stringify(boot)).not.toContain("SECRET");

    // Checkout stores cookies + click ids
    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0551234567" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode });
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: prod.json.id, qty: 2 }], attribution: { url: "https://yuki-store.com/p/x", ttclid: "TTCLID1", fbc: "fb.1.1.abc", fbp: "fb.1.123.456", ttp: "TTP1" } });
    expect(o.status).toBe(201);
    const attr = await env.DB.prepare("SELECT attribution a FROM orders WHERE number=?").bind(o.json.number).first<{ a: string }>();
    expect(JSON.parse(attr!.a)).toMatchObject({ url: "https://yuki-store.com/p/x", ttclid: "TTCLID1", fbc: "fb.1.1.abc", fbp: "fb.1.123.456", ttp: "TTP1" });

    // Paying sends server events to every enabled platform with a token
    const calls: { url: string; init: RequestInit }[] = [];
    const real = globalThis.fetch;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (/graph\.facebook|business-api\.tiktok|tr\.snapchat/.test(url)) {
        calls.push({ url, init: init! });
        return new Response(url.includes("tiktok") ? '{"code":0,"message":"OK"}' : '{"events_received":1}', { status: 200 });
      }
      return real(input, init);
    });
    const ref = (await env.DB.prepare("SELECT p.provider_ref r FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(o.json.number).first<{ r: string }>())!.r;
    await client().post(`/v1/store/test-pay/${ref}/complete`);
    await cu.get(`/v1/store/orders/${o.json.number}`); // settles (gateway check)
    expect(calls.map((x) => new URL(x.url).host).sort()).toEqual(["business-api.tiktok.com", "graph.facebook.com"]);
    const meta = JSON.parse(String(calls.find((x) => x.url.includes("facebook"))!.init.body));
    expect(meta.test_event_code).toBe("TEST1");
    expect(meta.data[0]).toMatchObject({ event_name: "Purchase", action_source: "website", user_data: { fbp: "fb.1.123.456", fbc: "fb.1.1.abc" }, custom_data: { currency: "SAR", value: 200, num_items: 2 } });
    expect(meta.data[0].user_data.ph[0]).toMatch(/^[0-9a-f]{64}$/);
    const tt = calls.find((x) => x.url.includes("tiktok"))!;
    expect((tt.init.headers as Record<string, string>)["Access-Token"]).toBe("TT-SECRET");
    expect(JSON.parse(String(tt.init.body)).data[0]).toMatchObject({ event: "CompletePayment", user: { ttclid: "TTCLID1", ttp: "TTP1" }, properties: { value: 200 } });
    const log = (await a.get("/v1/admin/marketing")).json.log;
    expect(log.filter((l: any) => l.ok)).toHaveLength(2);
  });

  it("reads pixel cookies", () => {
    expect(cookieValue("a=1; _fbp=fb.1.123.456; _ttp=TTP1", "_fbp")).toBe("fb.1.123.456");
    expect(cookieValue("a=1", "_ttp")).toBeUndefined();
  });

  it("builds a Snapchat v3 purchase with hashed phone", async () => {
    const req = await buildPurchaseRequest("snap", "pix", "tok", "", {
      orderId: "o1", orderNumber: 7, value: 50, currency: "SAR", timeSec: 1, phone: "+966551234567", email: null, customerId: "c1", items: [{ id: "p1", qty: 1, price: 50 }], attr: { ip: "1.2.3.4" },
    });
    expect(req.url).toBe("https://tr.snapchat.com/v3/pix/events?access_token=tok");
    const b = JSON.parse(String(req.init.body));
    expect(b.data[0]).toMatchObject({ event_name: "PURCHASE", action_source: "WEB", event_id: "o1", user_data: { client_ip_address: "1.2.3.4" }, custom_data: { value: 50, currency: "SAR" } });
    // sha256("966551234567")
    const expected = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("966551234567")))].map((x) => x.toString(16).padStart(2, "0")).join("");
    expect(b.data[0].user_data.ph[0]).toBe(expected);
  });
});
