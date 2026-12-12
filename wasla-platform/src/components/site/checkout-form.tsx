"use client";
import { useState, useTransition } from "react";
import { CreditCard, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { sandboxCharge } from "@/app/checkout/actions";

const methods = ["مدى", "Visa / Mastercard", "Apple Pay"] as const;

export function CheckoutForm({ reference, amount }: { reference: string; amount: string }) {
  const [method, setMethod] = useState<(typeof methods)[number]>("مدى");
  const [card, setCard] = useState("");
  const [exp, setExp] = useState("");
  const [cvc, setCvc] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const pay = () =>
    start(async () => {
      setError(null);
      const r = await sandboxCharge(reference, method === "Visa / Mastercard" ? "Visa" : method, card);
      if (r?.error) setError(r.error);
    });

  const formatted = card.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        {methods.map((m) => (
          <button key={m} type="button" onClick={() => setMethod(m)} className={cn("h-12 rounded-xl border text-sm font-bold transition", method === m ? "border-navy-900 bg-navy-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:border-slate-400")}>
            {m}
          </button>
        ))}
      </div>
      {method === "Apple Pay" ? (
        <button onClick={pay} disabled={pending} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-black text-lg font-semibold text-white disabled:opacity-60">
           Pay {pending && "..."}
        </button>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            pay();
          }}
        >
          <div className="relative">
            <input dir="ltr" inputMode="numeric" value={formatted} onChange={(e) => setCard(e.target.value)} placeholder="0000 0000 0000 0000" className="h-12 w-full rounded-xl border border-slate-200 px-4 pl-12 text-left font-mono tracking-wider outline-none focus:border-navy-700" aria-label="رقم البطاقة" required />
            <CreditCard className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input dir="ltr" value={exp} onChange={(e) => setExp(e.target.value.replace(/[^\d/]/g, "").slice(0, 5))} placeholder="MM/YY" className="h-12 rounded-xl border border-slate-200 px-4 text-left font-mono outline-none focus:border-navy-700" aria-label="تاريخ الانتهاء" required />
            <input dir="ltr" value={cvc} onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="CVC" className="h-12 rounded-xl border border-slate-200 px-4 text-left font-mono outline-none focus:border-navy-700" aria-label="رمز الأمان" required />
          </div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم على البطاقة" className="h-12 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-navy-700" />
          <button disabled={pending} className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 text-base font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60">
            <Lock className="size-4.5" /> {pending ? "جارٍ المعالجة..." : `ادفع ${amount}`}
          </button>
        </form>
      )}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
