import { and, asc, desc, eq, inArray, isNull, like, or, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { DEFAULT_THEME, themeSettingsSchema } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { getDb, schema } from "../../lib/db";
import { ApiError } from "../../lib/http";
import { getSetting } from "../../lib/settings";
import { getMarketing, publicPixels } from "../../lib/pixels";
import { withOfferBadges } from "../../lib/offers";
import { getLoyalty } from "../../lib/loyalty";
import { getFeedExclusions } from "../../lib/feed";

type P = typeof schema.products.$inferSelect;
const card = (p: P) => ({
  id: p.id,
  slug: p.slug,
  type: p.type,
  name: p.nameAr,
  nameEn: p.nameEn,
  shortDescription: p.shortDescription,
  price: p.priceHalalas / 100,
  compareAtPrice: p.compareAtHalalas == null ? null : p.compareAtHalalas / 100,
  image: p.images[0]?.url ?? null,
  rating: p.ratingAvg / 100,
  ratingCount: p.ratingCount,
  durationDays: p.durationDays,
  /** Card "add to cart" must open the product page when a choice or input is needed. */
  needsChoice: p.options.length > 0 || p.inputFields.length > 0,
  hasOptions: p.options.length > 0,
  deliveryMode: p.deliveryMode,
});

const visible = () => and(eq(schema.products.status, "active"), isNull(schema.products.deletedAt));
/** Private products (tag "private") open only from their direct link: kept out of lists, search and suggestions. */
const listed = () => and(visible(), sql`${schema.products.tags} NOT LIKE '%"private"%'`);

/** Arabic-insensitive search normalisation (أ/إ/آ→ا, ة→ه, ى→ي, strip tashkeel). */
export const normalizeAr = (s: string) =>
  s.replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim().toLowerCase();

const sqlNorm = (col: SQL | typeof schema.products.nameAr) =>
  sql`lower(replace(replace(replace(replace(replace(replace(${col},'أ','ا'),'إ','ا'),'آ','ا'),'ة','ه'),'ى','ي'),'ـ',''))`;

export const storeCatalog = new Hono<AppEnv>()
  .get("/bootstrap", async (c) => {
    const db = getDb(c.env.DB);
    const [theme, cats, footerPages, marketing, loyalty] = await Promise.all([
      getSetting(c.env.DB, "theme", themeSettingsSchema, DEFAULT_THEME),
      db.select().from(schema.categories).where(eq(schema.categories.isActive, true)).orderBy(asc(schema.categories.sortOrder)),
      db.select({ slug: schema.pages.slug, title: schema.pages.title }).from(schema.pages).where(and(eq(schema.pages.status, "published"), eq(schema.pages.showInFooter, true))).orderBy(asc(schema.pages.sortOrder)),
      getMarketing(c.env),
      getLoyalty(c.env),
    ]);
    c.header("cache-control", "public, max-age=30");
    return c.json({ theme, footerPages, pixels: publicPixels(marketing), loyalty: { enabled: loyalty.enabled, earnPerSar: loyalty.earnPerSar, referral: loyalty.enabled && loyalty.referral.enabled },  categories: cats.map((x) => ({ id: x.id, slug: x.slug, name: x.nameAr, imageUrl: x.imageUrl, parentId: x.parentId })) });
  })
  /** Home: one product carousel per active top-level category (YUKI layout) + latest products. */
  .get("/home", async (c) => {
    const db = getDb(c.env.DB);
    const theme = await getSetting(c.env.DB, "theme", themeSettingsSchema, DEFAULT_THEME);
    const per = theme.home.productsPerSection;
    // Configured sections (any category, custom titles, custom order) or one per main category.
    const configured = theme.home.sections;
    const all = await db.select().from(schema.categories).where(eq(schema.categories.isActive, true)).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.nameAr));
    const cats = configured.length
      ? configured.map((s) => all.find((c) => c.id === s.categoryId)).filter((c): c is (typeof all)[number] => !!c)
      : all.filter((c) => !c.parentId);
    const titleFor = (id: string, fallback: string) => configured.find((s) => s.categoryId === id)?.title || fallback;
    const links = cats.length ? await db.select().from(schema.productCategories).where(inArray(schema.productCategories.categoryId, cats.map((x) => x.id))) : [];
    const productIds = [...new Set(links.map((l) => l.productId))];
    const products = productIds.length ? await db.select().from(schema.products).where(and(visible(), inArray(schema.products.id, productIds))).orderBy(asc(schema.products.sortOrder), desc(schema.products.createdAt)) : [];
    const sections = cats
      .map((cat) => {
        const ids = new Set(links.filter((l) => l.categoryId === cat.id).map((l) => l.productId));
        return { slug: cat.slug, name: titleFor(cat.id, cat.nameAr), items: products.filter((p) => ids.has(p.id)).slice(0, per).map(card) };
      })
      .filter((s) => s.items.length > 0);
    const latest = await db.select().from(schema.products).where(listed()).orderBy(asc(schema.products.sortOrder), desc(schema.products.createdAt)).limit(per);
    const badged = await withOfferBadges(c.env, [...sections.flatMap((x) => x.items), ...latest.map(card)]);
    const pick = (id: string) => badged.find((b) => b.id === id)!;
    return c.json({ sections: sections.map((x) => ({ ...x, items: x.items.map((i) => pick(i.id)) })), latest: latest.map((p) => pick(p.id)) });
  })
  .get("/pages/:slug", async (c) => {
    const p = await getDb(c.env.DB).select().from(schema.pages).where(and(eq(schema.pages.slug, c.req.param("slug")), eq(schema.pages.status, "published"))).get();
    if (!p) throw new ApiError(404, "not_found", "الصفحة غير موجودة");
    return c.json({ slug: p.slug, title: p.title, content: p.content, seoTitle: p.seoTitle, seoDescription: p.seoDescription, updatedAt: p.updatedAt });
  })
  .get("/products", async (c) => {
    const q = c.req.query();
    const db = getDb(c.env.DB);
    const where: SQL[] = [listed()!];
    if (q.q) {
      // every word must match somewhere (name ar/en, tags, sku) — order-independent
      const words = normalizeAr(q.q).split(/\s+/).filter(Boolean).slice(0, 8);
      for (const w of words) {
        const term = `%${w}%`;
        where.push(or(like(sqlNorm(schema.products.nameAr), term), like(sql`lower(${schema.products.nameEn})`, term), like(sqlNorm(sql`${schema.products.tags}`), term), like(sql`lower(${schema.products.sku})`, term))!);
      }
    }
    if (q.category) {
      const cat = await db.select().from(schema.categories).where(eq(schema.categories.slug, q.category)).get();
      if (!cat) throw new ApiError(404, "not_found", "القسم غير موجود");
      const ids = (await db.select({ id: schema.productCategories.productId }).from(schema.productCategories).where(eq(schema.productCategories.categoryId, cat.id))).map((r) => r.id);
      where.push(inArray(schema.products.id, ids.length ? ids : ["-"]));
    }
    if (q.feed === "1") {
      // ad catalogue feed: drop products the merchant excluded (directly or via a category)
      const ex = await getFeedExclusions(c.env.DB);
      const hidden = new Set(ex.hiddenProducts);
      if (ex.hiddenCategories.length) {
        for (const r of await db.select({ id: schema.productCategories.productId }).from(schema.productCategories).where(inArray(schema.productCategories.categoryId, ex.hiddenCategories))) hidden.add(r.id);
      }
      if (hidden.size) where.push(sql`${schema.products.id} NOT IN (${sql.join([...hidden].map((id) => sql`${id}`), sql`, `)})`);
    }
    if (q.min) where.push(sql`${schema.products.priceHalalas} >= ${Math.round(Number(q.min) * 100)}`);
    if (q.max) where.push(sql`${schema.products.priceHalalas} <= ${Math.round(Number(q.max) * 100)}`);
    const order =
      q.sort === "price_asc" ? asc(schema.products.priceHalalas)
      : q.sort === "price_desc" ? desc(schema.products.priceHalalas)
      : q.sort === "best" ? desc(schema.products.salesCount)
      : q.sort === "rating" ? desc(schema.products.ratingAvg)
      : q.sort === "new" ? desc(schema.products.createdAt)
      : asc(schema.products.sortOrder);
    const perPage = Math.min(Number(q.perPage) || 24, 60);
    const page = Math.max(1, Number(q.page) || 1);
    const rows = await db.select().from(schema.products).where(and(...where)).orderBy(order, desc(schema.products.createdAt)).limit(perPage + 1).offset((page - 1) * perPage);
    return c.json({ items: await withOfferBadges(c.env, rows.slice(0, perPage).map(card)), page, hasMore: rows.length > perPage });
  })
  .get("/categories/:slug", async (c) => {
    const cat = await getDb(c.env.DB).select().from(schema.categories).where(and(eq(schema.categories.slug, c.req.param("slug")), eq(schema.categories.isActive, true))).get();
    if (!cat) throw new ApiError(404, "not_found", "القسم غير موجود");
    return c.json(cat);
  })
  .get("/products/:slug", async (c) => {
    const db = getDb(c.env.DB);
    const p = await db.select().from(schema.products).where(and(eq(schema.products.slug, c.req.param("slug")), visible())).get();
    if (!p) throw new ApiError(404, "not_found", "المنتج غير موجود");
    const links = await db.select().from(schema.productCategories).where(eq(schema.productCategories.productId, p.id));
    const catIds = links.map((l) => l.categoryId);
    const cats = catIds.length ? await db.select().from(schema.categories).where(inArray(schema.categories.id, catIds)) : [];
    let similar: P[] = [];
    if (catIds.length) {
      const sibIds = (await db.select({ id: schema.productCategories.productId }).from(schema.productCategories).where(inArray(schema.productCategories.categoryId, catIds))).map((r) => r.id).filter((id) => id !== p.id);
      if (sibIds.length) similar = await db.select().from(schema.products).where(and(listed(), inArray(schema.products.id, sibIds))).orderBy(desc(schema.products.salesCount)).limit(8);
    }
    return c.json({
      ...card(p),
      description: p.description,
      images: p.images,
      deliveryMode: p.deliveryMode,
      maxPerCustomer: p.maxPerCustomer,
      optionName: p.optionName,
      options: p.options.map((o) => ({ id: o.id, label: o.label, price: o.priceHalalas / 100, compareAtPrice: o.compareAtHalalas == null ? null : o.compareAtHalalas / 100 })),
      inputFields: p.inputFields,
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
      categories: cats.map((x) => ({ slug: x.slug, name: x.nameAr })),
      similar: await withOfferBadges(c.env, similar.map(card)),
      offer: (await withOfferBadges(c.env, [{ id: p.id }]))[0]!.offer ?? null,
    });
  })
  .get("/redirect", async (c) => {
    const path = c.req.query("path") ?? "";
    const db = getDb(c.env.DB);
    const r = await db.select().from(schema.redirects).where(eq(schema.redirects.fromPath, path)).get();
    if (!r) {
      // Old Salla URLs end with /p<productId> or /c<categoryId>
      const m = path.match(/\/([pc])(\d{5,})\/?$/);
      if (m) {
        const hit =
          m[1] === "p"
            ? await db.select({ slug: schema.products.slug }).from(schema.products).where(and(eq(schema.products.legacyId, m[2]!), visible())).get()
            : await db.select({ slug: schema.categories.slug }).from(schema.categories).where(eq(schema.categories.legacyId, m[2]!)).get();
        if (hit) return c.json({ to: `/${m[1]}/${encodeURIComponent(hit.slug)}`, code: 301 });
      }
      return c.json({ to: null });
    }
    c.executionCtx.waitUntil(c.env.DB.prepare("UPDATE redirects SET hits = hits + 1 WHERE from_path = ?").bind(path).run());
    return c.json({ to: r.toPath, code: r.code });
  });
