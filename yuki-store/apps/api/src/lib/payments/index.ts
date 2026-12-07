import { z } from "zod";
import type { Env } from "../../env";
import { decryptField } from "../crypto";
import { getSetting } from "../settings";
import { ngeniusProvider, ngeniusSdkUrl } from "./ngenius";

export interface CheckoutInput {
  orderId: string;
  orderNumber: number;
  amountHalalas: number;
  title: string;
  customer: { name?: string | null; phone: string; email?: string | null };
}

export interface ProviderStatus {
  paid: boolean;
  amountHalalas?: number;
  currency?: string;
  method?: string | null;
  feeHalalas?: number | null;
  providerOrderId?: string | null;
  raw: unknown;
}

export interface PaymentProvider {
  name: "zero" | "test" | "ngenius";
  createCheckout(input: CheckoutInput): Promise<{ ref: string; url: string }>;
  getStatus(ref: string): Promise<ProviderStatus>;
}

export const paymentSettingsSchema = z.object({
  provider: z.enum(["none", "zero", "test", "ngenius"]).default("none"),
  /** Zero (00pays) API key, AES-GCM encrypted with DATA_KEY. Never returned to the browser. */
  zeroApiKeyEnc: z.string().nullable().default(null),
  zeroKeyPreview: z.string().default(""),
  /** N-Genius (Network International, KSA): service-account API key (encrypted) + outlet reference. */
  ngeniusKeyEnc: z.string().nullable().default(null),
  ngeniusKeyPreview: z.string().default(""),
  ngeniusOutlet: z.string().default(""),
  ngeniusEnv: z.enum(["sandbox", "live"]).default("sandbox"),
  /** Hosted Session (Web SDK) key: public by design (used in the browser), lets card fields live on our own pay page. */
  ngeniusSessionKey: z.string().default(""),
  ngeniusEmbedded: z.boolean().default(true),
  /** Minutes before an unpaid order expires. */
  expireMinutes: z.number().int().min(15).max(7 * 24 * 60).default(24 * 60),
});
export type PaymentSettings = z.infer<typeof paymentSettingsSchema>;
export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = paymentSettingsSchema.parse({});

export class PaymentProviderError extends Error {
  constructor(public httpStatus: number, message: string) {
    super(message);
  }
}

const ZERO_BASE = "https://zero.com.sa/api/v1";

/** Zero / 00pays quick paylinks: https://zero.com.sa/api/docs */
export function zeroProvider(apiKey: string, fetcher: typeof fetch = fetch): PaymentProvider {
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await fetcher(`${ZERO_BASE}${path}`, {
      method,
      headers: { "x-api-key": apiKey, accept: "application/json", ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => null)) as any;
    if (!res.ok) throw new PaymentProviderError(res.status, data?.message ?? `Zero HTTP ${res.status}`);
    return data;
  };
  return {
    name: "zero",
    async createCheckout(i) {
      const r = await call("POST", "/paylinks/quick", {
        title: i.title,
        amount: i.amountHalalas / 100,
        currency: "SAR",
        customer: { name: i.customer.name ?? undefined, phone: i.customer.phone, email: i.customer.email ?? undefined },
        metadata: { yukiOrderId: i.orderId, yukiOrderNumber: i.orderNumber },
      });
      const d = r?.data;
      if (!d?.paylinkId || !d?.url) throw new PaymentProviderError(502, "Zero returned no paylink");
      return { ref: String(d.paylinkId), url: String(d.url) };
    },
    async getStatus(ref) {
      const r = await call("GET", `/paylinks/${encodeURIComponent(ref)}/status`);
      const d = r?.data ?? {};
      const p = d.payment ?? null;
      return {
        paid: d.paymentStatus === "paid",
        amountHalalas: typeof d.amount === "number" ? Math.round(d.amount * 100) : undefined,
        currency: d.currency,
        method: p ? [p.method, p.cardType].filter(Boolean).join(":") || null : null,
        feeHalalas: p && typeof p.fee === "number" ? Math.round(p.fee * 100) : null,
        providerOrderId: d.orderId != null ? String(d.orderId) : null,
        raw: d,
      };
    },
  };
}

/** Simulated gateway for staging/tests. Payment state lives in the settings table. Never available in production. */
export function testProvider(d1: D1Database, storefrontBase: string): PaymentProvider {
  return {
    name: "test",
    async createCheckout(i) {
      const ref = `test_${crypto.randomUUID()}`;
      await d1.prepare("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)").bind(`testpay:${ref}`, JSON.stringify({ paid: false, amount: i.amountHalalas }), Date.now()).run();
      return { ref, url: `${storefrontBase}/checkout/test-pay?ref=${encodeURIComponent(ref)}` };
    },
    async getStatus(ref) {
      const row = await d1.prepare("SELECT value FROM settings WHERE key = ?").bind(`testpay:${ref}`).first<{ value: string }>();
      if (!row) throw new PaymentProviderError(404, "unknown test payment");
      const v = JSON.parse(row.value) as { paid: boolean; amount: number };
      return { paid: v.paid, amountHalalas: v.amount, currency: "SAR", method: v.paid ? "test:mada" : null, feeHalalas: v.paid ? Math.round(v.amount * 0.04) + 100 : null, providerOrderId: v.paid ? "T-1" : null, raw: v };
    },
  };
}

export async function resolvePaymentProvider(env: Env, storefrontBase = ""): Promise<PaymentProvider | null> {
  const s = await getSetting(env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
  if (s.provider === "zero") {
    const key = s.zeroApiKeyEnc ? await decryptField(env.DATA_KEY, s.zeroApiKeyEnc) : env.ZERO_API_KEY;
    return key ? zeroProvider(key) : null;
  }
  if (s.provider === "ngenius") return ngeniusFrom(env, s, storefrontBase);
  if (s.provider === "test" && env.ENVIRONMENT !== "production") return testProvider(env.DB, storefrontBase);
  return null;
}

/** Card fields embedded on the store's own pay page (N-Genius Web SDK), when configured. */
export async function embeddedPaymentConfig(env: Env) {
  const s = await getSetting(env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
  if (s.provider !== "ngenius" || !s.ngeniusEmbedded || !s.ngeniusSessionKey || !s.ngeniusOutlet || !s.ngeniusKeyEnc) return null;
  return { provider: "ngenius" as const, apiKey: s.ngeniusSessionKey, outletRef: s.ngeniusOutlet, sdkUrl: ngeniusSdkUrl(s.ngeniusEnv) };
}

/** The N-Genius provider with its session-payment call (null unless N-Genius is configured). */
export async function ngeniusFor(env: Env, storefrontBase = "") {
  const s = await getSetting(env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
  return ngeniusFrom(env, s, storefrontBase);
}

async function ngeniusFrom(env: Env, s: PaymentSettings, storefrontBase: string) {
  if (!s.ngeniusKeyEnc || !s.ngeniusOutlet) return null;
  return ngeniusProvider({ apiKey: await decryptField(env.DATA_KEY, s.ngeniusKeyEnc), outlet: s.ngeniusOutlet, env: s.ngeniusEnv }, storefrontBase);
}

/** Look up the provider that created a given payment (the active provider may have changed since). */
export async function providerFor(env: Env, name: string): Promise<PaymentProvider | null> {
  const s = await getSetting(env.DB, "payments", paymentSettingsSchema, DEFAULT_PAYMENT_SETTINGS);
  if (name === "zero") {
    const key = s.zeroApiKeyEnc ? await decryptField(env.DATA_KEY, s.zeroApiKeyEnc) : env.ZERO_API_KEY;
    return key ? zeroProvider(key) : null;
  }
  if (name === "ngenius") return ngeniusFrom(env, s, "");
  if (name === "test" && env.ENVIRONMENT !== "production") return testProvider(env.DB, "");
  return null;
}
