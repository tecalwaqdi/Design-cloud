"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Icon } from "../site/Icons";
import { Crumbs } from "./Blocks";
import { I } from "./Icons";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";
import { priceIn } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";

const SORTS = ["featured", "new", "low", "high"] as const;

export function Catalog() {
  const { products, categories, lang, country, base } = useShop();
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [panel, setPanel] = useState(false);
  const cat = sp.get("cat") || "";
  const q = sp.get("q") || "";
  const badge = sp.get("badge") || "";
  const sort = (sp.get("sort") as (typeof SORTS)[number]) || "featured";
  const stock = sp.get("stock") === "1";
  const max = Number(sp.get("max") || 0);

  const set = (patch: Record<string, string>) => {
    const u = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) v ? u.set(k, v) : u.delete(k);
    router.replace(`${pathname}${u.toString() ? `?${u}` : ""}`, { scroll: false });
  };

  const priceMax = useMemo(() => Math.ceil(Math.max(0, ...products.map((p) => priceIn(p, country.id)?.price ?? 0))), [products, country.id]);
  const category = categories.find((c) => c.slug === cat);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let r = products.filter((p) => {
      const x = priceIn(p, country.id)!;
      if (category && p.categoryId !== category.id) return false;
      if (badge === "offer" && !(p.badges.includes("offer") || x.compareAt > x.price)) return false;
      if (badge && badge !== "offer" && !p.badges.includes(badge as never)) return false;
      if (stock && x.stock === 0) return false;
      if (max && x.price > max) return false;
      if (s && ![p.name.ar, p.name.en, p.sku, p.brand, p.short.ar, p.short.en].some((v) => v.toLowerCase().includes(s))) return false;
      return true;
    });
    const price = (p: (typeof r)[number]) => priceIn(p, country.id)!.price;
    if (sort === "low") r = [...r].sort((a, b) => price(a) - price(b));
    if (sort === "high") r = [...r].sort((a, b) => price(b) - price(a));
    if (sort === "new") r = [...r].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1) || b.sort - a.sort);
    if (sort === "featured") r = [...r].sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort - b.sort);
    return r;
  }, [products, country.id, category, badge, stock, max, q, sort]);

  const title = category ? tr(category.name, lang) : badge ? st(badge as "offer", lang) : q ? `“${q}”` : st("all_products", lang);
  const active = [cat, badge, q, stock ? "1" : "", max ? "1" : ""].filter(Boolean).length;

  const Filters = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-xs font-bold text-gold-deep">{st("categories", lang)}</p>
        <div className="space-y-1">
          <button type="button" onClick={() => set({ cat: "" })} className={`filter-row ${!cat ? "filter-on" : ""}`}>
            <I n="grid" className="h-4 w-4" />
            {st("all_products", lang)}
            <span className="ms-auto text-[0.7rem] text-mist">{products.length}</span>
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => set({ cat: c.slug })} className={`filter-row ${cat === c.slug ? "filter-on" : ""}`}>
              <Icon name={c.icon} className="h-4 w-4" />
              {tr(c.name, lang)}
              <span className="ms-auto text-[0.7rem] text-mist">{products.filter((p) => p.categoryId === c.id).length}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-gold-deep">{st("price", lang)}</p>
        <input type="range" min={0} max={priceMax} step={Math.max(1, Math.round(priceMax / 100))} value={max || priceMax} onChange={(e) => set({ max: Number(e.target.value) >= priceMax ? "" : e.target.value })} className="range-gold w-full" />
        <p className="mt-1 text-xs text-mist">≤ {max || priceMax}</p>
      </div>
      <div className="space-y-2">
        {(["offer", "best", "new", "cold"] as const).map((b) => (
          <label key={b} className="flex cursor-pointer items-center gap-2 text-sm text-navy-soft">
            <input type="radio" name="badge" checked={badge === b} onChange={() => set({ badge: b })} className="accent-[var(--gold)]" />
            {st(b, lang)}
          </label>
        ))}
        <label className="flex cursor-pointer items-center gap-2 text-sm text-navy-soft">
          <input type="checkbox" checked={stock} onChange={(e) => set({ stock: e.target.checked ? "1" : "" })} className="accent-[var(--gold)]" />
          {st("in_stock_only", lang)}
        </label>
      </div>
      {active > 0 && (
        <button type="button" onClick={() => router.replace(pathname, { scroll: false })} className="w-full rounded-xl border border-gold/30 py-2 text-sm font-semibold text-gold-deep">
          {st("clear", lang)}
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8">
      <Crumbs items={[{ href: base, label: st("home", lang) }, { href: `${base}/products`, label: st("all_products", lang) }, ...(category || badge || q ? [{ label: title }] : [])]} />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <motion.h1 key={title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="font-heading text-3xl font-bold text-navy md:text-4xl">
            {title}
          </motion.h1>
          <p className="mt-1 text-sm text-mist">{st("results", lang, { n: list.length })}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPanel(true)} className="flex items-center gap-2 rounded-full border border-gold/30 bg-white px-4 py-2 text-sm font-semibold text-navy-soft lg:hidden">
            <I n="filter" className="h-4 w-4" />
            {st("filter", lang)}
            {active > 0 && <span className="rounded-full bg-gold px-1.5 text-[0.65rem] text-white">{active}</span>}
          </button>
          <select value={sort} onChange={(e) => set({ sort: e.target.value === "featured" ? "" : e.target.value })} className="rounded-full border border-gold/30 bg-white px-4 py-2 text-sm font-semibold text-navy-soft outline-none" aria-label={st("sort", lang)}>
            {SORTS.map((x) => (
              <option key={x} value={x}>
                {st(`sort_${x}`, lang)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* category chips */}
      <div className="carousel -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden">
        {[{ slug: "", name: { ar: st("all_products", "ar"), en: st("all_products", "en") } }, ...categories].map((c) => (
          <button key={c.slug} type="button" onClick={() => set({ cat: c.slug })} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${cat === c.slug ? "btn-gold" : "bg-white text-navy-soft ring-1 ring-ice-200"}`}>
            {tr(c.name, lang)}
          </button>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
        <aside className="glass sticky top-24 hidden h-fit rounded-[24px] p-5 lg:block">{Filters}</aside>
        <div>
          <LayoutGroup>
            <motion.div layout className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {list.map((p, i) => (
                  <motion.div key={p.id} layout initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.35 }}>
                    <ProductCard p={p} i={i} />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </LayoutGroup>
          {list.length === 0 && (
            <div className="glass mt-4 rounded-[24px] p-12 text-center">
              <I n="search" className="mx-auto h-10 w-10 text-gold" />
              <p className="mt-3 font-bold text-navy">{st("no_results", lang)}</p>
              <button type="button" onClick={() => router.replace(pathname)} className="mt-4 text-sm font-semibold text-gold-deep underline">
                {st("clear", lang)}
              </button>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {panel && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-navy/20 backdrop-blur-sm" onClick={() => setPanel(false)} />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 32 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => i.offset.y > 100 && setPanel(false)}
              className="fixed inset-x-0 bottom-0 z-[75] max-h-[85vh] overflow-y-auto rounded-t-[28px] bg-white p-5 pb-10 shadow-2xl"
            >
              <span className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-ice-300" />
              <div className="mb-4 flex items-center justify-between">
                <p className="text-lg font-bold text-navy">{st("filter", lang)}</p>
                <button type="button" onClick={() => setPanel(false)} className="icon-btn" aria-label={st("close", lang)}>
                  <I n="close" />
                </button>
              </div>
              {Filters}
              <button type="button" onClick={() => setPanel(false)} className="btn-gold mt-6 w-full rounded-2xl py-3.5 font-bold">
                {st("results", lang, { n: list.length })}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
