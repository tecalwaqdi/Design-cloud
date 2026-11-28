// Export NAQSH logo files from board.html symbols.
const { chromium } = require('playwright'); const path = require('path');
const DEFS = (html) => html.slice(html.indexOf('<svg width="0"'), html.indexOf('</defs></svg>') + 13);
const fs = require('fs'); const board = fs.readFileSync(path.join(__dirname, 'board.html'), 'utf8');
const head = board.slice(0, board.indexOf('</head>')) + '<style>body{width:auto!important;background:transparent!important}</style></head><body>' + DEFS(board);
const pages = {
  'logo_main_1000.png': [1000, 1000, `<div style="width:1000px;height:1000px;background:radial-gradient(ellipse at 50% 40%,#2b1a12,#120b07);display:flex;flex-direction:column;align-items:center;justify-content:center">
     <svg width="380" height="380"><use href="#mark"/></svg><div class="wm" style="font-size:200px;margin-top:-10px;background:linear-gradient(180deg,#f8e7b4,#d4ac5c 55%,#8c6627);-webkit-background-clip:text;color:transparent">نقش</div>
     <div class="lat" style="font-size:36px;color:#c8a052;margin-top:30px">NAQSH</div></div>`],
  'logo_horizontal_dark.png': [1600, 500, `<div style="width:1600px;height:500px;background:#120b07;display:flex;align-items:center;justify-content:center;gap:56px">
     <svg width="260" height="260"><use href="#mark"/></svg><div style="width:3px;height:220px;background:linear-gradient(#0000,#c8a052,#0000)"></div>
     <div><div class="wm" style="font-size:170px;color:#f4ede1">نقش</div><div class="lat" style="font-size:32px;color:#c8a052;margin-top:20px">NAQSH · AGATE</div></div></div>`],
  'logo_horizontal_transparent.png': [1600, 500, `<div style="width:1600px;height:500px;display:flex;align-items:center;justify-content:center;gap:56px">
     <svg width="260" height="260"><use href="#mark"/></svg><div style="width:3px;height:220px;background:linear-gradient(#0000,#c8a052,#0000)"></div>
     <div><div class="wm" style="font-size:170px;color:#f4ede1">نقش</div><div class="lat" style="font-size:32px;color:#c8a052;margin-top:20px">NAQSH · AGATE</div></div></div>`],
  'logo_light.png': [1600, 500, `<div style="width:1600px;height:500px;background:#f4ede1;display:flex;align-items:center;justify-content:center;gap:56px">
     <svg width="260" height="260"><use href="#mark"/></svg><div style="width:3px;height:220px;background:linear-gradient(#0000,#8c6627,#0000)"></div>
     <div><div class="wm" style="font-size:170px;color:#2b1a12">نقش</div><div class="lat" style="font-size:32px;color:#8c6627;margin-top:20px">NAQSH · AGATE</div></div></div>`],
  'icon_512.png': [512, 512, `<div style="width:512px;height:512px;background:radial-gradient(circle at 50% 40%,#2b1a12,#0b0604);display:flex;align-items:center;justify-content:center"><svg width="380" height="380"><use href="#mark"/></svg></div>`],
  'icon_transparent_512.png': [512, 512, `<div style="width:512px;height:512px;display:flex;align-items:center;justify-content:center"><svg width="440" height="440"><use href="#mark"/></svg></div>`],
};
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const [name, [w, h, body]] of Object.entries(pages)) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.setContent(head + body + '</body></html>', { waitUntil: 'load' });
    await p.goto('about:blank'); // reset, then load from file so relative font URLs resolve
    fs.writeFileSync(path.join(__dirname, '_tmp.html'), head + body + '</body></html>');
    await p.goto('file://' + path.join(__dirname, '_tmp.html')); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(__dirname, 'files', name), omitBackground: name.includes('transparent') });
    await p.close();
  }
  fs.unlinkSync(path.join(__dirname, '_tmp.html')); await b.close();
})();
