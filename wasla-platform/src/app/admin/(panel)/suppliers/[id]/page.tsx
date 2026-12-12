import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, CheckCircle2, Send, Star, Trophy, Wallet } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin, can } from "@/server/auth";
import { supplierCredit } from "@/server/credit";
import { Card, CardHeader } from "@/components/ui/card";
import { Kpi, PageTitle, Table, UsageBar } from "@/components/ui/stat";
import { StatusBadge } from "@/components/ui/badge";
import { ActionButton } from "@/components/admin/client";
import { SupplierForm } from "@/components/admin/supplier-form";
import { setSupplierStatus, sendDuesLink, manualSettlement } from "../../../actions";
import { commissionStatus, offerStatus, supplierStatus } from "@/lib/status";
import { date, money } from "@/lib/format";

export const metadata: Metadata = { title: "المورد — الإدارة" };

export default async function AdminSupplierDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const admin = await requireAdmin("suppliers");
  const { id } = await params;
  const { created } = await searchParams;
  const s = await db.supplier.findUnique({ where: { id }, include: { city: true, cities: true, makes: true, categories: true } });
  if (!s) notFound();
  const [credit, routings, offers, won, recentOffers, commissions] = await Promise.all([
    supplierCredit(s.id),
    db.requestRouting.count({ where: { supplierId: id } }),
    db.offer.count({ where: { supplierId: id } }),
    db.offer.count({ where: { supplierId: id, status: "WON" } }),
    db.offer.findMany({ where: { supplierId: id }, orderBy: { createdAt: "desc" }, take: 8, include: { request: { select: { code: true } } } }),
    db.commission.findMany({ where: { supplierId: id, status: { in: ["ACCRUED", "CONFIRMED"] } }, orderBy: { createdAt: "desc" }, include: { request: { select: { code: true } } } }),
  ]);
  const finance = can(admin.role, "finance");
  return (
    <>
      <Link href="/admin/suppliers" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900"><ArrowRight className="size-4" /> الموردون</Link>
      {created && <div className="mb-4 flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700"><CheckCircle2 className="size-5" /> تمت إضافة المورد {s.code} — يمكنه الدخول الآن من بوابة المورد برقم جواله</div>}
      <PageTitle
        title={s.name}
        subtitle={<span className="flex items-center gap-2">{s.code} • {s.city.name} <StatusBadge map={supplierStatus} value={s.status} /></span>}
        action={
          <>
            {s.status !== "ACTIVE" && <ActionButton variant="success" run={setSupplierStatus.bind(null, s.id, "ACTIVE")} confirm="تفعيل المورد واستقبال الطلبات؟">تفعيل</ActionButton>}
            {s.status === "ACTIVE" && <ActionButton variant="danger" run={setSupplierStatus.bind(null, s.id, "SUSPENDED")} confirm="إيقاف المورد عن استقبال الطلبات؟">إيقاف</ActionButton>}
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="طلبات وصلته" value={routings} icon={<Send className="size-5" />} hint={`نسبة الرد ${routings ? Math.round((offers / routings) * 100) : 0}٪`} />
        <Kpi label="صفقات فائزة" value={won} icon={<Trophy className="size-5" />} hint={`من ${offers} عرض`} />
        <Kpi label="التقييم" value={s.ratingCount ? (s.ratingSum / s.ratingCount).toFixed(1) : "—"} icon={<Star className="size-5" />} hint={`${s.ratingCount} تقييم`} />
        <Kpi accent={credit.blocked ? "gold" : "navy"} label="المديونية" value={money(credit.outstanding)} icon={<Wallet className="size-5" />} hint={`${Math.round(credit.usage * 100)}٪ من الحد${credit.blocked ? " — محجوب" : ""}`} />
      </div>
      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title="المستحقات المفتوحة"
            action={finance && commissions.length > 0 ? (
              <div className="flex gap-2">
                <ActionButton run={sendDuesLink.bind(null, s.id)} confirm="إرسال رابط سداد المستحقات للمورد عبر واتساب؟">إرسال رابط سداد</ActionButton>
                <ActionButton variant="dark" run={manualSettlement.bind(null, s.id)} confirm="تسجيل سداد يدوي (تحويل بنكي) لكامل المستحقات؟">تسجيل سداد يدوي</ActionButton>
              </div>
            ) : undefined}
          />
          <div className="px-5 pt-4"><UsageBar value={credit.usage} /><p className="mt-1.5 text-xs text-navy-400">الحد {money(credit.limitAmount)} أو {credit.limitCount} عمولات • رصيد دائن {money(credit.balance)}</p></div>
          {commissions.length === 0 ? <p className="px-5 py-6 text-sm text-navy-400">لا توجد مستحقات مفتوحة</p> : (
            <Table head={["الطلب", "العمولة", "التاريخ", "الحالة"]} className="mt-3">
              {commissions.map((c) => (
                <tr key={c.id}><td><Link href={`/admin/requests/${c.request.code}`} className="hover:underline">{c.request.code}</Link></td><td className="font-bold">{money(c.amount)}</td><td className="text-xs">{date(c.createdAt)}</td><td><StatusBadge map={commissionStatus} value={c.status} /></td></tr>
              ))}
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title="أحدث العروض" />
          <Table head={["العرض", "الطلب", "الإجمالي", "الحالة"]}>
            {recentOffers.map((o) => (
              <tr key={o.id}><td className="font-semibold">{o.code}</td><td><Link href={`/admin/requests/${o.request.code}`} className="hover:underline">{o.request.code}</Link></td><td>{money(o.total)}</td><td><StatusBadge map={offerStatus} value={o.status} /></td></tr>
            ))}
          </Table>
        </Card>
      </div>
      <h2 className="mb-4 text-lg font-extrabold">تعديل البيانات</h2>
      <SupplierForm supplier={s} />
    </>
  );
}
