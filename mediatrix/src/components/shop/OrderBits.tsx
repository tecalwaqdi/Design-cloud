"use client";
import { motion } from "motion/react";
import { useEffect } from "react";
import { I } from "./Icons";
import { useShop } from "./ShopProvider";

export function SuccessMark({ ok = true }: { ok?: boolean }) {
  return (
    <motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 14 }} className={`relative mx-auto flex h-24 w-24 items-center justify-center rounded-full ${ok ? "btn-gold" : "bg-rose-100 text-rose-600"}`}>
      {ok && <span className="absolute inset-0 animate-ping rounded-full bg-gold/30" />}
      <svg viewBox="0 0 24 24" className="relative h-12 w-12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        {ok ? (
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.3, duration: 0.6 }} />
        ) : (
          <path d="M12 7v6M12 16.5v.5" />
        )}
      </svg>
    </motion.div>
  );
}

export function PrintBtn({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white px-5 py-2.5 text-sm font-bold text-gold-deep">
      <I n="print" className="h-4 w-4" />
      {label}
    </button>
  );
}

/** Clears the cart once the order page is shown (covers returns from the payment page too). */
export function ClearCart() {
  const { clear } = useShop();
  useEffect(() => clear(), [clear]);
  return null;
}
