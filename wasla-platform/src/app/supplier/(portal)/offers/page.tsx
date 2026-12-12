import Link from "next/link";
import type { Metadata } from "next";
import { Send } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Table } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { offerStatus } from "@/lib/status";
import { dateTime, money } from "@/lib/format";

export const metadata: Metadata = { title: "عروضي" };

export default async function SupplierOffers() {
  const s = await requireSupplier();
  const offers = await db.offer.findMany({
    where: { supplierId: s.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { request: { include: { make: true, model: true, routings: { where: { supplierId: s.id }, select: { id: true } } } }, items: true },
  });
  return (
    <>
      <PageTitle title="عروضي" subtitle={`${offers.length} عرض`} />
      <Card>
        {offers.length === 0 ? (
          <EmptyState icon={<Send className="size-7" />} title="لم تقدّم عروضًا بعد" />
        ) : (
          <Table head={["العرض", "الطلب", "السيارة", "الأصناف", "الإجمالي", "صالح حتى", "الحالة"]}>
            {offers.map((o) => (
              <tr key={o.id}>
                <td className="font-bold">
                  {o.request.routings[0] ? <Link href={`/supplier/requests/${o.request.routings[0].id}`} className="text-navy-700 underline-offset-2 hover:underline">{o.code}</Link> : o.code}
                </td>
                <td>{o.request.code}</td>
                <td>{o.request.make.name} {o.request.model.name} {o.request.year}</td>
                <td>{o.items.filter((i) => i.available).length}/{o.items.length}</td>
                <td className="font-bold">{money(o.total)}</td>
                <td className="text-xs text-navy-500">{dateTime(o.validUntil)}</td>
                <td><StatusBadge map={offerStatus} value={o.status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
