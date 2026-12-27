/** Operating modes from most to least restrictive (section 14). The strictest applicable row wins. */
export const MODES = ['OFF', 'MONITOR', 'ANALYZE', 'SIMULATE', 'MANUAL', 'APPROVE_EACH', 'AUTO'] as const;
export type Mode = (typeof MODES)[number];
export interface ModeRow { accountId: string; mic: string; strategyId: string; mode: string }
export function effectiveMode(rows: ModeRow[], accountId: string, mic: string, strategyId?: string): Mode {
  const m = rows.filter((r) => (r.accountId === '*' || r.accountId === accountId) && (r.mic === '*' || r.mic === mic) && (r.strategyId === '*' || r.strategyId === strategyId));
  if (!m.length) return 'MANUAL';
  return MODES[Math.min(...m.map((r) => Math.max(0, MODES.indexOf(r.mode as Mode))))];
}
/** What an automated signal may do in each mode. */
export const autoAction = (m: Mode): 'NONE' | 'RECORD' | 'APPROVAL' | 'SEND' =>
  m === 'AUTO' ? 'SEND' : m === 'APPROVE_EACH' ? 'APPROVAL' : m === 'ANALYZE' || m === 'SIMULATE' || m === 'MANUAL' ? 'RECORD' : 'NONE';
export const manualAllowed = (m: Mode) => ['MANUAL', 'APPROVE_EACH', 'AUTO'].includes(m);
