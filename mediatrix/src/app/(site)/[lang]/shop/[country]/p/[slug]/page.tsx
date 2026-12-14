import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Crumbs, ShopTitle } from "@/components/shop/Blocks";
import { ProductRail } from "@/components/shop/ProductRail";
import { ProductView } from "@/components/shop/ProductView";
import { externalStore, loadShop } from "@/lib/shop/load";
import { priceIn } from "@/lib/shop/money";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

type P = { params: Promise<{ lang: Lang; country: string; slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { lang, country, slug } = await params;
  const d = await loadShop(lang, country);
  const p = d?.products.find((x) => x.slug === decodeURIComponent(slug));
  if (!d || !p) return {};
  return {
    title: tr(p.name, lang),
    description: tr(p.short, lang),
    alternates: { canonical: `/${lang}/shop/${country}/p/${p.slug}` },
    openGraph: { title: tr(p.name, lang), description: tr(p.short, lang), images: p.images[0] ? [p.images[0]] : undefined },
  };
}

export default async function ProductPage({ params }: P) {
  const { lang, country, slug } = await params;
  const d = await loadShop(lang, country);
  if (d && externalStore(d.country)) redirect(externalStore(d.country));
  const p = d?.products.find((x) => x.slug === decodeURIComponent(slug));
  if (!d || !p) notFound();
  const cat = d.categories.find((c) => c.id === p.categoryId);
  const related = d.products.filter((x) => x.id !== p.id && x.categoryId === p.categoryId);
  const more = related.length < 4 ? [...related, ...d.products.filter((x) => x.id !== p.id && x.categoryId !== p.categoryId && x.featured)].slice(0, 8) : related;
  const x = priceIn(p, d.country.id)!;
  const base = (process.env.SITE_URL || "").replace(/\/$/, "");
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: tr(p.name, lang),
    sku: p.sku,
    brand: { "@type": "Brand", name: p.brand },
    description: tr(p.short, lang),
    image: p.images.map((i) => (i.startsWith("http") ? i : base + i)),
    offers: {
      "@type": "Offer",
      price: x.price,
      priceCurrency: d.country.currency,
      availability: x.stock === 0 ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: `${base}/${lang}/shop/${country}/p/${p.slug}`,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <Crumbs
        items={[
          { href: d.base, label: st("home", lang) },
          ...(cat ? [{ href: `${d.base}/products?cat=${cat.slug}`, label: tr(cat.name, lang) }] : []),
          { label: tr(p.name, lang) },
        ]}
      />
      <ProductView p={p} policies={{ shipping: tr(d.s.policies.shipping, lang), returns: tr(d.s.policies.returns, lang) }} />
      {more.length > 0 && (
        <section className="mt-16">
          <ShopTitle title={st("related", lang)} />
          <ProductRail ids={more.map((m) => m.id)} />
        </section>
      )}
    </div>
  );
}
