import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { Card, CardHeader } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Field, Input, Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { ActionForm } from "@/components/admin/client";
import { saveSettingsAction } from "../../actions";

export const metadata: Metadata = { title: "الإعدادات — الإدارة" };

function Num({ label, name, value, hint, step }: { label: string; name: string; value: number; hint?: string; step?: string }) {
  return <Field label={label} hint={hint}><Input name={name} type="number" dir="ltr" step={step ?? "1"} defaultValue={value} required /></Field>;
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} subtitle={subtitle} />
      <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </Card>
  );
}

export default async function AdminSettings() {
  await requireAdmin("settings");
  const s = await getSettings();
  return (
    <>
      <PageTitle title="الإعدادات" subtitle="تُطبق فورًا على الطلبات والعمليات الجديدة" />
      <ActionForm action={saveSettingsAction}>
        <div className="grid gap-6 xl:grid-cols-2">
          <Section title="المنصة">
            <Field label="اسم المنصة"><Input name="platformName" defaultValue={s.platformName} /></Field>
            <Field label="هاتف الدعم"><Input name="supportPhone" dir="ltr" defaultValue={s.supportPhone} /></Field>
            <Field label="بريد الدعم"><Input name="supportEmail" dir="ltr" defaultValue={s.supportEmail} /></Field>
            <Num label="ضريبة القيمة المضافة ٪" name="vatPercent" value={s.vatPercent} step="0.01" />
          </Section>
          <Section title="رسوم فتح العرض" subtitle="يدفعها العميل لكشف بيانات المورد">
            <Field label="طريقة الاحتساب">
              <Select name="openingFee.mode" defaultValue={s.openingFee.mode}>
                <option value="fixed">مبلغ ثابت</option>
                <option value="percent">نسبة من قيمة العرض</option>
              </Select>
            </Field>
            <Num label="المبلغ الثابت (ر.س)" name="openingFee.fixed" value={s.openingFee.fixed} step="0.01" />
            <Num label="النسبة ٪" name="openingFee.percent" value={s.openingFee.percent} step="0.01" />
            <Num label="الحد الأدنى (ر.س)" name="openingFee.min" value={s.openingFee.min} step="0.01" />
            <Num label="الحد الأعلى (ر.س)" name="openingFee.max" value={s.openingFee.max} step="0.01" />
          </Section>
          <Section title="عمولة المورد" subtitle="تُستحق عند فتح العرض وتُؤكد بعد البيع">
            <Field label="طريقة الاحتساب">
              <Select name="commission.mode" defaultValue={s.commission.mode}>
                <option value="percent">نسبة من قيمة العرض</option>
                <option value="fixed">مبلغ ثابت</option>
              </Select>
            </Field>
            <Num label="النسبة ٪" name="commission.percent" value={s.commission.percent} step="0.01" />
            <Num label="المبلغ الثابت (ر.س)" name="commission.fixed" value={s.commission.fixed} step="0.01" />
          </Section>
          <Section title="حد المديونية" subtitle="الإيقاف التلقائي عند بلوغ أحد الحدين">
            <Num label="حد المبلغ (ر.س)" name="credit.amount" value={s.credit.amount} step="0.01" />
            <Num label="حد عدد العمولات" name="credit.count" value={s.credit.count} />
            <Num label="التنبيه عند ٪" name="credit.warnPercent" value={s.credit.warnPercent} />
          </Section>
          <Section title="التوجيه">
            <Num label="موردون في الموجة الأولى" name="routing.maxSuppliers" value={s.routing.maxSuppliers} />
            <Num label="موردون في الموجة الإضافية" name="routing.extraWave" value={s.routing.extraWave} />
          </Section>
          <Section title="المهل الزمنية">
            <Num label="صلاحية الطلب (ساعة)" name="timing.requestExpiryHours" value={s.timing.requestExpiryHours} />
            <Num label="تذكير المورد بعد (ساعة)" name="timing.supplierReminderHours" value={s.timing.supplierReminderHours} />
            <Num label="فحص عدم وجود عروض (ساعة)" name="timing.noOffersCheckHours" value={s.timing.noOffersCheckHours} />
            <Num label="صلاحية العرض الافتراضية (ساعة)" name="timing.offerValidityHours" value={s.timing.offerValidityHours} />
            <Num label="مهلة الدفع (دقيقة)" name="timing.paymentWindowMinutes" value={s.timing.paymentWindowMinutes} />
            <Num label="سؤال التأكيد بعد (ساعة)" name="timing.confirmAfterHours" value={s.timing.confirmAfterHours} />
            <Num label="الحسم عند عدم الرد (يوم)" name="timing.noReplyDefaultDays" value={s.timing.noReplyDefaultDays} />
          </Section>
          <Section title="رسائل واتساب" subtitle="بتوقيت الرياض — الرسائل العاجلة مستثناة">
            <Num label="بداية ساعات الهدوء" name="messaging.quietStart" value={s.messaging.quietStart} hint="0 – 23" />
            <Num label="نهاية ساعات الهدوء" name="messaging.quietEnd" value={s.messaging.quietEnd} hint="0 – 23" />
            <Num label="الحد اليومي لكل رقم" name="messaging.maxPerDay" value={s.messaging.maxPerDay} />
          </Section>
        </div>
        <div className="sticky bottom-4 z-10 flex justify-end"><SubmitButton size="lg" variant="dark" className="shadow-lift">حفظ الإعدادات</SubmitButton></div>
      </ActionForm>
    </>
  );
}
