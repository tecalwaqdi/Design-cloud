import { afterEach, describe, expect, it, vi } from "vitest";
import { client, setupOwner } from "./helpers";

afterEach(() => vi.restoreAllMocks());
const HOST = "https://api-gateway.sandbox.ksa.ngenius-payments.com";

describe("N-Genius embedded card payment (Web SDK hosted session)", () => {
  it("creates the order without a gateway call, pays with a session, handles 3DS, and falls back to the hosted page", async () => {
    const real = globalThis.fetch;
    const key = "c2VydmljZS1hY2NvdW50LWtleS0xMjM0NQ==";
    let sessionState = "AWAIT_3DS";
    let orderState = "STARTED";
    const sessionBodies: any[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.startsWith(HOST)) return real(input, init);
      if (url.endsWith("/identity/auth/access-token")) return Response.json({ access_token: "tok", expires_in: 300 });
      if (/\/orders\/[0-9a-f-]{36}$/.test(url) && !url.includes("ng-")) return Response.json({ message: "nf" }, { status: 404 });
      if (url.endsWith("/payment/hosted-session/sess-0001")) {
        sessionBodies.push(JSON.parse(init!.body as string));
        return Response.json({ reference: "pay-1", orderReference: "ng-ord-1", state: sessionState, amount: { currencyCode: "SAR", value: 2500 }, _links: {} }, { status: 201 });
      }
      if (url.endsWith("/orders/ng-ord-1")) return Response.json({ reference: "ng-ord-1", amount: { currencyCode: "SAR", value: 2500 }, _embedded: { payment: [{ state: orderState, paymentMethod: { name: "MADA" } }] } });
      if (init?.method === "POST" && url.endsWith("/orders")) return Response.json({ reference: "ng-page-1", _links: { payment: { href: "https://paypage.ksa.ngenius-payments.com/v2?code=x" } } }, { status: 201 });
      if (url.endsWith("/orders/ng-page-1")) return Response.json({ reference: "ng-page-1", amount: { currencyCode: "SAR", value: 2500 }, _embedded: { payment: [] } });
      return new Response("unexpected " + url, { status: 500 });
    });

    const { c: a } = await setupOwner();
    expect((await a.put("/v1/admin/settings/payments", { provider: "ngenius", ngeniusApiKey: key, ngeniusOutlet: "out-1", ngeniusEnv: "sandbox", ngeniusSessionKey: "hosted-session-public-key-123456" })).status).toBe(200);
    const cfg = (await client().get("/v1/store/payment-config")).json;
    expect(cfg.embedded).toMatchObject({ apiKey: "hosted-session-public-key-123456", outletRef: "out-1", sdkUrl: "https://paypage.sandbox.ksa.ngenius-payments.com/hosted-sessions/sdk.js" });
    expect(JSON.stringify(cfg)).not.toContain(key);

    const p = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "اشتراك", price: 25, deliveryMode: "manual" })).json.id;
    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0553334466" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "نورة" });
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }], storefrontBase: "https://shop.test" });
    expect(o.status).toBe(201);
    expect(o.json).toMatchObject({ payUrl: null, payPath: `/pay/${o.json.number}` });
    expect((await cu.get(`/v1/store/orders/${o.json.number}`)).json.payPath).toBe(`/pay/${o.json.number}`);

    // Another customer can't pay it
    const other = client();
    const r2 = await other.post("/v1/store/auth/otp/request", { phone: "0553334477" });
    await other.post("/v1/store/auth/otp/verify", { challengeId: r2.json.challengeId, code: r2.json.devCode, name: "خالد" });
    expect((await other.post(`/v1/store/orders/${o.json.number}/pay/session`, { sessionId: "sess-0001" })).status).toBe(404);

    // 3-D Secure needed: response goes back to the browser, order still unpaid
    const s1 = await cu.post(`/v1/store/orders/${o.json.number}/pay/session`, { sessionId: "sess-0001" });
    expect(s1.status).toBe(200);
    expect(s1.json).toMatchObject({ paid: false, payment: { state: "AWAIT_3DS" } });
    expect(sessionBodies[0]).toMatchObject({ action: "PURCHASE", amount: { currencyCode: "SAR", value: 2500 } });

    // After the challenge, the order page check settles it
    orderState = "PURCHASED";
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + 10_000);
    expect((await cu.get(`/v1/store/orders/${o.json.number}`)).json.status).not.toBe("pending_payment");
    // Paid orders can't be paid again
    expect((await cu.post(`/v1/store/orders/${o.json.number}/pay/session`, { sessionId: "sess-0001" })).status).toBe(409);

    // Hosted page fallback on a fresh order
    const o2 = (await cu.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }] })).json;
    const pg = await cu.post(`/v1/store/orders/${o2.number}/pay/page`, { storefrontBase: "https://shop.test" });
    expect(pg.json.url).toBe("https://paypage.ksa.ngenius-payments.com/v2?code=x");
    expect((await cu.post(`/v1/store/orders/${o2.number}/pay/page`, {})).json.url).toBe("https://paypage.ksa.ngenius-payments.com/v2?code=x");
  });
});
