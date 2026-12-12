"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { CartLines, FreeShipBar } from "./CartDrawer";
import { I } from "./Icons";
import { useShop } from "./ShopProvider";
import { totals } from "@/lib/shop/money";
import { st, type ShopKey } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { PaymentMethod } from "@/lib/shop/types";

const field = "w-full rounded-2xl border border-ice-300 bg-white px-4 py-3 text-[0.95rem] text-navy outline-none transition placeholder:text-mist/50 focus:border-gold focus:ring-4 focus:ring-gold/10";

export function CouponBox({ subtotal, onApply, applied }: { subtotal: number; onApply: (c: { code: string; amount: number } | null) => void; applied: { code: string; amount: number } | null }) {
  const { lang, country } = useShop();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // re-check the code when the cart changes
  useEffect(() => {
    if (!applied) return;
    fetch("/api/shop/coupon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: applied.code, country: country.id, subtotal }) })
      .then((r) => r.json())
      .then((j) => (j.ok ? j.amount !== applied.amount && onApply({ code: applied.code, amount: j.amount }) : onApply(null)))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);
  async function apply() {
    if (!code.trim()) return;
    setBusy(true);
    const j = await fetch("/api/shop/coupon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code, country: country.id, subtotal }) })
      .then((r) => r.json())
      .catch(() => ({ ok: false }));
    setBusy(false);
    if (j.ok) {
      onApply({ code: j.code, amount: j.amount });
      setMsg({ ok: true, t: st("coupon_ok", lang) });
    } else {
      onApply(null);
      const k: ShopKey = j.reason === "min" ? "coupon_min" : j.reason === "expired" ? "coupon_expired" : "coupon_bad";
      setMsg({ ok: false, t: st(k, lang) });
    }
  }
  return (
    <div>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <I n="tag" className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-deep" />
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={st("coupon", lang)} className={`${field} !py-2.5 ps-9 font-sans uppercase`} />
        </div>
        <button type="button" onClick={apply} disabled={busy} className="rounded-2xl border border-gold/50 bg-white px-4 text-sm font-bold text-gold-deep disabled:opacity-50">
          {st("apply", lang)}
        </button>
      </div>
      <AnimatePresence>
        {msg && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0 }} className={`mt-1.5 text-xs font-semibold ${msg.ok ? "text-emerald-700" : "text-rose-600"}`}>
            {msg.t}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Summary({ discount, coupon }: { discount: number; coupon?: string }) {
  const { subtotal, country, lang, fmt } = useShop();
  const t = totals(country, subtotal, discount);
  const Row = ({ k, v, strong = false, tone = "" }: { k: string; v: string; strong?: boolean; tone?: string }) => (
    <div className={`flex justify-between ${strong ? "text-lg font-extrabold text-navy" : "text-sm text-navy-soft"} ${tone}`}>
      <span>{k}</span>
      <motion.span key={v} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
        {v}
      </motion.span>
    </div>
  );
  return (
    <div className="space-y-2.5">
      <Row k={st("subtotal", lang)} v={fmt(t.subtotal)} />
      {t.discount > 0 && <Row k={`${st("discount", lang)}${coupon ? ` (${coupon})` : ""}`} v={`- ${fmt(t.discount)}`} tone="!text-emerald-700" />}
      <Row k={st("shipping", lang)} v={t.shipping ? fmt(t.shipping) : st("free", lang)} />
      <div className="gold-hairline !my-3" />
      <Row k={st("total", lang)} v={fmt(t.total)} strong />
      {t.vat > 0 && (
        <p className="text-[0.72rem] text-mist">
          {st("vat_note", lang, { v: country.vat })} {fmt(t.vat)}
        </p>
      )}
    </div>
  );
}

export function CartPage() {
  const { lines, lang, base, subtotal } = useShop();
  const [coupon, setCoupon] = useState<{ code: string; amount: number } | null>(null);
  if (!lines.length)
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gold-pale/60 text-gold-deep">
          <I n="bag" className="h-12 w-12" />
        </div>
        <h1 className="font-heading mt-5 text-2xl font-bold text-navy">{st("cart_empty", lang)}</h1>
        <p className="mt-2 text-mist">{st("cart_empty_sub", lang)}</p>
        <Link href={`${base}/products`} className="btn-gold mt-6 inline-block rounded-full px-7 py-3 font-bold">
          {st("continue_shopping", lang)}
        </Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 md:px-8">
      <h1 className="font-heading mb-6 text-3xl font-bold text-navy">{st("cart", lang)}</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <FreeShipBar subtotal={subtotal} />
          <CartLines />
        </div>
        <aside className="glass h-fit space-y-5 rounded-[26px] p-5 lg:sticky lg:top-24">
          <CouponBox subtotal={subtotal} applied={coupon} onApply={setCoupon} />
          <Summary discount={coupon?.amount ?? 0} coupon={coupon?.code} />
          <Link href={`${base}/checkout${coupon ? `?coupon=${coupon.code}` : ""}`} className="btn-gold flex items-center justify-center gap-2 rounded-2xl py-4 font-bold">
            {st("checkout", lang)}
            <I n="arrow" className="h-5 w-5 rtl:rotate-180" />
          </Link>
          <Link href={`${base}/products`} className="block text-center text-sm font-semibold text-gold-deep">
            {st("continue_shopping", lang)}
          </Link>
        </aside>
      </div>
    </div>
  );
}

export function Checkout({ online, onlineLabel, initialCoupon }: { online: boolean; onlineLabel: string; initialCoupon?: string }) {
  const { lines, lang, base, country, subtotal, clear } = useShop();
  const router = useRouter();
  const methods = (
    [
      { k: "online" as const, on: online && country.payments.online, icon: "card", t: onlineLabel, s: st("online_sub", lang) },
      { k: "cod" as const, on: country.payments.cod, icon: "cash", t: st("cod", lang), s: st("cod_sub", lang) },
      { k: "bank" as const, on: country.payments.bank, icon: "bank", t: st("bank", lang), s: st("bank_sub", lang) },
    ] satisfies { k: PaymentMethod; on: boolean; icon: string; t: string; s: string }[]
  ).filter((m) => m.on);
  const [method, setMethod] = useState<PaymentMethod>(methods[0]?.k ?? "cod");
  const [coupon, setCoupon] = useState<{ code: string; amount: number } | null>(null);
  const [f, setF] = useState({ name: "", phone: "", email: "", city: "", district: "", address: "", notes: "", company: "", vatNo: "", website: "" });
  const [b2b, setB2b] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("mtx_customer") || "{}");
      setF((v) => ({ ...v, ...saved, notes: "", website: "" }));
    } catch {}
    if (initialCoupon)
      fetch("/api/shop/coupon", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: initialCoupon, country: country.id, subtotal }) })
        .then((r) => r.json())
        .then((j) => j.ok && setCoupon({ code: j.code, amount: j.amount }))
        .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (f.name.trim().length < 2) er.name = st("required", lang);
    if (f.phone.replace(/\D/g, "").length < 7) er.phone = st("bad_phone", lang);
    if (!f.city.trim()) er.city = st("required", lang);
    if (f.address.trim().length < 3) er.address = st("required", lang);
    setErr(er);
    if (Object.keys(er).length) {
      document.querySelector(`[name="${Object.keys(er)[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    setFail("");
    const phone = f.phone.trim().startsWith("+") ? f.phone.trim() : `${country.phoneCode}${f.phone.replace(/\D/g, "").replace(/^0+/, "")}`;
    const res = await fetch("/api/shop/order", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ country: country.id, lang, method, coupon: coupon?.code, lines, website: f.website, customer: { ...f, phone, company: b2b ? f.company : "", vatNo: b2b ? f.vatNo : "" } }),
    }).catch(() => null);
    const j = await res?.json().catch(() => null);
    if (res?.ok && j?.redirect) {
      const { name, email, city, district, address, company, vatNo } = f;
      localStorage.setItem("mtx_customer", JSON.stringify({ name, phone: f.phone, email, city, district, address, company, vatNo }));
      clear();
      if (j.redirect.startsWith("/api/")) window.location.href = j.redirect;
      else router.push(j.redirect);
      return;
    }
    setBusy(false);
    setFail(st("order_error", lang));
  }

  if (!lines.length) return <CartPage />;

  const err1 = (k: string) => err[k] && <span className="mt-1 block text-xs font-semibold text-rose-600">{err[k]}</span>;

  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl px-4 pb-16 pt-6 md:px-8" noValidate>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-heading text-3xl font-bold text-navy">{st("checkout", lang)}</h1>
        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <I n="shield" className="h-4 w-4" />
          {st("secure", lang)}
        </span>
      </div>
      <input name="website" value={f.website} onChange={up("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-5">
          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[26px] p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy">
              <span className="step">1</span>
              {st("your_details", lang)}
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="md:col-span-2">
                <input name="name" autoComplete="name" value={f.name} onChange={up("name")} placeholder={st("full_name", lang)} className={field} />
                {err1("name")}
              </label>
              <label>
                <div className="flex" dir="ltr">
                  <span className="flex items-center rounded-s-2xl border border-e-0 border-ice-300 bg-ice-50 px-3 text-sm font-semibold text-navy-soft">{country.phoneCode}</span>
                  <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" value={f.phone} onChange={up("phone")} placeholder={st("phone", lang)} className={`${field} !rounded-s-none`} />
                </div>
                {err1("phone")}
              </label>
              <input name="email" type="email" autoComplete="email" value={f.email} onChange={up("email")} placeholder={`${st("email", lang)} (${st("optional", lang)})`} className={field} dir="ltr" />
            </div>
            <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-semibold text-navy-soft">
              <input type="checkbox" checked={b2b} onChange={(e) => setB2b(e.target.checked)} className="h-4 w-4 accent-[var(--gold)]" />
              {st("b2b", lang)}
            </label>
            <AnimatePresence>
              {b2b && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="grid gap-3 overflow-hidden pt-3 md:grid-cols-2">
                  <input value={f.company} onChange={up("company")} placeholder={st("company", lang)} className={field} />
                  <input value={f.vatNo} onChange={up("vatNo")} placeholder={st("vat_no", lang)} className={field} dir="ltr" />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="glass rounded-[26px] p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy">
              <span className="step">2</span>
              {st("address", lang)}
              <span className="ms-auto flex items-center gap-1.5 text-xs font-semibold text-mist">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/flags/${country.flag}.svg`} alt="" className="h-3.5 w-5 rounded-[2px]" />
                {tr(country.name, lang)}
              </span>
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              <label>
                <input name="city" list="cities" value={f.city} onChange={up("city")} placeholder={st("city", lang)} className={field} />
                <datalist id="cities">
                  {country.cities.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                {err1("city")}
              </label>
              <input value={f.district} onChange={up("district")} placeholder={st("district", lang)} className={field} />
              <label className="md:col-span-2">
                <input name="address" autoComplete="street-address" value={f.address} onChange={up("address")} placeholder={st("street", lang)} className={field} />
                {err1("address")}
              </label>
              <textarea value={f.notes} onChange={up("notes")} rows={2} placeholder={`${st("notes", lang)} (${st("optional", lang)})`} className={`${field} md:col-span-2`} />
            </div>
          </motion.section>

          <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="glass rounded-[26px] p-5 md:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy">
              <span className="step">3</span>
              {st("payment", lang)}
            </h2>
            <div className="grid gap-3">
              {methods.map((m) => (
                <label key={m.k} className={`relative flex cursor-pointer items-center gap-4 rounded-2xl border-2 bg-white p-4 transition ${method === m.k ? "border-gold shadow-[0_10px_30px_-18px_rgba(125,98,56,.7)]" : "border-ice-200 hover:border-gold/40"}`}>
                  <input type="radio" name="method" className="sr-only" checked={method === m.k} onChange={() => setMethod(m.k)} />
                  <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${method === m.k ? "bg-gold text-white" : "bg-ice-100 text-gold-deep"} transition`}>
                    <I n={m.icon} className="h-6 w-6" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-bold text-navy">{m.t}</span>
                    <span className="block text-xs text-mist">{m.s}</span>
                  </span>
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${method === m.k ? "border-gold bg-gold text-white" : "border-ice-300"}`}>
                    {method === m.k && (
                      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                        <I n="check" className="h-3.5 w-3.5" />
                      </motion.span>
                    )}
                  </span>
                </label>
              ))}
            </div>
          </motion.section>
        </div>

        <aside className="glass h-fit space-y-5 rounded-[26px] p-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-navy">{st("order_summary", lang)}</h2>
          <div className="max-h-[38vh] overflow-y-auto pe-1">
            <CartLines />
          </div>
          <CouponBox subtotal={subtotal} applied={coupon} onApply={setCoupon} />
          <Summary discount={coupon?.amount ?? 0} coupon={coupon?.code} />
          <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={busy} className="btn-gold flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold disabled:opacity-60">
            {busy ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                {st("placing", lang)}
              </>
            ) : (
              <>
                <I n={method === "online" ? "card" : "check"} className="h-5 w-5" />
                {method === "online" ? st("pay_now", lang) : st("place_order", lang)}
              </>
            )}
          </motion.button>
          {fail && <p className="text-center text-sm font-semibold text-rose-600">{fail}</p>}
          <p className="text-center text-[0.7rem] text-mist">
            {st("agree", lang)} ·{" "}
            <Link href={`${base}/policies`} className="underline">
              {st("policies", lang)}
            </Link>
          </p>
        </aside>
      </div>
    </form>
  );
}
