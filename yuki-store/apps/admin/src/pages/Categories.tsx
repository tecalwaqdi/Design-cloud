import { useState, type FormEvent } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { Empty, ErrorBox, Field, Modal, PageHeader, useLoad } from "../components/ui";
import { ImageUpload } from "../components/ImageUpload";

const EMPTY = { id: "", nameAr: "", nameEn: "", slug: "", parentId: "", description: "", imageUrl: "", sortOrder: 0, isActive: true, seoTitle: "", seoDescription: "" };

export function CategoriesPage() {
  const { can } = useAuth();
  const { data, error, reload } = useLoad(() => api("/categories"));
  const [edit, setEdit] = useState<typeof EMPTY | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    setErr(null);
    const { id, ...rest } = edit;
    const body = { ...rest, slug: rest.slug || undefined, parentId: rest.parentId || null, sortOrder: Number(rest.sortOrder) };
    try {
      if (id) await api(`/categories/${id}`, { method: "PATCH", body });
      else await api("/categories", { body });
      setEdit(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  }
  const remove = async (c: any) => {
    if (!confirm(`حذف القسم "${c.nameAr}"؟ المنتجات لن تُحذف`)) return;
    try {
      await api(`/categories/${c.id}`, { method: "DELETE" });
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => edit && setEdit({ ...edit, [k]: e.target.value });

  return (
    <>
      <PageHeader title="الأقسام" actions={can("categories.edit") && <button className="btn-primary" onClick={() => setEdit({ ...EMPTY })}>+ قسم جديد</button>} />
      <ErrorBox error={error ?? (edit ? null : err)} />
      <div className="card overflow-x-auto p-0">
        {data?.length === 0 ? <Empty text="لا توجد أقسام" /> : (
          <table className="w-full">
            <thead><tr><th className="th">القسم</th><th className="th">الرابط</th><th className="th">المنتجات</th><th className="th">الترتيب</th><th className="th">الحالة</th><th className="th"></th></tr></thead>
            <tbody>
              {data?.map((c: any) => (
                <tr key={c.id}>
                  <td className="td font-medium">{c.parentId && <span className="text-slate-400">↳ </span>}{c.nameAr}</td>
                  <td className="td text-xs text-slate-500" dir="ltr">/c/{c.slug}</td>
                  <td className="td">{c.productsCount}</td>
                  <td className="td">{c.sortOrder}</td>
                  <td className="td">{c.isActive ? <span className="badge bg-green-100 text-green-700">ظاهر</span> : <span className="badge bg-slate-100 text-slate-500">مخفي</span>}</td>
                  <td className="td whitespace-nowrap text-xs">
                    {can("categories.edit") && <>
                      <button className="text-brand-600" onClick={() => setEdit({ ...EMPTY, ...c, parentId: c.parentId ?? "" })}>تعديل</button>{" · "}
                      <button className="text-red-600" onClick={() => remove(c)}>حذف</button>
                    </>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "تعديل قسم" : "قسم جديد"}>
        {edit && (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
            <div className="sm:col-span-2"><ErrorBox error={err} /></div>
            <Field label="الاسم (عربي)"><input className="input" value={edit.nameAr} onChange={set("nameAr")} required /></Field>
            <Field label="الاسم (إنجليزي)"><input className="input" dir="ltr" value={edit.nameEn} onChange={set("nameEn")} /></Field>
            <Field label="الرابط" hint="يُولَّد تلقائيًا إن تُرك فارغًا"><input className="input" dir="ltr" value={edit.slug} onChange={set("slug")} /></Field>
            <Field label="القسم الأب">
              <select className="input" value={edit.parentId} onChange={set("parentId")}>
                <option value="">— بدون —</option>
                {data?.filter((c: any) => c.id !== edit.id).map((c: any) => <option key={c.id} value={c.id}>{c.nameAr}</option>)}
              </select>
            </Field>
            <Field label="صورة القسم (تظهر في الدائرة)"><ImageUpload value={edit.imageUrl} maxSide={400} onChange={(url) => setEdit({ ...edit, imageUrl: url })} /></Field>
            <Field label="الترتيب"><input className="input" type="number" value={edit.sortOrder} onChange={set("sortOrder")} /></Field>
            <div className="sm:col-span-2"><Field label="الوصف"><textarea className="input" value={edit.description} onChange={set("description")} /></Field></div>
            <Field label="عنوان SEO"><input className="input" value={edit.seoTitle} onChange={set("seoTitle")} /></Field>
            <Field label="وصف SEO"><input className="input" value={edit.seoDescription} onChange={set("seoDescription")} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> ظاهر في المتجر</label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>إلغاء</button>
              <button className="btn-primary">حفظ</button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
