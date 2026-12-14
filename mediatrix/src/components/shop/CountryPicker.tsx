"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { I } from "./Icons";

export type PickCountry = { id: string; flag: string; name: string; currency: string; delivery: string; href?: string };

export function CountryPicker({ countries, lang, suggested, labels }: { countries: PickCountry[]; lang: string; suggested?: string; labels: { enter: string; suggested: string } }) {
  const [sel, setSel] = useState(suggested);
  useEffect(() => {
    const c = /(?:^|;\s*)mtx_country=([a-z]{2})/.exec(document.cookie)?.[1];
    if (c && countries.some((x) => x.id === c)) setSel(c);
  }, [countries]);
  const list = sel ? [...countries].sort((a, b) => Number(b.id === sel) - Number(a.id === sel)) : countries;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {list.map((c, i) => (
        <motion.div key={c.id} layout initial={{ opacity: 0, y: 30, rotateX: -12 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + i * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
          <Link
            href={c.href ?? `/${lang}/shop/${c.id}`}
            onClick={() => (document.cookie = `mtx_country=${c.id}; path=/; max-age=31536000; samesite=lax`)}
            className="group relative flex h-full flex-col items-center gap-4 overflow-hidden rounded-[28px] border border-white bg-white/80 p-6 text-center shadow-[0_20px_50px_-30px_rgba(31,95,134,.55)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_30px_60px_-30px_rgba(125,98,56,.6)]"
          >
            <span className={`orbit-border ${c.id === sel ? "" : "orbit-hover"}`} data-lit={c.id === sel ? "" : undefined} />
            {c.id === sel && <span className="absolute top-3 rounded-full bg-gold-pale px-2.5 py-0.5 text-[0.62rem] font-bold text-gold-deep">{labels.suggested}</span>}
            <span className="relative mt-4 block h-16 w-24 overflow-hidden rounded-xl shadow-md ring-2 ring-white transition duration-500 group-hover:scale-110 group-hover:rotate-[-3deg]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${c.flag}.svg`} alt="" className="h-full w-full object-cover" />
              <span className="shine" />
            </span>
            <span>
              <span className="font-heading block text-xl font-bold text-navy">{c.name}</span>
              <span className="mt-1 block font-sans text-xs font-semibold text-gold-deep">{c.currency}</span>
              <span className="mt-1 flex items-center justify-center gap-1 text-[0.7rem] text-mist">
                <I n="truck" className="h-3.5 w-3.5" />
                {c.delivery}
              </span>
            </span>
            <span className="btn-gold mt-auto flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold">
              {labels.enter}
              <I n="arrow" className="h-4 w-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}
