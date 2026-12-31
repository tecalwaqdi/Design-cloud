import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/700.css';
import { AR, BrandBg, C, EN, Grain, back, clamp, ease, easeInOut, lerp, s2f } from './fx';
import { Mark, Wordmark } from './logo';
import { IcCheck, IcPhone } from './icons';
import { ContactCard } from './contact';
import { CONTACT } from './data';
import { Line, Tag } from './AnnualEditorial';
import { IcCode, IcHeart, IcMega } from './Launch';
import { Watermark } from './watermark';

/* ============================================================================================
   «نهاية 2026 — شكراً لعملائنا» — CALENDAR template.
   The whole video is a desk calendar: spiral binding fixed at the top, every scene is a page that tears up
   (rotateX around the top edge) to reveal the next. Hook: month pages flip; achievements: 12 months get
   checked + «+40 جهة» counter; new departments: two sticky notes pinned; thanks: a greeting card;
   new year: flip-clock 202[6→7] on the music drop with chevron confetti; solution: brand mark; CTA + card.
   VO: assets/newyear/vo.mp3 (Raed) in seven parts, each shifted by OFF[k] (breaths between sections).
   ============================================================================================ */
const OFF = [0.3, 0.5, 0.68, 1.0, 1.62, 2.18, 2.62];
const P = (k: number) => (v: number) => +(v + OFF[k]).toFixed(3);
const [p0, p1, p2, p3, p4, p5, p6] = OFF.map((_, k) => P(k));
export const NT = {
  alfain: p0(0.069), sana: p0(1.84),
  sana2: p1(3.693), injazat: p1(4.48), khadamna: p1(5.44), maa: p1(7.84), arbain: p1(8.96), jiha: p1(9.36),
  atlaqna: p2(9.907), barmajiyat: p2(11.68), taswiq: p2(13.36),
  kul: p3(14.773), bithiqa: p3(15.76), shukran: p3(16.8), likul: p3(17.32),
  alfain2: p4(19.04), sana3: p4(20.72), wahna: p4(21.76),
  lianna: p5(23.26), najah: p5(24.667),
  kul2: p6(25.57), min: p6(26.96), end: p6(27.92),
  card: 31.5,
  final: 34.68,
};
export const NEWYEAR_DURATION = s2f(36.4);
export const NCUTS = { ach: s2f(3.7), dept: s2f(10.4), thanks: s2f(15.42), year: s2f(20.3), sol: s2f(25.05), cta: s2f(27.75) };

const NAVY = C.navy;
const GREEN = C.green;
const MINT = C.mint;
const PAPER = '#f3f1ea';
const PAD = 80;
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

const PaperBg: React.FC = () => (
  <AbsoluteFill style={{ background: PAPER }}>
    <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(8,24,84,0.06) 2px, transparent 2px)', backgroundSize: '100% 72px', backgroundPosition: '0 150px' }} />
    <div style={{ position: 'absolute', top: 0, bottom: 0, right: 110, width: 3, background: 'rgba(59,173,127,0.35)' }} />
  </AbsoluteFill>
);

const MonthPage: React.FC<{ m: number }> = ({ m }) => (
  <div style={{ position: 'absolute', inset: 0, background: '#fff' }}>
    <div style={{ height: 210, background: m % 2 ? GREEN : NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 110, color: '#fff' }}>{MONTHS[m]}</span>
    </div>
    <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 200, color: NAVY, textAlign: 'center', marginTop: 40, lineHeight: 1 }}>2026</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 18, padding: '50px 60px 0' }}>
      {Array.from({ length: 28 }).map((_, i) => (
        <div key={i} style={{ height: 44, borderRadius: 12, background: random(`d${m}-${i}`) > 0.72 ? MINT : 'rgba(8,24,84,0.1)' }} />
      ))}
    </div>
  </div>
);

/* ======================= 1. HOOK — the 2026 calendar flips through the year ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const inP = lerp(f, 0, 18, 0, 1, back);
  const m = Math.min(11, Math.floor(Math.max(0, f - 6) / 6.2));
  const flip = ((Math.max(0, f - 6)) % 6.2) / 6.2;
  return (
    <AbsoluteFill>
      <BrandBg />
      <div style={{ position: 'absolute', top: 170, right: PAD, left: PAD }}>
        <Line at={s2f(NT.alfain) - 3} size={150} color="#fff" style={{ fontFamily: EN }}><span style={{ fontFamily: AR }}>2026…</span></Line>
        <Line at={s2f(NT.sana) - 3} size={92} color={MINT}>سنة ما ننساها</Line>
      </div>
      <div style={{ position: 'absolute', top: 700, left: 160, width: 760, height: 860, transform: `scale(${inP})`, transformOrigin: '50% 0' }}>
        <div style={{ position: 'absolute', inset: 0, background: '#fff', borderRadius: 40, boxShadow: '0 40px 90px rgba(0,0,0,0.45)' }} />
        {m < 11 && <div style={{ position: 'absolute', inset: 0, borderRadius: 40, overflow: 'hidden' }}><MonthPage m={m + 1} /></div>}
        <div style={{ position: 'absolute', inset: 0, borderRadius: 40, overflow: 'hidden', transform: m < 11 ? `perspective(1800px) rotateX(${-flip * 80}deg)` : undefined, transformOrigin: '50% 0', backfaceVisibility: 'hidden', boxShadow: flip > 0 && m < 11 ? '0 30px 60px rgba(0,0,0,0.3)' : 'none' }}>
          <MonthPage m={m} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 2. ACHIEVEMENTS — every month gets a check ======================= */
const Achievements: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(NT.injazat), b = s2f(NT.jiha);
  const ma = s2f(NT.maa), ar = s2f(NT.arbain);
  const n = Math.round(interpolate(f, [ma, ar + 6], [0, 40], { ...clamp, easing: ease }));
  return (
    <AbsoluteFill>
      <PaperBg />
      <div style={{ position: 'absolute', top: 160, right: PAD, left: PAD }}>
        <Line at={s2f(NT.sana2) - 3} size={88} color={NAVY}>سنة كاملة من الإنجازات…</Line>
        <Line at={s2f(NT.khadamna) - 3} size={62} color={GREEN}>خدمناكم فيها في معاملات كثيرة،</Line>
      </div>
      <div style={{ position: 'absolute', top: 560, left: PAD, right: PAD, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 26, direction: 'rtl' }}>
        {MONTHS.map((mo, i) => {
          const t = a + ((b - a) * i) / 11;
          const inP = lerp(f, s2f(NT.sana2) + i * 1.2, s2f(NT.sana2) + i * 1.2 + 10, 0, 1, back);
          const chk = lerp(f, t, t + 8, 0, 1, back);
          return (
            <div key={i} style={{ position: 'relative', height: 150, borderRadius: 26, background: chk > 0.5 ? NAVY : '#fff', boxShadow: '0 10px 26px rgba(8,24,84,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${inP})`, transition: 'none' }}>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 46, color: chk > 0.5 ? '#fff' : NAVY }}>{mo}</span>
              <div style={{ position: 'absolute', top: -16, left: -12, width: 64, height: 64, borderRadius: 32, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})`, boxShadow: '0 6px 16px rgba(0,0,0,0.25)' }}>
                <IcCheck size={40} color="#fff" sw={5} />
              </div>
            </div>
          );
        })}
      </div>
      {f >= ma - 4 && (
        <div style={{ position: 'absolute', top: 1340, right: PAD, left: PAD, direction: 'rtl' }}>
          <Line at={ma - 3} size={60} color={NAVY}>ومع أكثر من أربعين جهة</Line>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 24, direction: 'rtl', transform: `scale(${lerp(f, ma, ma + 10, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
            <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 220, color: GREEN, lineHeight: 1, direction: 'ltr' }}>+{n}</span>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 110, color: NAVY }}>جهة</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 3. NEW DEPARTMENTS — two sticky notes pinned ======================= */
const Note: React.FC<{ at: number; bg: string; ink: string; rot: number; icon: React.ReactNode; text: string; top: number }> = ({ at, bg, ink, rot, icon, text, top }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at - 4, at + 10, 0, 1, back);
  if (f < at - 4) return null;
  return (
    <div style={{ position: 'absolute', top, left: 130, right: 130, height: 330, background: bg, borderRadius: 18, transform: `translateY(${(1 - p) * -500}px) rotate(${rot * p}deg)`, opacity: Math.min(1, p * 2), boxShadow: '0 30px 60px rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, direction: 'rtl', padding: '0 50px' }}>
      <div style={{ position: 'absolute', top: -22, left: '50%', marginLeft: -22, width: 44, height: 44, borderRadius: 22, background: '#e0483e', boxShadow: '0 6px 12px rgba(0,0,0,0.35)' }} />
      <div style={{ position: 'absolute', top: 26, right: 30 }}><Tag bg={NAVY} size={36}>جديد</Tag></div>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: ink, lineHeight: 1.3, textAlign: 'right' }}>{text}</span>
      {icon}
    </div>
  );
};
const Departments: React.FC = () => (
  <AbsoluteFill>
    <BrandBg />
    <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
      <Line at={s2f(NT.atlaqna) - 3} size={96} color="#fff">وأطلقنا قسمين جداد:</Line>
    </div>
    <Note at={s2f(NT.barmajiyat)} bg={GREEN} ink="#fff" rot={-3} icon={<IcCode size={130} color="#fff" sw={4} />} text="البرمجيات والتطوير،" top={620} />
    <Note at={s2f(NT.taswiq)} bg={MINT} ink={NAVY} rot={3} icon={<IcMega size={130} color={NAVY} sw={4} />} text="والتسويق الرقمي" top={1080} />
  </AbsoluteFill>
);

/* ======================= 4. THANKS — a greeting card ======================= */
const Thanks: React.FC = () => {
  const f = useCurrentFrame();
  const sh = s2f(NT.shukran);
  const open = lerp(f, 0, 16, 0, 1, easeInOut);
  const beat = 1 + Math.max(0, Math.sin((f - sh) / 5)) * 0.06 * (f > sh ? 1 : 0);
  return (
    <AbsoluteFill>
      <PaperBg />
      <div style={{ position: 'absolute', top: 170, right: PAD, left: PAD }}>
        <Line at={s2f(NT.kul) - 3} size={84} color={NAVY}>وكل هذا… <span style={{ color: GREEN }}>بثقتكم.</span></Line>
      </div>
      <div style={{ position: 'absolute', top: 480, left: 110, right: 110, height: 1080, borderRadius: 44, background: '#fff', border: `6px solid ${NAVY}`, boxShadow: '0 40px 90px rgba(8,24,84,0.25)', transform: `perspective(2000px) rotateY(${(1 - open) * -80}deg)`, transformOrigin: '100% 50%', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 90 }}>
        <div style={{ transform: `scale(${lerp(f, 10, 24, 0, 1, back) * beat})` }}>
          <IcHeart size={240} color={GREEN} sw={4} />
        </div>
        <div style={{ marginTop: 40, width: '100%', padding: '0 70px', boxSizing: 'border-box' }}>
          <Line at={sh - 3} size={170} color={GREEN} style={{ textAlign: 'center' }}><span style={{ display: 'block', textAlign: 'center' }}>شكراً</span></Line>
          <Line at={s2f(NT.likul) - 3} size={70} color={NAVY} style={{ textAlign: 'center' }}><span style={{ display: 'block', textAlign: 'center' }}>لكل عميل وثق فينا</span></Line>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 5. NEW YEAR — flip clock 202[6→7] on the drop ======================= */
const Digit: React.FC<{ v: React.ReactNode; hi?: boolean }> = ({ v, hi }) => (
  <div style={{ position: 'relative', width: 200, height: 290, borderRadius: 30, background: hi ? GREEN : '#fff', boxShadow: '0 24px 50px rgba(0,0,0,0.45)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: 4, background: 'rgba(0,0,0,0.12)', zIndex: 2 }} />
    {v}
  </div>
);
const Year: React.FC = () => {
  const f = useCurrentFrame();
  const d = s2f(NT.alfain2);
  const roll = lerp(f, d - 2, d + 12, 0, 1, back);
  const num = (t: string, c: string) => <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 230, color: c, lineHeight: 1 }}>{t}</span>;
  return (
    <AbsoluteFill>
      <BrandBg />
      {/* chevron confetti */}
      {f >= d && Array.from({ length: 34 }).map((_, i) => {
        const t = (f - d) / 30;
        const ang = random(`a${i}`) * Math.PI * 2, sp = 500 + random(`s${i}`) * 700;
        const x = 540 + Math.cos(ang) * sp * Math.min(t, 1.2), y = 760 + Math.sin(ang) * sp * Math.min(t, 1.2) + t * t * 260;
        return (
          <svg key={i} width={70} height={46} viewBox="0 0 70 46" style={{ position: 'absolute', left: x - 35, top: y - 23, transform: `rotate(${random(`r${i}`) * 360 + t * 200}deg)`, opacity: Math.max(0, 1 - t / 2.4) }}>
            <path d="M6 40 L35 8 L64 40" fill="none" stroke={i % 2 ? MINT : GREEN} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        );
      })}
      <div style={{ position: 'absolute', top: 280, right: PAD, left: PAD }}>
        <Line at={d - 3} size={70} color={MINT}>وألفين وسبعة وعشرين…</Line>
      </div>
      <div style={{ position: 'absolute', top: 620, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 24, direction: 'ltr', transform: `scale(${lerp(f, 0, 14, 0.8, 1, back)})` }}>
        <Digit v={num('2', NAVY)} />
        <Digit v={num('0', NAVY)} />
        <Digit v={num('2', NAVY)} />
        <Digit hi={roll > 0.5} v={
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: `translateY(${-roll * 290}px)` }}>
            <div style={{ height: 290, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{num('6', NAVY)}</div>
            <div style={{ height: 290, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{num('7', '#fff')}</div>
          </div>
        } />
      </div>
      <div style={{ position: 'absolute', top: 1060, right: PAD, left: PAD }}>
        <Line at={s2f(NT.sana3) - 3} size={110} color="#fff">سنة جديدة،</Line>
      </div>
      {f >= s2f(NT.wahna) - 3 && (
        <div style={{ position: 'absolute', top: 1290, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, s2f(NT.wahna) - 3, s2f(NT.wahna) + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={GREEN} size={84}>واحنا معاكم فيها</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 6. SOLUTION — «لأن نجاحكم… نجاح لنا» ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const nj = s2f(NT.najah);
  return (
    <AbsoluteFill>
      <BrandBg />
      <div style={{ position: 'absolute', top: 320, right: PAD, left: PAD }}>
        <Line at={s2f(NT.lianna) - 3} size={120} color="#fff">لأن نجاحكم…</Line>
      </div>
      {f >= nj - 3 && (
        <div style={{ position: 'absolute', top: 560, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, nj - 3, nj + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={GREEN} size={120}>نجاح لنا</Tag>
        </div>
      )}
      <div style={{ position: 'absolute', top: 960, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <Mark size={420} p={lerp(f, 4, 28, 0, 1)} glow={0.9} arrowLift={f >= nj ? lerp(f, nj, nj + 10, 0, 18, back) : 0} />
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 7. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const mn = s2f(NT.min), card = s2f(NT.card), fin = s2f(NT.final);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const bp = lerp(f, mn - 2, mn + 8, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < mn + 4 && (
        <div style={{ position: 'absolute', top: 480, right: PAD, left: PAD, opacity: 1 - lerp(f, mn - 3, mn + 4, 0, 1) }}>
          <Line at={s2f(NT.kul2) - 3} size={120} color="#fff">كل عام وأنتم</Line>
          <Line at={s2f(NT.kul2) + 6} size={140} color={MINT}>بخير…</Line>
        </div>
      )}
      {f >= mn - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 210}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${bp})`, background: '#fff', borderRadius: 99, padding: '22px 56px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: NAVY, whiteSpace: 'nowrap' }}>من الشاطر</span>
            <IcPhone size={66} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.42})`, transformOrigin: '50% 0' }}>
            <Mark size={300} p={interpolate(f, [mn, mn + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, mn + 12, mn + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={940} row={CONTACT.departments} />
    </AbsoluteFill>
  );
};

/* ---------- transition: calendar page tears up around the top edge ---------- */
const SCENES: { from: number; to: number; el: React.ReactNode; light?: boolean }[] = [
  { from: 0, to: NCUTS.ach, el: <Hook /> },
  { from: NCUTS.ach, to: NCUTS.dept, el: <Achievements />, light: true },
  { from: NCUTS.dept, to: NCUTS.thanks, el: <Departments /> },
  { from: NCUTS.thanks, to: NCUTS.year, el: <Thanks />, light: true },
  { from: NCUTS.year, to: NCUTS.sol, el: <Year /> },
  { from: NCUTS.sol, to: NCUTS.cta, el: <Solution /> },
  { from: NCUTS.cta, to: NEWYEAR_DURATION, el: <Cta /> },
];
const D = 12;
const Page: React.FC<{ from: number; to: number; last: boolean; children: React.ReactNode }> = ({ from, to, last, children }) => {
  const f = useCurrentFrame();
  if (f < from - D || f >= to) return null;
  const tear = last ? 0 : lerp(f, to - D, to, 0, 1, easeInOut);
  return (
    <AbsoluteFill style={{ transform: tear > 0 ? `perspective(2600px) rotateX(${-tear * 100}deg)` : undefined, transformOrigin: '50% 0', backfaceVisibility: 'hidden', boxShadow: tear > 0 ? '0 50px 120px rgba(0,0,0,0.6)' : 'none', overflow: 'hidden' }}>
      {children}
      {tear > 0 && <AbsoluteFill style={{ background: `rgba(0,0,0,${tear * 0.45})` }} />}
    </AbsoluteFill>
  );
};
const Rings: React.FC = () => (
  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 80, display: 'flex', justifyContent: 'space-evenly', padding: '0 120px', zIndex: 20 }}>
    {Array.from({ length: 9 }).map((_, i) => (
      <div key={i} style={{ position: 'relative', width: 26, height: 80 }}>
        <div style={{ position: 'absolute', bottom: 4, left: 2, width: 22, height: 22, borderRadius: 11, background: 'rgba(0,0,0,0.45)' }} />
        <div style={{ position: 'absolute', top: -20, left: 4, width: 18, height: 86, borderRadius: 9, background: 'linear-gradient(90deg,#8d97b0,#eef1f7 45%,#7b86a3)', boxShadow: '0 4px 8px rgba(0,0,0,0.35)' }} />
      </div>
    ))}
  </div>
);
const WM: React.FC = () => {
  const f = useCurrentFrame();
  const s = SCENES.find((x) => f >= x.from && f < x.to);
  return <Watermark tone={s?.light ? 'dark' : 'light'} />;
};

export const NewYearAd: React.FC = () => (
  <AbsoluteFill style={{ background: '#030820' }}>
    {[...SCENES].map((s, i) => ({ s, i })).reverse().map(({ s, i }) => (
      <Page key={i} from={s.from} to={s.to} last={i === SCENES.length - 1}>{s.el}</Page>
    ))}
    <WM />
    <Rings />
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
