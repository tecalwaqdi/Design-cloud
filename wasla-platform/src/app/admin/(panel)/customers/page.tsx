import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin, can } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Table } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { ActionButton, RevealPhone } from "@/components/admin/client";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { revealCustomerPhone, toggleCustomerBlock } from "../../actions";
import { date, maskPhone } from "@/lib/format";
import { normalizeSaudiPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "العملاء — الإدارة" };
const SIZE = 30;

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const admin = await requireAdmin("customers");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.CustomerWhereInput = {};
  if (sp.q) {
    const phone = normalizeSaudiPhone(sp.q);
    where.OR = [{ name: { contains: sp.q.trim(), mode: "insensitive" } }, ...(phone ? [{ phone }] : [])];
  }
  const [total, rows] = await Promise.all([
    db.customer.count({ where }),
    db.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * SIZE,
      take: SIZE,
      include: { city: true, _count: { select: { requests: true } }, payments: { where: { status: "PAID" }, select: { amount: true } } },
    }),
  ]);
  const reveal = can(admin.role, "revealPhone");
  return (
    <>
      <PageTitle title="العملاء" subtitle={`${total} عميل`} />
      <FilterBar q={sp.q} placeholder="الاسم أو رقم الجوال الكامل" />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد نتائج" /> : (
          <Table head={["العميل", "الجوال", "المدينة", "الطلبات", "مدفوعات", "التسجيل", "آخر دخول", ""]}>
            {rows.map((c) => (
              <tr key={c.id}>
                <td className="font-semibold">{c.name ?? "—"} {c.blocked && <Badge tone="red">محظور</Badge>}</td>
                <td>{reveal ? <RevealPhone masked={maskPhone(c.phone)} reveal={revealCustomerPhone.bind(null, c.id)} /> : <span dir="ltr">{maskPhone(c.phone)}</span>}</td>
                <td>{c.city?.name ?? "—"}</td>
                <td>{c._count.requests}</td>
                <td>{c.payments.length}</td>
                <td className="text-xs">{date(c.createdAt)}</td>
                <td className="text-xs">{date(c.lastLoginAt)}</td>
                <td><ActionButton variant={c.blocked ? "outline" : "ghost"} run={toggleCustomerBlock.bind(null, c.id)} confirm={c.blocked ? "رفع الحظر عن العميل؟" : "حظر العميل من استخدام المنصة؟"}>{c.blocked ? "رفع الحظر" : "حظر"}</ActionButton></td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q }} />
      </Card>
    </>
  );
}
