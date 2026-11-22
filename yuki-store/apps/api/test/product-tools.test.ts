import { describe, expect, it } from "vitest";
import { setupOwner } from "./helpers";

describe("product tools", () => {
  it("bulk-reprices base + package prices with rounding and compare-at, moves categories, trashes", async () => {
    const { c: a } = await setupOwner();
    const cat = (await a.post("/v1/admin/categories", { nameAr: "عروض" })).json.id;
    const p1 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك", price: 100, deliveryMode: "none", optionName: "المدة", options: [{ label: "شهر", price: 30 }, { label: "سنة", price: 200 }] })).json.id;
    const p2 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "سناب", price: 45, deliveryMode: "none" })).json.id;

    const dry = await a.post("/v1/admin/products/bulk", { ids: [p1, p2], price: { mode: "percent", value: -10, round: "99", compareAt: "old" }, dryRun: true });
    expect(dry.json.preview.find((x: any) => x.id === p1)).toMatchObject({ from: 30, to: 26.99, compareAt: 30, options: [{ from: 30, to: 26.99 }, { from: 200, to: 179.99 }] });
    expect((await a.get(`/v1/admin/products/${p1}`)).json.price).toBe(30); // dry run saved nothing

    await a.post("/v1/admin/products/bulk", { ids: [p1, p2], price: { mode: "percent", value: -10, round: "99", compareAt: "old" }, addCategoryId: cat });
    const after = (await a.get(`/v1/admin/products/${p1}`)).json;
    expect(after).toMatchObject({ price: 26.99, compareAtPrice: 30, categoryIds: [cat] });
    expect(after.options.map((o: any) => [o.price, o.compareAtPrice])).toEqual([[26.99, 30], [179.99, 200]]);
    expect((await a.get(`/v1/admin/products/${p2}`)).json).toMatchObject({ price: 40.99, compareAtPrice: 45 });

    await a.post("/v1/admin/products/bulk", { ids: [p2], price: { mode: "amount", value: 9.01, round: "whole", compareAt: "clear" }, removeCategoryId: cat });
    expect((await a.get(`/v1/admin/products/${p2}`)).json).toMatchObject({ price: 50, compareAtPrice: null, categoryIds: [] });

    expect((await a.patch(`/v1/admin/products/${p2}/price`, { price: 55.5 })).status).toBe(200);
    expect((await a.get(`/v1/admin/products/${p2}`)).json.price).toBe(55.5);
    expect((await a.patch(`/v1/admin/products/${p2}/price`, { price: 0 })).status).toBe(422);

    await a.post("/v1/admin/products/bulk", { ids: [p2], trash: true });
    expect((await a.get("/v1/admin/products?trash=1")).json.items.map((x: any) => x.id)).toEqual([p2]);
  });

  it("exports to CSV and imports updates/new products with a dry-run preview", async () => {
    const { c: a } = await setupOwner();
    const p1 = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "هولك", sku: "HULK-1", price: 100, deliveryMode: "none" })).json.id;
    const pk = (await a.post("/v1/admin/products", { type: "service", status: "active", nameAr: "باقات", price: 10, deliveryMode: "none", options: [{ label: "شهر", price: 10 }] })).json.id;
    const csv = await a.get("/v1/admin/products-export.csv");
    expect(csv.status).toBe(200);
    expect(csv.text.startsWith('"المعرّف')).toBe(true); // (the BOM is stripped by the decoder)
    expect(csv.text).toContain(`"${p1}","HULK-1","هولك","منشور","100"`);

    const rows = [
      { id: p1, price: 120, compareAtPrice: 150, status: "hidden" as const },
      { sku: "hulk-1", cost: 60 }, // matched by SKU (case-insensitive)
      { id: pk, price: 5 }, // package-priced product: refused
      { nameAr: "منتج جديد", price: 25 },
      { nameAr: "ناقص السعر" },
      { id: "missing-id", price: 10 },
    ];
    const dry = (await a.post("/v1/admin/products/import", { rows, dryRun: true })).json;
    expect(dry.summary).toEqual({ update: 2, create: 1, skip: 1, error: 2 });
    expect(dry.rows[0]).toMatchObject({ row: 2, action: "update", changes: [{ field: "الحالة", from: "active", to: "hidden" }, { field: "السعر", from: "100", to: "120" }, { field: "السعر قبل الخصم", from: "—", to: "150" }] });
    expect((await a.get(`/v1/admin/products/${p1}`)).json.price).toBe(100);

    const done = (await a.post("/v1/admin/products/import", { rows, dryRun: false })).json;
    expect(done.applied).toBe(true);
    expect((await a.get(`/v1/admin/products/${p1}`)).json).toMatchObject({ price: 120, compareAtPrice: 150, status: "hidden", cost: 60 });
    const created = (await a.get("/v1/admin/products?q=منتج جديد")).json.items[0];
    expect(created).toMatchObject({ nameAr: "منتج جديد", price: 25, status: "draft" });
  });
});
