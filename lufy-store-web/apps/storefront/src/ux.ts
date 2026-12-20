/**
 * UX layer: motion, splash, navigation, cards, buttons, mini-cart, product page.
 * Colours/identity stay in the theme variables (--primary, --bg, --card, --fg); this file only adds behaviour & polish.
 * All motion is disabled for users who ask for reduced motion.
 */
export const UX_CSS = /* css */ `
:root{--ease:cubic-bezier(.2,.8,.2,1);--r:18px;--gold:linear-gradient(135deg,var(--primary),color-mix(in srgb,var(--primary) 62%,#fff8e1));--glow:0 10px 30px -10px color-mix(in srgb,var(--primary) 55%,transparent);--shadow:0 10px 30px -12px rgba(0,0,0,.6)}
::selection{background:var(--primary);color:#111}
:focus-visible{outline:2px solid var(--primary);outline-offset:2px;border-radius:8px}
@view-transition{navigation:auto}
::view-transition-old(root){animation:vtOut .18s var(--ease) both}
::view-transition-new(root){animation:vtIn .28s var(--ease) both}
@keyframes vtOut{to{opacity:0;transform:translateY(-6px)}}
@keyframes vtIn{from{opacity:0;transform:translateY(8px)}}

/* Splash (first visit per session) */
#splash{position:fixed;inset:0;z-index:100;background:var(--bg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;transition:opacity .45s var(--ease),visibility .45s}
#splash.done{opacity:0;visibility:hidden}
#splash .mark{width:96px;height:96px;border-radius:28px;display:flex;align-items:center;justify-content:center;position:relative;background:var(--card);box-shadow:var(--glow);animation:pop .7s var(--ease) both}
#splash .mark img{width:72px;height:72px;object-fit:contain;border-radius:18px}
#splash .mark b{font-size:40px;color:var(--primary)}
#splash .mark::after{content:"";position:absolute;inset:-3px;border-radius:30px;padding:2px;background:conic-gradient(from 0deg,transparent 0 60%,var(--primary) 80%,transparent);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:spin 1.1s linear infinite}
#splash .nm{font-weight:800;font-size:20px;letter-spacing:.5px;animation:fadeUp .6s .15s var(--ease) both}
#splash .bar{width:120px;height:3px;border-radius:3px;background:var(--line);overflow:hidden}
#splash .bar i{display:block;height:100%;width:40%;background:var(--gold);animation:load 1s var(--ease) infinite}
@keyframes pop{from{transform:scale(.6);opacity:0}}
@keyframes spin{to{transform:rotate(1turn)}}
@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}}
@keyframes load{from{transform:translateX(160%)}to{transform:translateX(-260%)}}

/* Top progress bar during navigation */
#nprog{position:fixed;top:0;inset-inline:0;height:3px;z-index:90;pointer-events:none}
#nprog i{display:block;height:100%;width:0;background:var(--gold);box-shadow:0 0 10px var(--primary);transition:width .4s var(--ease),opacity .3s}
#nprog.on i{width:75%;transition:width 6s cubic-bezier(.1,.6,.2,1)}

/* Header */
header.site{transition:transform .3s var(--ease),background .3s,box-shadow .3s}
header.site{will-change:transform}
header.site.scrolled{background:color-mix(in srgb,var(--bg) 97%,transparent);box-shadow:0 6px 20px -12px rgba(0,0,0,.7)}
header.site.hide{transform:translateY(-100%)}
.hicon{border-radius:12px;transition:background .2s,transform .15s}
.hicon:hover{background:color-mix(in srgb,var(--fg) 7%,transparent)}
.hicon:active{transform:scale(.92)}
.badge.bump{animation:bump .5s var(--ease)}
@keyframes bump{30%{transform:scale(1.45)}60%{transform:scale(.9)}}
.searchbar.open{animation:fadeUp .25s var(--ease)}
.suggest a{align-items:center}
.suggest img{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:0 0 auto;background:#000}
.suggest .s-name{flex:1}

/* Top bar (RMZ-style): logo at the start, menu · account · cart · search at the end */
header.site .bar{height:60px}
.hicons{gap:2px}
.hicon{width:42px;height:42px}
.hicon .badge{top:3px;inset-inline-end:2px}
@media(max-width:767px){.logo img{height:40px;width:40px}}

/* Mobile bottom navigation (app-like, optional) */
.bnav{display:none}
@media(max-width:767px){
  body:has(.bnav) .hicons a.hicon{display:none}
  .bnav{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;bottom:0;inset-inline:0;z-index:45;background:color-mix(in srgb,var(--bg) 97%,transparent);border-top:1px solid var(--line);padding:6px 4px calc(6px + env(safe-area-inset-bottom));transform:translateZ(0)}
  .bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;color:color-mix(in srgb,var(--fg) 65%,transparent);background:none;border:0;padding:4px 0;position:relative;font-family:inherit}
  .bnav svg{width:23px;height:23px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s var(--ease)}
  .bnav .on{color:var(--primary)}
  .bnav .on svg{transform:translateY(-2px)}
  .bnav .on::before{content:"";position:absolute;top:-7px;width:22px;height:3px;border-radius:3px;background:var(--primary)}
  .bnav .badge{top:-2px;inset-inline-end:calc(50% - 22px)}
  body:has(.bnav) main.container{padding-bottom:96px}
  body:has(.bnav) footer.site{padding-bottom:84px}
  body:has(.bnav) .wa-float{bottom:calc(78px + env(safe-area-inset-bottom))!important}
}

/* Buttons */
.btn{position:relative;overflow:hidden;transition:transform .15s var(--ease),box-shadow .25s,filter .2s;background:var(--gold);box-shadow:var(--glow)}
.btn::after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(120%);transition:transform .7s var(--ease)}
.btn:hover{filter:brightness(1.05)}
.btn:active{transform:scale(.97)}
.btn.ghost{background:transparent;box-shadow:none}
.btn.ghost:hover{background:color-mix(in srgb,var(--primary) 12%,transparent)}
.btn.wa{background:#25D366;box-shadow:0 10px 30px -12px #25D366}
.btn.loading{pointer-events:none;color:transparent!important}
.btn.loading::before,.addbtn.loading::before{content:"";position:absolute;width:20px;height:20px;border-radius:50%;border:2px solid currentColor;border-top-color:transparent;animation:spin .7s linear infinite;color:#111}

/* Product cards */
.card{position:relative;border-radius:var(--r);transition:transform .35s var(--ease),border-color .3s,box-shadow .35s;-webkit-tap-highlight-color:transparent}
.card:active{transform:scale(.985)}
a,button{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
@media (hover:hover){.card:hover{transform:translateY(-4px);border-color:color-mix(in srgb,var(--primary) 55%,transparent);box-shadow:var(--glow)}.card:hover .img img{transform:scale(1.06)}.card:hover .name{color:var(--primary)}.addbtn:hover{background:var(--primary);color:#111}.addbtn:hover svg{stroke:#111}.circle:hover .ring{transform:translateY(-3px) scale(1.04);box-shadow:var(--glow)}.btn:hover::after{transform:translateX(-120%)}}
.card .img{position:relative;background:linear-gradient(110deg,#0d0d10 30%,#1d1d22 50%,#0d0d10 70%);background-size:200% 100%;animation:shimmer 1.4s linear infinite}
.card .img.ready{animation:none;background:#000}
.card .img img{transition:transform .6s var(--ease),opacity .4s;opacity:0}
.card .img.ready img{opacity:1}
@keyframes shimmer{to{background-position:-200% 0}}
.flag{position:absolute;top:10px;inset-inline-start:10px;z-index:2;font-size:12px;font-weight:800;padding:3px 9px;border-radius:999px;background:#e11d48;color:#fff;box-shadow:0 4px 14px -4px #e11d48}
.flag.fast{inset-inline-start:auto;inset-inline-end:10px;background:rgba(0,0,0,.72);color:var(--primary);box-shadow:none;border:1px solid color-mix(in srgb,var(--primary) 40%,transparent)}
.card .name{transition:color .2s}
.price b{font-size:16px}
.addbtn{position:relative;overflow:hidden;transition:background .25s,color .25s,transform .15s var(--ease)}
.addbtn:active{transform:scale(.96)}
.addbtn.loading{color:transparent}
.addbtn.loading svg{opacity:0}
.addbtn.added{background:var(--primary);color:#111;animation:pulseGold .6s var(--ease)}
.addbtn.added svg{stroke:#111}
@keyframes pulseGold{40%{box-shadow:0 0 0 6px color-mix(in srgb,var(--primary) 30%,transparent)}}

/* Sections & rails */
.section{position:relative}
.sec-head{display:flex;align-items:center;justify-content:center;gap:12px;margin-bottom:16px;position:relative}
.sec-head h2{margin:0}
.sec-head .all{position:absolute;inset-inline-start:0;font-size:13px;color:var(--primary);font-weight:600}
.sec-head .arrows{position:absolute;inset-inline-end:0;display:none;gap:6px}
@media(min-width:768px){.sec-head .arrows{display:flex}.sec-head .all{inset-inline-start:auto;inset-inline-end:96px}}
.arrow{width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:var(--card);display:flex;align-items:center;justify-content:center;cursor:pointer;transition:background .2s,transform .15s}
.arrow:hover{background:var(--primary);color:#111}
.arrow:active{transform:scale(.9)}
.rail,.circles,.slides{scroll-snap-type:x proximity;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;scroll-padding-inline:2px}
.slides{scroll-snap-type:x mandatory}
.section,.testimonials{content-visibility:auto;contain-intrinsic-size:auto 560px}
.circle .ring{transition:transform .3s var(--ease),box-shadow .3s;background:conic-gradient(from 180deg,var(--primary),color-mix(in srgb,var(--primary) 40%,#000),var(--primary));border:0;padding:3px}
.circle .ring>*{border:3px solid var(--bg)}
.circle:active .ring{transform:scale(.95)}

.circles{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(78px,1fr);justify-content:space-between;gap:10px}
.circle{width:auto}
.circle .ring{width:min(86px,100%);height:auto;aspect-ratio:1/1;padding:2px;background:var(--primary)}
.circle .ring>*{border:2px solid var(--bg)}
.circle{font-size:11.5px;line-height:1.45;font-weight:700}
.card .img img{color:transparent;font-size:0}
@media(max-width:767px){.sec-head .all{display:none}}

/* Reveal on scroll */
.rv{opacity:0;transform:translateY(12px);transition:opacity .45s var(--ease),transform .45s var(--ease);transition-delay:calc(var(--i,0) * 40ms)}
.rv.in{opacity:1;transform:none}
.section.rv,.testimonials.rv{transform:none}
.section.rv .rv-group>*{opacity:0;transform:translateY(10px);transition:opacity .45s var(--ease),transform .45s var(--ease);transition-delay:calc(var(--i,0) * 50ms)}
.section.rv.in .rv-group>*{opacity:1;transform:none}

.testimonials .rv-rail{scroll-snap-type:x mandatory}

/* Toast */
.toast{top:calc(14px + env(safe-area-inset-top));bottom:auto!important;transform:translate(-50%,-20px)!important;transition:opacity .25s,transform .35s var(--ease)!important;display:flex;align-items:center;gap:8px;border-radius:999px;padding:10px 18px!important;box-shadow:var(--shadow);z-index:120!important}
.toast.on{transform:translate(-50%,0)!important}

/* Fly-to-cart */
.fly{position:fixed;z-index:110;border-radius:14px;object-fit:cover;pointer-events:none;box-shadow:var(--glow);transition:transform .75s cubic-bezier(.5,-.3,.4,1),opacity .75s,border-radius .75s}

/* Mini cart (side sheet) */
.sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:80;opacity:0;visibility:hidden;transition:opacity .3s,visibility .3s}
.sheet{position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(400px,92vw);z-index:81;background:var(--card);display:flex;flex-direction:column;transform:translateX(105%);transition:transform .4s var(--ease);box-shadow:-20px 0 40px -20px #000}
.sheet.open{transform:none}.sheet-bg.open{opacity:1;visibility:visible}
.sheet header{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid var(--line);font-weight:800}
.sheet .x{background:none;border:0;font-size:22px;cursor:pointer;width:36px;height:36px;border-radius:10px}
.sheet .x:hover{background:var(--line)}
.sheet .body{flex:1;overflow-y:auto;padding:14px 18px}
.sheet .ok{display:flex;align-items:center;gap:8px;color:#4ade80;font-weight:700;margin-bottom:10px;animation:fadeUp .4s var(--ease)}
.sheet .line{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--line);animation:fadeUp .35s var(--ease) both}
.sheet .line img,.sheet .line .ph{width:56px;height:56px;border-radius:12px;object-fit:cover;background:#000;flex:0 0 auto}
.sheet .line .n{font-size:13px;font-weight:700;line-height:1.5}
.sheet footer{padding:14px 18px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--line);display:grid;gap:8px}
.sheet .tot{display:flex;justify-content:space-between;font-weight:800;font-size:17px}
.skel{border-radius:12px;background:linear-gradient(110deg,var(--card) 30%,color-mix(in srgb,var(--fg) 8%,var(--card)) 50%,var(--card) 70%);background-size:200% 100%;animation:shimmer 1.3s linear infinite}

/* Product page */
.gallery{position:relative;min-width:0}
.product>*{min-width:0}
@media(min-width:821px){.gallery{position:sticky;top:80px;align-self:start}}
.slides{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:20px;scrollbar-width:none;border:1px solid var(--line);background:#000}
.slides::-webkit-scrollbar{display:none}
.slides img{flex:0 0 100%;width:100%;min-width:0;height:auto;aspect-ratio:1/1;object-fit:contain;background:#000;scroll-snap-align:center;cursor:zoom-in}
.slides .ph{flex:0 0 100%;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:80px;color:var(--primary)}
.dots{display:flex;gap:6px;justify-content:center;margin-top:10px}
.dots i{width:7px;height:7px;border-radius:7px;background:var(--line);transition:width .3s var(--ease),background .3s}
.dots i.on{width:20px;background:var(--primary)}
.g-share{position:absolute;top:12px;inset-inline-end:12px;width:40px;height:40px;border-radius:12px;border:0;background:rgba(0,0,0,.6);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2}
.g-share svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8}
.g-off{position:absolute;top:12px;inset-inline-start:12px;z-index:2}
.lightbox{position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.94);display:flex;align-items:center;opacity:0;visibility:hidden;transition:opacity .3s}
.lightbox.open{opacity:1;visibility:visible}
.lightbox .slides{border:0;border-radius:0;width:100%;background:none}
.lightbox .slides img{object-fit:contain;height:auto;max-height:90vh;aspect-ratio:auto;background:none;cursor:default}
.lightbox .x{position:absolute;top:calc(14px + env(safe-area-inset-top));inset-inline-end:14px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:22px;cursor:pointer;z-index:2}
.info h1{line-height:1.4}
.rate-link{display:inline-flex;align-items:center;gap:6px;font-size:14px;opacity:.85}
.price-box{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;margin:10px 0 4px}
.price-box .now{font-size:30px;font-weight:800;color:var(--primary)}
.price-box s{opacity:.5}
.save{font-size:13px;font-weight:700;color:#4ade80;background:color-mix(in srgb,#4ade80 12%,transparent);padding:3px 10px;border-radius:999px}
.trust{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin:14px 0}
.trust div{display:flex;align-items:center;gap:8px;font-size:13px;background:color-mix(in srgb,var(--fg) 4%,transparent);border:1px solid var(--line);border-radius:12px;padding:9px 10px}
.trust b{color:var(--primary);font-size:16px}
.opts{border:0;padding:0}
.opts legend{margin-bottom:8px;padding:0}
.opt-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.opt{position:relative;flex-direction:column;align-items:flex-start!important;gap:2px!important;border:1.5px solid var(--line)!important;border-radius:14px;padding:12px 12px 10px!important;transition:border-color .2s,background .2s,transform .15s var(--ease)}
.opt:active{transform:scale(.98)}
.opt input{position:absolute;opacity:0;pointer-events:none}
.opt span{font-size:14px;font-weight:600}
.opt b{font-size:15px}
.opt:has(input:checked){border-color:var(--primary)!important;background:color-mix(in srgb,var(--primary) 10%,transparent);box-shadow:var(--glow)}
.opt:has(input:checked)::after{content:"✓";position:absolute;top:8px;inset-inline-end:10px;width:20px;height:20px;border-radius:50%;background:var(--primary);color:#111;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;animation:pop .3s var(--ease)}
.buy-row{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center}
.qty{border-radius:12px;background:var(--card)}
.qty button{transition:background .15s}
.qty button:hover{background:var(--line)}
.desc-wrap{position:relative;margin-top:18px;border-top:1px solid var(--line);padding-top:16px}
.desc-wrap h3{margin:0 0 8px;font-size:16px}
.desc-wrap .desc{border:0;margin:0;padding:0;max-height:220px;overflow:hidden;transition:max-height .5s var(--ease)}
.desc-wrap.open .desc{max-height:4000px}
.desc-wrap .fade{position:absolute;bottom:34px;inset-inline:0;height:70px;background:linear-gradient(transparent,var(--bg));pointer-events:none;transition:opacity .3s}
.desc-wrap.open .fade{opacity:0}
.more{background:none;border:0;color:var(--primary);font-weight:700;cursor:pointer;padding:8px 0;font-family:inherit}
.buybar{position:fixed;inset-inline:0;bottom:0;z-index:46;display:flex;align-items:center;gap:10px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid var(--line);transform:translateY(110%);transition:transform .35s var(--ease)}
.buybar.show{transform:none}
.buybar .p{display:flex;flex-direction:column;line-height:1.2}
.buybar .p b{color:var(--primary);font-size:18px}
.buybar .btn{flex:1;height:46px}
@media(min-width:768px){.buybar{display:none}}
@media(max-width:767px){body.has-buybar .bnav{display:none}}

/* Cart page */
.steps{display:flex;justify-content:center;gap:8px;margin:6px 0 18px;font-size:13px}
.steps span{display:flex;align-items:center;gap:6px;opacity:.5}
.steps span.on{opacity:1;color:var(--primary);font-weight:700}
.steps i{width:22px;height:22px;border-radius:50%;border:1.5px solid currentColor;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:11px}
.cart-line{transition:transform .3s var(--ease),opacity .3s;animation:fadeUp .35s var(--ease) both}
.cart-line .rm{background:none;border:0;color:#f87171;cursor:pointer;font-size:12px;padding:4px 0;font-family:inherit}
.cart-wrap{display:grid;gap:16px;max-width:1000px;margin:0 auto}
@media(min-width:900px){.cart-wrap{grid-template-columns:1.4fr 1fr;align-items:start}.cart-wrap .summary{position:sticky;top:90px;margin-top:0}}
.empty-cart{text-align:center;padding:50px 0}
.empty-cart .ic{width:88px;height:88px;margin:0 auto 14px;border-radius:28px;background:var(--card);display:flex;align-items:center;justify-content:center;animation:pop .6s var(--ease)}
.empty-cart .ic svg{width:44px;height:44px;stroke:var(--primary);fill:none;stroke-width:1.6}

.cart-wrap>*{min-width:0}
.cart-line .grow{min-width:0;overflow-wrap:anywhere}
.cart-line .hint{overflow-wrap:anywhere}
textarea.field{width:100%;border-radius:12px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:inherit;resize:vertical}
textarea.field:focus,input.field:focus{outline:2px solid var(--primary);border-color:transparent}

/* Back to top */
.totop{position:fixed;bottom:22px;inset-inline-start:18px;width:44px;height:44px;border-radius:14px;border:1px solid var(--line);background:var(--card);z-index:30;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transform:translateY(20px);transition:opacity .3s,transform .3s var(--ease)}
.totop.on{opacity:1;transform:none}
@media(max-width:767px){.totop{display:none}}

@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}.rv{opacity:1;transform:none}#splash{display:none}}
`;

export const UX_JS = /* js */ `
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=v=>Number(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' <i class="sar">\\ue900</i>';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// Splash: once per session
const sp=$('#splash');
if(sp){if(reduce||sessionStorage.getItem('yk_splash')||document.prerendering){sp.remove()}else{sessionStorage.setItem('yk_splash','1');let gone=false;const hide=()=>{if(gone)return;gone=true;sp.classList.add('done');setTimeout(()=>sp.remove(),460)};setTimeout(hide,750)}}

// Navigation progress bar (internal links)
const np=$('#nprog');
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||a.target==='_blank'||e.metaKey||e.ctrlKey)return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname.startsWith('/api/')||(u.pathname===location.pathname&&u.hash))return;np&&np.classList.add('on')});
addEventListener('pageshow',()=>np&&np.classList.remove('on'));

// Header: shadow on scroll, hide when scrolling down (mobile)
const hd=$('header.site');let ly=scrollY;
let ticking=false;const tt0=$('.totop'),mob=matchMedia('(max-width:767px)');
addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{const y=scrollY;hd.classList.toggle('scrolled',y>8);if(mob.matches){if(Math.abs(y-ly)>6){hd.classList.toggle('hide',y>140&&y>ly&&!$('.searchbar.open'));ly=y}}else hd.classList.remove('hide');tt0&&tt0.classList.toggle('on',y>900);ticking=false})},{passive:true});
const tt=$('.totop');tt&&tt.addEventListener('click',()=>scrollTo({top:0,behavior:reduce?'auto':'smooth'}));

// Bottom nav: active item + search shortcut
const p=location.pathname;$$('.bnav [data-path]').forEach(a=>{const k=a.dataset.path;if(k==='/'?p==='/':p.startsWith(k))a.classList.add('on')});
const bs=$('#bnav-search');bs&&bs.addEventListener('click',()=>{const sb=$('.searchbar');hd.classList.remove('hide');sb.classList.add('open');$('#q').focus();scrollTo({top:0,behavior:'smooth'})});

// Images: shimmer until loaded
$$('.card .img img').forEach(im=>{const done=()=>im.closest('.img').classList.add('ready');im.complete&&im.naturalWidth?done():(im.addEventListener('load',done),im.addEventListener('error',done))});
$$('.card .img').forEach(d=>{if(!d.querySelector('img'))d.classList.add('ready')});

// Reveal on scroll (staggered)
if(!reduce&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -40px 0px'});
$$('.grid,.rv-grid').forEach(g=>[...g.children].forEach((c,i)=>{c.style.setProperty('--i',i%4);c.classList.add('rv');io.observe(c)}));$$('.section .rail').forEach(r=>{[...r.children].slice(0,6).forEach((c,i)=>c.style.setProperty('--i',i));r.classList.add('rv-group')});$$('.section,.testimonials').forEach(x=>{x.classList.add('rv');io.observe(x)})}
// Instant navigation where Speculation Rules are unsupported (Safari/Firefox): prefetch on touch/hover
if(!(HTMLScriptElement.supports&&HTMLScriptElement.supports('speculationrules'))){const seen=new Set();const pf=e=>{const a=e.target.closest&&e.target.closest('a[href^="/"]');if(!a||seen.has(a.href)||/^\\/(api|account|cart|login|r|checkout)/.test(a.pathname))return;seen.add(a.href);const l=document.createElement('link');l.rel='prefetch';l.href=a.href;document.head.appendChild(l)};addEventListener('touchstart',pf,{passive:true});addEventListener('mouseover',pf,{passive:true})}

// Rail arrows
$$('.section').forEach(s=>{const r=s.querySelector('.rail');s.querySelectorAll('.arrow').forEach(b=>b.addEventListener('click',()=>r&&r.scrollBy({left:(b.dataset.dir==='next'?-1:1)*r.clientWidth*.8,behavior:'smooth'})))});

// Search suggestions with thumbnails (replaces the basic list)
const si=$('#q'),sg=$('#suggest');let st;
if(si&&sg){si.addEventListener('input',e=>{e.stopImmediatePropagation();clearTimeout(st);const v=si.value.trim();if(v.length<2){sg.style.display='none';return}sg.innerHTML='<div class="skel" style="height:56px;margin:8px"></div>'.repeat(3);sg.style.display='block';
st=setTimeout(async()=>{try{const r=await (await fetch('/api/v1/store/products?perPage=6&q='+encodeURIComponent(v))).json();sg.innerHTML=r.items.map(p=>'<a href="/p/'+encodeURIComponent(p.slug)+'">'+(p.image?'<img src="'+esc(p.image)+'" alt="">':'')+'<span class="s-name">'+esc(p.name)+'</span><b style="color:var(--primary)">'+fmt(p.price)+'</b></a>').join('')||'<a>لا توجد نتائج لـ «'+esc(v)+'»</a>'}catch{}},200)},true)}

// Testimonials auto-play: one card every 3s, loops, pauses on touch/hover, runs only while visible
$$('.rv-rail').forEach(r=>{if(reduce||r.children.length<2)return;let paused=false,visible=false,resumeT;
const step=()=>{const c=r.children[0];return c?c.getBoundingClientRect().width+12:r.clientWidth};
const atEnd=()=>Math.abs(r.scrollLeft)+r.clientWidth>=r.scrollWidth-8;
setInterval(()=>{if(paused||!visible||document.hidden)return;if(atEnd())r.scrollTo({left:0,behavior:'smooth'});else r.scrollBy({left:-step(),behavior:'smooth'})},3000);
const pause=()=>{paused=true;clearTimeout(resumeT)};const resume=()=>{clearTimeout(resumeT);resumeT=setTimeout(()=>{paused=false},4000)};
['pointerdown','touchstart','mouseenter','focusin'].forEach(e=>r.addEventListener(e,pause,{passive:true}));
['pointerup','touchend','mouseleave','focusout'].forEach(e=>r.addEventListener(e,resume,{passive:true}));
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{visible=e.isIntersecting},{threshold:.3}).observe(r);else visible=true});

// Fly-to-cart + mini cart, triggered by the core add-to-cart handler
const sheet=$('.sheet'),sbg=$('.sheet-bg');
const openSheet=()=>{sheet.classList.add('open');sbg.classList.add('open');document.body.style.overflow='hidden'};
const closeSheet=()=>{sheet.classList.remove('open');sbg.classList.remove('open');document.body.style.overflow=''};
sbg&&sbg.addEventListener('click',closeSheet);$$('.sheet .x,[data-close-sheet]').forEach(b=>b.addEventListener('click',closeSheet));
addEventListener('keydown',e=>{if(e.key==='Escape'){closeSheet();closeLb()}});
const cartIcon=()=>{const b=$('.bnav [data-path="/cart"]');return b&&getComputedStyle(b.parentElement).display!=='none'?b:$('.hicon[href="/cart"]')};
const fly=src=>{if(reduce||!src)return;const r=src.getBoundingClientRect();const t=cartIcon();if(!t)return;const tr=t.getBoundingClientRect();const im=document.createElement('img');im.src=src.currentSrc||src.src;im.className='fly';Object.assign(im.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.appendChild(im);
requestAnimationFrame(()=>{const s=Math.max(.08,28/r.width);im.style.transform='translate('+(tr.left+tr.width/2-r.left-r.width/2)+'px,'+(tr.top+tr.height/2-r.top-r.height/2)+'px) scale('+s+')';im.style.opacity='.4';im.style.borderRadius='50%'});setTimeout(()=>{im.remove();$$('.cart-count').forEach(b=>{b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')})},760)};
const renderSheet=async()=>{const body=$('.sheet .body');const items=JSON.parse(localStorage.getItem('yk_cart')||'[]');if(!items.length){body.innerHTML='<p class="hint">السلة فارغة</p>';return}
body.innerHTML='<div class="ok">✓ تمت الإضافة إلى السلة</div>'+'<div class="skel" style="height:64px;margin:8px 0"></div>'.repeat(Math.min(items.length,3));
try{const q=await (await fetch('/api/v1/store/cart/quote',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items,couponCode:localStorage.getItem('yk_coupon')||null}),credentials:'same-origin'})).json();
body.innerHTML='<div class="ok">✓ تمت الإضافة إلى السلة</div>'+q.lines.map((l,i)=>'<div class="line" style="animation-delay:'+(i*50)+'ms">'+(l.image?'<img src="'+esc(l.image)+'" alt="">':'<div class="ph"></div>')+'<div style="flex:1"><div class="n">'+esc(l.name)+'</div>'+(l.optionLabel?'<div class="hint">'+esc(l.optionLabel)+'</div>':'')+'<div class="hint">'+l.qty+' × '+fmt(l.unitPrice)+'</div></div></div>').join('');
$('.sheet .tot span:last-child').innerHTML=fmt(q.total)}catch{}};
addEventListener('yk:added',e=>{const {btn}=e.detail;if(navigator.vibrate)navigator.vibrate(12);
const src=btn.closest('.card')?.querySelector('.img img')||$('.slides img')||null;fly(src);
if(btn.classList.contains('addbtn')){btn.classList.add('added');const h=btn.innerHTML;btn.innerHTML='✓ أُضيفت';setTimeout(()=>{btn.classList.remove('added');btn.innerHTML=h},1500)}
if(sheet&&!e.detail.buy)setTimeout(()=>{renderSheet();openSheet()},reduce?0:520)});

// Product gallery: dots, lightbox, share
const sl=$('.gallery .slides');
if(sl){const dots=$$('.gallery .dots i');sl.addEventListener('scroll',()=>{const i=Math.round(Math.abs(sl.scrollLeft)/sl.clientWidth);dots.forEach((d,k)=>d.classList.toggle('on',k===i))},{passive:true});
$$('.gallery .thumbs img').forEach((t,i)=>t.addEventListener('click',e=>{e.stopImmediatePropagation();sl.scrollTo({left:-i*sl.clientWidth,behavior:'smooth'});$$('.gallery .thumbs img').forEach(x=>x.classList.toggle('on',x===t))},true));
const lb=$('.lightbox');$$('img',sl).forEach((im,i)=>im.addEventListener('click',()=>{if(!lb)return;lb.classList.add('open');const ls=$('.slides',lb);requestAnimationFrame(()=>ls.scrollTo({left:-i*ls.clientWidth}))}))}
function closeLb(){const lb=$('.lightbox');lb&&lb.classList.remove('open')}
$('.lightbox .x')&&$('.lightbox .x').addEventListener('click',closeLb);
const sh=$('.g-share');sh&&sh.addEventListener('click',async()=>{const d={title:document.title,url:location.href};try{if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(location.href);window.dispatchEvent(new CustomEvent('yk:toast',{detail:'تم نسخ رابط المنتج'}))}}catch{}});

// Description: read more
$$('.desc-wrap').forEach(w=>{const d=$('.desc',w),b=$('.more',w);if(d.scrollHeight<=230){b.remove();$('.fade',w).remove();return}b.addEventListener('click',()=>{w.classList.toggle('open');b.textContent=w.classList.contains('open')?'عرض أقل':'اقرأ المزيد'})});

// Sticky mobile buy bar while the main buy box is off-screen
const bb=$('.buybar'),box=$('#buybox');
if(bb&&box&&'IntersectionObserver' in window){new IntersectionObserver(([e])=>{const show=!e.isIntersecting&&e.boundingClientRect.top<0;bb.classList.toggle('show',show);document.body.classList.toggle('has-buybar',show)}).observe(box);
$('.buybar .btn').addEventListener('click',()=>{const main=$('#buybox [data-add][data-main]');const need=$$('#buybox [data-field]').some(f=>f.required&&!f.value.trim());if(need){box.scrollIntoView({behavior:'smooth',block:'center'});return}main&&main.click()});
const pb=$('.buybar .p b');$$('#buybox input[name=opt]').forEach(r=>r.addEventListener('change',()=>{pb.innerHTML=fmt(r.dataset.price);const pn=$('.price-box .now');if(pn){pn.innerHTML=fmt(r.dataset.price);pn.animate&&pn.animate([{transform:'scale(1.08)'},{transform:'none'}],{duration:300})}}))}
})();
`;
