import React from 'react';
import { AbsoluteFill } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN } from './fx';
import { Lockup, Mark } from './logo';
import { IcCheck, IcPhone } from './icons';

/* «باقات التقنية والتطوير» — offers WITHOUT prices (client request). Instead of a price every card says
   «عرض سعر مخصص لنشاطك». Features come from the department flyer only (no page counts, durations or guarantees).
   Story 1080×1920 (cards stacked) and post 1080×1350 (three columns). */
const NAVY = C.navy, GREEN = C.green, MINT = C.mint;
const TECH_PHONE = '0533646402';

type Pkg = { name: string; sub: string; icon: React.ReactNode; feats: string[]; hot?: boolean };
const Ic: React.FC<{ d: string; color: string; size: number }> = ({ d, color, size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const ROCKET = 'M32 6 C44 14 46 30 40 44 H24 C18 30 20 14 32 6 Z M24 44 l-8 8 v-12 M40 44 l8 8 v-12 M28 52 h8 M32 22 a4 4 0 1 0 0.01 0';
const CART = 'M6 10 h8 l6 30 h30 l6 -20 H18 M24 50 a4 4 0 1 0 0.01 0 M46 50 a4 4 0 1 0 0.01 0';
const LAYERS = 'M32 6 L58 20 L32 34 L6 20 Z M6 32 L32 46 L58 32 M6 44 L32 58 L58 44';
const PKGS = (c: string, ch: string): Pkg[] => [
  { name: 'باقة الانطلاقة', sub: 'حضور رقمي احترافي لنشاطك', icon: <Ic d={ROCKET} color={c} size={64} />,
    feats: ['موقع تعريفي لنشاطك', 'تصميم متجاوب مع الجوال', 'ألوان وهوية تناسب نشاطك', 'ربط حسابات التواصل'] },
  { name: 'باقة المتجر', sub: 'متجر جاهز يستقبل طلباتك', icon: <Ic d={CART} color={ch} size={64} />, hot: true,
    feats: ['متجر إلكتروني متكامل', 'لوحة تحكم بالمنتجات والطلبات', 'ربط بوابات الدفع والشحن', 'تجربة شراء سهلة وسريعة'] },
  { name: 'باقة الأنظمة', sub: 'حلول مخصصة تدير أعمالك', icon: <Ic d={LAYERS} color={c} size={64} />,
    feats: ['تطبيقات جوال', 'أنظمة إدارية مخصصة', 'أنظمة مبيعات ومخزون', 'مشاريع تقنية متكاملة'] },
];

const Bg: React.FC<{ h: number }> = ({ h }) => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, #040b2e 0%, ${NAVY} 45%, #0a2a66 100%)`, overflow: 'hidden' }}>
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 60% 14% at 15% 0%, rgba(150,240,200,0.45), transparent 70%), radial-gradient(ellipse 60% 25% at 50% 55%, rgba(42,166,160,0.25), transparent 70%), radial-gradient(ellipse 70% 18% at 90% 100%, rgba(42,166,160,0.4), transparent 70%)` }} />
    <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(111,227,174,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(111,227,174,0.05) 2px, transparent 2px)', backgroundSize: '54px 54px' }} />
    <div style={{ position: 'absolute', left: -300, top: h * 0.35, opacity: 0.05 }}><Mark size={900} mono="#fff" /></div>
  </AbsoluteFill>
);

const Header: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <div style={{ direction: 'rtl', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 * s, padding: `${8 * s}px ${26 * s}px ${14 * s}px`, borderRadius: 99, background: 'rgba(111,227,174,0.12)', border: `2px solid ${MINT}` }}>
      <Ic d="M22 18 L8 32 L22 46 M42 18 L56 32 L42 46 M36 12 L28 52" color={MINT} size={38 * s} />
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32 * s, color: MINT }}>قسم التقنية والتطوير</span>
    </div>
    <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 92 * s, color: '#fff', marginTop: 18 * s, lineHeight: 1.2 }}>اختر باقتك الرقمية</div>
    <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 36 * s, color: '#c9d3f0', marginTop: 10 * s }}>ونفصّل لك العرض على مقاس مشروعك</div>
  </div>
);

const PriceBox: React.FC<{ hot?: boolean; s: number; short?: boolean }> = ({ hot, s, short }) => (
  <div style={{ borderRadius: 18 * s, padding: `${10 * s}px ${18 * s}px ${16 * s}px`, background: hot ? 'rgba(8,24,84,0.12)' : 'rgba(111,227,174,0.1)', border: `2px dashed ${hot ? 'rgba(8,24,84,0.35)' : 'rgba(111,227,174,0.45)'}`, textAlign: 'center' }}>
    <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32 * s, color: hot ? NAVY : MINT, whiteSpace: 'nowrap' }}>{short ? 'عرض سعر مخصص' : 'عرض سعر مخصص لنشاطك'}</span>
  </div>
);

const Card: React.FC<{ p: Pkg; s: number; compact?: boolean }> = ({ p, s, compact }) => {
  const ink = p.hot ? NAVY : '#fff';
  const sub = p.hot ? '#1d3a7a' : '#c9d3f0';
  return (
    <div style={{ position: 'relative', direction: 'rtl', borderRadius: 34 * s, padding: compact ? `${30 * s}px ${24 * s}px` : `${30 * s}px ${40 * s}px`, background: p.hot ? `linear-gradient(160deg, ${MINT}, ${GREEN})` : 'rgba(255,255,255,0.06)', border: p.hot ? 'none' : '2px solid rgba(111,227,174,0.3)', boxShadow: p.hot ? '0 30px 70px rgba(59,173,127,0.35)' : 'none', flex: 1, display: 'flex', flexDirection: 'column' }}>
      {p.hot && (
        <div style={{ position: 'absolute', top: -22 * s, left: 30 * s, background: NAVY, color: '#fff', fontFamily: AR, fontWeight: 800, fontSize: 24 * s, padding: `${6 * s}px ${20 * s}px ${10 * s}px`, borderRadius: 99, border: `2px solid ${MINT}` }}>الأنسب للمتاجر</div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 * s, flexDirection: compact ? 'column' : 'row', textAlign: compact ? 'center' : 'right' }}>
        <div style={{ width: 96 * s, height: 96 * s, borderRadius: 26 * s, background: p.hot ? 'rgba(8,24,84,0.12)' : 'rgba(111,227,174,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, }}><div style={{ transform: `scale(${s * 1.15})`, display: 'flex' }}>{p.icon}</div></div>
        <div>
          <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 50 * s, color: ink, lineHeight: 1.25 }}>{p.name}</div>
          <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 28 * s, color: sub, marginTop: 4 * s, lineHeight: 1.4 }}>{p.sub}</div>
        </div>
      </div>
      <div style={{ marginTop: 20 * s, display: compact ? 'flex' : 'grid', flexDirection: 'column', gridTemplateColumns: '1fr 1fr', gap: `${12 * s}px ${20 * s}px` }}>
        {p.feats.map((f) => (
          <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 * s }}>
            <div style={{ marginTop: 4 * s, flexShrink: 0 }}><IcCheck size={30 * s} color={p.hot ? NAVY : MINT} sw={5} /></div>
            <span style={{ fontFamily: AR, fontWeight: 700, fontSize: 29 * s, color: ink, lineHeight: 1.4 }}>{f}</span>
          </div>
        ))}
      </div>
      <div style={{ flex: 1, minHeight: 18 * s }} />
      <PriceBox hot={p.hot} s={s} short={compact} />
    </div>
  );
};

const Note: React.FC<{ top: number; s: number }> = ({ top, s }) => (
  <div style={{ position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', direction: 'rtl' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 22 * s }}>
      {['تصميم حسب احتياجك', 'من الفكرة إلى الإطلاق', 'حلول رقمية متكاملة'].map((t, i) => (
        <React.Fragment key={t}>
          {i > 0 && <div style={{ width: 10 * s, height: 10 * s, borderRadius: 5 * s, background: GREEN }} />}
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32 * s, color: '#fff', whiteSpace: 'nowrap' }}>{t}</span>
        </React.Fragment>
      ))}
    </div>
  </div>
);
const CallBtn: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 * s }}>
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 20 * s, background: '#fff', borderRadius: 99, padding: `${18 * s}px ${48 * s}px ${26 * s}px`, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 50 * s, color: NAVY, whiteSpace: 'nowrap' }}>اطلب عرضك الآن</span>
      <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 46 * s, color: GREEN, letterSpacing: 2 * s, direction: 'ltr' }}>{TECH_PHONE}</span>
      <IcPhone size={50 * s} color={NAVY} sw={4} />
    </div>
  </div>
);

export const PackagesStory: React.FC = () => {
  const pk = PKGS(MINT, NAVY);
  return (
    <AbsoluteFill>
      <Bg h={1920} />
      <div style={{ position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><Lockup scale={0.42} /></div>
      <div style={{ position: 'absolute', top: 210, left: 60, right: 60 }}><Header s={0.92} /></div>
      <div style={{ position: 'absolute', top: 530, left: 56, right: 56, display: 'flex', flexDirection: 'column', gap: 46 }}>
        {pk.map((p) => <Card key={p.name} p={p} s={0.93} />)}
      </div>
      <Note top={1650} s={0.95} />
      <div style={{ position: 'absolute', bottom: 70, left: 0, right: 0 }}><CallBtn s={0.9} /></div>
    </AbsoluteFill>
  );
};

export const PackagesPost: React.FC = () => {
  const pk = PKGS(MINT, NAVY);
  return (
    <AbsoluteFill>
      <Bg h={1350} />
      <div style={{ position: 'absolute', top: 50, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><Lockup scale={0.34} /></div>
      <div style={{ position: 'absolute', top: 160, left: 40, right: 40 }}><Header s={0.78} /></div>
      <div style={{ position: 'absolute', top: 450, left: 22, right: 22, display: 'flex', gap: 14, direction: 'rtl', alignItems: 'stretch' }}>
        {pk.map((p) => <Card key={p.name} p={p} s={0.76} compact />)}
      </div>
      <Note top={1040} s={0.82} />
      <div style={{ position: 'absolute', bottom: 50, left: 0, right: 0 }}><CallBtn s={0.72} /></div>
    </AbsoluteFill>
  );
};
