"use client";
import { useState } from "react";

/** مخطط أعمدة لسلسلة واحدة مع تلميح عند المرور */
export function DailyBars({ data, unit }: { data: { label: string; value: number; sub?: string }[]; unit: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = niceMax(max);
  const H = 180;
  const ticks = [0, nice / 2, nice];
  return (
    <div className="relative">
      <div className="flex gap-2">
        <div className="relative w-8 shrink-0 text-[10px] text-navy-400" style={{ height: H }}>
          {ticks.map((t) => (
            <span key={t} className="absolute left-0 -translate-y-1/2" style={{ top: H - (t / nice) * H }}>{t}</span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height: H }}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 border-t border-navy-100" style={{ top: H - (t / nice) * H }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {data.map((d, i) => (
              <div
                key={i}
                className="group relative flex h-full flex-1 items-end"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                tabIndex={0}
                aria-label={`${d.label}: ${d.value} ${unit}`}
              >
                <div
                  className="mx-auto w-full max-w-7 rounded-t-[4px] transition-colors"
                  style={{ height: `${(d.value / nice) * 100}%`, minHeight: d.value ? 2 : 0, background: hover === i ? "var(--color-gold-500)" : "var(--color-navy-700)" }}
                />
                {hover === i && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-navy-950 px-2.5 py-1.5 text-xs text-white shadow-lift">
                    <b>{d.value}</b> {unit}
                    <span className="block text-[10px] text-navy-300">{d.label}{d.sub ? ` • ${d.sub}` : ""}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mr-10 mt-2 flex gap-[2px] text-[10px] text-navy-400">
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-center">{i % 2 === 0 || data.length <= 8 ? d.label.split(" ")[0] : ""}</span>
        ))}
      </div>
    </div>
  );
}

function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/** قمع التحويل: أشرطة أفقية بلون واحد مع النسبة من المرحلة الأولى */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <div className="space-y-3">
      {steps.map((s, i) => {
        const pct = Math.round((s.value / top) * 100);
        return (
          <div key={s.label} title={`${s.label}: ${s.value} (${pct}٪)`}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-semibold text-navy-700">{s.label}</span>
              <span className="text-navy-500"><b className="text-navy-950">{s.value}</b> • {pct}٪</span>
            </div>
            <div className="h-3 rounded-full bg-navy-50">
              <div className="h-full rounded-full" style={{ width: `${Math.max(pct, s.value ? 2 : 0)}%`, background: `color-mix(in oklab, var(--color-navy-700) ${100 - i * 12}%, var(--color-navy-300))` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
