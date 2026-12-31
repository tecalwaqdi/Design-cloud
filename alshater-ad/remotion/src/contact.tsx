import React from 'react';
import { useCurrentFrame } from 'remotion';
import { AR, C, EN, lerp } from './fx';
import { IcAt, IcGlobe, IcGov, IcPhone, IcPin } from './icons';
import { CONTACT } from './data';

/** End-card contact panel. Data from https://alshater.sa/contact/ (data.ts).
 *  Layout (client-approved order): web · social · hours on top, then the two branches, then «الإدارة العامة» last.
 *  Every section uses the same title / address / number styles so the card reads as one tidy list. */
const NUM = 40; // one size for every phone number
const TITLE = 34;
const ADDR = 27;
const INDENT = 52;

export type CardSection = { name: string; addr?: string; phones: string[]; icon?: 'pin' | 'gov' | 'phone' };
/** `sections` overrides the default branches list (e.g. department numbers in the launch video). «الإدارة العامة» is always last. */
/** `row` = sections shown side by side in one block (e.g. the two department lines), placed before «الإدارة العامة». */
export const ContactCard: React.FC<{ card: number; up: number; top: number; sections?: CardSection[]; row?: CardSection[] }> = ({ card, up, top, sections: custom, row }) => {
  const f = useCurrentFrame();
  if (f < card - 4) return null;
  const fade = (k: number) => {
    const p = lerp(f, card + 6 + k * 5, card + 16 + k * 5, 0, 1);
    return { opacity: p, transform: `translateX(${(1 - p) * 60}px)` };
  };
  const num = (n: string, size = NUM, color = '#fff') => (
    <span style={{ fontFamily: EN, fontWeight: 700, fontSize: size, color, letterSpacing: 1.5, direction: 'ltr', unicodeBidi: 'isolate' }}>{n}</span>
  );
  const divider = (m = '16px 0') => <div style={{ height: 2, background: 'rgba(111,227,174,0.28)', margin: m }} />;
  const icon = { pin: IcPin, gov: IcGov, phone: IcPhone };
  const sections = [
    ...(custom
      ? custom.map((c) => ({ Icon: icon[c.icon ?? 'phone'], name: c.name, addr: c.addr, phones: c.phones }))
      : CONTACT.branches.map((b) => ({ Icon: IcPin, name: b.name, addr: b.addr as string | undefined, phones: b.phones }))),
  ];
  const mgmt = { Icon: IcGov, name: 'الإدارة العامة', addr: undefined as string | undefined, phones: [CONTACT.customer] };
  return (
    <div style={{ position: 'absolute', left: 50, right: 50, top, transform: `translateY(${(1 - up) * 900}px)`, borderRadius: 40, background: 'rgba(5,14,58,0.92)', border: '2px solid rgba(111,227,174,0.6)', boxShadow: '0 30px 70px rgba(0,0,0,0.5)', padding: '24px 40px 26px', direction: 'rtl' }}>
      {/* web · social · hours */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', ...fade(0) }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <IcGlobe size={38} sw={4} />
          {num(CONTACT.web, 36, C.mint)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <IcAt size={38} sw={4} />
          {num(CONTACT.social, 36, C.mint)}
        </div>
      </div>
      <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 26, color: '#bfc8e6', marginTop: 8, textAlign: 'center', ...fade(0) }}>{CONTACT.hours}</div>
      {/* branches + general administration (last) — identical structure */}
      {[...sections, ...(row ? [null] : []), mgmt].map((s, i) => s === null ? (
        <div key="row" style={fade(1 + i)}>
          {divider('14px 0')}
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20 }}>
            {row!.map((r) => (
              <div key={r.name} style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <IcPhone size={34} sw={4} />
                  <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 30, color: C.mint, whiteSpace: 'nowrap' }}>{r.name}</span>
                </div>
                <div style={{ marginTop: 6, marginRight: 46 }}>{num(r.phones[0])}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div key={s.name} style={fade(1 + i)}>
          {divider(i === 0 ? '16px 0 14px' : '14px 0')}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <s.Icon size={38} sw={4} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: TITLE, color: C.mint }}>{s.name}</span>
          </div>
          {s.addr && <div style={{ fontFamily: AR, fontWeight: 700, fontSize: ADDR, color: '#dfe6ff', marginTop: 4, marginRight: INDENT, lineHeight: 1.35 }}>{s.addr}</div>}
          <div style={{ display: 'flex', alignItems: 'center', gap: 30, marginTop: 6, marginRight: INDENT }}>
            {s.phones.map((p) => (
              <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <IcPhone size={30} sw={4} />
                {num(p)}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
