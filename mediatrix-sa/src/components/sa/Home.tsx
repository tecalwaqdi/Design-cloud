import { ProductBanner } from "../art/ProductBanner";
import { ColdChainBanner } from "../art/Slides";
import { Pulse } from "../art/Logo";
import { Reveal } from "../site/Reveal";
import { Sparkles } from "../site/Sparkles";
import { SaIcon } from "./Icons";
import { RiyadhLine } from "./Riyadh";
import { sa } from "@/lib/sa";
import type { L, Lang } from "@/lib/types";

const wrap = "mx-auto max-w-7xl px-5 md:px-8";

function Head({ kicker, title, lang, center = true, light = false }: { kicker: L; title: L; lang: Lang; center?: boolean; light?: boolean }) {
  return (
    <Reveal className={center ? "text-center" : ""}>
      <p className={`flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.32em] text-gold-deep rtl:text-xs rtl:tracking-normal ${center ? "justify-center" : ""}`}>
        <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold rtl:bg-gradient-to-l" />
        {kicker[lang]}
        <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold rtl:bg-gradient-to-r" />
      </p>
      <h2 className={`font-heading mt-3 text-[1.9rem] font-semibold leading-tight md:text-[2.6rem] ${light ? "text-navy" : "text-navy"}`}>{title[lang]}</h2>
    </Reveal>
  );
}

export function SaHome({ lang, email }: { lang: Lang; email: string }) {
  return (
    <>
      {/* ───────── HERO ───────── */}
      <section id="top" className="relative overflow-hidden pb-10 pt-24 md:pb-16 md:pt-28 lg:min-h-[92vh] lg:pt-32">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute -top-40 end-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(201,169,110,.22),transparent_65%)]" />
          <div className="absolute bottom-[-20%] start-[-10%] h-[560px] w-[560px] rounded-full bg-[radial-gradient(circle,rgba(143,211,226,.28),transparent_65%)]" />
        </div>
        <Sparkles count={20} bubbles={8} seed={5} />

        <div className={`${wrap} relative grid items-center gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-6`}>
          <div className="text-center lg:text-start">
            <Reveal>
              <p className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-white/70 px-3.5 py-1.5 text-xs font-semibold text-gold-deep backdrop-blur">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/flags/SA.svg" alt="" className="h-3 w-auto rounded-[2px]" />
                {sa.hero.eyebrow[lang]}
              </p>
            </Reveal>
            <Reveal delay={0.1}>
              <h1 className="font-heading mt-5 text-[2.4rem] font-semibold leading-[1.15] text-navy sm:text-5xl lg:text-[3.6rem]">
                {sa.hero.title1[lang]}
                <span className="text-gold-grad block">{sa.hero.title2[lang]}</span>
              </h1>
            </Reveal>
            <Reveal delay={0.2}>
              <p className="mx-auto mt-5 max-w-xl text-[0.98rem] leading-loose text-mist lg:mx-0 lg:text-lg">{sa.hero.text[lang]}</p>
            </Reveal>
            <Reveal delay={0.3}>
              <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                <a href="/store" className="btn-gold flex w-full items-center justify-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold sm:w-auto">
                  <SaIcon name="bag" className="h-5 w-5" />
                  {sa.hero.shop[lang]}
                </a>
                <a href={`/${lang}#business`} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-white/70 px-7 py-4 text-base font-semibold text-navy backdrop-blur transition hover:border-gold hover:bg-white sm:w-auto">
                  <SaIcon name="doc" className="h-5 w-5 text-gold-deep" />
                  {sa.hero.quote[lang]}
                </a>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.2} className="relative">
            <div className="relative mx-auto aspect-[5/4] w-full max-w-[620px]">
              <RiyadhLine className="absolute inset-x-0 top-0 h-[78%] w-full opacity-90" />
              <div className="absolute inset-x-[-4%] bottom-[2%] h-[52%]">
                <ProductBanner />
              </div>
            </div>
          </Reveal>
        </div>

        {/* stats */}
        <div className={`${wrap} relative mt-6 lg:mt-2`}>
          <Reveal delay={0.35}>
            <div className="glass grid grid-cols-2 overflow-hidden rounded-3xl md:grid-cols-4">
              {sa.stats.map((st, i) => (
                <div key={i} className={`px-4 py-5 text-center md:py-6 ${i % 2 === 0 ? "border-e border-white/80" : ""} ${i < 2 ? "border-b border-white/80 md:border-b-0" : ""} md:border-e md:last:border-e-0`}>
                  <p className="font-display text-gold-grad text-3xl font-bold md:text-[2.2rem]" dir="ltr">
                    {st.v}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-mist md:text-sm">{st.t[lang]}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── PRODUCTS ───────── */}
      <section id="products" className="relative scroll-mt-20 py-12 md:py-24">
        <div className={wrap}>
          <Head kicker={sa.products.kicker} title={sa.products.title} lang={lang} />
          <div className="mt-8 grid grid-cols-2 gap-3 md:mt-10 md:gap-4 lg:grid-cols-3 lg:gap-5">
            {sa.products.items.map((p, i) => (
              <Reveal key={p.icon} delay={(i % 3) * 0.08}>
                <a href="/store" className="glass group relative flex h-full flex-col overflow-hidden rounded-[22px] p-4 transition duration-500 hover:-translate-y-1.5 md:rounded-[26px] md:p-7">
                  <span className="orbit-border orbit-hover" />
                  <span className="absolute -end-10 -top-10 h-36 w-36 rounded-full bg-[radial-gradient(circle,rgba(201,169,110,.16),transparent_70%)] transition duration-700 group-hover:scale-150" />
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-gold/30 md:h-16 md:w-16 md:rounded-2xl bg-gradient-to-br from-white to-gold-pale/60 text-gold-deep shadow-[0_10px_24px_-14px_rgba(125,98,56,.6)]">
                    <SaIcon name={p.icon} className="h-7 w-7 md:h-9 md:w-9" stroke={1.6} />
                  </span>
                  <h3 className="font-heading relative mt-3 text-base font-semibold leading-snug text-navy md:mt-5 md:text-[1.35rem]">{p.t[lang]}</h3>
                  <p className="relative mt-1.5 flex-1 text-xs leading-relaxed text-mist md:mt-2 md:text-sm">{p.d[lang]}</p>
                  <span className="relative mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-deep md:mt-5 md:text-sm">
                    {sa.products.shop[lang]}
                    <SaIcon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" />
                  </span>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── ABOUT ───────── */}
      <section id="about" className="relative scroll-mt-20 py-12 md:py-24">
        <div className={`${wrap} grid items-center gap-10 lg:grid-cols-2 lg:gap-16`}>
          <div>
            <Head kicker={sa.about.kicker} title={sa.about.title} lang={lang} center={false} />
            <Reveal delay={0.1}>
              <Pulse className="mt-5 h-8 w-40" id="pulse-about" />
              <p className="mt-4 text-[1.02rem] leading-loose text-navy-soft">{sa.about.text[lang]}</p>
            </Reveal>
            <Reveal delay={0.2}>
              <div className="panel-gold mt-6 flex items-start gap-4 rounded-2xl p-5">
                <span className="font-display shrink-0 text-3xl font-bold leading-none text-gold-deep" dir="ltr">2030</span>
                <p className="text-sm leading-relaxed text-[#5b4a2e]">{sa.about.vision2030[lang]}</p>
              </div>
            </Reveal>
          </div>
          <div className="grid gap-4">
            {sa.about.cards.map((c, i) => (
              <Reveal key={i} delay={0.1 + i * 0.1}>
                <div className="glass relative flex items-start gap-5 rounded-3xl p-6">
                  <span className="font-display text-gold-grad shrink-0 text-4xl font-bold leading-none" dir="ltr">
                    0{i + 1}
                  </span>
                  <div>
                    <h3 className="font-heading text-xl font-semibold text-navy">{c.t[lang]}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-mist">{c.d[lang]}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── WHY ───────── */}
      <section className="relative py-12 md:py-24">
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[70%] -translate-y-1/2 bg-[linear-gradient(180deg,transparent,rgba(225,235,237,.7),transparent)]" />
        <div className={`${wrap} relative`}>
          <Head kicker={sa.why.kicker} title={sa.why.title} lang={lang} />
          <div className="mt-8 grid grid-cols-2 gap-3 md:mt-10 md:gap-4 lg:grid-cols-4">
            {sa.why.items.map((w, i) => (
              <Reveal key={w.icon} delay={i * 0.08}>
                <div className="group h-full rounded-[22px] border border-white bg-white/60 p-4 text-center md:rounded-[26px] md:p-6 shadow-[0_20px_40px_-30px_rgba(28,42,63,.35)] backdrop-blur transition duration-500 hover:bg-white">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#e9f6fa] to-white text-[#3d86ad] ring-1 ring-[#bfe1ee] transition duration-500 group-hover:scale-110">
                    <SaIcon name={w.icon} className="h-7 w-7" stroke={1.8} />
                  </span>
                  <h3 className="font-heading mt-3 text-base font-semibold leading-snug text-navy md:mt-4 md:text-lg">{w.t[lang]}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-mist md:mt-2 md:text-sm">{w.d[lang]}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── COLD CHAIN ───────── */}
      <section className="relative py-10 md:py-16">
        <div className={wrap}>
          <Reveal>
            <div className="glass relative overflow-hidden rounded-[32px] px-5 pb-6 pt-8 md:px-10 md:pt-10">
              <div className="text-center">
                <p className="text-[0.72rem] font-semibold uppercase tracking-[0.32em] text-[#3d86ad] rtl:text-xs rtl:tracking-normal">{sa.cold.kicker[lang]}</p>
                <h2 className="font-heading mt-2 text-2xl font-semibold text-navy md:text-[2.1rem]">{sa.cold.title[lang]}</h2>
                <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-mist md:text-base">{sa.cold.text[lang]}</p>
              </div>
              <div className="mx-auto mt-2 h-[150px] max-w-5xl sm:h-[200px] md:h-[240px]">
                <ColdChainBanner />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── BUSINESS ───────── */}
      <section id="business" className="relative scroll-mt-20 py-12 md:py-24">
        <div className={`${wrap} grid items-start gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14`}>
          <div>
            <Head kicker={sa.business.kicker} title={sa.business.title} lang={lang} center={false} />
            <Reveal delay={0.1}>
              <p className="mt-4 text-[1.02rem] leading-loose text-navy-soft">{sa.business.text[lang]}</p>
              <ul className="mt-6 space-y-3">
                {sa.business.points.map((pt, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm text-navy">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold-deep">
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 6.2l2.3 2.3 4.7-5" />
                      </svg>
                    </span>
                    {pt[lang]}
                  </li>
                ))}
              </ul>
              <a
                href={`mailto:${email}?subject=${encodeURIComponent(lang === "ar" ? "طلب عرض سعر — ميدياتركس السعودية" : "Quotation request — Mediatrix Saudi Arabia")}`}
                className="btn-gold mt-8 inline-flex items-center gap-2.5 rounded-2xl px-7 py-4 text-base font-bold"
              >
                <SaIcon name="doc" className="h-5 w-5" />
                {sa.business.cta[lang]}
              </a>
            </Reveal>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {sa.business.sectors.map((sc, i) => (
              <Reveal key={i} delay={0.1 + i * 0.08}>
                <div className={`relative flex aspect-[4/3.4] flex-col justify-end overflow-hidden rounded-[26px] p-5 ${i === 0 || i === 3 ? "panel-gold" : "glass"}`}>
                  <span className="absolute start-5 top-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-gold/30 bg-white/80 text-gold-deep shadow-[0_10px_24px_-14px_rgba(125,98,56,.6)]">
                    <SaIcon name={sc.icon} className="h-8 w-8" stroke={1.6} />
                  </span>
                  <h3 className="font-heading text-lg font-semibold leading-snug text-navy md:text-xl">{sc.t[lang]}</h3>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── QUALITY ───────── */}
      <section id="quality" className="relative scroll-mt-20 py-12 md:py-24">
        <div className={wrap}>
          <Head kicker={sa.quality.kicker} title={sa.quality.title} lang={lang} />
          <div className="relative mt-12">
            <div className="absolute inset-x-[12%] top-7 hidden h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent md:block" />
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-4">
              {sa.quality.steps.map((st, i) => (
                <Reveal key={i} delay={i * 0.12}>
                  <div className="relative text-center">
                    <span className="relative z-10 mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 bg-white font-display text-xl font-bold text-gold-deep shadow-[0_10px_24px_-12px_rgba(125,98,56,.55)]" dir="ltr">
                      {i + 1}
                    </span>
                    <h3 className="font-heading mt-3 text-base font-semibold text-navy md:mt-4 md:text-lg">{st.t[lang]}</h3>
                    <p className="mx-auto mt-1.5 max-w-[16rem] text-xs text-mist md:text-sm">{st.d[lang]}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ───────── CONTACT ───────── */}
      <section id="contact" className="relative scroll-mt-20 pb-28 pt-10 md:pb-24 md:pt-16">
        <div className={wrap}>
          <Reveal>
            <div className="panel-gold relative overflow-hidden rounded-[34px] px-6 py-12 text-center md:px-12 md:py-16">
              <Sparkles count={12} bubbles={0} seed={21} />
              <RiyadhLine className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-32 w-full max-w-3xl opacity-40" />
              <p className="relative text-[0.72rem] font-semibold uppercase tracking-[0.32em] text-gold-deep rtl:text-xs rtl:tracking-normal">{sa.contact.kicker[lang]}</p>
              <h2 className="font-heading relative mt-3 text-3xl font-semibold text-navy md:text-[2.6rem]">{sa.contact.title[lang]}</h2>
              <p className="relative mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5b4a2e] md:text-base">{sa.contact.text[lang]}</p>
              <div className="relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <a href="/store" className="btn-gold flex w-full items-center justify-center gap-2.5 rounded-2xl px-8 py-4 text-base font-bold sm:w-auto">
                  <SaIcon name="bag" className="h-5 w-5" />
                  {sa.hero.shop[lang]}
                </a>
                <a href={`mailto:${email}`} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gold/50 bg-white/80 px-7 py-4 text-sm font-semibold text-navy transition hover:bg-white sm:w-auto" dir="ltr">
                  <SaIcon name="mail" className="h-5 w-5 text-gold-deep" />
                  {email}
                </a>
              </div>
              <p className="relative mt-6 inline-flex items-center gap-2 text-xs text-[#7d6238]">
                <SaIcon name="clock" className="h-4 w-4" />
                {sa.contact.hours[lang]}
              </p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
