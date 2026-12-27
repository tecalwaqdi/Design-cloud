'use client';
import { Meter } from '@/components/chart';
import { LimitsForm } from '@/components/limits';
import { Card, Empty, Note, PageHead, Q } from '@/components/ui';
import { useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';

export default function Page() {
  const { t, money, num, pct, when } = useI18n(), { account } = usePanel(), q = useApi<any>(account ? `accounts/${account.id}/limits` : null, { refetchInterval: 8000 });
  if (!account) return <Card><Empty>{t('لا يوجد حساب.', 'There is no account.')}</Empty></Card>;
  return <><PageHead title={t('إدارة المخاطر', 'Risk')} note={t('تُحجز المخاطرة قبل إرسال كل أمر، وتُحسب الأوامر المعلقة ضمن الحدود.', 'Risk is reserved before each order is sent, and waiting orders count against the limits.')} /><div className="space-y-5"><Card title={t(`الاستخدام الحالي: ${account.name}`, `Current use: ${account.name}`)} note={q.data?.usage && `${t('آخر احتساب', 'Calculated')} ${when(q.data.usage.at, 'time')}`}><Q q={q}>{({ limits: l, usage: u }) => (!l ? <Empty>{t('لا توجد حدود معتمدة.', 'No approved limits.')}</Empty> : <>{Number(u.day) >= Number(l.maxDailyLoss) && <Note tone="bad" className="mb-4">{t('بلغت حد الخسارة اليومي. الشراء ممنوع والبيع متاح.', 'The daily loss limit is reached. Buying is blocked and selling is allowed.')}</Note>}<div className="grid gap-x-8 gap-y-5 md:grid-cols-2">{([[t('التعرض الإجمالي مع المحجوز', 'Exposure with reservations'), Number(u.exposure) + Number(u.reserved), l.maxGrossExposure, 1], [t('الأوامر المفتوحة', 'Open orders'), u.openOrders, l.maxOpenOrders, 0], [t('خسارة اليوم', 'Loss today'), u.day, l.maxDailyLoss, 1], [t('خسارة الأسبوع', 'Loss this week'), u.week, l.maxWeeklyLoss, 1], [t('خسارة الشهر', 'Loss this month'), u.month, l.maxMonthlyLoss, 1], [t('التراجع من القمة', 'Drawdown from peak'), u.drawdownPct, l.maxDrawdownPct, 2]] as [string, any, any, number][]).map(([n, v, m, k]) => <Meter key={n} label={n} value={Number(v)} max={Number(m)} text={k === 1 ? `${money(v)} / ${money(m, u.currency)}` : k === 2 ? `${pct(v)} / ${pct(m)}` : `${num(v, 0)} / ${num(m, 0)}`} />)}</div></>)}</Q></Card><Card title={t('الحدود', 'Limits')}><LimitsForm accountId={account.id} full /></Card></div></>;
}
