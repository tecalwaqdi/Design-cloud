import { NextResponse } from "next/server";
import { getSettings } from "@/lib/shop/data";
import { couponDiscount } from "@/lib/shop/money";

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { code?: string; country?: string; subtotal?: number };
  const s = await getSettings();
  const code = String(b.code || "").trim().toUpperCase().slice(0, 40);
  const coupon = s.coupons.find((x) => x.code === code);
  const r = couponDiscount(coupon, Number(b.subtotal) || 0, String(b.country || ""));
  return NextResponse.json(r.ok ? { ok: true, code, amount: r.amount } : { ok: false, reason: r.reason });
}
