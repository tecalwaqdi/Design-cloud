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
          <div key={id} className={`w-[64%] shrink-0 sm:w-[40%] ${narrow ? "md:w-[45%] lg:w-[31%]" : "md:w-[30%] lg:w-[23.5%]"}`}>
            <ProductCard p={p} i={i} />
          </div>
        ) : null;
      })}
    </Rail>
  );
}

export function ProductGrid({ ids, className = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" }: { ids: string[]; className?: string }) {
  const { byId } = useShop();
  return (
    <div className={`grid gap-3 md:gap-5 ${className}`}>
      {ids.map((id, i) => {
        const p = byId.get(id);
        return p ? <ProductCard key={id} p={p} i={i} /> : null;
      })}
    </div>
  );
}
