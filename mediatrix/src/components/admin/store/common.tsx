"use client";
import { money } from "@/lib/shop/money";
import type { OrderStatus, PaymentStatus, ShopCountry } from "@/lib/shop/types";

export const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: "جديد", cls: "bg-sky-50 text-sky-700 ring-sky-200" },
  confirmed: { label: "مؤكَّد", cls: "bg-indigo-50 text-indigo-700 ring-indigo-200" },
  processing: { label: "قيد التجهيز", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  shipped: { label: "تم الشحن", cls: "bg-violet-50 text-violet-700 ring-violet-200" },
  delivered: { label: "تم التوصيل", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  cancelled: { label: "ملغي", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
  returned: { label: "مُرتجع", cls: "bg-stone-100 text-stone-700 ring-stone-200" },
};
export const PAY: Record<PaymentStatus, { label: string; cls: string }> = {
  pending: { label: "بانتظار الدفع", cls: "text-amber-700" },
  paid: { label: "مدفوع", cls: "text-emerald-700" },
  failed: { label: "فشل الدفع", cls: "text-rose-700" },
  refunded: { label: "مُسترد", cls: "text-stone-600" },
};
export const METHOD = { cod: "عند الاستلام", bank: "تحويل بنكي", online: "دفع إلكتروني" } as const;

export function Pill({ s }: { s: OrderStatus }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.7rem] font-bold ring-1 ${STATUS[s].cls}`}>{STATUS[s].label}</span>;
}

export const moneyAr = (n: number, c?: ShopCountry) => (c ? money(n, c, "ar") : n.toFixed(2));

export function Flag({ code, className = "h-3.5 w-5" }: { code: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/flags/${code}.svg`} alt="" className={`${className} rounded-[2px] object-cover`} />;
}

export const fmtDate = (iso: string, time = true) =>
  new Date(iso).toLocaleString("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", year: "numeric", ...(time ? { hour: "2-digit", minute: "2-digit" } : {}) });

export function Num({ value, onChange, step = "any", min }: { value: number; onChange: (n: number) => void; step?: string; min?: number }) {
  return (
    <input
      type="number"
      dir="ltr"
      step={step}
      min={min}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
      className="w-full rounded-xl border border-ice-300 bg-white px-3 py-2.5 text-sm text-navy outline-none focus:border-gold focus:ring-4 focus:ring-gold/10"
    />
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl border border-dashed border-ice-300 bg-white/60 p-8 text-center text-sm text-mist">{text}</p>;
}
