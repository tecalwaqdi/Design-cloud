'use client';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, Bell, Bot, Briefcase, Building2, CandlestickChart, ClipboardList, FileBarChart, Globe, Hand, KeyRound, LayoutDashboard, LifeBuoy, LogOut, Menu as MenuI, Moon, Newspaper, OctagonX, PlayCircle, ScrollText, Server, Settings, Shield, ShieldCheck, ShoppingCart, Sun, Users, Workflow, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { Me, PanelProvider, useApi, usePanel } from '@/lib/data';
import { useI18n } from '@/lib/i18n';
import { Badge, Button, cn, Confirm, EnvBadge, ErrorText, Field, Input, Note, Select, State, useAct } from './ui';

export function Shell({ children }: { children: React.ReactNode }) {
  const me = useApi<Me>('me', { staleTime: 30_000 }), { t, setTz } = useI18n();
  useEffect(() => { if (me.data) setTz(me.data.profile.timezone); }, [me.data, setTz]);
  if (me.isError && (me.error as ApiError).code !== 'UNAUTHENTICATED') return <main className="mx-auto max-w-lg p-6"><Note tone="bad"><ErrorText e={me.error} /></Note><p className="mt-4">{t('لإيقاف التداول من خارج اللوحة نفّذ على السيرفر:', 'To stop trading from outside the panel, run on the server:')} <code>pnpm --filter @gat/api cli halt</code></p></main>;
  if (!me.data) return <div role="status" className="p-8 text-soft">{t('جارٍ التحميل…', 'Loading…')}</div>;
  return <PanelProvider me={me.data}><Frame>{children}</Frame></PanelProvider>;
}
const NAV: { head: [string, string]; items: { href: string; ar: string; en: string; icon: typeof Bell; perm?: string; feature?: string }[] }[] = [
  { head: ['التداول', 'Trading'], items: [
    { href: '/start', ar: 'ابدأ التداول', en: 'Start trading', icon: PlayCircle }, { href: '/', ar: 'لوحة المتابعة', en: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard:view' }, { href: '/trade', ar: 'شراء وبيع', en: 'Buy and sell', icon: ShoppingCart, perm: 'orders:draft' }, { href: '/orders', ar: 'الأوامر', en: 'Orders', icon: ClipboardList, perm: 'orders:view' }, { href: '/accounts', ar: 'الحسابات والمحافظ', en: 'Accounts', icon: Briefcase, perm: 'accounts:view' }] },
  { head: ['الأسواق', 'Markets'], items: [
    { href: '/markets', ar: 'الأسعار والرسوم', en: 'Prices and charts', icon: CandlestickChart, perm: 'markets:view' }, { href: '/exchanges', ar: 'البورصات والبيانات', en: 'Exchanges and data', icon: Globe, perm: 'markets:view' }, { href: '/news', ar: 'الأخبار', en: 'News', icon: Newspaper, perm: 'markets:view' }, { href: '/brokers', ar: 'الوسطاء والربط', en: 'Brokers', icon: Building2, perm: 'brokers:view' }] },
  { head: ['الأتمتة', 'Automation'], items: [
    { href: '/strategies', ar: 'الاستراتيجيات', en: 'Strategies', icon: Workflow, perm: 'strategies:view' }, { href: '/mandates', ar: 'التفويض والأوضاع', en: 'Mandates and modes', icon: ShieldCheck, perm: 'mandates:view' }, { href: '/risk', ar: 'المخاطر', en: 'Risk', icon: Activity, perm: 'risk:view' }, { href: '/halt', ar: 'الإيقاف والاستئناف', en: 'Stop and resume', icon: OctagonX, perm: 'risk:view' }, { href: '/agents', ar: 'الوكلاء والذكاء', en: 'Agents and AI', icon: Bot, perm: 'ai:view', feature: 'agents' }, { href: '/browser', ar: 'جلسات المتصفح', en: 'Browser sessions', icon: LifeBuoy, perm: 'browser:view', feature: 'browser' }] },
  { head: ['الإدارة', 'Management'], items: [
    { href: '/reports', ar: 'التقارير', en: 'Reports', icon: FileBarChart, perm: 'reports:view' }, { href: '/notifications', ar: 'الإشعارات', en: 'Notifications', icon: Bell }, { href: '/users', ar: 'المستخدمون والأدوار', en: 'Users and roles', icon: Users, perm: 'users:view' }, { href: '/security', ar: 'الأمان', en: 'Security', icon: Shield }, { href: '/vault', ar: 'خزنة الأسرار', en: 'Secrets vault', icon: KeyRound, perm: 'secrets:view' }, { href: '/audit', ar: 'سجل التدقيق', en: 'Audit log', icon: ScrollText, perm: 'audit:view' }, { href: '/system', ar: 'السيرفر والمهام', en: 'Server and jobs', icon: Server, perm: 'system:view' }, { href: '/settings', ar: 'الإعدادات', en: 'Settings', icon: Settings, perm: 'settings:view' }] },
];

function Frame({ children }: { children: React.ReactNode }) {
  const { t, lang } = useI18n(), { me, can } = usePanel(), path = usePathname(), [open, setOpen] = useState(false), live = useLive();
  useEffect(() => setOpen(false), [path]);
  const nav = <nav aria-label={t('القائمة الرئيسية', 'Main menu')} className="space-y-5 p-3 pb-10">{NAV.map((g) => { const items = g.items.filter((i) => (!i.perm || can(i.perm)) && (!i.feature || me.features[i.feature])); return items.length ? <div key={g.head[1]}><div className="px-3 pb-1 text-[13px] font-medium text-soft">{g.head[lang === 'ar' ? 0 : 1]}</div>{items.map((i) => { const on = i.href === '/' ? path === '/' : path.startsWith(i.href); return <Link key={i.href} href={i.href} aria-current={on ? 'page' : undefined} className={cn('flex min-h-9 items-center gap-2.5 rounded-md px-3 text-[15px]', on ? 'bg-accent-wash font-medium text-accent' : 'hover:bg-sunk')}><i.icon className="size-4.5 shrink-0" aria-hidden />{lang === 'ar' ? i.ar : i.en}</Link>; })}</div> : null; })}</nav>;
  return <div className="min-h-dvh lg:grid lg:grid-cols-[244px_minmax(0,1fr)]">
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-2">{t('تخطَّ إلى المحتوى', 'Skip to content')}</a>
    <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-e bg-card lg:block"><Brand />{nav}</aside>
    {open && <div className="fixed inset-0 z-40 lg:hidden"><button aria-label={t('إغلاق القائمة', 'Close the menu')} className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 start-0 w-72 overflow-y-auto bg-card"><div className="flex items-center justify-between pe-2"><Brand /><Button kind="quiet" size="icon" aria-label={t('إغلاق', 'Close')} onClick={() => setOpen(false)}><X className="size-5" /></Button></div>{nav}</aside></div>}
    <div className="min-w-0">
      <TopBar onMenu={() => setOpen(true)} live={live} />
      <main id="main" className="mx-auto max-w-[1360px] p-4 pb-16 sm:p-6">{me.maintenance.enabled && <Note tone="warn" className="mb-4">{t('وضع الصيانة مفعّل.', 'Maintenance mode is on.')} {me.maintenance.message}</Note>}{children}</main>
    </div>
  </div>;
}
const Brand = () => <div className="flex h-14 items-center gap-2.5 px-5 font-bold"><img src="/icon.svg" alt="" width={24} height={24} />Global AI Trading</div>;

/** Which account, broker, environment and currency are in use, on every screen. Beside it: manual control and the stop button. */
function TopBar({ onMenu, live }: { onMenu: () => void; live: boolean }) {
  const { t, lang, setLang, misc, ago } = useI18n(), { me, can, accounts, account, pick } = usePanel(), router = useRouter(), [stop, setStop] = useState(false), [reason, setReason] = useState(''), [scope, setScope] = useState('ALL');
  const ctl = useApi<any>(can('dashboard:view') ? 'control' : null, { refetchInterval: 10_000 }), unread = useApi<any>('notifications?unread=1', { refetchInterval: 30_000 });
  const halt = useAct(() => api('halts', 'POST', scope === 'ALL' ? { scope: 'ALL', reason } : { scope: 'ACCOUNT', targetId: account!.id, reason }), { ok: t('الإيقاف مفعّل. لن يُرسل أي أمر جديد.', 'The stop is on. No new order will be sent.'), done: () => { setStop(false); setReason(''); router.push('/halt'); } });
  const man = useAct((on: boolean) => api(on ? 'manual-control' : 'manual-control/release', 'POST'), { ok: t('تغيّر وضع التحكم.', 'Control mode changed.') });
  const theme = () => { const d = document.documentElement, n = d.dataset.theme === 'dark' ? 'light' : 'dark'; d.dataset.theme = n; document.cookie = `gat_theme=${n};path=/;max-age=31536000;samesite=lax`; };
  const c = ctl.data;
  return <header className="sticky top-0 z-30 border-b bg-card">
    <div className="flex min-h-14 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 sm:px-5">
      <Button kind="quiet" size="icon" className="lg:hidden" aria-label={t('القائمة', 'Menu')} onClick={onMenu}><MenuI className="size-5" /></Button>
      {can('halt:activate') && <Button kind="danger" size="md" onClick={() => setStop(true)}><OctagonX className="size-4" aria-hidden />{c?.halt?.full ? t('الإيقاف مفعّل', 'Stopped') : t('إيقاف', 'Stop')}</Button>}
      {can('halt:activate') && c && <Button aria-pressed={c.manual} busy={man.isPending} className={cn(c.manual && 'border-warn bg-warn-wash text-warn')} onClick={() => man.mutate(!c.manual)} why={c.manual && !can('modes:manage') ? t('إنهاء التحكم اليدوي للمالك', 'Only the owner can end manual control') : null} title={t('يوقف التنفيذ الآلي ويُبقي أوامرك اليدوية', 'Stops automatic orders and keeps your manual ones')}><Hand className="size-4" aria-hidden /><span className="max-sm:sr-only">{c.manual ? t('التحكم يدوي', 'Manual control on') : t('تحكم يدوي', 'Take manual control')}</span></Button>}
      <div className="ms-auto flex items-center gap-0.5">
        <span role="status" className={cn('me-1 inline-flex items-center gap-1.5 text-[13px]', live ? 'text-good' : 'text-warn')} title={t('التحديث المباشر', 'Live updates')}><span aria-hidden className={cn('size-2 rounded-full', live ? 'bg-current' : 'border-2 border-current')} /><span className="max-md:sr-only">{live ? t('مباشر', 'Live') : t('غير متصل', 'Offline')}</span></span>
        <Link href="/notifications" className="relative grid size-9 place-items-center rounded-md hover:bg-sunk" aria-label={t(`الإشعارات غير المقروءة: ${unread.data?.unread ?? 0}`, `Unread notifications: ${unread.data?.unread ?? 0}`)}><Bell className="size-4.5" />{!!unread.data?.unread && <span className="absolute end-0.5 top-0.5 min-w-4 rounded-full bg-live-wash px-1 text-center text-[11px] leading-4 text-live">{Math.min(99, unread.data.unread)}</span>}</Link>
        <Button kind="quiet" size="icon" onClick={theme} aria-label={t('فاتح أو داكن', 'Light or dark')}><Sun className="size-4.5 dark:hidden" /><Moon className="hidden size-4.5 dark:block" /></Button>
        <Button kind="quiet" size="sm" onClick={() => { const l = lang === 'ar' ? 'en' : 'ar'; setLang(l); api('me', 'PATCH', { locale: l }).catch(() => undefined); }}>{lang === 'ar' ? 'English' : 'العربية'}</Button>
        <Button kind="quiet" size="icon" aria-label={t('تسجيل الخروج', 'Sign out')} title={me.email} onClick={() => api('auth/logout', 'POST').finally(() => location.assign('/login'))}><LogOut className="size-4.5 rtl:-scale-x-100" /></Button>
      </div>
    </div>
    {account && <div data-testid="context" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-1.5 text-sm sm:px-5', account.env === 'LIVE' && 'border-t-4 border-t-live-wash')}>
      <EnvBadge env={account.env} />
      <span className="relative"><select aria-label={t('الحساب المستخدم', 'Account in use')} value={account.id} onChange={(e) => pick(e.target.value)} className="max-w-52 rounded border border-line bg-card py-0.5 ps-2 pe-2 font-medium">{accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></span>
      <span className="text-soft">{lang === 'ar' ? account.connection.broker.nameAr : account.connection.broker.name}</span><span className="font-medium">{account.baseCurrency}</span><State s={account.connection.status} />
      {account.readOnly && <Badge tone="warn" icon>{t('قراءة فقط', 'Read-only')}</Badge>}{account.frozen && <Badge tone="bad" icon>{t('مجمّد', 'Frozen')}</Badge>}
      {c && !c.manual && c.mandates > 0 && !c.halt.full && <Badge tone="info">{t(`تفويضات سارية: ${c.mandates}`, `Active mandates: ${c.mandates}`)}</Badge>}
      <span className="ms-auto text-[13px] text-soft max-sm:hidden">{t('آخر مطابقة', 'Reconciled')} {ago(account.lastReconciledAt)}</span>
    </div>}
    {c?.halt?.full && <div role="alert" className="flex flex-wrap items-center gap-3 bg-live-wash px-3 py-1.5 text-sm font-medium text-live sm:px-5"><OctagonX className="size-4" aria-hidden />{t('الإيقاف الطارئ مفعّل: لا يُرسل أي أمر.', 'Emergency stop is on: no order is sent.')}<Link href="/halt" className="underline">{t('التفاصيل والاستئناف', 'Details and resume')}</Link></div>}
    {c && !c.halt?.full && c.partial > 0 && <div className="bg-warn-wash px-3 py-1 text-sm text-warn sm:px-5"><Link href="/halt" className="underline">{t(`إيقافات جزئية سارية: ${c.partial}`, `Partial stops in force: ${c.partial}`)}</Link></div>}
    <Confirm open={stop} onClose={() => setStop(false)} title={t('إيقاف التداول', 'Stop trading')} confirm={t('أوقف الآن', 'Stop now')} onConfirm={() => halt.mutate()} busy={halt.isPending}>
      <p>{t('يمنع فوراً كل أمر جديد وكل مهمة منتظرة. لا يغلق مراكزك ولا يلغي ما وصل إلى الوسيط.', 'Blocks every new and waiting order at once. It does not close positions or cancel what has reached a broker.')}</p>
      <div className="mt-4 grid gap-3"><Field label={t('ما الذي يتوقف', 'What stops')}><Select value={scope} onChange={(e) => setScope(e.target.value)}><option value="ALL">{t('كل الحسابات والأسواق', 'Every account and market')}</option>{account && <option value="ACCOUNT">{t(`حساب ${account.name} فقط`, `Only ${account.name}`)}</option>}</Select></Field><Field label={t('السبب (اختياري)', 'Reason (optional)')}><Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} /></Field></div>
      <p className="mt-3 text-sm text-soft">{t('لإيقاف سوق أو وسيط أو استراتيجية بعينها افتح صفحة الإيقاف.', 'To stop one market, broker or strategy, open the stop page.')}</p>
    </Confirm>
  </header>;
}
/** The server only says that something changed. The numbers are read again through the normal, permission-checked routes. */
function useLive() {
  const qc = useQueryClient(), [on, setOn] = useState(false);
  useEffect(() => {
    let ws: WebSocket | undefined, end = false, wait = 1000, timer: any, due: any;
    const open = () => {
      ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
      ws.onopen = () => { setOn(true); wait = 1000; };
      ws.onmessage = () => { if (due) return; due = setTimeout(() => { due = null; qc.invalidateQueries({ predicate: (q) => !String(q.queryKey[0]).startsWith('me') }); }, 700); };
      ws.onclose = () => { setOn(false); if (!end) { timer = setTimeout(open, wait); wait = Math.min(wait * 2, 30_000); } };
    };
    open();
    return () => { end = true; clearTimeout(timer); clearTimeout(due); ws?.close(); };
  }, [qc]);
  return on;
}
