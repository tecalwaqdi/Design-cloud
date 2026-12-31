const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = n => Number(n || 0).toLocaleString('en-US'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n < 11 ? `${n} ${few}` : `${n} ${many}`;
const flats = n => plural(n, 'شقة واحدة', 'شقتان', 'شقق', 'شقة'), rooms = n => plural(n, 'غرفة', 'غرفتان', 'غرف', 'غرفة'), baths = n => plural(n, 'حمّام', 'حمّامان', 'حمّامات', 'حمّامًا');
const FL = ['الأرضي', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];

const D = await (await fetch('data.json')).json(), bld = id => D.buildings.find(b => b.id === id), of = id => D.units.filter(u => u.b === id);
const floor = u => u.floor >= bld(u.b).floors ? 'ملحق' : `الدور ${FL[u.floor] || u.floor}`, price = u => u.price ? `${num(u.price)} ${D.currency}` : 'السعر عند التواصل';
const wa = t => `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(t)}`;
const card = (u, i = 0) => `<a class="u" style="--i:${i % 12}" target="_blank" rel="noopener" href="${esc(wa(`السلام عليكم، أرغب في معرفة تفاصيل شقة ${u.no} في ${bld(u.b).name}`))}"><span class="row"><span>${esc(bld(u.b).name)}</span><span>${esc(floor(u))}</span></span><strong>شقة <bdi>${esc(u.no)}</bdi></strong><span>${esc(num(u.area))} م²، ${esc(rooms(u.rooms))}، ${esc(baths(u.baths))}</span><span>${esc(u.facing || '\u00a0')}</span><span class="price">${esc(price(u))}</span><span class="ask"><svg><use href="#i-wa"/></svg>اسأل عنها</span></a>`;

/* ---- ثوابت الصفحة ---- */
$$('[data-num]').forEach(e => e.textContent = D.phone);
$$('[data-wa]').forEach(e => { e.href = wa('السلام عليكم، أرغب في معرفة الشقق المتاحة لدى دار القمة'); e.target = '_blank'; e.rel = 'noopener'; });
$$('[data-tel]').forEach(e => e.href = 'tel:' + D.phone);
$('[data-cur]').textContent = D.currency;
const COUNT = { free: D.units.length, from: Math.min(...D.units.filter(u => u.price).map(u => u.price)) };
function count() {
  $$('[data-count]').forEach(e => { const to = COUNT[e.dataset.count], t0 = performance.now(); if (calm) return e.textContent = num(to);
    const f = t => { const k = clamp((t - t0) / 1400); e.textContent = num(Math.round(to * (1 - (1 - k) ** 4))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
}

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
$('#panels').innerHTML = D.buildings.map((b, i) => { const n = of(b.id).length; return `<a class="pan${i ? '' : ' on'}" href="#${esc(b.key)}"><img src="media/${esc(b.photo)}" alt="${esc(b.name)}"><div><h3>${esc(b.name)}</h3><p>${esc(b.area)}، ${n ? `${esc(flats(n))} ${n === 1 ? 'متبقية' : 'متاحة'}` : 'بيعت بالكامل'}</p><span class="btn line"><span>ادخل المشروع</span></span></div></a>`; }).join('');
$$('.pan').forEach(p => p.onpointerenter = p.onfocus = () => $$('.pan').forEach(x => x.classList.toggle('on', x === p)));
$('#sideP').innerHTML = D.buildings.map(b => `<a href="#${esc(b.key)}"><img src="media/${esc(b.photo)}" alt="">${esc(b.name)}</a>`).join('');

function project(b) {
  const us = of(b.id), a = us.map(u => u.area), next = D.buildings[(D.buildings.indexOf(b) + 1) % D.buildings.length], span = a.length ? (Math.min(...a) === Math.max(...a) ? `${a[0]} م²` : `${Math.min(...a)} إلى ${Math.max(...a)} م²`) : '';
  const pics = [b.photo, ...b.more];
  $('#proj').innerHTML = `<section class="cover"><img src="media/${esc(b.photo)}" alt="${esc(b.name)}"><div class="in"><a class="back" href="#projects"><svg><use href="#i-go"/></svg>كل المشاريع</a><h1>${esc(b.name)}</h1><p>${esc(b.area)}${b.render ? '، الصور تخيلية' : ''}</p></div></section>
    <div class="facts"><p>إجمالي الشقق<b>${b.total}</b></p><p>متاحة الآن<b>${us.length}</b></p>${span ? `<p>مساحات المتاح<b>${esc(span)}</b></p>` : ''}</div>
    ${pics.length > 1 ? `<div class="reel" tabindex="0" role="group" aria-label="صور ${esc(b.name)}">${pics.slice(1).map(p => `<img src="media/${esc(p)}" alt="${esc(b.name)}">`).join('')}</div>` : ''}
    <div class="head"><h2>${us.length ? 'الشقق المتاحة هنا' : 'بيعت شقق هذا المبنى'}</h2></div><div class="mine">${us.map(card).join('')}</div>
    <a class="next" href="#${esc(next.key)}"><small>المشروع التالي</small>${esc(next.name)}</a>`;
}

/* ---- التنقل ---- */
const side = $('#side'), home = $('#home'), proj = $('#proj'); let here = '';
$$('#side nav a').forEach((a, i) => a.style.setProperty('--i', i));
$('#menu').onclick = () => side.showModal();
side.onclick = e => { if (e.target === side || e.target.closest('a,[data-close]')) side.close(); };
const goto = (id, how) => { const t = document.getElementById(id); (t && home.contains(t) ? t : document.body).scrollIntoView({ behavior: how }); };
async function route(first) {
  const id = decodeURIComponent(location.hash.slice(1)), b = D.buildings.find(x => x.key === id), key = b ? b.key : '';
  const set = () => { home.hidden = !!b; proj.hidden = !b; if (b) project(b); document.title = 'دار القمة للتطوير العقاري'; here = key; b ? scrollTo({ top: 0, behavior: 'instant' }) : goto(id || 'top', 'instant'); size(); tick(); };
  if (first) return b || id ? set() : (here = '');
  if (key !== here) return curtain(set);
  if (!b) goto(id || 'top', calm ? 'instant' : 'smooth');
}
addEventListener('hashchange', () => route());
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) { e.preventDefault(); route(); } const p = e.target.closest('[data-pick]'); if (p) { [F.b, F.r] = p.dataset.pick.split('|'); list(true); } });

/* ---- المبنى يتركّب ---- */
const N = 64, cv = $('#cv'), cx = cv.getContext('2d'), shots = [], caps = $$('.caps div'), build = $('#build'); let drawn = -1;
const shot = i => { const m = new Image; m.onload = () => { shots[i] = m; drawn = -1; tick(); }; m.src = `media/b${String(i).padStart(2, '0')}.webp`; };
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); if (calm) return shot(N - 1); for (const s of [8, 4, 2, 1]) for (let i = N - 1; i >= 0; i -= s) if (!shots[i] && shots[i] !== null) { shots[i] = null; shot(i); } }, { rootMargin: '1500px' }).observe(build);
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

/* ---- الشقق ---- */
const F = { b: '', r: '', n: 8 };
function list(reset) {
  if (reset) F.n = 8; const s = $('#sort').value, big = 1e12;
  const us = D.units.filter(u => (!F.b || u.b === F.b) && (!F.r || (F.r === '5' ? u.rooms >= 5 : u.rooms === +F.r))).sort((x, y) => s === 'big' ? y.area - x.area : s === 'down' ? (y.price || 0) - (x.price || 0) : (x.price || big) - (y.price || big));
  const chip = (k, v, t) => `<button data-k="${k}" data-v="${esc(v)}" aria-pressed="${F[k] === v}">${esc(t)}</button>`;
  $('#fp').innerHTML = chip('b', '', 'كل المشاريع') + D.buildings.filter(b => of(b.id).length).map(b => chip('b', b.id, b.name)).join('');
  $('#fr').innerHTML = [['', 'كل الغرف'], ['2', 'غرفتان'], ['3', '3 غرف'], ['4', '4 غرف'], ['5', '5 فأكثر']].map(([v, t]) => chip('r', v, t)).join('');
  $('#tally').textContent = us.length ? `${flats(us.length)} حسب اختيارك` : 'لا توجد شقق بهذا الاختيار. جرّب عددًا آخر من الغرف.';
  $('#list').innerHTML = us.slice(0, F.n).map(card).join(''); $('#more').hidden = us.length <= F.n;
}
$('.tools').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const { k, v } = b.dataset; F[k] = v; list(true); $(`[data-k="${k}"][data-v="${v}"]`).focus(); };
$('#sort').onchange = () => list(true); $('#more').onclick = () => { const n = F.n; F.n = 99; list(); $$('#list .u')[n]?.focus({ preventScroll: true }); }; list();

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
  if (y < H * 1.1) top_.style.setProperty('--sy', y * .22);
  const b = G[0], k = clamp((y - b.y) / (b.h - H)); if (y > b.y - H && y < b.y + b.h) assemble(k);
  const c = G[1], d = y + H - c.y; if (d > 0) con.style.setProperty('--c', clamp(d / (c.h + H)) * -70); fab.classList.toggle('gone', y < H * .5 || d > H * .6);
  let at = -1; G.slice(2).forEach((g, i) => { if (y + H * .4 >= g.y) at = i; }); links.forEach((a, i) => a.classList.toggle('at', i === at));
}
addEventListener('scroll', () => { busy ||= requestAnimationFrame(tick); }, { passive: true });
addEventListener('resize', () => { size(); tick(); }); addEventListener('load', () => { size(); tick(); }); new ResizeObserver(() => { size(); tick(); }).observe(home);
if (matchMedia('(hover:hover)').matches && !calm) top_.onpointermove = e => top_.style.setProperty('--mx', (e.clientX / innerWidth - .5) * -2);
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); if (e.target.classList.contains('draw')) map.classList.add('go'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
$$('.head,.draw,.info,.talk,form').forEach(e => { e.classList.add('rv'); seen.observe(e); });

/* ---- البداية: السبلاش مرة في الزيارة ---- */
let visited = calm; try { visited ||= !!sessionStorage.seen; sessionStorage.seen = 1; } catch {}
const splash = $('#splash');
size(); route(true); tick();
if (visited) splash.remove();
else {
  wipe.classList.add('cut', 'on'); document.body.classList.add('hold');
  const ready = new Promise(r => { if (film.readyState > 2) r(); film.addEventListener('canplay', r, { once: true }); });
  await Promise.race([Promise.all([wait(2100), Promise.race([ready, wait(4500)])]), new Promise(r => splash.onclick = r)]);
  splash.classList.add('off'); await wait(220); wipe.classList.remove('cut'); void wipe.offsetWidth; wipe.classList.remove('on'); document.body.classList.remove('hold'); setTimeout(() => splash.remove(), 700); await wait(350);
}
top_.classList.add('go'); count();
