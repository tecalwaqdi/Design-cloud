"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BadgeCheck, Clock, CreditCard, Lock, ShieldCheck, Star, ThumbsDown, ThumbsUp, Truck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { money, timeLeft } from "@/lib/format";
import { chooseOffer, answerPurchase, submitRating, cancelMyRequest } from "@/app/(site)/actions";

export type OfferView = {
  id: string;
  code: string;
  total: number;
  subtotal: number;
  deliveryAvailable: boolean;
  deliveryFee: number;
  deliveryDays: number | null;
  preparationHours: number | null;
  warrantyMonths: number;
  validUntil: string;
  vatRegistered: boolean;
  notes: string | null;
  status: string;
  fee: number;
  lines: { name: string; available: boolean; condition: string; quantity: number; requested: number; unitPrice: number; lineTotal: number; note: string | null }[];
};

const condLabel: Record<string, { t: string; c: string }> = {
  ORIGINAL: { t: "أصلي", c: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  AFTERMARKET: { t: "تجاري", c: "bg-sky-50 text-sky-700 ring-sky-200" },
  USED: { t: "مستعمل", c: "bg-gold-50 text-gold-800 ring-gold-200" },
};

export function OfferList({ code, offers, selectedId, pendingCheckout }: { code: string; offers: OfferView[]; selectedId: string | null; pendingCheckout: string | null }) {
  const [confirm, setConfirm] = useState<OfferView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const sorted = [...offers].sort((a, b) => a.total - b.total);
  const cheapest = sorted[0]?.id;

  const pay = (o: OfferView) =>
    start(async () => {
      setError(null);
      const r = await chooseOffer(code, o.id);
      if (r.error) setError(r.error);
      else if (r.url) router.push(r.url);
    });

  return (
    <div className="space-y-4">
      {pendingCheckout && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-300 bg-gold-50 p-4">
          <span className="flex items-center gap-2 font-semibold text-gold-900"><CreditCard className="size-5" /> اخترت عرضًا ولم يكتمل الدفع</span>
          <Button size="sm" onClick={() => router.push(pendingCheckout)}>إكمال الدفع</Button>
        </div>
      )}
      {sorted.map((o, i) => (
        <motion.article
          key={o.id}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.07 }}
          className={cn("relative overflow-hidden rounded-3xl border bg-white shadow-soft transition hover:shadow-lift", selectedId === o.id ? "border-gold-400 ring-4 ring-gold-400/15" : "border-navy-100")}
        >
          {o.id === cheapest && offers.length > 1 && <span className="absolute left-0 top-0 rounded-br-2xl bg-emerald-500 px-3 py-1 text-xs font-bold text-white">الأقل سعرًا</span>}
          <div className="flex flex-wrap items-start justify-between gap-4 p-5">
            <div>
              <p className="flex items-center gap-2 text-lg font-extrabold text-navy-950">
                عرض #{o.code}
                {selectedId === o.id && <span className="rounded-full bg-gold-500 px-2.5 py-0.5 text-xs text-navy-950">مختار</span>}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-navy-400"><Clock className="size-3.5" /> صالح لمدة {timeLeft(o.validUntil)}</p>
            </div>
            <div className="text-left">
              <p className="text-3xl font-extrabold text-navy-950">{money(o.total)}</p>
              <p className="text-xs text-navy-400">الإجمالي {o.vatRegistered ? "شامل الضريبة" : "— المورد غير مسجل بالضريبة"}</p>
            </div>
          </div>
          <div className="divide-y divide-navy-50 border-y border-navy-50 bg-surface/50">
            {o.lines.map((l, k) => (
              <div key={k} className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-sm">
                <span className="flex items-center gap-2 font-semibold text-navy-800">
                  {l.name}
                  {l.available ? (
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold ring-1", condLabel[l.condition]?.c)}>{condLabel[l.condition]?.t}</span>
                  ) : (
                    <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-600 ring-1 ring-red-200">غير متوفر</span>
                  )}
                  {l.available && l.quantity < l.requested && <span className="text-xs text-gold-700">متوفر {l.quantity} من {l.requested}</span>}
                </span>
                {l.available && <span className="text-navy-600">{l.quantity} × {money(l.unitPrice)}</span>}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 text-sm text-navy-600">
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-gold-600" /> {o.warrantyMonths > 0 ? `ضمان ${o.warrantyMonths} ${o.warrantyMonths > 2 && o.warrantyMonths < 11 ? "أشهر" : "شهر"}` : "بدون ضمان"}</span>
            <span className="flex items-center gap-1.5"><Truck className="size-4 text-gold-600" /> {o.deliveryAvailable ? `توصيل ${o.deliveryFee > 0 ? money(o.deliveryFee) : "مجاني"}${o.deliveryDays !== null ? ` • ${o.deliveryDays === 0 ? "نفس اليوم" : `${o.deliveryDays} يوم`}` : ""}` : "استلام من المحل"}</span>
            {o.preparationHours !== null && <span className="flex items-center gap-1.5"><Clock className="size-4 text-gold-600" /> التجهيز خلال {o.preparationHours} ساعة</span>}
            <Button className="mr-auto" onClick={() => setConfirm(o)} disabled={pending}>
              <Lock className="size-4" /> افتح العرض
            </Button>
          </div>
          {o.notes && <p className="border-t border-navy-50 px-5 py-3 text-sm text-navy-500">ملاحظة المورد: {o.notes}</p>}
        </motion.article>
      ))}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-50 grid place-items-center bg-navy-950/60 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !pending && setConfirm(null)}>
            <motion.div initial={{ scale: 0.92, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal>
              <div className="flex items-start justify-between">
                <h3 className="text-xl font-extrabold text-navy-950">فتح العرض #{confirm.code}</h3>
                <button onClick={() => setConfirm(null)} className="grid size-9 place-items-center rounded-xl hover:bg-navy-50" aria-label="إغلاق"><X className="size-5" /></button>
              </div>
              <div className="mt-5 space-y-3 rounded-2xl bg-surface p-4 text-sm">
                <div className="flex justify-between"><span className="text-navy-500">قيمة القطع (تدفع للمورد مباشرة)</span><b>{money(confirm.total)}</b></div>
                <div className="flex justify-between border-t border-navy-100 pt-3 text-base"><span className="font-bold text-navy-900">رسوم فتح العرض</span><b className="text-navy-950">{money(confirm.fee)}</b></div>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-navy-600">
                <li className="flex gap-2"><BadgeCheck className="size-4.5 shrink-0 text-emerald-600" /> بعد الدفع يظهر اسم المورد وجواله وموقعه</li>
                <li className="flex gap-2"><BadgeCheck className="size-4.5 shrink-0 text-emerald-600" /> تشمل الرسوم الضريبة، ويُطبق الاسترداد وفق السياسة المعلنة</li>
                <li className="flex gap-2"><BadgeCheck className="size-4.5 shrink-0 text-emerald-600" /> التأكد من مطابقة القطعة مسؤولية العميل والمورد</li>
              </ul>
              <Button size="lg" className="mt-6 w-full" onClick={() => pay(confirm)} disabled={pending}>
                <CreditCard className="size-5" /> {pending ? "جارٍ التحويل لبوابة الدفع..." : `ادفع ${money(confirm.fee)}`}
              </Button>
              <p className="mt-3 text-center text-xs text-navy-400">مدى • Visa • Mastercard • Apple Pay</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function PurchaseQuestion({ code }: { code: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const router = useRouter();
  const answer = (a: "YES" | "NO") =>
    start(async () => {
      const r = await answerPurchase(code, a);
      setMsg(r);
      if (r.ok) router.refresh();
    });
  return (
    <div className="rounded-3xl border border-navy-100 bg-white p-5 shadow-soft">
      <p className="font-bold text-navy-950">هل اشتريت القطع من المورد؟</p>
      <div className="mt-4 flex gap-3">
        <Button variant="success" onClick={() => answer("YES")} disabled={pending}><ThumbsUp className="size-4.5" /> نعم، اشتريت</Button>
        <Button variant="outline" onClick={() => answer("NO")} disabled={pending}><ThumbsDown className="size-4.5" /> لا</Button>
      </div>
      {msg?.error && <p className="mt-3 text-sm text-red-600">{msg.error}</p>}
    </div>
  );
}

export function RatingForm({ code }: { code: string }) {
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="rounded-3xl border border-gold-200 bg-gold-50/60 p-5">
      <p className="font-bold text-navy-950">قيّم تجربتك مع المورد</p>
      <div className="mt-3 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onMouseEnter={() => setHover(n)} onClick={() => setStars(n)} aria-label={`${n} نجوم`}>
            <Star className={cn("size-9 transition", (hover || stars) >= n ? "fill-gold-500 text-gold-500" : "text-navy-200")} />
          </button>
        ))}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} placeholder="تعليق (اختياري)" className="mt-3 min-h-20 w-full rounded-xl border border-navy-200 bg-white p-3 text-sm outline-none focus:border-gold-500" />
      <Button
        className="mt-3"
        disabled={!stars || pending}
        onClick={() =>
          start(async () => {
            const r = await submitRating(code, stars, comment);
            setMsg(r);
            if (r.ok) router.refresh();
          })
        }
      >
        إرسال التقييم
      </Button>
      {msg?.error && <p className="mt-3 text-sm text-red-600">{msg.error}</p>}
    </div>
  );
}

export function CancelRequest({ code }: { code: string }) {
  const [pending, start] = useTransition();
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  if (!ask)
    return (
      <button onClick={() => setAsk(true)} className="text-sm font-semibold text-red-600 hover:underline">
        إلغاء الطلب
      </button>
    );
  return (
    <span className="flex items-center gap-2 text-sm">
      متأكد؟
      <Button
        size="sm"
        variant="danger"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await cancelMyRequest(code);
            if (r.error) setError(r.error);
            else router.refresh();
          })
        }
      >
        نعم، ألغِ
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setAsk(false)}>تراجع</Button>
      {error && <span className="text-red-600">{error}</span>}
    </span>
  );
}
