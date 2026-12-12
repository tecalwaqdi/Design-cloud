import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowLeft, Banknote, ClipboardList, Percent, ShieldAlert, Store, TrendingUp } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { getSettings } from "@/server/settings";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle, UsageBar } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { DailyBars, Funnel } from "@/components/admin/charts";
import { paymentPurposeLabel, paymentStatus } from "@/lib/status";
import { money, number, timeAgo } from "@/lib/format";

export const metadata: Metadata = { title: "نظرة عامة — الإدارة" };

const dayFmt = new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "short", timeZone: "Asia/Riyadh" });
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Riyadh" }).format(d);

export default async function AdminOverview({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireAdmin("dashboard");
  const { denied } = await searchParams;
  const since = new Date(Date.now() - 30 * 86400_000);
  const since14 = new Date(Date.now() - 13 * 86400_000);
  since14.setHours(0, 0, 0, 0);
  const settings = await getSettings();

  const [reqs30, withOffers, selected, revealed, completed, fees, commissions, recent14, stuck, payments, activeSuppliers, suppliers] = await Promise.all([
    db.request.count({ where: { createdAt: { gte: since } } }),
    db.request.count({ where: { createdAt: { gte: since }, offers: { some: {} } } }),
    db.request.count({ where: { createdAt: { gte: since }, OR: [{ selectedOfferId: { not: null } }, { status: { in: ["REVEALED", "COMPLETED", "NOT_SOLD", "DISPUTED"] } }] } }),
    db.request.count({ where: { createdAt: { gte: since }, revealedAt: { not: null } } }),
    db.request.count({ where: { createdAt: { gte: since }, status: "COMPLETED" } }),
    db.payment.aggregate({ where: { purpose: "OPENING_FEE", status: "PAID", paidAt: { gte: since } }, _sum: { amount: true }, _count: true }),
    db.commission.groupBy({ by: ["status"], _sum: { amount: true }, where: { createdAt: { gte: since } } }),
    db.request.findMany({ where: { createdAt: { gte: since14 } }, select: { createdAt: true } }),
    db.request.findMany({
      where: { status: "OPEN", createdAt: { lt: new Date(Date.now() - settings.timing.noOffersCheckHours * 3600_000) }, offers: { none: {} } },
      include: { city: true, make: true, model: true },
      orderBy: { createdAt: "asc" },
      take: 6,
    }),
    db.payment.findMany({ orderBy: { createdAt: "desc" }, take: 7, include: { customer: { select: { name: true } }, supplier: { select: { name: true } } } }),
    db.supplier.count({ where: { status: "ACTIVE" } }),
    db.supplier.findMany({ where: { status: { not: "INACTIVE" } }, select: { id: true, name: true, code: true, status: true } }),
  ]);

  const credits = await Promise.all(suppliers.map(async (s) => ({ s, c: await supplierCredit(s.id, settings) })));
  const nearLimit = credits.filter((x) => x.c.usage >= settings.credit.warnPercent / 100).sort((a, b) => b.c.usage - a.c.usage).slice(0, 6);

  const buckets = new Map<string, number>();
  for (let i = 0; i < 14; i++) buckets.set(dayKey(new Date(since14.getTime() + i * 86400_000 + 12 * 3600_000)), 0);
  for (const r of recent14) {
    const k = dayKey(r.createdAt);
    if (buckets.has(k)) buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  const daily = [...buckets.entries()].map(([k, v]) => ({ label: dayFmt.format(new Date(`${k}T12:00:00+03:00`)), value: v }));

  const commSum = (st: string[]) => commissions.filter((c) => st.includes(c.status)).reduce((a, c) => a + Number(c._sum.amount ?? 0), 0);
  const conversion = reqs30 ? Math.round((revealed / reqs30) * 100) : 0;

  return (
    <>
      {denied && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          <ShieldAlert className="size-5" /> ليست لديك صلاحية للوصول إلى هذا القسم
        </div>
      )}
      <PageTitle title="نظرة عامة" subtitle="آخر 30 يومًا" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi accent="navy" label="الطلبات" value={number(reqs30)} icon={<ClipboardList className="size-5" />} hint={`تحويل إلى فتح عرض ${conversion}٪`} />
        <Kpi accent="gold" label="إيراد رسوم الفتح" value={money(fees._sum.amount)} icon={<Banknote className="size-5" />} hint={`${fees._count} عملية`} />
        <Kpi label="العمولات المستحقة" value={money(commSum(["ACCRUED", "CONFIRMED"]))} icon={<Percent className="size-5" />} hint={`مسددة: ${money(commSum(["PAID"]))}`} />
        <Kpi label="الموردون النشطون" value={number(activeSuppliers)} icon={<Store className="size-5" />} hint={`${nearLimit.length} قرب حد المديونية`} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card>
          <CardHeader title="الطلبات اليومية" subtitle="آخر 14 يومًا" action={<TrendingUp className="size-5 text-navy-300" />} />
          <div className="p-5"><DailyBars data={daily} unit="طلب" /></div>
        </Card>
        <Card>
          <CardHeader title="قمع التحويل" subtitle="آخر 30 يومًا" />
          <div className="p-5">
            <Funnel
              steps={[
                { label: "طلبات", value: reqs30 },
                { label: "وصلتها عروض", value: withOffers },
                { label: "اختير عرض", value: selected },
                { label: "دُفعت رسوم الفتح", value: revealed },
                { label: "اكتمل البيع", value: completed },
              ]}
            />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader title="طلبات بلا عروض" subtitle={`أكثر من ${settings.timing.noOffersCheckHours} ساعات`} action={<AlertTriangle className="size-5 text-gold-600" />} />
          {stuck.length === 0 ? (
            <EmptyState title="لا توجد طلبات متأخرة" />
          ) : (
            <ul className="divide-y divide-navy-50">
              {stuck.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/requests/${r.code}`} className="flex items-center justify-between px-5 py-3 text-sm hover:bg-navy-50/50">
                    <span><b>{r.code}</b> <span className="text-navy-400">• {r.make.name} {r.model.name} • {r.city.name}</span></span>
                    <span className="text-xs text-navy-400">{timeAgo(r.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="موردون قرب حد المديونية" />
          {nearLimit.length === 0 ? (
            <EmptyState title="لا يوجد" />
          ) : (
            <ul className="divide-y divide-navy-50">
              {nearLimit.map(({ s, c }) => (
                <li key={s.id}>
                  <Link href={`/admin/suppliers/${s.id}`} className="block px-5 py-3 hover:bg-navy-50/50">
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-semibold">{s.name} <span className="text-xs text-navy-400">{s.code}</span></span>
                      <span className="text-xs text-navy-500">{money(c.outstanding)}</span>
                    </div>
                    <UsageBar value={c.usage} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardHeader title="أحدث المدفوعات" action={<Link href="/admin/payments" className="flex items-center gap-1 text-xs font-semibold text-navy-500">الكل <ArrowLeft className="size-3.5" /></Link>} />
          <ul className="divide-y divide-navy-50">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <p className="font-semibold">{money(p.amount)}</p>
                  <p className="text-xs text-navy-400">{paymentPurposeLabel[p.purpose]} • {p.customer?.name ?? p.supplier?.name ?? "—"}</p>
                </div>
                <StatusBadge map={paymentStatus} value={p.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
