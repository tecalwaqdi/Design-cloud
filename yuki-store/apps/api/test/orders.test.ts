import { env as testEnv } from "cloudflare:test";
import type { Env } from "../src/env";
const env = testEnv as unknown as Env;
import { describe, expect, it } from "vitest";
import { checkPayment, settlePaid } from "../src/lib/orders";
import { zeroProvider } from "../src/lib/payments";
import { client, setupOwner } from "./helpers";

async function customer(phone = "0551234567") {
  const c = client();
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  await c.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "عميل" });
  return c;
}

async function setupStore() {
  const { c: a } = await setupOwner();
  expect((await a.put("/v1/admin/settings/payments", { provider: "test" })).status).toBe(200);
  const auto = await a.post("/v1/admin/products", { type: "digital_code", status: "active", nameAr: "كود آلي", price: 50, cost: 30, deliveryMode: "automatic" });
  const manual = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "اشتراك يدوي", price: 99, deliveryMode: "manual" });
  const imp = await a.post(`/v1/admin/products/${auto.json.id}/codes`, { text: "CODE-AAA-111\nCODE-BBB-222\nCODE-AAA-111\n\nCODE-CCC-333" });
  expect(imp.json).toMatchObject({ added: 3, duplicates: 1 });
  // re-import of an existing code is rejected
  expect((await a.post(`/v1/admin/products/${auto.json.id}/codes`, { text: "CODE-BBB-222" })).json.added).toBe(0);
  return { a, auto: auto.json.id as string, manual: manual.json.id as string };
}

const payRef = async (orderNumber: number) =>
  (await env.DB.prepare("SELECT p.id, p.provider_ref FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(orderNumber).first<{ id: string; provider_ref: string }>())!;

describe("checkout, payment & delivery", () => {
  it("runs the full flow: quote → checkout → pay → auto + manual delivery", async () => {
    const { a, auto, manual } = await setupStore();
    const cu = await customer();
    const quote = await cu.post("/v1/store/cart/quote", { items: [{ productId: auto, qty: 2 }, { productId: manual, qty: 1 }] });
    expect(quote.json).toMatchObject({ ok: true, total: 199, vat: 0 });

    expect((await client().post("/v1/store/checkout", { items: [{ productId: auto, qty: 1 }] })).status).toBe(401);
    const co = await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 2 }, { productId: manual, qty: 1 }], storefrontBase: "https://shop.test" });
    expect(co.status).toBe(201);
    expect(co.json.payUrl).toMatch(/^https:\/\/shop\.test\/checkout\/test-pay\?ref=test_/);
    expect(co.json.total).toBe(199);

    const pending = await cu.get(`/v1/store/orders/${co.json.number}`);
    expect(pending.json.status).toBe("pending_payment");
    expect(pending.json.invoicePath).toBeNull();
    expect(pending.json.items.every((i: any) => i.delivered.length === 0)).toBe(true);

    // another customer cannot read it
    expect((await (await customer("0559998888")).get(`/v1/store/orders/${co.json.number}`)).status).toBe(404);

    const ref = (await payRef(co.json.number)).provider_ref;
    expect((await client().post(`/v1/store/test-pay/${ref}/complete`)).json.ok).toBe(true);
    const paid = await cu.get(`/v1/store/orders/${co.json.number}`);
    expect(paid.json.status).toBe("processing"); // manual item still pending

    // invoice: signed public link, refuses a wrong token, shows what was paid
    expect(paid.json.invoicePath).toMatch(new RegExp(`^/invoice/${co.json.number}\\?t=[0-9a-f]{24}$`));
    const inv = await client().get(`/v1/store${paid.json.invoicePath}`);
    expect(inv.status).toBe(200);
    expect(inv.json).toMatchObject({ number: co.json.number, total: 199, subtotal: 199, customer: { name: "عميل" }, payment: { amount: 199 } });
    expect(inv.json.items).toHaveLength(2);
    expect((await client().get(`/v1/store/invoice/${co.json.number}?t=${"0".repeat(24)}`)).status).toBe(404);
    expect((await client().get(`/v1/store/invoice/${co.json.number}`)).status).toBe(404);
    const autoItem = paid.json.items.find((i: any) => i.deliveryMode === "automatic");
    expect(autoItem.delivered).toEqual(["CODE-AAA-111", "CODE-BBB-222"]);

    // staff delivers the manual item
    const list = await a.get("/v1/admin/orders?status=processing");
    const detail = await a.get(`/v1/admin/orders/${list.json.items[0].id}`);
    const manualUnit = detail.json.items.find((i: any) => i.deliveryMode === "manual").units[0];
    expect(manualUnit.status).toBe("pending");
    expect((await a.post(`/v1/admin/orders/${detail.json.id}/units/${manualUnit.id}/deliver`, { data: "user: yuki\npass: 1234" })).status).toBe(200);
    const done = await cu.get(`/v1/store/orders/${co.json.number}`);
    expect(done.json.status).toBe("delivered");
    expect(done.json.items.find((i: any) => i.deliveryMode === "manual").delivered).toEqual(["user: yuki\npass: 1234"]);

    // stock counters & dashboard
    expect((await a.get(`/v1/admin/products/${auto}/codes`)).json.counts).toEqual({ available: 1, delivered: 2 });
    const sum = await a.get("/v1/admin/sales-summary");
    expect(sum.json).toMatchObject({ orders30d: 1, revenue30d: 199, cost30d: 60 });
    // codes are encrypted at rest
    const raw = await env.DB.prepare("SELECT payload_enc FROM code_stock LIMIT 1").first<{ payload_enc: string }>();
    expect(raw!.payload_enc).not.toContain("CODE");
  });

  it("settles a payment exactly once even when checked concurrently", async () => {
    const { auto } = await setupStore();
    const cu = await customer();
    const co = await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 1 }] });
    const p = await payRef(co.json.number);
    await client().post(`/v1/store/test-pay/${p.provider_ref}/complete`);
    const results = await Promise.all([checkPayment(env, p.id), checkPayment(env, p.id), checkPayment(env, p.id)]);
    expect(results.filter((r) => r === "paid")).toHaveLength(1);
    const delivered = await env.DB.prepare("SELECT count(*) n FROM code_stock WHERE status='delivered'").first<{ n: number }>();
    expect(delivered!.n).toBe(1);
    const units = await env.DB.prepare("SELECT count(*) n FROM order_units").first<{ n: number }>();
    expect(units!.n).toBe(1);
  });

  it("refuses to settle when the paid amount does not match", async () => {
    const { auto } = await setupStore();
    const cu = await customer();
    const co = await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 1 }] });
    const p = await payRef(co.json.number);
    expect(await settlePaid(env, p.id, { paid: true, amountHalalas: 100, currency: "SAR", raw: {} })).toBe("mismatch");
    expect((await cu.get(`/v1/store/orders/${co.json.number}`)).json.status).toBe("pending_payment");
    const codes = await env.DB.prepare("SELECT count(*) n FROM code_stock WHERE status='delivered'").first<{ n: number }>();
    expect(codes!.n).toBe(0);
  });

  it("blocks checkout beyond stock, and restocking unblocks orders waiting for codes", async () => {
    const { a, auto } = await setupStore();
    const cu = await customer();
    expect((await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 4 }] })).status).toBe(409);
    // two orders race for the last codes: second one ends up waiting
    const o1 = await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 3 }] });
    const o2 = await cu.post("/v1/store/checkout", { items: [{ productId: auto, qty: 1 }] });
    for (const o of [o1, o2]) await client().post(`/v1/store/test-pay/${(await payRef(o.json.number)).provider_ref}/complete`);
    expect((await cu.get(`/v1/store/orders/${o1.json.number}`)).json.status).toBe("delivered");
    expect((await cu.get(`/v1/store/orders/${o2.json.number}`)).json.status).toBe("processing");
    const restock = await a.post(`/v1/admin/products/${auto}/codes`, { text: "CODE-NEW-999" });
    expect(restock.json.unblockedOrders).toBe(1);
    const o2b = await cu.get(`/v1/store/orders/${o2.json.number}`);
    expect(o2b.json.status).toBe("delivered");
    expect(o2b.json.items[0].delivered).toEqual(["CODE-NEW-999"]);
  });

  it("is unavailable until a payment provider is configured, and cancel/refund follow state rules", async () => {
    const { c: a } = await setupOwner();
    const p = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "خدمة", price: 10, deliveryMode: "manual" });
    const cu = await customer();
    expect((await cu.post("/v1/store/checkout", { items: [{ productId: p.json.id, qty: 1 }] })).status).toBe(503);
    await a.put("/v1/admin/settings/payments", { provider: "test" });
    const co = await cu.post("/v1/store/checkout", { items: [{ productId: p.json.id, qty: 1 }] });
    const id = (await a.get("/v1/admin/orders")).json.items[0].id;
    expect((await a.post(`/v1/admin/orders/${id}/mark-refunded`, { reason: "اختبار" })).status).toBe(409); // unpaid
    expect((await a.post(`/v1/admin/orders/${id}/cancel`, { reason: "طلب العميل" })).status).toBe(200);
    expect((await cu.get(`/v1/store/orders/${co.json.number}`)).json.status).toBe("cancelled");
  });
});

describe("Zero (00pays) provider", () => {
  it("creates a one-time quick paylink and maps the status response", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      if (init.method === "POST") return Response.json({ status: "ok", data: { paylinkId: "abc123", url: "https://00pays.com/paylink/abc123" } }, { status: 201 });
      return Response.json({ status: "ok", data: { paylinkId: "abc123", paymentStatus: "paid", amount: 199, currency: "SAR", orderId: 777, payment: { method: "card", cardType: "mada", isMada: true, fee: 8.96, net: 190.04 } } });
    }) as unknown as typeof fetch;
    const z = zeroProvider("zk_test_key", fake);
    const r = await z.createCheckout({ orderId: "o1", orderNumber: 10001, amountHalalas: 19900, title: "طلب #10001", customer: { phone: "+966551234567", name: "سارة" } });
    expect(r).toEqual({ ref: "abc123", url: "https://00pays.com/paylink/abc123" });
    expect(calls[0]!.url).toBe("https://zero.com.sa/api/v1/paylinks/quick");
    expect((calls[0]!.init.headers as Record<string, string>)["x-api-key"]).toBe("zk_test_key");
    expect(JSON.parse(calls[0]!.init.body as string)).toMatchObject({ title: "طلب #10001", amount: 199, currency: "SAR", metadata: { yukiOrderId: "o1", yukiOrderNumber: 10001 } });
    const st = await z.getStatus("abc123");
    expect(st).toMatchObject({ paid: true, amountHalalas: 19900, currency: "SAR", method: "card:mada", feeHalalas: 896, providerOrderId: "777" });
    expect(calls[1]!.url).toBe("https://zero.com.sa/api/v1/paylinks/abc123/status");
  });
});

describe("product options, customer inputs & legacy links", () => {
  it("prices by the chosen option, requires inputs, and keeps them on the order", async () => {
    const { c: a } = await setupOwner();
    await a.put("/v1/admin/settings/payments", { provider: "test" });
    expect((await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "بلا سعر", price: 0 })).status).toBe(422);
    const p = await a.post("/v1/admin/products", {
      type: "service", status: "active", nameAr: "زيادة لايكات", price: 0, deliveryMode: "manual", legacyId: "2146499259",
      optionName: "اختر العدد", options: [{ label: "1000 لايك", price: 10 }, { label: "5000 لايك", price: 36 }],
      inputFields: [{ label: "رابط المنشور", required: true }],
    });
    expect(p.status).toBe(201);
    const full = (await a.get(`/v1/admin/products/${p.json.id}`)).json;
    expect(full.price).toBe(10);
    const [o1, o2] = full.options;
    const field = full.inputFields[0].id;

    const s = client();
    const page = (await s.get(`/v1/store/products/${full.slug}`)).json;
    expect(page.options.map((o: any) => o.price)).toEqual([10, 36]);
    const noOpt = await s.post("/v1/store/cart/quote", { items: [{ productId: p.json.id, qty: 1 }] });
    expect(noOpt.json.lines[0].problem).toBe("اختر اختر العدد");
    const noField = await s.post("/v1/store/cart/quote", { items: [{ productId: p.json.id, qty: 1, optionId: o2.id }] });
    expect(noField.json.lines[0].problem).toBe("أدخل: رابط المنشور");
    const ok = await s.post("/v1/store/cart/quote", { items: [{ productId: p.json.id, qty: 2, optionId: o2.id, fields: { [field]: "https://instagram.com/p/x" } }, { productId: p.json.id, qty: 1, optionId: o1.id, fields: { [field]: "https://instagram.com/p/y" } }] });
    expect(ok.json).toMatchObject({ ok: true, total: 82 });

    const cu = client();
    const r = await cu.post("/v1/store/auth/otp/request", { phone: "0551112233" });
    await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode });
    const co = await cu.post("/v1/store/checkout", { items: [{ productId: p.json.id, qty: 1, optionId: o2.id, fields: { [field]: "https://instagram.com/p/x" } }] });
    expect(co.json.total).toBe(36);
    const ord = (await cu.get(`/v1/store/orders/${co.json.number}`)).json;
    expect(ord.items[0]).toMatchObject({ optionLabel: "5000 لايك", fields: [{ label: "رابط المنشور", value: "https://instagram.com/p/x" }] });

    // old Salla URL → new product URL
    const red = await s.get(`/v1/store/redirect?path=${encodeURIComponent("/ar/زيادة-لايكات-الانستقرام/p2146499259")}`);
    expect(red.json.to).toBe(`/p/${encodeURIComponent(full.slug)}`);
  });
});
