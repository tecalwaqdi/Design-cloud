import "server-only";
import type { GatewayId, Order, ShopSettings } from "./types";

/*
 * Online payment adapters. Fill the provider + keys in the dashboard (Store → Payments).
 *  - Moyasar (moyasar.com, Saudi Arabia): hosted invoice page — mada, Visa/Mastercard, Apple Pay, STC Pay.
 *  - Tap (tap.company, GCC): hosted charge page — KNET, Benefit, mada, cards, Apple Pay.
 *  - Stripe (stripe.com, UK/EU): Checkout Session — cards, Apple Pay, Google Pay, Klarna.
 *  - PayPal (paypal.com): Orders v2 — PayPal wallet and Pay Later.
 * The browser is sent to the provider's page; when it comes back we ask the provider
 * for the real status (never trust the query string alone).
 */

const minor = (amount: number, decimals: number) => Math.round(amount * 10 ** decimals);

const paypalBase = (test: boolean) => (test ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com");
async function paypalToken(clientId: string, secret: string, test: boolean) {
  const res = await fetch(`${paypalBase(test)}/v1/oauth2/token`, {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${clientId}:${secret}`)}`, "content-type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!res.ok || !j.access_token) throw new Error(`paypal auth: ${j.error_description || res.status}`);
  return j.access_token;
}

export async function startPayment(s: ShopSettings, provider: GatewayId, o: Order, decimals: number, returnUrl: string): Promise<{ url: string; ref: string }> {
  const g = s.gateways[provider];
  const secretKey = g.secretKey;
  if (provider === "stripe") {
    const f = new URLSearchParams({
      mode: "payment",
      success_url: `${returnUrl}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl}&cancel=1`,
      client_reference_id: o.id,
      "metadata[order]": o.id,
      "metadata[number]": o.number,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": o.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(minor(o.total, decimals)),
      "line_items[0][price_data][product_data][name]": `Mediatrix ${o.number}`,
    });
    if (o.customer.email) f.set("customer_email", o.customer.email);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { authorization: `Bearer ${secretKey}`, "content-type": "application/x-www-form-urlencoded" },
      body: f.toString(),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: { message?: string } };
    if (!res.ok || !j.url || !j.id) throw new Error(`stripe: ${j.error?.message || res.status}`);
    return { url: j.url, ref: j.id };
  }
  if (provider === "paypal") {
    const token = await paypalToken(g.publishableKey, secretKey, g.testMode);
    const res = await fetch(`${paypalBase(g.testMode)}/v2/checkout/orders`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "paypal-request-id": `mtx-${o.id}-${Date.now()}` },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [{ reference_id: o.id, custom_id: o.id, invoice_id: o.number, description: `Mediatrix ${o.number}`, amount: { currency_code: o.currency, value: o.total.toFixed(decimals) } }],
        payment_source: { paypal: { experience_context: { brand_name: "Mediatrix", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING", return_url: returnUrl, cancel_url: `${returnUrl}&cancel=1` } } },
      }),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; links?: { rel: string; href: string }[]; message?: string };
    const link = j.links?.find((x) => x.rel === "payer-action" || x.rel === "approve")?.href;
    if (!res.ok || !j.id || !link) throw new Error(`paypal: ${j.message || res.status}`);
    return { url: link, ref: j.id };
  }
  if (provider === "moyasar") {
    const res = await fetch("https://api.moyasar.com/v1/invoices", {
      method: "POST",
      headers: { authorization: `Basic ${btoa(`${secretKey}:`)}`, "content-type": "application/json" },
      body: JSON.stringify({
        amount: minor(o.total, decimals),
        currency: o.currency,
        description: `${o.number}`,
        success_url: returnUrl,
        back_url: returnUrl,
        callback_url: returnUrl,
        metadata: { order: o.id, number: o.number },
      }),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; url?: string; message?: string };
    if (!res.ok || !j.url || !j.id) throw new Error(`moyasar: ${j.message || res.status}`);
    return { url: j.url, ref: j.id };
  }
  if (provider === "tap") {
    const [first, ...rest] = o.customer.name.split(" ");
    const res = await fetch("https://api.tap.company/v2/charges", {
      method: "POST",
      headers: { authorization: `Bearer ${secretKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        amount: o.total,
        currency: o.currency,
        description: o.number,
        reference: { order: o.id, transaction: o.number },
        customer: {
          first_name: first || "Customer",
          last_name: rest.join(" ") || undefined,
          email: o.customer.email || undefined,
          phone: { country_code: "", number: o.customer.phone.replace(/\D/g, "") },
        },
        source: { id: "src_all" },
        redirect: { url: returnUrl },
      }),
    });
    const j = (await res.json().catch(() => ({}))) as { id?: string; transaction?: { url?: string }; errors?: { description?: string }[] };
    if (!res.ok || !j.transaction?.url || !j.id) throw new Error(`tap: ${j.errors?.[0]?.description || res.status}`);
    return { url: j.transaction.url, ref: j.id };
  }
  throw new Error("no payment provider");
}

/** Asks the provider whether the payment for this order went through. */
export async function checkPayment(s: ShopSettings, o: Order, query: URLSearchParams): Promise<"paid" | "failed" | "pending"> {
  const provider = o.gateway;
  if (!provider) return "pending";
  const g = s.gateways[provider];
  const secretKey = g.secretKey;
  try {
    if (provider === "stripe" && o.payRef) {
      const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(o.payRef)}`, { headers: { authorization: `Bearer ${secretKey}` } });
      const j = (await res.json()) as { payment_status?: string; status?: string; client_reference_id?: string };
      if (j.client_reference_id && j.client_reference_id !== o.id) return "failed";
      if (j.payment_status === "paid") return "paid";
      if (query.get("cancel") || j.status === "expired") return "failed";
      return "pending";
    }
    if (provider === "paypal" && o.payRef) {
      if (query.get("cancel")) return "failed";
      const token = await paypalToken(g.publishableKey, secretKey, g.testMode);
      const base = paypalBase(g.testMode);
      let j = (await (await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(o.payRef)}`, { headers: { authorization: `Bearer ${token}` } })).json()) as { status?: string; purchase_units?: { custom_id?: string; reference_id?: string }[] };
      const ref = j.purchase_units?.[0];
      if (ref && (ref.custom_id || ref.reference_id) !== o.id) return "failed";
      if (j.status === "APPROVED") {
        const cap = await fetch(`${base}/v2/checkout/orders/${encodeURIComponent(o.payRef)}/capture`, {
          method: "POST",
          headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "paypal-request-id": `mtx-cap-${o.id}` },
        });
        j = (await cap.json()) as typeof j;
      }
      if (j.status === "COMPLETED") return "paid";
      return j.status === "VOIDED" ? "failed" : "pending";
    }
    if (provider === "moyasar" && o.payRef) {
      const res = await fetch(`https://api.moyasar.com/v1/invoices/${encodeURIComponent(o.payRef)}`, { headers: { authorization: `Basic ${btoa(`${secretKey}:`)}` } });
      const j = (await res.json()) as { status?: string; amount?: number };
      if (j.status === "paid") return "paid";
      return j.status === "failed" || j.status === "canceled" || j.status === "expired" ? "failed" : "pending";
    }
    if (provider === "tap") {
      const id = query.get("tap_id") || o.payRef;
      if (!id) return "pending";
      const res = await fetch(`https://api.tap.company/v2/charges/${encodeURIComponent(id)}`, { headers: { authorization: `Bearer ${secretKey}` } });
      const j = (await res.json()) as { status?: string; reference?: { order?: string } };
      if (j.reference?.order && j.reference.order !== o.id) return "failed";
      if (j.status === "CAPTURED") return "paid";
      return ["INITIATED", "IN_PROGRESS"].includes(j.status || "") ? "pending" : "failed";
    }
  } catch {
    return "pending";
  }
  return "pending";
}
