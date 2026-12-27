'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { InstrumentPicker, Ins, Ticket } from '@/components/trade';
import { Button, Card, Empty, EnvBadge, PageHead } from '@/components/ui';
import { api } from '@/lib/api';
import { usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';

function Trade() {
  const { t, lang } = useI18n(), { account } = usePanel(), sp = useSearchParams(), [ins, setIns] = useState<Ins | null>(null), pre = sp.get('i');
  useEffect(() => { if (pre) api<Ins[]>(`instruments?ids=${encodeURIComponent(pre)}`).then((l) => l[0] && setIns(l[0])).catch(() => undefined); }, [pre]);
  if (!account) return <Empty action={<Link href="/start"><Button kind="primary">{t('ابدأ التداول', 'Start trading')}</Button></Link>}>{t('لا يوجد حساب بعد. أنشئ محفظة افتراضية في أقل من دقيقة.', 'There is no account yet. Create a virtual portfolio in under a minute.')}</Empty>;
  return <><PageHead title={t('شراء وبيع', 'Buy and sell')} note={t('الأوامر اليدوية والآلية تمر بالفحص نفسه في الخادم.', 'Manual and automatic orders pass the same checks on the server.')} />
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card title={t('الأصل', 'Instrument')}><InstrumentPicker value={ins} onPick={setIns} tradableOnly /></Card>
      <Card title={ins ? <span className="flex flex-wrap items-center gap-2"><span dir="ltr">{ins.symbol}</span> {lang === 'ar' ? (ins.nameAr ?? ins.name) : ins.name} <EnvBadge env={account.env} /></span> : t('تذكرة الأمر', 'Order ticket')}>{ins ? <Ticket key={`${ins.id}${account.id}${sp.get('side')}`} account={account} instrument={ins} initialSide={sp.get('side') === 'SELL' ? 'SELL' : 'BUY'} defaultQty={sp.get('qty') ?? undefined} /> : <Empty>{t('اختر الأصل لتظهر التذكرة وفحوص المخاطر.', 'Choose an instrument to see the ticket and risk checks.')}</Empty>}</Card>
    </div></>;
}
export default function Page() { return <Suspense><Trade /></Suspense>; }
