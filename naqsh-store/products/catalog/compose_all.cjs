// node compose_all.cjs [n,n,...]  -> catalog/out/NN.jpg (1600² store image)
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const SP = '/tmp/claude-0/-home-user-Design-cloud/7d823bd9-a200-52c5-9cec-60b3cdcf4cef/scratchpad';
const specs = JSON.parse(fs.readFileSync(path.join(__dirname, 'specs.json'), 'utf8'));
const PAL = {
  red:   { glow1: 'rgba(196,64,40,.50)', glow2: 'rgba(90,20,14,.28)', b1: '#2a0f0c', b2: '#160806', b3: '#070303', stone: '#A8321E' },
  honey: { glow1: 'rgba(214,140,48,.48)', glow2: 'rgba(110,52,20,.26)', b1: '#2a170c', b2: '#170c06', b3: '#080403', stone: '#C9671E' },
  amber: { glow1: 'rgba(214,140,48,.48)', glow2: 'rgba(110,52,20,.26)', b1: '#2a170c', b2: '#170c06', b3: '#080403', stone: '#C9671E' },
  blue:  { glow1: 'rgba(64,104,170,.55)', glow2: 'rgba(24,40,72,.25)', b1: '#101a2e', b2: '#0a1020', b3: '#05070d', stone: '#2F5DA8' },
  sky:   { glow1: 'rgba(130,165,210,.45)', glow2: 'rgba(40,60,90,.25)', b1: '#16202d', b2: '#0c121b', b3: '#05070b', stone: '#9DB6D8' },
  black: { glow1: 'rgba(150,150,175,.30)', glow2: 'rgba(50,50,70,.20)', b1: '#1a1a22', b2: '#0e0e14', b3: '#050507', stone: '#2a2a33' },
  green: { glow1: 'rgba(70,140,100,.45)', glow2: 'rgba(20,60,40,.25)', b1: '#0f1f18', b2: '#08120d', b3: '#030605', stone: '#3E7A5A' },
  purple:{ glow1: 'rgba(150,100,190,.45)', glow2: 'rgba(60,30,90,.25)', b1: '#1d1428', b2: '#100b17', b3: '#060408', stone: '#8B6BB5' },
  moss:  { glow1: 'rgba(185,160,115,.40)', glow2: 'rgba(80,65,40,.22)', b1: '#1f1b15', b2: '#120f0b', b3: '#060504', stone: '#9C8F78' },
  gold:  { glow1: 'rgba(214,170,80,.50)', glow2: 'rgba(110,70,20,.26)', b1: '#2a1e0c', b2: '#171006', b3: '#080503', stone: '#C8A052' },
};
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
const pad = (n) => String(n).padStart(2, '0');
const drive = (n) => path.join(SP, 'drive_in', fs.readdirSync(path.join(SP, 'drive_in')).find(f => f.startsWith(pad(n) + '_')));
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 1600, height: 1600 } });
  for (const [k, s] of Object.entries(specs)) {
    const n = +k; if (only && !only.includes(n)) continue;
    const [name, pal, , , , , mode] = s;
    const out = path.join(OUT, pad(n) + '.jpg');
    if (mode === 'ready') { fs.copyFileSync(path.join(__dirname, '..', n === 30 ? 'new_blue/naqsh_blue_store.jpg' : 'new_amber/naqsh_amber_store.jpg'), out); console.log(pad(n), 'ready'); continue; }
    let img, ring;
    const full = { width: '1600px', height: '2133px', left: '0px', top: '-180px' };
    if (mode === 'cut') { img = path.join(SP, 'cut', pad(n) + '.png'); ring = full; }
    else if (mode === 'lighten') { img = drive(n); ring = { ...full, mixBlendMode: 'lighten', filter: 'none' }; }
    else { img = drive(n); ring = { left: '120px', top: '120px', width: '1360px', height: '1360px', objectFit: 'cover', objectPosition: '50% 40%', outline: '2px solid rgba(214,177,106,.65)', outlineOffset: '10px', filter: 'drop-shadow(0 30px 50px rgba(0,0,0,.6))' }; }
    await p.goto('file://' + path.join(__dirname, '..', 'compose.html'));
    await p.evaluate((o) => window.setup(o), { w: 1600, h: 1600, fi: 36, bs: 40, dust: 90, gx: '50%', gy: '40%', pal: PAL[pal], img: 'file://' + img, ring, brand: { top: '70px', right: '76px' }, name: '', sub: '' });
    if (mode !== 'cut') await p.evaluate(() => { document.querySelector('.floor').style.zIndex = 1; document.querySelector('.frame').style.zIndex = 2; document.getElementById('brand').style.zIndex = 3; });
    await p.waitForTimeout(150);
    await p.screenshot({ path: out, type: 'jpeg', quality: 86 });
    console.log(pad(n), mode, Math.round(fs.statSync(out).size / 1024) + 'KB');
  }
  await b.close();
})();
