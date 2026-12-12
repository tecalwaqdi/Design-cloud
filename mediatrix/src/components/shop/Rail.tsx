"use client";
import { useRef, useState, useEffect } from "react";
import { I } from "./Icons";

/**
 * Horizontal rail: swipe on touch, drag with the mouse (with momentum),
 * arrow buttons on desktop and a progress bar that follows the scroll.
 */
export function Rail({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean; lastX: number; lastT: number; v: number } | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [prog, setProg] = useState({ p: 0, w: 1 });
  const [grabbing, setGrabbing] = useState(false);

  const update = () => {
    const s = el.current;
    if (!s) return;
    const max = s.scrollWidth - s.clientWidth;
    const pos = Math.abs(s.scrollLeft);
    setEdges({ start: pos < 4, end: pos > max - 4 });
    setProg({ p: max > 0 ? pos / max : 0, w: s.scrollWidth ? s.clientWidth / s.scrollWidth : 1 });
  };
  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const by = (d: number) => {
    const s = el.current;
    if (!s) return;
    const rtl = getComputedStyle(s).direction === "rtl";
    s.scrollBy({ left: d * s.clientWidth * 0.8 * (rtl ? -1 : 1), behavior: "smooth" });
  };

  const release = () => {
    const d = drag.current;
    const s = el.current;
    setGrabbing(false);
    if (!d || !s) return;
    // glide on with the release speed, then let snapping settle
    if (Math.abs(d.v) > 0.2) s.scrollBy({ left: -d.v * 260, behavior: "smooth" });
    setTimeout(() => {
      if (s) s.style.scrollSnapType = "";
    }, 380);
    setTimeout(() => (drag.current = null));
  };

  return (
    <div className={`group/rail relative ${className}`}>
      <div
        ref={el}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          drag.current = { x: e.clientX, left: el.current!.scrollLeft, moved: false, lastX: e.clientX, lastT: performance.now(), v: 0 };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const s = el.current;
          if (!d || !s) return;
          const dx = e.clientX - d.x;
          if (!d.moved && Math.abs(dx) > 5) {
            d.moved = true;
            s.style.scrollSnapType = "none";
            setGrabbing(true);
          }
          if (!d.moved) return;
          const now = performance.now();
          d.v = (e.clientX - d.lastX) / Math.max(1, now - d.lastT);
          d.lastX = e.clientX;
          d.lastT = now;
          s.scrollLeft = d.left - dx;
        }}
        onPointerUp={release}
        onPointerLeave={() => drag.current && release()}
        onClickCapture={(e) => {
          if (drag.current?.moved) {
            e.preventDefault();
            e.stopPropagation();
          }
        }}
        onDragStart={(e) => e.preventDefault()}
        className={`carousel flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4 pt-1 md:gap-5 [&>*]:snap-start ${grabbing ? "cursor-grabbing select-none" : "md:cursor-grab"}`}
      >
        {children}
      </div>
      {prog.w < 0.99 && (
        <div className="mx-auto mt-1 h-1 w-28 overflow-hidden rounded-full bg-ice-200/80" aria-hidden="true">
          <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-deep transition-[margin] duration-150" style={{ width: `${Math.max(18, prog.w * 100)}%`, marginInlineStart: `${prog.p * (100 - Math.max(18, prog.w * 100))}%` }} />
        </div>
      )}
      <button type="button" onClick={() => by(-1)} disabled={edges.start} aria-label="previous" className="rail-btn start-0 -translate-x-1/2 rtl:translate-x-1/2">
        <I n="chev" className="h-5 w-5 rotate-180 rtl:rotate-0" />
      </button>
      <button type="button" onClick={() => by(1)} disabled={edges.end} aria-label="next" className="rail-btn end-0 translate-x-1/2 rtl:-translate-x-1/2">
        <I n="chev" className="h-5 w-5 rtl:rotate-180" />
      </button>
    </div>
  );
}
