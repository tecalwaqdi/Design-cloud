'use client';
import { startAuthentication } from '@simplewebauthn/browser';
import { KeyRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button, Card, ErrorText, Field, Input, Note } from './ui';

function Frame({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  const { t, lang, setLang } = useI18n();
  return <><div className="mb-5 flex items-center justify-between"><span className="flex items-center gap-2.5 font-bold"><img src="/icon.svg" alt="" width={28} height={28} />Global AI Trading</span><Button kind="quiet" size="sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'English' : 'العربية'}</Button></div><Card><h1 className="mb-1">{title}</h1>{note && <p className="mb-4 text-soft">{note}</p>}{children}</Card><p className="mt-4 text-center text-sm text-soft">{t('التداول الحقيقي معطّل حتى يفعّله المالك من اللوحة.', 'Real trading stays off until the owner turns it on in the panel.')}</p></>;
}
const enter = () => { const n = new URLSearchParams(location.search).get('next') ?? '/'; location.assign(/^\/(?![/\\])/.test(n) ? n : '/'); };
function useForm(send: (f: Record<string, string>) => Promise<unknown>) {
  const [f, set] = useState<Record<string, string>>({}), [err, setErr] = useState<unknown>(null), [busy, setBusy] = useState(false);
  return { f, err, busy, bind: (k: string) => ({ value: f[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement>) => set((x) => ({ ...x, [k]: e.target.value })) }), submit: async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(null); try { await send(f); } catch (x) { setErr(x); setBusy(false); } }, setErr };
}
export function Login() {
  const { t } = useI18n(), [need, setNeed] = useState(false);
  useEffect(() => { api('auth/state').then((s) => s.needsSetup && location.replace('/setup')).catch(() => undefined); }, []);
  const x = useForm(async (f) => { try { await api('auth/login', 'POST', { email: f.email, password: f.password, ...(f.code ? { code: f.code } : {}) }); enter(); } catch (e) { if ((e as ApiError).code === 'TOTP_REQUIRED') setNeed(true); throw e; } });
  const pk = async () => { try { const o = await api('auth/passkey/options', 'POST'); const response = await startAuthentication({ optionsJSON: o.options }); await api('auth/passkey/login', 'POST', { id: o.id, response }); enter(); } catch (e) { x.setErr(e instanceof ApiError ? e : new ApiError('PASSKEY_INVALID', 0)); } };
  return <Frame title={t('تسجيل الدخول', 'Sign in')}><form onSubmit={x.submit} className="mt-4 space-y-4"><Field label={t('البريد الإلكتروني', 'Email')}><Input type="email" autoComplete="username" required {...x.bind('email')} /></Field><Field label={t('كلمة المرور', 'Password')}><Input type="password" autoComplete="current-password" required {...x.bind('password')} /></Field>{need && <Field label={t('رمز المصادقة الثنائية أو رمز استرداد', 'Two-step code or recovery code')}><Input autoFocus autoComplete="one-time-code" dir="ltr" {...x.bind('code')} /></Field>}{x.err != null && <Note tone={need && (x.err as ApiError).code === 'TOTP_REQUIRED' ? 'info' : 'bad'}><ErrorText e={x.err} /></Note>}<Button type="submit" kind="primary" size="lg" busy={x.busy} className="w-full">{t('دخول', 'Sign in')}</Button><Button size="lg" className="w-full" onClick={pk}><KeyRound className="size-4" />{t('الدخول بمفتاح مرور', 'Use a passkey')}</Button></form></Frame>;
}
export function Setup() {
  const { t } = useI18n();
  useEffect(() => { api('auth/state').then((s) => !s.needsSetup && location.replace('/login')).catch(() => undefined); }, []);
  const x = useForm(async (f) => { await api('auth/setup', 'POST', { token: f.token, name: f.name, email: f.email, password: f.password }); location.assign('/start'); });
  return <Frame title={t('إنشاء حساب المالك', 'Create the owner account')} note={t('تُنفّذ هذه الخطوة مرة واحدة. رمز التهيئة يظهر عند تشغيل النظام على جهازك.', 'You do this once. The setup code is shown when you start the platform.')}><form onSubmit={x.submit} className="space-y-4"><Field label={t('رمز التهيئة', 'Setup code')}><Input dir="ltr" autoComplete="off" required {...x.bind('token')} /></Field><Field label={t('الاسم', 'Name')}><Input required autoComplete="name" {...x.bind('name')} /></Field><Field label={t('البريد الإلكتروني', 'Email')}><Input type="email" required autoComplete="username" {...x.bind('email')} /></Field><Field label={t('كلمة المرور', 'Password')} hint={t('12 حرفاً على الأقل، مع أحرف كبيرة وصغيرة وأرقام.', 'At least 12 characters, with upper case, lower case and digits.')}><Input type="password" required autoComplete="new-password" {...x.bind('password')} /></Field>{x.err != null && <Note tone="bad"><ErrorText e={x.err} /></Note>}<Button type="submit" kind="primary" size="lg" busy={x.busy} className="w-full">{t('إنشاء الحساب', 'Create account')}</Button></form></Frame>;
}
export function Invite() {
  const { t } = useI18n();
  const x = useForm(async (f) => { await api('auth/invite/accept', 'POST', { token: location.hash.slice(1), name: f.name, password: f.password }); location.assign('/'); });
  return <Frame title={t('قبول الدعوة', 'Accept the invitation')} note={t('لا تمنح الدعوة صلاحية على أي حساب مالي. يحددها المالك لاحقاً.', 'An invitation gives no right to any financial account. The owner sets that later.')}><form onSubmit={x.submit} className="space-y-4"><Field label={t('الاسم', 'Name')}><Input required {...x.bind('name')} /></Field><Field label={t('كلمة المرور', 'Password')} hint={t('12 حرفاً على الأقل، مع أحرف كبيرة وصغيرة وأرقام.', 'At least 12 characters, with upper case, lower case and digits.')}><Input type="password" required autoComplete="new-password" {...x.bind('password')} /></Field>{x.err != null && <Note tone="bad"><ErrorText e={x.err} /></Note>}<Button type="submit" kind="primary" size="lg" busy={x.busy} className="w-full">{t('انضمام', 'Join')}</Button></form></Frame>;
}
