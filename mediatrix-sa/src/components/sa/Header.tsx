"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Logo } from "../art/Logo";
import { LangSwitch } from "../site/LangSwitch";
import { SaIcon } from "./Icons";
import { sa } from "@/lib/sa";
import type { Lang } from "@/lib/types";

export function SaHeader({ lang }: { lang: Lang }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const other: Lang = lang === "ar" ? "en" : "ar";
  const switchHref = pathname.replace(/^\/(ar|en)/, `/${other}`) || `/${other}`;

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled ? "glass !border-x-0 !border-t-0 py-2" : "py-4"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 md:px-8">
        <Link href={`/${lang}`} aria-label={sa.name[lang]} className="shrink-0">
          <Logo size="sm" />
        </Link>

        <nav className="hidden items-center gap-7 lg:flex">
          {sa.nav.map((l) => (
            <a key={l.id} href={`/${lang}#${l.id}`} className="group relative text-[0.92rem] text-navy-soft transition-colors hover:text-navy">
              {l.t[lang]}
              <span className="absolute -bottom-1 start-0 h-px w-0 bg-gold transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LangSwitch lang={lang} href={switchHref} />
          <a href="/store" className="btn-gold hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-bold md:inline-flex">
            <SaIcon name="bag" className="h-4 w-4" />
            {sa.storeBtn[lang]}
          </a>
          <button className="relative z-10 flex h-10 w-10 items-center justify-center lg:hidden" aria-label="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span className={`absolute h-px w-6 bg-navy transition ${open ? "rotate-45" : "-translate-y-1.5"}`} />
            <span className={`absolute h-px w-6 bg-navy transition ${open ? "opacity-0" : ""}`} />
            <span className={`absolute h-px w-6 bg-navy transition ${open ? "-rotate-45" : "translate-y-1.5"}`} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="glass mx-4 mt-3 flex flex-col rounded-2xl p-4 lg:hidden"
          >
            {sa.nav.map((l) => (
              <a key={l.id} href={`/${lang}#${l.id}`} onClick={() => setOpen(false)} className="border-b border-ice-300/60 py-3 text-navy last:border-0">
                {l.t[lang]}
              </a>
            ))}
            <a href="/store" className="btn-gold mt-3 flex items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold">
              <SaIcon name="bag" className="h-4 w-4" />
              {sa.storeBtn[lang]}
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
