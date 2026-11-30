// Renders the blue-ring product designs from compose.html. usage: node compose.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = __dirname;
const K = { sq: 0.66, pt: 0.70 };
const ring = (k, canvasH) => ({ width: Math.round(1919 * k) + 'px', left: '0px', top: Math.round(canvasH - 2511 * k + 10) + 'px' });
const JOBS = {
  naqsh_blue_store: { w: 1600, h: 1600, gx: '36%', gy: '34%', fi: 36, bs: 40, dust: 90, ring: ring(K.sq, 1600), brand: { top: '70px', right: '76px' } },
  naqsh_blue_social_square: { w: 1600, h: 1600, gx: '36%', gy: '34%', fi: 36, bs: 40, dust: 110, ring: ring(K.sq, 1600), brand: { top: '70px', right: '76px' },
    title: { right: '86px', bottom: '150px', width: '640px' }, ts: 112, ps: 30, es: 26 },
  naqsh_blue_social_4x5: { w: 1440, h: 1800, gx: '40%', gy: '42%', fi: 34, bs: 38, dust: 120, ring: ring(K.pt, 1800), brand: { top: '64px', right: '70px' },
    title: { right: '80px', top: '170px', width: '620px' }, ts: 104, ps: 28, es: 24 },
};
(async () => {
  const html = fs.readFileSync(path.join(OUT, 'compose.html'), 'utf8').replace('../../assets/amiri-700.woff2', '../../logo/fonts/amiri-arabic-700-normal.woff2');
  const tmp = path.join(OUT, '_compose_run.html'); fs.writeFileSync(tmp, html);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const [name, o] of Object.entries(JOBS)) {
    const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
    await p.goto('file://' + tmp);
    await p.evaluate((x) => window.setup(x), o);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(OUT, name + '.jpg'), type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: o.w, height: o.h } });
    console.log(name, Math.round(fs.statSync(path.join(OUT, name + '.jpg')).size / 1024) + 'KB');
    await p.close();
  }
  fs.unlinkSync(tmp);
  await b.close();
})();
