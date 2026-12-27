import React from 'react';
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/500.css';
import '@fontsource/noto-sans/700.css';
import { AR, BrandBg, C, EN, Grain, Range, back, clamp, ease, easeInOut, lerp, s2f, shake } from './fx';
import { Mark, Wordmark } from './logo';
import { IcCheck, IcClock, IcPhone } from './icons';
import { ContactCard } from './contact';
import { Line, Tag } from './AnnualEditorial';
import { Watermark } from './watermark';

/* ============================================================================================
   «تقرير المعاينة الهندسية» — SCAN template: the building through an inspection camera.
   HUD corner brackets + a live scan line, the client's sample report (personal data, office details and
   government marks blurred: public/inspection/report_blurred.jpg), camera-blade transitions.
   No procedure steps, no mention of who prepares the report (client request).
   VO: assets/inspection/vo.mp3 (voice: Rashed), one part at +0.25 s; music drop on «مبناك سليم» (24.30 s).
   ============================================================================================ */
const A = (v: number) => +(v + 0.25).toFixed(3);
export const IT = {
  // hook re-recorded (vo_hook.mp3 at 0.45 s): «نشاطك جاهز… بس الرخصة واقفة؟» (client: not limited to hotels/commercial buildings)
  funduq: 0.53, mabnak: 0.53, jahiz: 1.13, rukhsa: 2.53, waqfa: 2.93,
  sabab: A(4.373), taqrir: A(5.52), muayana: A(6.08), wathiqa: A(7.76), salama: A(9.36), halatu: A(10.4), tatamiduha: A(11.84), amana: A(12.64),
  // «ويُطلب في خدمات كثيرة: تراخيص البناء، والقرارات المساحية، وترخيص الأنشطة التجارية» (vo_when.wav at 13.45 s, 1.05× tempo)
  yutlab: 13.5, khadamat: 14.03, kathira: 14.45, fanadiq: 15.25, mabani: 16.39, idariya: 17.95,
  // everything after the new «when» line is shifted by +0.85 s
  ay: A(18.88) + 0.85, naqs: A(19.36) + 0.85, tarkhisak: A(20.52) + 0.85, yataakhar: A(21.12) + 0.85, mashruak: A(22.04) + 0.85, yantadhir: A(22.76) + 0.85,
  mabnak2: A(23.726) + 0.85, salim: A(24.08) + 0.85, taqrirak: A(24.84) + 0.85, jahiz2: A(25.52) + 0.85, ma3: A(26.32) + 0.85, shater: A(26.48) + 0.85,
  // CTA «ابدأ ترخيصك بثقة» (vo_cta.mp3 from 0 s)
  rakhis: 27.66 + 0.85, munshaatak: 28.11 + 0.85, bithiqa: 28.79 + 0.85, otlub: 29.59 + 0.85, taqrirak2: 29.95 + 0.85, shater2: 30.75 + 0.85, end: 31.55 + 0.85,
  card: 32.6 + 0.85,
  final: 36.0 + 0.85,
};
export const INSPECTION_DURATION = s2f(37.8 + 0.85);
export const ICUTS = { idea: s2f(4.45), when: s2f(13.45), problem: s2f(19.0 + 0.85), solution: s2f(23.8 + 0.85), cta: s2f(27.5 + 0.85) };

const NAVY = C.navy;
const GREEN = C.green;
const RED = '#e5484d';
const PAPER = '#f4f6fa';
const PAD = 70;

/* the building: a stylised tower (navy/glass with green fins) */
const Tower: React.FC<{ w: number; h: number; p?: number; tint?: string }> = ({ w, h, p = 1, tint = '#1b3a8f' }) => {
  const cols = 5, rows = 11;
  return (
    <svg width={w} height={h} viewBox="0 0 200 440" style={{ overflow: 'visible' }}>
      <rect x="20" y={440 - 420 * p} width="160" height={420 * p} rx="6" fill={tint} />
      <rect x="20" y={440 - 420 * p} width="18" height={420 * p} fill={GREEN} opacity={0.85} />
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => {
          const y = 440 - 32 - r * 36;
          if (y < 440 - 420 * p + 10) return null;
          return <rect key={`${r}-${c}`} x={48 + c * 25} y={y} width="17" height="24" rx="2" fill={(r + c) % 3 ? 'rgba(160,220,255,0.55)' : 'rgba(111,227,174,0.75)'} />;
        }),
      )}
      <rect x="0" y="434" width="200" height="8" rx="3" fill="rgba(255,255,255,0.5)" />
    </svg>
  );
};

/* HUD viewfinder brackets */
const Brackets: React.FC<{ x: number; y: number; w: number; h: number; color?: string; s?: number }> = ({ x, y, w, h, color = C.mint, s = 60 }) => {
  const st: React.CSSProperties = { position: 'absolute', width: s, height: s, borderColor: color, borderStyle: 'solid', borderWidth: 0 };
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w, height: h, pointerEvents: 'none' }}>
      <div style={{ ...st, left: 0, top: 0, borderLeftWidth: 7, borderTopWidth: 7, borderTopLeftRadius: 12 }} />
      <div style={{ ...st, right: 0, top: 0, borderRightWidth: 7, borderTopWidth: 7, borderTopRightRadius: 12 }} />
      <div style={{ ...st, left: 0, bottom: 0, borderLeftWidth: 7, borderBottomWidth: 7, borderBottomLeftRadius: 12 }} />
      <div style={{ ...st, right: 0, bottom: 0, borderRightWidth: 7, borderBottomWidth: 7, borderBottomRightRadius: 12 }} />
    </div>
  );
};

/* the licence card */
const Licence: React.FC<{ state: 'wait' | 'stop' | 'ok'; progress?: number }> = ({ state, progress = 0.6 }) => {
  const col = state === 'ok' ? GREEN : state === 'stop' ? RED : '#f2b233';
  return (
    <div style={{ width: 520, background: '#fff', borderRadius: 28, padding: '26px 32px 30px', boxShadow: '0 30px 60px rgba(4,11,46,0.4)', direction: 'rtl' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 44, color: NAVY }}>رخصة المنشأة</span>
        <div style={{ width: 54, height: 54, borderRadius: 27, background: col, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {state === 'ok' ? <IcCheck size={38} color="#fff" sw={7} /> : <div style={{ display: 'flex', gap: 7 }}><div style={{ width: 8, height: 24, background: '#fff', borderRadius: 3 }} /><div style={{ width: 8, height: 24, background: '#fff', borderRadius: 3 }} /></div>}
        </div>
      </div>
      <div style={{ marginTop: 22, height: 22, borderRadius: 11, background: 'rgba(8,24,84,0.08)', overflow: 'hidden' }}>
        <div style={{ width: `${progress * 100}%`, height: '100%', background: col, borderRadius: 11 }} />
      </div>
    </div>
  );
};

/* ======================= 1. HOOK ======================= */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const wq = s2f(IT.waqfa), rk = s2f(IT.rukhsa);
  const rise = lerp(f, 0, 30, 0.1, 1, ease);
  const prog = lerp(f, rk - 6, wq, 0.15, 0.62, easeInOut);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={0} size={100} color="#fff">نشاطك</Line>
        <Line at={s2f(IT.jahiz) - 4} size={84} color={C.mint}>جاهز…</Line>
      </div>
      <div style={{ position: 'absolute', left: 120, top: 620 }}>
        <Tower w={400} h={880} p={rise} />
      </div>
      {f >= rk - 6 && (
        <div style={{ position: 'absolute', right: 50, top: 900, transform: `${shake(f, wq, 10, 16)} scale(${lerp(f, rk - 6, rk + 6, 0.7, 1, back)})`, transformOrigin: 'right center' }}>
          <Licence state={f >= wq ? 'stop' : 'wait'} progress={prog} />
        </div>
      )}
      {f >= wq - 2 && (
        <div style={{ position: 'absolute', top: 1520, right: PAD, left: PAD, direction: 'rtl', textAlign: 'right', transform: `scale(${lerp(f, wq - 2, wq + 8, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
          <Tag bg={RED} size={88}>بس الرخصة واقفة؟</Tag>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 2. IDEA — scan + the sample report ======================= */
const Idea: React.FC = () => {
  const f = useCurrentFrame();
  const a = ICUTS.idea, wt = s2f(IT.wathiqa);
  const scanY = ((f - a) * 14) % 760;
  const rep = lerp(f, wt - 4, wt + 12, 0, 1, back);
  const chips = [
    { t: IT.salama, w: 'سلامة المبنى' },
    { t: IT.halatu, w: 'حالته الفعلية' },
    { t: IT.tatamiduha, w: 'تعتمدها الأمانة' },
  ];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(111,227,174,0.06) 2px, transparent 2px), linear-gradient(90deg, rgba(111,227,174,0.06) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={s2f(IT.sabab) - 4} size={58} color="rgba(255,255,255,0.8)">السبب غالباً:</Line>
        <Line at={s2f(IT.taqrir) - 4} size={92} color={C.mint}>تقرير المعاينة الهندسية</Line>
      </div>
      {/* scanned building (fades back when the report arrives) */}
      <div style={{ position: 'absolute', left: 290, top: 620, opacity: 1 - rep * 0.75 }}>
        <Tower w={340} h={748} />
        <div style={{ position: 'absolute', left: -40, right: -40, top: scanY, height: 6, background: C.mint, boxShadow: `0 0 30px ${C.mint}`, opacity: 0.85 }} />
        <Brackets x={-70} y={-50} w={480} h={850} />
      </div>
      {f >= wt - 4 && (
        <div style={{ position: 'absolute', left: 90, top: 590, width: 620, transform: `translateY(${(1 - rep) * 600}px) rotate(-3deg)` }}>
          <div style={{ borderRadius: 16, overflow: 'hidden', border: '6px solid #fff', boxShadow: '0 30px 70px rgba(0,0,0,0.5)' }}>
            <Img src={staticFile('inspection/report_blurred.jpg')} style={{ width: '100%', display: 'block' }} />
          </div>
          <div style={{ position: 'absolute', right: -10, top: -44 }}>
            <Tag bg={GREEN} size={34}>نموذج تقرير معاينة</Tag>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', right: 40, top: 760, display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'flex-end' }}>
        {chips.map((c, i) => {
          const at = s2f(c.t) - 3;
          if (f < at) return null;
          const p = lerp(f, at, at + 10, 0, 1, back);
          return (
            <div key={i} style={{ transform: `scale(${p})`, transformOrigin: 'right center', display: 'flex', alignItems: 'center', gap: 14, direction: 'rtl', background: '#fff', borderRadius: 24, padding: '10px 24px 18px', boxShadow: '0 16px 36px rgba(0,0,0,0.35)' }}>
              <div style={{ width: 46, height: 46, borderRadius: 23, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}><IcCheck size={30} color="#fff" sw={7} /></div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 42, color: NAVY, whiteSpace: 'nowrap' }}>{c.w}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 3. WHEN — large establishments ======================= */
const BuildingCard: React.FC<{ kind: 0 | 1 | 2 }> = ({ kind }) => (
  <svg width={150} height={150} viewBox="0 0 64 64">
    {kind === 0 && (<>
      <rect x="10" y="10" width="44" height="50" rx="3" fill={NAVY} />
      {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={16 + c * 12} y={18 + r * 9} width="7" height="5" fill={C.mint} />))}
      <path d="M24 60 v-8 a8 8 0 0 1 16 0 v8 z" fill={GREEN} />
      <rect x="6" y="4" width="52" height="8" rx="2" fill={GREEN} />
    </>)}
    {kind === 1 && (<>
      <rect x="6" y="22" width="52" height="38" rx="3" fill={NAVY} />
      <path d="M4 22 h56 l-6 -12 h-44 z" fill={GREEN} />
      <rect x="12" y="32" width="16" height="14" fill={C.mint} /><rect x="36" y="32" width="16" height="28" fill="rgba(111,227,174,0.6)" />
    </>)}
    {kind === 2 && (<>
      <rect x="8" y="6" width="22" height="54" rx="2" fill={NAVY} />
      <rect x="32" y="20" width="24" height="40" rx="2" fill={C.navyMid} />
      {[0, 1, 2, 3, 4].map((r) => <rect key={r} x="12" y={12 + r * 9} width="14" height="4" fill={C.mint} />)}
      {[0, 1, 2, 3].map((r) => <rect key={r} x="36" y={26 + r * 8} width="16" height="4" fill={GREEN} />)}
    </>)}
  </svg>
);
const When: React.FC = () => {
  const f = useCurrentFrame();
  const cards = [
    { t: IT.fanadiq, w: 'تراخيص البناء', k: 0 as const, fs: 72 },
    { t: IT.mabani, w: 'والقرارات المساحية', k: 1 as const, fs: 64 },
    { t: IT.idariya, w: 'وترخيص الأنشطة التجارية', k: 2 as const, fs: 52 },
  ];
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(8,24,84,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(8,24,84,0.05) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD }}>
        <Line at={s2f(IT.yutlab) - 4} size={60} color={GREEN}>ويُطلب في</Line>
        <Line at={s2f(IT.khadamat) - 4} size={96} color={NAVY}>خدمات كثيرة:</Line>
      </div>
      <div style={{ position: 'absolute', top: 640, right: PAD, left: PAD, display: 'flex', flexDirection: 'column', gap: 36 }}>
        {cards.map((c, i) => {
          const at = s2f(c.t) - 4;
          const p = lerp(f, at, at + 12, 0, 1, back);
          return (
            <div key={i} style={{ height: 250, borderRadius: 36, background: '#fff', boxShadow: '0 20px 44px rgba(8,24,84,0.14)', display: 'flex', alignItems: 'center', gap: 40, padding: '0 44px', direction: 'rtl', borderRight: `14px solid ${i === 1 ? NAVY : GREEN}`, opacity: f >= at ? 1 : 0, transform: `translateX(${(1 - p) * 300}px)` }}>
              <BuildingCard kind={c.k} />
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: c.fs, color: NAVY }}>{c.w}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ======================= 4. PROBLEM ======================= */
const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const ty = s2f(IT.yataakhar), ms = s2f(IT.mashruak);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${C.navyDeep}, ${NAVY})` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 80% 40% at 50% 55%, rgba(229,72,77,0.4), rgba(0,0,0,0) 70%)', opacity: lerp(f, ty - 4, ty + 8, 0, 1) }} />
      <div style={{ position: 'absolute', top: 220, right: PAD, left: PAD }}>
        <Line at={s2f(IT.ay) - 2} size={100} color="#fff">وأي نقص فيه…</Line>
      </div>
      <div style={{ position: 'absolute', top: 640, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: shake(f, ty, 12, 18) }}>
        <Licence state={f >= ty - 2 ? 'stop' : 'wait'} progress={lerp(f, ICUTS.problem, ty, 0.5, 0.62) - (f >= ty ? Math.sin((f - ty) / 3) * 0.01 : 0)} />
      </div>
      {f >= ty - 4 && (
        <div style={{ position: 'absolute', top: 1000, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl', transform: `scale(${lerp(f, ty - 4, ty + 6, 1.3, 1, back)})`, transformOrigin: 'right center' }}>
          <div style={{ width: 120, height: 120, borderRadius: 60, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IcClock size={84} color="#fff" sw={4.5} t={f / 2} /></div>
          <Tag bg={RED} size={84}>ترخيصك يتأخر</Tag>
        </div>
      )}
      {f >= ms - 4 && (
        <div style={{ position: 'absolute', top: 1250, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl', opacity: lerp(f, ms - 4, ms + 6, 0, 1) }}>
          <svg width={120} height={120} viewBox="0 0 64 64" style={{ transform: `rotate(${Math.floor((f - ms) / 20) * 180}deg)` }}>
            <path d="M16 6 h32 M16 58 h32 M20 6 c0 16 24 16 24 26 c0 10 -24 10 -24 26 M44 6 c0 16 -24 16 -24 26 c0 10 24 10 24 26" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" />
          </svg>
          <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 80, color: '#fff' }}>ومشروعك ينتظر</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 5. SOLUTION (drop on «مبناك سليم») ======================= */
const CONTENTS = ['بيانات العقار', 'المعاينة الميدانية', 'الفحوصات الفنية', 'الخلاصة والاعتماد'];
const Solution: React.FC = () => {
  const f = useCurrentFrame();
  const mb = s2f(IT.mabnak2), tq = s2f(IT.taqrirak), sh = s2f(IT.shater);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <AbsoluteFill style={{ backgroundImage: 'linear-gradient(rgba(8,24,84,0.05) 2px, transparent 2px), linear-gradient(90deg, rgba(8,24,84,0.05) 2px, transparent 2px)', backgroundSize: '60px 60px' }} />
      <div style={{ position: 'absolute', top: 200, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 30, direction: 'rtl' }}>
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <Tower w={170} h={374} tint={NAVY} />
          <div style={{ position: 'absolute', left: 40, top: 120, width: 100, height: 100, borderRadius: 50, background: GREEN, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${lerp(f, mb, mb + 8, 0, 1, back)})`, boxShadow: '0 10px 30px rgba(59,173,127,0.5)' }}><IcCheck size={66} color="#fff" sw={7} /></div>
        </div>
        <div style={{ flex: 1 }}>
          <Line at={mb - 2} size={96} color={NAVY}>مبناك سليم</Line>
          <Line at={tq - 3} size={80} color={GREEN}>وتقريرك جاهز</Line>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 680, right: PAD, left: PAD, background: '#fff', borderRadius: 34, padding: '26px 36px', boxShadow: '0 24px 50px rgba(8,24,84,0.14)', direction: 'rtl', opacity: lerp(f, tq - 4, tq + 4, 0, 1), transform: `translateY(${(1 - lerp(f, tq - 4, tq + 8, 0, 1, back)) * 200}px)` }}>
        {CONTENTS.map((w, k) => {
          const at = tq + 2 + k * 4;
          const p = lerp(f, at, at + 6, 0, 1, back);
          return (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '14px 0', borderBottom: k < 3 ? '2px solid rgba(8,24,84,0.07)' : 'none' }}>
              <div style={{ width: 58, height: 58, borderRadius: 29, background: p > 0 ? GREEN : 'rgba(8,24,84,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${0.6 + Math.min(1, p) * 0.4})` }}><IcCheck size={38} color="#fff" sw={7} p={Math.min(1, p)} /></div>
              <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 50, color: NAVY }}>{w}</span>
            </div>
          );
        })}
      </div>
      {f >= sh - 8 && (
        <div style={{ position: 'absolute', top: 1330, right: PAD, left: PAD, display: 'flex', alignItems: 'center', gap: 26, direction: 'rtl' }}>
          <div style={{ background: '#fff', borderRadius: 34, padding: 16, boxShadow: '0 16px 40px rgba(8,24,84,0.15)' }}>
            <Mark size={160} p={interpolate(f, [sh - 8, sh + 10], [0, 1], clamp)} arrowColor={NAVY} />
          </div>
          <div style={{ background: NAVY, borderRadius: 26, padding: '14px 40px 26px', transform: `scale(${lerp(f, s2f(IT.ma3) - 3, s2f(IT.ma3) + 7, 0.6, 1, back)})`, transformOrigin: 'right center' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 84, color: '#fff', direction: 'rtl' }}>مع الشاطر</span>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/* ======================= 6. CTA ======================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const rk = s2f(IT.rakhis), ot = s2f(IT.otlub), card = s2f(IT.card), fin = s2f(IT.final);
  const up = lerp(f, card - 6, card + 14, 0, 1, easeInOut);
  const bp = lerp(f, ot - 2, ot + 8, 0, 1, back);
  return (
    <AbsoluteFill>
      <BrandBg />
      {f < ot && (
        <div style={{ position: 'absolute', top: 440, right: PAD, left: PAD, opacity: 1 - lerp(f, ot - 8, ot - 1, 0, 1) }}>
          <Line at={rk - 2} size={110} color="#fff">ابدأ ترخيصك</Line>
          <Line at={s2f(IT.bithiqa) - 4} size={130} color={C.mint}>بثقة…</Line>
        </div>
      )}
      {f >= ot - 2 && (
        <AbsoluteFill style={{ alignItems: 'center', transform: `translateY(${-up * 150}px)` }}>
          <div style={{ marginTop: 300, transform: `scale(${bp})`, background: '#fff', borderRadius: 99, padding: '22px 56px 32px', display: 'flex', alignItems: 'center', gap: 22, direction: 'rtl', boxShadow: '0 20px 50px rgba(0,0,0,0.35)' }}>
            <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 70, color: NAVY, whiteSpace: 'nowrap' }}>اطلب تقريرك مع الشاطر</span>
            <IcPhone size={66} color={NAVY} sw={4} />
          </div>
          <div style={{ marginTop: 80 - up * 40, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${1 - up * 0.3})` }}>
            <Mark size={300} p={interpolate(f, [ot, ot + 20], [0, 1], clamp)} glow={0.8} arrowLift={f >= fin ? lerp(f, fin, fin + 8, 0, 14, back) : 0} />
            <div style={{ marginTop: 24, opacity: lerp(f, ot + 12, ot + 22, 0, 1) }}><Wordmark width={720} /></div>
          </div>
        </AbsoluteFill>
      )}
      <ContactCard card={card} up={up} top={1060} />
    </AbsoluteFill>
  );
};

/* persistent HUD: screen brackets + «REC»-style inspection label */
const isDark = (f: number) => !((f >= ICUTS.when && f < ICUTS.problem) || (f >= ICUTS.solution && f < ICUTS.cta));
const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const dark = isDark(f);
  const hide = f >= s2f(IT.card) - 6 ? lerp(f, s2f(IT.card) - 6, s2f(IT.card) + 4, 1, 0) : 1;
  const ink = dark ? 'rgba(111,227,174,0.55)' : 'rgba(8,24,84,0.25)';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity: hide }}>
      <Brackets x={26} y={26} w={1028} h={1868} color={ink} s={80} />
      <div style={{ position: 'absolute', top: 92, right: 92, display: 'flex', alignItems: 'center', gap: 12, direction: 'rtl' }}>
        <div style={{ width: 16, height: 16, borderRadius: 8, background: f % 30 < 18 ? RED : 'transparent', marginTop: 4 }} />
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 30, color: dark ? 'rgba(255,255,255,0.8)' : 'rgba(8,24,84,0.7)' }}>معاينة هندسية</span>
      </div>
      <div style={{ position: 'absolute', bottom: 92, left: 100, fontFamily: EN, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: dark ? 'rgba(255,255,255,0.55)' : 'rgba(8,24,84,0.45)', direction: 'ltr' }}>
        {`00:${String(Math.floor(f / 30)).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`}
      </div>
    </AbsoluteFill>
  );
};

/* camera-blade transition: two navy blades close from top and bottom, then open */
const Blades: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  const d = 8;
  if (f < at - d || f > at + d) return null;
  const p = interpolate(f, [at - d, at, at + d], [0, 1, 0], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 960 * p + 2, background: NAVY, borderBottom: `8px solid ${C.mint}` }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 960 * p + 2, background: NAVY, borderTop: `8px solid ${GREEN}` }} />
    </AbsoluteFill>
  );
};

const WM: React.FC = () => {
  const f = useCurrentFrame();
  return <Watermark tone={isDark(f) ? 'light' : 'dark'} />;
};

export const InspectionAd: React.FC = () => (
  <AbsoluteFill style={{ background: NAVY }}>
    <Range from={0} to={ICUTS.idea}><Hook /></Range>
    <Range from={ICUTS.idea} to={ICUTS.when}><Idea /></Range>
    <Range from={ICUTS.when} to={ICUTS.problem}><When /></Range>
    <Range from={ICUTS.problem} to={ICUTS.solution}><Problem /></Range>
    <Range from={ICUTS.solution} to={ICUTS.cta}><Solution /></Range>
    <Range from={ICUTS.cta} to={INSPECTION_DURATION}><Cta /></Range>
    <WM />
    <Hud />
    {Object.values(ICUTS).map((c) => <Blades key={c} at={c} />)}
    <Grain opacity={0.04} />
  </AbsoluteFill>
);
