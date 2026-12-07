import { useState } from "react";
import { uploadImage } from "../api";

/** URL field + upload button. The storefront serves uploaded images from its own domain (/media/…). */
export function ImageUpload({ value, onChange, maxSide = 512, label = "رفع صورة" }: { value: string; onChange: (url: string) => void; maxSide?: number; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        {value ? <img src={value.startsWith("/media/") ? `${storeOrigin()}${value}` : value} alt="" className="h-14 w-14 rounded-lg border bg-slate-900 object-contain" /> : <div className="h-14 w-14 rounded-lg border border-dashed" />}
        <label className="btn-ghost cursor-pointer">
          {busy ? "جارٍ الرفع…" : label}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={busy} onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            setBusy(true);
            setErr(null);
            try {
              onChange(await uploadImage(f, maxSide));
            } catch (x: any) {
              setErr(x.message);
            } finally {
              setBusy(false);
            }
          }} />
        </label>
        {value && <button type="button" className="text-xs text-red-600" onClick={() => onChange("")}>إزالة</button>}
      </div>
      {err && <div className="text-xs text-red-600">{err}</div>}
    </div>
  );
}

/** Uploaded images live on the store's domain (/media/…); show them from there in the admin. */
export const mediaSrc = (url: string) => (url.startsWith("/media/") ? `${storeOrigin()}${url}` : url);

/** Storefront origin for previews: same account subdomain with yuki-store instead of yuki-admin, or configured. */
export const storeOrigin = () => localStorage.getItem("yk_store_url") || location.origin.replace("://admin.", "://").replace("yuki-admin", "yuki-store");
