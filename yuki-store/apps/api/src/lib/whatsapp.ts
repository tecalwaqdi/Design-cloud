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
      otp: z.string().default("yuki_login_code"),
      orderReceived: z.string().default("yuki_order_received"),
      orderDelivered: z.string().default("yuki_order_delivered"),
      adminNewOrder: z.string().default("yuki_admin_new_order"),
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

/** Sends once per (purpose, refId): repeated triggers (cron + customer + staff) never spam the customer. */
async function sendOnce(env: Env, cfg: WaConfig, purpose: string, refId: string, to: string, template: string, components: Component[]) {
  const db = getDb(env.DB);
  const prior = await db.select({ id: schema.messageLog.id }).from(schema.messageLog).where(and(eq(schema.messageLog.purpose, purpose), eq(schema.messageLog.refId, refId), eq(schema.messageLog.status, "sent"))).get();
  if (prior) return { ok: true, skipped: true };
  const r = await sendTemplate(cfg, to, template, components);
  await db.insert(schema.messageLog).values({ id: newId(), channel: "whatsapp", provider: "whatsapp_cloud", to, purpose, refId, status: r.ok ? "sent" : "failed", providerId: r.providerId ?? null, error: r.error ?? null });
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
    const store = await getSetting(env.DB, "theme", z.object({ storeName: z.object({ ar: z.string() }) }).passthrough(), { storeName: { ar: "يوكي ستور" } });
    await sendOnce(env, cfg, "order_received", o.id, cu.phone, t.orderReceived, [body(store.storeName.ar, o.number, sar(o.totalHalalas)), urlButton(o.number)]);
  }
  if (cfg.settings.events.adminNewOrder) {
    const state = o.status === "delivered" ? "سُلِّم آليًا" : "بانتظار التسليم";
    for (const phone of cfg.settings.adminPhones) {
      await sendOnce(env, cfg, "admin_new_order", `${o.id}:${phone}`, phone, t.adminNewOrder, [body(o.number, sar(o.totalHalalas), state), urlButton(o.id)]);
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
  await sendOnce(env, cfg, "order_delivered", o.id, cu.phone, cfg.settings.templates.orderDelivered, [body(o.number), urlButton(o.number)]);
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
        { type: "BODY", text: "شكرًا لتسوقك من {{1}}\nتم استلام الدفع لطلبك رقم #{{2}} بقيمة {{3}} ريال، وجارٍ تجهيزه.\nتابع حالة طلبك من الزر أدناه.", example: { body_text: [["يوكي ستور", "10001", "245.00"]] } },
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
        { type: "BODY", text: "طلب جديد رقم #{{1}}\nالمبلغ: {{2}} ريال\nالحالة: {{3}}\nافتح الطلب من لوحة التحكم.", example: { body_text: [["10001", "245.00", "بانتظار التسليم"]] } },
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
