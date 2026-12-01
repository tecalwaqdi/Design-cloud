const { chromium } = require('playwright'); const path = require('path');
const J = [ { n: 'profile_صورة_الحساب', s: '560px', f: '0', t: '', ring: false },
  { n: 'highlight_المجموعة', s: '380px', f: '120px', t: 'المجموعة', ring: true },
  { n: 'highlight_المقاسات', s: '380px', f: '120px', t: 'المقاسات', ring: true },
  { n: 'highlight_الشحن', s: '380px', f: '120px', t: 'الشحن', ring: true },
  { n: 'highlight_آراء', s: '380px', f: '120px', t: 'آراؤكم', ring: true } ];
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  for (const j of J) { await p.goto('file://' + path.join(__dirname, 'kit.html')); await p.evaluate(o => window.set(o), j); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(__dirname, j.n + '.jpg'), type: 'jpeg', quality: 90 }); }
  await b.close(); })();
