import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Lock, ShieldCheck } from "lucide-react";
import { db } from "@/server/db";
import { CheckoutForm } from "@/components/site/checkout-form";
import { money, timeLeft } from "@/lib/format";
import { paymentPurposeLabel } from "@/lib/status";

export const metadata: Metadata = { title: "الدفع الآمن", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const p = await db.payment.findUnique({ where: { reference: ref }, include: { request: { select: { code: true } }, offer: { select: { code: true } }, supplier: { select: { name: true } } } });
  if (!p) notFound();
  const back = p.purpose === "OPENING_FEE" ? `/my/requests/${p.request?.code}` : "/supplier/dues";
  const active = p.status === "PENDING" && p.expiresAt > new Date();
  return (
    <div className="min-h-dvh bg-slate-100 px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center justify-between text-sm text-slate-500">
          <span className="flex items-center gap-1.5 font-semibold text-slate-700"><ShieldCheck className="size-4.5 text-emerald-600" /> بوابة الدفع الآمنة</span>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">بيئة تجريبية</span>
        </div>
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-slate-200">
          <div className="bg-navy-950 p-6 text-white">
            <p className="text-sm text-navy-300">{paymentPurposeLabel[p.purpose]} — {p.purpose === "OPENING_FEE" ? `عرض ${p.offer?.code}` : p.supplier?.name}</p>
            <p className="mt-2 text-4xl font-extrabold">{money(p.amount)}</p>
            <p className="mt-1 text-xs text-navy-300">مرجع العملية: <span dir="ltr">{p.reference}</span>{active && ` • تنتهي خلال ${timeLeft(p.expiresAt)}`}</p>
          </div>
          <div className="p-6">
            {active ? (
              <CheckoutForm reference={p.reference} amount={money(p.amount)} />
            ) : (
              <div className="text-center">
                <p className="font-bold text-slate-800">{p.status === "PAID" ? "تم دفع هذه العملية" : "هذه العملية لم تعد متاحة"}</p>
                <Link href={p.status === "PENDING" ? `/payments/return?ref=${p.reference}` : back} className="mt-4 inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white">متابعة</Link>
              </div>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 border-t border-slate-100 py-3 text-xs text-slate-400">
            <Lock className="size-3.5" /> بيانات البطاقة تُعالج لدى البوابة ولا تمر على خوادم المنصة
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-400">للتجربة: بطاقة ناجحة 4111 1111 1111 1111 • بطاقة مرفوضة 4000 0000 0000 0002</p>
        <p className="mt-3 text-center"><Link href={back} className="text-sm font-semibold text-slate-500 hover:text-slate-800">إلغاء والعودة</Link></p>
      </div>
    </div>
  );
}
