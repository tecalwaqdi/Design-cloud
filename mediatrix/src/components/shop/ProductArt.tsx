import { Icon } from "../site/Icons";
import { toneFor } from "@/lib/shop/palette";

type Size = "sm" | "md" | "lg";

/**
 * Drawn product picture until real photos are uploaded: the category colour,
 * a soft dotted field, a large faded watermark and the icon on a glass disc.
 */
export function ProductArt({ icon, seed = "", cat, className = "", size = "md" }: { icon: string; seed?: string; cat?: string; className?: string; size?: Size }) {
  const t = toneFor(cat || seed);
  if (size === "sm") {
    return (
      <div className={`relative flex items-center justify-center overflow-hidden ${className}`} style={{ background: `linear-gradient(140deg, ${t.a}, ${t.b})`, color: t.ink }}>
        <Icon name={icon} className="h-1/2 w-1/2" />
      </div>
    );
  }
  const lg = size === "lg";
  const id = `pd-${t.key}-${lg ? "l" : "m"}`;
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`} style={{ background: `radial-gradient(130% 100% at 25% 10%, #ffffff 0%, ${t.a} 42%, ${t.b} 100%)` }}>
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.1" fill={t.ink} opacity=".18" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {/* faded watermark */}
      <span className="pointer-events-none absolute -bottom-[14%] -end-[12%] rotate-[-14deg] opacity-[.09]" style={{ color: t.ink }}>
        <Icon name={icon} className={lg ? "h-80 w-80" : "h-40 w-40 md:h-44 md:w-44"} />
      </span>
      <span className="pointer-events-none absolute start-[12%] top-[14%] h-2 w-2 rounded-full opacity-60" style={{ background: t.ring }} />
      <span className="pointer-events-none absolute bottom-[18%] start-[20%] h-3 w-3 rounded-full opacity-40" style={{ background: t.ring }} />
      {/* glass disc */}
      <span
        className={`art-disc relative flex items-center justify-center rounded-full ${lg ? "h-56 w-56 md:h-72 md:w-72" : "h-[58%] w-[58%]"}`}
        style={{
          background: `radial-gradient(circle at 35% 28%, #ffffff 0%, rgba(255,255,255,.85) 55%, ${t.soft} 100%)`,
          boxShadow: `0 18px 40px -18px ${t.ink}66, inset 0 0 0 1px #fff, 0 0 0 8px ${t.ring}33`,
          color: t.ink,
        }}
      >
        <Icon name={icon} className="h-[52%] w-[52%]" />
      </span>
    </div>
  );
}

export function ProductImage({ images, icon, seed, cat, alt, className = "", size = "md", index = 0 }: { images: string[]; icon: string; seed: string; cat?: string; alt: string; className?: string; size?: Size; index?: number }) {
  const src = images[index];
  if (!src) return <ProductArt icon={icon} seed={seed} cat={cat} className={className} size={size} />;
  const t = toneFor(cat || seed);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`object-contain ${className}`} style={{ background: `radial-gradient(120% 90% at 30% 15%, #fff, ${t.a})` }} />;
}
