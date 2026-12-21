import "server-only";
import { cache } from "react";
import { getCategories, getProducts, getSettings } from "./data";
import { priceIn } from "./money";
import { getContent } from "../store";
import type { Lang } from "../types";

/** Where shoppers of this country are sent instead of our own storefront (empty = our store). */
export function externalStore(c: { externalUrl?: string }): string {
  return /^https?:\/\//i.test(c.externalUrl ?? "") ? (c.externalUrl as string) : "";
}

export const loadShop = cache(async (lang: Lang, countryId: string) => {
  const [s, c, all, categories] = await Promise.all([getSettings(), getContent(), getProducts(), getCategories()]);
  const country = s.countries.find((x) => x.id === countryId && x.enabled);
  if (!s.enabled || !country) return null;
  const products = all.filter((p) => priceIn(p, country.id));
  // only show categories that have something to buy in this country
  const shown = categories.filter((k) => products.some((p) => p.categoryId === k.id));
  return { s, c, country, products, categories: shown, base: `/${lang}/shop/${country.id}` };
});
