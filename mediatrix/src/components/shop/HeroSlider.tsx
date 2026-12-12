"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Logomark } from "../art/Logo";
import { Icon } from "../site/Icons";
import { I } from "./Icons";

export type Slide = { id: string; title: string; sub: string; cta: string; href: string; imageUrl?: string; tone: "gold" | "ice" | "sky"; icon: string };

const BG: Record<Slide["tone"], string> = {
  gold: "radial-gradient(90% 120% at 85% 20%, #fff 0%, #f8efdc 40%, #ecdcb8 100%)",
  ice: "radial-gradient(90% 120% at 85% 20%, #fff 0%, #eaf5f8 45%, #cfe6ee 100%)",
  sky: "radial-gradient(90% 120% at 85% 20%, #fff 0%, #e8f1f7 45%, #cddff0 100%)",
};

/** Auto-playing banner slider: swipe / drag, arrows, progress dots. */
export function HeroSlider({ slides, rtl }: { slides: Slide[]; rtl: boolean }) {
  const [[i, dir], set] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => set(([x]) => [(x + d + n) % n, d]), [n]);
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setTimeout(() => go(1), 6000);
    return () => clearTimeout(t);
  }, [i, paused, go, n]);
  if (!n) return null;
  const s = slides[i];
  const sign = rtl ? -1 : 1;

  return (
    <section className="relative mx-auto max-w-7xl px-4 pt-3 md:px-8 md:pt-5" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative h-[300px] overflow-hidden rounded-[30px] shadow-[0_30px_60px_-40px_rgba(125,98,56,.7)] ring-1 ring-white sm:h-[340px] md:h-[400px]">
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={s.id}
            custom={dir}
            variants={{
              enter: (d: number) => ({ x: `${d * sign * 100}%`, opacity: 0.4 }),
              center: { x: 0, opacity: 1 },
              exit: (d: number) => ({ x: `${-d * sign * 35}%`, opacity: 0 }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 60) go(info.offset.x * sign < 0 ? 1 : -1);
            }}
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
            style={{ background: BG[s.tone] }}
          >
            {s.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.imageUrl} alt="" className="pointer-events-none absolute inset-y-0 end-0 h-full w-full object-cover opacity-90 md:w-3/5" />
            ) : (
              <div className="pointer-events-none absolute inset-y-0 end-0 flex w-1/2 items-center justify-center">
                <motion.span initial={{ scale: 0.7, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ delay: 0.25, duration: 0.9, ease: [0.22, 1, 0.36, 1] }} className="relative text-gold-deep/80">
                  <span className="absolute inset-0 -m-10 rounded-full bg-white/60 blur-3xl" />
                  <span className="float-y relative block">
                    <Icon name={s.icon} className="h-40 w-40 sm:h-52 sm:w-52 md:h-72 md:w-72" />
                  </span>
                </motion.span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/85 via-white/40 to-transparent rtl:bg-gradient-to-l" />
            <div className="relative flex h-full max-w-[62%] flex-col justify-center gap-3 px-6 sm:px-10 md:max-w-[52%] md:px-14">
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Logomark animated={false} className="h-6 w-14 md:h-8 md:w-20" id={`hs-${s.id}`} />
              </motion.div>
              <motion.h1 initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7 }} className="font-heading text-[1.6rem] font-bold leading-[1.25] text-navy sm:text-3xl md:text-5xl">
                {s.title}
              </motion.h1>
              <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.42 }} className="text-sm text-navy-soft md:text-lg">
                {s.sub}
              </motion.p>
              <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}>
                <Link href={s.href} className="btn-gold pointer-events-auto mt-2 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold md:text-base" draggable={false}>
                  {s.cta}
                  <I n="arrow" className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {n > 1 && (
          <>
            <button type="button" onClick={() => go(rtl ? 1 : -1)} aria-label="previous" className="absolute start-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gold-deep shadow ring-1 ring-gold/20 transition hover:scale-105 md:flex">
              <I n="chev" className="h-5 w-5 rotate-180 rtl:rotate-0" />
            </button>
            <button type="button" onClick={() => go(rtl ? -1 : 1)} aria-label="next" className="absolute end-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-gold-deep shadow ring-1 ring-gold/20 transition hover:scale-105 md:flex">
              <I n="chev" className="h-5 w-5 rtl:rotate-180" />
            </button>
            <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
              {slides.map((x, k) => (
                <button key={x.id} type="button" onClick={() => set([k, k > i ? 1 : -1])} aria-label={`${k + 1}`} className="relative h-1.5 w-8 overflow-hidden rounded-full bg-white/80 ring-1 ring-gold/20">
                  {k === i && <motion.span key={`${i}-${paused}`} className="absolute inset-y-0 start-0 bg-gold" initial={{ width: paused ? "100%" : 0 }} animate={{ width: "100%" }} transition={{ duration: paused ? 0 : 6, ease: "linear" }} />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
