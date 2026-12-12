import type { Metadata } from "next";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, CardHeader } from "@/components/ui/card";
import { Kpi, PageTitle, Table, Tabs } from "@/components/ui/stat";
import { money, number } from "@/lib/format";

export const metadata: Metadata = { title: "التقارير — الإدارة" };

function Ranked({ rows, unit }: { rows: { label: string; value: number }[]; unit: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="p-5 text-sm text-navy-400">لا توجد بيانات</p>;
  return (
    <ul className="space-y-2.5 p-5">
      {rows.map((r) => (
        <li key={r.label} title={`${r.label}: ${r.value} ${unit}`}>
          <div className="mb-1 flex justify-between text-xs"><span className="font-semibold text-navy-800">{r.label}</span><span className="text-navy-500">{number(r.value)} {unit}</span></div>
          <div className="h-2 rounded-full bg-navy-50"><div className="h-full rounded-full bg-navy-700" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("reports");
  const { range = "30" } = await searchParams;
  const days = ["7", "30", "90", "365"].includes(range) ? Number(range) : 30;
  const since = new Date(Date.now() - days * 86400_000);

  const [items, byCity, byMake, totalReq, completed, fees, commissions, suppliers, avgOffers] = await Promise.all([
    db.requestItem.groupBy({ by: ["name"], where: { request: { createdAt: { gte: since } } }, _sum: { quantity: true }, _count: true, orderBy: { _count: { name: "desc" } }, take: 10 }),
    db.request.groupBy({ by: ["cityId"], where: { createdAt: { gte: since } }, _count: true, orderBy: { _count: { cityId: "desc" } } }),
    db.request.groupBy({ by: ["makeId"], where: { createdAt: { gte: since } }, _count: true, orderBy: { _count: { makeId: "desc" } }, take: 10 }),
    db.request.count({ where: { createdAt: { gte: since } } }),
    db.request.count({ where: { createdAt: { gte: since }, status: "COMPLETED" } }),
    db.payment.aggregate({ where: { purpose: "OPENING_FEE", status: "PAID", paidAt: { gte: since } }, _sum: { amount: true } }),
    db.commission.aggregate({ where: { createdAt: { gte: since }, status: { in: ["CONFIRMED", "PAID"] } }, _sum: { amount: true, baseAmount: true } }),
    db.supplier.findMany({
      where: { status: { not: "INACTIVE" } },
      select: {
        id: true, name: true, code: true, ratingSum: true, ratingCount: true,
        _count: { select: { routings: { where: { notifiedAt: { gte: since } } }, offers: { where: { createdAt: { gte: since } } } } },
        offers: { where: { createdAt: { gte: since }, status: "WON" }, select: { total: true } },
      },
    }),
    db.offer.count({ where: { createdAt: { gte: since } } }),
  ]);
  const [cities, makes] = await Promise.all([
    db.city.findMany({ where: { id: { in: byCity.map((c) => c.cityId) } } }),
    db.make.findMany({ where: { id: { in: byMake.map((m) => m.makeId) } } }),
  ]);
  const perf = suppliers
    .map((s) => ({ ...s, response: s._count.routings ? s._count.offers / s._count.routings : 0, won: s.offers.length, gmv: s.offers.reduce((a, o) => a + Number(o.total), 0) }))
    .filter((s) => s._count.routings > 0)
    .sort((a, b) => b.gmv - a.gmv);

  return (
    <>
      <PageTitle title="التقارير" />
      <Tabs active={String(days)} items={[{ key: "7", href: "?range=7", label: "7 أيام" }, { key: "30", href: "?range=30", label: "30 يومًا" }, { key: "90", href: "?range=90", label: "90 يومًا" }, { key: "365", href: "?range=365", label: "سنة" }]} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi accent="navy" label="الطلبات" value={number(totalReq)} hint={`نسبة الإتمام ${totalReq ? Math.round((completed / totalReq) * 100) : 0}٪`} />
        <Kpi label="متوسط العروض لكل طلب" value={totalReq ? (avgOffers / totalReq).toFixed(1) : "0"} />
        <Kpi accent="gold" label="إيراد رسوم الفتح" value={money(fees._sum.amount)} />
        <Kpi label="عمولات مؤكدة" value={money(commissions._sum.amount)} hint={`من مبيعات ${money(commissions._sum.baseAmount)}`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card><CardHeader title="الأكثر طلبًا" /><Ranked rows={items.map((i) => ({ label: i.name, value: i._count }))} unit="طلب" /></Card>
        <Card><CardHeader title="حسب المدينة" /><Ranked rows={byCity.map((c) => ({ label: cities.find((x) => x.id === c.cityId)?.name ?? "—", value: c._count }))} unit="طلب" /></Card>
        <Card><CardHeader title="حسب الماركة" /><Ranked rows={byMake.map((m) => ({ label: makes.find((x) => x.id === m.makeId)?.name ?? "—", value: m._count }))} unit="طلب" /></Card>
      </div>
      <Card className="mt-6">
        <CardHeader title="أداء الموردين" />
        <Table head={["المورد", "طلبات وصلته", "عروض", "نسبة الرد", "صفقات", "قيمة الصفقات", "التقييم"]}>
          {perf.map((s) => (
            <tr key={s.id}>
              <td className="font-semibold">{s.name} <span className="text-xs text-navy-400">{s.code}</span></td>
              <td>{s._count.routings}</td>
              <td>{s._count.offers}</td>
              <td>{Math.round(s.response * 100)}٪</td>
              <td>{s.won}</td>
              <td className="font-bold">{money(s.gmv)}</td>
              <td>{s.ratingCount ? (s.ratingSum / s.ratingCount).toFixed(1) : "—"}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
