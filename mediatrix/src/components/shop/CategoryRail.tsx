"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Icon } from "../site/Icons";
import { Rail } from "./Rail";
import { useShop } from "./ShopProvider";
import { tr } from "@/lib/i18n";

export function CategoryRail() {
  const { categories, base, lang, products } = useShop();
  return (
    <Rail>
      {categories.map((c, i) => {
        const n = products.filter((p) => p.categoryId === c.id).length;
        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="w-[34%] shrink-0 sm:w-[22%] md:w-[15%] lg:w-[11.6%]"
          >
            <Link href={`${base}/products?cat=${c.slug}`} className="group flex flex-col items-center gap-2.5 text-center" draggable={false}>
              <span className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[26px] bg-gradient-to-br from-white via-ice-50 to-gold-pale/70 text-gold-deep ring-1 ring-white shadow-[0_14px_30px_-22px_rgba(125,98,56,.7)] transition duration-500 group-hover:-translate-y-1 group-hover:shadow-[0_22px_40px_-22px_rgba(125,98,56,.8)]">
                {c.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.imageUrl} alt="" className="h-full w-full object-cover" draggable={false} />
                ) : (
                  <span className="transition duration-500 group-hover:rotate-[-6deg] group-hover:scale-110">
                    <Icon name={c.icon} className="h-12 w-12 md:h-14 md:w-14" />
                  </span>
                )}
                <span className="shine" />
              </span>
              <span className="text-[0.8rem] font-bold leading-tight text-navy">{tr(c.name, lang)}</span>
              <span className="-mt-1.5 text-[0.65rem] text-mist">{n}</span>
            </Link>
          </motion.div>
        );
      })}
    </Rail>
  );
}
