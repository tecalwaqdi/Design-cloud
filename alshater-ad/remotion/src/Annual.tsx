import React from 'react';
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, Bokeh, BrandBg, C, EN, Flash, Grain, H, Particles, Range, Shockwave, Vignette, back, clamp, ease, easeIn, easeInOut, lerp, s2f, shake } from './fx';
import { Lockup, Mark, Wordmark } from './logo';
import { IcCheck, IcDoc, IcPhone } from './icons';
import { ContactCard } from './contact';

/* «التأكيد السنوي لبيانات السجل التجاري» — facts only from the Ministry of Commerce infographic the client sent
   (illustrative example: 01/04/2025 → 02/04/2026 → +90 days → 01/07/2026 suspended → +1 year → 01/07/2027 struck off).
   VO: assets/annual/vo_a.mp3. Part 1 (vo 0–24.55) at +0.25 s, part 2 (vo 24.60→) at +1.33 s so the music drop lands on «خلّ». */
// v2 VO (assets/annual/vo2_a.mp3): first-video tone, every «سجل» written phonetically (/sidʒillak/, /assidʒill/).
// Hook at +0.25 s, body at +0.70 s, solution/service/CTA at +1.977 s so the music drop lands on «خلّ» (26.03 s).
const p1 = (v: number) => +(v + 0.25).toFixed(2);
const pB = (v: number) => +(v + 0.7).toFixed(2);
const p2 = (v: number) => +(v + 1.977).toFixed(2);
export const AT = {
  sijillak: p1(0.08), yitallaq: p1(1.32), yinshitib: p1(2.48), tadri: p1(3.52),
  nidham: pB(4.307), lazim: pB(5.52), kulSana: pB(7.92),
  badSana: pB(8.72), qayd: pB(9.467), yabda: pB(10.48),
  waitha: pB(12.55), tisaeen: pB(13.52), yitallaq2: pB(14.36),
  walaw: pB(15.547), taaleeq: pB(16.56), yinshitib2: pB(18.12),
  yani: pB(19.417), thalath: pB(20.64), qaim: pB(21.64), muallaq: pB(22.36), mashtub: pB(23.147), mashtubEnd: pB(23.92),
  khalli: p2(24.053), dayim: p2(24.72), qayim: p2(25.12), shater: p2(26.04),
  name: p2(26.857), yukhallis: p2(28.4), taakeed: p2(29.04), wagtih: p2(31.56), ihtirafia: p2(32.16),
  qabl: p2(33.406), kallimna: p2(34.88), end: p2(35.84),
  finalHit: 44.06, // music_a resolve after the bar-aligned jump 30.33 → 44.34
};
export const ANNUAL_DURATION = s2f(45.2);
const GREEN = C.green;
const AMBER = '#f5b72a';
const RED = '#e5484d';
const STATE = { active: { t: 'قائم', c: GREEN }, susp: { t: 'معلّق', c: AMBER }, struck: { t: 'مشطوب', c: RED } };

const Pill: React.FC<{ children: React.ReactNode; bg?: string; color?: string; size?: number; style?: React.CSSProperties }> = ({ children, bg = GREEN, color = '#fff', size = 54, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.3, direction: 'rtl', padding: `${size * 0.18}px ${size * 0.7}px ${size * 0.3}px`, borderRadius: 99, background: bg, fontFamily: AR, fontWeight: 800, fontSize: size, color, boxShadow: '0 16px 40px rgba(0,0,15,0.4)', whiteSpace: 'nowrap', ...style }}>
    {children}
  </div>
);
const Dot: React.FC<{ c: string; size?: number }> = ({ c, size = 22 }) => <span style={{ width: size, height: size, borderRadius: size, background: c, boxShadow: `0 0 14px ${c}`, display: 'inline-block' }} />;

/* commercial-register card with a status chip */
const RegisterCard: React.FC<{ w: number; state: keyof typeof STATE; stamp?: number; dim?: number }> = ({ w, state, stamp = 0, dim = 0 }) => {
  const k = w / 760;
  const s = STATE[state];
  return (
    <div style={{ width: w, borderRadius: 34 * k, background: '#f7f8fb', boxShadow: '0 40px 80px rgba(0,0,20,0.6)', overflow: 'hidden', direction: 'rtl', position: 'relative', filter: dim ? `grayscale(${dim * 0.7})` : undefined }}>
      <div style={{ height: 120 * k, background: C.navy, display: 'flex', alignItems: 'center', gap: 20 * k, padding: `0 ${36 * k}px` }}>
        <IcDoc size={70 * k} />
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 54 * k, color: '#fff' }}>السجل التجاري</span>
      </div>
      <div style={{ padding: `${28 * k}px ${36 * k}px ${34 * k}px` }}>
        {[0.8, 0.6, 0.7].map((x, i) => (
          <div key={i} style={{ height: 16 * k, width: `${x * 100}%`, borderRadius: 8 * k, background: '#d9dde8', marginBottom: 18 * k }} />
        ))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 * k, marginTop: 10 * k }}>
          <span style={{ fontFamily: AR, fontWeight: 700, fontSize: 34 * k, color: '#6b7390' }}>حالة السجل:</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 * k, padding: `${6 * k}px ${26 * k}px ${12 * k}px`, borderRadius: 99, background: s.c, fontFamily: AR, fontWeight: 800, fontSize: 40 * k, color: state === 'susp' ? C.navy : '#fff' }}>
            {s.t}
          </div>
        </div>
      </div>
      {stamp > 0 && (
        <div style={{ position: 'absolute', left: 70 * k, top: 126 * k, transform: `rotate(-12deg) scale(${interpolate(stamp, [0, 1], [2.4, 1])})`, opacity: Math.min(1, stamp * 2), border: `${9 * k}px solid ${RED}`, color: RED, fontFamily: AR, fontWeight: 800, fontSize: 82 * k, padding: `${4 * k}px ${40 * k}px ${14 * k}px`, borderRadius: 18 * k, background: 'rgba(255,255,255,0.6)' }}>
          مشطوب
        </div>
      )}
    </div>
  );
};

/* ======================= 1. HOOK (0 – 4.95) ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const t1 = s2f(AT.yitallaq), t2 = s2f(AT.yinshitib);
  const state: keyof typeof STATE = f >= t2 ? 'struck' : f >= t1 ? 'susp' : 'active';
  const stamp = lerp(f, t2, t2 + 6, 0, 1, easeIn);
  const flip = (at: number) => (f >= at && f < at + 6 ? interpolate(f, [at, at + 3, at + 6], [1, 0.9, 1]) : 1);
  return (
    <AbsoluteFill>
      <BrandBg intensity={0.6} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 55%, ${state === 'struck' ? 'rgba(229,72,77,0.28)' : state === 'susp' ? 'rgba(245,183,42,0.18)' : 'rgba(0,0,0,0)'}, rgba(0,0,0,0) 60%)` }} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 170 }}>
        <div style={{ transform: `scale(${interpolate(f, [0, 6], [1.3, 1], { ...clamp, easing: back })})` }}>
          <Pill bg={RED} size={44}>⚠ تنبيه لأصحاب السجلات</Pill>
        </div>
        <H size={92} style={{ marginTop: 26 }}>
          سجلّك التجاري ممكن…
        </H>
        <div style={{ display: 'flex', gap: 26, direction: 'rtl', marginTop: 6 }}>
          {f >= t1 - 2 && <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 104, color: AMBER, transform: `scale(${lerp(f, t1 - 2, t1 + 6, 1.6, 1, back)})`, display: 'inline-block', textShadow: '0 6px 24px rgba(0,0,10,0.5)' }}>يتعلّق</span>}
          {f >= t2 - 2 && <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 104, color: RED, transform: `scale(${lerp(f, t2 - 2, t2 + 6, 1.6, 1, back)})`, display: 'inline-block', textShadow: '0 6px 24px rgba(0,0,10,0.5)' }}>وينشطب!</span>}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 720, transform: `${shake(f, t2 + 5, 10, 18)} scale(${flip(t1) * flip(t2)})` }}>
        <div style={{ transform: `translateY(${lerp(f, 0, 12, 300, 0)}px) rotate(-3deg)`, opacity: lerp(f, 0, 8, 0, 1) }}>
          <RegisterCard w={760} state={state} stamp={stamp} dim={state === 'struck' ? 1 : 0} />
        </div>
      </AbsoluteFill>
      {f >= s2f(AT.tadri) - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1490 }}>
          <div style={{ transform: `scale(${lerp(f, s2f(AT.tadri) - 2, s2f(AT.tadri) + 6, 1.5, 1, back)}) rotate(-2deg)` }}>
            <Pill bg="rgba(8,24,84,0.92)" size={64} style={{ border: `3px solid ${C.mint}` }}>وأنت ما تدري!</Pill>
          </div>
        </AbsoluteFill>
      )}
      <Flash at={t1} dur={5} color={AMBER} max={0.25} />
      <Flash at={t2 + 5} dur={6} color={RED} max={0.4} />
      <Vignette strength={0.8} />
    </AbsoluteFill>
  );
};

/* ======================= 2. THE NEW SYSTEM (4.95 – 9.45) ======================= */
const System: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(4.95);
  const lazim = s2f(AT.lazim);
  const ks = s2f(AT.kulSana);
  const spin = (f - a) * 4;
  return (
    <AbsoluteFill>
      <BrandBg />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 260 }}>
        <div style={{ transform: `scale(${lerp(f, a, a + 8, 0.6, 1, back)})`, opacity: lerp(f, a, a + 5, 0, 1) }}>
          <Pill size={50}>النظام الجديد</Pill>
        </div>
        <div style={{ marginTop: 50, opacity: lerp(f, lazim - 4, lazim + 4, 0, 1), transform: `translateY(${lerp(f, lazim - 4, lazim + 8, 40, 0)}px)` }}>
          <H size={84}>لازم تأكّد بيانات</H>
          <H size={84}>سجلّك التجاري</H>
        </div>
      </AbsoluteFill>
      {/* calendar with a circular "every year" arrow */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 900 }}>
        <div style={{ position: 'relative', width: 520, height: 520, transform: `scale(${lerp(f, a + 6, a + 18, 0.5, 1, back)})` }}>
          <svg width={520} height={520} viewBox="0 0 520 520" style={{ position: 'absolute', inset: 0, transform: `rotate(${spin}deg)` }}>
            <circle cx="260" cy="260" r="230" fill="none" stroke={C.mint} strokeWidth="10" strokeDasharray="1200 245" strokeLinecap="round" />
            <polygon points="260,10 300,40 255,60" fill={C.mint} transform="rotate(64 260 260)" />
          </svg>
          <div style={{ position: 'absolute', left: 130, top: 120, width: 260, height: 270, borderRadius: 40, background: '#fff', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,20,0.5)' }}>
            <div style={{ height: 70, background: GREEN }} />
            <div style={{ textAlign: 'center', fontFamily: AR, fontWeight: 800, fontSize: 64, color: C.navy, marginTop: 34 }}>سنوياً</div>
          </div>
        </div>
      </AbsoluteFill>
      {f >= ks - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1480 }}>
          <div style={{ transform: `scale(${lerp(f, ks - 2, ks + 6, 1.6, 1, back)})` }}>
            <Pill bg={C.mint} color={C.navy} size={80}>كل سنة!</Pill>
          </div>
        </AbsoluteFill>
      )}
      <Bokeh opacity={0.4} seed="asys" />
      <Vignette strength={0.55} />
    </AbsoluteFill>
  );
};

/* ======================= 3. THE TIMELINE (9.45 – 20.1) — vertical, right-to-left reading ======================= */
const NODES = [
  { t: AT.qayd, date: '01/04/2025', label: 'قيد السجل التجاري', state: 'active' as const, y: 470 },
  { t: AT.yabda, date: '02/04/2026', label: 'بدء موعد التأكيد السنوي', state: 'active' as const, y: 740 },
  { t: AT.yitallaq2, date: '01/07/2026', label: 'تعليق السجل في حال عدم التأكيد', state: 'susp' as const, y: 1030 },
  { t: AT.taaleeq, date: '', label: 'للتاجر رفع التعليق بالتأكيد السنوي', state: 'active' as const, y: 1270, small: true },
  { t: AT.yinshitib2, date: '01/07/2027', label: 'شطب السجل بعد انتهاء مدة التعليق دون تأكيد', state: 'struck' as const, y: 1530 },
];
const SPANS = [
  { from: 0, to: 1, t: AT.badSana, label: 'سنة' },
  { from: 1, to: 2, t: AT.tisaeen, label: '90 يوماً' },
  { from: 2, to: 4, t: AT.walaw, label: 'سنة' },
];
const LX = 860; // line x
const Timeline: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(9.3);
  const lineP = (ti: number) => lerp(f, s2f(ti) - 3, s2f(ti) + 14, 0, 1, easeInOut);
  const days = Math.max(0, Math.round(interpolate(f, [s2f(AT.tisaeen), s2f(AT.yitallaq2)], [90, 0], clamp)));
  const struck = s2f(AT.yinshitib2);
  return (
    <AbsoluteFill>
      <BrandBg intensity={0.8} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 }}>
        <H size={64} style={{ opacity: lerp(f, a, a + 8, 0, 1) }}>الخط الزمني لحالات السجل</H>
        <div style={{ marginTop: 14, opacity: lerp(f, a + 4, a + 12, 0, 1) }}>
          <Pill bg="rgba(255,255,255,0.12)" size={32} style={{ border: '2px solid rgba(255,255,255,0.35)', boxShadow: 'none' }}>مثال توضيحي</Pill>
        </div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', inset: 0, transform: shake(f, struck + 4, 10, 14) }}>
        {/* base line */}
        <div style={{ position: 'absolute', left: LX - 4, top: NODES[0].y, width: 8, height: NODES[4].y - NODES[0].y, borderRadius: 4, background: 'rgba(255,255,255,0.12)' }} />
        {/* coloured progress segments */}
        {SPANS.map((sp, i) => {
          const y0 = NODES[sp.from].y, y1 = NODES[sp.to].y;
          const p = lineP(sp.t);
          const col = i === 0 ? GREEN : i === 1 ? AMBER : RED;
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', left: LX - 5, top: y0, width: 10, height: (y1 - y0) * p, borderRadius: 5, background: col, boxShadow: `0 0 18px ${col}` }} />
              <div style={{ position: 'absolute', left: LX + 34, top: (y0 + y1) / 2 - 30, opacity: p, direction: 'rtl' }}>
                <Pill bg="rgba(8,24,84,0.9)" size={34} style={{ border: `2px solid ${col}`, color: col, boxShadow: 'none' }}>
                  {i === 1 && f >= s2f(sp.t) && f < s2f(AT.yitallaq2) + 4 ? `${days} يوم` : sp.label}
                </Pill>
              </div>
            </React.Fragment>
          );
        })}
        {/* nodes */}
        {NODES.map((n, i) => {
          const at = s2f(n.t) - 2;
          if (f < at) return null;
          const p = lerp(f, at, at + 9, 0, 1, back);
          const s = STATE[n.state];
          return (
            <div key={i} style={{ position: 'absolute', top: n.y - 50, right: 1080 - LX - 30, width: 760, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl', opacity: Math.min(1, p * 1.5), transform: `translateX(${(1 - p) * -120}px)` }}>
              <div style={{ width: 60, height: 60, borderRadius: 30, background: s.c, border: '6px solid #fff', boxShadow: `0 0 26px ${s.c}`, flexShrink: 0, transform: `scale(${p})` }} />
              <div style={{ flex: 1, padding: n.small ? '12px 24px 16px' : '16px 26px 20px', borderRadius: 26, background: 'rgba(5,14,58,0.88)', border: `2px solid ${s.c}88` }}>
                {n.date && <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 34, color: '#cfd6ee', direction: 'ltr', textAlign: 'right' }}>{n.date}</div>}
                <div style={{ fontFamily: AR, fontWeight: 800, fontSize: n.small ? 32 : 38, color: '#fff', lineHeight: 1.3 }}>{n.label}</div>
                <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 10, padding: '3px 18px 7px', borderRadius: 99, background: s.c, fontFamily: AR, fontWeight: 800, fontSize: 28, color: n.state === 'susp' ? C.navy : '#fff' }}>{s.t}</div>
              </div>
            </div>
          );
        })}
      </div>
      <Flash at={s2f(AT.yitallaq2)} dur={5} color={AMBER} max={0.2} />
      <Flash at={struck + 4} dur={6} color={RED} max={0.35} />
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};

/* ======================= 4. THREE STATES (20.1 – 25.9) ======================= */
const States: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(20.0);
  const th = s2f(AT.thalath);
  const items = [
    { t: AT.qaim, s: STATE.active, sub: 'سجل قائم' },
    { t: AT.muallaq, s: STATE.susp, sub: 'سجل معلّق' },
    { t: AT.mashtub, s: STATE.struck, sub: 'سجل مشطوب' },
  ];
  const tense = lerp(f, s2f(AT.mashtubEnd), s2f(25.9), 0, 1);
  return (
    <AbsoluteFill>
      <BrandBg intensity={1 - tense * 0.5} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 260 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30, direction: 'rtl', opacity: lerp(f, a, a + 8, 0, 1) }}>
          <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 230, color: C.mint, lineHeight: 1, transform: `scale(${lerp(f, th - 2, th + 6, 1.5, 1, back)})`, display: 'inline-block' }}>3</span>
          <div>
            <H size={70} style={{ textAlign: 'right' }}>حالات لسجلّك</H>
            <H size={70} style={{ textAlign: 'right' }} color={C.mint}>في النظام الجديد</H>
          </div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 46, paddingTop: 300 }}>
        {items.map((it, i) => {
          const at = s2f(it.t) - 2;
          const p = lerp(f, at, at + 9, 0, 1, back);
          return (
            <div key={i} style={{ opacity: f >= at ? 1 : 0, transform: `translateX(${(1 - p) * (i % 2 ? 900 : -900)}px)`, width: 780, display: 'flex', alignItems: 'center', gap: 30, direction: 'rtl', padding: '26px 50px 34px', whiteSpace: 'nowrap', borderRadius: 44, background: 'rgba(5,14,58,0.9)', border: `4px solid ${it.s.c}`, boxShadow: `0 0 40px ${it.s.c}55` }}>
              <Dot c={it.s.c} size={44} />
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 86, color: '#fff' }}>{it.sub}</span>
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: RED, opacity: tense * 0.12 * (0.6 + 0.4 * Math.sin(f / 3)), mixBlendMode: 'screen' }} />
      <Vignette strength={0.6 + tense * 0.3} />
    </AbsoluteFill>
  );
};

/* ======================= 5. SOLUTION «خلّ سجلّك دايم قايم… مع الشاطر!» (25.9 – 28.75) ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const kh = s2f(AT.khalli);
  const q = s2f(AT.qayim);
  const sh = s2f(AT.shater);
  return (
    <AbsoluteFill>
      <BrandBg intensity={lerp(f, kh, kh + 10, 0.3, 1)} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 230 }}>
        <div style={{ transform: `scale(${lerp(f, kh, kh + 7, 1.4, 1, back)}) ${shake(f, kh, 8, 12)}` }}>
          <H size={100}>خلّ سجلّك دايم</H>
        </div>
        {f >= q - 2 && (
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl', transform: `scale(${lerp(f, q - 2, q + 7, 1.9, 1, back)})` }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 200, color: C.mint, textShadow: '0 0 40px rgba(111,227,174,0.5)' }}>قايم</span>
            <div style={{ width: 130, height: 130, borderRadius: 65, background: GREEN, border: '6px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IcCheck size={84} color="#fff" sw={7} />
            </div>
          </div>
        )}
      </AbsoluteFill>
      {f >= sh - 10 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1000 }}>
          <Mark size={interpolate(f, [sh - 10, sh, sh + 20], [260, 380, 400], clamp)} p={interpolate(f, [sh - 10, sh + 8], [0, 1], clamp)} glow={f >= sh ? 1.3 : 0} spin={interpolate(f, [sh - 10, sh + 8], [-120, 0], { ...clamp, easing: ease })} />
          {f >= sh && <H size={110} style={{ marginTop: 30, transform: `scale(${lerp(f, sh, sh + 7, 1.5, 1, back)})` }}>مع الشاطر!</H>}
        </AbsoluteFill>
      )}
      {f >= kh && <Particles progress={lerp(f, kh, kh + 30, 0.05, 1)} cy={420} count={110} seed="asol" />}
      <Shockwave at={kh} cy={420} />
      <Shockwave at={sh} cy={1200} />
      <Flash at={kh} dur={9} color={C.mint} max={0.7} />
      <Vignette strength={0.6} />
    </AbsoluteFill>
  );
};

/* ======================= 6. SERVICE (28.75 – 35.1) ======================= */
const Service: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(28.75);
  const name = s2f(AT.name);
  const tk = s2f(AT.taakeed) - 3;
  const p = lerp(f, tk, tk + 12, 0, 1);
  const chk = lerp(f, tk + 12, tk + 17, 0, 1, back);
  const presIn = lerp(f, a, a + 18, 0, 1);
  const back2green = f >= tk + 14;
  return (
    <AbsoluteFill>
      <BrandBg />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <polygon points={`-40,1920 -40,${1360 + (1 - presIn) * 400} 380,1920`} fill={GREEN} />
      </svg>
      <div style={{ position: 'absolute', right: -30, bottom: 0, transform: `translateX(${(1 - presIn) * 600}px)` }}>
        <Img src={staticFile('balady/presenter.png')} style={{ width: 540, filter: 'drop-shadow(0 30px 50px rgba(0,0,20,0.55))' }} />
      </div>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 }}>
        <div style={{ opacity: lerp(f, name - 6, name, 0, 1), transform: `scale(${lerp(f, name - 4, name + 10, 0.85, 1)})` }}>
          <Lockup scale={0.9} p={interpolate(f, [name - 6, name + 16], [0, 1], clamp)} textP={lerp(f, name + 2, name + 22, 0, 1)} />
        </div>
        <H size={66} style={{ marginTop: 36, opacity: lerp(f, s2f(AT.yukhallis) - 3, s2f(AT.yukhallis) + 5, 0, 1) }}>
          <span style={{ color: C.mint }}>يخلّص لك</span>
        </H>
      </AbsoluteFill>
      {f >= tk && (
        <div style={{ position: 'absolute', left: 50, width: 660, top: 620, transform: `translateX(${(1 - p) * -800}px)`, opacity: p }}>
          <div style={{ borderRadius: 34, background: 'linear-gradient(135deg, rgba(13,35,112,0.95), rgba(8,24,84,0.95))', border: '2px solid rgba(111,227,174,0.55)', boxShadow: '0 26px 60px rgba(0,0,15,0.5)', padding: '30px 34px', direction: 'rtl' }}>
            <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 50, color: '#fff', lineHeight: 1.3 }}>التأكيد السنوي</div>
            <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 36, color: '#bfe9d6', marginTop: 4 }}>لبيانات السجل التجاري</div>
          </div>
          <div style={{ position: 'absolute', left: -16, top: -24, width: 92, height: 92, borderRadius: 46, background: GREEN, border: '5px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})`, boxShadow: '0 0 30px rgba(111,227,174,0.8)' }}>
            <IcCheck size={56} color="#fff" sw={7} />
          </div>
        </div>
      )}
      {/* the register returns to «قائم» */}
      {f >= tk && (
        <div style={{ position: 'absolute', left: 50, top: 930, transform: `scale(${lerp(f, tk + 6, tk + 16, 0.6, 1, back)}) rotate(-4deg)`, transformOrigin: '0 0', opacity: lerp(f, tk + 6, tk + 12, 0, 1) }}>
          <RegisterCard w={480} state={back2green ? 'active' : 'susp'} />
        </div>
      )}
      {[
        { t: AT.wagtih, w: 'في وقته' },
        { t: AT.ihtirafia, w: 'باحترافية' },
      ].map((v, i) => {
        const at = s2f(v.t) - 2;
        if (f < at) return null;
        const pp = lerp(f, at, at + 8, 0, 1, back);
        return (
          <div key={i} style={{ position: 'absolute', left: 50 + i * 290, top: 1330, transform: `scale(${pp})` }}>
            <Pill bg={i ? GREEN : 'rgba(8,24,84,0.92)'} size={54} style={{ border: `3px solid ${i ? '#fff' : C.mint}` }}>{v.w}</Pill>
          </div>
        );
      })}
      <Bokeh opacity={0.4} seed="aserv" />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

/* ======================= 7. CTA «قبل لا يتعلّق سجلّك… كلّمنا اليوم!» + end card (35.1 – 45.2) ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const qb = s2f(AT.qabl);
  const call = s2f(AT.kallimna);
  const card = s2f(38.6);
  const fin = s2f(AT.finalHit);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const callP = lerp(f, call - 1, call + 8, 0, 1, back);
  const pulse = 1 + Math.sin((f - call) / 6) * 0.025;
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < call - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 340, opacity: 1 - lerp(f, call - 9, call - 2, 0, 1) }}>
          <div style={{ transform: `scale(${lerp(f, qb, qb + 7, 1.4, 1, back)})` }}>
            <H size={104}>قبل لا يتعلّق</H>
            <H size={104} color={AMBER}>سجلّك…</H>
          </div>
          <div style={{ marginTop: 60, transform: 'rotate(-4deg)' }}>
            <RegisterCard w={560} state="active" />
          </div>
        </AbsoluteFill>
      )}
      {f >= call - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 250, transform: `scale(${callP * (f > call + 10 ? pulse : 1)})`, opacity: Math.min(1, callP * 2), padding: '20px 64px 32px', borderRadius: 99, background: `linear-gradient(180deg, #7ff0bd, ${GREEN})`, boxShadow: '0 0 60px rgba(111,227,174,0.55), 0 16px 0 #1f7a56', display: 'flex', alignItems: 'center', gap: 20, direction: 'rtl' }}>
            <IcPhone size={76} color={C.navy} sw={4} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 88, color: C.navy }}>كلّمنا اليوم!</span>
          </div>
          <div style={{ marginTop: 80 - up * 30, transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={340} p={interpolate(f, [call, call + 20], [0, 1], clamp)} glow={1} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
          </div>
          <div style={{ marginTop: 10 - up * 90, opacity: lerp(f, call + 12, call + 22, 0, 1) }}>
            <Wordmark width={760} style={{ margin: '0 auto' }} />
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
      <Flash at={fin} dur={10} color={C.mint} max={0.45} />
      <Shockwave at={call + 4} cy={760} />
      <Bokeh opacity={0.5} seed="acta" />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

const ChevronWipe: React.FC<{ at: number; dur?: number }> = ({ at, dur = 16 }) => {
  const f = useCurrentFrame();
  if (f < at - dur / 2 || f > at + dur / 2) return null;
  const p = interpolate(f, [at - dur / 2, at + dur / 2], [0, 1], { ...clamp, easing: easeInOut });
  const A = 420, band = 2500;
  const top = interpolate(p, [0, 1], [1980, -band - A - 60]);
  const chev = (y0: number, y1: number) => `0,${y0 + A} 540,${y0} 1080,${y0 + A} 1080,${y1 + A} 540,${y1} 0,${y1 + A}`;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <polygon points={chev(top - 40, top - 16)} fill="#ffffff" opacity={0.9} />
      <polygon points={chev(top, top + band)} fill={GREEN} />
      <polygon points={chev(top + 130, top + band)} fill={C.navy} />
      <polygon points={chev(top + 150, top + 170)} fill={C.mint} opacity={0.6} />
    </svg>
  );
};
const Glitch: React.FC<{ at: number; color?: string }> = ({ at, color = RED }) => {
  const f = useCurrentFrame();
  if (f < at - 3 || f > at + 4) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {new Array(9).fill(0).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: `${random(`ag${f}${i}`) * 100}%`, height: 10 + random(`ah${f}${i}`) * 60, background: i % 2 ? color : '#000', opacity: 0.7, transform: `translateX(${(random(`ax${f}${i}`) - 0.5) * 300}px)` }} />
      ))}
    </AbsoluteFill>
  );
};

export const ACUTS = { system: s2f(4.95), timeline: s2f(9.3), states: s2f(20.0), solution: s2f(25.9), service: s2f(28.75), cta: s2f(35.1) };

export const AnnualAd: React.FC = () => (
  <AbsoluteFill style={{ background: C.navyDeep }}>
    <Range from={0} to={ACUTS.system}><Hook /></Range>
    <Range from={ACUTS.system} to={ACUTS.timeline}><System /></Range>
    <Range from={ACUTS.timeline} to={ACUTS.states}><Timeline /></Range>
    <Range from={ACUTS.states} to={ACUTS.solution}><States /></Range>
    <Range from={ACUTS.solution} to={ACUTS.service}><Solution /></Range>
    <Range from={ACUTS.service} to={ACUTS.cta}><Service /></Range>
    <Range from={ACUTS.cta} to={ANNUAL_DURATION}><Cta /></Range>
    <Glitch at={ACUTS.system} color={RED} />
    <ChevronWipe at={ACUTS.timeline} />
    <Glitch at={ACUTS.states} color={AMBER} />
    <ChevronWipe at={ACUTS.service} />
    <ChevronWipe at={ACUTS.cta} />
    <Grain />
  </AbsoluteFill>
);
