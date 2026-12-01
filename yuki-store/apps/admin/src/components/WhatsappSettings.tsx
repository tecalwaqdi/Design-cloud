import { useEffect, useState } from "react";
import { api, fmtDate } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field, Notice, useLoad } from "./ui";

const EVENTS: [string, string][] = [
  ["otp", "رمز الدخول للعملاء"],
  ["customerPaid", "«تم استلام طلبك» للعميل بعد الدفع"],
  ["customerDelivered", "«تم تسليم طلبك» للعميل"],
  ["adminNewOrder", "تنبيه طلب جديد للموظفين"],
];
const STATUS: Record<string, string> = { APPROVED: "✅ معتمد", PENDING: "⏳ قيد المراجعة", REJECTED: "❌ مرفوض", PAUSED: "⏸ موقوف", DISABLED: "⛔ معطّل" };

export function WhatsappSettings() {
  const { me } = useAuth();
  const cfg = useLoad(() => api("/whatsapp"));
  const tpl = useLoad(() => api("/whatsapp/templates").catch(() => ({ items: [] })));
  const log = useLoad(() => api("/whatsapp/log"));
  const [f, setF] = useState<any>(null);
  const [token, setToken] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<any[] | null>(null);

  useEffect(() => {
    if (!cfg.data) return;
    const d = cfg.data;
    setF({ ...d, adminPhones: d.adminPhones.join(", "), adminUrl: d.adminUrl || location.origin, storeUrl: d.storeUrl || location.origin.replace("://admin.", "://").replace("yuki-admin", "yuki-store") });
  }, [cfg.data]);
  if (!f) return null;
  const owner = !!me?.isOwner;

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setErr(null);
    setMsg(null);
    try {
      await fn();
      setMsg(ok);
      cfg.reload();
      tpl.reload();
      log.reload();
    } catch (e: any) {
      setErr(e.message);
    }
  };
  const save = () =>
    run(async () => {
      await api("/whatsapp", {
        method: "PUT",
        body: {
          enabled: f.enabled, phoneNumberId: f.phoneNumberId.trim(), wabaId: f.wabaId.trim(), ...(token ? { accessToken: token } : {}), ...(appSecret ? { appSecret: appSecret.trim() } : {}), inboundLogin: f.inboundLogin,
          storeUrl: f.storeUrl.trim(), adminUrl: f.adminUrl.trim(), adminPhones: f.adminPhones.split(/[,\s]+/).filter(Boolean), events: f.events, templates: f.templates,
        },
      });
      setToken("");
      setAppSecret("");
    }, "تم حفظ إعدادات واتساب");

  return (
    <div className="card mb-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">إشعارات واتساب (WhatsApp Cloud API)</h2>
        <span className={`badge ${cfg.data.active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"}`}>{cfg.data.active ? "مفعّل" : "غير مفعّل"}</span>
      </div>
      <ErrorBox error={err} />
      {msg && <div className="rounded bg-green-50 p-2 text-sm text-green-700">{msg}</div>}
      {!owner && <Notice>تعديل إعدادات واتساب للمالك فقط.</Notice>}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-green-50 p-3 text-center"><div className="text-2xl font-bold text-green-700">{cfg.data.stats30d.free}</div><div className="text-xs text-green-700">رسائل مجانية (30 يومًا)</div></div>
        <div className="rounded-lg bg-amber-50 p-3 text-center"><div className="text-2xl font-bold text-amber-700">{cfg.data.stats30d.paid}</div><div className="text-xs text-amber-700">رسائل بقوالب مدفوعة (≈0.04 ريال)</div></div>
        <div className="rounded-lg bg-slate-50 p-3 text-center"><div className="text-2xl font-bold">{cfg.data.stats30d.inboundLogins}</div><div className="text-xs text-slate-500">دخول مجاني عبر واتساب</div></div>
      </div>

      <details className="rounded-lg border bg-slate-50 p-3 text-sm">
        <summary className="cursor-pointer font-medium">خطوات الربط (مرة واحدة)</summary>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-slate-700">
          <li>من business.facebook.com أنشئ حساب Meta Business ووثّقه (سجل تجاري أو وثيقة عمل حر).</li>
          <li>من developers.facebook.com أنشئ تطبيقًا من نوع Business وأضف منتج WhatsApp.</li>
          <li>أضف رقم المتجر (رقم غير مستخدم في تطبيق واتساب العادي) وأكّده برسالة.</li>
          <li>انسخ <b>Phone number ID</b> و<b>WhatsApp Business Account ID</b> من صفحة API Setup.</li>
          <li>من Business Settings ← System users أنشئ مستخدم نظام بصلاحية Admin، ثم Generate token بصلاحيتي whatsapp_business_messaging وwhatsapp_business_management، وانسخه هنا.</li>
          <li>من App Settings ← Basic انسخ <b>App Secret</b> والصقه هنا (للتحقق من أن الرسائل الواردة من Meta فعلًا).</li>
          <li>احفظ. ثم في WhatsApp ← Configuration ← Webhook: الصق «رابط الـ Webhook» و«رمز التحقق» الظاهرين أدناه، واضغط Verify، ثم فعّل الاشتراك في حقل <b>messages</b>.</li>
          <li>اضغط «إرسال القوالب لمراجعة Meta». القوالب تُستخدم فقط عندما تكون نافذة الـ 24 ساعة مغلقة؛ داخلها تُرسل الرسائل مجانًا.</li>
        </ol>
      </details>

      <fieldset disabled={!owner} className="grid gap-4 sm:grid-cols-2">
        <Field label="Phone number ID"><input className="input" dir="ltr" value={f.phoneNumberId} onChange={(e) => setF({ ...f, phoneNumberId: e.target.value })} /></Field>
        <Field label="WhatsApp Business Account ID"><input className="input" dir="ltr" value={f.wabaId} onChange={(e) => setF({ ...f, wabaId: e.target.value })} /></Field>
        <div className="sm:col-span-2">
          <Field label="مفتاح الوصول الدائم (System user token)" hint={cfg.data.tokenConfigured ? `محفوظ ومشفّر: ${cfg.data.tokenPreview}. اكتب مفتاحًا جديدًا لاستبداله` : "يُتحقق منه مع Meta قبل الحفظ، ويُخزَّن مشفّرًا ولا يظهر مجددًا"}>
            <input className="input" dir="ltr" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="EAAG…" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="App Secret" hint={cfg.data.appSecretConfigured ? "محفوظ ومشفّر. اكتب قيمة جديدة لاستبداله" : "مطلوب لاستقبال الرسائل والدخول المجاني"}>
            <input className="input" dir="ltr" type="password" autoComplete="off" value={appSecret} onChange={(e) => setAppSecret(e.target.value)} placeholder="32 حرفًا" />
          </Field>
        </div>
        <Field label="رابط المتجر (يُثبَّت في زر «عرض الطلب»)" hint="استخدم الدومين النهائي؛ تغييره لاحقًا يتطلب إعادة اعتماد القوالب"><input className="input" dir="ltr" value={f.storeUrl} onChange={(e) => setF({ ...f, storeUrl: e.target.value })} /></Field>
        <Field label="رابط لوحة التحكم"><input className="input" dir="ltr" value={f.adminUrl} onChange={(e) => setF({ ...f, adminUrl: e.target.value })} /></Field>
        <div className="sm:col-span-2"><Field label="أرقام الموظفين لتنبيهات الطلبات الجديدة" hint="حتى 5 أرقام، مفصولة بفاصلة"><input className="input" dir="ltr" value={f.adminPhones} onChange={(e) => setF({ ...f, adminPhones: e.target.value })} placeholder="05xxxxxxxx, 05xxxxxxxx" /></Field></div>
        <div className="sm:col-span-2 grid gap-2 sm:grid-cols-2">
          {EVENTS.map(([k, l]) => (
            <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.events[k]} onChange={(e) => setF({ ...f, events: { ...f.events, [k]: e.target.checked } })} /> {l}</label>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.inboundLogin} onChange={(e) => setF({ ...f, inboundLogin: e.target.checked })} /> الدخول المجاني: العميل يرسل الرمز من واتساب</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} /> تفعيل واتساب</label>
      </fieldset>
      {cfg.data.verifyToken && (
        <div className="space-y-2 rounded-lg border p-3 text-sm">
          <div className="font-medium">ربط استقبال الرسائل (Webhook) في Meta</div>
          <div>رابط الـ Webhook: <code className="select-all rounded bg-slate-100 px-2" dir="ltr">{cfg.data.webhookUrl || "احفظ رابط المتجر أولًا"}</code></div>
          <div>رمز التحقق (Verify token): <code className="select-all rounded bg-slate-100 px-2" dir="ltr">{cfg.data.verifyToken}</code></div>
          <div>الحالة: {cfg.data.webhookVerifiedAt ? `✅ تم التحقق ${fmtDate(cfg.data.webhookVerifiedAt)}` : "⏳ لم يتحقق Meta بعد"} · الدخول المجاني: {cfg.data.inboundLoginReady ? "✅ يعمل" : "غير جاهز"}</div>
        </div>
      )}
      {owner && <div className="flex justify-end"><button className="btn-primary" onClick={save}>حفظ</button></div>}

      <div className="border-t pt-4">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold">قوالب الرسائل</h3>
          {owner && <button className="btn-ghost" onClick={() => run(async () => setSubmitted((await api("/whatsapp/templates/submit", { body: {} })).results), "أُرسلت القوالب للمراجعة")}>إرسال القوالب لمراجعة Meta</button>}
        </div>
        <table className="w-full text-sm">
          <thead><tr><th className="th">القالب</th><th className="th">الاستخدام</th><th className="th">الحالة لدى Meta</th></tr></thead>
          <tbody>
            {([["otp", "رمز الدخول"], ["orderReceived", "تم استلام الطلب"], ["orderDelivered", "تم التسليم"], ["adminNewOrder", "تنبيه الموظفين"]] as const).map(([k, l]) => {
              const name = f.templates[k];
              const st = tpl.data?.items?.find((t: any) => t.name === name);
              const sub = submitted?.find((r) => r.key === k);
              return (
                <tr key={k}>
                  <td className="td font-mono text-xs" dir="ltr">{name}</td>
                  <td className="td">{l}</td>
                  <td className="td">{st ? STATUS[st.status] ?? st.status : sub ? (sub.ok ? "⏳ أُرسل" : `❌ ${sub.error}`) : "—"}{st?.rejected_reason && st.rejected_reason !== "NONE" ? ` (${st.rejected_reason})` : ""}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-slate-500">لا تُرسل بيانات التسليم (الأكواد والحسابات) عبر واتساب؛ الرسالة تحتوي زرًا يفتح صفحة الطلب المحمية بتسجيل الدخول.</p>
      </div>

      <div className="flex flex-wrap items-end gap-2 border-t pt-4">
        <Field label="رسالة تجربة (قالب hello_world من Meta)"><input className="input" dir="ltr" placeholder="05xxxxxxxx" value={testPhone} onChange={(e) => setTestPhone(e.target.value)} /></Field>
        <button className="btn-ghost" disabled={!cfg.data.active || !testPhone} onClick={() => run(() => api("/whatsapp/test", { body: { phone: testPhone } }), "أُرسلت رسالة التجربة")}>إرسال</button>
      </div>

      {Array.isArray(log.data) && log.data.length > 0 && (
        <div className="max-h-56 overflow-y-auto border-t pt-3">
          <table className="w-full text-xs">
            <tbody>{log.data.map((m: any) => (
              <tr key={m.id} className="border-t"><td className="px-2 py-1">{fmtDate(m.createdAt)}</td><td className="px-2 py-1">{m.purpose}</td><td className="px-2 py-1" dir="ltr">{m.to}</td><td className="px-2 py-1">{m.status === "sent" ? "✅" : `❌ ${m.error ?? ""}`}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
