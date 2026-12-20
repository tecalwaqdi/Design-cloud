import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { encryptField } from "../../lib/crypto";
import { parseJson } from "../../lib/http";
import { getMarketing, PLATFORMS, type MarketingSettings } from "../../lib/pixels";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";
import { getFeedExclusions, feedExclusionsSchema } from "../../lib/feed";
import { getDb, schema } from "../../lib/db";
import { isNull } from "drizzle-orm";

const platformInput = z.object({
  enabled: z.boolean(),
  pixelId: z.string().trim().max(64).regex(/^[A-Za-z0-9_-]*$/, "رقم البكسل يقبل الحروف الإنجليزية والأرقام فقط"),
  /** New token; omit to keep the stored one, null to remove it. */
  token: z.string().trim().max(1000).nullable().optional(),
  testCode: z.string().trim().max(64).default(""),
});

const view = (m: MarketingSettings) =>
  Object.fromEntries(PLATFORMS.map((p) => [p, { enabled: m[p].enabled, pixelId: m[p].pixelId, hasToken: !!m[p].tokenEnc, testCode: m[p].testCode }]));

export const adminMarketing = new Hono<AppEnv>()
  .get("/marketing/feed", requireStaff("marketing.edit"), async (c) => {
    const db = getDb(c.env.DB);
    const [ex, products, categories, links] = await Promise.all([
      getFeedExclusions(c.env.DB),
      db.select({ id: schema.products.id, name: schema.products.nameAr, status: schema.products.status, images: schema.products.images, sortOrder: schema.products.sortOrder }).from(schema.products).where(isNull(schema.products.deletedAt)),
      db.select({ id: schema.categories.id, name: schema.categories.nameAr, isActive: schema.categories.isActive, sortOrder: schema.categories.sortOrder }).from(schema.categories),
      db.select().from(schema.productCategories),
    ]);
    const catsOf = new Map<string, string[]>();
    for (const l of links) catsOf.set(l.productId, [...(catsOf.get(l.productId) ?? []), l.categoryId]);
    return c.json({
      ...ex,
      categories: categories.sort((a, b) => a.sortOrder - b.sortOrder),
      products: products.filter((p) => p.status === "active").sort((a, b) => a.sortOrder - b.sortOrder).map((p) => ({ id: p.id, name: p.name, image: p.images[0]?.url ?? null, categoryIds: catsOf.get(p.id) ?? [] })),
    });
  })
  .put("/marketing/feed", requireStaff("marketing.edit"), async (c) => {
    const body = await parseJson(c, feedExclusionsSchema);
    await putSetting(c.env.DB, "feed_exclusions", { hiddenProducts: [...new Set(body.hiddenProducts)], hiddenCategories: [...new Set(body.hiddenCategories)] });
    await audit(c, "marketing.feed_update", "settings", "feed_exclusions", { products: body.hiddenProducts.length, categories: body.hiddenCategories.length });
    return c.json({ ok: true });
  })
  .get("/marketing", requireStaff("marketing.edit"), async (c) => {
    const [m, log] = await Promise.all([getMarketing(c.env), getSetting(c.env.DB, "capi_log", z.array(z.any()), [])]);
    return c.json({ settings: view(m), log });
  })
  .put("/marketing", requireStaff("marketing.edit"), async (c) => {
    const body = await parseJson(c, z.object({ meta: platformInput, tiktok: platformInput, snap: platformInput }));
    const cur = await getMarketing(c.env);
    const next = structuredClone(cur);
    for (const p of PLATFORMS) {
      const b = body[p];
      next[p].enabled = b.enabled && !!b.pixelId;
      next[p].pixelId = b.pixelId;
      next[p].testCode = b.testCode;
      if (b.token === null) next[p].tokenEnc = null;
      else if (b.token) next[p].tokenEnc = await encryptField(c.env.DATA_KEY, b.token);
    }
    await putSetting(c.env.DB, "marketing", next);
    // Audit without secrets
    await audit(c, "settings.marketing", "settings", "marketing", view(cur), view(next));
    return c.json({ settings: view(next) });
  });
