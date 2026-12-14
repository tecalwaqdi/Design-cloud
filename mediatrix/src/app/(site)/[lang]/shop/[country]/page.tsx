import Link from "next/link";
import { Bidi } from "@/lib/shop/bidi";
import { notFound, redirect } from "next/navigation";
import { DealPanel } from "@/components/shop/DealPanel";
import { CategoryRail } from "@/components/shop/CategoryRail";
import { HeroSlider } from "@/components/shop/HeroSlider";
import { I } from "@/components/shop/Icons";
import { ProductGrid, ProductRail } from "@/components/shop/ProductRail";
import { ShopTitle } from "@/components/shop/Blocks";
import { Reveal } from "@/components/site/Reveal";
import { Sparkles } from "@/components/site/Sparkles";
import { externalStore, loadShop } from "@/lib/shop/load";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

const ICON_BY_TONE = { gold: "shieldplus", ice: "drop", sky: "monitor", mint: "flask", rose: "heart" } as const;

export default async function StoreHome({ params }: { params: Promise<{ lang: Lang; country: string }> }) {
  const { lang, country } = await params;
  const d = await loadShop(lang, country);
  if (!d) notFound();
  if (externalStore(d.country)) redirect(externalStore(d.country));
  const { products, base, s } = d;
  const ids = (list: typeof products) => list.map((p) => p.id);
  const picked = products.filter((p) => p.featured);
  // two full rows of five: top up the hand-picked products with the rest of the catalogue
  const featured = [...picked, ...products.filter((p) => !p.featured)].slice(0, 10);
  const offers = products.filter((p) => p.badges.includes("offer") || (p.prices[country]?.compareAt ?? 0) > (p.prices[country]?.price ?? 0));
  const maxOff = offers.reduce((m, p) => {
    const x = p.prices[country];
    return x && x.compareAt > x.price ? Math.max(m, Math.round(100 - (x.price / x.compareAt) * 100)) : m;
  }, 0);
  const best = products.filter((p) => p.badges.includes("best"));
  const latest = [...products].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : b.sort - a.sort)).slice(0, 8);
  const cold = products.filter((p) => p.badges.includes("cold"));
  const slides = s.banners
    .filter((b) => b.enabled)
    .map((b) => ({
      id: b.id,
      title: tr(b.title, lang),
      sub: tr(b.sub, lang),
      cta: tr(b.cta, lang),
      href: /^https?:\/\//.test(b.href) ? b.href : `${base}/${b.href.replace(/^\//, "")}`,
      imageUrl: b.imageUrl,
      tone: b.tone,
      icon: ICON_BY_TONE[b.tone],
    }));

  return (
    <div className="pb-6">
      <HeroSlider
        slides={slides}
        rtl={lang === "ar"}
        stats={{ products: `+${products.length} ${st("hero_products", lang)}`, genuine: st("hero_genuine", lang), delivery: tr(d.country.deliveryDays, lang) }}
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 md:px-8">
        <ShopTitle title={st("shop_by_cat", lang)} href={`${base}/products`} more={st("view_all", lang)} />
        <CategoryRail />
      </section>

      {featured.length > 0 && (
        <section className="mx-auto mt-12 max-w-7xl px-4 md:px-8">
          <ShopTitle eyebrow="Mediatrix" title={st("featured", lang)} href={`${base}/products`} more={st("view_all", lang)} />
          <ProductGrid ids={ids(featured)} />
        </section>
      )}

      {offers.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <ShopTitle title={st("offers", lang)} href={`${base}/products?badge=offer`} more={st("view_all", lang)} />
          {offers.length <= 3 ? (
            <div className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-5">
              <div className={`col-span-2 ${["lg:col-span-5", "lg:col-span-4", "lg:col-span-3", "lg:col-span-2"][offers.length]}`}>
                <DealPanel maxOff={maxOff} href={`${base}/products?badge=offer`} wide={offers.length <= 2} />
              </div>
              <ProductGrid ids={ids(offers)} bare />
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-[300px_1fr] lg:grid-cols-[320px_1fr]">
              <DealPanel maxOff={maxOff} href={`${base}/products?badge=offer`} />
              <div className="min-w-0">
                <ProductRail ids={ids(offers)} narrow />
              </div>
            </div>
          )}
        </section>
      )}

      {cold.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <Reveal>
            <div className="cold-band relative overflow-hidden rounded-[30px] p-7 md:p-12">
              <Sparkles count={18} bubbles={8} seed={7} />
              <div className="relative grid items-center gap-6 md:grid-cols-[1fr_1.4fr]">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-xs font-bold text-sky-700">
                    <I n="snow" className="h-4 w-4 animate-[spin_9s_linear_infinite]" />
                    2–8°C
                  </p>
                  <h2 className="font-heading text-3xl font-bold text-navy md:text-4xl">{st("t_cold", lang)}</h2>
                  <p className="mt-3 max-w-md text-navy-soft"><Bidi text={tr(s.banners.find((b) => b.tone === "ice")?.sub ?? { ar: "", en: "" }, lang) || st("t_cold_s", lang)} /></p>
                  <Link href={`${base}/products?badge=cold`} className="btn-gold mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold">
                    {st("view_all", lang)}
                    <I n="arrow" className="h-4 w-4 rtl:rotate-180" />
                  </Link>
                </div>
                <ProductGrid ids={ids(cold.slice(0, 3))} className="grid-cols-2 sm:grid-cols-3" />
              </div>
            </div>
          </Reveal>
        </section>
      )}

      {best.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
          <ShopTitle title={st("best", lang)} href={`${base}/products?badge=best`} more={st("view_all", lang)} />
          <ProductRail ids={ids(best)} />
        </section>
      )}

      <section className="mx-auto mt-14 max-w-7xl px-4 md:px-8">
        <ShopTitle title={st("new_arrivals", lang)} href={`${base}/products?sort=new`} more={st("view_all", lang)} />
        <ProductRail ids={ids(latest)} />
      </section>
    </div>
  );
}
