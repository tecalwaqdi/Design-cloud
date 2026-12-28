import React from 'react';
import { AbsoluteFill } from 'remotion';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN } from './fx';
import { Mark, Wordmark } from './logo';

/* WhatsApp background for «قسم التقنية والتطوير» — same layout as the client's general card
   (navy, centred logo, quality-management line), plus the department label. Square 1080×1080 and phone 1080×1920. */
const CodeMark: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={C.mint} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 18 L8 32 L22 46 M42 18 L56 32 L42 46 M36 12 L28 52" />
  </svg>
);
const Card: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', direction: 'rtl' }}>
    <Mark size={250 * s} />
    <div style={{ marginTop: 34 * s }}><Wordmark width={640 * s} /></div>
    <div style={{ marginTop: 46 * s, display: 'flex', alignItems: 'center', gap: 18 * s, padding: `${12 * s}px ${36 * s}px ${20 * s}px`, borderRadius: 999, border: `${2.5 * s}px solid ${C.mint}`, background: 'rgba(111,227,174,0.10)' }}>
      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 50 * s, color: '#fff', whiteSpace: 'nowrap' }}>قسم التقنية والتطوير</span>
      <CodeMark size={54 * s} />
    </div>
    <div style={{ marginTop: 44 * s, width: 60 * s, height: 3 * s, borderRadius: 2, background: C.green }} />
    <div style={{ marginTop: 34 * s, fontFamily: AR, fontWeight: 700, fontSize: 36 * s, lineHeight: 1.75, color: '#fff', textAlign: 'center' }}>
      نهتم بخدمتكم وبملاحظاتكم على الخدمة،<br />يمكنكم التواصل مع إدارة الأداء والجودة
    </div>
    <div style={{ marginTop: 14 * s, fontFamily: EN, fontWeight: 700, fontSize: 46 * s, letterSpacing: 2 * s, color: C.mint, direction: 'ltr' }}>0558874875</div>
  </div>
);
const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 40%, #0f2470 0%, #081854 55%, #040b2e 100%)' }}>
    <AbsoluteFill style={{ backgroundImage: 'radial-gradient(rgba(111,227,174,0.07) 2px, transparent 2px)', backgroundSize: '46px 46px' }} />
  </AbsoluteFill>
);
export const WhatsappTechSquare: React.FC = () => (
  <AbsoluteFill><Bg /><AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}><Card s={1} /></AbsoluteFill></AbsoluteFill>
);
export const WhatsappTechPhone: React.FC = () => (
  <AbsoluteFill><Bg /><AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}><Card s={1.12} /></AbsoluteFill></AbsoluteFill>
);
