// Visual effects only: aperture (logo + scene change), voice strands, foil burst. No audio logic here.
const TAU = Math.PI * 2;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

function fit(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}
function animate(ms, step) {
  return new Promise((done) => {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      step(t);
      t < 1 ? requestAnimationFrame(tick) : done();
    };
    requestAnimationFrame(tick);
  });
}

/* ---------- aperture ---------- */
// Eight blades tile everything outside an octagonal opening of radius r; `reach` is how far they extend.
function blades(ctx, cx, cy, r, rot, reach, line, tones) {
  const N = 8;
  const v = (i) => { const a = rot + (i * TAU) / N; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const d = (i) => { const a = rot + ((i + 0.5) * TAU) / N + Math.PI / 2; return [Math.cos(a) * reach, Math.sin(a) * reach]; };
  for (let i = 0; i < N; i++) {
    const a = v(i + 1), b = v(i + 2), da = d(i), db = d(i + 1);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(b[0] + db[0], b[1] + db[1]);
    ctx.lineTo(a[0] + da[0] + db[0], a[1] + da[1] + db[1]);
    ctx.lineTo(a[0] + da[0], a[1] + da[1]);
    ctx.closePath();
    ctx.fillStyle = tones[i % tones.length];
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0] + db[0], b[1] + db[1]);
    ctx.strokeStyle = i % 2 ? "#c5cad3" : "#b8862b";
    ctx.lineWidth = line;
    ctx.stroke();
  }
}

function drawMark(canvas, open) {
  const { ctx, w } = fit(canvas);
  const c = w / 2, R = w * 0.44;
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, R, 0, TAU);
  ctx.clip();
  blades(ctx, c, c, R * 0.5 * open, open * 1.1, w, 1.4, ["#80571a", "#9c6f20", "#b8862b", "#8d6420"]);
  ctx.restore();
  const metal = ctx.createLinearGradient(0, 0, w, w);
  [["#e2e5ea", 0], ["#858d9d", 0.45], ["#c5cad3", 0.7], ["#6d7586", 1]].forEach(([k, at]) => metal.addColorStop(at, k));
  ctx.beginPath();
  ctx.arc(c, c, R + 3, 0, TAU);
  ctx.strokeStyle = metal;
  ctx.lineWidth = 4;
  ctx.stroke();
}
export function openMark(canvas) {
  if (calm.matches) return drawMark(canvas, 1);
  drawMark(canvas, 0);
  animate(1800, (t) => drawMark(canvas, ease(t)));
}

// Closes the aperture over the screen, runs `swap`, then opens it again.
export async function shutter(canvas, swap) {
  if (calm.matches) return swap();
  const frame = (open) => {
    const { ctx, w, h } = fit(canvas);
    blades(ctx, w / 2, h / 2, Math.hypot(w, h) * 0.56 * open, open * 1.3, Math.hypot(w, h) * 2, 1.5, ["#0d1428", "#121b33", "#172241", "#101930"]);
  };
  await animate(520, (t) => frame(1 - ease(t)));
  swap();
  await animate(800, (t) => frame(ease(t)));
  fit(canvas);
}

/* ---------- strands that move with the voices ---------- */
export function strands(canvas, readLevel) {
  let level = 0, phase = 0, last = 0;
  const draw = (now) => {
    const dt = Math.min(50, now - last);
    last = now;
    level += (readLevel() - level) * 0.08;
    phase += dt * (0.00022 + level * 0.0011);
    const { ctx, w, h } = fit(canvas);
    const N = 16, mid = h * 0.5, amp = h * (0.05 + level * 0.15);
    for (let i = 0; i < N; i++) {
      const k = i / (N - 1);
      ctx.beginPath();
      for (let x = 0; x <= w + 12; x += 12) {
        const u = x / w;
        const pinch = 0.35 + 0.65 * Math.sin(u * Math.PI + phase * 0.7) ** 2;
        const y = mid + (k - 0.5) * h * 0.3 * pinch
          + Math.sin(u * 4.2 + phase * 3 + k * 2.4) * amp
          + Math.sin(u * 9 - phase * 4 + k * 4) * amp * 0.3;
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = i % 3 === 1 ? "#c5cad3" : "#b8862b";
      ctx.globalAlpha = (0.1 + 0.22 * Math.sin(k * Math.PI)) * (1 + level * 0.9);
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  if (calm.matches) {
    draw(0);
    addEventListener("resize", () => draw(0));
    return;
  }
  const loop = (now) => { draw(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}

/* ---------- foil ---------- */
export function foil(canvas) {
  if (calm.matches) return;
  const tones = ["#b8862b", "#d29c3a", "#80571a", "#c5cad3", "#858d9d"];
  const W = canvas.clientWidth, H = canvas.clientHeight;
  const bits = Array.from({ length: 110 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, v = 380 + Math.random() * 640;
    return { x: W / 2, y: H * 0.47, vx: Math.cos(a) * v * 0.72, vy: Math.sin(a) * v, s: 4 + Math.random() * 7, spin: 3 + Math.random() * 9, turn: Math.random() * TAU, c: tones[i % tones.length] };
  });
  const SEC = 2.5;
  animate(SEC * 1000, (t) => {
    const { ctx } = fit(canvas);
    const s = t * SEC, drag = (1 - Math.exp(-1.7 * s)) / 1.7;
    ctx.globalAlpha = Math.min(1, (1 - t) * 3);
    for (const b of bits) {
      ctx.save();
      ctx.translate(b.x + b.vx * drag, b.y + b.vy * drag + 150 * s * s);
      ctx.rotate(b.turn + s * b.spin * 0.4);
      ctx.scale(1, Math.cos(b.turn + s * b.spin)); // tumbling foil catches the light
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s, b.s, b.s * 2);
      ctx.restore();
    }
  }).then(() => fit(canvas));
}
