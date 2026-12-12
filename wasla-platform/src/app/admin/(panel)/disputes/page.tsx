import Link from "next/link";
import type { Metadata } from "next";
import { Gavel } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Tabs } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { ActionButton } from "@/components/admin/client";
import { resolveDisputeAction } from "../../actions";
import { disputeStatus } from "@/lib/status";
import { dateTime, money } from "@/lib/format";

export const metadata: Metadata = { title: "النزاعات — الإدارة" };

export default async function AdminDisputes({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin("disputes");
  const { tab = "open" } = await searchParams;
  const open = tab !== "closed";
  const [openCount, closedCount, rows] = await Promise.all([
    db.dispute.count({ where: { status: "OPEN" } }),
    db.dispute.count({ where: { status: { not: "OPEN" } } }),
    db.dispute.findMany({
      where: open ? { status: "OPEN" } : { status: { not: "OPEN" } },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { request: { include: { customer: true, make: true, model: true, selectedOffer: { include: { supplier: true } } } } },
    }),
  ]);
  return (
    <>
      <PageTitle title="النزاعات" subtitle="تعارض إجابة العميل والمورد حول إتمام البيع" />
      <Tabs active={open ? "open" : "closed"} items={[{ key: "open", href: "?tab=open", label: "مفتوحة", count: openCount }, { key: "closed", href: "?tab=closed", label: "محسومة", count: closedCount }]} />
      {rows.length === 0 ? <Card><EmptyState icon={<Gavel className="size-7" />} title="لا توجد نزاعات" /></Card> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((d) => {
            const r = d.request;
            const o = r.selectedOffer;
            return (
              <Card key={d.id} className="p-5">
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <Link href={`/admin/requests/${r.code}`} className="font-extrabold hover:underline">{r.code}</Link>
                    <p className="text-xs text-navy-400">{r.make.name} {r.model.name} {r.year} • {dateTime(d.createdAt)}</p>
                  </div>
                  <StatusBadge map={disputeStatus} value={d.status} />
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-surface p-3"><p className="text-xs text-navy-400">العميل</p><p className="font-semibold">{r.customer.name ?? "عميل"}</p><p className="mt-1">أجاب: <b>{r.customerAnswer === "YES" ? "تم الشراء" : r.customerAnswer === "NO" ? "لم يتم" : "—"}</b></p></div>
                  <div className="rounded-xl bg-surface p-3"><p className="text-xs text-navy-400">المورد</p><p className="font-semibold">{o?.supplier.name ?? "—"}</p><p className="mt-1">أجاب: <b>{r.supplierAnswer === "YES" ? "تم البيع" : r.supplierAnswer === "NO" ? "لم يتم" : "—"}</b></p></div>
                </div>
                <p className="mt-3 text-sm text-navy-600">{d.reason}</p>
                {o && <p className="mt-1 text-xs text-navy-400">قيمة العرض {money(o.total)}</p>}
                {d.resolution && <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">القرار: {d.resolution} • {dateTime(d.resolvedAt)}</p>}
                {d.status === "OPEN" && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionButton variant="success" run={resolveDisputeAction.bind(null, d.id, true)} prompt="حسم: تم البيع — اكتب سبب القرار">حسم: تم البيع</ActionButton>
                    <ActionButton run={resolveDisputeAction.bind(null, d.id, false)} prompt="حسم: لم يتم البيع — اكتب سبب القرار">حسم: لم يتم البيع</ActionButton>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
