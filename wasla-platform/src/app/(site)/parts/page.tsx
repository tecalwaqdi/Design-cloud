import Link from "next/link";
import type { Metadata } from "next";
import { PackageSearch, Search, SlidersHorizontal } from "lucide-react";
import { db } from "@/server/db";
import { searchParts } from "@/server/catalog";
import { PartCard } from "@/components/site/part-card";
import { PartArt } from "@/components/illustrations/part-art";
import { VehicleChip } from "@/components/site/vehicle-chip";
import { EmptyState } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "دليل قطع الغيار" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

type SP = Promise<{ q?: string; category?: string; position?: string; sort?: string; page?: string }>;

function href(base: Record<string, string | undefined>, patch: Record<string, string | undefined>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...base, ...patch, page: patch.page })) if (v) params.set(k, v);
  const s = params.toString();
  return s ? `/parts?${s}` : "/parts";
}

export default async function PartsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = sp.q?.slice(0, 80);
  const filters = { q, category: sp.category, position: sp.position, sort: sp.sort };
  const [parts, categories] = await Promise.all([
    searchParts(filters),
    db.category.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { parts: { where: { active: true } } } } } }),
  ]);
  const page = Math.max(1, Number(sp.page) || 1);
  const pages = Math.max(1, Math.ceil(parts.length / PAGE_SIZE));
  const visible = parts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCat = categories.find((c) => c.slug === sp.category);
  const base = { q, category: sp.category, position: sp.position, sort: sp.sort };
  const total = categories.reduce((a, c) => a + c._count.parts, 0);

  return (
    <div>
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="bg-grid absolute inset-0" />
        <div className="absolute -left-20 -top-24 size-96 rounded-full bg-gold-500/20 blur-3xl" />
        <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-10 md:px-6">
          <div className="flex-1">
            <nav className="text-xs text-navy-300">
              <Link href="/" className="hover:text-white">الرئيسية</Link> / <span className="text-white">قطع الغيار</span>
              {activeCat && <> / <span className="text-gold-300">{activeCat.name}</span></>}
            </nav>
            <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">{activeCat ? activeCat.name : "دليل قطع الغيار"}</h1>
            <form action="/parts" className="relative mt-6 max-w-xl">
              {sp.category && <input type="hidden" name="category" value={sp.category} />}
              <Search className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-navy-300" />
              <input
                name="q"
                defaultValue={q}
                placeholder="اكتب اسم القطعة بأي مسمى تعرفه..."
                className="h-14 w-full rounded-2xl border border-white/10 bg-white/10 pr-12 pl-28 text-white placeholder:text-navy-300 outline-none backdrop-blur transition focus:border-gold-400 focus:bg-white/15"
              />
              <button className="absolute left-2 top-2 h-10 rounded-xl bg-gold-500 px-5 text-sm font-bold text-navy-950 hover:bg-gold-400">بحث</button>
            </form>
          </div>
          <div className="hidden size-48 shrink-0 md:block">
            <PartArt name={activeCat?.illustration ?? "turbo"} float className="size-full drop-shadow-2xl" />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:px-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-6 lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-2xl border border-navy-100 bg-white p-3 shadow-soft">
            <p className="flex items-center gap-2 px-2 pb-2 pt-1 text-sm font-bold text-navy-900"><SlidersHorizontal className="size-4" /> التصنيفات</p>
            <div className="flex gap-1 overflow-x-auto scrollbar-none lg:flex-col">
              <Link href={href(base, { category: undefined })} className={cn("flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition", !sp.category ? "bg-navy-900 text-white" : "text-navy-700 hover:bg-navy-50")}>
                الكل <span className={cn("text-xs", !sp.category ? "text-navy-200" : "text-navy-400")}>{total}</span>
              </Link>
              {categories.map((c) => (
                <Link key={c.id} href={href(base, { category: c.slug })} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-semibold transition", sp.category === c.slug ? "bg-navy-900 text-white" : "text-navy-700 hover:bg-navy-50")}>
                  <span className={cn("grid size-9 place-items-center rounded-lg", sp.category === c.slug ? "bg-white/10" : "bg-surface")}>
                    <PartArt name={c.illustration} className="size-7" />
                  </span>
                  <span className="flex-1">{c.name}</span>
                  <span className={cn("hidden text-xs lg:inline", sp.category === c.slug ? "text-navy-200" : "text-navy-400")}>{c._count.parts}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="hidden rounded-2xl border border-navy-100 bg-white p-4 shadow-soft lg:block">
            <p className="mb-3 text-sm font-bold text-navy-900">الموضع</p>
            <div className="flex flex-wrap gap-2">
              {[undefined, "أمامي", "خلفي"].map((p) => (
                <Link key={p ?? "all"} href={href(base, { position: p })} className={cn("rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition", sp.position === p ? "bg-gold-500 text-navy-950 ring-gold-500" : "text-navy-600 ring-navy-200 hover:ring-navy-400")}>
                  {p ?? "الكل"}
                </Link>
              ))}
            </div>
          </div>
        </aside>

        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <VehicleChip />
              <p className="text-sm text-navy-500">
                {q ? <>نتائج «<b className="text-navy-900">{q}</b>»: </> : null}
                <b className="text-navy-900">{parts.length}</b> صنف
              </p>
            </div>
            <div className="flex gap-1 rounded-xl bg-white p-1 shadow-soft ring-1 ring-navy-100">
              {[
                { v: undefined, l: "الأنسب" },
                { v: "popular", l: "الأكثر طلبًا" },
                { v: "name", l: "الاسم" },
              ].map((s) => (
                <Link key={s.l} href={href(base, { sort: s.v })} className={cn("rounded-lg px-3 py-1.5 text-sm font-semibold transition", sp.sort === s.v ? "bg-navy-900 text-white" : "text-navy-500 hover:text-navy-900")}>
                  {s.l}
                </Link>
              ))}
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-3xl border border-navy-100 bg-white shadow-soft">
              <EmptyState
                icon={<PackageSearch className="size-8" />}
                title="لم نجد قطعة بهذا الاسم"
                text="جرّب مسمى آخر، أو أضفها كقطعة خاصة في طلبك وسيبحث عنها الموردون."
                action={<ButtonLink href={`/request?custom=${encodeURIComponent(q ?? "")}`}>أضفها لطلبي</ButtonLink>}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((p) => (
                <PartCard key={p.id} part={p} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={href(base, { page: n === 1 ? undefined : String(n) })} className={cn("grid size-10 place-items-center rounded-xl text-sm font-bold", n === page ? "bg-navy-900 text-white" : "bg-white text-navy-600 ring-1 ring-navy-100 hover:ring-navy-300")}>
                  {n}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
