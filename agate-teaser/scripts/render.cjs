// Renders teaser.html frame by frame and pipes JPEG frames into ffmpeg.
// usage: node render.cjs <out.mp4> [fps] [stillTimes comma list -> PNGs instead]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

(async () => {
  const out = process.argv[2];
  const fps = Number(process.argv[3] || 30);
  const stills = process.argv[4];
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.goto('file://' + path.join(__dirname, process.env.PAGE||'teaser.html'));
  await page.evaluate(() => window.ready);
  if (stills) {
    for (const s of stills.split(',')) {
      await page.evaluate((t) => window.render(t), Number(s));
      await page.screenshot({ path: `${out}_${s}.jpg`, type: 'jpeg', quality: 80 });
    }
    await browser.close();
    return;
  }
  const END = await page.evaluate(() => window.END);
  const n = Math.round(END * fps);
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'ignore', 'inherit'] });
  for (let i = 0; i < n; i++) {
    await page.evaluate((t) => window.render(t), i / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 90 === 0) console.log(`frame ${i}/${n}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  await browser.close();
})();
