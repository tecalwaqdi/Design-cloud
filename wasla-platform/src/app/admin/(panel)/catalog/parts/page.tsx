import Link from "next/link";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { Plus, Sparkles } from "lucide-react";
import { db } from "@/server/db";
import { requireAdmin } from "@/server/auth";
import { Card, EmptyState } from "@/components/ui/card";
import { PageTitle } from "@/components/ui/stat";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { PartArt } from "@/components/illustrations/part-art";
import { FilterBar, Pager, pageOf } from "@/components/admin/list-tools";

export const metadata: Metadata = { title: "القطع — الإدارة" };
const SIZE = 36;

export default async function AdminParts({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; state?: string; page?: string }> }) {
  await requireAdmin("catalog");
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const where: Prisma.PartWhereInput = {};
  if (sp.category) where.categoryId = sp.category;
  if (sp.state === "active") where.active = true;
  if (sp.state === "inactive") where.active = false;
  if (sp.state === "popular") where.popular = true;
  if (sp.q) {
    const q = sp.q.trim();
    where.OR = [{ name: { contains: q, mode: "insensitive" } }, { nameEn: { contains: q, mode: "insensitive" } }, { synonyms: { has: q } }];
  }
  const [total, parts, categories] = await Promise.all([
    db.part.count({ where }),
    db.part.findMany({ where, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }, { name: "asc" }], skip: (page - 1) * SIZE, take: SIZE, include: { category: true, _count: { select: { items: true } } } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="القطع" subtitle={`${total} قطعة`} action={<ButtonLink href="/admin/catalog/parts/new" variant="dark"><Plus className="size-4.5" /> قطعة جديدة</ButtonLink>} />
      <FilterBar
        q={sp.q}
        placeholder="اسم القطعة أو مرادف"
        selects={[
          { name: "category", value: sp.category, all: "كل الأقسام", options: categories.map((c) => ({ value: c.id, label: c.name })) },
          { name: "state", value: sp.state, all: "كل القطع", options: [{ value: "active", label: "مفعّلة" }, { value: "inactive", label: "موقوفة" }, { value: "popular", label: "الأكثر طلبًا" }] },
        ]}
      />
      {parts.length === 0 ? <Card><EmptyState title="لا توجد نتائج" /></Card> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {parts.map((p) => (
            <Link key={p.id} href={`/admin/catalog/parts/${p.id}`} className={`group rounded-2xl border bg-white p-3 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift ${p.active ? "border-navy-100" : "border-dashed border-navy-200 opacity-60"}`}>
              <div className="relative grid aspect-square place-items-center rounded-xl bg-surface">
                <PartArt name={p.illustration} imageUrl={p.imageUrl} className="size-3/4 transition group-hover:scale-105" />
                {p.popular && <Sparkles className="absolute left-2 top-2 size-4 text-gold-500" />}
              </div>
              <p className="mt-2 truncate text-sm font-bold">{p.name}</p>
              <p className="truncate text-xs text-navy-400" dir="ltr">{p.nameEn}</p>
              <div className="mt-2 flex items-center justify-between">
                <Badge tone="gray" className="text-[10px]">{p.category.name}</Badge>
                <span className="text-[11px] text-navy-400">{p._count.items} طلب</span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <Card className="mt-4"><Pager page={page} total={total} size={SIZE} params={{ q: sp.q, category: sp.category, state: sp.state }} /></Card>
    </>
  );
}
