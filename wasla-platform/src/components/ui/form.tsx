import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-xl border border-navy-200 bg-white px-3.5 text-[15px] text-navy-950 placeholder:text-navy-300 transition focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-500/15 disabled:bg-navy-50 disabled:text-navy-400";

export function Input({ className, ...p }: ComponentProps<"input">) {
  return <input className={cn(field, "h-11", className)} {...p} />;
}

export function Select({ className, children, ...p }: ComponentProps<"select">) {
  return (
    <select className={cn(field, "h-11 appearance-none bg-[length:14px] bg-[left_14px_center] bg-no-repeat pl-9", className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235d7cb8' stroke-width='2.5'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...p}>
      {children}
    </select>
  );
}

export function Textarea({ className, ...p }: ComponentProps<"textarea">) {
  return <textarea className={cn(field, "min-h-24 py-3", className)} {...p} />;
}

export function Field({ label, hint, error, children, className, required }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; required?: boolean }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-semibold text-navy-800">
        {label}
        {required && <span className="text-gold-600"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="block text-xs text-navy-400">{hint}</span>}
      {error && <span className="block text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

export function Checkbox({ label, className, ...p }: ComponentProps<"input"> & { label: ReactNode }) {
  return (
    <label className={cn("flex cursor-pointer items-center gap-2.5 text-sm text-navy-800", className)}>
      <input type="checkbox" className="size-4.5 rounded border-navy-300 accent-navy-900" {...p} />
      <span>{label}</span>
    </label>
  );
}

export function FormMessage({ state }: { state?: { error?: string; ok?: string } | null }) {
  if (!state?.error && !state?.ok) return null;
  return (
    <div className={cn("rounded-xl px-4 py-3 text-sm font-medium", state.error ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700")} role="status">
      {state.error ?? state.ok}
    </div>
  );
}
