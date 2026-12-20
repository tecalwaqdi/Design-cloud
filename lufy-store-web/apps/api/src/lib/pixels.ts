import { z } from "zod";
import type { Env } from "../env";
import { decryptField, sha256Hex } from "./crypto";
import { getDb, schema } from "./db";
import { getSetting, putSetting } from "./settings";
import { eq } from "drizzle-orm";

/**
 * Advertising pixels (browser) + Conversions APIs (server) for Meta (Instagram/Facebook), TikTok and Snapchat.
 * Pixel IDs are public (sent to the storefront); access tokens are stored encrypted and never leave the API.
 * Purchase is sent from the server on settlement with event_id = order id, and from the browser with the
 * same id, so each platform deduplicates the pair.
 */
const platform = z.object({
  enabled: z.boolean().default(false),
  pixelId: z.string().max(64).regex(/^[A-Za-z0-9_-]*$/).default(""),
  tokenEnc: z.string().nullable().default(null),
  testCode: z.string().max(64).default(""),
});
export const marketingSettingsSchema = z.object({ meta: platform.default({}), tiktok: platform.default({}), snap: platform.default({}) });
export type MarketingSettings = z.infer<typeof marketingSettingsSchema>;
export const DEFAULT_MARKETING: MarketingSettings = marketingSettingsSchema.parse({});
export const PLATFORMS = ["meta", "tiktok", "snap"] as const;
export type Platform = (typeof PLATFORMS)[number];

export async function getMarketing(env: Env) {
  return getSetting(env.DB, "marketing", marketingSettingsSchema, DEFAULT_MARKETING);
}

/** Public part for the storefront: enabled pixel IDs only. */
export function publicPixels(m: MarketingSettings): Partial<Record<Platform, string>> {
  const out: Partial<Record<Platform, string>> = {};
  for (const p of PLATFORMS) if (m[p].enabled && m[p].pixelId) out[p] = m[p].pixelId;
  return out;
}

/** Browser identifiers captured at checkout (cookies + click ids), stored on the order. */
export const attributionSchema = z
  .object({
    ip: z.string().max(64).optional(),
    ua: z.string().max(512).optional(),
    url: z.string().max(1000).optional(),
    fbp: z.string().max(200).optional(),
    fbc: z.string().max(400).optional(),
    ttp: z.string().max(200).optional(),
    ttclid: z.string().max(400).optional(),
    scid: z.string().max(200).optional(),
    sccid: z.string().max(400).optional(),
  })
  .partial();
export type Attribution = z.infer<typeof attributionSchema>;

export function cookieValue(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("=")).slice(0, 400) || undefined;
  }
  return undefined;
}

type PurchaseInput = {
  orderId: string;
  orderNumber: number;
  value: number;
  currency: "SAR";
  timeSec: number;
  phone: string; // E.164
  email: string | null;
  customerId: string;
  items: { id: string; qty: number; price: number }[];
  attr: Attribution;
};

const h = (s: string) => sha256Hex(s.trim().toLowerCase());

/** Request builders (pure apart from hashing) — exported for tests. */
export async function buildPurchaseRequest(p: Platform, pixelId: string, token: string, testCode: string, e: PurchaseInput): Promise<{ url: string; init: RequestInit }> {
  const phoneDigits = e.phone.replace(/\D/g, "");
  const [ph, em, ext] = await Promise.all([h(phoneDigits), e.email ? h(e.email) : Promise.resolve(null), h(e.customerId)]);
  const json = (body: unknown, headers: Record<string, string> = {}) => ({ method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
  if (p === "meta") {
    const body: Record<string, unknown> = {
      data: [
        {
          event_name: "Purchase",
          event_time: e.timeSec,
          event_id: e.orderId,
          action_source: "website",
          event_source_url: e.attr.url,
          user_data: { ph: [ph], ...(em ? { em: [em] } : {}), external_id: [ext], client_ip_address: e.attr.ip, client_user_agent: e.attr.ua, fbp: e.attr.fbp, fbc: e.attr.fbc },
          custom_data: { currency: e.currency, value: e.value, order_id: String(e.orderNumber), content_type: "product", content_ids: e.items.map((i) => i.id), contents: e.items.map((i) => ({ id: i.id, quantity: i.qty, item_price: i.price })), num_items: e.items.reduce((s, i) => s + i.qty, 0) },
        },
      ],
      ...(testCode ? { test_event_code: testCode } : {}),
    };
    return { url: `https://graph.facebook.com/v23.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`, init: json(body) };
  }
  if (p === "tiktok") {
    const tPhone = await h("+" + phoneDigits);
    const body: Record<string, unknown> = {
      event_source: "web",
      event_source_id: pixelId,
      data: [
        {
          event: "CompletePayment",
          event_time: e.timeSec,
          event_id: e.orderId,
          user: { phone: tPhone, ...(em ? { email: em } : {}), external_id: ext, ip: e.attr.ip, user_agent: e.attr.ua, ttp: e.attr.ttp, ttclid: e.attr.ttclid },
          page: { url: e.attr.url },
          properties: { currency: e.currency, value: e.value, order_id: String(e.orderNumber), content_type: "product", contents: e.items.map((i) => ({ content_id: i.id, quantity: i.qty, price: i.price })) },
        },
      ],
      ...(testCode ? { test_event_code: testCode } : {}),
    };
    return { url: "https://business-api.tiktok.com/open_api/v1.3/event/track/", init: json(body, { "Access-Token": token }) };
  }
  const body = {
    data: [
      {
        event_name: "PURCHASE",
        event_time: e.timeSec,
        event_id: e.orderId,
        action_source: "WEB",
        event_source_url: e.attr.url,
        user_data: { ph: [ph], ...(em ? { em: [em] } : {}), external_id: [ext], client_ip_address: e.attr.ip, client_user_agent: e.attr.ua, sc_cookie1: e.attr.scid, sc_click_id: e.attr.sccid },
        custom_data: { currency: e.currency, value: e.value, order_id: String(e.orderNumber), content_ids: e.items.map((i) => i.id), num_items: e.items.reduce((s, i) => s + i.qty, 0) },
      },
    ],
  };
  return { url: `https://tr.snapchat.com/v3/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`, init: json(body) };
}

export type CapiLogEntry = { at: number; platform: Platform; order: number; ok: boolean; status: number; message: string };

async function log(env: Env, entries: CapiLogEntry[]) {
  if (!entries.length) return;
  const cur = await getSetting(env.DB, "capi_log", z.array(z.any()), []);
  await putSetting(env.DB, "capi_log", [...entries, ...cur].slice(0, 40));
}

/** Server-side Purchase to every enabled platform that has a token. Never throws. */
export async function sendPurchaseEvents(env: Env, orderId: string): Promise<CapiLogEntry[]> {
  const m = await getMarketing(env);
  const active = PLATFORMS.filter((p) => m[p].enabled && m[p].pixelId && m[p].tokenEnc);
  if (!active.length) return [];
  const db = getDb(env.DB);
  const o = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return [];
  const [cu, items] = await Promise.all([
    db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get(),
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId)),
  ]);
  if (!cu) return [];
  const attr = attributionSchema.safeParse(o.attribution ?? {}).data ?? {};
  const input: PurchaseInput = {
    orderId: o.id,
    orderNumber: o.number,
    value: o.totalHalalas / 100,
    currency: "SAR",
    timeSec: Math.floor((o.paidAt ?? Date.now()) / 1000),
    phone: cu.phone,
    email: cu.email,
    customerId: cu.id,
    items: items.map((i) => ({ id: i.productId, qty: i.qty, price: i.unitPriceHalalas / 100 })),
    attr,
  };
  const results = await Promise.all(
    active.map(async (p): Promise<CapiLogEntry> => {
      try {
        const token = await decryptField(env.DATA_KEY, m[p].tokenEnc!);
        const { url, init } = await buildPurchaseRequest(p, m[p].pixelId, token, m[p].testCode, input);
        const res = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) });
        const text = (await res.text()).slice(0, 300);
        // TikTok answers 200 with {"code":<non-zero>} on errors
        const ok = res.ok && !(p === "tiktok" && /"code":\s*[1-9]/.test(text));
        return { at: Date.now(), platform: p, order: o.number, ok, status: res.status, message: ok ? "تم الإرسال" : text.replace(/access_token=[^&"]+/g, "access_token=***") };
      } catch (e) {
        return { at: Date.now(), platform: p, order: o.number, ok: false, status: 0, message: String((e as Error).message ?? e).slice(0, 200) };
      }
    }),
  );
  await log(env, results).catch(() => {});
  return results;
}
