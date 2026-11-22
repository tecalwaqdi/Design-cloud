import React from 'react';
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-kufi-arabic/700.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, Bokeh, BrandBg, C, EN, Flash, Grain, H, KUFI, Particles, Range, Shockwave, Vignette, back, clamp, ease, easeIn, easeInOut, lerp, s2f, shake } from './fx';
import { Lockup, Mark } from './logo';
import { IcAt, IcCheck, IcDoc, IcGlobe, IcPhone, IcPin, IcShop } from './icons';
import { CONTACT } from './data';

/* VO: assets/balady/vo_a.mp3 (RAED ALOTAIBI, eleven_v4). Part 1 (vo 0–9.80) at +0.25 s, part 2 (vo 9.85→) at +0.80 s
   — a beat of silence after «…من سجلّك التجاري!». Word timings from ElevenLabs Scribe. */
const p1 = (v: number) => +(v + 0.25).toFixed(2);
const p2 = (v: number) => +(v + 0.8).toFixed(2);
export const BT = {
  wasalatk: p1(0.274), indak: p1(1.664), thalatheen: p1(2.0), tatla: p1(3.52), tarkhees: p1(4.08),
  waitha: p1(5.987), mumkin: p1(7.2), yinhathif: p1(7.52), sijillak: p1(8.48), tijariEnd: p1(9.64),
  laTasheel: p2(9.992), khalliha: p2(10.96), shater: p2(11.56),
  name: p2(12.533), isdar: p2(15.12), yukammil: p2(16.56), bisura: p2(18.24), ihtirafia: p2(18.88),
  laTantathir: p2(20.053), akhirYom: p2(20.56), tawasal: p2(21.28),
  finalHit: 30.39, // music_a resolve (48.35 s) after the bar-aligned jump 30.33 → 44.34
};
export const BALADY_DURATION = s2f(31.5);
const RED = '#e5484d';

/* ---------------- shared bits ---------------- */
const Pill: React.FC<{ children: React.ReactNode; bg?: string; color?: string; size?: number; style?: React.CSSProperties }> = ({ children, bg = C.green, color = '#fff', size = 54, style }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.3, direction: 'rtl', padding: `${size * 0.18}px ${size * 0.7}px ${size * 0.3}px`, borderRadius: 99, background: bg, fontFamily: AR, fontWeight: 800, fontSize: size, color, boxShadow: '0 16px 40px rgba(0,0,15,0.4)', ...style }}>
    {children}
  </div>
);

const Calendar: React.FC<{ n: number | string; size?: number; tint?: string; done?: number }> = ({ n, size = 260, tint = C.green, done = 0 }) => {
  const k = size / 260;
  return (
    <div style={{ width: size, height: size * 1.05, borderRadius: 36 * k, background: '#fff', boxShadow: '0 30px 60px rgba(0,0,20,0.55)', overflow: 'hidden', position: 'relative' }}>
      <div style={{ height: 70 * k, background: tint, display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
        {[0, 1].map((i) => <div key={i} style={{ width: 16 * k, height: 34 * k, borderRadius: 8 * k, background: 'rgba(255,255,255,0.85)', marginTop: -40 * k }} />)}
      </div>
      <div style={{ textAlign: 'center', fontFamily: EN, fontWeight: 700, fontSize: 128 * k, color: C.navy, lineHeight: 1.15 }}>{n}</div>
      <div style={{ textAlign: 'center', fontFamily: AR, fontWeight: 800, fontSize: 40 * k, color: tint, marginTop: -6 * k }}>يوم</div>
      {done > 0 && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(59,173,127,${0.85 * done})` }}>
          <div style={{ transform: `scale(${done})` }}><IcCheck size={170 * k} color="#fff" sw={7} /></div>
        </div>
      )}
    </div>
  );
};

/* the SMS (text from the client's flyer; number masked, no agency logo or link) */
const SMS_HL = (hl1: number, hl2: number, hl3: number) => {
  const mark = (p: number, color: string) => ({ backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundSize: `${p * 100}% 100%`, backgroundPosition: 'right', borderRadius: 6, padding: '0 4px' });
  return (
    <>
      عزيزي المستفيد، صاحب السجل التجاري رقم (XXXXXXXX).
      <br />
      حرصاً على توافق بيانات نشاطكم مع المتطلبات البلدية، نأمل منكم التكرم <span style={mark(hl2, 'rgba(111,227,174,0.55)')}>بإصدار الترخيص البلدي</span> للنشاط خلال مدة <span style={{ ...mark(hl1, 'rgba(255,214,102,0.75)'), fontWeight: 800 }}>30 يوماً</span> من تاريخ هذه الرسالة، تفادياً لتطبيق الإجراءات المقررة وفق نظام السجل التجاري، والتي قد تشمل <span style={{ ...mark(hl3, 'rgba(229,72,77,0.6)'), fontWeight: 800 }}>حذف النشاط من السجل التجاري</span>.
      <br />
      نسعد بخدمتكم
    </>
  );
};

const PhoneShell: React.FC<{ w: number; children: React.ReactNode }> = ({ w, children }) => (
  <div style={{ width: w, height: w * 2.0, borderRadius: w * 0.14, background: '#0b0f1e', padding: w * 0.035, boxShadow: '0 50px 100px rgba(0,0,20,0.7), 0 0 0 3px #39415f, 0 0 80px rgba(111,227,174,0.15)' }}>
    <div style={{ width: '100%', height: '100%', borderRadius: w * 0.11, overflow: 'hidden', position: 'relative', background: '#101522' }}>
      <div style={{ position: 'absolute', top: w * 0.03, left: '50%', marginLeft: -w * 0.16, width: w * 0.32, height: w * 0.08, borderRadius: 99, background: '#000', zIndex: 5 }} />
      {children}
    </div>
  </div>
);

/* ======================= 1. HOOK: the message (0 – 5.95) ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const buzz = f < 14 ? Math.sin(f * 2.6) * 10 * (1 - f / 14) : 0;
  const notif = lerp(f, 3, 12, 0, 1, back);
  const open = lerp(f, s2f(1.55), s2f(2.05), 0, 1, easeInOut); // notification → full message
  const zoom = interpolate(f, [s2f(2.0), s2f(5.9)], [1, 1.08], clamp);
  const hl1 = lerp(f, s2f(BT.thalatheen), s2f(BT.thalatheen) + 10, 0, 1);
  const hl2 = lerp(f, s2f(BT.tarkhees), s2f(BT.tarkhees) + 10, 0, 1);
  const calIn = lerp(f, s2f(BT.thalatheen) - 2, s2f(BT.thalatheen) + 8, 0, 1, back);
  const W = 620;
  return (
    <AbsoluteFill>
      <BrandBg intensity={0.7} />
      {/* hook headline — on screen from frame 0 */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 }}>
        <div style={{ transform: `scale(${interpolate(f, [0, 6], [1.3, 1], { ...clamp, easing: back })})` }}>
          <Pill bg={RED} size={46} style={{ marginBottom: 18 }}>
            <span style={{ fontSize: 46 }}>⚠</span> تنبيه مهم
          </Pill>
        </div>
        <H size={104} style={{ marginTop: 6, opacity: lerp(f, s2f(BT.wasalatk) - 4, s2f(BT.wasalatk) + 4, 0, 1), transform: `scale(${lerp(f, s2f(BT.wasalatk) - 4, s2f(BT.wasalatk) + 6, 1.4, 1, back)})` }}>
          وصلتك <span style={{ color: C.mint }}>هالرسالة؟!</span>
        </H>
      </AbsoluteFill>
      {/* phone */}
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 520 }}>
        <div style={{ transform: `translateX(${buzz}px) rotate(${buzz * 0.25}deg) scale(${zoom})`, transformOrigin: '50% 30%' }}>
          <PhoneShell w={W}>
            {/* lock screen */}
            <AbsoluteFill style={{ background: `linear-gradient(170deg, #1b2a6b, ${C.navyDeep})`, opacity: 1 - open }}>
              <div style={{ textAlign: 'center', marginTop: 110, fontFamily: EN, fontWeight: 500, fontSize: 120, color: '#fff' }}>9:41</div>
              <div style={{ margin: '40px 26px 0', transform: `translateY(${(1 - notif) * -200}px) scale(${0.9 + notif * 0.1})`, opacity: notif, borderRadius: 34, background: 'rgba(255,255,255,0.92)', padding: '22px 26px', direction: 'rtl', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 54, height: 54, borderRadius: 14, background: '#34c759', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width={32} height={32} viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.6 3.4 6.1L5 21l4-2.1c1 .3 2 .4 3 .4 5.5 0 10-3.6 10-8s-4.5-8-10-8z" fill="#fff" /></svg>
                  </div>
                  <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 32, color: '#111' }}>رسالة جديدة</span>
                  <div style={{ flex: 1 }} />
                  <span style={{ fontFamily: AR, fontSize: 24, color: '#666' }}>الآن</span>
                </div>
                <div style={{ fontFamily: AR, fontSize: 28, color: '#222', marginTop: 12, lineHeight: 1.45 }}>عزيزي المستفيد، صاحب السجل التجاري رقم (XXXXXXXX). حرصاً على توافق بيانات نشاطكم…</div>
              </div>
            </AbsoluteFill>
            {/* message thread */}
            <AbsoluteFill style={{ opacity: open, transform: `translateY(${(1 - open) * 80}px)`, background: '#0f1320' }}>
              <div style={{ height: 120, background: '#1a1f2e', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 18, fontFamily: AR, fontWeight: 700, fontSize: 28, color: '#cfd6e8' }}>رسالة نصية</div>
              <div style={{ margin: '28px 22px 0 60px', padding: '24px 26px', borderRadius: '30px 30px 30px 8px', background: '#2b3040', direction: 'rtl', fontFamily: AR, fontWeight: 400, fontSize: 29, lineHeight: 1.62, color: '#f2f4f8' }}>{SMS_HL(hl1, hl2, 0)}</div>
            </AbsoluteFill>
          </PhoneShell>
        </div>
      </AbsoluteFill>
      {/* 30-day calendar + caption */}
      {f >= s2f(BT.thalatheen) - 2 && (
        <div style={{ position: 'absolute', left: 40, top: 1180, transform: `scale(${calIn}) rotate(${-8 + (1 - calIn) * -30}deg)` }}>
          <Calendar n={30} size={250} />
        </div>
      )}
      {f >= s2f(BT.indak) && (
        <div style={{ position: 'absolute', right: 40, top: 1440, transform: `translateX(${lerp(f, s2f(BT.indak), s2f(BT.indak) + 10, 500, 0)}px)` }}>
          <Pill bg="rgba(8,24,84,0.92)" size={46} style={{ border: `3px solid ${C.mint}` }}>
            عندك <span style={{ color: '#ffd666' }}>30 يوم</span> بس!
          </Pill>
        </div>
      )}
      {f >= s2f(BT.tarkhees) && (
        <div style={{ position: 'absolute', right: 40, top: 1560, transform: `translateX(${lerp(f, s2f(BT.tarkhees), s2f(BT.tarkhees) + 10, 600, 0)}px)` }}>
          <Pill size={46}>
            <IcShop size={52} color="#fff" sw={4} /> الترخيص البلدي لنشاطك
          </Pill>
        </div>
      )}
      <Vignette strength={0.7} />
    </AbsoluteFill>
  );
};

/* ======================= 2. THE RISK (5.95 – 10.75) ======================= */
const ACTIVITIES = ['النشاط الرئيسي', 'نشاط تجاري', 'نشاط فرعي'];
const Risk: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(5.95);
  const q = s2f(BT.waitha);
  const doc = s2f(BT.mumkin) - 4;
  const del = s2f(BT.yinhathif);
  const delP = lerp(f, del + 6, del + 22, 0, 1, easeIn);
  const red = lerp(f, del, del + 6, 0, 1);
  const freeze = f >= s2f(BT.tijariEnd) + 4;
  const days = Math.max(1, Math.round(interpolate(f, [a, s2f(10.3)], [30, 1], clamp)));
  return (
    <AbsoluteFill>
      <BrandBg intensity={0.5} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 60%, rgba(229,72,77,${0.18 + red * 0.2}), rgba(0,0,0,0) 60%)` }} />
      <AbsoluteFill style={{ filter: freeze ? 'saturate(0.4) brightness(0.75)' : undefined }}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 180 }}>
          <div style={{ transform: `scale(${lerp(f, q, q + 7, 1.5, 1, back)}) ${shake(f, q, 8, 10)}`, opacity: lerp(f, q - 2, q + 2, 0, 1), display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl' }}>
            <svg width={110} height={100} viewBox="0 0 110 100"><path d="M55 6 L104 94 H6 Z" fill={RED} stroke="#fff" strokeWidth={5} strokeLinejoin="round" /><rect x="50" y="34" width="10" height="34" rx="5" fill="#fff" /><circle cx="55" cy="80" r="6" fill="#fff" /></svg>
            <H size={96}>وإذا ما التزمت؟</H>
          </div>
        </AbsoluteFill>
        {/* commercial-register document */}
        {f >= doc && (
          <div style={{ position: 'absolute', left: 110, right: 110, top: 520, transform: `translateY(${lerp(f, doc, doc + 12, 300, 0)}px) ${shake(f, del + 6, 10, 14)}`, opacity: lerp(f, doc, doc + 8, 0, 1), borderRadius: 30, background: '#f7f8fb', boxShadow: '0 40px 80px rgba(0,0,20,0.6)', overflow: 'hidden', direction: 'rtl' }}>
            <div style={{ height: 120, background: C.navy, display: 'flex', alignItems: 'center', gap: 20, padding: '0 36px' }}>
              <IcDoc size={70} />
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 54, color: '#fff' }}>السجل التجاري</span>
            </div>
            <div style={{ padding: '26px 36px 34px' }}>
              <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 32, color: '#6b7390', marginBottom: 16 }}>الأنشطة المسجّلة</div>
              {ACTIVITIES.map((t, i) => {
                const target = i === 1;
                const gone = target ? delP : 0;
                return (
                  <div key={i} style={{ position: 'relative', height: target ? 96 * (1 - gone * 0.0) : 96, marginBottom: 16 }}>
                    <div style={{ position: 'absolute', inset: 0, borderRadius: 20, display: 'flex', alignItems: 'center', gap: 20, padding: '0 26px', background: target ? `rgba(229,72,77,${0.12 + red * 0.2})` : '#eef1f7', border: target ? `3px solid rgba(229,72,77,${red})` : '3px solid transparent', transform: `translateX(${-gone * 1100}px) rotate(${-gone * 12}deg)`, opacity: 1 - gone }}>
                      <div style={{ width: 44, height: 44, borderRadius: 12, background: target ? RED : C.green, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {target ? <span style={{ color: '#fff', fontFamily: EN, fontWeight: 700, fontSize: 32, marginTop: -4 }}>×</span> : <IcCheck size={30} color="#fff" sw={7} />}
                      </div>
                      <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: C.navy }}>{t}</span>
                      <div style={{ flex: 1 }} />
                      <div style={{ width: 150, height: 14, borderRadius: 7, background: '#d4d9e6' }} />
                      {target && <div style={{ position: 'absolute', right: 20, left: 20, top: '50%', height: 6, borderRadius: 3, background: RED, transform: `scaleX(${red})`, transformOrigin: 'right' }} />}
                    </div>
                    {target && gone > 0 && (
                      <div style={{ position: 'absolute', inset: 0, borderRadius: 20, border: `3px dashed rgba(229,72,77,${0.8 * gone})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: AR, fontWeight: 800, fontSize: 38, color: RED, opacity: gone }}>
                        تم حذف النشاط
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {/* caption */}
        {f >= s2f(BT.mumkin) && (
          <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1240 }}>
            <H size={74} style={{ opacity: lerp(f, s2f(BT.mumkin), s2f(BT.mumkin) + 6, 0, 1) }}>
              ممكن <span style={{ color: RED }}>ينحذف النشاط</span>
            </H>
            <H size={74} style={{ opacity: lerp(f, s2f(BT.sijillak) - 3, s2f(BT.sijillak) + 4, 0, 1) }}>من سجلّك التجاري!</H>
          </AbsoluteFill>
        )}
        {/* countdown */}
        <div style={{ position: 'absolute', left: 60, top: 1520, transform: `rotate(-6deg) scale(${lerp(f, a, a + 8, 0.5, 1, back)})` }}>
          <Calendar n={days} size={210} tint={days <= 10 ? RED : C.green} />
        </div>
      </AbsoluteFill>
      <Flash at={del + 6} dur={6} color={RED} max={0.35} />
      <Vignette strength={0.85} />
    </AbsoluteFill>
  );
};

/* ======================= 3. «لا تشيل هم… خلّها على الشاطر!» (10.75 – 13.25) ======================= */
const Punch: React.FC = () => {
  const f = useCurrentFrame();
  const la = s2f(BT.laTasheel);
  const kh = s2f(BT.khalliha);
  const hit = s2f(BT.shater);
  const markP = interpolate(f, [hit - 10, hit + 10], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.navyDeep }}>
      {f >= hit && <BrandBg intensity={lerp(f, hit, hit + 10, 0, 1)} />}
      {f < hit && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ transform: `scale(${lerp(f, la, la + 7, 1.4, 1, back)})`, marginTop: -100 }}>
            <H size={150}>لا تشيل هم…</H>
          </div>
          {f >= kh && <H size={110} style={{ opacity: lerp(f, kh, kh + 5, 0, 1) }}>خلّها على</H>}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', marginTop: -330 }}>
        {f >= hit - 10 && <Mark size={interpolate(f, [hit - 10, hit, hit + 30], [260, 420, 460], clamp)} p={markP} glow={f >= hit ? 1.4 : 0} spin={interpolate(f, [hit - 10, hit + 8], [-120, 0], { ...clamp, easing: ease })} />}
      </AbsoluteFill>
      {f >= hit && (
        <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', marginTop: 360, transform: shake(f, hit, 10, 20) }}>
          <H size={110}>خلّها على</H>
          <div style={{ transform: `scale(${lerp(f, hit, hit + 7, 1.9, 1, back)})` }}>
            <H size={210} color={C.mint} glow="rgba(111,227,174,0.55)">الشاطر!</H>
          </div>
        </AbsoluteFill>
      )}
      {f >= hit && <Particles progress={lerp(f, hit, hit + 30, 0.05, 1)} cy={630} count={130} seed="bpunch" />}
      <Shockwave at={hit} cy={630} />
      <Shockwave at={hit + 4} cy={630} color="#fff" size={700} />
      <Flash at={hit} dur={9} color={C.mint} max={0.75} />
      <Vignette strength={0.8} />
    </AbsoluteFill>
  );
};

/* ======================= 4. THE SOLUTION (13.25 – 20.75) ======================= */
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const a = s2f(13.25);
  const name = s2f(BT.name);
  const steps = [
    { t: BT.isdar, title: 'إصدار الترخيص البلدي', Icon: IcShop },
    { t: BT.yukammil, title: 'استكمال كافة الإجراءات', Icon: IcDoc },
  ];
  const presIn = lerp(f, a, a + 18, 0, 1);
  const calDone = lerp(f, s2f(BT.isdar) + 12, s2f(BT.isdar) + 20, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <polygon points={`-40,1920 -40,${1360 + (1 - presIn) * 400} 380,1920`} fill={C.green} />
      </svg>
      {/* presenter (from the client's flyer) */}
      <div style={{ position: 'absolute', right: -30, bottom: 0, transform: `translateX(${(1 - presIn) * 600}px)` }}>
        <Img src={staticFile('balady/presenter.png')} style={{ width: 560, filter: 'drop-shadow(0 30px 50px rgba(0,0,20,0.55))' }} />
      </div>
      <AbsoluteFill style={{ alignItems: 'center', paddingTop: 150 }}>
        <div style={{ opacity: lerp(f, name - 6, name, 0, 1), transform: `scale(${lerp(f, name - 4, name + 10, 0.85, 1)})` }}>
          <Lockup scale={0.9} p={interpolate(f, [name - 6, name + 16], [0, 1], clamp)} textP={lerp(f, name + 2, name + 22, 0, 1)} />
        </div>
        <H size={70} style={{ marginTop: 40, opacity: lerp(f, s2f(BT.name) + 40, s2f(BT.name) + 50, 0, 1) }}>
          <span style={{ color: C.mint }}>يتولّى</span> عنك
        </H>
      </AbsoluteFill>
      {/* steps */}
      {steps.map((s, i) => {
        const at = s2f(s.t) - 3;
        if (f < at) return null;
        const p = lerp(f, at, at + 12, 0, 1);
        const chk = lerp(f, at + 12, at + 17, 0, 1, back);
        return (
          <div key={i} style={{ position: 'absolute', left: 60, width: 640, top: 640 + i * 210, transform: `translateX(${(1 - p) * -800}px)`, opacity: p }}>
            <div style={{ height: 170, borderRadius: 34, background: 'linear-gradient(135deg, rgba(13,35,112,0.95), rgba(8,24,84,0.95))', border: '2px solid rgba(111,227,174,0.55)', boxShadow: '0 26px 60px rgba(0,0,15,0.5)', display: 'flex', alignItems: 'center', gap: 24, padding: '0 30px', direction: 'rtl' }}>
              <div style={{ width: 110, height: 110, flexShrink: 0, borderRadius: 28, background: 'rgba(59,173,127,0.16)', border: `2px solid ${C.green}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <s.Icon size={72} p={lerp(f, at + 3, at + 20, 0, 1)} />
              </div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: '#fff', whiteSpace: 'nowrap' }}>{s.title}</span>
            </div>
            <div style={{ position: 'absolute', left: -16, top: -22, width: 88, height: 88, borderRadius: 44, background: C.green, border: '5px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${chk})`, boxShadow: '0 0 30px rgba(111,227,174,0.8)' }}>
              <IcCheck size={54} color="#fff" sw={7} />
            </div>
          </div>
        );
      })}
      {/* speed · professionalism */}
      {[
        { t: BT.bisura, w: 'بسرعة' },
        { t: BT.ihtirafia, w: 'واحترافية' },
      ].map((v, i) => {
        const at = s2f(v.t) - 2;
        if (f < at) return null;
        const p = lerp(f, at, at + 8, 0, 1, back);
        return (
          <div key={i} style={{ position: 'absolute', left: 60 + i * 290, top: 1100, transform: `scale(${p})` }}>
            <Pill bg={i ? C.green : 'rgba(8,24,84,0.92)'} size={58} style={{ border: `3px solid ${i ? '#fff' : C.mint}` }}>{v.w}</Pill>
          </div>
        );
      })}
      {/* the 30-day calendar gets its check */}
      {f >= s2f(BT.isdar) && (
        <div style={{ position: 'absolute', left: 80, top: 1330, transform: `rotate(-6deg) scale(${lerp(f, s2f(BT.isdar), s2f(BT.isdar) + 8, 0.5, 1, back)})` }}>
          <Calendar n={30} size={230} done={calDone} />
        </div>
      )}
      <Bokeh opacity={0.4} seed="bsol" />
      <Vignette strength={0.5} />
    </AbsoluteFill>
  );
};

/* ======================= 5. CTA + end card (20.75 – 31.5) ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const wait = s2f(BT.laTantathir);
  const call = s2f(BT.tawasal);
  const card = s2f(24.2);
  const fin = s2f(BT.finalHit);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const callP = lerp(f, call - 2, call + 8, 0, 1, back);
  const pulse = 1 + Math.sin((f - call) / 6) * 0.025;
  const tearP = lerp(f, s2f(BT.akhirYom), s2f(BT.akhirYom) + 10, 0, 1, easeIn);
  return (
    <AbsoluteFill>
      <BrandBg />
      {/* «لا تنتظر آخر يوم…» */}
      {f < call + 4 && (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 300, opacity: 1 - lerp(f, call - 2, call + 4, 0, 1) }}>
          <div style={{ transform: `scale(${lerp(f, wait, wait + 7, 1.4, 1, back)})` }}>
            <H size={120}>لا تنتظر</H>
            <H size={120} color="#ffd666">آخر يوم…</H>
          </div>
          <div style={{ marginTop: 70, transform: `rotate(${-6 + tearP * 30}deg) translateY(${tearP * 300}px)`, opacity: 1 - tearP * 0.6 }}>
            <Calendar n={1} size={300} tint={RED} />
          </div>
        </AbsoluteFill>
      )}
      {f >= call - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 250, transform: `scale(${callP * (f > call + 10 ? pulse : 1)})`, opacity: Math.min(1, callP * 2), padding: '20px 60px 32px', borderRadius: 99, background: `linear-gradient(180deg, #7ff0bd, ${C.green})`, boxShadow: `0 0 60px rgba(111,227,174,0.55), 0 16px 0 #1f7a56`, display: 'flex', alignItems: 'center', gap: 20, direction: 'rtl' }}>
            <IcPhone size={76} color={C.navy} sw={4} />
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: C.navy }}>تواصل معنا الحين!</span>
          </div>
          <div style={{ marginTop: 80 - up * 30, transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={340} p={interpolate(f, [call, call + 20], [0, 1], clamp)} glow={1} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
          </div>
          <div style={{ marginTop: 10 - up * 90, textAlign: 'center', opacity: lerp(f, call + 12, call + 22, 0, 1) }}>
            <div style={{ fontFamily: KUFI, fontWeight: 700, fontSize: 80, color: '#fff', direction: 'rtl', lineHeight: 1.3 }}>الشاطر لخدمات الأعمال</div>
            <div style={{ fontFamily: EN, fontWeight: 500, fontSize: 46, color: '#dfe6ff', letterSpacing: 1 }}>EL-SHATER Business Services</div>
          </div>
        </AbsoluteFill>
      )}
      {f >= card - 4 && (
        <div style={{ position: 'absolute', left: 60, right: 60, top: 1090, transform: `translateY(${(1 - up) * 900}px)`, borderRadius: 40, background: 'rgba(5,14,58,0.9)', border: `2px solid rgba(111,227,174,0.6)`, boxShadow: '0 30px 70px rgba(0,0,0,0.5)', padding: '34px 44px 40px', direction: 'rtl' }}>
          {CONTACT.phones.map((ph, i) => {
            const p = lerp(f, card + 6 + i * 5, card + 16 + i * 5, 0, 1);
            return (
              <div key={ph} style={{ display: 'flex', alignItems: 'center', gap: 24, opacity: p, transform: `translateX(${(1 - p) * 60}px)`, marginBottom: 14 }}>
                <IcPhone size={58} />
                <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 66, color: '#fff', letterSpacing: 3, direction: 'ltr' }}>{ph}</span>
              </div>
            );
          })}
          <div style={{ height: 2, background: 'rgba(111,227,174,0.35)', margin: '18px 0 22px' }} />
          {[
            { Icon: IcGlobe, t: CONTACT.web },
            { Icon: IcAt, t: CONTACT.social },
          ].map((r, i) => {
            const p = lerp(f, card + 22 + i * 5, card + 32 + i * 5, 0, 1);
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, opacity: p, transform: `translateX(${(1 - p) * 60}px)`, marginBottom: 12 }}>
                <r.Icon size={54} />
                <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 52, color: C.mint, direction: 'ltr' }}>{r.t}</span>
              </div>
            );
          })}
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 10, opacity: lerp(f, card + 34, card + 44, 0, 1) }}>
            <IcPin size={54} />
            <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 38, color: '#dfe6ff', lineHeight: 1.45 }}>
              {CONTACT.hq}
              <br />
              {CONTACT.branch}
            </div>
          </div>
        </div>
      )}
      <Flash at={fin} dur={10} color={C.mint} max={0.45} />
      <Shockwave at={call + 4} cy={760} />
      <Bokeh opacity={0.5} seed="bcta" />
      <Vignette strength={0.45} />
    </AbsoluteFill>
  );
};

/* brand chevron wipe (same as the main ad) */
const ChevronWipe: React.FC<{ at: number; dur?: number }> = ({ at, dur = 16 }) => {
  const f = useCurrentFrame();
  if (f < at - dur / 2 || f > at + dur / 2) return null;
  const p = interpolate(f, [at - dur / 2, at + dur / 2], [0, 1], { ...clamp, easing: easeInOut });
  const A = 420, band = 2500;
  const top = interpolate(p, [0, 1], [1980, -band - A - 60]);
  const chev = (y0: number, y1: number) => `0,${y0 + A} 540,${y0} 1080,${y0 + A} 1080,${y1 + A} 540,${y1} 0,${y1 + A}`;
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <polygon points={chev(top - 40, top - 16)} fill="#ffffff" opacity={0.9} />
      <polygon points={chev(top, top + band)} fill={C.green} />
      <polygon points={chev(top + 130, top + band)} fill={C.navy} />
      <polygon points={chev(top + 150, top + 170)} fill={C.mint} opacity={0.6} />
    </svg>
  );
};
/* red glitch cut into the risk scene */
const RedCut: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  if (f < at - 3 || f > at + 4) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {new Array(9).fill(0).map((_, i) => (
        <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: `${random(`rc${f}${i}`) * 100}%`, height: 10 + random(`rh${f}${i}`) * 60, background: i % 2 ? RED : '#000', opacity: 0.7, transform: `translateX(${(random(`rx${f}${i}`) - 0.5) * 300}px)` }} />
      ))}
    </AbsoluteFill>
  );
};

export const BCUTS = { risk: s2f(5.95), punch: s2f(10.75), solution: s2f(13.25), cta: s2f(20.75) };

export const BaladyAd: React.FC = () => (
  <AbsoluteFill style={{ background: C.navyDeep }}>
    <Range from={0} to={BCUTS.risk}><Hook /></Range>
    <Range from={BCUTS.risk} to={BCUTS.punch}><Risk /></Range>
    <Range from={BCUTS.punch} to={BCUTS.solution}><Punch /></Range>
    <Range from={BCUTS.solution} to={BCUTS.cta}><Solution /></Range>
    <Range from={BCUTS.cta} to={BALADY_DURATION}><Cta /></Range>
    <RedCut at={BCUTS.risk} />
    <ChevronWipe at={BCUTS.solution} />
    <ChevronWipe at={BCUTS.cta} />
    <Grain />
  </AbsoluteFill>
);
