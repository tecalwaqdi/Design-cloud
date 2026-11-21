import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, fmtSar } from "../api";
import { useAuth } from "../auth";
import { Empty, ErrorBox, PageHeader, useLoad } from "../components/ui";

export const TYPE_LABEL: Record<string, string> = { digital_code: "رقمي (أكواد/حسابات)", service: "خدمة", physical: "مادي", bundle: "باقة", subscription: "اشتراك متكرر", gift_card: "بطاقة هدية" };
export const STATUS: Record<string, [string, string]> = {
  active: ["منشور", "bg-green-100 text-green-700"],
  draft: ["مسودة", "bg-slate-100 text-slate-600"],
  hidden: ["مخفي", "bg-amber-100 text-amber-700"],
  archived: ["مؤرشف", "bg-slate-200 text-slate-500"],
};

export function ProductsPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [trash, setTrash] = useState(false);
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const { data, error, reload } = useLoad(() => api(`/products?${new URLSearchParams({ q, status, page: String(page), ...(trash ? { trash: "1" } : {}) })}`), [q, status, page, trash]);

  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      setSel([]);
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <>
      <PageHeader title="المنتجات" subtitle={data ? `${data.total} منتج` : ""} actions={can("products.edit") && <Link className="btn-primary" to="/products/new">+ منتج جديد</Link>} />
      <ErrorBox error={error ?? err} />
      <div className="card mb-4 flex flex-wrap gap-3">
        <input className="input max-w-xs" placeholder="بحث بالاسم أو SKU" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} />
        <select className="input w-auto" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))}>
          <option value="">كل الحالات</option>
          {Object.entries(STATUS).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={trash} onChange={(e) => setTrash(e.target.checked)} /> المحذوفات</label>
        {sel.length > 0 && can("products.edit") && !trash && (
          <div className="flex flex-wrap items-center gap-2 border-s ps-3">
            <span className="text-sm text-slate-500">{sel.length} محدد:</span>
            <button className="btn-ghost" onClick={() => act(() => api("/products/bulk", { body: { ids: sel, status: "active" } }))}>نشر</button>
            <button className="btn-ghost" onClick={() => act(() => api("/products/bulk", { body: { ids: sel, status: "hidden" } }))}>إخفاء</button>
            <button className="btn-ghost" onClick={() => {
              const v = prompt("نسبة تعديل السعر (مثال: 10 للزيادة، ‎-15 للتخفيض)");
              if (v && !isNaN(Number(v))) act(() => api("/products/bulk", { body: { ids: sel, pricePercent: Number(v) } }));
            }}>تعديل السعر %</button>
          </div>
        )}
      </div>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text="لا توجد منتجات" /> : (
          <table className="w-full">
            <thead><tr>
              <th className="th w-8"><input type="checkbox" checked={!!data && sel.length === data.items.length && sel.length > 0} onChange={(e) => setSel(e.target.checked ? data.items.map((p: any) => p.id) : [])} /></th>
              <th className="th">المنتج</th><th className="th">النوع</th><th className="th">السعر</th><th className="th">الحالة</th><th className="th">التسليم</th><th className="th"></th>
            </tr></thead>
            <tbody>
              {data?.items.map((p: any) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="td"><input type="checkbox" checked={sel.includes(p.id)} onChange={(e) => setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))} /></td>
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {p.images[0] ? <img src={p.images[0].url} className="h-10 w-10 rounded object-cover" alt="" /> : <div className="h-10 w-10 rounded bg-slate-100" />}
                      <div>
                        <Link to={`/products/${p.id}`} className="font-medium hover:text-brand-600">{p.nameAr}</Link>
                        {p.sku && <div className="text-xs text-slate-400" dir="ltr">{p.sku}</div>}
                      </div>
                    </div>
                  </td>
                  <td className="td text-slate-600">{TYPE_LABEL[p.type]}</td>
                  <td className="td">{fmtSar(p.price)}{p.compareAtPrice && <div className="text-xs text-slate-400 line-through">{fmtSar(p.compareAtPrice)}</div>}</td>
                  <td className="td"><span className={`badge ${STATUS[p.status]?.[1]}`}>{STATUS[p.status]?.[0]}</span></td>
                  <td className="td text-slate-600">{p.deliveryMode === "automatic" ? "آلي" : p.deliveryMode === "manual" ? "يدوي" : "—"}</td>
                  <td className="td whitespace-nowrap text-xs">
                    {trash ? (
                      <>
                        <button className="text-brand-600" onClick={() => act(() => api(`/products/${p.id}/restore`, { body: {} }))}>استرجاع</button>
                        {" · "}
                        <button className="text-red-600" onClick={() => confirm("حذف نهائي؟ لا يمكن التراجع") && act(() => api(`/products/${p.id}?permanent=1`, { method: "DELETE" }))}>حذف نهائي</button>
                      </>
                    ) : (
                      <>
                        {can("products.edit") && <button className="text-brand-600" onClick={() => act(async () => { const r = await api(`/products/${p.id}/duplicate`, { body: {} }); nav(`/products/${r.id}`); })}>نسخ</button>}
                        {can("products.delete") && <>{" · "}<button className="text-red-600" onClick={() => confirm(`نقل "${p.nameAr}" للمحذوفات؟`) && act(() => api(`/products/${p.id}`, { method: "DELETE" }))}>حذف</button></>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {data && data.total > data.perPage && (
        <div className="mt-4 flex justify-center gap-2">
          <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>السابق</button>
          <span className="px-3 py-2 text-sm">صفحة {page} من {Math.ceil(data.total / data.perPage)}</span>
          <button className="btn-ghost" disabled={page * data.perPage >= data.total} onClick={() => setPage(page + 1)}>التالي</button>
        </div>
      )}
    </>
  );
}
