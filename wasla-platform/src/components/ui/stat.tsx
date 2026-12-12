import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-950 md:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-navy-400">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

const accents = {
  navy: "from-navy-900 to-navy-700 text-white",
  gold: "from-gold-400 to-gold-600 text-navy-950",
  white: "from-white to-white text-navy-950",
};

export function Kpi({ label, value, icon, hint, accent = "white", className }: { label: string; value: ReactNode; icon?: ReactNode; hint?: ReactNode; accent?: keyof typeof accents; className?: string }) {
  const dark = accent !== "white";
  return (
    <div className={cn("relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 shadow-soft", dark ? "border-transparent" : "border-navy-100/70", accents[accent], className)}>
      {dark && <div className="absolute -left-8 -top-8 size-28 rounded-full bg-white/10" />}
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className={cn("text-xs font-semibold", dark ? "opacity-80" : "text-navy-400")}>{label}</p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight">{value}</p>
          {hint && <p className={cn("mt-1 text-xs", dark ? "opacity-75" : "text-navy-400")}>{hint}</p>}
        </div>
        {icon && <span className={cn("grid size-10 place-items-center rounded-xl", dark ? "bg-white/15" : "bg-navy-50 text-navy-600")}>{icon}</span>}
      </div>
    </div>
  );
}

export function UsageBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.min(100, Math.round(value * 100));
  const color = value >= 1 ? "bg-red-500" : value >= 0.8 ? "bg-gold-500" : "bg-emerald-500";
  return (
    <div className={cn("h-2.5 overflow-hidden rounded-full bg-navy-100", className)}>
      <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-navy-100 bg-navy-50/50 text-right text-xs font-semibold text-navy-500">
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-50 [&_td]:px-4 [&_td]:py-3 [&_td:first-child]:whitespace-nowrap [&_td.font-bold]:whitespace-nowrap [&_tr:hover]:bg-navy-50/40">{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; count?: number; key: string }[]; active: string }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-navy-100 bg-white p-1">
      {items.map((t) => (
        <a key={t.key} href={t.href} className={cn("flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition", active === t.key ? "bg-navy-950 text-white" : "text-navy-500 hover:bg-navy-50")}>
          {t.label}
          {t.count !== undefined && <span className={cn("rounded-full px-1.5 text-[11px]", active === t.key ? "bg-white/20" : "bg-navy-100")}>{t.count}</span>}
        </a>
      ))}
    </div>
  );
}
