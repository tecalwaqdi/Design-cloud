import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { I } from "@/components/shop/Icons";
import { ClearCart, PrintBtn, SuccessMark } from "@/components/shop/OrderBits";
import { ProductImage } from "@/components/shop/ProductArt";
import { getOrder, onlineReady } from "@/lib/shop/data";
import { loadShop } from "@/lib/shop/load";
import { money } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { OrderStatus } from "@/lib/shop/types";
import type { Lang } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false } };

const FLOW: OrderStatus[] = ["new", "confirmed", "processing", "shipped", "delivered"];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ lang: Lang; country: string; id: string }>; searchParams: Promise<{ pay?: string }> }) {
  const { lang, country, id } = await params;
  const [d, o] = await Promise.all([loadShop(lang, country), getOrder(id)]);
  if (!d || !o || o.country !== d.country.id) notFound();
  const pay = (await searchParams).pay;
  const fmt = (n: number) => money(n, d.country, lang);
  const failed = o.method === "online" && o.payStatus !== "paid";
  const step = FLOW.indexOf(o.status);
  const stopped = o.status === "cancelled" || o.status === "returned";
  const wa = (d.country.whatsapp || d.c.contact.whatsapp).replace(/\D/g, "");
  const bank = d.country.bank;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-8 md:px-8">
      <ClearCart />
      <div className="text-center">
        <SuccessMark ok={!failed} />
        <h1 className="font-heading mt-5 text-3xl font-bold text-navy">{failed ? st("pay_failed", lang) : st("thanks", lang)}</h1>
        <p className="mt-2 text-mist">{failed ? "" : st("thanks_sub", lang)}</p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm ring-1 ring-gold/30">
          {st("order_number", lang)}: <b className="font-sans text-gold-deep" dir="ltr">{o.number}</b>
        </p>
        {failed && onlineReady(d.s, d.country) && (
          <div className="mt-5">
            <a href={`/api/shop/pay/start?order=${o.id}`} className="btn-gold inline-flex items-center gap-2 rounded-full px-7 py-3 font-bold">
              <I n="card" className="h-5 w-5" />
              {st("pay_retry", lang)}
            </a>
            {pay === "error" && <p className="mt-2 text-xs text-rose-600">{st("order_error", lang)}</p>}
          </div>
        )}
      </div>

      {/* status timeline */}
      <section className="glass mt-8 rounded-[26px] p-5 md:p-6">
        <h2 className="mb-5 font-bold text-navy">{st("status", lang)}</h2>
        {stopped ? (
          <p className="rounded-2xl bg-rose-50 p-4 text-center font-bold text-rose-700">{st(`st_${o.status}`, lang)}</p>
        ) : (
          <ol className="relative grid grid-cols-5 gap-1">
            <span className="absolute inset-x-[10%] top-4 h-0.5 bg-ice-200" />
            <span className="absolute start-[10%] top-4 h-0.5 bg-gold transition-all" style={{ width: `${(Math.max(0, step) / 4) * 80}%` }} />
            {FLOW.map((s, i) => (
              <li key={s} className="relative flex flex-col items-center gap-2 text-center">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${i <= step ? "btn-gold" : "bg-white text-mist ring-1 ring-ice-300"}`}>
                  {i < step ? <I n="check" className="h-4 w-4" /> : i + 1}
                </span>
                <span className={`text-[0.68rem] font-semibold leading-tight ${i <= step ? "text-navy" : "text-mist"}`}>{st(`st_${s}`, lang)}</span>
              </li>
            ))}
          </ol>
        )}
        {o.tracking.number && (
          <p className="mt-5 rounded-2xl bg-white p-3 text-sm text-navy-soft ring-1 ring-ice-200">
            <I n="truck" className="me-2 inline h-4 w-4 text-gold-deep" />
            {o.tracking.carrier} · {st("tracking_no", lang)}:{" "}
            {o.tracking.url ? (
              <a href={o.tracking.url} target="_blank" rel="noopener" className="font-sans font-bold text-gold-deep underline">
                {o.tracking.number}
              </a>
            ) : (
              <b className="font-sans">{o.tracking.number}</b>
            )}
          </p>
        )}
      </section>

      {o.method === "bank" && o.payStatus !== "paid" && (bank.iban || bank.name) && (
        <section className="panel-gold mt-5 rounded-[26px] p-5 md:p-6">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <I n="bank" className="h-5 w-5 text-gold-deep" />
            {st("bank_details", lang)}
          </h2>
          <dl className="space-y-1.5 text-sm">
            {bank.name && <div className="flex justify-between gap-3"><dt className="text-mist">Bank</dt><dd className="font-semibold">{bank.name}</dd></div>}
            {bank.holder && <div className="flex justify-between gap-3"><dt className="text-mist">Name</dt><dd className="font-semibold">{bank.holder}</dd></div>}
            {bank.iban && <div className="flex justify-between gap-3"><dt className="text-mist">IBAN</dt><dd className="font-sans font-bold tracking-wider" dir="ltr">{bank.iban}</dd></div>}
            <div className="flex justify-between gap-3"><dt className="text-mist">{st("total", lang)}</dt><dd className="font-bold">{fmt(o.total)}</dd></div>
          </dl>
          <p className="mt-3 text-xs text-navy-soft">{st("bank_after", lang)}</p>
        </section>
      )}

      <section className="glass mt-5 rounded-[26px] p-5 md:p-6">
        <h2 className="mb-4 font-bold text-navy">{st("order_summary", lang)}</h2>
        <ul className="space-y-3">
          {o.items.map((it) => (
            <li key={it.productId} className="flex items-center gap-3">
              <ProductImage images={it.image ? [it.image] : []} icon={it.icon} seed={it.productId} size="sm" alt="" className="h-14 w-14 shrink-0 rounded-xl" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-navy">{tr(it.name, lang)}</span>
                <span className="block text-xs text-mist">
                  {it.qty} × {fmt(it.price)}
                </span>
              </span>
              <span className="font-bold text-navy">{fmt(it.price * it.qty)}</span>
            </li>
          ))}
        </ul>
        <div className="gold-hairline my-4" />
        <dl className="space-y-2 text-sm text-navy-soft">
          <div className="flex justify-between"><dt>{st("subtotal", lang)}</dt><dd>{fmt(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>{st("discount", lang)} ({o.coupon})</dt><dd>- {fmt(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>{o.ship ? tr(o.ship.name, lang) : st("shipping", lang)}</dt><dd>{o.shipping ? fmt(o.shipping) : st("free", lang)}</dd></div>
          <div className="flex justify-between text-lg font-extrabold text-navy"><dt>{st("total", lang)}</dt><dd>{fmt(o.total)}</dd></div>
          {o.vat > 0 && <p className="text-xs text-mist">{st("vat_note", lang, { v: d.country.vat })} {fmt(o.vat)}</p>}
        </dl>
        <div className="mt-4 rounded-2xl bg-white p-3 text-xs leading-6 text-navy-soft ring-1 ring-ice-200">
          <p className="font-bold text-navy">{o.customer.name}</p>
          <p dir="ltr" className="rtl:text-right">{o.customer.phone}</p>
          {o.ship?.pickup ? (
            <p>{tr(d.country.shipping.methods.find((m) => m.id === o.ship?.method)?.address ?? o.ship.name, lang)}</p>
          ) : (
            <p>
              {o.customer.city}
              {o.customer.district ? ` · ${o.customer.district}` : ""} · {o.customer.address}
              {o.ship?.zoneName && tr(o.ship.zoneName, lang) ? ` · ${tr(o.ship.zoneName, lang)}` : ""}
            </p>
          )}
          <p className="mt-1 font-semibold text-gold-deep">
            {st("payment", lang)}: {o.method === "online" ? tr(d.s.gateways[o.gateway ?? "tap"]?.label ?? { ar: "دفع إلكتروني", en: "Online payment" }, lang) : st(o.method, lang)}
            {o.payStatus === "paid" ? ` · ${st("paid", lang)} ✓` : ""}
          </p>
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <PrintBtn label={st("print", lang)} />
        {wa && (
          <a href={`https://wa.me/${wa}?text=${encodeURIComponent(`${st("order_number", lang)}: ${o.number}`)}`} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white">
            <I n="chat" className="h-4 w-4" />
            {st("whatsapp_us", lang)}
          </a>
        )}
        <Link href={d.base} className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold text-gold-deep">
          {st("continue_shopping", lang)}
        </Link>
      </div>
    </div>
  );
}
