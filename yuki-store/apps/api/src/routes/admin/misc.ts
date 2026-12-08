import { syncReviewAuthor } from "../../lib/reviews";
import { and, isNull, count, desc, eq, gte, like, or, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { DEFAULT_THEME, maskPhone, themeSettingsSchema } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting, otpSettingsSchema, DEFAULT_OTP_SETTINGS } from "../../lib/settings";
import { resolveOtpProviders } from "../../lib/otp";

export const adminMisc = new Hono<AppEnv>()
  // ─── Dashboard ───
  .get("/dashboard", requireStaff("dashboard.view"), async (c) => {
    const db = getDb(c.env.DB);
    const since = Date.now() - 30 * 86400_000;
    const [products, active, customers, newCustomers, msgs] = await Promise.all([
      db.select({ n: count() }).from(schema.products).where(sql`${schema.products.deletedAt} IS NULL`).get(),
      db.select({ n: count() }).from(schema.products).where(and(eq(schema.products.status, "active"), sql`${schema.products.deletedAt} IS NULL`)).get(),
      db.select({ n: count() }).from(schema.customers).get(),
      db.select({ n: count() }).from(schema.customers).where(gte(schema.customers.createdAt, since)).get(),
      db.select({ n: count() }).from(schema.messageLog).where(gte(schema.messageLog.createdAt, since)).get(),
    ]);
    return c.json({
      products: products?.n ?? 0,
      activeProducts: active?.n ?? 0,
      customers: customers?.n ?? 0,
      newCustomers30d: newCustomers?.n ?? 0,
      messages30d: msgs?.n ?? 0,
      // Orders, revenue and conversion arrive with the checkout module (phase 3).
      orders: null,
      revenue: null,
    });
  })

  /**
   * Dashboard overview: KPIs for the period vs the previous one, a daily series, today's numbers,
   * top products, low code stock, recent orders and things that need attention.
   */
  .get("/dashboard/overview", requireStaff("dashboard.view"), async (c) => {
    const days = [7, 30, 90].includes(Number(c.req.query("days"))) ? Number(c.req.query("days")) : 30;
    const DB = c.env.DB;
    const now = Date.now();
    const since = now - days * 86400_000;
    const prevSince = since - days * 86400_000;
    // Day boundaries in Riyadh time (UTC+3)
    const todayStart = Math.floor((now + 3 * 3600_000) / 86400_000) * 86400_000 - 3 * 3600_000;
    const PAID = "status IN ('paid','processing','delivered')";
    const period = (from: number, to: number) =>
      DB.prepare(`SELECT count(*) n, coalesce(sum(total_halalas),0) rev, count(DISTINCT customer_id) buyers FROM orders WHERE ${PAID} AND paid_at >= ? AND paid_at < ?`).bind(from, to).first<{ n: number; rev: number; buyers: number }>();
    const newCust = (from: number, to: number) => DB.prepare("SELECT count(*) n FROM customers WHERE created_at >= ? AND created_at < ?").bind(from, to).first<{ n: number }>();
    const [cur, prev, today, nc, ncPrev, daily, top, lowStock, recent, attention] = await Promise.all([
      period(since, now),
      period(prevSince, since),
      period(todayStart, now + 1),
      newCust(since, now),
      newCust(prevSince, since),
      DB.prepare(`SELECT strftime('%Y-%m-%d', paid_at/1000, 'unixepoch', '+3 hours') day, count(*) orders, sum(total_halalas) revenue FROM orders WHERE ${PAID} AND paid_at >= ? GROUP BY day`).bind(since).all<{ day: string; orders: number; revenue: number }>(),
      DB.prepare(`SELECT i.product_id id, max(i.name) name, max(i.image) image, sum(i.qty) qty, sum(i.total_halalas) revenue FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.${PAID} AND o.paid_at >= ? GROUP BY i.product_id ORDER BY revenue DESC LIMIT 5`).bind(since).all<{ id: string; name: string; image: string | null; qty: number; revenue: number }>(),
      DB.prepare(
        `SELECT p.id, p.name_ar name, coalesce(p.low_stock_at, 5) threshold, (SELECT count(*) FROM code_stock s WHERE s.product_id=p.id AND s.status='available') available
         FROM products p WHERE p.deleted_at IS NULL AND p.status='active' AND p.delivery_mode='automatic' ORDER BY available ASC LIMIT 20`,
      ).all<{ id: string; name: string; threshold: number; available: number }>(),
      DB.prepare("SELECT o.id, o.number, o.status, o.total_halalas total, o.created_at createdAt, c.name customer FROM orders o JOIN customers c ON c.id=o.customer_id ORDER BY o.created_at DESC LIMIT 6").all<{ id: string; number: number; status: string; total: number; createdAt: number; customer: string | null }>(),
      DB.prepare(
        `SELECT (SELECT count(*) FROM orders WHERE status='processing') awaiting,
                (SELECT count(*) FROM orders WHERE status='pending_payment') unpaid,
                (SELECT count(*) FROM reviews WHERE status='pending') reviews,
                (SELECT count(*) FROM tickets WHERE status='open') tickets,
                (SELECT count(*) FROM carts WHERE recovered_order_id IS NULL AND json_array_length(items) > 0 AND updated_at < ?) carts`,
      ).bind(now - 60 * 60_000).first<{ awaiting: number; unpaid: number; reviews: number; tickets: number; carts: number }>(),
    ]);
    const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 1000) / 10 : a ? 100 : 0);
    const byDay = new Map(daily.results.map((d) => [d.day, d]));
    const series = Array.from({ length: days }, (_, i) => {
      const d = new Date(now + 3 * 3600_000 - (days - 1 - i) * 86400_000).toISOString().slice(0, 10);
      const r = byDay.get(d);
      return { day: d, orders: r?.orders ?? 0, revenue: (r?.revenue ?? 0) / 100 };
    });
    const rev = (cur?.rev ?? 0) / 100, prevRev = (prev?.rev ?? 0) / 100;
    const avg = cur?.n ? rev / cur.n : 0, prevAvg = prev?.n ? prevRev / prev.n : 0;
    return c.json({
      days,
      kpis: {
        revenue: { value: rev, change: pct(rev, prevRev) },
        orders: { value: cur?.n ?? 0, change: pct(cur?.n ?? 0, prev?.n ?? 0) },
        avgOrder: { value: Math.round(avg * 100) / 100, change: pct(avg, prevAvg) },
        newCustomers: { value: nc?.n ?? 0, change: pct(nc?.n ?? 0, ncPrev?.n ?? 0) },
      },
      today: { revenue: (today?.rev ?? 0) / 100, orders: today?.n ?? 0 },
      series,
      topProducts: top.results.map((t) => ({ ...t, revenue: t.revenue / 100 })),
      lowStock: lowStock.results.filter((p) => p.available <= p.threshold),
      recentOrders: recent.results.map((o) => ({ ...o, total: o.total / 100 })),
      attention: attention ?? { awaiting: 0, unpaid: 0, reviews: 0, tickets: 0, carts: 0 },
    });
  })

  // ─── Customers ───
  .get("/customers", requireStaff("customers.view"), async (c) => {
    const q = c.req.query();
    const pii = c.get("staff").permissions.has("customers.pii");
    const where: SQL[] = [];
    if (q.q) where.push(or(like(schema.customers.name, `%${q.q}%`), ...(pii ? [like(schema.customers.phone, `%${q.q}%`)] : []))!);
    if (q.blocked === "1") where.push(eq(schema.customers.isBlocked, true));
    if (q.group === "none") where.push(isNull(schema.customers.groupId));
    else if (q.group) where.push(eq(schema.customers.groupId, q.group));
    const page = Math.max(1, Number(q.page) || 1);
    const perPage = Math.min(Number(q.perPage) || 25, 100);
    const db = getDb(c.env.DB);
    const cond = where.length ? and(...where) : undefined;
    const [rows, total] = await Promise.all([
      db.select().from(schema.customers).where(cond).orderBy(desc(schema.customers.createdAt)).limit(perPage).offset((page - 1) * perPage),
      db.select({ n: count() }).from(schema.customers).where(cond).get(),
    ]);
    return c.json({
      items: rows.map((r) => ({ ...r, phone: pii ? r.phone : maskPhone(r.phone), consentLog: undefined })),
      total: total?.n ?? 0,
      page,
      perPage,
    });
  })
  .get("/customers/:id", requireStaff("customers.view"), async (c) => {
    const pii = c.get("staff").permissions.has("customers.pii");
    const r = await getDb(c.env.DB).select().from(schema.customers).where(eq(schema.customers.id, c.req.param("id"))).get();
    if (!r) throw new ApiError(404, "not_found", "العميل غير موجود");
    if (pii) await audit(c, "customer.view_pii", "customer", r.id);
    return c.json({ ...r, phone: pii ? r.phone : maskPhone(r.phone), email: pii ? r.email : r.email ? "•••" : null });
  })
  .patch("/customers/:id", requireStaff("customers.edit"), async (c) => {
    const b = await parseJson(c, z.object({ name: z.string().max(80).optional(), notes: z.string().max(2000).optional(), isBlocked: z.boolean().optional(), groupId: z.string().nullable().optional() }));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.customers).where(eq(schema.customers.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "العميل غير موجود");
    await db.update(schema.customers).set(b).where(eq(schema.customers.id, before.id));
    if (b.name) await syncReviewAuthor(c.env.DB, before.id, b.name);
    if (b.isBlocked) await db.delete(schema.customerSessions).where(eq(schema.customerSessions.customerId, before.id));
    await audit(c, "customer.update", "customer", before.id, { name: before.name, notes: before.notes, isBlocked: before.isBlocked, groupId: before.groupId }, b);
    return c.json({ ok: true });
  })

  // ─── Settings ───
  .get("/settings/theme", requireStaff(), async (c) => c.json(await getSetting(c.env.DB, "theme", themeSettingsSchema, DEFAULT_THEME)))
  .put("/settings/theme", requireStaff("design.edit"), async (c) => {
    const b = await parseJson(c, themeSettingsSchema);
    const before = await getSetting(c.env.DB, "theme", themeSettingsSchema, DEFAULT_THEME);
    await putSetting(c.env.DB, "theme", b);
    await audit(c, "settings.theme", "settings", "theme", before, b);
    return c.json(b);
  })
  .get("/settings/otp", requireStaff("settings.edit"), async (c) => {
    const s = await getSetting(c.env.DB, "otp", otpSettingsSchema, DEFAULT_OTP_SETTINGS);
    const providers = (await resolveOtpProviders(c.env, s.preferredChannel)).map((p) => ({ name: p.name, channel: p.channel }));
    return c.json({ settings: s, configuredProviders: providers, environment: c.env.ENVIRONMENT });
  })
  .put("/settings/otp", requireStaff("settings.edit"), async (c) => {
    const b = await parseJson(c, otpSettingsSchema);
    const before = await getSetting(c.env.DB, "otp", otpSettingsSchema, DEFAULT_OTP_SETTINGS);
    await putSetting(c.env.DB, "otp", b);
    await audit(c, "settings.otp", "settings", "otp", before, b);
    return c.json(b);
  })
  .get("/messages", requireStaff("settings.edit"), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.messageLog).orderBy(desc(schema.messageLog.createdAt)).limit(100);
    const pii = c.get("staff").permissions.has("customers.pii");
    return c.json(rows.map((r) => ({ ...r, to: pii ? r.to : maskPhone(r.to) })));
  });
