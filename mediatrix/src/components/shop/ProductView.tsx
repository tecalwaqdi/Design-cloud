"use client";
import { Bidi } from "@/lib/shop/bidi";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Qty } from "./CartDrawer";
import { I } from "./Icons";
import { ProductImage } from "./ProductArt";
import { Badges, Heart } from "./ProductCard";
import { useShop } from "./ShopProvider";
import { priceIn } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Product } from "@/lib/shop/types";

function Gallery({ p }: { p: Product }) {
  const { lang } = useShop();
  const n = Math.max(1, p.images.length);
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const sign = lang === "ar" ? -1 : 1;
  return (
    <div className="space-y-3 lg:sticky lg:top-24">
      <div
        ref={box}
        className="relative aspect-[5/4] overflow-hidden rounded-[26px] bg-white ring-1 ring-white shadow-[0_30px_60px_-40px_rgba(31,95,134,.6)]"
        onMouseMove={(e) => {
          if (!p.images.length || !box.current) return;
          const r = box.current.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={i}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            drag={n > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.3}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 50) setI((v) => (v + (info.offset.x * sign < 0 ? 1 : -1) + n) % n);
            }}
            className="absolute inset-0"
            style={zoom ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          >
            <ProductImage images={p.images} index={i} icon={p.icon} seed={p.id} cat={p.categoryId} alt={tr(p.name, lang)} size="lg" className={`h-full w-full transition-transform duration-300 ${zoom ? "scale-[1.8]" : ""}`} />
          </motion.div>
        </AnimatePresence>
        <Badges p={p} className="absolute start-4 top-4" />
        {n > 1 && (
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5">
            {Array.from({ length: n }).map((_, k) => (
              <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-gold" : "w-1.5 bg-white"}`} />
            ))}
          </div>
        )}
      </div>
      {n > 1 && (
        <div className="carousel flex gap-2 overflow-x-auto">
          {p.images.map((src, k) => (
            <button key={src + k} type="button" onClick={() => setI(k)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl ring-2 transition ${k === i ? "ring-gold" : "ring-transparent opacity-70 hover:opacity-100"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full bg-white object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductView({ p, policies }: { p: Product; policies: { shipping: string; returns: string } }) {
  const { lang, country, add, fmt, wish, toggleWish, notify, base } = useShop();
  const router = useRouter();
  const x = priceIn(p, country.id);
  const min = p.minQty || 1;
  const [qty, setQty] = useState(min);
  const [tab, setTab] = useState<"desc" | "specs" | "ship">("desc");
  if (!x) return <p className="p-10 text-center text-mist">{st("not_in_country", lang)}</p>;
  const max = x.stock < 0 ? 999 : x.stock;
  const out = x.stock === 0;
  const off = x.compareAt > x.price ? Math.round(100 - (x.price / x.compareAt) * 100) : 0;
  const saved = wish.includes(p.id);
  const tabs = [
    { k: "desc" as const, label: st("description", lang) },
    ...(p.specs.length ? [{ k: "specs" as const, label: st("specs", lang) }] : []),
    { k: "ship" as const, label: st("shipping_returns", lang) },
  ];

  const buyRef = useRef<HTMLDivElement>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = buyRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const BuyButtons = ({ compact = false }: { compact?: boolean }) => (
    <div className={compact ? "flex items-center gap-3" : "grid grid-cols-[auto_1fr] gap-3 sm:flex sm:flex-wrap sm:items-center"}>
      {!compact && <Qty value={qty} min={min} max={max} onChange={(v) => setQty(Math.max(min, Math.min(max, v || min)))} />}
      <motion.button
        whileTap={{ scale: 0.96 }}
        type="button"
        disabled={out}
        onClick={() => add(p.id, qty)}
        className="btn-gold flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 py-3.5 text-base font-bold disabled:opacity-40"
      >
        <I n="bag" className="h-5 w-5" />
        {out ? st("out_of_stock", lang) : st("add_to_cart", lang)}
      </motion.button>
      {!compact && (
        <button
          type="button"
          disabled={out}
          onClick={() => {
            add(p.id, qty, true);
            router.push(`${base}/checkout`);
          }}
          className="col-span-2 flex-1 whitespace-nowrap rounded-2xl border border-gold/50 bg-white px-6 py-3.5 text-base font-bold text-gold-deep transition hover:bg-gold-pale/40 disabled:opacity-40"
        >
          {st("buy_now", lang)}
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
        <Gallery p={p} />
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-deep rtl:tracking-normal">{p.brand}</p>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="font-heading mt-1 text-3xl font-bold leading-tight text-navy md:text-4xl">
            {tr(p.name, lang)}
          </motion.h1>
          <p className="mt-3 text-navy-soft">{tr(p.short, lang)}</p>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <motion.span key={x.price} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="price text-4xl font-extrabold text-navy">
              {fmt(x.price)}
            </motion.span>
            {off > 0 && (
              <>
                <span className="price pb-1 text-lg text-mist line-through">{fmt(x.compareAt)}</span>
                <span className="mb-1.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-bold text-white">-{off}%</span>
              </>
            )}
          </div>
          {country.vat > 0 && <p className="mt-1 text-xs text-mist">{st("vat_incl", lang)}</p>}

          <div className="mt-5 grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-2xl bg-white/80 p-3 ring-1 ring-white">
              <p className="text-[0.7rem] text-mist">{st("unit", lang)}</p>
              <p className="font-bold text-navy">{tr(p.unit, lang)}</p>
            </div>
            <div className="rounded-2xl bg-white/80 p-3 ring-1 ring-white">
              <p className="text-[0.7rem] text-mist">{st("sku", lang)}</p>
              <p className="font-sans font-bold text-navy" dir="ltr">{p.sku}</p>
            </div>
          </div>

          <p className={`mt-4 flex items-center gap-2 text-sm font-semibold ${out ? "text-rose-600" : x.stock > 0 && x.stock <= 10 ? "text-amber-700" : "text-emerald-700"}`}>
            <span className={`h-2 w-2 rounded-full ${out ? "bg-rose-500" : x.stock > 0 && x.stock <= 10 ? "bg-amber-500" : "bg-emerald-500"} animate-pulse`} />
            {out ? st("out_of_stock", lang) : x.stock > 0 && x.stock <= 10 ? st("only_left", lang, { n: x.stock }) : st("in_stock", lang)}
          </p>

          <div className="mt-6" ref={buyRef}>
            <BuyButtons />
          </div>
          <button
            type="button"
            onClick={() => {
              toggleWish(p.id);
              notify(saved ? st("remove", lang) : `${st("wishlist", lang)} ♥`);
            }}
            className={`mt-3 inline-flex items-center gap-2 text-sm font-semibold ${saved ? "text-rose-500" : "text-gold-deep"}`}
          >
            <Heart on={saved} className="h-5 w-5" />
            {st("wishlist", lang)}
          </button>

          <div className="mt-6 flex flex-wrap gap-3 rounded-2xl bg-gradient-to-br from-white to-gold-pale/40 p-4 text-xs text-navy-soft ring-1 ring-gold/20">
            <span className="flex items-center gap-1.5"><I n="truck" className="h-4 w-4 text-gold-deep" /> <Bidi text={tr(country.deliveryDays, lang)} /></span>
            <span className="flex items-center gap-1.5"><I n="shield" className="h-4 w-4 text-gold-deep" /> {st("t_genuine", lang)}</span>
            {p.badges.includes("cold") && <span className="flex items-center gap-1.5"><I n="snow" className="h-4 w-4 text-sky-600" /> 2–8°C</span>}
          </div>

          {/* tabs */}
          <div className="mt-8">
            <div className="relative flex gap-1 rounded-2xl bg-ice-100 p-1">
              {tabs.map((t) => (
                <button key={t.k} type="button" onClick={() => setTab(t.k)} className={`relative z-10 flex-1 rounded-xl px-3 py-2.5 text-sm font-bold transition ${tab === t.k ? "text-navy" : "text-mist"}`}>
                  {tab === t.k && <motion.span layoutId="ptab" className="absolute inset-0 -z-10 rounded-xl bg-white shadow" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  {t.label}
                </button>
              ))}
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25 }} className="pt-5 text-sm leading-7 text-navy-soft">
                {tab === "desc" && <p className="whitespace-pre-line">{tr(p.desc, lang)}</p>}
                {tab === "specs" && (
                  <dl className="divide-y divide-ice-200 overflow-hidden rounded-2xl bg-white ring-1 ring-ice-200">
                    {p.specs.map((s, k) => (
                      <div key={k} className="grid grid-cols-[40%_1fr] gap-3 px-4 py-3">
                        <dt className="font-semibold text-navy">{tr(s.k, lang)}</dt>
                        <dd>{tr(s.v, lang)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                {tab === "ship" && (
                  <div className="space-y-3 whitespace-pre-line">
                    <p>{policies.shipping}</p>
                    <p>{policies.returns}</p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* sticky buy bar on phones */}
      <AnimatePresence>
      {showBar && (
      <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} className="glass fixed inset-x-3 bottom-[5.4rem] z-50 flex items-center gap-3 rounded-2xl p-2.5 md:hidden">
        <div className="min-w-0 ps-1">
          <p className="truncate text-xs text-mist">{tr(p.name, lang)}</p>
          <p className="price font-extrabold text-navy">{fmt(x.price)}</p>
        </div>
        <div className="flex-1">
          <BuyButtons compact />
        </div>
      </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
