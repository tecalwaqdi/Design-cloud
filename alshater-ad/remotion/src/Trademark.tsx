import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN, Grain, Range, back, clamp, ease, easeInOut, lerp, s2f, shake } from './fx';
import { Lockup, Mark, Wordmark } from './logo';
import { IcCheck, IcDoc, IcPhone } from './icons';
import { ContactCard } from './contact';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «الفرق بين الاسم التجاري والعلامة التجارية» — VERSUS template: a split screen that slides,
   navy = trade name, green = trademark, a «≠» hinge in the middle, shield motif for protection.
   Facts only from the client's infographic. VO: assets/trademark/vo_a.mp3.
   Part 1 at +0.25 s, part 2 («هويتك التجارية…») at +1.01 s → music drop at 30.04 s.
   ============================================================================================ */
const a2 = (v: number) => +(v + 1.01).toFixed(2);
// part 3 («احمِ اسمك…») is held 2 music bars (4.005 s) later to make room for the trademark-services list
const a3 = (v: number) => +(v + 1.01 + 4.005).toFixed(3);
// hook + trade-name sentence re-recorded (vo_fix_hook.mp3: «وتحسب علامتك محمية» and «منشأتك» written phonetically),
// 0.70 s longer, so the rest of part 1 (from «أما») is held 0.70 s later; the pause before «هويتك…» absorbs it
const f1 = (v: number) => +(v + 0.25).toFixed(2);  // vo_fix_hook.mp3 word times
const b1 = (v: number) => +(v + 0.95).toFixed(2);  // vo_a.mp3 from 10.6 s
export const TT = {
  hajazt: f1(0.08), tahsib: f1(1.6), mahmiya: f1(2.52), la: f1(3.36),
  ism: f1(4.0), yusajjal: f1(5.2), wizara: f1(7.44), yumayyiz: f1(8.52),
  amma: b1(10.8), alama: b1(11.0), shiar: b1(13.28), yumayyiz2: b1(14.08), souq: b1(15.92), tusajjal: b1(16.52), hay2a: b1(18.0),
  unsurain: b1(20.28), mustaqil: b1(20.96), walikul: b1(22.44), mukhtalif: b1(23.52),
  yani: b1(25.28), hajz: b1(25.68), yahmi: b1(27.36),
  huwiya: a2(29.027), kamila: a2(31.44), shater: a2(32.12),
  name: a2(34.057), hajz2: a2(36.28), tasjeel: a2(38.08),
  more: 40.75, // services list (from the client's «خدمات العلامات التجارية» flyer)
  ihmi: a3(39.977), alamatak: a3(40.6), kallim: a3(42.0), end: a3(43.04),
  card: 49.005,
  finalHit: 54.075, // music_a resolve, shifted by the 2-bar hold
};
export const TRADEMARK_DURATION = s2f(55.0);
export const TCUTS = { name: s2f(4.2), mark: s2f(11.65), indep: s2f(21.15), warn: s2f(26.15), solution: s2f(29.7), service: s2f(34.95), cta: s2f(44.905) };

const NAVY = C.navy;
const GREEN = C.green;
const RED = '#e5484d';
const PAD = 70;

/* split stage: `split` = share of the screen given to the trade-name side (navy, right in RTL) */
const Stage: React.FC<{ split: number; children?: React.ReactNode; hinge?: number }> = ({ split, children, hinge = 1 }) => {
  const f = useCurrentFrame();
  const x = 1080 * (1 - split); // divider x (navy occupies the right part)
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: x, background: `linear-gradient(160deg, #46c08f, ${GREEN} 60%, #2a8f66)` }}>
        <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 2px, transparent 2px)', backgroundSize: '36px 36px' }} />
      </div>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: x, right: 0, background: `linear-gradient(200deg, #10287a, ${NAVY} 60%, ${C.navyDeep})` }}>
        <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 2px, transparent 2px)', backgroundSize: '100% 40px' }} />
      </div>
      {/* hinge */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: x - 3, width: 6, background: '#fff', opacity: hinge }} />
      <div style={{ position: 'absolute', top: 900 + Math.sin(f / 20) * 10, left: x - 60, width: 120, height: 120, borderRadius: 60, background: '#fff', boxShadow: '0 10px 40px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: EN, fontWeight: 700, fontSize: 80, color: NAVY, opacity: hinge, lineHeight: 1 }}>≠</div>
      {children}
    </AbsoluteFill>
  );
};

/* trade-name plate (shop sign) and trademark badge (™) */
const NamePlate: React.FC<{ size?: number }> = ({ size = 1 }) => (
  <div style={{ minWidth: 380 * size, padding: `${26 * size}px ${34 * size}px`, borderRadius: 24 * size, background: '#fff', boxShadow: '0 20px 40px rgba(0,0,0,0.3)', direction: 'rtl', textAlign: 'center', whiteSpace: 'nowrap', display: 'inline-block' }}>
    <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 24 * size, color: '#7a83a8', letterSpacing: 3 }}>TRADE NAME</div>
    <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 56 * size, color: NAVY, marginTop: 6 * size }}>اسمك التجاري</div>
  </div>
);
/* ™ = trademark before registration, ® = registered trademark */
const TmBadge: React.FC<{ size?: number; sym?: '™' | '®' }> = ({ size = 1, sym = '™' }) => (
  <div style={{ width: 230 * size, height: 230 * size, borderRadius: 115 * size, background: '#fff', boxShadow: '0 20px 40px rgba(0,0,0,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
    <div style={{ position: 'absolute', inset: 14 * size, borderRadius: '50%', border: `${6 * size}px solid ${sym === '®' ? NAVY : GREEN}` }} />
    <span style={{ fontFamily: EN, fontWeight: 700, fontSize: (sym === '®' ? 120 : 110) * size, color: sym === '®' ? NAVY : GREEN, lineHeight: 1 }}>{sym}</span>
  </div>
);
const Shield: React.FC<{ size: number; color?: string; broken?: number; ok?: boolean }> = ({ size, color = '#fff', broken = 0, ok }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" style={{ overflow: 'visible' }}>
    <g transform={`translate(${-broken * 4} 0) rotate(${-broken * 8} 32 32)`}>
      <path d="M32 4 l24 9 v17 c0 15 -11 25 -24 30 V4 z" fill={color} opacity={0.95} />
    </g>
    <g transform={`translate(${broken * 4} 0) rotate(${broken * 8} 32 32)`}>
      <path d="M32 4 l-24 9 v17 c0 15 11 25 24 30 V4 z" fill={color} />
    </g>
    {ok && <path d="M20 32 l9 9 l16 -18" stroke={GREEN} strokeWidth={6} fill="none" strokeLinecap="round" />}
  </svg>
);

/* ======================= 1. HOOK ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const hz = s2f(TT.hajazt), mh = s2f(TT.mahmiya), la = s2f(TT.la);
  const broken = lerp(f, la, la + 8, 0, 1, ease);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={0} size={84} color="#fff">حجزت اسمك التجاري…</Line>
        <Line at={s2f(TT.tahsib) - 4} size={80} weight={700} color={C.mint}>وتحسب علامتك محمية؟</Line>
      </div>
      <div style={{ position: 'absolute', top: 760, right: PAD + 10, transform: `rotate(3deg) scale(${lerp(f, hz, hz + 10, 0.6, 1, back)})` }}>
        <NamePlate />
        <div style={{ position: 'absolute', left: -30, top: -40, transform: `rotate(-12deg) scale(${lerp(f, hz + 12, hz + 18, 2, 1, back)})`, opacity: lerp(f, hz + 12, hz + 16, 0, 1), border: `6px solid ${GREEN}`, color: GREEN, background: '#fff', borderRadius: 14, padding: '2px 22px 10px', fontFamily: AR, fontWeight: 800, fontSize: 46 }}>محجوز ✓</div>
      </div>
      <div style={{ position: 'absolute', top: 1080, left: PAD + 40, transform: shake(f, la, 10, 18) }}>
        <div style={{ position: 'relative' }}>
          <TmBadge />
          {f >= mh - 4 && (
            <div style={{ position: 'absolute', left: -50, top: -60, opacity: lerp(f, mh - 4, mh + 4, 0, 1) }}>
              <Shield size={330} color={f >= la ? RED : 'rgba(255,255,255,0.35)'} broken={broken} />
            </div>
          )}
        </div>
      </div>
      {f >= la - 2 && (
        <div style={{ position: 'absolute', top: 1480, right: PAD, transform: `scale(${lerp(f, la - 2, la + 6, 1.8, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={RED} size={160}>لا!</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 2. TRADE NAME (navy wins the screen) ======================= */
const TradeName: React.FC = () => {
  const f = useCurrentFrame();
  const a = TCUTS.name;
  const split = lerp(f, a, a + 14, 0.5, 0.78, easeInOut);
  const rows = [
    { t: TT.yusajjal, w: 'يُسجَّل في السجل التجاري', Icon: IcDoc },
    { t: TT.wizara, w: 'لدى وزارة التجارة', Icon: null },
    { t: TT.yumayyiz, w: 'يميّز منشأتك في التعاملات التجارية', Icon: null },
  ];
  return (
    <Stage split={split} hinge={0.6}>
      <div style={{ position: 'absolute', top: 210, right: PAD, width: 1080 * 0.78 - PAD * 1.6 }}>
        <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 28, color: C.mint, letterSpacing: 4, textAlign: 'right' }}>01 · TRADE NAME</div>
        <Line at={a + 4} size={96} color="#fff">الاسم التجاري</Line>
        <div style={{ marginTop: 40 }}><NamePlate size={1.1} /></div>
        <div style={{ marginTop: 60, display: 'flex', flexDirection: 'column', gap: 26 }}>
          {rows.map((r, i) => {
            const at = s2f(r.t) - 3;
            if (f < at) return null;
            const p = lerp(f, at, at + 10, 0, 1);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, direction: 'rtl', opacity: p, transform: `translateX(${(1 - p) * 80}px)` }}>
                <div style={{ width: 16, height: 16, borderRadius: 8, background: C.mint, flexShrink: 0 }} />
                <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 46, color: '#fff', lineHeight: 1.3 }}>{r.w}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Stage>
  );
};

/* ======================= 3. TRADEMARK (green wins the screen) ======================= */
const TradeMark: React.FC = () => {
  const f = useCurrentFrame();
  const a = TCUTS.mark;
  const split = lerp(f, a, a + 16, 0.78, 0.22, easeInOut);
  const shieldP = lerp(f, s2f(TT.tusajjal), s2f(TT.tusajjal) + 12, 0, 1, back);
  const rows = [
    { t: TT.shiar, w: 'الاسم أو الشعار أو الرمز' },
    { t: TT.yumayyiz2, w: 'يميّز منتجاتك وخدماتك في السوق' },
    { t: TT.hay2a, w: 'تُسجَّل وتُحمى لدى الهيئة السعودية للملكية الفكرية' },
  ];
  return (
    <Stage split={split} hinge={0.6}>
      <div style={{ position: 'absolute', top: 210, left: PAD, width: 1080 * 0.78 - PAD * 1.6, direction: 'rtl' }}>
        <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 28, color: '#fff', letterSpacing: 4, textAlign: 'right' }}>02 · TRADEMARK</div>
        <Line at={a + 6} size={88} color="#fff">العلامة التجارية</Line>
        {/* ™ → ® exactly on «تُسجَّل وتُحمى» (visual only, VO unchanged) */}
        <div style={{ marginTop: 40, display: 'flex', alignItems: 'flex-start', gap: 22, direction: 'rtl' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <TmBadge size={0.85} />
            {f >= s2f(TT.tusajjal) - 2 && <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32, color: '#fff', opacity: shieldP > 1 ? 1 : Math.max(0, shieldP), whiteSpace: 'nowrap' }}>قبل التسجيل</span>}
          </div>
          {f >= s2f(TT.tusajjal) - 2 && (
            <>
              <svg width={90} height={196} style={{ opacity: Math.min(1, Math.max(0, shieldP)) }}><path d="M80 98 H14 M36 76 L12 98 L36 120" stroke="#fff" strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, transform: `scale(${shieldP})` }}>
                <TmBadge size={0.85} sym="®" />
                <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32, color: '#fff', whiteSpace: 'nowrap' }}>بعد التسجيل</span>
              </div>
            </>
          )}
        </div>
        <div style={{ marginTop: 50, display: 'flex', flexDirection: 'column', gap: 26 }}>
          {rows.map((r, i) => {
            const at = s2f(r.t) - 3;
            if (f < at) return null;
            const p = lerp(f, at, at + 10, 0, 1);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18, opacity: p, transform: `translateX(${(1 - p) * -80}px)` }}>
                <div style={{ width: 16, height: 16, borderRadius: 8, background: '#fff', flexShrink: 0 }} />
                <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 44, color: '#fff', lineHeight: 1.3 }}>{r.w}</span>
              </div>
            );
          })}
        </div>
      </div>
      {f >= s2f(TT.tusajjal) - 2 && <Certificate at={s2f(TT.tusajjal) - 2} />}
    </Stage>
  );
};

/* sample registration certificate supplied by the client (government logos masked out) */
const Certificate: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at, at + 14, 0, 1, back);
  const w = 800;
  return (
    <div style={{ position: 'absolute', left: 30, top: 1130, width: w, transform: `translateY(${(1 - p) * 500}px) rotate(${-2 + (1 - p) * -6}deg) scale(${1 + lerp(f, at + 14, at + 110, 0, 0.04)})`, transformOrigin: 'center bottom' }}>
      <div style={{ borderRadius: 18, overflow: 'hidden', boxShadow: '0 30px 60px rgba(4,11,46,0.45)', border: '6px solid #fff' }}>
        <Img src={staticFile('trademark/certificate.jpg')} style={{ width: '100%', display: 'block' }} />
      </div>
      <div style={{ position: 'absolute', right: -14, top: -40, opacity: lerp(f, at + 10, at + 16, 0, 1) }}>
        <Tag bg={NAVY} size={34}>نموذج شهادة تسجيل علامة تجارية</Tag>
      </div>
    </div>
  );
};

/* ======================= 4. INDEPENDENT — 50/50 ======================= */
const Independent: React.FC = () => {
  const f = useCurrentFrame();
  const a = TCUTS.indep;
  const split = lerp(f, a, a + 14, 0.22, 0.5, easeInOut);
  const mk = s2f(TT.mukhtalif);
  return (
    <Stage split={split} hinge={1}>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 200 }}>
        <div style={{ background: '#fff', borderRadius: 30, padding: '18px 44px 28px', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', transform: `scale(${lerp(f, s2f(TT.unsurain) - 2, s2f(TT.unsurain) + 8, 0.6, 1, back)})` }}>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 74, color: NAVY }}>عنصرين <span style={{ color: GREEN }}>مستقلّين</span> نظامياً</span>
        </div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 560, right: 40, width: 460, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
        <NamePlate size={0.95} />
        {f >= mk - 2 && <Tag bg="rgba(255,255,255,0.14)" size={40} style={{ border: '2px solid rgba(255,255,255,0.5)', textAlign: 'center' }}>يميّز المنشأة</Tag>}
      </div>
      <div style={{ position: 'absolute', top: 520, left: 40, width: 460, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
        <TmBadge />
        {f >= mk - 2 && <Tag bg="rgba(255,255,255,0.2)" size={40} style={{ border: '2px solid rgba(255,255,255,0.6)', textAlign: 'center' }}>يميّز المنتجات والخدمات</Tag>}
      </div>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1300 }}>
        <Line at={s2f(TT.walikul) - 2} size={66} color="#fff">ولكل واحد دور مختلف</Line>
        <Line at={s2f(TT.walikul) + 6} size={66} color="#fff">في حماية نشاطك</Line>
      </AbsoluteFill>
    </Stage>
  );
};

/* ======================= 5. THE WARNING ======================= */
const Warning: React.FC = () => {
  const f = useCurrentFrame();
  const a = TCUTS.warn, yh = s2f(TT.yahmi);
  const x = lerp(f, yh - 2, yh + 8, 0, 1, back);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <div style={{ position: 'absolute', top: 210, right: PAD, left: PAD }}>
        <Line at={a + 2} size={84} color="#fff">يعني حجز الاسم التجاري…</Line>
      </div>
      <div style={{ position: 'absolute', top: 620, left: 0, right: 0, display: 'flex', justifyContent: 'space-around', alignItems: 'center', direction: 'rtl', transform: shake(f, yh, 10, 16) }}>
        <div style={{ position: 'relative' }}>
          <NamePlate />
          <div style={{ position: 'absolute', left: -20, top: -34, border: `5px solid ${GREEN}`, color: GREEN, background: '#fff', borderRadius: 12, padding: '0 18px 8px', fontFamily: AR, fontWeight: 800, fontSize: 38, transform: 'rotate(-10deg)' }}>محجوز ✓</div>
        </div>
        <svg width={120} height={60}><path d="M110 30 H14 M34 10 L10 30 L34 50" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" /></svg>
        <div style={{ position: 'relative', filter: f >= yh ? 'grayscale(0.7)' : undefined }}>
          <TmBadge size={0.85} />
          {f >= yh - 2 && (
            <svg width={240} height={240} style={{ position: 'absolute', left: -20, top: -20, transform: `scale(${x})` }}>
              <path d="M30 30 L210 210 M210 30 L30 210" stroke={RED} strokeWidth={22} strokeLinecap="round" />
            </svg>
          )}
        </div>
      </div>
      {f >= yh - 2 && (
        <div style={{ position: 'absolute', top: 1150, right: PAD, left: PAD, transform: `scale(${lerp(f, yh - 2, yh + 8, 1.4, 1, back)})` }}>
          <div style={{ background: RED, borderRadius: 30, padding: '24px 40px 34px', textAlign: 'center', direction: 'rtl' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: '#fff' }}>ما يحمي علامتك التجارية!</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 6. SOLUTION — one shield over both ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const hw = s2f(TT.huwiya), km = s2f(TT.kamila), sh = s2f(TT.shater);
  const merge = lerp(f, hw - 4, hw + 12, 0.5, 0.5, ease);
  const sp = lerp(f, km - 4, km + 10, 0, 1, back);
  return (
    <Stage split={merge} hinge={1 - lerp(f, km - 4, km + 6, 0, 1)}>
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={hw} size={88} color="#fff">هويتك التجارية تستاهل</Line>
        <div style={{ marginTop: 12, direction: 'rtl', textAlign: 'right' }}><Tag bg="#fff" color={NAVY} size={90}>حماية كاملة</Tag></div>
      </div>
      {f >= km - 4 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 560, opacity: Math.min(1, sp) * 0.9 }}>
          <div style={{ transform: `scale(${sp})` }}><Shield size={620} color="rgba(255,255,255,0.22)" ok /></div>
        </AbsoluteFill>
      )}
      <div style={{ position: 'absolute', top: 720, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 60, direction: 'rtl' }}>
        <NamePlate size={0.8} />
        <TmBadge size={0.85} />
      </div>
      {f >= sh - 8 && (
        <div style={{ position: 'absolute', top: 1330, left: PAD, right: PAD, display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: 26, direction: 'rtl' }}>
          <div style={{ background: '#fff', borderRadius: 34, padding: 18 }}>
            <Mark size={150} p={interpolate(f, [sh - 8, sh + 10], [0, 1], clamp)} arrowColor={NAVY} />
          </div>
          <Line at={sh} size={76} color="#fff">والشاطر يرتّبها لك</Line>
        </div>
      )}
    </Stage>
  );
};

/* ======================= 7. SERVICE ======================= */
export const TM_SERVICES = [
  'دراسة العلامة قبل التقديم',
  'متابعة الطلب والرد على الملاحظات',
  'نقل ملكية العلامة التجارية',
  'تغيير صورة العلامة التجارية',
  'تغيير اسم مالك العلامة',
  'تغيير عنوان مالك العلامة',
];
export const tmServiceAt = (k: number) => s2f(TT.more) + 10 + k * 9;
const Service: React.FC = () => {
  const f = useCurrentFrame();
  const name = s2f(TT.name), more = s2f(TT.more);
  const m = lerp(f, more - 4, more + 12, 0, 1, easeInOut); // phase B: cards compact, services list in
  const cards = [
    { t: TT.hajz2, w: 'حجز الاسم التجاري', bg: NAVY, el: <NamePlate size={0.55} /> },
    { t: TT.tasjeel, w: 'تسجيل العلامة التجارية', bg: GREEN, el: <TmBadge size={0.55} sym="®" /> },
  ];
  return (
    <AbsoluteFill style={{ background: '#f3f5f9' }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(8,24,84,0.08) 2px, transparent 2px)', backgroundSize: '36px 36px' }} />
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 200 - m * 60 }}>
        <div style={{ opacity: lerp(f, name - 6, name, 0, 1), background: NAVY, borderRadius: 30, padding: '24px 40px', transform: `scale(${1 - m * 0.25})`, transformOrigin: 'center top' }}>
          <Lockup scale={0.85} p={interpolate(f, [name - 6, name + 16], [0, 1], clamp)} textP={lerp(f, name + 2, name + 22, 0, 1)} />
        </div>
      </AbsoluteFill>
      <div style={{ position: 'absolute', top: 600 - m * 150, left: PAD, right: PAD, display: 'flex', gap: 30, direction: 'rtl' }}>
        {cards.map((c, i) => {
          const at = s2f(c.t) - 3;
          const p = lerp(f, at, at + 12, 0, 1);
          const chk = lerp(f, at + 12, at + 17, 0, 1, back);
          return (
            <div key={i} style={{ flex: 1, height: 620 - m * 360, borderRadius: 34, background: c.bg, opacity: f >= at ? 1 : 0.15, transform: `translateY(${(1 - p) * 200}px)`, display: 'flex', flexDirection: m > 0.5 ? 'row' : 'column', alignItems: 'center', justifyContent: 'center', gap: 40 - m * 20, position: 'relative', boxShadow: '0 30px 60px rgba(8,24,84,0.25)' }}>
              <div style={{ transform: `scale(${1 - m * 0.35})`, display: m > 0.5 ? 'none' : 'block' }}>{c.el}</div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 48 - m * 6, color: '#fff', textAlign: 'center', padding: '0 20px', lineHeight: 1.3 }}>{c.w}</span>
              <div style={{ position: 'absolute', top: -30, left: -20, width: 100 - m * 30, height: 100 - m * 30, borderRadius: 50, background: '#fff', border: `6px solid ${GREEN}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})` }}>
                <IcCheck size={60 - m * 18} color={GREEN} sw={7} />
              </div>
            </div>
          );
        })}
      </div>
      {f >= more - 2 && (
        <div style={{ position: 'absolute', top: 790, left: PAD, right: PAD, direction: 'rtl' }}>
          <Line at={more} size={58} color={NAVY}>وكل خدمات علامتك التجارية:</Line>
          <div style={{ marginTop: 26, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, direction: 'rtl' }}>
            {TM_SERVICES.map((w, k) => {
              const at = tmServiceAt(k);
              const p = lerp(f, at, at + 10, 0, 1, back);
              return (
                <div key={k} style={{ height: 150, borderRadius: 26, background: '#fff', boxShadow: '0 14px 34px rgba(8,24,84,0.14)', borderRight: `10px solid ${k % 2 ? NAVY : GREEN}`, display: 'flex', alignItems: 'center', gap: 18, padding: '0 22px', direction: 'rtl', opacity: Math.min(1, p * 2), transform: `scale(${0.7 + p * 0.3})` }}>
                  <div style={{ width: 62, height: 62, borderRadius: 31, background: k % 2 ? NAVY : GREEN, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IcCheck size={36} color="#fff" sw={7} />
                  </div>
                  <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: NAVY, lineHeight: 1.35, textAlign: 'right' }}>{w}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 8. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const ih = s2f(TT.ihmi), call = s2f(TT.kallim), card = s2f(TT.card), fin = s2f(TT.finalHit);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const callP = lerp(f, call - 1, call + 8, 0, 1, back);
  return (
    <Stage split={0.5} hinge={0}>
      <AbsoluteFill style={{ background: 'rgba(4,11,46,0.55)' }} />
      {f < call && (
        <div style={{ position: 'absolute', top: 360, right: PAD, left: PAD, opacity: 1 - lerp(f, call - 8, call - 1, 0, 1) }}>
          <Line at={ih} size={120} color="#fff">احمِ اسمك</Line>
          <Line at={s2f(TT.alamatak) - 2} size={120} color={C.mint}>وعلامتك</Line>
          <Line at={s2f(TT.alamatak) + 8} size={90} color="#fff">من اليوم…</Line>
        </div>
      )}
      {f >= call - 1 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 140}px)` }}>
          <div style={{ marginTop: 280, transform: `scale(${callP})`, background: '#fff', borderRadius: 99, padding: '20px 64px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 96, color: NAVY }}>كلّم الشاطر</span>
            <IcPhone size={80} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [call, call + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, call + 12, call + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
    </Stage>
  );
};

/* split-slide transition: two panels close in from the sides and open again */
const SlideWipe: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = 9;
  if (f < at - d || f > at + d) return null;
  const p = interpolate(f, [at - d, at, at + d], [0, 1, 0], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 540 * p + 2, background: NAVY }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 540 * p + 2, background: GREEN }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 540 * p - 3, width: 6, background: '#fff', opacity: p }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, right: 540 * p - 3, width: 6, background: '#fff', opacity: p }} />
    </AbsoluteFill>
  );
};

export const TrademarkAd: React.FC = () => (
  <AbsoluteFill style={{ background: NAVY }}>
    <Range from={0} to={TCUTS.name}><Hook /></Range>
    <Range from={TCUTS.name} to={TCUTS.mark}><TradeName /></Range>
    <Range from={TCUTS.mark} to={TCUTS.indep}><TradeMark /></Range>
    <Range from={TCUTS.indep} to={TCUTS.warn}><Independent /></Range>
    <Range from={TCUTS.warn} to={TCUTS.solution}><Warning /></Range>
    <Range from={TCUTS.solution} to={TCUTS.service}><Solution /></Range>
    <Range from={TCUTS.service} to={TCUTS.cta}><Service /></Range>
    <Range from={TCUTS.cta} to={TRADEMARK_DURATION}><Cta /></Range>
    <Watermark tone="light" />
    {[TCUTS.name, TCUTS.warn, TCUTS.service, TCUTS.cta].map((c) => <SlideWipe key={c} at={c} />)}
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
