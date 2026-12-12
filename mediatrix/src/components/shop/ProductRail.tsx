"use client";
import { ProductCard } from "./ProductCard";
import { Rail } from "./Rail";
import { useShop } from "./ShopProvider";

export function ProductRail({ ids, narrow = false }: { ids: string[]; narrow?: boolean }) {
  const { byId } = useShop();
  return (
    <Rail>
      {ids.map((id, i) => {
        const p = byId.get(id);
        return p ? (
          <div key={id} className={`w-[46%] shrink-0 sm:w-[31%] ${narrow ? "md:w-[36%] lg:w-[24%]" : "md:w-[23%] lg:w-[18.8%]"}`}>
            <ProductCard p={p} i={i} />
          </div>
        ) : null;
      })}
    </Rail>
  );
}

export function ProductGrid({ ids, className = "grid-cols-2 md:grid-cols-4 lg:grid-cols-5", bare = false }: { ids: string[]; className?: string; bare?: boolean }) {
  const { byId } = useShop();
  if (bare)
    return (
      <>
        {ids.map((id, i) => {
          const p = byId.get(id);
          return p ? <ProductCard key={id} p={p} i={i} /> : null;
        })}
      </>
    );
  return (
    <div className={`grid gap-3 md:gap-4 ${className}`}>
      {ids.map((id, i) => {
        const p = byId.get(id);
        return p ? <ProductCard key={id} p={p} i={i} /> : null;
      })}
    </div>
  );
}
