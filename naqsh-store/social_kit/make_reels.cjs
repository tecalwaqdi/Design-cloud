// Renders 9:16 product reels (8s, 30fps) from reel.html with ffmpeg. Usage: node make_reels.cjs 70 35 ...
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const rep = JSON.parse(fs.readFileSync(path.join(__dirname, '../products/catalog/reprice.json')));
const byN = {}; rep.forEach(r => byN[String(r[0]).padStart(2, '0')] = { name: r[2].replace(/^خاتم\s+/, ''), price: r[4] });
const FPS = 30, SEC = 8, outDir = path.join(__dirname, 'reels');
fs.mkdirSync(outDir, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.join(__dirname, 'reel.html'));
  await p.evaluate(() => document.fonts.ready);
  for (const arg of process.argv.slice(2)) {
    const n = arg.padStart(2, '0'), d = byN[n];
    const img = 'file://' + path.join(__dirname, '../products/catalog/out', n + '.jpg');
    await p.evaluate(o => window.set(o), { img, title: d.name, price: d.price });
    const out = path.join(outDir, `reel_${n}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
      '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-shortest',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-c:a', 'aac', '-movflags', '+faststart', out]);
    for (let f = 0; f < FPS * SEC; f++) {
      await p.evaluate(ms => window.seek(ms), f * 1000 / FPS);
      const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('done', out);
  }
  await b.close();
})();
