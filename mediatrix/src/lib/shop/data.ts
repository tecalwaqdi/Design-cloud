import "server-only";
import { delDoc, getDoc, getKV, listDocs, putDoc, setKV } from "../store";
import { defaultCategories, defaultProducts, defaultSettings } from "./defaults";
import type { Category, Order, Product, ShopSettings } from "./types";

/*
 * Online-store data. Settings live in the kv table; products, categories and orders
 * are JSON documents (D1 table `docs` on Cloudflare, JSON files locally).
 * The demo catalogue is written once, the first time the store is opened.
 */

let seeding: Promise<void> | null = null;
async function ensureSeed() {
  seeding ??= (async () => {
    if (await getKV("shop_seeded")) return;
    for (const c of defaultCategories) await putDoc("cat", c.id, JSON.stringify(c));
    for (const p of defaultProducts) await putDoc("product", p.id, JSON.stringify(p));
    await setKV("shop_seeded", new Date().toISOString());
  })().catch((e) => {
    seeding = null;
    throw e;
  });
  return seeding;
}

/* ------------------------------------------------------------ settings */

export async function getSettings(): Promise<ShopSettings> {
  const raw = await getKV("shop_settings");
  if (!raw) return structuredClone(defaultSettings);
  const saved = JSON.parse(raw) as Partial<ShopSettings>;
  return {
    ...structuredClone(defaultSettings),
    ...saved,
    payment: { ...defaultSettings.payment, ...(saved.payment ?? {}) },
    policies: { ...defaultSettings.policies, ...(saved.policies ?? {}) },
  };
}

export async function saveSettings(s: ShopSettings, note = "حفظ إعدادات المتجر") {
  const prev = await getKV("shop_settings");
  if (prev) {
    const id = new Date().toISOString().replace(/[:.]/g, "-");
    await putDoc("backup", `settings-${id}`, JSON.stringify({ note, at: new Date().toISOString(), data: prev }));
  }
  const next = { ...s, updatedAt: new Date().toISOString() };
  await setKV("shop_settings", JSON.stringify(next));
  return next;
}

/** Settings without anything secret, safe to send to the browser. */
export function publicSettings(s: ShopSettings) {
  return {
    ...s,
    payment: { provider: s.payment.provider, testMode: s.payment.testMode, label: s.payment.label, publishableKey: s.payment.publishableKey, secretKey: "" },
    coupons: [],
  };
}

export const onlineReady = (s: ShopSettings) => s.payment.provider !== "none" && !!s.payment.secretKey;

/* ------------------------------------------------------------ catalogue */

const parse = <T,>(rows: string[]) => rows.map((r) => JSON.parse(r) as T);

export async function getCategories(all = false): Promise<Category[]> {
  await ensureSeed();
  const list = parse<Category>(await listDocs("cat")).sort((a, b) => a.sort - b.sort);
  return all ? list : list.filter((c) => c.enabled);
}

export async function saveCategory(c: Category) {
  await putDoc("cat", c.id, JSON.stringify(c));
}
export async function deleteCategory(id: string) {
  await delDoc("cat", id);
}

export async function getProducts(all = false): Promise<Product[]> {
  await ensureSeed();
  const list = parse<Product>(await listDocs("product")).sort((a, b) => a.sort - b.sort);
  return all ? list : list.filter((p) => p.status === "active");
}

export async function getProductBySlug(slug: string) {
  return (await getProducts()).find((p) => p.slug === slug) ?? null;
}

export async function saveProduct(p: Product) {
  const prev = await getDoc("product", p.id);
  if (prev) await putDoc("backup", `product-${p.id}-${Date.now()}`, JSON.stringify({ note: "قبل تعديل منتج", at: new Date().toISOString(), data: prev }));
  await putDoc("product", p.id, JSON.stringify({ ...p, updatedAt: new Date().toISOString() }));
}
export async function deleteProduct(id: string) {
  const prev = await getDoc("product", id);
  if (prev) await putDoc("backup", `product-${id}-${Date.now()}`, JSON.stringify({ note: "قبل حذف منتج", at: new Date().toISOString(), data: prev }));
  await delDoc("product", id);
}

/* --------------------------------------------------------------- orders */

export async function listOrders(): Promise<Order[]> {
  return parse<Order>(await listDocs("order")).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
export async function getOrder(id: string): Promise<Order | null> {
  const raw = await getDoc("order", id);
  return raw ? (JSON.parse(raw) as Order) : null;
}
export async function saveOrder(o: Order) {
  await putDoc("order", o.id, JSON.stringify({ ...o, updatedAt: new Date().toISOString() }));
}
export async function deleteOrder(id: string) {
  await delDoc("order", id);
}

export async function nextOrderNumber(country: string) {
  const n = Number((await getKV("shop_order_seq")) || "10000") + 1;
  await setKV("shop_order_seq", String(n));
  return `MTX-${country.toUpperCase()}-${n}`;
}
