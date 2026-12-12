import Link from "next/link";
import type { Metadata } from "next";
import type { CommissionStatus, Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle, Table } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { commissionStatus } from "@/lib/status";
import { date, money } from "@/lib/format";

export const metadata: Metadata = { title: "العمولات — الإدارة" };
const SIZE = 30;

export default async function AdminCommissions({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireAdmin("finance");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.CommissionWhereInput = {};
  if (sp.status && sp.status in commissionStatus) where.status = sp.status as CommissionStatus;
  if (sp.q) where.OR = [{ supplier: { name: { contains: sp.q.trim(), mode: "insensitive" } } }, { request: { code: { contains: sp.q.trim().toUpperCase() } } }];
  const [total, rows, groups] = await Promise.all([
    db.commission.count({ where }),
    db.commission.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { supplier: { select: { id: true, name: true, code: true } }, request: { select: { code: true } }, offer: { select: { code: true } } } }),
    db.commission.groupBy({ by: ["status"], _sum: { amount: true }, _count: true }),
  ]);
  const g = (s: string) => groups.find((x) => x.status === s);
  return (
    <>
      <PageTitle title="العمولات" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="مستحقة مبدئيًا" value={money(g("ACCRUED")?._sum.amount)} hint={`${g("ACCRUED")?._count ?? 0} عمولة`} />
        <Kpi accent="navy" label="مؤكدة غير مسددة" value={money(g("CONFIRMED")?._sum.amount)} hint={`${g("CONFIRMED")?._count ?? 0} عمولة`} />
        <Kpi accent="gold" label="مسددة" value={money(g("PAID")?._sum.amount)} hint={`${g("PAID")?._count ?? 0} عمولة`} />
        <Kpi label="ملغاة" value={money(g("CANCELLED")?._sum.amount)} hint={`${g("CANCELLED")?._count ?? 0} عمولة`} />
      </div>
      <FilterBar q={sp.q} placeholder="اسم المورد أو رقم الطلب" selects={[{ name: "status", value: sp.status, all: "كل الحالات", options: Object.entries(commissionStatus).map(([value, v]) => ({ value, label: v.label })) }]} />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد نتائج" /> : (
          <Table head={["المورد", "الطلب", "العرض", "قيمة العرض", "النسبة", "العمولة", "التاريخ", "الحالة"]}>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><Link href={`/admin/suppliers/${c.supplier.id}`} className="font-semibold hover:underline">{c.supplier.name}</Link> <span className="text-xs text-navy-400">{c.supplier.code}</span></td>
                <td><Link href={`/admin/requests/${c.request.code}`} className="hover:underline">{c.request.code}</Link></td>
                <td>{c.offer.code}</td>
                <td>{money(c.baseAmount)}</td>
                <td>{c.rate ? `${c.rate.toString()}٪` : "ثابتة"}</td>
                <td className="font-bold">{money(c.amount)}</td>
                <td className="text-xs">{date(c.createdAt)}</td>
                <td><StatusBadge map={commissionStatus} value={c.status} /></td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, status: sp.status }} />
      </Card>
    </>
  );
}
