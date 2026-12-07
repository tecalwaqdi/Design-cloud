import { afterEach, describe, expect, it, vi } from "vitest";
import { client, setupOwner } from "./helpers";

afterEach(() => vi.restoreAllMocks());

const HOST = "https://api-gateway.sandbox.ksa.ngenius-payments.com";

describe("N-Genius (Network International) payments", () => {
  it("validates credentials, opens the hosted page and settles a PURCHASED order", async () => {
    const real = globalThis.fetch;
    const calls: { url: string; init: RequestInit }[] = [];
    let state = "STARTED";
    const goodKey = "c2VydmljZS1hY2NvdW50LWtleS0xMjM0NQ==";
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (!url.startsWith(HOST)) return real(input, init);
      calls.push({ url, init: init! });
      const h = init!.headers as Record<string, string>;
      if (url.endsWith("/identity/auth/access-token")) {
        return h.authorization === `Basic ${goodKey}` ? Response.json({ access_token: "tok-1", expires_in: 300 }) : Response.json({ message: "Unauthorized" }, { status: 401 });
      }
      expect(h.authorization).toBe("Bearer tok-1");
      if (url.endsWith("/orders/yuki-credentials-check")) return Response.json({ message: "not found" }, { status: 404 });
      if (init!.method === "POST" && url.endsWith("/transactions/outlets/out-1/orders")) {
        expect(h["content-type"]).toBe("application/vnd.ni-payment.v2+json");
        const b = JSON.parse(init!.body as string);
        expect(b).toMatchObject({ action: "PURCHASE", amount: { currencyCode: "SAR", value: 5000 } });
        expect(b.merchantAttributes.redirectUrl).toMatch(/^https:\/\/shop\.test\/account\/orders\/\d+$/);
        return Response.json({ reference: "ng-ref-1", _links: { payment: { href: "https://paypage.ngenius-payments.com/?code=abc" } } }, { status: 201 });
      }
      if (url.endsWith("/orders/ng-ref-1")) {
        return Response.json({ reference: "ng-ref-1", amount: { currencyCode: "SAR", value: 5000 }, _embedded: { payment: [{ state, paymentMethod: { name: "MADA" } }] } });
      }
      return new Response("unexpected", { status: 500 });
    });

    const { c: a } = await setupOwner();
    // Wrong key is refused before saving
    expect((await a.put("/v1/admin/settings/payments", { provider: "ngenius", ngeniusApiKey: "d3Jvbmcta2V5LXdyb25nLWtleS0xMjM=", ngeniusOutlet: "out-1", ngeniusEnv: "sandbox" })).status).toBe(422);
    expect((await a.put("/v1/admin/settings/payments", { provider: "ngenius", ngeniusApiKey: goodKey, ngeniusOutlet: "out-1", ngeniusEnv: "sandbox" })).status).toBe(200);
    const s = (await a.get("/v1/admin/settings/payments")).json;
    expect(s).toMatchObject({ provider: "ngenius", ngeniusKeyConfigured: true, ngeniusOutlet: "out-1", ngeniusEnv: "sandbox" });
    expect(JSON.stringify(s)).not.toContain(goodKey);

    const p = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "اشتراك", price: 50, deliveryMode: "manual" })).json.id;
    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0553334455" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "سارة" });
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }], storefrontBase: "https://shop.test" });
    expect(o.status).toBe(201);
    expect(o.json.payUrl).toBe("https://paypage.ngenius-payments.com/?code=abc");

    expect((await cu.get(`/v1/store/orders/${o.json.number}`)).json.status).toBe("pending_payment");
    state = "PURCHASED";
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now + 5_000); // past the 3-second gateway throttle
    const after = (await cu.get(`/v1/store/orders/${o.json.number}`)).json;
    expect(after.status).not.toBe("pending_payment");
    expect(calls.filter((x) => x.url.endsWith("/access-token")).length).toBeLessThanOrEqual(3); // tokens are reused
  });
});
