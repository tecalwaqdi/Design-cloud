import { api } from "../api";
import { useLoad } from "./ui";

type Row = { categoryId: string; label?: string; title?: string };

/** Ordered list of categories with an optional display text (circle label or section title). */
function OrderedList({ title, hint, rows, field, placeholder, onChange }: { title: string; hint: string; rows: Row[]; field: "label" | "title"; placeholder: string; onChange: (r: Row[]) => void }) {
  const cats = useLoad(() => api("/categories"));
  const name = (id: string) => cats.data?.find((c: any) => c.id === id)?.nameAr ?? "قسم محذوف";
  const move = (i: number, d: number) => {
    const a = [...rows];
    const j = i + d;
    if (j < 0 || j >= a.length) return;
    [a[i], a[j]] = [a[j]!, a[i]!];
    onChange(a);
  };
  return (
    <div className="rounded-lg border p-4">
      <div className="font-medium">{title}</div>
      <p className="mb-3 text-xs text-slate-500">{hint}</p>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={r.categoryId + i} className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
            <span className="w-6 text-center text-xs text-slate-400">{i + 1}</span>
            <span className="min-w-40 text-sm font-medium">{name(r.categoryId)}</span>
            <input className="input max-w-xs flex-1 py-1 text-sm" placeholder={placeholder} value={r[field] ?? ""} onChange={(e) => onChange(rows.map((x, k) => (k === i ? { ...x, [field]: e.target.value } : x)))} />
            <button type="button" className="btn-ghost px-2 py-1" onClick={() => move(i, -1)} aria-label="لأعلى">↑</button>
            <button type="button" className="btn-ghost px-2 py-1" onClick={() => move(i, 1)} aria-label="لأسفل">↓</button>
            <button type="button" className="px-2 text-red-600" onClick={() => onChange(rows.filter((_, k) => k !== i))} aria-label="حذف">✕</button>
          </div>
        ))}
      </div>
      <select className="input mt-3 w-auto" value="" onChange={(e) => e.target.value && onChange([...rows, { categoryId: e.target.value, [field]: "" }])}>
        <option value="">+ إضافة قسم…</option>
        {cats.data?.map((c: any) => <option key={c.id} value={c.id}>{c.parentId ? "↳ " : ""}{c.nameAr}</option>)}
      </select>
    </div>
  );
}

export function HomeLayoutEditor({ t, setT }: { t: any; setT: (t: any) => void }) {
  const home = t.home;
  return (
    <div className="space-y-4">
      <OrderedList title="دوائر الأقسام أعلى الرئيسية" hint="اختر الأقسام وترتيبها. صورة الدائرة هي صورة القسم (الأقسام ← تعديل). إن تركتها فارغة تظهر كل الأقسام الرئيسية." rows={home.circles ?? []} field="label" placeholder="الاسم الظاهر (اختياري)" onChange={(circles) => setT({ ...t, home: { ...home, circles } })} />
      <OrderedList title="أقسام المنتجات في الرئيسية" hint="كل قسم يظهر بعنوانه ومنتجاته بهذا الترتيب. يمكن اختيار قسم فرعي (مثل هولك)." rows={home.sections ?? []} field="title" placeholder="العنوان الظاهر (اختياري)" onChange={(sections) => setT({ ...t, home: { ...home, sections } })} />
      <div className="flex flex-wrap gap-5 rounded-lg border p-4 text-sm">
        <span className="font-medium">بطاقة المنتج:</span>
        <label className="flex items-center gap-2"><input type="checkbox" checked={t.cards?.showDiscountBadge ?? true} onChange={(e) => setT({ ...t, cards: { ...(t.cards ?? {}), showDiscountBadge: e.target.checked } })} /> شارة نسبة الخصم على الصورة</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={t.cards?.showCompareAt ?? true} onChange={(e) => setT({ ...t, cards: { ...(t.cards ?? {}), showCompareAt: e.target.checked } })} /> السعر قبل الخصم (مشطوب)</label>
      </div>
      <div className="flex flex-wrap gap-5 rounded-lg border p-4 text-sm">
        <span className="font-medium">أقسام إضافية:</span>
        {([["showTrustStrip", "شريط المزايا (تسليم فوري، دفع آمن…)"], ["showHowItWorks", "خطوات «كيف تشتري»"], ["showFaq", "الأسئلة الشائعة"]] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={home[k] ?? true} onChange={(e) => setT({ ...t, home: { ...home, [k]: e.target.checked } })} /> {l}</label>
        ))}
      </div>
      <FaqEditor rows={t.faq ?? []} onChange={(faq) => setT({ ...t, faq })} />
    </div>
  );
}

function FaqEditor({ rows, onChange }: { rows: { q: string; a: string }[]; onChange: (r: { q: string; a: string }[]) => void }) {
  const set = (i: number, k: "q" | "a", v: string) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="rounded-lg border p-4">
      <div className="font-medium">الأسئلة الشائعة</div>
      <p className="mb-3 text-xs text-slate-500">تظهر في الصفحة الرئيسية وصفحات المنتجات.</p>
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="space-y-1 rounded-lg bg-slate-50 p-2">
            <div className="flex gap-2">
              <input className="input flex-1 py-1 text-sm font-medium" placeholder="السؤال" value={r.q} onChange={(e) => set(i, "q", e.target.value)} />
              <button type="button" className="px-2 text-red-600" onClick={() => onChange(rows.filter((_, k) => k !== i))} aria-label="حذف">✕</button>
            </div>
            <textarea className="input w-full py-1 text-sm" rows={2} placeholder="الإجابة" value={r.a} onChange={(e) => set(i, "a", e.target.value)} />
          </div>
        ))}
      </div>
      <button type="button" className="btn-ghost mt-3" onClick={() => onChange([...rows, { q: "", a: "" }])}>+ إضافة سؤال</button>
    </div>
  );
}
