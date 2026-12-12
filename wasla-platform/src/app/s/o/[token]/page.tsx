import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkIcon } from "lucide-react";
import { offerFormData } from "@/server/supplier-view";
import { markViewed } from "@/server/offers";
import { OfferForm } from "@/components/supplier/offer-form";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = { title: "تقديم عرض سعر", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SupplierTokenOfferPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{16,128}$/.test(token)) notFound();
  const data = await offerFormData({ token });
  if (!data) notFound();
  if (data.props.open) await markViewed(data.routing.id);
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#dde6f5,transparent_60%)] px-4 py-8">
      <div className="mx-auto mb-6 flex max-w-md items-center justify-between">
        <Logo />
        <span className="text-xs font-semibold text-navy-400">{data.supplier.name}</span>
      </div>
      <OfferForm refKey={{ token }} {...data.props} />
      <p className="mx-auto mt-6 flex max-w-md items-center justify-center gap-1.5 text-center text-xs text-navy-400">
        <LinkIcon className="size-3.5" /> رابط خاص بمتجرك —
        <Link href="/supplier" className="font-semibold text-navy-600 underline">بوابة المورد</Link>
      </p>
    </div>
  );
}
