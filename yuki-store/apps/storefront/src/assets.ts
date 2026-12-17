import { RIYAL_FONT_CSS } from "./riyal-font";

/** YUKI theme: dark charcoal + gold. Colours come from CSS variables set per-request from the admin theme settings. */
export const CSS = /* css */ `
${RIYAL_FONT_CSS}
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;font-family:var(--font),system-ui,sans-serif;background:var(--bg);color:var(--fg);line-height:1.6}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
button{font:inherit;color:inherit}
.container{max-width:1200px;margin:0 auto;padding:0 16px}
.sar{font-family:SaudiRiyal;font-weight:inherit;font-style:normal;margin-inline-start:4px}
.announce{background:var(--primary);color:#111;text-align:center;font-size:14px;font-weight:600;padding:8px 12px}

/* Header */
header.site{position:sticky;top:0;z-index:40;background:var(--bg);border-bottom:1px solid var(--line)}
header.site .bar{display:flex;align-items:center;gap:12px;height:64px}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px}
.logo img{height:44px;width:44px;object-fit:contain;border-radius:8px}
.hicons{display:flex;align-items:center;gap:6px;margin-inline-start:auto}
.hicon{position:relative;width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;border:0;background:none;cursor:pointer;color:var(--fg)}
.hicon svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.badge[hidden]{display:none}
main.container{padding-bottom:70px}
.badge{position:absolute;top:2px;inset-inline-end:0;min-width:18px;height:18px;border-radius:9px;background:var(--primary);color:#111;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;padding:0 4px}
.searchbar{display:none;padding:0 0 12px;position:relative}
.searchbar.open{display:block}
.searchbar input{width:100%;height:46px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);padding:0 16px;font:inherit}
.searchbar input:focus{outline:2px solid var(--primary);border-color:transparent}
.suggest{position:absolute;inset-inline:0;top:52px;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:none;box-shadow:0 12px 30px rgba(0,0,0,.45);z-index:5}
.suggest a{display:flex;justify-content:space-between;gap:12px;padding:10px 16px;font-size:14px;border-bottom:1px solid var(--line)}
.suggest a:hover{background:color-mix(in srgb,var(--primary) 14%,transparent)}
.drawer-bg{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:50;display:none}
.drawer{position:fixed;top:0;bottom:0;inset-inline-start:0;width:min(320px,85vw);background:var(--card);z-index:51;transform:translateX(100%);transition:transform .25s;padding:20px;overflow-y:auto}
[dir=rtl] .drawer{transform:translateX(100%)}
.drawer.open{transform:none}.drawer-bg.open{display:block}
.drawer a{display:block;padding:12px 4px;border-bottom:1px solid var(--line)}
.drawer h3{margin:18px 0 6px;font-size:14px;color:var(--primary)}

/* Category circles */
.circles{display:flex;gap:18px;overflow-x:auto;padding:18px 2px 22px;scrollbar-width:none;border-bottom:1px solid var(--line)}
.circles::-webkit-scrollbar{display:none}
.circle{flex:0 0 auto;width:88px;text-align:center;font-size:12px;font-weight:700;line-height:1.4}
.circle .ring{width:80px;height:80px;margin:0 auto 8px;border-radius:50%;padding:3px;border:2px solid var(--primary);background:var(--bg)}
.circle .ring>*{width:100%;height:100%;border-radius:50%;object-fit:cover;background:var(--card);display:flex;align-items:center;justify-content:center;font-size:26px;color:var(--primary)}

/* Sections & carousels */
.section{padding:22px 0 8px}
.section h2{text-align:center;font-size:21px;font-weight:800;margin:0 0 16px}
.section h2 a{color:inherit}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 12px)/2.15);gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;scrollbar-width:none}
.rail::-webkit-scrollbar{display:none}
.rail>*{scroll-snap-align:start}
@media(min-width:700px){.rail{grid-auto-columns:calc((100% - 36px)/4)}}
@media(min-width:1050px){.rail{grid-auto-columns:calc((100% - 48px)/5)}}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:700px){.grid{grid-template-columns:repeat(4,1fr)}}
@media(min-width:1050px){.grid{grid-template-columns:repeat(5,1fr)}}

/* Product card */
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.card .img{aspect-ratio:1/1;background:#000;display:flex;align-items:center;justify-content:center;font-size:40px;color:var(--primary);overflow:hidden}
.card .img img{width:100%;height:100%;object-fit:cover}
.card .body{padding:12px 12px 14px;display:flex;flex-direction:column;gap:6px;flex:1}
.card .name{font-weight:700;font-size:14px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:42px}
.price{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;font-weight:700}
.price b{color:var(--primary);font-size:15px;white-space:nowrap}
.price s{opacity:.5;font-size:12px;white-space:nowrap;font-weight:400}
.addbtn{background:transparent;cursor:pointer;font-family:inherit;width:100%;margin-top:8px;height:42px;border-radius:12px;border:1.5px solid var(--primary);color:var(--fg);display:flex;align-items:center;justify-content:center;gap:8px;font-size:14px;font-weight:600;transition:background .15s}
.addbtn:hover{background:color-mix(in srgb,var(--primary) 18%,transparent)}
.addbtn svg{width:18px;height:18px;stroke:var(--primary);fill:none;stroke-width:1.8}
.stars{color:var(--primary);font-size:13px;letter-spacing:1px}

/* Buttons & forms */
.btn svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.8}
.btn{height:48px;padding:0 24px;border-radius:12px;border:0;background:var(--primary);color:#111;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn.ghost{background:transparent;border:1.5px solid var(--primary);color:var(--fg)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn.wa{background:#25D366;color:#fff}
.btn.wa svg{fill:#fff;stroke:none;width:22px;height:22px}
.btn[aria-disabled=true]{opacity:.6;pointer-events:none}
select,input.field{height:46px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);padding:0 12px;font:inherit}
input.field{width:100%}
.panel{max-width:440px;margin:32px auto;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:24px}
.panel h1{margin-top:0;font-size:22px}
.stack{display:flex;flex-direction:column;gap:12px}
.err{color:#f87171;font-size:14px;min-height:20px}
.hint{font-size:13px;opacity:.7}
.empty{text-align:center;padding:60px 0;opacity:.75}
.notice{padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--primary) 16%,transparent);font-size:14px;margin:12px 0}
.tag{display:inline-block;font-size:12px;padding:3px 10px;border-radius:999px;background:color-mix(in srgb,var(--primary) 18%,transparent)}
.tag.off{background:#dc2626;color:#fff}
.crumbs{font-size:13px;opacity:.7;margin-top:16px}
.toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:16px 0}
h1.title{font-size:22px;text-align:center;margin:20px 0 4px}

/* Product page */
.product{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin:20px 0}
@media(max-width:820px){.product{grid-template-columns:1fr;gap:16px}}
.gallery .main{border-radius:18px;overflow:hidden;background:#000;border:1px solid var(--line);aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:80px;color:var(--primary)}
.gallery .main img{width:100%;height:100%;object-fit:cover}
.thumbs{display:flex;gap:8px;margin-top:10px;overflow-x:auto}
.thumbs img{width:68px;height:68px;object-fit:cover;border-radius:10px;border:2px solid transparent;cursor:pointer}
.thumbs img.on{border-color:var(--primary)}
.info h1{font-size:clamp(20px,3vw,28px);margin:0 0 8px}
.info .price b{font-size:26px}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.desc{white-space:pre-line;opacity:.9;border-top:1px solid var(--line);margin-top:20px;padding-top:20px}
.page-content{white-space:pre-line;max-width:820px;margin:0 auto 40px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:24px}

/* Reviews */
.testimonials{margin:34px 0 10px;background:#F3EFE6;color:#1d1d21;border-radius:22px;padding:22px 16px}
.t-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
.t-head h2{margin:0;font-size:22px;font-weight:800}.t-head a{font-size:14px;color:#6b6b6b}
.rv-rail{grid-auto-columns:calc(100% - 40px)}
@media(min-width:700px){.rv-rail{grid-auto-columns:calc((100% - 24px)/2.2)}}
.review{background:#fff;color:#1d1d21;border-radius:16px;padding:16px;box-shadow:0 2px 10px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:6px}
.rv-grid .review{background:var(--card);color:var(--fg);box-shadow:none;border:1px solid var(--line)}
.rv-grid{display:grid;grid-template-columns:1fr;gap:12px}
@media(min-width:700px){.rv-grid{grid-template-columns:repeat(2,1fr)}}
.rv-head{display:flex;align-items:center;gap:10px}
.avatar{width:40px;height:40px;border-radius:50%;background:var(--primary);color:#111;display:flex;align-items:center;justify-content:center;font-weight:800;flex:0 0 auto}
.quote{margin-inline-start:auto;font-size:34px;line-height:1;color:#1d1d21;opacity:.85}
.rv-grid .quote{color:var(--primary)}
.review p{margin:0;line-height:1.8}
.rv-reply{background:color-mix(in srgb,var(--primary) 14%,transparent);border-radius:10px;padding:8px 10px;font-size:14px}
.star-input{display:flex;gap:4px;direction:ltr;justify-content:flex-end}
.star-input button{background:none;border:0;font-size:28px;cursor:pointer;color:#555;padding:0}
.star-input button.on{color:var(--primary)}
.coupon-row{display:flex;gap:8px;margin:10px 0}
.coupon-row .field{flex:1}

/* Options */
.opts{border:1px solid var(--line);border-radius:14px;padding:8px 12px;margin:0}
.opts legend{padding:0 6px;font-weight:700;font-size:14px}
.opt{display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid var(--line);cursor:pointer}
.opt:last-child{border-bottom:0}
.opt span{flex:1}.opt b{color:var(--primary)}
.opt input{accent-color:var(--primary);width:18px;height:18px}

/* Cart & orders */
.toast{position:fixed;bottom:84px;left:50%;transform:translateX(-50%);background:var(--primary);color:#111;font-weight:700;padding:10px 18px;border-radius:12px;z-index:60;opacity:0;transition:opacity .2s;pointer-events:none}
.toast.on{opacity:1}
.cart-line{display:flex;gap:12px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px}
.cart-line img,.cart-line .ph{width:64px;height:64px;border-radius:10px;object-fit:cover;background:#000;flex:0 0 auto}
.cart-line .grow{flex:1;min-width:0}
.cart-line .nm{font-weight:700;font-size:14px}
.qty{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:10px;overflow:hidden}
.qty button{width:34px;height:34px;border:0;background:transparent;cursor:pointer;font-size:18px}
.qty span{min-width:28px;text-align:center}
.summary{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:14px}
.summary .row{display:flex;justify-content:space-between;padding:4px 0}
.summary .row.total{font-weight:800;font-size:18px;border-top:1px solid var(--line);margin-top:6px;padding-top:10px}
.problem{color:#f87171;font-size:13px}
.status{display:inline-block;padding:4px 12px;border-radius:999px;font-size:13px;font-weight:700;background:color-mix(in srgb,var(--primary) 20%,transparent)}
.status.delivered{background:#14532d;color:#bbf7d0}.status.pending_payment{background:#713f12;color:#fde68a}.status.cancelled,.status.expired{background:#3f3f46;color:#e4e4e7}
.code-box{display:flex;gap:8px;align-items:flex-start;background:#000;border:1px dashed var(--primary);border-radius:12px;padding:10px 12px;margin-top:8px;font-family:ui-monospace,monospace;white-space:pre-wrap;word-break:break-all;direction:ltr}
.code-box pre{margin:0;flex:1;white-space:pre-wrap}
.copy{border:1px solid var(--primary);background:transparent;border-radius:8px;padding:2px 10px;cursor:pointer;color:var(--primary);font-family:var(--font)}
.olist a{display:flex;justify-content:space-between;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin-bottom:8px}

/* Footer */
footer.site{margin-top:48px;border-top:1px solid var(--line);padding:32px 0 24px;font-size:14px}
.f-brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:18px;margin-bottom:10px}
.f-brand img{width:44px;height:44px;object-fit:contain;border-radius:8px}
.f-desc{opacity:.75;line-height:1.9;margin:0 0 14px}
.socials{display:flex;gap:14px;margin-bottom:26px}
.socials a{width:22px;height:22px;opacity:.8}.socials a:hover{opacity:1;color:var(--primary)}
.socials svg{width:22px;height:22px;fill:currentColor}
.fcols{display:grid;grid-template-columns:1fr;gap:22px}
@media(min-width:700px){.fcols{grid-template-columns:2fr 1fr 1fr}}
.fcols h4{margin:0 0 10px;font-size:16px}
.fcols a{display:block;opacity:.7;padding:4px 0}.fcols a:hover{opacity:1;color:var(--primary)}
.f-bottom{border-top:1px solid var(--line);margin-top:26px;padding-top:18px;text-align:center;font-size:13px;color:color-mix(in srgb,var(--fg) 60%,transparent)}
.pays{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:16px}
.pay{height:30px;min-width:52px;padding:0 8px;background:#fff;border-radius:6px;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;color:#111}
.wa-float{position:fixed;bottom:18px;inset-inline-end:18px;width:54px;height:54px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.4);z-index:30}
[dir=rtl] .wa-float{inset-inline-end:auto;left:18px}
.wa-float svg{width:30px;height:30px;fill:#fff}
.paypage{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:18px;align-items:start;max-width:960px;margin:0 auto 40px}
.paypage .panel{max-width:none;margin:0}
.pp-h{display:flex;align-items:center;gap:8px;font-size:22px;margin:0 0 6px}
.pp-h .ic{width:22px;height:22px;color:var(--primary)}
.pp-brands{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 14px}
.pp-brands span{font-size:12px;font-weight:700;padding:4px 10px;border-radius:8px;background:#fff;color:#1a1f71}
.pp-card{min-height:200px;margin-bottom:6px}
.pp-card iframe{width:100%;border:0}
.pp-pay{width:100%;height:54px;font-size:17px;margin-top:6px}
.pp-pay:disabled{opacity:.55;cursor:not-allowed}
.pp-pay.loading{opacity:.8;pointer-events:none}
.pp-or{display:flex;align-items:center;gap:10px;margin:14px 0;color:color-mix(in srgb,var(--fg) 55%,transparent);font-size:13px}
.pp-or:before,.pp-or:after{content:"";flex:1;height:1px;background:var(--line)}
.pp-alt{width:100%;height:50px;background:transparent;border:1px solid var(--line);color:var(--fg)}
.pp-alt-ap{display:none}.paypage.ap .pp-alt{background:#000;color:#fff;border-color:#000}.paypage.ap .pp-alt-ap{display:inline}.paypage.ap .pp-alt-other{display:none}
.paypage.nofields .pp-pay,.paypage.nofields .pp-or{display:none}
.paypage.nofields .pp-alt-ap,.paypage.nofields .pp-alt-other{display:inline}.paypage.nofields .pp-alt-ap:after{content:" / "}
.pp-note{display:flex;align-items:center;gap:6px;justify-content:center;margin-top:14px}
.pp-note .ic{width:16px;height:16px}
.pp-sum .row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px}
.pp-sum .row.total{border:0;font-size:17px;font-weight:800}
.ni3ds{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:12px}
.ni3ds[hidden]{display:none}
.ni3ds-box{background:#fff;color:#111;border-radius:16px;padding:12px;width:min(520px,100%);height:min(640px,92vh);display:flex;flex-direction:column}
#ni-3ds{flex:1;min-height:0}#ni-3ds iframe{width:100%;height:100%;border:0}
@media(max-width:820px){.paypage{grid-template-columns:1fr}.pp-sum{order:-1}}
`;

/** Client script: header search & drawer, live suggestions, gallery, OTP login, account. */
export const JS = /* js */ `
(()=>{
const $=(s,r=document)=>r.querySelector(s);
const api=async(p,b,m)=>{const r=await fetch('/api/v1/store'+p,{method:m||(b?'POST':'GET'),headers:b?{'content-type':'application/json'}:{},body:b?JSON.stringify(b):undefined,credentials:'same-origin'});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||'حدث خطأ');return j};
const fmt=v=>v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' <i class="sar">\\ue900</i>';
// search toggle + suggestions
const sb=$('.searchbar'),si=$('#q'),sg=$('#suggest');let t;
const st=$('#search-toggle');if(st&&sb)st.addEventListener('click',()=>{sb.classList.toggle('open');if(sb.classList.contains('open'))si.focus()});
if(si&&sg){document.addEventListener('click',e=>{if(!sg.contains(e.target)&&e.target!==si)sg.style.display='none'})}
// drawer
const dr=$('.drawer'),db=$('.drawer-bg');const tog=()=>{dr.classList.toggle('open');db.classList.toggle('open')};
const mt=$('#menu-toggle');if(mt&&dr){mt.addEventListener('click',tog);db.addEventListener('click',tog)}
// gallery
// OTP login
const lf=$('#login');
if(lf){let ch=null,cd=null;const err=$('#err'),s1=$('#step1'),s2=$('#step2'),btn=$('#send'),boxes=[...lf.querySelectorAll('.otp input')],code=$('#code');
const next=()=>new URLSearchParams(location.search).get('next')||'/account';
const timer=()=>{const rt=$('#resend-t'),rb=$('#resend'),vs=$('#viasms');let n=60;rb.hidden=true;if(vs)vs.hidden=true;clearInterval(cd);rt.textContent='يمكنك إعادة الإرسال بعد '+n+' ث';cd=setInterval(()=>{n--;if(n<=0){clearInterval(cd);rt.textContent='لم يصلك الرمز؟';rb.hidden=false;if(vs)vs.hidden=false}else rt.textContent='يمكنك إعادة الإرسال بعد '+n+' ث'},1000)};
const send=async(channel)=>{err.textContent='';const ph=$('#phone').value.trim();if(!ph){err.textContent='أدخل رقم جوالك';$('#phone').focus();return}btn.classList.add('loading');btn.disabled=true;try{const r=await api('/auth/otp/request',{phone:ph,channel});ch=r.challengeId;s1.hidden=true;s2.hidden=false;$('#sent-phone').textContent=ph;$('#sentvia').textContent=r.channel==='whatsapp'?'واتساب':r.channel==='sms'?'رسالة نصية':'وضع التجربة';if(r.devCode){$('#dev').hidden=false;$('#dev').textContent='وضع التجربة — الرمز: '+r.devCode}boxes.forEach(b=>b.value='');code.value='';boxes[0]&&boxes[0].focus();timer()}catch(e){err.textContent=e.message}finally{btn.classList.remove('loading');btn.disabled=false}};
btn.addEventListener('click',()=>send());$('#phone').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();send()}});
$('#resend')&&$('#resend').addEventListener('click',()=>send());$('#viasms')&&$('#viasms').addEventListener('click',()=>send('sms'));
$('#change-phone')&&$('#change-phone').addEventListener('click',()=>{clearInterval(cd);ch=null;s2.hidden=true;s1.hidden=false;err.textContent='';$('#phone').focus()});
const sync=()=>{code.value=boxes.map(b=>b.value).join('');boxes.forEach(b=>b.classList.toggle('on',!!b.value));if(code.value.length===6)lf.requestSubmit()};
const fill=(from,txt)=>{const d=(txt||'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\\D/g,'').split('');let i=from;for(const x of d){if(i>5)break;boxes[i++].value=x}(boxes[Math.min(i,5)]).focus();sync()};
boxes.forEach((b,i)=>{b.addEventListener('input',()=>{const v=b.value;b.value='';fill(i,v)});b.addEventListener('keydown',e=>{if(e.key==='Backspace'&&!b.value&&i>0){boxes[i-1].value='';boxes[i-1].focus();sync();e.preventDefault()}else if(e.key==='ArrowLeft'&&i<5)boxes[i+1].focus();else if(e.key==='ArrowRight'&&i>0)boxes[i-1].focus()});b.addEventListener('paste',e=>{e.preventDefault();fill(0,(e.clipboardData||window.clipboardData).getData('text'))});b.addEventListener('focus',()=>b.select())});
let busy=false;lf.addEventListener('submit',async e=>{e.preventDefault();if(!ch)return send();if(busy)return;if(code.value.length<4){err.textContent='أدخل رمز التحقق';boxes[0].focus();return}err.textContent='';busy=true;const vb=$('#verify');vb.classList.add('loading');try{const vr=await api('/auth/otp/verify',{challengeId:ch,code:code.value,name:$('#name').value.trim()||undefined});vb.classList.remove('loading');vb.textContent='✓ تم';location.href=(vr&&vr.customer&&vr.customer.name)?next():'/welcome?next='+encodeURIComponent(next())}catch(e){err.textContent=e.message;lf.querySelector('.otp').classList.remove('shake');void lf.offsetWidth;lf.querySelector('.otp').classList.add('shake');boxes.forEach(b=>b.value='');code.value='';boxes[0].focus();vb.classList.remove('loading')}finally{busy=false}})}
// WhatsApp inbound login: customer sends the code from their WhatsApp (free); we poll until it arrives
const wl=$('#walogin');
if(wl){const btn=$('#wa-btn'),wait=$('#wa-wait'),err=$('#wa-err');let ch=null,iv=null;
const next=()=>new URLSearchParams(location.search).get('next')||'/account';
const start=async()=>{try{const r=await api('/auth/wa/start',{});ch=r.challengeId;btn.href=r.link;btn.removeAttribute('aria-disabled')}catch(e){err.textContent=e.message}};
const poll=()=>{if(iv)return;iv=setInterval(async()=>{try{const r=await api('/auth/wa/status/'+ch);if(r.status==='ok'){clearInterval(iv);location.href='/welcome?next='+encodeURIComponent(next())}else if(r.status!=='pending'){clearInterval(iv);iv=null;wait.hidden=true;err.textContent='انتهت صلاحية الرمز، اضغط الزر مرة أخرى';await start()}}catch{}},2000)};
btn.addEventListener('click',e=>{if(!ch){e.preventDefault();return}wait.hidden=false;poll()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ch&&!wait.hidden)poll()});
start()}
// review form (delivered orders)
const rf=$('#review-form');
if(rf){const items=JSON.parse(rf.dataset.items);const box=$('#rv-fields');const ratings={};
api('/orders/'+rf.dataset.order+'/reviews').then(r=>{const done=new Set(r.reviewed);const todo=[...items.filter(i=>!done.has(i.id)),...(done.has('store')?[]:[{id:'store',name:'تجربتك مع المتجر'}])];
if(!todo.length){rf.innerHTML='<b>شكرًا لتقييمك 🌟</b>';return}
box.innerHTML=(r.needsName?'<input class="field" id="rv-name" required minlength="2" maxlength="80" autocomplete="name" placeholder="اسمك (يظهر مع تقييمك)" style="margin:8px 0">':'')+todo.map(i=>'<div style="margin:10px 0"><div>'+i.name.replace(/</g,'&lt;')+'</div><div class="star-input" data-id="'+i.id+'">'+[5,4,3,2,1].map(n=>'<button type="button" data-n="'+n+'">★</button>').join('')+'</div><textarea class="field" data-body="'+i.id+'" placeholder="اكتب رأيك (اختياري)" style="height:60px;padding:8px;margin-top:6px"></textarea></div>').join('');
box.querySelectorAll('.star-input').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ratings[g.dataset.id]=+b.dataset.n;g.querySelectorAll('button').forEach(x=>x.classList.toggle('on',+x.dataset.n<=+b.dataset.n))}))});
rf.addEventListener('submit',async e=>{e.preventDefault();const msg=$('#rv-msg');const body=id=>(box.querySelector('[data-body="'+id+'"]')||{}).value||'';
const its=Object.entries(ratings).filter(([id])=>id!=='store').map(([id,r])=>({productId:id,rating:r,body:body(id)}));const st=ratings.store?{rating:ratings.store,body:body('store')}:null;
if(!its.length&&!st){msg.textContent='اختر عدد النجوم';return}
const nmEl=$('#rv-name');const nm=nmEl?nmEl.value.trim():'';if(nmEl&&nm.length<2){msg.textContent='اكتب اسمك';nmEl.focus();return}
try{const r=await api('/orders/'+rf.dataset.order+'/reviews',{items:its,store:st,name:nm||undefined});rf.innerHTML='<b>شكرًا لتقييمك 🌟</b>'+(r.moderated?'<p class="hint">سيظهر بعد المراجعة</p>':'')}catch(e){msg.textContent=e.message}})}
// welcome: ask a name once (orders, reviews)
const wf=$('#welcome-form');if(wf){wf.addEventListener('submit',async e=>{e.preventDefault();const n=$('#wname').value.trim();const er=$('#werr');if(n.length<2){er.textContent='اكتب اسمك';return}try{await api('/auth/me',{name:n},'PATCH');location.href=wf.dataset.next}catch(x){er.textContent=x.message}})}
// account
const af=$('#account');
if(af){af.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(af);try{await api('/auth/me',{name:f.get('name')||undefined,email:f.get('email')||null,marketingWhatsapp:!!f.get('mw'),marketingSms:!!f.get('ms'),marketingEmail:!!f.get('me')},'PATCH');$('#saved').textContent='تم الحفظ'}catch(e){$('#saved').textContent=e.message}})}
document.querySelectorAll('[data-logout]').forEach(b=>b.addEventListener('click',async e=>{e.preventDefault();await api('/auth/logout',{});location.href='/'}));
// cart (localStorage) — prices are always re-quoted by the server
const CK='yk_cart';const getCart=()=>{try{return JSON.parse(localStorage.getItem(CK))||[]}catch{return[]}};let syncT;const setCart=c=>{localStorage.setItem(CK,JSON.stringify(c));badge();clearTimeout(syncT);syncT=setTimeout(()=>fetch('/api/v1/store/cart/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:c}),credentials:'same-origin'}).catch(()=>{}),800)};
const getCoupon=()=>localStorage.getItem('yk_coupon')||'';const setCoupon=v=>v?localStorage.setItem('yk_coupon',v):localStorage.removeItem('yk_coupon');
const badge=()=>{const n=getCart().reduce((s,i)=>s+i.qty,0);document.querySelectorAll('.cart-count').forEach(b=>{b.textContent=n;b.hidden=!n})};badge();
const toast=m=>{let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';document.body.appendChild(t)}t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),1600)};
document.addEventListener('click',e=>{const b=e.target.closest('[data-add]');if(!b)return;e.preventDefault();const id=b.dataset.add;const q=Number(($('#qty')&&b.dataset.main?$('#qty').textContent:1))||1;
let optionId=null,fields={};if(b.dataset.main){const o=$('#buybox input[name=opt]:checked');if(o)optionId=o.value;for(const f of document.querySelectorAll('#buybox [data-field]')){const v=f.value.trim();if(f.required&&!v){f.focus();toast('أدخل: '+f.dataset.label);return}if(v)fields[f.dataset.field]=v}}
const key=id+'|'+(optionId||'')+'|'+JSON.stringify(Object.entries(fields).sort());const c=getCart();const f=c.find(i=>(i.productId+'|'+(i.optionId||'')+'|'+JSON.stringify(Object.entries(i.fields||{}).sort()))===key);if(f)f.qty=Math.min(20,f.qty+q);else c.push({productId:id,qty:q,optionId,fields});setCart(c);window.dispatchEvent(new CustomEvent('yk:added',{detail:{btn:b,productId:id,qty:q,buy:!!b.dataset.buy}}));if(b.dataset.buy)setTimeout(()=>location.href='/cart',350)});
addEventListener('yk:toast',e=>toast(e.detail));
const qm=$('#qty-minus'),qp=$('#qty-plus'),qv=$('#qty');if(qv){qm.onclick=()=>qv.textContent=Math.max(1,+qv.textContent-1);qp.onclick=()=>qv.textContent=Math.min(20,+qv.textContent+1)}
const cartEl=$('#cart');
if(cartEl){const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let noteV='';const render=async()=>{const items=getCart();if(!items.length){cartEl.innerHTML='<div class="empty-cart"><div class="ic">'+document.getElementById('ic-bag').innerHTML+'</div><h2>سلتك فارغة</h2><p class="hint">تصفّح الباقات وأضف ما يعجبك</p><a class="btn" href="/">تصفّح المنتجات</a></div>';return}
const usePts=localStorage.getItem('yk_points')==='1';let q;try{q=await api('/cart/quote',{items,couponCode:getCoupon()||null,usePoints:usePts})}catch(e){cartEl.innerHTML='<div class="err">'+esc(e.message)+'</div>';return}
const kf=l=>Object.fromEntries(l.fields.map(f=>[f.id,f.value]));setCart(q.lines.map(l=>({productId:l.productId,qty:l.qty,optionId:l.optionId,fields:kf(l)})));
window.YK_CART={value:Math.round(q.lines.reduce((s,l)=>s+l.unitPrice*l.qty,0)*100)/100,items:q.lines.map(l=>({id:l.productId,qty:l.qty,price:l.unitPrice}))};const n=q.lines.reduce((s,l)=>s+l.qty,0);const ico=k=>(window.YK_IC&&YK_IC[k])||'';const pays=(document.querySelector('footer .pays')||{}).innerHTML||'';
cartEl.innerHTML='<div class="cart-wrap"><div class="cart-items"><div class="ci-head"><b>المنتجات</b><span>'+n+' '+(n===1?'منتج':'منتجات')+'</span></div>'+q.lines.map((l,i)=>'<div class="cart-line" style="animation-delay:'+(i*40)+'ms">'+(l.image?'<img src="'+esc(l.image)+'" alt="">':'<div class="ph"></div>')+'<div class="grow"><a class="nm" href="/p/'+encodeURIComponent(l.slug)+'">'+esc(l.name)+'</a>'+(l.optionLabel?'<span class="opt-pill">'+esc(l.optionLabel)+'</span>':'')+l.fields.map(f=>'<div class="hint" dir="auto">'+esc(f.label)+': '+esc(f.value)+'</div>').join('')+(l.problem?'<div class="problem">'+esc(l.problem)+'</div>':'')+'<div class="cl-bot"><div class="qty"><button data-q="'+i+'" data-d="1" aria-label="زيادة">+</button><span>'+l.qty+'</span><button data-q="'+i+'" data-d="-1" aria-label="نقص">−</button></div><b class="lt">'+fmt(l.unitPrice*l.qty)+'</b></div></div><button class="rm" data-rm="'+i+'" type="button" aria-label="حذف">'+ico('trash')+'</button></div>').join('')+'<a class="keep" href="/">'+ico('chevron')+' متابعة التسوق</a></div>'+
'<div class="summary"><h2>ملخص الطلب</h2><details class="cpn"'+(getCoupon()?' open':'')+'><summary>'+ico('ticket')+'<span>'+(q.coupon&&q.coupon.ok?'تم تطبيق الكود <b dir="ltr">'+esc(q.coupon.code)+'</b>':'لديك كود خصم؟')+'</span></summary><div class="coupon-row"><input class="field" id="cpn" placeholder="أدخل الكود" value="'+esc(getCoupon())+'" dir="ltr" autocomplete="off"><button class="btn ghost" id="cpn-apply" type="button">'+(q.coupon&&q.coupon.ok?'إزالة':'تطبيق')+'</button></div>'+(q.coupon&&!q.coupon.ok?'<div class="problem">'+esc(q.coupon.error)+'</div>':'')+'</details><div class="row"><span>المجموع</span><span>'+fmt(q.subtotal)+'</span></div>'+(q.group&&q.group.discount>0?'<div class="row disc"><span>👑 خصم '+esc(q.group.name)+' ('+q.group.percent+'%)</span><span>−'+fmt(q.group.discount)+'</span></div>':'')+(q.offer&&q.offer.discount>0?'<div class="row disc"><span>🎁 '+esc(q.offer.name)+'</span><span>−'+fmt(q.offer.discount)+'</span></div>':'')+(q.coupon&&q.coupon.ok&&q.coupon.discount>0?'<div class="row disc"><span>كود '+esc(q.coupon.code)+'</span><span>−'+fmt(q.coupon.discount)+'</span></div>':'')+(q.vatRegistered?'<div class="row hint"><span>يشمل ضريبة القيمة المضافة</span><span>'+fmt(q.vat)+'</span></div>':'')+(q.points&&q.points.used>0?'<div class="row disc"><span>⭐ '+q.points.used+' نقطة</span><span>−'+fmt(q.points.discount)+'</span></div>':'')+'<div class="row total"><span>الإجمالي</span><span>'+fmt(q.total)+'</span></div>'+(q.points&&(q.points.canUse||q.points.used>0)?'<label class="pts-toggle"><input type="checkbox" id="use-pts"'+(usePts?' checked':'')+'><i></i><span>استخدم نقاطي <small>(لديك '+q.points.available+' نقطة)</small></span></label>':'')+(q.points&&q.points.earn>0?'<div class="pts-earn">⭐ ستكسب <b>'+q.points.earn+'</b> نقطة من هذا الطلب</div>':'')+
'<details class="note-d"'+(noteV?' open':'')+'><summary>'+ico('edit')+'<span>إضافة ملاحظة على الطلب</span></summary><textarea class="field" id="note" placeholder="اكتب ملاحظتك (اختياري)" style="height:70px;padding:10px">'+esc(noteV)+'</textarea></details><div class="err" id="cerr"></div><button class="btn" id="checkout" '+(q.ok?'':'disabled')+'>'+ico('lock')+' إتمام الطلب · '+fmt(q.total)+'</button><div class="safe">'+ico('shield')+' دفع آمن ومشفّر 100%</div>'+(pays?'<div class="pays mini">'+pays+'</div>':'')+'</div></div><div class="cart-bar"><div><span>الإجمالي</span><b>'+fmt(q.total)+'</b></div><button class="btn" type="button" id="checkout2" '+(q.ok?'':'disabled')+'>إتمام الطلب</button></div>';
const up=$('#use-pts');up&&up.addEventListener('change',()=>{localStorage.setItem('yk_points',up.checked?'1':'0');render()});const nt=$('#note');nt&&nt.addEventListener('input',()=>{noteV=nt.value});const c2=$('#checkout2');c2&&(c2.onclick=()=>$('#checkout').click());
const cbar=$('.cart-bar');if(cbar&&'IntersectionObserver' in window)new IntersectionObserver(([e])=>cbar.classList.toggle('show',!e.isIntersecting&&e.boundingClientRect.top>0)).observe($('#checkout'));
cartEl.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const line=b.closest('.cart-line');line.style.opacity='0';line.style.transform='translateX(-30px)';setTimeout(()=>{const c=getCart();c.splice(+b.dataset.rm,1);setCart(c);render()},250)});
cartEl.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const c=getCart();const f=c[+b.dataset.q];if(f){f.qty=Math.min(20,f.qty+(+b.dataset.d))}setCart(c.filter(i=>i.qty>0));render()});
$('#cpn-apply').onclick=()=>{if(q.coupon&&q.coupon.ok){setCoupon('')}else{setCoupon($('#cpn').value.trim())}render()};
$('#checkout').onclick=async()=>{const err=$('#cerr'),btn=$('#checkout');err.textContent='';btn.disabled=true;try{const r=await api('/checkout',{items:getCart(),note:$('#note').value||undefined,storefrontBase:location.origin,couponCode:(q.coupon&&q.coupon.ok)?q.coupon.code:null,usePoints:usePts,attribution:window.ykAttr?window.ykAttr():undefined});setCart([]);setCoupon('');location.href=r.payUrl||r.payPath}catch(e){btn.disabled=false;if(/تسجيل الدخول/.test(e.message)){location.href='/login?next=/cart';return}err.textContent=e.message}}};
render()}
// order page polling while waiting for payment / delivery
const pp=$('#paypage');if(pp){const n=pp.dataset.number,err=$('#pp-err'),btn=$('#pp-pay'),alt=$('#pp-alt'),box=$('#ni-card'),tds=$('#ni-3ds-wrap');let ok=false,busy=false,cfg=null;
if(window.ApplePaySession)pp.classList.add('ap');
const done=()=>{location.href='/account/orders/'+n+'?new=1'};
const fail=m=>{err.textContent=m};
const page=async()=>{alt.disabled=true;err.textContent='';try{const r=await api('/orders/'+n+'/pay/page',{storefrontBase:location.origin});if(r.paid)return done();location.href=r.url}catch(e){fail(e.message);alt.disabled=false}};
alt.onclick=page;
const st={main:{width:'100%'},base:{color:pp.dataset.fg,backgroundColor:pp.dataset.card,borderColor:pp.dataset.line,borderStyle:'solid',borderWidth:'1px',borderRadius:'12px',fontSize:'16px',height:'48px',padding:'0 14px'},input:{color:pp.dataset.fg,backgroundColor:pp.dataset.card},invalid:{borderColor:'#e5484d'},showInputsLabel:true};
const noFields=()=>{pp.classList.add('nofields');box.innerHTML='';fail('تعذر تحميل نموذج البطاقة، استخدم زر الدفع عبر صفحة البنك بالأسفل')};
const mount=()=>{ok=false;btn.disabled=true;try{if(window.NI.unMountCardInputs)window.NI.unMountCardInputs()}catch(x){}box.innerHTML='';window.NI.mountCardInput('ni-card',{apiKey:cfg.apiKey,outletRef:cfg.outletRef,language:'ar',style:st,onSuccess:()=>pp.classList.add('ready'),onFail:noFields,onChangeValidStatus:s=>{ok=!!(s.isCVVValid&&s.isExpiryValid&&s.isNameValid&&s.isPanValid);btn.disabled=!ok||busy}})};
const settled=async()=>{try{const o=await api('/orders/'+n);return o.status!=='pending_payment'}catch(x){return false}};
btn.onclick=async()=>{if(!ok||busy)return;busy=true;btn.disabled=true;btn.classList.add('loading');err.textContent='';
let sid;try{sid=(await window.NI.generateSessionId()).session_id}catch(x){busy=false;btn.classList.remove('loading');mount();return fail('انتهت صلاحية النموذج لدواعٍ أمنية، أعد إدخال بيانات البطاقة')}
try{const r=await api('/orders/'+n+'/pay/session',{sessionId:sid});if(r.paid)return done();tds.hidden=false;const o=await window.NI.handlePaymentResponse(r.payment,{mountId:'ni-3ds',style:{width:'100%',height:'100%'}});tds.hidden=true;const P=window.NI.paymentStates||{};
if([P.AUTHORISED,P.CAPTURED,P.PURCHASED].includes(o.status)||await settled())return done();
fail(o.status===P.THREE_DS_FAILURE?'لم يكتمل تحقق البنك، حاول مرة أخرى':'رُفضت العملية من البنك، تأكد من البيانات أو جرّب بطاقة أخرى');mount()}
catch(e){tds.hidden=true;if(await settled())return done();fail(e&&e.message?e.message:'حدث خطأ، حاول مرة أخرى');mount()}
finally{busy=false;btn.classList.remove('loading');btn.disabled=!ok}};
(async()=>{try{cfg=(await api('/payment-config')).embedded}catch(x){}if(!cfg)return page();const s=document.createElement('script');s.src=cfg.sdkUrl;s.onload=mount;s.onerror=noFields;document.head.appendChild(s)})()}
const op=$('[data-order-poll]');if(op){let n=0;const iv=setInterval(async()=>{n++;try{const o=await api('/orders/'+op.dataset.orderPoll);if(o.status!==op.dataset.status){clearInterval(iv);location.reload()}}catch{}if(n>120)clearInterval(iv)},5000)}
document.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',()=>{navigator.clipboard.writeText(b.closest('.code-box').querySelector('pre').textContent).then(()=>toast('تم النسخ'))}));
const tp=$('#testpay');if(tp)tp.onclick=async()=>{tp.disabled=true;const r=await api('/test-pay/'+encodeURIComponent(tp.dataset.ref)+'/complete',{});location.href=r.orderNumber?'/account/orders/'+r.orderNumber:'/account'};
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();
`;

export const SW = /* js */ `
const C='yuki-v2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['/offline'])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
if(u.pathname.startsWith('/assets/')){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(e.request,cl));return res})));return}
if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline')))});
`;

export const ICONS = {
  home: `<svg viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg>`,
  grid: `<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>`,
  share: `<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 8 5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`,
  bagEmpty: `<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9.5 14.5c1.5-1 3.5-1 5 0"/></svg>`,
  trash: `<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/></svg>`,
  ticket: `<svg viewBox="0 0 24 24"><path d="M3 8.5V6.5A1.5 1.5 0 0 1 4.5 5h15A1.5 1.5 0 0 1 21 6.5v2a3.5 3.5 0 0 0 0 7v2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-2a3.5 3.5 0 0 0 0-7z"/><path d="M14 5v14" stroke-dasharray="2 2.5"/></svg>`,
  edit: `<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>`,
  lock: `<svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>`,
  bolt: `<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>`,
  shield: `<svg viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/></svg>`,
  headset: `<svg viewBox="0 0 24 24"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/><path d="M19 20a3 3 0 0 1-3 2h-2"/></svg>`,
  clock: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`,
  check: `<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>`,
  star: `<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  chevron: `<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>`,
  down: `<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>`,
  close: `<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  box: `<svg viewBox="0 0 24 24"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/></svg>`,
  wallet: `<svg viewBox="0 0 24 24"><path d="M19 7V5.5A1.5 1.5 0 0 0 17.5 4H5a2 2 0 0 0 0 4h14a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6"/><circle cx="16" cy="14" r="1.2"/></svg>`,
  gift: `<svg viewBox="0 0 24 24"><rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 3.5 8 4.2C6 4.8 7 8 12 8zm0 0s1.5-4.5 4-3.8C18 4.8 17 8 12 8z"/></svg>`,
  logout: `<svg viewBox="0 0 24 24"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17 5 12l5-5M5 12h11"/></svg>`,
  card: `<svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/></svg>`,
  phone: `<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7z"/><path d="M19 15.5c.2 1.3.9 2 2 2.2-1.1.2-1.8.9-2 2.2-.2-1.3-.9-2-2-2.2 1.1-.2 1.8-.9 2-2.2z"/></svg>`,
  sliders: `<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>`,
  search: `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  cart: `<svg viewBox="0 0 24 24"><path d="M5 8h14l-1.2 11.1a2 2 0 0 1-2 1.9H8.2a2 2 0 0 1-2-1.9z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>`,
  user: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>`,
  menu: `<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>`,
  bag: `<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><path d="M9 12h6"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 0 1 8.3-15 9.8 9.8 0 1 1 0 19.6M12 0a12 12 0 0 0-10.3 18L0 24l6.2-1.6A12 12 0 1 0 12 0"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.2.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zM12 0C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12s0 3.7.1 4.9c.2 4.4 2.6 6.8 7 7 1.2.1 1.6.1 4.9.1s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9s0-3.7-.1-4.9c-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.9 1.4 1.4 0 0 0 0-2.9z"/></svg>`,
  tiktok: `<svg viewBox="0 0 24 24"><path d="M16.6 0h-4v16.3a3.4 3.4 0 1 1-3.4-3.4c.3 0 .7 0 1 .1V8.9a7.4 7.4 0 1 0 6.4 7.4V8a9.2 9.2 0 0 0 5.4 1.7v-4A5.4 5.4 0 0 1 16.6 0z"/></svg>`,
  snapchat: `<svg viewBox="0 0 24 24"><path d="M12.1 1c3.3 0 6 2.6 6 6v2.6c.5.2 1.2 0 1.6-.2.6-.2 1.2.4.9 1-.4.7-1.6 1-2.3 1.3-.3.1-.4.4-.3.7.9 2 2.4 3.4 4.4 3.9.4.1.5.5.3.8-.5.6-1.6.9-2.6 1.1-.2.4-.2 1-.5 1.2-.4.2-1.3-.2-2.3 0-1.4.2-2.2 1.8-4.6 1.8h-.2c-2.4 0-3.2-1.6-4.6-1.8-1-.2-1.9.2-2.3 0-.3-.2-.3-.8-.5-1.2-1-.2-2.1-.5-2.6-1.1-.2-.3-.1-.7.3-.8 2-.5 3.5-1.9 4.4-3.9.1-.3 0-.6-.3-.7-.7-.3-1.9-.6-2.3-1.3-.3-.6.3-1.2.9-1 .4.2 1.1.4 1.6.2V7c0-3.4 2.7-6 6-6z"/></svg>`,
  x: `<svg viewBox="0 0 24 24"><path d="M18.2 2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7-6.1 7H1.4l7.9-9.1L1 2h7l4.8 6.4zm-1.2 18h1.9L7.1 3.9H5.1z"/></svg>`,
  youtube: `<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z"/></svg>`,
} as const;

/** Payment method badges (text marks, not official logos). */
export const PAY_BADGES: Record<string, string> = {
  mada: `<span style="color:#259bd6">مدى</span>&nbsp;<span style="color:#84b740">mada</span>`,
  visa: `<span style="color:#1a1f71;font-style:italic;font-size:14px">VISA</span>`,
  mastercard: `<svg width="34" height="20" viewBox="0 0 34 20"><circle cx="12" cy="10" r="9" fill="#eb001b"/><circle cx="22" cy="10" r="9" fill="#f79e1b" fill-opacity=".9"/></svg>`,
  applepay: `<span dir="ltr" style="display:inline-flex;align-items:center;gap:2px;color:#000;font-weight:600;font-size:13px;font-family:-apple-system,system-ui,sans-serif"><svg viewBox="0 0 384 512" width="11" height="13" fill="#000" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"/></svg>Pay</span>`,
  stcpay: `<span style="color:#4f008c">stc<small style="font-weight:600">&nbsp;pay</small></span>`,
  tabby: `<span style="color:#3bffc1;background:#292929;padding:2px 6px;border-radius:4px">tabby</span>`,
  tamara: `<span style="color:#b84aff">tamara</span>`,
};
