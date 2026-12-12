import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <defs>
        <linearGradient id="lm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#213668" />
          <stop offset="1" stopColor="#0a1430" />
        </linearGradient>
        <linearGradient id="lm-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset="1" stopColor="#e08d1e" />
        </linearGradient>
      </defs>
      <path d="M24 2.5 42.6 13.25v21.5L24 45.5 5.4 34.75v-21.5Z" fill="url(#lm-bg)" />
      <g fill="none" strokeWidth="4.6" strokeLinecap="round">
        <path d="M17.5 26.5 14 23a5.6 5.6 0 0 1 7.9-7.9l3.5 3.5" stroke="#fff" />
        <path d="M30.5 21.5 34 25a5.6 5.6 0 0 1-7.9 7.9l-3.5-3.5" stroke="url(#lm-gold)" />
        <path d="m20.5 27.5 7-7" stroke="url(#lm-gold)" />
      </g>
    </svg>
  );
}

export function Logo({ className, light, compact }: { className?: string; light?: boolean; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className="size-10 shrink-0 drop-shadow-sm" />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={cn("text-[22px] font-extrabold tracking-tight", light ? "text-white" : "text-navy-950")}>وصلة</span>
          <span className={cn("mt-1 text-[9.5px] font-semibold tracking-[0.32em]", light ? "text-gold-300" : "text-gold-600")}>WASLA PARTS</span>
        </span>
      )}
    </span>
  );
}
