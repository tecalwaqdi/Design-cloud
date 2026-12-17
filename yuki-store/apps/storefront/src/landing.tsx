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

const sar = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const label = (name: string, brand: string) => {
  const s = name.replace(/اشتراك|hulk|tiger|tager|alqadi/gi, "").replace(new RegExp(brand, "g"), "").replace(/لمدة/g, "").replace(/[()\-–]/g, " ").replace(/\s+/g, " ").trim();
  if (/جهاز/.test(name)) return "سنة لجهازين";
  return (s.replace(/^لـ\s*/, "").replace(/^سن[هة]$/, "سنة كاملة").replace(/اشهر/g, "أشهر") || name);
};
const months = (name: string) => (/جهاز/.test(name) ? 12 : /سن/.test(name) ? 12 : Number((name.match(/(\d+)\s*(شه|اشه|أشه)/) || [])[1]) || 0);

const CSS = /* css */ `
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#07070a;--card:#111116;--line:rgba(255,255,255,.08);--fg:#f4f1ea;--mut:#a7a29a;--gold:#e9c46a;--gold2:#f6dd9b}
html{scroll-behavior:smooth;overflow-x:clip}
body{background:var(--bg);color:var(--fg);font-family:'Tajawal',system-ui,sans-serif;line-height:1.7;-webkit-font-smoothing:antialiased;overflow-x:clip}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
.wrap{max-width:1080px;margin:0 auto;padding:0 20px}
.glow{position:fixed;inset:-20% 0 auto;height:90vh;background:radial-gradient(60% 50% at 50% 0%,color-mix(in srgb,var(--ac) 22%,transparent),transparent 70%);pointer-events:none;z-index:0}
.top{position:sticky;top:0;z-index:30;backdrop-filter:blur(14px);background:rgba(7,7,10,.72);border-bottom:1px solid var(--line)}
.top .wrap{display:flex;align-items:center;gap:12px;height:64px}
.top .lg{width:40px;height:40px;border-radius:50%;border:1px solid rgba(233,196,106,.45);object-fit:cover}
.top b{font-size:15px;color:var(--gold2)}.top small{display:block;font-size:11px;color:var(--mut);margin-top:-4px}
.top .sp{flex:1}
.top .tb{font-size:11px;letter-spacing:.25em;color:var(--gold);font-weight:700}
.top .wa{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#1a7f43}
.top .wa svg{width:20px;height:20px;fill:#fff}
section{position:relative;z-index:1}
.hero{padding:56px 0 40px;text-align:center}
.hero .hv{position:relative;width:min(240px,62vw);margin:0 auto 30px}
.hero .hv::before{content:"";position:absolute;inset:-18%;border-radius:50%;background:conic-gradient(from 0deg,transparent,var(--ac),transparent 35%);filter:blur(28px);opacity:.55;animation:spin 9s linear infinite}
.hero .hv img{position:relative;border-radius:30%;box-shadow:0 30px 80px -20px color-mix(in srgb,var(--ac) 60%,transparent),0 0 0 1px rgba(255,255,255,.08);aspect-ratio:1;object-fit:cover;width:100%;height:auto}
.hero .hv.poster{width:min(520px,90vw)}.hero .hv.poster img{border-radius:28px;aspect-ratio:auto}
@keyframes spin{to{transform:rotate(360deg)}}
.eye{font-size:12px;letter-spacing:.3em;color:var(--gold);font-weight:700;margin-bottom:12px}
h1{font-size:clamp(38px,8vw,72px);line-height:1.12;font-weight:900;letter-spacing:-.01em}
h1 span{display:block;background:linear-gradient(180deg,var(--gold2),var(--gold) 60%,#b8862b);-webkit-background-clip:text;background-clip:text;color:transparent}
.lead{max-width:560px;margin:18px auto 0;color:#cfc9bf;font-size:17px}
.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:20px}
.chips span{padding:6px 14px;border:1px solid var(--line);border-radius:99px;font-size:13px;color:#ddd6ca;background:rgba(255,255,255,.03)}
.rate{display:inline-flex;align-items:center;gap:8px;margin-top:22px;padding:8px 16px;border-radius:99px;background:rgba(233,196,106,.08);border:1px solid rgba(233,196,106,.25);font-size:14px}
.rate .st{color:var(--gold);letter-spacing:2px}
.cta-row{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;margin-top:28px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:56px;padding:0 28px;border-radius:16px;font:inherit;font-weight:800;font-size:17px;border:0;cursor:pointer;transition:transform .15s,box-shadow .2s,filter .2s}
.btn:active{transform:scale(.98)}
.btn.gold{background:linear-gradient(180deg,var(--gold2),var(--gold) 55%,#c99a3a);color:#1b1408;box-shadow:0 12px 40px -12px rgba(233,196,106,.7)}
.btn.gold:hover{filter:brightness(1.06)}
.btn.wa{background:#15803d;color:#fff}.btn.wa svg{width:22px;height:22px;fill:#fff}
.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--fg)}
.trust{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:8px auto 0;max-width:860px}
.trust div{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px 10px;text-align:center;font-size:13px;color:#d9d2c6}
.trust i{display:block;font-style:normal;font-size:22px;margin-bottom:4px}
.sec{padding:64px 0 8px}
.sec h2{font-size:clamp(26px,4.4vw,38px);font-weight:900;line-height:1.25}
.sec h2 em{font-style:normal;color:var(--gold)}
.sec .sub{color:var(--mut);margin-top:6px}
.plans{display:grid;gap:12px;margin-top:24px;max-width:680px}
.plan{position:relative;display:flex;align-items:center;gap:14px;padding:20px;border-radius:20px;background:var(--card);border:1px solid var(--line);cursor:pointer;transition:border-color .2s,background .2s,transform .2s}
.plan:hover{border-color:rgba(233,196,106,.35)}
.plan input{position:absolute;opacity:0;pointer-events:none}
.plan .rd{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid #5d5850;display:grid;place-items:center}
.plan .rd::after{content:"";width:12px;height:12px;border-radius:50%;background:var(--gold);transform:scale(0);transition:transform .2s}
.plan:has(input:checked){border-color:var(--gold);background:linear-gradient(135deg,rgba(233,196,106,.12),rgba(233,196,106,.02));box-shadow:0 18px 50px -24px rgba(233,196,106,.6)}
.plan:has(input:checked) .rd{border-color:var(--gold)}.plan:has(input:checked) .rd::after{transform:scale(1)}
.plan .nm{flex:1;min-width:0}
.plan .nm b{display:block;font-size:19px;font-weight:800}
.plan .nm small{color:var(--mut);font-size:13px}
.plan .pr{text-align:left;direction:ltr}
.plan .pr b{font-size:30px;font-weight:900;font-family:system-ui,sans-serif;letter-spacing:-.02em}
.plan .pr span{font-size:13px;color:var(--mut);margin-left:4px}
.plan .pr s{display:block;font-size:13px;color:#7d776e}
.plan .tag{position:absolute;top:-11px;right:22px;padding:2px 12px;border-radius:99px;font-size:12px;font-weight:800;background:var(--gold);color:#1b1408}
.plan .save{display:inline-block;margin-top:4px;padding:1px 8px;border-radius:6px;background:rgba(61,220,132,.12);color:#5ee6a0;font-size:12px;font-weight:700}
.buy{max-width:680px;margin-top:18px;display:grid;gap:10px}
.buy .btn{width:100%}
.pays{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:6px;opacity:.85}
.pays span{display:inline-flex;height:26px;padding:0 6px;align-items:center;background:#fff;border-radius:6px}
.pays svg{height:16px;width:auto}
.note{font-size:12px;color:var(--mut);text-align:center}
.feat{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:26px}
.feat div{padding:22px;border-radius:20px;background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.015));border:1px solid var(--line)}
.feat i{font-style:normal;font-size:28px;display:grid;place-items:center;width:52px;height:52px;border-radius:14px;background:rgba(233,196,106,.1);margin-bottom:12px}
.feat b{display:block;font-size:17px;margin-bottom:4px}
.feat p{color:var(--mut);font-size:14px}
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:26px;counter-reset:s}
.steps div{position:relative;padding:24px 22px;border-radius:20px;background:var(--card);border:1px solid var(--line)}
.steps div::before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--gold);color:#1b1408;font-weight:900;font-size:18px;margin-bottom:12px}
.steps b{display:block;font-size:17px}.steps p{color:var(--mut);font-size:14px;margin-top:2px}
.revs{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:26px 20px 10px;margin:0 -20px;scrollbar-width:none}
.revs::-webkit-scrollbar{display:none}
.rv{flex:0 0 min(320px,82vw);scroll-snap-align:start;padding:22px;border-radius:20px;background:linear-gradient(160deg,#17150f,#0f0f13);border:1px solid rgba(233,196,106,.16)}
.rv .st{color:var(--gold);letter-spacing:3px}
.rv p{margin-top:10px;color:#ddd6ca;font-size:15px;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.rv b{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.rv b span{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:rgba(233,196,106,.14);color:var(--gold);font-weight:800}
.rv small{display:block;color:#5ee6a0;font-size:12px;margin-top:8px}
.faq{max-width:760px;margin-top:20px}
.faq details{border-bottom:1px solid var(--line);padding:18px 4px}
.faq summary{cursor:pointer;list-style:none;font-weight:800;font-size:16px;display:flex;justify-content:space-between;gap:16px}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"+";color:var(--gold);font-size:22px;line-height:1;transition:transform .2s}
.faq details[open] summary::after{transform:rotate(45deg)}
.faq p{color:var(--mut);margin-top:10px}
.final{margin:70px auto 0;max-width:860px;text-align:center;padding:44px 24px;border-radius:28px;background:radial-gradient(80% 120% at 50% 0%,color-mix(in srgb,var(--ac) 20%,transparent),transparent),var(--card);border:1px solid rgba(233,196,106,.2)}
.final h2{font-size:clamp(26px,4.6vw,40px);font-weight:900}
.final p{color:var(--mut);margin-top:6px}
.more{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:40px}
.more a{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:16px;background:var(--card);border:1px solid var(--line);font-weight:700;font-size:14px}
.more img{width:36px;height:36px;border-radius:10px;object-fit:cover}
footer{padding:40px 0 120px;text-align:center;color:#77716a;font-size:13px}
footer a{color:var(--gold)}
.bar{position:fixed;inset:auto 0 0;z-index:40;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(10,10,13,.92);backdrop-filter:blur(14px);border-top:1px solid var(--line);display:flex;align-items:center;gap:12px;transform:translateY(110%);transition:transform .3s}
.bar.on{transform:none}
.bar .bi{flex:1;min-width:0;line-height:1.3}
.bar .bi small{display:block;color:var(--mut);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bar .bi b{font-size:20px;font-family:system-ui,sans-serif}
.bar .btn{height:50px;padding:0 22px;font-size:16px}
.js .rvl{opacity:0;transform:translateY(24px);transition:opacity .7s,transform .7s}
.js .rvl.in{opacity:1;transform:none}
@media (min-width:900px){.bar{display:none}.pl-grid{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:start}.buy{position:sticky;top:90px}}
@media (max-width:760px){.trust{grid-template-columns:repeat(2,1fr)}.feat,.steps{grid-template-columns:1fr}.feat div{display:grid;grid-template-columns:52px 1fr;gap:0 14px;padding:18px}.feat i{grid-row:span 2;margin:0}.top .tb{display:none}.hero{padding-top:40px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.rvl{opacity:1;transform:none}}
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
localStorage.setItem('yk_cart',JSON.stringify(c));
try{window.dispatchEvent(new CustomEvent('yk:added',{detail:{productId:d.id,qty:1,buy:true}}))}catch(_){}
setTimeout(()=>location.href='/cart',250)};
$$('[data-buy-now]').forEach(b=>b.addEventListener('click',buy));
$$('[data-go-plans]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();$('#plans').scrollIntoView({behavior:'smooth',block:'start'})}));
const hero=$('.hero .cta-row'),buyBox=$('.buy');
if(bar&&'IntersectionObserver'in window){let a=true,b=false;const upd=()=>bar.classList.toggle('on',!a&&!b);
new IntersectionObserver(([e])=>{a=e.isIntersecting;upd()}).observe(hero);new IntersectionObserver(([e])=>{b=e.isIntersecting;upd()}).observe(buyBox)}
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'}):null;
$$('.rvl').forEach(el=>io?io.observe(el):el.classList.add('in'));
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
        <div class="glow" />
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
              <div><i>⚡</i>تفعيل سريع</div>
              <div><i>🔒</i>دفع آمن ومشفّر</div>
              <div><i>💬</i>دعم عبر واتساب</div>
              <div><i>⭐</i>{rating.count ? `${rating.average.toFixed(1)} تقييم العملاء` : "عملاء راضين"}</div>
            </div>
          </div>
        </section>

        <section class="sec" id="plans">
          <div class="wrap pl-grid">
            <div class="rvl">
              <div class="eye" style="letter-spacing:.1em">اختر باقتك</div>
              <h2>ترفيه <em>يليق بوقتك.</em></h2>
              <p class="sub">الأسعار بالريال السعودي شاملة — اختر المدة اللي تناسبك.</p>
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
              <div style="padding:20px;border-radius:20px;background:var(--card);border:1px solid var(--line)">
                <div style="color:var(--mut);font-size:13px">باقتك المختارة</div>
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-top:2px">
                  <b style="font-size:20px" data-sel-name>{best ? label(best.name, cfg.brand) : ""}</b>
                  <b style="font-size:26px;font-family:system-ui;direction:ltr"><span data-sel-price>{best ? sar(best.price) : ""}</span> <small style="font-size:13px;color:var(--mut)">SAR</small></b>
                </div>
              </div>
              <button class="btn gold" type="button" data-buy-now>اشترِ الآن وادفع بأمان</button>
              {waBase && <a class="btn wa" id="wa-order" data-base={waBase} href={waBase} target="_blank" rel="noopener">{raw(WA_SVG)}اطلب عبر واتساب</a>}
              {pays.length > 0 && <div class="pays">{pays.map((s) => <span>{raw(s)}</span>)}</div>}
              <p class="note">الدفع عبر مدى، فيزا، ماستركارد وApple Pay. بعد الدفع نتواصل معك لتفعيل اشتراكك.</p>
            </div>
          </div>
        </section>

        <section class="sec">
          <div class="wrap">
            <div class="rvl"><h2>ليش <em>{cfg.brand}</em> من يوكي؟</h2><p class="sub">كل اللي تحتاجه للمشاهدة في اشتراك واحد.</p></div>
            <div class="feat">{cfg.features.map(([i, t, d]) => <div class="rvl"><i>{i}</i><b>{t}</b><p>{d}</p></div>)}</div>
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

        {reviews.length > 0 && (
          <section class="sec">
            <div class="wrap">
              <div class="rvl"><h2>آراء <em>عملاء يوكي</em></h2>{rating.count > 0 && <p class="sub">{rating.average.toFixed(1)} من 5 — {rating.count}+ تقييم موثّق</p>}</div>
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
          <div class="bi"><small data-sel-name>{best ? label(best.name, cfg.brand) : ""}</small><b><span data-sel-price>{best ? sar(best.price) : ""}</span> <small style="display:inline;font-size:12px">SAR</small></b></div>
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

const JSON_SAFE = (s: string) => s.replace(/<\/script/gi, "<\\/script");
