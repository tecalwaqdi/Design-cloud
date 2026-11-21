/** Static assets served by the storefront worker (kept inline so the worker stays a single small bundle). */

export const CSS = /* css */ `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:var(--font),system-ui,sans-serif;background:var(--bg);color:var(--fg);line-height:1.6}
a{color:inherit;text-decoration:none}
img{max-width:100%;display:block}
.container{max-width:1200px;margin:0 auto;padding:0 16px}
.announce{background:var(--primary);color:#fff;text-align:center;font-size:14px;padding:8px 12px}
header.site{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
header.site .bar{display:flex;align-items:center;gap:16px;height:68px}
.logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:20px;white-space:nowrap}
.logo img{height:40px;width:auto;border-radius:8px}
.search{flex:1;position:relative;max-width:520px}
@media(max-width:640px){header.site .bar{flex-wrap:wrap;height:auto;padding:10px 0;gap:10px}.search{order:3;flex-basis:100%;max-width:none}.wa-float{bottom:16px;width:50px;height:50px}}
.search input{width:100%;height:42px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);padding:0 18px;font:inherit}
.search input:focus{outline:2px solid var(--primary);border-color:transparent}
.suggest{position:absolute;inset-inline:0;top:48px;background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:none;box-shadow:0 10px 30px rgba(0,0,0,.3)}
.suggest a{display:flex;justify-content:space-between;gap:12px;padding:10px 16px;font-size:14px}
.suggest a:hover{background:color-mix(in srgb,var(--primary) 15%,transparent)}
.nav-actions{display:flex;gap:8px;margin-inline-start:auto}
.icon-btn{height:42px;min-width:42px;padding:0 14px;border-radius:999px;border:1px solid var(--line);display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:14px;background:var(--card)}
nav.cats{display:flex;gap:8px;overflow-x:auto;padding:10px 0;scrollbar-width:none}
nav.cats a{white-space:nowrap;padding:6px 14px;border-radius:999px;border:1px solid var(--line);font-size:14px}
nav.cats a.active,nav.cats a:hover{background:var(--primary);border-color:var(--primary);color:#fff}
.hero{margin:24px 0;border-radius:24px;padding:48px 32px;background:radial-gradient(circle at 20% 20%,color-mix(in srgb,var(--primary) 60%,transparent),transparent 60%),radial-gradient(circle at 80% 80%,color-mix(in srgb,var(--accent) 35%,transparent),transparent 55%),var(--card);border:1px solid var(--line)}
.hero h1{font-size:clamp(26px,4vw,44px);margin:0 0 8px}
.hero p{margin:0;opacity:.8;font-size:18px}
h2.section{font-size:22px;margin:32px 0 16px;display:flex;justify-content:space-between;align-items:center}
h2.section a{font-size:14px;color:var(--primary);font-weight:500}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
@media(max-width:560px){.grid{grid-template-columns:repeat(2,1fr);gap:10px}}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;display:flex;flex-direction:column;transition:transform .15s,border-color .15s}
.card:hover{transform:translateY(-3px);border-color:var(--primary)}
.card .img{aspect-ratio:1/1;background:color-mix(in srgb,var(--primary) 12%,var(--card));display:flex;align-items:center;justify-content:center;font-size:42px;overflow:hidden}
.card .img img{width:100%;height:100%;object-fit:cover}
.card .body{padding:12px 14px 16px;display:flex;flex-direction:column;gap:6px;flex:1}
.card .name{font-weight:600;font-size:15px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.price{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;margin-top:auto}
.price b,.price s{white-space:nowrap}
.price b{font-size:18px;color:var(--accent)}
.price s{opacity:.55;font-size:13px}
.tag{display:inline-block;font-size:12px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--primary) 20%,transparent)}
.off{background:#dc2626;color:#fff}
.stars{color:#fbbf24;font-size:13px}
.btn{height:48px;padding:0 24px;border-radius:14px;border:0;background:var(--primary);color:#fff;font:inherit;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn.ghost{background:transparent;border:1px solid var(--line);color:var(--fg)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn.wa{background:#25D366}
.product{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin:24px 0}
@media(max-width:820px){.product{grid-template-columns:1fr}}
.gallery .main{border-radius:20px;overflow:hidden;background:var(--card);border:1px solid var(--line);aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:80px}
.gallery .main img{width:100%;height:100%;object-fit:cover}
.thumbs{display:flex;gap:8px;margin-top:10px;overflow-x:auto}
.thumbs img{width:72px;height:72px;object-fit:cover;border-radius:10px;border:2px solid transparent;cursor:pointer}
.thumbs img.on{border-color:var(--primary)}
.info h1{font-size:clamp(22px,3vw,32px);margin:0 0 8px}
.info .price b{font-size:28px}
.meta{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.desc{white-space:pre-line;opacity:.9;border-top:1px solid var(--line);margin-top:20px;padding-top:20px}
.crumbs{font-size:13px;opacity:.7;margin-top:16px}
.crumbs a:hover{color:var(--primary)}
.toolbar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:16px 0}
select,input.field{height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);padding:0 12px;font:inherit}
input.field{width:100%}
.panel{max-width:440px;margin:40px auto;background:var(--card);border:1px solid var(--line);border-radius:20px;padding:28px}
.panel h1{margin-top:0;font-size:24px}
.stack{display:flex;flex-direction:column;gap:12px}
.err{color:#f87171;font-size:14px;min-height:20px}
.hint{font-size:13px;opacity:.7}
.empty{text-align:center;padding:60px 0;opacity:.7}
footer.site{margin-top:60px;border-top:1px solid var(--line);padding:32px 0;font-size:14px;opacity:.85}
footer.site .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px}
.wa-float{position:fixed;bottom:20px;inset-inline-start:20px;width:56px;height:56px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(0,0,0,.35);z-index:30}
.wa-float svg{width:30px;height:30px;fill:#fff}
.notice{padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--accent) 18%,transparent);font-size:14px;margin:12px 0}
`;

/** Client script: live search suggestions, product gallery, OTP login, account actions. */
export const JS = /* js */ `
(()=>{
const $=(s,r=document)=>r.querySelector(s);
const api=async(p,b,m)=>{const r=await fetch('/api/v1/store'+p,{method:m||(b?'POST':'GET'),headers:b?{'content-type':'application/json'}:{},body:b?JSON.stringify(b):undefined,credentials:'same-origin'});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error((j.error&&j.error.message)||'حدث خطأ');return j};
const fmt=v=>v.toLocaleString('en-US',{maximumFractionDigits:2})+' ر.س';
// search suggestions
const si=$('#q'),sg=$('#suggest');let t;
if(si&&sg){si.addEventListener('input',()=>{clearTimeout(t);const v=si.value.trim();if(v.length<2){sg.style.display='none';return}t=setTimeout(async()=>{try{const r=await api('/products?perPage=6&q='+encodeURIComponent(v));sg.innerHTML=r.items.map(p=>'<a href="/p/'+encodeURIComponent(p.slug)+'"><span>'+p.name.replace(/</g,'&lt;')+'</span><b>'+fmt(p.price)+'</b></a>').join('')||'<a>لا توجد نتائج</a>';sg.style.display='block'}catch{}},220)});document.addEventListener('click',e=>{if(!sg.contains(e.target)&&e.target!==si)sg.style.display='none'})}
// gallery
document.querySelectorAll('.thumbs img').forEach(i=>i.addEventListener('click',()=>{$('.gallery .main img').src=i.src;document.querySelectorAll('.thumbs img').forEach(x=>x.classList.toggle('on',x===i))}));
// OTP login
const lf=$('#login');
if(lf){let ch=null;const err=$('#err'),step2=$('#step2'),btn=$('#send');
const send=async(channel)=>{err.textContent='';btn.disabled=true;try{const r=await api('/auth/otp/request',{phone:$('#phone').value,channel});ch=r.challengeId;step2.hidden=false;$('#sentvia').textContent=r.channel==='whatsapp'?'واتساب':r.channel==='sms'?'رسالة نصية':'وضع التجربة';if(r.devCode){$('#dev').hidden=false;$('#dev').textContent='وضع التجربة — الرمز: '+r.devCode}$('#code').focus()}catch(e){err.textContent=e.message}finally{btn.disabled=false}};
btn.addEventListener('click',()=>send());$('#viasms')&&$('#viasms').addEventListener('click',()=>send('sms'));
lf.addEventListener('submit',async e=>{e.preventDefault();if(!ch)return send();err.textContent='';try{await api('/auth/otp/verify',{challengeId:ch,code:$('#code').value,name:$('#name').value||undefined});location.href=new URLSearchParams(location.search).get('next')||'/account'}catch(e){err.textContent=e.message}})}
// account
const af=$('#account');
if(af){af.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(af);try{await api('/auth/me',{name:f.get('name')||undefined,email:f.get('email')||null,marketingWhatsapp:!!f.get('mw'),marketingSms:!!f.get('ms'),marketingEmail:!!f.get('me')},'PATCH');$('#saved').textContent='تم الحفظ'}catch(e){$('#saved').textContent=e.message}})}
const lo=$('#logout');if(lo)lo.addEventListener('click',async()=>{await api('/auth/logout',{});location.href='/'});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();
`;

/** Minimal service worker: network-first for pages, cache-first for static assets; offline fallback. */
export const SW = /* js */ `
const C='yuki-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['/offline','/assets/app.css','/assets/app.js'])))});
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
if(u.pathname.startsWith('/assets/')){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{const cl=res.clone();caches.open(C).then(c=>c.put(e.request,cl));return res})));return}
if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline')))});
`;

export const WA_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8a9.9 9.9 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4a9.8 9.8 0 0 1 8.3-15 9.8 9.8 0 1 1 0 19.6M12 0a12 12 0 0 0-10.3 18L0 24l6.2-1.6A12 12 0 1 0 12 0"/></svg>`;
