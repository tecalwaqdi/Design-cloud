"use client";
import { useRef, useState, useEffect } from "react";
import { I } from "./Icons";

/** Horizontal rail: swipe on touch, drag with the mouse, arrow buttons on desktop. */
export function Rail({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const s = el.current;
    if (!s) return;
    const max = s.scrollWidth - s.clientWidth;
    const pos = Math.abs(s.scrollLeft);
    setEdges({ start: pos < 4, end: pos > max - 4 });
  };
  useEffect(update, []);

  const by = (d: number) => {
    const s = el.current;
    if (!s) return;
    const rtl = getComputedStyle(s).direction === "rtl";
    s.scrollBy({ left: d * s.clientWidth * 0.8 * (rtl ? -1 : 1), behavior: "smooth" });
  };

  return (
    <div className={`group/rail relative ${className}`}>
      <div
        ref={el}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") return;
          drag.current = { x: e.clientX, left: el.current!.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) d.moved = true;
          el.current!.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null))}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        className="carousel flex snap-x snap-mandatory gap-3 overflow-x-auto pb-3 md:gap-4 [&>*]:snap-start"
      >
        {children}
      </div>
      <button type="button" onClick={() => by(-1)} disabled={edges.start} aria-label="previous" className="rail-btn start-0 -translate-x-1/2 rtl:translate-x-1/2">
        <I n="chev" className="h-5 w-5 rotate-180 rtl:rotate-0" />
      </button>
      <button type="button" onClick={() => by(1)} disabled={edges.end} aria-label="next" className="rail-btn end-0 translate-x-1/2 rtl:-translate-x-1/2">
        <I n="chev" className="h-5 w-5 rtl:rotate-180" />
      </button>
    </div>
  );
}
