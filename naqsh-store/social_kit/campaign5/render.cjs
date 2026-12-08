// Renders the 5-ring cinematic reel (1080x1920, 30fps) from cinema.html.
// Usage: node render.cjs            -> naqsh_5rings.mp4
//        node render.cjs --stills   -> a few preview frames only
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '../../products/catalog/out');
const RINGS = [
  { n: '70', name: 'خاتم الملك',   price: 299, c: 'rgba(200,50,58,.75)',  c2: '#ff8a7a' },
  { n: '30', name: 'خاتم الموج',   price: 199, c: 'rgba(50,110,220,.75)', c2: '#8fc0ff' },
  { n: '53', name: 'خاتم العسل',   price: 199, c: 'rgba(230,150,40,.75)', c2: '#ffd08a' },
  { n: '33', name: 'خاتم البلّور', price: 199, c: 'rgba(150,185,160,.6)', c2: '#d8efe0' },
  { n: '61', name: 'خاتم الشبكة',  price: 169, c: 'rgba(110,140,200,.6)', c2: '#c8d8ff' },
].map(r => ({ ...r, img: 'file://' + path.join(OUT, r.n + '.jpg') }));
const FPS = 30, stills = process.argv.includes('--stills');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.addInitScript(r => { window.RINGS = r; }, RINGS);
  await p.goto('file://' + path.join(__dirname, 'cinema.html'));
  await p.evaluate(() => window.ready());
  const total = await p.evaluate(() => window.TOTAL);
  if (stills) {
    for (const t of [1.5, 3.3, 4.9, 8.3, 11.7, 15.1, 18.5, 21.8]) {
      await p.evaluate(([t, f]) => window.render(t, f), [t, Math.round(t * FPS)]);
      await p.screenshot({ path: path.join(__dirname, `still_${t}.jpg`), type: 'jpeg', quality: 85 });
    }
    console.log('total', total); await b.close(); return;
  }
  const out = path.join(__dirname, 'naqsh_5rings.mp4');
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
