"use client";
import { Bidi } from "@/lib/shop/bidi";
import Link from "next/link";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Logomark } from "../art/Logo";
import { Icon } from "../site/Icons";
import { I } from "./Icons";
import type { Banner } from "@/lib/shop/types";

export type Slide = { id: string; title: string; sub: string; cta: string; href: string; imageUrl?: string; tone: Banner["tone"]; icon: string };
export type HeroStats = { products: string; genuine: string; delivery: string };

type Look = { bg: string; ink: string; ring: string; orbit: string[] };
const LOOK: Record<Slide["tone"], Look> = {
  gold: { bg: "radial-gradient(90% 130% at 80% 15%, #fff 0%, #fbf3e2 38%, #efdcb6 100%)", ink: "#a07c45", ring: "#e3cd9d", orbit: ["syringe", "glove", "flask"] },
  ice: { bg: "radial-gradient(90% 130% at 80% 15%, #fff 0%, #eaf6fa 40%, #c7e4ee 100%)", ink: "#2f80ad", ring: "#a9d2ea", orbit: ["drop", "shield", "heart"] },
  sky: { bg: "radial-gradient(90% 130% at 80% 15%, #fff 0%, #e9f4f6 40%, #c4e3e8 100%)", ink: "#2a8a99", ring: "#9fd6de", orbit: ["pulse", "drop", "oxygen"] },
  mint: { bg: "radial-gradient(90% 130% at 80% 15%, #fff 0%, #eaf8f1 40%, #c5eadb 100%)", ink: "#2b8f73", ring: "#a6dcc6", orbit: ["shield", "glove", "sparkle"] },
  rose: { bg: "radial-gradient(90% 130% at 80% 15%, #fff 0%, #fcf0f3 40%, #f2cdd8 100%)", ink: "#c45a78", ring: "#efb2c3", orbit: ["heart", "shieldplus", "drop"] },
};

/** One floating tile that drifts with the pointer (depth = how far it moves). */
function Orbit({ icon, ink, ring, depth, mx, my, className, delay }: { icon: string; ink: string; ring: string; depth: number; mx: MotionValue<number>; my: MotionValue<number>; className: string; delay: number }) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  return (
    <motion.span style={{ x, y }} className={`absolute ${className}`}>
      <motion.span
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1, y: [0, -10, 0] }}
        transition={{ opacity: { delay, duration: 0.6 }, scale: { delay, duration: 0.6 }, y: { delay, duration: 4 + depth / 10, repeat: Infinity, ease: "easeInOut" } }}
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 backdrop-blur md:h-16 md:w-16"
        style={{ color: ink, boxShadow: `0 14px 30px -14px ${ink}99, 0 0 0 4px ${ring}55` }}
      >
        <Icon name={icon} className="h-7 w-7 md:h-8 md:w-8" />
      </motion.span>
    </motion.span>
  );
}

/** Auto-playing banner slider: swipe / drag, arrows, progress dots, pointer parallax. */
export function HeroSlider({ slides, rtl, stats }: { slides: Slide[]; rtl: boolean; stats?: HeroStats }) {
  const [[i, dir], set] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => set(([x]) => [(x + d + n) % n, d]), [n]);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 80, damping: 16 });
  const my = useSpring(py, { stiffness: 80, damping: 16 });
  const discX = useTransform(mx, (v) => v * 10);
  const discY = useTransform(my, (v) => v * 10);
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => go(1), 6500);
    return () => clearTimeout(t);
  }, [i, paused, go, n]);
  if (!n) return null;
  const s = slides[i];
  const L = LOOK[s.tone] ?? LOOK.gold;
  const sign = rtl ? -1 : 1;
  const words = s.title.split(" ");

  return (
    <section
      className="relative mx-auto max-w-7xl px-4 pt-3 md:px-8 md:pt-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        px.set(0);
        py.set(0);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set(((e.clientX - r.left) / r.width - 0.5) * 2);
        py.set(((e.clientY - r.top) / r.height - 0.5) * 2);
      }}
    >
      <div className="relative h-[240px] overflow-hidden rounded-[26px] ring-1 ring-white sm:h-[340px] sm:rounded-[32px] md:h-[420px]" style={{ boxShadow: `0 34px 70px -44px ${L.ink}` }}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={s.id}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: `${d * sign * 100}%`, opacity: 0.5 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: `${-d * sign * 35}%`, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 60) go(info.offset.x * sign < 0 ? 1 : -1);
            }}
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
            style={{ background: L.bg }}
          >
            {/* animated pulse line */}
            <svg className="pointer-events-none absolute inset-x-0 top-[58%] h-24 w-full opacity-30" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
              <motion.path
                d="M0 50 H380 L410 50 L430 18 L455 86 L480 8 L505 70 L522 50 H760 L780 50 L795 30 L812 66 L828 50 H1200"
                fill="none"
                stroke={L.ink}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2.4, ease: "easeInOut", delay: 0.3 }}
              />
            </svg>
            <span className="pointer-events-none absolute -top-24 end-[8%] h-72 w-72 rounded-full opacity-50 blur-3xl" style={{ background: L.ring }} />

            {s.imageUrl ? (
              <motion.img
                src={s.imageUrl}
                alt=""
                initial={{ scale: 1.12 }}
                animate={{ scale: 1 }}
                transition={{ duration: 7, ease: "easeOut" }}
                className="pointer-events-none absolute inset-y-0 end-0 h-full w-full object-cover opacity-95 md:w-3/5"
              />
            ) : (
              <div className="pointer-events-none absolute inset-y-0 end-0 flex w-[46%] items-center justify-center md:w-1/2">
                <motion.span style={{ x: discX, y: discY }} className="relative">
                  <motion.span
                    initial={{ scale: 0.6, rotate: -10, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className="relative flex h-28 w-28 items-center justify-center rounded-full sm:h-44 sm:w-44 md:h-60 md:w-60"
                    style={{ background: "radial-gradient(circle at 35% 28%, #fff 0%, rgba(255,255,255,.88) 60%, rgba(255,255,255,.55) 100%)", boxShadow: `0 30px 60px -30px ${L.ink}, 0 0 0 14px ${L.ring}44, 0 0 0 30px ${L.ring}22`, color: L.ink }}
                  >
                    <span className="float-y block">
                      <Icon name={s.icon} className="h-14 w-14 sm:h-24 sm:w-24 md:h-28 md:w-28" />
                    </span>
                  </motion.span>
                </motion.span>
                <span className="hidden sm:block">
                  <Orbit icon={L.orbit[0]} ink={L.ink} ring={L.ring} depth={26} mx={mx} my={my} delay={0.5} className="start-[8%] top-[14%]" />
                  <Orbit icon={L.orbit[1]} ink={L.ink} ring={L.ring} depth={-20} mx={mx} my={my} delay={0.65} className="bottom-[16%] start-[4%]" />
                  <Orbit icon={L.orbit[2]} ink={L.ink} ring={L.ring} depth={16} mx={mx} my={my} delay={0.8} className="end-[8%] top-[20%]" />
                </span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/80 via-white/30 to-transparent rtl:bg-gradient-to-l" />

            <div className="relative flex h-full max-w-[64%] flex-col justify-center gap-2 px-5 sm:gap-3 sm:px-10 md:max-w-[54%] md:px-14">
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <Logomark animated={false} className="h-5 w-12 md:h-8 md:w-20" id={`hs-${s.id}`} />
              </motion.div>
              <h1 className="font-heading text-[1.35rem] font-bold leading-[1.3] text-navy sm:text-4xl md:text-[3.1rem] md:leading-[1.15]">
                {words.map((w, k) => (
                  <motion.span key={k} className="inline-block" initial={{ opacity: 0, y: 22, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 0.25 + k * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                    {w}
                    {k < words.length - 1 ? " " : ""}
                  </motion.span>
                ))}
              </h1>
              <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + words.length * 0.08 }} className="text-xs text-navy-soft sm:text-sm md:text-lg">
                <Bidi text={s.sub} />
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + words.length * 0.08 }} className="mt-2 flex flex-wrap items-center gap-3">
                <Link href={s.href} className="btn-gold pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold sm:px-6 sm:py-3 sm:text-sm md:px-7 md:py-3.5 md:text-base" draggable={false}>
                  {s.cta}
                  <I n="arrow" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </motion.div>
              {stats && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 + words.length * 0.08 }} className="mt-3 hidden flex-wrap gap-2 md:flex">
                  {[
                    ["sparkle", stats.products],
                    ["shield", stats.genuine],
                    ["truck", stats.delivery],
                  ].map(([ic, label]) => (
                    <span key={ic} className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1.5 text-xs font-bold text-navy-soft ring-1 ring-white backdrop-blur">
                      <span style={{ color: L.ink }}>
                        <Icon name={ic} className="h-4 w-4" />
                      </span>
                      <Bidi text={label} />
                    </span>
                  ))}
                </motion.div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {n > 1 && (
          <>
            <button type="button" onClick={() => go(rtl ? 1 : -1)} aria-label="previous" className="absolute start-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-soft shadow ring-1 ring-white backdrop-blur transition hover:scale-110 md:flex">
              <I n="chev" className="h-5 w-5 rotate-180 rtl:rotate-0" />
            </button>
            <button type="button" onClick={() => go(rtl ? -1 : 1)} aria-label="next" className="absolute end-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-navy-soft shadow ring-1 ring-white backdrop-blur transition hover:scale-110 md:flex">
              <I n="chev" className="h-5 w-5 rtl:rotate-180" />
            </button>
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
              {slides.map((x, k) => (
                <button key={x.id} type="button" onClick={() => set([k, k > i ? 1 : -1])} aria-label={`${k + 1}`} className={`relative h-2 overflow-hidden rounded-full bg-white/80 ring-1 ring-white transition-all duration-500 ${k === i ? "w-12" : "w-2.5"}`}>
                  {k === i && (
                    <motion.span key={`${i}-${paused}`} className="absolute inset-y-0 start-0" style={{ background: L.ink }} initial={{ width: paused ? "100%" : 0 }} animate={{ width: "100%" }} transition={{ duration: paused ? 0 : 6.5, ease: "linear" }} />
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
