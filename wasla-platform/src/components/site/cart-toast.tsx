"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { useCart } from "./cart";

export function CartToast() {
  const { lastAdded, items } = useCart();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!lastAdded) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 3200);
    return () => clearTimeout(t);
  }, [lastAdded]);
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30 }}
          className="fixed inset-x-4 bottom-5 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-navy-950 p-3 pr-4 text-white shadow-lift"
          role="status"
        >
          <CheckCircle2 className="size-6 shrink-0 text-emerald-400" />
          <p className="flex-1 text-sm font-semibold">أُضيفت القطعة إلى طلبك ({items.length})</p>
          <Link href="/request" className="rounded-xl bg-gold-500 px-4 py-2 text-sm font-bold text-navy-950 hover:bg-gold-400">
            إكمال الطلب
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
