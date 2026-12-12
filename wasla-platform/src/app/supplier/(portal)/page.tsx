import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Handshake, Inbox, Send, Star, Trophy } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Kpi, PageTitle, UsageBar } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { PartArt } from "@/components/illustrations/part-art";
import { routingStatus } from "@/lib/status";
import { money, number, timeAgo, timeLeft } from "@/lib/format";

export const metadata: Metadata = { title: "بوابة المورد" };

export default async function SupplierHome() {
  const s = await requireSupplier();
  const since = new Date(Date.now() - 30 * 86400_000);
  const [credit, open, offers30, won30, recent] = await Promise.all([
    supplierCredit(s.id),
    db.requestRouting.count({ where: { supplierId: s.id, status: { in: ["NOTIFIED", "VIEWED"] }, tokenExpiresAt: { gt: new Date() }, request: { status: { in: ["OPEN", "HAS_OFFERS"] } } } }),
    db.offer.count({ where: { supplierId: s.id, createdAt: { gte: since } } }),
    db.offer.findMany({ where: { supplierId: s.id, status: "WON", createdAt: { gte: since } }, select: { total: true } }),
    db.requestRouting.findMany({
      where: { supplierId: s.id },
      orderBy: { notifiedAt: "desc" },
      take: 6,
      include: { request: { include: { make: true, model: true, items: { include: { part: { select: { illustration: true } } } } } } },
    }),
  ]);
  const wonValue = won30.reduce((a, o) => a + Number(o.total), 0);
  const winRate = offers30 ? Math.round((won30.length / offers30) * 100) : 0;
  const rating = s.ratingCount ? (s.ratingSum / s.ratingCount).toFixed(1) : "—";
  return (
    <>
      <PageTitle title={`أهلًا، ${s.name}`} subtitle="آخر 30 يومًا" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi accent="navy" label="طلبات بانتظار عرضك" value={number(open)} icon={<Inbox className="size-5" />} />
        <Kpi label="عروض مقدّمة" value={number(offers30)} icon={<Send className="size-5" />} hint={`نسبة الفوز ${winRate}٪`} />
        <Kpi label="صفقات فائزة" value={number(won30.length)} icon={<Trophy className="size-5" />} hint={money(wonValue)} />
        <Kpi accent="gold" label="التقييم" value={rating} icon={<Star className="size-5" />} hint={`${s.ratingCount} تقييم`} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title="أحدث الطلبات" action={<Link href="/supplier/requests" className="flex items-center gap-1 text-sm font-semibold text-navy-500 hover:text-navy-900">الكل <ArrowLeft className="size-4" /></Link>} />
          {recent.length === 0 ? (
            <EmptyState icon={<Inbox className="size-7" />} title="لا توجد طلبات بعد" />
          ) : (
            <ul className="divide-y divide-navy-50">
              {recent.map((r) => {
                const live = ["NOTIFIED", "VIEWED"].includes(r.status) && r.tokenExpiresAt > new Date() && ["OPEN", "HAS_OFFERS"].includes(r.request.status);
                return (
                  <li key={r.id}>
                    <Link href={`/supplier/requests/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-navy-50/50">
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface">
                        <PartArt name={r.request.items[0]?.part?.illustration ?? "gear"} className="size-10" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-navy-900">{r.request.items.map((i) => i.name).join("، ")}</p>
                        <p className="text-xs text-navy-400">{r.request.code} • {r.request.make.name} {r.request.model.name} {r.request.year} • {timeAgo(r.notifiedAt)}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <StatusBadge map={routingStatus} value={!live && ["NOTIFIED", "VIEWED"].includes(r.status) ? "EXPIRED" : r.status} />
                        {live && <span className="text-[11px] text-navy-400">متبقي {timeLeft(r.tokenExpiresAt)}</span>}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        <Card className="p-5">
          <p className="text-sm font-bold text-navy-900">المستحقات</p>
          <p className="mt-3 text-3xl font-extrabold">{money(credit.outstanding)}</p>
          <p className="mb-3 text-xs text-navy-400">من حد {money(credit.limitAmount)} • {credit.count}/{credit.limitCount} عمولات</p>
          <UsageBar value={credit.usage} />
          <Link href="/supplier/dues" className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-navy-950 py-2.5 text-sm font-bold text-white hover:bg-navy-800">
            <Handshake className="size-4" /> التفاصيل والسداد
          </Link>
        </Card>
      </div>
    </>
  );
}
