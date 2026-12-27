export class ApiError extends Error { constructor(public code: string, public status: number, public detail?: unknown, public traceId?: string) { super(code); } }

/** Set by the shell: opens the "confirm it is you" window and answers true when the person passed it. */
let stepUp: (() => Promise<boolean>) | null = null;
export const onStepUp = (f: typeof stepUp) => { stepUp = f; };

export async function api<T = any>(path: string, method = 'GET', body?: unknown, retried = false): Promise<T> {
  let r: Response;
  try { r = await fetch(`/api/${path}`, { method, credentials: 'same-origin', cache: 'no-store', headers: method === 'GET' ? {} : { 'x-gat-csrf': '1', ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError('NETWORK', 0); }
  const text = await r.text();
  let j: any = null;
  try { j = text ? JSON.parse(text) : null; } catch { /* not JSON: the proxy answered */ }
  if (r.ok) return j as T;
  const e = new ApiError(j?.code ?? (r.status >= 500 ? 'NETWORK' : 'BAD_REQUEST'), r.status, j?.detail, j?.traceId);
  if (e.code === 'STEP_UP_REQUIRED' && !retried && stepUp && (await stepUp())) return api<T>(path, method, body, true);
  if (e.code === 'UNAUTHENTICATED' && !path.startsWith('auth/') && !location.pathname.startsWith('/login')) location.assign(`/login?next=${encodeURIComponent(location.pathname)}`);
  throw e;
}
export function download(path: string) { const a = document.createElement('a'); a.href = `/api/${path}`; a.download = ''; a.click(); }
export const qs = (o: Record<string, unknown>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== null && v !== '') p.set(k, String(v)); const s = p.toString(); return s ? `?${s}` : ''; };
