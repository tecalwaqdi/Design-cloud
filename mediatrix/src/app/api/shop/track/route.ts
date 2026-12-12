import { NextResponse } from "next/server";
import { listOrders } from "@/lib/shop/data";

const digits = (s: string) => s.replace(/\D/g, "").slice(-8);

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { number?: string; phone?: string };
  const number = String(b.number || "").trim().toUpperCase();
  const phone = digits(String(b.phone || ""));
  if (!number || phone.length < 6) return NextResponse.json({ error: "missing" }, { status: 400 });
  const o = (await listOrders()).find((x) => x.number.toUpperCase() === number || x.number.toUpperCase().endsWith(`-${number}`));
  if (!o || digits(o.customer.phone) !== phone) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ id: o.id, country: o.country, lang: o.lang });
}
