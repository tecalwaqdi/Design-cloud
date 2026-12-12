import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function FilterBar({ q, placeholder, selects, extra }: { q?: string; placeholder?: string; selects?: { name: string; value?: string; options: { value: string; label: string }[]; all: string }[]; extra?: Record<string, string> }) {
  return (
    <form className="mb-4 flex flex-wrap gap-2" method="get">
      {extra && Object.entries(extra).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-navy-300" />
        <input name="q" defaultValue={q} placeholder={placeholder ?? "بحث..."} className="h-10 w-full rounded-xl border border-navy-200 bg-white pr-9 pl-3 text-sm outline-none focus:border-gold-500" />
      </div>
      {selects?.map((s) => (
        <select key={s.name} name={s.name} defaultValue={s.value ?? ""} className="h-10 rounded-xl border border-navy-200 bg-white px-3 text-sm outline-none focus:border-gold-500">
          <option value="">{s.all}</option>
          {s.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ))}
      <button className="h-10 rounded-xl bg-navy-950 px-5 text-sm font-semibold text-white hover:bg-navy-800">تطبيق</button>
    </form>
  );
}

export function Pager({ page, total, size, params }: { page: number; total: number; size: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return <p className="px-5 py-3 text-xs text-navy-400">{total} نتيجة</p>;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
    sp.set("page", String(p));
    return `?${sp.toString()}`;
  };
  return (
    <div className="flex items-center justify-between border-t border-navy-50 px-5 py-3 text-sm">
      <span className="text-xs text-navy-400">{total} نتيجة • صفحة {page} من {pages}</span>
      <div className="flex gap-1">
        <Link aria-disabled={page <= 1} href={href(Math.max(1, page - 1))} className={cn("grid size-8 place-items-center rounded-lg border border-navy-100", page <= 1 && "pointer-events-none opacity-40")}><ChevronRight className="size-4" /></Link>
        <Link aria-disabled={page >= pages} href={href(Math.min(pages, page + 1))} className={cn("grid size-8 place-items-center rounded-lg border border-navy-100", page >= pages && "pointer-events-none opacity-40")}><ChevronLeft className="size-4" /></Link>
      </div>
    </div>
  );
}

export function pageOf(v?: string) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
