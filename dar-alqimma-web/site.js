const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Number(n || 0).toLocaleString('en-US'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n < 11 ? `${n} ${few}` : `${n} ${many}`;
const flats = n => plural(n, 'شقة واحدة', 'شقتان', 'شقق', 'شقة'), rooms = n => plural(n, 'غرفة', 'غرفتان', 'غرف', 'غرفة'), baths = n => plural(n, 'حمّام', 'حمّامان', 'حمّامات', 'حمّامًا');
const FL = ['الأرضي', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];

const D = await (await fetch('data.json')).json(), bld = id => D.buildings.find(b => b.id === id), of = id => D.units.filter(u => u.b === id);
const unit = id => D.units.find(u => u.id === id), floorOf = u => bld(u.b).plan.floors.find(f => f.f === u.floor), floor = u => floorOf(u).roof ? 'الملحق' : `الدور ${floorOf(u).name}`;
const price = u => u.price ? `${num(u.price)} ${D.currency}` : 'السعر عند التواصل', wa = t => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(t)}`;
const store = { get(k, d) { try { return JSON.parse(localStorage[k]) ?? d; } catch { return d; } }, set(k, v) { try { localStorage[k] = JSON.stringify(v); } catch {} } };

/* ---- القسط: دفعات شهرية متساوية على مبلغ التمويل ---- */
const L = { m: 2500, d: 50000, y: 25, r: 5 }, pv = () => { const i = L.r / 1200; return (1 - (1 + i) ** (-12 * L.y)) / i; };
const reach = m => Math.floor((L.d + m * pv()) / 1000) * 1000, monthly = p => Math.max(0, Math.round((p - L.d) / pv() / 10) * 10);

/* رسم صغير: مكان الشقة داخل الدور، وارتفاعها في المبنى */
function key(u) {
  const P = bld(u.b).plan, [w, d] = P.size, k = 44 / Math.max(w, d), W = w * k, H = d * k, n = P.floors.length;
  return `<svg class="key" viewBox="0 0 64 48" aria-hidden="true">${floorOf(u).cells.map(c => `<rect class="${c.id === u.id ? 'm' : 'c'}" x="${(16 + (44 - W) / 2 + c.r[0] * W).toFixed(1)}" y="${(2 + (44 - H) / 2 + c.r[1] * H).toFixed(1)}" width="${((c.r[2] - c.r[0]) * W - 1).toFixed(1)}" height="${((c.r[3] - c.r[1]) * H - 1).toFixed(1)}"/>`).join('')}${P.floors.map((f, i) => `<rect class="${f.f === u.floor ? 'fm' : 'f'}" x="2" y="${(46 - (i + 1) * 44 / n).toFixed(1)}" width="8" height="${(44 / n - 1.6).toFixed(1)}"/>`).join('')}</svg>`;
}
let picks = store.get('picks', []).filter(unit);
const card = (u, i = 0, where = false) => `<div class="u" data-row="${esc(u.id)}" style="--i:${i % 12}"><button class="open" data-open="${esc(u.id)}">${key(u)}<span><strong>شقة <bdi>${esc(u.no)}</bdi></strong><small>${esc(where ? bld(u.b).name + '، ' : '')}${esc(floor(u))}${u.facing ? '، ' + esc(u.facing) : ''}</small></span><span class="p">${esc(price(u))}${u.price ? `<small>نحو <span data-mon="${u.price}">${num(monthly(u.price))}</span> شهريًا</small>` : ''}</span></button><small>${esc(num(u.area))} م²، ${esc(rooms(u.rooms))}</small>${addBtn(u, 'add')}</div>`;
const addBtn = (u, c) => `<button class="${c}" data-add="${esc(u.id)}" aria-pressed="${picks.includes(u.id)}" aria-label="أضف شقة ${esc(u.no)} للمقارنة"><svg><use href="#i-${picks.includes(u.id) ? 'ok' : 'plus'}"/></svg>قارن</button>`;

/* ---- ثوابت الصفحة ---- */
$$('[data-num]').forEach(e => e.textContent = D.phone);
$$('[data-wa]').forEach(e => { e.href = wa('السلام عليكم، أرغب في معرفة الشقق المتاحة لدى دار القمة'); e.target = '_blank'; e.rel = 'noopener'; });
$$('[data-tel]').forEach(e => e.href = 'tel:' + D.phone);
/* ---- الفيديو ---- */
const film = $('#film'), play = $('#play'), small = matchMedia('(max-width:760px)');
let stopped = calm;
const pick = () => { const s = small.matches ? 'media/film-m.mp4' : 'media/film.mp4'; if (!film.src.endsWith(s)) { film.src = s; if (!stopped) film.play().catch(() => {}); } };
const showPlay = () => { play.setAttribute('aria-pressed', !film.paused); $('span', play).textContent = film.paused ? 'شغّل الفيديو' : 'أوقف الفيديو'; };
film.onplay = film.onpause = showPlay; pick(); showPlay(); small.addEventListener('change', pick);
play.onclick = () => { stopped = !film.paused; stopped ? film.pause() : film.play().catch(() => {}); };
new IntersectionObserver(([e]) => { if (!e.isIntersecting) film.pause(); else if (!stopped) film.play().catch(() => {}); }).observe($('#top'));

/* ---- الستارة ---- */
const wipe = $('#wipe');
async function curtain(swap) { if (calm) return swap(); wipe.classList.add('on'); await wait(1030); swap(); await wait(60); wipe.classList.remove('on'); }

/* ---- المشاريع ---- */
$('#panels').innerHTML = D.buildings.map((b, i) => { const us = of(b.id), n = us.length, a = us.map(u => u.area); return `<a class="pan${i ? '' : ' on'}" href="#${esc(b.key)}"><img src="media/${esc(b.photo)}" alt="${esc(b.name)}"><div><h3>${esc(b.name)}</h3><p>${esc(b.area)}${b.render ? '، صورة تخيلية' : ''}</p><dl><div><dt>${n === 1 ? 'متبقٍّ' : 'متاح'}</dt><dd>${esc(flats(n))}</dd></div>${b.from ? `<div><dt>تبدأ من</dt><dd>${num(b.from)} ${esc(D.currency)}</dd></div>` : `<div><dt>المساحة</dt><dd>${num(Math.min(...a))} م²</dd></div>`}</dl><span class="btn line"><span>ادخل المشروع</span></span></div></a>`; }).join('');
$$('.pan').forEach(p => p.onpointerenter = p.onfocus = () => $$('.pan').forEach(x => x.classList.toggle('on', x === p)));
$('#sideP').innerHTML = D.buildings.map(b => `<a href="#${esc(b.key)}"><img src="media/${esc(b.photo)}" alt="">${esc(b.name)}</a>`).join('');

function project(b) {
  const us = of(b.id), a = us.map(u => u.area), next = D.buildings[(D.buildings.indexOf(b) + 1) % D.buildings.length], span = a.length ? (Math.min(...a) === Math.max(...a) ? `${a[0]} م²` : `${Math.min(...a)} إلى ${Math.max(...a)} م²`) : '';
  const pics = [b.photo, ...b.more];
  $('#proj').innerHTML = `<section class="cover"><img src="media/${esc(b.photo)}" alt="${esc(b.name)}"><div class="in"><a class="back" href="#projects"><svg><use href="#i-go"/></svg>كل المشاريع</a><h1>${esc(b.name)}</h1><p>${esc(b.area)}${b.render ? '، الصور تخيلية' : ''}</p></div></section>
    <div class="facts"><p>إجمالي الشقق<b>${b.total}</b></p><p>متاحة الآن<b>${us.length}</b></p>${span ? `<p>مساحات المتاح<b>${esc(span)}</b></p>` : ''}</div>
    ${pics.length > 1 ? `<div class="reel" tabindex="0" role="group" aria-label="صور ${esc(b.name)}">${pics.slice(1).map(p => `<img src="media/${esc(p)}" alt="${esc(b.name)}">`).join('')}</div>` : ''}
    <div class="head"><h2>${us.length ? 'الشقق المتاحة هنا' : 'بيعت شقق هذا المبنى'}</h2><a class="btn dark" href="#units" data-pick="${esc(b.key)}|"><span>شاهدها على المجسّم</span></a></div><div class="mine">${us.map((u, i) => card(u, i)).join('')}</div>
    <a class="next" href="#${esc(next.key)}"><small>المشروع التالي</small>${esc(next.name)}</a>`;
}

/* ---- التنقل ---- */
const side = $('#side'), home = $('#home'), proj = $('#proj'); let here = '';
$$('#side nav a').forEach((a, i) => a.style.setProperty('--i', i));
$('#menu').onclick = () => side.showModal();
side.onclick = e => { if (e.target === side || e.target.closest('a,[data-close]')) side.close(); };
const goto = (id, how) => { const t = document.getElementById(id); (t && home.contains(t) ? t : document.body).scrollIntoView({ behavior: how }); };
async function route(first) {
  const id = decodeURIComponent(location.hash.slice(1)), u = unit(id), b = D.buildings.find(x => x.key === id), key = b ? b.key : '';
  if (u) { F.b = u.b; F.r = ''; F.max = 0; sync(true); setTimeout(() => open(u.id), first ? 500 : 1300); }
  const set = () => { home.hidden = !!b; proj.hidden = !b; if (b) project(b); document.title = 'دار القمة للتطوير العقاري'; here = key; b ? scrollTo({ top: 0, behavior: 'instant' }) : goto(u ? 'units' : id || 'top', 'instant'); size(); tick(); run(); };
  if (first) return b || id ? set() : (here = '');
  if (key !== here) return curtain(set);
  if (!b) goto(u ? 'units' : id || 'top', calm ? 'instant' : 'smooth');
}
addEventListener('hashchange', () => route());
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); } const p = e.target.closest('[data-pick]'); if (p) { const [b, n] = p.dataset.pick.split('|'); F.b = D.buildings.find(x => x.key === b).id; F.r = n; F.max = 0; sync(true); } });

/* ---- المبنى يتركّب ---- */
const N = 64, cv = $('#cv'), cx = cv.getContext('2d'), shots = [], caps = $$('.caps div'), build = $('#build'); let drawn = -1;
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting) return; o.disconnect();
  const all = await (await fetch('media/build.json')).json(); // إطارات webp مجموعة في ملف واحد
  for (const i of calm ? [N - 1] : all.keys()) { const m = new Image; m.onload = () => { shots[i] = m; drawn = -1; tick(); }; m.src = 'data:image/webp;base64,' + all[i]; }
}, { rootMargin: '1500px' }).observe(build);
function assemble(k) {
  if (calm) k = 1; const want = Math.round(clamp(k * 1.18) * (N - 1)); let i = want, d = 0;
  while (d < N && !shots[i]) { d++; i = shots[want - d] ? want - d : shots[want + d] ? want + d : i; }
  if (shots[i] && i !== drawn) { cx.drawImage(shots[i], 0, 0, 900, 900); drawn = i; }
  const at = k < .3 ? 0 : k < .66 ? 1 : 2; caps.forEach((c, j) => { c.classList.toggle('on', j === at); c.classList.toggle('past', j < at); });
  build.style.setProperty('--b', k);
}

/* ---- المخطط: المقاسات من بروشور الشقة ---- */
const R = [['المجلس', 24, 129, 248, 327, '3.8 × 5.0'], ['الصالة', 285, 122, 217, 328, '3.3 × 5.0'], ['المطبخ', 515, 122, 150, 230, '2.3 × 3.5'], ['غرفة النوم الرئيسية', 390, 463, 275, 274, '4.2 × 4.2', 'لها حمّام خاص.', 'الرئيسية'], ['غرفة النوم', 24, 469, 248, 268, '3.8 × 4.1'], ['حمّام الغرفة الرئيسية', 515, 365, 150, 92, '2.3 × 1.4', '', 'حمّام'], ['الحمّام', 285, 573, 92, 164, '1.4 × 2.5', '', 'حمّام'], ['حمّام الضيوف', 24, 24, 111, 92, '1.7 × 1.4', 'بجانب مدخل المجلس.', 'حمّام']];
const map = $('#map');
map.innerHTML = `<path class="w" d="M10 10H287V108H679V751H10z"/><path class="dr" d="M148 24H272V129H148zM285 450H377V561H285zM272 34H288V88H272zM298 107H352V123H298zM134 50H149V102H134zM271 168H286V258H271zM501 123H516V201H501zM271 476H286V530H271zM376 476H391V530H376zM295 560H343V574H295zM525 456H573V464H525z"/>`
  + R.map((r, i) => `<g role="button" tabindex="0" data-r="${i}" style="--i:${i}" aria-label="${r[0]}، ${r[5]} متر"><rect class="r" x="${r[1]}" y="${r[2]}" width="${r[3]}" height="${r[4]}"/><text class="${r[3] < 200 ? 's' : ''}" x="${r[1] + r[3] / 2}" y="${r[2] + r[4] / 2 + 7}">${r[7] || r[0]}</text></g>`).join('')
  + `<path class="ar" d="M272 34H218a54 54 0 0 0 54 54M298 123V177a54 54 0 0 0 54-54M272 476H218a54 54 0 0 0 54 54M391 476h54a54 54 0 0 1-54 54M295 574v48a48 48 0 0 0 48-48M525 456v-54a50 54 0 0 1 48 54M134 98H88a48 48 0 0 1 46-48"/>`;
$('#rooms').innerHTML = R.map((r, i) => `<button class="chip" data-r="${i}">${r[0]}</button>`).join('');
const room = i => { const r = R[i]; $('#room').innerHTML = `<h3>${r[0]}</h3><b><bdi dir="ltr">${r[5]}</bdi></b><p>متر. ${r[6] || ''}</p>`; $$('#map [data-r]').forEach(g => g.classList.toggle('on', +g.dataset.r === +i)); $$('#rooms [data-r]').forEach(g => g.setAttribute('aria-pressed', +g.dataset.r === +i)); };
$('#plan').addEventListener('click', e => { const g = e.target.closest('[data-r]'); if (g) room(g.dataset.r); });
map.onkeydown = e => { const g = e.target.closest('[data-r]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); room(g.dataset.r); } }; room(0);

/* ---- البحث: حالة واحدة يقرأها البانر والمجسّم والقائمة ---- */
const priced = D.units.filter(u => u.price).map(u => u.price), LO = Math.floor(Math.min(...priced) / 10000) * 10000, HI = Math.ceil(Math.max(...priced) / 10000) * 10000;
const F = { b: D.buildings[0].id, r: '', max: 0, mode: 'price', n: 6, cut: null, sel: null };
const fits = u => (!F.r || (F.r === '5' ? u.rooms >= 5 : u.rooms === +F.r)) && (!F.max || (u.price && u.price <= F.max));
const found = b => D.units.filter(u => (!b || u.b === b) && fits(u)), fill = e => e.style.setProperty('--v', (e.value - e.min) / (e.max - e.min) * 100 + '%');
const bud = $('#fBud');
function finder() {
  const n = found().length, m = F.mode === 'month', set = (a, b, s) => { bud.min = a; bud.max = b; bud.step = s; };
  $$('[data-rooms]').forEach(e => e.innerHTML = [['', 'الكل'], ['2', 'غرفتان'], ['3', '3 غرف'], ['4', '4 غرف'], ['5', '5 فأكثر']].map(([v, t]) => `<button type="button" data-r="${v}" aria-pressed="${F.r === v}">${t}</button>`).join(''));
  $$('[data-mode]').forEach(e => e.setAttribute('aria-pressed', e.dataset.mode === F.mode));
  if (m) { set(1000, 5000, 100); bud.value = F.max ? Math.round((F.max - L.d) / pv() / 100) * 100 : 5000; } else { set(LO, HI, 10000); bud.value = F.max || HI; }
  $('#budName').textContent = m ? 'أدفع شهريًا حتى' : 'السعر حتى'; $('#budOut').textContent = !F.max ? 'بلا حد' : m ? `${num(bud.value)} ${D.currency}` : `${num(F.max)} ${D.currency}`;
  bud.setAttribute('aria-valuetext', $('#budOut').textContent); fill(bud); $('#findGo').textContent = n ? `أرني ${n === 1 ? 'الشقة' : flats(n)}` : 'لا توجد شقة بهذا الاختيار';
  $('#budChip').hidden = !F.max; $('#budChip').textContent = `حتى ${num(F.max)} ${D.currency}`;
}
bud.oninput = () => { const v = +bud.value; F.max = v >= +bud.max ? 0 : F.mode === 'month' ? reach(v) : v; const keep = v; sync(); bud.value = keep; if (F.mode === 'month' && F.max) $('#budOut').textContent = `${num(keep)} ${D.currency}`; fill(bud); };
$('#find').onclick = e => { const m = e.target.closest('[data-mode]'); if (m) { F.mode = m.dataset.mode; finder(); } };
document.addEventListener('click', e => { const c = e.target.closest('[data-rooms] [data-r]'); if (!c) return; const h = c.closest('[data-rooms]'); F.r = c.dataset.r; sync(); h.querySelector(`[data-r="${F.r}"]`).focus({ preventScroll: true }); });
$('#find').onsubmit = e => { e.preventDefault(); best(); location.hash === '#units' ? route() : location.hash = 'units'; };
$('#budChip').onclick = () => { F.max = 0; sync(); $('#sort').focus({ preventScroll: true }); };
/* إن خلا المبنى المعروض من النتائج ننتقل إلى الأكثر نتائج */
const best = () => { if (!found(F.b).length) { const b = [...D.buildings].sort((x, y) => found(y.id).length - found(x.id).length)[0]; if (found(b.id).length) { F.b = b.id; sync(true); } } };

function list() {
  const s = $('#sort').value, big = 1e12, b = bld(F.b), all = found(F.b), here = all.filter(u => F.cut === null || u.floor === F.cut), other = found().length - all.length;
  here.sort((x, y) => s === 'big' ? y.area - x.area : s === 'floor' ? y.floor - x.floor : s === 'down' ? (y.price || 0) - (x.price || 0) : (x.price || big) - (y.price || big) || x.floor - y.floor);
  if (F.sel && here.some(u => u.id === F.sel)) here.sort((x, y) => (y.id === F.sel) - (x.id === F.sel));
  $('#tabs').innerHTML = D.buildings.map(x => `<button data-b="${esc(x.id)}" aria-pressed="${x.id === F.b}">${esc(x.name.replace(/^دار /, ''))}<b>${found(x.id).length}</b></button>`).join('');
  $('#floors').innerHTML = `<button data-f="" aria-pressed="${F.cut === null}">الكل</button>` + b.plan.floors.map(f => { const n = all.filter(u => u.floor === f.f).length; return `<button data-f="${f.f}" class="${n ? '' : 'none'}" aria-pressed="${F.cut === f.f}" aria-label="${f.roof ? 'الملحق' : 'الدور ' + f.name}، ${n ? flats(n) : 'لا يوجد متاح'}">${f.name}</button>`; }).join('');
  $('#tally').textContent = here.length ? `${flats(here.length)} في ${b.name}${F.cut === null ? '' : `، ${b.plan.floors.find(f => f.f === F.cut).roof ? 'الملحق' : 'الدور ' + b.plan.floors.find(f => f.f === F.cut).name}`}` : other ? `لا توجد هنا، وتوجد ${flats(other)} في المباني الأخرى.` : 'لا توجد شقة بهذا الاختيار. وسّع الميزانية أو غيّر عدد الغرف.';
  $('#list').innerHTML = here.slice(0, F.n).map((u, i) => card(u, i)).join(''); $('#more').hidden = here.length <= F.n; mark();
  $('#fine').textContent = `الأسعار والتوفر بتاريخ ${new Date(D.asOf + 'T12:00').toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })}. ${b.plan.known ? 'أماكن الشقق في المجسّم حسب الاتجاهات المسجلة، وشكله توضيحي.' : 'المجسّم وتوزيع الشقق فيه توضيحي.'} القسط تقديري: دفعة أولى ${num(L.d)} ${D.currency}، ${L.y} سنة، بنسبة ${L.r}%.`;
}
const mark = () => $$('[data-row]').forEach(e => e.classList.toggle('at', e.dataset.row === F.sel));
function sync(fresh) { if (fresh) { F.cut = null; F.sel = null; F.n = 6; } finder(); list(); scene(fresh); }
$('#tabs').onclick = e => { const b = e.target.closest('[data-b]'); if (b && b.dataset.b !== F.b) { F.b = b.dataset.b; sync(true); $(`#tabs [data-b="${F.b}"]`).focus({ preventScroll: true }); } };
$('#floors').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; F.cut = b.dataset.f === '' ? null : +b.dataset.f; F.sel = null; F.n = 6; list(); M3?.cut(F.cut); $(`#floors [data-f="${b.dataset.f}"]`).focus({ preventScroll: true }); };
$('#sort').onchange = list; $('#more').onclick = () => { const n = F.n; F.n = 99; list(); $$('#list .open')[n]?.focus({ preventScroll: true }); };
for (const ev of ['pointerover', 'focusin']) $('#list').addEventListener(ev, e => { const r = e.target.closest('[data-row]'); if (r && e.pointerType !== 'touch') M3?.hover(r.dataset.row); });
$('#list').addEventListener('pointerleave', () => M3?.hover(null));

/* ---- المجسّم: يُحمَّل عند الاقتراب منه ---- */
let M3 = null, shown = null, near = false, inView = false;
const hint = $('#hint'), say = t => { hint.textContent = t; };
const run = () => M3?.run(inView && !home.hidden && !document.hidden);
function scene(fresh) { if (!M3) return; if (shown !== F.b) { shown = F.b; M3.show(bld(F.b)); } M3.light(found(F.b).map(u => u.id)); if (fresh) M3.cut(null); else if (F.cut !== null) M3.cut(F.cut); if (F.sel) M3.select(F.sel); }
new IntersectionObserver(async ([e], o) => {
  if (!e.isIntersecting || near) return; near = true; o.disconnect();
  try {
    const { createModel } = await import('./model.js');
    M3 = createModel($('#gl'), $('#tags'), { calm, tag: id => { const u = unit(id); return `<b>شقة <bdi>${esc(u.no)}</bdi></b>${u.price ? `<span>${num(u.price / 1000)} ألف</span>` : ''}`; },
      onHover: id => $$('#list [data-row]').forEach(r => r.classList.toggle('at', r.dataset.row === (id || F.sel))),
      onPick: (id, on) => { if (on) return open(id); const u = unit(id); say(u ? 'هذه الشقة خارج اختيارك الحالي.' : 'هذه الشقة غير متاحة. المضاءة هي المتاحة.'); } });
    scene(); run();
  } catch (err) { console.warn(err); $('#units').classList.add('nogl'); }
}, { rootMargin: '900px' }).observe($('#units'));
new IntersectionObserver(([e]) => { inView = e.isIntersecting; run(); }).observe($('#scene')); document.addEventListener('visibilitychange', run);
$('#sun').onclick = () => { const n = $('#units').classList.toggle('dusk'); $('#sun').setAttribute('aria-pressed', n); $('#sun span').textContent = n ? 'نهار' : 'ليل'; M3?.night(n); };

/* ---- ورقة الشقة ---- */
const sheet = $('#sheet');
function open(id) {
  const u = unit(id), b = bld(u.b), link = location.href.split('#')[0] + '#' + u.id; F.sel = id; mark(); M3?.select(id); say('');
  $('#shB').innerHTML = `<h2 id="shT" tabindex="-1" autofocus>شقة <bdi>${esc(u.no)}</bdi></h2><p>${esc(b.name)}، ${esc(b.area)}</p><div class="big3"><p><b>${num(u.area)} م²</b><span>المساحة</span></p><p><b>${num(u.rooms)}</b><span>غرف</span></p><p><b>${num(u.baths)}</b><span>دورات مياه</span></p></div>
    <p class="cost">${esc(price(u))}</p>${u.price ? `<p>قسط تقديري نحو <b>${num(monthly(u.price))} ${esc(D.currency)}</b> شهريًا</p><p class="fineprint"><small>بدفعة أولى ${num(L.d)}، على ${L.y} سنة، بنسبة ربح مفترضة ${L.r}%. ليس عرض تمويل.</small></p>` : ''}${key(u)}<p>${esc(floor(u))}${u.facing ? '، ' + esc(u.facing) : ''}</p>
    <div class="acts"><a class="btn hot" target="_blank" rel="noopener" href="${esc(wa(`السلام عليكم، أرغب في زيارة شقة ${u.no} في ${b.name} (${floor(u)}، ${u.area} م²).`))}"><span>احجز زيارة لها</span></a><div>${addBtn(u, 'soft')}<button class="soft" data-copy="${esc(link)}"><svg><use href="#i-link"/></svg><span>انسخ الرابط</span></button></div></div>`;
  if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0;
}
for (const d of [sheet, $('#versus')]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
document.addEventListener('click', async e => {
  const o = e.target.closest('[data-open]'), a = e.target.closest('[data-add]'), c = e.target.closest('[data-copy]'), x = e.target.closest('[data-drop]');
  if (o) { if (home.hidden) F.b = unit(o.dataset.open).b; open(o.dataset.open); }
  if (a) { const id = a.dataset.add; picks = picks.includes(id) ? picks.filter(p => p !== id) : [...picks, id].slice(-3); tray(); }
  if (x) { picks = picks.filter(p => p !== x.dataset.drop); tray(); picks.length ? versus() : $('#versus').close(); }
  if (c) { let ok = true; try { await navigator.clipboard.writeText(c.dataset.copy); } catch { ok = false; } $('span', c).textContent = ok ? 'نُسخ الرابط' : 'تعذّر النسخ'; }
});

/* ---- المقارنة: حتى ثلاث شقق ---- */
function tray() {
  store.set('picks', picks); $('#tray').hidden = !picks.length; $('#trayN').textContent = picks.length === 1 ? 'أضف شقة أخرى لتقارن' : `اخترت ${flats(picks.length)}`; $('#cmp').hidden = picks.length < 2;
  $$('[data-add]').forEach(b => { const on = picks.includes(b.dataset.add); b.setAttribute('aria-pressed', on); $('use', b).setAttribute('href', on ? '#i-ok' : '#i-plus'); });
}
function versus() {
  const us = picks.map(unit), low = Math.min(...us.filter(u => u.price).map(u => u.price)), wide = Math.max(...us.map(u => u.area)), many = us.length > 1;
  const row = (t, f, best) => `<tr><th scope="row">${t}</th>${us.map(u => `<td class="${many && best?.(u) ? 'best' : ''}">${esc(f(u))}</td>`).join('')}</tr>`;
  $('#vsB').innerHTML = `<div class="vs" tabindex="0" role="group" aria-label="جدول المقارنة"><table><thead><tr><td></td>${us.map(u => `<th scope="col">شقة <bdi>${esc(u.no)}</bdi><small>${esc(bld(u.b).name)}</small></th>`).join('')}</tr></thead><tbody>${row('السعر', price, u => u.price === low)}${row('القسط التقديري', u => u.price ? `${num(monthly(u.price))} شهريًا` : 'عند التواصل')}${row('المساحة', u => `${num(u.area)} م²`, u => u.area === wide)}${row('سعر المتر', u => u.price ? num(Math.round(u.price / u.area)) : 'عند التواصل')}${row('الغرف', u => rooms(u.rooms))}${row('دورات المياه', u => num(u.baths))}${row('الدور', floor)}${row('الاتجاه', u => u.facing || 'غير مسجّل')}<tr><td></td>${us.map(u => `<td><button data-drop="${esc(u.id)}" aria-label="أزل شقة ${esc(u.no)}">أزلها</button></td>`).join('')}</tr></tbody></table></div>
    <a class="btn dark" target="_blank" rel="noopener" href="${esc('https://wa.me/?text=' + encodeURIComponent('ما رأيكم في هذه الشقق؟\n' + us.map(u => `• شقة ${u.no}، ${bld(u.b).name}، ${floor(u)}: ${u.area} م²، ${rooms(u.rooms)}، ${price(u)}`).join('\n')))}"><span>شاركها في واتساب</span></a>`;
}
$('#cmp').onclick = () => { versus(); $('#versus').showModal(); };

/* ---- ابدأ من قسطك ---- */
const dial = { m: $('#cM'), d: $('#cD'), y: $('#cY'), r: $('#cR') }, years = n => plural(n, 'سنة', 'سنتان', 'سنوات', 'سنة'), row = [...priced].sort((a, b) => a - b);
$('#wins').innerHTML = row.map((_, i) => `<i style="--i:${i}"></i>`).join('');
function pay() {
  for (const k in dial) { dial[k].value = L[k]; fill(dial[k]); }
  $('#oM').textContent = `${num(L.m)} ${D.currency}`; $('#oD').textContent = `${num(L.d)} ${D.currency}`; $('#oY').textContent = years(L.y); $('#oR').textContent = `${L.r}%`;
  for (const [k, o] of [['m', 'oM'], ['d', 'oD'], ['y', 'oY'], ['r', 'oR']]) dial[k].setAttribute('aria-valuetext', $('#' + o).textContent);
  const max = reach(L.m), n = row.filter(p => p <= max).length; $('#cMax').innerHTML = `${num(max)}<small>${esc(D.currency)}</small>`; $$('#wins i').forEach((e, i) => e.classList.toggle('y', row[i] <= max));
  $('#cN').textContent = n ? `${n === 1 ? 'شقة واحدة مناسبة' : `${flats(n)} مناسبة`} من أصل ${row.length} معلنة السعر.` : `أقل سعر متاح ${num(row[0])} ${D.currency}. زد القسط أو الدفعة الأولى.`; $('#cGo').hidden = !n;
}
for (const k in dial) { dial[k].oninput = () => { L[k] = +dial[k].value; pay(); }; dial[k].onchange = () => { $$('[data-mon]').forEach(e => e.textContent = num(monthly(+e.dataset.mon))); if (F.mode === 'month') finder(); list(); }; }
$('#cGo').onclick = () => { const m = reach(L.m); F.max = m >= HI ? 0 : m; F.r = ''; best(); sync(true); location.hash === '#units' ? route() : location.hash = 'units'; };

/* ---- النموذج: يفتح واتساب برسالة جاهزة ---- */
$('#fProj').innerHTML = '<option value="">أي مشروع</option>' + D.buildings.filter(b => of(b.id).length).map(b => `<option>${esc(b.name)}</option>`).join('');
const note = () => { const v = i => $('#' + i).value.trim(), r = v('fRooms'); return wa(`السلام عليكم، أنا ${v('fName')}.\nأرغب في زيارة ${v('fProj') || 'أحد مشاريعكم'}${r ? `، شقة بعدد غرف: ${r}` : ''}.\nالوقت المناسب: ${v('fTime')}.`); };
$('#ask').oninput = () => { $('#go').href = note(); $('#msg').textContent = ''; }; $('#go').href = note();
$('#ask').onsubmit = e => { e.preventDefault(); $('#go').click(); };
$('#go').onclick = e => { if (!$('#fName').value.trim()) { e.preventDefault(); $('#msg').textContent = 'اكتب اسمك أولًا.'; $('#fName').focus(); } };

/* ---- التمرير ---- */
const bar = $('#bar'), links = $$('#bar nav a'), secs = links.map(a => $(a.getAttribute('href'))), con = $('#contact'), top_ = $('#top'), fab = $('#fab'); let last = 0, G = [], busy = 0;
const size = () => { G = [build, con, ...secs].map(s => ({ y: s.offsetTop, h: s.offsetHeight })); };
function tick() {
  busy = 0; const y = scrollY, H = innerHeight, max = document.documentElement.scrollHeight - H;
  bar.style.setProperty('--p', (max > 0 ? clamp(y / max) * 100 : 0) + '%'); bar.classList.toggle('solid', y > H * .7);
  if (Math.abs(y - last) > 6) { bar.classList.toggle('up', y > last && y > 300); last = y; }
  if (home.hidden || !G.length) return fab.classList.remove('gone');
  if (y < H * 1.1 && !calm) top_.style.setProperty('--k', clamp(y / H));
  const b = G[0], k = clamp((y - b.y) / (b.h - H)); if (y > b.y - H && y < b.y + b.h) assemble(k);
  const c = G[1], d = y + H - c.y; if (d > 0) con.style.setProperty('--c', clamp(d / (c.h + H)) * -70); fab.classList.toggle('gone', y < H * .5 || d > H * .6);
  let at = -1; G.slice(2).forEach((g, i) => { if (y + H * .4 >= g.y) at = i; }); links.forEach((a, i) => a.classList.toggle('at', i === at));
}
addEventListener('scroll', () => { busy ||= requestAnimationFrame(tick); }, { passive: true });
addEventListener('resize', () => { size(); tick(); }); addEventListener('load', () => { size(); tick(); }); new ResizeObserver(() => { size(); tick(); }).observe(home);
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); if (e.target.classList.contains('draw')) map.classList.add('go'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.head,.draw,.info,.talk,#ask,.dials,.reach').forEach(e => { e.classList.add('rv'); seen.observe(e); });

/* ---- البداية: الشعار ينفتح نوافذ على الفيديو ---- */
pay(); sync(true); tray(); size(); route(true); tick();
if (top_.classList.contains('veiled')) {
  const ready = new Promise(r => { if (film.readyState > 2) r(); film.addEventListener('canplay', r, { once: true }); });
  await Promise.race([Promise.all([wait(1700), Promise.race([ready, wait(3500)])]), new Promise(r => top_.addEventListener('click', r, { once: true }))]);
  film.currentTime = 0; lift(); await wait(450);
}
top_.classList.add('go');
