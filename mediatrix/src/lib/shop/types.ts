import type { L, Lang } from "../types";

/* ------------------------------------------------------------ catalogue */

export interface ShopCountry {
  id: string; // "sa"
  flag: string; // ISO alpha-2, "SA"
  name: L;
  enabled: boolean;
  currency: string; // ISO 4217, "SAR"
  symbol: L; // "ر.س" / "SAR"
  decimals: number; // 2 (3 for KWD/BHD/OMR)
  vat: number; // percent, prices are entered VAT-inclusive
  shippingFee: number;
  freeShippingOver: number; // 0 = never free
  deliveryDays: L; // "2–4 أيام عمل"
  cities: string[]; // optional quick-pick list in checkout
  phoneCode: string; // "+966"
  whatsapp: string; // country customer-service number (digits)
  payments: { cod: boolean; bank: boolean; online: boolean };
  /** Online gateways offered in this country, in display order. */
  gateways: GatewayId[];
  bank: { name: string; holder: string; iban: string };
  shipping: CountryShipping;
  /** When set, this country's store lives elsewhere (e.g. Salla); shoppers are sent there. */
  externalUrl?: string;
}

/* ------------------------------------------------------------ shipping */

export interface ShipMethod {
  id: string;
  name: L; // "توصيل عادي" / "Standard delivery"
  days: L; // "2–3 أيام عمل"
  fee: number;
  freeOver: number; // 0 = never free
  enabled: boolean;
  pickup: boolean; // collect from the office: no zone / weight fees
  address: L; // shown for pickup methods
}

export interface ShipZone {
  id: string;
  name: L; // "مسقط" / "Scotland & Highlands"
  extra: number; // added to the method fee (not for pickup)
}

export interface CountryShipping {
  methods: ShipMethod[];
  zones: ShipZone[]; // empty = one zone for the whole country
  heavyOverKg: number; // 0 = off
  heavyFee: number; // added once when the cart weight is above heavyOverKg
}

export interface Category {
  id: string;
  slug: string;
  name: L;
  desc: L;
  icon: string; // key of the built-in gold icon set
  imageUrl?: string;
  enabled: boolean;
  sort: number;
}

export interface CountryPrice {
  price: number; // VAT-inclusive selling price, 0 = not sold in this country
  compareAt: number; // "was" price, 0 = none
  stock: number; // -1 = unlimited
  enabled: boolean;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: L;
  short: L;
  desc: L;
  categoryId: string;
  brand: string;
  icon: string; // used for the drawn product art until photos are uploaded
  images: string[];
  specs: { k: L; v: L }[];
  badges: ("new" | "best" | "cold" | "offer")[];
  unit: L; // "علبة 100 قطعة"
  minQty: number;
  weightKg: number; // shipping weight of one unit (0 = not counted)
  featured: boolean;
  status: "active" | "draft";
  prices: Record<string, CountryPrice>; // by ShopCountry.id
  sort: number;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string; // upper-case
  type: "percent" | "fixed";
  value: number; // percent, or amount in the order's currency
  minSubtotal: number;
  countries: string[]; // empty = all
  expiresAt: string; // yyyy-mm-dd, "" = never
  maxUses: number; // 0 = unlimited
  used: number;
  enabled: boolean;
}

export interface Banner {
  id: string;
  title: L;
  sub: L;
  cta: L;
  href: string; // relative link inside the store, e.g. "products?cat=gloves"
  imageUrl?: string;
  tone: "gold" | "ice" | "sky" | "mint" | "rose";
  enabled: boolean;
}

export type GatewayId = "moyasar" | "tap" | "stripe" | "paypal";
export const GATEWAY_IDS: GatewayId[] = ["stripe", "paypal", "tap", "moyasar"];

export interface Gateway {
  enabled: boolean;
  testMode: boolean;
  publishableKey: string; // Stripe pk_… · PayPal Client ID · Tap/Moyasar pk_…
  secretKey: string; // never sent to the browser
  label: L; // what the customer sees, e.g. "Card · Apple Pay"
}

export interface ShopSettings {
  enabled: boolean;
  name: L;
  announcement: L; // top strip, "" = hidden
  countries: ShopCountry[];
  banners: Banner[];
  coupons: Coupon[];
  gateways: Record<GatewayId, Gateway>;
  orderEmail: string; // where staff want order notices (shown in dashboard)
  policies: { shipping: L; returns: L; terms: L };
  lowStock: number; // dashboard alert threshold
  updatedAt: string;
}

/* ------------------------------------------------------------- orders */

export type OrderStatus = "new" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export type PaymentMethod = "cod" | "bank" | "online";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export interface OrderItem {
  productId: string;
  sku: string;
  name: L;
  unit: L;
  image?: string;
  icon: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string; // random, used in links
  number: string; // human: MTX-SA-10023
  country: string;
  currency: string;
  lang: Lang;
  customer: { name: string; phone: string; email: string; city: string; district: string; address: string; notes: string; company: string; vatNo: string };
  items: OrderItem[];
  subtotal: number;
  discount: number;
  coupon: string;
  shipping: number;
  vat: number; // VAT included in the total (for the invoice)
  total: number;
  method: PaymentMethod;
  gateway?: GatewayId; // which online gateway, when method = online
  ship?: { method: string; name: L; zone: string; zoneName: L; pickup: boolean; weightKg: number };
  payStatus: PaymentStatus;
  payRef: string;
  status: OrderStatus;
  tracking: { carrier: string; number: string; url: string };
  history: { at: string; status: OrderStatus | "note" | "payment"; note: string; by?: string }[];
  createdAt: string;
  updatedAt: string;
}

/** Item as kept in the browser cart. */
export interface CartLine {
  id: string; // product id
  qty: number;
}
