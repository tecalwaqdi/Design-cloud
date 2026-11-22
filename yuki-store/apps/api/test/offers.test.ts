import { env as testEnv } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

async function store() {
  const { c: a } = await setupOwner();
  await a.put("/v1/admin/settings/payments", { provider: "test" });
  const cat = await a.post("/v1/admin/categories", { nameAr: "هولك", nameEn: "hulk" });
  const hulk = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك سنة", price: 100, deliveryMode: "none", categoryIds: [cat.json.id] })).json.id as string;
  const other = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "سناب", price: 50, deliveryMode: "none" })).json.id as string;
  const cu = client();
  const r = await cu.post("/v1/store/auth/otp/request", { phone: "0551234567" });
  await cu.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode });
  return { a, cu, hulk, other, cat: cat.json.id as string };
}

describe("automatic offers", () => {
  it("applies the best live offer, respects scope/thresholds/schedule, and badges products", async () => {
    const { a, cu, hulk, other, cat } = await store();
    const sale = await a.post("/v1/admin/offers", { name: "تخفيضات هولك", kind: "sale", discountType: "percent", value: 10, categoryIds: [cat] });
    expect(sale.status).toBe(201);
    expect(sale.json).toMatchObject({ label: "خصم 10%", state: "live" });
    await a.post("/v1/admin/offers", { name: "اشترِ 3", kind: "qty", discountType: "percent", value: 20, minQty: 3 });
    await a.post("/v1/admin/offers", { name: "فوق 400", kind: "cart", discountType: "fixed", value: 60, minSubtotal: 400 });
    await a.post("/v1/admin/offers", { name: "مستقبلي", kind: "sale", discountType: "percent", value: 50, startsAt: Date.now() + 86400_000 });
    expect((await a.post("/v1/admin/offers", { name: "خطأ", kind: "qty", discountType: "percent", value: 10 })).status).toBe(422);

    // 1 hulk: only the category sale applies → 10
    let q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 1 }, { productId: other, qty: 1 }] })).json;
    expect(q).toMatchObject({ subtotal: 150, discount: 10, total: 140, offer: { name: "تخفيضات هولك", discount: 10 } });
    // 3 units (2 hulk + 1 other = 250): qty 20% = 50 beats sale (20)
    q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 2 }, { productId: other, qty: 1 }] })).json;
    expect(q).toMatchObject({ subtotal: 250, discount: 50, offer: { name: "اشترِ 3" } });
    // 5 hulk = 500: qty 20% = 100 beats cart 60
    q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 5 }] })).json;
    expect(q.offer).toMatchObject({ name: "اشترِ 3", discount: 100 });

    // Coupons stack by default; a non-stacking offer keeps the better of the two
    await a.post("/v1/admin/coupons", { code: "PLUS5", kind: "fixed", value: 5 });
    q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 1 }], couponCode: "PLUS5" })).json;
    expect(q).toMatchObject({ discount: 15, total: 85, coupon: { ok: true }, offer: { discount: 10 } });
    await a.put(`/v1/admin/offers/${sale.json.id}`, { name: "تخفيضات هولك", kind: "sale", discountType: "percent", value: 10, categoryIds: [cat], stackWithCoupon: false });
    q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 1 }], couponCode: "PLUS5" })).json;
    expect(q.coupon).toMatchObject({ ok: false });
    expect(q.coupon.error).toContain("تخفيضات هولك");
    await a.post("/v1/admin/coupons", { code: "BIG30", kind: "fixed", value: 30 });
    q = (await cu.post("/v1/store/cart/quote", { items: [{ productId: hulk, qty: 1 }], couponCode: "BIG30" })).json;
    expect(q).toMatchObject({ discount: 30, coupon: { ok: true }, offer: null });

    // Storefront badges on cards and product page
    const list = (await client().get("/v1/store/products")).json.items;
    expect(list.find((p: any) => p.id === hulk).offer).toBe("خصم 10%");
    expect(list.find((p: any) => p.id === other).offer).toBe("اشترِ 3 ووفّر 20%"); // qty offer covers everything

    // Order stores the offer; coupon redemption counts only the coupon part
    const o = await cu.post("/v1/store/checkout", { items: [{ productId: hulk, qty: 3 }], couponCode: "BIG30" });
    expect(o.status).toBe(201);
    const row = await env.DB.prepare("SELECT offer_name, offer_discount_halalas d, discount_halalas t FROM orders WHERE number=?").bind(o.json.number).first<{ offer_name: string; d: number; t: number }>();
    expect(row).toMatchObject({ offer_name: "اشترِ 3", d: 6000, t: 9000 }); // 20% of 300 + coupon 30
    const ref = (await env.DB.prepare("SELECT p.provider_ref r FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(o.json.number).first<{ r: string }>())!.r;
    await client().post(`/v1/store/test-pay/${ref}/complete`);
    await cu.get(`/v1/store/orders/${o.json.number}`);
    const big = (await a.get("/v1/admin/coupons")).json.find((x: any) => x.code === "BIG30");
    expect(big.discountGiven).toBe(30);
    const offers = (await a.get("/v1/admin/offers")).json;
    expect(offers.find((x: any) => x.name === "اشترِ 3")).toMatchObject({ orders: 1, discountGiven: 60 });
    expect(offers.find((x: any) => x.name === "مستقبلي").state).toBe("scheduled");
  });
});
