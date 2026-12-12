"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { money, priceIn } from "@/lib/shop/money";
import type { CartLine, Category, Product, ShopCountry } from "@/lib/shop/types";
import type { Lang } from "@/lib/types";

type Ctx = {
  lang: Lang;
  country: ShopCountry;
  base: string; // "/ar/shop/sa"
  products: Product[];
  categories: Category[];
  byId: Map<string, Product>;
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (id: string, qty?: number, silent?: boolean) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  wish: string[];
  toggleWish: (id: string) => void;
  fmt: (n: number) => string;
  notify: (msg: string) => void;
  bump: number; // increments on every add (drives the cart icon animation)
};

const ShopCtx = createContext<Ctx | null>(null);
export const useShop = () => {
  const c = useContext(ShopCtx);
  if (!c) throw new Error("useShop outside ShopProvider");
  return c;
};

const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};

export function ShopProvider({
  lang,
  country,
  products,
  categories,
  children,
}: {
  lang: Lang;
  country: ShopCountry;
  products: Product[];
  categories: Category[];
  children: React.ReactNode;
}) {
  const key = `mtx_cart_${country.id}`;
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [lines, setLines] = useState<CartLine[]>([]);
  const [wish, setWish] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    setLines(read<CartLine[]>(key, []).filter((l) => byId.has(l.id) && l.qty > 0));
    setWish(read<string[]>("mtx_wish", []));
    setReady(true);
    document.cookie = `mtx_country=${country.id}; path=/; max-age=31536000; samesite=lax`;
  }, [key, byId, country.id]);
  useEffect(() => {
    if (ready) localStorage.setItem(key, JSON.stringify(lines));
  }, [lines, key, ready]);
  useEffect(() => {
    if (ready) localStorage.setItem("mtx_wish", JSON.stringify(wish));
  }, [wish, ready]);
  useEffect(() => {
    document.documentElement.classList.toggle("shop-lock", cartOpen);
  }, [cartOpen]);

  const notify = useCallback((msg: string) => {
    const id = Date.now();
    setToast({ id, msg });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600);
  }, []);

  const maxFor = useCallback(
    (id: string) => {
      const p = byId.get(id);
      const x = p && priceIn(p, country.id);
      return !x ? 0 : x.stock < 0 ? 999 : x.stock;
    },
    [byId, country.id],
  );

  const add = useCallback(
    (id: string, qty = 1, silent = false) => {
      const p = byId.get(id);
      if (!p || !priceIn(p, country.id)) return;
      setLines((ls) => {
        const cur = ls.find((l) => l.id === id);
        const want = Math.max(p.minQty || 1, (cur?.qty ?? 0) + qty);
        const q = Math.min(want, maxFor(id));
        if (q <= 0) return ls;
        return cur ? ls.map((l) => (l.id === id ? { ...l, qty: q } : l)) : [...ls, { id, qty: q }];
      });
      setBump((b) => b + 1);
      if (!silent) setCartOpen(true);
    },
    [byId, country.id, maxFor],
  );
  const setQty = useCallback(
    (id: string, qty: number) => {
      const p = byId.get(id);
      const min = p?.minQty || 1;
      setLines((ls) => (qty < min ? ls.filter((l) => l.id !== id) : ls.map((l) => (l.id === id ? { ...l, qty: Math.min(qty, maxFor(id)) } : l))));
    },
    [byId, maxFor],
  );
  const remove = useCallback((id: string) => setLines((ls) => ls.filter((l) => l.id !== id)), []);
  const clear = useCallback(() => setLines([]), []);
  const toggleWish = useCallback((id: string) => setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])), []);

  const count = lines.reduce((a, l) => a + l.qty, 0);
  const subtotal = lines.reduce((a, l) => {
    const p = byId.get(l.id);
    const x = p && priceIn(p, country.id);
    return a + (x ? x.price * l.qty : 0);
  }, 0);
  const fmt = useCallback((n: number) => money(n, country, lang), [country, lang]);

  const value: Ctx = {
    lang,
    country,
    base: `/${lang}/shop/${country.id}`,
    products,
    categories,
    byId,
    lines,
    count,
    subtotal,
    add,
    setQty,
    remove,
    clear,
    cartOpen,
    setCartOpen,
    wish,
    toggleWish,
    fmt,
    notify,
    bump,
  };

  return (
    <ShopCtx.Provider value={value}>
      {children}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-x-0 bottom-24 z-[90] mx-auto w-fit max-w-[90vw] rounded-full border border-gold/40 bg-white/95 px-5 py-2.5 text-sm font-semibold text-navy shadow-[0_18px_40px_-18px_rgba(125,98,56,.6)] backdrop-blur md:bottom-8"
            role="status"
          >
            <span className="me-2 text-gold-deep">✓</span>
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </ShopCtx.Provider>
  );
}
