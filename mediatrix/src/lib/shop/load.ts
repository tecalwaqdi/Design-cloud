import "server-only";
import { cache } from "react";
import { getCategories, getProducts, getSettings } from "./data";
import { priceIn } from "./money";
import { getContent } from "../store";
import type { Lang } from "../types";

export const loadShop = cache(async (lang: Lang, countryId: string) => {
  const [s, c, all, categories] = await Promise.all([getSettings(), getContent(), getProducts(), getCategories()]);
  const country = s.countries.find((x) => x.id === countryId && x.enabled);
  if (!s.enabled || !country) return null;
  const products = all.filter((p) => priceIn(p, country.id));
  return { s, c, country, products, categories, base: `/${lang}/shop/${country.id}` };
});
