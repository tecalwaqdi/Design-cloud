import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadShop } from "@/lib/shop/load";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("policies", (await params).lang) };
}
export default async function Page({ params }: { params: Promise<{ lang: Lang; country: string }> }) {
  const { lang, country } = await params;
  const d = await loadShop(lang, country);
  if (!d) notFound();
  const blocks = [
    { t: st("shipping", lang), b: tr(d.s.policies.shipping, lang) },
    { t: st("returns", lang), b: tr(d.s.policies.returns, lang) },
    { t: st("terms", lang), b: tr(d.s.policies.terms, lang) },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-10 pt-6 md:px-8">
      <h1 className="font-heading text-3xl font-bold text-navy">{st("policies", lang)}</h1>
      {blocks.map((x) => (
        <section key={x.t} id={x.t} className="glass rounded-[24px] p-6">
          <h2 className="mb-2 text-lg font-bold text-navy">{x.t}</h2>
          <p className="whitespace-pre-line leading-8 text-navy-soft">{x.b}</p>
        </section>
      ))}
    </div>
  );
}
