const { chromium } = require('playwright');
(async () => {
  const dir = __dirname + '/' + process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 1200 } });
  await p.goto('file://' + dir + '/index.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  console.log('font', await p.evaluate(() => document.fonts.check('16px Almarai')));
  await p.emulateMedia({ media: 'print' });
  await p.pdf({ path: dir + '/study.pdf', preferCSSPageSize: true, printBackground: true });
  await b.close();
})();
