"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { useCart } from "./cart";

export function AddToRequest({ part }: { part: { id: string; slug: string; name: string; illustration: string; imageUrl: string | null } }) {
  const { add, has, ready, items } = useCart();
  const [qty, setQty] = useState(1);
  const inCart = ready && has(part.id);
  const current = items.find((i) => i.partId === part.id);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-13 items-center rounded-2xl border border-navy-200 bg-white">
          <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid size-12 place-items-center text-navy-700 hover:text-navy-950" aria-label="زيادة">
            <Plus className="size-4" />
          </button>
          <span className="w-8 text-center text-lg font-bold">{qty}</span>
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-12 place-items-center text-navy-700 hover:text-navy-950" aria-label="إنقاص">
            <Minus className="size-4" />
          </button>
        </div>
        <button
          onClick={() => add({ partId: part.id, slug: part.slug, name: part.name, illustration: part.illustration, imageUrl: part.imageUrl, quantity: qty })}
          className="flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-gold-500 text-base font-bold text-navy-950 shadow-gold transition hover:bg-gold-400"
        >
          <Plus className="size-5" /> أضف إلى الطلب
        </button>
      </div>
      {inCart && (
        <div className="flex items-center justify-between rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span className="flex items-center gap-2 font-semibold"><Check className="size-4" /> في طلبك: {current?.quantity} قطعة</span>
          <Link href="/request" className="font-bold underline underline-offset-4">إكمال الطلب</Link>
        </div>
      )}
    </div>
  );
}
