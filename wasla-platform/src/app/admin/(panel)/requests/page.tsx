import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma, RequestStatus } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Table } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { requestStatus } from "@/lib/status";
import { dateTime } from "@/lib/format";
import { normalizeSaudiPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "الطلبات — الإدارة" };
const SIZE = 25;

export default async function AdminRequests({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; city?: string; page?: string }> }) {
  await requireAdmin("requests");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.RequestWhereInput = {};
  if (sp.status && sp.status in requestStatus) where.status = sp.status as RequestStatus;
  if (sp.city) where.cityId = sp.city;
  if (sp.q) {
    const q = sp.q.trim();
    const phone = normalizeSaudiPhone(q);
    where.OR = [{ code: { contains: q.toUpperCase() } }, { items: { some: { name: { contains: q, mode: "insensitive" } } } }, ...(phone ? [{ customer: { phone } }] : [])];
  }
  const [total, rows, cities] = await Promise.all([
    db.request.count({ where }),
    db.request.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * SIZE,
      take: SIZE,
      include: { city: true, make: true, model: true, customer: { select: { name: true } }, items: { select: { name: true } }, _count: { select: { offers: true, routings: true } } },
    }),
    db.city.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="الطلبات" subtitle={`${total} طلب`} />
      <FilterBar
        q={sp.q}
        placeholder="رقم الطلب، اسم القطعة، أو جوال العميل"
        selects={[
          { name: "status", value: sp.status, all: "كل الحالات", options: Object.entries(requestStatus).map(([value, v]) => ({ value, label: v.label })) },
          { name: "city", value: sp.city, all: "كل المدن", options: cities.map((c) => ({ value: c.id, label: c.name })) },
        ]}
      />
      <Card>
        {rows.length === 0 ? (
          <EmptyState title="لا توجد نتائج" />
        ) : (
          <Table head={["الطلب", "القطع", "السيارة", "المدينة", "العميل", "موردون / عروض", "التاريخ", "الحالة"]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/requests/${r.code}`} className="font-bold text-navy-700 hover:underline">{r.code}</Link></td>
                <td className="max-w-56 truncate">{r.items.map((i) => i.name).join("، ")}</td>
                <td className="whitespace-nowrap">{r.make.name} {r.model.name} {r.year}</td>
                <td>{r.city.name}</td>
                <td>{r.customer.name ?? "—"}</td>
                <td>{r._count.routings} / <b>{r._count.offers}</b></td>
                <td className="whitespace-nowrap text-xs text-navy-500">{dateTime(r.createdAt)}</td>
                <td><StatusBadge map={requestStatus} value={r.status} /></td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, status: sp.status, city: sp.city }} />
      </Card>
    </>
  );
}
