const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch();
  for (const s of [1, 2]) { const p = await b.newPage({ viewport: { width: 1280, height: 769 }, deviceScaleFactor: s });
    await p.goto('file://' + path.join(__dirname, 'mobile-showcase.html')); await p.waitForTimeout(500);
    await p.screenshot({ path: path.join(__dirname, 'output', `mediatrix-mobile-showcase${s === 2 ? '@2x' : ''}.jpg`), type: 'jpeg', quality: 92 }); await p.close(); }
  await b.close(); })();
