'use client';
import { createContext, useContext, useMemo, useState } from 'react';
import { ENV, label, Lang, MISC, ORDER_STATUS, REASON } from './labels';

export interface I18n {
  lang: Lang; setLang: (l: Lang) => void; t: (ar: string, en: string) => string;
  misc: (k?: string | null) => string; env: (k?: string | null) => string; status: (k?: string | null) => string; why: (k?: string | null) => string;
  num: (v: unknown, digits?: number) => string; money: (v: unknown, cur?: string, digits?: number) => string; pct: (v: unknown) => string; when: (v: unknown, o?: 'time' | 'date' | 'full') => string; ago: (v: unknown) => string;
  tz: string; setTz: (t: string) => void;
}
const Ctx = createContext<I18n>(null as never);
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ initial, children }: { initial: Lang; children: React.ReactNode }) {
  const [lang, set] = useState<Lang>(initial), [tz, setTz] = useState('Asia/Riyadh');
  const v = useMemo<I18n>(() => {
    const t = (ar: string, en: string) => (lang === 'ar' ? ar : en), loc = lang === 'ar' ? 'ar-SA-u-ca-gregory-nu-latn' : 'en-GB';
    // The marks keep a signed number together inside Arabic text.
    const iso = (s: string) => `\u2066${s}\u2069`;
    const num = (x: unknown, d = 2) => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? '—' : iso(Number(x).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })));
    const date = (x: unknown) => { const d = new Date(x as string); return isNaN(+d) || x === null || x === undefined ? null : d; };
    return {
      lang, tz, setTz, t,
      setLang: (l) => { document.cookie = `gat_lang=${l};path=/;max-age=31536000;samesite=lax`; document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; set(l); },
      misc: (k) => label(MISC, k, lang), env: (k) => label(ENV, k, lang), status: (k) => label(ORDER_STATUS, k, lang), why: (k) => { const c = REASON[k ?? ''] ? k : (k ?? '').split(':')[0]; return REASON[c ?? ''] ? label(REASON, c, lang) : label(MISC, k, lang); },
      num, money: (x, c, d = 2) => { const n = num(x, d); return n === '—' || !c ? n : `${n} ${c}`; }, pct: (x) => { const n = num(x); return n === '—' ? n : `${n}%`; },
      when: (x, o = 'full') => { const d = date(x); if (!d) return '—'; return new Intl.DateTimeFormat(loc, { timeZone: tz, ...(o === 'time' ? { timeStyle: 'medium' } : o === 'date' ? { dateStyle: 'medium' } : { dateStyle: 'medium', timeStyle: 'short' }), hour12: o === 'date' ? undefined : false } as Intl.DateTimeFormatOptions).format(d); },
      ago: (x) => { const d = date(x); if (!d) return t('لم يحدث بعد', 'never'); const s = Math.round((+d - Date.now()) / 1000), a = Math.abs(s), f = new Intl.RelativeTimeFormat(lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en', { numeric: 'auto' }); return a < 60 ? f.format(s, 'second') : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : f.format(Math.round(s / 86400), 'day'); },
    };
  }, [lang, tz]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
