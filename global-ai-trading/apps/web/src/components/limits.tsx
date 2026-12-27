'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { InstrumentPicker } from './trade';
import { Button, Empty, Field, Input, Note, Q, Switch, useAct } from './ui';

const MONEY = ['capital', 'maxOrderValue', 'maxPositionValue', 'maxGrossExposure', 'maxDailyLoss', 'maxWeeklyLoss', 'maxMonthlyLoss'], INT = ['maxOpenOrders', 'maxOrdersPerDay', 'maxSpreadBps', 'maxSlippageBps'];
export function LimitsForm({ accountId, full }: { accountId: string; full?: boolean }) {
  const q = useApi<any>(`accounts/${accountId}/limits`), { t } = useI18n();
  return <Q q={q}>{(d) => (d.limits ? <Form key={d.limits.version} accountId={accountId} l={d.limits} full={full} /> : <Empty>{t('لا توجد حدود معتمدة بعد. فعّل التداول التجريبي لهذا الحساب من صفحة الحساب لتُنشأ.', 'There are no approved limits yet. Turn on paper trading on the account page to create them.')}</Empty>)}</Q>;
}
function Form({ accountId, l, full }: { accountId: string; l: any; full?: boolean }) {
  const { t, lang } = useI18n(), { can } = usePanel(), read = !can('risk:manage');
  const init = () => ({ ...Object.fromEntries([...MONEY, ...INT, 'maxConcentrationPct', 'maxDrawdownPct'].map((k) => [k, String(Number(l[k]))])), resetTimezone: l.resetTimezone, tradeFrom: l.tradeFrom ?? '', tradeTo: l.tradeTo ?? '', allowInstruments: l.allowInstruments ?? [], blockInstruments: l.blockInstruments ?? [] }) as any;
  const [f, set] = useState<any>(init), [pick, setPick] = useState<'allowInstruments' | 'blockInstruments' | null>(null), [bad, setBad] = useState<string[]>([]);
  useEffect(() => { set(init()); }, [l.version]);
  const save = useAct(() => { const b: any = { ...f, allowShort: false, allowMargin: false, tradeFrom: f.tradeFrom || null, tradeTo: f.tradeTo || null }; for (const k of INT) b[k] = Number(f[k]); return api(`accounts/${accountId}/limits`, 'PUT', b); }, { ok: t('حُفظت الحدود كإصدار جديد.', 'Limits saved as a new version.') });
  const N: Record<string, [string, string]> = { capital: ['رأس المال المخصص', 'Allotted capital'], maxOrderValue: ['أعلى قيمة للصفقة', 'Largest order'], maxPositionValue: ['أعلى حجم للمركز', 'Largest position'], maxGrossExposure: ['التعرض الإجمالي', 'Total exposure'], maxConcentrationPct: ['التركيز في أصل واحد (%)', 'One instrument (%)'], maxOpenOrders: ['الأوامر المفتوحة', 'Open orders'], maxOrdersPerDay: ['الأوامر في اليوم', 'Orders per day'], maxDailyLoss: ['خسارة اليوم', 'Loss per day'], maxWeeklyLoss: ['خسارة الأسبوع', 'Loss per week'], maxMonthlyLoss: ['خسارة الشهر', 'Loss per month'], maxDrawdownPct: ['التراجع من القمة (%)', 'Drawdown (%)'], maxSpreadBps: ['فارق السعر (نقطة أساس)', 'Spread (bps)'], maxSlippageBps: ['الانزلاق (نقطة أساس)', 'Slippage (bps)'] };
  const show = full ? Object.keys(N) : ['capital', 'maxOrderValue', 'maxPositionValue', 'maxDailyLoss', 'maxOrdersPerDay', 'maxConcentrationPct'];
  const raise = show.some((k) => Number(f[k]) > Number(l[k]));
  return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const b = show.filter((k) => !/^\d+(\.\d+)?$/.test(f[k])); setBad(b); if (!b.length) save.mutate(); }}>
    <p className="text-sm text-soft">{t(`المبالغ بعملة الحساب ${l.currency}. الإصدار ${l.version}. تُعاد حدود الخسارة عند منتصف الليل بتوقيت ${l.resetTimezone}.`, `Amounts are in ${l.currency}. Version ${l.version}. Loss limits reset at midnight, ${l.resetTimezone}.`)}</p>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{show.map((k) => <Field key={k} label={N[k][lang === 'ar' ? 0 : 1]} error={bad.includes(k) ? t('أدخل رقماً', 'Enter a number') : null}><Input inputMode="decimal" disabled={read} value={f[k]} onChange={(e) => set({ ...f, [k]: e.target.value.trim() })} /></Field>)}
      {full && <><Field label={t('بداية وقت العمل', 'Trade from')}><Input type="time" disabled={read} value={f.tradeFrom} onChange={(e) => set({ ...f, tradeFrom: e.target.value })} /></Field><Field label={t('نهاية وقت العمل', 'Trade until')}><Input type="time" disabled={read} value={f.tradeTo} onChange={(e) => set({ ...f, tradeTo: e.target.value })} /></Field></>}</div>
    {full && <div className="grid gap-4 md:grid-cols-2">{(['allowInstruments', 'blockInstruments'] as const).map((k) => <div key={k}><div className="mb-1 text-sm font-medium">{k[0] === 'a' ? t('قائمة السماح (فارغة = الكل)', 'Allow list (empty = all)') : t('قائمة الحظر', 'Block list')}</div><Names ids={f[k]} onRemove={(id) => set({ ...f, [k]: f[k].filter((x: string) => x !== id) })} />{!read && <Button size="sm" className="mt-2" onClick={() => setPick(pick === k ? null : k)}>{pick === k ? t('إغلاق', 'Close') : t('إضافة', 'Add')}</Button>}{pick === k && <div className="mt-2"><InstrumentPicker onPick={(i) => !f[k].includes(i.id) && set({ ...f, [k]: [...f[k], i.id] })} /></div>}</div>)}</div>}
    {full && <div className="flex flex-wrap gap-6"><Switch checked={false} onChange={() => undefined} label={t('الهامش والرافعة', 'Margin')} why={t('غير متاح في هذه المنصة', 'Not available on this platform')} /><Switch checked={false} onChange={() => undefined} label={t('البيع المكشوف', 'Short selling')} why={t('غير متاح في هذه المنصة', 'Not available on this platform')} /><span className="text-sm text-soft">{t('معطّلان دائماً: لا توجد في المنصة إدارة لمخاطرهما.', 'Always off: the platform has no risk control for them.')}</span></div>}
    {raise && <Note tone="warn">{t('رفعت حداً. يلزم تأكيد هويتك، وتُعلّق التفويضات حتى تعتمدها من جديد.', 'You raised a limit. You must confirm your identity, and mandates are suspended until you approve them again.')}</Note>}
    <Button type="submit" kind={full ? 'primary' : 'plain'} busy={save.isPending} why={read && t('تعديل الحدود للمالك فقط', 'Only the owner can change limits')}>{t('حفظ الحدود', 'Save limits')}</Button></form>;
}
export function Names({ ids, onRemove }: { ids: string[]; onRemove?: (id: string) => void }) {
  const q = useApi<any[]>(ids.length ? `instruments?ids=${ids.join(',')}` : null), { t } = useI18n();
  if (!ids.length) return <span className="text-sm text-soft">—</span>;
  return <div className="flex flex-wrap gap-1.5">{ids.map((id) => { const i = q.data?.find((x) => x.id === id); return <span key={id} className="inline-flex items-center gap-1.5 rounded bg-sunk px-2 py-0.5 text-sm"><b dir="ltr">{i?.symbol ?? '…'}</b><span className="text-soft">{i?.mic}</span>{onRemove && <button type="button" aria-label={t(`إزالة ${i?.symbol}`, `Remove ${i?.symbol}`)} onClick={() => onRemove(id)}>×</button>}</span>; })}</div>;
}
