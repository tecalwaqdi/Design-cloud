import { createHash } from 'node:crypto';
/**
 * Educational price generator. A pure function of (seed, time): it needs no storage, no network and no key,
 * and is always labelled SIMULATED. It is not a model of any real security.
 */
const MIN = 60_000;
const seedCache = new Map<string, number[]>();
function phases(seed: string) {
  let p = seedCache.get(seed);
  if (!p) {
    const h = createHash('sha256').update(seed).digest();
    p = [0, 4, 8, 12, 16].map((i) => (h.readUInt32BE(i) / 2 ** 32) * 2 * Math.PI);
    seedCache.set(seed, p);
  }
  return p;
}
const noise = (seed: string, k: number) => {
  let h = 2166136261;
  for (const c of `${seed}:${k}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return ((h >>> 0) / 2 ** 32) * 2 - 1;
};
export function simPrice(seed: string, base: number, at: number): number {
  const [a, b, c, d, e] = phases(seed);
  const w = (period: number, ph: number) => Math.sin((2 * Math.PI * at) / period + ph);
  const k = Math.floor(at / (5_000));
  const f = (at / 5_000) - k;
  const n = noise(seed, k) * (1 - f) + noise(seed, k + 1) * f;
  const x = 0.11 * w(180 * 1440 * MIN, a) + 0.045 * w(23 * 1440 * MIN, b) + 0.018 * w(5.3 * 1440 * MIN, c) + 0.008 * w(3.7 * 60 * MIN, d) + 0.006 * w(14 * MIN, e) + 0.0004 * n;
  return base * Math.exp(x);
}
export const TIMEFRAMES: Record<string, number> = { '1m': MIN, '5m': 5 * MIN, '15m': 15 * MIN, '1h': 60 * MIN, '1d': 1440 * MIN };
export interface BarT { at: Date; open: number; high: number; low: number; close: number; volume: number }
/** Completed bars only: the bar in progress is never returned. */
export function simBars(seed: string, base: number, tf: string, count: number, end = Date.now()): BarT[] {
  const ms = TIMEFRAMES[tf];
  const last = Math.floor(end / ms) * ms;
  const out: BarT[] = [];
  for (let i = count; i > 0; i--) {
    const s = last - i * ms;
    const pts = Array.from({ length: 9 }, (_, j) => simPrice(seed, base, s + (j * (ms - 1)) / 8));
    out.push({ at: new Date(s), open: pts[0], high: Math.max(...pts), low: Math.min(...pts), close: pts[8], volume: Math.round(20_000 * (1.5 + noise(seed + 'v', s / ms))) });
  }
  return out;
}
