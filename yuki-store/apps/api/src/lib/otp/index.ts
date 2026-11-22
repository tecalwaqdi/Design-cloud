import type { Env } from "../../env";
import { getWaConfig, otpComponents, sendTemplate, type WaConfig } from "../whatsapp";

export interface OtpSendResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

export interface OtpProvider {
  name: string;
  channel: "whatsapp" | "sms" | "console";
  send(to: string, code: string): Promise<OtpSendResult>;
}

/** WhatsApp Cloud API (Meta) — authentication template with a copy-code button. */
export function whatsappProvider(cfg: WaConfig | null): OtpProvider | null {
  if (!cfg || !cfg.settings.events.otp) return null;
  return {
    name: "whatsapp_cloud",
    channel: "whatsapp",
    send: (to, code) => sendTemplate(cfg, to, cfg.settings.templates.otp, otpComponents(code)),
  };
}

/** Taqnyat SMS (Saudi). Requires a registered sender name. */
export function taqnyatProvider(env: Env): OtpProvider | null {
  if (!env.TAQNYAT_TOKEN || !env.TAQNYAT_SENDER) return null;
  return {
    name: "taqnyat",
    channel: "sms",
    async send(to, code) {
      const res = await fetch("https://api.taqnyat.sa/v1/messages", {
        method: "POST",
        headers: { authorization: `Bearer ${env.TAQNYAT_TOKEN}`, "content-type": "application/json" },
        body: JSON.stringify({ recipients: [to.replace("+", "")], body: `رمز التحقق: ${code}\nلا تشاركه مع أحد.`, sender: env.TAQNYAT_SENDER }),
      });
      const data = (await res.json().catch(() => ({}))) as { messageId?: string | number; message?: string };
      return res.ok ? { ok: true, providerId: data.messageId?.toString() } : { ok: false, error: data.message ?? `HTTP ${res.status}` };
    },
  };
}

/** Test-only provider: never usable in production. */
export function consoleProvider(env: Env): OtpProvider | null {
  if (env.ENVIRONMENT === "production") return null;
  return {
    name: "console",
    channel: "console",
    async send(to, code) {
      console.log(`[otp] ${to} → ${code}`);
      return { ok: true };
    },
  };
}

export type OtpChannelPref = "whatsapp" | "sms";

/** Picks providers in preference order; falls back to the other channel, then console (non-prod). */
export async function resolveOtpProviders(env: Env, prefer: OtpChannelPref): Promise<OtpProvider[]> {
  const wa = whatsappProvider(await getWaConfig(env));
  const sms = taqnyatProvider(env);
  const list = prefer === "sms" ? [sms, wa] : [wa, sms];
  return [...list, consoleProvider(env)].filter((p): p is OtpProvider => p !== null);
}
