import { describe, expect, it } from "vitest";
import { client, setupOwner } from "./helpers";

describe("catalog", () => {
  it("manages categories & products and exposes only active ones to the store", async () => {
    const { c: a } = await setupOwner();
    const cat = await a.post("/v1/admin/categories", { nameAr: "اشتراكات", nameEn: "Subscriptions" });
    expect(cat.status).toBe(201);
    expect(cat.json.slug).toBe("subscriptions");
    expect((await a.post("/v1/admin/categories", { nameAr: "مكرر", slug: "subscriptions" })).status).toBe(409);

    const p1 = await a.post("/v1/admin/products", { type: "digital_code", status: "active", nameAr: "اشتراك أكس 12 شهر", nameEn: "X 12 months", price: 196, compareAtPrice: 250, deliveryMode: "automatic", categoryIds: [cat.json.id], durationDays: 365 });
    expect(p1.status).toBe(201);
    const p2 = await a.post("/v1/admin/products", { type: "digital_code", status: "active", nameAr: "اشتراك أكس 6 أشهر", price: 149, deliveryMode: "manual", categoryIds: [cat.json.id] });
    const draft = await a.post("/v1/admin/products", { type: "service", nameAr: "مسودة", price: 10 });
    expect(draft.status).toBe(201);
    expect((await a.post("/v1/admin/products", { type: "service", nameAr: "x", price: 10, compareAtPrice: 5 })).status).toBe(422);
    expect((await a.post("/v1/admin/products", { type: "service", nameAr: "x", price: 10, categoryIds: ["missing"] })).status).toBe(422);

    const s = client();
    const list = await s.get("/v1/store/products?category=subscriptions&sort=price_asc");
    expect(list.json.items.map((i: any) => i.price)).toEqual([149, 196]);
    // Arabic-insensitive search: "اشتراك اكس" matches "اشتراك أكس"
    expect((await s.get(`/v1/store/products?q=${encodeURIComponent("اكس 12")}`)).json.items).toHaveLength(1);
    expect((await s.get(`/v1/store/products?q=${encodeURIComponent("مسودة")}`)).json.items).toHaveLength(0);
    // words in any order
    expect((await s.get(`/v1/store/products?q=${encodeURIComponent("12 اشتراك")}`)).json.items).toHaveLength(1);

    const page = await s.get("/v1/store/products/x-12-months");
    expect(page.status).toBe(200);
    expect(page.json.compareAtPrice).toBe(250);
    expect(page.json.similar.map((x: any) => x.id)).toEqual([p2.json.id]);
    expect(page.json.categories[0].slug).toBe("subscriptions");
    expect((await s.get(`/v1/store/products/${draft.json.slug}`)).status).toBe(404);

    // Slug change → 301 redirect recorded
    const full = (await a.get(`/v1/admin/products/${p1.json.id}`)).json;
    await a.put(`/v1/admin/products/${p1.json.id}`, { ...full, slug: "x-yearly", price: 190, compareAtPrice: 250, categoryIds: [cat.json.id] });
    expect((await s.get("/v1/store/redirect?path=/p/x-12-months")).json.to).toBe("/p/x-yearly");

    // Duplicate → draft copy; trash → hidden from store; restore
    const dup = await a.post(`/v1/admin/products/${p1.json.id}/duplicate`);
    expect((await a.get(`/v1/admin/products/${dup.json.id}`)).json.status).toBe("draft");
    await a.del(`/v1/admin/products/${p2.json.id}`);
    expect((await s.get("/v1/store/products?category=subscriptions")).json.items).toHaveLength(1);
    expect((await a.get("/v1/admin/products?trash=1")).json.items).toHaveLength(1);
    expect((await a.del(`/v1/admin/products/${p1.json.id}?permanent=1`)).status).toBe(422);

    // Bulk price change
    const bulk = await a.post("/v1/admin/products/bulk", { ids: [p1.json.id], pricePercent: 10 });
    expect(bulk.json.updated).toBe(1);
    expect((await a.get(`/v1/admin/products/${p1.json.id}`)).json.price).toBe(209);

    const boot = await s.get("/v1/store/bootstrap");
    expect(boot.json.theme.storeName.ar).toBe("يوكي ستور");
    expect(boot.json.categories).toHaveLength(1);
  });

  it("lets the owner update the theme with validation", async () => {
    const { c: a } = await setupOwner();
    const theme = (await a.get("/v1/admin/settings/theme")).json;
    expect((await a.put("/v1/admin/settings/theme", { ...theme, primaryColor: "red" })).status).toBe(422);
    expect((await a.put("/v1/admin/settings/theme", { ...theme, primaryColor: "#123456" })).status).toBe(200);
    expect((await client().get("/v1/store/bootstrap")).json.theme.primaryColor).toBe("#123456");
  });
});
