import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/auth";
import { allCountries, has, inCountry, type MeView } from "@/lib/perms";
import { getSettings, saveSettings } from "@/lib/shop/data";
import { settingsFor } from "@/lib/shop/admin-view";
import { GATEWAY_IDS, type CountryShipping, type Gateway, type GatewayId, type ShopCountry, type ShopSettings } from "@/lib/shop/types";

import { MASK } from "@/lib/shop/admin-view";
const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const L = (v: unknown) => {
  const x = (v ?? {}) as { ar?: unknown; en?: unknown };
  return { ar: String(x.ar ?? "").slice(0, 300), en: String(x.en ?? "").slice(0, 300) };
};
const slug = (v: unknown, d: string) => String(v ?? "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24) || d;

function cleanShipping(v: CountryShipping | undefined, prev: CountryShipping): CountryShipping {
  if (!v || !Array.isArray(v.methods)) return prev;
  const methods = v.methods.slice(0, 12).map((m, i) => ({
    id: slug(m.id, `m${i}`),
    name: L(m.name),
    days: L(m.days),
    fee: Math.max(0, num(m.fee)),
    freeOver: Math.max(0, num(m.freeOver)),
    enabled: !!m.enabled,
    pickup: !!m.pickup,
    address: L(m.address),
  }));
  const zones = (v.zones || []).slice(0, 30).map((z, i) => ({ id: slug(z.id, `z${i}`), name: L(z.name), extra: Math.max(0, num(z.extra)) }));
  return { methods: methods.length ? methods : prev.methods, zones, heavyOverKg: Math.max(0, num(v.heavyOverKg)), heavyFee: Math.max(0, num(v.heavyFee)) };
}

/** Merges one country's edit, field group by field group, according to what the person may change. */
function mergeCountry(prev: ShopCountry, c: ShopCountry, me: MeView): ShopCountry {
  let out = { ...prev };
  if (has(me, "countries.manage")) {
    out = {
      ...out,
      name: L(c.name),
      enabled: !!c.enabled,
      symbol: L(c.symbol),
      decimals: Math.min(3, Math.max(0, Math.round(num(c.decimals, 2)))),
      vat: Math.max(0, num(c.vat)),
      phoneCode: String(c.phoneCode || "").slice(0, 6),
      whatsapp: String(c.whatsapp || "").replace(/[^\d]/g, ""),
      cities: (c.cities || []).map((x) => String(x).trim()).filter(Boolean).slice(0, 200),
      bank: { name: String(c.bank?.name ?? ""), holder: String(c.bank?.holder ?? ""), iban: String(c.bank?.iban ?? "").replace(/\s/g, "") },
      payments: { ...out.payments, cod: !!c.payments?.cod, bank: !!c.payments?.bank },
    };
    if (allCountries(me)) {
      out.flag = String(c.flag).toUpperCase().slice(0, 2);
      out.currency = String(c.currency).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
    }
    if (allCountries(me)) {
      const u = String(c.externalUrl ?? "").trim().slice(0, 300);
      out.externalUrl = /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : "";
    }
  }
  if (has(me, "shipping.manage")) {
    out.shipping = cleanShipping(c.shipping, prev.shipping);
    out.deliveryDays = L(c.deliveryDays);
  }
  if (has(me, "payments.manage")) {
    out.gateways = (c.gateways || []).filter((g): g is GatewayId => GATEWAY_IDS.includes(g as GatewayId));
    out.payments = { ...out.payments, online: !!c.payments?.online };
  }
  // the old flat-fee fields follow the first delivery method (used by the free-shipping bar)
  const first = out.shipping.methods.find((m) => m.enabled && !m.pickup) ?? out.shipping.methods[0];
  if (first) {
    out.shippingFee = first.fee;
    out.freeShippingOver = first.freeOver;
    if (has(me, "shipping.manage")) out.deliveryDays = first.days.ar || first.days.en ? first.days : out.deliveryDays;
  }
  return out;
}

export async function GET() {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json(settingsFor(await getSettings(), me));
}

export async function PUT(req: Request) {
  const me = await getMe();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) as ShopSettings | null;
  if (!b || !Array.isArray(b.countries)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const prev = await getSettings();
  const next: ShopSettings = structuredClone(prev);

  // countries: edit the ones in scope; adding or removing needs full access
  const edited = new Map(b.countries.map((c) => [c.id, c]));
  next.countries = prev.countries
    .filter((c) => !(allCountries(me) && has(me, "countries.manage")) || edited.has(c.id))
    .map((c) => (inCountry(me, c.id) && edited.has(c.id) ? mergeCountry(c, edited.get(c.id)!, me) : c));
  if (allCountries(me) && has(me, "countries.manage")) {
    for (const c of b.countries) {
      if (next.countries.some((x) => x.id === c.id)) continue;
      const id = slug(c.id, "xx").replace(/[^a-z0-9]/g, "").slice(0, 6) || "xx";
      if (next.countries.some((x) => x.id === id)) continue;
      const base: ShopCountry = { ...c, id, gateways: [], payments: { cod: true, bank: true, online: false }, shipping: c.shipping ?? { methods: [], zones: [], heavyOverKg: 0, heavyFee: 0 } };
      next.countries.push(mergeCountry(base, c, { ...me, perms: [...me.perms, "shipping.manage"] }));
    }
    // keep the admin's order
    const order = b.countries.map((c) => c.id);
    next.countries.sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id));
  }

  if (has(me, "coupons.manage")) {
    next.coupons = (b.coupons || []).map((c) => ({ ...c, code: String(c.code).toUpperCase().replace(/\s/g, "").slice(0, 40), value: Math.max(0, num(c.value)), minSubtotal: Math.max(0, num(c.minSubtotal)), maxUses: Math.max(0, Math.round(num(c.maxUses))), used: Math.max(0, Math.round(num(c.used))) }));
    // a country manager can't touch codes outside their countries
    if (!allCountries(me)) {
      const mine = (c: { countries: string[] }) => c.countries.length > 0 && c.countries.every((x) => inCountry(me, x));
      next.coupons = [...prev.coupons.filter((c) => !mine(c)), ...next.coupons.filter(mine)];
    }
  }
  if (has(me, "appearance.manage")) {
    next.enabled = !!b.enabled;
    next.name = L(b.name);
    next.announcement = L(b.announcement);
    next.lowStock = Math.max(0, Math.round(num(b.lowStock, 10)));
    next.orderEmail = String(b.orderEmail || "").slice(0, 120);
    next.banners = (b.banners || []).map((x) => ({ ...x, href: /^(javascript|data):/i.test(x.href) ? "products" : String(x.href || "") }));
  }
  if (has(me, "policies.manage")) next.policies = { shipping: L(b.policies?.shipping), returns: L(b.policies?.returns), terms: L(b.policies?.terms) };
  if (has(me, "payments.manage")) {
    for (const id of GATEWAY_IDS) {
      const g = b.gateways?.[id];
      if (!g) continue;
      next.gateways[id] = {
        enabled: !!g.enabled,
        testMode: !!g.testMode,
        publishableKey: String(g.publishableKey || "").trim().slice(0, 400),
        // keep the stored secret unless a new one was typed
        secretKey: g.secretKey === MASK ? prev.gateways[id].secretKey : String(g.secretKey || "").trim().slice(0, 400),
        label: L(g.label),
      };
    }
  }
  const saved = await saveSettings(next, `حفظ إعدادات المتجر (${me.owner ? "المالك" : me.name})`);
  revalidatePath("/", "layout");
  return NextResponse.json(settingsFor(saved, me));
}
