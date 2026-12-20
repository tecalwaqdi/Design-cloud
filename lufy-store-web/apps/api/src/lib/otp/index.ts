import type { Env } from "../../env";
import { z } from "zod";
import { getSetting } from "../settings";
import { getSmsConfig, otpText, sendSms } from "../sms";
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

/** SMS gateway configured in the admin panel (Taqnyat / Unifonic / Msegat), env Taqnyat as fallback. */
export async function smsProvider(env: Env): Promise<OtpProvider | null> {
  const cfg = await getSmsConfig(env);
  if (!cfg) return null;
  const store = await getSetting(env.DB, "theme", z.object({ storeName: z.object({ ar: z.string() }) }).passthrough(), { storeName: { ar: "لوفي ستور" } });
  return { name: cfg.provider, channel: "sms", send: (to, code) => sendSms(cfg, to, otpText(cfg.template, code, store.storeName.ar)) };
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
  const sms = await smsProvider(env);
  const list = prefer === "sms" ? [sms, wa] : [wa, sms];
  const real = list.filter((p): p is OtpProvider => p !== null);
  // Once a real gateway is configured, never fall back to the on-screen test code.
  if (real.length) return real;
  const dev = consoleProvider(env);
  return dev ? [dev] : [];
}
