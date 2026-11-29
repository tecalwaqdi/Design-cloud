import { z } from "zod";
import type { Env } from "../env";
import { decryptField } from "./crypto";
import { getSetting } from "./settings";

/** Saudi SMS gateways. Each needs a sender name registered with the provider (CST rules). */
export const SMS_PROVIDERS = ["oursms", "taqnyat", "unifonic", "msegat"] as const;
export type SmsProviderId = (typeof SMS_PROVIDERS)[number];

export const smsSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  provider: z.enum(SMS_PROVIDERS).default("taqnyat"),
  sender: z.string().max(11).default(""),
  /** Msegat account user name (other providers ignore it). */
  username: z.string().max(60).default(""),
  keyEnc: z.string().optional(),
  keyPreview: z.string().default(""),
  template: z.string().max(140).default("رمز التحقق في {store}: {code}\nلا تشاركه مع أحد."),
});
export type SmsSettings = z.infer<typeof smsSettingsSchema>;
export const DEFAULT_SMS = smsSettingsSchema.parse({});

export interface SmsConfig { provider: SmsProviderId; sender: string; username: string; key: string; template: string }
export interface SmsResult { ok: boolean; providerId?: string; error?: string }

let fx: typeof fetch = (...a) => fetch(...a);
export const __setSmsFetch = (f: typeof fetch) => { fx = f; };

/** Admin-panel settings first; the old TAQNYAT_* env secrets remain a fallback. */
export async function getSmsConfig(env: Env): Promise<SmsConfig | null> {
  const s = await getSetting(env.DB, "sms", smsSettingsSchema, DEFAULT_SMS);
  if (s.enabled && s.keyEnc && s.sender) {
    return { provider: s.provider, sender: s.sender, username: s.username, key: await decryptField(env.DATA_KEY, s.keyEnc), template: s.template };
  }
  if (env.TAQNYAT_TOKEN && env.TAQNYAT_SENDER) return { provider: "taqnyat", sender: env.TAQNYAT_SENDER, username: "", key: env.TAQNYAT_TOKEN, template: DEFAULT_SMS.template };
  return null;
}

const digits = (to: string) => to.replace(/\D/g, "");

export async function sendSms(cfg: Pick<SmsConfig, "provider" | "sender" | "username" | "key">, to: string, body: string): Promise<SmsResult> {
  try {
    if (cfg.provider === "oursms") {
      const res = await fx("https://api.oursms.com/msgs/sms", {
        method: "POST",
        headers: { authorization: `Bearer ${cfg.key}`, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ src: cfg.sender, dests: [digits(to)], body, priority: 0, msgClass: "transactional" }),
      });
      const d = (await res.json().catch(() => ({}))) as { jobId?: string | number; rejected?: unknown[]; message?: string; title?: string; errors?: unknown };
      const rejected = Array.isArray(d.rejected) && d.rejected.length > 0;
      if (res.ok && !rejected) return { ok: true, providerId: d.jobId?.toString() };
      return { ok: false, error: (rejected ? `rejected: ${JSON.stringify(d.rejected).slice(0, 200)}` : d.message ?? d.title ?? (d.errors ? JSON.stringify(d.errors).slice(0, 200) : `HTTP ${res.status}`)) };
    }
    if (cfg.provider === "taqnyat") {
      const res = await fx("https://api.taqnyat.sa/v1/messages", {
        method: "POST",
        headers: { authorization: `Bearer ${cfg.key}`, "content-type": "application/json" },
        body: JSON.stringify({ recipients: [digits(to)], body, sender: cfg.sender }),
      });
      const d = (await res.json().catch(() => ({}))) as { messageId?: string | number; message?: string };
      return res.ok ? { ok: true, providerId: d.messageId?.toString() } : { ok: false, error: d.message ?? `HTTP ${res.status}` };
    }
    if (cfg.provider === "unifonic") {
      const res = await fx("https://el.cloud.unifonic.com/rest/SMS/messages", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ AppSid: cfg.key, SenderID: cfg.sender, Recipient: digits(to), Body: body }),
      });
      const d = (await res.json().catch(() => ({}))) as { success?: boolean | string; message?: string; data?: { MessageID?: string | number } };
      const ok = res.ok && (d.success === true || d.success === "true");
      return ok ? { ok: true, providerId: d.data?.MessageID?.toString() } : { ok: false, error: d.message ?? `HTTP ${res.status}` };
    }
    // msegat
    const res = await fx("https://www.msegat.com/gw/sendsms.php", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ userName: cfg.username, apiKey: cfg.key, numbers: digits(to), userSender: cfg.sender, msg: body, msgEncoding: "UTF8" }),
    });
    const d = (await res.json().catch(() => ({}))) as { code?: string | number; message?: string };
    const code = String(d.code ?? "");
    return res.ok && (code === "1" || code === "M0000") ? { ok: true } : { ok: false, error: d.message ? `${d.message} (${code})` : `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "network_error" };
  }
}

/** Fills {code}/{store}; also accepts the double-brace style gateways use ({{code}}, {{store}}). */
export const otpText = (tpl: string, code: string, store: string) =>
  tpl.replace(/\{\{?\s*code\s*\}?\}/g, code).replace(/\{\{?\s*store\s*\}?\}/g, store);
