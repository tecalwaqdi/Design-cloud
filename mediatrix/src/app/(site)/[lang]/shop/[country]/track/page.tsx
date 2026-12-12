import type { Metadata } from "next";
import { TrackForm } from "@/components/shop/MiscPages";
import { st } from "@/lib/shop/i18n";
import type { Lang } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }): Promise<Metadata> {
  return { title: st("track", (await params).lang) };
}
export default function Page() {
  return <TrackForm />;
}
