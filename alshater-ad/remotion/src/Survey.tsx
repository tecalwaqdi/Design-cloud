import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN, Grain, Range, back, clamp, ease, easeIn, easeInOut, lerp, s2f, shake } from './fx';
import { Lockup, Mark, Wordmark } from './logo';
import { IcCheck, IcDoc, IcPhone, IcPin } from './icons';
import { ContactCard } from './contact';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «القرار المساحي» — BLUEPRINT template: engineering-drawing look (navy blueprint, mint hairlines,
   dimension lines, title block, scan-line transitions). Facts only from the client's references
   (MDC service page + the Balady survey-report sample). Example dimensions are the sample's.
   VO: assets/survey/vo_a.mp3. Part 1 at +0.25 s, part 2 («الدقة تبدأ…») at +1.30 s → drop at 25.03 s.
   ============================================================================================ */
const a1 = (v: number) => +(v + 0.25).toFixed(2);
const a2 = (v: number) => +(v + 1.3).toFixed(2);
export const ST = {
  nawi: a1(0.08), tooba: a1(1.6), ardak: a1(2.24), arqam: a1(3.6),
  qarar: a1(4.533), i3timad: a1(6.08), rukhsa: a1(8.16),
  yuwaddih: a1(9.12), hudood: a1(9.68), atwal: a1(10.4), misaha: a1(11.2), mawqi3: a1(12.16),
  yutlab: a1(13.68), tahdith: a1(14.64), sakk: a1(15.68),
  khutuwat: a1(16.72), raf3: a1(17.573), taqreer: a1(18.96), masah: a1(20.48), i3timad2: a1(21.16), balady: a1(23.08),
  dagga: a2(23.733), matr: a2(25.44), shater: a2(26.04),
  name: a2(27.817), yujahhiz: a2(29.36), raf3b: a2(30.04), yutabi3: a2(31.12), yasdur: a2(33.36),
  ibda: a2(34.126), sah: a2(35.0), ittasil: a2(35.48), end: a2(36.64),
  card: 39.5,
  finalHit: 45.06, // music_a resolve (48.35) after jump 32.33 → 44.34
};
export const SURVEY_DURATION = s2f(46.0);
export const SCUTS = { def: s2f(4.6), shows: s2f(9.3), deed: s2f(13.85), steps: s2f(16.9), solution: s2f(24.9), service: s2f(29.0), cta: s2f(35.3) };

const BP = '#0a2263'; // blueprint navy
const LINE = 'rgba(111,227,174,0.85)';
const PAD = 80;

/* ---------- blueprint page ---------- */
const Blueprint: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #0d2a78 0%, ${BP} 55%, #06154a 100%)` }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(111,227,174,0.07) 1.5px, transparent 1.5px), linear-gradient(90deg, rgba(111,227,174,0.07) 1.5px, transparent 1.5px)', backgroundSize: '30px 30px' }} />
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(111,227,174,0.13) 2px, transparent 2px), linear-gradient(90deg, rgba(111,227,174,0.13) 2px, transparent 2px)', backgroundSize: '150px 150px', backgroundPosition: `${(f * 0.4) % 150}px 0` }} />
      {/* drawing frame + crop marks */}
      <div style={{ position: 'absolute', inset: 36, border: '2px solid rgba(111,227,174,0.35)' }} />
      {[[36, 36], [1044, 36], [36, 1884], [1044, 1884]].map(([x, y], i) => (
        <svg key={i} width={60} height={60} style={{ position: 'absolute', left: x - 30, top: y - 30 }}>
          <path d="M30 0 V60 M0 30 H60" stroke={C.mint} strokeWidth={2} />
          <circle cx={30} cy={30} r={10} fill="none" stroke={C.mint} strokeWidth={2} />
        </svg>
      ))}
      {children}
    </AbsoluteFill>
  );
};

/* engineering title block, bottom of every page */
const TitleBlock: React.FC<{ sheet: number; title: string }> = ({ sheet, title }) => (
  <div style={{ position: 'absolute', left: 60, right: 60, bottom: 60, height: 96, display: 'flex', direction: 'rtl', border: '2px solid rgba(111,227,174,0.5)', background: 'rgba(6,21,74,0.85)' }}>
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', padding: '0 24px', borderLeft: '2px solid rgba(111,227,174,0.5)', fontFamily: AR, fontWeight: 800, fontSize: 32, color: '#fff' }}>{title}</div>
    <div style={{ width: 170, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', borderLeft: '2px solid rgba(111,227,174,0.5)' }}>
      <span style={{ fontFamily: EN, fontWeight: 500, fontSize: 18, color: C.mint, letterSpacing: 2 }}>SHEET</span>
      <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 34, color: '#fff' }}>{String(sheet).padStart(2, '0')}/08</span>
    </div>
    <div style={{ width: 290, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Lockup scale={0.3} />
    </div>
  </div>
);

/* measuring scan-line transition (top → bottom) */
const ScanWipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = 10;
  if (f < at - d || f > at + d) return null;
  const y = interpolate(f, [at - d, at + d], [-200, 2120], { ...clamp, easing: easeInOut });
  const cover = interpolate(f, [at - d, at, at + d], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: BP, opacity: cover * 0.92 }} />
      <div style={{ position: 'absolute', left: 0, right: 0, top: y, height: 6, background: C.mint, boxShadow: `0 0 40px 10px ${C.mint}` }} />
      <svg width={1080} height={40} style={{ position: 'absolute', left: 0, top: y - 40 }}>
        {new Array(37).fill(0).map((_, i) => (
          <line key={i} x1={i * 30} x2={i * 30} y1={i % 5 === 0 ? 0 : 20} y2={40} stroke={C.mint} strokeWidth={2} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/* dimension line with arrows + label */
const Dim: React.FC<{ x1: number; y1: number; x2: number; y2: number; p: number; label: string; off?: number }> = ({ x1, y1, x2, y2, p, label, off = 0 }) => {
  const mx = x1 + (x2 - x1) * 0.5, my = y1 + (y2 - y1) * 0.5;
  const ex = x1 + (x2 - x1) * p, ey = y1 + (y2 - y1) * p;
  const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const flip = ang > 90 || ang < -90 ? 180 : 0;
  return (
    <g opacity={Math.min(1, p * 2)}>
      <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={C.mint} strokeWidth={3} />
      <circle cx={x1} cy={y1} r={7} fill={C.mint} />
      {p > 0.98 && <circle cx={x2} cy={y2} r={7} fill={C.mint} />}
      {p > 0.6 && (
        <g transform={`translate(${mx},${my}) rotate(${ang + flip}) translate(0,${off})`}>
          <rect x={-62} y={-30} width={124} height={44} rx={10} fill={BP} stroke={C.mint} strokeWidth={2} />
          <text x={0} y={2} textAnchor="middle" fontFamily={EN} fontWeight={700} fontSize={28} fill="#fff">{label}</text>
        </g>
      )}
    </g>
  );
};

/* the plot (sample: N 38 · S 41 · E 30 · W 31.25 m, area 1224 m²) as an irregular quad */
const PLOT = { N: [250, 560], E: [830, 600], S: [800, 1060], W: [220, 1010] } as const;
const Plot: React.FC<{ draw: number; dims: number; fill: number; labels?: number; scale?: number; y?: number }> = ({ draw, dims, fill, labels = 0, scale = 1, y = 0 }) => {
  const pts = [PLOT.N, PLOT.E, PLOT.S, PLOT.W];
  const d = `M ${pts.map((p) => p.join(' ')).join(' L ')} Z`;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, transform: `translateY(${y}px) scale(${scale})`, transformOrigin: '540px 800px', overflow: 'visible' }}>
      <path d={d} fill={`rgba(59,173,127,${0.25 * fill})`} stroke="#fff" strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      {/* hatching */}
      <defs>
        <pattern id="hatch" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="24" stroke="rgba(111,227,174,0.35)" strokeWidth="3" />
        </pattern>
      </defs>
      <path d={d} fill="url(#hatch)" opacity={fill} />
      <Dim x1={PLOT.N[0]} y1={PLOT.N[1] - 60} x2={PLOT.E[0]} y2={PLOT.E[1] - 60} p={interpolate(dims, [0, 0.25], [0, 1], clamp)} label="38 م" />
      <Dim x1={PLOT.E[0] + 60} y1={PLOT.E[1]} x2={PLOT.S[0] + 60} y2={PLOT.S[1]} p={interpolate(dims, [0.25, 0.5], [0, 1], clamp)} label="30 م" />
      <Dim x1={PLOT.S[0]} y1={PLOT.S[1] + 60} x2={PLOT.W[0]} y2={PLOT.W[1] + 60} p={interpolate(dims, [0.5, 0.75], [0, 1], clamp)} label="41 م" />
      <Dim x1={PLOT.W[0] - 60} y1={PLOT.W[1]} x2={PLOT.N[0] - 60} y2={PLOT.N[1]} p={interpolate(dims, [0.75, 1], [0, 1], clamp)} label="31.25 م" />
      {labels > 0 && (
        <g opacity={labels} fontFamily={AR} fontWeight={800} fontSize={34} fill={C.mint} textAnchor="middle">
          <text x={540} y={440}>شمال</text>
          <text x={540} y={1240}>جنوب</text>
          <text x={1000} y={760}>شرق</text>
          <text x={80} y={740}>غرب</text>
        </g>
      )}
    </svg>
  );
};

/* ======================= 1. HOOK ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const ard = s2f(ST.ardak), arq = s2f(ST.arqam);
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 170, right: PAD, left: PAD }}>
        <Line at={0} size={150} color="#fff">ناوي تبني؟</Line>
        <Line at={s2f(ST.tooba) - 6} size={64} weight={700} color={C.mint}>قبل أول خطوة…</Line>
      </div>
      <Plot draw={lerp(f, ard - 4, ard + 18, 0, 1, easeInOut)} dims={lerp(f, arq - 6, arq + 14, 0, 1)} fill={lerp(f, ard + 10, ard + 24, 0, 1)} y={260} scale={0.9} />
      {f >= arq - 3 && (
        <div style={{ position: 'absolute', top: 1440, right: PAD, transform: `scale(${lerp(f, arq - 3, arq + 6, 1.4, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={C.mint} color={BP} size={78}>أرضك تتكلّم بالأرقام!</Tag>
        </div>
      )}
      <TitleBlock sheet={1} title="قبل البناء" />
    </Blueprint>
  );
};

/* ======================= 2. DEFINITION ======================= */
const Definition: React.FC = () => {
  const f = useCurrentFrame();
  const a = SCUTS.def, rk = s2f(ST.rukhsa);
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 30, color: C.mint, letterSpacing: 4, opacity: lerp(f, a, a + 8, 0, 1) }}>DEFINITION</div>
        <Line at={a + 2} size={116} color="#fff">القرار المساحي</Line>
        <Line at={s2f(ST.i3timad) - 4} size={72} weight={700} color={C.mint}>اعتماد بيانات أرضك</Line>
      </div>
      {/* permit card with stamp */}
      {f >= rk - 4 && (
        <div style={{ position: 'absolute', top: 900, right: PAD, left: PAD, transform: `translateY(${lerp(f, rk - 4, rk + 10, 300, 0)}px)`, opacity: lerp(f, rk - 4, rk + 4, 0, 1) }}>
          <div style={{ border: `3px solid ${LINE}`, borderRadius: 26, padding: '34px 40px', background: 'rgba(6,21,74,0.7)', direction: 'rtl', display: 'flex', alignItems: 'center', gap: 30 }}>
            <svg width={130} height={130} viewBox="0 0 64 64" fill="none" stroke={C.mint} strokeWidth={3}>
              <path d="M8 56 V26 L32 10 L56 26 V56 Z" /><path d="M24 56 V38 H40 V56" /><path d="M8 56 H56" />
            </svg>
            <div>
              <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 40, color: C.mint }}>قبل إصدار</div>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 82, color: '#fff' }}>رخصة البناء</div>
            </div>
          </div>
          <div style={{ marginTop: 40, display: 'flex', justifyContent: 'center' }}>
            <div style={{ transform: `rotate(-8deg) scale(${lerp(f, rk + 10, rk + 16, 2, 1, back)})`, opacity: lerp(f, rk + 10, rk + 14, 0, 1), border: `7px solid ${C.mint}`, color: C.mint, borderRadius: 18, padding: '6px 40px 16px', fontFamily: AR, fontWeight: 800, fontSize: 72 }}>الخطوة الأولى</div>
          </div>
        </div>
      )}
      <TitleBlock sheet={2} title="القرار المساحي" />
    </Blueprint>
  );
};

/* ======================= 3. WHAT IT SHOWS ======================= */
const Shows: React.FC = () => {
  const f = useCurrentFrame();
  const a = SCUTS.shows;
  const hd = s2f(ST.hudood), at = s2f(ST.atwal), ms = s2f(ST.misaha), mw = s2f(ST.mawqi3);
  const pinP = lerp(f, mw - 2, mw + 10, 0, 1, back);
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 160, right: PAD, left: PAD }}>
        <Line at={a + 2} size={80} color="#fff">يوضّح لك…</Line>
      </div>
      <Plot draw={1} dims={lerp(f, at - 4, at + 22, 0, 1)} fill={lerp(f, ms - 2, ms + 10, 0, 1)} labels={lerp(f, hd - 2, hd + 8, 0, 1)} y={60} />
      {/* legend chips */}
      <div style={{ position: 'absolute', top: 1290, right: PAD, left: PAD, display: 'flex', flexWrap: 'wrap', gap: 18, direction: 'rtl' }}>
        {[
          { t: hd, w: 'الحدود' },
          { t: at, w: 'الأطوال' },
          { t: ms, w: 'المساحة: 1224 م²' },
          { t: mw, w: 'الموقع على الطبيعة' },
        ].map((c, i) => (f >= c.t - 2 ? (
          <div key={i} style={{ transform: `scale(${lerp(f, c.t - 2, c.t + 6, 0.5, 1, back)})` }}>
            <Tag bg={i === 2 ? C.mint : 'rgba(6,21,74,0.9)'} color={i === 2 ? BP : '#fff'} size={46} style={{ border: `2px solid ${C.mint}` }}>{c.w}</Tag>
          </div>
        ) : null))}
      </div>
      {/* location pin + coordinates */}
      {f >= mw - 2 && (
        <div style={{ position: 'absolute', left: 470, top: 640, transform: `translateY(${(1 - pinP) * -120}px) scale(${pinP})` }}>
          <IcPin size={130} color="#fff" sw={3.6} />
          <div style={{ marginTop: 6, fontFamily: EN, fontWeight: 700, fontSize: 24, color: C.mint, background: BP, padding: '4px 12px', borderRadius: 8, border: `1.5px solid ${C.mint}` }}>N · E</div>
        </div>
      )}
      <div style={{ position: 'absolute', top: 1470, left: PAD, fontFamily: AR, fontWeight: 700, fontSize: 26, color: 'rgba(255,255,255,0.55)', opacity: lerp(f, at, at + 10, 0, 1) }}>* أبعاد توضيحية من نموذج تقرير مساحي</div>
      <TitleBlock sheet={3} title="الحدود · الأطوال · المساحة · الموقع" />
    </Blueprint>
  );
};

/* ======================= 4. DEED UPDATE ======================= */
const Deed: React.FC = () => {
  const f = useCurrentFrame();
  const a = SCUTS.deed, sk = s2f(ST.sakk), th = s2f(ST.tahdith);
  const spin = lerp(f, th, th + 30, 0, 360, easeInOut);
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={a + 2} size={84} color="#fff">ويُطلب كذلك…</Line>
        <Line at={th - 2} size={110} color={C.mint}>لتحديث بيانات</Line>
        <Line at={sk - 2} size={110} color="#fff">صك الملكية</Line>
      </div>
      <div style={{ position: 'absolute', top: 1000, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: 520, height: 400, borderRadius: 24, background: '#f7f8fb', boxShadow: '0 30px 60px rgba(0,0,0,0.45)', transform: `rotate(-3deg) translateY(${lerp(f, sk - 6, sk + 8, 300, 0)}px)`, opacity: lerp(f, sk - 6, sk, 0, 1), padding: 36, direction: 'rtl' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <IcDoc size={60} color={BP} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 52, color: BP }}>صك الملكية</span>
          </div>
          {[0.85, 0.7, 0.8, 0.5].map((w, i) => <div key={i} style={{ height: 14, width: `${w * 100}%`, background: '#d9dde8', borderRadius: 7, marginTop: 24 }} />)}
          <div style={{ position: 'absolute', left: -40, bottom: -40, width: 140, height: 140, borderRadius: 70, background: C.green, border: '6px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width={80} height={80} viewBox="0 0 64 64" fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" style={{ transform: `rotate(${spin}deg)` }}>
              <path d="M52 32 a20 20 0 1 1 -6 -14" /><path d="M48 6 v14 h-14" />
            </svg>
          </div>
        </div>
      </div>
      <TitleBlock sheet={4} title="تحديث بيانات الصك" />
    </Blueprint>
  );
};

/* ======================= 5. STEPS ======================= */
const Steps: React.FC = () => {
  const f = useCurrentFrame();
  const a = SCUTS.steps;
  const steps = [
    { t: ST.raf3, n: '01', w: 'رفع مساحي دقيق', icon: 'cross' },
    { t: ST.taqreer, n: '02', w: 'تقرير معتمد من مهندس مساح', icon: 'doc' },
    { t: ST.i3timad2, n: '03', w: 'اعتماد البيانات عبر منصة بلدي', icon: 'check' },
  ];
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 180, right: PAD, left: PAD }}>
        <Line at={a + 2} size={120} color="#fff">والخطوات؟</Line>
      </div>
      {/* process spine */}
      <div style={{ position: 'absolute', right: PAD + 58, top: 560, width: 6, height: lerp(f, s2f(ST.raf3), s2f(ST.balady), 0, 1) * 900, background: C.mint, boxShadow: `0 0 20px ${C.mint}` }} />
      {steps.map((s, i) => {
        const at = s2f(s.t) - 3;
        if (f < at) return null;
        const p = lerp(f, at, at + 12, 0, 1);
        return (
          <div key={i} style={{ position: 'absolute', top: 500 + i * 330, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 34, direction: 'rtl', opacity: p, transform: `translateX(${(1 - p) * -200}px)` }}>
            <div style={{ width: 124, height: 124, flexShrink: 0, borderRadius: 62, background: BP, border: `5px solid ${C.mint}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: EN, fontWeight: 700, fontSize: 48, color: '#fff' }}>{s.n}</div>
            <div style={{ flex: 1, border: `2px solid ${LINE}`, borderRadius: 24, padding: '26px 34px', background: 'rgba(6,21,74,0.75)', display: 'flex', alignItems: 'center', gap: 24 }}>
              <svg width={80} height={80} viewBox="0 0 64 64" fill="none" stroke={C.mint} strokeWidth={3.5} strokeLinecap="round">
                {s.icon === 'cross' && <><circle cx="32" cy="32" r="22" /><path d="M32 4 V20 M32 44 V60 M4 32 H20 M44 32 H60" /><circle cx="32" cy="32" r="4" fill={C.mint} /></>}
                {s.icon === 'doc' && <><path d="M14 6 h26 l10 10 v42 h-36 z" /><path d="M22 28 h20 M22 36 h20" /><circle cx="40" cy="48" r="7" /></>}
                {s.icon === 'check' && <><rect x="6" y="10" width="52" height="40" rx="6" /><path d="M20 30 l8 8 l16 -16" /></>}
              </svg>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 48, color: '#fff', lineHeight: 1.3 }}>{s.w}</span>
            </div>
          </div>
        );
      })}
      <TitleBlock sheet={5} title="خطوات القرار المساحي" />
    </Blueprint>
  );
};

/* ======================= 6. SOLUTION — crosshair locks on the logo ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const dq = s2f(ST.dagga), mt = s2f(ST.matr), sh = s2f(ST.shater);
  const zoom = lerp(f, dq, dq + 20, 2.2, 1, ease);
  const lock = lerp(f, sh - 6, sh + 6, 0, 1, back);
  return (
    <Blueprint>
      <div style={{ position: 'absolute', top: 170, right: PAD, left: PAD }}>
        <Line at={dq} size={110} color="#fff">الدقة تبدأ</Line>
        <Line at={dq + 6} size={110} color={C.mint}>من أول متر…</Line>
      </div>
      {/* ruler measuring 1.00 m */}
      <div style={{ position: 'absolute', top: 640, left: PAD, right: PAD, opacity: lerp(f, mt - 4, mt + 4, 0, 1) }}>
        <svg width={920} height={90}>
          <rect x={0} y={20} width={920} height={50} fill="none" stroke={C.mint} strokeWidth={3} />
          {new Array(41).fill(0).map((_, i) => <line key={i} x1={i * 23} x2={i * 23} y1={20} y2={i % 10 === 0 ? 70 : i % 5 === 0 ? 55 : 40} stroke={C.mint} strokeWidth={2} />)}
          <rect x={0} y={20} width={lerp(f, mt, mt + 18, 0, 920)} height={50} fill="rgba(111,227,174,0.25)" />
        </svg>
        <div style={{ textAlign: 'center', fontFamily: EN, fontWeight: 700, fontSize: 44, color: '#fff' }}>1.00 m</div>
      </div>
      {/* crosshair + logo */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 640 }}>
        <div style={{ position: 'relative', width: 520, height: 520, transform: `scale(${zoom})` }}>
          <svg width={520} height={520} style={{ position: 'absolute', inset: 0, transform: `rotate(${(1 - lock) * 90}deg)` }}>
            <circle cx={260} cy={260} r={230} fill="none" stroke={C.mint} strokeWidth={4} strokeDasharray="30 18" />
            <circle cx={260} cy={260} r={170} fill="none" stroke="rgba(111,227,174,0.5)" strokeWidth={2} />
            <path d="M260 0 V120 M260 400 V520 M0 260 H120 M400 260 H520" stroke={C.mint} strokeWidth={4} />
          </svg>
          {f >= sh - 8 && (
            <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Mark size={240} p={interpolate(f, [sh - 8, sh + 10], [0, 1], clamp)} glow={lock} />
            </AbsoluteFill>
          )}
        </div>
      </AbsoluteFill>
      {f >= sh && (
        <div style={{ position: 'absolute', top: 1610, left: PAD, right: PAD, display: 'flex', justifyContent: 'center', direction: 'rtl', transform: `scale(${lerp(f, sh, sh + 8, 1.4, 1, back)})` }}>
          <Tag bg={C.mint} color={BP} size={70}>والشاطر يضبطها لك</Tag>
        </div>
      )}
      <TitleBlock sheet={6} title="الدقة" />
    </Blueprint>
  );
};

/* ======================= 7. SERVICE ======================= */
const Service: React.FC = () => {
  const f = useCurrentFrame();
  const name = s2f(ST.name), ys = s2f(ST.yasdur);
  const items = [
    { t: ST.raf3b, w: 'تجهيز الرفع المساحي' },
    { t: ST.yutabi3, w: 'متابعة طلب القرار المساحي' },
  ];
  const prog = lerp(f, s2f(ST.yutabi3), ys, 0, 1, easeInOut);
  return (
    <Blueprint>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 190 }}>
        <div style={{ opacity: lerp(f, name - 6, name, 0, 1) }}>
          <Lockup scale={0.92} p={interpolate(f, [name - 6, name + 16], [0, 1], clamp)} textP={lerp(f, name + 2, name + 22, 0, 1)} />
        </div>
      </AbsoluteFill>
      {items.map((it, i) => {
        const at = s2f(it.t) - 3;
        if (f < at) return null;
        const p = lerp(f, at, at + 12, 0, 1);
        const chk = lerp(f, at + 12, at + 17, 0, 1, back);
        return (
          <div key={i} style={{ position: 'absolute', top: 560 + i * 220, right: PAD, left: PAD, opacity: p, transform: `translateX(${(1 - p) * 300}px)`, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl', border: `2px solid ${LINE}`, borderRadius: 26, padding: '30px 36px', background: 'rgba(6,21,74,0.8)' }}>
            <div style={{ width: 90, height: 90, borderRadius: 45, background: C.green, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})` }}>
              <IcCheck size={56} color="#fff" sw={7} />
            </div>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 54, color: '#fff' }}>{it.w}</span>
          </div>
        );
      })}
      {/* issuance progress */}
      {f >= s2f(ST.yutabi3) && (
        <div style={{ position: 'absolute', top: 1060, right: PAD, left: PAD, direction: 'rtl' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: AR, fontWeight: 700, fontSize: 34, color: C.mint, marginBottom: 14 }}>
            <span>حالة الطلب</span>
            <span style={{ color: prog >= 1 ? C.mint : '#fff' }}>{prog >= 1 ? 'صدر القرار ✓' : 'قيد المتابعة…'}</span>
          </div>
          <div style={{ height: 30, borderRadius: 15, border: `2px solid ${C.mint}`, overflow: 'hidden' }}>
            <div style={{ width: `${prog * 100}%`, height: '100%', background: `repeating-linear-gradient(135deg, ${C.green} 0 20px, ${C.mint} 20px 40px)`, marginRight: 0 }} />
          </div>
        </div>
      )}
      <TitleBlock sheet={7} title="الشاطر لخدمات الأعمال" />
    </Blueprint>
  );
};

/* ======================= 8. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const ib = s2f(ST.ibda), call = s2f(ST.ittasil), card = s2f(ST.card), fin = s2f(ST.finalHit);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const callP = lerp(f, call - 1, call + 8, 0, 1, back);
  return (
    <Blueprint>
      {f < call && (
        <div style={{ position: 'absolute', top: 360, right: PAD, left: PAD, opacity: 1 - lerp(f, call - 8, call - 1, 0, 1) }}>
          <Line at={ib} size={130} color="#fff">ابدأ مشروعك</Line>
          <div style={{ marginTop: 14, direction: 'rtl', textAlign: 'right' }}><Tag bg={C.mint} color={BP} size={150}>صح…</Tag></div>
        </div>
      )}
      {f >= call - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 140}px)` }}>
          <div style={{ marginTop: 280, transform: `scale(${callP})`, border: `4px solid ${C.mint}`, background: C.green, borderRadius: 24, padding: '22px 60px 34px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: `0 0 50px rgba(111,227,174,0.45)` }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 92, color: '#fff' }}>اتصل فينا اليوم</span>
            <IcPhone size={80} color="#fff" sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [call, call + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, call + 12, call + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
    </Blueprint>
  );
};

export const SurveyAd: React.FC = () => (
  <AbsoluteFill style={{ background: BP }}>
    <Range from={0} to={SCUTS.def}><Hook /></Range>
    <Range from={SCUTS.def} to={SCUTS.shows}><Definition /></Range>
    <Range from={SCUTS.shows} to={SCUTS.deed}><Shows /></Range>
    <Range from={SCUTS.deed} to={SCUTS.steps}><Deed /></Range>
    <Range from={SCUTS.steps} to={SCUTS.solution}><Steps /></Range>
    <Range from={SCUTS.solution} to={SCUTS.service}><Solution /></Range>
    <Range from={SCUTS.service} to={SCUTS.cta}><Service /></Range>
    <Range from={SCUTS.cta} to={SURVEY_DURATION}><Cta /></Range>
    <Watermark tone="light" />
    {Object.values(SCUTS).map((c) => <ScanWipe key={c} at={c} />)}
    <Grain opacity={0.05} />
  </AbsoluteFill>
);
export const _s = { shake, easeIn };
