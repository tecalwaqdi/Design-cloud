"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { ArrowLeft, BadgeCheck, Car, Clock, ShieldCheck } from "lucide-react";
import { PartArt } from "@/components/illustrations/part-art";
import { cn } from "@/lib/utils";
import { useCart } from "./cart";
import { VehiclePicker, type MakeOption, type VehicleValue } from "./vehicle-picker";

type Banner = { id: string; eyebrow: string | null; title: string; subtitle: string | null; ctaLabel: string | null; ctaHref: string | null; illustration: string; theme: string };

const themes: Record<string, { bg: string; glow: string; accent: string }> = {
  navy: { bg: "from-navy-950 via-navy-900 to-navy-800", glow: "bg-gold-500/25", accent: "text-gold-400" },
  amber: { bg: "from-[#1a1206] via-[#3a2208] to-[#6b3d0a]", glow: "bg-gold-400/30", accent: "text-gold-300" },
  dark: { bg: "from-[#05070d] via-navy-950 to-[#16213b]", glow: "bg-sky-400/20", accent: "text-sky-300" },
};

const orbit = ["spark-plug", "oil-filter", "battery", "shock", "headlight", "gear"];

export function Hero({ banners, makes }: { banners: Banner[]; makes: MakeOption[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const banner = banners[index] ?? banners[0];
  const theme = themes[banner?.theme ?? "navy"] ?? themes.navy;
  const router = useRouter();
  const { vehicle, setVehicle } = useCart();
  const [draft, setDraft] = useState<Partial<VehicleValue>>({});

  useEffect(() => {
    if (vehicle) setDraft(vehicle);
  }, [vehicle]);

  useEffect(() => {
    if (paused || banners.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % banners.length), 6500);
    return () => clearInterval(t);
  }, [paused, banners.length]);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 80, damping: 15 });
  const sy = useSpring(my, { stiffness: 80, damping: 15 });
  const rotY = useTransform(sx, [-0.5, 0.5], [14, -14]);
  const rotX = useTransform(sy, [-0.5, 0.5], [-10, 10]);
  const sectionRef = useRef<HTMLElement>(null);

  const onMove = (e: React.PointerEvent) => {
    const r = sectionRef.current?.getBoundingClientRect();
    if (!r) return;
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const ready = draft.makeId && draft.modelId && draft.year;
  const go = () => {
    if (!ready) return;
    setVehicle(draft as VehicleValue);
    router.push("/parts");
  };

  if (!banner) return null;

  return (
    <section
      ref={sectionRef}
      onPointerMove={onMove}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={cn("relative isolate overflow-hidden bg-gradient-to-bl text-white transition-colors duration-1000", theme.bg)}
    >
      <div className="bg-grid absolute inset-0 -z-10" />
      <motion.div key={`glow-${index}`} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.2 }} className={cn("absolute -left-24 top-10 -z-10 size-[520px] rounded-full blur-3xl", theme.glow)} />
      <div className="absolute -right-40 -bottom-40 -z-10 size-[460px] rounded-full bg-navy-500/20 blur-3xl" />

      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pb-10 pt-12 md:px-6 lg:min-h-[560px] lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-16">
        <div className="relative z-10">
          <AnimatePresence mode="wait">
            <motion.div key={banner.id} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.55, ease: [0.2, 0.7, 0.2, 1] }}>
              {banner.eyebrow && (
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur">
                  <span className="size-1.5 rounded-full bg-gold-400" />
                  {banner.eyebrow}
                </span>
              )}
              <h1 className="mt-5 text-4xl font-extrabold leading-[1.25] tracking-tight md:text-5xl lg:text-[56px]">
                {banner.title.split(" ").map((w, i, arr) =>
                  i >= arr.length - 2 ? (
                    <span key={i} className="text-shine">{w} </span>
                  ) : (
                    <span key={i}>{w} </span>
                  ),
                )}
              </h1>
              {banner.subtitle && <p className="mt-5 max-w-xl text-base leading-8 text-navy-200 md:text-lg">{banner.subtitle}</p>}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-lift backdrop-blur-xl md:p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold">
              <Car className="size-5 text-gold-400" /> اختر سيارتك وابدأ
            </div>
            <VehiclePicker makes={makes} value={draft} onChange={setDraft} dark withEngine={false} />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                onClick={go}
                disabled={!ready}
                className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-gold-500 whitespace-nowrap px-5 font-bold text-navy-950 shadow-gold transition hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none sm:px-6"
              >
                تصفح القطع <span className="hidden sm:inline">لسيارتي</span> <ArrowLeft className="size-5" />
              </button>
              {banner.ctaHref && banner.ctaLabel && (
                <Link href={banner.ctaHref} className="inline-flex h-12 items-center justify-center whitespace-nowrap rounded-2xl border border-white/20 px-5 text-sm font-bold hover:bg-white/10 sm:px-6">
                  {banner.ctaLabel}
                </Link>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-navy-200">
            <span className="flex items-center gap-1.5"><BadgeCheck className="size-4.5 text-gold-400" /> موردون معتمدون</span>
            <span className="flex items-center gap-1.5"><Clock className="size-4.5 text-gold-400" /> عروض خلال دقائق</span>
            <span className="flex items-center gap-1.5"><ShieldCheck className="size-4.5 text-gold-400" /> دفع آمن</span>
          </div>
        </div>

        <div className="relative hidden h-[460px] lg:block" style={{ perspective: 1000 }}>
          <motion.div style={{ rotateX: rotX, rotateY: rotY }} className="absolute inset-0" >
            <div className="absolute inset-0 m-auto size-[400px] rounded-full border border-white/10" />
            <div className="absolute inset-0 m-auto size-[320px] animate-spin-slow rounded-full border border-dashed border-gold-400/30" />
            <div className="absolute inset-0 m-auto size-[240px] rounded-full bg-white/5 blur-xl" />
            <div className="absolute inset-0 animate-spin-slow" style={{ animationDuration: "40s" }}>
              {orbit.map((o, i) => {
                const a = (i / orbit.length) * Math.PI * 2;
                return (
                  <div key={o} className="absolute size-16 rounded-2xl border border-white/10 bg-white/10 p-2 backdrop-blur" style={{ left: `calc(50% + ${Math.cos(a) * 200}px - 32px)`, top: `calc(50% + ${Math.sin(a) * 200}px - 32px)` }}>
                    <div className="animate-spin-slow" style={{ animationDirection: "reverse", animationDuration: "40s" }}>
                      <PartArt name={o} className="size-12" />
                    </div>
                  </div>
                );
              })}
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={banner.id}
                initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.7, rotate: 20 }}
                transition={{ type: "spring", stiffness: 90, damping: 14 }}
                className="absolute inset-0 m-auto size-[330px] drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)]"
                style={{ transform: "translateZ(60px)" }}
              >
                <PartArt name={banner.illustration} float className="size-full" />
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {banners.length > 1 && (
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
          {banners.map((b, i) => (
            <button key={b.id} onClick={() => setIndex(i)} aria-label={`البنر ${i + 1}`} className="relative h-1.5 w-10 overflow-hidden rounded-full bg-white/20">
              {i === index && (
                <motion.span key={`${index}-${paused}`} className="absolute inset-y-0 right-0 bg-gold-400" initial={{ width: "0%" }} animate={{ width: paused ? "100%" : "100%" }} transition={{ duration: paused ? 0 : 6.5, ease: "linear" }} />
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
