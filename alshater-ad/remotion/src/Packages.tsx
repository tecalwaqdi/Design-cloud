import React from 'react';
import { AbsoluteFill } from 'remotion';
import '@fontsource/almarai/400.css';
import '@fontsource/almarai/700.css';
import '@fontsource/almarai/800.css';
import '@fontsource/noto-sans/700.css';
import { AR, C, EN } from './fx';
import { Mark, Wordmark } from './logo';
import { IcPhone } from './icons';

/* «باقات قسم التقنية والتطوير» v2 (client: one design per service, ordered tiers, light & clean, no prices).
   Series of 4 stories (1080×1920): website · store · app · systems. Each has 3 cumulative tiers 01 → 02 → 03.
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
      { name: 'الأساسية', sub: 'انطلاقة رقمية لنشاطك', feats: ['موقع تعريفي بصفحات أساسية', 'تصميم متجاوب مع الجوال', 'ألوان وهوية نشاطك', 'ربط واتساب وحسابات التواصل'] },
      { name: 'المتقدمة', sub: 'موقع متكامل يعرض خدماتك', feats: ['كل مزايا الأساسية', 'صفحات أكثر لخدماتك', 'تهيئة لمحركات البحث SEO', 'نموذج تواصل وطلب خدمة'] },
      { name: 'الاحترافية', sub: 'حضور رقمي يميّزك عن منافسيك', feats: ['كل مزايا المتقدمة', 'تصميم مخصص بالكامل', 'لوحة تحكم بالمحتوى', 'ربط مع أنظمتك الحالية'] },
    ],
  },
  {
    key: 'store', tab: 'متجر إلكتروني', title: 'باقات المتاجر الإلكترونية', lead: 'متجر جاهز يستقبل طلباتك على مدار الساعة', icon: P.cart,
    tiers: [
      { name: 'الأساسية', sub: 'ابدأ البيع أونلاين', feats: ['متجر إلكتروني جاهز', 'لوحة تحكم بالمنتجات والطلبات', 'تصميم متجاوب مع الجوال', 'ربط بوابة دفع'] },
      { name: 'المتقدمة', sub: 'متجر يكبر مع مبيعاتك', feats: ['كل مزايا الأساسية', 'إعداد خيارات الشحن', 'كوبونات وعروض ترويجية', 'تهيئة لمحركات البحث SEO'] },
      { name: 'الاحترافية', sub: 'متجر بهويتك وتجربة مميزة', feats: ['كل مزايا المتقدمة', 'واجهة متجر مخصصة', 'تقارير المبيعات والأداء', 'ربط مع نظام المخزون'] },
    ],
  },
  {
    key: 'app', tab: 'تطبيق جوال', title: 'باقات تطبيقات الجوال', lead: 'تطبيقك في جوال عميلك بلمسة واحدة', icon: P.mobile,
    tiers: [
      { name: 'الأساسية', sub: 'تطبيق يعرّف بنشاطك', feats: ['تطبيق جوال لنشاطك', 'واجهة سهلة الاستخدام', 'أندرويد وآيفون', 'ربط واتساب وحسابات التواصل'] },
      { name: 'المتقدمة', sub: 'تطبيق يتفاعل مع عملائك', feats: ['كل مزايا الأساسية', 'حسابات للمستخدمين', 'إشعارات فورية', 'لوحة تحكم بالمحتوى'] },
      { name: 'الاحترافية', sub: 'تطبيق مبني على فكرتك', feats: ['كل مزايا المتقدمة', 'مزايا مخصصة لفكرتك', 'ربط مع موقعك أو نظامك', 'رفع التطبيق على المتاجر'] },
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
  <div style={{ display: 'flex', direction: 'rtl', gap: 10, background: '#fff', borderRadius: 99, padding: 8, boxShadow: '0 6px 20px rgba(8,24,84,0.06)', border: `1.5px solid ${LINE}` }}>
    {SERVICES.map((s) => {
      const on = s.key === active;
      return (
        <div key={s.key} style={{ padding: '12px 26px 18px', borderRadius: 99, background: on ? NAVY : 'transparent', fontFamily: AR, fontWeight: 800, fontSize: 27, color: on ? '#fff' : MUTED, whiteSpace: 'nowrap' }}>{s.tab}</div>
      );
    })}
  </div>
);

const TierCard: React.FC<{ t: Tier; n: number; featured: boolean }> = ({ t, n, featured }) => {
  const ink = featured ? '#fff' : INK;
  const sub = featured ? '#b9c6ec' : MUTED;
  return (
    <div style={{ position: 'relative', direction: 'rtl', background: featured ? `linear-gradient(150deg, #0f2470, ${NAVY})` : '#fff', borderRadius: 36, padding: '30px 38px 28px', boxShadow: featured ? '0 26px 60px rgba(8,24,84,0.28)' : '0 10px 34px rgba(8,24,84,0.07)', border: featured ? 'none' : `1.5px solid ${LINE}` }}>
      {featured && (
        <div style={{ position: 'absolute', top: -20, left: 38, background: MINT, color: NAVY, fontFamily: AR, fontWeight: 800, fontSize: 24, padding: '6px 22px 11px', borderRadius: 99 }}>نوصي بها</div>
      )}
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <div style={{ fontFamily: EN, fontWeight: 700, fontSize: 30, color: featured ? NAVY : '#fff', background: featured ? MINT : GREEN, width: 70, height: 70, borderRadius: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, direction: 'ltr' }}>{String(n).padStart(2, '0')}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 46, color: ink, lineHeight: 1.2 }}>الباقة {t.name}</div>
          <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 27, color: sub, marginTop: 4 }}>{t.sub}</div>
        </div>
      </div>
      <div style={{ height: 1.5, background: featured ? 'rgba(255,255,255,0.12)' : LINE, margin: '22px 0 18px' }} />
      {/* features 2×2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 26px' }}>
        {t.feats.map((f, i) => {
          const inherit = n > 1 && i === 0;
          return (
            <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <Tick on={featured} plus={inherit} />
              <span style={{ fontFamily: AR, fontWeight: inherit ? 800 : 700, fontSize: 28, lineHeight: 1.45, color: inherit ? (featured ? MINT : GREEN) : ink }}>{f}</span>
            </div>
          );
        })}
      </div>
      {/* price row */}
      <div style={{ marginTop: 22, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: featured ? 'rgba(255,255,255,0.07)' : PAGE, borderRadius: 20, padding: '12px 22px 18px' }}>
        <span style={{ fontFamily: AR, fontWeight: 800, fontSize: 30, color: featured ? '#fff' : INK }}>عرض سعر مخصص لنشاطك</span>
        <span style={{ fontFamily: AR, fontWeight: 700, fontSize: 25, color: featured ? MINT : GREEN }}>تواصل معنا</span>
      </div>
    </div>
  );
};

const PackagesStory: React.FC<{ s: Service }> = ({ s }) => (
  <AbsoluteFill style={{ background: PAGE, overflow: 'hidden' }}>
    {/* soft brand shapes */}
    <div style={{ position: 'absolute', width: 900, height: 900, borderRadius: '50%', right: -420, top: -460, background: 'radial-gradient(circle, rgba(111,227,174,0.35), rgba(111,227,174,0) 65%)' }} />
    <div style={{ position: 'absolute', width: 900, height: 900, borderRadius: '50%', left: -480, bottom: -420, background: 'radial-gradient(circle, rgba(8,24,84,0.12), rgba(8,24,84,0) 65%)' }} />
    <div style={{ position: 'absolute', right: -140, bottom: 260, opacity: 0.05 }}><Mark size={560} mono={NAVY} /></div>

    {/* logo */}
    <div style={{ position: 'absolute', top: 64, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, direction: 'ltr' }}>
      <Mark size={82} arrowColor={NAVY} />
      <div style={{ filter: 'brightness(0) saturate(100%) invert(9%) sepia(60%) saturate(4000%) hue-rotate(225deg)' }}><Wordmark width={250} /></div>
    </div>
    {/* tabs */}
    <div style={{ position: 'absolute', top: 190, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}><Tabs active={s.key} /></div>
    {/* title */}
    <div style={{ position: 'absolute', top: 310, left: 60, right: 60, direction: 'rtl', display: 'flex', alignItems: 'center', gap: 26 }}>
      <div style={{ width: 112, height: 112, borderRadius: 32, background: NAVY, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 14px 30px rgba(8,24,84,0.25)' }}><Ic d={s.icon} color={MINT} size={62} /></div>
      <div>
        <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 66, color: INK, lineHeight: 1.2 }}>{s.title}</div>
        <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 31, color: MUTED, marginTop: 6 }}>{s.lead}</div>
      </div>
    </div>
    {/* tiers */}
    <div style={{ position: 'absolute', top: 500, left: 56, right: 56, display: 'flex', flexDirection: 'column', gap: 34 }}>
      {s.tiers.map((t, i) => <TierCard key={t.name} t={t} n={i + 1} featured={i === 1} />)}
    </div>
    {/* CTA */}
    <div style={{ position: 'absolute', bottom: 64, left: 56, right: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', direction: 'rtl', background: NAVY, borderRadius: 34, padding: '22px 36px 28px', boxShadow: '0 18px 44px rgba(8,24,84,0.3)' }}>
      <div>
        <div style={{ fontFamily: AR, fontWeight: 800, fontSize: 40, color: '#fff' }}>اطلب عرضك الآن</div>
        <div style={{ fontFamily: AR, fontWeight: 700, fontSize: 24, color: '#b9c6ec', marginTop: 2 }}>قسم التقنية والتطوير</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#fff', borderRadius: 99, padding: '12px 28px 14px' }}>
        <span style={{ fontFamily: EN, fontWeight: 700, fontSize: 40, color: NAVY, letterSpacing: 1.5, direction: 'ltr' }}>{TECH_PHONE}</span>
        <IcPhone size={40} color={GREEN} sw={4.5} />
      </div>
    </div>
  </AbsoluteFill>
);

export const PackagesWeb: React.FC = () => <PackagesStory s={SERVICES[0]} />;
export const PackagesStore: React.FC = () => <PackagesStory s={SERVICES[1]} />;
export const PackagesApp: React.FC = () => <PackagesStory s={SERVICES[2]} />;
export const PackagesSys: React.FC = () => <PackagesStory s={SERVICES[3]} />;
