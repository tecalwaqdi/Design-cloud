import Link from "next/link";
import { Pulse } from "../art/Logo";
import { I } from "./Icons";

export function ShopTitle({ title, href, more, eyebrow }: { title: string; href?: string; more?: string; eyebrow?: string }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-[0.68rem] font-bold uppercase tracking-[0.3em] text-gold rtl:tracking-normal">{eyebrow}</p>}
        <h2 className="font-heading shop-section-title flex items-center gap-3 text-[1.35rem] font-bold text-navy sm:text-[1.6rem] md:text-[2rem]">
          {title}
          <Pulse animated={false} className="hidden h-4 w-12 opacity-60 sm:block" id={`st-${title.length}`} />
        </h2>
      </div>
      {href && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-gold-deep ring-1 sm:px-4 sm:py-2 sm:text-sm ring-gold/20 transition hover:bg-gold-pale/50">
          {more}
          <I n="arrow" className="h-4 w-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-mist">
      {items.map((x, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <I n="chev" className="h-3 w-3 opacity-60 rtl:rotate-180" />}
          {x.href ? (
            <Link href={x.href} className="hover:text-gold-deep">
              {x.label}
            </Link>
          ) : (
            <span className="font-semibold text-navy-soft">{x.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
