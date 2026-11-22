import { api } from "../api";
import { useLoad } from "./ui";
type Ann = { enabled: boolean; text: string; link: string; bgColor: string; textColor: string; animate: boolean; speed: "slow" | "normal" | "fast"; coupon: string };

const DEF: Ann = { enabled: false, text: "", link: "", bgColor: "#C9A04A", textColor: "#111111", animate: true, speed: "normal", coupon: "" };

/** Top-bar announcement editor with a live preview. */
export function AnnouncementEditor({ value, onChange }: { value: Partial<Ann>; onChange: (a: Ann) => void }) {
  const a: Ann = { ...DEF, ...value };
  const coupons = useLoad<any[]>(() => api("/coupons"));
  const set = <K extends keyof Ann>(k: K, v: Ann[K]) => onChange({ ...a, [k]: v });
  const lines = a.text.split("\n").map((l) => l.trim()).filter(Boolean);
  const dur = { slow: 40, normal: 26, fast: 15 }[a.speed];
  const items = [...lines, ...(a.coupon ? [`استخدم الكود ${a.coupon}`] : [])];
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <style>{`@keyframes ykm{to{transform:translateX(50%)}}`}</style>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={a.enabled} onChange={(e) => set("enabled", e.target.checked)} /> إظهار الشريط الإعلاني أعلى المتجر
        </label>
        <span className={`rounded-full px-2 py-0.5 text-xs ${a.enabled ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>{a.enabled ? "ظاهر" : "مخفي"}</span>
      </div>

      <div>
        <div className="mb-1 text-xs text-slate-500">معاينة</div>
        <div className="overflow-hidden rounded-md text-sm font-semibold" style={{ background: a.bgColor, color: a.textColor, opacity: a.enabled ? 1 : 0.5 }} dir="rtl">
          {items.length === 0 ? (
            <div className="px-3 py-2 text-center opacity-60">اكتب نص الإعلان…</div>
          ) : a.animate ? (
            <div className="flex w-max py-2" style={{ animation: `ykm ${dur}s linear infinite` }}>
              {[0, 1].map((k) => (
                <div key={k} className="flex shrink-0 items-center">
                  {Array.from({ length: Math.max(1, Math.ceil(4 / items.length)) }).flatMap((_, r) => items.map((x, i) => <span key={`${r}-${i}`} className="whitespace-nowrap px-6">✦ {x}</span>))}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-3 py-2 text-center">{items.join("  ✦  ")}</div>
          )}
        </div>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block text-slate-600">نص الإعلان (كل سطر رسالة مستقلة)</span>
        <textarea className="input min-h-20" placeholder={"خصم 20% على جميع الاشتراكات\nتسليم فوري بعد الدفع"} value={a.text} onChange={(e) => set("text", e.target.value)} />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-slate-600">كود خصم يظهر في الشريط (اختياري)</span>
          <select className="input" dir="ltr" value={a.coupon} onChange={(e) => set("coupon", e.target.value)}>
            <option value="">بدون كود</option>
            {a.coupon && !coupons.data?.some((c: any) => c.code === a.coupon) && <option value={a.coupon}>{a.coupon} (غير موجود)</option>}
            {coupons.data?.filter((c: any) => c.isActive).map((c: any) => <option key={c.id} value={c.code}>{c.code} — {c.kind === "percent" ? `${c.value}%` : `${c.value} ر.س`}</option>)}
          </select>
          <span className="mt-1 block text-xs text-slate-500">يضغطه العميل فيُنسخ ويُطبَّق تلقائيًا في السلة. تظهر هنا الكوبونات الفعّالة من صفحة الكوبونات.</span>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-slate-600">رابط عند الضغط (اختياري)</span>
          <input className="input" dir="ltr" placeholder="/c/..." value={a.link} onChange={(e) => set("link", e.target.value)} />
        </label>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        {([["bgColor", "لون الخلفية"], ["textColor", "لون النص"]] as const).map(([k, l]) => (
          <label key={k} className="text-sm">
            <span className="mb-1 block text-slate-600">{l}</span>
            <div className="flex gap-2">
              <input type="color" className="h-10 w-12 rounded border" value={a[k]} onChange={(e) => set(k, e.target.value)} />
              <input className="input w-28" dir="ltr" value={a[k]} onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && set(k, e.target.value)} />
            </div>
          </label>
        ))}
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" checked={a.animate} onChange={(e) => set("animate", e.target.checked)} /> حركة متحركة (تمرير)
        </label>
        {a.animate && (
          <label className="text-sm">
            <span className="mb-1 block text-slate-600">السرعة</span>
            <select className="input w-auto" value={a.speed} onChange={(e) => set("speed", e.target.value as Ann["speed"])}>
              <option value="slow">بطيئة</option>
              <option value="normal">متوسطة</option>
              <option value="fast">سريعة</option>
            </select>
          </label>
        )}
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="text-slate-500">ألوان جاهزة:</span>
        {[["#C9A04A", "#111111", "ذهبي"], ["#111111", "#D9B45B", "أسود وذهبي"], ["#B91C1C", "#FFFFFF", "أحمر"], ["#15803D", "#FFFFFF", "أخضر"], ["#F4F4F5", "#111111", "فاتح"]].map(([bg, fg, n]) => (
          <button key={n} type="button" className="rounded-full border px-2 py-0.5" style={{ background: bg, color: fg }} onClick={() => onChange({ ...a, bgColor: bg!, textColor: fg! })}>{n}</button>
        ))}
      </div>
    </div>
  );
}
