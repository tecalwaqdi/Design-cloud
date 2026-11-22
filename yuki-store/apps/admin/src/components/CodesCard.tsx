import { useState } from "react";
import { api, fmtDate } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, useLoad } from "./ui";

/** Digital code stock for a product: bulk import (dedup), counts, reveal (audited), void. */
export function CodesCard({ productId }: { productId: string }) {
  const { can } = useAuth();
  const { data, reload } = useLoad(() => (can("codes.view") ? api(`/products/${productId}/codes`) : Promise.resolve(null)), [productId]);
  const [text, setText] = useState("");
  const [block, setBlock] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [shown, setShown] = useState<Record<string, string>>({});
  if (!can("codes.view")) return null;

  const add = async () => {
    setErr(null);
    setMsg(null);
    try {
      const r = await api(`/products/${productId}/codes`, { body: { text, separator: block ? "block" : "line" } });
      setMsg(`أُضيف ${r.added} — تم تجاهل ${r.duplicates} مكرر${r.unblockedOrders ? ` — تم تسليم ${r.unblockedOrders} طلب كان بانتظار المخزون` : ""}`);
      setText("");
      reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };

  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-semibold">مخزون الأكواد (للتسليم الآلي)</div>
        <div className="flex gap-2 text-xs">
          <span className="badge bg-green-100 text-green-700">متاح {data?.counts?.available ?? 0}</span>
          <span className="badge bg-slate-100 text-slate-600">مُسلَّم {data?.counts?.delivered ?? 0}</span>
        </div>
      </div>
      <ErrorBox error={err} />
      {msg && <div className="rounded bg-green-50 p-2 text-sm text-green-700">{msg}</div>}
      {can("products.edit") && (
        <>
          <textarea className="input min-h-28 font-mono text-xs" dir="ltr" placeholder={block ? "حساب 1\n---\nحساب 2" : "كود في كل سطر"} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={block} onChange={(e) => setBlock(e.target.checked)} /> عناصر متعددة الأسطر (افصل بينها بـ ---)</label>
            <button type="button" className="btn-primary" disabled={!text.trim()} onClick={add}>إضافة للمخزون</button>
          </div>
          <p className="text-xs text-slate-500">تُشفَّر الأكواد فور حفظها، ويُرفض أي كود مكرر تلقائيًا.</p>
        </>
      )}
      {data?.items?.length > 0 && (
        <div className="max-h-64 overflow-y-auto rounded border">
          <table className="w-full text-xs">
            <tbody>
              {data.items.map((k: any) => (
                <tr key={k.id} className="border-t">
                  <td className="px-2 py-1 font-mono" dir="ltr">{shown[k.id] ?? k.preview}</td>
                  <td className="px-2 py-1">{k.status === "available" ? "متاح" : k.status === "delivered" ? `مُسلَّم ${fmtDate(k.deliveredAt)}` : "ملغى"}</td>
                  <td className="whitespace-nowrap px-2 py-1">
                    {can("codes.reveal") && !shown[k.id] && <button type="button" className="text-brand-600" onClick={async () => { const r = await api(`/codes/${k.id}/reveal`, { body: {} }); setShown((s) => ({ ...s, [k.id]: r.data })); }}>كشف</button>}
                    {k.status === "available" && can("products.edit") && <>{" · "}<button type="button" className="text-red-600" onClick={async () => { if (confirm("إلغاء هذا الكود من المخزون؟")) { await api(`/codes/${k.id}`, { method: "DELETE" }); reload(); } }}>إلغاء</button></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
