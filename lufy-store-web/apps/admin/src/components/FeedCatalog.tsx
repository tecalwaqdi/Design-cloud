import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { mediaSrc, storeOrigin } from "./ImageUpload";

type Data = { hiddenProducts: string[]; hiddenCategories: string[]; categories: { id: string; name: string; isActive: boolean }[]; products: { id: string; name: string; image: string | null; categoryIds: string[] }[] };

/** Choose which products/categories go to the ad-platform catalogue feed (they stay on sale in the store). */
export function FeedCatalog() {
  const [d, setD] = useState<Data | null>(null);
  const [hp, setHp] = useState<Set<string>>(new Set());
  const [hc, setHc] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api<Data>("/marketing/feed").then((r) => { setD(r); setHp(new Set(r.hiddenProducts)); setHc(new Set(r.hiddenCategories)); }).catch((e) => setMsg({ ok: false, t: e.message }));
  }, []);

  const catHidden = (p: Data["products"][number]) => p.categoryIds.some((id) => hc.has(id));
  const shown = useMemo(() => (d ? d.products.filter((p) => !hp.has(p.id) && !catHidden(p)).length : 0), [d, hp, hc]);
  const list = useMemo(() => (d ? d.products.filter((p) => !q || p.name.includes(q)) : []), [d, q]);
  const toggle = (set: Set<string>, upd: (s: Set<string>) => void, id: string) => { const n = new Set(set); n.has(id) ? n.delete(id) : n.add(id); upd(n); setDirty(true); };

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      await api("/marketing/feed", { method: "PUT", body: { hiddenProducts: [...hp], hiddenCategories: [...hc] } });
      setDirty(false); setMsg({ ok: true, t: "تم الحفظ. يتحدّث كتالوج تيك توك في السحب القادم (كل ساعة)." });
    } catch (e) { setMsg({ ok: false, t: (e as Error).message }); } finally { setBusy(false); }
  };

  const feedUrl = `${storeOrigin()}/feeds/products.csv`;
  return (
    <div className="card mt-4">
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <div className="font-semibold">كتالوج الإعلانات</div>
        {d && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">{shown} من {d.products.length} منتج في الكتالوج</span>}
      </div>
      <p className="mb-3 text-sm text-slate-500">اختر ما يظهر في إعلانات تيك توك وغيرها. المنتج المخفي من هنا يبقى معروضًا ويُباع في المتجر عادي.</p>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs">
        <span className="text-slate-500">رابط الكتالوج:</span>
        <code dir="ltr" className="select-all">{feedUrl}</code>
        <button type="button" className="text-teal-700 underline" onClick={() => navigator.clipboard?.writeText(feedUrl)}>نسخ</button>
      </div>
      {!d ? (
        <div className="py-6 text-center text-sm text-slate-400">{msg?.t || "جارٍ التحميل…"}</div>
      ) : (
        <>
          <div className="mb-2 text-sm font-medium text-slate-700">الأقسام</div>
          <div className="mb-4 flex flex-wrap gap-2">
            {d.categories.map((c) => {
              const off = hc.has(c.id);
              return (
                <button key={c.id} type="button" onClick={() => toggle(hc, setHc, c.id)} className={`rounded-full border px-3 py-1 text-sm ${off ? "border-red-200 bg-red-50 text-red-600 line-through" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`} title={off ? "مخفي من الإعلانات — اضغط للإظهار" : "ظاهر في الإعلانات — اضغط للإخفاء"}>
                  {off ? "🚫 " : "✓ "}{c.name}
                </button>
              );
            })}
          </div>
          <div className="mb-2 flex items-center gap-2">
            <div className="text-sm font-medium text-slate-700">المنتجات</div>
            <input className="input ms-auto max-w-xs" placeholder="بحث باسم المنتج" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="max-h-[420px] divide-y overflow-auto rounded-lg border">
            {list.map((p) => {
              const byCat = catHidden(p);
              const off = hp.has(p.id) || byCat;
              return (
                <label key={p.id} className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-sm ${off ? "bg-slate-50 text-slate-400" : ""}`}>
                  <input type="checkbox" checked={!off} disabled={byCat} onChange={() => toggle(hp, setHp, p.id)} />
                  {p.image ? <img src={mediaSrc(p.image)} alt="" className="h-9 w-9 rounded object-cover" /> : <span className="h-9 w-9 rounded bg-slate-100" />}
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="text-xs">{byCat ? "مخفي مع القسم" : off ? "مخفي من الإعلانات" : "في الكتالوج"}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <button className="btn-primary" disabled={busy || !dirty} onClick={save}>{busy ? "جارٍ الحفظ…" : "حفظ"}</button>
            {msg && <span className={`text-sm ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>{msg.t}</span>}
          </div>
        </>
      )}
    </div>
  );
}
