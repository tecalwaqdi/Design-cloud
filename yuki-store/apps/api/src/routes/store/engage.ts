import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { hmacHex } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { cartItemsSchema, quoteCart } from "../../lib/orders";
import { rateLimit } from "../../lib/ratelimit";
import { refreshProductRating, reviewSettingsSchema, DEFAULT_REVIEW_SETTINGS, syncReviewAuthor } from "../../lib/reviews";
import { requireCustomer } from "../../lib/session";
import { pushToStaff } from "../../lib/push";
import { getSetting } from "../../lib/settings";

export const cartToken = async (dataKey: string, customerId: string) => `${customerId}.${(await hmacHex(dataKey, `cart:${customerId}`)).slice(0, 20)}`;

const publicReview = (r: typeof schema.reviews.$inferSelect) => ({
  id: r.id,
  productId: r.productId,
  author: r.authorName,
  rating: r.rating,
  body: r.body,
  verified: r.isVerified,
  reply: r.reply,
  createdAt: r.createdAt,
});

export const storeEngage = new Hono<AppEnv>()
  // ─── Cart sync (logged-in customers) → abandoned-cart recovery ───
  .post("/cart/sync", requireCustomer(), async (c) => {
    const { items } = await parseJson(c, z.object({ items: z.array(cartItemsSchema.element).max(30) }));
    const customerId = c.get("customer").id;
    if (!items.length) {
      await c.env.DB.prepare("DELETE FROM carts WHERE customer_id=?").bind(customerId).run();
      return c.json({ ok: true });
    }
    const q = await quoteCart(c.env, items);
    await c.env.DB.prepare(
      "INSERT INTO carts (customer_id, items, subtotal_halalas, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(customer_id) DO UPDATE SET items=excluded.items, subtotal_halalas=excluded.subtotal_halalas, updated_at=excluded.updated_at",
    )
      .bind(customerId, JSON.stringify(items), q.subtotalHalalas, Date.now())
      .run();
    return c.json({ ok: true });
  })
  /** Recovery link (/r/:token) → the saved cart + recovery coupon, if any. */
  .get("/cart/recover/:token", async (c) => {
    const token = c.req.param("token");
    const [customerId] = token.split(".");
    if (!customerId || token !== (await cartToken(c.env.DATA_KEY, customerId))) throw new ApiError(404, "not_found", "الرابط غير صالح");
    const cart = await getDb(c.env.DB).select().from(schema.carts).where(eq(schema.carts.customerId, customerId)).get();
    if (!cart) return c.json({ items: [], coupon: null });
    return c.json({ items: cart.items, coupon: cart.recoveryCoupon });
  })

  // ─── Reviews ───
  .get("/reviews", async (c) => {
    const productId = c.req.query("productId");
    const category = c.req.query("category"); // slug: reviews of products in this category and its sub-categories
    const storeOnly = c.req.query("scope") === "store";
    const limit = Math.min(Number(c.req.query("limit")) || 10, 50);
    const db = getDb(c.env.DB);
    const inCategory = "product_id IN (SELECT pc.product_id FROM product_categories pc JOIN categories cat ON cat.id=pc.category_id WHERE cat.slug=? OR cat.parent_id=(SELECT id FROM categories WHERE slug=?))";
    const where = productId
      ? and(eq(schema.reviews.status, "published"), eq(schema.reviews.productId, productId))
      : category
        ? and(eq(schema.reviews.status, "published"), sql`${schema.reviews.productId} IN (SELECT pc.product_id FROM product_categories pc JOIN categories cat ON cat.id=pc.category_id WHERE cat.slug=${category} OR cat.parent_id=(SELECT id FROM categories WHERE slug=${category}))`)
        : storeOnly
          ? and(eq(schema.reviews.status, "published"), isNull(schema.reviews.productId))
          : eq(schema.reviews.status, "published");
    // featured first, then reviews with a written comment, newest first
    const rows = await db.select().from(schema.reviews).where(where).orderBy(desc(schema.reviews.isFeatured), desc(sql`length(${schema.reviews.body}) > 0`), desc(schema.reviews.createdAt)).limit(limit);
    const agg = await c.env.DB.prepare(`SELECT count(*) n, coalesce(avg(rating),0) a FROM reviews WHERE status='published'${productId ? " AND product_id=?" : category ? ` AND ${inCategory}` : storeOnly ? " AND product_id IS NULL" : ""}`)
      .bind(...(productId ? [productId] : category ? [category, category] : []))
      .first<{ n: number; a: number }>();
    // With a category, say which product each review is about.
    const pids = category ? [...new Set(rows.map((r) => r.productId).filter(Boolean) as string[])] : [];
    const prods = pids.length ? await db.select({ id: schema.products.id, name: schema.products.nameAr, slug: schema.products.slug }).from(schema.products).where(inArray(schema.products.id, pids)) : [];
    c.header("cache-control", "public, max-age=60");
    return c.json({
      items: rows.map((r) => { const p = prods.find((x) => x.id === r.productId); return { ...publicReview(r), ...(p ? { product: { name: p.name, slug: p.slug } } : {}) }; }),
      count: agg?.n ?? 0,
      average: Math.round((agg?.a ?? 0) * 10) / 10,
    });
  })
  /** Verified review for a delivered order (one per product + one for the store). */
  .post("/orders/:number/reviews", requireCustomer(), async (c) => {
    const body = await parseJson(
      c,
      z.object({
        items: z.array(z.object({ productId: z.string(), rating: z.number().int().min(1).max(5), body: z.string().max(2000).default("") })).max(30).default([]),
        store: z.object({ rating: z.number().int().min(1).max(5), body: z.string().max(2000).default("") }).nullish(),
        name: z.string().trim().min(2, "اكتب اسمك").max(80).optional(),
      }),
    );
    await rateLimit(c.env.DB, `review:${c.get("customer").id}`, 20, 3600_000);
    const db = getDb(c.env.DB);
    const order = await db.select().from(schema.orders).where(and(eq(schema.orders.number, Number(c.req.param("number"))), eq(schema.orders.customerId, c.get("customer").id))).get();
    if (!order) throw new ApiError(404, "not_found", "الطلب غير موجود");
    if (order.status !== "delivered") throw new ApiError(409, "not_delivered", "يمكنك التقييم بعد استلام طلبك");
    let me = (await db.select().from(schema.customers).where(eq(schema.customers.id, order.customerId)).get())!;
    if (!me.name?.trim() && body.name) {
      await db.update(schema.customers).set({ name: body.name }).where(eq(schema.customers.id, me.id));
      await syncReviewAuthor(c.env.DB, me.id, body.name);
      me = { ...me, name: body.name };
    }
    const cfg = await getSetting(c.env.DB, "reviews", reviewSettingsSchema, DEFAULT_REVIEW_SETTINGS);
    const orderProducts = new Set((await db.select({ id: schema.orderItems.productId }).from(schema.orderItems).where(eq(schema.orderItems.orderId, order.id))).map((r) => r.id));
    const author = me.name?.trim() || `عميل ${me.phone.slice(-3)}`;
    const status = (rating: number) => (cfg.autoPublish && rating >= cfg.autoPublishMinRating ? "published" : "pending");
    let added = 0;
    for (const it of body.items) {
      if (!orderProducts.has(it.productId)) continue;
      const r = await c.env.DB.prepare(
        "INSERT OR IGNORE INTO reviews (id, product_id, order_id, customer_id, author_name, rating, body, is_verified, status, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, 'native', ?)",
      ).bind(crypto.randomUUID(), it.productId, order.id, me.id, author, it.rating, it.body.trim(), status(it.rating), Date.now()).run();
      if (r.meta.changes) {
        added++;
        await refreshProductRating(c.env, it.productId);
      }
    }
    if (body.store) {
      const exists = await db.select({ id: schema.reviews.id }).from(schema.reviews).where(and(eq(schema.reviews.orderId, order.id), isNull(schema.reviews.productId))).get();
      if (!exists) {
        await db.insert(schema.reviews).values({ id: crypto.randomUUID(), productId: null, orderId: order.id, customerId: me.id, authorName: author, rating: body.store.rating, body: body.store.body.trim(), isVerified: true, status: status(body.store.rating) });
        added++;
      }
    }
    if (added) {
      const ratings = [...body.items.filter((i) => orderProducts.has(i.productId)).map((i) => i.rating), ...(body.store ? [body.store.rating] : [])];
      const best = Math.max(...ratings);
      const worst = Math.min(...ratings);
      const text = (body.store?.body || body.items.find((i) => i.body.trim())?.body || "").trim();
      const pending = ratings.some((r) => status(r) === "pending");
      c.executionCtx.waitUntil(
        pushToStaff(c.env, {
          title: `${worst <= 2 ? "⚠️" : "⭐"} تقييم جديد ${"★".repeat(worst === best ? best : worst)}${worst === best ? "" : `–${best}`} — طلب #${order.number}`,
          body: `${author}${text ? `: ${text}` : " قيّم طلبه"}${pending ? "\n(بانتظار مراجعتك)" : ""}`.slice(0, 300),
          url: "/reviews",
          tag: `review-${order.id}`,
        }, "reviews.edit").catch(() => {}),
      );
    }
    return c.json({ added, moderated: !cfg.autoPublish });
  })
  .get("/orders/:number/reviews", requireCustomer(), async (c) => {
    const db = getDb(c.env.DB);
    const order = await db.select().from(schema.orders).where(and(eq(schema.orders.number, Number(c.req.param("number"))), eq(schema.orders.customerId, c.get("customer").id))).get();
    if (!order) throw new ApiError(404, "not_found", "الطلب غير موجود");
    const rows = await db.select().from(schema.reviews).where(eq(schema.reviews.orderId, order.id));
    const me = await db.select({ name: schema.customers.name }).from(schema.customers).where(eq(schema.customers.id, c.get("customer").id)).get();
    return c.json({ reviewed: rows.map((r) => r.productId ?? "store"), needsName: !me?.name?.trim() });
  });

