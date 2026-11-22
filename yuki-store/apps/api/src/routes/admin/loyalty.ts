import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { maskPhone, normalizePhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { addPoints, getLoyalty, loyaltySettingsSchema, REASON_AR } from "../../lib/loyalty";
import { requireStaff } from "../../lib/session";
import { putSetting } from "../../lib/settings";

export const adminLoyalty = new Hono<AppEnv>()
  .get("/loyalty", requireStaff("marketing.edit"), async (c) => {
    const [settings, stats, top] = await Promise.all([
      getLoyalty(c.env),
      c.env.DB.prepare(
        `SELECT
          coalesce(sum(CASE WHEN delta>0 AND reason IN ('earn','referral_referrer','referral_welcome','adjust') THEN delta END),0) issued,
          coalesce(-sum(CASE WHEN reason='redeem' THEN delta END),0) redeemed,
          (SELECT coalesce(sum(points),0) FROM customers) outstanding,
          (SELECT count(*) FROM customers WHERE referred_by IS NOT NULL) referred,
          coalesce(sum(CASE WHEN reason='referral_referrer' THEN 1 END),0) referralsConverted,
          (SELECT coalesce(sum(points_discount_halalas),0) FROM orders WHERE status IN ('paid','processing','delivered')) discountHalalas
         FROM points_ledger`,
      ).first<{ issued: number; redeemed: number; outstanding: number; referred: number; referralsConverted: number; discountHalalas: number }>(),
      c.env.DB.prepare("SELECT id, name, phone, points FROM customers WHERE points > 0 ORDER BY points DESC LIMIT 10").all<{ id: string; name: string | null; phone: string; points: number }>(),
    ]);
    const pii = c.get("staff").permissions.has("customers.pii");
    return c.json({
      settings,
      stats: { ...stats!, liability: ((stats?.outstanding ?? 0) * settings.pointValueHalalas) / 100, discount: (stats?.discountHalalas ?? 0) / 100 },
      top: top.results.map((t) => ({ ...t, phone: pii ? t.phone : maskPhone(t.phone) })),
    });
  })
  .put("/loyalty", requireStaff("marketing.edit"), async (c) => {
    const b = await parseJson(c, loyaltySettingsSchema);
    const before = await getLoyalty(c.env);
    await putSetting(c.env.DB, "loyalty", b);
    await audit(c, "settings.loyalty", "settings", "loyalty", before, b);
    return c.json(b);
  })
  /** Find a customer's balance + history by phone. */
  .get("/loyalty/customer", requireStaff("marketing.edit"), async (c) => {
    const phone = normalizePhone(c.req.query("phone") ?? "");
    if (!phone) throw new ApiError(422, "invalid_phone", "رقم الجوال غير صحيح");
    const db = getDb(c.env.DB);
    const cu = await db.select().from(schema.customers).where(eq(schema.customers.phone, phone)).get();
    if (!cu) throw new ApiError(404, "not_found", "لا يوجد عميل بهذا الرقم");
    const ledger = await db.select().from(schema.pointsLedger).where(eq(schema.pointsLedger.customerId, cu.id)).orderBy(desc(schema.pointsLedger.createdAt)).limit(50);
    return c.json({ id: cu.id, name: cu.name, points: cu.points, referralCode: cu.referralCode, ledger: ledger.map((l) => ({ delta: l.delta, label: REASON_AR[l.reason] ?? l.reason, note: l.note, createdAt: l.createdAt })) });
  })
  .post("/loyalty/adjust", requireStaff("customers.edit"), async (c) => {
    const b = await parseJson(c, z.object({ customerId: z.string(), delta: z.number().int().min(-1_000_000).max(1_000_000).refine((v) => v !== 0, "أدخل عددًا غير صفر"), note: z.string().trim().min(2, "اكتب سبب التعديل").max(200) }));
    const cu = await getDb(c.env.DB).select().from(schema.customers).where(eq(schema.customers.id, b.customerId)).get();
    if (!cu) throw new ApiError(404, "not_found", "العميل غير موجود");
    await addPoints(c.env, cu.id, b.delta, "adjust", null, `${b.note} — ${c.get("staff").name}`);
    await audit(c, "loyalty.adjust", "customer", cu.id, { points: cu.points }, { delta: b.delta, note: b.note });
    return c.json({ ok: true });
  });
