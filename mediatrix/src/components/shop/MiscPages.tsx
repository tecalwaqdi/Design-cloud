"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useState } from "react";
import { I } from "./Icons";
import { ProductCard } from "./ProductCard";
import { useShop } from "./ShopProvider";
import { st } from "@/lib/shop/i18n";

export function TrackForm() {
  const { lang, country } = useShop();
  const router = useRouter();
  const [n, setN] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const field = "w-full rounded-2xl border border-ice-300 bg-white px-4 py-3.5 text-navy outline-none focus:border-gold focus:ring-4 focus:ring-gold/10";
  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[28px] p-7 text-center">
        <motion.span initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.15, type: "spring" }} className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold-pale/60 text-gold-deep">
          <I n="truck" className="h-9 w-9" />
        </motion.span>
        <h1 className="font-heading mt-4 text-2xl font-bold text-navy">{st("track", lang)}</h1>
        <p className="mt-1 text-sm text-mist">{st("track_sub", lang)}</p>
        <form
          className="mt-6 space-y-3 text-start"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setErr("");
            const r = await fetch("/api/shop/track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ number: n, phone: p }) }).catch(() => null);
            const j = await r?.json().catch(() => null);
            setBusy(false);
            if (r?.ok && j?.id) router.push(`/${lang}/shop/${j.country || country.id}/order/${j.id}`);
            else setErr(st("not_found", lang));
          }}
        >
          <input value={n} onChange={(e) => setN(e.target.value)} placeholder={`${st("order_number", lang)} — MTX-${country.id.toUpperCase()}-10001`} className={`${field} font-sans`} dir="ltr" required />
          <input value={p} onChange={(e) => setP(e.target.value)} placeholder={st("phone", lang)} className={field} dir="ltr" inputMode="tel" required />
          {err && <p className="text-sm font-semibold text-rose-600">{err}</p>}
          <button disabled={busy} className="btn-gold w-full rounded-2xl py-3.5 font-bold disabled:opacity-60">
            {busy ? "…" : st("find", lang)}
          </button>
        </form>
      </motion.div>
    </div>
  );
}

export function WishlistPage() {
  const { lang, wish, byId, base } = useShop();
  const items = wish.map((id) => byId.get(id)).filter(Boolean);
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-6 md:px-8">
      <h1 className="font-heading mb-6 text-3xl font-bold text-navy">{st("wishlist", lang)}</h1>
      {items.length === 0 ? (
        <div className="glass rounded-[26px] p-12 text-center">
          <I n="heart" className="mx-auto h-12 w-12 text-gold" />
          <p className="mt-3 font-bold text-navy">{st("wishlist_empty", lang)}</p>
          <Link href={`${base}/products`} className="btn-gold mt-5 inline-block rounded-full px-6 py-3 text-sm font-bold">
            {st("continue_shopping", lang)}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5">
          {items.map((p, i) => (
            <ProductCard key={p!.id} p={p!} i={i} />
          ))}
        </div>
      )}
    </div>
  );
}
