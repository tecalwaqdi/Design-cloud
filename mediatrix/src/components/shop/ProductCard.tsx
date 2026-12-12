"use client";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useRef, useState } from "react";
import { ProductImage } from "./ProductArt";
import { flyToCart, useShop } from "./ShopProvider";
import { toneFor } from "@/lib/shop/palette";
import { priceIn } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Product } from "@/lib/shop/types";

export function Badges({ p, className = "" }: { p: Product; className?: string }) {
  const { lang } = useShop();
  const tone: Record<string, string> = {
    new: "bg-white text-navy-soft ring-1 ring-navy-soft/25",
    best: "bar-gold",
    offer: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
    cold: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
  };
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {p.badges.map((b) => (
        <span key={b} className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold ${tone[b]}`}>
          {b === "cold" ? "❄ " : ""}
          {st(b, lang)}
        </span>
      ))}
    </div>
  );
}

export function Heart({ on, className = "h-5 w-5" }: { on: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M12 20C5 15 3 11 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 11 19 15 12 20Z" strokeLinejoin="round" />
    </svg>
  );
}

export function ProductCard({ p, i = 0 }: { p: Product; i?: number }) {
  const { lang, country, base, add, wish, toggleWish, fmt, notify, categories } = useShop();
  const x = priceIn(p, country.id);
  const [added, setAdded] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [5, -5]), { stiffness: 220, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-6, 6]), { stiffness: 220, damping: 18 });
  if (!x) return null;
  const out = x.stock === 0;
  const low = x.stock > 0 && x.stock <= 10;
  const off = x.compareAt > x.price ? Math.round(100 - (x.price / x.compareAt) * 100) : 0;
  const saved = wish.includes(p.id);
  const name = tr(p.name, lang);
  const cat = categories.find((c) => c.id === p.categoryId);
  const t = toneFor(p.categoryId);

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.65, delay: (i % 4) * 0.08, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className="group relative flex flex-col overflow-hidden rounded-[20px] border border-white bg-white shadow-[0_14px_34px_-24px_rgba(31,95,134,.45)] transition-shadow duration-500 hover:shadow-[0_30px_60px_-30px_rgba(31,95,134,.5)]"
    >
      <span className="orbit-border orbit-hover" />
      <Link href={`${base}/p/${p.slug}`} className="relative block aspect-[6/5] overflow-hidden" aria-label={name}>
        <ProductImage images={p.images} icon={p.icon} seed={p.id} cat={p.categoryId} alt={name} className="card-art h-full w-full transition duration-700 group-hover:scale-[1.05]" />
        {p.images[1] && (
          <ProductImage images={p.images} index={1} icon={p.icon} seed={p.id} cat={p.categoryId} alt="" className="absolute inset-0 h-full w-full opacity-0 transition duration-700 group-hover:opacity-100" />
        )}
        <Badges p={p} className="absolute start-2.5 top-2.5" />
        {off > 0 && <span className="absolute bottom-3 start-3 rounded-full bg-rose-500 px-2.5 py-0.5 font-brand text-[0.7rem] font-bold text-white shadow-sm">-{off}%</span>}
        {out && <span className="absolute inset-0 flex items-center justify-center bg-white/60 text-sm font-bold text-mist backdrop-blur-[2px]">{st("out_of_stock", lang)}</span>}
      </Link>
      <button
        type="button"
        onClick={() => {
          toggleWish(p.id);
          notify(saved ? st("remove", lang) : st("wishlist", lang) + " ♥");
        }}
        aria-label={st("wishlist", lang)}
        aria-pressed={saved}
        className={`absolute end-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow-sm ring-1 ring-white backdrop-blur transition hover:scale-110 ${saved ? "text-rose-500" : "text-navy-soft"}`}
      >
        <motion.span key={String(saved)} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}>
          <Heart on={saved} />
        </motion.span>
      </button>

      <div className="flex flex-1 flex-col gap-1 p-3 md:p-3.5">
        <div className="flex items-center justify-between gap-2">
          {cat && (
            <Link href={`${base}/products?cat=${cat.slug}`} className="truncate rounded-full px-2.5 py-0.5 text-[0.68rem] font-bold" style={{ background: t.soft, color: t.ink }}>
              {tr(cat.name, lang)}
            </Link>
          )}
          <span className="shrink-0 text-[0.68rem] text-mist">{tr(p.unit, lang)}</span>
        </div>
        <Link href={`${base}/p/${p.slug}`} className="mt-1 line-clamp-2 min-h-[2.7em] text-[0.88rem] font-bold md:text-[0.92rem] leading-snug text-navy transition group-hover:text-gold-deep">
          {name}
        </Link>
        {low && <p className="text-[0.7rem] font-semibold text-amber-600">{st("only_left", lang, { n: x.stock })}</p>}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="leading-tight">
            <p className="price text-base font-extrabold text-navy md:text-lg">{fmt(x.price)}</p>
            {x.compareAt > x.price && <p className="price text-xs text-mist line-through">{fmt(x.compareAt)}</p>}
          </div>
          <motion.button
            ref={btn}
            type="button"
            whileTap={{ scale: 0.9 }}
            disabled={out}
            onClick={() => {
              add(p.id, p.minQty || 1, true);
              flyToCart(btn.current, t.ink);
              setAdded(true);
              notify(`${st("added", lang)}: ${name}`);
              setTimeout(() => setAdded(false), 1400);
            }}
            aria-label={st("add_to_cart", lang)}
            className="btn-gold flex h-9 min-w-9 shrink-0 md:h-10 md:min-w-10 items-center justify-center overflow-hidden rounded-full px-3 disabled:opacity-40"
          >
            {added ? (
              <motion.svg initial={{ scale: 0 }} animate={{ scale: 1 }} viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </motion.svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M5 8h14l-1.2 12H6.2L5 8Z M9 10V6.5a3 3 0 0 1 6 0V10" strokeLinejoin="round" />
                <path d="M12 12.5v5M9.5 15h5" strokeLinecap="round" />
              </svg>
            )}
            <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold transition-all duration-500 md:inline-block md:group-hover:ms-1.5 md:group-hover:max-w-[5.5rem]">{st("add", lang)}</span>
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
