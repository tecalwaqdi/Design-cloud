/* مجسّم الشقق: كل شقة كتلة مستقلة، المتاحة منها مضيئة. الاتجاهات: +x شرق، +z جنوب. */
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BoxGeometry, PlaneGeometry, CylinderGeometry, IcosahedronGeometry, ExtrudeGeometry, Shape, MeshStandardMaterial, MeshBasicMaterial, DirectionalLight, HemisphereLight, PointLight, Color, Vector2, Vector3, Raycaster, PCFShadowMap, ACESFilmicToneMapping, SRGBColorSpace, CanvasTexture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const FH = 3.3, PARK = 3.5, mix = (a, b, k) => a + (b - a) * k, C = h => new Color(h);
const DAY = { wall: C('#f3ecdf'), on: C('#ff7f4c'), sel: C('#ff5a1f'), slab: C('#cfc4b2'), dark: C('#4a2a2a'), glass: C('#6f6a70'), glassOn: C('#fff0d8'), base: C('#f6f1e7'), road: C('#b7aa9c'), green: C('#7d8f5c'), sky: C('#ffffff'), gnd: C('#d8c8b2'), sun: C('#fff1dc') };
const NIGHT = { wall: C('#8f7676'), on: C('#c98468'), sel: C('#ff8a52'), slab: C('#775a5b'), dark: C('#2a1618'), glass: C('#3a2a30'), glassOn: C('#ffc27a'), base: C('#5c2f33'), road: C('#3a1c20'), green: C('#5b6a45'), sky: C('#d2aeb8'), gnd: C('#6b3438'), sun: C('#cdb9e6') };

export function createModel(canvas, tagBox, { calm = false, onPick = () => {}, onHover = () => {}, tag = () => '' } = {}) {
  const small = matchMedia('(max-width:760px)').matches;
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.shadowMap.autoUpdate = false;
  gl.toneMapping = ACESFilmicToneMapping; gl.outputColorSpace = SRGBColorSpace;
  const scene = new Scene(), cam = new PerspectiveCamera(26, 1, 1, 400), ray = new Raycaster();
  const hemi = new HemisphereLight('#fff', '#d8c8b2', 1.5), sun = new DirectionalLight('#fff1dc', 3.2), lobby = new PointLight('#ffb36b', 0, 34, 1.6);
  sun.position.set(34, 46, 30); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 5, far: 130 }); lobby.position.set(0, 2.4, 0);
  scene.add(hemi, sun, lobby);
  const std = (o = {}) => new MeshStandardMaterial({ roughness: .86, ...o });
  const M = { slab: std(), dark: std({ roughness: .5 }), base: std(), road: std(), green: std({ flatShading: true }), lamp: new MeshBasicMaterial({ color: '#ffb36b' }), line: new MeshBasicMaterial({ color: '#f6f1e7' }), car: std({ color: '#a52a2c', roughness: .35 }), car2: std({ color: '#e9e2d6', roughness: .35 }), tire: std({ color: '#1c0d0f' }), mark: std({ color: '#8c3033', roughness: .5 }) };
  const box = (w, h, d, x = 0, y = 0, z = 0) => new BoxGeometry(w, h, d).translate(x, y, z);
  const add = (p, g, m, cast = true, recv = true) => { const o = new Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; p.add(o); return o; };
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

  let root = null, B = null, floors = [], apts = new Map(), hits = [], cars = [], W = 20, D = 27, top = 20;
  let lit = new Set(), sel = null, hov = null, cut = null, th = .78, thT = .78, ph = .36, phT = .36, night = 0, nightT = 0, vel = 0, dist = 80, distT = 80, lookY = 8, lookT = 8, idle = 0, live = false, raf = 0, last = 0, shadows = 3;

  function shrub(r, x, y, z, s) { const g = new IcosahedronGeometry(s, 0); g.rotateY(r() * 3); g.scale(1, .8 + r() * .5, 1); return g.translate(x, y, z); }
  function tree(p, x, z, r) {
    const h = 2 + r() * 1.2; add(p, new CylinderGeometry(.12, .18, h, 6).translate(x, h / 2, z), M.dark);
    add(p, mergeGeometries([shrub(r, x, h + .8, z, 1.35), shrub(r, x + .7, h + .3, z + .4, .9), shrub(r, x - .6, h + .4, z - .5, .95)]), M.green);
  }
  function car(p, m) {
    const g = new Group(); add(g, new RoundedBoxGeometry(4.1, .75, 1.75, 2, .25).translate(0, .72, 0), m, false); add(g, new RoundedBoxGeometry(2.1, .62, 1.5, 2, .25).translate(-.15, 1.3, 0), M.dark, false);
    for (const [x, z] of [[1.25, .8], [-1.25, .8], [1.25, -.8], [-1.25, -.8]]) add(g, new CylinderGeometry(.36, .36, .22, 12).rotateX(Math.PI / 2).translate(x, .36, z), M.tire, false);
    p.add(g); return g;
  }
  /* نوافذ وشرفات وجه واحد؛ face: s n e w */
  function face(out, f, a, b, at, front, r) {
    const len = b - a, n = Math.max(1, Math.round(len / 3.6)), step = len / n, ew = f === 'e' || f === 'w', sg = f === 's' || f === 'e' ? 1 : -1;
    const put = (list, w, h, d, u, y, off) => list.push(ew ? box(d, h, w, at + sg * off, y, u) : box(w, h, d, u, y, at + sg * off));
    for (let i = 0; i < n; i++) {
      const u = a + step * (i + .5), bal = front && i % 2 === (n > 2 ? 1 : 0), w = bal ? 2.1 : 1.35, h = bal ? 2.35 : 1.6, y = bal ? 1.4 : 1.7;
      put(out.frame, w + .22, h + .22, .1, u, y, .02); put(out.glass, w, h, .1, u, y, .06); put(out.frame, .07, h, .1, u, y, .09);
      if (bal) {
        const bw = Math.min(step - .3, 3.3); put(out.slab, bw, .16, 1.15, u, .12, .6); put(out.slab, bw, .5, .3, u, .42, 1.08); put(out.lamp, bw - .2, .05, .05, u, 2.86, .1);
        for (let k = 0; k < 6; k++) { const v = u - bw / 2 + .3 + k * (bw - .6) / 5; out.green.push(ew ? shrub(r, at + sg * 1.08, .82, v, .27 + r() * .13) : shrub(r, v, .82, at + sg * 1.08, .27 + r() * .13)); }
      }
    }
  }
  function build(b) {
    if (root) { scene.remove(root); root.traverse(o => { o.geometry?.dispose(); }); for (const a of apts.values()) { a.wall.dispose(); a.glass.dispose(); } }
    root = new Group(); scene.add(root); floors = []; apts = new Map(); hits = []; cars = []; tagBox.replaceChildren(); B = b; cut = null; sel = hov = null;
    const r = seeded(7 + b.key.length * 31), P = b.plan; [W, D] = P.size; const fr = P.front, X = v => (v - .5) * W, Z = v => (v - .5) * D;
    /* القاعدة والشوارع */
    const bw = W + 17, bd = D + 17; add(root, new RoundedBoxGeometry(bw, 1.4, bd, 3, .35).translate(0, -.72, 0), M.base);
    const roadE = fr.includes('e'), roadS = fr.includes('s');
    if (roadS) { add(root, box(bw - .8, .05, 4.6, 0, .02, D / 2 + 5.4), M.road, false); for (let i = -4; i < 5; i++) add(root, box(1.7, .03, .14, i * 4.1, .06, D / 2 + 5.4), M.line, false, false); }
    if (roadE) { add(root, box(4.6, .06, bd - .8, W / 2 + 5.4, .02, 0), M.road, false); for (let i = -5; i < 6; i++) if (!roadS || i * 4.1 < D / 2 + 2) add(root, box(.14, .03, 1.7, W / 2 + 5.4, .07, i * 4.1), M.line, false, false); }
    for (let i = 0; i < 5; i++) { tree(root, -W / 2 - 4.2 - r(), -D / 2 + 1 + i * (D / 4.4), r); if (i < 4) tree(root, -W / 2 + 2 + i * (W / 3.4), -D / 2 - 4.4 - r(), r); }
    if (roadE) for (let i = 0; i < 3; i++) tree(root, W / 2 + 2, -D / 2 + 3 + i * (D / 2.7), r);
    if (roadS) for (let i = 0; i < 2; i++) tree(root, -W / 2 + 3 + i * (W / 1.5), D / 2 + 2.1, r);
    if (roadS) { const c = car(root, M.car); c.position.z = D / 2 + 6.5; cars.push({ g: c, ax: 'x', lim: bw / 2 - 3, v: 3.2, p: -bw / 2 + 4, dir: 1 }); }
    if (roadE) { const c = car(root, M.car2); c.rotation.y = Math.PI / 2; c.position.x = W / 2 + 4.3; cars.push({ g: c, ax: 'z', lim: bd / 2 - 3, v: 2.6, p: 2, dir: -1 }); }
    /* المواقف والأعمدة والمدخل */
    const cols = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = X(.04 + i * .92 / 3), z = Z(.03 + j * .94 / 4); cols.push(box(.55, PARK, .55, x, PARK / 2, z)); }
    add(root, mergeGeometries(cols), M.slab); add(root, box(W * .26, PARK, D * .3, 0, PARK / 2, 0), M.slab); add(root, box(W * .27, 2.3, .2, 0, 1.2, D * .15 + .05), M.lamp, false, false); add(root, box(.2, 2.3, D * .2, W * .13 + .05, 1.2, 0), M.lamp, false, false);
    for (const [x, z] of [[.8, .84], [.2, .8], [.82, .3]]) { const c = car(root, r() > .5 ? M.car2 : M.dark); c.position.set(X(x), 0, Z(z)); c.rotation.y = Math.PI / 2; }
    add(root, box(W + .5, .34, D + .5, 0, PARK + .02, 0), M.slab);
    /* لافتة الشعار */
    const sign = [[0, 60, 25, 0, 44, 190], [0, 202, 202, 0, 44, 245], [0, 263, 263, 0, 44, 345], [67, 20, 0, 0, 42, 143], [67, 155, 155, 0, 42, 345], [132, 67, 92, 0, 43, 225], [132, 235, 235, 0, 43, 345], [197, 103, 127, 0, 43, 187], [197, 202, 202, 0, 43, 255], [197, 273, 273, 0, 43, 345]].map(([x, l, rr, , w, bt]) => { const s = new Shape([[x, -l], [x + w, -rr], [x + w, -bt], [x, -bt]].map(p => new Vector2(...p))); return new ExtrudeGeometry(s, { depth: 26, bevelEnabled: false }); });
    const sg = add(root, mergeGeometries(sign), M.mark); sg.scale.setScalar(.0092); sg.position.set(roadE ? W / 2 + .4 : -W / 2, 3.35, D / 2 + 1.7); sg.rotation.y = Math.PI / 4 * (roadE ? 1 : 0);
    /* الأدوار */
    P.floors.forEach((fl, i) => {
      const g = new Group(), y = PARK + .2 + i * FH; root.add(g); const F = { g, f: fl.f, y, cur: calm ? 0 : 26 + i * 9, tgt: 0, delay: calm ? 0 : i * .12 }; floors.push(F);
      const roof = fl.roof, ins = roof ? .055 : 0;
      add(g, box(W * .13, FH - .3, D * .5, 0, FH / 2, 0), M.slab);
      for (const c of fl.cells) {
        let [x0, z0, x1, z1] = c.r; const gap = .1, ax = mix(0, 1, x0), id = c.id, n0 = z0 === 0, s1 = z1 === 1, w0 = x0 === 0, e1 = x1 === 1;
        x0 = X(x0 + (w0 ? ins : 0)) + gap; x1 = X(x1 - (e1 ? ins : 0)) - gap; z0 = Z(z0 + (n0 ? ins : 0)) + gap; z1 = Z(z1 - (s1 ? ins : 0)) - gap;
        const a = new Group(), h = FH - .34, wall = std(), glass = std({ roughness: .25, metalness: .1, emissive: C('#ff9b45'), emissiveIntensity: 0 });
        const body = add(a, box(x1 - x0, h, z1 - z0, (x0 + x1) / 2, h / 2 + .16, (z0 + z1) / 2), wall), out = { frame: [], glass: [], slab: [], green: [], lamp: [] };
        if (s1) face(out, 's', x0, x1, z1, fr.includes('s'), r); if (n0) face(out, 'n', x0, x1, z0, fr.includes('n'), r); if (e1) face(out, 'e', z0, z1, x1, fr.includes('e'), r); if (w0) face(out, 'w', z0, z1, x0, fr.includes('w'), r);
        add(a, mergeGeometries(out.frame), M.dark, false); add(a, mergeGeometries(out.glass), glass, false); if (out.slab.length) add(a, mergeGeometries(out.slab), M.slab); if (out.green.length) add(a, mergeGeometries(out.green), M.green); if (out.lamp.length) add(a, mergeGeometries(out.lamp), M.lamp, false, false);
        g.add(a); const dir = new Vector3(w0 && !e1 ? -1 : e1 && !w0 ? 1 : 0, 0, s1 && !n0 ? 1 : n0 && !s1 ? -1 : 0).normalize();
        const A = { id, a, wall, glass, F, dir, on: 0, s: 0, free: !!c.free, mid: new Vector3((x0 + x1) / 2, FH, (z0 + z1) / 2) }; body.userData.A = A; hits.push(body); apts.set(id, A);
        if (A.free) { const t = document.createElement('button'); t.className = 'tag'; t.dataset.u = id; t.innerHTML = tag(id); t.tabIndex = -1; tagBox.append(t); A.t = t; }
      }
      F.lid = [add(g, box(W + (roof ? -.6 : .36), .3, D + (roof ? -.6 : .36), 0, FH - .02, 0), M.slab)];
      if (roof) { F.lid.push(add(g, mergeGeometries([box(W * .3, 1.7, D * .24, 0, FH + .9, 0), box(2, 1, 1.4, -W * .3, FH + .6, -D * .25), box(2, 1, 1.4, -W * .3, FH + .6, -D * .1), box(1.6, 1.5, 1.6, W * .3, FH + .8, -D * .3)]), M.slab)); }
    });
    top = PARK + P.floors.length * FH; frame(); shadows = 200; paint(1);
  }
  /* كم يلزم أن تبتعد الكاميرا ليظهر المبنى كاملًا */
  function frame() {
    const asp = cam.aspect, H = cut === null ? top + 6 : 11, w = Math.hypot(W + 12, D + 12) * (cut === null ? .86 : .8), t = Math.tan(cam.fov * Math.PI / 360);
    distT = Math.max((H + w * .5) / (2 * t), w * (asp < 1 ? .86 : .98) / (2 * t * asp)) + 10; const F = floors.find(f => f.f === cut); lookT = F ? F.y - 1 : top * .38; phT = F ? .86 : .34;
  }
  const tmp = new Color();
  function paint(k) {
    const m = (a, b) => tmp.copy(DAY[a]).lerp(NIGHT[b || a], night);
    for (const n of ['slab', 'dark', 'base', 'road', 'green']) M[n].color.copy(m(n));
    hemi.color.copy(m('sky')); hemi.groundColor.copy(m('gnd')); hemi.intensity = mix(1.7, 1.5, night); sun.color.copy(m('sun')); sun.intensity = mix(3.1, 1.5, night); lobby.intensity = mix(0, 260, night); M.lamp.color.set('#ffb36b').multiplyScalar(mix(1, 1.5, night)); gl.toneMappingExposure = mix(1.02, 1.12, night);
    let moving = false;
    for (const A of apts.values()) {
      const on = lit.has(A.id) ? 1 : 0, s = sel === A.id ? 1 : hov === A.id && on ? .35 : 0; if (Math.abs(A.on - on) + Math.abs(A.s - s) > .004) moving = true;
      A.on += (on - A.on) * k; A.s += (s - A.s) * k; A.a.position.copy(A.dir).multiplyScalar(A.s * 3.4);
      A.wall.color.copy(m('wall')).lerp(new Color().copy(DAY.on).lerp(NIGHT.on, night), A.on).lerp(new Color().copy(DAY.sel).lerp(NIGHT.sel, night), A.s);
      A.glass.color.copy(m('glass')).lerp(new Color().copy(DAY.glassOn).lerp(NIGHT.glassOn, night), A.on); A.glass.emissiveIntensity = A.on * mix(.12, 1.5, night);
    }
    return moving;
  }
  const v = new Vector3();
  function tags() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const A of apts.values()) if (A.t) {
      const show = lit.has(A.id) && (sel === A.id || (cut === A.F.f && !sel)) && Math.abs(A.F.cur) < 1; A.t.classList.toggle('on', show); A.t.tabIndex = show ? 0 : -1; if (!show) continue;
      v.copy(A.mid); v.x += A.a.position.x; v.z += A.a.position.z; v.y += A.F.y + A.F.cur - (cut === null ? FH * .4 : 0); v.project(cam);
      A.t.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`;
    }
  }
  function loop(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; const k = calm ? 1 : 1 - Math.exp(-dt * 7);
    if (!calm) { idle += dt; if (!down) { thT += vel * dt; vel *= Math.exp(-dt * 3); if (idle > 2.5 && !sel && cut === null) thT += dt * .11; } }
    th += (thT - th) * (calm ? 1 : 1 - Math.exp(-dt * 10)); ph += (phT - ph) * k; dist += (distT - dist) * k; lookY += (lookT - lookY) * k; night += (nightT - night) * (calm ? 1 : 1 - Math.exp(-dt * 3.2));
    for (const F of floors) { if (F.delay > 0) { F.delay -= dt; continue; } if (Math.abs(F.cur - F.tgt) > .01) { F.cur += (F.tgt - F.cur) * (calm ? 1 : 1 - Math.exp(-dt * 5.5)); shadows = Math.max(shadows, 2); } F.g.position.y = F.y + F.cur; F.g.visible = F.cur < 24 || !F.tgt; }
    for (const F of floors) F.g.position.y = F.y + F.cur;
    if (paint(k)) shadows = Math.max(shadows, 2);
    if (!calm) for (const c of cars) { c.p += c.v * c.dir * dt; if (Math.abs(c.p) > c.lim) { c.p = c.lim * Math.sign(c.p); c.dir *= -1; c.turn = 1; } c.g.position[c.ax] = c.p; c.g.scale.x = 1; }
    cam.position.set(Math.sin(th) * Math.cos(ph) * dist, lookY + Math.sin(ph) * dist, Math.cos(th) * Math.cos(ph) * dist); cam.lookAt(0, lookY, 0);
    if (shadows > 0) { gl.shadowMap.needsUpdate = true; shadows--; }
    cam.updateMatrixWorld(); gl.render(scene, cam); tags(); if (live && !calm) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (live && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  /* بلا حركة: نرسم إطارًا واحدًا عند كل تغيير */
  const once = () => { shadows = 2; kick(); };

  let down = null; const at = e => { const q = canvas.getBoundingClientRect(); ray.setFromCamera(new Vector2((e.clientX - q.left) / q.width * 2 - 1, 1 - (e.clientY - q.top) / q.height * 2), cam); return ray.intersectObjects(hits.filter(h => h.parent.parent.visible && h.userData.A.F.cur < 1), false)[0]?.object.userData.A; };
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: thT, lx: e.clientX, lt: e.timeStamp, far: 0 }; vel = 0; idle = 0; });
  addEventListener('pointermove', e => {
    if (down) { const dx = e.clientX - down.x; down.far = Math.max(down.far, Math.hypot(dx, e.clientY - down.y)); if (down.far > 5) { thT = down.t - dx * .0085; vel = -(e.clientX - down.lx) * .0085 / Math.max(.008, (e.timeStamp - down.lt) / 1000); vel = Math.max(-3, Math.min(3, vel)); down.lx = e.clientX; down.lt = e.timeStamp; idle = 0; kick(); } }
    else if (e.pointerType === 'mouse' && e.target === canvas) { const A = at(e), id = A && lit.has(A.id) ? A.id : null; canvas.style.cursor = id ? 'pointer' : 'grab'; if (id !== hov) { hov = id; onHover(id); once(); } }
  });
  addEventListener('pointerup', e => { if (down && down.far <= 6 && e.target === canvas) { const A = at(e); if (A) onPick(A.id, lit.has(A.id)); } down = null; });
  addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); thT += d * .35; idle = 0; once(); } });
  tagBox.addEventListener('click', e => { const t = e.target.closest('[data-u]'); if (t) onPick(t.dataset.u, true); });
  const fit = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.setViewOffset(w, h, w * (w < 600 ? .07 : .04), 0, w, h); cam.updateProjectionMatrix(); if (B) frame(); once(); };
  new ResizeObserver(fit).observe(canvas); fit();

  return {
    show(b) { build(b); dist = distT; lookY = lookT; once(); },
    light(ids) { lit = new Set(ids); once(); },
    cut(f) { cut = f; sel = null; for (const F of floors) for (const l of F.lid) l.visible = F.f !== f; for (const F of floors) F.tgt = f !== null && F.f > f ? 26 : 0; frame(); idle = 0; once(); },
    select(id) { sel = id; const A = apts.get(id); if (A) { if (cut !== null && cut !== A.F.f) { cut = null; for (const F of floors) { F.tgt = 0; for (const l of F.lid) l.visible = true; } frame(); } const want = Math.atan2(A.dir.x, A.dir.z) + .22; thT += Math.atan2(Math.sin(want - thT), Math.cos(want - thT)); } idle = 0; once(); },
    hover(id) { if (hov !== id) { hov = id; once(); } },
    night(n) { nightT = n ? 1 : 0; once(); },
    turn(d) { thT += d; idle = 0; once(); },
    run(x) { if (x === live) return; live = x; if (x) { shadows = 3; kick(); } else if (raf) { cancelAnimationFrame(raf); raf = 0; } },
    get cut_() { return cut; }, get theta() { return th; },
  };
}
