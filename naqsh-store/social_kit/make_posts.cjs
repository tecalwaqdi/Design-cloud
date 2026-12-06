const { chromium } = require('playwright'); const path = require('path'); const fs=require('fs');
const R = JSON.parse(fs.readFileSync(path.join(__dirname,'../products/catalog/reprice.json'),'utf8'));
const by = {}; R.forEach(r => by[+r[0]] = { name: r[2].replace('خاتم ',''), price: r[4] });
const img = n => 'file://' + path.join(__dirname, '../products/catalog/out', String(n).padStart(2,'0') + '.jpg');
const P = 'باقي قطعة واحدة فقط';
const single = n => ({ img: img(n), kick: 'خاتم', title: by[n].name, price: by[n].price, pill: P });
const grid = (ns, kick, title, pill) => ({ grid: ns.map(n => ({ img: img(n), price: by[n].price })), kick, title, pill });
const J = [
  grid([27,30,35,53], 'افتتاح متجر نقش', 'خواتم عقيق رجالية', 'كل خاتم قطعة واحدة'),
  single(70), single(35), single(30),
  grid([35,68,17,7], 'تشكيلة', 'عقيق أسود', 'من 99 ر.س'),
  single(43), single(76), single(21), single(22),
  grid([27,70,67,62], 'تشكيلة', 'خواتم النخبة', 'قطعة واحدة من كل تصميم'),
  single(18), single(53), single(64), single(67)];
(async () => { const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (let i = 0; i < J.length; i++) { await p.goto('file://' + path.join(__dirname, 'post.html')); await p.evaluate(o => window.set(o), J[i]); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(__dirname, 'schedule', 'd' + String(i+1).padStart(2,'0') + '.jpg'), type: 'jpeg', quality: 88 }); }
  await b.close(); })();
