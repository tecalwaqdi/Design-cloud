import { useState } from "react";
import { api, fmtDate } from "../api";
import { useAuth } from "../auth";
import { Empty, ErrorBox, PageHeader, useLoad } from "../components/ui";
import { CustomerName, WaButton } from "../components/Wa";

const ST: Record<string, [string, string]> = { pending: ["بانتظار المراجعة", "bg-amber-100 text-amber-700"], published: ["منشور", "bg-green-100 text-green-700"], hidden: ["مخفي", "bg-slate-100 text-slate-500"] };

export function ReviewsPage() {
  const { can } = useAuth();
  const [status, setStatus] = useState("pending");
  const { data, error, reload } = useLoad(() => api(`/reviews?${new URLSearchParams(status ? { status } : {})}`), [status]);
  const cfg = useLoad(() => api("/settings/reviews"));
  const [err, setErr] = useState<string | null>(null);
  const act = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try {
      await fn();
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  return (
    <>
      <PageHeader title="التقييمات" subtitle="تقييمات المشترين الموثّقين بعد استلام الطلب، وتقييمات المتجر المستوردة" />
      <ErrorBox error={error ?? err} />
      {cfg.data && (
        <div className="card mb-4 flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.data.autoPublish} onChange={(e) => act(async () => { await api("/settings/reviews", { method: "PUT", body: { ...cfg.data, autoPublish: e.target.checked } }); cfg.reload(); })} /> نشر تلقائي</label>
          <label className="flex items-center gap-2">للتقييمات من
            <select className="input w-auto py-1" value={cfg.data.autoPublishMinRating} onChange={(e) => act(async () => { await api("/settings/reviews", { method: "PUT", body: { ...cfg.data, autoPublishMinRating: Number(e.target.value) } }); cfg.reload(); })}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} نجوم فأعلى</option>)}</select>
          </label>
          <span className="text-slate-500">والأقل تنتظر مراجعتك</span>
        </div>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        {[["pending", "بانتظار المراجعة"], ["published", "منشورة"], ["hidden", "مخفية"], ["", "الكل"]].map(([k, l]) => (
          <button key={k} className={status === k ? "btn-primary" : "btn-ghost"} onClick={() => setStatus(k!)}>{l} {data?.counts?.[k!] ? `(${data.counts[k!]})` : ""}</button>
        ))}
      </div>
      <div className="space-y-3">
        {data?.items.length === 0 && <div className="card"><Empty text="لا توجد تقييمات هنا" /></div>}
        {data?.items.map((r: any) => (
          <div key={r.id} className="card space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <b>{r.customer?.name?.trim() || r.authorName}</b>
              {r.customer && !r.customer.name?.trim() && <CustomerName id={r.customer.id} name={null} editable={can("customers.edit")} onSaved={reload} />}
              {r.customer?.phone && <WaButton phone={r.customer.phone} text={`أهلًا${r.customer.name ? ` ${r.customer.name}` : ""}، شكرًا على تقييمك 🌟`} />}
              <span className="text-amber-500">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></span>
              {r.isVerified && <span className="badge bg-blue-50 text-blue-700">مشتري موثّق</span>}
              <span className={`badge ${ST[r.status]?.[1]}`}>{ST[r.status]?.[0]}</span>
              {r.isFeatured && <span className="badge bg-amber-50 text-amber-700">مميز</span>}
              <span className="ms-auto text-xs text-slate-500">{r.productName ?? "تقييم المتجر"} · {fmtDate(r.createdAt)}{r.source !== "native" ? " · مستورد" : ""}</span>
            </div>
            {r.body && <p className="text-sm">{r.body}</p>}
            <div className="flex gap-2">
              <input className="input text-sm" placeholder="ردّك على العميل (يظهر تحت التقييم)" defaultValue={r.reply ?? ""} onBlur={(e) => e.target.value !== (r.reply ?? "") && act(() => api(`/reviews/${r.id}`, { method: "PATCH", body: { reply: e.target.value || null } }))} />
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              {r.status !== "published" && <button className="text-green-700" onClick={() => act(() => api(`/reviews/${r.id}`, { method: "PATCH", body: { status: "published" } }))}>نشر</button>}
              {r.status !== "hidden" && <button className="text-slate-600" onClick={() => act(() => api(`/reviews/${r.id}`, { method: "PATCH", body: { status: "hidden" } }))}>إخفاء</button>}
              <button className="text-amber-700" onClick={() => act(() => api(`/reviews/${r.id}`, { method: "PATCH", body: { isFeatured: !r.isFeatured } }))}>{r.isFeatured ? "إلغاء التمييز" : "تمييز في الرئيسية"}</button>
              <button className="text-red-600" onClick={() => confirm("حذف التقييم نهائيًا؟") && act(() => api(`/reviews/${r.id}`, { method: "DELETE" }))}>حذف</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
