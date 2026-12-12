"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { I } from "./Icons";
import { ProductImage } from "./ProductArt";
import { useShop } from "./ShopProvider";
import { priceIn, totals } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";

export function Qty({ value, onChange, min = 1, max = 999, small = false }: { value: number; onChange: (n: number) => void; min?: number; max?: number; small?: boolean }) {
  const s = small ? "h-8 w-8" : "h-11 w-11";
  return (
    <div className="inline-flex items-center rounded-full border border-gold/30 bg-white">
      <motion.button whileTap={{ scale: 0.85 }} type="button" className={`${s} flex items-center justify-center text-gold-deep disabled:opacity-30`} onClick={() => onChange(value - 1)} disabled={value <= 0} aria-label="-">
        {value <= min ? <I n="trash" className="h-4 w-4" /> : <I n="minus" className="h-4 w-4" />}
      </motion.button>
      <motion.span key={value} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={`min-w-7 text-center font-bold text-navy ${small ? "text-sm" : ""}`}>
        {value}
      </motion.span>
      <motion.button whileTap={{ scale: 0.85 }} type="button" className={`${s} flex items-center justify-center text-gold-deep disabled:opacity-30`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="+">
        <I n="plus" className="h-4 w-4" />
      </motion.button>
    </div>
  );
}

export function FreeShipBar({ subtotal }: { subtotal: number }) {
  const { country, lang, fmt } = useShop();
  if (!country.freeShippingOver || subtotal <= 0) return null;
  const left = country.freeShippingOver - subtotal;
  const pct = Math.min(100, (subtotal / country.freeShippingOver) * 100);
  return (
    <div className="rounded-2xl bg-gradient-to-br from-white to-gold-pale/50 p-3 ring-1 ring-gold/25">
      <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-navy-soft">
        <I n="truck" className="h-4 w-4 text-gold-deep" />
        {left > 0 ? st("free_ship_left", lang, { x: fmt(left) }) : st("free_ship_ok", lang)}
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-ice-200">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-gold-light via-gold to-gold-deep" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      </div>
    </div>
  );
}

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { lines, byId, country, lang, setQty, remove, fmt, base, setCartOpen } = useShop();
  return (
    <ul className="space-y-3">
      <AnimatePresence initial={false}>
        {lines.map((l) => {
          const p = byId.get(l.id);
          const x = p && priceIn(p, country.id);
          if (!p || !x) return null;
          return (
            <motion.li
              key={l.id}
              layout
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -60, height: 0, marginTop: 0 }}
              drag={compact ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.5}
              onDragEnd={(_, i) => Math.abs(i.offset.x) > 110 && remove(l.id)}
              className="flex gap-3 rounded-2xl bg-white p-2.5 ring-1 ring-ice-200"
            >
              <Link href={`${base}/p/${p.slug}`} onClick={() => setCartOpen(false)} className="shrink-0">
                <ProductImage images={p.images} icon={p.icon} seed={p.id} cat={p.categoryId} size="sm" alt="" className="h-20 w-20 rounded-xl" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start gap-2">
                  <Link href={`${base}/p/${p.slug}`} onClick={() => setCartOpen(false)} className="line-clamp-2 flex-1 text-sm font-bold leading-snug text-navy">
                    {tr(p.name, lang)}
                  </Link>
                  <button type="button" onClick={() => remove(l.id)} aria-label={st("remove", lang)} className="text-mist transition hover:text-rose-600">
                    <I n="close" className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-[0.7rem] text-mist">{tr(p.unit, lang)}</p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
                  <Qty small value={l.qty} min={p.minQty || 1} max={x.stock < 0 ? 999 : x.stock} onChange={(n) => setQty(l.id, n)} />
                  <span className="font-extrabold text-navy">{fmt(x.price * l.qty)}</span>
                </div>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}

export function CartDrawer() {
  const { cartOpen, setCartOpen, lines, subtotal, country, lang, fmt, base, count } = useShop();
  const tt = totals(country, subtotal, 0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setCartOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setCartOpen]);
  const fromEnd = lang === "ar" ? "-100%" : "100%";
  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-navy/20 backdrop-blur-sm" onClick={() => setCartOpen(false)} />
          <motion.aside
            role="dialog"
            aria-label={st("cart", lang)}
            initial={{ x: fromEnd }}
            animate={{ x: 0 }}
            exit={{ x: fromEnd }}
            transition={{ type: "spring", stiffness: 280, damping: 32 }}
            className="fixed inset-y-0 end-0 z-[75] flex w-full max-w-md flex-col bg-gradient-to-b from-white to-ice-100 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ice-200 px-5 py-4">
              <h2 className="font-heading flex items-center gap-2 text-xl font-bold text-navy">
                <I n="bag" className="h-6 w-6 text-gold-deep" />
                {st("cart", lang)}
                {count > 0 && <span className="rounded-full bg-gold-pale px-2 text-xs text-gold-deep">{count}</span>}
              </h2>
              <button type="button" onClick={() => setCartOpen(false)} className="icon-btn" aria-label={st("close", lang)}>
                <I n="close" />
              </button>
            </div>
            {lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
                <motion.div initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} className="flex h-24 w-24 items-center justify-center rounded-full bg-gold-pale/60 text-gold-deep">
                  <I n="bag" className="h-12 w-12" />
                </motion.div>
                <p className="text-lg font-bold text-navy">{st("cart_empty", lang)}</p>
                <p className="text-sm text-mist">{st("cart_empty_sub", lang)}</p>
                <Link href={`${base}/products`} onClick={() => setCartOpen(false)} className="btn-gold rounded-full px-6 py-3 text-sm font-bold">
                  {st("continue_shopping", lang)}
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-4 overflow-y-auto p-4">
                  <FreeShipBar subtotal={subtotal} />
                  <CartLines compact />
                </div>
                <div className="space-y-3 border-t border-ice-200 bg-white/80 p-5">
                  <div className="flex justify-between text-sm text-navy-soft">
                    <span>{st("subtotal", lang)}</span>
                    <span className="font-semibold">{fmt(tt.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-navy-soft">
                    <span>{st("shipping", lang)}</span>
                    <span className="font-semibold">{tt.shipping ? fmt(tt.shipping) : st("free", lang)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-extrabold text-navy">
                    <span>{st("total", lang)}</span>
                    <span>{fmt(tt.total)}</span>
                  </div>
                  {country.vat > 0 && <p className="text-[0.7rem] text-mist">{st("vat_incl", lang)}</p>}
                  <Link href={`${base}/checkout`} onClick={() => setCartOpen(false)} className="btn-gold flex items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold">
                    {st("checkout", lang)}
                    <I n="arrow" className="h-5 w-5 rtl:rotate-180" />
                  </Link>
                  <Link href={`${base}/cart`} onClick={() => setCartOpen(false)} className="block text-center text-xs font-semibold text-gold-deep hover:underline">
                    {st("cart", lang)}
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function MobileTabBar() {
  const { base, lang, count, wish, setCartOpen } = useShop();
  const items = [
    { href: base, n: "home", label: st("home", lang) },
    { href: `${base}/products`, n: "grid", label: st("all_products", lang) },
    { href: `${base}/wishlist`, n: "heart", label: st("wishlist", lang), badge: wish.length },
    { href: `${base}/track`, n: "truck", label: st("track", lang) },
  ];
  return (
    <nav className="glass fixed inset-x-3 bottom-3 z-[60] flex items-center justify-around rounded-[22px] px-1 py-1.5 md:hidden" style={{ paddingBottom: "max(.375rem, env(safe-area-inset-bottom))" }}>
      {items.slice(0, 2).map((x) => (
        <Link key={x.n} href={x.href} className="flex flex-1 flex-col items-center gap-0.5 py-1 text-[0.62rem] font-semibold text-navy-soft">
          <I n={x.n} className="h-5 w-5" />
          {x.label}
        </Link>
      ))}
      <button type="button" data-cart-target onClick={() => setCartOpen(true)} className="relative -mt-7 flex h-14 w-14 items-center justify-center rounded-full btn-gold shadow-lg" aria-label={st("cart", lang)}>
        <I n="bag" className="h-6 w-6" />
        {count > 0 && <span className="count-dot !-end-0.5 !-top-0.5">{count}</span>}
      </button>
      {items.slice(2).map((x) => (
        <Link key={x.n} href={x.href} className="relative flex flex-1 flex-col items-center gap-0.5 py-1 text-[0.62rem] font-semibold text-navy-soft">
          <I n={x.n} className="h-5 w-5" />
          {x.label}
          {!!x.badge && <span className="count-dot !end-[calc(50%-1.3rem)] !top-0">{x.badge}</span>}
        </Link>
      ))}
    </nav>
  );
}
