export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export async function api<T = any>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api/v1/admin${path}`, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers: opts.body !== undefined ? { "content-type": "application/json" } : {},
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/auth/")) window.dispatchEvent(new Event("yk:unauthorized"));
    throw new ApiError(res.status, data?.error?.code ?? "error", data?.error?.message ?? `خطأ ${res.status}`);
  }
  return data as T;
}

export const fmtSar = (v: number | null | undefined) => (v == null ? "—" : `${v.toLocaleString("en-US", { maximumFractionDigits: 2 })} ر.س`);
export const fmtDate = (ms: number | null | undefined) => (ms ? new Date(ms).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" }) : "—");
