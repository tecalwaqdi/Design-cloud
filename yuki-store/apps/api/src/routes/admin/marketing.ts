import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { encryptField } from "../../lib/crypto";
import { parseJson } from "../../lib/http";
import { getMarketing, PLATFORMS, type MarketingSettings } from "../../lib/pixels";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";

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
