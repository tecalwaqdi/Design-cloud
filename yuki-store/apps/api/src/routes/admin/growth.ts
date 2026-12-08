import { and, count, desc, eq, inArray, isNull, lt, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { maskPhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId, randomToken } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, isUniqueError, parseJson } from "../../lib/http";
import { normalizeCode } from "../../lib/coupons";
import { DEFAULT_REVIEW_SETTINGS, refreshProductRating, reviewSettingsSchema } from "../../lib/reviews";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";
import { cartToken } from "../store/engage";

const sarToH = (v: number) => Math.round(v * 100);
const couponInput = z.object({
  code: z.string().min(3).max(40).regex(/^[A-Za-z0-9_-]+$/, "الكود حروف إنجليزية وأرقام فقط"),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().positive().max(100_000),
  maxDiscount: z.number().positive().nullable().default(null),
  minSubtotal: z.number().positive().nullable().default(null),
  startsAt: z.number().int().nullable().default(null),
  endsAt: z.number().int().nullable().default(null),
  usageLimit: z.number().int().positive().nullable().default(null),
  perCustomerLimit: z.number().int().positive().nullable().default(null),
  productIds: z.array(z.string()).max(200).default([]),
  categoryIds: z.array(z.string()).max(100).default([]),
  firstOrderOnly: z.boolean().default(false),
  purpose: z.enum(["general", "cart_recovery", "influencer"]).default("general"),
  note: z.string().max(200).default(""),
  isActive: z.boolean().default(true),
});
const toCouponRow = (b: z.infer<typeof couponInput>) => {
  if (b.kind === "percent" && b.value > 100) throw new ApiError(422, "bad_percent", "النسبة لا تتجاوز 100%");
  if (b.startsAt && b.endsAt && b.endsAt <= b.startsAt) throw new ApiError(422, "bad_dates", "تاريخ الانتهاء قبل البداية");
  return {
    code: normalizeCode(b.code),
    kind: b.kind,
    value: b.kind === "percent" ? Math.round(b.value) : sarToH(b.value),
    maxDiscountHalalas: b.maxDiscount == null ? null : sarToH(b.maxDiscount),
    minSubtotalHalalas: b.minSubtotal == null ? null : sarToH(b.minSubtotal),
    startsAt: b.startsAt,
    endsAt: b.endsAt,
    usageLimit: b.usageLimit,
    perCustomerLimit: b.perCustomerLimit,
    productIds: b.productIds,
    categoryIds: b.categoryIds,
    firstOrderOnly: b.firstOrderOnly,
    purpose: b.purpose,
    note: b.note,
    isActive: b.isActive,
  };
};
const couponOut = (c: typeof schema.coupons.$inferSelect) => ({
  ...c,
  value: c.kind === "percent" ? c.value : c.value / 100,
  maxDiscount: c.maxDiscountHalalas == null ? null : c.maxDiscountHalalas / 100,
  minSubtotal: c.minSubtotalHalalas == null ? null : c.minSubtotalHalalas / 100,
});

export const cartRecoverySchema = z.object({
  abandonedAfterMinutes: z.number().int().min(15).max(10080).default(60),
  message: z
    .string()
    .max(1000)
    .default("أهلًا {name} 👋\nلاحظنا أن سلتك في {store} ما زالت بانتظارك 🛒\nأكمل طلبك من هنا: {link}{coupon}"),
  couponLine: z.string().max(300).default("\nوهدية لك: كود خصم {code} 🎁"),
});
const DEFAULT_RECOVERY = cartRecoverySchema.parse({});

export const adminGrowth = new Hono<AppEnv>()
  // ─── Coupons ───
  .get("/coupons", requireStaff("marketing.edit"), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.coupons).orderBy(desc(schema.coupons.createdAt));
    const revenue = await c.env.DB.prepare(
      "SELECT r.coupon_id, count(*) n, sum(r.discount_halalas) d, sum(o.total_halalas) t FROM coupon_redemptions r JOIN orders o ON o.id=r.order_id GROUP BY r.coupon_id",
    ).all<{ coupon_id: string; n: number; d: number; t: number }>();
    return c.json(rows.map((r) => { const s = revenue.results.find((x) => x.coupon_id === r.id); return { ...couponOut(r), orders: s?.n ?? 0, discountGiven: (s?.d ?? 0) / 100, revenue: (s?.t ?? 0) / 100 }; }));
  })
  .post("/coupons", requireStaff("marketing.edit"), async (c) => {
    const row = { ...toCouponRow(await parseJson(c, couponInput)), id: newId() };
    try {
      await getDb(c.env.DB).insert(schema.coupons).values(row);
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate", "الكود مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "coupon.create", "coupon", row.id, null, row);
    return c.json(couponOut({ ...row, usedCount: 0, createdAt: Date.now() }), 201);
  })
  .put("/coupons/:id", requireStaff("marketing.edit"), async (c) => {
    const row = toCouponRow(await parseJson(c, couponInput));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.coupons).where(eq(schema.coupons.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "الكوبون غير موجود");
    try {
      await db.update(schema.coupons).set(row).where(eq(schema.coupons.id, before.id));
    } catch (e) {
      if (isUniqueError(e)) throw new ApiError(409, "duplicate", "الكود مستخدم مسبقًا");
      throw e;
    }
    await audit(c, "coupon.update", "coupon", before.id, before, row);
    return c.json({ ok: true });
  })
  .delete("/coupons/:id", requireStaff("marketing.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const used = await db.select({ n: count() }).from(schema.couponRedemptions).where(eq(schema.couponRedemptions.couponId, c.req.param("id"))).get();
    if ((used?.n ?? 0) > 0) {
      await db.update(schema.coupons).set({ isActive: false }).where(eq(schema.coupons.id, c.req.param("id")));
      await audit(c, "coupon.deactivate", "coupon", c.req.param("id"));
      return c.json({ ok: true, deactivated: true });
    }
    await db.delete(schema.coupons).where(eq(schema.coupons.id, c.req.param("id")));
    await audit(c, "coupon.delete", "coupon", c.req.param("id"));
    return c.json({ ok: true });
  })

  // ─── Reviews ───
  .get("/reviews", requireStaff("reviews.edit"), async (c) => {
    const q = c.req.query();
    const where: SQL[] = [];
    if (q.status) where.push(eq(schema.reviews.status, q.status as never));
    if (q.productId === "store") where.push(isNull(schema.reviews.productId));
    else if (q.productId) where.push(eq(schema.reviews.productId, q.productId));
    const db = getDb(c.env.DB);
    const rows = await db.select().from(schema.reviews).where(where.length ? and(...where) : undefined).orderBy(desc(schema.reviews.createdAt)).limit(200);
    const pids = [...new Set(rows.map((r) => r.productId).filter(Boolean) as string[])];
    const names = pids.length ? await db.select({ id: schema.products.id, name: schema.products.nameAr }).from(schema.products).where(inArray(schema.products.id, pids)) : [];
    const counts = await db.select({ status: schema.reviews.status, n: count() }).from(schema.reviews).groupBy(schema.reviews.status);
    const cids = [...new Set(rows.map((r) => r.customerId).filter(Boolean) as string[])];
    const pii = c.get("staff").permissions.has("customers.pii");
    const custs = cids.length ? await db.select({ id: schema.customers.id, name: schema.customers.name, phone: schema.customers.phone }).from(schema.customers).where(inArray(schema.customers.id, cids)) : [];
    const cust = (id: string | null) => {
      const cu = custs.find((x) => x.id === id);
      return cu ? { id: cu.id, name: cu.name, phone: pii ? cu.phone : null } : null;
    };
    return c.json({ items: rows.map((r) => ({ ...r, productName: names.find((n) => n.id === r.productId)?.name ?? null, customer: cust(r.customerId) })), counts: Object.fromEntries(counts.map((x) => [x.status, x.n])) });
  })
  .patch("/reviews/:id", requireStaff("reviews.edit"), async (c) => {
    const b = await parseJson(c, z.object({ status: z.enum(["pending", "published", "hidden"]).optional(), reply: z.string().max(2000).nullable().optional(), isFeatured: z.boolean().optional() }));
    const db = getDb(c.env.DB);
    const r = await db.select().from(schema.reviews).where(eq(schema.reviews.id, c.req.param("id"))).get();
    if (!r) throw new ApiError(404, "not_found", "التقييم غير موجود");
    await db.update(schema.reviews).set({ ...b, ...(b.reply !== undefined ? { repliedAt: b.reply ? Date.now() : null } : {}) }).where(eq(schema.reviews.id, r.id));
    if (r.productId) await refreshProductRating(c.env, r.productId);
    await audit(c, "review.update", "review", r.id, { status: r.status }, b);
    return c.json({ ok: true });
  })
  .delete("/reviews/:id", requireStaff("reviews.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const r = await db.select().from(schema.reviews).where(eq(schema.reviews.id, c.req.param("id"))).get();
    if (!r) throw new ApiError(404, "not_found", "التقييم غير موجود");
    await db.delete(schema.reviews).where(eq(schema.reviews.id, r.id));
    if (r.productId) await refreshProductRating(c.env, r.productId);
    await audit(c, "review.delete", "review", r.id, r, null);
    return c.json({ ok: true });
  })
  /** Import historical reviews (e.g. from a Salla export). Products are matched by Salla id or our id; duplicates skipped. */
  .post("/reviews/import", requireStaff("reviews.edit"), async (c) => {
    const { rows, source } = await parseJson(
      c,
      z.object({
        source: z.string().max(30).default("salla_import"),
        rows: z
          .array(z.object({ externalId: z.string().max(60), productLegacyId: z.string().max(40).nullish(), productId: z.string().nullish(), author: z.string().min(1).max(80), rating: z.number().int().min(1).max(5), body: z.string().max(4000).default(""), reply: z.string().max(4000).nullish(), createdAt: z.number().int().nullish(), verified: z.boolean().default(false) }))
          .min(1)
          .max(2000),
      }),
    );
    const db = getDb(c.env.DB);
    const legacy = [...new Set(rows.map((r) => r.productLegacyId).filter(Boolean) as string[])];
    const map = legacy.length ? await db.select({ id: schema.products.id, legacyId: schema.products.legacyId }).from(schema.products).where(inArray(schema.products.legacyId, legacy)) : [];
    const report = { added: 0, duplicates: 0, unmatched: [] as string[] };
    const touched = new Set<string>();
    for (const r of rows) {
      const pid = r.productId ?? (r.productLegacyId ? map.find((m) => m.legacyId === r.productLegacyId)?.id : null) ?? null;
      if (r.productLegacyId && !pid) {
        report.unmatched.push(r.externalId);
        continue;
      }
      const exists = await db.select({ id: schema.reviews.id }).from(schema.reviews).where(and(eq(schema.reviews.source, source), eq(schema.reviews.legacyId, r.externalId))).get();
      if (exists) {
        report.duplicates++;
        continue;
      }
      await db.insert(schema.reviews).values({ id: newId(), productId: pid, authorName: r.author, rating: r.rating, body: r.body, isVerified: r.verified, status: "published", reply: r.reply ?? null, repliedAt: r.reply ? Date.now() : null, source, legacyId: r.externalId, createdAt: r.createdAt ?? Date.now() });
      report.added++;
      if (pid) touched.add(pid);
    }
    for (const pid of touched) await refreshProductRating(c.env, pid);
    await audit(c, "review.import", "review", null, null, report);
    return c.json(report);
  })
  .get("/settings/reviews", requireStaff("reviews.edit"), async (c) => c.json(await getSetting(c.env.DB, "reviews", reviewSettingsSchema, DEFAULT_REVIEW_SETTINGS)))
  .put("/settings/reviews", requireStaff("reviews.edit"), async (c) => {
    const b = await parseJson(c, reviewSettingsSchema);
    await putSetting(c.env.DB, "reviews", b);
    return c.json(b);
  })

  // ─── Abandoned carts ───
  .get("/carts/abandoned", requireStaff("customers.view"), async (c) => {
    const cfg = await getSetting(c.env.DB, "cart_recovery", cartRecoverySchema, DEFAULT_RECOVERY);
    const db = getDb(c.env.DB);
    const rows = await db
      .select({ cart: schema.carts, cu: schema.customers })
      .from(schema.carts)
      .innerJoin(schema.customers, eq(schema.customers.id, schema.carts.customerId))
      .orderBy(desc(schema.carts.updatedAt))
      .limit(250);
    const cutoff = Date.now() - cfg.abandonedAfterMinutes * 60_000;
    const pids = [...new Set(rows.flatMap((r) => (r.cart.items as { productId: string }[]).map((i) => i.productId)))];
    const prods = pids.length ? await db.select({ id: schema.products.id, name: schema.products.nameAr }).from(schema.products).where(inArray(schema.products.id, pids)) : [];
    const pii = c.get("staff").permissions.has("customers.pii");
    const recovered = await c.env.DB.prepare("SELECT count(*) n, coalesce(sum(total_halalas),0) t FROM orders WHERE from_abandoned_cart=1 AND status IN ('paid','processing','delivered') AND paid_at > ?").bind(Date.now() - 30 * 86400_000).first<{ n: number; t: number }>();
    const view = ({ cart, cu }: (typeof rows)[number]) => ({
        customerId: cu.id,
        name: cu.name,
        phone: pii ? cu.phone : maskPhone(cu.phone),
        canContact: pii,
        value: cart.subtotalHalalas / 100,
        updatedAt: cart.updatedAt,
        remindedAt: cart.remindedAt,
        remindCount: cart.remindCount,
        coupon: cart.recoveryCoupon,
        marketingConsent: cu.marketingWhatsapp,
        items: (cart.items as { productId: string; qty: number }[]).map((i) => ({ name: prods.find((p) => p.id === i.productId)?.name ?? "منتج محذوف", qty: i.qty })),
      });
    const abandoned = rows.filter((r) => r.cart.updatedAt < cutoff);
    const active = rows.filter((r) => r.cart.updatedAt >= cutoff);
    return c.json({
      items: abandoned.map(view),
      active: active.map(view),
      abandonedAfterMinutes: cfg.abandonedAfterMinutes,
      stats: { open: abandoned.length, openValue: abandoned.reduce((s, r) => s + r.cart.subtotalHalalas, 0) / 100, recovered30d: recovered?.n ?? 0, recoveredRevenue30d: (recovered?.t ?? 0) / 100 },
    });
  })
  /** Builds the WhatsApp reminder (opened from the merchant's own WhatsApp — free) and marks the cart as reminded. */
  .post("/carts/:customerId/remind", requireStaff("customers.pii"), async (c) => {
    const { storeUrl } = await parseJson(c, z.object({ storeUrl: z.string().url() }));
    const db = getDb(c.env.DB);
    const cart = await db.select().from(schema.carts).where(eq(schema.carts.customerId, c.req.param("customerId"))).get();
    const cu = await db.select().from(schema.customers).where(eq(schema.customers.id, c.req.param("customerId"))).get();
    if (!cart || !cu) throw new ApiError(404, "not_found", "السلة غير موجودة");
    const cfg = await getSetting(c.env.DB, "cart_recovery", cartRecoverySchema, DEFAULT_RECOVERY);
    const theme = await getSetting(c.env.DB, "theme", z.object({ storeName: z.object({ ar: z.string() }) }).passthrough(), { storeName: { ar: "يوكي ستور" } });
    const link = `${storeUrl.replace(/\/+$/, "")}/r/${await cartToken(c.env.DATA_KEY, cu.id)}`;
    const text = cfg.message
      .replaceAll("{name}", cu.name ?? "")
      .replaceAll("{store}", theme.storeName.ar)
      .replaceAll("{link}", link)
      .replaceAll("{coupon}", cart.recoveryCoupon ? cfg.couponLine.replaceAll("{code}", cart.recoveryCoupon) : "");
    await db.update(schema.carts).set({ remindedAt: Date.now(), remindCount: cart.remindCount + 1 }).where(eq(schema.carts.customerId, cu.id));
    await audit(c, "cart.remind", "customer", cu.id);
    return c.json({ whatsappUrl: `https://wa.me/${cu.phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`, text, link });
  })
  .post("/carts/:customerId/coupon", requireStaff("marketing.edit"), async (c) => {
    const b = await parseJson(c, z.object({ kind: z.enum(["percent", "fixed"]), value: z.number().positive(), days: z.number().int().min(1).max(30).default(3) }));
    const db = getDb(c.env.DB);
    const cart = await db.select().from(schema.carts).where(eq(schema.carts.customerId, c.req.param("customerId"))).get();
    if (!cart) throw new ApiError(404, "not_found", "السلة غير موجودة");
    const code = `BACK-${randomToken(3).toUpperCase()}`;
    await db.insert(schema.coupons).values({ id: newId(), ...toCouponRow({ code, kind: b.kind, value: b.value, maxDiscount: null, minSubtotal: null, startsAt: null, endsAt: Date.now() + b.days * 86400_000, usageLimit: 1, perCustomerLimit: 1, productIds: [], categoryIds: [], firstOrderOnly: false, purpose: "cart_recovery", note: `سلة العميل ${cart.customerId.slice(0, 8)}`, isActive: true }) });
    await db.update(schema.carts).set({ recoveryCoupon: code }).where(eq(schema.carts.customerId, cart.customerId));
    await audit(c, "cart.coupon", "customer", cart.customerId, null, { code });
    return c.json({ code });
  })
  .get("/settings/cart-recovery", requireStaff("marketing.edit"), async (c) => c.json(await getSetting(c.env.DB, "cart_recovery", cartRecoverySchema, DEFAULT_RECOVERY)))
  .put("/settings/cart-recovery", requireStaff("marketing.edit"), async (c) => {
    const b = await parseJson(c, cartRecoverySchema);
    await putSetting(c.env.DB, "cart_recovery", b);
    return c.json(b);
  })

  // ─── Reports ───
  .get("/reports/sales", requireStaff("reports.view"), async (c) => {
    const days = Math.min(Math.max(Number(c.req.query("days")) || 30, 1), 365);
    const since = Date.now() - days * 86400_000;
    const paid = "status IN ('paid','processing','delivered')";
    const daily = await c.env.DB.prepare(
      `SELECT strftime('%Y-%m-%d', paid_at/1000, 'unixepoch', '+3 hours') day, count(*) orders, sum(total_halalas) revenue, sum(discount_halalas) discount FROM orders WHERE ${paid} AND paid_at >= ? GROUP BY day ORDER BY day`,
    ).bind(since).all<{ day: string; orders: number; revenue: number; discount: number }>();
    const top = await c.env.DB.prepare(
      `SELECT i.product_id id, i.name name, sum(i.qty) qty, sum(i.total_halalas) revenue, sum(coalesce(i.cost_halalas,0)*i.qty) cost FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.${paid} AND o.paid_at >= ? GROUP BY i.product_id ORDER BY revenue DESC LIMIT 15`,
    ).bind(since).all<{ id: string; name: string; qty: number; revenue: number; cost: number }>();
    const totals = await c.env.DB.prepare(`SELECT count(*) n, coalesce(sum(total_halalas),0) rev, coalesce(sum(discount_halalas),0) disc, count(DISTINCT customer_id) customers FROM orders WHERE ${paid} AND paid_at >= ?`).bind(since).first<{ n: number; rev: number; disc: number; customers: number }>();
    const fees = await c.env.DB.prepare("SELECT coalesce(sum(fee_halalas),0) f FROM payments WHERE status='paid' AND paid_at >= ?").bind(since).first<{ f: number }>();
    const created = await c.env.DB.prepare("SELECT count(*) n FROM orders WHERE created_at >= ?").bind(since).first<{ n: number }>();
    const cost = top.results.reduce((s, r) => s + r.cost, 0);
    return c.json({
      days,
      totals: {
        orders: totals?.n ?? 0,
        revenue: (totals?.rev ?? 0) / 100,
        discounts: (totals?.disc ?? 0) / 100,
        customers: totals?.customers ?? 0,
        avgOrder: totals?.n ? Math.round((totals.rev / totals.n)) / 100 : 0,
        fees: (fees?.f ?? 0) / 100,
        netProfit: ((totals?.rev ?? 0) - (fees?.f ?? 0) - cost) / 100,
        checkoutConversion: created?.n ? Math.round(((totals?.n ?? 0) / created.n) * 1000) / 10 : 0,
      },
      daily: daily.results.map((d) => ({ day: d.day, orders: d.orders, revenue: d.revenue / 100, discount: d.discount / 100 })),
      topProducts: top.results.map((t) => ({ id: t.id, name: t.name, qty: t.qty, revenue: t.revenue / 100 })),
    });
  })
  .get("/orders-export.csv", requireStaff("orders.view"), async (c) => {
    const days = Math.min(Math.max(Number(c.req.query("days")) || 30, 1), 365);
    const pii = c.get("staff").permissions.has("customers.pii");
    const rows = await c.env.DB.prepare(
      `SELECT o.number, o.status, o.subtotal_halalas, o.discount_halalas, o.coupon_code, o.vat_halalas, o.total_halalas, o.created_at, o.paid_at, c.name, c.phone,
        (SELECT group_concat(i.name || ' x' || i.qty || coalesce(' (' || i.option_label || ')', ''), ' | ') FROM order_items i WHERE i.order_id=o.id) items,
        (SELECT p.method FROM payments p WHERE p.order_id=o.id ORDER BY p.created_at DESC LIMIT 1) method
       FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.created_at >= ? ORDER BY o.created_at DESC`,
    ).bind(Date.now() - days * 86400_000).all<Record<string, string | number | null>>();
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const dt = (ms: unknown) => (ms ? new Date(Number(ms)).toISOString().replace("T", " ").slice(0, 16) : "");
    const head = ["رقم الطلب", "الحالة", "المنتجات", "المجموع", "الخصم", "الكوبون", "الضريبة", "الإجمالي", "العميل", "الجوال", "وسيلة الدفع", "تاريخ الإنشاء", "تاريخ الدفع"];
    const lines = rows.results.map((r) =>
      [r.number, r.status, r.items, Number(r.subtotal_halalas) / 100, Number(r.discount_halalas) / 100, r.coupon_code, Number(r.vat_halalas) / 100, Number(r.total_halalas) / 100, r.name, pii ? r.phone : maskPhone(String(r.phone)), r.method, dt(r.created_at), dt(r.paid_at)].map(esc).join(","),
    );
    await audit(c, "orders.export", "order", null, null, { days, rows: rows.results.length });
    return c.body("﻿" + [head.map(esc).join(","), ...lines].join("\r\n"), 200, { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="orders-${days}d.csv"` });
  });

