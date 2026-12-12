import type { ReactNode } from "react";
import { ChevronDown, Pencil, Plus } from "lucide-react";

/** صف قابل للتوسيع لتحرير عنصر داخل قائمة */
export function EditRow({ summary, children, isNew }: { summary: ReactNode; children: ReactNode; isNew?: boolean }) {
  return (
    <details className={`group rounded-2xl border bg-white shadow-soft open:shadow-lift ${isNew ? "border-dashed border-gold-400" : "border-navy-100"}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">{summary}</div>
        <span className="grid size-8 place-items-center rounded-lg text-navy-400 group-open:rotate-180 group-open:text-navy-900">
          {isNew ? <Plus className="size-4" /> : <><Pencil className="size-4 group-open:hidden" /><ChevronDown className="hidden size-4 group-open:block" /></>}
        </span>
      </summary>
      <div className="border-t border-navy-50 p-4">{children}</div>
    </details>
  );
}
