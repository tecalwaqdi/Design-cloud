import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import type { Env } from "../env";
import { hmacHex } from "./crypto";
import { getDb, schema } from "./db";
import { getSetting } from "./settings";

/** Orders that have been paid for and so have an invoice. */
export const INVOICE_STATUSES = new Set(["paid", "processing", "delivered"]);

/** Unguessable per-order token so an invoice can be opened from a shared link without logging in. */
export async function invoiceToken(env: Pick<Env, "DATA_KEY">, orderId: string): Promise<string> {
  return (await hmacHex(env.DATA_KEY, `invoice:${orderId}`)).slice(0, 24);
}

export async function invoicePath(env: Pick<Env, "DATA_KEY">, o: { id: string; number: number }) {
  return `/invoice/${o.number}?t=${await invoiceToken(env, o.id)}`;
}

const METHOD_AR: Record<string, string> = {
  apple_pay: "Apple Pay", applepay: "Apple Pay", mada: "مدى", visa: "فيزا", mastercard: "ماستركارد", amex: "أمريكان إكسبريس",
  stc_pay: "STC Pay", stcpay: "STC Pay", tabby: "تابي", tamara: "تمارا", wallet: "رصيد المحفظة", test: "تجريبي",
};
export const methodLabel = (m: string | null | undefined) => (m ? METHOD_AR[m.toLowerCase()] ?? m.replace(/_/g, " ") : "بطاقة");

const themeLite = z.object({ storeName: z.object({ ar: z.string(), en: z.string().default("") }), logoUrl: z.string().default(""), whatsapp: z.string().default("") }).passthrough();
const taxLite = z.object({ vatRegistered: z.boolean().default(false), vatNumber: z.string().default("") }).passthrough();

export async function buildInvoice(env: Env, orderId: string) {
  const db = getDb(env.DB);
  const o = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).get();
  if (!o) return null;
  const [cu, items, pays, store, tax] = await Promise.all([
    db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).get(),
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)),
    db.select().from(schema.payments).where(eq(schema.payments.orderId, o.id)),
    getSetting(env.DB, "theme", themeLite, { storeName: { ar: "يوكي ستور", en: "YUKI STORE" }, logoUrl: "", whatsapp: "" }),
    getSetting(env.DB, "tax", taxLite, { vatRegistered: false, vatNumber: "" }),
  ]);
  // Products tagged "invoice-details" list their short description, one line per item of work, under their name.
  const pids = [...new Set(items.map((i) => i.productId).filter((x): x is string => !!x))];
  const prods = pids.length ? await db.select({ id: schema.products.id, tags: schema.products.tags, short: schema.products.shortDescription }).from(schema.products).where(inArray(schema.products.id, pids)) : [];
  const details = new Map(prods.filter((p) => (Array.isArray(p.tags) ? p.tags : []).includes("invoice-details")).map((p) => [p.id, p.short.split(/\n+/).map((l) => l.replace(/^[\s•\-–*]+/, "").trim()).filter(Boolean)]));
  const pay = pays.filter((p) => p.status === "paid").sort((a, b) => (b.paidAt ?? 0) - (a.paidAt ?? 0))[0];
  const sar = (h: number | null | undefined) => (h ?? 0) / 100;
  return {
    number: o.number,
    status: o.status,
    createdAt: o.createdAt,
    paidAt: o.paidAt ?? pay?.paidAt ?? null,
    customer: { name: cu?.name?.trim() || "عميل", phone: cu?.phone ?? "", email: cu?.email ?? "" },
    store: { name: store.storeName.ar, nameEn: store.storeName.en, logo: store.logoUrl, phone: store.whatsapp, vatNumber: tax.vatRegistered ? tax.vatNumber : "" },
    payment: { method: methodLabel(pay?.method), amount: sar(pay?.amountHalalas ?? o.totalHalalas) },
    items: items.map((i) => ({ name: i.name, option: i.optionLabel, details: (i.productId && details.get(i.productId)) || [], image: i.image, qty: i.qty, unitPrice: sar(i.unitPriceHalalas), total: sar(i.totalHalalas) })),
    subtotal: sar(o.subtotalHalalas),
    discounts: [
      o.discountHalalas ? { label: o.couponCode ? `كود الخصم (${o.couponCode})` : "الخصم", amount: sar(o.discountHalalas) } : null,
      o.offerDiscountHalalas ? { label: o.offerName ? `عرض: ${o.offerName}` : "خصم العرض", amount: sar(o.offerDiscountHalalas) } : null,
      o.groupDiscountHalalas ? { label: "خصم مجموعة العملاء", amount: sar(o.groupDiscountHalalas) } : null,
      o.pointsDiscountHalalas ? { label: "خصم النقاط", amount: sar(o.pointsDiscountHalalas) } : null,
    ].filter((x): x is { label: string; amount: number } => !!x),
    vat: sar(o.vatHalalas),
    total: sar(o.totalHalalas),
  };
}
