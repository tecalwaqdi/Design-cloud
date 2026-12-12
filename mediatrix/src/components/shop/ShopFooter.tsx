import Link from "next/link";
import { Bidi } from "@/lib/shop/bidi";
import { Logo } from "../art/Logo";
import { Social } from "../site/Icons";
import { I } from "./Icons";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Category, ShopCountry } from "@/lib/shop/types";
import type { Content, Lang } from "@/lib/types";

export function TrustRow({ lang, country }: { lang: Lang; country: ShopCountry }) {
  const items = [
    { n: "shield", t: st("t_genuine", lang), s: st("t_genuine_s", lang) },
    { n: "truck", t: st("t_fast", lang), s: tr(country.deliveryDays, lang) },
    { n: "snow", t: st("t_cold", lang), s: st("t_cold_s", lang) },
    { n: "chat", t: st("t_support", lang), s: st("t_support_s", lang) },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((x) => (
        <div key={x.n} className="flex flex-col items-start gap-2 rounded-2xl bg-white/75 p-3.5 ring-1 ring-white sm:flex-row sm:items-center sm:gap-3 md:p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-white to-gold-pale text-gold-deep ring-1 ring-gold/25">
            <I n={x.n} className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-navy">{x.t}</span>
            <span className="block text-[0.7rem] leading-5 text-mist"><Bidi text={x.s} /></span>
          </span>
        </div>
      ))}
    </div>
  );
}

export function ShopFooter({ c, lang, country, categories, base }: { c: Content; lang: Lang; country: ShopCountry; categories: Category[]; base: string }) {
  const socials = Object.entries(c.contact.social).filter(([, v]) => v);
  return (
    <footer className="relative mt-16 border-t border-white/80 bg-gradient-to-b from-transparent to-ice-200/80 pb-28 pt-12 md:pb-10">
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <TrustRow lang={lang} country={country} />
        <div className="mt-10 grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Logo animated={false} size="sm" name={c.identity.name} logoUrl={c.identity.logoUrl} />
            <p className="text-sm text-mist">{tr(c.identity.tagline, lang)}</p>
            <p className="flex items-center gap-2 text-xs font-semibold text-navy-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${country.flag}.svg`} alt="" className="h-3.5 w-5 rounded-[2px]" />
              {tr(country.name, lang)} · {country.currency}
            </p>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy">{st("categories", lang)}</p>
            <ul className="space-y-2 text-sm text-mist">
              {categories.slice(0, 6).map((x) => (
                <li key={x.id}>
                  <Link href={`${base}/products?cat=${x.slug}`} className="hover:text-gold-deep">
                    {tr(x.name, lang)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy">{st("store", lang)}</p>
            <ul className="space-y-2 text-sm text-mist">
              <li><Link href={`${base}/track`} className="hover:text-gold-deep">{st("track", lang)}</Link></li>
              <li><Link href={`${base}/wishlist`} className="hover:text-gold-deep">{st("wishlist", lang)}</Link></li>
              <li><Link href={`${base}/policies`} className="hover:text-gold-deep">{st("shipping_returns", lang)}</Link></li>
              <li><Link href={`/${lang}/shop`} className="hover:text-gold-deep">{st("change_country", lang)}</Link></li>
              <li><Link href={`/${lang}`} className="hover:text-gold-deep">{st("back_portal", lang)}</Link></li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-bold text-navy">{st("t_support", lang)}</p>
            <ul className="space-y-2 text-sm text-mist">
              <li>
                <Link href={`/${lang}#contact`} className="hover:text-gold-deep">{st("contact_us", lang)}</Link>
              </li>
              {c.contact.email && <li className="rtl:text-right"><a href={`mailto:${c.contact.email}`} dir="ltr" className="hover:text-gold-deep">{c.contact.email}</a></li>}
              {(country.whatsapp || c.contact.whatsapp) && (
                <li className="rtl:text-right">
                  <a href={`https://wa.me/${(country.whatsapp || c.contact.whatsapp).replace(/\D/g, "")}`} target="_blank" rel="noopener" className="hover:text-gold-deep">
                    WhatsApp
                  </a>
                </li>
              )}
            </ul>
            {socials.length > 0 && (
              <div className="mt-4 flex gap-2">
                {socials.map(([k, v]) => (
                  <a key={k} href={v} target="_blank" rel="noopener" aria-label={k} className="flex h-9 w-9 items-center justify-center rounded-full text-gold-deep ring-1 ring-gold/30 transition hover:bg-gold hover:text-white">
                    <Social name={k} className="h-4 w-4" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="gold-hairline mt-10" />
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-mist">
          <span>
            © {new Date().getFullYear()} {c.identity.name}
          </span>
          <span className="flex items-center gap-2" dir="ltr">
            {["VISA", "Mastercard", "mada", "Apple Pay"].map((x) => (
              <span key={x} className="rounded-md bg-white px-2 py-1 text-[0.62rem] font-bold text-navy-soft ring-1 ring-ice-200">
                {x}
              </span>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}
