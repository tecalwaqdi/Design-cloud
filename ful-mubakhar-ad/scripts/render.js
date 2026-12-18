// Renders a poster page to PNG.
//   node scripts/render.js [page.html] [outPrefix]   (SCALE=1|2, default 2)
//   defaults: poster_v2.html -> output/ful_mubakhar_v2_{feed,story}.png
const { chromium } = require('playwright');
const path = require('path');
const page = process.argv[2] || 'poster_v2.html';
const prefix = process.argv[3] || 'ful_mubakhar_v2';
(async () => {
  const b = await chromium.launch();
  const root = path.resolve(__dirname, '..');
  for (const [fmt, h] of [['feed', 1350], ['story', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: Number(process.env.SCALE || 2) });
    p.on('pageerror', e => console.error(fmt, e.message));
    await p.goto('file://' + path.resolve(root, page) + '?format=' + fmt);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(400);
    await p.locator('#poster').screenshot({ path: `${root}/output/${prefix}_${fmt}.png` });
    await p.close();
  }
  await b.close();
})();
