import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { Env } from "../env";
import { decryptField, newId } from "./crypto";
import { getDb, schema } from "./db";
import { getSetting } from "./settings";

/** WhatsApp Cloud API (Meta) — direct integration, no BSP. */
export const GRAPH = "https://graph.facebook.com/v21.0";

export const whatsappSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  phoneNumberId: z.string().default(""),
  wabaId: z.string().default(""),
  accessTokenEnc: z.string().nullable().default(null),
  tokenPreview: z.string().default(""),
  /** Meta App Secret (encrypted): verifies X-Hub-Signature-256 on incoming webhooks. */
  appSecretEnc: z.string().nullable().default(null),
  /** Random token Meta echoes back when the webhook URL is registered. */
  verifyToken: z.string().default(""),
  webhookVerifiedAt: z.number().nullable().default(null),
  /** Store's WhatsApp number (E.164) used for wa.me login links. */
  businessPhone: z.string().default(""),
  /** Customers log in by sending a code from WhatsApp (free) instead of receiving one (paid). */
  inboundLogin: z.boolean().default(true),
  /** Base URLs baked into the templates' link buttons (must be the final store/admin domains). */
  storeUrl: z.string().default(""),
  adminUrl: z.string().default(""),
  /** Staff numbers (E.164) that receive new-order alerts. */
  adminPhones: z.array(z.string()).max(5).default([]),
  events: z
    .object({ otp: z.boolean().default(true), customerPaid: z.boolean().default(true), customerDelivered: z.boolean().default(true), adminNewOrder: z.boolean().default(true) })
    .default({}),
  templates: z
    .object({
      otp: z.string().default("lufy_login_code"),
      orderReceived: z.string().default("lufy_order_received"),
      orderDelivered: z.string().default("lufy_order_delivered"),
      adminNewOrder: z.string().default("lufy_admin_new_order_v2"),
    })
    .default({}),
  language: z.string().default("ar"),
});
export type WhatsappSettings = z.infer<typeof whatsappSettingsSchema>;
export const DEFAULT_WA = whatsappSettingsSchema.parse({});

export interface WaConfig {
  settings: WhatsappSettings;
  token: string;
  phoneNumberId: string;
}

// Overridable for tests (outbound calls to Meta are mocked there).
let fetcher: typeof fetch = (...a) => fetch(...a);
export const __setWaFetch = (f: typeof fetch) => {
  fetcher = f;
};

/** Settings from the admin panel (token encrypted in D1); env secrets act as a fallback. */
export async function getWaConfig(env: Env): Promise<WaConfig | null> {
  const s = await getSetting(env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
  const token = s.accessTokenEnc ? await decryptField(env.DATA_KEY, s.accessTokenEnc) : (env.WHATSAPP_TOKEN ?? "");
  const phoneNumberId = s.phoneNumberId || env.WHATSAPP_PHONE_NUMBER_ID || "";
  const enabled = s.enabled || (!!env.WHATSAPP_TOKEN && !!env.WHATSAPP_PHONE_NUMBER_ID);
  if (!enabled || !token || !phoneNumberId) return null;
  if (!s.enabled && env.WHATSAPP_OTP_TEMPLATE) s.templates.otp = env.WHATSAPP_OTP_TEMPLATE;
  return { settings: s, token, phoneNumberId };
}

export interface SendResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

type Component = { type: string; sub_type?: string; index?: string; parameters: { type: "text"; text: string }[] };

export async function sendTemplate(cfg: WaConfig, to: string, template: string, components: Component[]): Promise<SendResult> {
  try {
    const res = await fetcher(`${GRAPH}/${cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.token}`, "content-type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: to.replace(/^\+/, ""),
        type: "template",
        template: { name: template, language: { code: cfg.settings.language }, components },
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string; error_user_msg?: string } };
    return res.ok ? { ok: true, providerId: data.messages?.[0]?.id } : { ok: false, error: data.error?.error_user_msg ?? data.error?.message ?? `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: String((e as Error).message ?? e) };
  }
}

const body = (...vals: (string | number)[]): Component => ({ type: "body", parameters: vals.map((v) => ({ type: "text", text: String(v) })) });
const urlButton = (suffix: string | number): Component => ({ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: String(suffix) }] });

/** OTP via the authentication template (copy-code button). */
export const otpComponents = (code: string): Component[] => [body(code), urlButton(code)];

export async function sendText(cfg: WaConfig, to: string, text: string): Promise<SendResult> {
  try {
    const res = await fetcher(`${GRAPH}/${cfg.phoneNumberId}/messages`, {
      method: "POST",
      headers: { authorization: `Bearer ${cfg.token}`, "content-type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: to.replace(/^\+/, ""), type: "text", text: { body: text, preview_url: true } }),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message?: string } };
    return res.ok ? { ok: true, providerId: data.messages?.[0]?.id } : { ok: false, error: data.error?.message ?? `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: String((e as Error).message ?? e) };
  }
}

/** Customer-service window: 24h after the customer's last message, with a 10-minute safety margin. */
const WINDOW_MS = 24 * 3600_000 - 10 * 60_000;
export async function windowOpen(env: Env, phone: string): Promise<boolean> {
  const row = await getDb(env.DB).select().from(schema.waContacts).where(eq(schema.waContacts.phone, phone)).get();
  return !!row && Date.now() - row.lastInboundAt < WINDOW_MS;
}

/**
 * Sends once per (purpose, refId) — repeated triggers never spam the customer.
 * Inside the 24h window a plain text is sent (free); outside it, the approved template (paid).
 */
async function sendOnce(env: Env, cfg: WaConfig, purpose: string, refId: string, to: string, freeText: string, template: string, components: Component[]) {
  const db = getDb(env.DB);
  const prior = await db.select({ id: schema.messageLog.id }).from(schema.messageLog).where(and(eq(schema.messageLog.purpose, purpose), eq(schema.messageLog.refId, refId), eq(schema.messageLog.status, "sent"))).get();
  if (prior) return { ok: true, skipped: true };
  const free = await windowOpen(env, to);
  const r = free ? await sendText(cfg, to, freeText) : await sendTemplate(cfg, to, template, components);
  await db.insert(schema.messageLog).values({ id: newId(), channel: "whatsapp", provider: free ? "wa_service" : "wa_template", to, purpose, refId, status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
  return r;
}

const sar = (halalas: number) => (halalas / 100).toFixed(2);

/** Called after a payment settles. Customer gets "received" unless the order was delivered instantly. */
export async function notifyOrderPaid(env: Env, orderId: string) {
  const cfg = await getWaConfig(env);
  if (!cfg) return;
  const db = getDb(env.DB);
  const o = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return;
  const cu = await db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get();
  const t = cfg.settings.templates;
  if (cu && cfg.settings.events.customerPaid && o.status !== "delivered") {
    const store = await getSetting(env.DB, "theme", z.object({ storeName: z.object({ ar: z.string() }) }).passthrough(), { storeName: { ar: "لوفي ستور" } });
    const link = `${cfg.settings.storeUrl.replace(/\/+$/, "")}/account/orders/${o.number}`;
    await sendOnce(env, cfg, "order_received", o.id, cu.phone,
      `شكرًا لتسوقك من ${store.storeName.ar} 🌟\nتم استلام الدفع لطلبك رقم #${o.number} بقيمة ${sar(o.totalHalalas)} ريال، وجارٍ تجهيزه.\nتابع طلبك: ${link}`,
      t.orderReceived, [body(store.storeName.ar, o.number, sar(o.totalHalalas)), urlButton(o.number)]);
  }
  if (cfg.settings.events.adminNewOrder) {
    const state = o.status === "delivered" ? "سُلِّم آليًا" : "بانتظار التسليم";
    const items = await db.select({ name: schema.orderItems.name, option: schema.orderItems.optionLabel, qty: schema.orderItems.qty }).from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
    // Template parameters may not contain line breaks: one line, trimmed.
    const products = items.map((i) => `${i.name}${i.option ? ` (${i.option})` : ""}${i.qty > 1 ? ` ×${i.qty}` : ""}`).join("، ").replace(/\s+/g, " ").slice(0, 300) || "—";
    const who = (cu?.name?.trim() || "عميل").replace(/\s+/g, " ").slice(0, 60);
    for (const phone of cfg.settings.adminPhones) {
      const link = `${cfg.settings.adminUrl.replace(/\/+$/, "")}/orders/${o.id}`;
      await sendOnce(env, cfg, "admin_new_order", `${o.id}:${phone}`, phone,
        `🛒 طلب جديد رقم #${o.number}\nالعميل: ${who}\nالمنتجات: ${products}\nالمبلغ: ${sar(o.totalHalalas)} ريال\nالحالة: ${state}\nافتح الطلب: ${link}`,
        t.adminNewOrder, [body(o.number, who, products, sar(o.totalHalalas), state), urlButton(o.id)]);
    }
  }
}

/** Called when an order becomes fully delivered (automatic or manual). The data itself stays on the order page. */
export async function notifyOrderDelivered(env: Env, orderId: string) {
  const cfg = await getWaConfig(env);
  if (!cfg || !cfg.settings.events.customerDelivered) return;
  const db = getDb(env.DB);
  const o = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return;
  const cu = await db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get();
  if (!cu) return;
  const link = `${cfg.settings.storeUrl.replace(/\/+$/, "")}/account/orders/${o.number}`;
  await sendOnce(env, cfg, "order_delivered", o.id, cu.phone, `✅ تم تسليم طلبك رقم #${o.number}\nبيانات التسليم في صفحة طلبك (لا تشاركها مع أحد):\n${link}`, cfg.settings.templates.orderDelivered, [body(o.number), urlButton(o.number)]);
}

// ─── Template definitions (submitted to Meta for review from the admin panel) ───

export function templateDefinitions(s: WhatsappSettings) {
  const store = s.storeUrl.replace(/\/+$/, "");
  const admin = s.adminUrl.replace(/\/+$/, "");
  return [
    {
      key: "otp",
      name: s.templates.otp,
      category: "AUTHENTICATION",
      language: s.language,
      components: [
        { type: "BODY", add_security_recommendation: true },
        { type: "FOOTER", code_expiration_minutes: 5 },
        { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE", text: "نسخ الرمز" }] },
      ],
    },
    {
      key: "orderReceived",
      name: s.templates.orderReceived,
      category: "UTILITY",
      language: s.language,
      components: [
        { type: "BODY", text: "شكرًا لتسوقك من {{1}}\nتم استلام الدفع لطلبك رقم #{{2}} بقيمة {{3}} ريال، وجارٍ تجهيزه.\nتابع حالة طلبك من الزر أدناه.", example: { body_text: [["لوفي ستور", "10001", "245.00"]] } },
        { type: "BUTTONS", buttons: [{ type: "URL", text: "عرض الطلب", url: `${store}/account/orders/{{1}}`, example: [`${store}/account/orders/10001`] }] },
      ],
    },
    {
      key: "orderDelivered",
      name: s.templates.orderDelivered,
      category: "UTILITY",
      language: s.language,
      components: [
        { type: "BODY", text: "تم تسليم طلبك رقم #{{1}} بنجاح.\nبيانات التسليم متاحة الآن في صفحة طلبك، ولا تشاركها مع أحد.", example: { body_text: [["10001"]] } },
        { type: "BUTTONS", buttons: [{ type: "URL", text: "عرض بيانات الطلب", url: `${store}/account/orders/{{1}}`, example: [`${store}/account/orders/10001`] }] },
      ],
    },
    {
      key: "adminNewOrder",
      name: s.templates.adminNewOrder,
      category: "UTILITY",
      language: s.language,
      components: [
        { type: "BODY", text: "طلب جديد رقم #{{1}}\nالعميل: {{2}}\nالمنتجات: {{3}}\nالمبلغ: {{4}} ريال\nالحالة: {{5}}\nافتح الطلب من لوحة التحكم.", example: { body_text: [["10001", "محمد", "اشتراك هولك 3 شهور", "98.00", "بانتظار التسليم"]] } },
        { type: "BUTTONS", buttons: [{ type: "URL", text: "فتح الطلب", url: `${admin}/orders/{{1}}`, example: [`${admin}/orders/abc123`] }] },
      ],
    },
  ];
}

export async function graphCall(cfg: { token: string }, method: string, path: string, payload?: unknown) {
  const res = await fetcher(`${GRAPH}${path}`, {
    method,
    headers: { authorization: `Bearer ${cfg.token}`, ...(payload ? { "content-type": "application/json" } : {}) },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as any;
  return { ok: res.ok, status: res.status, data };
}

// ─── Inbound login (customer sends the code → free, and proves number ownership) ───

export const LOGIN_PREFIX = "رمز الدخول";
export const loginMessage = (store: string, code: string) => `${LOGIN_PREFIX} إلى ${store}: ${code}`;

export async function verifyWebhookSignature(env: Env, raw: string, header: string | undefined): Promise<boolean> {
  const s = await getSetting(env.DB, "whatsapp", whatsappSettingsSchema, DEFAULT_WA);
  if (!s.appSecretEnc || !header?.startsWith("sha256=")) return false;
  const secret = await decryptField(env.DATA_KEY, s.appSecretEnc);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = [...sig].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = header.slice(7);
  if (given.length !== hex.length) return false;
  let r = 0;
  for (let i = 0; i < hex.length; i++) r |= hex.charCodeAt(i) ^ given.charCodeAt(i);
  return r === 0;
}
