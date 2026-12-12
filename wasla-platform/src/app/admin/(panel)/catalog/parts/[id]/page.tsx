import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, ExternalLink } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, CardHeader } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { ActionButton, ActionForm, IllustrationPicker, ImageInput } from "@/components/admin/client";
import { savePart, deletePart } from "../../../../actions";

export const metadata: Metadata = { title: "تحرير قطعة — الإدارة" };

const positions = [{ v: "", l: "غير محدد" }, ...["أمامي", "خلفي", "يمين", "يسار", "أمامي يمين", "أمامي يسار", "علوي", "سفلي"].map((v) => ({ v, l: v }))];

export default async function EditPart({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin("catalog");
  const { id } = await params;
  const { saved } = await searchParams;
  const isNew = id === "new";
  const [part, categories] = await Promise.all([isNew ? null : db.part.findUnique({ where: { id } }), db.category.findMany({ orderBy: { sortOrder: "asc" } })]);
  if (!isNew && !part) notFound();
  const usedPositions = await db.part.findMany({ distinct: ["position"], select: { position: true }, where: { position: { not: null } } });
  const posOptions = [...positions, ...usedPositions.filter((u) => u.position && !positions.some((p) => p.v === u.position)).map((u) => ({ v: u.position!, l: u.position! }))];
  return (
    <>
      <Link href="/admin/catalog/parts" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-navy-900"><ArrowRight className="size-4" /> القطع</Link>
      <PageTitle
        title={isNew ? "قطعة جديدة" : part!.name}
        subtitle={saved ? "تم الحفظ" : undefined}
        action={!isNew && (
          <>
            <Link href={`/parts/${part!.slug}`} target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-navy-200 px-3 text-sm font-semibold"><ExternalLink className="size-4" /> عرض في الموقع</Link>
            <ActionButton variant="danger" run={deletePart.bind(null, part!.id)} confirm="حذف القطعة؟ (إن كانت مستخدمة في طلبات فسيتم إيقافها فقط)">حذف</ActionButton>
          </>
        )}
      />
      <ActionForm action={savePart}>
        {part && <input type="hidden" name="id" value={part.id} />}
        <div className="grid gap-6 xl:grid-cols-[1fr_440px]">
          <Card>
            <CardHeader title="البيانات" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="الاسم بالعربية" required><Input name="name" defaultValue={part?.name} required /></Field>
              <Field label="الاسم بالإنجليزية" required><Input name="nameEn" dir="ltr" defaultValue={part?.nameEn} required /></Field>
              <Field label="القسم" required>
                <Select name="categoryId" defaultValue={part?.categoryId ?? ""} required>
                  <option value="" disabled>اختر</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="الموضع">
                <Select name="position" defaultValue={part?.position ?? ""}>
                  {posOptions.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}
                </Select>
              </Field>
              <Field label="المسميات والمرادفات" hint="افصل بينها بفاصلة — تُستخدم في البحث (مثال: فحمات، تيل، بريك باد)" className="sm:col-span-2">
                <Textarea name="synonyms" defaultValue={part?.synonyms.join("، ")} className="min-h-20" />
              </Field>
              <Field label="الوصف" className="sm:col-span-2"><Textarea name="description" defaultValue={part?.description ?? ""} /></Field>
              <Field label="المعرّف في الرابط (slug)" hint="يُولد تلقائيًا من الاسم الإنجليزي"><Input name="slug" dir="ltr" defaultValue={part?.slug ?? ""} /></Field>
              <Field label="الترتيب"><Input name="sortOrder" type="number" dir="ltr" defaultValue={part?.sortOrder ?? 0} /></Field>
              <Checkbox name="active" label="مفعّلة في الكتالوج" defaultChecked={part?.active ?? true} />
              <Checkbox name="popular" label="ضمن الأكثر طلبًا" defaultChecked={part?.popular} />
            </div>
          </Card>
          <div className="space-y-6">
            <Card>
              <CardHeader title="الرسم التوضيحي" subtitle="يظهر عند عدم وجود صورة" />
              <div className="p-5"><IllustrationPicker name="illustration" defaultValue={part?.illustration} /></div>
            </Card>
            <Card>
              <CardHeader title="صورة حقيقية (اختياري)" subtitle="JPG / PNG / WEBP حتى 5MB" />
              <div className="p-5"><ImageInput name="image" current={part?.imageUrl} /></div>
            </Card>
          </div>
        </div>
        <div className="sticky bottom-4 z-10 flex justify-end"><SubmitButton size="lg" variant="dark" className="shadow-lift">{isNew ? "إضافة القطعة" : "حفظ"}</SubmitButton></div>
      </ActionForm>
    </>
  );
}
