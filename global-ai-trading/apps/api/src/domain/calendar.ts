/** Exchange sessions in local time. Offsets come from the IANA database, so daylight saving changes are automatic. */
export interface Holiday { date: string; name: string; close?: string }
export interface ExchangeCal {
  mic: string; timezone: string; open: string; close: string;
  breaks: { from: string; to: string }[]; weekend: number[]; holidays: Holiday[];
}
export interface LocalTime { date: string; time: string; weekday: number }

const fmts = new Map<string, Intl.DateTimeFormat>();
export function localTime(at: Date, tz: string): LocalTime {
  let f = fmts.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' });
    fmts.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(at).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
}
/** UTC instant of a wall-clock time in a zone. */
export function zoned(date: string, time: string, tz: string): Date {
  const guess = new Date(`${date}T${time}:00Z`).getTime();
  let t = guess;
  for (let i = 0; i < 3; i++) {
    const l = localTime(new Date(t), tz);
    const diff = guess - new Date(`${l.date}T${l.time}:00Z`).getTime();
    if (!diff) break;
    t += diff;
  }
  return new Date(t);
}
export type SessionState = 'OPEN' | 'CLOSED' | 'BREAK' | 'HOLIDAY' | 'WEEKEND';
export interface SessionInfo { state: SessionState; localDate: string; localTime: string; closesAt?: string; early: boolean; holiday?: string; nextOpen?: Date }

export function dayPlan(c: ExchangeCal, date: string) {
  const wd = new Date(`${date}T12:00:00Z`).getUTCDay();
  if (c.weekend.includes(wd)) return { trading: false as const, state: 'WEEKEND' as const };
  const h = c.holidays.find((x) => x.date === date);
  if (h && !h.close) return { trading: false as const, state: 'HOLIDAY' as const, holiday: h.name };
  return { trading: true as const, open: c.open, close: h?.close ?? c.close, early: !!h?.close, holiday: h?.name };
}
export function addDays(date: string, n: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function session(c: ExchangeCal, at = new Date()): SessionInfo {
  const l = localTime(at, c.timezone);
  const p = dayPlan(c, l.date);
  const base = { localDate: l.date, localTime: l.time, early: false };
  const next = () => {
    for (let i = p.trading && l.time < p.open ? 0 : 1; i < 21; i++) {
      const d = addDays(l.date, i);
      const q = dayPlan(c, d);
      if (q.trading) return zoned(d, q.open, c.timezone);
    }
    return undefined;
  };
  if (!p.trading) return { ...base, state: p.state, holiday: p.holiday, nextOpen: next() };
  if (l.time < p.open || l.time >= p.close) return { ...base, state: 'CLOSED', early: p.early, nextOpen: next() };
  if (c.breaks.some((b) => l.time >= b.from && l.time < b.to)) return { ...base, state: 'BREAK', early: p.early, closesAt: p.close };
  return { ...base, state: 'OPEN', early: p.early, closesAt: p.close, holiday: p.holiday };
}
/** Settlement date: n trading days after the trade date. */
export function settlementDate(c: ExchangeCal, at: Date, days: number): Date {
  let d = localTime(at, c.timezone).date;
  for (let n = days; n > 0; ) {
    d = addDays(d, 1);
    if (dayPlan(c, d).trading) n--;
  }
  return zoned(d, c.open, c.timezone);
}
/** Start of the current day, week (Sunday) or month in a zone. Used for loss limits and reports. */
export function periodStart(at: Date, tz: string, period: 'DAY' | 'WEEK' | 'MONTH' | 'QUARTER' | 'YEAR'): Date {
  const l = localTime(at, tz);
  let d = l.date;
  if (period === 'WEEK') d = addDays(d, -l.weekday);
  if (period === 'MONTH') d = `${d.slice(0, 7)}-01`;
  if (period === 'QUARTER') d = `${d.slice(0, 5)}${String(Math.floor((+d.slice(5, 7) - 1) / 3) * 3 + 1).padStart(2, '0')}-01`;
  if (period === 'YEAR') d = `${d.slice(0, 4)}-01-01`;
  return zoned(d, '00:00', tz);
}
