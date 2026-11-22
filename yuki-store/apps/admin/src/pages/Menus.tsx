import { useEffect, useState } from "react";
import { api } from "../api";
import { ErrorBox, Notice, PageHeader, useLoad } from "../components/ui";

type Link = { label: string; url: string };
type MainItem = Link & { children: Link[] };
type Col = { title: string; links: Link[] };

const BUILTIN: [string, string][] = [
  ["/", "الرئيسية"],
  ["/search", "جميع المنتجات"],
  ["/reviews", "تقييمات العملاء"],
  ["/account", "حسابي"],
  ["/account#orders", "طلباتي"],
  ["/account/support", "الدعم الفني"],
  ["/account/points", "نقاطي"],
  ["/cart", "السلة"],
];

/** Picks a destination: built-in page, category, content page, or a custom URL. */
function LinkPicker({ value, onChange }: { value: Link; onChange: (l: Link) => void }) {
  const cats = useLoad<any[]>(() => api("/categories"));
  const pages = useLoad<any[]>(() => api("/pages"));
  const options: [string, string, string][] = [
    ...BUILTIN.map(([u, l]) => ["صفحات المتجر", u, l] as [string, string, string]),
    ...(cats.data ?? []).map((c) => ["الأقسام", `/c/${encodeURIComponent(c.slug)}`, `${c.parentId ? "↳ " : ""}${c.nameAr}`] as [string, string, string]),
    ...(pages.data ?? []).map((p) => ["الصفحات", `/pages/${encodeURIComponent(p.slug)}`, p.title] as [string, string, string]),
  ];
  const known = options.find((o) => o[1] === value.url);
  const [custom, setCustom] = useState(!known && !!value.url);
  const groups = [...new Set(options.map((o) => o[0]))];
  return (
    <div className="flex min-w-0 flex-1 flex-wrap gap-2">
      <input className="input w-40 py-1 text-sm" placeholder="النص الظاهر" value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
      <select
        className="input w-auto py-1 text-sm"
        value={custom ? "__custom" : value.url}
        onChange={(e) => {
          if (e.target.value === "__custom") { setCustom(true); return; }
          setCustom(false);
          const o = options.find((x) => x[1] === e.target.value);
          onChange({ label: value.label || (o?.[2].replace("↳ ", "") ?? ""), url: e.target.value });
        }}
      >
        <option value="">اختر الوجهة…</option>
        {groups.map((g) => <optgroup key={g} label={g}>{options.filter((o) => o[0] === g).map((o) => <option key={o[1]} value={o[1]}>{o[2]}</option>)}</optgroup>)}
        <option value="__custom">رابط مخصص…</option>
      </select>
      {custom && <input className="input w-56 py-1 text-sm" dir="ltr" placeholder="/p/... أو https://..." value={value.url} onChange={(e) => onChange({ ...value, url: e.target.value.trim() })} />}
    </div>
  );
}

const move = <T,>(arr: T[], i: number, d: number) => {
  const a = [...arr];
  const j = i + d;
  if (j < 0 || j >= a.length) return a;
  [a[i], a[j]] = [a[j]!, a[i]!];
  return a;
};

function Row({ children, onUp, onDown, onDel }: { children: React.ReactNode; onUp: () => void; onDown: () => void; onDel: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
      {children}
      <div className="flex gap-1">
        <button type="button" className="btn-ghost px-2 py-1" onClick={onUp} aria-label="لأعلى">↑</button>
        <button type="button" className="btn-ghost px-2 py-1" onClick={onDown} aria-label="لأسفل">↓</button>
        <button type="button" className="px-2 text-red-600" onClick={onDel} aria-label="حذف">✕</button>
      </div>
    </div>
  );
}

export function MenusPage() {
  const theme = useLoad<any>(() => api("/settings/theme"));
  const [main, setMain] = useState<MainItem[]>([]);
  const [footer, setFooter] = useState<Col[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (theme.data) {
      setMain(theme.data.menus?.main ?? []);
      setFooter(theme.data.menus?.footer ?? []);
    }
  }, [theme.data]);

  const save = async () => {
    setErr(null);
    setMsg(null);
    const clean = (l: Link) => l.label.trim() && l.url.trim();
    try {
      await api("/settings/theme", {
        method: "PUT",
        body: { ...theme.data, menus: { main: main.filter(clean).map((m) => ({ ...m, children: m.children.filter(clean) })), footer: footer.filter((c) => c.title.trim()).map((c) => ({ ...c, links: c.links.filter(clean) })) } },
      });
      setMsg("تم الحفظ. تظهر القوائم في المتجر خلال 30 ثانية تقريبًا.");
      theme.reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const fromCategories = async () => {
    const cats: any[] = await api("/categories");
    const top = cats.filter((c) => !c.parentId && c.isActive !== false);
    setMain([
      { label: "الرئيسية", url: "/", children: [] },
      ...top.map((c) => ({ label: c.nameAr, url: `/c/${encodeURIComponent(c.slug)}`, children: cats.filter((x) => x.parentId === c.id).map((x) => ({ label: x.nameAr, url: `/c/${encodeURIComponent(x.slug)}` })) })),
    ]);
  };

  return (
    <>
      <PageHeader title="القوائم" subtitle="روابط القائمة الجانبية وشريط سطح المكتب والتذييل" actions={<button className="btn-primary" disabled={!theme.data} onClick={save}>حفظ القوائم</button>} />
      <ErrorBox error={theme.error ?? err} />
      {msg && <Notice>{msg}</Notice>}

      <div className="card mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">القائمة الرئيسية</div>
            <p className="text-xs text-slate-500">تظهر في القائمة الجانبية على الجوال، وكشريط روابط أعلى الصفحة على الكمبيوتر. إن تركتها فارغة تظهر الأقسام تلقائيًا.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={fromCategories}>تعبئة من الأقسام</button>
            {main.length > 0 && <button type="button" className="btn-ghost text-red-600" onClick={() => setMain([])}>إفراغ (العودة للتلقائي)</button>}
          </div>
        </div>
        {main.map((m, i) => (
          <div key={i} className="space-y-2 rounded-lg border p-2">
            <Row onUp={() => setMain(move(main, i, -1))} onDown={() => setMain(move(main, i, 1))} onDel={() => setMain(main.filter((_, k) => k !== i))}>
              <span className="w-5 text-center text-xs text-slate-400">{i + 1}</span>
              <LinkPicker value={m} onChange={(l) => setMain(main.map((x, k) => (k === i ? { ...x, ...l } : x)))} />
            </Row>
            {m.children.map((ch, j) => (
              <div key={j} className="pr-8">
                <Row onUp={() => setMain(main.map((x, k) => (k === i ? { ...x, children: move(x.children, j, -1) } : x)))} onDown={() => setMain(main.map((x, k) => (k === i ? { ...x, children: move(x.children, j, 1) } : x)))} onDel={() => setMain(main.map((x, k) => (k === i ? { ...x, children: x.children.filter((_, q) => q !== j) } : x)))}>
                  <span className="text-xs text-slate-400">↳</span>
                  <LinkPicker value={ch} onChange={(l) => setMain(main.map((x, k) => (k === i ? { ...x, children: x.children.map((y, q) => (q === j ? l : y)) } : x)))} />
                </Row>
              </div>
            ))}
            <button type="button" className="pr-8 text-xs text-brand-600" onClick={() => setMain(main.map((x, k) => (k === i ? { ...x, children: [...x.children, { label: "", url: "" }] } : x)))}>+ رابط فرعي</button>
          </div>
        ))}
        <button type="button" className="btn-ghost" onClick={() => setMain([...main, { label: "", url: "", children: [] }])}>+ إضافة رابط</button>
      </div>

      <div className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-semibold">أعمدة التذييل</div>
            <p className="text-xs text-slate-500">حتى 4 أعمدة. إن تركتها فارغة يظهر عمودا «المتجر» و«حسابي» الافتراضيان مع صفحات السياسات.</p>
          </div>
          {footer.length < 4 && <button type="button" className="btn-ghost" onClick={() => setFooter([...footer, { title: "", links: [] }])}>+ عمود</button>}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          {footer.map((col, i) => (
            <div key={i} className="space-y-2 rounded-lg border p-3">
              <div className="flex gap-2">
                <input className="input flex-1 py-1 font-medium" placeholder="عنوان العمود" value={col.title} onChange={(e) => setFooter(footer.map((c, k) => (k === i ? { ...c, title: e.target.value } : c)))} />
                <button type="button" className="btn-ghost px-2 py-1" onClick={() => setFooter(move(footer, i, -1))}>→</button>
                <button type="button" className="btn-ghost px-2 py-1" onClick={() => setFooter(move(footer, i, 1))}>←</button>
                <button type="button" className="px-2 text-red-600" onClick={() => setFooter(footer.filter((_, k) => k !== i))}>✕</button>
              </div>
              {col.links.map((l, j) => (
                <Row key={j} onUp={() => setFooter(footer.map((c, k) => (k === i ? { ...c, links: move(c.links, j, -1) } : c)))} onDown={() => setFooter(footer.map((c, k) => (k === i ? { ...c, links: move(c.links, j, 1) } : c)))} onDel={() => setFooter(footer.map((c, k) => (k === i ? { ...c, links: c.links.filter((_, q) => q !== j) } : c)))}>
                  <LinkPicker value={l} onChange={(nl) => setFooter(footer.map((c, k) => (k === i ? { ...c, links: c.links.map((y, q) => (q === j ? nl : y)) } : c)))} />
                </Row>
              ))}
              <button type="button" className="text-xs text-brand-600" onClick={() => setFooter(footer.map((c, k) => (k === i ? { ...c, links: [...c.links, { label: "", url: "" }] } : c)))}>+ رابط</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
