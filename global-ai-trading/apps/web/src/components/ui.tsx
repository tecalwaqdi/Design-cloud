'use client';
import { cva, VariantProps } from 'class-variance-authority';
import { clsx, ClassValue } from 'clsx';
import { AlertTriangle, CheckCircle2, ChevronDown, CircleHelp, Download, Inbox, Info, Loader2, RefreshCw, Search, Settings2, X, XCircle } from 'lucide-react';
import { Dialog as RD, DropdownMenu as DM, Switch as RS, Tabs as RT } from 'radix-ui';
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import { useMutation, UseQueryResult, useQueryClient } from '@tanstack/react-query';
import { twMerge } from 'tailwind-merge';
import { ApiError } from '@/lib/api';
import { useI18n } from '@/lib/i18n';

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

const btn = cva('inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3.5 text-sm font-medium transition-colors disabled:opacity-50', {
  variants: { kind: { primary: 'bg-accent text-accent-ink hover:brightness-110', plain: 'border bg-card text-ink hover:bg-sunk', quiet: 'text-ink hover:bg-sunk', danger: 'bg-live-wash text-live hover:brightness-110', dangerPlain: 'border border-bad/40 bg-card text-bad hover:bg-bad-wash', buy: 'bg-good text-card hover:brightness-110', sell: 'bg-bad text-card hover:brightness-110' }, size: { md: '', sm: 'min-h-8 px-2.5 text-[13px]', lg: 'min-h-11 px-5 text-base', icon: 'min-h-9 w-9 px-0' } },
  defaultVariants: { kind: 'plain', size: 'md' },
});
export function Button({ kind, size, busy, why, className, children, ...p }: React.ComponentProps<'button'> & VariantProps<typeof btn> & { busy?: boolean; why?: string | false | null }) {
  // A button that cannot work says why, on hover and to screen readers.
  const id = useId(), off = p.disabled || busy || !!why;
  return <><button type="button" {...p} disabled={off} title={why || p.title} aria-describedby={why ? id : undefined} className={cn(btn({ kind, size }), className)}>{busy && <Loader2 className="size-4 animate-spin" aria-hidden />}{children}</button>{why && <span id={id} className="sr-only">{why}</span>}</>;
}
export const Card = ({ title, action, children, className, note }: { title?: React.ReactNode; action?: React.ReactNode; note?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={cn('min-w-0 rounded-lg border bg-card p-4 sm:p-5', className)}>
    {(title || action) && <header className="mb-3 flex flex-wrap items-center justify-between gap-2"><div>{title && <h2>{title}</h2>}{note && <p className="text-sm text-soft">{note}</p>}</div><div className="flex flex-wrap items-center gap-2">{action}</div></header>}
    {children}
  </section>
);
export const PageHead = ({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><h1>{title}</h1>{note && <p className="mt-1 max-w-[70ch] text-soft">{note}</p>}</div>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div>
);
type Tone = 'good' | 'warn' | 'bad' | 'info' | 'mute';
const TONE: Record<Tone, string> = { good: 'bg-good-wash text-good', warn: 'bg-warn-wash text-warn', bad: 'bg-bad-wash text-bad', info: 'bg-accent-wash text-accent', mute: 'bg-sunk text-soft' };
const TICON = { good: CheckCircle2, warn: AlertTriangle, bad: XCircle, info: Info, mute: CircleHelp };
export const Badge = ({ tone = 'mute', icon, children, className }: { tone?: Tone; icon?: boolean; children: React.ReactNode; className?: string }) => { const I = TICON[tone]; return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[13px] font-medium', TONE[tone], className)}>{icon && <I className="size-3.5" aria-hidden />}{children}</span>; };
export const Note = ({ tone = 'info', children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) => { const I = TICON[tone]; return <div role={tone === 'bad' ? 'alert' : undefined} className={cn('flex gap-2.5 rounded-md px-3.5 py-2.5 text-sm', TONE[tone], className)}><I className="mt-0.5 size-4 shrink-0" aria-hidden /><div className="min-w-0 flex-1 text-ink">{children}</div></div>; };
/** The same three marks appear everywhere: colour and words together, never colour alone. */
export function EnvBadge({ env, className }: { env?: string; className?: string }) {
  const { env: name } = useI18n();
  if (!env) return null;
  return <span data-env={env} className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded px-2 py-0.5 text-[13px] font-bold', env === 'LIVE' ? 'bg-live-wash text-live' : env === 'PAPER' ? 'bg-paper-wash text-paper' : 'bg-sim-wash text-sim', className)}><span aria-hidden className={cn('size-2', env === 'LIVE' ? 'bg-current' : env === 'PAPER' ? 'rounded-full border-2 border-current' : 'rounded-full bg-current')} />{name(env)}</span>;
}
const S_TONE: Record<string, Tone> = { FILLED: 'good', PARTIALLY_FILLED: 'info', ACCEPTED: 'info', SENDING: 'info', QUEUED: 'info', PENDING_APPROVAL: 'warn', CANCEL_REQUESTED: 'warn', UNKNOWN: 'bad', REJECTED: 'bad', BLOCKED: 'warn', CANCELED: 'mute', EXPIRED: 'mute', DRAFT: 'mute' };
export const StatusBadge = ({ s }: { s: string }) => { const { status } = useI18n(); return <Badge tone={S_TONE[s] ?? 'mute'} icon>{status(s)}</Badge>; };
const STATE: Record<string, Tone> = { OK: 'good', ACTIVE: 'good', APPROVED: 'good', DONE: 'good', SENT: 'good', OPEN: 'good', RUNNING: 'info', TESTED: 'info', PENDING: 'info', NEW: 'warn', DEGRADED: 'warn', SUSPENDED: 'warn', PAUSED: 'warn', NEEDS_OWNER: 'warn', OWNER_CONTROL: 'warn', AUTH_EXPIRED: 'bad', FAILED: 'bad', LOCKED: 'bad', ISOLATED: 'bad', CONFIRMED_FOR_ACCOUNT: 'good', DOCUMENTED: 'info', UNVERIFIED: 'warn', UNAVAILABLE: 'mute' };
export const State = ({ s }: { s?: string | null }) => { const { misc } = useI18n(); return s ? <Badge tone={STATE[s] ?? 'mute'} icon>{misc(s)}</Badge> : <span>—</span>; };
export const Signed = ({ v, cur }: { v: unknown; cur?: string }) => { const { money } = useI18n(), n = Number(v); return <span className={cn('whitespace-nowrap', n > 0 ? 'text-good' : n < 0 ? 'text-bad' : '')}>{n > 0 ? '\u2066+\u2069' : ''}{money(v, cur)}</span>; };

export function Field({ label, hint, error, children, className }: { label: string; hint?: React.ReactNode; error?: string | null; children: React.ReactElement<any> | ((id: string) => React.ReactNode); className?: string }) {
  const id = useId();
  const F = typeof children === 'function' ? children(id) : <IdCtx.Provider value={id}>{children}</IdCtx.Provider>;
  return <div className={cn('min-w-0', className)}><label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>{F}{hint && <p className="mt-1 text-[13px] text-soft">{hint}</p>}{error && <p role="alert" className="mt-1 text-[13px] text-bad">{error}</p>}</div>;
}
const IdCtx = createContext<string | undefined>(undefined);
const ctl = 'w-full min-h-10 rounded-md border border-line bg-card px-3 text-[15px] text-ink placeholder:text-soft/70 focus:border-accent disabled:bg-sunk';
export function Input({ className, ...p }: React.ComponentProps<'input'>) { const id = useContext(IdCtx); const ltr = ['email', 'password', 'number', 'url'].includes(p.type ?? '') || p.inputMode === 'decimal'; return <input id={id} dir={ltr ? 'ltr' : undefined} {...p} className={cn(ctl, ltr && 'text-start', className)} />; }
export function Textarea({ className, ...p }: React.ComponentProps<'textarea'>) { const id = useContext(IdCtx); return <textarea id={id} rows={4} {...p} className={cn(ctl, 'py-2', className)} />; }
export function Select({ className, children, ...p }: React.ComponentProps<'select'>) { const id = useContext(IdCtx); return <span className={cn('relative block', className)}><select id={id} {...p} className={cn(ctl, 'appearance-none pe-9')}>{children}</select><ChevronDown aria-hidden className="pointer-events-none absolute end-3 top-3 size-4 text-soft" /></span>; }
export function Switch({ checked, onChange, label, disabled, why }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; why?: string | false }) {
  const id = useId();
  return <span className="inline-flex items-center gap-2.5" title={why || undefined}><RS.Root id={id} checked={checked} onCheckedChange={onChange} disabled={disabled || !!why} className="relative h-6 w-11 shrink-0 rounded-full border bg-sunk transition-colors data-[state=checked]:border-accent data-[state=checked]:bg-accent disabled:opacity-50"><RS.Thumb className="block size-4.5 translate-x-0.5 rounded-full bg-soft transition-transform data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-accent-ink rtl:-translate-x-0.5 rtl:data-[state=checked]:-translate-x-[22px]" /></RS.Root><label htmlFor={id} className="text-sm">{label}</label></span>;
}
export function Check({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: React.ReactNode; disabled?: boolean }) { const id = useId(); return <span className="flex items-start gap-2"><input id={id} type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-4 accent-[var(--accent)]" /><label htmlFor={id} className="text-sm">{label}</label></span>; }

export function Dialog({ open, onClose, title, children, wide, note }: { open: boolean; onClose: () => void; title: string; note?: string; children: React.ReactNode; wide?: boolean }) {
  const { t } = useI18n();
  return <RD.Root open={open} onOpenChange={(o) => !o && onClose()}><RD.Portal><RD.Overlay className="fixed inset-0 z-50 bg-black/50" /><RD.Content aria-describedby={undefined} className={cn('fixed inset-x-3 top-1/2 z-50 mx-auto max-h-[90dvh] -translate-y-1/2 overflow-y-auto rounded-lg border bg-card p-5 shadow-xl', wide ? 'max-w-4xl' : 'max-w-lg')}>
    <div className="mb-4 flex items-start justify-between gap-3"><div><RD.Title className="text-lg font-bold">{title}</RD.Title>{note && <p className="text-sm text-soft">{note}</p>}</div><RD.Close asChild><Button kind="quiet" size="icon" aria-label={t('إغلاق', 'Close')}><X className="size-4" /></Button></RD.Close></div>{children}
  </RD.Content></RD.Portal></RD.Root>;
}
export function Tabs({ tabs, value, onChange }: { tabs: { id: string; label: string; body: React.ReactNode; hide?: boolean }[]; value?: string; onChange?: (v: string) => void }) {
  const { lang } = useI18n(), list = tabs.filter((t) => !t.hide), [own, setOwn] = useState(() => { if (typeof location === 'undefined') return list[0]?.id; const h = location.hash.slice(1); return list.some((x) => x.id === h) ? h : list[0]?.id; });
  return <RT.Root dir={lang === 'ar' ? 'rtl' : 'ltr'} value={value ?? own} onValueChange={(v) => { onChange ? onChange(v) : setOwn(v); history.replaceState(null, '', `#${v}`); }}><RT.List className="mb-4 flex gap-1 overflow-x-auto border-b">{list.map((t) => <RT.Trigger key={t.id} value={t.id} className="whitespace-nowrap border-b-2 border-transparent px-3 py-2 text-sm font-medium text-soft hover:text-ink data-[state=active]:border-accent data-[state=active]:text-ink">{t.label}</RT.Trigger>)}</RT.List>{list.map((t) => <RT.Content key={t.id} value={t.id} className="space-y-4">{t.body}</RT.Content>)}</RT.Root>;
}
export function Menu({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) { return <DM.Root><DM.Trigger asChild><Button size="sm">{icon}{label}</Button></DM.Trigger><DM.Portal><DM.Content align="end" sideOffset={4} className="z-50 max-h-80 min-w-44 overflow-y-auto rounded-md border bg-card p-1 shadow-lg">{children}</DM.Content></DM.Portal></DM.Root>; }
export const MenuCheck = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => <DM.CheckboxItem checked={checked} onCheckedChange={onChange} onSelect={(e) => e.preventDefault()} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-sunk"><span className={cn('grid size-4 place-items-center rounded border', checked && 'border-accent bg-accent text-accent-ink')}>{checked && '✓'}</span>{children}</DM.CheckboxItem>;

export const Empty = ({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) => <div className="flex flex-col items-center gap-3 px-4 py-8 text-center text-soft"><Inbox className="size-7" aria-hidden /><div className="max-w-[52ch] text-sm">{children}</div>{action}</div>;
export function ErrorText({ e }: { e: unknown }) { const { why, t } = useI18n(); const x = e as ApiError; const d = x?.detail; const list = Array.isArray(d) ? d.map((i: any) => (typeof i === 'string' ? why(i) : (i?.code ? why(i.code) : i?.message ? `${i.path ?? ''} ${i.message}` : JSON.stringify(i)))).join(' · ') : typeof d === 'string' ? d : ''; return <>{why(x?.code) ?? t('حدث خطأ', 'Something went wrong')}{list && <span className="block text-[13px] text-soft">{list}</span>}{x?.traceId && ['INTERNAL', 'DATABASE_DOWN'].includes(x.code) && <code className="block text-xs text-soft">{x.traceId}</code>}</>; }
/** Loading, failure and data, the same way on every screen. Old data stays visible when a refresh fails. */
export function Q<T>({ q, children, rows = 3 }: { q: UseQueryResult<T>; children: (d: T) => React.ReactNode; rows?: number }) {
  const { t } = useI18n();
  if (q.data !== undefined) return <>{q.isError && <Note tone="warn" className="mb-3">{t('تعذّر التحديث. المعروض آخر بيانات وصلت.', 'Refresh failed. You see the last data received.')} <ErrorText e={q.error} /></Note>}{children(q.data)}</>;
  if (q.isError) return <Note tone="bad"><ErrorText e={q.error} /><Button size="sm" className="mt-2" onClick={() => q.refetch()}><RefreshCw className="size-3.5" />{t('أعد المحاولة', 'Try again')}</Button></Note>;
  return <div role="status" aria-label={t('جارٍ التحميل', 'Loading')} className="space-y-2">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-9 animate-pulse rounded bg-sunk" />)}</div>;
}

interface Toast { id: number; tone: Tone; body: React.ReactNode }
const ToastCtx = createContext<(tone: Tone, body: React.ReactNode) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);
export function Toaster({ children }: { children: React.ReactNode }) {
  const [l, set] = useState<Toast[]>([]), { t } = useI18n();
  const add = useCallback((tone: Tone, body: React.ReactNode) => { const id = Date.now() + Math.random(); set((x) => [...x.slice(-3), { id, tone, body }]); setTimeout(() => set((x) => x.filter((y) => y.id !== id)), tone === 'bad' ? 9000 : 5000); }, []);
  return <ToastCtx.Provider value={add}>{children}<div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-4 z-[60] mx-auto flex max-w-md flex-col gap-2">{l.map((x) => <div key={x.id} className="pointer-events-auto flex items-start rounded-md border bg-card shadow-lg"><Note tone={x.tone} className="flex-1 bg-transparent">{x.body}</Note><Button kind="quiet" size="icon" aria-label={t('إغلاق', 'Close')} onClick={() => set((y) => y.filter((z) => z.id !== x.id))}><X className="size-4" /></Button></div>)}</div></ToastCtx.Provider>;
}
/** Runs a change, tells the result and refreshes what is on the screen. */
export function useAct<A = void, R = any>(fn: (a: A) => Promise<R>, o: { ok?: string | ((r: R) => React.ReactNode); done?: (r: R) => void; quiet?: boolean } = {}) {
  const qc = useQueryClient(), toast = useToast();
  return useMutation<R, ApiError, A>({ mutationFn: fn, onSuccess: (r) => { if (o.ok) toast('good', typeof o.ok === 'function' ? o.ok(r) : o.ok); qc.invalidateQueries(); o.done?.(r); }, onError: (e) => { if (!o.quiet && e.code !== 'STEP_UP_REQUIRED') toast('bad', <ErrorText e={e} />); } });
}
export function Confirm({ open, title, children, confirm, kind = 'danger', onConfirm, onClose, busy, typed }: { open: boolean; title: string; children: React.ReactNode; confirm: string; kind?: 'danger' | 'primary'; onConfirm: () => void; onClose: () => void; busy?: boolean; typed?: string }) {
  const { t } = useI18n(), [v, set] = useState('');
  useEffect(() => { if (open) set(''); }, [open]);
  return <Dialog open={open} onClose={onClose} title={title}><div className="space-y-4"><div className="text-[15px]">{children}</div>{typed && <Field label={t(`اكتب «${typed}» للتأكيد`, `Type "${typed}" to confirm`)}><Input value={v} onChange={(e) => set(e.target.value)} autoComplete="off" /></Field>}<div className="flex justify-end gap-2"><Button onClick={onClose}>{t('رجوع', 'Back')}</Button><Button kind={kind} busy={busy} disabled={!!typed && v !== typed} onClick={onConfirm}>{confirm}</Button></div></div></Dialog>;
}

export interface Col<T> { key: string; label: string; cell?: (r: T) => React.ReactNode; value?: (r: T) => string | number | null | undefined; num?: boolean; hide?: boolean }
/** Every table can be searched, sorted, reduced to the wanted columns and exported. The choice of columns is kept on this device. */
export function DataTable<T extends object>({ id, rows, cols, empty, onRow, filters, noTools, pageSize = 25 }: { id: string; rows: T[]; cols: Col<T>[]; empty?: React.ReactNode; onRow?: (r: T) => void; filters?: React.ReactNode; noTools?: boolean; pageSize?: number }) {
  const { t } = useI18n(), store = `gat.cols.${id}`;
  const [q, setQ] = useState(''), [sort, setSort] = useState<{ k: string; d: 1 | -1 } | null>(null), [hidden, setHidden] = useState<string[]>(cols.filter((c) => c.hide).map((c) => c.key)), [n, setN] = useState(pageSize);
  useEffect(() => { try { const s = localStorage.getItem(store); if (s) setHidden(JSON.parse(s)); } catch { /* storage is off */ } }, [store]);
  const val = (r: T, c: Col<T>) => (c.value ? c.value(r) : ((r as any)[c.key] as any));
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    let l = s ? rows.filter((r) => cols.some((c) => String(val(r, c) ?? '').toLowerCase().includes(s))) : rows;
    const c = sort && cols.find((x) => x.key === sort.k);
    if (c) l = [...l].sort((a, b) => { const x = val(a, c) ?? '', y = val(b, c) ?? '', nx = Number(x), ny = Number(y); return (x !== '' && y !== '' && !isNaN(nx) && !isNaN(ny) ? nx - ny : String(x).localeCompare(String(y))) * sort!.d; });
    return l;
  }, [rows, q, sort, cols]);
  const show = cols.filter((c) => !hidden.includes(c.key));
  const csv = () => { const e = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+@\t\r]|^-(?!\d)/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; }; const b = new Blob(['\uFEFF' + [show.map((c) => e(c.label)).join(','), ...list.map((r) => show.map((c) => e(val(r, c))).join(','))].join('\r\n')], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${id}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  return <div>
    {!noTools && (rows.length > 0 || filters) && <div className="mb-3 flex flex-wrap items-center gap-2">{filters}<div className="relative min-w-40 flex-1 sm:max-w-64"><Search aria-hidden className="absolute start-2.5 top-2 size-4 text-soft" /><input value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('بحث في الجدول', 'Search the table')} placeholder={t('بحث', 'Search')} className="min-h-8 w-full rounded-md border border-line bg-card ps-8 pe-2 text-sm" /></div><div className="ms-auto flex gap-2"><Menu label={t('الأعمدة', 'Columns')} icon={<Settings2 className="size-3.5" />}>{cols.map((c) => <MenuCheck key={c.key} checked={!hidden.includes(c.key)} onChange={(v) => { const h = v ? hidden.filter((x) => x !== c.key) : [...hidden, c.key]; if (h.length < cols.length) { setHidden(h); try { localStorage.setItem(store, JSON.stringify(h)); } catch { /* storage is off */ } } }}>{c.label || c.key}</MenuCheck>)}</Menu><Button size="sm" onClick={csv} disabled={!list.length}><Download className="size-3.5" />CSV</Button></div></div>}
    {!list.length ? <Empty>{q ? t('لا نتائج مطابقة.', 'No matches.') : (empty ?? t('لا توجد بيانات بعد.', 'Nothing here yet.'))}</Empty> : <div className="-mx-4 overflow-x-auto sm:-mx-5"><table className="w-full text-sm"><thead><tr className="border-b text-soft">{show.map((c) => <th key={c.key} scope="col" aria-sort={sort?.k === c.key ? (sort.d === 1 ? 'ascending' : 'descending') : undefined} className={cn('whitespace-nowrap px-3 py-2 text-start font-medium first:ps-4 last:pe-4 sm:first:ps-5 sm:last:pe-5', c.num && 'text-end')}><button type="button" onClick={() => setSort(sort?.k === c.key ? (sort.d === 1 ? { k: c.key, d: -1 } : null) : { k: c.key, d: 1 })} className="inline-flex items-center gap-1">{c.label}{sort?.k === c.key && <span aria-hidden>{sort.d === 1 ? '↑' : '↓'}</span>}</button></th>)}</tr></thead>
      <tbody>{list.slice(0, n).map((r, i) => <tr key={(r as any).id ?? i} onClick={onRow && (() => onRow(r))} onKeyDown={onRow && ((e) => { if (e.key === 'Enter' && e.target === e.currentTarget) onRow(r); })} tabIndex={onRow ? 0 : undefined} className={cn('border-b last:border-0', onRow && 'cursor-pointer hover:bg-sunk')}>{show.map((c) => <td key={c.key} className={cn('px-3 py-2.5 align-middle first:ps-4 last:pe-4 sm:first:ps-5 sm:last:pe-5', c.num && 'whitespace-nowrap text-end')}>{c.cell ? c.cell(r) : (val(r, c) ?? '—')}</td>)}</tr>)}</tbody></table></div>}
    {list.length > n && <div className="mt-3 text-center"><Button size="sm" onClick={() => setN(n + pageSize * 2)}>{t(`عرض المزيد (${list.length - n})`, `Show more (${list.length - n})`)}</Button></div>}
  </div>;
}
export const DL = ({ items, className }: { items: [string, React.ReactNode][]; className?: string }) => <dl className={cn('grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 text-sm', className)}>{items.map(([k, v]) => <div key={k} className="contents"><dt className="text-soft">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>;
export const Pick = ({ options, value, onChange }: { options: { id: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) => <div className="flex max-h-44 flex-wrap gap-x-5 gap-y-1.5 overflow-y-auto rounded-md border p-3">{options.length ? options.map((o) => <Check key={o.id} checked={value.includes(o.id)} onChange={(v) => onChange(v ? [...value, o.id] : value.filter((x) => x !== o.id))} label={o.label} />) : <span className="text-sm text-soft">—</span>}</div>;
