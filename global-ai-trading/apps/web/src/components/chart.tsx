'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Button, cn } from './ui';

export interface Bar { at: string; open: number; high: number; low: number; close: number; volume?: number }
export interface Series { name: string; values: (number | null)[] }
/** Time chart: up to five lines in a fixed colour order, or price candles with optional lines. One axis, a crosshair and a table of the same numbers. */
export function TimeChart({ times, series = [], bars, height = 260, unit, label, digits = 2 }: { times: string[]; series?: Series[]; bars?: Bar[]; height?: number; unit?: string; label: string; digits?: number }) {
  const { t, num, when, lang } = useI18n(), box = useRef<HTMLDivElement>(null), [w, setW] = useState(600), [at, setAt] = useState<number | null>(null), [table, setTable] = useState(false);
  useEffect(() => { const el = box.current; if (!el) return; const o = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width))); o.observe(el); return () => o.disconnect(); }, [table]);
  const n = times.length, pad = { t: 10, b: 24, r: 66, l: 6 }, iw = w - pad.l - pad.r, ih = height - pad.t - pad.b;
  const { lo, hi, ticks } = useMemo(() => {
    const v = [...series.flatMap((s) => s.values), ...(bars ?? []).flatMap((b) => [b.high, b.low])].filter((x): x is number => x !== null && Number.isFinite(x));
    let a = Math.min(...v), b = Math.max(...v); if (!v.length) { a = 0; b = 1; } if (a === b) { a -= Math.abs(a) * 0.01 || 1; b += Math.abs(b) * 0.01 || 1; }
    const raw = (b - a) / 4, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((m) => m * p).find((m) => m >= raw)!, tk = []; for (let x = Math.ceil(a / st) * st; x <= b + st * 1e-6; x += st) tk.push(x);
    const m = (b - a) * 0.05; return { lo: a - m, hi: b + m, ticks: tk };
  }, [series, bars]);
  const x = (i: number) => pad.l + (n < 2 ? iw / 2 : ((i + 0.5) / n) * iw), y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * ih;
  const path = (v: (number | null)[]) => { let d = '', pen = false; v.forEach((p, i) => { if (p === null || !Number.isFinite(p)) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p).toFixed(1)}`; pen = true; }); return d; };
  const cw = Math.max(1, Math.min(12, (iw / Math.max(n, 1)) * 0.65)), tight = Math.max(...ticks.map(Math.abs), 0) >= 10_000 ? 0 : digits;
  const move = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left - pad.l) / iw) * n)))); };
  const key = (e: React.KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); setAt((a) => Math.min(n - 1, Math.max(0, (a ?? n - 1) + (e.key === 'ArrowRight' ? 1 : -1)))); } if (e.key === 'Escape') setAt(null); };
  if (!n) return null;
  const legend = series.length + (bars ? 1 : 0) > 1, xt = [0.08, 0.5, 0.92].map((f) => Math.min(n - 1, Math.floor(f * n)));
  const span = +new Date(times[n - 1]) - +new Date(times[0]);
  return <figure className="min-w-0">
    <div className="mb-1 flex min-h-8 flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-soft">{legend && series.map((s, i) => <span key={s.name} className="inline-flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4" style={{ background: `var(--c${i + 1})` }} />{s.name}</span>)}{unit && <span>{unit}</span>}<Button kind="quiet" size="sm" className="ms-auto text-soft" onClick={() => setTable(!table)} aria-pressed={table}>{table ? t('رسم', 'Chart') : t('جدول', 'Table')}</Button></div>
    {table ? <div className="max-h-72 overflow-auto rounded border"><table className="w-full text-[13px]"><caption className="sr-only">{label}</caption><thead className="sticky top-0 bg-card"><tr className="border-b text-soft"><th className="px-3 py-1.5 text-start font-medium">{t('الوقت', 'Time')}</th>{bars && [t('افتتاح', 'Open'), t('أعلى', 'High'), t('أدنى', 'Low'), t('إغلاق', 'Close')].map((h) => <th key={h} className="px-3 text-end font-medium">{h}</th>)}{series.map((s) => <th key={s.name} className="px-3 text-end font-medium">{s.name}</th>)}</tr></thead><tbody>{times.map((_, k) => n - 1 - k).slice(0, 300).map((i) => <tr key={i} className="border-b last:border-0"><td className="whitespace-nowrap px-3 py-1">{when(times[i])}</td>{bars && [bars[i].open, bars[i].high, bars[i].low, bars[i].close].map((v, k) => <td key={k} className="px-3 text-end">{num(v, digits)}</td>)}{series.map((s) => <td key={s.name} className="px-3 text-end">{num(s.values[i], digits)}</td>)}</tr>)}</tbody></table></div>
      : <div ref={box} className="relative" dir="ltr">
        <svg width={w} height={height} role="img" aria-label={label} tabIndex={0} onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)} onKeyDown={key} onBlur={() => setAt(null)} className="block touch-pan-y">
          {ticks.map((v) => <g key={v}><line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="var(--grid)" /><text x={w - pad.r + 8} y={y(v) + 4} fontSize="12" fill="var(--soft)">{v.toLocaleString('en-US', { maximumFractionDigits: tight, minimumFractionDigits: tight })}</text></g>)}
          {xt.map((i, k) => <text key={k} x={x(i)} y={height - 6} fontSize="12" textAnchor="middle" fill="var(--soft)">{when(times[i], span < 2 * 86400_000 ? 'time' : 'date').replace(/:\d\d(?!:)/, (m, o, s) => (/\d\d:\d\d:\d\d/.test(s) && o > s.indexOf(':') ? '' : m))}</text>)}
          {bars?.map((b, i) => { const up = b.close >= b.open, c = up ? 'var(--up)' : 'var(--down)', top = y(Math.max(b.open, b.close)), h = Math.max(1, Math.abs(y(b.open) - y(b.close))); return <g key={i} stroke={c} fill={up ? 'var(--card)' : c}><line x1={x(i)} x2={x(i)} y1={y(b.high)} y2={top} /><line x1={x(i)} x2={x(i)} y1={top + h} y2={y(b.low)} /><rect x={x(i) - cw / 2} y={top} width={cw} height={h} /></g>; })}
          {series.map((s, i) => <path key={s.name} d={path(s.values)} fill="none" stroke={`var(--c${i + 1})`} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
          {n === 1 && series.map((s, i) => s.values[0] !== null && <circle key={i} cx={x(0)} cy={y(s.values[0])} r="4" fill={`var(--c${i + 1})`} />)}
          {at !== null && <g pointerEvents="none"><line x1={x(at)} x2={x(at)} y1={pad.t} y2={height - pad.b} stroke="var(--soft)" strokeDasharray="3 3" />{series.map((s, i) => s.values[at] != null && <circle key={i} cx={x(at)} cy={y(s.values[at]!)} r="4" fill={`var(--c${i + 1})`} stroke="var(--card)" strokeWidth="2" />)}</g>}
        </svg>
        {at !== null && <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className={cn('pointer-events-none absolute top-2 z-10 min-w-36 rounded-md border bg-card px-3 py-2 text-[13px] shadow-md')} style={x(at) > w / 2 ? { left: 8 } : { right: pad.r }}><div className="mb-1 text-soft">{when(times[at])}</div>{bars && ([[t('افتتاح', 'Open'), bars[at].open], [t('أعلى', 'High'), bars[at].high], [t('أدنى', 'Low'), bars[at].low], [t('إغلاق', 'Close'), bars[at].close]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-4"><span className="text-soft">{k}</span><b>{num(v, digits)}</b></div>)}{series.map((s, i) => <div key={s.name} className="flex items-center justify-between gap-4"><span className="inline-flex items-center gap-1.5 text-soft"><span className="h-0.5 w-3" style={{ background: `var(--c${i + 1})` }} />{s.name}</span><b>{num(s.values[at], digits)}</b></div>)}</div>}
      </div>}
  </figure>;
}
/** A share of a limit: bar, number and words. */
export function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  const p = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return <div><div className="mb-1 flex flex-wrap justify-between gap-x-3 text-sm"><span>{label}</span><span className="text-soft">{text}</span></div><div role="meter" aria-label={label} aria-valuenow={Math.round(p)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={text} className="h-2 overflow-hidden rounded-full bg-sunk"><div className={cn('h-full rounded-full', p >= 100 ? 'bg-bad' : p >= 80 ? 'bg-[var(--c4)]' : 'bg-accent')} style={{ width: `${p}%` }} /></div></div>;
}
