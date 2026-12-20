import { useEffect, useRef, useState } from "react";
import { api, fmtSar } from "../api";
import { ErrorBox, Modal } from "./ui";

/** Click-to-edit price cell (Enter saves, Esc cancels). */
export function InlinePrice({ id, price, compareAt, disabled, onSaved }: { id: string; price: number; compareAt: number | null; disabled?: boolean; onSaved: () => void }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(String(price));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (edit) ref.current?.select(); }, [edit]);
  const save = async () => {
    const n = Number(v);
    if (!n || n <= 0) { setErr(true); return; }
    if (n === price) { setEdit(false); return; }
    setBusy(true);
    try {
      await api(`/products/${id}/price`, { method: "PATCH", body: { price: n } });
      setEdit(false);
      onSaved();
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };
  if (!edit)
    return (
      <button type="button" disabled={disabled} title={disabled ? "" : "اضغط لتعديل السعر"} className="group rounded px-1 text-right hover:bg-amber-50 disabled:hover:bg-transparent" onClick={() => { setV(String(price)); setErr(false); setEdit(true); }}>
        {fmtSar(price)} {!disabled && <span className="text-xs text-slate-300 group-hover:text-amber-600">✎</span>}
        {compareAt && <div className="text-xs text-slate-400 line-through">{fmtSar(compareAt)}</div>}
      </button>
    );
  return (
    <div className="flex items-center gap-1">
      <input ref={ref} className={`input w-24 py-1 text-sm ${err ? "border-red-400" : ""}`} dir="ltr" type="number" step="0.01" min="0.01" value={v} disabled={busy}
        onChange={(e) => { setV(e.target.value); setErr(false); }}
        onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEdit(false); }} onBlur={save} />
    </div>
  );
}

type Preview = { id: string; name: string; from: number; to: number; compareAt: number | null; options: { label: string; from: number; to: number }[] };

/** Bulk price change with a live preview of the selected products. */
export function BulkPriceModal({ ids, open, onClose, onDone }: { ids: string[]; open: boolean; onClose: () => void; onDone: () => void }) {
  const [mode, setMode] = useState<"percent" | "amount" | "set">("percent");
  const [dir, setDir] = useState<"down" | "up">("down");
  const [value, setValue] = useState<number | "">(10);
  const [round, setRound] = useState<"none" | "whole" | "99">("none");
  const [compareAt, setCompareAt] = useState<"keep" | "old" | "clear">("keep");
  const [preview, setPreview] = useState<Preview[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signed = value === "" ? null : mode === "set" ? Number(value) : dir === "down" ? -Number(value) : Number(value);
  const body = signed == null ? null : { ids, price: { mode, value: signed, round, compareAt } };

  useEffect(() => {
    if (!open || !body) { setPreview(null); return; }
    setErr(null);
    const t = setTimeout(() => api("/products/bulk", { body: { ...body, dryRun: true } }).then((r) => setPreview(r.preview)).catch((e) => { setPreview(null); setErr(e.message); }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, dir, value, round, compareAt, ids.join()]);

  const apply = async () => {
    if (!body) return;
    setBusy(true);
    try {
      await api("/products/bulk", { body });
      onDone();
      onClose();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`تعديل أسعار ${ids.length} منتج`}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2 text-sm">
          {([["percent", "نسبة %"], ["amount", "مبلغ ثابت"], ["set", "سعر موحّد"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => setMode(k)} className={`rounded-lg border p-2 ${mode === k ? "border-brand-600 bg-brand-50 font-semibold" : "border-slate-200"}`}>{l}</button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {mode !== "set" && (
            <select className="input w-auto" value={dir} onChange={(e) => setDir(e.target.value as "down" | "up")}>
              <option value="down">تخفيض</option>
              <option value="up">زيادة</option>
            </select>
          )}
          <input className="input w-32" type="number" min="0" step="0.01" value={value} onChange={(e) => setValue(e.target.value === "" ? "" : Number(e.target.value))} />
          <span className="text-sm text-slate-500">{mode === "percent" ? "%" : "ر.س"}</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">
            <span className="mb-1 block text-slate-600">التقريب</span>
            <select className="input" value={round} onChange={(e) => setRound(e.target.value as typeof round)}>
              <option value="none">بدون تقريب</option>
              <option value="whole">لأقرب ريال (90.00)</option>
              <option value="99">ينتهي بـ .99 (89.99)</option>
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-slate-600">السعر قبل الخصم (المشطوب)</span>
            <select className="input" value={compareAt} onChange={(e) => setCompareAt(e.target.value as typeof compareAt)}>
              <option value="keep">بدون تغيير</option>
              <option value="old">اجعل السعر القديم مشطوبًا (يظهر كتخفيض)</option>
              <option value="clear">احذف السعر المشطوب</option>
            </select>
          </label>
        </div>
        <p className="text-xs text-slate-500">يشمل التعديل أسعار الباقات داخل كل منتج. أقل سعر ممكن 1 ر.س.</p>
        <ErrorBox error={err} />
        <div className="max-h-64 overflow-y-auto rounded-lg border">
          {!preview ? <div className="p-4 text-center text-sm text-slate-400">…</div> : (
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50"><tr><th className="th">المنتج</th><th className="th">الحالي</th><th className="th">الجديد</th></tr></thead>
              <tbody>
                {preview.map((p) => (
                  <tr key={p.id} className="border-t align-top">
                    <td className="td">{p.name}{p.options.length > 0 && <div className="text-xs text-slate-400">{p.options.length} باقات</div>}</td>
                    <td className="td text-slate-500">{fmtSar(p.from)}{p.options.map((o) => <div key={o.label} className="text-xs">{o.label}: {fmtSar(o.from)}</div>)}</td>
                    <td className="td font-semibold">
                      <span className={p.to < p.from ? "text-emerald-700" : p.to > p.from ? "text-amber-700" : ""}>{fmtSar(p.to)}</span>
                      {p.compareAt && <span className="mr-1 text-xs text-slate-400 line-through">{fmtSar(p.compareAt)}</span>}
                      {p.options.map((o) => <div key={o.label} className="text-xs font-normal">{o.label}: {fmtSar(o.to)}</div>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>إلغاء</button>
          <button type="button" className="btn-primary" disabled={!preview || busy} onClick={apply}>{busy ? "جارٍ التطبيق…" : "تطبيق على المنتجات"}</button>
        </div>
      </div>
    </Modal>
  );
}

/** Minimal RFC-4180 CSV parser (quotes, commas, newlines in quotes, BOM). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  const s = text.replace(/^\uFEFF/, "");
  // Excel uses ";" in some locales: pick the most common separator on the header line.
  const first = s.split(/\r?\n/, 1)[0] ?? "";
  const d = [",", ";", "\t"].map((x) => [x, first.split(x).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (q) {
      if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === d) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const HEAD: Record<string, string> = {
  "المعرّف (لا تعدّله)": "id", "المعرف": "id", id: "id",
  sku: "sku", "رمز المنتج": "sku",
  "اسم المنتج": "nameAr", "الاسم": "nameAr", name: "nameAr",
  "الحالة": "status", status: "status",
  "السعر": "price", price: "price",
  "السعر قبل الخصم": "compareAtPrice", compare_at: "compareAtPrice",
  "التكلفة": "cost", cost: "cost",
};
const STATUS_IN: Record<string, string> = { "منشور": "active", "مسودة": "draft", "مخفي": "hidden", "مؤرشف": "archived", active: "active", draft: "draft", hidden: "hidden", archived: "archived" };
const toNum = (v: string) => { const n = Number(v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[^\d.\-]/g, "")); return isFinite(n) ? n : undefined; };

/** Turns spreadsheet rows into import rows; unknown columns are ignored. */
export function csvToRows(text: string): { rows: Record<string, unknown>[]; error?: string } {
  const t = parseCsv(text);
  if (t.length < 2) return { rows: [], error: "الملف فارغ" };
  const keys = t[0]!.map((h) => HEAD[h.trim()] ?? HEAD[h.trim().toLowerCase()] ?? null);
  if (!keys.includes("id") && !keys.includes("sku") && !keys.includes("nameAr")) return { rows: [], error: "لم أجد عمود المعرّف أو SKU أو اسم المنتج. صدّر الملف من هنا أولًا واستخدمه كقالب." };
  const rows = t.slice(1).map((r) => {
    const o: Record<string, unknown> = {};
    keys.forEach((k, i) => {
      if (!k) return;
      const v = (r[i] ?? "").trim();
      if (k === "price") { if (v) o.price = toNum(v); }
      else if (k === "compareAtPrice" || k === "cost") o[k] = v ? toNum(v) : null;
      else if (k === "status") { if (v) o.status = STATUS_IN[v.toLowerCase()] ?? STATUS_IN[v]; }
      else if (v) o[k] = v;
    });
    return o;
  });
  return { rows };
}

type ImportResult = { summary: { update: number; create: number; skip: number; error: number }; rows: { row: number; name: string; action: string; changes: { field: string; from: string; to: string }[]; message?: string }[]; applied: boolean };

export function ImportModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: () => void }) {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [res, setRes] = useState<ImportResult | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setRows(null); setRes(null); setErr(null); } }, [open]);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    setErr(null);
    setRes(null);
    if (/\.xlsx?$/i.test(f.name)) { setErr("احفظ الملف من Excel بصيغة CSV UTF-8 (ملف ← حفظ باسم ← CSV UTF-8) ثم ارفعه."); return; }
    const parsed = csvToRows(await f.text());
    if (parsed.error) { setErr(parsed.error); return; }
    setRows(parsed.rows);
    run(parsed.rows, true);
  };
  const run = async (r: Record<string, unknown>[], dryRun: boolean) => {
    setBusy(true);
    try {
      const out = await api<ImportResult>("/products/import", { body: { rows: r, dryRun } });
      setRes(out);
      if (!dryRun) onDone();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  const tone: Record<string, string> = { update: "bg-sky-50 text-sky-700", create: "bg-emerald-50 text-emerald-700", error: "bg-red-50 text-red-600", skip: "bg-slate-100 text-slate-500" };
  const label: Record<string, string> = { update: "تعديل", create: "جديد", error: "خطأ", skip: "تجاهل" };

  return (
    <Modal open={open} onClose={onClose} title="استيراد المنتجات من Excel">
      <div className="space-y-4 text-sm">
        <ol className="list-decimal space-y-1 pr-5 text-slate-600">
          <li>اضغط «تصدير Excel» واحفظ الملف.</li>
          <li>عدّل الأسعار أو الأسماء أو الحالة، أو أضف صفوفًا جديدة (اسم + سعر) بدون معرّف.</li>
          <li>احفظه بصيغة <b>CSV UTF-8</b> وارفعه هنا. سترى التغييرات قبل تطبيقها.</li>
        </ol>
        <input type="file" accept=".csv,text/csv,.xlsx,.xls" className="block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-brand-700" onChange={(e) => pick(e.target.files?.[0])} />
        <ErrorBox error={err} />
        {busy && <div className="text-slate-400">جارٍ القراءة…</div>}
        {res && (
          <>
            <div className="flex flex-wrap gap-2">
              {(["update", "create", "error", "skip"] as const).map((k) => res.summary[k] > 0 && <span key={k} className={`rounded-full px-2.5 py-1 text-xs ${tone[k]}`}>{label[k]}: {res.summary[k]}</span>)}
              {res.applied && <span className="rounded-full bg-emerald-600 px-2.5 py-1 text-xs text-white">✓ تم التطبيق</span>}
            </div>
            <div className="max-h-72 overflow-y-auto rounded-lg border">
              {res.rows.length === 0 ? <div className="p-4 text-center text-slate-400">لا توجد تغييرات في الملف</div> : res.rows.map((r) => (
                <div key={r.row} className="flex gap-3 border-b p-2.5 last:border-0">
                  <span className="w-12 text-xs text-slate-400">صف {r.row}</span>
                  <span className={`h-fit rounded px-1.5 text-xs ${tone[r.action]}`}>{label[r.action]}</span>
                  <div className="flex-1">
                    <div className="font-medium">{r.name || "—"}</div>
                    {r.changes.map((c) => <div key={c.field} className="text-xs text-slate-500">{c.field}: <span className="line-through">{c.from}</span> ← <b className="text-slate-800">{c.to}</b></div>)}
                    {r.message && <div className="text-xs text-red-600">{r.message}</div>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>{res?.applied ? "إغلاق" : "إلغاء"}</button>
          {res && !res.applied && res.summary.update + res.summary.create > 0 && (
            <button type="button" className="btn-primary" disabled={busy} onClick={() => rows && run(rows, false)}>تطبيق {res.summary.update + res.summary.create} تغيير</button>
          )}
        </div>
      </div>
    </Modal>
  );
}

export async function downloadProductsCsv() {
  const res = await fetch("/api/v1/admin/products-export.csv", { credentials: "same-origin" });
  if (!res.ok) throw new Error("تعذّر التصدير");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `products-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
