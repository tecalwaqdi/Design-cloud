import type { Metadata } from "next";
import type { CarModel, Make } from "@prisma/client";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { Checkbox, Field, Input } from "@/components/ui/form";
import { SubmitButton } from "@/components/ui/submit";
import { ActionForm } from "@/components/admin/client";
import { EditRow } from "@/components/admin/edit-row";
import { saveMake, saveModel } from "../../../actions";

export const metadata: Metadata = { title: "الماركات والموديلات — الإدارة" };

function MakeForm({ m }: { m?: Make }) {
  return (
    <ActionForm action={saveMake} resetOnSuccess={!m}>
      {m && <input type="hidden" name="id" value={m.id} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label="الاسم" required><Input name="name" defaultValue={m?.name} required /></Field>
        <Field label="بالإنجليزية" required><Input name="nameEn" dir="ltr" defaultValue={m?.nameEn} required /></Field>
        <Field label="بلد المنشأ"><Input name="country" defaultValue={m?.country ?? ""} /></Field>
        <Field label="الترتيب"><Input name="sortOrder" type="number" dir="ltr" defaultValue={m?.sortOrder ?? 0} /></Field>
      </div>
      <div className="flex items-center justify-between"><Checkbox name="active" label="مفعّلة" defaultChecked={m?.active ?? true} /><SubmitButton size="sm" variant="dark">{m ? "حفظ الماركة" : "إضافة"}</SubmitButton></div>
    </ActionForm>
  );
}

function ModelForm({ makeId, m }: { makeId: string; m?: CarModel }) {
  return (
    <ActionForm action={saveModel} resetOnSuccess={!m} className="rounded-xl bg-surface p-3">
      <input type="hidden" name="makeId" value={makeId} />
      {m && <input type="hidden" name="id" value={m.id} />}
      <div className="grid gap-3 sm:grid-cols-5">
        <Field label="الموديل" required><Input name="name" defaultValue={m?.name} required /></Field>
        <Field label="بالإنجليزية" required><Input name="nameEn" dir="ltr" defaultValue={m?.nameEn} required /></Field>
        <Field label="من سنة" required><Input name="yearFrom" type="number" dir="ltr" defaultValue={m?.yearFrom ?? 2015} required /></Field>
        <Field label="إلى سنة" required><Input name="yearTo" type="number" dir="ltr" defaultValue={m?.yearTo ?? new Date().getFullYear()} required /></Field>
        <Field label="المحركات" hint="مفصولة بفاصلة"><Input name="engines" dir="ltr" defaultValue={m?.engines.join(", ")} /></Field>
      </div>
      <div className="flex items-center justify-between"><Checkbox name="active" label="مفعّل" defaultChecked={m?.active ?? true} /><SubmitButton size="sm" variant={m ? "outline" : "dark"}>{m ? "حفظ" : "إضافة موديل"}</SubmitButton></div>
    </ActionForm>
  );
}

export default async function AdminVehicles() {
  await requireAdmin("catalog");
  const makes = await db.make.findMany({ orderBy: { sortOrder: "asc" }, include: { models: { orderBy: { name: "asc" } }, _count: { select: { requests: true } } } });
  return (
    <>
      <PageTitle title="الماركات والموديلات" subtitle={`${makes.length} ماركة • ${makes.reduce((a, m) => a + m.models.length, 0)} موديل`} />
      <div className="space-y-3">
        <EditRow isNew summary={<span className="font-bold text-gold-700">إضافة ماركة</span>}><MakeForm /></EditRow>
        {makes.map((mk) => (
          <EditRow key={mk.id} summary={
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-navy-950 text-xs font-extrabold text-white" dir="ltr">{mk.nameEn.slice(0, 3).toUpperCase()}</span>
              <div className="flex-1"><p className="font-bold">{mk.name}</p><p className="text-xs text-navy-400">{mk.models.length} موديل • {mk._count.requests} طلب</p></div>
              {!mk.active && <Badge tone="gray">موقوفة</Badge>}
            </div>
          }>
            <div className="space-y-4">
              <MakeForm m={mk} />
              <div className="space-y-2">
                <p className="text-sm font-bold">الموديلات</p>
                {mk.models.map((m) => <ModelForm key={m.id} makeId={mk.id} m={m} />)}
                <ModelForm makeId={mk.id} />
              </div>
            </div>
          </EditRow>
        ))}
      </div>
    </>
  );
}
