import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CartDrawer, MobileTabBar } from "@/components/shop/CartDrawer";
import { ShopFooter } from "@/components/shop/ShopFooter";
import { ShopHeader } from "@/components/shop/ShopHeader";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { WhatsApp } from "@/components/site/WhatsApp";
import { externalStore, loadShop } from "@/lib/shop/load";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: string; country: string }> }): Promise<Metadata> {
  const { country } = await params;
  const lang = (await params).lang as Lang;
  const d = await loadShop(lang, country);
  if (!d) return {};
  const title = `${tr(d.s.name, lang)} – ${tr(d.country.name, lang)}`;
  return {
    title: { default: title, template: `%s | ${tr(d.s.name, lang)}` },
    description: tr(d.c.seo.description, lang),
    alternates: { canonical: `/${lang}/shop/${d.country.id}`, languages: { ar: `/ar/shop/${d.country.id}`, en: `/en/shop/${d.country.id}` } },
    openGraph: { title, url: `/${lang}/shop/${d.country.id}`, siteName: d.c.identity.name, type: "website" },
  };
}

export default async function ShopLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string; country: string }> }) {
  const { country: id } = await params;
  const lang = (await params).lang as Lang;
  const d = await loadShop(lang, id);
  if (!d) notFound();
  const countries = d.s.countries
    .filter((x) => x.enabled)
    .map((x) => ({ id: x.id, flag: x.flag, name: tr(x.name, lang), currency: x.currency, href: externalStore(x) || undefined }));

  return (
    <ShopProvider lang={lang} country={d.country} products={d.products} categories={d.categories}>
      <div className="shop min-h-screen">
        <ShopHeader countries={countries} announcement={tr(d.s.announcement, lang)} name={d.c.identity.name} logoUrl={d.c.identity.logoUrl} />
        <main className="min-h-[60vh]">{children}</main>
        <ShopFooter c={d.c} lang={lang} country={d.country} categories={d.categories} base={d.base} />
      </div>
      <CartDrawer />
      <MobileTabBar />
      <div className="hidden md:block">
        <WhatsApp number={d.country.whatsapp || d.c.contact.whatsapp} label={st("whatsapp_us", lang)} />
      </div>
    </ShopProvider>
  );
}
