// Luxury product designs from a ring cutout. usage: node compose.cjs <job>   (jobs: blue, amber)
// Each job renders: <prefix>_store.jpg (1600 square, logo only), <prefix>_social_square.jpg, <prefix>_social_4x5.jpg
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RINGS = {
  blue: {
    dir: 'new_blue', prefix: 'naqsh_blue', img: 'new_blue/blue_cutout_full.png', bottom: 2511, gx: '36%', gy: '34%',
    pal: { glow1: 'rgba(64,104,170,.55)', glow2: 'rgba(24,40,72,.25)', b1: '#101a2e', b2: '#0a1020', b3: '#05070d', stone: '#2F5DA8' },
    name: 'خاتم الموج', sub: 'عقيقٌ أزرق بعروقٍ متموّجة · حلقٌ منقوش يدوياً',
  },
  amber: {
    dir: 'new_amber', prefix: 'naqsh_amber', img: 'new_amber/amber_cutout_full.png', bottom: 2560, gx: '38%', gy: '32%',
    pal: { glow1: 'rgba(214,140,48,.50)', glow2: 'rgba(110,52,20,.28)', b1: '#2a170c', b2: '#170c06', b3: '#080403', stone: '#C9671E' },
    name: 'خاتم التاج', sub: 'عقيقٌ عسلي بتاجٍ ذهبي · حلقٌ مطعّم بالمينا والفصوص',
  },
};

const job = RINGS[process.argv[2] || 'amber'];
const ring = (k, H) => ({ width: Math.round(1919 * k) + 'px', left: '0px', top: Math.round(H - job.bottom * k + 10) + 'px' });
const base = { gx: job.gx, gy: job.gy, pal: job.pal, img: path.join(__dirname, job.img), name: job.name, sub: job.sub };
const JOBS = {
  store: { ...base, w: 1600, h: 1600, fi: 36, bs: 40, dust: 90, ring: ring(0.66, 1600), brand: { top: '70px', right: '76px' } },
  social_square: { ...base, w: 1600, h: 1600, fi: 36, bs: 40, dust: 110, ring: ring(0.66, 1600), brand: { top: '70px', right: '76px' },
    title: { right: '86px', bottom: '150px', width: '640px' }, ts: 112, ps: 30, es: 26 },
  social_4x5: { ...base, w: 1440, h: 1800, fi: 34, bs: 38, dust: 120, ring: ring(0.70, 1800), brand: { top: '64px', right: '70px' },
    title: { right: '80px', top: '170px', width: '620px' }, ts: 104, ps: 28, es: 24 },
};
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const [name, o] of Object.entries(JOBS)) {
    o.img = 'file://' + o.img;
    const p = await b.newPage({ viewport: { width: o.w, height: o.h } });
    await p.goto('file://' + path.join(__dirname, 'compose.html'));
    await p.evaluate((x) => window.setup(x), o);
    await p.waitForTimeout(300);
    const out = path.join(__dirname, job.dir, `${job.prefix}_${name}.jpg`);
    await p.screenshot({ path: out, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: o.w, height: o.h } });
    console.log(path.basename(out), Math.round(fs.statSync(out).size / 1024) + 'KB');
    await p.close();
  }
  await b.close();
})();
