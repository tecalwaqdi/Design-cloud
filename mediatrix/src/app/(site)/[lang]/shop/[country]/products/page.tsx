import { Suspense } from "react";
import type { Metadata } from "next";
import { Catalog } from "@/components/shop/Catalog";
import { st } from "@/lib/shop/i18n";
import type { Lang } from "@/lib/types";
import { redirect } from "next/navigation";
import { externalStore, loadShop } from "@/lib/shop/load";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("all_products", (await params).lang) };
}

export default async function ProductsPage({ params }: { params: Promise<{ lang: Lang; country: string }> }) {
  const { lang, country } = await params;
  const d = await loadShop(lang, country);
  if (d && externalStore(d.country)) redirect(externalStore(d.country));
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  );
}
