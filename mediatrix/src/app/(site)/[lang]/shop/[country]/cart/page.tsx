import type { Metadata } from "next";
import { CartPage } from "@/components/shop/Checkout";
import { st } from "@/lib/shop/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("cart", (await params).lang), robots: { index: false } };
}
export default function Page() {
  return <CartPage />;
}
