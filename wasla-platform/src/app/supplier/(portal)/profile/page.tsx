import type { Metadata } from "next";
import { db } from "@/server/db";
import { requireSupplier } from "@/server/auth";
import { Card, CardHeader } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/supplier/portal-client";
import { supplierStatus } from "@/lib/status";
import { displayPhone } from "@/lib/phone";

export const metadata: Metadata = { title: "بيانات المتجر" };

export default async function SupplierProfile() {
  const s = await requireSupplier();
  const full = await db.supplier.findUniqueOrThrow({
    where: { id: s.id },
    include: { cities: { include: { city: true } }, makes: { include: { make: true } }, categories: { include: { category: true } } },
  });
  const rows: [string, React.ReactNode][] = [
    ["رقم المورد", full.code],
    ["اسم المتجر", full.name],
    ["المسؤول", full.ownerName ?? "—"],
    ["الجوال", <span key="p" dir="ltr">{displayPhone(full.phone)}</span>],
    ["المدينة", s.city.name],
    ["العنوان", full.address],
    ["السجل التجاري", full.crNumber ?? "—"],
    ["الضريبة", full.vatRegistered ? `مسجل • ${full.vatNumber ?? ""}` : "غير مسجل"],
    ["الحالة", <StatusBadge key="s" map={supplierStatus} value={full.status} />],
  ];
  return (
    <>
      <PageTitle title="بيانات المتجر" subtitle="البيانات الأساسية والتغطية تُدار من إدارة المنصة" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="البيانات الأساسية" />
          <dl className="divide-y divide-navy-50 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 px-5 py-3"><dt className="text-navy-400">{k}</dt><dd className="text-left font-semibold">{v}</dd></div>
            ))}
          </dl>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="نطاق التغطية" />
            <div className="space-y-4 p-5 text-sm">
              <Chips title="المدن" items={[s.city.name, ...full.cities.map((c) => c.city.name).filter((n) => n !== s.city.name)]} />
              <Chips title="الماركات" items={full.allMakes ? ["جميع الماركات"] : full.makes.map((m) => m.make.name)} />
              <Chips title="الأقسام" items={full.allCategories ? ["جميع الأقسام"] : full.categories.map((c) => c.category.name)} />
            </div>
          </Card>
          <Card>
            <CardHeader title="بيانات قابلة للتعديل" />
            <div className="p-5">
              <ProfileForm initial={{ workingHours: full.workingHours ?? "", mapUrl: full.mapUrl ?? "", email: full.email ?? "" }} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function Chips({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-navy-400">{title}</p>
      <div className="flex flex-wrap gap-1.5">{items.length ? items.map((i) => <Badge key={i} tone="gray">{i}</Badge>) : <span className="text-navy-400">—</span>}</div>
    </div>
  );
}
