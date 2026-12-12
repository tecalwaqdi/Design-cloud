import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CheckCircle2, Clock, MapPin, MessageCircle, Phone, Radar, Star, Store, XCircle } from "lucide-react";
import { db } from "@/server/db";
import { requireCustomer } from "@/server/auth";
import { getSettings, computeOpeningFee } from "@/server/settings";
import { gateway } from "@/server/gateway";
import { PartArt } from "@/components/illustrations/part-art";
import { StatusBadge } from "@/components/ui/badge";
import { OfferList, PurchaseQuestion, RatingForm, CancelRequest, type OfferView } from "@/components/site/request-actions";
import { requestStatus, conditionLabel } from "@/lib/status";
import { dateTime, money } from "@/lib/format";
import { displayPhone } from "@/lib/phone";
import { toNumber, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = Promise<{ code: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { code } = await params;
  return { title: `الطلب ${code}` };
}

const steps = [
  { key: "sent", label: "أُرسل الطلب" },
  { key: "offers", label: "وصلت العروض" },
  { key: "paid", label: "فتح العرض" },
  { key: "done", label: "مكتمل" },
];

function stepIndex(status: string) {
  if (status === "OPEN") return 0;
  if (["HAS_OFFERS", "OFFER_SELECTED"].includes(status)) return 1;
  if (["REVEALED", "DISPUTED", "NOT_SOLD"].includes(status)) return 2;
  if (status === "COMPLETED") return 3;
  return 0;
}

export default async function CustomerRequestPage({ params, searchParams }: { params: Params; searchParams: Promise<{ new?: string }> }) {
  const { code } = await params;
  const sp = await searchParams;
  const customer = await requireCustomer(`/my/requests/${code}`);
  const r = await db.request.findFirst({
    where: { code, customerId: customer.id },
    include: {
      make: true,
      model: true,
      city: true,
      items: { include: { part: { select: { illustration: true, imageUrl: true } } } },
      offers: { where: { status: { in: ["SUBMITTED", "SELECTED", "WON"] } }, include: { items: true, supplier: true } },
      routings: { select: { status: true } },
      payments: { where: { purpose: "OPENING_FEE" }, orderBy: { createdAt: "desc" } },
      events: { orderBy: { createdAt: "desc" }, take: 12 },
    },
  });
  if (!r) notFound();
  const settings = await getSettings();
  const itemMap = new Map(r.items.map((i) => [i.id, i]));
  const offers: OfferView[] = r.offers
    .filter((o) => o.status !== "WON")
    .map((o) => ({
      id: o.id,
      code: o.code,
      total: toNumber(o.total),
      subtotal: toNumber(o.subtotal),
      deliveryAvailable: o.deliveryAvailable,
      deliveryFee: toNumber(o.deliveryFee),
      deliveryDays: o.deliveryDays,
      preparationHours: o.preparationHours,
      warrantyMonths: o.warrantyMonths,
      validUntil: o.validUntil.toISOString(),
      vatRegistered: o.vatRegistered,
      notes: o.notes,
      status: o.status,
      fee: computeOpeningFee(settings, toNumber(o.total)),
      lines: o.items.map((l) => ({
        name: itemMap.get(l.requestItemId)?.name ?? "صنف",
        available: l.available,
        condition: l.condition,
        quantity: l.quantity,
        requested: itemMap.get(l.requestItemId)?.quantity ?? l.quantity,
        unitPrice: toNumber(l.unitPrice),
        lineTotal: toNumber(l.lineTotal),
        note: l.note,
      })),
    }))
    .filter((o) => new Date(o.validUntil) > new Date());
  const won = r.offers.find((o) => o.status === "WON");
  const pendingPayment = r.payments.find((p) => p.status === "PENDING" && p.expiresAt > new Date());
  const notified = r.routings.length;
  const idx = stepIndex(r.status);
  const closed = ["EXPIRED", "CANCELLED"].includes(r.status);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      {sp.new && (
        <div className="mb-6 flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-l from-emerald-600 to-emerald-500 p-5 text-white shadow-lift animate-fade-up">
          <CheckCircle2 className="size-10 shrink-0" />
          <div>
            <p className="text-lg font-extrabold">تم إرسال طلبك بنجاح</p>
            <p className="text-sm text-emerald-50">وصل الطلب إلى {notified} من الموردين، وسيصلك إشعار واتساب عند وصول العروض</p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/my" className="text-sm text-navy-400 hover:text-navy-900">← طلباتي</Link>
          <h1 className="mt-2 flex flex-wrap items-center gap-3 text-3xl font-extrabold text-navy-950">
            الطلب {r.code} <StatusBadge map={requestStatus} value={r.status} />
          </h1>
          <p className="mt-1 text-navy-500">{r.make.name} {r.model.name} {r.year}{r.engine ? ` • ${r.engine}` : ""} • {r.city.name}</p>
        </div>
        {["OPEN", "HAS_OFFERS"].includes(r.status) && <CancelRequest code={r.code} />}
      </div>

      {!closed && (
        <ol className="mt-6 grid grid-cols-4 gap-2">
          {steps.map((s, i) => (
            <li key={s.key} className="text-center">
              <div className={cn("h-1.5 rounded-full transition", i <= idx ? "bg-gold-500" : "bg-navy-100")} />
              <span className={cn("mt-2 block text-xs font-semibold md:text-sm", i <= idx ? "text-navy-900" : "text-navy-300")}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {r.status === "OPEN" && (
            <div className="relative overflow-hidden rounded-3xl bg-navy-950 p-8 text-center text-white">
              <div className="bg-grid absolute inset-0" />
              <div className="relative mx-auto grid size-40 place-items-center">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-gold-400/50" style={{ animationDelay: `${i * 0.8}s` }} />
                ))}
                <span className="grid size-20 place-items-center rounded-full bg-gold-500 text-navy-950"><Radar className="size-10" /></span>
              </div>
              <p className="relative mt-6 text-xl font-extrabold">بانتظار عروض الموردين</p>
              <p className="relative mt-2 text-sm text-navy-300">وصل طلبك إلى {notified} موردين في {r.city.name}</p>
            </div>
          )}

          {["HAS_OFFERS", "OFFER_SELECTED"].includes(r.status) && (
            <section>
              <h2 className="mb-4 text-xl font-extrabold text-navy-950">العروض ({offers.length})</h2>
              {offers.length > 0 ? (
                <OfferList code={r.code} offers={offers} selectedId={r.selectedOfferId} pendingCheckout={pendingPayment ? gateway(pendingPayment.provider).checkoutUrl(pendingPayment) : null} />
              ) : (
                <p className="rounded-2xl bg-white p-6 text-center text-navy-500 ring-1 ring-navy-100">انتهت صلاحية العروض الحالية، سنبلغك عند وصول عروض جديدة.</p>
              )}
            </section>
          )}

          {won && ["REVEALED", "COMPLETED", "NOT_SOLD", "DISPUTED"].includes(r.status) && (
            <section className="space-y-5">
              <div className="overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-soft">
                <div className="flex items-center gap-4 bg-gradient-to-l from-navy-900 to-navy-800 p-5 text-white">
                  <span className="grid size-14 place-items-center rounded-2xl bg-gold-500 text-navy-950"><Store className="size-7" /></span>
                  <div className="flex-1">
                    <p className="text-xs text-navy-300">المورد</p>
                    <p className="text-xl font-extrabold">{won.supplier.name}</p>
                    {won.supplier.ratingCount > 0 && (
                      <p className="mt-0.5 flex items-center gap-1 text-sm text-gold-300"><Star className="size-4 fill-gold-400 text-gold-400" /> {(won.supplier.ratingSum / won.supplier.ratingCount).toFixed(1)} ({won.supplier.ratingCount})</p>
                    )}
                  </div>
                  <div className="text-left">
                    <p className="text-xs text-navy-300">عرض #{won.code}</p>
                    <p className="text-2xl font-extrabold">{money(won.total)}</p>
                  </div>
                </div>
                <div className="grid gap-3 p-5 sm:grid-cols-2">
                  <a href={`tel:${displayPhone(won.supplier.phone)}`} className="flex items-center gap-3 rounded-2xl bg-surface p-3 hover:bg-navy-50">
                    <Phone className="size-5 text-gold-600" /> <span dir="ltr" className="font-bold">{displayPhone(won.supplier.phone)}</span>
                  </a>
                  <a href={`https://wa.me/${won.supplier.phone}?text=${encodeURIComponent(`السلام عليكم، بخصوص الطلب ${r.code} (العرض ${won.code}) من منصة وصلة`)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-3 font-bold text-emerald-700 hover:bg-emerald-100">
                    <MessageCircle className="size-5" /> مراسلة على واتساب
                  </a>
                  <div className="flex items-start gap-3 rounded-2xl bg-surface p-3 sm:col-span-2">
                    <MapPin className="mt-0.5 size-5 shrink-0 text-gold-600" />
                    <div className="flex-1">
                      <p className="font-semibold text-navy-900">{won.supplier.address}</p>
                      {won.supplier.workingHours && <p className="mt-0.5 flex items-center gap-1 text-xs text-navy-400"><Clock className="size-3.5" /> {won.supplier.workingHours}</p>}
                    </div>
                    {won.supplier.mapUrl && (
                      <a href={won.supplier.mapUrl} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-navy-900 px-3 py-2 text-xs font-bold text-white">الخريطة</a>
                    )}
                  </div>
                </div>
                <div className="border-t border-navy-50 px-5 py-4">
                  <p className="mb-2 text-sm font-bold text-navy-800">تفاصيل العرض</p>
                  <ul className="space-y-1.5 text-sm text-navy-600">
                    {won.items.map((l) => (
                      <li key={l.id} className="flex justify-between gap-2">
                        <span>{itemMap.get(l.requestItemId)?.name} {l.available ? `• ${conditionLabel[l.condition]} × ${l.quantity}` : "• غير متوفر"}</span>
                        {l.available && <span>{money(l.lineTotal)}</span>}
                      </li>
                    ))}
                    {won.deliveryAvailable && <li className="flex justify-between"><span>التوصيل</span><span>{money(won.deliveryFee)}</span></li>}
                    <li className="flex justify-between">
                      <span>الضمان</span>
                      <span>{won.warrantyMonths ? `${won.warrantyMonths} شهر` : "بدون"}</span>
                    </li>
                  </ul>
                </div>
              </div>
              {r.status === "REVEALED" && !r.customerAnswer && <PurchaseQuestion code={r.code} />}
              {r.status === "REVEALED" && r.customerAnswer && (
                <p className="rounded-2xl bg-white p-4 text-sm text-navy-600 ring-1 ring-navy-100">سجّلنا إجابتك: {r.customerAnswer === "YES" ? "تم الشراء" : "لم يتم الشراء"}</p>
              )}
              {(r.status === "COMPLETED" || r.customerAnswer === "YES") && !r.rating && r.status !== "NOT_SOLD" && <RatingForm code={r.code} />}
              {r.rating && (
                <p className="flex items-center gap-1 rounded-2xl bg-gold-50 p-4 text-sm font-semibold text-gold-900">
                  تقييمك: {Array.from({ length: r.rating }, (_, i) => <Star key={i} className="size-4 fill-gold-500 text-gold-500" />)}
                </p>
              )}
              {r.status === "DISPUTED" && <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">نراجع الطلب حاليًا مع المورد وسنتواصل معك.</p>}
            </section>
          )}

          {closed && (
            <div className="flex items-center gap-4 rounded-3xl bg-white p-6 ring-1 ring-navy-100">
              <XCircle className="size-10 text-navy-300" />
              <div>
                <p className="font-bold text-navy-900">{r.status === "EXPIRED" ? "انتهت صلاحية الطلب" : "تم إلغاء الطلب"}</p>
                <Link href="/parts" className="text-sm font-semibold text-gold-700 hover:underline">إنشاء طلب جديد</Link>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <div className="rounded-3xl border border-navy-100 bg-white p-5 shadow-soft">
            <p className="mb-3 text-sm font-bold text-navy-800">الأصناف</p>
            <ul className="space-y-3">
              {r.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-surface"><PartArt name={i.part?.illustration ?? "gear"} imageUrl={i.part?.imageUrl} className="size-10" /></span>
                  <span className="flex-1 text-sm font-semibold text-navy-900">{i.name}{i.note && <span className="block text-xs font-normal text-navy-400">{i.note}</span>}</span>
                  <span className="text-sm font-bold text-navy-500">×{i.quantity}</span>
                </li>
              ))}
            </ul>
            {r.vin && <p className="mt-4 border-t border-navy-50 pt-3 text-xs text-navy-500">VIN: <span dir="ltr" className="font-mono">{r.vin}</span></p>}
            {r.imageUrls.length > 0 && (
              <div className="mt-3 flex gap-2">
                {r.imageUrls.map((u) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt="" className="size-16 rounded-xl object-cover ring-1 ring-navy-100" /></a>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-3xl border border-navy-100 bg-white p-5 shadow-soft">
            <p className="mb-3 text-sm font-bold text-navy-800">سجل الطلب</p>
            <ol className="relative space-y-4 border-r-2 border-navy-100 pr-4">
              {r.events.filter((e) => !["routed", "declined", "rerouted"].includes(e.type) || e.type === "routed").map((e) => (
                <li key={e.id} className="relative">
                  <span className="absolute -right-[23px] top-1 size-3 rounded-full bg-gold-500 ring-4 ring-white" />
                  <p className="text-sm text-navy-800">{e.type === "offer" ? "وصل عرض جديد" : e.type === "routed" ? "أُرسل الطلب للموردين" : e.message}</p>
                  <p className="text-xs text-navy-400">{dateTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
