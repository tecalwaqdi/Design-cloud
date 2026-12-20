import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field, Notice, useLoad } from "./ui";

export function PaymentSettings() {
  const { me } = useAuth();
  const pay = useLoad(() => api("/settings/payments"));
  const tax = useLoad(() => api("/settings/tax"));
  const [provider, setProvider] = useState("none");
  const [key, setKey] = useState("");
  const [ngKey, setNgKey] = useState("");
  const [ngOutlet, setNgOutlet] = useState("");
  const [ngEnv, setNgEnv] = useState<"sandbox" | "live">("sandbox");
  const [ngSession, setNgSession] = useState("");
  const [ngEmbedded, setNgEmbedded] = useState(true);
  const [t, setT] = useState<any>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (pay.data) { setProvider(pay.data.provider); setNgOutlet(pay.data.ngeniusOutlet ?? ""); setNgEnv(pay.data.ngeniusEnv ?? "sandbox"); setNgEmbedded(pay.data.ngeniusEmbedded ?? true); }
  }, [pay.data]);
  useEffect(() => setT(tax.data), [tax.data]);

  const savePay = async () => {
    setErr(null);
    setMsg(null);
    try {
      await api("/settings/payments", { method: "PUT", body: { provider, ...(key ? { zeroApiKey: key } : {}), ...(provider === "ngenius" || ngKey ? { ngeniusOutlet: ngOutlet, ngeniusEnv: ngEnv } : {}), ...(ngKey ? { ngeniusApiKey: ngKey } : {}), ...(provider === "ngenius" ? { ngeniusEmbedded: ngEmbedded } : {}), ...(ngSession ? { ngeniusSessionKey: ngSession } : {}) } });
      setNgSession("");
      setKey("");
      setNgKey("");
      setMsg("تم حفظ إعدادات الدفع");
      pay.reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const saveTax = async () => {
    setErr(null);
    try {
      await api("/settings/tax", { method: "PUT", body: t });
      setMsg("تم حفظ إعدادات الضريبة");
    } catch (e: any) {
      setErr(e.message);
    }
  };
  if (!pay.data) return null;
  return (
    <div className="card mb-6 space-y-4">
      <h2 className="font-semibold">الدفع الإلكتروني</h2>
      <ErrorBox error={err} />
      {msg && <div className="rounded bg-green-50 p-2 text-sm text-green-700">{msg}</div>}
      {!me?.isOwner && <Notice>تعديل بوابة الدفع متاح للمالك فقط.</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="بوابة الدفع">
          <select className="input" value={provider} onChange={(e) => setProvider(e.target.value)} disabled={!me?.isOwner}>
            <option value="none">غير مفعّل (الطلب عبر واتساب)</option>
            <option value="ngenius">N-Genius (Network International) — مدى، فيزا، ماستركارد، Apple Pay</option>
            <option value="zero">Zero (00pays) — مدى، Apple Pay، بطاقات، STC Bank</option>
            {pay.data.environment !== "production" && <option value="test">بوابة تجريبية (للاختبار فقط)</option>}
          </select>
        </Field>
        {provider === "ngenius" ? (
          <Field label="البيئة" hint="ابدأ بالتجريبي، وبعد نجاح التجربة غيّرها إلى فعلي بمفاتيح الحساب الفعلي">
            <select className="input" value={ngEnv} onChange={(e) => setNgEnv(e.target.value as "sandbox" | "live")} disabled={!me?.isOwner}>
              <option value="sandbox">تجريبي (Sandbox)</option>
              <option value="live">فعلي (Live)</option>
            </select>
          </Field>
        ) : null}
      </div>
      {provider === "ngenius" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="مفتاح API (حساب خدمة)" hint={pay.data.ngeniusKeyConfigured ? `محفوظ ومشفّر (${pay.data.ngeniusKeyPreview}). اكتب مفتاحًا جديدًا لاستبداله` : "بوابة N-Genius ← Settings ← Integrations ← Service Accounts ← New ← انسخ API Key"}>
            <input className="input" dir="ltr" type="password" autoComplete="off" value={ngKey} onChange={(e) => setNgKey(e.target.value)} placeholder={pay.data.ngeniusKeyConfigured ? "••••••••" : ""} disabled={!me?.isOwner} />
          </Field>
          <Field label="معرّف المنفذ (Outlet Reference)" hint="بوابة N-Genius ← Settings ← Organisational hierarchy ← اضغط على المنفذ ← Reference">
            <input className="input font-mono" dir="ltr" value={ngOutlet} onChange={(e) => setNgOutlet(e.target.value)} disabled={!me?.isOwner} />
          </Field>
          <Field label="مفتاح الدفع داخل الموقع (Hosted Session)" hint={pay.data.ngeniusSessionKeyConfigured ? `محفوظ (${pay.data.ngeniusSessionKeyPreview}). اكتب مفتاحًا جديدًا لاستبداله` : "بوابة N-Genius ← Settings ← Integrations ← Service Accounts ← Add ← النوع: Hosted Session Service Account"}>
            <input className="input" dir="ltr" type="password" autoComplete="off" value={ngSession} onChange={(e) => setNgSession(e.target.value)} placeholder={pay.data.ngeniusSessionKeyConfigured ? "••••••••" : ""} disabled={!me?.isOwner} />
          </Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={ngEmbedded} onChange={(e) => setNgEmbedded(e.target.checked)} disabled={!me?.isOwner} />
            الدفع بالبطاقة داخل الموقع (بدون الانتقال لصفحة البنك){!pay.data.ngeniusSessionKeyConfigured && " — يعمل بعد حفظ المفتاح أعلاه"}
          </label>
        </div>
      )}
      <div className={provider === "zero" ? "grid gap-4 sm:grid-cols-2" : "hidden"}>
        <Field label="مفتاح Zero API" hint={pay.data.zeroKeyConfigured ? `محفوظ ومشفّر (${pay.data.zeroKeyPreview || "من الأسرار"}). اكتب مفتاحًا جديدًا لاستبداله` : "من لوحة Zero: الإعدادات ← المطورين ← مفاتيح API"}>
          <input className="input" dir="ltr" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="zk_…" disabled={!me?.isOwner} />
        </Field>
      </div>
      {provider === "ngenius" && <p className="text-xs leading-6 text-slate-500">آلية N-Genius: يُفتح للعميل صفحة الدفع الآمنة الخاصة بالبنك، وبعد الدفع يرجع لصفحة طلبه ويُعتمد الطلب فورًا بعد التحقق من خادم N-Genius نفسه (ويتحقق النظام تلقائيًا كل دقيقة أيضًا). عند الحفظ نتحقق من المفتاح والمنفذ قبل التفعيل.</p>}
      <p className={provider === "zero" ? "text-xs text-slate-500" : "hidden"}>
        آلية Zero: يُنشأ رابط دفع لكل طلب ويُفتح للعميل. لا يرسل Zero إشعارًا (Webhook) عند الدفع، لذا يتحقق النظام تلقائيًا كل دقيقة، وفور عودة العميل لصفحة طلبه. الرسوم المعلنة 4% + 1 ريال لكل عملية. الاسترداد يتم من لوحة Zero ثم يُسجَّل في الطلب هنا.
      </p>
      {me?.isOwner && <div className="flex justify-end"><button className="btn-primary" onClick={savePay}>حفظ إعدادات الدفع</button></div>}

      {t && (
        <div className="border-t pt-4">
          <h3 className="mb-3 font-semibold">ضريبة القيمة المضافة</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={t.vatRegistered} onChange={(e) => setT({ ...t, vatRegistered: e.target.checked })} /> المتجر مسجّل في الضريبة</label>
            <Field label="الرقم الضريبي"><input className="input" dir="ltr" value={t.vatNumber} onChange={(e) => setT({ ...t, vatNumber: e.target.value })} disabled={!t.vatRegistered} /></Field>
            <Field label="النسبة %"><input className="input" type="number" value={t.rateBp / 100} onChange={(e) => setT({ ...t, rateBp: Math.round(Number(e.target.value) * 100) })} disabled={!t.vatRegistered} /></Field>
          </div>
          <p className="mt-2 text-xs text-slate-500">الأسعار شاملة الضريبة. عند التسجيل تظهر قيمة الضريبة في السلة والطلب.</p>
          <div className="flex justify-end"><button className="btn-ghost" onClick={saveTax}>حفظ الضريبة</button></div>
        </div>
      )}
    </div>
  );
}
