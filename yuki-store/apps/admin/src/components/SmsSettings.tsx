import { useEffect, useState } from "react";
import { api } from "../api";
import { ErrorBox, Field, useLoad } from "./ui";

const PROVIDERS = {
  oursms: { name: "OurSMS", keyLabel: "API Token", where: "لوحة OurSMS ← المطورين / API ← أنشئ Token وانسخه", site: "https://oursms.com" },
  taqnyat: { name: "تقنيات", keyLabel: "Bearer Token", where: "لوحة تقنيات ← المطورين ← التطبيقات ← أنشئ تطبيقًا وانسخ الـ Token", site: "https://portal.taqnyat.sa" },
  unifonic: { name: "يونيفونك", keyLabel: "AppSid", where: "لوحة يونيفونك ← SMS ← Applications ← انسخ AppSid", site: "https://unifonic.com" },
  msegat: { name: "مسجات", keyLabel: "API Key", where: "لوحة مسجات ← الإعدادات ← API ← انسخ المفتاح، واسم المستخدم هو اسم دخولك", site: "https://www.msegat.com" },
} as const;
type P = keyof typeof PROVIDERS;

/** Saudi SMS gateway for OTP codes: key stored encrypted, real test send. */
export function SmsSettings() {
  const d = useLoad(() => api<any>("/sms"));
  const [f, setF] = useState<any>(null);
  const [key, setKey] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (d.data) setF(d.data); }, [d.data]);
  if (!f) return <ErrorBox error={d.error} />;
  const p = PROVIDERS[f.provider as P];

  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setErr(null); setMsg(null);
    try { setMsg(await fn()); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const save = () => run(async () => {
    await api("/sms", { method: "PUT", body: { enabled: f.enabled, provider: f.provider, sender: f.sender, username: f.username, template: f.template, ...(key ? { apiKey: key } : {}) } });
    setKey(""); d.reload(); return "تم الحفظ ✓";
  });
  const test = () => run(async () => { await api("/sms/test", { body: { phone } }); return "أُرسلت رسالة تجريبية ✓ تحقق من جوالك"; });

  return (
    <div className="card mb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">📱 الرسائل النصية (SMS) لرمز التحقق</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs ${d.data?.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{d.data?.active ? `مفعّلة · ${d.data.sent30d} رسالة خلال 30 يومًا` : "غير مفعّلة"}</span>
      </div>
      <p className="text-sm leading-7 text-slate-600">
        تُستخدم لإرسال رمز الدخول للعملاء (بديل أو احتياط لواتساب). في السعودية يجب أن يكون <b>اسم المرسل</b> مسجّلًا لدى المزوّد (يرسل لك نموذج تفويض، والاعتماد عادة خلال أيام) — بعد اعتماده أدخل البيانات هنا.
      </p>
      <ErrorBox error={err} />
      {msg && <div className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-700">{msg}</div>}
      <div className="grid gap-2 sm:grid-cols-4">
        {(Object.keys(PROVIDERS) as P[]).map((k) => (
          <button key={k} type="button" onClick={() => setF({ ...f, provider: k })} className={`rounded-lg border p-3 text-start text-sm ${f.provider === k ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500" : "hover:bg-slate-50"}`}>
            <b>{PROVIDERS[k].name}</b><div className="text-xs text-slate-500" dir="ltr">{PROVIDERS[k].site.replace("https://", "")}</div>
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={`مفتاح ${p.name} (${p.keyLabel})`} hint={f.keyConfigured && f.provider === d.data?.provider ? `محفوظ ومشفّر: ${f.keyPreview} — اتركه فارغًا للإبقاء عليه` : p.where}>
          <input className="input" dir="ltr" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={f.keyConfigured ? "••••••••" : ""} />
        </Field>
        <Field label="اسم المرسل المعتمد" hint="بالإنجليزية، حتى 11 حرفًا، مثل YUKI-STORE"><input className="input" dir="ltr" maxLength={11} value={f.sender} onChange={(e) => setF({ ...f, sender: e.target.value })} /></Field>
        {f.provider === "msegat" && <Field label="اسم المستخدم في مسجات"><input className="input" dir="ltr" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></Field>}
        <Field label="نص الرسالة" hint="{code} = الرمز، {store} = اسم المتجر"><input className="input" value={f.template} onChange={(e) => setF({ ...f, template: e.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} /> تفعيل الإرسال عبر {p.name}</label>
      {d.data?.envFallback && !d.data?.enabled && <p className="text-xs text-slate-500">ملاحظة: يوجد مفتاح تقنيات قديم في إعدادات الخادم ويُستخدم احتياطيًا.</p>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-2">
          <Field label="تجربة الإرسال إلى"><input className="input w-40" dir="ltr" placeholder="05xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
          <button className="btn-ghost" disabled={busy || !phone} onClick={test}>إرسال تجربة</button>
        </div>
        <button className="btn-primary" disabled={busy} onClick={save}>حفظ</button>
      </div>
    </div>
  );
}
