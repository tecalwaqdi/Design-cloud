"use client";
import Link from "next/link";
import { Check, Plus } from "lucide-react";
import { PartArt } from "@/components/illustrations/part-art";
import { cn } from "@/lib/utils";
import { useCart } from "./cart";
import { Tilt } from "./tilt";

export type PartCardData = {
  id: string;
  slug: string;
  name: string;
  nameEn: string;
  illustration: string;
  imageUrl: string | null;
  synonyms: string[];
  position: string | null;
  category: { name: string; slug: string };
};

export function PartCard({ part }: { part: PartCardData }) {
  const { add, has, ready } = useCart();
  const inCart = ready && has(part.id);
  return (
    <Tilt className="h-full" max={8}>
      <div className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-navy-100/80 bg-white shadow-soft transition-shadow duration-300 hover:shadow-lift">
        <Link href={`/parts/${part.slug}`} className="relative block aspect-[5/4] overflow-hidden bg-gradient-to-b from-navy-50/70 to-white">
          <div className="bg-grid-dark absolute inset-0 opacity-70" />
          <div className="absolute inset-x-10 bottom-6 top-10 rounded-full bg-gold-200/0 blur-2xl transition duration-500 group-hover:bg-gold-200/50" />
          <PartArt name={part.illustration} imageUrl={part.imageUrl} alt={part.name} className="relative mx-auto h-full w-[78%] transition duration-500 group-hover:-translate-y-1 group-hover:scale-[1.06]" />
          {part.position && <span className="absolute right-3 top-3 rounded-full bg-navy-900/90 px-2.5 py-1 text-[11px] font-bold text-white">{part.position}</span>}
        </Link>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <span className="text-xs font-semibold text-gold-700">{part.category.name}</span>
          <Link href={`/parts/${part.slug}`} className="text-[17px] font-bold leading-snug text-navy-950 hover:text-navy-700">
            {part.name}
          </Link>
          <span className="text-xs text-navy-400" dir="ltr">{part.nameEn}</span>
          {part.synonyms.length > 0 && (
            <p className="line-clamp-1 text-xs text-navy-400">يُعرف أيضًا: {part.synonyms.slice(0, 3).join("، ")}</p>
          )}
          <button
            type="button"
            onClick={() => add({ partId: part.id, slug: part.slug, name: part.name, illustration: part.illustration, imageUrl: part.imageUrl })}
            className={cn(
              "mt-auto flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-bold transition",
              inCart ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-navy-900 text-white hover:bg-navy-800",
            )}
          >
            {inCart ? <Check className="size-4" /> : <Plus className="size-4" />}
            {inCart ? "في طلبك — أضف المزيد" : "أضف إلى الطلب"}
          </button>
        </div>
      </div>
    </Tilt>
  );
}
