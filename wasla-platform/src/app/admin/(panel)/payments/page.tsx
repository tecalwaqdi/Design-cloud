import Link from "next/link";
import type { Metadata } from "next";
import type { PaymentPurpose, PaymentStatus, Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle, Table } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { ActionButton } from "@/components/admin/client";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";
import { refundPaymentAction } from "../../actions";
import { paymentPurposeLabel, paymentStatus } from "@/lib/status";
import { dateTime, money } from "@/lib/format";

export const metadata: Metadata = { title: "المدفوعات — الإدارة" };
const SIZE = 30;

export default async function AdminPayments({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; purpose?: string; page?: string }> }) {
  await requireAdmin("finance");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.PaymentWhereInput = {};
  if (sp.status && sp.status in paymentStatus) where.status = sp.status as PaymentStatus;
  if (sp.purpose && sp.purpose in paymentPurposeLabel) where.purpose = sp.purpose as PaymentPurpose;
  if (sp.q) where.OR = [{ reference: { contains: sp.q.trim().toUpperCase() } }, { request: { code: { contains: sp.q.trim().toUpperCase() } } }];
  const since = new Date(Date.now() - 30 * 86400_000);
  const [total, rows, fees, settlements, refunds] = await Promise.all([
    db.payment.count({ where }),
    db.payment.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, include: { request: { select: { code: true } }, customer: { select: { name: true } }, supplier: { select: { name: true, id: true } }, charges: { orderBy: { createdAt: "desc" }, take: 1 } } }),
    db.payment.aggregate({ where: { purpose: "OPENING_FEE", status: "PAID", paidAt: { gte: since } }, _sum: { amount: true } }),
    db.payment.aggregate({ where: { purpose: "COMMISSION_SETTLEMENT", status: "PAID", paidAt: { gte: since } }, _sum: { amount: true } }),
    db.payment.aggregate({ where: { status: "REFUNDED", refundedAt: { gte: since } }, _sum: { amount: true } }),
  ]);
  return (
    <>
      <PageTitle title="المدفوعات" subtitle="آخر 30 يومًا" />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi accent="navy" label="رسوم فتح العروض" value={money(fees._sum.amount)} />
        <Kpi accent="gold" label="سداد العمولات" value={money(settlements._sum.amount)} />
        <Kpi label="المستردات" value={money(refunds._sum.amount)} />
      </div>
      <FilterBar
        q={sp.q}
        placeholder="مرجع الدفع أو رقم الطلب"
        selects={[
          { name: "purpose", value: sp.purpose, all: "كل الأنواع", options: Object.entries(paymentPurposeLabel).map(([value, label]) => ({ value, label })) },
          { name: "status", value: sp.status, all: "كل الحالات", options: Object.entries(paymentStatus).map(([value, v]) => ({ value, label: v.label })) },
        ]}
      />
      <Card>
        {rows.length === 0 ? <EmptyState title="لا توجد نتائج" /> : (
          <Table head={["المرجع", "النوع", "الطرف", "الطلب", "المبلغ", "الطريقة", "التاريخ", "الحالة", ""]}>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="font-mono text-xs font-bold">{p.reference}</td>
                <td className="text-xs">{paymentPurposeLabel[p.purpose]}</td>
                <td>{p.supplier ? <Link href={`/admin/suppliers/${p.supplier.id}`} className="hover:underline">{p.supplier.name}</Link> : p.customer?.name ?? "عميل"}</td>
                <td>{p.request ? <Link href={`/admin/requests/${p.request.code}`} className="hover:underline">{p.request.code}</Link> : "—"}</td>
                <td className="font-bold">{money(p.amount)}</td>
                <td className="text-xs">{p.method ?? p.charges[0]?.method ?? "—"}{p.charges[0]?.last4 && ` •${p.charges[0].last4}`}</td>
                <td className="whitespace-nowrap text-xs">{dateTime(p.paidAt ?? p.createdAt)}</td>
                <td><StatusBadge map={paymentStatus} value={p.status} />{p.refundReason && <span className="block text-[11px] text-navy-400">{p.refundReason}</span>}{p.failureReason && p.status !== "PAID" && <span className="block text-[11px] text-navy-400">{p.failureReason}</span>}</td>
                <td>{p.status === "PAID" && p.purpose === "OPENING_FEE" && <ActionButton variant="ghost" run={refundPaymentAction.bind(null, p.id)} prompt="سبب استرداد رسوم الفتح">استرداد</ActionButton>}</td>
              </tr>
            ))}
          </Table>
        )}
        <Pager page={page} total={total} size={SIZE} params={{ q: sp.q, status: sp.status, purpose: sp.purpose }} />
      </Card>
    </>
  );
}
