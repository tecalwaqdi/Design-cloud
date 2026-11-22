import { useState } from "react";
import { api, fmtSar } from "../api";
import { ErrorBox, PageHeader, useLoad } from "../components/ui";

export function ReportsPage() {
  const [days, setDays] = useState(30);
  const { data, error } = useLoad(() => api(`/reports/sales?days=${days}`), [days]);
  const t = data?.totals;
  const max = Math.max(1, ...(data?.daily ?? []).map((d: any) => d.revenue));
  return (
    <>
      <PageHeader title="التقارير" actions={<>
        <select className="input w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[7, 30, 90, 365].map((d) => <option key={d} value={d}>آخر {d} يوم</option>)}</select>
        <a className="btn-ghost" href={`/api/v1/admin/orders-export.csv?days=${days}`}>تصدير الطلبات CSV</a>
      </>} />
      <ErrorBox error={error} />
      {t && (
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          {[["المبيعات", fmtSar(t.revenue)], ["الطلبات المدفوعة", t.orders], ["متوسط الطلب", fmtSar(t.avgOrder)], ["العملاء المشترون", t.customers], ["الخصومات", fmtSar(t.discounts)], ["رسوم الدفع", fmtSar(t.fees)], ["صافي الربح التقديري", fmtSar(t.netProfit)], ["تحويل الطلبات للدفع", `${t.checkoutConversion}%`]].map(([l, v]) => (
            <div key={l as string} className="card"><div className="text-sm text-slate-500">{l}</div><div className="mt-1 text-2xl font-bold">{v}</div></div>
          ))}
        </div>
      )}
      <div className="card mb-6">
        <h2 className="mb-3 font-semibold">المبيعات اليومية</h2>
        {data?.daily.length ? (
          <div className="flex h-48 items-end gap-1" dir="ltr">
            {data.daily.map((d: any) => (
              <div key={d.day} className="group relative flex-1" title={`${d.day}: ${fmtSar(d.revenue)} · ${d.orders} طلب`}>
                <div className="rounded-t bg-brand-500 hover:bg-brand-700" style={{ height: `${Math.max(2, (d.revenue / max) * 180)}px` }} />
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-slate-500">لا توجد مبيعات في هذه الفترة</p>}
      </div>
      <div className="card overflow-x-auto p-0">
        <h2 className="p-4 font-semibold">الأكثر مبيعًا</h2>
        <table className="w-full">
          <thead><tr><th className="th">المنتج</th><th className="th">الكمية</th><th className="th">الإيراد</th></tr></thead>
          <tbody>{data?.topProducts.map((p: any) => <tr key={p.id}><td className="td">{p.name}</td><td className="td">{p.qty}</td><td className="td">{fmtSar(p.revenue)}</td></tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
