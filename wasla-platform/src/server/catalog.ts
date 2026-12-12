import "server-only";
import { cache } from "react";
import { db } from "./db";
import { normalizeArabic, tokens } from "@/lib/arabic";

export const getMakeOptions = cache(async () => {
  const makes = await db.make.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, models: { where: { active: true }, orderBy: { name: "asc" }, select: { id: true, name: true, yearFrom: true, yearTo: true, engines: true } } },
  });
  return makes;
});

export type PartFilters = { q?: string; category?: string; position?: string; sort?: string };

export async function searchParts(f: PartFilters) {
  const parts = await db.part.findMany({
    where: {
      active: true,
      category: { active: true, ...(f.category ? { slug: f.category } : {}) },
      ...(f.position ? { position: f.position } : {}),
    },
    include: { category: { select: { name: true, slug: true } } },
    orderBy: [{ sortOrder: "asc" }],
  });
  const q = f.q?.trim();
  let result = parts.map((p) => ({ p, score: 0 }));
  if (q) {
    const qTokens = tokens(q);
    const qNorm = normalizeArabic(q);
    result = parts
      .map((p) => {
        const name = normalizeArabic(p.name);
        const syn = p.synonyms.map(normalizeArabic);
        const en = p.nameEn.toLowerCase();
        const cat = normalizeArabic(p.category.name);
        let score = 0;
        if (name === qNorm) score += 100;
        if (name.includes(qNorm)) score += 40;
        if (syn.some((s) => s === qNorm)) score += 60;
        if (syn.some((s) => s.includes(qNorm))) score += 25;
        if (en.includes(q.toLowerCase())) score += 25;
        for (const t of qTokens) {
          if (name.includes(t)) score += 12;
          if (syn.some((s) => s.includes(t))) score += 8;
          if (cat.includes(t)) score += 4;
        }
        return { p, score };
      })
      .filter((r) => r.score > 0);
    result.sort((a, b) => b.score - a.score);
  }
  if (f.sort === "name") result.sort((a, b) => a.p.name.localeCompare(b.p.name, "ar"));
  if (f.sort === "popular" || (!f.sort && !q)) result.sort((a, b) => Number(b.p.popular) - Number(a.p.popular) || a.p.sortOrder - b.p.sortOrder);
  return result.map((r) => r.p);
}
