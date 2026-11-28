// Renders looping animated WebP banners/tiles/strips for the NAQSH storefront.
// usage: node render_motion.cjs [name ...]   (no args = all)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'); const path = require('path');
const OUT = path.join(__dirname, '..', 'motion'); fs.mkdirSync(OUT, { recursive: true });
const A = (k) => '../assets/' + k + '.jpg';
const FPS = 15, SECS = 4;

// banner text block sits on the right (RTL), over a dark gradient
const bannerTxt = (W, H) => ({ display: 'flex', right: Math.round(W * .07) + 'px', top: '0', bottom: '0', width: Math.round(W * .42) + 'px' });
const bannerShade = 'linear-gradient(270deg, #160d08 0%, #160d08 40%, rgba(22,13,8,0) 62%)';
const B = (img, pos, title, sub, cta, glow, extra = {}) => ({ w: 1280, h: 494, img: A(img), pos, origin: pos, shade: bannerShade,
  imgBox: { left: '0', top: '0', width: '60%', height: '100%' },
  title, sub, cta, tsize: title.length > 18 ? 50 : 58, ssize: 27, csize: 23, glow, mark: 76, txtBox: bannerTxt(1280, 494), ...extra });

const JOBS = {
  banner_w1: B('w1', '50% 48%', 'أصالةٌ تُطرَّزُ بالذهب', 'خواتم عقيق بحلقٍ منقوش', 'تسوّق الآن', { x: .3, y: .38, r: .3, c: '255,90,40', a: .55 }),
  banner_w2: B('w2', '50% 55%', 'عبقُ العود ونورُ العقيق', 'لكلِّ فصٍّ حكاية', 'تسوّق الآن', { x: .3, y: .5, r: .3, c: '255,170,60', a: .5 }, { smoke: { x: .3, y: .5 } }),
  banner_w6: B('w6', '50% 62%', 'جمرةٌ في حجر', 'يبدأ من 99 ريال', 'تسوّق الآن', { x: .32, y: .55, r: .3, c: '255,110,30', a: .6 }, { smoke: { x: .35, y: .3 } }),
  banner_w5: B('w5', '55% 40%', 'نقشٌ يحكي الصَّنعة', 'حلقٌ منقوش بعناية', 'تسوّق الآن', { x: .32, y: .35, r: .3, c: '255,180,80', a: .45 }),
  // square_photos tiles (350x200 ratio) — no text, the section adds the caption
  ...Object.fromEntries([['w1','50% 48%',{x:.5,y:.32,c:'255,90,40'}],['w2','50% 52%',{x:.5,y:.5,c:'255,170,60'}],['w3','55% 45%',{x:.6,y:.45,c:'140,180,255'}],
    ['w4','50% 52%',{x:.5,y:.45,c:'255,240,220'}],['w5','62% 40%',{x:.6,y:.3,c:'255,180,80'}],['w6','55% 62%',{x:.6,y:.55,c:'255,110,30'}]].map(([k,pos,g]) =>
    ['tile_' + k, { w: 700, h: 400, img: A(k), pos, origin: pos, shade: 'linear-gradient(transparent 55%,rgba(20,12,8,.6))', dust: 30, corners: false,
      glow: { ...g, r: .35, a: .45 }, zoom: [1.03, 1.1], smoke: k === 'w2' ? { x: .5, y: .5 } : (k === 'w6' ? { x: .62, y: .35 } : null) }])),
};
// thin strip (desktop 728x90 ratio) and mobile strip (390x195 ratio)
JOBS.strip = { w: 1456, h: 180, img: A('w6'), pos: '50% 60%', shade: 'linear-gradient(90deg,rgba(22,13,8,.97),rgba(22,13,8,.82) 50%,rgba(22,13,8,.97))',
  title: 'في كلِّ خاتمٍ حكاية', tsize: 60, cta: 'تسوّق الآن', csize: 24, dust: 40, corners: false, mark: 96, markAlign: 'center',
  txtBox: { display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '36px', left: '0', right: '0', top: '0', bottom: '0', justifyContent: 'center' } };
JOBS.strip_mobile = { w: 780, h: 390, img: A('w1'), pos: '50% 45%', shade: 'radial-gradient(ellipse at 50% 50%,rgba(22,13,8,.75),rgba(22,13,8,.95))',
  title: 'في كلِّ خاتمٍ حكاية', tsize: 64, cta: 'تسوّق الآن', csize: 26, dust: 40, mark: 90, markAlign: 'center',
  txtBox: { display: 'flex', alignItems: 'center', left: '0', right: '0', top: '0', bottom: '0' } };

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  for (const name of names) {
    const cfg = { ...JOBS[name] }; if (cfg.smoke === null) delete cfg.smoke;
    const p = await b.newPage({ viewport: { width: cfg.w, height: cfg.h } });
    await p.goto('file://' + path.join(__dirname, 'motion.html'));
    await p.evaluate((c) => window.setup(c), cfg);
    if (cfg.txtBox && cfg.txtBox.alignItems === 'center') await p.evaluate(() => { document.querySelectorAll('.c').forEach(e => e.style.alignSelf = 'center'); });
    const dir = fs.mkdtempSync('/tmp/claude-0/frames-');
    const n = FPS * SECS; const el = await p.$('#f');
    for (let i = 0; i < n; i++) { await p.evaluate((u) => window.render(u), i / n);
      await el.screenshot({ path: `${dir}/f${String(i).padStart(3, '0')}.png` }); }
    const out = `${OUT}/${name}.webp`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/f%03d.png`, '-c:v', 'libwebp_anim',
      '-loop', '0', '-q:v', '55', '-compression_level', '5', '-preset', 'picture', out]);
    // static first-frame fallback (jpg) and a gif-free poster
    fs.copyFileSync(`${dir}/f000.png`, `${OUT}/${name}_poster.png`);
    fs.rmSync(dir, { recursive: true });
    console.log(name, (fs.statSync(out).size / 1024).toFixed(0) + 'KB');
    await p.close();
  }
  await b.close();
})();
