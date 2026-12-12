import type { Metadata } from "next";
import type { City } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Checkbox, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { ActionForm } from "@/components/admin/client";
import { saveCity } from "../../../actions";

export const metadata: Metadata = { title: "المدن — الإدارة" };

function CityForm({ c, stats }: { c?: City; stats?: string }) {
  return (
    <ActionForm action={saveCity} resetOnSuccess={!c} className="!space-y-2">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="flex flex-wrap items-center gap-2">
        <Input name="name" defaultValue={c?.name} placeholder="المدينة" required className="h-10 w-36" />
        <Input name="nameEn" defaultValue={c?.nameEn} placeholder="English" dir="ltr" required className="h-10 w-36" />
        <Input name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} dir="ltr" className="h-10 w-20" aria-label="الترتيب" />
        <Checkbox name="active" label="مفعّلة" defaultChecked={c?.active ?? true} />
        {stats && <span className="text-xs text-navy-400">{stats}</span>}
        <SubmitButton size="sm" variant={c ? "outline" : "dark"} className="mr-auto">{c ? "حفظ" : "إضافة مدينة"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export default async function AdminCities() {
  await requireAdmin("catalog");
  const cities = await db.city.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { primaryOf: true, suppliers: true, requests: true } } } });
  return (
    <>
      <PageTitle title="المدن" subtitle="المدن المفعّلة فقط تظهر للعملاء عند إنشاء الطلب" />
      <Card className="divide-y divide-navy-50">
        <div className="bg-gold-50/50 p-4"><CityForm /></div>
        {cities.map((c) => (
          <div key={c.id} className="p-4"><CityForm c={c} stats={`${c._count.primaryOf + c._count.suppliers} مورد • ${c._count.requests} طلب`} /></div>
        ))}
      </Card>
    </>
  );
}
