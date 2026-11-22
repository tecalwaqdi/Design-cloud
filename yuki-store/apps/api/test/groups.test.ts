import { describe, expect, it } from "vitest";
import { client, setupOwner } from "./helpers";

async function login(phone: string) {
  const c = client();
  const r = await c.post("/v1/store/auth/otp/request", { phone });
  await c.post("/v1/store/auth/otp/verify", { challengeId: r.json.challengeId, code: r.json.devCode, name: "عميل" });
  return c;
}

describe("customer groups", () => {
  it("applies the group discount and group-only offers to members only", async () => {
    const { c: a } = await setupOwner();
    const p = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك", price: 100, deliveryMode: "none" })).json.id;
    const vip = await a.post("/v1/admin/customer-groups", { name: "VIP", discountPercent: 10, color: "#111111" });
    expect(vip.status).toBe(201);
    await a.post("/v1/admin/offers", { name: "عرض VIP الخاص", kind: "sale", discountType: "percent", value: 20, groupIds: [vip.json.id], badge: "سري" });

    const member = await login("0552000001");
    const normal = await login("0552000002");
    const ids = (await a.get("/v1/admin/customers")).json.items;
    const memberId = ids.find((x: any) => x.phone.endsWith("001")).id;
    expect((await a.post("/v1/admin/customers/bulk-group", { ids: [memberId], groupId: vip.json.id })).status).toBe(200);

    const items = [{ productId: p, qty: 2 }];
    // normal customer: nothing
    expect((await normal.post("/v1/store/cart/quote", { items })).json).toMatchObject({ discount: 0, group: null, offer: null });
    // member: group 10% (20) + VIP-only offer 20% (40)
    expect((await member.post("/v1/store/cart/quote", { items })).json).toMatchObject({ subtotal: 200, discount: 60, total: 140, group: { name: "VIP", percent: 10, discount: 20 }, offer: { name: "عرض VIP الخاص" } });
    expect((await member.get("/v1/store/auth/me")).json.group).toMatchObject({ name: "VIP", discountPercent: 10 });
    // group-only offers never show as public badges
    expect((await client().get("/v1/store/products")).json.items[0].offer).toBeUndefined();

    const groups = (await a.get("/v1/admin/customer-groups")).json;
    expect(groups[0]).toMatchObject({ name: "VIP", members: 1 });
    expect((await a.get(`/v1/admin/customers?group=${vip.json.id}`)).json.total).toBe(1);
    expect((await a.get("/v1/admin/customers?group=none")).json.total).toBe(1);

    await a.del(`/v1/admin/customer-groups/${vip.json.id}`);
    expect((await member.post("/v1/store/cart/quote", { items })).json.group).toBeNull();
  });
});
