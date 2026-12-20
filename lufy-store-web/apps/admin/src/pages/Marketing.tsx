import { useEffect, useState } from "react";
import { api, fmtDate } from "../api";
import { ErrorBox, Notice, PageHeader, useLoad } from "../components/ui";
import { FeedCatalog } from "../components/FeedCatalog";

type P = "meta" | "tiktok" | "snap";
type Row = { enabled: boolean; pixelId: string; hasToken: boolean; testCode: string };
type Form = Record<P, Row & { token: string; removeToken: boolean }>;
type LogEntry = { at: number; platform: P; order: number; ok: boolean; status: number; message: string };

const META: Record<P, { name: string; color: string; idLabel: string; idHint: string; tokenHint: string; testHint?: string; where: string[] }> = {
  meta: {
    name: "انستقرام وفيسبوك (Meta)",
    color: "from-pink-500 to-violet-600",
    idLabel: "Pixel ID (معرّف مجموعة البيانات)",
    idHint: "رقم من 15–16 خانة",
    tokenHint: "Conversions API access token",
    testHint: "Test event code (اختياري، للتجربة فقط ثم احذفه)",
    where: ["افتح Meta Events Manager", "اختر مجموعة البيانات (البكسل) وانسخ الـ ID", "الإعدادات ← Conversions API ← إنشاء رمز وصول (Generate access token)"],
  },
  tiktok: {
    name: "تيك توك (TikTok)",
    color: "from-slate-900 to-cyan-500",
    idLabel: "Pixel ID (Pixel code)",
    idHint: "مثل C0ABC123DEF…",
    tokenHint: "Events API access token",
    testHint: "Test event code (اختياري، للتجربة فقط)",
    where: ["TikTok Ads Manager ← Assets ← Events", "Web Events ← اختر البكسل وانسخ الـ Pixel ID", "Settings ← Events API ← Generate Access Token"],
  },
  snap: {
    name: "سناب شات (Snapchat)",
    color: "from-yellow-300 to-yellow-500",
    idLabel: "Pixel ID",
    idHint: "معرّف بصيغة UUID",
    tokenHint: "Conversions API token",
    where: ["Snapchat Ads Manager ← Events Manager", "اختر البكسل وانسخ الـ Pixel ID", "Business Details ← Conversions API Tokens ← Generate Token"],
  },
};

export function MarketingPage() {
  const { data, error, reload } = useLoad<{ settings: Record<P, Row>; log: LogEntry[] }>(() => api("/marketing"));
  const [f, setF] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (data) setF(Object.fromEntries((Object.keys(META) as P[]).map((p) => [p, { ...data.settings[p], token: "", removeToken: false }])) as Form);
  }, [data]);

  const set = (p: P, patch: Partial<Form[P]>) => setF((x) => (x ? { ...x, [p]: { ...x[p], ...patch } } : x));

  const save = async () => {
    if (!f) return;
    setSaving(true);
    setErr(null);
    setMsg(null);
    try {
      const body = Object.fromEntries(
        (Object.keys(META) as P[]).map((p) => [p, { enabled: f[p].enabled, pixelId: f[p].pixelId.trim(), testCode: f[p].testCode.trim(), ...(f[p].removeToken ? { token: null } : f[p].token.trim() ? { token: f[p].token.trim() } : {}) }]),
      );
      await api("/marketing", { method: "PUT", body });
      setMsg("تم الحفظ. يظهر البكسل في المتجر خلال 30 ثانية تقريبًا.");
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="التسويق والإعلانات" subtitle="ربط بكسلات الإعلانات وإرسال المشتريات من السيرفر لقياس أدق" actions={<button className="btn-primary" disabled={!f || saving} onClick={save}>{saving ? "جارٍ الحفظ…" : "حفظ"}</button>} />
      <ErrorBox error={error ?? err} />
      {msg && <Notice>{msg}</Notice>}
      <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-600">
        <b className="text-slate-800">كيف يعمل؟</b> البكسل في المتصفح يسجل: الزيارة، مشاهدة المنتج، الإضافة للسلة، بدء الدفع، والشراء.
        ورمز الوصول (Access token) يجعل <b>الشراء يُرسل أيضًا من السيرفر</b> مباشرة بعد تأكيد الدفع، فيُحسب حتى لو كان العميل يستخدم مانع إعلانات أو iPhone.
        الحدثان يحملان نفس الرقم فلا يُحسب الشراء مرتين. رقم الجوال والبريد يُرسلان <b>مشفّرين (SHA-256)</b> فقط.
      </div>
      {!f ? (
        <div className="h-60 animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {(Object.keys(META) as P[]).map((p) => {
            const m = META[p];
            const r = f[p];
            const live = r.enabled && r.pixelId;
            return (
              <div key={p} className="card flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className={`h-9 w-9 rounded-xl bg-gradient-to-br ${m.color}`} />
                  <div className="flex-1 font-semibold">{m.name}</div>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${live ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{live ? (r.hasToken || r.token ? "متصل + سيرفر" : "متصل") : "غير مفعّل"}</span>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={r.enabled} onChange={(e) => set(p, { enabled: e.target.checked })} /> تفعيل</label>
                <label className="text-sm">
                  <span className="mb-1 block text-slate-600">{m.idLabel}</span>
                  <input className="input" dir="ltr" placeholder={m.idHint} value={r.pixelId} onChange={(e) => set(p, { pixelId: e.target.value.trim() })} />
                </label>
                <label className="text-sm">
                  <span className="mb-1 block text-slate-600">رمز الوصول للسيرفر <span className="text-slate-400">({m.tokenHint})</span></span>
                  <input className="input" dir="ltr" type="password" autoComplete="off" placeholder={r.hasToken && !r.removeToken ? "•••••••• محفوظ ومشفّر (اتركه فارغًا للإبقاء)" : "الصق الرمز هنا"} value={r.token} onChange={(e) => set(p, { token: e.target.value, removeToken: false })} />
                  {r.hasToken && (
                    <label className="mt-1 flex items-center gap-1.5 text-xs text-red-600"><input type="checkbox" checked={r.removeToken} onChange={(e) => set(p, { removeToken: e.target.checked, token: "" })} /> حذف الرمز المحفوظ</label>
                  )}
                </label>
                {m.testHint && (
                  <label className="text-sm">
                    <span className="mb-1 block text-slate-600">{m.testHint}</span>
                    <input className="input" dir="ltr" value={r.testCode} onChange={(e) => set(p, { testCode: e.target.value.trim() })} />
                  </label>
                )}
                <details className="mt-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  <summary className="cursor-pointer font-medium text-slate-700">من أين أحصل عليها؟</summary>
                  <ol className="mt-2 list-decimal space-y-1 pr-4">{m.where.map((w) => <li key={w}>{w}</li>)}</ol>
                </details>
              </div>
            );
          })}
        </div>
      )}

      <FeedCatalog />

      <div className="card mt-4">
        <div className="mb-3 font-semibold">آخر أحداث الشراء المرسلة من السيرفر</div>
        {!data?.log.length ? (
          <div className="py-6 text-center text-sm text-slate-400">لا توجد أحداث بعد. تظهر هنا بعد أول طلب مدفوع.</div>
        ) : (
          <div className="divide-y text-sm">
            {data.log.map((l, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3 py-2">
                <span className={`rounded-full px-2 py-0.5 text-xs ${l.ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"}`}>{l.ok ? "نجح" : "فشل"}</span>
                <span className="w-28 font-medium">{META[l.platform]?.name.split(" (")[0]}</span>
                <span className="text-slate-500">طلب #{l.order}</span>
                <span className="min-w-0 flex-1 truncate text-xs text-slate-500" dir="auto" title={l.message}>{l.message}</span>
                <span className="text-xs text-slate-400">{fmtDate(l.at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
