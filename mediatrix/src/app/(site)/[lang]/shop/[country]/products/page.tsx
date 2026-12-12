import { Suspense } from "react";
import type { Metadata } from "next";
import { Catalog } from "@/components/shop/Catalog";
import { st } from "@/lib/shop/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("all_products", (await params).lang) };
}

export default function ProductsPage() {
  return (
    <Suspense>
      <Catalog />
    </Suspense>
  );
}
