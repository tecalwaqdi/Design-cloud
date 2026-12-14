const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 769 }, deviceScaleFactor: 1 });
  await p.goto('file://' + path.join(__dirname, 'gig-v3.html'));
  await p.screenshot({ path: path.join(__dirname, 'output', 'fiverr-gig-v3.jpg'), type: 'jpeg', quality: 92 });
  await p.screenshot({ path: path.join(__dirname, 'output', 'fiverr-gig-v3.png') });
  await b.close();
})();
