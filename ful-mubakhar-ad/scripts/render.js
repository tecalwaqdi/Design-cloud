// Renders poster.html to PNG: node scripts/render.js  -> output/ful_mubakhar_{feed,story}.png
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const root = path.resolve(__dirname, '..');
  for (const [fmt, h] of [['feed', 1350], ['story', 1920]]) {
    const p = await b.newPage({ viewport: { width: 1080, height: h }, deviceScaleFactor: Number(process.env.SCALE || 2) });
    await p.goto('file://' + root + '/poster.html?format=' + fmt);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    await p.locator('#poster').screenshot({ path: `${root}/output/ful_mubakhar_${fmt}.png` });
    await p.close();
  }
  await b.close();
})();
