import { env as testEnv } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

async function customer(phone = "0551234567") {
  const c = client();
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  await c.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "ريم" });
  return c;
}
async function store() {
  const { c: a } = await setupOwner();
  await a.put("/v1/admin/settings/payments", { provider: "test" });
  const cat = await a.post("/v1/admin/categories", { nameAr: "هولك", nameEn: "hulk" });
  const hulk = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك سنة", price: 200, cost: 100, deliveryMode: "manual", categoryIds: [cat.json.id] });
  const other = await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "خدمة أخرى", price: 50, deliveryMode: "none" });
  return { a, hulk: hulk.json.id as string, other: other.json.id as string, cat: cat.json.id as string };
}
async function pay(number: number) {
  const ref = (await env.DB.prepare("SELECT p.provider_ref r FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(number).first<{ r: string }>())!.r;
  await client().post(`/v1/store/test-pay/${ref}/complete`);
}

describe("coupons", () => {
  it("applies limits server-side and counts usage only when paid", async () => {
    const { a, hulk, other, cat } = await store();
    expect((await a.post("/v1/admin/coupons", { code: "yuki20", kind: "percent", value: 20, maxDiscount: 30, categoryIds: [cat], perCustomerLimit: 1 })).status).toBe(201);
    expect((await a.post("/v1/admin/coupons", { code: "YUKI20", kind: "fixed", value: 5 })).status).toBe(409);
    await a.post("/v1/admin/coupons", { code: "BIG", kind: "fixed", value: 10, minSubtotal: 500 });
    await a.post("/v1/admin/coupons", { code: "FIRST", kind: "fixed", value: 15, firstOrderOnly: true });
    const cu = await customer();
    const items = [{ productId: hulk, qty: 1 }, { productId: other, qty: 1 }];
    // 20% of the hulk line only (200) = 40 → capped at 30
    const q = await cu.post("/v1/store/cart/quote", { items, couponCode: " yuki20 " });
    expect(q.json).toMatchObject({ subtotal: 250, discount: 30, total: 220, coupon: { ok: true, code: "YUKI20" } });
    expect((await cu.post("/v1/store/cart/quote", { items, couponCode: "BIG" })).json.coupon.error).toContain("الحد الأدنى");
    expect((await cu.post("/v1/store/cart/quote", { items, couponCode: "NOPE" })).json.coupon.error).toBe("الكوبون غير صحيح");
    expect((await client().post("/v1/store/cart/quote", { items, couponCode: "YUKI20" })).json.coupon.error).toContain("سجّل الدخول");
    expect((await cu.post("/v1/store/checkout", { items, couponCode: "NOPE" })).status).toBe(422);

    const o1 = await cu.post("/v1/store/checkout", { items, couponCode: "YUKI20" });
    expect(o1.json.total).toBe(220);
    // unpaid order does not consume the coupon
    expect((await a.get("/v1/admin/coupons")).json.find((c: any) => c.code === "YUKI20").usedCount).toBe(0);
    await pay(o1.json.number);
    await cu.get(`/v1/store/orders/${o1.json.number}`);
    const yc = (await a.get("/v1/admin/coupons")).json.find((c: any) => c.code === "YUKI20");
    expect(yc).toMatchObject({ usedCount: 1, orders: 1, discountGiven: 30 });
    // per-customer limit and first-order-only now block
    expect((await cu.post("/v1/store/cart/quote", { items, couponCode: "YUKI20" })).json.coupon.error).toContain("مسبقًا");
    expect((await cu.post("/v1/store/cart/quote", { items, couponCode: "FIRST" })).json.coupon.error).toContain("الأول");
    expect((await cu.get(`/v1/store/orders/${o1.json.number}`)).json).toMatchObject({ discount: 30, couponCode: "YUKI20" });
  });
});

describe("reviews", () => {
  it("accepts verified reviews after delivery, moderates low ratings, and imports history", async () => {
    const { a, hulk } = await store();
    const cu = await customer();
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: hulk, qty: 1 }] });
    expect((await cu.post(`/v1/store/orders/${o.json.number}/reviews`, { items: [{ productId: hulk, rating: 5 }] })).status).toBe(409); // not delivered
    await pay(o.json.number);
    await cu.get(`/v1/store/orders/${o.json.number}`);
    const id = (await a.get("/v1/admin/orders")).json.items[0].id;
    const unit = (await a.get(`/v1/admin/orders/${id}`)).json.items[0].units[0];
    await a.post(`/v1/admin/orders/${id}/units/${unit.id}/deliver`, { data: "x" });

    const rv = await cu.post(`/v1/store/orders/${o.json.number}/reviews`, { items: [{ productId: hulk, rating: 5, body: "ممتاز وسريع" }], store: { rating: 3, body: "جيد" } });
    expect(rv.json.added).toBe(2);
    expect((await cu.post(`/v1/store/orders/${o.json.number}/reviews`, { items: [{ productId: hulk, rating: 1 }] })).json.added).toBe(0); // once per product
    const pub = await client().get(`/v1/store/reviews?productId=${hulk}`);
    expect(pub.json).toMatchObject({ count: 1, average: 5 });
    expect(pub.json.items[0]).toMatchObject({ author: "ريم", verified: true, body: "ممتاز وسريع" });
    const page = await client().get("/v1/store/products/" + (await a.get(`/v1/admin/products/${hulk}`)).json.slug);
    expect(page.json).toMatchObject({ rating: 5, ratingCount: 1 });

    // store review (3★) waits for moderation
    expect((await client().get("/v1/store/reviews")).json.count).toBe(1);
    const pending = (await a.get("/v1/admin/reviews?status=pending")).json.items;
    expect(pending).toHaveLength(1);
    await a.patch(`/v1/admin/reviews/${pending[0].id}`, { status: "published", reply: "شكرًا لك" });
    expect((await client().get("/v1/store/reviews")).json.items.find((r: any) => r.productId === null).reply).toBe("شكرًا لك");

    // import from Salla: matched by Salla product id, idempotent
    await env.DB.prepare("UPDATE products SET legacy_id='809089306' WHERE id=?").bind(hulk).run();
    const rows = [
      { externalId: "s1", productLegacyId: "809089306", author: "محمد الزهراني", rating: 5, body: "اسرع شي" },
      { externalId: "s2", productLegacyId: "999", author: "x", rating: 4 },
      { externalId: "s3", author: "سارة", rating: 4, body: "متجر رائع" },
    ];
    expect((await a.post("/v1/admin/reviews/import", { rows })).json).toEqual({ added: 2, duplicates: 0, unmatched: ["s2"] });
    expect((await a.post("/v1/admin/reviews/import", { rows })).json).toMatchObject({ added: 0, duplicates: 2 });
    expect((await client().get(`/v1/store/reviews?productId=${hulk}`)).json).toMatchObject({ count: 2, average: 5 });
  });
});

describe("abandoned carts & reports", () => {
  it("tracks carts, builds the WhatsApp reminder + coupon, and counts recovered orders", async () => {
    const { a, hulk } = await store();
    const cu = await customer();
    await cu.post("/v1/store/cart/sync", { items: [{ productId: hulk, qty: 2 }] });
    expect((await a.get("/v1/admin/carts/abandoned")).json.items).toHaveLength(0); // still fresh
    await env.DB.prepare("UPDATE carts SET updated_at=?").bind(Date.now() - 2 * 3600_000).run();
    const list = (await a.get("/v1/admin/carts/abandoned")).json;
    expect(list.items[0]).toMatchObject({ name: "ريم", value: 400, items: [{ name: "هولك سنة", qty: 2 }] });
    const cid = list.items[0].customerId;
    const coupon = await a.post(`/v1/admin/carts/${cid}/coupon`, { kind: "percent", value: 10, days: 2 });
    expect(coupon.json.code).toMatch(/^BACK-/);
    const rem = await a.post(`/v1/admin/carts/${cid}/remind`, { storeUrl: "https://yuki-store.com" });
    expect(rem.json.whatsappUrl).toMatch(/^https:\/\/wa\.me\/966551234567\?text=/);
    expect(rem.json.text).toContain(coupon.json.code);
    const token = rem.json.link.split("/r/")[1];
    const rec = await client().get(`/v1/store/cart/recover/${token}`);
    expect(rec.json).toMatchObject({ items: [{ productId: hulk, qty: 2 }], coupon: coupon.json.code });
    expect((await client().get(`/v1/store/cart/recover/${cid}.forged`)).status).toBe(404);

    const o = await cu.post("/v1/store/checkout", { items: [{ productId: hulk, qty: 2 }], couponCode: coupon.json.code });
    expect(o.json.total).toBe(360);
    await pay(o.json.number);
    await cu.get(`/v1/store/orders/${o.json.number}`);
    const after = (await a.get("/v1/admin/carts/abandoned")).json;
    expect(after.items).toHaveLength(0);
    expect(after.stats).toMatchObject({ recovered30d: 1, recoveredRevenue30d: 360 });

    const rep = (await a.get("/v1/admin/reports/sales?days=30")).json;
    expect(rep.totals).toMatchObject({ orders: 1, revenue: 360, discounts: 40, customers: 1, avgOrder: 360, fees: 15.4, netProfit: 144.6 }); // 360 − cost 200 − gateway fee (4% + 1)
    expect(rep.topProducts[0]).toMatchObject({ name: "هولك سنة", qty: 2, revenue: 400 });
    const ov = (await a.get("/v1/admin/dashboard/overview?days=7")).json;
    expect(ov.kpis.revenue).toMatchObject({ value: 360, change: 100 });
    expect(ov.kpis.orders.value).toBe(1);
    expect(ov.today).toMatchObject({ orders: 1, revenue: 360 });
    expect(ov.series).toHaveLength(7);
    expect(ov.series.reduce((s: number, d: { revenue: number }) => s + d.revenue, 0)).toBe(360);
    expect(ov.topProducts[0]).toMatchObject({ name: "هولك سنة", qty: 2 });
    expect(ov.recentOrders[0]).toMatchObject({ customer: "ريم", total: 360 });
    expect(ov.attention).toMatchObject({ unpaid: 0, carts: 0 });
    const { SELF } = await import("cloudflare:test");
    const csv = await a.get("/v1/admin/orders-export.csv");
    expect(csv.status).toBe(200);
    expect(SELF).toBeDefined();
  });
});

describe("category reviews", () => {
  it("lists reviews of products in a category and its sub-categories", async () => {
    const { c: a } = await setupOwner();
    const parent = (await a.post("/v1/admin/categories", { nameAr: "ترفيه", slug: "fun" })).json.id;
    const hulk = (await a.post("/v1/admin/categories", { nameAr: "هولك", slug: "hulk", parentId: parent })).json.id;
    const p1 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك شهر", price: 10, deliveryMode: "none", categoryIds: [hulk] })).json.id;
    const p2 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "أخرى", price: 10, deliveryMode: "none" })).json.id;
    const imp = await a.post("/v1/admin/reviews/import", { rows: [
      { externalId: "r1", productId: p1, author: "أ", rating: 5, body: "ممتاز" },
      { externalId: "r2", productId: p1, author: "ب", rating: 4, body: "جيد" },
      { externalId: "r3", productId: p2, author: "ج", rating: 1, body: "ليس من هولك" },
      { externalId: "r4", productId: null, author: "د", rating: 5, body: "متجر رائع" },
    ] });
    expect(imp.status).toBe(200);
    const r = (await client().get("/v1/store/reviews?category=hulk&limit=10")).json;
    expect(r).toMatchObject({ count: 2, average: 4.5 });
    expect(r.items[0].product).toMatchObject({ name: "هولك شهر" });
    expect((await client().get("/v1/store/reviews?category=fun")).json.count).toBe(2); // parent includes sub-categories
    expect((await client().get("/v1/store/reviews?category=x' OR 1=1 --")).json.count).toBe(0);
  });
});
