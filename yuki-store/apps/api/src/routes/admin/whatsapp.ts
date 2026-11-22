import { desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { normalizePhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { encryptField, newId, randomToken } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";
import { DEFAULT_WA, getWaConfig, graphCall, sendTemplate, templateDefinitions, whatsappSettingsSchema } from "../../lib/whatsapp";

const ownerOnly = (c: { get: (k: "staff") => { isOwner: boolean } }) => {
  if (!c.get("staff").isOwner) throw new ApiError(403, "owner_only", "إعدادات واتساب للمالك فقط");
};

export const adminWhatsapp = new Hono<AppEnv>()
  .get("/whatsapp", requireStaff("settings.edit"), async (c) => {
    const s = await getSetting(c.env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
    const { accessTokenEnc, appSecretEnc, ...pub } = s;
    const since = Date.now() - 30 * 86400_000;
    const stats = await c.env.DB.prepare("SELECT provider, count(*) n FROM message_log WHERE channel='whatsapp' AND status='sent' AND created_at > ? GROUP BY provider").bind(since).all<{ provider: string; n: number }>();
    const inbound = await c.env.DB.prepare("SELECT handled, count(*) n FROM wa_inbound WHERE created_at > ? GROUP BY handled").bind(since).all<{ handled: string; n: number }>();
    return c.json({
      ...pub,
      tokenConfigured: !!accessTokenEnc,
      appSecretConfigured: !!appSecretEnc,
      active: !!(await getWaConfig(c.env)),
      webhookUrl: s.storeUrl ? `${s.storeUrl.replace(/\/+$/, "")}/webhooks/whatsapp` : "",
      inboundLoginReady: !!(s.inboundLogin && s.businessPhone && appSecretEnc && s.webhookVerifiedAt),
      stats30d: { free: stats.results.filter((x) => x.provider !== "wa_template").reduce((a, x) => a + x.n, 0), paid: stats.results.find((x) => x.provider === "wa_template")?.n ?? 0, inboundLogins: inbound.results.find((x) => x.handled === "login")?.n ?? 0 },
    });
  })

  .put("/whatsapp", requireStaff("settings.edit"), async (c) => {
    ownerOnly(c);
    const b = await parseJson(
      c,
      z.object({
        enabled: z.boolean(),
        phoneNumberId: z.string().regex(/^\d{6,30}$/, "معرّف رقم الهاتف أرقام فقط").or(z.literal("")),
        wabaId: z.string().regex(/^\d{6,30}$/, "معرّف حساب واتساب للأعمال أرقام فقط").or(z.literal("")),
        accessToken: z.string().min(20).max(1000).optional(),
        appSecret: z.string().regex(/^[a-f0-9]{32}$/i, "App Secret غير صحيح (32 حرفًا)").optional(),
        inboundLogin: z.boolean().default(true),
        storeUrl: z.string().url().or(z.literal("")),
        adminUrl: z.string().url().or(z.literal("")),
        adminPhones: z.array(z.string()).max(5),
        events: whatsappSettingsSchema.shape.events,
        templates: whatsappSettingsSchema.shape.templates,
      }),
    );
    const cur = await getSetting(c.env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
    const phones = b.adminPhones.map((p) => normalizePhone(p));
    if (phones.some((p) => !p)) throw new ApiError(422, "bad_phone", "رقم جوال تنبيهات الموظفين غير صحيح");
    const next = { ...cur, ...b, adminPhones: phones as string[], accessToken: undefined };
    delete (next as Record<string, unknown>).accessToken;
    if (b.accessToken) {
      // Validate the token against the phone number before saving.
      const r = await graphCall({ token: b.accessToken.trim() }, "GET", `/${b.phoneNumberId}?fields=display_phone_number,verified_name`);
      if (!r.ok) throw new ApiError(422, "bad_token", `تعذر التحقق من مفتاح واتساب: ${r.data?.error?.message ?? r.status}`);
      next.accessTokenEnc = await encryptField(c.env.DATA_KEY, b.accessToken.trim());
      next.tokenPreview = `${b.accessToken.trim().slice(0, 6)}…${b.accessToken.trim().slice(-4)} (${r.data?.display_phone_number ?? ""})`;
      const biz = normalizePhone(String(r.data?.display_phone_number ?? ""));
      if (biz) next.businessPhone = biz;
    }
    delete (next as Record<string, unknown>).appSecret;
    if (b.appSecret) next.appSecretEnc = await encryptField(c.env.DATA_KEY, b.appSecret.trim());
    if (!next.verifyToken) next.verifyToken = randomToken(16);
    if (next.enabled && (!next.phoneNumberId || !next.accessTokenEnc)) throw new ApiError(422, "incomplete", "أدخل معرّف رقم الهاتف ومفتاح الوصول قبل التفعيل");
    await putSetting(c.env.DB, "whatsapp", next);
    await audit(c, "settings.whatsapp", "settings", "whatsapp", { enabled: cur.enabled }, { enabled: next.enabled, tokenChanged: !!b.accessToken, events: next.events });
    return c.json({ ok: true });
  })

  /** Submit the store's message templates to Meta for review (existing names are skipped). */
  .post("/whatsapp/templates/submit", requireStaff("settings.edit"), async (c) => {
    ownerOnly(c);
    const s = await getSetting(c.env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
    const cfg = await getWaConfig(c.env);
    if (!cfg || !s.wabaId) throw new ApiError(422, "incomplete", "فعّل واتساب وأدخل معرّف حساب واتساب للأعمال (WABA ID) أولًا");
    if (!s.storeUrl.startsWith("https://") || !s.adminUrl.startsWith("https://")) throw new ApiError(422, "urls", "حدد رابط المتجر ورابط لوحة التحكم (https) لأنهما يُثبَّتان داخل أزرار الرسائل");
    const results = [];
    for (const t of templateDefinitions(s)) {
      const { key, ...payload } = t;
      const r = await graphCall(cfg, "POST", `/${s.wabaId}/message_templates`, payload);
      const msg = r.data?.error?.error_user_msg ?? r.data?.error?.message ?? null;
      results.push({ key, name: t.name, ok: r.ok, status: r.data?.status ?? (r.ok ? "PENDING" : "ERROR"), error: r.ok ? null : msg });
    }
    await audit(c, "whatsapp.templates_submit", "settings", "whatsapp", null, { results });
    return c.json({ results });
  })

  .get("/whatsapp/templates", requireStaff("settings.edit"), async (c) => {
    const s = await getSetting(c.env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
    const cfg = await getWaConfig(c.env);
    if (!cfg || !s.wabaId) return c.json({ items: [], note: "غير مهيأ" });
    const r = await graphCall(cfg, "GET", `/${s.wabaId}/message_templates?fields=name,status,category,language,rejected_reason&limit=200`);
    if (!r.ok) throw new ApiError(502, "graph_error", r.data?.error?.message ?? "تعذر جلب القوالب من Meta");
    const ours = new Set(Object.values(s.templates));
    return c.json({ items: (r.data?.data ?? []).filter((t: { name: string }) => ours.has(t.name)) });
  })

  /** Connectivity test using Meta's built-in hello_world template (exists in every WhatsApp Business account). */
  .post("/whatsapp/test", requireStaff("settings.edit"), async (c) => {
    const { phone } = await parseJson(c, z.object({ phone: z.string() }));
    const to = normalizePhone(phone);
    if (!to) throw new ApiError(422, "bad_phone", "رقم غير صحيح");
    const cfg = await getWaConfig(c.env);
    if (!cfg) throw new ApiError(422, "incomplete", "واتساب غير مفعّل");
    const r = await sendTemplate({ ...cfg, settings: { ...cfg.settings, language: "en_US" } }, to, "hello_world", []);
    await getDb(c.env.DB).insert(schema.messageLog).values({ id: newId(), channel: "whatsapp", provider: "whatsapp_cloud", to, purpose: "test", status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
    if (!r.ok) throw new ApiError(502, "send_failed", `فشل الإرسال: ${r.error}`);
    return c.json({ ok: true });
  })

  .get("/whatsapp/log", requireStaff("settings.edit"), async (c) => {
    const rows = await getDb(c.env.DB).select().from(schema.messageLog).where(eq(schema.messageLog.channel, "whatsapp")).orderBy(desc(schema.messageLog.createdAt)).limit(50);
    return c.json(rows);
  });
