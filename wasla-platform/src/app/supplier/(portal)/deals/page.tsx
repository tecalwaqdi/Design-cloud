import type { Metadata } from "next";
import { Handshake, MapPin, MessageCircle, Phone, Star } from "lucide-react";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { SaleAnswer } from "@/components/supplier/portal-client";
import { commissionStatus, conditionLabel, requestStatus } from "@/lib/status";
import { dateTime, money } from "@/lib/format";
import { displayPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "الصفقات" };

export default async function SupplierDeals() {
  const s = await requireSupplier();
  const deals = await db.offer.findMany({
    where: { supplierId: s.id, status: "WON" },
    orderBy: { updatedAt: "desc" },
    take: 60,
    include: {
      items: { include: { requestItem: true } },
      commission: true,
      request: { include: { customer: true, city: true, make: true, model: true } },
    },
  });
  return (
    <>
      <PageTitle title="الصفقات" subtitle="العملاء الذين اختاروا عروضك وسددوا رسوم الفتح" />
      {deals.length === 0 ? (
        <Card><EmptyState icon={<Handshake className="size-7" />} title="لا توجد صفقات بعد" /></Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {deals.map((o) => {
            const r = o.request;
            const ask = r.status === "REVEALED" && !r.supplierAnswer;
            return (
              <Card key={o.id} className={ask ? "ring-2 ring-gold-400" : undefined}>
                <div className="flex items-start justify-between gap-3 border-b border-navy-50 px-5 py-4">
                  <div>
                    <p className="font-extrabold text-navy-950">{r.customer.name ?? "عميل"} <span className="text-xs font-semibold text-navy-400">• {r.code}</span></p>
                    <p className="text-xs text-navy-400">{r.make.name} {r.model.name} {r.year} • {dateTime(r.revealedAt)}</p>
                  </div>
                  <StatusBadge map={requestStatus} value={r.status} />
                </div>
                <div className="space-y-3 px-5 py-4">
                  <div className="flex flex-wrap gap-2">
                    <a href={`tel:+${r.customer.phone}`} className="flex items-center gap-1.5 rounded-xl bg-navy-50 px-3 py-2 text-sm font-semibold text-navy-800 hover:bg-navy-100">
                      <Phone className="size-4" /> <span dir="ltr">{displayPhone(r.customer.phone)}</span>
                    </a>
                    <a href={`https://wa.me/${r.customer.phone}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100">
                      <MessageCircle className="size-4" /> واتساب
                    </a>
                    <span className="flex items-center gap-1.5 rounded-xl bg-navy-50 px-3 py-2 text-sm text-navy-600"><MapPin className="size-4" /> {r.city.name}</span>
                  </div>
                  <ul className="space-y-1 text-sm">
                    {o.items.filter((i) => i.available).map((i) => (
                      <li key={i.id} className="flex justify-between">
                        <span>{i.requestItem.name} <span className="text-navy-400">({conditionLabel[i.condition]}) ×{i.quantity}</span></span>
                        <span className="font-semibold">{money(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between rounded-xl bg-surface px-3 py-2.5 text-sm">
                    <span>الإجمالي <b>{money(o.total)}</b></span>
                    {o.commission && (
                      <span className="flex items-center gap-2">
                        العمولة {money(o.commission.amount)} <StatusBadge map={commissionStatus} value={o.commission.status} />
                      </span>
                    )}
                  </div>
                  {ask && <SaleAnswer requestId={r.id} />}
                  {r.supplierAnswer && <Badge tone={r.supplierAnswer === "YES" ? "green" : "gray"}>إجابتك: {r.supplierAnswer === "YES" ? "تم البيع" : "لم يتم البيع"}</Badge>}
                  {r.rating && <p className="flex items-center gap-1 text-sm text-gold-700"><Star className="size-4 fill-current" /> {r.rating}/5 {r.ratingComment && <span className="text-navy-500">— {r.ratingComment}</span>}</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
