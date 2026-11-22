import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { isLive, offerLabel, type Offer } from "../../lib/offers";
import { requireStaff } from "../../lib/session";

const sarToH = (v: number) => Math.round(v * 100);
const offerInput = z
  .object({
    name: z.string().trim().min(2).max(80),
    kind: z.enum(["sale", "qty", "cart"]),
    discountType: z.enum(["percent", "fixed"]),
    value: z.number().positive().max(100_000),
    minQty: z.number().int().min(2).max(100).nullable().default(null),
    minSubtotal: z.number().positive().nullable().default(null),
    maxDiscount: z.number().positive().nullable().default(null),
    productIds: z.array(z.string()).max(200).default([]),
    categoryIds: z.array(z.string()).max(100).default([]),
    groupIds: z.array(z.string()).max(50).default([]),
    startsAt: z.number().int().nullable().default(null),
    endsAt: z.number().int().nullable().default(null),
    stackWithCoupon: z.boolean().default(true),
    badge: z.string().trim().max(40).default(""),
    isActive: z.boolean().default(true),
  })
  .superRefine((o, ctx) => {
    if (o.discountType === "percent" && o.value > 90) ctx.addIssue({ code: "custom", path: ["value"], message: "النسبة القصوى 90%" });
    if (o.kind === "qty" && !o.minQty) ctx.addIssue({ code: "custom", path: ["minQty"], message: "حدد أقل كمية للعرض" });
    if (o.kind === "cart" && !o.minSubtotal) ctx.addIssue({ code: "custom", path: ["minSubtotal"], message: "حدد الحد الأدنى للسلة" });
    if (o.startsAt && o.endsAt && o.endsAt <= o.startsAt) ctx.addIssue({ code: "custom", path: ["endsAt"], message: "تاريخ الانتهاء قبل البداية" });
  });

const toRow = (b: z.infer<typeof offerInput>) => ({
  name: b.name,
  kind: b.kind,
  discountType: b.discountType,
  value: b.discountType === "percent" ? Math.round(b.value) : sarToH(b.value),
  minQty: b.kind === "qty" ? b.minQty : null,
  minSubtotalHalalas: b.kind === "cart" && b.minSubtotal ? sarToH(b.minSubtotal) : null,
  maxDiscountHalalas: b.maxDiscount ? sarToH(b.maxDiscount) : null,
  productIds: b.productIds,
  categoryIds: b.categoryIds,
  groupIds: b.groupIds,
  startsAt: b.startsAt,
  endsAt: b.endsAt,
  stackWithCoupon: b.stackWithCoupon,
  badge: b.badge,
  isActive: b.isActive,
});

const out = (o: Offer) => ({
  id: o.id,
  name: o.name,
  kind: o.kind,
  discountType: o.discountType,
  value: o.discountType === "percent" ? o.value : o.value / 100,
  minQty: o.minQty,
  minSubtotal: o.minSubtotalHalalas == null ? null : o.minSubtotalHalalas / 100,
  maxDiscount: o.maxDiscountHalalas == null ? null : o.maxDiscountHalalas / 100,
  productIds: o.productIds,
  categoryIds: o.categoryIds,
  groupIds: o.groupIds,
  startsAt: o.startsAt,
  endsAt: o.endsAt,
  stackWithCoupon: o.stackWithCoupon,
  badge: o.badge,
  label: offerLabel(o),
  isActive: o.isActive,
  live: isLive(o),
  state: !o.isActive ? "paused" : o.startsAt && o.startsAt > Date.now() ? "scheduled" : o.endsAt && o.endsAt <= Date.now() ? "ended" : "live",
  createdAt: o.createdAt,
});

export const adminOffers = new Hono<AppEnv>()
  .get("/offers", requireStaff("marketing.edit"), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.offers).orderBy(desc(schema.offers.createdAt));
    const stats = await c.env.DB.prepare(
      "SELECT offer_id, count(*) n, sum(offer_discount_halalas) d, sum(total_halalas) t FROM orders WHERE offer_id IS NOT NULL AND status IN ('paid','processing','delivered') GROUP BY offer_id",
    ).all<{ offer_id: string; n: number; d: number; t: number }>();
    return c.json(rows.map((r) => { const s = stats.results.find((x) => x.offer_id === r.id); return { ...out(r), orders: s?.n ?? 0, discountGiven: (s?.d ?? 0) / 100, revenue: (s?.t ?? 0) / 100 }; }));
  })
  .post("/offers", requireStaff("marketing.edit"), async (c) => {
    const row = { ...toRow(await parseJson(c, offerInput)), id: newId() };
    await getDb(c.env.DB).insert(schema.offers).values(row);
    await audit(c, "offer.create", "offer", row.id, null, row);
    const saved = (await getDb(c.env.DB).select().from(schema.offers).where(eq(schema.offers.id, row.id)).get())!;
    return c.json(out(saved), 201);
  })
  .put("/offers/:id", requireStaff("marketing.edit"), async (c) => {
    const row = toRow(await parseJson(c, offerInput));
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.offers).where(eq(schema.offers.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "العرض غير موجود");
    await db.update(schema.offers).set(row).where(eq(schema.offers.id, before.id));
    await audit(c, "offer.update", "offer", before.id, before, row);
    return c.json({ ok: true });
  })
  .delete("/offers/:id", requireStaff("marketing.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const before = await db.select().from(schema.offers).where(eq(schema.offers.id, c.req.param("id"))).get();
    if (!before) throw new ApiError(404, "not_found", "العرض غير موجود");
    await db.delete(schema.offers).where(eq(schema.offers.id, before.id)); // orders keep offer_name for history
    await audit(c, "offer.delete", "offer", before.id, before, null);
    return c.json({ ok: true });
  });
