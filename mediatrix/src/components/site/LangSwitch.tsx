"use client";
import Link from "next/link";
import type { Lang } from "@/lib/types";

/** Always-visible language pill: a waving flag + the target language code. */
export function LangSwitch({ lang, href }: { lang: Lang; href: string }) {
  const to: Lang = lang === "ar" ? "en" : "ar";
  const flag = to === "ar" ? "SA" : "GB";
  const SL = 12; // slices of the flag that ripple one after another
  return (
    <Link
      href={href}
      hrefLang={to}
      onClick={() => {
        document.cookie = `mtx_lang=${to}; path=/; max-age=31536000; samesite=lax`;
      }}
      aria-label={to === "ar" ? "العربية" : "English"}
      className="lang-pill group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gold/40 bg-white/75 py-1 pe-3 ps-1.5 text-xs font-bold tracking-wider text-gold-deep shadow-[0_4px_14px_rgba(168,135,90,.15)] backdrop-blur transition hover:border-gold hover:bg-white"
      dir="ltr"
    >
      <span className="flag-wave relative block h-[16px] w-[24px]" aria-hidden="true">
        {Array.from({ length: SL }).map((_, i) => (
          <span
            key={i}
            className="flag-slice absolute top-0 h-full"
            style={{
              left: `${(i * 100) / SL}%`,
              width: `${100 / SL + 0.6}%`,
              backgroundImage: `url(/flags/${flag}.svg)`,
              backgroundSize: `${SL * 100}% 100%`,
              backgroundPosition: `${(i * 100) / (SL - 1)}% 0`,
              animationDelay: `${-i * 0.11}s`,
            }}
          />
        ))}
      </span>
      <span className="font-sans">{to.toUpperCase()}</span>
    </Link>
  );
}
