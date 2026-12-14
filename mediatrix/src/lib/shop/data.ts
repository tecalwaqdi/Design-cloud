import "server-only";
import { delDoc, getDoc, getKV, listDocs, putDoc, setKV } from "../store";
import { convertFromSar, DEFAULT_WEIGHTS, defaultCategories, defaultCountries, defaultGateways, defaultProducts, defaultSettings, stdShipping } from "./defaults";
import { GATEWAY_IDS, type Category, type Gateway, type GatewayId, type Order, type Product, type ShopCountry, type ShopSettings } from "./types";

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

type Legacy = Partial<ShopSettings> & { payment?: { provider?: string; testMode?: boolean; publishableKey?: string; secretKey?: string; label?: Gateway["label"] } };

/** Brings settings saved by older versions up to the current shape. */
function migrate(saved: Legacy): ShopSettings {
  const base = structuredClone(defaultSettings);
  const gateways = structuredClone(defaultGateways) as Record<GatewayId, Gateway>;
  for (const id of GATEWAY_IDS) if (saved.gateways?.[id]) gateways[id] = { ...gateways[id], ...saved.gateways[id] };
  // the single-provider setting from before multi-gateway support
  const legacy = saved.payment;
  if (!saved.gateways && legacy?.provider && legacy.provider !== "none" && (GATEWAY_IDS as string[]).includes(legacy.provider)) {
    const id = legacy.provider as GatewayId;
    gateways[id] = { ...gateways[id], enabled: true, testMode: !!legacy.testMode, publishableKey: legacy.publishableKey ?? "", secretKey: legacy.secretKey ?? "", label: legacy.label ?? gateways[id].label };
  }
  const countries: ShopCountry[] = (saved.countries ?? base.countries).map((c) => {
    const def = defaultCountries.find((d) => d.id === c.id);
    return {
      ...c,
      gateways: c.gateways ?? def?.gateways ?? ["tap", "moyasar"],
      externalUrl: c.externalUrl ?? def?.externalUrl ?? "",
      shipping: c.shipping ?? (def && def.shippingFee === c.shippingFee && def.freeShippingOver === c.freeShippingOver ? structuredClone(def.shipping) : stdShipping(c.shippingFee, c.freeShippingOver, c.deliveryDays)),
    };
  });
  // new launch countries ship disabled; add them once
  for (const d of defaultCountries) if (!countries.some((c) => c.id === d.id)) countries.push(structuredClone(d));
  const { payment: _drop, ...rest } = saved;
  void _drop;
  return { ...base, ...rest, countries, gateways, policies: { ...base.policies, ...(saved.policies ?? {}) } };
}

export async function getSettings(): Promise<ShopSettings> {
  const raw = await getKV("shop_settings");
  if (!raw) return structuredClone(defaultSettings);
  return migrate(JSON.parse(raw) as Legacy);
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

/** A gateway can take payments once it is switched on and has its secret key. */
export const gatewayReady = (s: ShopSettings, id: GatewayId) => {
  const g = s.gateways[id];
  return !!g && g.enabled && !!g.secretKey && (id !== "paypal" || !!g.publishableKey);
};

/** Online gateways a shopper in this country can use, in display order. */
export function countryGateways(s: ShopSettings, c: ShopCountry): GatewayId[] {
  if (!c.payments.online) return [];
  return GATEWAY_IDS.filter((id) => c.gateways.includes(id) && gatewayReady(s, id));
}

export const onlineReady = (s: ShopSettings, c?: ShopCountry) =>
  c ? countryGateways(s, c).length > 0 : GATEWAY_IDS.some((id) => gatewayReady(s, id));

/** Settings without anything secret, safe to send to the browser. */
export function publicSettings(s: ShopSettings) {
  const gateways = Object.fromEntries(GATEWAY_IDS.map((id) => [id, { ...s.gateways[id], secretKey: "" }])) as Record<GatewayId, Gateway>;
  return { ...s, gateways, coupons: [] };
}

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
  const list = parse<Product>(await listDocs("product")).map(normalize).sort((a, b) => a.sort - b.sort);
  return all ? list : list.filter((p) => p.status === "active");
}

/** Fills fields added after a product was saved: weight, and prices for new countries (converted from the Saudi price, stock 0, hidden until reviewed). */
function normalize(p: Product): Product {
  const weightKg = typeof p.weightKg === "number" ? p.weightKg : (DEFAULT_WEIGHTS[p.slug] ?? 0.5);
  const sa = p.prices.sa;
  const prices = { ...p.prices };
  for (const c of defaultCountries) {
    if (prices[c.id] || !sa) continue;
    prices[c.id] = { price: convertFromSar(sa.price, c.id) ?? 0, compareAt: convertFromSar(sa.compareAt, c.id) ?? 0, stock: 0, enabled: true };
  }
  return { ...p, weightKg, prices };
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
