// Wide tiles (350x200 ratio) and the fixed banner strip (desktop 728x90, mobile 390x195), at 3x.
const { chromium } = require('playwright'); const path = require('path');
const OUT = path.join(__dirname, '..', 'out');
const POS = { w1: '50% 48%', w2: '50% 52%', w3: '55% 45%', w4: '50% 52%', w5: '62% 40%', w6: '55% 62%' };
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 2400, height: 2400 } });
  await p.goto('file://' + path.join(__dirname, 'brand.html')); await p.evaluate(() => document.fonts.ready);
  for (const k of Object.keys(POS)) {
    await p.evaluate(([k, pos]) => { const i = document.getElementById('wimg'); i.src = '../assets/' + k + '.jpg'; i.style.objectPosition = pos; return i.decode(); }, [k, POS[k]]);
    await (await p.$('#wide')).screenshot({ path: `${OUT}/wide_${k}.jpg`, type: 'jpeg', quality: 88 });
  }
  await (await p.$('#strip')).screenshot({ path: `${OUT}/strip.jpg`, type: 'jpeg', quality: 90 });
  await (await p.$('#stripm')).screenshot({ path: `${OUT}/strip_mobile.jpg`, type: 'jpeg', quality: 90 });
  await b.close();
})();
