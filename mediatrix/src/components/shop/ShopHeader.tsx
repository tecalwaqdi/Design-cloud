"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "../art/Logo";
import { Icon } from "../site/Icons";
import { LangSwitch } from "../site/LangSwitch";
import { I } from "./Icons";
import { ProductImage } from "./ProductArt";
import { useShop } from "./ShopProvider";
import { priceIn } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export type CountryLink = { id: string; flag: string; name: string; currency: string; href?: string };

function CountryMenu({ countries }: { countries: CountryLink[] }) {
  const { country, lang } = useShop();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const on = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("click", on);
    return () => document.removeEventListener("click", on);
  }, []);
  const swap = (id: string) => pathname.replace(new RegExp(`^/${lang}/shop/${country.id}`), `/${lang}/shop/${id}`);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={st("change_country", lang)}
        className="flex items-center gap-1.5 rounded-full border border-gold/35 bg-white/80 py-1 pe-2.5 ps-1.5 text-xs font-bold text-navy-soft transition hover:border-gold"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/flags/${country.flag}.svg`} alt="" className="h-4 w-6 rounded-[3px] object-cover ring-1 ring-white" />
        <span className="font-sans">{country.currency}</span>
        <I n="down" className={`h-3.5 w-3.5 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="glass absolute end-0 top-full z-50 mt-2 w-60 rounded-2xl p-2"
          >
            <p className="px-3 pb-1 pt-2 text-[0.65rem] font-bold uppercase tracking-widest text-gold-deep rtl:tracking-normal">{st("deliver_to", lang)}</p>
            {countries.map((c) => (
              <Link
                key={c.id}
                href={c.href ?? swap(c.id)}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition hover:bg-gold-pale/50 ${c.id === country.id ? "bg-gold-pale/60 font-bold text-navy" : "text-navy-soft"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/flags/${c.flag}.svg`} alt="" className="h-4 w-6 rounded-[3px] object-cover" />
                <span className="flex-1">{c.name}</span>
                <span className="font-sans text-[0.7rem] text-mist">{c.currency}</span>
                {c.id === country.id && <I n="check" className="h-4 w-4 text-gold-deep" />}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, lang, country, base, fmt } = useShop();
  const [q, setQ] = useState("");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return products.filter((p) => [p.name.ar, p.name.en, p.sku, p.brand, p.short.ar, p.short.en].some((v) => v.toLowerCase().includes(s))).slice(0, 6);
  }, [q, products]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] bg-ice-50/70 backdrop-blur-md" onClick={onClose}>
          <motion.div
            initial={{ y: -30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 26 }}
            className="glass mx-auto mt-20 w-[min(680px,92vw)] rounded-[26px] p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onClose();
                router.push(`${base}/products?q=${encodeURIComponent(q.trim())}`);
              }}
              className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-gold/25"
            >
              <I n="search" className="h-5 w-5 text-gold-deep" />
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={st("search", lang)} className="flex-1 bg-transparent text-base text-navy outline-none placeholder:text-mist/60" />
              <button type="button" onClick={onClose} aria-label={st("close", lang)} className="text-mist hover:text-navy">
                <I n="close" />
              </button>
            </form>
            {hits.length > 0 && (
              <ul className="mt-2 max-h-[60vh] overflow-auto">
                {hits.map((p, i) => {
                  const x = priceIn(p, country.id)!;
                  return (
                    <motion.li key={p.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                      <Link href={`${base}/p/${p.slug}`} onClick={onClose} className="flex items-center gap-3 rounded-2xl p-2.5 transition hover:bg-white/80">
                        <ProductImage images={p.images} icon={p.icon} seed={p.id} cat={p.categoryId} size="sm" alt="" className="h-14 w-14 shrink-0 rounded-xl" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-navy">{tr(p.name, lang)}</span>
                          <span className="block text-xs text-mist">{tr(p.unit, lang)}</span>
                        </span>
                        <span className="font-bold text-gold-deep">{fmt(x.price)}</span>
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
            )}
            {q.trim() && hits.length === 0 && <p className="p-4 text-center text-sm text-mist">{st("no_results", lang)}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ShopHeader({ countries, announcement, name, logoUrl }: { countries: CountryLink[]; announcement: string; name: string; logoUrl?: string }) {
  const { lang, base, categories, count, wish, setCartOpen, bump } = useShop();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [mega, setMega] = useState(false);
  const [search, setSearch] = useState(false);
  const other: Lang = lang === "ar" ? "en" : "ar";
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    setDrawer(false);
    setMega(false);
  }, [pathname]);
  useEffect(() => {
    document.documentElement.classList.toggle("shop-lock", drawer);
  }, [drawer]);

  const nav = [
    { href: base, label: st("home", lang) },
    { href: `${base}/products`, label: st("all_products", lang) },
    { href: `${base}/products?badge=offer`, label: st("offers", lang) },
    { href: `${base}/track`, label: st("track", lang) },
  ];

  return (
    <>
      {announcement && (
        <div className="bar-gold relative overflow-hidden py-1.5 text-[0.72rem] font-semibold">
          <div className="marquee-track flex w-max animate-[marquee_38s_linear_infinite] gap-16 whitespace-nowrap">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="flex items-center gap-2">
                <I n="snow" className="h-3.5 w-3.5 opacity-80" />
                {announcement}
              </span>
            ))}
          </div>
        </div>
      )}
      <header className={`sticky top-0 z-50 transition-all duration-500 ${scrolled ? "glass !border-x-0 !border-t-0" : "bg-transparent"}`}>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 md:px-8 md:py-3">
          <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full text-navy lg:hidden" onClick={() => setDrawer(true)} aria-label={st("menu", lang)}>
            <I n="menu" className="h-6 w-6" />
          </button>
          <Link href={base} className="shrink-0" aria-label={name}>
            <Logo size="sm" name={name} logoUrl={logoUrl} animated={false} />
          </Link>

          <nav className="ms-6 hidden items-center gap-7 lg:flex" onMouseLeave={() => setMega(false)}>
            <Link href={base} className="nav-link">{st("home", lang)}</Link>
            <button type="button" className="nav-link flex items-center gap-1" onMouseEnter={() => setMega(true)} onClick={() => setMega((v) => !v)} aria-expanded={mega}>
              {st("categories", lang)} <I n="down" className={`h-3.5 w-3.5 transition ${mega ? "rotate-180" : ""}`} />
            </button>
            {nav.slice(1).map((l) => (
              <Link key={l.href} href={l.href} className="nav-link">
                {l.label}
              </Link>
            ))}
            <AnimatePresence>
              {mega && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="glass absolute inset-x-0 top-full mx-auto w-[min(1100px,94vw)] rounded-[26px] p-5"
                >
                  <div className="grid grid-cols-4 gap-3">
                    {categories.map((c, i) => (
                      <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                        <Link href={`${base}/products?cat=${c.slug}`} className="group flex items-center gap-3 rounded-2xl p-3 transition hover:bg-white">
                          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-white to-gold-pale text-gold-deep ring-1 ring-gold/25 transition group-hover:scale-110">
                            <Icon name={c.icon} className="h-7 w-7" />
                          </span>
                          <span className="min-w-0">
                            <span className="block font-bold text-navy">{tr(c.name, lang)}</span>
                            <span className="line-clamp-1 text-xs text-mist">{tr(c.desc, lang)}</span>
                          </span>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>

          <div className="ms-auto flex items-center gap-1.5 md:gap-2">
            <button type="button" onClick={() => setSearch(true)} aria-label={st("search", lang)} className="icon-btn">
              <I n="search" />
            </button>
            <div className="hidden sm:block">
              <CountryMenu countries={countries} />
            </div>
            <div className="hidden md:block">
              <LangSwitch lang={lang} href={pathname.replace(/^\/(ar|en)/, `/${other}`)} />
            </div>
            <Link href={`${base}/wishlist`} aria-label={st("wishlist", lang)} className="icon-btn relative hidden sm:flex">
              <I n="heart" />
              {wish.length > 0 && <span className="count-dot">{wish.length}</span>}
            </Link>
            <motion.button
              key={bump}
              type="button"
              data-cart-target
              onClick={() => setCartOpen(true)}
              aria-label={st("cart", lang)}
              className="icon-btn relative !bg-gold-pale/60 !text-gold-deep"
              animate={bump ? { scale: [1, 1.25, 0.95, 1], rotate: [0, -8, 6, 0] } : undefined}
              transition={{ duration: 0.55 }}
            >
              <I n="bag" />
              {count > 0 && <span className="count-dot">{count > 99 ? "99+" : count}</span>}
            </motion.button>
          </div>
        </div>
      </header>

      {/* mobile drawer */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-navy/20 backdrop-blur-sm" onClick={() => setDrawer(false)} />
            <motion.aside
              initial={{ x: lang === "ar" ? "100%" : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: lang === "ar" ? "100%" : "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: lang === "ar" ? 0 : 0.6, right: lang === "ar" ? 0.6 : 0 }}
              onDragEnd={(_, i) => (lang === "ar" ? i.offset.x > 90 : i.offset.x < -90) && setDrawer(false)}
              className="fixed inset-y-0 start-0 z-[75] flex w-[86vw] max-w-sm flex-col overflow-y-auto bg-gradient-to-b from-white to-ice-100 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-ice-200 p-4">
                <Logo size="sm" name={name} logoUrl={logoUrl} animated={false} />
                <button type="button" onClick={() => setDrawer(false)} className="icon-btn" aria-label={st("close", lang)}>
                  <I n="close" />
                </button>
              </div>
              <div className="flex items-center gap-2 p-4">
                <CountryMenu countries={countries} />
                <LangSwitch lang={lang} href={pathname.replace(/^\/(ar|en)/, `/${other}`)} />
              </div>
              <nav className="px-3">
                {nav.map((l, i) => (
                  <motion.div key={l.href} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                    <Link href={l.href} className="flex items-center justify-between rounded-xl px-3 py-3 font-semibold text-navy hover:bg-white">
                      {l.label}
                      <I n="chev" className="h-4 w-4 text-gold rtl:rotate-180" />
                    </Link>
                  </motion.div>
                ))}
              </nav>
              <p className="px-6 pb-2 pt-5 text-xs font-bold text-gold-deep">{st("categories", lang)}</p>
              <div className="grid grid-cols-2 gap-2 px-4 pb-8">
                {categories.map((c, i) => (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.03 }}>
                    <Link href={`${base}/products?cat=${c.slug}`} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-3 text-center text-xs font-semibold text-navy ring-1 ring-ice-200">
                      <span className="text-gold-deep">
                        <Icon name={c.icon} className="h-8 w-8" />
                      </span>
                      {tr(c.name, lang)}
                    </Link>
                  </motion.div>
                ))}
              </div>
              <Link href={`/${lang}`} className="mx-4 mb-6 mt-auto rounded-xl border border-gold/30 py-3 text-center text-sm text-gold-deep">
                {st("back_portal", lang)}
              </Link>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
      <SearchOverlay open={search} onClose={() => setSearch(false)} />
    </>
  );
}
