import type { Metadata } from "next";
import type { Category } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { PartArt } from "@/components/illustrations/part-art";
import { ActionForm, IllustrationPicker } from "@/components/admin/client";
import { EditRow } from "@/components/admin/edit-row";
import { saveCategory } from "../../../actions";

export const metadata: Metadata = { title: "الأقسام — الإدارة" };

function CategoryForm({ c }: { c?: Category }) {
  return (
    <ActionForm action={saveCategory} resetOnSuccess={!c}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الاسم بالعربية" required><Input name="name" defaultValue={c?.name} required /></Field>
          <Field label="الاسم بالإنجليزية" required><Input name="nameEn" dir="ltr" defaultValue={c?.nameEn} required /></Field>
          <Field label="المعرّف (slug)"><Input name="slug" dir="ltr" defaultValue={c?.slug} /></Field>
          <Field label="الترتيب"><Input name="sortOrder" type="number" dir="ltr" defaultValue={c?.sortOrder ?? 0} /></Field>
          <Field label="الوصف" className="sm:col-span-2"><Textarea name="description" defaultValue={c?.description ?? ""} /></Field>
          <Checkbox name="active" label="مفعّل" defaultChecked={c?.active ?? true} />
        </div>
        <IllustrationPicker name="illustration" defaultValue={c?.illustration} />
      </div>
      <SubmitButton variant="dark">{c ? "حفظ" : "إضافة القسم"}</SubmitButton>
    </ActionForm>
  );
}

export default async function AdminCategories() {
  await requireAdmin("catalog");
  const cats = await db.category.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { parts: true, suppliers: true } } } });
  return (
    <>
      <PageTitle title="الأقسام" subtitle={`${cats.length} قسم`} />
      <div className="space-y-3">
        <EditRow isNew summary={<span className="font-bold text-gold-700">إضافة قسم جديد</span>}><CategoryForm /></EditRow>
        {cats.map((c) => (
          <EditRow
            key={c.id}
            summary={
              <div className="flex items-center gap-3">
                <span className="grid size-12 place-items-center rounded-xl bg-surface"><PartArt name={c.illustration} className="size-10" /></span>
                <div className="flex-1"><p className="font-bold">{c.name} <span className="text-xs font-normal text-navy-400" dir="ltr">{c.nameEn}</span></p><p className="text-xs text-navy-400">{c._count.parts} قطعة • {c._count.suppliers} مورد مخصص</p></div>
                {!c.active && <Badge tone="gray">موقوف</Badge>}
              </div>
            }
          >
            <CategoryForm c={c} />
          </EditRow>
        ))}
      </div>
    </>
  );
}
