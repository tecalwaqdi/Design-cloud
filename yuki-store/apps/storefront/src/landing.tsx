/**
 * Ad landing pages for single subscription brands (/l/:key) — one page per brand, built for paid traffic:
 * focused (no store navigation), real prices from the catalogue, one-tap checkout into the store cart,
 * real customer reviews, and the same ad pixels as the rest of the store.
 */
import { raw } from "hono/html";
import type { FC } from "hono/jsx";

export type LpPlan = { id: string; slug: string; name: string; price: number; compareAtPrice: number | null; needsChoice?: boolean };
export type LpReview = { author: string; rating: number; body: string };
type Faq = [string, string];

export type LandingConfig = {
  key: string;
  categorySlug: string;
  brand: string;
  brandEn: string;
  /** Accent colour for this brand (glows, highlights). */
  accent: string;
  heroStyle: "logo" | "poster";
  /** Overrides the category image as the hero visual. */
  heroImage?: string;
  eyebrow: string;
  title: [string, string];
  lead: string;
  chips: string[];
  features: [string, string, string][];
  faq: Faq[];
};

const BASE_FAQ = (b: string): Faq[] => [
  ["ما الأجهزة المدعومة؟", `يعمل ${b} على الشاشات الذكية (سامسونج، إل جي، وغيرها) وأجهزة أندرويد بوكس وشاومي وقوقل TV والجوالات والأجهزة اللوحية.`],
  ["كيف أستلم اشتراكي بعد الدفع؟", "بعد إتمام الدفع يصلك تأكيد الطلب، ويتواصل معك فريق الدعم عبر واتساب لتفعيل الاشتراك وشرح طريقة التشغيل خطوة بخطوة."],
  ["أقدر أشغّل الاشتراك على جهازين؟", "نعم، اختر باقة «سنة لجهازين» لتشغيل الاشتراك على جهازين. باقي الباقات لجهاز واحد."],
  ["ما طرق الدفع المتاحة؟", "مدى، فيزا، ماستركارد وApple Pay — الدفع آمن ومشفّر عبر بوابة دفع معتمدة."],
  ["ماذا لو واجهت مشكلة في التشغيل؟", "الدعم الفني متاح عبر واتساب ويساعدك حتى يشتغل الاشتراك عندك بدون مشاكل."],
];

const FEATURES: [string, string, string][] = [
  ["⚽", "المباريات مباشرة", "الدوريات والبطولات الكبرى بثبات وقت ضغط المباريات."],
  ["🎬", "أفلام ومسلسلات", "مكتبة ضخمة من الأفلام والمسلسلات العربية والأجنبية تتحدّث باستمرار."],
  ["📺", "جودة عالية", "مشاهدة بجودة عالية تصل إلى 4K حسب سرعة الإنترنت وجهازك."],
  ["📱", "كل أجهزتك", "شاشات ذكية، أندرويد بوكس، جوالات وأجهزة لوحية."],
  ["⚡", "تفعيل سريع", "نفعّل اشتراكك بعد الدفع ونشرح لك التشغيل خطوة بخطوة."],
  ["💬", "دعم فني", "فريق يرد عليك عبر واتساب ويكون معك حتى تبدأ المشاهدة."],
];

export const LANDINGS: Record<string, LandingConfig> = {
  tiger: {
    key: "tiger",
    categorySlug: "اشتراك-تايقر-tager",
    brand: "تايقر",
    brandEn: "TIGER",
    accent: "#f5a524",
    heroStyle: "logo",
    eyebrow: "TIGER · YUKI STORE",
    title: ["قوة المشاهدة", "بين يديك."],
    lead: "اشتراك تايقر من يوكي — قنوات ومباريات وأفلام ومسلسلات في اشتراك واحد، بسعر يناسبك.",
    chips: ["مباريات", "أفلام", "مسلسلات", "قنوات مباشرة"],
    features: FEATURES,
    faq: BASE_FAQ("تايقر"),
  },
  hulk: {
    key: "hulk",
    categorySlug: "هولـك-hulk",
    brand: "هولك",
    brandEn: "HULK",
    accent: "#3ddc84",
    heroStyle: "poster",
    heroImage: "/media/1ad8d824bdf7f24b",
    eyebrow: "HULK PLAYER · YUKI STORE",
    title: ["رياضة، أفلام،", "مسلسلات وأنمي."],
    lead: "اشتراك هولك من يوكي — كل اللي تحب تشوفه في مكان واحد، بجودة وثبات يليق بوقتك.",
    chips: ["رياضة", "أفلام", "مسلسلات", "أنمي"],
    features: FEATURES.map((f) => (f[0] === "🎬" ? ["🎬", "أفلام، مسلسلات وأنمي", "مكتبة ضخمة تشمل الأنمي والأفلام والمسلسلات العربية والأجنبية."] : f) as [string, string, string]),
    faq: [["هل في تجربة قبل الاشتراك؟", "تواصل معنا عبر واتساب ونرتّب لك تجربة قصيرة إذا كانت متاحة."], ...BASE_FAQ("هولك")],
  },
  falcon: {
    key: "falcon",
    categorySlug: "اشتراك-فالكون-falcon",
    brand: "فالكون",
    brandEn: "FALCON",
    accent: "#ffc21a",
    heroStyle: "logo",
    heroImage: "/media/d4da072059e34832",
    eyebrow: "FALCON · YUKI STORE",
    title: ["سرعة الصقر،", "وثبات المشاهدة."],
    lead: "اشتراك فالكون من يوكي — قنوات ومباريات وأفلام ومسلسلات بتشغيل سريع وثابت، وبسعر يناسبك.",
    chips: ["مباريات", "أفلام", "مسلسلات", "قنوات مباشرة"],
    features: FEATURES,
    faq: BASE_FAQ("فالكون"),
  },
  alqadi: {
    key: "alqadi",
    categorySlug: "اشتراك-القاضي-alqadi",
    brand: "القاضي",
    brandEn: "ALQADI 4K",
    accent: "#f7b500",
    heroStyle: "logo",
    eyebrow: "ALQADI 4K · YUKI STORE",
    title: ["الحكم الأخير", "في المشاهدة."],
    lead: "اشتراك القاضي 4K من يوكي — مباريات وقنوات وأفلام ومسلسلات بجودة عالية وسعر منافس.",
    chips: ["4K", "مباريات", "أفلام", "مسلسلات"],
    features: FEATURES,
    faq: BASE_FAQ("القاضي"),
  },
};

const I = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO: Record<string, string> = {
  "⚽": I('<circle cx="12" cy="12" r="9"/><path d="m12 7 4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10.5l-5-.5M17.5 19l-3-4.5M6.5 19l3-4.5M3 10.5l5-.5"/>'),
  "🎬": I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>'),
  "📺": I('<rect x="2.5" y="6" width="19" height="13" rx="2"/><path d="m8 2 4 4 4-4"/>'),
  "📱": I('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M11 18h2"/>'),
  "⚡": I('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  "💬": I('<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
  "🔒": I('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>'),
  "⭐": I('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
};
const ic = (e: string) => raw(ICO[e] ?? e);

const sar = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const label = (name: string, brand: string) => {
  const s = name.replace(/اشتراك|hulk|tiger|tager|alqadi|falcon/gi, "").replace(new RegExp(brand, "g"), "").replace(/لمدة/g, "").replace(/[()\-–]/g, " ").replace(/\s+/g, " ").trim();
  if (/جهاز/.test(name)) return "سنة لجهازين";
  return (s.replace(/^لـ\s*/, "").replace(/^سن[هة]$/, "سنة كاملة").replace(/اشهر/g, "أشهر") || name);
};
const months = (name: string) => (/جهاز/.test(name) ? 12 : /سن/.test(name) ? 12 : Number((name.match(/(\d+)\s*(شه|اشه|أشه)/) || [])[1]) || 0);

const CSS = /* css */ `
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#060608;--card:#0f0f13;--card2:#14141a;--line:rgba(255,255,255,.07);--line2:rgba(233,196,106,.22);--fg:#f2eee6;--mut:#9a958c;--gold:#e5c06a;--gold2:#f4dc9e;--r:14px}
html{scroll-behavior:smooth;overflow-x:clip}
body{background:var(--bg);color:var(--fg);font-family:'Tajawal',system-ui,sans-serif;font-size:15px;line-height:1.65;-webkit-font-smoothing:antialiased;overflow-x:clip}
body::after{content:"";position:fixed;inset:0;pointer-events:none;z-index:100;opacity:.035;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E")}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
.wrap{max-width:960px;margin:0 auto;padding:0 18px}
.glow{position:fixed;inset:-25% 0 auto;height:80vh;background:radial-gradient(50% 45% at 50% 0%,color-mix(in srgb,var(--ac) 18%,transparent),transparent 70%);pointer-events:none;z-index:0}
.top{position:sticky;top:0;z-index:30;backdrop-filter:blur(16px) saturate(1.4);background:rgba(6,6,8,.7);border-bottom:1px solid var(--line)}
.top .wrap{display:flex;align-items:center;gap:10px;height:56px}
.top .lg{width:32px;height:32px;border-radius:50%;border:1px solid var(--line2);object-fit:cover}
.top b{font-size:13px;color:var(--gold2);font-weight:800}.top small{display:block;font-size:10.5px;color:var(--mut);margin-top:-3px}
.top .sp{flex:1}
.top .tb{font-size:10px;letter-spacing:.28em;color:var(--gold);font-weight:700;opacity:.85}
.top .wa{display:grid;place-items:center;width:32px;height:32px;border-radius:10px;background:#16a34a}
.top .wa svg{width:17px;height:17px;fill:#fff}
section{position:relative;z-index:1}
.hero{padding:40px 0 26px;text-align:center}
.hero .hv{position:relative;width:min(168px,46vw);margin:0 auto 22px}
.hero .hv::before{content:"";position:absolute;inset:-14%;border-radius:50%;background:conic-gradient(from 0deg,transparent,var(--ac),transparent 38%);filter:blur(24px);opacity:.45;animation:spin 10s linear infinite}
.hero .hv img{position:relative;border-radius:28%;box-shadow:0 24px 60px -24px color-mix(in srgb,var(--ac) 70%,transparent),0 0 0 1px rgba(255,255,255,.08);aspect-ratio:1;object-fit:cover;width:100%;height:auto}
.hero .hv.poster{width:min(420px,88vw)}.hero .hv.poster img{border-radius:20px;aspect-ratio:auto}
@keyframes spin{to{transform:rotate(360deg)}}
.eye{font-size:10.5px;letter-spacing:.32em;color:var(--gold);font-weight:700;margin-bottom:10px}
h1{font-size:clamp(28px,6.4vw,48px);line-height:1.18;font-weight:900}
h1 span{display:block;background:linear-gradient(180deg,var(--gold2),var(--gold) 60%,#b98a2f);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{max-width:470px;margin:12px auto 0;color:#c9c3b8;font-size:14.5px}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:16px}
.chips span{padding:3px 11px;border:1px solid var(--line);border-radius:99px;font-size:12px;color:#d6cfc3;background:rgba(255,255,255,.025)}
.rate{display:inline-flex;align-items:center;gap:6px;margin-top:16px;padding:5px 12px;border-radius:99px;background:rgba(229,192,106,.07);border:1px solid var(--line2);font-size:12.5px}
.rate .st{color:var(--gold);letter-spacing:1px;font-size:12px}
.cta-row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:22px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 22px;border-radius:var(--r);font:inherit;font-weight:800;font-size:15px;border:0;cursor:pointer;transition:transform .15s,filter .2s,box-shadow .2s}
.btn:active{transform:scale(.98)}
.btn.gold{background:linear-gradient(180deg,var(--gold2),var(--gold) 55%,#c4943a);color:#1a1306;box-shadow:0 10px 30px -12px rgba(229,192,106,.65),inset 0 1px 0 rgba(255,255,255,.45)}
.btn.gold:hover{filter:brightness(1.06)}
.btn.wa{background:#15803d;color:#fff}.btn.wa svg{width:18px;height:18px;fill:#fff}
.btn.ghost{background:rgba(255,255,255,.03);border:1px solid var(--line);color:var(--fg)}
.trust{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px;max-width:720px;margin:4px auto 0;padding:12px 16px;border-radius:var(--r);background:var(--card);border:1px solid var(--line);font-size:12.5px;color:#cfc8bc}
.trust div{display:flex;align-items:center;gap:6px}
.trust i{font-style:normal;color:var(--gold);display:inline-flex}.trust svg{width:15px;height:15px}.feat svg{width:18px;height:18px}
.sec{padding:48px 0 4px}
.sec h2{font-size:clamp(21px,3.4vw,28px);font-weight:900;line-height:1.3}
.sec h2 em{font-style:normal;color:var(--gold)}
.sec .sub{color:var(--mut);margin-top:4px;font-size:13.5px}
.plans{display:grid;gap:10px;margin-top:18px}
.plan{position:relative;display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:var(--r);background:var(--card);border:1px solid var(--line);cursor:pointer;transition:border-color .2s,background .2s}
.plan:hover{border-color:var(--line2)}
.plan input{position:absolute;opacity:0;pointer-events:none}
.plan .rd{flex:none;width:18px;height:18px;border-radius:50%;border:1.5px solid #5a554d;display:grid;place-items:center}
.plan .rd::after{content:"";width:9px;height:9px;border-radius:50%;background:var(--gold);transform:scale(0);transition:transform .2s}
.plan:has(input:checked){border-color:color-mix(in srgb,var(--gold) 75%,transparent);background:linear-gradient(135deg,rgba(229,192,106,.1),rgba(229,192,106,.015));box-shadow:0 14px 40px -26px rgba(229,192,106,.7)}
.plan:has(input:checked) .rd{border-color:var(--gold)}.plan:has(input:checked) .rd::after{transform:scale(1)}
.plan .nm{flex:1;min-width:0}
.plan .nm b{display:block;font-size:15.5px;font-weight:800}
.plan .nm small{color:var(--mut);font-size:11.5px}
.plan .pr{text-align:left;direction:ltr;flex:none}
.plan .pr b{font-size:22px;font-weight:800;font-family:system-ui,-apple-system,sans-serif;letter-spacing:-.02em}
.plan .pr span{font-size:10.5px;color:var(--mut);margin-left:3px}
.plan .pr s{display:block;font-size:11px;color:#6f6a62}
.plan .tag{position:absolute;top:-9px;right:16px;padding:0 9px;border-radius:99px;font-size:10.5px;font-weight:800;line-height:18px;background:var(--gold);color:#1a1306}
.plan .save{display:inline-block;margin-inline-start:6px;padding:0 6px;border-radius:5px;background:rgba(74,222,128,.1);color:#6ee7a0;font-size:10.5px;font-weight:700;vertical-align:1px}
.buy{display:grid;gap:9px}
.buy .btn{width:100%}
.sel{padding:14px 16px;border-radius:var(--r);background:var(--card);border:1px solid var(--line)}
.sel small{color:var(--mut);font-size:11.5px}
.sel div{display:flex;justify-content:space-between;align-items:baseline;gap:10px}
.sel b{font-size:16px}.sel .p{font-size:22px;font-family:system-ui,-apple-system,sans-serif;direction:ltr}.sel .p small{font-size:11px}
.pays{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:2px}
.pays>span{display:inline-flex;height:22px;padding:0 5px;align-items:center;background:#fff;border-radius:5px}
.pays svg{height:13px;width:auto}
.note{font-size:11.5px;color:var(--mut);text-align:center}
.feat{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}
.feat div{padding:16px;border-radius:var(--r);background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01));border:1px solid var(--line)}
.feat i{font-style:normal;color:var(--gold);font-size:18px;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:rgba(229,192,106,.09);border:1px solid var(--line2);margin-bottom:10px}
.feat b{display:block;font-size:14.5px;margin-bottom:2px}
.feat p{color:var(--mut);font-size:12.5px;line-height:1.6}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px;counter-reset:s}
.steps div{position:relative;padding:16px;border-radius:var(--r);background:var(--card);border:1px solid var(--line)}
.steps div::before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:26px;height:26px;border-radius:8px;background:var(--gold);color:#1a1306;font-weight:900;font-size:13px;margin-bottom:8px}
.steps b{display:block;font-size:14.5px}.steps p{color:var(--mut);font-size:12.5px;margin-top:2px}
.revs{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding:18px 18px 6px;margin:0 -18px;scrollbar-width:none}
.revs::-webkit-scrollbar{display:none}
.rv{flex:0 0 min(270px,76vw);scroll-snap-align:start;padding:16px;border-radius:var(--r);background:linear-gradient(160deg,#15130e,#0e0e12);border:1px solid rgba(229,192,106,.13)}
.rv .st{color:var(--gold);letter-spacing:2px;font-size:11px}
.rv p{margin-top:6px;color:#d6cfc3;font-size:13px;line-height:1.7;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.rv b{display:flex;align-items:center;gap:8px;margin-bottom:4px;font-size:13.5px}
.rv b span{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(229,192,106,.12);color:var(--gold);font-weight:800;font-size:12px}
.faq{max-width:680px;margin-top:10px}
.faq details{border-bottom:1px solid var(--line);padding:14px 2px}
.faq summary{cursor:pointer;list-style:none;font-weight:700;font-size:14.5px;display:flex;justify-content:space-between;align-items:center;gap:14px}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";color:var(--gold);font-size:18px;line-height:1;transition:transform .2s}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq p{color:var(--mut);margin-top:6px;font-size:13.5px}
.final{margin:52px auto 0;max-width:720px;text-align:center;padding:32px 20px;border-radius:20px;background:radial-gradient(80% 120% at 50% 0%,color-mix(in srgb,var(--ac) 16%,transparent),transparent),var(--card);border:1px solid var(--line2)}
.final h2{font-size:clamp(20px,3.6vw,28px);font-weight:900}
.final p{color:var(--mut);margin-top:4px;font-size:13.5px}
.more{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:28px}
.more a{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:12px;background:var(--card);border:1px solid var(--line);font-weight:700;font-size:12.5px}
.more img{width:28px;height:28px;border-radius:8px;object-fit:cover}
footer{padding:32px 0 110px;text-align:center;color:#6d6861;font-size:12px}
footer a{color:var(--gold)}
.bar{position:fixed;inset:auto 0 0;z-index:40;padding:8px 14px calc(8px + env(safe-area-inset-bottom));background:rgba(9,9,12,.9);backdrop-filter:blur(16px);border-top:1px solid var(--line);display:flex;align-items:center;gap:10px;transform:translateY(110%);transition:transform .3s}
.bar.on{transform:none}
.bar .bi{flex:1;min-width:0;line-height:1.25}
.bar .bi small{display:block;color:var(--mut);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar .bi b{font-size:17px;font-family:system-ui,-apple-system,sans-serif}
.bar .btn{height:42px;padding:0 20px;font-size:14px}
.js .rvl{opacity:0;transform:translateY(18px);transition:opacity .6s,transform .6s}
.js .rvl.in{opacity:1;transform:none}
@media (min-width:860px){.bar{display:none}.pl-grid{display:grid;grid-template-columns:1.15fr .85fr;gap:32px;align-items:start}.buy{position:sticky;top:78px;margin-top:62px}.hero{padding-top:56px}}
@media (max-width:859px){.buy{margin-top:14px}}
@media (max-width:640px){.feat{grid-template-columns:1fr 1fr}.feat div{padding:14px}.steps{grid-template-columns:1fr}.steps div{display:grid;grid-template-columns:26px 1fr;gap:0 12px;align-items:start}.steps div::before{grid-row:span 2;margin:0}.top .tb{display:none}}


/* ===== light reviews band ===== */
.lite{margin-top:52px;padding:44px 0 40px;background:linear-gradient(180deg,#fbf6ea,#f3ead6);color:#1c1810}
.lite h2{color:#1c1810}.lite h2 em{color:#a87a1e}
.lite .rv{background:#fff;border:1px solid rgba(168,122,30,.18);box-shadow:0 10px 30px -18px rgba(90,60,10,.35)}
.lite .rv b{color:#1c1810}.lite .rv b span{background:#f6ecd3;color:#a87a1e}
.lite .rv .st{color:#e0a521}
.lite .rv p{color:#4a4337}
.lite .rvsum{display:inline-flex;align-items:center;gap:8px;margin-top:10px;padding:6px 12px;border-radius:99px;background:#fff;border:1px solid rgba(168,122,30,.2);font-size:12.5px;color:#4a4337}
.lite .rvsum b{font-size:15px;color:#1c1810}.lite .rvsum i{font-style:normal;color:#e0a521;letter-spacing:1px}

/* ===== coupon ticket ===== */
.cpn{--n:10px;position:relative;display:flex;align-items:center;gap:12px;margin:16px 0 4px;padding:14px 14px 14px 12px;border-radius:14px;isolation:isolate;overflow:hidden;
background:radial-gradient(120% 140% at 100% 0%,color-mix(in srgb,var(--ac) 20%,transparent),transparent 60%),linear-gradient(135deg,#1b170e,#0f0e0b);
-webkit-mask:radial-gradient(circle var(--n) at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle var(--n) at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;
mask:radial-gradient(circle var(--n) at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(circle var(--n) at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;
animation:cpIn .9s cubic-bezier(.2,1.2,.3,1) both;animation-timeline:view();animation-range:entry 0% entry 60%}
@supports not (animation-timeline:view()){.cpn{animation:cpIn .9s cubic-bezier(.2,1.2,.3,1) calc(var(--d0) + .3s) both}}
.cpn::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;background:conic-gradient(from var(--a,0deg),transparent 0 70%,var(--gold2) 80%,var(--ac) 88%,transparent 96%),linear-gradient(rgba(229,192,106,.28),rgba(229,192,106,.28));
-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:cpSpin 4s linear infinite;z-index:-1}
.cpn::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 40%,rgba(255,240,200,.16) 50%,transparent 60%);transform:translateX(110%);animation:sweep 4.5s ease-in-out 1s infinite;pointer-events:none}
@property --a{syntax:"<angle>";initial-value:0deg;inherits:false}
@keyframes cpSpin{to{--a:360deg}}
@keyframes cpIn{from{opacity:0;transform:translateY(16px) scale(.96) rotate(-1.5deg)}to{opacity:1;transform:none}}
.cp-l{flex:1;min-width:0;padding-inline-start:6px;border-inline-end:1.5px dashed rgba(229,192,106,.35);padding-inline-end:12px}
.cp-l small{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--gold);font-weight:700;letter-spacing:.04em}
.cp-dot{width:6px;height:6px;border-radius:50%;background:var(--ac);box-shadow:0 0 0 0 var(--ac);animation:cpDot 1.8s ease-out infinite}
@keyframes cpDot{70%{box-shadow:0 0 0 7px transparent}100%{box-shadow:0 0 0 0 transparent}}
.cp-l b{display:block;font-size:15px;margin-top:2px}
.cp-pct{display:inline-block;color:var(--gold2);animation:cpPop 2.8s ease-in-out 2.2s infinite}
@keyframes cpPop{0%,86%,100%{transform:none}90%{transform:scale(1.22) rotate(-4deg)}94%{transform:scale(.96)}}
.cp-h{display:block;font-size:11px;color:var(--mut);margin-top:1px}
.cp-code{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 12px;border:0;border-radius:11px;background:rgba(229,192,106,.08);cursor:pointer;font:inherit;color:inherit;transition:transform .2s,background .2s}
.cp-code:hover{background:rgba(229,192,106,.14)}.cp-code:active{transform:scale(.95)}
.cp-txt{display:flex;direction:ltr;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:800;font-size:20px;letter-spacing:.12em;color:var(--gold2);text-shadow:0 0 14px color-mix(in srgb,var(--ac) 55%,transparent)}
.cp-txt em{font-style:normal;display:inline-block;animation:cpCh .6s cubic-bezier(.2,1.5,.4,1) both,cpWave 3.4s ease-in-out infinite;animation-delay:calc(var(--d0) + .6s + var(--k)*.09s),calc(3s + var(--k)*.12s)}
@keyframes cpCh{from{opacity:0;transform:translateY(-14px) rotateX(90deg)}to{opacity:1;transform:none}}
@keyframes cpWave{0%,80%,100%{transform:none}88%{transform:translateY(-3px)}}
.cp-act{font-style:normal;font-size:10.5px;font-weight:800;color:#1a1306;background:var(--gold);padding:1px 10px;border-radius:99px;transition:background .25s}
.cpn.ok .cp-act{background:#4ade80}
.cpn.ok .cp-code{animation:cpOk .5s cubic-bezier(.2,1.5,.4,1)}
@keyframes cpOk{40%{transform:scale(1.08)}}
.cpn .spark{position:absolute;width:5px;height:5px;border-radius:50%;background:var(--gold2);pointer-events:none;animation:spark .8s ease-out forwards}
@keyframes spark{to{opacity:0;transform:translate(var(--dx),var(--dy)) scale(.3)}}
/* ===== splash ===== */
.splash{position:fixed;inset:0;z-index:100;display:grid;place-items:center;background:radial-gradient(60% 50% at 50% 45%,color-mix(in srgb,var(--ac) 14%,#0b0a08),#060504 70%);animation:spOut .55s cubic-bezier(.7,0,.3,1) 1.75s forwards}
.ss .splash{display:none}
.splash .si{position:relative;display:flex;flex-direction:column;align-items:center;gap:14px}
.splash .lw{position:relative;width:118px;height:118px}
.splash .lw::before,.splash .lw::after{content:"";position:absolute;inset:-18px;border-radius:50%;border:1px solid color-mix(in srgb,var(--ac) 60%,transparent);opacity:0;animation:ring 1.6s ease-out .25s infinite}
.splash .lw::after{animation-delay:.75s}
.splash img{position:relative;width:100%;height:100%;object-fit:cover;border-radius:30%;box-shadow:0 0 60px -6px color-mix(in srgb,var(--ac) 70%,transparent);opacity:0;transform:scale(.55) rotate(-8deg);filter:blur(6px);animation:logoIn .8s cubic-bezier(.2,1.3,.4,1) .1s forwards}
.splash b{display:flex;gap:.18em;font-size:20px;letter-spacing:.32em;color:var(--gold2);font-weight:800;direction:ltr}
.splash b span{opacity:0;transform:translateY(10px);animation:chIn .45s ease-out forwards}
.splash small{font-size:9.5px;letter-spacing:.5em;color:var(--mut);opacity:0;animation:fadeIn .5s ease 1s forwards;direction:ltr}
.splash .pb{width:120px;height:2px;border-radius:2px;background:rgba(255,255,255,.08);overflow:hidden}
.splash .pb i{display:block;height:100%;width:100%;background:linear-gradient(90deg,transparent,var(--gold2),var(--ac));transform:translateX(100%);animation:pbar 1.5s cubic-bezier(.6,0,.2,1) .2s forwards}
@keyframes spOut{to{opacity:0;visibility:hidden;transform:scale(1.06);filter:blur(4px)}}
@keyframes logoIn{to{opacity:1;transform:none;filter:none}}
@keyframes ring{0%{opacity:.8;transform:scale(.8)}100%{opacity:0;transform:scale(1.5)}}
@keyframes chIn{to{opacity:1;transform:none}}
@keyframes fadeIn{to{opacity:1}}
@keyframes pbar{to{transform:translateX(0)}}
/* ===== hero entrance ===== */
:root{--d0:1.85s}.ss{--d0:.05s}
.hero .wrap>*{opacity:0;animation:upIn .8s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--d0) + var(--i,0)*.09s)}
.hero .hv{animation-name:heroLogo;animation-duration:1s}
.hero h1 span{display:block;background:linear-gradient(100deg,var(--gold2) 20%,#fff6dc 40%,var(--gold) 60%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 5s linear infinite}
@keyframes upIn{from{opacity:0;transform:translateY(22px);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
@keyframes heroLogo{from{opacity:0;transform:scale(.7) translateY(20px);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
@keyframes shine{from{background-position:150% 0}to{background-position:-100% 0}}
.hero .hv img{animation:float 6s ease-in-out infinite;transition:transform .2s}
@keyframes float{50%{translate:0 -8px}}
/* ===== gold dust ===== */
.dust{position:fixed;inset:0;pointer-events:none;z-index:0;overflow:hidden}
.dust i{position:absolute;bottom:-10px;width:3px;height:3px;border-radius:50%;background:var(--gold2);box-shadow:0 0 8px var(--gold);opacity:0;animation:rise linear infinite}
@keyframes rise{0%{opacity:0;transform:translateY(0)}15%{opacity:.7}100%{opacity:0;transform:translateY(-105vh) translateX(var(--x,20px))}}
/* ===== buttons & cards ===== */
.btn.gold{position:relative;overflow:hidden}
.btn.gold::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%);transform:translateX(120%);animation:sweep 3.2s ease-in-out 2.4s infinite}
@keyframes sweep{0%{transform:translateX(120%)}35%,100%{transform:translateX(-120%)}}
.hero .btn.gold{animation:pulse 2.6s ease-in-out calc(var(--d0) + 1.2s) infinite}
@keyframes pulse{0%,100%{box-shadow:0 10px 30px -12px rgba(229,192,106,.65),0 0 0 0 color-mix(in srgb,var(--ac) 45%,transparent)}50%{box-shadow:0 10px 30px -12px rgba(229,192,106,.65),0 0 0 10px transparent}}
.plan{transition:border-color .2s,background .2s,transform .25s,box-shadow .25s}
.plan:hover{transform:translateY(-2px)}
.plan:has(input:checked){box-shadow:0 12px 34px -18px color-mix(in srgb,var(--ac) 80%,transparent)}
.feat>div{transition:transform .3s,border-color .3s,opacity .6s}
.feat>div:hover{transform:translateY(-3px);border-color:color-mix(in srgb,var(--ac) 45%,transparent)}
.feat>div:hover i{transform:rotate(-8deg) scale(1.08)}
.feat i{transition:transform .3s}
.js .feat>.rvl,.js .steps>.rvl{transition-delay:calc(var(--i,0)*.08s)}
.js .rvl{filter:blur(3px);transition:opacity .7s,transform .7s cubic-bezier(.2,.8,.2,1),filter .7s}
.js .rvl.in{filter:none}
.tick{animation:tick .45s cubic-bezier(.2,1.4,.4,1)}
@keyframes tick{from{transform:scale(1.25);color:var(--gold2)}}
@media (prefers-reduced-motion:reduce){.splash,.dust{display:none!important}.hero .wrap>*{opacity:1!important}*{animation:none!important;transition:none!important}.js .rvl{opacity:1;transform:none}}
`;

const JS = /* js */ `
(()=>{document.documentElement.classList.add('js');setTimeout(()=>document.querySelectorAll('.rvl').forEach(e=>e.classList.add('in')),2500);const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const plans=$$('.plan input'),bar=$('.bar');
const cur=()=>{const i=plans.find(x=>x.checked)||plans[0];return i?i.dataset:{}};
const sync=()=>{const d=cur();if(!d.id)return;$$('[data-sel-name]').forEach(e=>e.textContent=d.label);$$('[data-sel-price]').forEach(e=>e.textContent=d.price);
const w=$('#wa-order');if(w)w.href=w.dataset.base+encodeURIComponent('السلام عليكم، أبي أشترك في '+document.body.dataset.brand+' — باقة '+d.label+' ('+d.price+' ريال)')};
plans.forEach(p=>p.addEventListener('change',sync));sync();
const buy=e=>{e.preventDefault();const d=cur();if(!d.id)return;if(d.choice==='1'){location.href='/p/'+encodeURIComponent(d.slug);return}
let c=[];try{c=JSON.parse(localStorage.getItem('yk_cart'))||[]}catch(_){}
const f=c.find(i=>i.productId===d.id&&!i.optionId&&!Object.keys(i.fields||{}).length);if(f)f.qty=Math.min(20,f.qty+1);else c.push({productId:d.id,qty:1,optionId:null,fields:{}});
localStorage.setItem('yk_cart',JSON.stringify(c));try{const k=document.querySelector('.cpn');if(k&&!localStorage.getItem('yk_coupon'))localStorage.setItem('yk_coupon',k.dataset.code)}catch(_){}
try{window.dispatchEvent(new CustomEvent('yk:added',{detail:{productId:d.id,qty:1,buy:true}}))}catch(_){}
setTimeout(()=>location.href='/cart',250)};
$$('[data-buy-now]').forEach(b=>b.addEventListener('click',buy));
$$('[data-go-plans]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();$('#plans').scrollIntoView({behavior:'smooth',block:'start'})}));
const hero=$('.hero .cta-row'),buyBox=$('.buy');
if(bar&&'IntersectionObserver'in window){let a=true,b=false;const upd=()=>bar.classList.toggle('on',!a&&!b);
new IntersectionObserver(([e])=>{a=e.isIntersecting;upd()}).observe(hero);new IntersectionObserver(([e])=>{b=e.isIntersecting;upd()}).observe(buyBox)}
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'}):null;
$$('.rvl').forEach(el=>io?io.observe(el):el.classList.add('in'));
$$('.hero .wrap>*').forEach((e,i)=>e.style.setProperty('--i',i));
$$('.feat,.steps').forEach(g=>[...g.children].forEach((e,i)=>e.style.setProperty('--i',i%3)));
plans.forEach(p=>p.addEventListener('change',()=>$$('[data-sel-price]').forEach(e=>{e.classList.remove('tick');void e.offsetWidth;e.classList.add('tick')})));
const hv=$('.hero .hv img');if(hv&&matchMedia('(hover:hover)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches){const h=$('.hero');h.addEventListener('mousemove',e=>{const r=h.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;hv.style.transform='perspective(700px) rotateY('+(x*14)+'deg) rotateX('+(-y*14)+'deg)'});h.addEventListener('mouseleave',()=>hv.style.transform='')}
const cp=$('.cpn');if(cp){const b=cp.querySelector('[data-copy]'),act=cp.querySelector('.cp-act'),code=cp.dataset.code;
b.addEventListener('click',()=>{const done=()=>{try{localStorage.setItem('yk_coupon',code)}catch(_){}cp.classList.remove('ok');void cp.offsetWidth;cp.classList.add('ok');act.textContent='تم النسخ ✓';
const r=cp.getBoundingClientRect(),br=b.getBoundingClientRect();for(let i=0;i<14;i++){const s=document.createElement('i');s.className='spark';const a=Math.PI*2*i/14,d=28+Math.random()*26;s.style.left=(br.left-r.left+br.width/2)+'px';s.style.top=(br.top-r.top+br.height/2)+'px';s.style.setProperty('--dx',Math.cos(a)*d+'px');s.style.setProperty('--dy',Math.sin(a)*d+'px');cp.appendChild(s);setTimeout(()=>s.remove(),850)}
clearTimeout(cp._t);cp._t=setTimeout(()=>{cp.classList.remove('ok');act.textContent=act.dataset.label},2400)};
(navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(done,()=>{const t=document.createElement('textarea');t.value=code;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove();done()})})}
const sp=$('.splash');if(sp)sp.addEventListener('animationend',e=>{if(e.animationName==='spOut')sp.remove()});
})();`;

const WA_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4C2.7 15.6 2.2 13.8 2.2 12 2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8zM20.5 3.5C18.2 1.2 15.2 0 12 0 5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12 0-3.2-1.2-6.2-3.5-8.4z"/></svg>`;

export const LandingPage: FC<{
  cfg: LandingConfig;
  origin: string;
  store: { name: string; logo: string; whatsapp: string; font: string };
  heroImage: string;
  plans: LpPlan[];
  reviews: LpReview[];
  rating: { average: number; count: number };
  others: { key: string; brand: string; image: string }[];
  pays: string[];
  pixels?: Record<string, string>;
  assetVer: string;
}> = ({ cfg, origin, store, heroImage, plans, reviews, rating, others, pays, pixels, assetVer }) => {
  const sorted = [...plans].sort((a, b) => a.price - b.price);
  const best = sorted.find((p) => /سن/.test(p.name) && !/جهاز/.test(p.name)) ?? sorted[Math.floor(sorted.length / 2)];
  const waBase = store.whatsapp ? `https://wa.me/${store.whatsapp.replace(/\D/g, "")}?text=` : "";
  const title = `اشتراك ${cfg.brand} ${cfg.brandEn} | ${store.name}`;
  const desc = cfg.lead;
  const url = `${origin}/l/${cfg.key}`;
  const minPrice = sorted[0]?.price;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `اشتراك ${cfg.brand}`,
    image: heroImage,
    description: desc,
    brand: { "@type": "Brand", name: cfg.brandEn },
    offers: { "@type": "AggregateOffer", priceCurrency: "SAR", lowPrice: minPrice, highPrice: sorted.at(-1)?.price, offerCount: sorted.length, availability: "https://schema.org/InStock" },
    ...(rating.count ? { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average.toFixed(1), reviewCount: rating.count } } : {}),
  };
  return (
    <html lang="ar" dir="rtl">
      <head>
        <script>{raw(`try{if(sessionStorage.yk_sp)document.documentElement.classList.add('ss');sessionStorage.yk_sp=1}catch(e){}`)}</script>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
        <title>{title}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={url} />
        <meta property="og:type" content="product" />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
        <meta property="og:image" content={heroImage} />
        <meta property="og:url" content={url} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="theme-color" content="#07070a" />
        {store.logo && <link rel="icon" href={store.logo} />}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap" />
        <link rel="preload" as="image" href={heroImage} />
        <style>{raw(CSS + `:root{--ac:${cfg.accent}}`)}</style>
        <script type="application/ld+json">{raw(JSON.stringify(jsonLd).replace(/</g, "\\u003c"))}</script>
      </head>
      <body data-brand={cfg.brand}>
        <div class="splash" aria-hidden="true">
          <div class="si">
            <div class="lw"><img src={cfg.heroStyle === "poster" && store.logo ? store.logo : heroImage} alt="" width={118} height={118} /></div>
            <b>{[...cfg.brandEn].map((ch, i) => <span style={`animation-delay:${(0.45 + i * 0.06).toFixed(2)}s`}>{ch === " " ? raw("&nbsp;") : ch}</span>)}</b>
            <small>YUKI STORE</small>
            <div class="pb"><i /></div>
          </div>
        </div>
        <div class="glow" />
        <div class="dust" aria-hidden="true">{DUST.map(([l, d, t, x, z]) => <i style={`left:${l}%;animation-duration:${d}s;animation-delay:${t}s;--x:${x}px;width:${(3*z).toFixed(1)}px;height:${(3*z).toFixed(1)}px`} />)}</div>
        <header class="top">
          <div class="wrap">
            <a href="/" style="display:flex;align-items:center;gap:10px">
              {store.logo && <img class="lg" src={store.logo} alt={store.name} width={40} height={40} />}
              <div><b>{store.name}</b><small>ترفيهك يبدأ من هنا</small></div>
            </a>
            <div class="sp" />
            <span class="tb">{cfg.brandEn}</span>
            {waBase && <a class="wa" href={waBase + encodeURIComponent(`السلام عليكم، عندي استفسار عن اشتراك ${cfg.brand}`)} target="_blank" rel="noopener" aria-label="واتساب">{raw(WA_SVG)}</a>}
          </div>
        </header>

        <section class="hero">
          <div class="wrap">
            <div class={`hv ${cfg.heroStyle === "poster" ? "poster" : ""}`}><img src={heroImage} alt={`اشتراك ${cfg.brand}`} width={340} height={340} fetchpriority="high" /></div>
            <div class="eye">{cfg.eyebrow}</div>
            <h1>{cfg.title[0]}<span>{cfg.title[1]}</span></h1>
            <p class="lead">{cfg.lead}</p>
            <div class="chips">{cfg.chips.map((c) => <span>{c}</span>)}</div>
            {rating.count > 0 && (
              <div class="rate"><span class="st">★★★★★</span><b>{rating.average.toFixed(1)}</b><span style="color:var(--mut)">من {rating.count}+ تقييم لعملاء يوكي</span></div>
            )}
            <div class="cta-row">
              <a class="btn gold" href="#plans" data-go-plans>{minPrice != null ? `اشترك الآن — يبدأ من ${sar(minPrice)} ريال` : "اشترك الآن"}</a>
            </div>
          </div>
        </section>

        <section>
          <div class="wrap">
            <div class="trust rvl">
              <div><i>{ic("⚡")}</i>تفعيل سريع</div>
              <div><i>{ic("🔒")}</i>دفع آمن ومشفّر</div>
              <div><i>{ic("💬")}</i>دعم عبر واتساب</div>
              <div><i>{ic("⭐")}</i>{rating.count ? `${rating.average.toFixed(1)} تقييم العملاء` : "عملاء راضين"}</div>
            </div>
          </div>
        </section>

        <section class="sec" id="plans">
          <div class="wrap pl-grid">
            <div class="rvl">
              <div class="eye" style="letter-spacing:.12em">اختر باقتك</div>
              <h2>ترفيه <em>يليق بوقتك.</em></h2>
              <p class="sub">الأسعار بالريال السعودي شاملة — اختر المدة اللي تناسبك.</p>
              <div class="cpn" data-code={COUPON.code}>
                <div class="cp-l">
                  <small><i class="cp-dot" />هديتك من يوكي — لفترة محدودة</small>
                  <b>خصم <span class="cp-pct">{COUPON.pct}%</span> على اشتراكك</b>
                  <span class="cp-h">انسخه — ويُطبَّق تلقائيًا عند الدفع</span>
                </div>
                <button class="cp-code" type="button" data-copy aria-label={`نسخ كود الخصم ${COUPON.code}`}>
                  <span class="cp-txt">{[...COUPON.code].map((ch, i) => <em style={`--k:${i}`}>{ch}</em>)}</span>
                  <i class="cp-act" data-label="نسخ">نسخ</i>
                </button>
              </div>
              <div class="plans" role="radiogroup" aria-label="الباقات">
                {sorted.map((p) => {
                  const m = months(p.name);
                  const off = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
                  const lb = label(p.name, cfg.brand);
                  return (
                    <label class="plan">
                      <input type="radio" name="plan" checked={p.id === best?.id} data-id={p.id} data-slug={p.slug} data-label={lb} data-price={sar(p.price)} data-choice={p.needsChoice ? "1" : "0"} />
                      {p.id === best?.id && <span class="tag">الأكثر طلبًا</span>}
                      <span class="rd" />
                      <span class="nm">
                        <b>{lb}</b>
                        <small>{/جهاز/.test(p.name) ? "12 شهر • جهازان" : m ? `${m} ${m > 10 ? "شهر" : "أشهر"} • جهاز واحد` : "جهاز واحد"}{m > 1 && ` • ${sar(Math.round((p.price / m) * 10) / 10)}/شهر`}</small>
                        {off > 0 && <span class="save">وفّر {off}%</span>}
                      </span>
                      <span class="pr"><b>{sar(p.price)}</b><span>SAR</span>{p.compareAtPrice && p.compareAtPrice > p.price ? <s>{sar(p.compareAtPrice)} SAR</s> : null}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div class="buy rvl">
              <button class="btn gold" type="button" data-buy-now>اشترِ الآن · <span data-sel-price>{best ? sar(best.price) : ""}</span> ريال</button>
              {waBase && <a class="btn wa" id="wa-order" data-base={waBase} href={waBase} target="_blank" rel="noopener">{raw(WA_SVG)}اطلب عبر واتساب</a>}
              {pays.length > 0 && <div class="pays">{pays.map((s) => <span>{raw(s)}</span>)}</div>}
              <p class="note">الدفع عبر مدى، فيزا، ماستركارد وApple Pay. بعد الدفع نتواصل معك لتفعيل اشتراكك.</p>
            </div>
          </div>
        </section>

        {reviews.length > 0 && (
          <section class="sec lite">
            <div class="wrap">
              <div class="rvl"><h2>آراء <em>عملاء يوكي</em></h2>{rating.count > 0 && <div class="rvsum"><i>★★★★★</i><b>{rating.average.toFixed(1)}</b>من 5 · {rating.count}+ تقييم موثّق</div>}</div>
              <div class="revs">
                {reviews.map((r) => (
                  <div class="rv">
                    <b><span>{r.author.trim().charAt(0)}</span>{r.author}</b>
                    <div class="st">{"★".repeat(Math.max(1, Math.min(5, Math.round(r.rating))))}</div>
                    <p>{r.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section class="sec">
          <div class="wrap">
            <div class="rvl"><h2>ليش <em>{cfg.brand}</em> من يوكي؟</h2><p class="sub">كل اللي تحتاجه للمشاهدة في اشتراك واحد.</p></div>
            <div class="feat">{cfg.features.map(([i, t, d]) => <div class="rvl"><i>{ic(i)}</i><b>{t}</b><p>{d}</p></div>)}</div>
          </div>
        </section>

        <section class="sec">
          <div class="wrap">
            <div class="rvl"><h2>ابدأ المشاهدة في <em>3 خطوات</em></h2></div>
            <div class="steps">
              <div class="rvl"><b>اختر باقتك</b><p>حدّد المدة وعدد الأجهزة اللي تناسبك.</p></div>
              <div class="rvl"><b>ادفع بأمان</b><p>مدى، Apple Pay أو البطاقات — خلال ثواني.</p></div>
              <div class="rvl"><b>نفعّل لك ونشرح التشغيل</b><p>يتواصل معك الدعم عبر واتساب ويكون معك خطوة بخطوة.</p></div>
            </div>
          </div>
        </section>

        <section class="sec">
          <div class="wrap">
            <div class="rvl"><h2>كل ما تحتاجه <em>قبل الاشتراك</em></h2></div>
            <div class="faq">{cfg.faq.map(([q, a], i) => <details open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
          </div>
        </section>

        <section>
          <div class="wrap">
            <div class="final rvl">
              <h2>جاهز تبدأ مع {cfg.brand}؟</h2>
              <p>اختر باقتك الحين وابدأ المشاهدة اليوم.</p>
              <div class="cta-row">
                <button class="btn gold" type="button" data-buy-now>اشترِ <span data-sel-name>{best ? label(best.name, cfg.brand) : ""}</span> — <span data-sel-price>{best ? sar(best.price) : ""}</span> ريال</button>
                <a class="btn ghost" href="#plans" data-go-plans>غيّر الباقة</a>
              </div>
            </div>
            {others.length > 0 && (
              <div class="more">{others.map((o) => <a href={`/l/${o.key}`}>{o.image && <img src={o.image} alt="" width={36} height={36} />}اشتراك {o.brand}</a>)}</div>
            )}
          </div>
        </section>

        <footer>
          <div class="wrap"><a href="/">{store.name}</a> × {cfg.brand} · اشتراكك يبدأ من هنا<br />© {new Date().getFullYear()} جميع الحقوق محفوظة</div>
        </footer>

        <div class="bar" aria-hidden="false">
          <div class="bi"><small data-sel-name>{best ? label(best.name, cfg.brand) : ""}</small><b><span data-sel-price>{best ? sar(best.price) : ""}</span> <small style="display:inline;font-size:10.5px">SAR</small></b></div>
          <button class="btn gold" type="button" data-buy-now>اشترِ الآن</button>
        </div>

        <script>{raw(JSON_SAFE(JS))}</script>
        {pixels && Object.keys(pixels).length > 0 && (
          <>
            <script>{raw(`window.YK_PX=${JSON.stringify(pixels)};window.YK_PAGE=${JSON.stringify(best ? { type: "product", id: best.id, value: best.price } : {})};`.replace(/</g, "\\u003c"))}</script>
            <script src={`/assets/px.js?v=${assetVer}`} defer />
          </>
        )}
      </body>
    </html>
  );
};

const DUST: [number, number, number, number, number][] = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => ((Math.sin((i + 1) * n) * 10000) % 1 + 1) % 1;
  return [Math.round(r(12.9) * 100), +(9 + r(78.2) * 10).toFixed(1), +(r(37.7) * 10).toFixed(1), Math.round(r(4.1) * 60 - 30), +(0.5 + r(9.3)).toFixed(2)];
});

const COUPON = { code: "MM11", pct: 10 };

const JSON_SAFE = (s: string) => s.replace(/<\/script/gi, "<\\/script");
