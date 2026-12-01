const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const O = '/home/user/Design-cloud/naqsh-store/products/catalog/out/';
const B = [
 { n: 1, img: O + '27.jpg', h: 'أصالةٌ تُطرَّز بالذهب', p: 'خواتم بتاجٍ ذهبي اللون، كلٌّ منها قطعة واحدة', g: 'rgba(150,40,25,.35)' },
 { n: 2, img: O + '43.jpg', h: 'دفءُ العسل ونورُ العقيق', p: 'فصوص عسلية تلتقط الضوء', g: 'rgba(190,110,30,.30)' },
 { n: 3, img: O + '30.jpg', h: 'نقشٌ يحكي الصَّنعة', p: 'حلقٌ منقوش بعناية، وفصٌّ لا يتكرر', g: 'rgba(40,70,130,.35)' },
 { n: 4, img: O + '44.jpg', h: 'في كلِّ خاتمٍ حكاية', p: 'خواتم عقيق مختارة، من 149 ريال', g: 'rgba(150,40,25,.30)' },
];
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1108, height: 428 }, deviceScaleFactor: 2 });
  for (const x of B) { await p.goto('file://' + path.join(__dirname, 'banner.html')); await p.evaluate(o => window.set(o), { ...x, img: 'file://' + x.img }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const f = path.join(__dirname, `real_banner${x.n}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 78 }); console.log(f, Math.round(fs.statSync(f).size / 1024) + 'KB'); }
  await b.close(); })();
