type W = { enabled: boolean; direct: boolean; label: string; greeting: string; topics: string[]; hours: string };
const DEF: W = { enabled: true, direct: true, label: "تواصل معنا", greeting: "أهلًا بك في لوفي ستور 👋 كيف نقدر نساعدك؟", topics: ["استفسار عن منتج", "مشكلة في طلب", "طرق الدفع"], hours: "نرد عادة خلال دقائق" };

/** Floating WhatsApp chat button: texts + quick topics, with a live preview. */
export function WaButtonEditor({ value, phone, onChange }: { value: Partial<W> | undefined; phone: string; onChange: (w: W) => void }) {
  const w: W = { ...DEF, ...(value ?? {}) };
  const set = <K extends keyof W>(k: K, v: W[K]) => onChange({ ...w, [k]: v });
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={w.enabled} onChange={(e) => set("enabled", e.target.checked)} /> زر محادثة واتساب في المتجر</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={w.direct !== false} onChange={(e) => set("direct", e.target.checked)} /> يفتح واتساب مباشرة عند الضغط (بدون نافذة الخيارات)</label>
        {!phone && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">أدخل رقم واتساب أعلاه ليظهر الزر</span>}
      </div>
      <div className="grid gap-4 md:grid-cols-[1fr_260px]">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block text-slate-600">نص الزر</span><input className="input" value={w.label} onChange={(e) => set("label", e.target.value)} /></label>
          <label className="text-sm"><span className="mb-1 block text-slate-600">سطر صغير (وقت الرد)</span><input className="input" value={w.hours} onChange={(e) => set("hours", e.target.value)} /></label>
          <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">رسالة الترحيب</span><input className="input" value={w.greeting} onChange={(e) => set("greeting", e.target.value)} /></label>
          <label className="text-sm sm:col-span-2"><span className="mb-1 block text-slate-600">مواضيع سريعة (كل سطر موضوع، حتى 5)</span>
            <textarea className="input min-h-20" value={w.topics.join("\n")} onChange={(e) => set("topics", e.target.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 5))} />
          </label>
        </div>
        <div className="rounded-xl bg-slate-900 p-3" dir="rtl">
          <div className="mb-2 text-[11px] text-slate-400">معاينة</div>
          <div className="overflow-hidden rounded-2xl bg-white text-slate-800 shadow">
            <div className="flex items-center gap-2 bg-[#075E54] p-3 text-white"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">💬</span><div className="leading-tight"><b className="text-sm">لوفي ستور</b><div className="text-[11px] opacity-80">{w.hours}</div></div></div>
            <div className="space-y-2 bg-[#ECE5DD] p-3">
              <div className="max-w-[85%] rounded-xl rounded-tr-none bg-white p-2 text-xs shadow-sm">{w.greeting}</div>
              {w.topics.map((t) => <div key={t} className="rounded-full border border-emerald-600 bg-white px-3 py-1 text-center text-xs text-emerald-700">{t}</div>)}
            </div>
          </div>
          <div className="mt-3 flex justify-start"><span className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-bold text-white shadow">💬 {w.label}</span></div>
        </div>
      </div>
    </div>
  );
}
