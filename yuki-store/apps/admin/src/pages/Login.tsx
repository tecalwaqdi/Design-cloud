import { useEffect, useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { api } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field } from "../components/ui";

type Step = "loading" | "setup" | "login" | "2fa_setup" | "2fa_pending";

export function LoginPage() {
  const { refresh } = useAuth();
  const [step, setStep] = useState<Step>("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ token: "", name: "", email: "", password: "", code: "" });
  const [qr, setQr] = useState<{ img: string; secret: string } | null>(null);

  useEffect(() => {
    api<{ needsSetup: boolean }>("/auth/setup").then((r) => setStep(r.needsSetup ? "setup" : "login")).catch(() => setStep("login"));
  }, []);

  useEffect(() => {
    if (step !== "2fa_setup") return;
    api<{ secret: string; otpauth: string }>("/auth/2fa/setup", { body: {} })
      .then(async (r) => setQr({ secret: r.secret, img: await QRCode.toDataURL(r.otpauth, { margin: 1, width: 220 }) }))
      .catch((e) => setError(e.message));
  }, [step]);

  const run = (fn: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 to-brand-700 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <h1 className="mb-1 text-2xl font-bold">لوحة تحكم يوكي ستور</h1>
        <p className="mb-6 text-sm text-slate-500">
          {step === "setup" && "تهيئة المتجر لأول مرة: أنشئ حساب المالك"}
          {step === "login" && "سجّل الدخول لحسابك"}
          {step === "2fa_setup" && "التحقق بخطوتين مفعّل للمتجر: امسح الرمز بتطبيق Google Authenticator أو Microsoft Authenticator"}
          {step === "2fa_pending" && "أدخل الرمز من تطبيق المصادقة"}
        </p>
        <ErrorBox error={error} />

        {step === "setup" && (
          <form className="space-y-4" onSubmit={run(async () => {
            const r = await api<{ next: Step }>("/auth/setup", { body: { token: f.token, name: f.name, email: f.email, password: f.password } });
            setStep(r.next);
          })}>
            <Field label="رمز التهيئة" hint="الرمز السري الذي سلّمك إياه المطوّر عند النشر"><input className="input" value={f.token} onChange={set("token")} required /></Field>
            <Field label="الاسم"><input className="input" value={f.name} onChange={set("name")} required /></Field>
            <Field label="البريد الإلكتروني"><input className="input" type="email" dir="ltr" value={f.email} onChange={set("email")} required /></Field>
            <Field label="كلمة المرور" hint="10 أحرف على الأقل، حروف وأرقام"><input className="input" type="password" dir="ltr" value={f.password} onChange={set("password")} required /></Field>
            <button className="btn-primary w-full" disabled={busy}>إنشاء حساب المالك</button>
          </form>
        )}

        {step === "login" && (
          <form className="space-y-4" onSubmit={run(async () => {
            const r = await api<{ next: Step | "active" }>("/auth/login", { body: { email: f.email, password: f.password } });
            if (r.next === "active") await refresh();
            else setStep(r.next);
          })}>
            <Field label="البريد الإلكتروني"><input className="input" type="email" name="email" id="email" dir="ltr" value={f.email} onChange={set("email")} required autoComplete="username" autoCapitalize="none" inputMode="email" /></Field>
            <Field label="كلمة المرور"><input className="input" type="password" name="password" id="password" dir="ltr" value={f.password} onChange={set("password")} required autoComplete="current-password" /></Field>
            <button className="btn-primary w-full" disabled={busy}>دخول</button>
          </form>
        )}

        {(step === "2fa_setup" || step === "2fa_pending") && (
          <form className="space-y-4" onSubmit={run(async () => {
            await api("/auth/2fa/verify", { body: { code: f.code } });
            await refresh();
          })}>
            {step === "2fa_setup" && qr && (
              <div className="flex flex-col items-center gap-2">
                <img src={qr.img} alt="QR" className="rounded-lg border" />
                <code className="select-all rounded bg-slate-100 px-2 py-1 text-xs" dir="ltr">{qr.secret}</code>
              </div>
            )}
            <Field label="رمز التحقق (6 أرقام)">
              <input className="input text-center text-lg tracking-[0.5em]" dir="ltr" inputMode="numeric" maxLength={6} value={f.code} onChange={set("code")} required autoFocus />
            </Field>
            <button className="btn-primary w-full" disabled={busy}>تأكيد</button>
          </form>
        )}
      </div>
    </div>
  );
}
