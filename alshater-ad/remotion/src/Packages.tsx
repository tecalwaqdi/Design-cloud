import React from 'react';
import { AbsoluteFill } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN } from './fx';
import { Mark, Wordmark } from './logo';
import { IcAt, IcGlobe, IcPhone, IcPin } from './icons';
import { CONTACT } from './data';

/* «باقات قسم التقنية والتطوير» v2 (client: one design per service, ordered tiers, light & clean, no prices).
   Series of 4 posts (1080×1350), tiers side by side (client: «الباقات جنب بعض»): website · store · app · systems. Each has 3 cumulative tiers 01 → 02 → 03.
   A tab bar on top shows the whole series and highlights the current service. Features: no counts, durations
   or guarantees (not in client material) — every tier ends with «عرض سعر مخصص». */
const NAVY = C.navy, GREEN = C.green, MINT = C.mint;
const INK = '#14215a', MUTED = '#5d6890', PAGE = '#f4f6fb', LINE = '#e3e8f3';
const TECH_PHONE = '0533646402';

type Tier = { name: string; sub: string; feats: string[] };
type Service = { key: string; tab: string; title: string; lead: string; icon: string; tiers: [Tier, Tier, Tier] };

const P = {
  globe: 'M32 6 a26 26 0 1 0 0.01 0 M6 32 h52 M32 6 c-10 10 -10 42 0 52 M32 6 c10 10 10 42 0 52',
  cart: 'M6 10 h8 l6 30 h30 l6 -20 H18 M24 50 a4 4 0 1 0 0.01 0 M46 50 a4 4 0 1 0 0.01 0',
  mobile: 'M20 6 h24 a4 4 0 0 1 4 4 v44 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 v-44 a4 4 0 0 1 4 -4 z M28 50 h8',
  layers: 'M32 6 L58 20 L32 34 L6 20 Z M6 32 L32 46 L58 32 M6 44 L32 58 L58 44',
};

export const SERVICES: Service[] = [
  {
    key: 'web', tab: 'موقع إلكتروني', title: 'باقات المواقع الإلكترونية', lead: 'موقع يعرّف بنشاطك ويكسب ثقة عملائك', icon: P.globe,
    tiers: [
      { name: 'الأساسية', sub: 'انطلاقة رقمية لنشاطك', feats: ['موقع تعريفي لنشاطك', 'تصميم متجاوب مع الجوال', 'ألوان وهوية نشاطك', 'ربط حسابات التواصل'] },
      { name: 'المتقدمة', sub: 'موقع متكامل يعرض خدماتك', feats: ['كل مزايا الأساسية', 'صفحات أكثر لخدماتك', 'تهيئة محركات البحث', 'نموذج تواصل وطلب خدمة'] },
      { name: 'الاحترافية', sub: 'حضور رقمي يميّزك عن منافسيك', feats: ['كل مزايا المتقدمة', 'تصميم مخصص بالكامل', 'لوحة تحكم بالمحتوى', 'ربط مع أنظمتك الحالية'] },
    ],
  },
  {
    key: 'store', tab: 'متجر إلكتروني', title: 'باقات المتاجر الإلكترونية', lead: 'متجر جاهز يستقبل طلباتك على مدار الساعة', icon: P.cart,
    tiers: [
      { name: 'الأساسية', sub: 'ابدأ البيع أونلاين', feats: ['متجر إلكتروني جاهز', 'لوحة تحكم بالطلبات', 'تصميم متجاوب مع الجوال', 'ربط بوابة دفع'] },
      { name: 'المتقدمة', sub: 'متجر يكبر مع مبيعاتك', feats: ['كل مزايا الأساسية', 'إعداد خيارات الشحن', 'كوبونات وعروض ترويجية', 'تهيئة محركات البحث'] },
      { name: 'الاحترافية', sub: 'متجر بهويتك وتجربة مميزة', feats: ['كل مزايا المتقدمة', 'واجهة متجر مخصصة', 'تقارير المبيعات', 'ربط مع نظام المخزون'] },
    ],
  },
  {
    key: 'app', tab: 'تطبيق جوال', title: 'باقات تطبيقات الجوال', lead: 'تطبيقك في جوال عميلك بلمسة واحدة', icon: P.mobile,
    tiers: [
      { name: 'الأساسية', sub: 'تطبيق يعرّف بنشاطك', feats: ['تطبيق جوال لنشاطك', 'واجهة سهلة الاستخدام', 'أندرويد وآيفون', 'ربط حسابات التواصل'] },
      { name: 'المتقدمة', sub: 'تطبيق يتفاعل مع عملائك', feats: ['كل مزايا الأساسية', 'حسابات للمستخدمين', 'إشعارات فورية', 'لوحة تحكم بالمحتوى'] },
      { name: 'الاحترافية', sub: 'تطبيق مبني على فكرتك', feats: ['كل مزايا المتقدمة', 'مزايا مخصصة لفكرتك', 'ربط مع موقعك', 'رفعه على المتاجر'] },
    ],
  },
  {
    key: 'sys', tab: 'أنظمة إدارية', title: 'باقات الأنظمة الإدارية', lead: 'أنظمة تنظّم أعمالك وتوفّر وقتك', icon: P.layers,
    tiers: [
      { name: 'الأساسية', sub: 'نظّم أعمالك اليومية', feats: ['نظام إداري لنشاطك', 'إدارة العملاء والطلبات', 'صلاحيات للموظفين', 'يعمل من أي جهاز'] },
      { name: 'المتقدمة', sub: 'مبيعاتك ومخزونك في مكان واحد', feats: ['كل مزايا الأساسية', 'نظام مبيعات ونقاط بيع', 'إدارة المخزون', 'فواتير وتقارير'] },
      { name: 'الاحترافية', sub: 'نظام مفصّل على مقاس منشأتك', feats: ['كل مزايا المتقدمة', 'نظام مخصص بالكامل', 'ربط الفروع', 'لوحة مؤشرات للإدارة'] },
    ],
  },
];

const Ic: React.FC<{ d: string; color: string; size: number; sw?: number }> = ({ d, color, size, sw = 4 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const Tick: React.FC<{ on: boolean; plus?: boolean }> = ({ on, plus }) => (
  <div style={{ width: 34, height: 34, borderRadius: 17, flexShrink: 0, background: on ? 'rgba(111,227,174,0.18)' : 'rgba(59,173,127,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
    <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={on ? MINT : GREEN} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
      {plus ? <path d="M12 5 v14 M5 12 h14" /> : <path d="M5 12.5 l4.5 4.5 L19 7.5" />}
    </svg>
  </div>
);

const Tabs: React.FC<{ active: string }> = ({ active }) => (
  <div style={{ display: 'flex', direction: 'rtl', gap: 6, background: '#fff', borderRadius: 99, padding: 6, boxShadow: '0 6px 20px rgba(8,24,84,0.06)', border: `1.5px solid ${LINE}` }}>
    {SERVICES.map((s) => {
      const on = s.key === active;
      return <div key={s.key} style={{ padding: '9px 22px 14px', borderRadius: 99, background: on ? NAVY : 'transparent', fontFamily: AR, fontWeight: 800, fontSize: 23, color: on ? '#fff' : MUTED, whiteSpace: 'nowrap' }}>{s.tab}</div>;
    })}
  </div>
);

/* one column — tiers sit side by side, RTL: 01 right, 02 (featured, raised) middle, 03 left */
const TierCol: React.FC<{ t: Tier; n: number; featured: boolean }> = ({ t, n, featured }) => {
  const ink = featured ? '#fff' : INK;
  const sub = featured ? '#b9c6ec' : MUTED;
  return (
    <div style={{ position: 'relative', flex: 1, direction: 'rtl', display: 'flex', flexDirection: 'column', background: featured ? `linear-gradient(165deg, #12297a, ${NAVY})` : '#fff', borderRadius: 30, padding: featured ? '40px 18px 24px' : '30px 18px 24px', marginTop: featured ? -18 : 0, marginBottom: featured ? -18 : 0, boxShadow: featured ? '0 26px 60px rgba(8,24,84,0.3)' : '0 10px 30px rgba(8,24,84,0.07)', border: featured ? 'none' : `1.5px solid ${LINE}` }}>
      {featured && (
        <div style={{ position: 'absolute', top: -19, left: '50%', transform: 'translateX(-50%)', background: MINT, color: NAVY, fontFamily: AR, fontWeight: 800, fontSize: 22, padding: '5px 22px 10px', borderRadius: 99, whiteSpace: 'nowrap' }}>نوصي بها</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 26, color: featured ? NAVY : '#fff', background: featured ? MINT : GREEN, width: 58, height: 58, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: 'ltr' }}>{String(n).padStart(2, '0')}</div>
        <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 22, color: sub, marginTop: 14 }}>الباقة</div>
        <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 42, color: ink, lineHeight: 1.15 }}>{t.name}</div>
        <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 21, color: sub, marginTop: 8, lineHeight: 1.45, minHeight: 62 }}>{t.sub}</div>
      </div>
      <div style={{ height: 1.5, background: featured ? 'rgba(255,255,255,0.14)' : LINE, margin: '16px 0 16px' }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18, flex: 1 }}>
        {t.feats.map((f, i) => {
          const inherit = n > 1 && i === 0;
          return (
            <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
              <Tick on={featured} plus={inherit} />
              <span style={{ fontFamily: AR, fontWeight: inherit ? 800 : 700, fontSize: 24, lineHeight: 1.45, color: inherit ? (featured ? MINT : GREEN) : ink }}>{f}</span>
            </div>
          );
        })}
      </div>
      <div style={{ height: 22 }} />
      <div style={{ textAlign: 'center', borderRadius: 16, padding: '10px 8px 15px', background: featured ? MINT : PAGE, border: featured ? 'none' : `1.5px dashed ${LINE}` }}>
        <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 23, color: featured ? NAVY : INK }}>عرض سعر مخصص</div>
      </div>
    </div>
  );
};

/* contact footer (client): general administration number, both addresses and social accounts */
const Footer: React.FC = () => {
  const lbl = { fontFamily: AR, fontWeight: 800, fontSize: 21, color: NAVY } as const;
  const txt = { fontFamily: AR, fontWeight: 700, fontSize: 19, color: MUTED, lineHeight: 1.35 } as const;
  const en = { fontFamily: EN, fontWeight: 700, fontSize: 21, color: NAVY, direction: 'ltr' as const, unicodeBidi: 'isolate' as const };
  return (
    <div style={{ alignSelf: 'stretch', direction: 'rtl', background: '#fff', border: `1.5px solid ${LINE}`, borderRadius: 24, padding: '14px 22px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', gap: 18 }}>
        {CONTACT.branches.map((b) => (
          <div key={b.name} style={{ flex: 1, display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <div style={{ marginTop: 2 }}><IcPin size={26} color={GREEN} sw={4.5} /></div>
            <div><div style={lbl}>{b.name}</div><div style={txt}>{b.addr}</div></div>
          </div>
        ))}
      </div>
      <div style={{ height: 1.5, background: LINE }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><IcPhone size={24} color={GREEN} sw={4.5} /><span style={lbl}>الإدارة العامة</span><span style={en}>{CONTACT.customer}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IcGlobe size={24} color={GREEN} sw={4.5} /><span style={en}>{CONTACT.web}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><IcAt size={24} color={GREEN} sw={4.5} /><span style={en}>{CONTACT.social}</span></div>
      </div>
    </div>
  );
};

const PackagesPost: React.FC<{ s: Service }> = ({ s }) => (
  <AbsoluteFill style={{ background: PAGE, overflow: 'hidden' }}>
    <div style={{ position: 'absolute', width: 820, height: 820, borderRadius: '50%', right: -380, top: -420, background: 'radial-gradient(circle, rgba(111,227,174,0.38), rgba(111,227,174,0) 65%)' }} />
    <div style={{ position: 'absolute', width: 820, height: 820, borderRadius: '50%', left: -440, bottom: -380, background: 'radial-gradient(circle, rgba(8,24,84,0.12), rgba(8,24,84,0) 65%)' }} />
    {/* cards take only the height of their content; free space is spread evenly between the blocks */}
    <AbsoluteFill style={{ padding: '36px 34px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, direction: 'ltr' }}>
        <Mark size={70} arrowColor={NAVY} />
        <div style={{ filter: 'brightness(0) saturate(100%) invert(9%) sepia(60%) saturate(4000%) hue-rotate(225deg)' }}><Wordmark width={220} /></div>
      </div>
      <Tabs active={s.key} />
      <div style={{ direction: 'rtl', display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ width: 100, height: 100, borderRadius: 30, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 12px 26px rgba(8,24,84,0.25)' }}><Ic d={s.icon} color={MINT} size={56} /></div>
        <div>
          <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 62, color: INK, lineHeight: 1.2 }}>{s.title}</div>
          <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 29, color: MUTED, marginTop: 4 }}>{s.lead}</div>
        </div>
      </div>
      <div style={{ alignSelf: 'stretch', display: 'flex', direction: 'rtl', gap: 16, alignItems: 'stretch', paddingTop: 20 }}>
        {s.tiers.map((t, i) => <TierCol key={t.name} t={t} n={i + 1} featured={i === 1} />)}
      </div>
      <div style={{ alignSelf: 'stretch', display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'rtl', background: NAVY, borderRadius: 28, padding: '16px 28px 20px', boxShadow: '0 16px 40px rgba(8,24,84,0.28)' }}>
        <div>
          <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 36, color: '#fff' }}>اطلب عرضك الآن</div>
          <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 22, color: '#b9c6ec' }}>قسم التقنية والتطوير</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#fff', borderRadius: 99, padding: '10px 24px 12px' }}>
          <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 36, color: NAVY, letterSpacing: 1.5, direction: 'ltr' }}>{TECH_PHONE}</span>
          <IcPhone size={36} color={GREEN} sw={4.5} />
        </div>
      </div>
      <Footer />
    </AbsoluteFill>
  </AbsoluteFill>
);

export const PackagesWeb: React.FC = () => <PackagesPost s={SERVICES[0]} />;
export const PackagesStore: React.FC = () => <PackagesPost s={SERVICES[1]} />;
export const PackagesApp: React.FC = () => <PackagesPost s={SERVICES[2]} />;
export const PackagesSys: React.FC = () => <PackagesPost s={SERVICES[3]} />;
