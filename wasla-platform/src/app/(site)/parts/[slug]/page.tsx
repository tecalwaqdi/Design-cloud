import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { BadgeCheck, Clock, Info, ShieldCheck, Tag } from "lucide-react";
import { db } from "@/server/db";
import { PartArt } from "@/components/illustrations/part-art";
import { PartCard } from "@/components/site/part-card";
import { AddToRequest } from "@/components/site/add-to-request";
import { VehicleChip } from "@/components/site/vehicle-chip";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const part = await db.part.findUnique({ where: { slug }, select: { name: true, nameEn: true } });
  return { title: part ? `${part.name} (${part.nameEn})` : "قطعة غير موجودة" };
}

export default async function PartPage({ params }: { params: Params }) {
  const { slug } = await params;
  const part = await db.part.findFirst({ where: { slug: decodeURIComponent(slug), active: true }, include: { category: true } });
  if (!part) notFound();
  const related = await db.part.findMany({
    where: { categoryId: part.categoryId, active: true, id: { not: part.id } },
    include: { category: { select: { name: true, slug: true } } },
    take: 4,
    orderBy: [{ popular: "desc" }, { sortOrder: "asc" }],
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <nav className="mb-6 text-sm text-navy-400">
        <Link href="/" className="hover:text-navy-900">الرئيسية</Link> / <Link href="/parts" className="hover:text-navy-900">قطع الغيار</Link> /{" "}
        <Link href={`/parts?category=${part.category.slug}`} className="hover:text-navy-900">{part.category.name}</Link> / <span className="text-navy-900">{part.name}</span>
      </nav>
      <div className="grid gap-10 lg:grid-cols-2">
        <div className="relative overflow-hidden rounded-[2rem] border border-navy-100 bg-gradient-to-br from-white via-navy-50 to-gold-50 shadow-soft">
          <div className="bg-grid-dark absolute inset-0" />
          <div className="absolute inset-0 m-auto size-[70%] rounded-full border border-dashed border-navy-200 animate-spin-slow" />
          <div className="absolute inset-0 m-auto size-[50%] rounded-full bg-gold-200/40 blur-3xl" />
          <PartArt name={part.illustration} imageUrl={part.imageUrl} alt={part.name} float className="relative mx-auto aspect-square w-[82%]" />
          <span className="absolute right-5 top-5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-navy-700 shadow-soft backdrop-blur">رسم توضيحي</span>
        </div>
        <div className="flex flex-col">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-gold-50 px-3 py-1 text-sm font-bold text-gold-700">
            <PartArt name={part.category.illustration} className="size-5" /> {part.category.name}
          </span>
          <h1 className="mt-4 text-4xl font-extrabold text-navy-950">{part.name}</h1>
          <p className="mt-1 text-lg text-navy-400" dir="ltr">{part.nameEn}</p>
          {part.position && <span className="mt-3 w-fit rounded-lg bg-navy-900 px-3 py-1 text-sm font-bold text-white">الموضع: {part.position}</span>}

          {part.synonyms.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-navy-800"><Tag className="size-4" /> مسميات أخرى</p>
              <div className="flex flex-wrap gap-2">
                {part.synonyms.map((s) => (
                  <span key={s} className="rounded-full bg-white px-3 py-1.5 text-sm text-navy-700 ring-1 ring-navy-100">{s}</span>
                ))}
              </div>
            </div>
          )}
          {part.description && <p className="mt-6 leading-8 text-navy-600">{part.description}</p>}

          <div className="mt-7 rounded-3xl border border-navy-100 bg-white p-5 shadow-soft">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-navy-800">لسيارة</span>
              <VehicleChip />
            </div>
            <AddToRequest part={{ id: part.id, slug: part.slug, name: part.name, illustration: part.illustration, imageUrl: part.imageUrl }} />
            <p className="mt-3 flex items-start gap-2 text-xs leading-6 text-navy-400">
              <Info className="mt-0.5 size-4 shrink-0" /> السعر يحدده المورد في عرضه حسب سيارتك ونوع القطعة (أصلي / تجاري / مستعمل).
            </p>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 text-center text-xs font-semibold text-navy-600">
            {[
              { i: BadgeCheck, t: "موردون معتمدون" },
              { i: Clock, t: "عروض خلال دقائق" },
              { i: ShieldCheck, t: "ضمان حسب العرض" },
            ].map((f) => (
              <div key={f.t} className="flex flex-col items-center gap-2 rounded-2xl bg-white p-3 ring-1 ring-navy-100">
                <f.i className="size-5 text-gold-600" /> {f.t}
              </div>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-6 text-2xl font-extrabold text-navy-950">من نفس التصنيف</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((p) => (
              <PartCard key={p.id} part={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
