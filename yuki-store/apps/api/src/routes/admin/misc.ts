import { and, count, desc, eq, gte, like, or, sql, type SQL } from "drizzle-orm";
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

  // ─── Customers ───
  .get("/customers", requireStaff("customers.view"), async (c) => {
    const q = c.req.query();
    const pii = c.get("staff").permissions.has("customers.pii");
    const where: SQL[] = [];
    if (q.q) where.push(or(like(schema.customers.name, `%${q.q}%`), ...(pii ? [like(schema.customers.phone, `%${q.q}%`)] : []))!);
    if (q.blocked === "1") where.push(eq(schema.customers.isBlocked, true));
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
    const b = await parseJson(c, z.object({ name: z.string().max(80).optional(), notes: z.string().max(2000).optional(), isBlocked: z.boolean().optional() }));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.customers).where(eq(schema.customers.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "العميل غير موجود");
    await db.update(schema.customers).set(b).where(eq(schema.customers.id, before.id));
    if (b.isBlocked) await db.delete(schema.customerSessions).where(eq(schema.customerSessions.customerId, before.id));
    await audit(c, "customer.update", "customer", before.id, { name: before.name, notes: before.notes, isBlocked: before.isBlocked }, b);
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
