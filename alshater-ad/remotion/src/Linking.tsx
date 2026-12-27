import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import { AR, BrandBg, C, Grain, Range, back, clamp, ease, easeInOut, lerp, s2f, shake } from './fx';
import { Mark, Wordmark } from './logo';
import { IcCheck, IcClock, IcDoc, IcGov, IcPhone } from './icons';
import { ContactCard } from './contact';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «ربط الرخص البلدية والرخص التشغيلية بالسجلات التجارية» — PUZZLE template.
   The commercial register is the centre jigsaw piece; the municipal and operational licences are pieces that
   float apart (hook), snap in (idea), break apart in red (problem) and lock together in green (solution).
   Transitions: a grid of tiles that flips in and out. Client screenshots are blurred (names, numbers, logo).
   VO: assets/linking/vo.mp3 (Rashed), one part at +0.25 s; music drop on «سجلك ورخصك» (25.83 s).
   ============================================================================================ */
const A = (v: number) => +(v + 0.25).toFixed(3);
export const LT = {
  // hook re-recorded (vo_hook.wav at 0.05 s, client pick «ب», IPA /ruxasˤak/): «رخصك التشغيلية، ومنها رخصتك البلدية… مربوطة بسجلك التجاري؟»
  rukhsa1: 0.2, rukhsa2: 1.65, marbuta: 3.72, sijillak: 4.3,
  rabt: A(5.253), yuwahhid: A(5.64), jihat: A(7.32), yarbut: A(8.72), muzawala: A(9.68), sijillak2: A(10.8),
  tashtarik: A(12.4), tijara: A(13.2), baladiyat: A(14.36), maniha: A(16.4),
  idha: A(19.0), tataarad: A(20.4), gharamat: A(21.84), tajdid: A(23.44),
  // solution + CTA re-recorded (client: «سجلك ورخصك» mispronounced): vo_sol.mp3 at 25.72 s, vo_cta.mp3 at 30.75 s
  sol: 25.88, khat: 27.28, shater: 28.76, yarbutha: 29.72,
  irbit: 30.96, alyawm: 31.71, utruk: 32.51, shater2: 33.91, end: 34.67,
  card: 35.6,
  final: 37.85,
};
export const LINKING_DURATION = s2f(39.6);
export const LCUTS = { idea: s2f(5.32), who: s2f(12.45), problem: s2f(19.1), solution: s2f(25.55), cta: s2f(30.6) };

const NAVY = C.navy;
const GREEN = C.green;
const MINT = C.mint;
const RED = '#e5484d';
const PAPER = '#eef4f1';
const PAD = 70;

/* ---------- jigsaw piece ---------- */
type Side = 0 | 1 | -1; // flat, tab out, socket in
const piecePath = (w: number, h: number, s: [Side, Side, Side, Side], r: number, o: number) => {
  const g = r * 0.8;
  const edge = (x0: number, y0: number, x1: number, y1: number, k: Side) => {
    if (!k) return `L ${x1} ${y1}`;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    const ux = (x1 - x0) / Math.hypot(x1 - x0, y1 - y0), uy = (y1 - y0) / Math.hypot(x1 - x0, y1 - y0);
    const ax = mx - ux * g, ay = my - uy * g, bx = mx + ux * g, by = my + uy * g;
    return `L ${ax} ${ay} A ${r} ${r} 0 1 ${k === 1 ? 1 : 0} ${bx} ${by} L ${x1} ${y1}`;
  };
  const [t, ri, b, l] = s;
  return `M ${o} ${o} ${edge(o, o, o + w, o, t)} ${edge(o + w, o, o + w, o + h, ri)} ${edge(o + w, o + h, o, o + h, b)} ${edge(o, o + h, o, o, l)} Z`;
};
const Piece: React.FC<{ w: number; h: number; sides: [Side, Side, Side, Side]; fill: string; stroke?: string; glow?: string; children?: React.ReactNode; r?: number }> = ({ w, h, sides, fill, stroke = 'rgba(255,255,255,0.35)', glow, children, r = 42 }) => {
  const o = r * 1.7;
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      <svg width={w + o * 2} height={h + o * 2} style={{ position: 'absolute', left: -o, top: -o, overflow: 'visible', filter: glow ? `drop-shadow(0 0 26px ${glow})` : 'drop-shadow(0 18px 30px rgba(4,11,46,0.28))' }}>
        <path d={piecePath(w, h, sides, r, o)} fill={fill} stroke={stroke} strokeWidth={5} strokeLinejoin="round" />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, direction: 'rtl', textAlign: 'center' }}>{children}</div>
    </div>
  );
};
const PLabel: React.FC<{ color: string; size?: number; children: React.ReactNode }> = ({ color, size = 44, children }) => (
  <span style={{ fontFamily: AR, fontWeight: 800, fontSize: size, color, lineHeight: 1.25, padding: '0 10px' }}>{children}</span>
);

/* the three-piece puzzle: municipal (right) · commercial register (centre) · operational (left)
   join 0 = apart, 1 = locked. mode tints the outlines. */
const Puzzle: React.FC<{ join: number; mode?: 'idle' | 'bad' | 'good'; wobble?: number; f: number; maxGap?: number; dark?: boolean }> = ({ join, mode = 'idle', wobble = 0, f, maxGap = 230, dark }) => {
  const gap = (1 - join) * maxGap;
  const stroke = mode === 'bad' ? RED : mode === 'good' ? MINT : 'rgba(255,255,255,0.35)';
  const glow = mode === 'good' ? 'rgba(111,227,174,0.85)' : mode === 'bad' ? 'rgba(229,72,77,0.55)' : undefined;
  const w1 = Math.sin(f / 6) * wobble, w2 = Math.cos(f / 7) * wobble;
  const H = 300;
  return (
    <div style={{ position: 'relative', width: 960, height: H }}>
      {/* centre: commercial register — sockets left & right */}
      <div style={{ position: 'absolute', left: 280, top: 0 }}>
        <Piece w={400} h={H} sides={[0, -1, 0, -1]} fill={dark ? '#1c3c9e' : NAVY} stroke={stroke} glow={glow}>
          <IcDoc size={86} color={MINT} sw={3.6} />
          <PLabel color="#fff" size={38}>السجل التجاري</PLabel>
        </Piece>
      </div>
      {/* right: municipal licence — tab into the register's right socket */}
      <div style={{ position: 'absolute', left: 680, top: 0, transform: `translate(${gap}px, ${w1 * 30}px) rotate(${(1 - join) * 10 + w1 * 6}deg)` }}>
        <Piece w={280} h={H} sides={[0, 0, 0, 1]} fill={GREEN} stroke={stroke} glow={glow}>
          <PLabel color="rgba(255,255,255,0.8)" size={30}>رخصة تشغيلية</PLabel>
          <PLabel color="#fff" size={46}>البلدية</PLabel>
        </Piece>
      </div>
      {/* left: operational licence — tab into the register's left socket */}
      <div style={{ position: 'absolute', left: 0, top: 0, transform: `translate(${-gap}px, ${w2 * 30}px) rotate(${-(1 - join) * 10 + w2 * 6}deg)` }}>
        <Piece w={280} h={H} sides={[0, 1, 0, 0]} fill={MINT} stroke={stroke} glow={glow}>
          <PLabel color="rgba(8,24,84,0.75)" size={30}>رخص تشغيلية</PLabel>
          <PLabel color={NAVY} size={46}>أخرى</PLabel>
        </Piece>
      </div>
    </div>
  );
};

const BrowserShot: React.FC<{ src: string; width: number; label: string; p: number }> = ({ src, width, label, p }) => (
  <div style={{ width, transform: `translateY(${(1 - p) * 500}px) rotate(${(1 - p) * -6}deg)`, opacity: Math.min(1, p * 2) }}>
    <div style={{ borderRadius: 20, overflow: 'hidden', background: '#fff', boxShadow: '0 30px 70px rgba(4,11,46,0.35)', border: '2px solid rgba(8,24,84,0.08)' }}>
      <div style={{ height: 38, background: '#e9edf5', display: 'flex', alignItems: 'center', gap: 10, padding: '0 18px' }}>
        {['#ff6058', '#ffbd2e', '#28c840'].map((c) => <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
      </div>
      <Img src={staticFile(src)} style={{ width: '100%', display: 'block' }} />
    </div>
    <div style={{ marginTop: -22, display: 'flex', justifyContent: 'flex-end', paddingRight: 24, direction: 'rtl' }}>
      <Tag bg={GREEN} size={32}>{label}</Tag>
    </div>
  </div>
);

/* ======================= 1. HOOK — pieces float apart ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const mb = s2f(LT.marbuta);
  const enter = lerp(f, 0, 22, 0, 1, back);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <Dots dark />
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={s2f(LT.rukhsa1) - 3} size={88} color="#fff">رخصك التشغيلية،</Line>
        <Line at={s2f(LT.rukhsa2) - 3} size={80} color={MINT}>ومنها رخصتك البلدية…</Line>
      </div>
      <div style={{ position: 'absolute', top: 820, left: 60, transform: `scale(${(0.6 + enter * 0.4) * 0.86})`, transformOrigin: 'center', opacity: Math.min(1, enter * 2) }}>
        <Puzzle join={f >= mb ? 0.25 + Math.max(0, Math.sin((f - mb) / 4)) * 0.12 : 0} wobble={1} f={f} maxGap={120} dark />
      </div>
      {f >= mb - 3 && (
        <div style={{ position: 'absolute', top: 1360, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, mb - 3, mb + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={GREEN} size={84}>مربوطة بسجلك التجاري؟</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* dotted paper */
const Dots: React.FC<{ dark?: boolean }> = ({ dark }) => (
  <AbsoluteFill style={{ backgroundImage: `radial-gradient(${dark ? 'rgba(111,227,174,0.14)' : 'rgba(8,24,84,0.10)'} 3px, transparent 3px)`, backgroundSize: '48px 48px' }} />
);

/* ======================= 2. IDEA — the pieces snap in ======================= */
const Idea: React.FC = () => {
  const f = useCurrentFrame();
  const rb = s2f(LT.rabt), yb = s2f(LT.yarbut);
  const join = lerp(f, rb - 2, rb + 10, 0.1, 1, back);
  const g1 = 1 - lerp(f, yb - 8, yb - 1, 0, 1);
  const shot = lerp(f, yb, yb + 16, 0, 1, back);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Dots />
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD, height: 300 }}>
        {f < yb && (
          <div style={{ opacity: g1 }}>
            <Line at={rb - 3} size={76} color={NAVY}>الربط يوحّد بيانات نشاطك</Line>
            <Line at={s2f(LT.jihat) - 3} size={76} color={GREEN}>عند الجهات الحكومية</Line>
          </div>
        )}
        {f >= yb - 2 && (
          <div style={{ position: 'absolute', inset: 0 }}>
            <Line at={yb - 2} size={70} color={NAVY}>ويربط ترخيص مزاولة النشاط</Line>
            <Line at={s2f(LT.sijillak2) - 3} size={70} color={GREEN}>بسجلك التجاري</Line>
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', top: 600, left: 60, transform: `scale(${0.92 - shot * 0.12})`, transformOrigin: 'center top' }}>
        <Puzzle join={join} mode={join > 0.97 ? 'good' : 'idle'} f={f} />
      </div>
      {f >= yb && (
        <div style={{ position: 'absolute', top: 1010, left: 70 }}>
          <BrowserShot src="linking/s1_blurred.jpg" width={940} label="نموذج من منصة الربط" p={shot} />
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 3. WHO — three interlocking authority pieces ======================= */
const Who: React.FC = () => {
  const f = useCurrentFrame();
  const items: { t: number; w: string; fill: string; ink: string; sides: [Side, Side, Side, Side] }[] = [
    { t: LT.tijara, w: 'وزارة التجارة', fill: NAVY, ink: '#fff', sides: [0, 0, 1, 0] },
    { t: LT.baladiyat, w: 'وزارة البلديات والإسكان', fill: GREEN, ink: '#fff', sides: [-1, 0, 1, 0] },
    { t: LT.maniha, w: 'الجهات المانحة للرخص التشغيلية', fill: '#fff', ink: NAVY, sides: [-1, 0, 0, 0] },
  ];
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Dots />
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD }}>
        <Line at={s2f(LT.tashtarik) - 3} size={84} color={NAVY}>وتشترك فيه</Line>
      </div>
      {items.map((it, i) => {
        const at = s2f(it.t) - 5;
        if (f < at) return null;
        const p = lerp(f, at, at + 12, 0, 1, back);
        return (
          <div key={i} style={{ position: 'absolute', left: 90, top: 520 + i * 262, transform: `translateY(${(1 - p) * -260}px)`, opacity: Math.min(1, p * 2) }}>
            <Piece w={900} h={260} sides={it.sides} fill={it.fill} stroke={i === 2 ? 'rgba(8,24,84,0.15)' : 'rgba(255,255,255,0.3)'} r={40}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 28, direction: 'rtl' }}>
                <IcGov size={96} color={i === 2 ? GREEN : MINT} sw={3.4} />
                <PLabel color={it.ink} size={i === 2 ? 50 : 60}>{it.w}</PLabel>
              </div>
            </Piece>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ======================= 4. PROBLEM — the puzzle breaks apart ======================= */
const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const id = s2f(LT.idha), ta = s2f(LT.tataarad), gh = s2f(LT.gharamat), tj = s2f(LT.tajdid);
  const join = 1 - lerp(f, id + 14, id + 30, 0, 0.8, easeInOut);
  const rows = [
    { at: ta, el: <Tag bg={RED} size={70}>بياناتك تتعارض</Tag>, ic: null as React.ReactNode },
    { at: gh, el: <Tag bg="#fff" color={RED} size={70}>وتتعرّض للغرامات</Tag>, ic: null as React.ReactNode },
    { at: tj, el: <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 68, color: '#fff' }}>وتجديد سجلك يتعطّل</span>, ic: <div style={{ width: 100, height: 100, borderRadius: 50, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcClock size={70} color="#fff" sw={4.5} t={f / 2} /></div> },
  ];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 35% at 50% 40%, rgba(229,72,77,0.35), rgba(0,0,0,0) 70%)', opacity: lerp(f, id + 10, id + 24, 0, 1) }} />
      <Dots dark />
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD }}>
        <Line at={id - 2} size={96} color="#fff">وإذا ما ربطتها…</Line>
      </div>
      <div style={{ position: 'absolute', top: 520, left: 60, transform: `${shake(f, ta, 12, 14)} scale(0.85)`, transformOrigin: 'center top' }}>
        <Puzzle join={join} mode={f >= id + 14 ? 'bad' : 'good'} wobble={f >= id + 14 ? 0.6 : 0} f={f} maxGap={140} dark />
      </div>
      <div style={{ position: 'absolute', top: 960, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 46, alignItems: 'flex-start', direction: 'rtl' }}>
        {rows.map((r, i) => {
          if (f < r.at - 3) return null;
          const p = lerp(f, r.at - 3, r.at + 7, 0, 1, back);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', transform: `scale(${0.6 + p * 0.4})`, transformOrigin: 'right center', opacity: Math.min(1, p * 2) }}>
              {r.ic}
              {r.el}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 5. SOLUTION (drop on «سجلك ورخصك») ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const so = s2f(LT.sol), kh = s2f(LT.khat), sh = s2f(LT.shater);
  const join = lerp(f, so - 4, so + 8, 0.2, 1, back);
  const shot = lerp(f, kh + 4, kh + 20, 0, 1, back);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Dots />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 25% at 50% 33%, rgba(111,227,174,0.45), rgba(0,0,0,0) 70%)', opacity: lerp(f, so, so + 10, 0, 1) }} />
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD }}>
        <Line at={so - 3} size={90} color={NAVY}>رخصتك وسجلك</Line>
        <Line at={kh - 3} size={90} color={GREEN}>على خط واحد…</Line>
      </div>
      <div style={{ position: 'absolute', top: 560, left: 60, transform: 'scale(0.8)', transformOrigin: 'center top' }}>
        <Puzzle join={join} mode={join > 0.97 ? 'good' : 'idle'} f={f} />
        {join > 0.97 && (
          <div style={{ position: 'absolute', left: 430, top: -60, width: 100, height: 100, borderRadius: 50, background: GREEN, border: '6px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(f, so + 8, so + 16, 0, 1, back)})` }}>
            <IcCheck size={64} color="#fff" sw={7} />
          </div>
        )}
      </div>
      {f >= kh + 4 && (
        <div style={{ position: 'absolute', top: 890, left: 110 }}>
          <BrowserShot src="linking/s3_blurred.jpg" width={860} label="نموذج ربط مكتمل" p={shot} />
        </div>
      )}
      {f >= sh - 8 && (
        <div style={{ position: 'absolute', top: 1400, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl' }}>
          <div style={{ background: '#fff', borderRadius: 34, padding: 16, boxShadow: '0 16px 40px rgba(8,24,84,0.15)' }}>
            <Mark size={150} p={interpolate(f, [sh - 8, sh + 10], [0, 1], clamp)} arrowColor={NAVY} />
          </div>
          <div style={{ transform: `scale(${lerp(f, sh - 3, sh + 7, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
            <Tag bg={NAVY} size={70}>والشاطر يربطها لك</Tag>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 6. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const ir = s2f(LT.irbit), ut = s2f(LT.utruk), card = s2f(LT.card), fin = s2f(LT.final);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const bp = lerp(f, ut - 2, ut + 8, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < ut && (
        <div style={{ position: 'absolute', top: 440, right: PAD, left: PAD, opacity: 1 - lerp(f, ut - 8, ut - 1, 0, 1) }}>
          <Line at={ir - 2} size={120} color="#fff">اربط رخصتك</Line>
          <Line at={s2f(LT.alyawm) - 4} size={130} color={MINT}>اليوم…</Line>
        </div>
      )}
      {f >= ut - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${bp})`, background: '#fff', borderRadius: 99, padding: '22px 50px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 62, color: NAVY, whiteSpace: 'nowrap' }}>واترك المتابعة على الشاطر</span>
            <IcPhone size={62} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [ut, ut + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, ut + 12, ut + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
    </AbsoluteFill>
  );
};

/* ---------- chrome: title + source ---------- */
const isDark = (f: number) => f < LCUTS.idea || (f >= LCUTS.problem && f < LCUTS.solution) || f >= LCUTS.cta;
const Chrome: React.FC = () => {
  const f = useCurrentFrame();
  const dark = isDark(f);
  const inP = lerp(f, LCUTS.idea - 4, LCUTS.idea + 10, 0, 1);
  const hide = f >= s2f(LT.card) - 6 ? lerp(f, s2f(LT.card) - 6, s2f(LT.card) + 4, 1, 0) : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {f >= LCUTS.idea - 4 && (
        <div style={{ position: 'absolute', top: 64, right: PAD, left: PAD, display: 'flex', direction: 'rtl', opacity: inP * hide, transform: `translateY(${(1 - inP) * -40}px)` }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '10px 26px 16px', borderRadius: 22, background: dark ? 'rgba(255,255,255,0.08)' : '#fff', border: dark ? '1.5px solid rgba(255,255,255,0.18)' : 'none', boxShadow: dark ? 'none' : '0 8px 24px rgba(8,24,84,0.08)' }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: GREEN, marginTop: 18 }} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32, lineHeight: 1.35, color: dark ? '#fff' : NAVY }}>ربط الرخص البلدية والرخص التشغيلية<br />بالسجلات التجارية</span>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 64, right: PAD, left: 300, direction: 'rtl', textAlign: 'right', opacity: 0.85 * hide, fontFamily: AR, fontWeight: 700, fontSize: 26, lineHeight: 1.4, color: dark ? 'rgba(255,255,255,0.75)' : 'rgba(8,24,84,0.6)' }}>
        المصدر: وزارة التجارة · المركز السعودي للأعمال · منصة بلدي
      </div>
    </AbsoluteFill>
  );
};

/* ---------- transition: a grid of tiles flips in (navy/green) and out ---------- */
const Tiles: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = 10;
  if (f < at - d || f > at + d) return null;
  const cols = 6, rows = 10, w = 1080 / cols, h = 1920 / rows;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: cols * rows }).map((_, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        const delay = ((cols - 1 - c) + r) * 0.5; // sweeps from top-right (RTL)
        const p = f < at ? clampN((f - (at - d) - delay * 0.5) / (d * 0.6)) : 1 - clampN((f - at - delay * 0.5) / (d * 0.6));
        return <div key={i} style={{ position: 'absolute', left: c * w, top: r * h, width: w + 1, height: h + 1, background: (c + r) % 2 ? NAVY : '#0d2470', transform: `scale(${ease(p)})`, borderRadius: (1 - p) * 30 }} />;
      })}
    </AbsoluteFill>
  );
};
const clampN = (v: number) => Math.max(0, Math.min(1, v));

const WM: React.FC = () => {
  const f = useCurrentFrame();
  return <Watermark tone={isDark(f) ? 'light' : 'dark'} />;
};

export const LinkingAd: React.FC = () => (
  <AbsoluteFill style={{ background: NAVY }}>
    <Range from={0} to={LCUTS.idea}><Hook /></Range>
    <Range from={LCUTS.idea} to={LCUTS.who}><Idea /></Range>
    <Range from={LCUTS.who} to={LCUTS.problem}><Who /></Range>
    <Range from={LCUTS.problem} to={LCUTS.solution}><Problem /></Range>
    <Range from={LCUTS.solution} to={LCUTS.cta}><Solution /></Range>
    <Range from={LCUTS.cta} to={LINKING_DURATION}><Cta /></Range>
    <WM />
    <Chrome />
    {Object.values(LCUTS).map((c) => <Tiles key={c} at={c} />)}
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
