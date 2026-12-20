import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, BrandBg, C, EN, Grain, Range, back, clamp, ease, easeInOut, lerp, s2f, shake } from './fx';
import { Mark, Wordmark } from './logo';
import { IcCheck, IcClock, IcGov, IcKey, IcPhone } from './icons';
import { ContactCard } from './contact';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «من هو المستفيد الحقيقي في الشركة؟» — REGISTRY template: the company file. A running title header,
   a cap-table donut, person cards, a disclosure form that fills in, a fine stamp; transitions are a
   vertical «file tab» shutter. Source line «المصدر: وزارة التجارة» (text only, no ministry logo).
   VO: assets/beneficial/vo.mp3 (voice: Rashed). Part 1 at +0.25 s; part 2 (from «بياناتك») at +1.276 s
   so «بياناتك» lands on the music drop (26.03 s).
   ============================================================================================ */
const A = (v: number) => +(v + 0.25).toFixed(3);
const B = (v: number) => +(v + 1.276).toFixed(3);
export const BT = {
  man: A(0.08), mustafid: A(0.48), sharikatak: A(1.84), wahal: A(2.92), afsaht: A(3.28),
  def: A(4.533), kul: A(6.0), khamsa: A(7.04), bilmiya: A(7.84), akthar: A(8.64), ras: A(9.16), yatahakkam: A(10.32), qarar: A(11.08),
  mumkin: A(12.2), mudir: A(12.84), udw: A(13.72), mustathmir: A(15.12),
  alyoum: A(16.2), kulsh: A(17.08), mulzama: A(17.92), tifsih: A(18.48), ma3ada: A(19.44), mudraja: A(19.84), souq: A(20.36),
  itha: A(21.6), afsaht2: A(22.04), gharama: A(22.96), sharika: A(23.64),
  bayanatak: B(24.754), daqiqa: B(25.12), ifsahak: B(25.92), waqtih: B(26.76), ma3: B(27.44), shater: B(27.6),
  la: B(28.4), gharama2: B(29.0), ibda: B(29.92), ifsahak2: B(30.2), shater2: B(30.88), end: B(31.6),
  card: 34.1,
  final: 38.05,
};
export const BENEFICIAL_DURATION = s2f(39.5);
export const BCUTS = { def: s2f(4.45), who: s2f(12.3), oblig: s2f(16.3), problem: s2f(21.65), solution: s2f(25.75), cta: s2f(29.5) };

const NAVY = C.navy;
const GREEN = C.green;
const RED = '#e5484d';
const PAPER = '#f5f6f9';
const PAD = 70;

/* light «paper» page with a fine registry ruling */
const Paper: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: PAPER }}>
    <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(8,24,84,0.05) 2px, transparent 2px)', backgroundSize: '100% 56px' }} />
    <div style={{ position: 'absolute', top: 0, bottom: 0, right: 46, width: 3, background: 'rgba(59,173,127,0.35)' }} />
    {children}
  </AbsoluteFill>
);
const Navy: React.FC<{ children?: React.ReactNode; red?: number }> = ({ children, red = 0 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 40% at 50% 60%, rgba(229,72,77,0.45), rgba(0,0,0,0) 70%)', opacity: red }} />
    <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 2px, transparent 2px)', backgroundSize: '100% 56px' }} />
    {children}
  </AbsoluteFill>
);

/* simple person glyph */
const Person: React.FC<{ size: number; color: string; tie?: string }> = ({ size, color, tie }) => (
  <svg width={size} height={size} viewBox="0 0 64 64">
    <circle cx="32" cy="20" r="12" fill={color} />
    <path d="M8 60 c0 -16 10 -24 24 -24 s24 8 24 24 z" fill={color} />
    {tie && <path d="M32 38 l-4 6 l4 14 l4 -14 z" fill={tie} />}
  </svg>
);

/* ======================= persistent chrome: title header + source ======================= */
const isDark = (f: number) => f < BCUTS.def || (f >= BCUTS.oblig && f < BCUTS.solution) || f >= BCUTS.cta;
const Chrome: React.FC = () => {
  const f = useCurrentFrame();
  const dark = isDark(f);
  const inP = lerp(f, BCUTS.def - 4, BCUTS.def + 10, 0, 1);
  const hide = f >= s2f(BT.card) - 6 ? lerp(f, s2f(BT.card) - 6, s2f(BT.card) + 4, 1, 0) : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {f >= BCUTS.def - 4 && (
        <div style={{ position: 'absolute', top: 70, right: PAD, left: PAD, display: 'flex', justifyContent: 'flex-start', direction: 'rtl', opacity: inP * hide, transform: `translateY(${(1 - inP) * -40}px)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '10px 26px 16px', borderRadius: 22, background: dark ? 'rgba(255,255,255,0.08)' : '#fff', border: dark ? '1.5px solid rgba(255,255,255,0.18)' : 'none', boxShadow: dark ? 'none' : '0 8px 24px rgba(8,24,84,0.08)' }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: GREEN, marginTop: 6 }} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: dark ? '#fff' : NAVY, whiteSpace: 'nowrap' }}>من هو المستفيد الحقيقي في الشركة؟</span>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', bottom: 64, right: PAD, direction: 'rtl', opacity: 0.85 * hide, fontFamily: AR, fontWeight: 700, fontSize: 28, color: dark ? 'rgba(255,255,255,0.75)' : 'rgba(8,24,84,0.6)' }}>
        المصدر: وزارة التجارة
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 1. HOOK ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const mf = s2f(BT.mustafid), wh = s2f(BT.wahal);
  // magnifier scans the people, settles on the one in the middle on «الحقيقي»
  const scan = interpolate(f, [0, mf, mf + 30], [0, 0.55, 1], { ...clamp, easing: easeInOut });
  const people = [0, 1, 2, 3, 4, 5];
  const pick = 4;
  const cols = 3, gx = 250, gy = 250, ox = 540 - gx, oy = 860;
  const pos = (k: number) => [ox + (k % cols) * gx, oy + Math.floor(k / cols) * gy];
  const path = [pos(0), pos(2), pos(3), pos(pick)];
  const seg = Math.min(2.999, scan * 3);
  const i0 = Math.floor(seg), t = seg - i0;
  const mx = path[i0][0] + (path[i0 + 1][0] - path[i0][0]) * easeInOut(t);
  const my = path[i0][1] + (path[i0 + 1][1] - path[i0][1]) * easeInOut(t);
  const found = f >= mf + 30;
  return (
    <Navy>
      <div style={{ position: 'absolute', top: 210, right: PAD, left: PAD }}>
        <Line at={0} size={92} color="#fff">من هو</Line>
        <Line at={s2f(BT.mustafid) - 6} size={112} color={C.mint}>المستفيد الحقيقي</Line>
        <Line at={s2f(BT.sharikatak) - 6} size={92} color="#fff">في شركتك؟</Line>
      </div>
      {people.map((k) => {
        const [x, y] = pos(k);
        const p = lerp(f, 4 + k * 3, 16 + k * 3, 0, 1, back);
        const on = found && k === pick;
        return (
          <div key={k} style={{ position: 'absolute', left: x - 90, top: y - 90, width: 180, height: 180, borderRadius: 40, background: on ? '#fff' : 'rgba(255,255,255,0.08)', border: `3px solid ${on ? GREEN : 'rgba(255,255,255,0.18)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${p * (on ? lerp(f, mf + 30, mf + 40, 1, 1.12, back) : 1)})` }}>
            <Person size={120} color={on ? NAVY : 'rgba(255,255,255,0.45)'} tie={on ? GREEN : undefined} />
          </div>
        );
      })}
      {/* magnifier */}
      <div style={{ position: 'absolute', left: mx - 120, top: my - 120, opacity: lerp(f, 8, 16, 0, 1) }}>
        <svg width={300} height={300} viewBox="0 0 100 100" style={{ overflow: 'visible' }}>
          <circle cx="40" cy="40" r="32" fill="rgba(111,227,174,0.12)" stroke={C.mint} strokeWidth={6} />
          <path d="M64 64 L92 92" stroke={C.mint} strokeWidth={11} strokeLinecap="round" />
        </svg>
      </div>
      {f >= wh - 3 && (
        <div style={{ position: 'absolute', top: 1460, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, wh - 3, wh + 7, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg="#fff" color={NAVY} size={84}>وهل أفصحت عنه؟</Tag>
        </div>
      )}
    </Navy>
  );
};

/* ======================= 2. DEFINITION — the cap-table donut ======================= */
const Donut: React.FC<{ share: number; size: number }> = ({ share, size }) => {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(8,24,84,0.12)" strokeWidth={14} />
      <circle cx="50" cy="50" r={r} fill="none" stroke={GREEN} strokeWidth={14} strokeDasharray={`${c * share} ${c}`} strokeLinecap="butt" />
    </svg>
  );
};
const Definition: React.FC = () => {
  const f = useCurrentFrame();
  const kh = s2f(BT.khamsa), bm = s2f(BT.bilmiya), ak = s2f(BT.akthar), yt = s2f(BT.yatahakkam);
  const share = lerp(f, kh - 2, bm + 6, 0, 0.25, easeInOut) + lerp(f, ak, ak + 14, 0, 0.06, ease) * (f < yt ? 1 : 1);
  const pct = Math.round(lerp(f, kh - 2, bm + 6, 0, 25, easeInOut));
  const plus = f >= ak;
  const cp = lerp(f, yt - 3, yt + 9, 0, 1, back);
  return (
    <Paper>
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD }}>
        <Line at={s2f(BT.def) - 4} size={60} color={GREEN}>المستفيد الحقيقي هو</Line>
        <Line at={s2f(BT.kul) - 4} size={96} color={NAVY}>كل شخص يملك</Line>
      </div>
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
        <div style={{ position: 'relative', width: 560, height: 560, transform: `scale(${lerp(f, kh - 8, kh + 4, 0.7, 1, back)})`, opacity: lerp(f, kh - 8, kh, 0, 1) }}>
          <Donut share={share} size={560} />
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 170, color: NAVY, lineHeight: 1, direction: 'ltr' }}>{pct}%{plus ? <span style={{ color: GREEN, fontSize: 120 }}>+</span> : null}</span>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: GREEN, marginTop: 14, opacity: lerp(f, ak, ak + 8, 0, 1) }}>أو أكثر</span>
          </div>
        </div>
      </div>
      {f >= s2f(BT.ras) - 3 && (
        <div style={{ position: 'absolute', top: 1240, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: lerp(f, s2f(BT.ras) - 3, s2f(BT.ras) + 5, 0, 1) }}>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 64, color: NAVY }}>من رأس المال</span>
        </div>
      )}
      {f >= yt - 3 && (
        <div style={{ position: 'absolute', top: 1400, right: PAD, left: PAD, transform: `scale(${cp})` }}>
          <div style={{ background: NAVY, borderRadius: 34, padding: '26px 34px 34px', display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl', boxShadow: '0 24px 50px rgba(8,24,84,0.3)' }}>
            <div style={{ width: 110, height: 110, borderRadius: 55, background: 'rgba(111,227,174,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <IcKey size={72} sw={4} />
            </div>
            <div>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: C.mint }}>أو</div>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 56, color: '#fff', lineHeight: 1.3 }}>يتحكّم في قرار الشركة</div>
            </div>
          </div>
        </div>
      )}
    </Paper>
  );
};

/* ======================= 3. WHO ======================= */
const Who: React.FC = () => {
  const f = useCurrentFrame();
  const cards = [
    { t: BT.mudir, w: 'المدير', tie: GREEN, bg: NAVY },
    { t: BT.udw, w: 'عضو مجلس الإدارة', tie: NAVY, bg: GREEN },
    { t: BT.mustathmir, w: 'المستثمر', tie: C.mint, bg: C.navyMid },
  ];
  return (
    <Paper>
      <div style={{ position: 'absolute', top: 240, right: PAD, left: PAD }}>
        <Line at={BCUTS.who + 2} size={96} color={NAVY}>ممكن يكون…</Line>
      </div>
      <div style={{ position: 'absolute', top: 520, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 40 }}>
        {cards.map((c, i) => {
          const at = s2f(c.t) - 4;
          const p = lerp(f, at, at + 12, 0, 1, back);
          return (
            <div key={i} style={{ height: 280, borderRadius: 40, background: c.bg, display: 'flex', alignItems: 'center', gap: 40, padding: '0 50px', direction: 'rtl', opacity: f >= at ? 1 : 0, transform: `translateX(${(1 - p) * 300}px) scale(${0.85 + p * 0.15})`, boxShadow: '0 26px 50px rgba(8,24,84,0.25)' }}>
              <div style={{ width: 190, height: 190, borderRadius: 95, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Person size={140} color={NAVY} tie={c.tie} />
              </div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: i === 1 ? 64 : 78, color: '#fff', lineHeight: 1.3 }}>{c.w}</span>
            </div>
          );
        })}
      </div>
    </Paper>
  );
};

/* ======================= 4. OBLIGATION — the disclosure form ======================= */
const FIELDS = ['الاسم', 'الجنسية', 'العنوان', 'بيانات التواصل'];
const Form: React.FC<{ at: number; checked?: number; width?: number }> = ({ at, checked = 0, width = 620 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ width, background: '#fff', borderRadius: 30, padding: '30px 36px 36px', boxShadow: '0 30px 60px rgba(4,11,46,0.35)', direction: 'rtl', position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: NAVY }}>بيانات المستفيد الحقيقي</span>
        <div style={{ width: 60, height: 60, borderRadius: 30, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${checked})` }}>
          <IcCheck size={40} color="#fff" sw={7} />
        </div>
      </div>
      <div style={{ height: 3, background: 'rgba(8,24,84,0.1)', margin: '18px 0 10px' }} />
      {FIELDS.map((w, k) => {
        const p = lerp(f, at + k * 7, at + k * 7 + 12, 0, 1);
        return (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '14px 0' }}>
            <span style={{ fontFamily: AR, fontWeight: 700, fontSize: 32, color: '#5b6590', width: 230, whiteSpace: 'nowrap' }}>{w}</span>
            <div style={{ flex: 1, height: 22, borderRadius: 11, background: 'rgba(8,24,84,0.08)', overflow: 'hidden', direction: 'rtl' }}>
              <div style={{ width: `${p * (70 + (k % 2) * 20)}%`, height: '100%', background: k % 2 ? C.navyMid : GREEN, borderRadius: 11 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
const Obligation: React.FC = () => {
  const f = useCurrentFrame();
  const mz = s2f(BT.mulzama), ma = s2f(BT.ma3ada);
  const ex = lerp(f, ma - 3, ma + 9, 0, 1, back);
  return (
    <Navy>
      <div style={{ position: 'absolute', top: 230, right: PAD, left: PAD }}>
        <Line at={s2f(BT.alyoum) - 2} size={62} color={C.mint}>واليوم</Line>
        <Line at={s2f(BT.kulsh) - 6} size={100} color="#fff">كل الشركات</Line>
        {f >= mz - 3 && (
          <div style={{ marginTop: 10, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, mz - 3, mz + 7, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
            <Tag bg={GREEN} size={78}>مُلزَمة تفصح عنه</Tag>
          </div>
        )}
      </div>
      <div style={{ position: 'absolute', top: 820, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - lerp(f, mz - 6, mz + 10, 0, 1, back)) * 700}px) rotate(-1.5deg)` }}>
        <Form at={s2f(BT.tifsih)} />
      </div>
      {f >= ma - 3 && (
        <div style={{ position: 'absolute', top: 1380, right: PAD, left: PAD, transform: `scale(${ex})` }}>
          <div style={{ borderRadius: 30, border: `4px dashed ${C.mint}`, background: 'rgba(5,14,58,0.85)', padding: '20px 30px 28px', display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl' }}>
            <svg width={100} height={100} viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
              <path d="M6 54 h52" stroke={C.mint} strokeWidth={4} strokeLinecap="round" />
              <path d="M10 44 l12 -12 l10 8 l20 -22" stroke={C.mint} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M44 18 h8 v8" stroke={C.mint} strokeWidth={5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 38, color: C.mint }}>ما عدا</div>
              <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 50, color: '#fff', lineHeight: 1.3 }}>المدرجة في السوق المالية</div>
            </div>
          </div>
        </div>
      )}
    </Navy>
  );
};

/* ======================= 5. PROBLEM — the fine stamp ======================= */
const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const gh = s2f(BT.gharama), sh = s2f(BT.sharika);
  const st = lerp(f, gh - 2, gh + 5, 2.4, 1, ease);
  return (
    <Navy red={lerp(f, gh - 2, gh + 8, 0, 1)}>
      <div style={{ position: 'absolute', top: 240, right: PAD, left: PAD }}>
        <Line at={s2f(BT.itha) - 2} size={100} color="#fff">وإذا ما أفصحت…</Line>
      </div>
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: shake(f, gh + 4, 12, 22) }}>
        <div style={{ position: 'relative', width: 560, height: 560, borderRadius: 60, background: 'rgba(255,255,255,0.07)', border: '3px solid rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <IcGov size={360} color="rgba(255,255,255,0.75)" sw={2.6} />
          {f >= gh - 2 && (
            <div style={{ position: 'absolute', transform: `rotate(-14deg) scale(${st})`, opacity: lerp(f, gh - 2, gh + 2, 0, 1), border: `12px solid ${RED}`, borderRadius: 26, padding: '6px 46px 24px', background: 'rgba(255,255,255,0.92)' }}>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 150, color: RED, lineHeight: 1.2 }}>غرامة</span>
            </div>
          )}
        </div>
      </div>
      {f >= sh - 4 && (
        <div style={{ position: 'absolute', top: 1320, right: PAD, left: PAD, transform: `scale(${lerp(f, sh - 4, sh + 6, 1.3, 1, back)})` }}>
          <div style={{ background: RED, borderRadius: 30, padding: '20px 40px 32px', textAlign: 'center', direction: 'rtl' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 82, color: '#fff' }}>الغرامة على الشركة</span>
          </div>
        </div>
      )}
    </Navy>
  );
};

/* ======================= 6. SOLUTION (music drop on «بياناتك») ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const by = s2f(BT.bayanatak), ifs = s2f(BT.ifsahak), sh = s2f(BT.shater);
  const rows = [
    { t: BT.bayanatak, w: 'بياناتك دقيقة', icon: <IcCheck size={64} color="#fff" sw={7} /> },
    { t: BT.ifsahak, w: 'وإفصاحك في وقته', icon: <IcClock size={64} color="#fff" sw={5} t={f / 3} /> },
  ];
  return (
    <Paper>
      <div style={{ position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${lerp(f, by - 8, by + 6, 0.8, 0.92, back)}) rotate(1deg)`, opacity: lerp(f, by - 8, by, 0, 1) }}>
        <Form at={by - 30} checked={lerp(f, ifs + 10, ifs + 18, 0, 1, back)} width={760} />
      </div>
      <div style={{ position: 'absolute', top: 1000, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 34 }}>
        {rows.map((r, i) => {
          const at = s2f(r.t) - 3;
          const p = lerp(f, at, at + 10, 0, 1, back);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl', opacity: f >= at ? 1 : 0, transform: `translateX(${(1 - p) * 200}px)` }}>
              <div style={{ width: 110, height: 110, borderRadius: 55, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{r.icon}</div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: NAVY }}>{r.w}</span>
            </div>
          );
        })}
      </div>
      {f >= sh - 8 && (
        <div style={{ position: 'absolute', top: 1400, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl' }}>
          <div style={{ background: '#fff', borderRadius: 34, padding: 16, boxShadow: '0 16px 40px rgba(8,24,84,0.15)' }}>
            <Mark size={160} p={interpolate(f, [sh - 8, sh + 10], [0, 1], clamp)} arrowColor={NAVY} />
          </div>
          <div style={{ background: NAVY, borderRadius: 26, padding: '14px 40px 26px', transform: `scale(${lerp(f, s2f(BT.ma3) - 3, s2f(BT.ma3) + 7, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: '#fff', direction: 'rtl' }}>مع الشاطر</span>
          </div>
        </div>
      )}
    </Paper>
  );
};

/* ======================= 7. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const la = s2f(BT.la), ib = s2f(BT.ibda), card = s2f(BT.card), fin = s2f(BT.final);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const bp = lerp(f, ib - 2, ib + 8, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < ib && (
        <div style={{ position: 'absolute', top: 420, right: PAD, left: PAD, opacity: 1 - lerp(f, ib - 8, ib - 1, 0, 1) }}>
          <Line at={la - 2} size={110} color="#fff">لا تنتظر</Line>
          <Line at={s2f(BT.gharama2) - 4} size={130} color={RED}>الغرامة…</Line>
        </div>
      )}
      {f >= ib - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${bp})`, background: '#fff', borderRadius: 99, padding: '22px 56px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: NAVY, whiteSpace: 'nowrap' }}>ابدأ إفصاحك مع الشاطر</span>
            <IcPhone size={66} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [ib, ib + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, ib + 12, ib + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
    </AbsoluteFill>
  );
};

/* «file tab» shutter: a navy sheet with a green tab sweeps up over the cut and leaves upward */
const TabShutter: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = 9;
  if (f < at - d || f > at + d) return null;
  const y = interpolate(f, [at - d, at, at + d], [1920, 0, -1920], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: y, height: 1920, background: NAVY }}>
        <div style={{ position: 'absolute', top: -60, right: 90, width: 300, height: 64, borderRadius: '24px 24px 0 0', background: GREEN }} />
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 10, background: GREEN }} />
      </div>
    </AbsoluteFill>
  );
};

const WM: React.FC = () => {
  const f = useCurrentFrame();
  return <Watermark tone={isDark(f) ? 'light' : 'dark'} />;
};

export const BeneficialAd: React.FC = () => (
  <AbsoluteFill style={{ background: NAVY }}>
    <Range from={0} to={BCUTS.def}><Hook /></Range>
    <Range from={BCUTS.def} to={BCUTS.who}><Definition /></Range>
    <Range from={BCUTS.who} to={BCUTS.oblig}><Who /></Range>
    <Range from={BCUTS.oblig} to={BCUTS.problem}><Obligation /></Range>
    <Range from={BCUTS.problem} to={BCUTS.solution}><Problem /></Range>
    <Range from={BCUTS.solution} to={BCUTS.cta}><Solution /></Range>
    <Range from={BCUTS.cta} to={BENEFICIAL_DURATION}><Cta /></Range>
    <WM />
    <Chrome />
    {Object.values(BCUTS).map((c) => <TabShutter key={c} at={c} />)}
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
