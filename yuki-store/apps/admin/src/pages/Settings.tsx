import { useEffect, useState } from "react";
import { api, fmtDate } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field, Notice, PageHeader, useLoad } from "../components/ui";
import { PaymentSettings } from "../components/PaymentSettings";
import { ImageUpload } from "../components/ImageUpload";
import { HomeLayoutEditor } from "../components/HomeLayoutEditor";
import { WhatsappSettings } from "../components/WhatsappSettings";

export function SettingsPage() {
  const { can } = useAuth();
  const theme = useLoad(() => api("/settings/theme"));
  const otp = useLoad(() => (can("settings.edit") ? api("/settings/otp") : Promise.resolve(null)));
  const msgs = useLoad(() => (can("settings.edit") ? api("/messages") : Promise.resolve([])));
  const [t, setT] = useState<any>(null);
  const [o, setO] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setT(theme.data), [theme.data]);
  useEffect(() => setO(otp.data?.settings ?? null), [otp.data]);

  const save = async (path: string, body: unknown) => {
    setErr(null);
    setMsg(null);
    try {
      await api(path, { method: "PUT", body });
      setMsg("تم الحفظ، والتغييرات ظاهرة في المتجر خلال ثوانٍ");
    } catch (e: any) {
      setErr(e.message);
    }
  };
  if (!t) return <ErrorBox error={theme.error} />;
  const set = (k: string) => (e: { target: { value: string } }) => setT({ ...t, [k]: e.target.value });

  return (
    <>
      <PageHeader title="الإعدادات والهوية" />
      <ErrorBox error={err} />
      {msg && <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{msg}</div>}

      <div className="card mb-6 space-y-4">
        <h2 className="font-semibold">هوية المتجر</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="اسم المتجر (عربي)"><input className="input" value={t.storeName.ar} onChange={(e) => setT({ ...t, storeName: { ...t.storeName, ar: e.target.value } })} /></Field>
          <Field label="اسم المتجر (إنجليزي)"><input className="input" dir="ltr" value={t.storeName.en} onChange={(e) => setT({ ...t, storeName: { ...t.storeName, en: e.target.value } })} /></Field>
          <Field label="شعار المتجر" hint="يظهر في الشاشة الافتتاحية والهيدر والتذييل وأيقونة التطبيق. يُفضّل PNG مربع بخلفية شفافة">
            <ImageUpload value={t.logoUrl} maxSide={512} label="رفع الشعار" onChange={(url) => setT({ ...t, logoUrl: url, faviconUrl: url })} />
          </Field>
          <Field label="العبارة التعريفية"><input className="input" value={t.tagline} onChange={set("tagline")} /></Field>
          <Field label="الخط"><select className="input" value={t.fontFamily} onChange={set("fontFamily")}>{["Readex Pro", "IBM Plex Sans Arabic", "Tajawal", "Cairo", "Almarai", "Noto Kufi Arabic"].map((f) => <option key={f}>{f}</option>)}</select></Field>
          <Field label="رقم واتساب" hint="بالصيغة الدولية مثل 9665xxxxxxxx"><input className="input" dir="ltr" value={t.whatsapp} onChange={set("whatsapp")} /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          {[["primaryColor", "اللون الأساسي (الذهبي)"], ["backgroundColor", "الخلفية"], ["cardColor", "خلفية البطاقات"], ["textColor", "النص"]].map(([k, l]) => (
            <Field key={k} label={l!}>
              <div className="flex gap-2"><input type="color" className="h-10 w-12 rounded border" value={t[k!]} onChange={set(k!)} /><input className="input" dir="ltr" value={t[k!]} onChange={set(k!)} /></div>
            </Field>
          ))}
        </div>
        <div className="rounded-lg border p-4">
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={t.announcement.enabled} onChange={(e) => setT({ ...t, announcement: { ...t.announcement, enabled: e.target.checked } })} /> الشريط الإعلاني أعلى المتجر</label>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input className="input" placeholder="نص الإعلان" value={t.announcement.text} onChange={(e) => setT({ ...t, announcement: { ...t.announcement, text: e.target.value } })} />
            <input className="input" dir="ltr" placeholder="رابط (اختياري)" value={t.announcement.link} onChange={(e) => setT({ ...t, announcement: { ...t.announcement, link: e.target.value } })} />
          </div>
        </div>
        <Field label="نبذة المتجر في التذييل"><textarea className="input" value={t.footerText} onChange={set("footerText")} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          {[["instagram", "إنستغرام"], ["tiktok", "تيك توك"], ["snapchat", "سناب شات"], ["x", "X (تويتر)"], ["youtube", "يوتيوب"]].map(([k, l]) => (
            <Field key={k} label={`رابط ${l}`}><input className="input" dir="ltr" placeholder="https://…" value={t.social[k!] ?? ""} onChange={(e) => setT({ ...t, social: { ...t.social, [k!]: e.target.value } })} /></Field>
          ))}
        </div>
        <div>
          <div className="label">شعارات طرق الدفع في التذييل</div>
          <div className="flex flex-wrap gap-3">
            {[["mada", "مدى"], ["visa", "Visa"], ["mastercard", "Mastercard"], ["applepay", "Apple Pay"], ["stcpay", "STC Pay"], ["tabby", "تابي"], ["tamara", "تمارا"]].map(([k, l]) => (
              <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.paymentBadges.includes(k)} onChange={(e) => setT({ ...t, paymentBadges: e.target.checked ? [...t.paymentBadges, k] : t.paymentBadges.filter((x: string) => x !== k) })} />{l}</label>
            ))}
          </div>
        </div>
        <div className="rounded-lg border p-4">
          <div className="label">تخطيط الصفحة الرئيسية</div>
          <div className="flex flex-wrap gap-5 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={t.home.showCategoryCircles} onChange={(e) => setT({ ...t, home: { ...t.home, showCategoryCircles: e.target.checked } })} /> دوائر الأقسام أعلى الصفحة</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={t.home.categorySections} onChange={(e) => setT({ ...t, home: { ...t.home, categorySections: e.target.checked } })} /> قسم منتجات لكل تصنيف</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!t.home.mobileBottomNav} onChange={(e) => setT({ ...t, home: { ...t.home, mobileBottomNav: e.target.checked } })} /> شريط سفلي للجوال (بدل أيقونات السلة والحساب في الأعلى)</label>
            <label className="flex items-center gap-2">عدد المنتجات في كل قسم <input type="number" min={2} max={24} className="input w-20" value={t.home.productsPerSection} onChange={(e) => setT({ ...t, home: { ...t.home, productsPerSection: Number(e.target.value) } })} /></label>
          </div>
          <div className="mt-4"><HomeLayoutEditor t={t} setT={setT} /></div>
        </div>
        <div className="flex justify-end"><button className="btn-primary" onClick={() => save("/settings/theme", t)}>حفظ الهوية</button></div>
      </div>

      {can("settings.edit") && <WhatsappSettings />}
      {can("settings.edit") && <PaymentSettings />}

      {o && (
        <div className="card mb-6 space-y-4">
          <h2 className="font-semibold">التحقق برقم الجوال (OTP)</h2>
          {otp.data.configuredProviders.every((p: any) => p.channel === "console") && (
            <Notice>لم يُفعَّل واتساب بعد (القسم أعلاه). البيئة الحالية ({otp.data.environment}) تعرض الرمز على الشاشة للتجربة فقط.</Notice>
          )}
          <div className="text-sm">المزودون المفعّلون بالترتيب: {otp.data.configuredProviders.map((p: any) => p.name).join(" ← ") || "لا يوجد"}</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="القناة المفضلة"><select className="input" value={o.preferredChannel} onChange={(e) => setO({ ...o, preferredChannel: e.target.value })}><option value="whatsapp">واتساب</option><option value="sms">رسالة نصية</option></select></Field>
            <Field label="الدول المسموحة (رموز الاتصال)" hint="مثال: 966, 971"><input className="input" dir="ltr" value={o.allowedCountryCodes.join(", ")} onChange={(e) => setO({ ...o, allowedCountryCodes: e.target.value.split(/[,\s]+/).filter(Boolean) })} /></Field>
            <Field label="صلاحية الرمز (دقائق)"><input className="input" type="number" min={2} max={15} value={o.codeTtlMinutes} onChange={(e) => setO({ ...o, codeTtlMinutes: Number(e.target.value) })} /></Field>
            <Field label="أقصى إرسال للرقم كل 15 دقيقة"><input className="input" type="number" min={1} max={10} value={o.maxSendsPerPhonePer15m} onChange={(e) => setO({ ...o, maxSendsPerPhonePer15m: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex justify-end"><button className="btn-primary" onClick={() => save("/settings/otp", o)}>حفظ</button></div>
        </div>
      )}

      {Array.isArray(msgs.data) && msgs.data.length > 0 && (
        <div className="card overflow-x-auto p-0">
          <h2 className="p-4 font-semibold">آخر الرسائل المرسلة</h2>
          <table className="w-full">
            <thead><tr><th className="th">الوقت</th><th className="th">إلى</th><th className="th">الغرض</th><th className="th">المزود</th><th className="th">الحالة</th></tr></thead>
            <tbody>{msgs.data.map((m: any) => (
              <tr key={m.id}><td className="td text-xs">{fmtDate(m.createdAt)}</td><td className="td" dir="ltr">{m.to}</td><td className="td">{m.purpose}</td><td className="td">{m.provider}</td><td className="td">{m.status === "sent" ? "✅" : `❌ ${m.error ?? ""}`}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
