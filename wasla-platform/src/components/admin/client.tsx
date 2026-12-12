"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eye, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form";
import { StatefulForm } from "@/components/ui/stateful-form";
import { PartArt } from "@/components/illustrations/part-art";
import { illustrationKeys, illustrationLabels } from "@/components/illustrations/parts";
import type { Result } from "@/app/admin/actions";

/* ---------------------------------------------------------------- التنقل */

export type NavGroup = { title: string; items: { href: string; label: string; icon: ReactNode; badge?: number }[] };

function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[11px] font-bold tracking-wide text-navy-400">{g.title}</p>
          <div className="space-y-0.5">
            {g.items.map((n) => {
              const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={onNavigate}
                  className={cn("flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition", active ? "bg-gold-500 text-navy-950 shadow-gold" : "text-navy-200 hover:bg-white/6 hover:text-white")}
                >
                  <span className="[&>svg]:size-4.5">{n.icon}</span>
                  <span className="flex-1">{n.label}</span>
                  {n.badge ? <span className={cn("rounded-full px-1.5 text-[11px] font-bold", active ? "bg-navy-950 text-white" : "bg-red-500 text-white")}>{n.badge}</span> : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminNav({ groups }: { groups: NavGroup[] }) {
  return <NavLinks groups={groups} />;
}

export function AdminMobileNav({ groups, header }: { groups: NavGroup[]; header: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-xl border border-navy-100 lg:hidden" aria-label="القائمة">
        <Menu className="size-5" />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-navy-950/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 w-72 overflow-y-auto bg-navy-950 p-5 lg:hidden"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
            >
              <div className="mb-6 flex items-center justify-between">
                {header}
                <button onClick={() => setOpen(false)} className="text-white" aria-label="إغلاق"><X className="size-5" /></button>
              </div>
              <NavLinks groups={groups} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

/* ---------------------------------------------------------------- التنبيهات */

type Toast = { id: number; text: string; error?: boolean };

export function toast(text: string, error?: boolean) {
  window.dispatchEvent(new CustomEvent<Omit<Toast, "id">>("wasla:toast", { detail: { text, error } }));
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Omit<Toast, "id">>).detail;
      const id = Date.now() + Math.random();
      setItems((x) => [...x, { id, ...d }]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
    };
    window.addEventListener("wasla:toast", on);
    return () => window.removeEventListener("wasla:toast", on);
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className={cn("rounded-2xl px-5 py-3 text-sm font-semibold shadow-lift", t.error ? "bg-red-600 text-white" : "bg-navy-950 text-white")}
          >
            {t.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------------------------------------------- النماذج */

type FormAction = (prev: unknown, fd: FormData) => Promise<Result>;

export function ActionForm({ action, children, className, resetOnSuccess }: { action: FormAction; children: ReactNode; className?: string; resetOnSuccess?: boolean }) {
  const router = useRouter();
  return (
    <StatefulForm action={action} className={cn("space-y-4", className)} resetOnSuccess={resetOnSuccess} onSuccess={() => router.refresh()}>
      {children}
    </StatefulForm>
  );
}

/** زر ينفذ إجراءً خادميًا مع تأكيد اختياري أو طلب نص (سبب) */
export function ActionButton({
  run,
  children,
  confirm,
  prompt,
  variant = "outline",
  size = "sm",
  className,
}: {
  run: (text: string) => Promise<Result>;
  children: ReactNode;
  confirm?: string;
  prompt?: string;
  variant?: "primary" | "dark" | "outline" | "ghost" | "danger" | "success";
  size?: "sm" | "md";
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const exec = (t: string) =>
    start(async () => {
      const r = await run(t);
      setOpen(false);
      setText("");
      const m = r.error ?? r.ok;
      if (m) toast(m, Boolean(r.error));
      router.refresh();
    });
  return (
    <span className="relative inline-flex flex-col items-start">
      <Button type="button" variant={variant} size={size} className={className} disabled={pending} onClick={() => (confirm || prompt ? setOpen(true) : exec(""))}>
        {pending && <span className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {children}
      </Button>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[60] grid place-items-center bg-navy-950/40 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-lift" initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()}>
              <p className="font-bold text-navy-950">{prompt ?? confirm}</p>
              {prompt && <Textarea autoFocus className="mt-3 min-h-20" value={text} onChange={(e) => setText(e.target.value)} maxLength={500} />}
              <div className="mt-4 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>تراجع</Button>
                <Button size="sm" variant={variant === "danger" ? "danger" : "dark"} disabled={pending || (!!prompt && text.trim().length < 3)} onClick={() => exec(text)}>تأكيد</Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  );
}

export function RevealPhone({ masked, reveal }: { masked: string; reveal: () => Promise<Result> }) {
  const [value, setValue] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (value) return <span dir="ltr" className="font-mono text-sm font-semibold">+{value}</span>;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => { const r = await reveal(); if (r.value) setValue(r.value); })}
      className="inline-flex items-center gap-1.5 font-mono text-sm text-navy-600 hover:text-navy-950"
      title="عرض الرقم (يُسجل في سجل التدقيق)"
    >
      <span dir="ltr">{masked}</span> <Eye className="size-3.5" />
    </button>
  );
}

/* ---------------------------------------------------------------- منتقي الرسوم */

export function IllustrationPicker({ name, defaultValue }: { name: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue && illustrationKeys.includes(defaultValue) ? defaultValue : illustrationKeys[0]);
  const [q, setQ] = useState("");
  const list = illustrationKeys.filter((k) => !q || k.includes(q.toLowerCase()) || (illustrationLabels[k] ?? "").includes(q));
  return (
    <div className="rounded-2xl border border-navy-200 p-3">
      <input type="hidden" name={name} value={value} />
      <div className="mb-3 flex items-center gap-3">
        <span className="grid size-20 place-items-center rounded-2xl bg-surface"><PartArt name={value} className="size-16" float /></span>
        <div className="flex-1">
          <p className="text-sm font-bold">{illustrationLabels[value] ?? value}</p>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث في الرسوم..." className="mt-2 h-9 w-full rounded-lg border border-navy-200 px-3 text-sm outline-none focus:border-gold-500" />
        </div>
      </div>
      <div className="grid max-h-56 grid-cols-5 gap-1.5 overflow-y-auto sm:grid-cols-7">
        {list.map((k) => (
          <button
            key={k}
            type="button"
            title={illustrationLabels[k] ?? k}
            onClick={() => setValue(k)}
            className={cn("grid aspect-square place-items-center rounded-xl border transition", value === k ? "border-gold-500 bg-gold-50 ring-2 ring-gold-500/30" : "border-navy-100 hover:border-navy-300")}
          >
            <PartArt name={k} className="size-10" />
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- اختيار متعدد */

export function MultiCheck({ name, options, defaultValues, disabledWhen }: { name: string; options: { value: string; label: string }[]; defaultValues: string[]; disabledWhen?: string }) {
  const [sel, setSel] = useState(new Set(defaultValues));
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    if (!disabledWhen) return;
    const el = document.querySelector<HTMLInputElement>(`input[name="${disabledWhen}"]`);
    if (!el) return;
    const sync = () => setDisabled(el.checked);
    sync();
    el.addEventListener("change", sync);
    return () => el.removeEventListener("change", sync);
  }, [disabledWhen]);
  return (
    <div className={cn("flex flex-wrap gap-1.5", disabled && "pointer-events-none opacity-40")}>
      {options.map((o) => {
        const on = sel.has(o.value);
        return (
          <label key={o.value} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition", on ? "border-navy-900 bg-navy-900 text-white" : "border-navy-200 text-navy-600 hover:border-navy-400")}>
            <input
              type="checkbox"
              name={name}
              value={o.value}
              checked={on}
              onChange={() => {
                const n = new Set(sel);
                if (on) n.delete(o.value);
                else n.add(o.value);
                setSel(n);
              }}
              className="sr-only"
            />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}

export function ImageInput({ name, current }: { name: string; current?: string | null }) {
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const [fileName, setFileName] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-20 place-items-center overflow-hidden rounded-2xl border border-dashed border-navy-200 bg-surface">
        {preview ? <img src={preview} alt="" className="size-full object-contain" /> : <span className="text-xs text-navy-300">لا صورة</span>}
      </span>
      <div className="space-y-2 text-sm">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-navy-900 px-3 py-2 text-xs font-semibold text-white hover:bg-navy-800">
          {fileName ? "تغيير الصورة" : "اختيار صورة"}
          <input
            type="file"
            name={name}
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setPreview(URL.createObjectURL(f));
                setFileName(f.name);
              }
            }}
            className="sr-only"
          />
        </label>
        {fileName && <p className="max-w-48 truncate text-xs text-navy-500" dir="ltr">{fileName}</p>}
        {current && (
          <label className="flex items-center gap-2 text-xs text-navy-500">
            <input type="checkbox" name="removeImage" className="accent-navy-900" /> إزالة الصورة واستخدام الرسم
          </label>
        )}
      </div>
    </div>
  );
}

export function RunJobsButton({ run }: { run: () => Promise<Result> }) {
  return <ActionButton run={() => run()} variant="dark">تشغيل المهام المستحقة الآن</ActionButton>;
}
