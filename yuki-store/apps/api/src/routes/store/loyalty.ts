import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { getDb, schema } from "../../lib/db";
import { getLoyalty, REASON_AR, spendablePoints } from "../../lib/loyalty";
import { requireCustomer } from "../../lib/session";

export const storeLoyalty = new Hono<AppEnv>().get("/loyalty", requireCustomer(), async (c) => {
  const s = await getLoyalty(c.env);
  const db = getDb(c.env.DB);
  const id = c.get("customer").id;
  const [me, ledger, invited, spendable] = await Promise.all([
    db.select({ points: schema.customers.points, code: schema.customers.referralCode }).from(schema.customers).where(eq(schema.customers.id, id)).get(),
    db.select().from(schema.pointsLedger).where(eq(schema.pointsLedger.customerId, id)).orderBy(desc(schema.pointsLedger.createdAt)).limit(30),
    c.env.DB.prepare("SELECT count(*) n, sum(CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.customer_id=c.id AND o.status IN ('paid','processing','delivered')) THEN 1 ELSE 0 END) bought FROM customers c WHERE referred_by=?").bind(id).first<{ n: number; bought: number }>(),
    spendablePoints(c.env, id),
  ]);
  return c.json({
    enabled: s.enabled,
    points: me?.points ?? 0,
    spendable,
    value: ((me?.points ?? 0) * s.pointValueHalalas) / 100,
    rules: { earnPerSar: s.earnPerSar, pointValue: s.pointValueHalalas / 100, minRedeem: s.minRedeem, maxRedeemPercent: s.maxRedeemPercent },
    referral: s.enabled && s.referral.enabled ? { code: me?.code ?? "", referrerPoints: s.referral.referrerPoints, refereePoints: s.referral.refereePoints, invited: invited?.n ?? 0, converted: invited?.bought ?? 0 } : null,
    ledger: ledger.map((l) => ({ delta: l.delta, reason: l.reason, label: REASON_AR[l.reason] ?? l.reason, note: l.reason === "adjust" ? l.note : null, createdAt: l.createdAt })),
  });
});
