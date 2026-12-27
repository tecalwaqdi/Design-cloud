import { useEffect, useRef } from 'react'

/* النقطة المعيّنة مقياس الخط العربي، وكانت حركات المصاحف الأولى نقاطًا ملوّنة: صوت يُرى.
   كل رسم هنا يُحوَّل إلى شبكة معيّنات، ويُضاء منها بقدر ما أنجز الطالب. الأبيض نقطة كاملة والرمادي نقطة أصغر. */
const g = (v: number) => `rgb(${v},${v},${v})`, L = (d: string, w: number, c = '#fff') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, P = (d: string, c = '#fff') => `<path d="${d}" fill="${c}"/>`, C = (x: number, y: number, r: number, c = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const ART: Record<string, string> = {
  hand: L('M33 55V25', 10) + L('M47.500 50V12', 10) + L('M62 50V15', 10) + L('M76 56V29', 9) + L('M31 78 13 57', 11) + P('M28 53H81V70C81 88 70 97 55 97 42 97 33 92 29 80Z') + L('M38 68C50 60 62 61 74 66M36 78C50 72 58 76 66 88', 3, g(70)),
  eye: P('M2 50C20 18 80 18 98 50 80 82 20 82 2 50Z', g(120)) + C(50, 50, 25, '#000') + C(50, 50, 21) + C(50, 50, 10, '#000') + C(56, 43, 4.5) + L('M12 24 18 32M31 13 34 22M50 9V18M69 13 66 22M88 24 82 32', 4),
  ear: L('M27 58C15 36 28 7 55 7 80 7 88 34 76 52 67 65 66 70 63 80 59 95 43 96 37 85', 11) + L('M43 47C39 31 49 24 58 28 68 33 64 46 55 53 49 58 50 64 53 68', 8, g(170)),
  lips: P('M4 50C20 34 34 24 42 26 47 27 48 30 50 30 52 30 53 27 58 26 66 24 80 34 96 50 80 72 66 80 50 80 34 80 20 72 4 50Z') + P('M16 50C32 44 40 46 50 47 60 46 68 44 84 50 68 58 60 60 50 60 40 60 32 58 16 50Z', '#000'),
  bubble: P('M6 12H94V68H52L30 92V68H6Z') + P('M22 28H78V35H22ZM22 45H60V52H22Z', '#000'),
  crescent: C(46, 50, 42) + C(64, 42, 34, '#000') + P('M76 30 80 41 91 45 80 49 76 60 72 49 61 45 72 41Z'),
  star: P('M50 2 64 18 84 16 82 36 98 50 82 64 84 84 64 82 50 98 36 82 16 84 18 64 2 50 18 36 16 16 36 18Z', g(150)) + P('M50 20 59 41 80 50 59 59 50 80 41 59 20 50 41 41Z'),
  palm: L('M54 96C58 74 56 56 50 38', 8, g(170)) + L('M50 36C36 20 16 24 8 44M50 36C38 32 24 44 22 62M50 36C64 18 84 22 94 42M50 36C62 32 78 42 80 60M50 36C46 20 54 8 68 6', 7.5) + C(45, 44, 4.5, g(200)) + C(57, 44, 4.5, g(200)),
  dome: P('M12 96V62H88V96Z', g(140)) + P('M16 58C16 34 46 32 50 10 54 32 84 34 84 58Z') + P('M41 96V80C41 72 50 66 50 66 50 66 59 72 59 80V96Z', '#000') + C(50, 6, 4),
  lamp: L('M38 14C38 2 62 2 62 14', 4) + P('M34 18H66L72 30H28Z') + P('M24 34H76L68 80H32Z', g(110)) + P('M50 40C60 52 60 58 50 72 40 58 40 52 50 40Z') + P('M30 84H70L74 96H26Z'),
  book: P('M4 22C20 14 38 16 48 26V88C38 78 20 76 4 82Z') + P('M96 22C80 14 62 16 52 26V88C62 78 80 76 96 82Z', g(170)) + L('M14 36C24 33 32 34 39 38M14 50C24 47 32 48 39 52M61 38C68 34 76 33 86 36M61 52C68 48 76 47 86 50', 4, '#000'),
  pen: P('M70 4 96 30 44 82 18 56Z', g(180)) + P('M15 60 40 85 6 94Z') + L('M78 20 34 64', 4, '#000'),
  flower: [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="50" cy="24" rx="13" ry="21" transform="rotate(${a} 50 50)" fill="${a % 120 ? g(150) : '#fff'}"/>`).join('') + C(50, 50, 13, '#000') + C(50, 50, 9),
  minaret: P('M38 96V44H62V96Z', g(160)) + P('M30 36H70V45H30Z') + P('M40 34V24H60V34Z') + P('M38 22C38 14 50 12 50 1 50 12 62 14 62 22Z') + P('M45 66C45 60 50 57 50 57 50 57 55 60 55 66V78H45Z', '#000') + P('M26 90H74V97H26Z'),
  boat: P('M8 66H92L78 88H24Z') + P('M48 60V6C70 18 80 40 80 60Z', g(170)) + P('M42 60V22C28 34 20 48 18 60Z') + L('M4 96H96', 3, g(120)),
  mountain: P('M2 92 38 22 58 60 68 44 98 92Z', g(130)) + P('M38 22 50 45 41 40 34 48 27 43Z') + C(76, 20, 10),
  sun: C(50, 50, 22) + L('M50 4V16M50 84V96M4 50H16M84 50H96M17 17 26 26M74 74 83 83M83 17 74 26M26 74 17 83', 7, g(190)),
}
export const ZONE_ART: Record<string, string> = { tilawah: 'book', hifz: 'eye', recite: 'bubble', noorani: 'pen', voice: 'lips', makhraj: 'lips', sign: 'hand', dict: 'hand', aac: 'bubble', live: 'lamp', enrich: 'flower', achievements: 'star', suggestions: 'pen', learn: 'star' }

const memo = new Map<string, Promise<Float32Array>>()
const spot = (i: number, j: number) => [(i + .5 + (j % 2) * .5), (j + .5) / 2] as const
function sample(art: string, n: number) {
  const key = art + n, hit = memo.get(key); if (hit) return hit
  const p = new Promise<Float32Array>(ok => {
    const im = new Image(), k = 6, out = new Float32Array(n * n * 2)
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = n * k; const x = c.getContext('2d', { willReadFrequently: true })!; x.fillRect(0, 0, n * k, n * k); x.drawImage(im, 0, 0, n * k, n * k)
      const d = x.getImageData(0, 0, n * k, n * k).data
      for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) { const [px, py] = spot(i, j); let s = 0, m = 0; for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) { const u = Math.round(px * k + a), v = Math.round(py * k + b); if (u >= 0 && v >= 0 && u < n * k && v < n * k) { s += d[(v * n * k + u) * 4]; m++ } } out[j * n + i] = m ? s / m / 255 : 0 }
      ok(out)
    }
    im.onerror = () => ok(out)
    im.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * k}" height="${n * k}" viewBox="-2 -2 104 104">${ART[art] ?? ART.star}</svg>`)
  })
  memo.set(key, p); return p
}
/** رسم من معيّنات. fill: كم يُضاء منه من أسفل إلى أعلى */
export function Dots({ art, fill = 1, n = 30, label, className = '' }: { art: string; fill?: number; n?: number; label?: string; className?: string }) {
  const r = useRef<HTMLCanvasElement>(null), prev = useRef<{ v: Float32Array; lit: Float32Array } | null>(null)
  useEffect(() => {
    const c = r.current!, x = c.getContext('2d')!; let raf = 0, dead = false, last = () => {}
    sample(art, n).then(v => {
      if (dead) return
      const lit = new Float32Array(v.length), on: number[] = []; for (let q = v.length - 1; q >= 0; q--) if (v[q] > .12) on.push(q)
      on.slice(0, Math.round(on.length * Math.max(0, Math.min(1, fill)))).forEach(q => { lit[q] = 1 })
      const from = prev.current ?? { v: new Float32Array(v.length), lit: new Float32Array(v.length) }; prev.current = { v, lit }
      const still = matchMedia('(prefers-reduced-motion:reduce)').matches, t0 = performance.now()
      const draw = (t: number) => {
        const w = c.clientWidth, dpr = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * dpr)) c.width = c.height = Math.round(w * dpr)
        const s = getComputedStyle(c), A = s.getPropertyValue('--on') || '#fff', B = s.getPropertyValue('--off') || '#0003', p = c.width / (n + .5)
        x.clearRect(0, 0, c.width, c.height)
        for (const pass of [0, 1]) { x.fillStyle = pass ? A : B; x.beginPath()
          for (let j = 0; j < n * 2; j++) for (let i = 0; i < n; i++) { const q = j * n + i, d = (1 - j / (n * 2)) * 420 + i / n * 160, e = still ? 1 : Math.max(0, Math.min(1, (t - d) / 380)), k = 1 - (1 - e) ** 3, z = from.v[q] + (v[q] - from.v[q]) * k; if (z < .1 || (k > .5 ? lit[q] : from.lit[q]) !== pass) continue; const [a, b] = spot(i, j), h = p * .5 * .94 * Math.sqrt(z), X = a * p, Y = b * p; x.moveTo(X, Y - h); x.lineTo(X + h, Y); x.lineTo(X, Y + h); x.lineTo(X - h, Y) }
          x.fill() }
      }
      last = () => draw(1e6)
      const step = (t: number) => { draw(t - t0); if (!still && t - t0 < 1000) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step)
    })
    const ro = new ResizeObserver(() => last()), mo = new MutationObserver(() => last()); ro.observe(c); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-contrast', 'data-need', 'style'] })
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect() }
  }, [art, fill, n])
  return <canvas ref={r} className={'dots ' + className} width={2} height={2} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />
}
