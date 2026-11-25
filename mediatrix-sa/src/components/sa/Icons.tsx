/* Thin gold line icons for the Saudi site (stroke = currentColor). */
const P: Record<string, React.ReactNode> = {
  syringe: (
    <>
      <path d="M33 7l8 8M37 11l-4 4M30 14l4 4" />
      <path d="M32 16L15 33l-4 1 1-4 17-17z" />
      <path d="M18 24l3 3M22 20l3 3M11 34l-4 4" />
    </>
  ),
  glove: (
    <>
      <path d="M16 41V24l-4-6c-1-2 1-4 3-3l3 4V9c0-1.7 3-1.7 3 0v10M21 18V6.5c0-1.7 3-1.7 3 0V18M24 18V7.5c0-1.7 3-1.7 3 0V19M27 19v-9c0-1.7 3-1.7 3 0v16c0 6-3 9-5 11v4" />
      <path d="M16 41h9" />
    </>
  ),
  spray: (
    <>
      <path d="M17 18h12v22a2 2 0 01-2 2h-8a2 2 0 01-2-2V18z" />
      <path d="M19 18v-5h8v5M21 13V8h7l3 3M34 8h2M34 12h3M34 4l2-1" />
      <path d="M17 27h12" />
      <path d="M23 31v6M20 34h6" />
    </>
  ),
  shield: (
    <>
      <path d="M24 5l15 6v10c0 10-6.5 17-15 21C15.5 38 9 31 9 21V11l15-6z" />
      <path d="M17 23l5 5 9-10" />
    </>
  ),
  meter: (
    <>
      <rect x="11" y="6" width="22" height="34" rx="5" />
      <rect x="15" y="11" width="14" height="10" rx="2" />
      <path d="M17 17h2l1.5-3 2 6 1.5-3h3" />
      <circle cx="22" cy="30" r="3.5" />
      <path d="M33 26h4a3 3 0 013 3v10" />
    </>
  ),
  oxygen: (
    <>
      <path d="M17 15a7 7 0 0114 0v25a2 2 0 01-2 2H19a2 2 0 01-2-2V15z" />
      <path d="M21 8V5h6v3M24 5V2M27 3h5" />
      <path d="M17 22h14" />
      <text x="24" y="35" textAnchor="middle" fontSize="7" fontFamily="serif" fill="currentColor" stroke="none">O₂</text>
    </>
  ),
  badge: (
    <>
      <path d="M24 4l4 3 5-.5 1.5 4.7 4.3 2.4-1 4.9 2.2 4.5-3.6 3.4.1 5-4.8 1.3-2.9 4.1-4.8-1.7L19.2 37l-2.9-4.1-4.8-1.3.1-5L8 23.2l2.2-4.5-1-4.9 4.3-2.4L15 6.5l5 .5 4-3z" />
      <path d="M18 21l4 4 8-8" />
      <path d="M17 36l-3 8 6-2 4 4 0 0M31 36l3 8-6-2-4 4" />
    </>
  ),
  snow: (
    <>
      <path d="M24 4v40M6.7 14l34.6 20M6.7 34l34.6-20" />
      <path d="M19 7l5 4 5-4M19 41l5-4 5 4M8 20l6-1-2-6M40 28l-6 1 2 6M8 28l6 1-2 6M40 20l-6-1 2-6" />
    </>
  ),
  truck: (
    <>
      <path d="M4 12h24v20H4zM28 19h8l6 7v6h-14" />
      <circle cx="12" cy="35" r="3.5" />
      <circle cx="35" cy="35" r="3.5" />
      <path d="M13 18v8M9 22h8" />
    </>
  ),
  building: (
    <>
      <path d="M8 42V12l16-6 16 6v30" />
      <path d="M4 42h40M20 42v-8h8v8" />
      <path d="M21 18v-4h6v4h4v6h-4v4h-6v-4h-4v-6h4z" />
    </>
  ),
  bag: (
    <>
      <path d="M9 15h30l-2 27H11L9 15z" />
      <path d="M17 19v-6a7 7 0 0114 0v6" />
    </>
  ),
  doc: (
    <>
      <path d="M12 4h17l9 9v31H12z" />
      <path d="M29 4v9h9M18 22h14M18 28h14M18 34h9" />
    </>
  ),
  chat: (
    <>
      <path d="M6 10a4 4 0 014-4h28a4 4 0 014 4v18a4 4 0 01-4 4H20l-9 8v-8h-1a4 4 0 01-4-4z" />
      <path d="M15 19h3l2-4 3 8 2-4h8" />
    </>
  ),
  capsule: (
    <>
      <path d="M17.5 30.5l13-13a6.4 6.4 0 019 9l-13 13a6.4 6.4 0 01-9-9z" />
      <path d="M24 24l9 9" />
      <circle cx="13" cy="13" r="6" />
      <path d="M9 17l8-8" />
    </>
  ),
  flask: (
    <>
      <path d="M19 5h10M21 5v12L10 37a3 3 0 002.6 4.5h22.8A3 3 0 0038 37L27 17V5" />
      <path d="M14.5 30h19" />
      <circle cx="21" cy="35" r="1.4" fill="currentColor" />
      <circle cx="27" cy="33" r="1" fill="currentColor" />
    </>
  ),
  steth: (
    <>
      <path d="M12 6v10a8 8 0 0016 0V6M12 6h-2M28 6h2" />
      <path d="M20 24v6a8 8 0 0016 0v-5" />
      <circle cx="36" cy="21" r="4" />
    </>
  ),
  up: <path d="M24 38V10M12 22l12-12 12 12" />,
  mail: (
    <>
      <rect x="5" y="10" width="38" height="28" rx="4" />
      <path d="M6 12l18 14 18-14" />
    </>
  ),
  clock: (
    <>
      <circle cx="24" cy="24" r="18" />
      <path d="M24 13v11l7 5" />
    </>
  ),
  arrow: <path d="M10 24h28M28 14l10 10-10 10" />,
};

export function SaIcon({ name, className = "h-6 w-6", stroke = 2 }: { name: string; className?: string; stroke?: number }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  );
}
