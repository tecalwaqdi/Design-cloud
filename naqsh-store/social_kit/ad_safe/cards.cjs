const {chromium}=require('playwright');const path=require('path');
const F=p=>'file://'+path.resolve(__dirname,p);
const head=`<meta charset="utf-8"><style>
@font-face{font-family:Kufi;src:url(${F('../../logo/fonts/reem-kufi-arabic-700-normal.woff2')});font-weight:700}
@font-face{font-family:Plex;src:url(${F('../../assets/ibm-plex-sans-arabic-arabic-500-normal.woff2')})}
@font-face{font-family:Lat;src:url(${F('../../logo/fonts/ibm-plex-sans-arabic-latin-500-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;direction:rtl;color:#f4ede1;
background:radial-gradient(ellipse at 50% 42%,#3a2418 0%,#1a100a 55%,#0b0705 100%);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.k{font-family:Kufi;font-weight:700}.g{color:#e0bd6e}.lat{font-family:Lat;direction:ltr}
.line{width:260px;height:3px;background:linear-gradient(90deg,transparent,#c8a052,transparent)}
</style>`;
const mark=`<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e7b4"/><stop offset=".45" stop-color="#d4ac5c"/><stop offset="1" stop-color="#8c6627"/></linearGradient>
<radialGradient id="stone" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#f07a52"/><stop offset=".42" stop-color="#a82c16"/><stop offset="1" stop-color="#3a0905"/></radialGradient>
<symbol id="mark" viewBox="0 0 200 200"><path d="M28 92 A72 72 0 0 0 172 92" fill="none" stroke="url(#gold)" stroke-width="22" stroke-linecap="round"/>
<ellipse cx="100" cy="52" rx="34" ry="27" fill="url(#gold)"/><ellipse cx="100" cy="52" rx="27" ry="20.5" fill="url(#stone)"/>
<path d="M84 45 Q100 35 116 45" fill="none" stroke="rgba(255,236,214,.75)" stroke-width="4" stroke-linecap="round"/></symbol></defs></svg>`;
const hook=`<html><head>${head}</head><body>${mark}
<svg width="150" height="150"><use href="#mark"/></svg>
<div class="k g" style="font-size:150px;line-height:1.25;margin-top:40px">أي خاتم<br>يشبهك؟</div>
<div class="line" style="margin:50px 0 40px"></div>
<div style="font:500 52px Plex;color:#e9dcc4">خواتم عقيق طبيعي بحلق منقوش</div>
<div style="font:500 40px Plex;color:#b39a6a;margin-top:26px">اختر لونك من نقش</div>
<svg width="70" height="70" viewBox="0 0 24 24" style="margin-top:90px"><path d="M12 4v14M5 12l7 7 7-7" fill="none" stroke="#c8a052" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
</body></html>`;
const end=`<html><head>${head}</head><body>${mark}
<svg width="260" height="260"><use href="#mark"/></svg>
<div class="k g" style="font-size:170px;line-height:1;margin-top:-20px">نقش</div>
<div class="lat" style="font-size:30px;letter-spacing:.42em;color:#c8a052;margin-top:24px;padding-left:.42em">NAQSH · AGATE</div>
<div class="line" style="margin:60px 0 50px"></div>
<div class="k" style="font-size:84px;color:#f4ede1">اختر خاتمك الآن</div>
<div style="margin-top:56px;background:linear-gradient(180deg,#f2d58c,#c8a052);color:#2b1a12;border-radius:60px;padding:26px 70px;font:500 50px Plex">اطلبه من <span class="lat" style="font-size:46px">naqshring.com</span></div>
</body></html>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
for(const [n,h] of [['hook',hook],['end',end]]){require('fs').writeFileSync('_'+n+'.html',h);await p.goto(F('_'+n+'.html'));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:n+'.png'});require('fs').unlinkSync('_'+n+'.html');}
await b.close();})();
