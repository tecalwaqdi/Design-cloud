import type { Metadata } from "next";
import { WishlistPage } from "@/components/shop/MiscPages";
import { st } from "@/lib/shop/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("wishlist", (await params).lang), robots: { index: false } };
}
export default function Page() {
  return <WishlistPage />;
}
