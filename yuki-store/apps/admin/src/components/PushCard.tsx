import { useEffect, useState } from "react";
import { api } from "../api";

type State = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on";

const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
const keyBytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((b64.length + 3) % 4)), (c) => c.charCodeAt(0));

export async function registerAdminSW() {
  if (!("serviceWorker" in navigator)) return null;
  return navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => null);
}

/** Turn on push notifications (new orders, support tickets) for this phone/computer. */
export function PushCard({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [hidden, setHidden] = useState(() => compact && localStorage.getItem("yk_push_dismiss") === "1");

  const check = async () => {
    if (isIOS() && !isStandalone()) return setState("ios-install");
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
    if (Notification.permission === "denied") return setState("denied");
    const reg = await registerAdminSW();
    const sub = await reg?.pushManager.getSubscription();
    setState(sub ? "on" : "off");
  };
  useEffect(() => { check(); }, []);

  const enable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setState(perm === "denied" ? "denied" : "off"); return; }
      const reg = (await registerAdminSW())!;
      await navigator.serviceWorker.ready;
      const { publicKey } = await api<{ publicKey: string }>("/push/key");
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
      await api("/push/subscribe", { body: sub.toJSON() });
      setState("on");
      await api("/push/test", { body: {} });
      setMsg("تم التفعيل ✓ أرسلنا لك إشعارًا تجريبيًا الآن.");
    } catch (e: any) {
      setMsg(e?.message || "تعذّر التفعيل");
    } finally {
      setBusy(false);
    }
  };
  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) { await api("/push/unsubscribe", { body: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
      setState("off");
      setMsg("أُوقفت الإشعارات على هذا الجهاز.");
    } finally {
      setBusy(false);
    }
  };
  const test = async () => {
    setBusy(true);
    try {
      const r = await api<{ sent: number }>("/push/test", { body: {} });
      setMsg(r.sent ? "أُرسل إشعار تجريبي ✓ يصل خلال ثوانٍ." : "لم يُرسل: أعد تفعيل الإشعارات على هذا الجهاز.");
    } finally {
      setBusy(false);
    }
  };

  if (state === "loading" || hidden || (compact && state === "on")) return null;
  return (
    <div className={`mb-4 rounded-xl border p-4 ${state === "on" ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="text-2xl">🔔</div>
        <div className="min-w-0 flex-1 text-sm leading-7">
          <div className="font-semibold text-slate-900">إشعارات الطلبات والتقييمات على جوالك</div>
          {state === "on" && <p className="text-emerald-800">مفعّلة على هذا الجهاز: يصلك إشعار فوري عند كل طلب مدفوع جديد وكل تذكرة دعم وكل تقييم، حتى واللوحة مغلقة.</p>}
          {state === "off" && <p className="text-slate-700">فعّلها ليصلك إشعار فوري (مجاني) عند كل طلب جديد وتذكرة دعم وتقييم، مثل إشعارات التطبيقات.</p>}
          {state === "denied" && <p className="text-red-700">الإشعارات محظورة لهذا الموقع. افتح إعدادات المتصفح ← الإشعارات ← اسمح للوحة، ثم أعد تحميل الصفحة.</p>}
          {state === "unsupported" && <p className="text-slate-700">هذا المتصفح لا يدعم الإشعارات. استخدم Chrome على أندرويد أو الكمبيوتر، أو Safari على آيفون بعد إضافة اللوحة للشاشة الرئيسية.</p>}
          {state === "ios-install" && (
            <div className="text-slate-700">
              على الآيفون تعمل الإشعارات بعد إضافة اللوحة كتطبيق:
              <ol className="mt-1 list-decimal pr-5">
                <li>اضغط زر <b>المشاركة</b> <span className="inline-block rounded border px-1">⬆︎</span> في Safari.</li>
                <li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>إضافة</b>.</li>
                <li>افتح اللوحة من <b>أيقونة يوكي</b> الجديدة، وارجع لهذه البطاقة واضغط تفعيل.</li>
              </ol>
              <span className="text-xs text-slate-500">يتطلب iOS 16.4 أو أحدث.</span>
            </div>
          )}
          {msg && <p className="mt-1 font-medium text-slate-900">{msg}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {state === "off" && <button className="btn-primary" disabled={busy} onClick={enable}>{busy ? "جارٍ التفعيل…" : "تفعيل الإشعارات"}</button>}
          {state === "on" && <><button className="btn-ghost" disabled={busy} onClick={test}>إرسال تجربة</button><button className="btn-ghost" disabled={busy} onClick={disable}>إيقاف</button></>}
          {compact && state !== "on" && <button className="text-xs text-slate-500 underline" onClick={() => { localStorage.setItem("yk_push_dismiss", "1"); setHidden(true); }}>لاحقًا</button>}
        </div>
      </div>
    </div>
  );
}
