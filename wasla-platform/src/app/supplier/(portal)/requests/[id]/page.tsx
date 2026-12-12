import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { requireSupplier } from "@/server/auth";
import { offerFormData } from "@/server/supplier-view";
import { markViewed } from "@/server/offers";
import { OfferForm } from "@/components/supplier/offer-form";
import { StatusBadge } from "@/components/ui/badge";
import { offerStatus } from "@/lib/status";

export const metadata: Metadata = { title: "تفاصيل الطلب" };

export default async function SupplierRequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireSupplier();
  const { id } = await params;
  const data = await offerFormData({ id, supplierId: s.id });
  if (!data) notFound();
  if (data.props.open) await markViewed(data.routing.id);
  return (
    <>
      <div className="mb-5 flex items-center justify-between">
        <Link href="/supplier/requests" className="flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900">
          <ArrowRight className="size-4" /> الطلبات
        </Link>
        {data.offer && <StatusBadge map={offerStatus} value={data.offer.status} />}
      </div>
      <OfferForm refKey={{ routingId: data.routing.id }} {...data.props} />
    </>
  );
}
