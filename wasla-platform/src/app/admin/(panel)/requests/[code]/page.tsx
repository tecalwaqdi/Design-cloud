import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Clock, ExternalLink } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin, can } from "@/server/auth";
import { Card, CardHeader } from "@/components/ui/card";
import { PageTitle, Table } from "@/components/ui/stat";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ActionButton, RevealPhone } from "@/components/admin/client";
import { PartArt } from "@/components/illustrations/part-art";
import { rerouteRequest, extendRequest, cancelRequestAdmin, closeRequestAdmin, revealCustomerPhone } from "../../../actions";
import { commissionStatus, conditionLabel, offerStatus, paymentPurposeLabel, paymentStatus, requestStatus, routingStatus } from "@/lib/status";
import { dateTime, maskPhone, money } from "@/lib/format";

export const metadata: Metadata = { title: "تفاصيل الطلب — الإدارة" };

export default async function AdminRequestDetail({ params }: { params: Promise<{ code: string }> }) {
  const admin = await requireAdmin("requests");
  const { code } = await params;
  const r = await db.request.findUnique({
    where: { code: decodeURIComponent(code) },
    include: {
      city: true, make: true, model: true, customer: true, dispute: true, commission: true,
      items: { include: { part: true } },
      routings: { include: { supplier: true }, orderBy: { notifiedAt: "asc" } },
      offers: { include: { supplier: true, items: { include: { requestItem: true } } }, orderBy: { total: "asc" } },
      payments: { orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" } },
      messages: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  if (!r) notFound();
  const live = ["OPEN", "HAS_OFFERS"].includes(r.status);
  return (
    <>
      <Link href="/admin/requests" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900"><ArrowRight className="size-4" /> الطلبات</Link>
      <PageTitle
        title={`الطلب ${r.code}`}
        subtitle={<span className="flex items-center gap-2"><StatusBadge map={requestStatus} value={r.status} /> {dateTime(r.createdAt)} • ينتهي {dateTime(r.expiresAt)}</span>}
        action={
          <>
            {live && <ActionButton run={rerouteRequest.bind(null, r.id)} confirm="توجيه الطلب لموجة موردين إضافية؟">توجيه لموردين إضافيين</ActionButton>}
            {live && <ActionButton run={extendRequest.bind(null, r.id, 24)} confirm="تمديد مهلة الطلب 24 ساعة؟"><Clock className="size-4" /> تمديد 24 س</ActionButton>}
            {r.status === "REVEALED" && <ActionButton variant="success" run={closeRequestAdmin.bind(null, r.id, true)} confirm="إغلاق الطلب كـ «تم البيع» وتأكيد العمولة؟">إغلاق: تم البيع</ActionButton>}
            {r.status === "REVEALED" && <ActionButton run={closeRequestAdmin.bind(null, r.id, false)} confirm="إغلاق الطلب كـ «لم يتم البيع» وإلغاء العمولة؟">إغلاق: لم يتم</ActionButton>}
            {live && <ActionButton variant="danger" run={cancelRequestAdmin.bind(null, r.id)} prompt="سبب إلغاء الطلب">إلغاء</ActionButton>}
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="القطع المطلوبة" />
            <ul className="divide-y divide-navy-50">
              {r.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                  <span className="grid size-12 place-items-center rounded-xl bg-surface"><PartArt name={i.part?.illustration ?? "gear"} imageUrl={i.part?.imageUrl} className="size-10" /></span>
                  <div className="flex-1">
                    <p className="font-bold">{i.name} <span className="text-navy-400">×{i.quantity}</span></p>
                    <p className="text-xs text-navy-400">{i.part ? i.part.nameEn : "صنف مخصص"}{i.partNumber && ` • ${i.partNumber}`}{i.note && ` • ${i.note}`}</p>
                  </div>
                </li>
              ))}
            </ul>
            {r.imageUrls.length > 0 && (
              <div className="flex gap-2 border-t border-navy-50 p-4">
                {r.imageUrls.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" className="size-20 rounded-xl object-cover ring-1 ring-navy-100" /></a>)}
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="العروض" subtitle={`${r.offers.length} عرض`} />
            {r.offers.length === 0 ? <p className="px-5 py-6 text-sm text-navy-400">لا توجد عروض</p> : (
              <Table head={["العرض", "المورد", "الأصناف", "التوصيل", "الضمان", "الإجمالي", "الحالة"]}>
                {r.offers.map((o) => (
                  <tr key={o.id} className={o.id === r.selectedOfferId ? "bg-gold-50/60" : undefined}>
                    <td className="font-bold">{o.code}</td>
                    <td><Link href={`/admin/suppliers/${o.supplierId}`} className="hover:underline">{o.supplier.name}</Link></td>
                    <td className="text-xs">{o.items.map((i) => i.available ? `${i.requestItem.name} (${conditionLabel[i.condition]}) ${money(i.unitPrice)}` : `${i.requestItem.name}: غير متوفر`).join(" • ")}</td>
                    <td className="text-xs">{o.deliveryAvailable ? `${money(o.deliveryFee)} • ${o.deliveryDays ?? 0} يوم` : "استلام"}</td>
                    <td>{o.warrantyMonths ? `${o.warrantyMonths} شهر` : "—"}</td>
                    <td className="font-bold">{money(o.total)}</td>
                    <td><StatusBadge map={offerStatus} value={o.status} /></td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>

          <Card>
            <CardHeader title="التوجيه للموردين" subtitle={`${r.routings.length} مورد`} />
            <Table head={["المورد", "أُبلغ", "شاهد", "رد", "الحالة"]}>
              {r.routings.map((x) => (
                <tr key={x.id}>
                  <td><Link href={`/admin/suppliers/${x.supplierId}`} className="font-semibold hover:underline">{x.supplier.name}</Link> <span className="text-xs text-navy-400">{x.supplier.code}</span></td>
                  <td className="text-xs">{dateTime(x.notifiedAt)}</td>
                  <td className="text-xs">{dateTime(x.viewedAt)}</td>
                  <td className="text-xs">{dateTime(x.respondedAt)}{x.declineReason && <span className="block text-navy-400">{x.declineReason}</span>}</td>
                  <td><StatusBadge map={routingStatus} value={x.status} /></td>
                </tr>
              ))}
            </Table>
          </Card>

          <Card>
            <CardHeader title="رسائل واتساب المرتبطة" />
            <ul className="max-h-96 divide-y divide-navy-50 overflow-y-auto text-sm">
              {r.messages.map((m) => (
                <li key={m.id} className="px-5 py-2.5">
                  <div className="flex justify-between text-xs text-navy-400"><span>{m.recipientName ?? m.recipientType} • {m.template}</span><span>{dateTime(m.createdAt)} • {m.status}</span></div>
                  <p className="mt-0.5 text-navy-700">{m.body}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5 text-sm">
            <p className="mb-3 font-bold">العميل والسيارة</p>
            <dl className="space-y-2">
              <Row k="العميل">{r.customer.name ?? "—"}</Row>
              <Row k="الجوال">{can(admin.role, "revealPhone") ? <RevealPhone masked={maskPhone(r.customer.phone)} reveal={revealCustomerPhone.bind(null, r.customerId)} /> : maskPhone(r.customer.phone)}</Row>
              <Row k="المدينة">{r.city.name}</Row>
              <Row k="السيارة">{r.make.name} {r.model.name} {r.year}</Row>
              {r.engine && <Row k="المحرك">{r.engine}</Row>}
              {r.vin && <Row k="VIN"><span dir="ltr" className="font-mono">{r.vin}</span></Row>}
              {r.notes && <Row k="ملاحظات">{r.notes}</Row>}
              <Row k="إجابة العميل">{answerLabel(r.customerAnswer)}</Row>
              <Row k="إجابة المورد">{answerLabel(r.supplierAnswer)}</Row>
              {r.rating && <Row k="التقييم">{r.rating}/5</Row>}
            </dl>
            <Link href={`/my/requests/${r.code}`} target="_blank" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-navy-500 hover:text-navy-900"><ExternalLink className="size-3.5" /> صفحة العميل</Link>
          </Card>
          {r.commission && (
            <Card className="p-5 text-sm">
              <p className="mb-3 font-bold">العمولة</p>
              <div className="flex items-center justify-between"><span className="text-lg font-extrabold">{money(r.commission.amount)}</span><StatusBadge map={commissionStatus} value={r.commission.status} /></div>
              <p className="mt-1 text-xs text-navy-400">من {money(r.commission.baseAmount)}</p>
            </Card>
          )}
          {r.dispute && (
            <Card className="p-5 text-sm">
              <p className="mb-2 font-bold">النزاع</p>
              <Badge tone={r.dispute.status === "OPEN" ? "red" : "gray"}>{r.dispute.status === "OPEN" ? "مفتوح" : "محسوم"}</Badge>
              <p className="mt-2 text-navy-600">{r.dispute.reason}</p>
              <Link href="/admin/disputes" className="mt-2 inline-block text-xs font-semibold text-navy-500 underline">إدارة النزاعات</Link>
            </Card>
          )}
          <Card>
            <CardHeader title="المدفوعات" />
            <ul className="divide-y divide-navy-50 text-sm">
              {r.payments.length === 0 && <li className="px-5 py-4 text-navy-400">لا توجد</li>}
              {r.payments.map((p) => (
                <li key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div><p className="font-semibold">{money(p.amount)} <span className="text-xs text-navy-400">{p.reference}</span></p><p className="text-xs text-navy-400">{paymentPurposeLabel[p.purpose]} • {dateTime(p.createdAt)}</p></div>
                  <StatusBadge map={paymentStatus} value={p.status} />
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader title="سجل الأحداث" />
            <ol className="relative space-y-4 p-5 before:absolute before:inset-y-5 before:right-[27px] before:w-px before:bg-navy-100">
              {r.events.map((e) => (
                <li key={e.id} className="relative flex gap-3 text-sm">
                  <span className="relative z-10 mt-1 size-3 shrink-0 rounded-full border-2 border-white bg-navy-700 ring-1 ring-navy-200" />
                  <div><p className="text-navy-800">{e.message}</p><p className="text-xs text-navy-400">{e.actor ?? "النظام"} • {dateTime(e.createdAt)}</p></div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}

function answerLabel(a: string | null) {
  return a === "YES" ? "تم البيع" : a === "NO" ? "لم يتم" : "بانتظار الإجابة";
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="flex justify-between gap-3"><dt className="text-navy-400">{k}</dt><dd className="text-left font-semibold">{children}</dd></div>;
}
