import type { Supplier } from "@prisma/client";
import { db } from "@/server/db";
import { ActionForm, MultiCheck } from "./client";
import { saveSupplier } from "@/app/admin/actions";
import { Card, CardHeader } from "@/components/ui/card";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { displayPhone } from "@/lib/phone";

type Full = Supplier & { cities: { cityId: string }[]; makes: { makeId: string }[]; categories: { categoryId: string }[] };

export async function SupplierForm({ supplier }: { supplier?: Full }) {
  const [cities, makes, categories] = await Promise.all([
    db.city.findMany({ orderBy: { sortOrder: "asc" } }),
    db.make.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const s = supplier;
  return (
    <ActionForm action={saveSupplier}>
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="بيانات المتجر" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="اسم المتجر" required className="sm:col-span-2"><Input name="name" defaultValue={s?.name} required maxLength={120} /></Field>
            <Field label="اسم المسؤول"><Input name="ownerName" defaultValue={s?.ownerName ?? ""} /></Field>
            <Field label="جوال واتساب" required hint="يُستخدم للدخول واستقبال الطلبات"><Input name="phone" dir="ltr" defaultValue={s ? displayPhone(s.phone) : ""} placeholder="05XXXXXXXX" required /></Field>
            <Field label="البريد الإلكتروني"><Input name="email" type="email" dir="ltr" defaultValue={s?.email ?? ""} /></Field>
            <Field label="المدينة الرئيسية" required>
              <Select name="cityId" defaultValue={s?.cityId ?? ""} required>
                <option value="" disabled>اختر</option>
                {cities.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? "" : " (غير مفعلة)"}</option>)}
              </Select>
            </Field>
            <Field label="العنوان" required className="sm:col-span-2"><Input name="address" defaultValue={s?.address} required /></Field>
            <Field label="رابط الخريطة"><Input name="mapUrl" dir="ltr" defaultValue={s?.mapUrl ?? ""} placeholder="https://maps.google.com/..." /></Field>
            <Field label="ساعات العمل"><Input name="workingHours" defaultValue={s?.workingHours ?? ""} /></Field>
            <Field label="السجل التجاري"><Input name="crNumber" dir="ltr" defaultValue={s?.crNumber ?? ""} /></Field>
            <Field label="الرقم الضريبي"><Input name="vatNumber" dir="ltr" defaultValue={s?.vatNumber ?? ""} placeholder="3XXXXXXXXXXXXX3" /></Field>
            <Checkbox name="vatRegistered" label="مسجل في ضريبة القيمة المضافة" defaultChecked={s?.vatRegistered} />
            <Field label="الحالة">
              <Select name="status" defaultValue={s?.status ?? "ACTIVE"}>
                <option value="ACTIVE">نشط</option>
                <option value="SUSPENDED">موقوف</option>
                <option value="INACTIVE">غير مفعّل</option>
              </Select>
            </Field>
          </div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader title="نطاق التغطية" subtitle="يحدد الطلبات التي تصل للمورد" />
            <div className="space-y-5 p-5">
              <div>
                <p className="mb-2 text-sm font-semibold">مدن إضافية</p>
                <MultiCheck name="cities" options={cities.map((c) => ({ value: c.id, label: c.name }))} defaultValues={s?.cities.map((c) => c.cityId) ?? []} />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold">الماركات</p><Checkbox name="allMakes" label="جميع الماركات" defaultChecked={s?.allMakes} /></div>
                <MultiCheck name="makes" disabledWhen="allMakes" options={makes.map((m) => ({ value: m.id, label: m.name }))} defaultValues={s?.makes.map((m) => m.makeId) ?? []} />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between"><p className="text-sm font-semibold">الأقسام</p><Checkbox name="allCategories" label="جميع الأقسام" defaultChecked={s?.allCategories} /></div>
                <MultiCheck name="categories" disabledWhen="allCategories" options={categories.map((c) => ({ value: c.id, label: c.name }))} defaultValues={s?.categories.map((c) => c.categoryId) ?? []} />
              </div>
            </div>
          </Card>
          <Card>
            <CardHeader title="الشروط المالية" subtitle="اتركها فارغة لاستخدام إعدادات المنصة" />
            <div className="grid gap-4 p-5 sm:grid-cols-3">
              <Field label="حد المديونية (ر.س)"><Input name="creditLimit" type="number" min={0} step="0.01" dir="ltr" defaultValue={s?.creditLimit?.toString() ?? ""} /></Field>
              <Field label="حد عدد العمولات"><Input name="creditCount" type="number" min={0} dir="ltr" defaultValue={s?.creditCount ?? ""} /></Field>
              <Field label="نسبة العمولة ٪"><Input name="commissionRate" type="number" min={0} max={50} step="0.01" dir="ltr" defaultValue={s?.commissionRate?.toString() ?? ""} /></Field>
              <Field label="ملاحظات داخلية" className="sm:col-span-3"><Textarea name="notes" defaultValue={s?.notes ?? ""} /></Field>
            </div>
          </Card>
        </div>
      </div>
      <div className="sticky bottom-4 z-10 flex justify-end">
        <SubmitButton size="lg" variant="dark" className="shadow-lift">{s ? "حفظ التعديلات" : "إضافة المورد"}</SubmitButton>
      </div>
    </ActionForm>
  );
}
