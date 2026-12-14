import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Checkout } from "@/components/shop/Checkout";
import { countryGateways } from "@/lib/shop/data";
import { loadShop } from "@/lib/shop/load";
import { st } from "@/lib/shop/i18n";
import { tr } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("checkout", (await params).lang), robots: { index: false } };
}
export default async function Page({ params, searchParams }: { params: Promise<{ lang: Lang; country: string }>; searchParams: Promise<{ coupon?: string }> }) {
  const { lang, country } = await params;
  const d = await loadShop(lang, country);
  if (!d) notFound();
  const gateways = countryGateways(d.s, d.country).map((id) => ({ id, label: tr(d.s.gateways[id].label, lang) }));
  return <Checkout gateways={gateways} initialCoupon={(await searchParams).coupon} />;
}
