'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, onStepUp } from '@/lib/api';
import { api } from '@/lib/api';
import { I18nProvider, useI18n } from '@/lib/i18n';
import { Lang } from '@/lib/labels';
import { Button, Dialog, ErrorText, Field, Input, Note, Toaster } from './ui';

export function Providers({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 5_000, refetchOnWindowFocus: true, retry: (n, e) => n < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) } } }));
  return <QueryClientProvider client={qc}><I18nProvider initial={lang}><Toaster><StepUp />{children}</Toaster></I18nProvider></QueryClientProvider>;
}
/** One window for every sensitive action. After it passes, the refused request is sent again by itself. */
function StepUp() {
  const { t } = useI18n(), [open, setOpen] = useState(false), [pw, setPw] = useState(''), [code, setCode] = useState(''), [err, setErr] = useState<unknown>(null), [busy, setBusy] = useState(false);
  const done = useRef<((v: boolean) => void) | null>(null);
  const finish = useCallback((v: boolean) => { setOpen(false); setPw(''); setCode(''); setErr(null); done.current?.(v); done.current = null; }, []);
  useEffect(() => { onStepUp(() => new Promise<boolean>((ok) => { done.current?.(false); done.current = ok; setOpen(true); })); return () => onStepUp(null); }, []);
  const submit = async (e: React.FormEvent) => { e.preventDefault(); setBusy(true); setErr(null); try { await api('auth/step-up', 'POST', { password: pw, ...(code ? { code } : {}) }); finish(true); } catch (x) { setErr(x); } finally { setBusy(false); } };
  return <Dialog open={open} onClose={() => finish(false)} title={t('تأكيد الهوية', 'Confirm it is you')} note={t('هذه عملية حساسة، فأدخل كلمة مرورك مرة أخرى.', 'This is a sensitive action, so enter your password again.')}>
    <form onSubmit={submit} className="space-y-4"><Field label={t('كلمة المرور', 'Password')}><Input type="password" autoFocus autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required /></Field><Field label={t('رمز المصادقة الثنائية (إن كان مفعلاً)', 'Two-step code (if turned on)')}><Input value={code} onChange={(e) => setCode(e.target.value)} dir="ltr" autoComplete="one-time-code" /></Field>{err != null && <Note tone="bad"><ErrorText e={err} /></Note>}<div className="flex justify-end gap-2"><Button onClick={() => finish(false)}>{t('رجوع', 'Back')}</Button><Button type="submit" kind="primary" busy={busy}>{t('تأكيد', 'Confirm')}</Button></div></form>
  </Dialog>;
}
