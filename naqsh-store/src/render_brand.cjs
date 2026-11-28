// Renders the NAQSH logo, favicon, homepage banners and tiles to PNG/JPG.
const { chromium } = require('playwright'); const path = require('path');
const OUT = path.join(__dirname, '..', 'out');
const BANNERS = [
  ['w1', 'أصالةٌ تُطرَّزُ بالذهب', 'خواتم عقيق بحلقٍ منقوش', 'قريباً', '50% 44%'],
  ['w2', 'عبقُ العود... ونورُ العقيق', 'لكلِّ فصٍّ حكاية', 'تابعونا', '50% 50%'],
  ['w6', 'جمرةٌ في حجر', 'افتتاح متجر نقش قريباً', 'قريباً', '50% 62%'],
];
const TILES = [['w1','أصالة'],['w2','عود'],['w3','هيبة'],['w4','تراث'],['w5','صَنعة'],['w6','جمرة']];
(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 2000, height: 2000 } });
  await p.goto('file://' + path.join(__dirname, 'brand.html')); await p.evaluate(() => document.fonts.ready);
  await (await p.$('#logo')).screenshot({ path: OUT + '/logo.png' });
  await (await p.$('#favicon')).screenshot({ path: OUT + '/favicon.png', omitBackground: true });
  for (const [k, t, s, c, pos] of BANNERS) {
    await p.evaluate(([k, t, s, c, pos]) => { const i = document.getElementById('bimg'); i.src = '../assets/' + k + '.jpg'; i.style.objectPosition = pos;
      bt.textContent = t; bt.style.fontSize = t.length > 18 ? '74px' : '92px'; bs.textContent = s; bc.textContent = c; return i.decode(); }, [k, t, s, c, pos]);
    await (await p.$('#banner')).screenshot({ path: `${OUT}/banner_${k}.jpg`, type: 'jpeg', quality: 88 });
  }
  for (const [k, t] of TILES) {
    await p.evaluate(([k, t]) => { const i = document.getElementById('timg'); i.src = '../assets/' + k + '.jpg'; i.style.objectPosition = '50% 52%'; tt.textContent = t; return i.decode(); }, [k, t]);
    await (await p.$('#tile')).screenshot({ path: `${OUT}/tile_${k}.jpg`, type: 'jpeg', quality: 88 });
  }
  await b.close();
})();
