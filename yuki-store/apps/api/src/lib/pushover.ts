import { z } from "zod";
import type { Env } from "../env";
import { decryptField } from "./crypto";
import { getSetting } from "./settings";

/** Pushover (pushover.net): owner alerts with a custom sound, even on iPhone. Keys are stored encrypted. */
export const PO_KINDS = ["order", "review", "reviewBad", "support", "test"] as const;
export type PoKind = (typeof PO_KINDS)[number];

export const pushoverSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  userKeyEnc: z.string().default(""),
  tokenEnc: z.string().default(""),
  userKeyPreview: z.string().default(""),
  adminUrl: z.string().default("https://admin.yuki-store.com"),
  sounds: z.object({ order: z.string().default("cashregister"), review: z.string().default("magic"), reviewBad: z.string().default("siren"), support: z.string().default("pushover"), test: z.string().default("cashregister") }).default({}),
  events: z.object({ order: z.boolean().default(true), review: z.boolean().default(true), support: z.boolean().default(true) }).default({}),
  /** Emergency priority for new orders: rings through silent mode / Do Not Disturb and repeats until acknowledged. */
  emergencyOrders: z.boolean().default(false),
  devices: z.array(z.string()).default([]),
});
export type PushoverSettings = z.infer<typeof pushoverSettingsSchema>;
export const DEFAULT_PUSHOVER: PushoverSettings = pushoverSettingsSchema.parse({});

const API = "https://api.pushover.net/1";

export async function pushoverCall(path: string, form: Record<string, string>) {
  const res = await fetch(`${API}${path}`, { method: "POST", body: new URLSearchParams(form), signal: AbortSignal.timeout(8000) });
  const data = (await res.json().catch(() => ({}))) as { status?: number; errors?: string[]; devices?: string[]; licenses?: string[]; sounds?: Record<string, string> };
  return { ok: res.ok && data.status === 1, status: res.status, data };
}

export async function listSounds(token: string) {
  const res = await fetch(`${API}/sounds.json?token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(8000) });
  const data = (await res.json().catch(() => ({}))) as { status?: number; sounds?: Record<string, string> };
  return data.status === 1 ? data.sounds ?? {} : {};
}

/** Map a staff push (by its tag/title) to a Pushover alert kind. */
export function kindOf(msg: { title: string; tag?: string }): PoKind | null {
  const t = msg.tag ?? "";
  if (t.startsWith("order-")) return "order";
  if (t.startsWith("review-")) return msg.title.startsWith("⚠️") ? "reviewBad" : "review";
  if (t.startsWith("ticket-")) return "support";
  if (t === "test") return "test";
  return null;
}

export async function sendPushover(env: Env, msg: { title: string; body: string; url: string; tag?: string }, force?: PoKind): Promise<{ ok: boolean; error?: string }> {
  const s = await getSetting(env.DB, "pushover", pushoverSettingsSchema, DEFAULT_PUSHOVER);
  const kind = force ?? kindOf(msg);
  if (!kind || !s.userKeyEnc || !s.tokenEnc) return { ok: false, error: "not_configured" };
  if (!force && !s.enabled) return { ok: false, error: "disabled" };
  if (kind === "order" && !s.events.order) return { ok: false };
  if ((kind === "review" || kind === "reviewBad") && !s.events.review) return { ok: false };
  if (kind === "support" && !s.events.support) return { ok: false };
  const [user, token] = await Promise.all([decryptField(env.DATA_KEY, s.userKeyEnc), decryptField(env.DATA_KEY, s.tokenEnc)]);
  const emergency = kind === "order" && s.emergencyOrders;
  const form: Record<string, string> = {
    token,
    user,
    title: msg.title.slice(0, 250),
    message: msg.body.slice(0, 1024) || msg.title,
    url: msg.url.startsWith("http") ? msg.url : `${s.adminUrl.replace(/\/+$/, "")}${msg.url}`,
    url_title: kind === "order" ? "فتح الطلب" : kind === "support" ? "فتح التذكرة" : kind === "test" ? "فتح اللوحة" : "فتح التقييمات",
    sound: s.sounds[kind] || "pushover",
    priority: emergency ? "2" : kind === "reviewBad" || kind === "order" ? "1" : "0",
    ...(emergency ? { retry: "60", expire: "1800" } : {}),
  };
  const r = await pushoverCall("/messages.json", form);
  if (!r.ok) console.error("pushover", r.status, JSON.stringify(r.data).slice(0, 200));
  return r.ok ? { ok: true } : { ok: false, error: (r.data.errors ?? [`HTTP ${r.status}`]).join("، ") };
}
