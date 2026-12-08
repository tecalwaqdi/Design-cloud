import { useState } from "react";
import { Link } from "react-router-dom";
import { api, fmtDate, fmtSar } from "../api";
import { Empty, ErrorBox, PageHeader, useLoad } from "../components/ui";
import { WaButton } from "../components/Wa";

export const ORDER_STATUS: Record<string, [string, string]> = {
  pending_payment: ["بانتظار الدفع", "bg-amber-100 text-amber-700"],
  paid: ["مدفوع", "bg-blue-100 text-blue-700"],
  processing: ["بانتظار التسليم", "bg-violet-100 text-violet-700"],
  delivered: ["تم التسليم", "bg-green-100 text-green-700"],
  cancelled: ["ملغى", "bg-slate-100 text-slate-500"],
  refunded: ["مسترد", "bg-red-100 text-red-700"],
  expired: ["منتهي", "bg-slate-100 text-slate-500"],
};

export function OrdersPage() {
  const [status, setStatus] = useState(() => new URLSearchParams(location.search).get("status") ?? "");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data, error } = useLoad(() => api(`/orders?${new URLSearchParams({ status, q, page: String(page) })}`), [status, q, page]);
  return (
    <>
      <PageHeader title="الطلبات" subtitle={data ? `${data.total} طلب` : ""} />
      <ErrorBox error={error} />
      <div className="mb-4 flex flex-wrap gap-2">
        <button className={status === "" ? "btn-primary" : "btn-ghost"} onClick={() => (setStatus(""), setPage(1))}>الكل</button>
        {Object.entries(ORDER_STATUS).map(([k, [l]]) => (
          <button key={k} className={status === k ? "btn-primary" : "btn-ghost"} onClick={() => (setStatus(k), setPage(1))}>
            {l} {data?.counts?.[k] ? <span className="rounded-full bg-black/10 px-1.5 text-xs">{data.counts[k]}</span> : null}
          </button>
        ))}
      </div>
      <div className="card mb-4"><input className="input max-w-xs" placeholder="رقم الطلب" value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} /></div>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text="لا توجد طلبات" /> : (
          <table className="w-full">
            <thead><tr><th className="th">الطلب</th><th className="th">العميل</th><th className="th">الإجمالي</th><th className="th">الحالة</th><th className="th">التاريخ</th></tr></thead>
            <tbody>
              {data?.items.map((o: any) => (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="td font-semibold"><Link className="text-brand-600" to={`/orders/${o.id}`}>#{o.number}</Link></td>
                  <td className="td">{o.customer.name || <span className="text-slate-400">بدون اسم</span>}<div className="mt-0.5 flex items-center gap-2"><span className="text-xs text-slate-400" dir="ltr">{o.customer.phone}</span><WaButton phone={o.customer.phone} text={`أهلًا${o.customer.name ? ` ${o.customer.name}` : ""}، بخصوص طلبك رقم #${o.number}`} /></div></td>
                  <td className="td">{fmtSar(o.total)}</td>
                  <td className="td"><span className={`badge ${ORDER_STATUS[o.status]?.[1]}`}>{ORDER_STATUS[o.status]?.[0]}</span></td>
                  <td className="td text-xs">{fmtDate(o.createdAt)}</td>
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
    </>
  );
}
