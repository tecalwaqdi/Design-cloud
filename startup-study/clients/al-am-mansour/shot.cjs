const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [n, h] of [['post', 1350], ['story', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: +(process.argv[2] || 1) });
    await p.goto('file://' + __dirname + '/' + n + '.html', { waitUntil: 'networkidle' });
    await p.evaluate(() => document.fonts.ready);
    const m = await p.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect();
      return { wel: Math.round(r('.wel').bottom), foot: Math.round(r('.foot').top), chips: Math.round(r('.chips').bottom),
        fonts: ['Lalezar','Aref Ruqaa','El Messiri','Tajawal'].map(f => document.fonts.check('40px "' + f + '"')) }; });
    console.log(n, h, JSON.stringify(m));
    await p.screenshot({ path: __dirname + '/' + n + '.png' });
  }
  await b.close();
})();
