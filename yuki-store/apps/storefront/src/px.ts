/**
 * Ad pixels (Meta/Instagram, TikTok, Snapchat). Loaded only when at least one pixel is enabled in the admin.
 * - Waits for prerender activation so speculative prerenders never count as visits.
 * - Captures click ids (fbclid/ttclid/ScCid) and exposes ykAttr() for checkout → server-side Conversions APIs.
 * - Purchase uses the order id as event id on every platform so browser + server events deduplicate.
 */
export const PX_JS = /* js */ `
(()=>{const C=window.YK_PX||{},P=window.YK_PAGE||{};
const ls=(k,v)=>{try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)}catch(e){return null}};
const qs=new URLSearchParams(location.search);
const fbclid=qs.get('fbclid');if(fbclid)ls('yk_fbc','fb.1.'+Date.now()+'.'+fbclid);
const ttclid=qs.get('ttclid');if(ttclid)ls('yk_ttclid',ttclid);
const sc=qs.get('ScCid')||qs.get('sccid');if(sc)ls('yk_sccid',sc);
const ck=n=>{const m=document.cookie.match('(?:^|; )'+n+'=([^;]*)');return m?decodeURIComponent(m[1]):undefined};
window.ykAttr=()=>({url:location.href.slice(0,1000),fbc:ck('_fbc')||ls('yk_fbc')||undefined,fbp:ck('_fbp'),ttp:ck('_ttp'),ttclid:ls('yk_ttclid')||undefined,scid:ck('_scid'),sccid:ls('yk_sccid')||undefined});
const MAP={view:['ViewContent','ViewContent','VIEW_CONTENT'],add:['AddToCart','AddToCart','ADD_CART'],checkout:['InitiateCheckout','InitiateCheckout','START_CHECKOUT'],purchase:['Purchase','CompletePayment','PURCHASE']};
const ev=(name,d,id)=>{const m=MAP[name],eid=id||(name+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));const items=d.items||[];const ids=items.map(i=>i.id);const qty=items.reduce((s,i)=>s+(i.qty||1),0)||undefined;
try{if(C.meta&&window.fbq)fbq('track',m[0],{currency:'SAR',value:d.value,content_ids:ids,content_type:'product',num_items:qty},{eventID:eid})}catch(e){}
try{if(C.tiktok&&window.ttq)ttq.track(m[1],{currency:'SAR',value:d.value,content_type:'product',contents:items.map(i=>({content_id:i.id,quantity:i.qty||1,price:i.price}))},{event_id:eid})}catch(e){}
try{if(C.snap&&window.snaptr)snaptr('track',m[2],Object.assign({currency:'SAR',price:d.value,item_ids:ids,number_items:qty,client_dedup_id:eid},d.tx?{transaction_id:d.tx}:{}))}catch(e){}};
const start=()=>{
if(C.meta){!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',C.meta);fbq('track','PageView')}
if(C.tiktok){!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie','holdConsent','revokeConsent','grantConsent'];ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e};ttq.load=function(e,n){var r='https://analytics.tiktok.com/i18n/pixel/events.js';ttq._i=ttq._i||{};ttq._i[e]=[];ttq._i[e]._u=r;ttq._t=ttq._t||{};ttq._t[e]=+new Date;ttq._o=ttq._o||{};ttq._o[e]=n||{};var o=d.createElement('script');o.type='text/javascript';o.async=!0;o.src=r+'?sdkid='+e+'&lib='+t;var a=d.getElementsByTagName('script')[0];a.parentNode.insertBefore(o,a)};ttq.load(C.tiktok);ttq.page()}(window,document,'ttq')}
if(C.snap){(function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];var s='script',r=t.createElement(s);r.async=!0;r.src=n;var u=t.getElementsByTagName(s)[0];u.parentNode.insertBefore(r,u)})(window,document,'https://sc-static.net/scevent.min.js');snaptr('init',C.snap,{});snaptr('track','PAGE_VIEW')}
if(P.type==='product')ev('view',{value:P.value,items:[{id:P.id,qty:1,price:P.value}]});
if(P.type==='purchase'&&!ls('yk_px_'+P.id)){ev('purchase',{value:P.value,items:P.items,tx:String(P.number)},P.id);ls('yk_px_'+P.id,'1')}
};
addEventListener('yk:added',e=>{const d=e.detail||{};let price;if(P.type==='product'&&d.productId===P.id){const o=document.querySelector('#buybox input[name=opt]:checked');price=Number(o?o.dataset.price:P.value)}ev('add',{value:price!=null?price*(d.qty||1):undefined,items:[{id:d.productId,qty:d.qty||1,price:price}]})});
let co=false;document.addEventListener('click',e=>{if(!co&&e.target.closest&&e.target.closest('#checkout,#checkout2')){co=true;ev('checkout',window.YK_CART||{})}},true);
if(document.prerendering)document.addEventListener('prerenderingchange',start,{once:true});else start();
})();
`;
