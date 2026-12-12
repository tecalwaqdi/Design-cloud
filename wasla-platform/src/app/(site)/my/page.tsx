import Link from "next/link";
import type { Metadata } from "next";
import { ClipboardList, LogOut, Plus } from "lucide-react";
import { db } from "@/server/db";
import { requireCustomer } from "@/server/auth";
import { logoutCustomer } from "../actions";
import { PartArt } from "@/components/illustrations/part-art";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/card";
import { ButtonLink, Button } from "@/components/ui/button";
import { requestStatus } from "@/lib/status";
import { date } from "@/lib/format";
import { displayPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "طلباتي" };
export const dynamic = "force-dynamic";

export default async function MyRequestsPage() {
  const customer = await requireCustomer("/my");
  const requests = await db.request.findMany({
    where: { customerId: customer.id },
    orderBy: { createdAt: "desc" },
    include: {
      make: true,
      model: true,
      city: true,
      items: { include: { part: { select: { illustration: true } } } },
      _count: { select: { offers: { where: { status: { in: ["SUBMITTED", "SELECTED", "WON"] } } } } },
    },
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold text-navy-950">طلباتي</h1>
          <p className="mt-1 text-sm text-navy-400">{customer.name ? `${customer.name} • ` : ""}<span dir="ltr">{displayPhone(customer.phone)}</span></p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/parts"><Plus className="size-4.5" /> طلب جديد</ButtonLink>
          <form action={logoutCustomer}>
            <Button variant="outline" type="submit"><LogOut className="size-4.5" /> خروج</Button>
          </form>
        </div>
      </div>
      {requests.length === 0 ? (
        <div className="rounded-3xl border border-navy-100 bg-white shadow-soft">
          <EmptyState icon={<ClipboardList className="size-8" />} title="لا توجد طلبات بعد" text="ابدأ بإضافة القطع التي تحتاجها" action={<ButtonLink href="/parts">تصفح القطع</ButtonLink>} />
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <Link key={r.id} href={`/my/requests/${r.code}`} className="group flex flex-wrap items-center gap-4 rounded-3xl border border-navy-100 bg-white p-4 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift">
              <div className="flex -space-x-4 space-x-reverse">
                {r.items.slice(0, 3).map((i) => (
                  <span key={i.id} className="grid size-14 place-items-center rounded-2xl bg-surface ring-2 ring-white">
                    <PartArt name={i.part?.illustration ?? "gear"} className="size-11" />
                  </span>
                ))}
              </div>
              <div className="min-w-48 flex-1">
                <p className="font-bold text-navy-950">{r.items.map((i) => i.name).join("، ")}</p>
                <p className="mt-0.5 text-sm text-navy-400">{r.make.name} {r.model.name} {r.year} • {r.city.name} • {date(r.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3">
                {r._count.offers > 0 && ["HAS_OFFERS", "OFFER_SELECTED"].includes(r.status) && (
                  <span className="rounded-full bg-gold-500 px-3 py-1 text-xs font-extrabold text-navy-950">{r._count.offers} عروض</span>
                )}
                <StatusBadge map={requestStatus} value={r.status} />
                <span className="font-mono text-xs text-navy-400">{r.code}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
