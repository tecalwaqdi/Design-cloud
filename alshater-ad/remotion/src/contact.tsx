import React from 'react';
import { useCurrentFrame } from 'remotion';
import { AR, C, EN, lerp } from './fx';
import { IcAt, IcGlobe, IcPhone, IcPin } from './icons';
import { CONTACT } from './data';

/** End-card contact panel. Data from https://alshater.sa/contact/ (see data.ts). `card` = frame it starts, `up` = slide-in 0..1. */
export const ContactCard: React.FC<{ card: number; up: number; top: number }> = ({ card, up, top }) => {
  const f = useCurrentFrame();
  const fade = (k: number) => {
    const p = lerp(f, card + 6 + k * 5, card + 16 + k * 5, 0, 1);
    return { opacity: p, transform: `translateX(${(1 - p) * 60}px)` };
  };
  if (f < card - 4) return null;
  const num = (n: string, size: number, color = '#fff') => (
    <span style={{ fontFamily: EN, fontWeight: 700, fontSize: size, color, letterSpacing: 2, direction: 'ltr', unicodeBidi: 'isolate' }}>{n}</span>
  );
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top, transform: `translateY(${(1 - up) * 900}px)`, borderRadius: 40, background: 'rgba(5,14,58,0.92)', border: '2px solid rgba(111,227,174,0.6)', boxShadow: '0 30px 70px rgba(0,0,0,0.5)', padding: '26px 40px 30px', direction: 'rtl' }}>
      {/* branches */}
      {CONTACT.branches.map((b, i) => (
        <div key={b.name} style={{ marginBottom: i === 0 ? 18 : 0, ...fade(i) }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <IcPin size={42} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: C.mint }}>{b.name}</span>
          </div>
          <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 29, color: '#dfe6ff', marginTop: 4, marginRight: 56, lineHeight: 1.35 }}>{b.addr}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 26, marginTop: 6, marginRight: 56 }}>
            {b.phones.map((p) => (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IcPhone size={34} sw={4} />
                {num(p, 42)}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div style={{ height: 2, background: 'rgba(111,227,174,0.35)', margin: '18px 0 14px' }} />
      {/* web · social · hours */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...fade(2) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <IcGlobe size={42} sw={4} />
          {num(CONTACT.web, 40, C.mint)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <IcAt size={42} sw={4} />
          {num(CONTACT.social, 40, C.mint)}
        </div>
      </div>
      <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 27, color: '#bfc8e6', marginTop: 12, textAlign: 'center', ...fade(3) }}>{CONTACT.hours}</div>
      <div style={{ height: 2, background: 'rgba(111,227,174,0.35)', margin: '16px 0 14px' }} />
      {/* general administration — last, per client */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, ...fade(5) }}>
        <IcPhone size={56} />
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: C.mint }}>الإدارة العامة</span>
        <div style={{ flex: 1 }} />
        {num(CONTACT.customer, 62)}
      </div>
    </div>
  );
};
