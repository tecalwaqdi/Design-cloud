"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Logomark } from "../art/Logo";
import { Wordmark } from "../art/Wordmark";
import { Sparkles } from "../site/Sparkles";
import { SaIcon } from "./Icons";
import { sa } from "@/lib/sa";
import type { Lang } from "@/lib/types";

const KEY = "sa_gate";

/**
 * Entry gate, once per visit (sessionStorage): the heartbeat draws itself, the name appears,
 * then a glass card offers "Shop our store" or "Discover Mediatrix".
 */
export function Gate({ lang }: { lang: Lang }) {
  const [closing, setClosing] = useState(false);
  const [gone, setGone] = useState(false);
  const other: Lang = lang === "ar" ? "en" : "ar";

  const close = () => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setClosing(true);
    setTimeout(() => setGone(true), 900);
  };

  useEffect(() => {
    if (document.documentElement.classList.contains("gate-seen")) {
      setGone(true);
      return;
    }
    document.documentElement.classList.add("gate-open");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (gone || closing) document.documentElement.classList.remove("gate-open");
  }, [gone, closing]);

  if (gone) return null;

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `try{if(sessionStorage.getItem('${KEY}'))document.documentElement.classList.add('gate-seen')}catch(e){}` }} />
      <div
        id="gate"
        role="dialog"
        aria-modal="true"
        aria-label={sa.gate.hello[lang] + " Mediatrix"}
        data-closing={closing ? "" : undefined}
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden px-5"
      >
        <div className="gate-bg absolute inset-0" />
        <Sparkles count={26} bubbles={12} seed={11} />
        <div className="relative flex w-full max-w-md flex-col items-center">
          <div className="gate-logo flex flex-col items-center" dir="ltr">
            <Logomark className="h-16 w-40 md:h-20 md:w-48" id="lm-gate" />
            <span className="gate-word mt-3">
              <Wordmark uid="wm-gate" className="text-[3.4rem] md:text-7xl" />
            </span>
            <span className="gate-word mt-2 text-[0.7rem] font-semibold uppercase tracking-[0.4em] text-gold-deep">Saudi Arabia</span>
          </div>

          <div className="gate-card glass relative mt-7 w-full rounded-[28px] p-6 text-center md:p-8">
            <span className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-gold to-transparent" />
            <p className="flex items-center justify-center gap-2 text-xs font-semibold text-gold-deep">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/flags/SA.svg" alt="" className="h-3.5 w-auto rounded-[2px] ring-1 ring-white" />
              {sa.gate.country[lang]}
            </p>
            <h2 className="font-heading mt-2 text-xl font-semibold leading-snug text-navy md:text-[1.5rem]">
              {sa.gate.hello[lang]} {sa.name[lang]}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-mist">{sa.gate.sub[lang]}</p>

            <div className="mt-6 flex flex-col gap-3">
              <a
                href="/store"
                onClick={() => {
                  try {
                    sessionStorage.setItem(KEY, "1");
                  } catch {}
                }}
                className="btn-gold flex items-center justify-center gap-2.5 rounded-2xl py-4 text-base font-bold"
              >
                <SaIcon name="bag" className="h-5 w-5" />
                {sa.gate.store[lang]}
              </a>
              <button
                type="button"
                onClick={close}
                className="group flex items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-white/70 py-3.5 text-sm font-semibold text-navy transition hover:border-gold hover:bg-white"
              >
                {sa.gate.explore[lang]}
                <SaIcon name="arrow" className="h-4 w-4 text-gold-deep transition group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
              </button>
            </div>

            <Link href={`/${other}`} hrefLang={other} className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-mist transition hover:text-gold-deep" dir="ltr">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/flags/${other === "ar" ? "SA" : "GB"}.svg`} alt="" className="h-3 w-auto rounded-[2px]" />
              {other === "ar" ? "العربية" : "English"}
            </Link>
          </div>
        </div>
      </div>
      <style>{`
        html.gate-seen #gate{display:none}
        html.gate-open{overflow:hidden}
        .gate-bg{background:
          radial-gradient(60% 45% at 50% 30%, rgba(255,255,255,.95), transparent 70%),
          radial-gradient(40% 40% at 85% 85%, rgba(201,169,110,.18), transparent 70%),
          radial-gradient(45% 40% at 10% 80%, rgba(143,211,226,.25), transparent 70%),
          linear-gradient(180deg,#f8fbfa 0%,#eef4f5 60%,#e6eff1 100%)}
        .gate-logo{animation:gateLift 1s cubic-bezier(.22,1,.36,1) 1.9s both}
        .gate-word{opacity:0;transform:scale(.92);filter:blur(6px);animation:gateWord 1.1s cubic-bezier(.22,1,.36,1) .9s forwards}
        .gate-word + .gate-word{animation-delay:1.3s}
        .gate-card{opacity:0;transform:translateY(26px) scale(.97);filter:blur(8px);animation:gateCard 1s cubic-bezier(.22,1,.36,1) 2.1s forwards}
        @keyframes gateWord{to{opacity:1;transform:none;filter:none}}
        @keyframes gateLift{from{transform:translateY(90px)}to{transform:none}}
        @keyframes gateCard{to{opacity:1;transform:none;filter:none}}
        #gate[data-closing]{animation:gateOut .9s cubic-bezier(.7,0,.3,1) forwards}
        @keyframes gateOut{to{opacity:0;visibility:hidden;transform:scale(1.04)}}
        @media (prefers-reduced-motion: reduce){.gate-logo,.gate-word,.gate-card{animation:none;opacity:1;transform:none;filter:none}}
      `}</style>
    </>
  );
}
