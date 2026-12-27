'use client';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { label, READINESS } from '@/lib/labels';
import { Badge, Button, Confirm, Q, useAct } from './ui';

const FIX: Record<string, string> = { ELIGIBILITY: '/brokers', CONNECTION: '/brokers#connections', PRICES: '/exchanges#sources', RECONCILE: '/accounts', LIMITS: '/risk', PAPER_TESTS: '/trade', HALT_DRILL: '/halt', ALERTS: '/notifications#channels', BACKUP: '/system#backups', TOTP: '/security', NOT_HALTED: '/halt' };
export function Readiness({ accountId }: { accountId: string }) {
  const { t, lang } = useI18n(), { me, accounts } = usePanel(), a = accounts.find((x) => x.id === accountId), [ask, setAsk] = useState(false), q = useApi<any>(`accounts/${accountId}/readiness`);
  const live = useAct(() => api(`accounts/${accountId}/enable-live`, 'POST', { confirm: a!.name }), { ok: t('فُعّل التداول الحقيقي لهذا الحساب.', 'Live trading is on for this account.'), done: () => setAsk(false) });
  return <Q q={q}>{(r) => <div className="space-y-3"><ul className="divide-y rounded-md border">{r.items.map((i: any) => <li key={i.key} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"><Badge tone={i.ok ? 'good' : 'warn'} icon>{i.ok ? t('جاهز', 'Ready') : t('ناقص', 'Missing')}</Badge><span className="font-medium">{label(READINESS, i.key, lang)}</span>{!i.ok && lang === 'ar' && <span className="text-sm text-soft">{i.why}</span>}{!i.ok && FIX[i.key] && <Link href={FIX[i.key]} className="ms-auto text-sm text-accent underline">{t('إصلاح', 'Fix')}</Link>}</li>)}</ul>
    {a?.env === 'LIVE' && <><Button kind="danger" why={r.enabled ? t('مفعّل', 'Already on') : !me.isOwner ? t('للمالك فقط', 'Owner only') : !r.ready ? t('أكمل كل البنود أولاً', 'Finish every item first') : null} onClick={() => setAsk(true)}>{t('تفعيل التداول الحقيقي', 'Turn on live trading')}</Button><Confirm open={ask} onClose={() => setAsk(false)} typed={a.name} title={t('تفعيل التداول بأموال حقيقية', 'Trade with real money')} confirm={t('فعّل الحقيقي', 'Turn on live')} busy={live.isPending} onConfirm={() => live.mutate()}>{t('بعد التفعيل يمكن لأوامرك أن تنفق أموالاً حقيقية من هذا الحساب. لن يُنشأ أي أمر الآن ولن تُعاد إشارات المحاكاة.', 'After this, your orders can spend real money from this account. No order is made now and no simulated signal is replayed.')}</Confirm></>}</div>}</Q>;
}
