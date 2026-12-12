import { cn } from "@/lib/utils";
import { partArts } from "./parts";

type Props = { name: string; className?: string; float?: boolean; imageUrl?: string | null; alt?: string };

export function PartArt({ name, className, float, imageUrl, alt }: Props) {
  if (imageUrl) {
    return <img src={imageUrl} alt={alt ?? ""} className={cn("object-contain", className)} loading="lazy" />;
  }
  const Art = partArts[name] ?? partArts.gear;
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={alt}>
      <ellipse cx="100" cy="182" rx="66" ry="9" fill="url(#w-floor)" className={float ? "art-shadow" : undefined} />
      <g className={float ? "art-float" : undefined}>
        <Art />
      </g>
    </svg>
  );
}
