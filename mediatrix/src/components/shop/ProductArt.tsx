import { Icon } from "../site/Icons";

const TONES = [
  ["#fffaf0", "#f3e6c8", "#a8875a"],
  ["#f4fafc", "#dcecf1", "#4a7a96"],
  ["#fbf7ef", "#efe2c4", "#8f6f3e"],
  ["#f2f8f8", "#d8e9ec", "#3f7d91"],
];

/** Drawn product picture (gold line icon on a soft tile) until real photos are uploaded. */
export function ProductArt({ icon, seed = "", className = "", big = false }: { icon: string; seed?: string; className?: string; big?: boolean }) {
  const h = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  const [a, b, ink] = TONES[h % TONES.length];
  return (
    <div className={`relative flex items-center justify-center overflow-hidden ${className}`} style={{ background: `radial-gradient(120% 90% at 30% 15%, #ffffff 0%, ${a} 45%, ${b} 100%)` }}>
      <svg className="absolute inset-0 h-full w-full opacity-[.35]" aria-hidden="true">
        <defs>
          <pattern id={`dots-${h}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill={ink} opacity=".35" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#dots-${h})`} />
      </svg>
      <span className="absolute -bottom-1/3 left-1/2 h-2/3 w-2/3 -translate-x-1/2 rounded-full bg-white/70 blur-2xl" />
      <span className="relative" style={{ color: ink }}>
        <Icon name={icon} className={big ? "h-40 w-40 md:h-56 md:w-56" : "h-20 w-20 md:h-24 md:w-24"} />
      </span>
    </div>
  );
}

export function ProductImage({ images, icon, seed, alt, className = "", big = false, index = 0 }: { images: string[]; icon: string; seed: string; alt: string; className?: string; big?: boolean; index?: number }) {
  const src = images[index];
  if (!src) return <ProductArt icon={icon} seed={seed} className={className} big={big} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={`object-contain ${className}`} style={{ background: "radial-gradient(120% 90% at 30% 15%, #fff, #f2f7f8)" }} />;
}
