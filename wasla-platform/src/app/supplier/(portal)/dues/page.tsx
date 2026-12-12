import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle, Table, UsageBar } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { PayDuesButton } from "@/components/supplier/portal-client";
import { commissionStatus, paymentStatus } from "@/lib/status";
import { date, dateTime, money } from "@/lib/format";
import { round2, toNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "المستحقات" };

export default async function SupplierDues() {
  const s = await requireSupplier();
  const [credit, commissions, payments] = await Promise.all([
    supplierCredit(s.id),
    db.commission.findMany({ where: { supplierId: s.id }, orderBy: { createdAt: "desc" }, take: 80, include: { request: { select: { code: true } }, offer: { select: { total: true, code: true } } } }),
    db.payment.findMany({ where: { supplierId: s.id, purpose: "COMMISSION_SETTLEMENT" }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const gross = round2(credit.accrued + credit.confirmed);
  const payable = Math.max(0, round2(gross - credit.balance));
  return (
    <>
      <PageTitle title="المستحقات" />
      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-4 sm:grid-cols-3">
          <Kpi accent="navy" label="المستحق الآن" value={money(credit.outstanding)} />
          <Kpi label="مؤكدة" value={money(credit.confirmed)} hint="بعد تأكيد البيع" />
          <Kpi label="مبدئية" value={money(credit.accrued)} hint="بانتظار التأكيد" />
          <Card className="p-5 sm:col-span-3">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-bold">استخدام حد المديونية</span>
              <span className="text-navy-500">{Math.round(Math.min(1, credit.usage) * 100)}٪</span>
            </div>
            <UsageBar value={credit.usage} />
            <div className="mt-2 flex justify-between text-xs text-navy-400">
              <span>الحد: {money(credit.limitAmount)} أو {credit.limitCount} عمولات</span>
              <span>عدد العمولات المفتوحة: {credit.count}</span>
            </div>
          </Card>
        </div>
        <Card className="flex flex-col justify-between gap-4 p-5">
          <div>
            <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-gold-100 text-gold-700"><Wallet className="size-6" /></div>
            <p className="text-sm text-navy-500">المبلغ المطلوب سداده</p>
            <p className="text-3xl font-extrabold">{money(payable)}</p>
            {credit.balance > 0 && <p className="mt-1 text-xs text-emerald-700">رصيد دائن لك: {money(credit.balance)}</p>}
          </div>
          <PayDuesButton amount={money(payable)} disabled={gross <= 0} />
        </Card>
      </div>
      <Card className="mt-6">
        <CardHeader title="العمولات" />
        {commissions.length === 0 ? (
          <EmptyState title="لا توجد عمولات" />
        ) : (
          <Table head={["الطلب", "العرض", "قيمة العرض", "العمولة", "التاريخ", "الحالة"]}>
            {commissions.map((c) => (
              <tr key={c.id}>
                <td className="font-semibold">{c.request.code}</td>
                <td>{c.offer.code}</td>
                <td>{money(c.offer.total)}</td>
                <td className="font-bold">{money(c.amount)}{c.rate ? <span className="text-xs font-normal text-navy-400"> ({toNumber(c.rate)}٪)</span> : null}</td>
                <td className="text-xs text-navy-500">{date(c.createdAt)}</td>
                <td><StatusBadge map={commissionStatus} value={c.status} /></td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {payments.length > 0 && (
        <Card className="mt-6">
          <CardHeader title="عمليات السداد" />
          <Table head={["المرجع", "المبلغ", "الطريقة", "التاريخ", "الحالة"]}>
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="font-semibold">{p.reference}</td>
                <td className="font-bold">{money(p.amount)}</td>
                <td>{p.method ?? "—"}</td>
                <td className="text-xs text-navy-500">{dateTime(p.paidAt ?? p.createdAt)}</td>
                <td><StatusBadge map={paymentStatus} value={p.status} /></td>
              </tr>
            ))}
          </Table>
        </Card>
      )}
    </>
  );
}
