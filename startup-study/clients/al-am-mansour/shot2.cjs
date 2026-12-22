const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [n, h] of [['post2', 1350], ['story2', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: +(process.argv[2] || 1) });
    await p.goto('file://' + __dirname + '/' + n + '.html', { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const m = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect();
      return { bot: Math.round(r('.bot').top), items: Math.round(r('.items').bottom), page: Math.round(r('.p').bottom), sh: document.querySelector('.p').scrollHeight,
        fonts: ['Cairo'].map(f => document.fonts.check('40px "' + f + '"')) }; });
    console.log(n, h, JSON.stringify(m));
    await p.screenshot({ path: __dirname + '/' + n + '.png' });
  }
  await b.close();
})();
