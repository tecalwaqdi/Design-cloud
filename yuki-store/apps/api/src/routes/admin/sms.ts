import { Hono } from "hono";
import { z } from "zod";
import { normalizePhone } from "@yuki/shared";
import type { AppEnv } from "../../env";
import { audit } from "../../lib/audit";
import { decryptField, encryptField, newId } from "../../lib/crypto";
import { getDb, schema } from "../../lib/db";
import { ApiError, parseJson } from "../../lib/http";
import { requireStaff } from "../../lib/session";
import { getSetting, putSetting } from "../../lib/settings";
import { DEFAULT_SMS, SMS_PROVIDERS, getSmsConfig, otpText, sendSms, smsSettingsSchema } from "../../lib/sms";

export const adminSms = new Hono<AppEnv>()
  .get("/sms", requireStaff("settings.edit"), async (c) => {
    const { keyEnc, ...pub } = await getSetting(c.env.DB, "sms", smsSettingsSchema, DEFAULT_SMS);
    const since = Date.now() - 30 * 86400_000;
    const sent = await c.env.DB.prepare("SELECT count(*) n FROM message_log WHERE channel='sms' AND status='sent' AND created_at > ?").bind(since).first<{ n: number }>();
    return c.json({ ...pub, keyConfigured: !!keyEnc, active: !!(await getSmsConfig(c.env)), envFallback: !!(c.env.TAQNYAT_TOKEN && c.env.TAQNYAT_SENDER), sent30d: sent?.n ?? 0 });
  })

  .put("/sms", requireStaff("settings.edit"), async (c) => {
    if (!c.get("staff").isOwner) throw new ApiError(403, "owner_only", "إعدادات الرسائل النصية للمالك فقط");
    const b = await parseJson(
      c,
      z.object({
        enabled: z.boolean(),
        provider: z.enum(SMS_PROVIDERS),
        sender: z.string().trim().max(11, "اسم المرسل 11 حرفًا كحد أقصى").regex(/^[A-Za-z0-9 .\-]*$/, "اسم المرسل بالإنجليزية والأرقام فقط"),
        username: z.string().trim().max(60).default(""),
        apiKey: z.string().trim().min(8).max(500).optional(),
        template: z.string().max(140).refine((t) => t.includes("{code}"), "يجب أن يحتوي النص على {code}"),
      }),
    );
    const cur = await getSetting(c.env.DB, "sms", smsSettingsSchema, DEFAULT_SMS);
    const { apiKey, ...rest } = b;
    const next = { ...cur, ...rest };
    if (b.provider !== cur.provider && !apiKey) { next.keyEnc = undefined; next.keyPreview = ""; }
    if (apiKey) { next.keyEnc = await encryptField(c.env.DATA_KEY, apiKey); next.keyPreview = `${apiKey.slice(0, 4)}…${apiKey.slice(-4)}`; }
    if (next.enabled && (!next.keyEnc || !next.sender)) throw new ApiError(422, "incomplete", "أدخل مفتاح API واسم المرسل قبل التفعيل");
    if (next.enabled && next.provider === "msegat" && !next.username) throw new ApiError(422, "incomplete", "مسجات يتطلب اسم المستخدم");
    await putSetting(c.env.DB, "sms", next);
    await audit(c, "settings.sms", "settings", "sms", { enabled: cur.enabled, provider: cur.provider }, { enabled: next.enabled, provider: next.provider, keyChanged: !!apiKey });
    return c.json({ ok: true });
  })

  /** Sends a real test SMS with the saved settings (works even before enabling). */
  .post("/sms/test", requireStaff("settings.edit"), async (c) => {
    const { phone } = await parseJson(c, z.object({ phone: z.string() }));
    const to = normalizePhone(phone);
    if (!to) throw new ApiError(422, "bad_phone", "رقم غير صحيح");
    const s = await getSetting(c.env.DB, "sms", smsSettingsSchema, DEFAULT_SMS);
    const cfg = s.keyEnc && s.sender ? { ...s, key: await decryptField(c.env.DATA_KEY, s.keyEnc) } : await getSmsConfig(c.env);
    if (!cfg) throw new ApiError(422, "incomplete", "احفظ المزود والمفتاح واسم المرسل أولًا");
    const store = await getSetting(c.env.DB, "theme", z.object({ storeName: z.object({ ar: z.string() }) }).passthrough(), { storeName: { ar: "يوكي ستور" } });
    // Send the real OTP wording (with a sample code): gateways only accept pre-approved texts.
    const sample = String(crypto.getRandomValues(new Uint32Array(1))[0]! % 900000 + 100000);
    const r = await sendSms(cfg, to, otpText(s.template, sample, store.storeName.ar));
    await getDb(c.env.DB).insert(schema.messageLog).values({ id: newId(), channel: "sms", provider: cfg.provider, to, purpose: "test", status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
    if (!r.ok) throw new ApiError(502, "send_failed", `رفض المزود الإرسال: ${r.error}`);
    return c.json({ ok: true });
  });
