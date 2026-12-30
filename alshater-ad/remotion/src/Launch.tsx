import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, BrandBg, C, EN, Grain, Range, back, clamp, ease, easeInOut, lerp, s2f } from './fx';
import { Mark, Wordmark } from './logo';
import { IcDoc, IcGlobe, IcGov, IcPhone } from './icons';
import { ContactCard } from './contact';
import { CONTACT } from './data';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «أضفنا قسم البرمجيات والتطوير وقسم التسويق الرقمي» — UPDATE template.
   The office is a phone: an "update" notification arrives, two new app icons install next to the existing
   business-services icons, each new department opens like an app (code editor / social profile), and all the
   icons gather under the brand chevron as one roof. Transitions: app-switcher swipe (scene shrinks into a card
   and slides away while the next one slides in).
   VO: assets/launch/vo.mp3 (Raed) in three parts: 0–28.9 at +0.25, solution at +0.5, CTA at +0.6.
   Music drop on «من الترخيص» (29.69 s).
   ============================================================================================ */
const A = (v: number) => +(v + 0.25).toFixed(3);
const B = (v: number) => +(v + 0.5).toFixed(3);
const K = (v: number) => +(v + 0.6).toFixed(3);
export const UT = {
  // hook re-recorded (client): «الكل يعرفنا في خدمات الأعمال والتراخيص…» — vo_hook.mp3 at 0.05 s
  taarafna: 0.26, amal: 1.65, tarakhis: 2.09, alheen: 3.29, qismain: 4.37, jdad: 4.77,
  qism: A(5.8), barmajiyat: A(5.92), tatwir: A(6.72), nutawwir: A(7.6), nuhawwil: A(9.36), mashari: A(10.72), mutakamila: A(11.92),
  mawaqi: A(12.88), matajir: A(14.24), tatbiqat: A(15.067), idariya: A(16.32), mabiat: A(17.6), makhzun: A(18.72),
  qism2: A(19.72), taswiq: A(20.0), nuassis: A(21.28), nusammim: A(23.12), hawiya: A(24.4), muhtawa: A(25.6), nujahhiz: A(26.96), malaffat: A(27.52),
  min: B(29.187), tarkhis: B(29.28), ila: B(30.08), amalak: B(31.04), saqf: B(32.48), maa: B(33.2), shater: B(33.36),
  otlub: K(34.08), alyawm: K(35.52), min2: K(36.16), end: K(37.12),
  card: 38.5,
  final: 41.71,
};
export const LAUNCH_DURATION = s2f(43.3);
export const UCUTS = { soft: s2f(5.8), mkt: s2f(19.75), sol: s2f(29.35), cta: s2f(34.35) };

const NAVY = C.navy;
const GREEN = C.green;
const MINT = C.mint;
const PAPER = '#f2f5f9';
const PAD = 70;

/* ---------- extra line icons (same stroke style as icons.tsx) ---------- */
type IP = { size?: number; color?: string; sw?: number };
const Svg: React.FC<IP & { children: React.ReactNode }> = ({ size = 80, color = MINT, sw = 3.4, children }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
export const IcCode: React.FC<IP> = (p) => <Svg {...p}><path d="M22 18 L8 32 L22 46 M42 18 L56 32 L42 46 M36 12 L28 52" /></Svg>;
const IcCart: React.FC<IP> = (p) => <Svg {...p}><path d="M6 10 h8 l6 30 h30 l6 -20 H18" /><circle cx="24" cy="50" r="4" /><circle cx="46" cy="50" r="4" /></Svg>;
const IcMobile: React.FC<IP> = (p) => <Svg {...p}><rect x="18" y="6" width="28" height="52" rx="6" /><path d="M28 50 h8" /></Svg>;
const IcGear: React.FC<IP> = (p) => <Svg {...p}><circle cx="32" cy="32" r="9" /><path d="M32 6 v8 M32 50 v8 M6 32 h8 M50 32 h8 M13.6 13.6 l5.6 5.6 M44.8 44.8 l5.6 5.6 M13.6 50.4 l5.6 -5.6 M44.8 19.2 l5.6 -5.6" /></Svg>;
const IcBox: React.FC<IP> = (p) => <Svg {...p}><path d="M32 6 L56 18 V46 L32 58 L8 46 V18 Z M8 18 L32 30 L56 18 M32 30 V58" /></Svg>;
export const IcMega: React.FC<IP> = (p) => <Svg {...p}><path d="M8 26 v12 h8 l22 12 V14 L16 26 Z M16 38 l4 14 h6 l-3 -12 M46 24 c4 4 4 12 0 16 M52 18 c8 8 8 20 0 28" /></Svg>;
const IcPen: React.FC<IP> = (p) => <Svg {...p}><path d="M32 6 L46 28 L38 50 H26 L18 28 Z M32 6 V30 M26 58 h12" /><circle cx="32" cy="32" r="3" /></Svg>;
const IcUsers: React.FC<IP> = (p) => <Svg {...p}><circle cx="24" cy="22" r="8" /><path d="M10 50 c0 -10 6 -16 14 -16 s14 6 14 16" /><circle cx="44" cy="20" r="6" /><path d="M42 32 c8 0 12 6 12 14" /></Svg>;
const IcImage: React.FC<IP> = (p) => <Svg {...p}><rect x="8" y="12" width="48" height="40" rx="6" /><circle cx="22" cy="26" r="5" /><path d="M8 46 l16 -14 l12 10 l8 -6 l12 10" /></Svg>;
export const IcHeart: React.FC<IP> = (p) => <Svg {...p}><path d="M32 54 C10 40 6 28 10 20 C14 12 26 10 32 20 C38 10 50 12 54 20 C58 28 54 40 32 54 Z" /></Svg>;

/* ---------- app icon tile ---------- */
const AppIcon: React.FC<{ label: string; bg: string; children: React.ReactNode; p?: number; install?: number; size?: number; dark?: boolean }> = ({ label, bg, children, p = 1, install, size = 190, dark = true }) => (
  <div style={{ width: size + 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, transform: `scale(${p})`, opacity: Math.min(1, p * 2) }}>
    <div style={{ position: 'relative', width: size, height: size, borderRadius: size * 0.26, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 18px 40px rgba(0,0,0,0.28)' }}>
      {children}
      {install !== undefined && install < 1 && (
        <AbsoluteFill style={{ borderRadius: size * 0.26, background: 'rgba(4,11,46,0.55)', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="16" stroke="rgba(255,255,255,0.3)" strokeWidth="4" fill="none" />
            <circle cx="20" cy="20" r="16" stroke="#fff" strokeWidth="4" fill="none" strokeDasharray={100.5} strokeDashoffset={100.5 * (1 - install)} transform="rotate(-90 20 20)" strokeLinecap="round" />
          </svg>
        </AbsoluteFill>
      )}
    </div>
    <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 30, color: dark ? '#fff' : NAVY, textAlign: 'center', direction: 'rtl', lineHeight: 1.3 }}>{label}</span>
  </div>
);

/* ---------- phone frame ---------- */
const Phone: React.FC<{ w: number; h: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ w, h, children, style }) => (
  <div style={{ position: 'relative', width: w, height: h, borderRadius: 90, background: '#0b143d', padding: 22, boxShadow: '0 40px 100px rgba(0,0,0,0.5), inset 0 0 0 3px rgba(255,255,255,0.12)', ...style }}>
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: 70, overflow: 'hidden', background: `linear-gradient(160deg, #10307a, ${NAVY} 60%, #0a2a66)` }}>
      <div style={{ position: 'absolute', top: 18, left: '50%', marginLeft: -80, width: 160, height: 40, borderRadius: 20, background: '#050a24', zIndex: 5 }} />
      {children}
    </div>
  </div>
);

/* ======================= 1. HOOK — the update arrives ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const al = s2f(UT.alheen), qs = s2f(UT.qismain), jd = s2f(UT.jdad);
  const phoneIn = lerp(f, 0, 24, 0, 1, ease);
  const notif = lerp(f, al - 4, al + 10, 0, 1, back);
  const inst = (d: number) => lerp(f, jd + d, jd + d + 22, 0, 1, easeInOut);
  const old = [
    { l: 'خدمات الأعمال', i: <IcDoc size={92} color="#fff" sw={3.4} />, bg: '#1f3f9a' },
    { l: 'التراخيص', i: <IcGov size={92} color="#fff" sw={3.4} />, bg: '#1f3f9a' },
  ];
  return (
    <AbsoluteFill>
      <BrandBg />
      <div style={{ position: 'absolute', top: 150, right: PAD, left: PAD }}>
        <Line at={s2f(UT.taarafna) - 3} size={74} color="#fff">الكل يعرفنا في خدمات الأعمال</Line>
        <Line at={s2f(UT.tarakhis) - 3} size={76} color={MINT}>والتراخيص…</Line>
      </div>
      <div style={{ position: 'absolute', left: 210, top: 500, transform: `translateY(${(1 - phoneIn) * 500}px)`, opacity: phoneIn }}>
        <Phone w={660} h={1080}>
          {/* notification */}
          {f >= al - 4 && (
            <div style={{ position: 'absolute', top: 80, left: 24, right: 24, transform: `translateY(${(1 - notif) * -200}px)`, background: 'rgba(255,255,255,0.96)', borderRadius: 34, padding: '20px 26px', display: 'flex', alignItems: 'center', gap: 20, direction: 'rtl', boxShadow: '0 16px 40px rgba(0,0,0,0.3)', zIndex: 6 }}>
              <div style={{ width: 84, height: 84, borderRadius: 22, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Mark size={62} /></div>
              <div style={{ direction: 'rtl' }}>
                <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 30, color: NAVY }}>تحديث جديد · الشاطر</div>
                <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 30, color: '#4a5a86' }}>الحين عندنا</div>
              </div>
            </div>
          )}
          {/* app grid */}
          <div style={{ position: 'absolute', top: 300, left: 0, right: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '50px 30px', direction: 'rtl' }}>
            {old.map((o, i) => (
              <AppIcon key={i} label={o.l} bg={o.bg} p={lerp(f, 8 + i * 4, 24 + i * 4, 0, 1, back)}>{o.i}</AppIcon>
            ))}
            <AppIcon label="البرمجيات والتطوير" bg={GREEN} p={lerp(f, jd - 4, jd + 8, 0, 1, back)} install={inst(0)}><IcCode size={100} color="#fff" sw={4} /></AppIcon>
            <AppIcon label="التسويق الرقمي" bg={MINT} p={lerp(f, jd, jd + 12, 0, 1, back)} install={inst(6)}><IcMega size={100} color={NAVY} sw={4} /></AppIcon>
          </div>
        </Phone>
      </div>
      {f >= qs - 3 && (
        <div style={{ position: 'absolute', top: 1650, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, qs - 3, qs + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={GREEN} size={84}>قسمين جداد</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ---------- department header pill ---------- */
const Dept: React.FC<{ at: number; icon: React.ReactNode; title: string; bg: string; ink: string }> = ({ at, icon, title, bg, ink }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at - 4, at + 10, 0, 1, back);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 22, background: bg, borderRadius: 40, padding: '16px 34px 22px 26px', direction: 'rtl', transform: `scale(${p})`, transformOrigin: 'right center', opacity: Math.min(1, p * 2) }}>
      <div style={{ width: 74, height: 74, borderRadius: 20, background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{icon}</div>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 58, color: ink, whiteSpace: 'nowrap' }}>{title}</span>
    </div>
  );
};

/* ---------- service chip ---------- */
const Chip: React.FC<{ at: number; icon: React.ReactNode; text: string; dark?: boolean; size?: number }> = ({ at, icon, text, dark, size = 46 }) => {
  const f = useCurrentFrame();
  const p = lerp(f, at - 3, at + 9, 0, 1, back);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '20px 28px', borderRadius: 30, direction: 'rtl', background: dark ? 'rgba(255,255,255,0.07)' : '#fff', border: dark ? '2px solid rgba(111,227,174,0.35)' : 'none', boxShadow: dark ? 'none' : '0 14px 34px rgba(8,24,84,0.1)', opacity: f >= at - 3 ? Math.min(1, p * 2) : 0, transform: `translateX(${(1 - p) * 160}px)` }}>
      <div style={{ width: 84, height: 84, borderRadius: 24, background: dark ? 'rgba(111,227,174,0.14)' : 'rgba(59,173,127,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: size, color: dark ? '#fff' : NAVY, lineHeight: 1.3 }}>{text}</span>
    </div>
  );
};

/* ======================= 2. SOFTWARE — the code editor app ======================= */
const CODE = [
  ['<', 'Store', ' name=', '"متجرك"', ' />'],
  ['const', ' app', ' = ', 'build', '(idea);'],
  ['site', '.', 'publish', '();', ''],
  ['orders', '.', 'sync', '(stock);', ''],
];
const Software: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = s2f(UT.nutawwir);
  const typed = Math.floor(lerp(f, t0, s2f(UT.mutakamila) + 10, 0, 1, (x) => x) * CODE.length * 20);
  const editorOut = lerp(f, s2f(UT.mawaqi) - 10, s2f(UT.mawaqi) + 2, 0, 1, easeInOut);
  const chips = [
    { t: UT.mawaqi, x: 'مواقع إلكترونية', i: <IcGlobe size={60} color={MINT} sw={3.4} /> },
    { t: UT.matajir, x: 'ومتاجر', i: <IcCart size={60} color={MINT} /> },
    { t: UT.tatbiqat, x: 'وتطبيقات جوال', i: <IcMobile size={60} color={MINT} /> },
    { t: UT.idariya, x: 'وأنظمة إدارية', i: <IcGear size={60} color={MINT} /> },
    { t: UT.mabiat, x: 'وأنظمة مبيعات ومخزون', i: <IcBox size={60} color={MINT} /> },
  ];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #050c2c, ${NAVY})` }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(111,227,174,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(111,227,174,0.05) 2px, transparent 2px)', backgroundSize: '54px 54px' }} />
      <div style={{ position: 'absolute', top: 150, right: PAD, left: PAD, direction: 'rtl' }}>
        <Dept at={s2f(UT.qism)} icon={<IcCode size={52} color="#fff" sw={4.4} />} title="قسم البرمجيات والتطوير" bg={GREEN} ink="#fff" />
      </div>
      <div style={{ position: 'absolute', top: 330, right: PAD, left: PAD }}>
        <Line at={s2f(UT.nutawwir) - 3} size={70} color="#fff">نطوّر الحلول الرقمية،</Line>
        <Line at={s2f(UT.nuhawwil) - 3} size={62} color={MINT}>ونحوّل أفكارك إلى مشاريع تقنية متكاملة</Line>
      </div>
      {/* code editor window */}
      {editorOut < 1 && (
        <div style={{ position: 'absolute', top: 700, left: PAD, right: PAD, borderRadius: 28, overflow: 'hidden', background: '#0a1238', border: '2px solid rgba(111,227,174,0.25)', boxShadow: '0 30px 70px rgba(0,0,0,0.45)', transform: `scale(${interpolate(f, [s2f(UT.nutawwir) - 8, s2f(UT.nutawwir) + 4], [0.85, 1], clamp) * (1 - editorOut * 0.2)})`, opacity: lerp(f, s2f(UT.nutawwir) - 8, s2f(UT.nutawwir) + 2, 0, 1) * (1 - editorOut) }}>
          <div style={{ height: 56, background: '#111b4d', display: 'flex', alignItems: 'center', gap: 12, padding: '0 22px' }}>
            {['#ff6058', '#ffbd2e', '#28c840'].map((c) => <div key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
            <span style={{ fontFamily: EN, fontWeight: 500, fontSize: 24, color: 'rgba(255,255,255,0.5)', marginLeft: 18 }}>project.tsx</span>
          </div>
          <div style={{ padding: '30px 36px 40px', direction: 'ltr', fontFamily: "'Noto Sans Mono', 'Courier New', monospace", fontSize: 40, lineHeight: 1.7 }}>
            {CODE.map((row, r) => {
              const shown = Math.max(0, Math.min(20, typed - r * 20));
              let left = Math.ceil((shown / 20) * row.join('').length);
              return (
                <div key={r} style={{ whiteSpace: 'pre', minHeight: 68 }}>
                  <span style={{ color: 'rgba(255,255,255,0.25)', marginRight: 26 }}>{r + 1}</span>
                  {row.map((tok, k) => {
                    const part = tok.slice(0, Math.max(0, left));
                    left -= tok.length;
                    const col = k === 0 ? '#6FE3AE' : k === 3 ? '#ffcf70' : k === 1 ? '#9ecbff' : '#e8ecff';
                    return <span key={k} style={{ color: col, direction: 'ltr', unicodeBidi: 'isolate' }}>{part}</span>;
                  })}
                  {shown > 0 && shown < 20 && f % 16 < 9 && <span style={{ color: MINT }}>▍</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* services */}
      <div style={{ position: 'absolute', top: 700, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {chips.map((c, i) => <Chip key={i} at={s2f(c.t)} icon={c.i} text={c.x} dark />)}
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 3. MARKETING — the social profile app ======================= */
const Marketing: React.FC = () => {
  const f = useCurrentFrame();
  const na = s2f(UT.nuassis);
  const prof = lerp(f, na - 6, na + 10, 0, 1, back);
  const likes = Math.round(interpolate(f, [na, s2f(UT.malaffat) + 20], [0, 2480], clamp));
  const posts = [UT.nusammim, UT.hawiya, UT.muhtawa, UT.nujahhiz];
  const chips = [
    { t: UT.nuassis, x: 'نأسّس حسابات التواصل', i: <IcUsers size={60} color={GREEN} /> },
    { t: UT.nusammim, x: 'ونصمّم الشعارات والهوية البصرية', i: <IcPen size={60} color={GREEN} /> },
    { t: UT.muhtawa, x: 'والمحتوى التسويقي', i: <IcImage size={60} color={GREEN} /> },
    { t: UT.nujahhiz, x: 'ونجهّز ملفاتك التعريفية', i: <IcDoc size={60} color={GREEN} sw={3.4} /> },
  ];
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(8,24,84,0.08) 2.5px, transparent 2.5px)', backgroundSize: '44px 44px' }} />
      <div style={{ position: 'absolute', top: 150, right: PAD, left: PAD, direction: 'rtl' }}>
        <Dept at={s2f(UT.qism2)} icon={<IcMega size={52} color={NAVY} sw={4.4} />} title="وقسم التسويق الرقمي" bg={MINT} ink={NAVY} />
      </div>
      {/* social profile card */}
      <div style={{ position: 'absolute', top: 350, left: PAD, right: PAD, background: '#fff', borderRadius: 40, padding: 34, boxShadow: '0 24px 60px rgba(8,24,84,0.12)', transform: `scale(${prof})`, transformOrigin: 'center top', opacity: f >= na - 6 ? 1 : 0, direction: 'rtl' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <div style={{ width: 130, height: 130, borderRadius: 65, padding: 6, background: `conic-gradient(${GREEN}, ${MINT}, ${GREEN})` }}>
            <div style={{ width: '100%', height: '100%', borderRadius: 60, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Mark size={84} /></div>
          </div>
          <div style={{ flex: 1, display: 'flex', justifyContent: 'space-around' }}>
            {[[String(posts.filter((p) => f >= s2f(p)).length * 3), 'منشور'], [likes.toLocaleString('en-US'), 'إعجاب']].map(([n, l], i) => (
              <div key={i} style={{ textAlign: 'center' }}>
                <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 52, color: NAVY }}>{n}</div>
                <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 28, color: '#5b6a92' }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginTop: 28 }}>
          {posts.map((p, i) => {
            const q = lerp(f, s2f(p) - 3, s2f(p) + 8, 0, 1, back);
            const bg = [NAVY, GREEN, MINT, '#1f3f9a'][i];
            return (
              <div key={i} style={{ aspectRatio: '1', borderRadius: 18, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${q})`, opacity: f >= s2f(p) - 3 ? 1 : 0.0 }}>
                {i === 0 ? <IcPen size={70} color="#fff" /> : i === 1 ? <Mark size={74} mono="#fff" /> : i === 2 ? <IcImage size={70} color={NAVY} /> : <IcHeart size={66} color={MINT} />}
              </div>
            );
          })}
        </div>
      </div>
      <div style={{ position: 'absolute', top: 870, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 24 }}>
        {chips.map((c, i) => <Chip key={i} at={s2f(c.t)} icon={c.i} text={c.x} size={i === 1 ? 40 : 46} />)}
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 4. SOLUTION — every icon under one roof ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const il = s2f(UT.ila), am = s2f(UT.amalak), sq = s2f(UT.saqf), sh = s2f(UT.shater);
  const gather = lerp(f, am - 4, sq + 4, 0, 1, easeInOut);
  const roof = lerp(f, sq - 6, sq + 10, 0, 1, back);
  const icons = [
    { i: <IcDoc size={86} color="#fff" sw={3.4} />, bg: '#1f3f9a' },
    { i: <IcGov size={86} color="#fff" sw={3.4} />, bg: '#1f3f9a' },
    { i: <IcCode size={90} color="#fff" sw={4} />, bg: GREEN },
    { i: <IcMega size={90} color={NAVY} sw={4} />, bg: MINT },
  ];
  return (
    <AbsoluteFill>
      <BrandBg />
      <div style={{ position: 'absolute', top: 170, right: PAD, left: PAD }}>
        <Line at={s2f(UT.min) - 3} size={96} color="#fff">من الترخيص</Line>
        <Line at={il - 3} size={96} color={MINT}>إلى التسويق…</Line>
      </div>
      {/* roof = the brand chevron */}
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - roof) * -260}px) scale(${0.6 + roof * 0.4})`, opacity: Math.min(1, roof * 1.5) }}>
        <svg width={760} height={230} viewBox="0 0 760 230">
          <path d="M20 210 L380 20 L740 210" fill="none" stroke={MINT} strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div style={{ position: 'absolute', top: 900, left: 0, right: 0, height: 220 }}>
        {icons.map((ic, i) => {
          const sx = [-380, -130, 130, 380][i], sy = [-160, 140, -120, 170][i];
          const tx = (i - 1.5) * 200;
          const x = sx + (tx - sx) * gather, y = sy * (1 - gather);
          const p = lerp(f, s2f(UT.min) + i * 4, s2f(UT.min) + i * 4 + 12, 0, 1, back);
          return (
            <div key={i} style={{ position: 'absolute', left: 540 - 85 + x, top: y, width: 170, height: 170, borderRadius: 44, background: ic.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 18px 40px rgba(0,0,0,0.3)', transform: `scale(${p})` }}>{ic.i}</div>
          );
        })}
      </div>
      {f >= am - 3 && (
        <div style={{ position: 'absolute', top: 1260, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, am - 3, am + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg="#fff" color={NAVY} size={72}>أعمالك كلها</Tag>
        </div>
      )}
      {f >= sq - 3 && (
        <div style={{ position: 'absolute', top: 1400, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, sq - 3, sq + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={GREEN} size={72}>تحت سقف واحد</Tag>
        </div>
      )}
      {f >= sh - 6 && (
        <div style={{ position: 'absolute', top: 1560, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl', opacity: lerp(f, sh - 6, sh + 4, 0, 1) }}>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 72, color: '#fff' }}>مع الشاطر</span>
          <Mark size={130} p={lerp(f, sh - 6, sh + 14, 0, 1)} glow={0.6} />
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 5. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const ot = s2f(UT.otlub), mn = s2f(UT.min2), card = s2f(UT.card), fin = s2f(UT.final);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const bp = lerp(f, mn - 2, mn + 8, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < mn + 4 && (
        <div style={{ position: 'absolute', top: 420, right: PAD, left: PAD, opacity: 1 - lerp(f, mn - 3, mn + 4, 0, 1) }}>
          <Line at={ot - 2} size={104} color="#fff">اطلب خدمتك الرقمية</Line>
          <Line at={s2f(UT.alyawm) - 4} size={130} color={MINT}>اليوم…</Line>
        </div>
      )}
      {f >= mn - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${bp})`, background: '#fff', borderRadius: 99, padding: '22px 56px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: NAVY, whiteSpace: 'nowrap' }}>من الشاطر</span>
            <IcPhone size={66} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [mn, mn + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, mn + 12, mn + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} sections={CONTACT.departments} />
    </AbsoluteFill>
  );
};

/* ---------- transition: app-switcher swipe ---------- */
const SCENES: { from: number; to: number; el: React.ReactNode }[] = [
  { from: 0, to: UCUTS.soft, el: <Hook /> },
  { from: UCUTS.soft, to: UCUTS.mkt, el: <Software /> },
  { from: UCUTS.mkt, to: UCUTS.sol, el: <Marketing /> },
  { from: UCUTS.sol, to: UCUTS.cta, el: <Solution /> },
  { from: UCUTS.cta, to: LAUNCH_DURATION, el: <Cta /> },
];
const D = 12;
const Swipe: React.FC<{ from: number; to: number; first: boolean; last: boolean; children: React.ReactNode }> = ({ from, to, first, last, children }) => {
  const f = useCurrentFrame();
  if (f < from - (first ? 0 : D) || f >= to + (last ? 0 : D)) return null;
  // enter from the left (RTL reading moves forward to the left), exit to the right
  const pin = first ? 1 : lerp(f, from - D, from + D, 0, 1, easeInOut);
  const pout = last ? 0 : lerp(f, to - D, to + D, 0, 1, easeInOut);
  const shrink = Math.max(1 - pin, pout);
  const x = (1 - pin) * -1150 + pout * 1150;
  return (
    <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${1 - Math.sin(Math.PI * Math.min(1, shrink * 2) / 2) * 0.14})`, borderRadius: shrink > 0.001 ? 70 : 0, overflow: 'hidden', boxShadow: shrink > 0.001 ? '0 40px 120px rgba(0,0,0,0.6)' : 'none' }}>
      {children}
    </AbsoluteFill>
  );
};

const isDark = (f: number) => !(f >= UCUTS.mkt && f < UCUTS.sol);
const WM: React.FC = () => {
  const f = useCurrentFrame();
  return <Watermark tone={isDark(f) ? 'light' : 'dark'} />;
};

export const LaunchAd: React.FC = () => (
  <AbsoluteFill style={{ background: '#030820' }}>
    {SCENES.map((s, i) => (
      <Swipe key={i} from={s.from} to={s.to} first={i === 0} last={i === SCENES.length - 1}>{s.el}</Swipe>
    ))}
    <WM />
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
export const _r = Range;
