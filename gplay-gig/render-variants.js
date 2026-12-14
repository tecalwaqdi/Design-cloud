const { chromium } = require('playwright'); const path = require('path');
(async () => { const b = await chromium.launch();
  for (const n of ['burgundy','royal-purple','ivory-charcoal']) for (const s of [1,2]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 769 }, deviceScaleFactor: s });
    await p.goto('file://' + path.join(__dirname, `gig-${n}.html`)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(__dirname, 'output', `google-play-gig-${n}${s===2?'@2x':''}.jpg`), type: 'jpeg', quality: 92 }); await p.close(); }
  await b.close(); })();
