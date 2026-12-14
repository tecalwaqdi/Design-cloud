import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Logo, Logomark } from "@/components/art/Logo";
import { CountryPicker } from "@/components/shop/CountryPicker";
import { LangSwitch } from "@/components/site/LangSwitch";
import { Sparkles } from "@/components/site/Sparkles";
import { getSettings } from "@/lib/shop/data";
import { st } from "@/lib/shop/i18n";
import { getContent } from "@/lib/store";
import { externalStore } from "@/lib/shop/load";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  const { lang } = await params;
  const s = await getSettings();
  return { title: `${tr(s.name, lang)} – ${st("choose_country", lang)}`, alternates: { canonical: `/${lang}/shop`, languages: { ar: "/ar/shop", en: "/en/shop" } } };
}

async function geo() {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const cc = (getCloudflareContext().cf as { country?: string } | undefined)?.country;
    if (cc) return cc.toUpperCase();
  } catch {}
  return (await headers()).get("cf-ipcountry")?.toUpperCase();
}

export default async function ShopEntry({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const [s, c, cc] = await Promise.all([getSettings(), getContent(), geo()]);
  const countries = s.countries
    .filter((x) => x.enabled)
    .map((x) => ({ id: x.id, flag: x.flag, name: tr(x.name, lang), currency: x.currency, delivery: tr(x.deliveryDays, lang), href: externalStore(x) || undefined }));
  const suggested = countries.find((x) => x.flag === cc)?.id;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Sparkles count={24} bubbles={12} seed={5} />
      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link href={`/${lang}`}>
          <Logo size="sm" name={c.identity.name} logoUrl={c.identity.logoUrl} animated={false} />
        </Link>
        <LangSwitch lang={lang} href={`/${lang === "ar" ? "en" : "ar"}/shop`} />
      </header>
      <main className="relative mx-auto max-w-6xl px-5 pb-20 pt-6 md:px-8 md:pt-12">
        <div className="mb-10 text-center">
          <Logomark className="mx-auto h-12 w-28" id="lm-pick" />
          <p className="mt-3 text-[0.7rem] font-bold uppercase tracking-[0.35em] text-gold rtl:tracking-normal">{tr(s.name, lang)}</p>
          <h1 className="font-heading mt-2 text-4xl font-bold text-navy md:text-5xl">{st("choose_country", lang)}</h1>
          <p className="mx-auto mt-3 max-w-lg text-mist">{st("choose_country_sub", lang)}</p>
        </div>
        {s.enabled && countries.length ? (
          <CountryPicker countries={countries} lang={lang} suggested={suggested} labels={{ enter: st("enter_store", lang), suggested: st("suggested", lang) }} />
        ) : (
          <p className="glass rounded-3xl p-10 text-center text-mist">{st("closed", lang)}</p>
        )}
        <p className="mt-10 text-center">
          <Link href={`/${lang}`} className="text-sm font-semibold text-gold-deep hover:underline">
            {st("back_portal", lang)}
          </Link>
        </p>
      </main>
    </div>
  );
}
