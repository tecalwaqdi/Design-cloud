import "server-only";
import type { Order, ShopSettings } from "./types";

/*
 * Online payment adapters. Fill the provider + keys in the dashboard (Store → Payments).
 *  - Moyasar (moyasar.com, Saudi Arabia): hosted invoice page — mada, Visa/Mastercard, Apple Pay, STC Pay.
 *  - Tap (tap.company, GCC): hosted charge page — KNET, Benefit, mada, cards, Apple Pay.
 * The browser is sent to the provider's page; when it comes back we ask the provider
 * for the real status (never trust the query string alone).
 */

const minor = (amount: number, decimals: number) => Math.round(amount * 10 ** decimals);

export async function startPayment(s: ShopSettings, o: Order, decimals: number, returnUrl: string): Promise<{ url: string; ref: string }> {
  const { provider, secretKey } = s.payment;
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
  const { provider, secretKey } = s.payment;
  try {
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
