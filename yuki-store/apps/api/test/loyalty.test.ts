import { env as testEnv } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import type { Env } from "../src/env";
import { client, setupOwner } from "./helpers";
const env = testEnv as unknown as Env;

async function login(phone: string, ref?: string) {
  const c = client();
  if (ref) c.jar.set("yk_ref", ref);
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  await c.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "عميل" });
  return c;
}
async function payOrder(cu: ReturnType<typeof client>, number: number) {
  const ref = (await env.DB.prepare("SELECT p.provider_ref r FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.number=?").bind(number).first<{ r: string }>())!.r;
  await client().post(`/v1/store/test-pay/${ref}/complete`);
  await cu.get(`/v1/store/orders/${number}`);
}

describe("loyalty & referrals", () => {
  it("earns on paid orders, redeems with caps, rewards referrals once, reverses on refund", async () => {
    const { c: a } = await setupOwner();
    await a.put("/v1/admin/settings/payments", { provider: "test" });
    const p = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك", price: 100, deliveryMode: "none" })).json.id;
    // Disabled by default: no points in quotes or bootstrap
    expect((await client().get("/v1/store/bootstrap")).json.loyalty.enabled).toBe(false);
    await a.put("/v1/admin/loyalty", { enabled: true, earnPerSar: 2, pointValueHalalas: 10, minRedeem: 100, maxRedeemPercent: 50, referral: { enabled: true, referrerPoints: 300, refereePoints: 150 } });

    const sara = await login("0551000001");
    const code = (await sara.get("/v1/store/loyalty")).json.referral.code;
    const o1 = await sara.post("/v1/store/checkout", { items: [{ productId: p, qty: 2 }] });
    expect((await sara.post("/v1/store/cart/quote", { items: [{ productId: p, qty: 1 }] })).json.points).toMatchObject({ available: 0, earn: 200, canUse: false });
    await payOrder(sara, o1.json.number);
    expect((await sara.get("/v1/store/loyalty")).json).toMatchObject({ points: 400, value: 40 }); // 200 SAR × 2

    // Friend joins with Sara's link; first paid order rewards both, second doesn't
    const friend = await login("0551000002", code);
    const f1 = await friend.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }] });
    await payOrder(friend, f1.json.number);
    expect((await sara.get("/v1/store/loyalty")).json).toMatchObject({ points: 700, referral: { invited: 1, converted: 1 } });
    expect((await friend.get("/v1/store/loyalty")).json.points).toBe(200 + 150);
    const f2 = await friend.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }] });
    await payOrder(friend, f2.json.number);
    expect((await sara.get("/v1/store/loyalty")).json.points).toBe(700);

    // Redeem: 700 pts × 0.10 = 70 SAR, but capped at 50% of 100 = 50 SAR → 500 points
    const q = (await sara.post("/v1/store/cart/quote", { items: [{ productId: p, qty: 1 }], usePoints: true })).json;
    expect(q).toMatchObject({ total: 50, discount: 50, points: { used: 500, discount: 50, canUse: true } });
    const o2 = await sara.post("/v1/store/checkout", { items: [{ productId: p, qty: 1 }], usePoints: true });
    expect(o2.json.total).toBe(50);
    // Held points can't be spent again by a parallel order (only 200 left < min 100? → 200 spendable, cap 50 SAR = 500 → uses 200)
    expect((await sara.post("/v1/store/cart/quote", { items: [{ productId: p, qty: 1 }], usePoints: true })).json.points).toMatchObject({ available: 200, used: 200 });
    await payOrder(sara, o2.json.number);
    const after = (await sara.get("/v1/store/loyalty")).json;
    expect(after.points).toBe(700 - 500 + 100); // redeemed 500, earned 2×50
    expect(after.ledger.map((l: any) => l.reason).slice(0, 2).sort()).toEqual(["earn", "redeem"]);

    // Refund reverses both
    const oid = (await env.DB.prepare("SELECT id FROM orders WHERE number=?").bind(o2.json.number).first<{ id: string }>())!.id;
    await a.post(`/v1/admin/orders/${oid}/mark-refunded`, { reason: "طلب العميل" });
    expect((await sara.get("/v1/store/loyalty")).json.points).toBe(700);

    // Admin view + manual adjust
    const adm = (await a.get("/v1/admin/loyalty")).json;
    expect(adm.stats).toMatchObject({ referred: 1, referralsConverted: 1 });
    const found = (await a.get("/v1/admin/loyalty/customer?phone=0551000001")).json;
    expect(found.points).toBe(700);
    expect((await a.post("/v1/admin/loyalty/adjust", { customerId: found.id, delta: -50, note: "تصحيح" })).status).toBe(200);
    expect((await sara.get("/v1/store/loyalty")).json.points).toBe(650);
  });
});
