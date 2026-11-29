import { FormEvent, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { ErrorBox, Field, Modal } from "./ui";

export const pwProblem = (p: string) =>
  p.length < 10 ? "10 أحرف على الأقل" : !/[A-Za-z]/.test(p) || !/\d/.test(p) ? "يجب أن تحتوي حروفًا إنجليزية وأرقامًا" : null;

/** Strong random password (letters + digits, no look-alike characters). */
export function genPassword(len = 14) {
  const a = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint32Array(len));
  let s = Array.from(r, (x) => a[x % a.length]).join("");
  if (!/\d/.test(s)) s = s.slice(1) + "7";
  return s;
}

/** The signed-in user changes their own password (other devices get signed out). */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { me } = useAuth();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const problem = next ? pwProblem(next) : null;
  const mismatch = again && again !== next;

  const close = () => { setCur(""); setNext(""); setAgain(""); setErr(null); setDone(false); onClose(); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (problem || mismatch) return;
    setBusy(true); setErr(null);
    try { await api("/auth/change-password", { body: { current: cur, next } }); setDone(true); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={close} title="تغيير كلمة المرور">
      {done ? (
        <div className="space-y-4 text-sm leading-7">
          <div className="rounded-lg bg-green-50 px-4 py-3 text-green-700">✅ تم تغيير كلمة المرور. سُجّل خروجك من الأجهزة الأخرى، وهذا الجهاز يبقى مسجّلًا.</div>
          <p className="text-slate-600">إذا عرض الآيفون «تحديث كلمة المرور المحفوظة» اضغط <b>تحديث</b> ليستمر الدخول بالـ Face ID.</p>
          <div className="flex justify-end"><button className="btn-primary" onClick={close}>تم</button></div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <input type="email" name="username" autoComplete="username" value={me?.email ?? ""} readOnly hidden />
          <ErrorBox error={err} />
          <Field label="كلمة المرور الحالية">
            <input className="input" dir="ltr" type={show ? "text" : "password"} autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
          </Field>
          <Field label="كلمة المرور الجديدة" hint={problem ?? "10 أحرف على الأقل، حروف إنجليزية وأرقام"}>
            <div className="flex gap-2">
              <input className={`input ${problem ? "border-red-400" : ""}`} dir="ltr" type={show ? "text" : "password"} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
              <button type="button" className="btn-ghost whitespace-nowrap text-xs" onClick={() => { const p = genPassword(); setNext(p); setAgain(p); setShow(true); }}>🎲 اقتراح</button>
            </div>
          </Field>
          <Field label="تأكيد كلمة المرور الجديدة" hint={mismatch ? "غير متطابقة" : undefined}>
            <input className={`input ${mismatch ? "border-red-400" : ""}`} dir="ltr" type={show ? "text" : "password"} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
          </Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> إظهار كلمات المرور</label>
          <div className="flex justify-end"><button className="btn-primary" disabled={busy || !!problem || !!mismatch || !cur || !next}>{busy ? "جارٍ الحفظ…" : "حفظ كلمة المرور"}</button></div>
        </form>
      )}
    </Modal>
  );
}

/** Owner / staff manager sets a new password for another staff member. */
export function SetStaffPasswordModal({ staff, onClose }: { staff: { id: string; name: string; email: string } | null; onClose: () => void }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const problem = pw ? pwProblem(pw) : null;
  const close = () => { setPw(""); setErr(null); setDone(false); onClose(); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!staff || problem) return;
    setBusy(true); setErr(null);
    try { await api(`/staff/${staff.id}`, { method: "PATCH", body: { password: pw } }); setDone(true); }
    catch (e: any) { setErr(e.message); }
    finally { setBusy(false); }
  };
  return (
    <Modal open={!!staff} onClose={close} title={`كلمة مرور جديدة لـ ${staff?.name ?? ""}`}>
      {done ? (
        <div className="space-y-4 text-sm">
          <div className="rounded-lg bg-green-50 px-4 py-3 text-green-700">✅ تم التعيين وسُجّل خروجه من كل الأجهزة. أرسل له البيانات بطريقة آمنة:</div>
          <div className="rounded-lg border bg-slate-50 p-3 font-mono text-sm" dir="ltr">{staff?.email}<br />{pw}</div>
          <div className="flex justify-between">
            <button className="btn-ghost" onClick={() => navigator.clipboard?.writeText(`${staff?.email}\n${pw}`)}>نسخ</button>
            <button className="btn-primary" onClick={close}>تم</button>
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <ErrorBox error={err} />
          <Field label="كلمة المرور الجديدة" hint={problem ?? "10 أحرف على الأقل، حروف إنجليزية وأرقام"}>
            <div className="flex gap-2">
              <input className="input font-mono" dir="ltr" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} required />
              <button type="button" className="btn-ghost whitespace-nowrap text-xs" onClick={() => setPw(genPassword())}>🎲 توليد</button>
            </div>
          </Field>
          <div className="flex justify-end"><button className="btn-primary" disabled={busy || !!problem || !pw}>تعيين</button></div>
        </form>
      )}
    </Modal>
  );
}
