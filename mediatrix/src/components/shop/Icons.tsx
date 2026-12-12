/* Small UI icons for the store (stroke = currentColor). */
const P = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const paths: Record<string, React.ReactNode> = {
  bag: <path {...P} d="M5 8h14l-1.2 12H6.2L5 8Z M9 10V6.5a3 3 0 0 1 6 0V10" />,
  search: <path {...P} d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z M16 16l5 5" />,
  heart: <path {...P} d="M12 20C5 15 3 11 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 11 19 15 12 20Z" />,
  home: <path {...P} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9Z" />,
  grid: <path {...P} d="M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z" />,
  truck: <path {...P} d="M2 6h11v10H2z M13 10h4l4 4v2h-8 M6 19a1.6 1.6 0 1 0 0-.1 M17 19a1.6 1.6 0 1 0 0-.1" />,
  close: <path {...P} d="M6 6l12 12M18 6L6 18" />,
  menu: <path {...P} d="M4 7h16M4 12h16M4 17h10" />,
  chev: <path {...P} d="M9 6l6 6-6 6" />,
  down: <path {...P} d="M6 9l6 6 6-6" />,
  plus: <path {...P} d="M12 5v14M5 12h14" />,
  minus: <path {...P} d="M5 12h14" />,
  trash: <path {...P} d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />,
  check: <path {...P} d="M5 12.5l4.5 4.5L19 7.5" />,
  shield: <path {...P} d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6l8-3Z M8.5 12l2.5 2.5 4.5-5" />,
  snow: <path {...P} d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2 3-2M9 20l3-2 3 2" />,
  chat: <path {...P} d="M4 5h16v11H9l-5 4V5Z M8 10h8M8 13h5" />,
  filter: <path {...P} d="M4 6h16M7 12h10M10 18h4" />,
  globe: <path {...P} d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />,
  tag: <path {...P} d="M3 12V4h8l10 10-8 8L3 12Z M7.5 7.5h.01" />,
  card: <path {...P} d="M3 6h18v12H3z M3 10h18M7 15h4" />,
  cash: <path {...P} d="M3 7h18v10H3z M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z M6 10v4M18 10v4" />,
  bank: <path {...P} d="M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" />,
  print: <path {...P} d="M6 9V3h12v6M6 17H4v-7h16v7h-2M7 14h10v7H7z" />,
  user: <path {...P} d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 21c1-4 4-6 8-6s7 2 8 6" />,
  pin: <path {...P} d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />,
  arrow: <path {...P} d="M5 12h14M13 6l6 6-6 6" />,
};
export function I({ n, className = "h-5 w-5" }: { n: keyof typeof paths | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      {paths[n]}
    </svg>
  );
}
