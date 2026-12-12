/**
 * Store colour system. Every category has its own soft accent so the catalogue
 * reads at a glance; all inks are mid-tones (no black, no dark navy).
 */
export type Tone = { key: string; a: string; b: string; ink: string; soft: string; ring: string };

export const TONES: Record<string, Tone> = {
  sky: { key: "sky", a: "#f1f8fc", b: "#cfe6f3", ink: "#2f80ad", soft: "#e6f3fa", ring: "#a9d2ea" },
  mint: { key: "mint", a: "#f0faf6", b: "#cdeee1", ink: "#2b8f73", soft: "#e3f6ee", ring: "#a6dcc6" },
  violet: { key: "violet", a: "#f6f4fd", b: "#ddd5f6", ink: "#7360bd", soft: "#eeeafb", ring: "#c6baf0" },
  rose: { key: "rose", a: "#fdf3f5", b: "#f6d3dc", ink: "#c45a78", soft: "#fbe7ec", ring: "#efb2c3" },
  teal: { key: "teal", a: "#eff9fa", b: "#c9eaee", ink: "#2a8a99", soft: "#e1f4f6", ring: "#9fd6de" },
  coral: { key: "coral", a: "#fff5f0", b: "#f9d9c8", ink: "#c66a43", soft: "#fdebe1", ring: "#f1bb9f" },
  gold: { key: "gold", a: "#fffaf0", b: "#f1e2bf", ink: "#a07c45", soft: "#f8efdc", ring: "#e3cd9d" },
  amber: { key: "amber", a: "#fffaf0", b: "#f8e3b3", ink: "#b5832a", soft: "#fcf0d4", ring: "#efd08b" },
};

const BY_CATEGORY: Record<string, string> = {
  "c-syringes": "sky",
  "c-gloves": "violet",
  "c-disinfect": "mint",
  "c-monitor": "teal",
  "c-oxygen": "sky",
  "c-firstaid": "rose",
  "c-ppe": "coral",
  "c-home": "amber",
};

const ORDER = ["sky", "mint", "violet", "rose", "teal", "coral", "amber", "gold"];

export function toneFor(key = ""): Tone {
  if (BY_CATEGORY[key]) return TONES[BY_CATEGORY[key]];
  const h = [...key].reduce((a, c) => a + c.charCodeAt(0), 0);
  return TONES[ORDER[h % ORDER.length]];
}
