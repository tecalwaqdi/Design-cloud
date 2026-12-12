import Link from "next/link";
import { ArrowLeft, BadgeCheck, CreditCard, MessageCircle, MousePointerClick, PackageSearch, Repeat2, Store, Truck, Wrench } from "lucide-react";
import { db } from "@/server/db";
import { getMakeOptions } from "@/server/catalog";
import { Hero } from "@/components/site/hero";
import { PartArt } from "@/components/illustrations/part-art";
import { PartCard } from "@/components/site/part-card";
import { Reveal } from "@/components/site/reveal";
import { CountUp } from "@/components/site/count-up";
import { ThreeShowcase } from "@/components/site/three-showcase";
import { Tilt } from "@/components/site/tilt";
import { ButtonLink } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [banners, categories, popular, makes, stats] = await Promise.all([
    db.banner.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { parts: { where: { active: true } } } } } }),
    db.part.findMany({ where: { active: true, popular: true }, orderBy: { sortOrder: "asc" }, take: 8, include: { category: { select: { name: true, slug: true } } } }),
    getMakeOptions(),
    Promise.all([
      db.supplier.count({ where: { status: "ACTIVE" } }),
      db.city.count({ where: { active: true } }),
      db.part.count({ where: { active: true } }),
      db.offer.count(),
    ]),
  ]);
  const [suppliers, cities, partsCount, offers] = stats;

  return (
    <>
      <Hero banners={banners} makes={makes} />

      {/* شريط الأرقام */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 md:px-6">
        <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-lift md:grid-cols-4">
          {[
            { n: suppliers, label: "مورد معتمد", icon: Store },
            { n: cities, label: "مدينة مفعّلة", icon: BadgeCheck },
            { n: partsCount, label: "صنف في الدليل", icon: PackageSearch },
            { n: offers, label: "عرض سعر مقدّم", icon: Repeat2 },
          ].map((s, i) => (
            <div key={s.label} className={`flex items-center gap-4 p-5 md:p-6 ${i % 2 === 0 ? "border-l" : ""} ${i < 2 ? "border-b md:border-b-0" : ""} border-navy-100 md:border-l md:last:border-l-0`}>
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gold-50 text-gold-600">
                <s.icon className="size-6" />
              </span>
              <span>
                <span className="block text-2xl font-extrabold text-navy-950 md:text-3xl"><CountUp to={s.n} suffix="+" /></span>
                <span className="text-sm text-navy-400">{s.label}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* التصنيفات */}
      <section className="mx-auto max-w-7xl px-4 pt-20 md:px-6">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <div>
            <span className="text-sm font-bold text-gold-600">تسوق حسب النظام</span>
            <h2 className="mt-2 text-3xl font-extrabold text-navy-950 md:text-4xl">تصنيفات قطع الغيار</h2>
          </div>
          <ButtonLink href="/parts" variant="outline" size="sm">كل القطع <ArrowLeft className="size-4" /></ButtonLink>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.04}>
              <Tilt max={12}>
                <Link href={`/parts?category=${c.slug}`} className="group relative flex flex-col items-center overflow-hidden rounded-3xl border border-navy-100 bg-white p-5 text-center shadow-soft transition hover:border-gold-300 hover:shadow-lift">
                  <span className="absolute inset-x-0 top-0 h-1 origin-right scale-x-0 bg-gradient-to-l from-gold-400 to-gold-600 transition duration-500 group-hover:scale-x-100" />
                  <div className="relative mb-3 grid size-28 place-items-center">
                    <span className="absolute inset-2 rounded-full bg-navy-50 transition duration-500 group-hover:scale-110 group-hover:bg-gold-50" />
                    <PartArt name={c.illustration} className="relative size-24 transition duration-500 group-hover:-translate-y-1.5 group-hover:rotate-[-6deg]" />
                  </div>
                  <h3 className="font-bold text-navy-950">{c.name}</h3>
                  <span className="mt-1 text-xs text-navy-400">{c._count.parts} صنف</span>
                </Link>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {/* كيف تطلب */}
      <section className="mx-auto max-w-7xl px-4 pt-24 md:px-6">
        <Reveal className="mb-10 text-center">
          <span className="text-sm font-bold text-gold-600">4 خطوات فقط</span>
          <h2 className="mt-2 text-3xl font-extrabold text-navy-950 md:text-4xl">من الطلب إلى القطعة</h2>
        </Reveal>
        <div className="relative grid gap-5 md:grid-cols-4">
          <div className="absolute inset-x-[12%] top-11 hidden h-0.5 bg-[repeating-linear-gradient(90deg,var(--color-gold-300)_0_10px,transparent_10px_18px)] md:block" />
          {[
            { icon: MousePointerClick, title: "اختر القطع", text: "من الدليل أو بالبحث" },
            { icon: Wrench, title: "حدد سيارتك", text: "الشركة، الموديل، السنة" },
            { icon: MessageCircle, title: "استقبل العروض", text: "من موردي مدينتك" },
            { icon: CreditCard, title: "افتح العرض وتواصل", text: "ادفع رسوم الفتح فقط" },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1} className="relative flex flex-col items-center text-center">
              <div className="relative grid size-22 place-items-center rounded-3xl bg-navy-900 text-gold-400 shadow-lift">
                <span className="absolute inset-0 animate-pulse-ring rounded-3xl border-2 border-gold-400/40" style={{ animationDelay: `${i * 0.6}s` }} />
                <s.icon className="size-9" />
                <span className="absolute -left-2 -top-2 grid size-7 place-items-center rounded-full bg-gold-500 text-sm font-extrabold text-navy-950">{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-navy-950">{s.title}</h3>
              <p className="mt-1 text-sm text-navy-400">{s.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* الأكثر طلبًا */}
      <section className="mx-auto max-w-7xl px-4 pt-24 md:px-6">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <div>
            <span className="text-sm font-bold text-gold-600">الأكثر طلبًا</span>
            <h2 className="mt-2 text-3xl font-extrabold text-navy-950 md:text-4xl">قطع يطلبها الجميع</h2>
          </div>
          <ButtonLink href="/parts" variant="outline" size="sm">تصفح الدليل <ArrowLeft className="size-4" /></ButtonLink>
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {popular.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.06}>
              <PartCard part={p} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* عرض ثلاثي الأبعاد */}
      <section className="relative mt-24 overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute -right-20 top-0 size-[500px] rounded-full bg-gold-500/15 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-20 md:px-6 lg:grid-cols-2">
          <Reveal>
            <span className="text-sm font-bold text-gold-400">أصلي • تجاري • مستعمل</span>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight md:text-5xl">
              كل عرض واضح <span className="text-shine">بالتفصيل</span>
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2">
              {[
                { icon: PackageSearch, t: "نوع القطعة لكل صنف" },
                { icon: BadgeCheck, t: "الضمان وصلاحية العرض" },
                { icon: Truck, t: "التوصيل وتكلفته ومدته" },
                { icon: CreditCard, t: "السعر الإجمالي شامل الضريبة" },
              ].map((f) => (
                <div key={f.t} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur transition hover:border-gold-400/40 hover:bg-white/10">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gold-500/15 text-gold-400"><f.icon className="size-5.5" /></span>
                  <span className="font-semibold">{f.t}</span>
                </div>
              ))}
            </div>
            <ButtonLink href="/parts" size="lg" className="mt-10">ابدأ طلبك الآن <ArrowLeft className="size-5" /></ButtonLink>
          </Reveal>
          <div className="relative h-[380px] md:h-[460px]">
            <div className="absolute inset-0 m-auto size-[340px] rounded-full border border-white/10" />
            <div className="absolute inset-0 m-auto size-[420px] animate-spin-slow rounded-full border border-dashed border-white/10" />
            <ThreeShowcase className="absolute inset-0 cursor-grab active:cursor-grabbing" />
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 text-xs text-navy-200 backdrop-blur">اسحب لتدوير القطعة 360°</span>
          </div>
        </div>
      </section>

      {/* الشركات */}
      <section className="overflow-hidden border-b border-navy-100 bg-white py-10">
        <div className="relative flex">
          <div className="flex shrink-0 animate-marquee gap-4 pl-4">
            {[...makes, ...makes].map((m, i) => (
              <span key={`${m.id}-${i}`} className="flex h-14 shrink-0 items-center gap-2 rounded-2xl border border-navy-100 bg-surface px-6 text-lg font-bold text-navy-700">
                <span className="size-2 rounded-full bg-gold-500" />
                {m.name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* دعوة */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-gold-500 to-gold-400 p-8 md:p-12">
            <div className="bg-grid-dark absolute inset-0 opacity-50" />
            <div className="absolute -left-10 -top-10 size-64 opacity-90 md:left-10 md:top-1/2 md:size-72 md:-translate-y-1/2">
              <PartArt name="gearbox" float className="size-full" />
            </div>
            <div className="relative max-w-xl">
              <h2 className="text-3xl font-extrabold text-navy-950 md:text-4xl">جهّز قائمة قطعك في دقيقة</h2>
              <p className="mt-3 text-navy-800">أضف القطع، حدد سيارتك ومدينتك، وخل العروض تجيك.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <ButtonLink href="/parts" variant="dark" size="lg">تصفح القطع</ButtonLink>
                <ButtonLink href="/request" variant="outline" size="lg" className="border-navy-900/20 bg-white/60">طلب قطعة غير موجودة</ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
