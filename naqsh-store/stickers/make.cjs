// Naqsh packaging stickers: round 50mm (dark) + rectangle 60x40mm (ivory). Vector PDFs + PNG previews.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
const F=p=>'file://'+path.resolve(__dirname,p);
const head=`<meta charset="utf-8"><style>
@font-face{font-family:Kufi;src:url(${F('../logo/fonts/reem-kufi-arabic-700-normal.woff2')});font-weight:700}
@font-face{font-family:Amiri;src:url(${F('../logo/fonts/amiri-arabic-700-normal.woff2')});font-weight:700}
@font-face{font-family:Lat;src:url(${F('../logo/fonts/ibm-plex-sans-arabic-latin-500-normal.woff2')})}
@font-face{font-family:Plex;src:url(${F('../assets/ibm-plex-sans-arabic-arabic-500-normal.woff2')})}
*{margin:0;padding:0;box-sizing:border-box}
html,body{background:#fff}
.wm{font-family:Kufi;font-weight:700;line-height:1}
.lat{font-family:Lat;letter-spacing:.42em;direction:ltr}
.gtxt{background:linear-gradient(180deg,#f8e7b4,#c8a052 60%,#9c7633);-webkit-background-clip:text;background-clip:text;color:transparent}
.round{width:50mm;height:50mm;border-radius:50%;position:relative;overflow:hidden;
 background:radial-gradient(circle at 50% 38%,#3a2418 0%,#1c110b 55%,#0e0906 100%);
 display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f4ede1}
.round .r1{position:absolute;inset:1.6mm;border-radius:50%;border:.35mm solid #c8a052}
.round .r2{position:absolute;inset:2.5mm;border-radius:50%;border:.15mm solid rgba(200,160,82,.55)}
.rect{width:60mm;height:40mm;border-radius:3mm;position:relative;overflow:hidden;background:#f4ede1;
 display:flex;align-items:center;justify-content:center;gap:4mm;color:#2b1a12;direction:rtl}
.rect .fr{position:absolute;inset:1.6mm;border-radius:2mm;border:.3mm solid #c8a052}
.rect .fr2{position:absolute;inset:2.4mm;border-radius:1.6mm;border:.12mm solid rgba(156,118,51,.5)}
</style>`;
const defs=`<svg width="0" height="0" style="position:absolute"><defs>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8e7b4"/><stop offset=".45" stop-color="#d4ac5c"/><stop offset="1" stop-color="#8c6627"/></linearGradient>
<radialGradient id="stone" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#f07a52"/><stop offset=".42" stop-color="#a82c16"/><stop offset="1" stop-color="#3a0905"/></radialGradient>
<symbol id="mark" viewBox="0 0 200 200">
<path d="M28 92 A72 72 0 0 0 172 92" fill="none" stroke="url(#gold)" stroke-width="22" stroke-linecap="round"/>
<path d="M40 98 A60 60 0 0 0 160 98" fill="none" stroke="#5a3d14" stroke-width="2.2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".9"/>
<ellipse cx="100" cy="52" rx="34" ry="27" fill="url(#gold)"/><ellipse cx="100" cy="52" rx="27" ry="20.5" fill="url(#stone)"/>
<path d="M84 45 Q100 35 116 45" fill="none" stroke="rgba(255,236,214,.75)" stroke-width="4" stroke-linecap="round"/></symbol><symbol id="wa" viewBox="0 0 32 32"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.8 2 6.8L3 29l6.6-2c1.9 1 4.1 1.6 6.4 1.6 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.3c-2 0-4-.6-5.7-1.6l-.4-.2-3.9 1.2 1.2-3.8-.3-.4c-1.1-1.7-1.7-3.6-1.7-5.7C5.2 10 10 5.3 16 5.3S26.8 10 26.8 15.8 22 26.3 16 26.3zm5.9-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 2.9 1.1 3.5.9 4.1.8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4z"/></symbol></defs></svg>`;
const round=()=>`<div class="round"><div class="r1"></div><div class="r2"></div>
 <svg style="width:14mm;height:14mm;margin-top:1mm"><use href="#mark"/></svg>
 <div class="wm gtxt" style="font-size:10.5mm;margin-top:-2.6mm">نقش</div>
 <div class="lat" style="font-size:1.75mm;color:#c8a052;margin-top:1.1mm;padding-left:.42em">NAQSH · AGATE</div>
 <div style="width:14mm;height:.2mm;background:linear-gradient(90deg,transparent,#c8a052,transparent);margin:1.5mm 0 1.1mm"></div>
 <div class="gtxt" style="font:700 3.3mm Kufi;line-height:1.5;padding:0 1mm">في كل خاتم حكاية</div>
 <div class="lat" style="font-size:1.5mm;letter-spacing:.12em;color:#b39a6a;margin-top:.6mm">naqshring.com</div><div style="display:flex;align-items:center;gap:.7mm;direction:ltr;margin-top:0.7mm;color:#d4ac5c"><svg style="width:2.375mm;height:2.375mm"><use href="#wa"/></svg><span style="font-family:Lat;font-size:1.9mm;letter-spacing:.06em">057 711 8808</span></div></div>`;
const rect=()=>`<div class="rect"><div class="fr"></div><div class="fr2"></div>
 <div style="display:flex;flex-direction:column;align-items:center">
  <svg style="width:13mm;height:13mm"><use href="#mark"/></svg>
  <div class="wm" style="font-size:8mm;margin-top:-2.4mm;color:#2b1a12">نقش</div>
  <div class="lat" style="font-size:1.5mm;color:#9c7633;margin-top:.9mm;padding-left:.42em">NAQSH</div></div>
 <div style="width:.2mm;height:22mm;background:linear-gradient(180deg,transparent,#c8a052,transparent)"></div>
 <div style="display:flex;flex-direction:column;align-items:center;text-align:center">
  <div style="font:500 2.6mm Plex;color:#7a1e14">شكراً لاختيارك نقش</div>
  <div style="font:700 4.4mm Kufi;line-height:1.35;color:#2b1a12;margin-top:1mm">في كل خاتم<br>حكاية</div>
  <div style="width:12mm;height:.18mm;background:#c8a052;margin:1.1mm 0 .9mm"></div>
  <div class="lat" style="font-size:1.5mm;letter-spacing:.1em;color:#9c7633">naqshring.com</div><div style="display:flex;align-items:center;gap:.7mm;direction:ltr;margin-top:0.9mm;color:#2b1a12"><svg style="width:2.5mm;height:2.5mm"><use href="#wa"/></svg><span style="font-family:Lat;font-size:2mm;letter-spacing:.06em">057 711 8808</span></div></div></div>`;
// single sticker with 2mm white margin + crop marks off; sheet A4
const single=(inner,w,h)=>`<html><head>${head}<style>@page{size:${w+4}mm ${h+4}mm;margin:0}body{width:${w+4}mm;height:${h+4}mm;display:flex;align-items:center;justify-content:center}</style></head><body>${defs}${inner}</body></html>`;
const sheet=(inner,cols,rows,gx,gy)=>`<html><head>${head}<style>@page{size:A4;margin:0}body{width:210mm;height:297mm;display:grid;grid-template-columns:repeat(${cols},auto);grid-auto-rows:auto;justify-content:center;align-content:center;column-gap:${gx}mm;row-gap:${gy}mm}</style></head><body>${defs}${Array(cols*rows).fill(inner).join('')}</body></html>`;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({deviceScaleFactor:1});const p=await ctx.newPage();
 const jobs=[['round_50mm',single(round(),50,50),54,54],['rect_60x40mm',single(rect(),60,40),64,44],
  ['sheet_A4_round_x15',sheet(round(),3,5,8,6),210,297],['sheet_A4_rect_x18',sheet(rect(),3,6,4,5),210,297]];
 for(const [n,html,w,h] of jobs){fs.writeFileSync(`_${n}.html`,html);await p.goto(F(`_${n}.html`));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
  await p.pdf({path:`naqsh_sticker_${n}.pdf`,width:w+'mm',height:h+'mm',printBackground:true,pageRanges:'1'});
  // PNG at 300dpi: 1mm = 300/25.4 px; CSS 1mm = 3.78px -> scale 3.125
  const pp=await (await b.newContext({deviceScaleFactor:300/96,viewport:{width:Math.ceil(w*3.7795),height:Math.ceil(h*3.7795)}})).newPage();
  await pp.goto(F(`_${n}.html`));await pp.evaluate(()=>document.fonts.ready);await pp.waitForTimeout(300);
  await pp.screenshot({path:`naqsh_sticker_${n}.png`,fullPage:false});await pp.close();fs.unlinkSync(`_${n}.html`);}
 await b.close();})();
