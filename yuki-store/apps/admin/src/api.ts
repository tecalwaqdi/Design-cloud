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

/** Resizes an image in the browser (keeps it light) and uploads it; returns the served URL (/media/<id>). */
export async function uploadImage(file: File, maxSide = 512): Promise<string> {
  if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new ApiError(422, "bad_image", "الصيغ المسموحة: PNG أو JPG أو WEBP");
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL(file.type === "image/jpeg" ? "image/jpeg" : "image/png", 0.9);
  const r = await api<{ url: string }>("/media", { body: { dataUrl, name: file.name.slice(0, 80) } });
  return r.url;
}
