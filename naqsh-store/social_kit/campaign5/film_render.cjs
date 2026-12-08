// Renders the 5-ring cinematic reel (1080x1920, 30fps) from cinema.html.
// Usage: node render.cjs            -> naqsh_5rings_film.mp4
//        node render.cjs --stills   -> a few preview frames only
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../../products/catalog/out_nat');
const RINGS = [
  { n: '70', name: 'خاتم الملك',   price: 299, fx: .53, fy: .32 },
  { n: '30', name: 'خاتم الموج',   price: 199, fx: .45, fy: .33 },
  { n: '53', name: 'خاتم العسل',   price: 199, fx: .47, fy: .33 },
  { n: '33', name: 'خاتم البلّور', price: 199, fx: .53, fy: .37 },
  { n: '61', name: 'خاتم الشبكة',  price: 169, fx: .48, fy: .37 },
].map(r => ({ ...r, img: 'file://' + path.join(OUT, r.n + '.jpg') }));
const FPS = 30, stills = process.argv.includes('--stills');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.addInitScript(r => { window.RINGS = r; }, RINGS);
  await p.goto('file://' + path.join(__dirname, 'film.html'));
  await p.evaluate(() => window.ready());
  const total = await p.evaluate(() => window.TOTAL);
  if (stills) {
    for (const t of [1.0, 2.6, 3.8, 4.8, 7.0, 9.0, 13.0, 19.6, 22.5, 24.5, 26.0, 28.0]) {
      await p.evaluate(([t, f]) => window.render(t, f), [t, Math.round(t * FPS)]);
      await p.screenshot({ path: path.join(__dirname, `fstill_${t}.jpg`), type: 'jpeg', quality: 85 });
    }
    console.log('total', total); await b.close(); return;
  }
  const out = path.join(__dirname, 'naqsh_5rings_film.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '18', '-c:a', 'aac', '-movflags', '+faststart', out]);
  const N = Math.round(total * FPS);
  for (let f = 0; f < N; f++) {
    await p.evaluate(([t, f]) => window.render(t, f), [f / FPS, f]);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('done', out, N, 'frames'); await b.close();
})();
