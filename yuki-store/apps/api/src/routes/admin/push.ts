import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../../env";
import { parseJson } from "../../lib/http";
import { pushToStaff, saveSubscription, vapidKeys } from "../../lib/push";
import { requireStaff } from "../../lib/session";
import { decryptField, encryptField } from "../../lib/crypto";
import { ApiError } from "../../lib/http";
import { DEFAULT_PUSHOVER, listSounds, pushoverCall, pushoverSettingsSchema, sendPushover } from "../../lib/pushover";
import { getSetting, putSetting } from "../../lib/settings";

const PO_KEY = /^[A-Za-z0-9]{30}$/;
const soundName = z.string().regex(/^[A-Za-z0-9_-]{1,20}$/);
const poOut = async (env: AppEnv["Bindings"], s: z.infer<typeof pushoverSettingsSchema>) => {
  const { userKeyEnc, tokenEnc, ...rest } = s;
  let sounds: Record<string, string> = {};
  if (tokenEnc) sounds = await listSounds(await decryptField(env.DATA_KEY, tokenEnc)).catch(() => ({}));
  return { ...rest, configured: !!(userKeyEnc && tokenEnc), availableSounds: sounds };
};

const subSchema = z.object({ endpoint: z.string().url().max(1000).startsWith("https://"), keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }) });

/** Admin-panel push notifications: register this device, list devices, send a test. */
export const adminPush = new Hono<AppEnv>()
  .get("/push/key", requireStaff(), async (c) => c.json({ publicKey: (await vapidKeys(c.env)).publicKey }))
  .post("/push/subscribe", requireStaff(), async (c) => {
    const b = await parseJson(c, subSchema);
    await saveSubscription(c.env, c.get("staff").id, b, c.req.header("user-agent") ?? null);
    return c.json({ ok: true }, 201);
  })
  .post("/push/unsubscribe", requireStaff(), async (c) => {
    const b = await parseJson(c, z.object({ endpoint: z.string().max(1000) }));
    await c.env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint=? AND staff_id=?").bind(b.endpoint, c.get("staff").id).run();
    return c.json({ ok: true });
  })
  .get("/push/devices", requireStaff(), async (c) => {
    const r = await c.env.DB.prepare("SELECT endpoint, user_agent ua, created_at createdAt, last_ok_at lastOkAt FROM push_subscriptions WHERE staff_id=? ORDER BY created_at DESC").bind(c.get("staff").id).all();
    return c.json(r.results);
  })
  .post("/push/test", requireStaff(), async (c) => {
    const r = await pushToStaff(c.env, { title: "🔔 تجربة إشعارات يوكي ستور", body: "الإشعارات تعمل على هذا الجهاز. ستصلك هنا الطلبات الجديدة وتذاكر الدعم والتقييمات.", url: "/", tag: "test" }, "dashboard.view");
    return c.json(r);
  })
  // ─── Pushover: owner alerts with a custom sound ───
  .get("/settings/pushover", requireStaff("settings.edit"), async (c) => c.json(await poOut(c.env, await getSetting(c.env.DB, "pushover", pushoverSettingsSchema, DEFAULT_PUSHOVER))))
  .put("/settings/pushover", requireStaff("settings.edit"), async (c) => {
    const b = await parseJson(
      c,
      z.object({
        enabled: z.boolean(),
        userKey: z.string().trim().regex(PO_KEY, "User Key غير صحيح (30 حرفًا)").optional().or(z.literal("")),
        token: z.string().trim().regex(PO_KEY, "API Token غير صحيح (30 حرفًا)").optional().or(z.literal("")),
        sounds: z.object({ order: soundName, review: soundName, reviewBad: soundName, support: soundName, test: soundName }),
        events: z.object({ order: z.boolean(), review: z.boolean(), support: z.boolean() }),
        emergencyOrders: z.boolean(),
        adminUrl: z.string().url().max(200).optional(),
      }),
    );
    const cur = await getSetting(c.env.DB, "pushover", pushoverSettingsSchema, DEFAULT_PUSHOVER);
    const next = { ...cur, enabled: b.enabled, sounds: b.sounds, events: b.events, emergencyOrders: b.emergencyOrders, ...(b.adminUrl ? { adminUrl: b.adminUrl } : {}) };
    const user = b.userKey || (cur.userKeyEnc ? await decryptField(c.env.DATA_KEY, cur.userKeyEnc) : "");
    const token = b.token || (cur.tokenEnc ? await decryptField(c.env.DATA_KEY, cur.tokenEnc) : "");
    if (b.userKey || b.token) {
      if (!user || !token) throw new ApiError(400, "pushover_incomplete", "أدخل User Key و API Token معًا");
      const v = await pushoverCall("/users/validate.json", { token, user });
      if (!v.ok) throw new ApiError(400, "pushover_invalid", `Pushover رفض المفاتيح: ${(v.data.errors ?? [`HTTP ${v.status}`]).join("، ")}`);
      next.userKeyEnc = await encryptField(c.env.DATA_KEY, user);
      next.tokenEnc = await encryptField(c.env.DATA_KEY, token);
      next.userKeyPreview = `${user.slice(0, 4)}…${user.slice(-3)}`;
      next.devices = v.data.devices ?? [];
    }
    if (next.enabled && !(next.userKeyEnc && next.tokenEnc)) throw new ApiError(400, "pushover_incomplete", "أدخل المفاتيح أولًا");
    await putSetting(c.env.DB, "pushover", next);
    return c.json(await poOut(c.env, next));
  })
  .post("/settings/pushover/test", requireStaff("settings.edit"), async (c) => {
    const b = await parseJson(c, z.object({ kind: z.enum(["order", "review", "reviewBad", "support", "test"]).default("test") }));
    const samples = {
      order: { title: "🛒 طلب جديد #10099 — 98.00 ر.س", body: "تجربة: اشتراك هولك 3 شهور", url: "/orders" },
      review: { title: "⭐ تقييم جديد ★★★★★ — طلب #10099", body: "تجربة: ممتاز وسريع", url: "/reviews" },
      reviewBad: { title: "⚠️ تقييم جديد ★ — طلب #10099", body: "تجربة: تقييم منخفض", url: "/reviews" },
      support: { title: "💬 تذكرة دعم جديدة #99", body: "تجربة تذكرة دعم", url: "/support" },
      test: { title: "🔔 تجربة تنبيهات يوكي ستور", body: "Pushover يعمل ✅", url: "/" },
    } as const;
    const r = await sendPushover(c.env, { ...samples[b.kind] }, b.kind);
    if (!r.ok) throw new ApiError(400, "pushover_failed", r.error === "not_configured" ? "احفظ المفاتيح أولًا" : `فشل الإرسال: ${r.error}`);
    return c.json({ ok: true });
  });
