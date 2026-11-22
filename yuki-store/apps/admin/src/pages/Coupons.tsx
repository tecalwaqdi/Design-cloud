import { useState, type FormEvent } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { Empty, ErrorBox, Field, Modal, PageHeader, useLoad } from "../components/ui";

const EMPTY = { id: "", code: "", kind: "percent", value: 10 as number | "", maxDiscount: "" as number | "", minSubtotal: "" as number | "", startsAt: "", endsAt: "", usageLimit: "" as number | "", perCustomerLimit: "" as number | "", productIds: [] as string[], categoryIds: [] as string[], firstOrderOnly: false, purpose: "general", note: "", isActive: true };
const toInput = (ms: number | null) => (ms ? new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
const num = (v: number | "") => (v === "" ? null : Number(v));

export function CouponsPage() {
  const { data, error, reload } = useLoad(() => api("/coupons"));
  const theme = useLoad<any>(() => api("/settings/theme"));
  const inBar = theme.data?.announcement?.enabled ? theme.data.announcement.coupon : "";
  const [barMsg, setBarMsg] = useState<string | null>(null);
  /** Shows the coupon in the top announcement bar (turns the bar on). */
  const toBar = async (c: any) => {
    const t = theme.data;
    if (!t) return;
    const off = c.kind === "percent" ? `${c.value}%` : `${c.value} ر.س`;
    const ann = { ...(t.announcement ?? {}), enabled: true, coupon: c.code, text: t.announcement?.text?.trim() ? t.announcement.text : `خصم ${off} على طلبك 🎁` };
    try {
      await api("/settings/theme", { method: "PUT", body: { ...t, announcement: ann } });
    } catch (e: any) {
      setBarMsg(e.message);
      return;
    }
    setBarMsg(`ظهر الكود ${c.code} في الشريط الإعلاني (خلال 30 ثانية). تعدّل نص الشريط وألوانه من الإعدادات ← هوية المتجر.`);
    theme.reload();
  };
  const offBar = async () => {
    const t = theme.data;
    await api("/settings/theme", { method: "PUT", body: { ...t, announcement: { ...t.announcement, coupon: "" } } });
    setBarMsg("أُزيل الكود من الشريط الإعلاني.");
    theme.reload();
  };
  const cats = useLoad(() => api("/categories"));
  const [edit, setEdit] = useState<typeof EMPTY | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => edit && setEdit({ ...edit, [k]: e.target.value });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setErr(null);
    const body = {
      code: edit.code, kind: edit.kind, value: Number(edit.value), maxDiscount: num(edit.maxDiscount), minSubtotal: num(edit.minSubtotal),
      startsAt: edit.startsAt ? new Date(edit.startsAt).getTime() : null, endsAt: edit.endsAt ? new Date(edit.endsAt).getTime() : null,
      usageLimit: num(edit.usageLimit), perCustomerLimit: num(edit.perCustomerLimit), productIds: edit.productIds, categoryIds: edit.categoryIds,
      firstOrderOnly: edit.firstOrderOnly, purpose: edit.purpose, note: edit.note, isActive: edit.isActive,
    };
    try {
      if (edit.id) await api(`/coupons/${edit.id}`, { method: "PUT", body });
      else await api("/coupons", { body });
      setEdit(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <>
      <PageHeader title="الكوبونات" subtitle="الاستخدام يُحتسب فقط عند دفع الطلب" actions={<button className="btn-primary" onClick={() => setEdit({ ...EMPTY })}>+ كوبون</button>} />
      <ErrorBox error={error} />
      {barMsg && <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{barMsg}</div>}
      <div className="card overflow-x-auto p-0">
        {data?.length === 0 ? <Empty text="لا توجد كوبونات" /> : (
          <table className="w-full">
            <thead><tr><th className="th">الكود</th><th className="th">الخصم</th><th className="th">الاستخدام</th><th className="th">الإيراد / الخصم الممنوح</th><th className="th">الصلاحية</th><th className="th">الحالة</th><th className="th"></th></tr></thead>
            <tbody>{data?.map((c: any) => (
              <tr key={c.id}>
                <td className="td font-mono font-semibold" dir="ltr">{c.code}{inBar === c.code && <span className="ms-2 rounded-full bg-amber-100 px-2 py-0.5 font-sans text-[11px] font-normal text-amber-800">📣 في الشريط</span>}{c.purpose !== "general" && <div className="text-xs font-normal text-slate-500">{c.purpose === "cart_recovery" ? "استرجاع سلة" : "مؤثر"}</div>}</td>
                <td className="td">{c.kind === "percent" ? `${c.value}%` : fmtSar(c.value)}{c.maxDiscount ? <div className="text-xs text-slate-500">حتى {fmtSar(c.maxDiscount)}</div> : null}</td>
                <td className="td">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                <td className="td text-sm">{fmtSar(c.revenue)}<div className="text-xs text-slate-500">خصم {fmtSar(c.discountGiven)}</div></td>
                <td className="td text-xs">{c.endsAt ? `حتى ${fmtDate(c.endsAt)}` : "بدون انتهاء"}</td>
                <td className="td">{c.isActive ? <span className="badge bg-green-100 text-green-700">فعّال</span> : <span className="badge bg-slate-100 text-slate-500">موقوف</span>}</td>
                <td className="td whitespace-nowrap text-xs">
                  {c.isActive && theme.data && (inBar === c.code ? <button className="text-amber-700" onClick={offBar}>إزالة من الشريط</button> : <button className="text-amber-700" onClick={() => toBar(c)}>📣 اعرضه في الشريط</button>)}{c.isActive && theme.data && " · "}
                  <button className="text-brand-600" onClick={() => setEdit({ ...EMPTY, ...c, maxDiscount: c.maxDiscount ?? "", minSubtotal: c.minSubtotal ?? "", usageLimit: c.usageLimit ?? "", perCustomerLimit: c.perCustomerLimit ?? "", startsAt: toInput(c.startsAt), endsAt: toInput(c.endsAt) })}>تعديل</button>{" · "}
                  <button className="text-red-600" onClick={async () => { if (confirm(`حذف ${c.code}؟ (يُوقف فقط إن كان مستخدمًا)`)) { await api(`/coupons/${c.id}`, { method: "DELETE" }); reload(); } }}>حذف</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "تعديل كوبون" : "كوبون جديد"}>
        {edit && (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={save}>
            <div className="sm:col-span-2"><ErrorBox error={err} /></div>
            <Field label="الكود"><input className="input uppercase" dir="ltr" value={edit.code} onChange={set("code")} required /></Field>
            <Field label="نوع الخصم"><select className="input" value={edit.kind} onChange={set("kind")}><option value="percent">نسبة %</option><option value="fixed">مبلغ ثابت (ريال)</option></select></Field>
            <Field label={edit.kind === "percent" ? "النسبة %" : "المبلغ (ريال)"}><input className="input" type="number" step="0.01" min="0" value={edit.value} onChange={set("value")} required /></Field>
            {edit.kind === "percent" && <Field label="أقصى خصم (ريال)"><input className="input" type="number" min="0" value={edit.maxDiscount} onChange={set("maxDiscount")} /></Field>}
            <Field label="الحد الأدنى للطلب (ريال)"><input className="input" type="number" min="0" value={edit.minSubtotal} onChange={set("minSubtotal")} /></Field>
            <Field label="عدد مرات الاستخدام الكلي"><input className="input" type="number" min="1" value={edit.usageLimit} onChange={set("usageLimit")} /></Field>
            <Field label="لكل عميل"><input className="input" type="number" min="1" value={edit.perCustomerLimit} onChange={set("perCustomerLimit")} /></Field>
            <Field label="يبدأ"><input className="input" type="datetime-local" value={edit.startsAt} onChange={set("startsAt")} /></Field>
            <Field label="ينتهي"><input className="input" type="datetime-local" value={edit.endsAt} onChange={set("endsAt")} /></Field>
            <Field label="الغرض"><select className="input" value={edit.purpose} onChange={set("purpose")}><option value="general">عام</option><option value="influencer">مؤثر / تسويق بالعمولة</option><option value="cart_recovery">استرجاع سلة</option></select></Field>
            <div className="sm:col-span-2">
              <div className="label">يقتصر على الأقسام (اختياري)</div>
              <div className="flex flex-wrap gap-3">{cats.data?.map((c: any) => (
                <label key={c.id} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={edit.categoryIds.includes(c.id)} onChange={(e) => setEdit({ ...edit, categoryIds: e.target.checked ? [...edit.categoryIds, c.id] : edit.categoryIds.filter((x) => x !== c.id) })} />{c.nameAr}</label>
              ))}</div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.firstOrderOnly} onChange={(e) => setEdit({ ...edit, firstOrderOnly: e.target.checked })} /> للطلب الأول فقط</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> فعّال</label>
            <div className="sm:col-span-2"><Field label="ملاحظة داخلية"><input className="input" value={edit.note} onChange={set("note")} /></Field></div>
            <div className="flex justify-end sm:col-span-2"><button className="btn-primary">حفظ</button></div>
          </form>
        )}
      </Modal>
    </>
  );
}
