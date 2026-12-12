import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { Inbox } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle, Tabs } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { PartArt } from "@/components/illustrations/part-art";
import { routingStatus } from "@/lib/status";
import { timeAgo, timeLeft } from "@/lib/format";

export const metadata: Metadata = { title: "الطلبات الواردة" };

const liveReq: Prisma.RequestWhereInput = { status: { in: ["OPEN", "HAS_OFFERS"] } };

export default async function SupplierRequests({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const s = await requireSupplier();
  const { tab = "new" } = await searchParams;
  const now = new Date();
  const filters: Record<string, Prisma.RequestRoutingWhereInput> = {
    new: { status: { in: ["NOTIFIED", "VIEWED"] }, tokenExpiresAt: { gt: now }, request: liveReq },
    offered: { status: "OFFERED" },
    declined: { status: "DECLINED" },
    closed: { OR: [{ status: "EXPIRED" }, { status: { in: ["NOTIFIED", "VIEWED"] }, OR: [{ tokenExpiresAt: { lte: now } }, { request: { status: { notIn: ["OPEN", "HAS_OFFERS"] } } }] }] },
  };
  const key = tab in filters ? tab : "new";
  const counts = await Promise.all(Object.values(filters).map((w) => db.requestRouting.count({ where: { supplierId: s.id, ...w } })));
  const rows = await db.requestRouting.findMany({
    where: { supplierId: s.id, ...filters[key] },
    orderBy: { notifiedAt: "desc" },
    take: 60,
    include: { request: { include: { make: true, model: true, city: true, items: { include: { part: { select: { illustration: true } } } } } } },
  });
  const labels = { new: "جديدة", offered: "قدّمت عرضًا", declined: "اعتذرت", closed: "منتهية" };
  return (
    <>
      <PageTitle title="الطلبات الواردة" />
      <Tabs active={key} items={Object.keys(filters).map((k, i) => ({ key: k, href: `?tab=${k}`, label: labels[k as keyof typeof labels], count: counts[i] }))} />
      <Card>
        {rows.length === 0 ? (
          <EmptyState icon={<Inbox className="size-7" />} title="لا توجد طلبات هنا" />
        ) : (
          <ul className="divide-y divide-navy-50">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/supplier/requests/${r.id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 hover:bg-navy-50/50">
                  <div className="flex -space-x-3 space-x-reverse">
                    {r.request.items.slice(0, 3).map((i) => (
                      <span key={i.id} className="grid size-12 place-items-center rounded-xl border-2 border-white bg-surface">
                        <PartArt name={i.part?.illustration ?? "gear"} className="size-9" />
                      </span>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-navy-900">{r.request.items.map((i) => `${i.name} ×${i.quantity}`).join("، ")}</p>
                    <p className="text-xs text-navy-400">{r.request.code} • {r.request.make.name} {r.request.model.name} {r.request.year} • {r.request.city.name} • {timeAgo(r.notifiedAt)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge map={routingStatus} value={key === "closed" ? "EXPIRED" : r.status} />
                    {key === "new" && <span className="text-[11px] text-navy-400">متبقي {timeLeft(r.tokenExpiresAt)}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
