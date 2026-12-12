import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-navy-100/70 bg-white shadow-soft", className)}>{children}</div>;
}

export function CardHeader({ title, action, subtitle, className }: { title: ReactNode; action?: ReactNode; subtitle?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-3 border-b border-navy-100/70 px-5 py-4", className)}>
      <div>
        <h3 className="font-bold text-navy-950">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-navy-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      {icon && <div className="grid size-16 place-items-center rounded-2xl bg-navy-50 text-navy-400">{icon}</div>}
      <p className="text-base font-bold text-navy-900">{title}</p>
      {text && <p className="max-w-sm text-sm text-navy-400">{text}</p>}
      {action}
    </div>
  );
}
