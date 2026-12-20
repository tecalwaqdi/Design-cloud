import { useState, type FormEvent } from "react";
import { api, fmtDate } from "../api";
import { Empty, ErrorBox, Field, Modal, Notice, PageHeader, useLoad } from "../components/ui";

const EMPTY = { id: "", title: "", slug: "", content: "", status: "draft", showInFooter: true, sortOrder: 0, seoTitle: "", seoDescription: "" };

export function PagesPage() {
  const { data, error, reload } = useLoad(() => api("/pages"));
  const [edit, setEdit] = useState<typeof EMPTY | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setErr(null);
    const { id, ...rest } = edit;
    const body = { ...rest, slug: rest.slug || undefined, sortOrder: Number(rest.sortOrder) };
    try {
      if (id) await api(`/pages/${id}`, { method: "PUT", body });
      else await api("/pages", { body });
      setEdit(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => edit && setEdit({ ...edit, [k]: e.target.value });

  return (
    <>
      <PageHeader title="الصفحات والسياسات" subtitle="الصفحات المنشورة تظهر في تذييل المتجر وقائمته" actions={<>
        <button className="btn-ghost" onClick={() => act(() => api("/pages/starters", { body: {} }))}>إنشاء الصفحات الأساسية</button>
        <button className="btn-primary" onClick={() => setEdit({ ...EMPTY })}>+ صفحة</button>
      </>} />
      <Notice>نظام التجارة الإلكترونية يتطلب سياسة الخصوصية، وسياسة الاسترجاع، والشروط، وبيانات التواصل. زر «إنشاء الصفحات الأساسية» يضيف مسودات بعناوين مقترحة، فراجع النص وعدّله ثم انشره.</Notice>
      <ErrorBox error={error ?? (edit ? null : err)} />
      <div className="card overflow-x-auto p-0">
        {data?.length === 0 ? <Empty text="لا توجد صفحات" /> : (
          <table className="w-full">
            <thead><tr><th className="th">العنوان</th><th className="th">الرابط</th><th className="th">الحالة</th><th className="th">آخر تعديل</th><th className="th"></th></tr></thead>
            <tbody>
              {data?.map((p: any) => (
                <tr key={p.id}>
                  <td className="td font-medium">{p.title}</td>
                  <td className="td text-xs text-slate-500" dir="ltr">/pages/{p.slug}</td>
                  <td className="td">{p.status === "published" ? <span className="badge bg-green-100 text-green-700">منشورة</span> : <span className="badge bg-slate-100 text-slate-600">مسودة</span>}</td>
                  <td className="td text-xs">{fmtDate(p.updatedAt)}</td>
                  <td className="td whitespace-nowrap text-xs">
                    <button className="text-brand-600" onClick={() => setEdit({ ...EMPTY, ...p })}>تعديل</button>{" · "}
                    <button className="text-red-600" onClick={() => confirm(`حذف "${p.title}"؟`) && act(() => api(`/pages/${p.id}`, { method: "DELETE" }))}>حذف</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "تعديل صفحة" : "صفحة جديدة"}>
        {edit && (
          <form className="space-y-4" onSubmit={save}>
            <ErrorBox error={err} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="العنوان"><input className="input" value={edit.title} onChange={set("title")} required /></Field>
              <Field label="الرابط" hint="مثال: privacy"><input className="input" dir="ltr" value={edit.slug} onChange={set("slug")} /></Field>
            </div>
            <Field label="المحتوى" hint="نص عادي، والأسطر الجديدة تظهر كما هي"><textarea className="input min-h-72" value={edit.content} onChange={set("content")} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="الحالة"><select className="input" value={edit.status} onChange={set("status")}><option value="draft">مسودة</option><option value="published">منشورة</option></select></Field>
              <Field label="الترتيب"><input className="input" type="number" value={edit.sortOrder} onChange={set("sortOrder")} /></Field>
              <label className="mt-6 flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.showInFooter} onChange={(e) => setEdit({ ...edit, showInFooter: e.target.checked })} /> إظهار في التذييل</label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="عنوان SEO"><input className="input" value={edit.seoTitle} onChange={set("seoTitle")} /></Field>
              <Field label="وصف SEO"><input className="input" value={edit.seoDescription} onChange={set("seoDescription")} /></Field>
            </div>
            <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setEdit(null)}>إلغاء</button><button className="btn-primary">حفظ</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
