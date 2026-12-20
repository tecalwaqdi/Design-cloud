import { useEffect, useState } from "react";
import { api } from "../api";
import { ErrorBox, Field, useLoad } from "./ui";

/** Built-in Pushover sounds (custom ones uploaded on pushover.net appear too). */
const BUILTIN: Record<string, string> = {
  pushover: "Pushover (افتراضي)", bike: "🚲 دراجة (Bike)", cashregister: "💰 كاشير", magic: "✨ سحري", siren: "🚨 صفارة", bugle: "📯 بوق", incoming: "📥 وارد", intermission: "🎵 فاصل", classical: "🎻 كلاسيكي", cosmic: "🌌 كوني", falling: "⬇️ سقوط", gamelan: "🔔 جاملان", mechanical: "⚙️ ميكانيكي", pianobar: "🎹 بيانو", spacealarm: "🛸 إنذار فضائي", tugboat: "🚢 سفينة", alien: "👽 فضائي (طويل)", climb: "📈 صعود (طويل)", persistent: "🔁 متواصل (طويل)", echo: "🔊 صدى (طويل)", updown: "↕️ صعود وهبوط (طويل)", vibrate: "📳 اهتزاز فقط", none: "🔕 بدون صوت",
};
const KINDS = [["order", "🛒 طلب جديد"], ["review", "⭐ تقييم جديد"], ["reviewBad", "⚠️ تقييم سيئ (نجمتين أو أقل)"], ["support", "💬 تذكرة دعم"]] as const;

/** Owner alerts with a distinctive sound (also on iPhone), via the Pushover app. */
export function PushoverSettings() {
  const d = useLoad(() => api<any>("/settings/pushover"));
  const [f, setF] = useState<any>(null);
  const [userKey, setUserKey] = useState("");
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (d.data) setF(d.data); }, [d.data]);
  if (!f) return <ErrorBox error={d.error} />;

  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setErr(null); setMsg(null);
    try { setMsg(await fn()); } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  const save = (patch: any = {}) => run(async () => {
    const body = { enabled: f.enabled, sounds: f.sounds, events: f.events, emergencyOrders: f.emergencyOrders, userKey: userKey.trim(), token: token.trim(), ...patch };
    const r = await api<any>("/settings/pushover", { method: "PUT", body });
    setF(r); setUserKey(""); setToken("");
    return r.devices?.length ? `تم الحفظ ✅ الأجهزة المرتبطة: ${r.devices.join("، ")}` : "تم الحفظ ✅";
  });
  const test = (kind: string) => run(async () => { await api("/settings/pushover/test", { body: { kind } }); return "أُرسل التنبيه، شيّك جوالك 📲"; });
  const custom = Object.keys(f.availableSounds ?? {}).filter((k) => !(k in BUILTIN));
  const soundOpts = [...custom.map((k) => [k, `🎧 ${f.availableSounds[k]} (نغمتك)`]), ...Object.entries(BUILTIN)];
  const setSound = (k: string, v: string) => setF({ ...f, sounds: { ...f.sounds, [k]: v } });

  return (
    <div className="card space-y-4">
      <div>
        <h2 className="font-semibold">🔔 تنبيهات بنغمة مميزة (تطبيق Pushover)</h2>
        <p className="text-sm text-slate-500">يصلك كل طلب وتقييم وتذكرة بنغمة تختارها أنت، حتى على الآيفون. {f.configured ? <b className="text-green-700">مربوط ({f.userKeyPreview})</b> : <b className="text-amber-700">غير مربوط</b>}</p>
      </div>
      {!f.configured && (
        <ol className="list-decimal space-y-1 rounded-lg bg-slate-50 p-3 ps-8 text-sm text-slate-700">
          <li>حمّل تطبيق <b>Pushover</b> من App Store أو Google Play وسجّل حسابًا.</li>
          <li>ادخل <a className="text-brand-600 underline" href="https://pushover.net" target="_blank" rel="noreferrer">pushover.net</a> وسجّل دخولك، وانسخ <b>Your User Key</b> الظاهر أعلى الصفحة.</li>
          <li>في نفس الصفحة أسفل: <b>Create an Application/API Token</b> ← الاسم «LUFY STORE» ← <b>Create</b>، وانسخ <b>API Token/Key</b>.</li>
          <li>الصقهما هنا واحفظ، ثم جرّب.</li>
        </ol>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <Field label={f.configured ? "User Key (اتركه فارغًا للإبقاء)" : "User Key"}><input className="input" dir="ltr" autoComplete="off" value={userKey} onChange={(e) => setUserKey(e.target.value)} placeholder="uQiRzpo4DXghDmr9QzzfQu27cmVRsG" /></Field>
        <Field label={f.configured ? "API Token (اتركه فارغًا للإبقاء)" : "API Token"}><input className="input" dir="ltr" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder="azGDORePK8gMaC0QOYAMyEEuzJnyUi" /></Field>
      </div>

      <div className="space-y-2">
        <div className="text-sm font-medium">النغمة لكل نوع</div>
        {KINDS.map(([k, l]) => (
          <div key={k} className="flex flex-wrap items-center gap-2">
            <span className="w-52 text-sm">{l}</span>
            <select className="input w-auto" value={f.sounds[k]} onChange={(e) => setSound(k, e.target.value)}>
              {soundOpts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select>
            {f.configured && <button type="button" className="btn-ghost text-xs" disabled={busy} onClick={() => test(k)}>▶︎ جرّب</button>}
          </div>
        ))}
        <p className="text-xs text-slate-500">نغمتك الخاصة: من pushover.net ← <b>Your Custom Sounds</b> ارفع ملف MP3 (أقل من 30 ثانية)، ثم احفظ هنا لتظهر في القائمة. لتجربة النغمة اضغط «جرّب» بعد الحفظ.</p>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.events.order} onChange={(e) => setF({ ...f, events: { ...f.events, order: e.target.checked } })} /> الطلبات</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.events.review} onChange={(e) => setF({ ...f, events: { ...f.events, review: e.target.checked } })} /> التقييمات</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.events.support} onChange={(e) => setF({ ...f, events: { ...f.events, support: e.target.checked } })} /> تذاكر الدعم</label>
      </div>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={f.emergencyOrders} onChange={(e) => setF({ ...f, emergencyOrders: e.target.checked })} /><span><b>🚨 تنبيه طارئ للطلبات:</b> يرن حتى لو الجوال صامت أو «عدم الإزعاج»، ويتكرر كل دقيقة لين تضغط «Acknowledge» في التطبيق (بحد أقصى 30 دقيقة).</span></label>
      <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={f.enabled} onChange={(e) => setF({ ...f, enabled: e.target.checked })} /> تفعيل تنبيهات Pushover</label>

      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={busy} onClick={() => save()}>{busy ? "جارٍ…" : "حفظ"}</button>
        {f.configured && <button className="btn-ghost" disabled={busy} onClick={() => test("test")}>إرسال تجربة</button>}
      </div>
      {msg && <div className="text-sm text-green-700">{msg}</div>}
      {err && <div className="text-sm text-red-600">{err}</div>}
    </div>
  );
}
