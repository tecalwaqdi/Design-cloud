import { PaymentProviderError, type PaymentProvider } from "./index";

/** N-Genius Online (Network International) — Saudi Arabia gateways. */
export const NGENIUS_HOSTS = {
  sandbox: "https://api-gateway.sandbox.ksa.ngenius-payments.com",
  live: "https://api-gateway.ksa.ngenius-payments.com",
} as const;
export type NgeniusEnv = keyof typeof NGENIUS_HOSTS;
/** Hosted payment page / Web SDK hosts. */
export const NGENIUS_PAYPAGE = {
  sandbox: "https://paypage.sandbox.ksa.ngenius-payments.com",
  live: "https://paypage.ksa.ngenius-payments.com",
} as const;
export const ngeniusSdkUrl = (env: NgeniusEnv) => `${NGENIUS_PAYPAGE[env]}/hosted-sessions/sdk.js`;

const IDENTITY = "application/vnd.ni-identity.v1+json";
const PAYMENT = "application/vnd.ni-payment.v2+json";

/** Tokens live ~5 minutes; reuse them within an isolate. */
const tokens = new Map<string, { token: string; exp: number }>();

export interface NgeniusConfig { apiKey: string; outlet: string; env: NgeniusEnv }

export type NgeniusProvider = PaymentProvider & {
  /** Pays with a one-time Web SDK session id; returns the gateway's full payment response (needed by the SDK for 3-D Secure). */
  payWithSession(sessionId: string, amountHalalas: number, orderNumber: number): Promise<any>;
};

export function ngeniusProvider(cfg: NgeniusConfig, storefrontBase = "", fetcher: typeof fetch = (...a) => fetch(...a)): NgeniusProvider {
  const base = NGENIUS_HOSTS[cfg.env];
  const realm = cfg.env === "sandbox" ? "ni" : "networkinternational";

  async function token(force = false): Promise<string> {
    const k = `${cfg.env}:${cfg.apiKey.slice(-8)}`;
    const hit = tokens.get(k);
    if (!force && hit && hit.exp > Date.now()) return hit.token;
    const req = (body?: string) =>
      fetcher(`${base}/identity/auth/access-token`, { method: "POST", headers: { authorization: `Basic ${cfg.apiKey}`, "content-type": IDENTITY, accept: IDENTITY }, body });
    let res = await req();
    // Some accounts expect the realm in the body.
    if (res.status === 400 || res.status === 415) res = await req(JSON.stringify({ realmName: realm }));
    const txt = await res.text();
    let d: { access_token?: string; expires_in?: number; message?: string } | null = null;
    try { d = JSON.parse(txt); } catch { /* not JSON */ }
    if (!res.ok || !d?.access_token) throw new PaymentProviderError(res.status === 200 ? 502 : res.status, d?.message ?? `N-Genius auth HTTP ${res.status}: ${txt.replace(/\s+/g, " ").slice(0, 200)}`);
    tokens.set(k, { token: d.access_token, exp: Date.now() + Math.max(30, (d.expires_in ?? 300) - 30) * 1000 });
    return d.access_token;
  }

  async function call(method: string, path: string, body?: unknown, retried = false): Promise<any> {
    const res = await fetcher(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${await token(retried)}`, accept: PAYMENT, ...(body ? { "content-type": PAYMENT } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401 && !retried) return call(method, path, body, true);
    const d = (await res.json().catch(() => null)) as any;
    if (!res.ok) throw new PaymentProviderError(res.status, d?.errors?.[0]?.message ?? d?.message ?? `N-Genius HTTP ${res.status}`);
    return d;
  }

  const outlet = encodeURIComponent(cfg.outlet);
  return {
    name: "ngenius",
    async payWithSession(sessionId, amountHalalas, orderNumber) {
      const path = `/transactions/outlets/${outlet}/payment/hosted-session/${encodeURIComponent(sessionId)}`;
      const base = { action: "PURCHASE", amount: { currencyCode: "SAR", value: amountHalalas } };
      try {
        return await call("POST", path, { ...base, merchantOrderReference: String(orderNumber) });
      } catch (e) {
        // Older gateways reject unknown fields on this endpoint; retry with the documented minimum.
        if (e instanceof PaymentProviderError && (e.httpStatus === 400 || e.httpStatus === 422) && /merchantOrderReference|unrecognized|unknown/i.test(e.message)) return call("POST", path, base);
        throw e;
      }
    },
    async createCheckout(i) {
      const back = storefrontBase ? `${storefrontBase.replace(/\/+$/, "")}/account/orders/${i.orderNumber}` : undefined;
      const d = await call("POST", `/transactions/outlets/${outlet}/orders`, {
        action: "PURCHASE",
        amount: { currencyCode: "SAR", value: i.amountHalalas },
        language: "ar",
        merchantOrderReference: String(i.orderNumber),
        ...(i.customer.email ? { emailAddress: i.customer.email } : {}),
        ...(back ? { merchantAttributes: { redirectUrl: back, cancelUrl: back, skipConfirmationPage: true } } : {}),
      });
      const url = d?._links?.payment?.href;
      if (!d?.reference || !url) throw new PaymentProviderError(502, "N-Genius returned no payment page");
      return { ref: String(d.reference), url: String(url) };
    },
    async getStatus(ref) {
      const d = await call("GET", `/transactions/outlets/${outlet}/orders/${encodeURIComponent(ref)}`);
      const pays: any[] = d?._embedded?.payment ?? [];
      const ok = pays.find((p) => p?.state === "PURCHASED" || p?.state === "CAPTURED");
      const pm = ok?.paymentMethod ?? {};
      return {
        paid: !!ok,
        amountHalalas: typeof d?.amount?.value === "number" ? d.amount.value : undefined,
        currency: d?.amount?.currencyCode,
        method: ok ? [pm.wallet, pm.name].filter(Boolean).join(":").toLowerCase() || "card" : null,
        feeHalalas: null,
        providerOrderId: d?.reference ?? null,
        raw: { reference: d?.reference, states: pays.map((p) => p?.state), errors: pays.map((p) => p?.authResponse?.resultMessage ?? p?.["3ds"]?.status ?? null).filter(Boolean), links: Object.keys(d?._links ?? {}) },
      };
    },
  };
}

/** Validates credentials by requesting a token (no money moves). */
export async function ngeniusCheck(cfg: NgeniusConfig, fetcher?: typeof fetch) {
  const p = ngeniusProvider(cfg, "", fetcher);
  try {
    // Any well-formed but unknown order reference: auth + outlet are checked, no money moves.
    await p.getStatus(crypto.randomUUID());
    return { ok: true as const };
  } catch (e) {
    const status = e instanceof PaymentProviderError ? e.httpStatus : 0;
    // A valid key + outlet answers 404 for an unknown order.
    if (status === 404) return { ok: true as const };
    // Token was issued and the outlet answered; it only disliked the lookup reference.
    if (status === 400 && e instanceof Error && /order reference/i.test(e.message)) return { ok: true as const };
    return { ok: false as const, status, error: e instanceof Error ? e.message : "error" };
  }
}
