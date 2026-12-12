import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma, SupplierStatus } from "@prisma/client";
import { Plus, Star } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { getSettings } from "@/server/settings";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Table, UsageBar } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { supplierStatus } from "@/lib/status";
import { money } from "@/lib/format";
import { displayPhone, normalizeSaudiPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "الموردون — الإدارة" };
const SIZE = 25;

export default async function AdminSuppliers({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; city?: string; page?: string }> }) {
  await requireAdmin("suppliers");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.SupplierWhereInput = {};
  if (sp.status && sp.status in supplierStatus) where.status = sp.status as SupplierStatus;
  if (sp.city) where.OR = [{ cityId: sp.city }, { cities: { some: { cityId: sp.city } } }];
  if (sp.q) {
    const q = sp.q.trim();
    const phone = normalizeSaudiPhone(q);
    where.AND = [{ OR: [{ name: { contains: q, mode: "insensitive" } }, { code: { contains: q.toUpperCase() } }, ...(phone ? [{ phone }] : [])] }];
  }
  const settings = await getSettings();
  const [total, rows, cities] = await Promise.all([
    db.supplier.count({ where }),
    db.supplier.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { city: true, _count: { select: { offers: true, routings: true } } } }),
    db.city.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const credits = await Promise.all(rows.map((r) => supplierCredit(r.id, settings)));
  return (
    <>
      <PageTitle title="الموردون" subtitle={`${total} مورد`} action={<ButtonLink href="/admin/suppliers/new" variant="dark"><Plus className="size-4.5" /> إضافة مورد</ButtonLink>} />
      <FilterBar
        q={sp.q}
        placeholder="اسم المتجر، الرقم، أو الجوال"
        selects={[
          { name: "status", value: sp.status, all: "كل الحالات", options: Object.entries(supplierStatus).map(([value, v]) => ({ value, label: v.label })) },
          { name: "city", value: sp.city, all: "كل المدن", options: cities.map((c) => ({ value: c.id, label: c.name })) },
        ]}
      />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد نتائج" /> : (
          <Table head={["المورد", "الجوال", "المدينة", "طلبات / عروض", "التقييم", "المديونية", "الحالة"]}>
            {rows.map((s, i) => (
              <tr key={s.id}>
                <td><Link href={`/admin/suppliers/${s.id}`} className="font-bold text-navy-800 hover:underline">{s.name}</Link><span className="block text-xs text-navy-400">{s.code}</span></td>
                <td dir="ltr" className="text-right font-mono text-xs">{displayPhone(s.phone)}</td>
                <td>{s.city.name}</td>
                <td>{s._count.routings} / {s._count.offers}</td>
                <td>{s.ratingCount ? <span className="flex items-center gap-1"><Star className="size-3.5 fill-gold-500 text-gold-500" /> {(s.ratingSum / s.ratingCount).toFixed(1)}</span> : "—"}</td>
                <td className="w-40">
                  <p className="mb-1 text-xs">{money(credits[i].outstanding)}</p>
                  <UsageBar value={credits[i].usage} className="h-1.5" />
                </td>
                <td><StatusBadge map={supplierStatus} value={credits[i].blocked && s.status === "ACTIVE" ? "SUSPENDED" : s.status} /></td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, status: sp.status, city: sp.city }} />
      </Card>
    </>
  );
}
