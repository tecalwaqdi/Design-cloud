import { and, asc, count, desc, eq, inArray, isNotNull, isNull, like, or, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { slugSchema, slugify } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, isUniqueError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";

const sar = z.number().nonnegative().max(10_000_000);
const toHalalas = (v: number) => Math.round(v * 100);

const categoryInput = z.object({
  nameAr: z.string().min(1).max(120),
  nameEn: z.string().max(120).default(""),
  slug: slugSchema.optional(),
  parentId: z.string().nullable().default(null),
  description: z.string().max(5000).default(""),
  imageUrl: z.string().max(500).default(""),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  seoTitle: z.string().max(120).default(""),
  seoDescription: z.string().max(320).default(""),
});

const productInput = z.object({
  type: z.enum(["digital_code", "service", "physical", "bundle", "subscription", "gift_card"]),
  status: z.enum(["draft", "active", "hidden", "archived"]).default("draft"),
  nameAr: z.string().min(1).max(200),
  nameEn: z.string().max(200).default(""),
  slug: slugSchema.optional(),
  shortDescription: z.string().max(500).default(""),
  description: z.string().max(50_000).default(""),
  sku: z.string().max(80).nullable().default(null),
  price: sar,
  compareAtPrice: sar.nullable().default(null),
  cost: sar.nullable().default(null),
  deliveryMode: z.enum(["automatic", "manual", "none"]).default("manual"),
  durationDays: z.number().int().positive().nullable().default(null),
  maxPerCustomer: z.number().int().positive().nullable().default(null),
  lowStockAt: z.number().int().nonnegative().nullable().default(null),
  images: z.array(z.object({ url: z.union([z.string().url(), z.string().regex(/^\/media\/[a-f0-9]{16}$/)]).pipe(z.string().max(1000)), alt: z.string().max(200).optional() })).max(20).default([]),
  tags: z.array(z.string().max(40)).max(30).default([]),
  categoryIds: z.array(z.string()).max(20).default([]),
  legacyId: z.string().max(40).nullable().optional(),
  optionName: z.string().max(80).default(""),
  options: z
    .array(z.object({ id: z.string().max(40).optional(), label: z.string().min(1).max(120), price: sar, compareAtPrice: sar.nullable().optional() }))
    .max(50)
    .default([]),
  inputFields: z.array(z.object({ id: z.string().max(40).optional(), label: z.string().min(1).max(120), required: z.boolean().default(true), placeholder: z.string().max(120).optional() })).max(10).default([]),
  seoTitle: z.string().max(120).default(""),
  seoDescription: z.string().max(320).default(""),
  sortOrder: z.number().int().default(0),
});

type ProductRow = typeof schema.products.$inferSelect;
export const productOut = (p: ProductRow, categoryIds: string[] = []) => ({
  ...p,
  options: p.options.map((o) => ({ id: o.id, label: o.label, price: o.priceHalalas / 100, compareAtPrice: o.compareAtHalalas == null ? null : o.compareAtHalalas / 100 })),
  price: p.priceHalalas / 100,
  compareAtPrice: p.compareAtHalalas == null ? null : p.compareAtHalalas / 100,
  cost: p.costHalalas == null ? null : p.costHalalas / 100,
  rating: p.ratingAvg / 100,
  categoryIds,
});

const shortId = () => crypto.randomUUID().slice(0, 8);

function toProductRow(b: z.infer<typeof productInput>) {
  const { price: basePrice, compareAtPrice, cost, categoryIds: _c, options, inputFields, ...rest } = b;
  // With options, the listed price is the cheapest option.
  const price = options.length ? Math.min(...options.map((o) => o.price)) : basePrice;
  if (b.status === "active" && price <= 0) throw new ApiError(422, "price_required", "لا يمكن نشر منتج بدون سعر");
  if (!options.length && compareAtPrice != null && compareAtPrice <= price) throw new ApiError(422, "bad_compare_price", "السعر قبل الخصم يجب أن يكون أعلى من السعر الحالي");
  if (b.type === "digital_code" && b.deliveryMode === "none") throw new ApiError(422, "bad_delivery", "المنتج الرقمي يحتاج طريقة تسليم");
  return {
    ...rest,
    slug: rest.slug ?? (slugify(rest.nameEn || rest.nameAr) || newId().slice(0, 8)),
    priceHalalas: toHalalas(price),
    compareAtHalalas: compareAtPrice == null ? null : toHalalas(compareAtPrice),
    costHalalas: cost == null ? null : toHalalas(cost),
    options: options.map((o) => ({ id: o.id || shortId(), label: o.label, priceHalalas: toHalalas(o.price), compareAtHalalas: o.compareAtPrice == null ? null : toHalalas(o.compareAtPrice) })),
    inputFields: inputFields.map((f) => ({ id: f.id || shortId(), label: f.label, required: f.required, placeholder: f.placeholder })),
  };
}

async function setProductCategories(db: ReturnType<typeof getDb>, productId: string, categoryIds: string[]) {
  await db.delete(schema.productCategories).where(eq(schema.productCategories.productId, productId));
  if (categoryIds.length) {
    const valid = await db.select({ id: schema.categories.id }).from(schema.categories).where(inArray(schema.categories.id, categoryIds));
    if (valid.length !== new Set(categoryIds).size) throw new ApiError(422, "bad_category", "قسم غير موجود");
    await db.insert(schema.productCategories).values(valid.map((c) => ({ productId, categoryId: c.id })));
  }
}


export const adminCatalog = new Hono<AppEnv>()
  // ─── Categories ───
  .get("/categories", requireStaff("products.view"), async (c) => {
    const db = getDb(c.env.DB);
    const cats = await db.select().from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.nameAr));
    const counts = await db.select({ id: schema.productCategories.categoryId, n: count() }).from(schema.productCategories).groupBy(schema.productCategories.categoryId);
    return c.json(cats.map((x) => ({ ...x, productsCount: counts.find((k) => k.id === x.id)?.n ?? 0 })));
  })
  .post("/categories", requireStaff("categories.edit"), async (c) => {
    const b = await parseJson(c, categoryInput);
    const row = { ...b, id: newId(), slug: b.slug ?? (slugify(b.nameEn || b.nameAr) || newId().slice(0, 8)) };
    try {
      await getDb(c.env.DB).insert(schema.categories).values(row);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط القسم مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "category.create", "category", row.id, null, row);
    return c.json(row, 201);
  })
  .patch("/categories/:id", requireStaff("categories.edit"), async (c) => {
    const b = await parseJson(c, categoryInput.partial());
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.categories).where(eq(schema.categories.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "القسم غير موجود");
    if (b.parentId === before.id) throw new ApiError(422, "bad_parent", "لا يمكن أن يكون القسم أبًا لنفسه");
    try {
      await db.update(schema.categories).set(b).where(eq(schema.categories.id, before.id));
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط القسم مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "category.update", "category", before.id, before, b);
    return c.json({ ok: true });
  })
  .delete("/categories/:id", requireStaff("categories.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.categories).where(eq(schema.categories.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "القسم غير موجود");
    const kids = await db.select({ n: count() }).from(schema.categories).where(eq(schema.categories.parentId, before.id)).get();
    if ((kids?.n ?? 0) > 0) throw new ApiError(409, "has_children", "احذف أو انقل الأقسام الفرعية أولًا");
    await db.delete(schema.categories).where(eq(schema.categories.id, before.id));
    await audit(c, "category.delete", "category", before.id, before, null);
    return c.json({ ok: true });
  })

  // ─── Products ───
  .get("/products", requireStaff("products.view"), async (c) => {
    const q = c.req.query();
    const db = getDb(c.env.DB);
    const where: SQL[] = [];
    where.push(q.trash === "1" ? isNotNull(schema.products.deletedAt) : isNull(schema.products.deletedAt));
    if (q.status) where.push(eq(schema.products.status, q.status as ProductRow["status"]));
    if (q.type) where.push(eq(schema.products.type, q.type as ProductRow["type"]));
    if (q.q) where.push(or(like(schema.products.nameAr, `%${q.q}%`), like(schema.products.nameEn, `%${q.q}%`), like(schema.products.sku, `%${q.q}%`))!);
    if (q.category) {
      const ids = (await db.select({ id: schema.productCategories.productId }).from(schema.productCategories).where(eq(schema.productCategories.categoryId, q.category))).map((r) => r.id);
      where.push(inArray(schema.products.id, ids.length ? ids : ["-"]));
    }
    const page = Math.max(1, Number(q.page) || 1);
    const perPage = Math.min(Number(q.perPage) || 25, 100);
    const cond = and(...where);
    const [rows, total] = await Promise.all([
      db.select().from(schema.products).where(cond).orderBy(desc(schema.products.updatedAt)).limit(perPage).offset((page - 1) * perPage),
      db.select({ n: count() }).from(schema.products).where(cond).get(),
    ]);
    const links = rows.length
      ? await db.select().from(schema.productCategories).where(inArray(schema.productCategories.productId, rows.map((r) => r.id)))
      : [];
    return c.json({
      items: rows.map((p) => productOut(p, links.filter((l) => l.productId === p.id).map((l) => l.categoryId))),
      total: total?.n ?? 0,
      page,
      perPage,
    });
  })
  .get("/products/:id", requireStaff("products.view"), async (c) => {
    const db = getDb(c.env.DB);
    const p = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!p) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const links = await db.select().from(schema.productCategories).where(eq(schema.productCategories.productId, p.id));
    return c.json(productOut(p, links.map((l) => l.categoryId)));
  })
  .post("/products", requireStaff("products.edit"), async (c) => {
    const b = await parseJson(c, productInput);
    const db = getDb(c.env.DB);
    const row = { ...toProductRow(b), id: newId() };
    try {
      await db.insert(schema.products).values(row);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط المنتج مستخدم مسبقًا");
      throw e;
    }
    await setProductCategories(db, row.id, b.categoryIds);
    await audit(c, "product.create", "product", row.id, null, row);
    return c.json({ id: row.id, slug: row.slug }, 201);
  })
  .put("/products/:id", requireStaff("products.edit"), async (c) => {
    const b = await parseJson(c, productInput);
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const row = { ...toProductRow({ ...b, slug: b.slug ?? before.slug }), updatedAt: Date.now() };
    try {
      await db.update(schema.products).set(row).where(eq(schema.products.id, before.id));
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate_slug", "رابط المنتج مستخدم مسبقًا");
      throw e;
    }
    await setProductCategories(db, before.id, b.categoryIds);
    if (before.slug !== row.slug) {
      await db.insert(schema.redirects).values({ fromPath: `/p/${before.slug}`, toPath: `/p/${row.slug}` }).onConflictDoUpdate({ target: schema.redirects.fromPath, set: { toPath: `/p/${row.slug}` } });
    }
    await audit(c, "product.update", "product", before.id, before, row);
    return c.json({ ok: true });
  })
  /**
   * Bulk actions on selected products: status, prices (base + every package option), compare-at handling,
   * add/remove a category, move to trash. With `dryRun` it only returns the price preview.
   */
  .post("/products/bulk", requireStaff("products.edit"), async (c) => {
    const b = await parseJson(
      c,
      z.object({
        ids: z.array(z.string()).min(1).max(500),
        status: z.enum(["draft", "active", "hidden", "archived"]).optional(),
        pricePercent: z.number().min(-90).max(500).optional(), // legacy shortcut
        price: z.object({ mode: z.enum(["percent", "amount", "set"]), value: z.number().min(-100_000).max(1_000_000), round: z.enum(["none", "whole", "99"]).default("none"), compareAt: z.enum(["keep", "old", "clear"]).default("keep") }).optional(),
        addCategoryId: z.string().optional(),
        removeCategoryId: z.string().optional(),
        trash: z.boolean().optional(),
        dryRun: z.boolean().default(false),
      }),
    );
    const price = b.price ?? (b.pricePercent != null ? { mode: "percent" as const, value: b.pricePercent, round: "none" as const, compareAt: "keep" as const } : null);
    if (price?.mode === "percent" && (price.value < -90 || price.value > 500)) throw new ApiError(422, "invalid", "النسبة بين ‎-90% و 500%");
    if (price?.mode === "set" && price.value <= 0) throw new ApiError(422, "invalid", "أدخل سعرًا أكبر من صفر");
    const db = getDb(c.env.DB);
    const rows = await db.select().from(schema.products).where(inArray(schema.products.id, b.ids));
    const reprice = (h: number) => {
      if (!price) return h;
      let v = price.mode === "percent" ? h * (1 + price.value / 100) : price.mode === "amount" ? h + price.value * 100 : price.value * 100;
      v = Math.max(100, v); // never below 1 SAR
      if (price.round === "whole") v = Math.round(v / 100) * 100;
      else if (price.round === "99") v = Math.max(99, Math.ceil(v / 100) * 100 - 1);
      return Math.round(v);
    };
    const cmp = (oldH: number, newH: number, cur: number | null | undefined) => (!price || price.compareAt === "keep" ? cur ?? null : price.compareAt === "clear" ? null : newH < oldH ? oldH : null);
    const changes = rows.map((p) => {
      const np = reprice(p.priceHalalas);
      const options = p.options.map((o) => { const n = reprice(o.priceHalalas); return { ...o, priceHalalas: n, compareAtHalalas: cmp(o.priceHalalas, n, o.compareAtHalalas) }; });
      return { p, priceHalalas: np, compareAtHalalas: cmp(p.priceHalalas, np, p.compareAtHalalas), options };
    });
    if (b.dryRun) {
      return c.json({
        preview: changes.map((x) => ({ id: x.p.id, name: x.p.nameAr, from: x.p.priceHalalas / 100, to: x.priceHalalas / 100, compareAt: x.compareAtHalalas == null ? null : x.compareAtHalalas / 100, options: x.options.map((o, i) => ({ label: o.label, from: x.p.options[i]!.priceHalalas / 100, to: o.priceHalalas / 100 })) })),
      });
    }
    const now = Date.now();
    const stmts = changes.map((x) =>
      db
        .update(schema.products)
        .set({
          ...(b.status ? { status: b.status } : {}),
          ...(price ? { priceHalalas: x.priceHalalas, compareAtHalalas: x.compareAtHalalas, options: x.options } : {}),
          ...(b.trash ? { deletedAt: now } : {}),
          updatedAt: now,
        })
        .where(eq(schema.products.id, x.p.id)),
    );
    if (stmts.length) await db.batch(stmts as [(typeof stmts)[number], ...typeof stmts]);
    if (b.addCategoryId) await db.insert(schema.productCategories).values(rows.map((p) => ({ productId: p.id, categoryId: b.addCategoryId! }))).onConflictDoNothing();
    if (b.removeCategoryId) await db.delete(schema.productCategories).where(and(inArray(schema.productCategories.productId, rows.map((p) => p.id)), eq(schema.productCategories.categoryId, b.removeCategoryId)));
    await audit(c, "product.bulk_update", "product", null, null, { ids: b.ids, status: b.status, price, addCategoryId: b.addCategoryId, removeCategoryId: b.removeCategoryId, trash: b.trash });
    return c.json({ updated: rows.length });
  })
  /** Quick inline price edit from the products table. */
  .patch("/products/:id/price", requireStaff("products.edit"), async (c) => {
    const b = await parseJson(c, z.object({ price: sar.refine((v) => v > 0, "السعر يجب أن يكون أكبر من صفر"), compareAtPrice: sar.nullable().optional() }));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const set = { priceHalalas: toHalalas(b.price), ...(b.compareAtPrice !== undefined ? { compareAtHalalas: b.compareAtPrice == null ? null : toHalalas(b.compareAtPrice) } : {}), updatedAt: Date.now() };
    await db.update(schema.products).set(set).where(eq(schema.products.id, before.id));
    await audit(c, "product.price", "product", before.id, { price: before.priceHalalas, compareAt: before.compareAtHalalas }, set);
    return c.json({ ok: true });
  })
  /** Spreadsheet export (opens in Excel; UTF-8 with BOM). */
  .get("/products-export.csv", requireStaff("products.view"), async (c) => {
    const db = getDb(c.env.DB);
    const [rows, links, cats] = await Promise.all([
      db.select().from(schema.products).where(isNull(schema.products.deletedAt)).orderBy(asc(schema.products.nameAr)),
      db.select().from(schema.productCategories),
      db.select({ id: schema.categories.id, name: schema.categories.nameAr }).from(schema.categories),
    ]);
    const ST: Record<string, string> = { active: "منشور", draft: "مسودة", hidden: "مخفي", archived: "مؤرشف" };
    const DL: Record<string, string> = { automatic: "آلي", manual: "يدوي", none: "بدون" };
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const head = ["المعرّف (لا تعدّله)", "SKU", "اسم المنتج", "الحالة", "السعر", "السعر قبل الخصم", "التكلفة", "التسليم", "الأقسام", "الباقات (للعرض فقط)", "الرابط"];
    const lines = rows.map((p) =>
      [
        p.id,
        p.sku ?? "",
        p.nameAr,
        ST[p.status] ?? p.status,
        p.priceHalalas / 100,
        p.compareAtHalalas == null ? "" : p.compareAtHalalas / 100,
        p.costHalalas == null ? "" : p.costHalalas / 100,
        DL[p.deliveryMode] ?? p.deliveryMode,
        links.filter((l) => l.productId === p.id).map((l) => cats.find((x) => x.id === l.categoryId)?.name).filter(Boolean).join(" | "),
        p.options.map((o) => `${o.label}=${o.priceHalalas / 100}`).join(" | "),
        `/p/${p.slug}`,
      ].map(esc).join(","),
    );
    return c.body("﻿" + [head.map(esc).join(","), ...lines].join("\r\n"), 200, { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="products-${new Date().toISOString().slice(0, 10)}.csv"` });
  })
  /**
   * Spreadsheet import (rows already parsed by the admin). Matches by id, then SKU; rows with no match and a
   * name + price create a draft product. `dryRun` returns the exact changes without saving.
   */
  .post("/products/import", requireStaff("products.edit"), async (c) => {
    const num = z.number().nonnegative().max(10_000_000);
    const b = await parseJson(
      c,
      z.object({
        dryRun: z.boolean().default(true),
        rows: z
          .array(
            z.object({
              id: z.string().max(60).optional(),
              sku: z.string().max(80).optional(),
              nameAr: z.string().max(200).optional(),
              status: z.enum(["draft", "active", "hidden", "archived"]).optional(),
              price: num.optional(),
              compareAtPrice: num.nullable().optional(),
              cost: num.nullable().optional(),
            }),
          )
          .min(1)
          .max(2000),
      }),
    );
    const db = getDb(c.env.DB);
    const all = await db.select().from(schema.products).where(isNull(schema.products.deletedAt));
    const byId = new Map(all.map((p) => [p.id, p]));
    const bySku = new Map(all.filter((p) => p.sku).map((p) => [p.sku!.toLowerCase(), p]));
    type Change = { row: number; name: string; action: "update" | "create" | "skip" | "error"; changes: { field: string; from: string; to: string }[]; message?: string };
    const out: Change[] = [];
    const ops: (() => Promise<unknown>)[] = [];
    const L: Record<string, string> = { nameAr: "الاسم", status: "الحالة", priceHalalas: "السعر", compareAtHalalas: "السعر قبل الخصم", costHalalas: "التكلفة" };
    const show = (k: string, v: unknown) => (v == null ? "—" : k.endsWith("Halalas") ? String(Number(v) / 100) : String(v));
    b.rows.forEach((r, i) => {
      const row = i + 2; // spreadsheet row (after header)
      const p = (r.id && byId.get(r.id)) || (r.sku && bySku.get(r.sku.toLowerCase())) || null;
      if (r.price != null && r.price <= 0) return out.push({ row, name: r.nameAr ?? p?.nameAr ?? "", action: "error", changes: [], message: "السعر يجب أن يكون أكبر من صفر" });
      if (!p) {
        if (r.id) return out.push({ row, name: r.nameAr ?? "", action: "error", changes: [], message: "المعرّف غير موجود (ربما حُذف المنتج)" });
        if (!r.nameAr || r.price == null) return out.push({ row, name: r.nameAr ?? "", action: "skip", changes: [], message: "منتج جديد يحتاج اسمًا وسعرًا" });
        const id = newId();
        const slug = `${slugify(r.nameAr) || "product"}-${id.slice(0, 6)}`;
        out.push({ row, name: r.nameAr, action: "create", changes: [{ field: "السعر", from: "—", to: String(r.price) }] });
        ops.push(() =>
          db.insert(schema.products).values({ id, type: "service", status: r.status ?? "draft", slug, nameAr: r.nameAr!, sku: r.sku || null, priceHalalas: toHalalas(r.price!), compareAtHalalas: r.compareAtPrice == null ? null : toHalalas(r.compareAtPrice), costHalalas: r.cost == null ? null : toHalalas(r.cost), deliveryMode: "manual" }),
        );
        return;
      }
      const next: Record<string, unknown> = {};
      if (r.nameAr && r.nameAr.trim() !== p.nameAr) next.nameAr = r.nameAr.trim();
      if (r.status && r.status !== p.status) next.status = r.status;
      const priceChange = r.price != null && toHalalas(r.price) !== p.priceHalalas;
      if (priceChange && p.options.length) return out.push({ row, name: p.nameAr, action: "error", changes: [], message: "سعر هذا المنتج يأتي من باقاته؛ عدّلها من صفحة المنتج أو من «تعديل الأسعار» الجماعي" });
      if (priceChange) next.priceHalalas = toHalalas(r.price!);
      if (r.compareAtPrice !== undefined && (r.compareAtPrice == null ? null : toHalalas(r.compareAtPrice)) !== p.compareAtHalalas) next.compareAtHalalas = r.compareAtPrice == null ? null : toHalalas(r.compareAtPrice);
      if (r.cost !== undefined && (r.cost == null ? null : toHalalas(r.cost)) !== p.costHalalas) next.costHalalas = r.cost == null ? null : toHalalas(r.cost);
      const keys = Object.keys(next);
      if (!keys.length) return out.push({ row, name: p.nameAr, action: "skip", changes: [], message: "بدون تغيير" });
      out.push({ row, name: p.nameAr, action: "update", changes: keys.map((k) => ({ field: L[k] ?? k, from: show(k, (p as Record<string, unknown>)[k]), to: show(k, next[k]) })) });
      ops.push(() => db.update(schema.products).set({ ...next, updatedAt: Date.now() }).where(eq(schema.products.id, p.id)));
    });
    const summary = { update: out.filter((x) => x.action === "update").length, create: out.filter((x) => x.action === "create").length, skip: out.filter((x) => x.action === "skip").length, error: out.filter((x) => x.action === "error").length };
    if (!b.dryRun) {
      for (const op of ops) await op();
      await audit(c, "product.import", "product", null, null, summary);
    }
    return c.json({ summary, rows: out.filter((x) => x.action !== "skip" || x.message !== "بدون تغيير"), applied: !b.dryRun });
  })
  .post("/products/:id/duplicate", requireStaff("products.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const p = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!p) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const id = newId();
    const copy = { ...p, id, slug: `${p.slug}-copy-${id.slice(0, 4)}`, nameAr: `${p.nameAr} (نسخة)`, status: "draft" as const, salesCount: 0, ratingAvg: 0, ratingCount: 0, legacyId: null, legacyUrl: null, createdAt: Date.now(), updatedAt: Date.now() };
    await db.insert(schema.products).values(copy);
    const links = await db.select().from(schema.productCategories).where(eq(schema.productCategories.productId, p.id));
    if (links.length) await db.insert(schema.productCategories).values(links.map((l) => ({ productId: id, categoryId: l.categoryId })));
    await audit(c, "product.duplicate", "product", id, { from: p.id }, null);
    return c.json({ id }, 201);
  })
  /** Soft delete (to trash); ?permanent=1 purges a trashed product. */
  .delete("/products/:id", requireStaff("products.delete"), async (c) => {
    const db = getDb(c.env.DB);
    const p = await db.select().from(schema.products).where(eq(schema.products.id, c.req.param("id"))).get();
    if (!p) throw new ApiError(404, "not_found", "المنتج غير موجود");
    if (c.req.query("permanent") === "1") {
      if (!p.deletedAt) throw new ApiError(422, "not_trashed", "انقل المنتج للمحذوفات أولًا");
      await db.delete(schema.products).where(eq(schema.products.id, p.id));
      await audit(c, "product.purge", "product", p.id, p, null);
    } else {
      await db.update(schema.products).set({ deletedAt: Date.now(), status: "hidden" }).where(eq(schema.products.id, p.id));
      await audit(c, "product.trash", "product", p.id, { status: p.status }, null);
    }
    return c.json({ ok: true });
  })
  .post("/products/:id/restore", requireStaff("products.delete"), async (c) => {
    const db = getDb(c.env.DB);
    await db.update(schema.products).set({ deletedAt: null, status: "draft" }).where(eq(schema.products.id, c.req.param("id")));
    await audit(c, "product.restore", "product", c.req.param("id"));
    return c.json({ ok: true });
  });
