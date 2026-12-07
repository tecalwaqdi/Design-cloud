import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN, Grain, Range, back, clamp, ease, easeIn, easeInOut, lerp, s2f, shake } from './fx';
import { Lockup, Mark, Wordmark } from './logo';
import { IcAt, IcCheck, IcGlobe, IcGov, IcPhone, IcPin } from './icons';
import { AT, ANNUAL_DURATION, ACUTS } from './Annual';
import { CONTACT } from './data';

/* ============================================================================================
   EDITORIAL TEMPLATE — same identity (logo, navy/green, Almarai), different design language:
   light editorial pages alternating with navy pages, hairline grid, persistent chrome
   (logo bar · chapter label · progress), masked kinetic type, horizontal camera timeline,
   horizontal panel wipes. Same VO, mix and cut times as «Annual» (AT / ACUTS).
   ============================================================================================ */
export const EDITORIAL_DURATION = ANNUAL_DURATION;
const LIGHT = '#f3f5f9';
const INK = C.navy;
const GREEN = C.green;
const AMBER = '#f5b72a';
const RED = '#e5484d';
const PAD = 80;

const CHAPTERS = [
  { from: 0, label: 'تنبيه' },
  { from: ACUTS.system, label: 'النظام الجديد' },
  { from: ACUTS.timeline, label: 'الخط الزمني' },
  { from: ACUTS.states, label: 'حالات السجل' },
  { from: ACUTS.solution, label: 'الحل' },
  { from: ACUTS.cta, label: 'تواصل' },
];
const DARK_RANGES: [number, number][] = [
  [ACUTS.system, ACUTS.timeline],
  [ACUTS.states, ACUTS.solution],
  [ACUTS.cta, EDITORIAL_DURATION],
];
const isDark = (f: number) => DARK_RANGES.some(([a, b]) => f >= a && f < b);
// the service page has a dark photo band under the top bar
const isTopDark = (f: number) => isDark(f) || (f >= ACUTS.service && f < ACUTS.cta);

/* ---------- backgrounds ---------- */
const Page: React.FC<{ dark?: boolean; children?: React.ReactNode }> = ({ dark, children }) => (
  <AbsoluteFill style={{ background: dark ? `linear-gradient(180deg, ${C.navyDeep}, ${INK})` : LIGHT }}>
    <AbsoluteFill
      style={{
        backgroundImage: `linear-gradient(${dark ? 'rgba(255,255,255,0.045)' : 'rgba(8,24,84,0.055)'} 2px, transparent 2px), linear-gradient(90deg, ${dark ? 'rgba(255,255,255,0.045)' : 'rgba(8,24,84,0.055)'} 2px, transparent 2px)`,
        backgroundSize: '90px 90px',
        backgroundPosition: '45px 45px',
      }}
    />
    {/* profile-cover triangles, small, in the corner */}
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      <polygon points="1080,1920 1080,1700 900,1920" fill={GREEN} opacity={dark ? 0.9 : 1} />
      <polygon points="0,1920 0,1800 110,1920" fill={GREEN} opacity={0.5} />
    </svg>
    {children}
  </AbsoluteFill>
);

/* ---------- kinetic type: a line that rises out of a mask ---------- */
export const Line: React.FC<{ at: number; size: number; color?: string; weight?: number; children: React.ReactNode; style?: React.CSSProperties; dur?: number }> = ({ at, size, color = INK, weight = 800, children, style, dur = 12 }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at, at + dur, 0, 1, ease);
  // Mask only the bottom edge while the line rises (top/sides open so dots, hamza and shadda are never clipped),
  // and drop the mask once the line has landed. Long lines wrap (balanced) instead of being cut.
  const masked = p < 0.999;
  return (
    <div style={{ clipPath: masked ? `inset(${-size}px ${-size}px 0px ${-size}px)` : undefined, direction: 'rtl', textAlign: 'right', ...style }}>
      <div style={{ transform: `translateY(${(1 - p) * 115}%)`, opacity: Math.min(1, p * 3), fontFamily: AR, fontWeight: weight, fontSize: size, lineHeight: 1.3, paddingBottom: size * 0.3, color, direction: 'rtl', textAlign: 'right', whiteSpace: 'normal', textWrap: 'balance' as React.CSSProperties['textWrap'] }}>{children}</div>
    </div>
  );
};
export const Kicker: React.FC<{ at: number; children: React.ReactNode; color?: string; dark?: boolean }> = ({ at, children, color = GREEN, dark }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at, at + 12, 0, 1);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 18, direction: 'rtl', opacity: p }}>
      <div style={{ width: 70 * p, height: 6, background: color, borderRadius: 3 }} />
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 38, color: dark ? '#fff' : INK, letterSpacing: 0.5 }}>{children}</span>
    </div>
  );
};
export const Tag: React.FC<{ bg: string; color?: string; size?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ bg, color = '#fff', size = 64, children, style }) => (
  <span style={{ display: 'inline-block', background: bg, color, fontFamily: AR, fontWeight: 800, fontSize: size, padding: `${size * 0.1}px ${size * 0.38}px ${size * 0.26}px`, borderRadius: size * 0.16, lineHeight: 1.3, whiteSpace: 'nowrap', direction: 'rtl', unicodeBidi: 'isolate', ...style }}>{children}</span>
);

/* ---------- persistent chrome ---------- */
const Chrome: React.FC = () => {
  const f = useCurrentFrame();
  const dark = isTopDark(f);
  const darkBottom = isDark(f);
  const idx = CHAPTERS.reduce((k, c, i) => (f >= c.from ? i : k), 0);
  const ch = CHAPTERS[idx];
  const chP = lerp(f, ch.from, ch.from + 10, 0, 1);
  const total = EDITORIAL_DURATION;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* top bar */}
      <div style={{ position: 'absolute', top: 58, left: PAD - 20, right: PAD - 20, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ padding: '14px 26px', borderRadius: 26, background: dark ? 'rgba(255,255,255,0.06)' : '#fff', boxShadow: dark ? 'none' : '0 8px 24px rgba(8,24,84,0.08)', border: dark ? '1.5px solid rgba(255,255,255,0.12)' : 'none' }}>
          <Lockup scale={0.34} dark={!dark} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, direction: 'rtl', opacity: chP, transform: `translateY(${(1 - chP) * -20}px)` }}>
          <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 34, color: GREEN }}>{String(idx + 1).padStart(2, '0')}</span>
          <span style={{ width: 2, height: 34, background: dark ? 'rgba(255,255,255,0.3)' : 'rgba(8,24,84,0.25)' }} />
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32, color: dark ? '#fff' : INK }}>{ch.label}</span>
        </div>
      </div>
      {/* progress */}
      <div style={{ position: 'absolute', bottom: 64, left: PAD, right: PAD, display: 'flex', gap: 10, direction: 'rtl' }}>
        {CHAPTERS.map((c, i) => {
          const end = i + 1 < CHAPTERS.length ? CHAPTERS[i + 1].from : total;
          const p = interpolate(f, [c.from, end], [0, 1], clamp);
          return (
            <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: darkBottom ? 'rgba(255,255,255,0.15)' : 'rgba(8,24,84,0.12)', overflow: 'hidden', direction: 'rtl' }}>
              <div style={{ width: `${p * 100}%`, height: '100%', background: GREEN, marginRight: 0 }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------- horizontal panel wipe (right → left, the reading direction) ---------- */
const PanelWipe: React.FC<{ at: number; to: 'dark' | 'light' }> = ({ at, to }) => {
  const f = useCurrentFrame();
  const d = 9;
  if (f < at - d || f > at + d) return null;
  const pIn = interpolate(f, [at - d, at], [0, 1], { ...clamp, easing: easeIn });
  const pOut = interpolate(f, [at, at + d], [0, 1], { ...clamp, easing: ease });
  const fill = to === 'dark' ? INK : LIGHT;
  // panel enters from the right edge, covers the frame at `at`, then exits to the left
  const right = f < at ? -1080 + pIn * 1080 : pOut * 1180;
  return (
    <div style={{ position: 'absolute', top: 0, bottom: 0, width: 1180, right, display: 'flex', pointerEvents: 'none' }}>
      <div style={{ width: 1080, background: fill }} />
      <div style={{ width: 100, background: GREEN }} />
    </div>
  );
};

/* ======================= 1. HOOK — status meter ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = s2f(AT.yitallaq), t2 = s2f(AT.yinshitib), td = s2f(AT.tadri);
  const target = f >= t2 ? 2 : f >= t1 ? 1 : 0;
  const pos = interpolate(f, [t1 - 2, t1 + 8, t2 - 2, t2 + 8], [0, 1, 1, 2], { ...clamp, easing: easeInOut });
  const segs = [
    { t: 'قائم', c: GREEN },
    { t: 'معلّق', c: AMBER },
    { t: 'مشطوب', c: RED },
  ];
  const W = 920, sw = W / 3;
  return (
    <Page>
      <div style={{ position: 'absolute', top: 250, right: PAD, left: PAD }}>
        <Kicker at={0} color={RED}>تنبيه لأصحاب السجلات التجارية</Kicker>
        <div style={{ marginTop: 40 }}>
          <Line at={2} size={176}>سجلّك</Line>
          <Line at={6} size={176}>التجاري</Line>
          <Line at={s2f(AT.sijillak) + 6} size={86} weight={700} color="#4a5585">ممكن…</Line>
        </div>
      </div>
      {/* status meter */}
      <div style={{ position: 'absolute', top: 1020, right: PAD, width: W, transform: shake(f, t2 + 4, 10, 16) }}>
        <div style={{ display: 'flex', direction: 'rtl', height: 26, borderRadius: 13, overflow: 'hidden' }}>
          {segs.map((s, i) => (
            <div key={i} style={{ flex: 1, background: s.c, opacity: i <= target ? 1 : 0.22 }} />
          ))}
        </div>
        <div style={{ display: 'flex', direction: 'rtl', marginTop: 18 }}>
          {segs.map((s, i) => (
            <div key={i} style={{ flex: 1, textAlign: 'center', fontFamily: AR, fontWeight: 800, fontSize: 40, color: i === target ? s.c : 'rgba(8,24,84,0.35)' }}>{s.t}</div>
          ))}
        </div>
        {/* pointer */}
        <div style={{ position: 'absolute', top: -70, right: sw / 2 - 30 + pos * sw, width: 60, height: 60 }}>
          <svg width={60} height={60} viewBox="0 0 60 60"><polygon points="30,58 4,10 56,10" fill={INK} /></svg>
        </div>
      </div>
      {/* the verdicts */}
      <div style={{ position: 'absolute', top: 1260, right: PAD, display: 'flex', gap: 24, direction: 'rtl', alignItems: 'center' }}>
        {f >= t1 - 2 && (
          <div style={{ transform: `scale(${lerp(f, t1 - 2, t1 + 6, 1.5, 1, back)})` }}>
            <Tag bg={AMBER} color={INK} size={92}>يتعلّق</Tag>
          </div>
        )}
        {f >= t2 - 2 && (
          <div style={{ transform: `scale(${lerp(f, t2 - 2, t2 + 6, 1.5, 1, back)}) rotate(-3deg)` }}>
            <Tag bg={RED} size={92}>وينشطب!</Tag>
          </div>
        )}
      </div>
      {/* navy band */}
      {f >= td - 3 && (
        <div style={{ position: 'absolute', top: 1470, right: 0, height: 170, width: lerp(f, td - 3, td + 9, 0, 1, ease) * 1000, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', paddingRight: PAD, overflow: 'hidden', direction: 'rtl' }}>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: '#fff', whiteSpace: 'nowrap' }}>
            وأنت <span style={{ color: C.mint }}>ما تدري!</span>
          </span>
        </div>
      )}
    </Page>
  );
};

/* ======================= 2. THE NEW SYSTEM — a year of months ======================= */
const System: React.FC = () => {
  const f = useCurrentFrame();
  const a = ACUTS.system;
  const lazim = s2f(AT.lazim), ks = s2f(AT.kulSana);
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const filled = interpolate(f, [lazim, ks], [0, 12], clamp);
  const done = lerp(f, ks, ks + 8, 0, 1, back);
  return (
    <Page dark>
      <div style={{ position: 'absolute', top: 250, right: PAD, left: PAD }}>
        <Kicker at={a + 2} dark>النظام الجديد</Kicker>
        <div style={{ marginTop: 36 }}>
          <Line at={a + 6} size={150} color="#fff">تأكيد سنوي</Line>
          <Line at={lazim - 4} size={62} weight={700} color={C.mint}>لبيانات سجلّك التجاري</Line>
        </div>
      </div>
      {/* 12 months grid */}
      <div style={{ position: 'absolute', top: 820, right: PAD, left: PAD, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 18, direction: 'rtl' }}>
        {months.map((m, i) => {
          const on = Math.min(1, Math.max(0, filled - i));
          return (
            <div key={m} style={{ height: 120, borderRadius: 20, border: `2px solid ${on > 0 ? GREEN : 'rgba(255,255,255,0.15)'}`, background: on > 0 ? `rgba(59,173,127,${0.18 + 0.6 * on})` : 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: AR, fontWeight: 700, fontSize: 32, color: on > 0.5 ? '#fff' : 'rgba(255,255,255,0.45)' }}>
              {m}
            </div>
          );
        })}
      </div>
      {f >= ks - 2 && (
        <div style={{ position: 'absolute', top: 1360, right: PAD, display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', transform: `scale(${done})`, transformOrigin: 'right center' }}>
          <div style={{ width: 96, height: 96, borderRadius: 48, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <IcCheck size={60} color="#fff" sw={7} />
          </div>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 96, color: '#fff' }}>كل سنة</span>
        </div>
      )}
    </Page>
  );
};

/* ======================= 3. TIMELINE — horizontal, the camera travels ======================= */
const NODES = [
  { t: AT.qayd, date: '01/04/2025', year: '2025', label: 'قيد السجل التجاري', c: GREEN, st: 'قائم' },
  { t: AT.yabda, date: '02/04/2026', year: '2026', label: 'بدء موعد التأكيد السنوي', c: GREEN, st: 'قائم' },
  { t: AT.yitallaq2, date: '01/07/2026', year: '2026', label: 'تعليق السجل في حال عدم التأكيد', c: AMBER, st: 'معلّق' },
  { t: AT.taaleeq, date: '', year: '2026', label: 'للتاجر رفع التعليق بالتأكيد السنوي', c: GREEN, st: 'قائم' },
  { t: AT.yinshitib2, date: '01/07/2027', year: '2027', label: 'شطب السجل بعد انتهاء مدة التعليق دون تأكيد', c: RED, st: 'مشطوب' },
];
const SPANS = [
  { between: [0, 1], t: AT.badSana, label: 'سنة', c: GREEN },
  { between: [1, 2], t: AT.tisaeen, label: '90 يوماً', c: AMBER },
  { between: [2, 4], t: AT.walaw, label: 'سنة', c: RED },
];
const GAP = 600;
const TY = 1080; // track y
const Timeline: React.FC = () => {
  const f = useCurrentFrame();
  const a = ACUTS.timeline;
  // camera = index of the node being talked about (eased between nodes)
  const keys = NODES.map((n) => s2f(n.t));
  let cam = 0;
  keys.forEach((k, i) => {
    if (i > 0) cam += lerp(f, k - 10, k + 6, 0, 1, easeInOut);
  });
  const sx = (i: number) => 540 - (i - cam) * GAP; // RTL: later = further left
  const active = keys.reduce((k, t, i) => (f >= t - 4 ? i : k), 0);
  const days = Math.max(0, Math.round(interpolate(f, [s2f(AT.tisaeen), s2f(AT.yitallaq2)], [90, 0], clamp)));
  const struck = s2f(AT.yinshitib2);
  return (
    <Page>
      {/* giant year in the background */}
      <div style={{ position: 'absolute', top: 1300, left: 0, right: 0, textAlign: 'center', fontFamily: EN, fontWeight: 700, fontSize: 380, color: 'transparent', WebkitTextStroke: `3px ${NODES[active].c}55`, letterSpacing: -6 }}>
        {NODES[active].year}
      </div>
      <div style={{ position: 'absolute', top: 250, right: PAD, left: PAD }}>
        <Kicker at={a + 2}>مثال توضيحي</Kicker>
        <div style={{ marginTop: 30 }}>
          <Line at={a + 6} size={110}>متى يتعلّق سجلّك؟</Line>
        </div>
      </div>
      <div style={{ position: 'absolute', inset: 0, transform: shake(f, struck + 4, 10, 14) }}>
        {/* base track */}
        <div style={{ position: 'absolute', top: TY - 4, left: 0, right: 0, height: 8, background: 'rgba(8,24,84,0.12)' }} />
        {/* coloured spans */}
        {SPANS.map((sp, k) => {
          const p = lerp(f, s2f(sp.t) - 3, s2f(sp.t) + 14, 0, 1, easeInOut);
          const x0 = sx(sp.between[0]), x1 = sx(sp.between[1]);
          const w = (x0 - x1) * p;
          return (
            <React.Fragment key={k}>
              <div style={{ position: 'absolute', top: TY - 6, left: x0 - w, width: w, height: 12, borderRadius: 6, background: sp.c }} />
              <div style={{ position: 'absolute', top: TY + 34, left: (x0 + x1) / 2 - 110, width: 220, textAlign: 'center', opacity: p }}>
                <Tag bg="transparent" color={sp.c} size={40} style={{ border: `3px solid ${sp.c}`, background: '#fff' }}>
                  {k === 1 && f >= s2f(sp.t) && f < s2f(AT.yitallaq2) + 4 ? `${days} يوم` : sp.label}
                </Tag>
              </div>
            </React.Fragment>
          );
        })}
        {/* nodes */}
        {NODES.map((n, i) => {
          const at = s2f(n.t) - 2;
          if (f < at) return null;
          const p = lerp(f, at, at + 10, 0, 1, back);
          const x = sx(i);
          const isActive = i === active;
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', top: TY - 30, left: x - 30, width: 60, height: 60, borderRadius: 30, background: n.c, border: '8px solid #fff', boxShadow: `0 6px 20px ${n.c}88`, transform: `scale(${p})` }} />
              <div style={{ position: 'absolute', top: TY - 380, left: x - 230, width: 460, opacity: Math.min(1, p) * (isActive ? 1 : 0.45), transform: `translateY(${(1 - Math.min(1, p)) * 40}px) scale(${isActive ? 1 : 0.92})`, direction: 'rtl' }}>
                <div style={{ background: '#fff', borderRadius: 30, padding: '24px 30px 28px', boxShadow: '0 20px 50px rgba(8,24,84,0.14)', borderTop: `10px solid ${n.c}` }}>
                  {n.date && <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 44, color: INK, direction: 'ltr', textAlign: 'right' }}>{n.date}</div>}
                  <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: INK, lineHeight: 1.3, marginTop: 6 }}>{n.label}</div>
                  <div style={{ marginTop: 12 }}>
                    <Tag bg={n.c} color={n.c === AMBER ? INK : '#fff'} size={30}>{n.st}</Tag>
                  </div>
                </div>
                <div style={{ width: 4, height: 70, background: n.c, margin: '0 auto' }} />
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </Page>
  );
};

/* ======================= 4. THREE STATES — rising columns ======================= */
const States: React.FC = () => {
  const f = useCurrentFrame();
  const a = ACUTS.states;
  const cols = [
    { t: AT.qaim, label: 'قائم', c: GREEN, h: 760 },
    { t: AT.muallaq, label: 'معلّق', c: AMBER, h: 560 },
    { t: AT.mashtub, label: 'مشطوب', c: RED, h: 360 },
  ];
  const tense = lerp(f, s2f(AT.mashtubEnd), ACUTS.solution, 0, 1);
  return (
    <Page dark>
      <div style={{ position: 'absolute', top: 250, right: PAD, left: PAD, display: 'flex', alignItems: 'flex-end', gap: 30, direction: 'rtl' }}>
        <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 260, lineHeight: 0.9, color: GREEN }}>3</span>
        <div>
          <Line at={a + 4} size={84} color="#fff">حالات لسجلّك</Line>
          <Line at={a + 8} size={56} weight={700} color={C.mint}>في النظام الجديد</Line>
        </div>
      </div>
      <div style={{ position: 'absolute', bottom: 190, right: PAD, left: PAD, height: 900, display: 'flex', alignItems: 'flex-end', gap: 30, direction: 'rtl' }}>
        {cols.map((c, i) => {
          const at = s2f(c.t) - 3;
          const p = lerp(f, at, at + 14, 0, 1, ease);
          const dim = i < 2 ? 1 - tense * 0.6 : 1;
          const pulse = i === 2 ? 1 + tense * 0.04 * Math.sin(f / 3) : 1;
          return (
            <div key={i} style={{ flex: 1, height: c.h * p, borderRadius: '30px 30px 0 0', background: c.c, opacity: dim, transform: `scaleX(${pulse})`, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 34, overflow: 'hidden' }}>
              <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 40, color: i === 1 ? INK : 'rgba(255,255,255,0.8)' }}>{`0${i + 1}`}</span>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: i === 1 ? INK : '#fff', marginTop: 10, whiteSpace: 'nowrap' }}>{c.label}</span>
            </div>
          );
        })}
      </div>
    </Page>
  );
};

/* ======================= 5. SOLUTION — green page ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const kh = s2f(AT.khalli), q = s2f(AT.qayim), sh = s2f(AT.shater);
  const rise = lerp(f, kh - 4, kh + 8, 1, 0, ease);
  return (
    <AbsoluteFill style={{ background: LIGHT }}>
      <AbsoluteFill style={{ background: GREEN, transform: `translateY(${rise * 100}%)` }}>
        <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.07) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,0.07) 2px, transparent 2px)', backgroundSize: '90px 90px' }} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 360, right: PAD, left: PAD }}>
        <Line at={kh} size={120} color="#fff">خلّ سجلّك</Line>
        <Line at={kh + 4} size={120} color="#fff">دايم</Line>
        {f >= q - 2 && (
          <div style={{ marginTop: 20, display: 'inline-flex', alignItems: 'center', gap: 26, direction: 'rtl', transform: `scale(${lerp(f, q - 2, q + 7, 1.4, 1, back)})`, transformOrigin: 'right center', float: 'right' }}>
            <span style={{ background: '#fff', borderRadius: 34, padding: '0 50px 26px', fontFamily: AR, fontWeight: 800, fontSize: 230, lineHeight: 1.1, color: INK }}>قايم</span>
            <div style={{ width: 150, height: 150, borderRadius: 75, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IcCheck size={96} color="#fff" sw={7} />
            </div>
          </div>
        )}
      </div>
      {f >= sh - 10 && (
        <div style={{ position: 'absolute', top: 1180, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 34, direction: 'rtl' }}>
          <div style={{ background: INK, borderRadius: 40, padding: 26 }}>
            <Mark size={200} p={interpolate(f, [sh - 10, sh + 8], [0, 1], clamp)} />
          </div>
          <Line at={sh} size={110} color={INK}>مع الشاطر!</Line>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 6. SERVICE — split page ======================= */
const Service: React.FC = () => {
  const f = useCurrentFrame();
  const a = ACUTS.service;
  const name = s2f(AT.name), tk = s2f(AT.taakeed) - 3;
  const photo = lerp(f, a, a + 16, 0, 1, ease);
  const chk = lerp(f, tk + 12, tk + 18, 0, 1, back);
  return (
    <Page>
      {/* photo band */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 820, overflow: 'hidden', clipPath: `inset(0 0 ${(1 - photo) * 100}% 0)` }}>
        <Img src={staticFile('img/tower.jpg')} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${interpolate(f, [a, ACUTS.cta], [1.15, 1.28])})`, filter: 'grayscale(1) contrast(1.1)' }} />
        <AbsoluteFill style={{ background: INK, mixBlendMode: 'multiply', opacity: 0.85 }} />
        <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(4,11,46,0.2), rgba(4,11,46,0.75))` }} />
        <svg width={1080} height={820} style={{ position: 'absolute', inset: 0 }}>
          <polygon points="1080,820 1080,560 820,820" fill={GREEN} />
        </svg>
        <div style={{ position: 'absolute', bottom: 70, right: PAD, opacity: lerp(f, name - 6, name, 0, 1) }}>
          <Lockup scale={0.9} p={interpolate(f, [name - 6, name + 16], [0, 1], clamp)} textP={lerp(f, name + 2, name + 22, 0, 1)} />
        </div>
      </div>
      <div style={{ position: 'absolute', top: 900, right: PAD, left: PAD }}>
        <Kicker at={s2f(AT.yukhallis) - 3}>يخلّص لك</Kicker>
        {f >= tk && (
          <div style={{ marginTop: 34, display: 'flex', alignItems: 'center', gap: 30, direction: 'rtl', background: '#fff', borderRadius: 34, padding: '34px 40px', boxShadow: '0 20px 50px rgba(8,24,84,0.12)', borderRight: `12px solid ${GREEN}`, transform: `translateX(${(1 - lerp(f, tk, tk + 12, 0, 1)) * 400}px)`, opacity: lerp(f, tk, tk + 8, 0, 1) }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 62, color: INK }}>التأكيد السنوي</div>
              <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 40, color: '#5b6590', marginTop: 6 }}>لبيانات السجل التجاري</div>
            </div>
            <div style={{ width: 110, height: 110, borderRadius: 55, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})` }}>
              <IcCheck size={70} color="#fff" sw={7} />
            </div>
          </div>
        )}
        <div style={{ marginTop: 40, display: 'flex', gap: 22, direction: 'rtl' }}>
          {[
            { t: AT.wagtih, w: 'في وقته', bg: INK },
            { t: AT.ihtirafia, w: 'باحترافية', bg: GREEN },
          ].map((v, i) => {
            const at = s2f(v.t) - 2;
            if (f < at) return null;
            return (
              <div key={i} style={{ transform: `scale(${lerp(f, at, at + 8, 0.5, 1, back)})` }}>
                <Tag bg={v.bg} size={64}>{v.w}</Tag>
              </div>
            );
          })}
        </div>
      </div>
    </Page>
  );
};

/* ======================= 7. CTA + end card ======================= */
export const LightContact: React.FC<{ card: number; up: number }> = ({ card, up }) => {
  const f = useCurrentFrame();
  if (f < card - 4) return null;
  const fade = (k: number) => {
    const p = lerp(f, card + 6 + k * 5, card + 16 + k * 5, 0, 1);
    return { opacity: p, transform: `translateX(${(1 - p) * 50}px)` };
  };
  const num = (n: string, size = 40, color = INK) => <span style={{ fontFamily: EN, fontWeight: 700, fontSize: size, color, letterSpacing: 1.5, direction: 'ltr', unicodeBidi: 'isolate' }}>{n}</span>;
  const sections = [
    ...CONTACT.branches.map((b) => ({ Icon: IcPin, name: b.name, addr: b.addr as string | undefined, phones: b.phones })),
    { Icon: IcGov, name: 'الإدارة العامة', addr: undefined as string | undefined, phones: [CONTACT.customer] },
  ];
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top: 1050, transform: `translateY(${(1 - up) * 900}px)`, borderRadius: 36, background: '#fff', boxShadow: '0 30px 70px rgba(0,0,0,0.35)', padding: '24px 40px 26px', direction: 'rtl', borderTop: `12px solid ${GREEN}` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...fade(0) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><IcGlobe size={38} sw={4} color={GREEN} />{num(CONTACT.web, 36, GREEN)}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><IcAt size={38} sw={4} color={GREEN} />{num(CONTACT.social, 36, GREEN)}</div>
      </div>
      <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 26, color: '#6b7390', marginTop: 8, textAlign: 'center', ...fade(0) }}>{CONTACT.hours}</div>
      {sections.map((s, i) => (
        <div key={s.name} style={fade(1 + i)}>
          <div style={{ height: 2, background: 'rgba(8,24,84,0.1)', margin: i === 0 ? '16px 0 14px' : '14px 0' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <s.Icon size={38} sw={4} color={GREEN} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 34, color: INK }}>{s.name}</span>
          </div>
          {s.addr && <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 27, color: '#5b6590', marginTop: 4, marginRight: 52, lineHeight: 1.35 }}>{s.addr}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 30, marginTop: 6, marginRight: 52 }}>
            {s.phones.map((p) => (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IcPhone size={30} sw={4} color={GREEN} />
                {num(p)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const qb = s2f(AT.qabl), call = s2f(AT.kallimna), card = s2f(38.6), fin = s2f(AT.finalHit);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const callP = lerp(f, call - 1, call + 8, 0, 1, back);
  const out = lerp(f, call - 8, call - 1, 0, 1);
  return (
    <Page dark>
      {f < call && (
        <div style={{ position: 'absolute', top: 360, right: PAD, left: PAD, opacity: 1 - out }}>
          <Line at={qb} size={130} color="#fff">قبل لا يتعلّق</Line>
          <div style={{ marginTop: 10 }}>
            <Tag bg={AMBER} color={INK} size={130}>سجلّك…</Tag>
          </div>
        </div>
      )}
      {f >= call - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 130}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${callP})`, background: GREEN, borderRadius: 30, padding: '22px 64px 34px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <IcPhone size={80} color="#fff" sw={4} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 96, color: '#fff' }}>كلّمنا اليوم!</span>
          </div>
          <div style={{ marginTop: 90 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [call, call + 20], [0, 1], clamp)} glow={0.6} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, call + 12, call + 22, 0, 1) }}>
              <Wordmark width={720} />
            </div>
          </div>
        </AbsoluteFill>
      )}
      <LightContact card={card} up={up} />
    </Page>
  );
};

export const AnnualEditorialAd: React.FC = () => (
  <AbsoluteFill style={{ background: LIGHT }}>
    <Range from={0} to={ACUTS.system}><Hook /></Range>
    <Range from={ACUTS.system} to={ACUTS.timeline}><System /></Range>
    <Range from={ACUTS.timeline} to={ACUTS.states}><Timeline /></Range>
    <Range from={ACUTS.states} to={ACUTS.solution}><States /></Range>
    <Range from={ACUTS.solution} to={ACUTS.service}><Solution /></Range>
    <Range from={ACUTS.service} to={ACUTS.cta}><Service /></Range>
    <Range from={ACUTS.cta} to={EDITORIAL_DURATION}><Cta /></Range>
    <Chrome />
    <PanelWipe at={ACUTS.system} to="dark" />
    <PanelWipe at={ACUTS.timeline} to="light" />
    <PanelWipe at={ACUTS.states} to="dark" />
    <PanelWipe at={ACUTS.service} to="light" />
    <PanelWipe at={ACUTS.cta} to="dark" />
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
