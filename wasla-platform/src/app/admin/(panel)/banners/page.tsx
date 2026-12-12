import type { Metadata } from "next";
import type { Banner } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input, Select } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { PartArt } from "@/components/illustrations/part-art";
import { ActionButton, ActionForm, IllustrationPicker } from "@/components/admin/client";
import { EditRow } from "@/components/admin/edit-row";
import { saveBanner, deleteBanner } from "../../actions";

export const metadata: Metadata = { title: "البانرات — الإدارة" };

function BannerForm({ b }: { b?: Banner }) {
  return (
    <ActionForm action={saveBanner} resetOnSuccess={!b}>
      {b && <input type="hidden" name="id" value={b.id} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="سطر علوي"><Input name="eyebrow" defaultValue={b?.eyebrow ?? ""} /></Field>
          <Field label="الثيم">
            <Select name="theme" defaultValue={b?.theme ?? "navy"}>
              <option value="navy">كحلي</option>
              <option value="gold">ذهبي</option>
              <option value="dark">داكن</option>
            </Select>
          </Field>
          <Field label="العنوان" required className="sm:col-span-2"><Input name="title" defaultValue={b?.title} required /></Field>
          <Field label="الوصف" className="sm:col-span-2"><Input name="subtitle" defaultValue={b?.subtitle ?? ""} /></Field>
          <Field label="نص الزر"><Input name="ctaLabel" defaultValue={b?.ctaLabel ?? ""} /></Field>
          <Field label="رابط الزر" hint="مسار داخلي مثل /parts?category=brakes"><Input name="ctaHref" dir="ltr" defaultValue={b?.ctaHref ?? ""} /></Field>
          <Field label="الترتيب"><Input name="sortOrder" type="number" dir="ltr" defaultValue={b?.sortOrder ?? 0} /></Field>
          <Checkbox name="active" label="ظاهر في الرئيسية" defaultChecked={b?.active ?? true} />
        </div>
        <IllustrationPicker name="illustration" defaultValue={b?.illustration} />
      </div>
      <div className="flex gap-2">
        <SubmitButton variant="dark">{b ? "حفظ" : "إضافة بانر"}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export default async function AdminBanners() {
  await requireAdmin("content");
  const banners = await db.banner.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <>
      <PageTitle title="البانرات" subtitle="شرائح الواجهة الرئيسية المتحركة" />
      <div className="space-y-3">
        <EditRow isNew summary={<span className="font-bold text-gold-700">إضافة بانر</span>}><BannerForm /></EditRow>
        {banners.map((b) => (
          <EditRow key={b.id} summary={
            <div className="flex items-center gap-4">
              <span className={`grid size-16 place-items-center rounded-xl ${b.theme === "gold" ? "bg-gold-400" : "bg-navy-900"}`}><PartArt name={b.illustration} className="size-14" /></span>
              <div className="min-w-0 flex-1"><p className="truncate font-bold">{b.title}</p><p className="truncate text-xs text-navy-400">{b.subtitle}</p></div>
              {!b.active && <Badge tone="gray">مخفي</Badge>}
            </div>
          }>
            <BannerForm b={b} />
            <div className="mt-3 border-t border-navy-50 pt-3"><ActionButton variant="danger" run={deleteBanner.bind(null, b.id)} confirm="حذف البانر نهائيًا؟">حذف البانر</ActionButton></div>
          </EditRow>
        ))}
      </div>
    </>
  );
}
