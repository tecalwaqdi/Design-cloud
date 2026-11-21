import { useState } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { useAuth } from "../auth";
import { Empty, ErrorBox, Modal, PageHeader, useLoad } from "../components/ui";

export function CustomersPage() {
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(() => api(`/customers?${new URLSearchParams({ q, page: String(page) })}`), [q, page]);
  const [open, setOpen] = useState<any>(null);
  const [notes, setNotes] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const view = async (id: string) => {
    const c = await api(`/customers/${id}`);
    setOpen(c);
    setNotes(c.notes ?? "");
  };
  const patch = async (body: object) => {
    setErr(null);
    try {
      await api(`/customers/${open.id}`, { method: "PATCH", body });
      setOpen(null);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <>
      <PageHeader title="العملاء" subtitle={data ? `${data.total} عميل` : ""} />
      <ErrorBox error={error} />
      <div className="card mb-4"><input className="input max-w-sm" placeholder={can("customers.pii") ? "بحث بالاسم أو الجوال" : "بحث بالاسم"} value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} /></div>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text="لا يوجد عملاء بعد. يُنشأ حساب العميل عند أول تسجيل دخول برقم الجوال" /> : (
          <table className="w-full">
            <thead><tr><th className="th">العميل</th><th className="th">الجوال</th><th className="th">الرصيد</th><th className="th">آخر دخول</th><th className="th">التسجيل</th><th className="th"></th></tr></thead>
            <tbody>
              {data?.items.map((c: any) => (
                <tr key={c.id}>
                  <td className="td font-medium">{c.name || "—"} {c.isBlocked && <span className="badge bg-red-100 text-red-700">موقوف</span>}</td>
                  <td className="td" dir="ltr">{c.phone}</td>
                  <td className="td">{fmtSar(c.walletHalalas / 100)}</td>
                  <td className="td text-xs">{fmtDate(c.lastLoginAt)}</td>
                  <td className="td text-xs">{fmtDate(c.createdAt)}</td>
                  <td className="td"><button className="text-xs text-brand-600" onClick={() => view(c.id)}>عرض</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && data.total > data.perPage && (
        <div className="mt-4 flex justify-center gap-2">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
          <button className="btn-ghost" disabled={page * data.perPage >= data.total} onClick={() => setPage(page + 1)}>التالي</button>
        </div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name || "عميل"}>
        {open && (
          <div className="space-y-4 text-sm">
            <ErrorBox error={err} />
            <dl className="grid grid-cols-2 gap-3">
              <dt className="text-slate-500">الجوال</dt><dd dir="ltr" className="text-end">{open.phone}</dd>
              <dt className="text-slate-500">البريد</dt><dd>{open.email || "—"}</dd>
              <dt className="text-slate-500">رمز الإحالة</dt><dd>{open.referralCode}</dd>
              <dt className="text-slate-500">النقاط</dt><dd>{open.points}</dd>
              <dt className="text-slate-500">موافقات التسويق</dt><dd>{[open.marketingWhatsapp && "واتساب", open.marketingSms && "SMS", open.marketingEmail && "بريد"].filter(Boolean).join("، ") || "لا يوجد"}</dd>
            </dl>
            {can("customers.edit") && (
              <>
                <label className="block"><span className="label">ملاحظات داخلية</span><textarea className="input" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
                <div className="flex justify-between">
                  <button className={open.isBlocked ? "btn-ghost" : "btn-danger"} onClick={() => patch({ isBlocked: !open.isBlocked })}>{open.isBlocked ? "رفع الإيقاف" : "إيقاف الحساب"}</button>
                  <button className="btn-primary" onClick={() => patch({ notes })}>حفظ الملاحظات</button>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
