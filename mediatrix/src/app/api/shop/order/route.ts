import { NextResponse } from "next/server";
import { countryGateways, getProducts, getSettings, nextOrderNumber, saveOrder, saveProduct, saveSettings } from "@/lib/shop/data";
import { couponDiscount, priceIn, totals } from "@/lib/shop/money";
import type { GatewayId, Order, OrderItem, PaymentMethod } from "@/lib/shop/types";

export const dynamic = "force-dynamic";

const clean = (v: unknown, max = 200) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, max);

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!b || b.website) return NextResponse.json({ error: "bad request" }, { status: 400 }); // honeypot
  const s = await getSettings();
  const country = s.countries.find((c) => c.id === b.country && c.enabled);
  if (!s.enabled || !country) return NextResponse.json({ error: "country" }, { status: 400 });

  const method = b.method as PaymentMethod;
  const gateways = countryGateways(s, country);
  const gateway = method === "online" ? (gateways.includes(b.gateway as GatewayId) ? (b.gateway as GatewayId) : gateways[0]) : undefined;
  const allowed = (method === "cod" && country.payments.cod) || (method === "bank" && country.payments.bank) || (method === "online" && !!gateway);
  if (!allowed) return NextResponse.json({ error: "payment method" }, { status: 400 });

  const c = (b.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: clean(c.name, 80),
    phone: clean(c.phone, 20).replace(/[^\d+]/g, ""),
    email: clean(c.email, 120),
    city: clean(c.city, 60),
    district: clean(c.district, 80),
    address: clean(c.address, 240),
    notes: clean(c.notes, 500),
    company: clean(c.company, 120),
    vatNo: clean(c.vatNo, 30),
  };
  const pickup = !!country.shipping?.methods.find((m) => m.id === clean(b.ship, 40) && m.enabled && m.pickup);
  if (customer.name.length < 2 || customer.phone.replace(/\D/g, "").length < 7 || (!pickup && (!customer.city || customer.address.length < 3))) {
    return NextResponse.json({ error: "details" }, { status: 400 });
  }
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) customer.email = "";

  // Prices, stock and totals are always recomputed here from the catalogue.
  const products = await getProducts();
  const lines = Array.isArray(b.lines) ? (b.lines as { id: string; qty: number }[]).slice(0, 100) : [];
  const items: OrderItem[] = [];
  for (const l of lines) {
    const p = products.find((x) => x.id === l.id);
    const x = p && priceIn(p, country.id);
    const qty = Math.floor(Number(l.qty));
    if (!p || !x || !(qty > 0)) continue;
    if (qty < (p.minQty || 1)) return NextResponse.json({ error: "min", id: p.id }, { status: 409 });
    if (x.stock >= 0 && x.stock < qty) return NextResponse.json({ error: "stock", id: p.id, left: x.stock }, { status: 409 });
    items.push({ productId: p.id, sku: p.sku, name: p.name, unit: p.unit, image: p.images[0], icon: p.icon, price: x.price, qty });
  }
  if (!items.length) return NextResponse.json({ error: "empty" }, { status: 400 });

  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  const code = clean(b.coupon, 40).toUpperCase();
  const coupon = code ? s.coupons.find((x) => x.code === code) : undefined;
  const cd = coupon ? couponDiscount(coupon, subtotal, country.id) : null;
  const weight = items.reduce((a, i) => a + (products.find((x) => x.id === i.productId)?.weightKg ?? 0) * i.qty, 0);
  const { ship, ...t } = totals(country, subtotal, cd?.ok ? cd.amount : 0, { method: clean(b.ship, 40), zone: clean(b.zone, 40), weight });
  if (ship.method.pickup) customer.address = customer.address || "—";

  const now = new Date().toISOString();
  const order: Order = {
    id: crypto.randomUUID().replace(/-/g, "").slice(0, 20),
    number: await nextOrderNumber(country.id),
    country: country.id,
    currency: country.currency,
    lang: b.lang === "en" ? "en" : "ar",
    customer,
    items,
    ...t,
    coupon: cd?.ok ? code : "",
    method,
    gateway,
    ship: { method: ship.method.id, name: ship.method.name, zone: ship.zone?.id ?? "", zoneName: ship.zone?.name ?? { ar: "", en: "" }, pickup: ship.method.pickup, weightKg: Math.round(weight * 100) / 100 },
    payStatus: "pending",
    payRef: "",
    status: "new",
    tracking: { carrier: "", number: "", url: "" },
    history: [{ at: now, status: "new", note: "" }],
    createdAt: now,
    updatedAt: now,
  };
  await saveOrder(order);

  // reserve stock
  for (const i of items) {
    const p = products.find((x) => x.id === i.productId)!;
    const x = p.prices[country.id];
    if (x.stock >= 0) {
      x.stock = Math.max(0, x.stock - i.qty);
      await saveProduct(p);
    }
  }
  if (cd?.ok && coupon) {
    coupon.used += 1;
    await saveSettings(s, `استخدام كود ${coupon.code}`);
  }

  const res = { id: order.id, number: order.number, redirect: method === "online" ? `/api/shop/pay/start?order=${order.id}` : `/${order.lang}/shop/${country.id}/order/${order.id}` };
  return NextResponse.json(res);
}
