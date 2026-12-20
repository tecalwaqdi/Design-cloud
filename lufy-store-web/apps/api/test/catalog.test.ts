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
    expect(boot.json.theme.storeName.ar).toBe("لوفي ستور");
    expect(boot.json.theme.primaryColor).toBe("#8B5CF6");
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

describe("home sections & pages", () => {
  it("groups products per category and serves only published pages", async () => {
    const { c: a } = await setupOwner();
    const hulk = await a.post("/v1/admin/categories", { nameAr: "اشتراكات هولك HULK", nameEn: "hulk", sortOrder: 1 });
    const falcon = await a.post("/v1/admin/categories", { nameAr: "اشتراك فالكون FALCON", nameEn: "falcon", sortOrder: 2 });
    await a.post("/v1/admin/categories", { nameAr: "قسم فارغ", nameEn: "empty", sortOrder: 3 });
    await a.post("/v1/admin/products", { type: "digital_code", status: "active", nameAr: "هولك سنة", price: 245, categoryIds: [hulk.json.id] });
    await a.post("/v1/admin/products", { type: "digital_code", status: "active", nameAr: "فالكون 3 أشهر", price: 79, categoryIds: [falcon.json.id] });
    const s = client();
    const home = await s.get("/v1/store/home");
    expect(home.json.sections.map((x: any) => x.name)).toEqual(["اشتراكات هولك HULK", "اشتراك فالكون FALCON"]);
    expect(home.json.sections[0].items[0].price).toBe(245);

    expect((await a.post("/v1/admin/pages/starters")).json.created).toBe(4);
    expect((await a.post("/v1/admin/pages/starters")).json.created).toBe(0);
    expect((await s.get("/v1/store/pages/privacy")).status).toBe(404); // drafts hidden
    const pages = (await a.get("/v1/admin/pages")).json;
    const privacy = pages.find((p: any) => p.slug === "privacy");
    await a.put(`/v1/admin/pages/${privacy.id}`, { ...privacy, status: "published" });
    expect((await s.get("/v1/store/pages/privacy")).json.title).toBe("سياسة الخصوصية والاستخدام");
    expect((await s.get("/v1/store/bootstrap")).json.footerPages).toEqual([{ slug: "privacy", title: "سياسة الخصوصية والاستخدام" }]);
  });
});

describe("media uploads (logo/category images without R2)", () => {
  it("accepts real raster images only and serves them immutably", async () => {
    const { c: a } = await setupOwner();
    const png1x1 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    const up = await a.post("/v1/admin/media", { dataUrl: `data:image/png;base64,${png1x1}`, name: "logo" });
    expect(up.status).toBe(201);
    const { SELF } = await import("cloudflare:test");
    const r = await SELF.fetch(`https://api.test/v1/store/media/${up.json.id}`);
    expect(r.headers.get("content-type")).toBe("image/png");
    expect(r.headers.get("cache-control")).toContain("immutable");
    expect((await a.post("/v1/admin/media", { dataUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" })).status).toBe(422);
    expect((await a.post("/v1/admin/media", { dataUrl: "data:image/png;base64,SGVsbG8gd29ybGQ=" })).status).toBe(422); // not really a PNG
    expect((await client().post("/v1/admin/media", { dataUrl: `data:image/png;base64,${png1x1}` })).status).toBe(401);
  });
});
