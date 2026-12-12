"use client";
import Link from "next/link";
import { motion } from "motion/react";
import { Icon } from "../site/Icons";
import { Rail } from "./Rail";
import { useShop } from "./ShopProvider";
import { tr } from "@/lib/i18n";
import { toneFor } from "@/lib/shop/palette";

export function CategoryRail() {
  const { categories, base, lang, products } = useShop();
  return (
    <Rail>
      {categories.map((c, i) => {
        const n = products.filter((p) => p.categoryId === c.id).length;
        const t = toneFor(c.id);
        return (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="w-[24%] shrink-0 sm:w-[17%] md:w-[13%] lg:w-[10.5%]"
          >
            <Link href={`${base}/products?cat=${c.slug}`} className="group flex flex-col items-center gap-2.5 text-center" draggable={false}>
              <span
                className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[22px] ring-1 ring-white transition duration-500 group-hover:-translate-y-1.5"
                style={{ background: `radial-gradient(120% 100% at 30% 15%, #fff 0%, ${t.a} 45%, ${t.b} 100%)`, boxShadow: `0 16px 32px -22px ${t.ink}aa`, color: t.ink }}
              >
                {c.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.imageUrl} alt="" className="h-full w-full object-cover" draggable={false} />
                ) : (
                  <>
                    <span className="absolute -bottom-4 -end-4 opacity-[.12] transition duration-700 group-hover:rotate-12">
                      <Icon name={c.icon} className="h-20 w-20" />
                    </span>
                    <span className="relative flex h-[62%] w-[62%] items-center justify-center rounded-full bg-white/85 shadow-[inset_0_0_0_1px_#fff] transition duration-500 group-hover:scale-110 group-hover:rotate-[-6deg]" style={{ boxShadow: `0 0 0 6px ${t.ring}40` }}>
                      <Icon name={c.icon} className="h-1/2 w-1/2" />
                    </span>
                  </>
                )}
                <span className="shine" />
              </span>
              <span className="text-[0.75rem] font-bold leading-tight md:text-[0.82rem] text-navy transition group-hover:text-gold-deep">{tr(c.name, lang)}</span>
              <span className="-mt-1.5 rounded-full px-2 text-[0.65rem] font-bold" style={{ background: t.soft, color: t.ink }}>{n}</span>
            </Link>
          </motion.div>
        );
      })}
    </Rail>
  );
}
