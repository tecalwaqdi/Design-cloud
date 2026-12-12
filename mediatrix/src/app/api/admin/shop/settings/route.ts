import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/shop/data";
import type { ShopSettings } from "@/lib/shop/types";

const MASK = "••••••••";
const num = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const s = await getSettings();
  return NextResponse.json({ ...s, payment: { ...s.payment, secretKey: s.payment.secretKey ? MASK : "" } });
}

export async function PUT(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) as ShopSettings | null;
  if (!b || !Array.isArray(b.countries)) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const prev = await getSettings();
  // keep the stored secret unless a new one was typed
  if (b.payment.secretKey === MASK) b.payment.secretKey = prev.payment.secretKey;
  if (!["none", "moyasar", "tap"].includes(b.payment.provider)) b.payment.provider = "none";
  b.countries = b.countries.map((c) => ({
    ...c,
    id: String(c.id).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6) || "xx",
    flag: String(c.flag).toUpperCase().slice(0, 2),
    currency: String(c.currency).toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3),
    decimals: Math.min(3, Math.max(0, Math.round(num(c.decimals, 2)))),
    vat: Math.max(0, num(c.vat)),
    shippingFee: Math.max(0, num(c.shippingFee)),
    freeShippingOver: Math.max(0, num(c.freeShippingOver)),
    whatsapp: String(c.whatsapp || "").replace(/[^\d]/g, ""),
    cities: (c.cities || []).map((x) => String(x).trim()).filter(Boolean).slice(0, 200),
  }));
  b.coupons = (b.coupons || []).map((c) => ({ ...c, code: String(c.code).toUpperCase().replace(/\s/g, "").slice(0, 40), value: Math.max(0, num(c.value)), minSubtotal: Math.max(0, num(c.minSubtotal)), maxUses: Math.max(0, Math.round(num(c.maxUses))), used: Math.max(0, Math.round(num(c.used))) }));
  b.banners = (b.banners || []).map((x) => ({ ...x, href: /^(javascript|data):/i.test(x.href) ? "products" : String(x.href || "") }));
  const saved = await saveSettings(b);
  revalidatePath("/", "layout");
  return NextResponse.json({ ...saved, payment: { ...saved.payment, secretKey: saved.payment.secretKey ? MASK : "" } });
}
