'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { OrderDialog } from '@/components/trade';
import { Button, Card, DataTable, EnvBadge, PageHead, Q, Select, StatusBadge } from '@/components/ui';
import { download, qs } from '@/lib/api';
import { useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { ORDER_STATUS } from '@/lib/labels';

function Orders() {
  const { t, misc, status, num, money, when, why } = useI18n(), { can, accounts } = usePanel(), sp = useSearchParams();
  const [f, set] = useState({ accountId: '', env: '', status: sp.get('status') ?? '', origin: '' }), [id, setId] = useState<string | null>(sp.get('id'));
  const q = useApi<any[]>(`orders${qs({ ...f, take: 300 })}`, { refetchInterval: 8000 });
  return <><PageHead title={t('الأوامر', 'Orders')} note={t('افتح أي أمر لترى مساره من المسودة إلى النتيجة.', 'Open any order to see its path from draft to result.')}>{can('orders:export') && <Button onClick={() => download(`orders/export${qs(f)}`)}>{t('تصدير الكل', 'Export all')}</Button>}</PageHead>
    <Card><Q q={q}>{(l) => <DataTable id="orders" rows={l} onRow={(o) => setId(o.id)} empty={t('لا توجد أوامر بهذه الشروط.', 'No orders match these filters.')}
      filters={<><Select className="w-40" aria-label={t('البيئة', 'Environment')} value={f.env} onChange={(e) => set({ ...f, env: e.target.value })}><option value="">{t('كل البيئات', 'All environments')}</option><option value="SIMULATION">{t('محاكاة', 'Simulation')}</option><option value="PAPER">{t('تجريبي', 'Paper')}</option><option value="LIVE">{t('حقيقي', 'Live')}</option></Select><Select className="w-40" aria-label={t('الحالة', 'Status')} value={f.status} onChange={(e) => set({ ...f, status: e.target.value })}><option value="">{t('كل الحالات', 'All statuses')}</option>{Object.keys(ORDER_STATUS).map((s) => <option key={s} value={s}>{status(s)}</option>)}</Select><Select className="w-44" aria-label={t('الحساب', 'Account')} value={f.accountId} onChange={(e) => set({ ...f, accountId: e.target.value })}><option value="">{t('كل الحسابات', 'All accounts')}</option>{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></>}
      cols={[{ key: 'createdAt', label: t('الوقت', 'Time'), cell: (o) => when(o.createdAt) }, { key: 'env', label: t('البيئة', 'Environment'), cell: (o) => <EnvBadge env={o.env} /> }, { key: 'account', label: t('الحساب', 'Account'), value: (o) => o.account.name }, { key: 'side', label: t('الاتجاه', 'Side'), value: (o) => misc(o.side) }, { key: 'symbol', label: t('الأصل', 'Instrument'), value: (o) => `${o.instrument.symbol} ${o.instrument.mic}`, cell: (o) => <span><b dir="ltr">{o.instrument.symbol}</b> <span className="text-soft">{o.instrument.mic}</span></span> }, { key: 'qty', label: t('الكمية', 'Quantity'), num: true, value: (o) => o.qty, cell: (o) => `${num(o.filledQty, 0)} / ${num(o.qty, 0)}` }, { key: 'avg', label: t('السعر', 'Price'), num: true, value: (o) => o.avgFillPrice, cell: (o) => money(o.avgFillPrice, o.instrument.currency) }, { key: 'commission', label: t('العمولة', 'Commission'), num: true, cell: (o) => money(o.commission, o.instrument.currency), hide: true }, { key: 'origin', label: t('المصدر', 'Origin'), value: (o) => misc(o.origin) }, { key: 'status', label: t('الحالة', 'Status'), value: (o) => status(o.status), cell: (o) => <span><StatusBadge s={o.status} />{o.statusReason && <span className="block text-[13px] text-soft">{why(String(o.statusReason).split(':')[0])}</span>}</span> }]} />}</Q></Card>
    <OrderDialog id={id} onClose={() => setId(null)} /></>;
}
export default function Page() { return <Suspense><Orders /></Suspense>; }
