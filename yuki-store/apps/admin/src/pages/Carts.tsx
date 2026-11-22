import { useState } from "react";
import { api, fmtDate, fmtSar } from "../api";
import { Empty, ErrorBox, PageHeader, useLoad } from "../components/ui";

export function CartsPage() {
  const { data, error, reload } = useLoad(() => api("/carts/abandoned"));
  const [err, setErr] = useState<string | null>(null);
  const storeUrl = localStorage.getItem("yk_store_url") || location.origin.replace("yuki-admin", "yuki-store");
  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const remind = (customerId: string) =>
    act(async () => {
      const w = window.open("", "_blank");
      const r = await api(`/carts/${customerId}/remind`, { body: { storeUrl } });
      if (w) w.location.href = r.whatsappUrl;
      else location.href = r.whatsappUrl;
    });
  const s = data?.stats;
  return (
    <>
      <PageHeader title="السلات المتروكة" subtitle="سلات عملاء مسجّلين لم يكملوا الشراء" />
      <ErrorBox error={error ?? err} />
      {s && (
        <div className="mb-4 grid gap-4 sm:grid-cols-4">
          <div className="card"><div className="text-sm text-slate-500">سلات مفتوحة</div><div className="text-2xl font-bold">{s.open}</div></div>
          <div className="card"><div className="text-sm text-slate-500">قيمتها</div><div className="text-2xl font-bold">{fmtSar(s.openValue)}</div></div>
          <div className="card"><div className="text-sm text-slate-500">مسترجعة (30 يومًا)</div><div className="text-2xl font-bold text-green-700">{s.recovered30d}</div></div>
          <div className="card"><div className="text-sm text-slate-500">مبيعات مسترجعة</div><div className="text-2xl font-bold text-green-700">{fmtSar(s.recoveredRevenue30d)}</div></div>
        </div>
      )}
      <p className="mb-3 text-xs text-slate-500">زر واتساب يفتح محادثة من رقمك برسالة جاهزة ورابط يعيد السلة كما هي (مجانًا). راعِ موافقة العميل على الرسائل التسويقية.</p>
      <div className="card overflow-x-auto p-0">
        {data?.items.length === 0 ? <Empty text="لا توجد سلات متروكة حاليًا" /> : (
          <table className="w-full">
            <thead><tr><th className="th">العميل</th><th className="th">المنتجات</th><th className="th">القيمة</th><th className="th">آخر نشاط</th><th className="th">التذكير</th><th className="th"></th></tr></thead>
            <tbody>{data?.items.map((r: any) => (
              <tr key={r.customerId}>
                <td className="td">{r.name || "—"}<div className="text-xs text-slate-500" dir="ltr">{r.phone}</div>{r.marketingConsent && <span className="badge bg-green-50 text-green-700">موافق على العروض</span>}</td>
                <td className="td text-sm">{r.items.map((i: any, k: number) => <div key={k}>{i.name} × {i.qty}</div>)}</td>
                <td className="td font-semibold">{fmtSar(r.value)}</td>
                <td className="td text-xs">{fmtDate(r.updatedAt)}</td>
                <td className="td text-xs">{r.remindCount ? `${r.remindCount} مرة · ${fmtDate(r.remindedAt)}` : "—"}{r.coupon && <div className="font-mono" dir="ltr">{r.coupon}</div>}</td>
                <td className="td whitespace-nowrap text-xs">
                  {r.canContact && <button className="rounded bg-green-600 px-2 py-1 text-white" onClick={() => remind(r.customerId)}>واتساب</button>}{" "}
                  {!r.coupon && <button className="text-brand-600" onClick={() => { const v = prompt("نسبة خصم الاسترجاع %", "10"); if (v) act(() => api(`/carts/${r.customerId}/coupon`, { body: { kind: "percent", value: Number(v), days: 3 } })); }}>+ كوبون</button>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
