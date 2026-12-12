"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { I } from "./Icons";
import { useShop } from "./ShopProvider";
import { st } from "@/lib/shop/i18n";

/** End of the current week (Saturday 23:59:59 local time). */
function weekEnd() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  d.setHours(23, 59, 59, 0);
  return d.getTime();
}

/** Offers promo panel: biggest discount and a live countdown to the end of the week. */
export function DealPanel({ maxOff, href, wide = false }: { maxOff: number; href: string; wide?: boolean }) {
  const { lang } = useShop();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const end = weekEnd();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  const parts = left === null ? null : [Math.floor(left / 864e5), Math.floor(left / 36e5) % 24, Math.floor(left / 6e4) % 60, Math.floor(left / 1e3) % 60];
  const labels = [st("d_days", lang), st("d_hours", lang), st("d_mins", lang), st("d_secs", lang)];

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      className={`deal-panel relative flex h-full flex-col justify-between overflow-hidden rounded-[28px] p-6 md:p-7 ${wide ? "lg:flex-row lg:items-center lg:gap-10 lg:p-10" : ""}`}
    >
      <span className="pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full bg-white/50 blur-2xl" />
      <div className="relative">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-rose-600">
          <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
          {st("deal_title", lang)}
        </span>
        {maxOff > 0 && (
          <p className="font-heading mt-4 text-navy">
            <span className="block text-sm font-bold text-navy-soft">{st("upto", lang)}</span>
            <span className="price block text-6xl font-extrabold leading-none text-rose-500 md:text-7xl">{maxOff}%</span>
          </p>
        )}
        <p className="mt-3 max-w-xs text-sm leading-6 text-navy-soft">{st("deal_sub", lang)}</p>
      </div>
      <div className={`relative mt-6 ${wide ? "lg:mt-0 lg:w-[46%] lg:shrink-0" : ""}`}>
        <p className="mb-2 text-xs font-bold text-navy-soft">{st("ends_in", lang)}</p>
        <div className="grid grid-cols-4 gap-2" dir="ltr">
          {(parts ?? [0, 0, 0, 0]).map((v, k) => (
            <div key={k} className="rounded-2xl bg-white/85 py-2 text-center shadow-[0_10px_24px_-18px_rgba(196,90,120,.8)] ring-1 ring-white">
              <motion.p key={v} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="price text-xl font-extrabold text-navy">
                {parts ? String(v).padStart(2, "0") : "--"}
              </motion.p>
              <p className="text-[0.62rem] text-mist">{labels[k]}</p>
            </div>
          ))}
        </div>
        <Link href={href} className="btn-gold mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold">
          {st("view_all", lang)}
          <I n="arrow" className="h-4 w-4 rtl:rotate-180" />
        </Link>
      </div>
    </motion.div>
  );
}
