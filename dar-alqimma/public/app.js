import { ST, st, esc, num, floorName, rooms, baths, flats, unitTitle, publicUnit, shareView, shareInit } from './share.js';
import { S, sub, start, commit, upload, dropPhoto, login, logout, changePassword, uid, token, hosted, photoUrl, shareUrl } from './store.js';

const $ = (s, r = document) => r.querySelector(s), A = $('#app'), D = $('#dlg');
const ico = k => `<svg class="ico" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const NAV = { units: ['الشقق', 'units'], buildings: ['المباني', 'building'], clients: ['العملاء', 'deals'], settings: ['الإعدادات', 'settings'] };
const F = { b: '', status: '', q: '' };
try { Object.assign(F, { b: localStorage.b || '' }); } catch {}
const pad = n => String(n).padStart(2, '0'), day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, today = () => day(new Date());
const when = t => { const d = new Date(t); return isNaN(d) ? '' : `${day(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const ltr = v => `<bdi dir="ltr">${esc(v)}</bdi>`;
const cash = n => `${num(n)} ${S.settings.currency || 'ر.س'}`;
const unit = id => S.units.find(u => u.id === id), bld = id => S.buildings.find(b => b.id === id), deal = id => S.deals[id] || {};
const buildings = () => [...S.buildings].sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar', { numeric: true }));
const sorted = a => [...a].sort((x, y) => x.floor - y.floor || String(x.no).localeCompare(String(y.no), 'en', { numeric: true }));
const late = u => st(u) === 'reserved' && deal(u.id).until && deal(u.id).until < today();
const worth = u => +deal(u.id).price || +u.price || 0;
const tag = u => `<span class="tag" data-s="${st(u)}">${ST[st(u)]}</span>`;
const latin = v => String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
const cover = b => photoUrl(b?.photos?.[0] || 'img/dusk.jpg');

let tt;
function toast(text, undo) {
  const t = $('#toast'); t.textContent = text;
  if (undo) { const b = document.createElement('button'); b.textContent = 'تراجع'; b.onclick = () => { t.className = ''; undo(); }; t.append(b); }
  (D.open ? D : document.body).append(t); t.className = 'on'; clearTimeout(tt); tt = setTimeout(() => t.className = '', undo ? 9000 : 4000);
}
async function run(ops, text, undo) {
  try { await commit(ops, text); if (text) toast(text, undo); return true; }
  catch (e) { toast('لم يُحفظ التغيير: ' + (e.message || 'حاول مرة أخرى')); return false; }
}

/* ---------- apartments ---------- */
/* Where apartments sit on the 107 facade photo (px in facade.jpg, 1100×980), numbered from the right. */
const ROWS = { 5: [98, 100], 4: [237, 138], 3: [378, 138], 2: [519, 138], 1: [660, 140] }, BAYS = [[762, 306], [590, 170], [417, 171], [245, 170]];
function facade(b, hit) {
  let h = '';
  for (const f in ROWS) {
    const us = sorted(S.units.filter(u => u.b === b.id && u.floor == f)), n = us.length, [y, ht] = ROWS[f];
    us.forEach((u, i) => {
      const [l, r] = f == 5 ? [388, 1072] : [245, 1068], w = (r - l) / n, [x, ww] = f != 5 && n === 4 ? BAYS[i] : [r - w * (i + 1), w - 3];
      h += `<a href="#unit-${esc(u.id)}" data-s="${st(u)}" class="${hit(u) ? '' : 'off'}" aria-label="شقة ${esc(u.no)}، ${ST[st(u)]}" style="left:${x / 11}%;top:${y / 9.8}%;width:${ww / 11}%;height:${ht / 9.8}%"><b>${esc(u.no)}</b></a>`;
    });
  }
  return `<div class="wall">${h}</div>`;
}
/* Any other building: its first photo, with the numbers the owner placed on it (map.pins: unit id → [x%, y%]).
   Pins belong to one photo, so a new first photo starts clean. */
const pinsOf = b => b.map?.photo === b.photos?.[0] ? b.map?.pins || {} : {};
const spot = ([x, y]) => `left:${+x || 0}%;top:${+y || 0}%`;
function photoMap(b, hit) {
  if (!b.photos?.length) return `<button class="drop" data-bedit="${esc(b.id)}">${ico('camera')}<b>أضف صورة المبنى</b><span>تظهر هنا وعليها أرقام الشقق وحالاتها.</span></button>`;
  const pins = pinsOf(b), us = S.units.filter(u => u.b === b.id), on = us.filter(u => pins[u.id]);
  return `<div class="shot"><img src="${esc(cover(b))}" alt="${esc(b.name)}">${on.map(u => `<a class="pin ${hit(u) ? '' : 'off'}" href="#unit-${esc(u.id)}" data-s="${st(u)}" aria-label="شقة ${esc(u.no)}، ${ST[st(u)]}" style="${spot(pins[u.id])}">${esc(u.no)}</a>`).join('')}</div>
    ${us.length ? `<button class="btn quiet wide" data-pins="${esc(b.id)}">${ico('edit')}${on.length ? 'عدّل أماكن الأرقام' : 'ضع أرقام الشقق على الصورة'}</button>` : ''}`;
}
function editPins(id) {
  const b = bld(id); if (!b?.photos?.length) return;
  const us = sorted(S.units.filter(u => u.b === id)), pins = {}; let cur;
  for (const u of us) if (pinsOf(b)[u.id]) pins[u.id] = pinsOf(b)[u.id];
  const next = from => { const i = us.findIndex(u => u.id === from); cur = [...us.slice(i + 1), ...us.slice(0, i + 1)].find(u => !pins[u.id])?.id || ''; };
  show(`<div class="pinner"><h2>أماكن الشقق</h2><p id="pinTip" role="status"></p><div class="shot"><img src="${esc(cover(b))}" alt="${esc(b.name)}" draggable="false"><div id="pinLay"></div></div>
    <div class="nums scroll" id="pinNums"></div><div class="foot"><button class="btn dark" id="pinSave">حفظ</button><button class="btn quiet" data-close>إلغاء</button><button class="btn quiet push late" id="pinClear">امسح الكل</button></div></div>`);
  const paint = () => {
    const u = unit(cur);
    $('#pinTip').innerHTML = u ? `المس مكان شقة <b>${esc(u.no)}</b> على الصورة.` : 'وضعت كل الأرقام. لتغيير مكان رقم، اختره من الأسفل ثم المس مكانه الجديد.';
    $('#pinLay').innerHTML = us.filter(x => pins[x.id]).map(x => `<span class="pin ${x.id === cur ? 'cur' : ''}" data-s="${st(x)}" style="${spot(pins[x.id])}">${esc(x.no)}</span>`).join('');
    $('#pinNums').innerHTML = us.map(x => `<button data-n="${esc(x.id)}" class="${pins[x.id] ? 'set' : ''}" aria-pressed="${x.id === cur}">${esc(x.no)}</button>`).join('');
    const at = $('#pinNums [aria-pressed=true]'), box = $('#pinNums'); if (at) box.scrollLeft += at.getBoundingClientRect().left - box.getBoundingClientRect().left - box.clientWidth / 2;
  };
  $('.shot', D).onclick = e => {
    if (!cur) return; const q = $('.shot', D).getBoundingClientRect(), pc = (v, a, n) => Math.round(Math.min(97, Math.max(3, (v - a) / n * 100)) * 10) / 10;
    pins[cur] = [pc(e.clientX, q.left, q.width), pc(e.clientY, q.top, q.height)]; next(cur); paint();
  };
  $('#pinNums').onclick = e => { const n = e.target.closest('[data-n]'); if (n) { cur = n.dataset.n; paint(); } };
  $('#pinClear').onclick = () => { for (const k in pins) delete pins[k]; cur = us[0]?.id; paint(); };
  $('#pinSave').onclick = async e => { e.target.disabled = true; const now = bld(id); if (now && await run([{ col: 'buildings', id, data: { ...now, map: { photo: b.photos[0], pins } } }], `حُفظت أماكن شقق ${now.name}`)) D.close(); else e.target.disabled = false; };
  next(''); paint();
}
const tile = u => {
  const d = deal(u.id), s = st(u);
  return `<div class="tile" data-s="${s}"><a href="#unit-${esc(u.id)}"><span class="row"><strong>${esc(u.no)}</strong>${tag(u)}</span>
    <span class="mute">${num(u.area)} م²، ${rooms(u.rooms)}</span>
    <span class="mute ${late(u) ? 'late' : ''}">${s === 'available' ? (u.price ? cash(u.price) : 'بلا سعر') : late(u) ? 'انتهت مدة الحجز' : esc(d.name || 'بلا اسم عميل')}</span></a>
    <button data-send="${esc(u.id)}" aria-label="إرسال شقة ${esc(u.no)} لعميل">${ico('share')}<span>إرسال</span></button></div>`;
};
const inScope = u => !F.b || u.b === F.b;
function hit(u) {
  const q = latin(F.q).trim().toLowerCase(), d = deal(u.id);
  return (!F.status || st(u) === F.status) && (!q || [u.no, d.name, d.phone].some(x => String(x ?? '').toLowerCase().includes(q)));
}
function unitsBody() {
  const el = $('#body'); if (!el) return;
  const all = S.units.filter(inScope), us = all.filter(hit), b = bld(F.b);
  const group = x => {
    const mine = sorted(us.filter(u => u.b === x.id));
    if (!mine.length) return '';
    return (F.b ? '' : `<h2 class="bt">${esc(x.name)}</h2>`) + [...new Set(mine.map(u => +u.floor))].map(f => `<h3 class="fl">${floorName(f, x)}</h3><div class="tiles">${mine.filter(u => +u.floor === f).map(tile).join('')}</div>`).join('');
  };
  const list = buildings().map(group).join('');
  const none = !S.buildings.length ? 'ابدأ بإضافة أول مبنى.' : !all.length ? 'لا توجد شقق في هذا المبنى بعد.' : 'لا توجد شقق مطابقة. غيّر الحالة أو البحث.';
  el.innerHTML = (b ? `<div class="split"><div class="sticky">${b.facade ? facade(b, hit) : photoMap(b, hit)}</div><div>${list || `<p class="empty">${none}</p>`}</div></div>` : list || `<p class="empty">${none}</p>`);
  $('#counts').innerHTML = [['', 'الكل', all.length], ...Object.entries(ST).map(([k, t]) => [k, t, all.filter(u => st(u) === k).length])]
    .map(([k, t, n]) => `<button data-f="${k}" data-s="${k}" aria-pressed="${F.status === k}"><b>${n}</b>${k ? `<span class="tag" data-s="${k}">${t}</span>` : `<span>${t}</span>`}</button>`).join('');
}
const seg = u => `<div class="seg" role="group" aria-label="حالة الشقة">${Object.entries(ST).map(([k, v]) => `<button data-set="${k}" data-id="${esc(u.id)}" data-s="${k}" aria-pressed="${st(u) === k}">${v}</button>`).join('')}</div>`;

function unitPage(u) {
  const b = bld(u.b), d = deal(u.id), s = st(u), ph = u.photos || [], w = worth(u), paid = +d.paid || 0, links = S.shares.filter(x => x.unit === u.id);
  return `<div class="cols"><div>
    <section class="sheet"><div class="sh"><h2>صور الشقة</h2><label class="btn quiet s">${ico('camera')}أضف صورًا<input type="file" id="pics" accept="image/*" multiple hidden data-up="${esc(u.id)}"></label></div>
      ${ph.length ? `<div class="pics">${ph.map((p, i) => `<figure><img src="${esc(photoUrl(p))}" alt="صورة ${i + 1}" loading="lazy"><figcaption>${i ? `<button data-main="${i}">اجعلها الأولى</button>` : '<span>الصورة الأولى</span>'}<button data-rm="${i}" class="late">حذف</button></figcaption></figure>`).join('')}</div>` : `<label class="drop" for="pics">${ico('camera')}<b>أضف صور الشقة من جوالك</b><span>حتى تضيفها سيرى العميل صور المبنى فقط.</span></label>`}</section>
    <section class="sheet"><div class="sh"><h2>المواصفات</h2><button class="btn quiet s" data-edit="${esc(u.id)}">${ico('edit')}تعديل</button></div>
      <dl class="facts"><div><dt>المساحة</dt><dd>${num(u.area)} م²</dd></div><div><dt>الغرف</dt><dd>${num(u.rooms)}</dd></div><div><dt>الحمّامات</dt><dd>${num(u.baths)}</dd></div><div><dt>السعر</dt><dd>${u.price ? cash(u.price) : 'بلا سعر'}</dd></div>${u.facing ? `<div><dt>الاتجاه</dt><dd>${esc(u.facing)}</dd></div>` : ''}</dl>${u.note ? `<p>${esc(u.note)}</p>` : ''}</section>
  </div><div>
    <section class="sheet first"><h2>الحالة</h2>${seg(u)}</section>
    ${s === 'available' ? '' : `<section class="sheet"><div class="sh"><h2>العميل</h2><button class="btn quiet s" data-edit="${esc(u.id)}">${ico('edit')}تعديل</button></div>
      <p class="who">${esc(d.name || 'لم يُضف اسم العميل')}</p>${d.phone ? `<p><a href="tel:${esc(latin(d.phone).replace(/[^\d+]/g, ''))}">${ltr(d.phone)}</a></p>` : ''}
      <dl class="facts"><div><dt>المتفق عليه</dt><dd>${cash(w)}</dd></div><div><dt>المدفوع</dt><dd>${cash(paid)}</dd></div><div><dt>المتبقي</dt><dd>${cash(Math.max(0, w - paid))}</dd></div>${s === 'reserved' && d.until ? `<div><dt>ينتهي الحجز</dt><dd class="${late(u) ? 'late' : ''}">${ltr(d.until)}</dd></div>` : ''}</dl>
      <div class="paid"><i style="width:${w ? Math.min(100, paid / w * 100) : 0}%"></i></div>${d.note ? `<p class="mt">${esc(d.note)}</p>` : ''}</section>`}
    <section class="sheet"><h2>إرسال لعميل</h2><p>يرى العميل صور هذه الشقة وبياناتها فقط. لا يرى بقية الشقق ولا أسماء العملاء.</p><button class="btn wa wide" data-send="${esc(u.id)}">${ico('share')}أرسل الشقة</button>
      ${hosted() && links.length ? `<ul class="feed">${links.map(l => `<li><span>رابط ${l.price ? 'مع السعر' : 'بدون سعر'}<small>فُتح ${num(l.views)} مرة</small></span><button class="btn quiet s late" data-stop="${esc(l.id)}">أوقف الرابط</button></li>`).join('')}</ul>` : ''}</section>
  </div></div>`;
}

/* ---------- other views ---------- */
const V = {
  units: () => `<div class="pickb scroll" role="group" aria-label="المبنى"><button data-b="" aria-pressed="${!F.b}">كل المباني</button>${buildings().map(b => `<button data-b="${esc(b.id)}" aria-pressed="${F.b === b.id}">${esc(b.name)}</button>`).join('')}</div>
    <div id="counts"></div><label class="find">${ico('search')}<input id="q" type="search" placeholder="رقم الشقة أو اسم العميل أو جواله" aria-label="بحث" value="${esc(F.q)}"></label>
    ${S.settings.demo ? '<p class="demo">الأسعار والمساحات وأسماء العملاء الحالية تجريبية. <button data-real>أخفِ التنبيه</button></p>' : ''}<div id="body"></div>`,
  buildings: () => S.buildings.length ? `<div class="blds">${buildings().map(b => {
    const us = S.units.filter(u => u.b === b.id), c = k => us.filter(u => st(u) === k).length;
    return `<article class="bld"><img src="${esc(cover(b))}" alt="${esc(b.name)}" loading="lazy"><div><h2>${esc(b.name)}</h2><p>${esc(b.address || 'بلا عنوان')}</p>
      <div class="bar">${Object.keys(ST).map(k => c(k) ? `<i data-s="${k}" style="flex:${c(k)}"></i>` : '').join('')}</div>
      <p class="legend">${us.length ? Object.keys(ST).filter(c).map(k => `<span class="tag" data-s="${k}">${ST[k]} ${c(k)}</span>`).join('') : 'لا توجد شقق'}</p>
      <div class="acts"><button class="btn dark s" data-open="${esc(b.id)}">عرض الشقق</button><button class="btn quiet s" data-bedit="${esc(b.id)}">تعديل</button></div></div></article>`;
  }).join('')}</div>` : '<div class="sheet"><p class="empty">أضف أول مبنى وحدد عدد أدواره وشققه، وتُنشأ الشقق تلقائيًا.</p></div>',
  clients() {
    const us = S.units.filter(u => st(u) !== 'available').sort((a, b) => late(b) - late(a) || String(deal(b.id).date).localeCompare(String(deal(a.id).date)));
    const t = us.reduce((a, u) => [a[0] + worth(u), a[1] + (+deal(u.id).paid || 0)], [0, 0]);
    return us.length ? `<section class="sheet money"><div>المتفق عليه<b>${cash(t[0])}</b></div><div>المحصّل<b>${cash(t[1])}</b></div><div>المتبقي<b>${cash(t[0] - t[1])}</b></div></section>
      <div class="cards">${us.map(u => { const d = deal(u.id), w = worth(u), p = +d.paid || 0; return `<a class="sheet client" href="#unit-${esc(u.id)}"><span class="row"><strong>${esc(d.name || 'بلا اسم')}</strong>${tag(u)}</span><span class="mute">شقة ${esc(u.no)}، ${esc(bld(u.b)?.name)}</span>${d.phone ? `<span class="mute">${ltr(d.phone)}</span>` : ''}<span class="paid"><i style="width:${w ? Math.min(100, p / w * 100) : 0}%"></i></span><span class="row mute"><span>دفع ${cash(p)}</span><span>باقي ${cash(Math.max(0, w - p))}</span></span>${late(u) ? `<span class="late">انتهى الحجز في ${ltr(d.until)}</span>` : ''}</a>`; }).join('')}</div>`
      : '<div class="sheet"><p class="empty">يظهر هنا كل عميل حجز أو اشترى أو استأجر شقة.</p></div>';
  },
  settings() {
    const c = S.settings;
    return `<div class="cols"><div><form class="sheet" id="sf"><h2>بياناتك عند العميل</h2><div class="grid">${inp('cCo', 'اسم الشركة', c.company || 'دار القمة', 'maxlength="60"')}${inp('cCur', 'رمز العملة', c.currency || 'ر.س', 'maxlength="12"')}
      ${inp('cWa', 'واتساب مع رمز الدولة', c.whatsapp, 'type="tel" dir="ltr" maxlength="20" placeholder="9665…"')}${inp('cPhone', 'رقم الاتصال', c.phone, 'type="tel" dir="ltr" maxlength="20"')}</div>
      <p>يظهر زر واتساب في صفحة الشقة ليرد عليك العميل مباشرة.</p><button class="btn dark">حفظ</button></form>
      ${hosted() ? `<form class="sheet" id="pf"><h2>كلمة المرور</h2><input type="text" autocomplete="username" value="dar-alqimma" hidden><div class="grid">
        <label class="w">الحالية<input id="pOld" type="password" autocomplete="current-password" dir="ltr"></label>
        <label>الجديدة<input id="pNew" type="password" autocomplete="new-password" dir="ltr" maxlength="100"></label><label>أعد كتابتها<input id="pNew2" type="password" autocomplete="new-password" dir="ltr" maxlength="100"></label>
        <label class="check w"><input type="checkbox" id="pShow">أظهر ما أكتبه</label></div>
        <p>8 أحرف على الأقل. التغيير يُخرج كل الأجهزة الأخرى.</p><p class="msg" id="pMsg" role="alert"></p><button class="btn dark">غيّر كلمة المرور</button></form>` : ''}</div>
      <section class="sheet"><h2>آخر التغييرات</h2>${S.log.length ? `<ul class="feed">${S.log.slice(0, 30).map(l => `<li><span>${esc(l.text)}<small>${ltr(when(l.at))}</small></span></li>`).join('')}</ul>` : '<p>يظهر هنا كل تغيير تعمله.</p>'}</section></div>${hosted() ? '<button class="btn quiet" data-out>خروج</button>' : ''}`;
  }
};

/* ---------- dialogs ---------- */
let open = null;
D.addEventListener('close', () => { document.body.append($('#toast')); open = null; });
function show(html, cls = '') { document.body.append($('#toast')); D.className = cls; D.innerHTML = html; if (!D.open) D.showModal(); D.scrollTop = 0; }
function ask(title, text, yes) {
  return new Promise(done => {
    show(`<form method="dialog"><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="foot"><button class="btn bad" value="y">${esc(yes)}</button><button class="btn quiet" value="">إلغاء</button></div></form>`);
    open = null; D.returnValue = ''; D.addEventListener('close', () => done(D.returnValue === 'y'), { once: true });
  });
}
const inp = (id, label, v, x = '') => `<label>${label}<input id="${id}" value="${esc(v)}" ${x}></label>`;
const N = 'type="number" min="0" step="any" inputmode="decimal" dir="ltr"';
const opt = (o, v) => o.map(([k, t]) => `<option value="${esc(k)}" ${String(v ?? '') === String(k) ? 'selected' : ''}>${esc(t)}</option>`).join('');
const val = k => $('#' + k).value.trim(), nval = k => Math.max(0, +latin(val(k)) || 0);
const foot = del => `<p class="msg late" id="err" role="alert"></p><div class="foot"><button class="btn dark">حفظ</button><button type="button" class="btn quiet" data-close>إلغاء</button>${del ? `<button type="button" class="btn quiet push late" data-del>${del}</button>` : ''}</div>`;
const fill = v => { for (const k in v || {}) { const e = $('#' + k, D); if (e && e.type !== 'file') e.value = v[k]; } };
const err = t => { $('#err').textContent = t; };

function editUnit(id, vals, to) {
  const u = id ? unit(id) : { b: F.b || buildings()[0]?.id, floor: 1, status: 'available', rooms: 3, baths: 2 };
  if (!u) return; if (!S.buildings.length) return editBuilding(null);
  const d = id ? deal(id) : {}, b = bld(u.b); open = { kind: 'unit', id };
  const floors = x => Array.from({ length: Math.max(+x?.floors || 1, +u.floor || 0) + 1 }, (_, i) => [i, floorName(i, x)]);
  show(`<form id="uf" novalidate><h2>${id ? 'شقة ' + esc(u.no) : 'شقة جديدة'}</h2><div class="grid">
    ${id ? '' : `<label class="w">المبنى<select id="uB">${opt(buildings().map(x => [x.id, x.name]), u.b)}</select></label>`}
    ${inp('uNo', 'رقم الشقة', u.no, 'maxlength="12"')}<label>الدور<select id="uFloor">${opt(floors(b), u.floor)}</select></label>
    ${inp('uArea', 'المساحة (م²)', u.area, N)}${inp('uPrice', 'السعر', u.price, N)}${inp('uRooms', 'الغرف', u.rooms, N)}${inp('uBaths', 'الحمّامات', u.baths, N)}
    ${inp('uFacing', 'الاتجاه', u.facing, 'maxlength="40"')}<label>الحالة<select id="uStatus">${opt(Object.entries(ST), to || st(u))}</select></label>
    <label class="w">وصف يراه العميل<textarea id="uNote" rows="2" maxlength="400">${esc(u.note)}</textarea></label></div>
    <div class="grid" id="dealBox"><h3>العميل والدفعات <small>(لك فقط)</small></h3>${inp('dName', 'اسم العميل', d.name, 'maxlength="80"')}${inp('dPhone', 'جواله', d.phone, 'type="tel" dir="ltr" maxlength="20"')}
    ${inp('dPrice', 'المبلغ المتفق عليه', d.price || u.price, N)}${inp('dPaid', 'المدفوع', d.paid, N)}${inp('dDate', 'التاريخ', d.date || today(), 'type="date"')}<div id="untilBox">${inp('dUntil', 'ينتهي الحجز في', d.until, 'type="date"')}</div>
    <label class="w">ملاحظات خاصة<textarea id="dNote" rows="2" maxlength="600">${esc(d.note)}</textarea></label></div>${foot(id && 'حذف الشقة')}</form>`);
  fill(vals);
  const sync = () => { $('#dealBox').hidden = val('uStatus') === 'available'; $('#untilBox').hidden = val('uStatus') !== 'reserved'; }; $('#uStatus').onchange = sync; sync();
  if (!id) $('#uB').onchange = () => { $('#uFloor').innerHTML = opt(floors(bld(val('uB'))), 1); };
  if (id) $('[data-del]', D).onclick = async () => {
    if (!await ask(`حذف شقة ${u.no}؟`, 'تُحذف مع بيانات العميل، وتتوقف روابطها عند العملاء.', 'احذف الشقة')) return;
    const od = S.deals[id], links = S.shares.filter(x => x.unit === id), ops = [['units', id, u], ['deals', id, od], ...links.map(x => ['shares', x.id, x])].filter(o => o[2]);
    location.hash = 'units';
    run(ops.map(([col, i]) => ({ col, id: i, data: null })), `حُذفت شقة ${u.no}`, () => run(ops.map(([col, i, data]) => ({ col, id: i, data })), `استُعيدت شقة ${u.no}`));
  };
  $('#uf').onsubmit = async e => {
    e.preventDefault();
    const no = latin(val('uNo')), s = val('uStatus'), bid = id ? u.b : val('uB'), cur = id ? S.deals[id] : null, key = id || uid();
    if (!no) return err('اكتب رقم الشقة.');
    if (S.units.some(x => x.id !== id && x.b === bid && String(x.no) === no)) return err('الرقم مستخدم لشقة أخرى في هذا المبنى.');
    if (s !== 'available' && nval('dPaid') > nval('dPrice')) return err('المدفوع أكبر من المبلغ المتفق عليه.');
    if (s === 'available' && cur?.name && !e.target.dataset.sure) { e.target.dataset.sure = 1; return err(`الحفظ يحذف بيانات العميل ${cur.name}. اضغط حفظ مرة أخرى للتأكيد.`); }
    const ops = [{ col: 'units', id: key, data: { ...(id ? unit(id) : { photos: [] }), b: bid, no, floor: +val('uFloor'), area: nval('uArea'), price: nval('uPrice'), rooms: nval('uRooms'), baths: nval('uBaths'), facing: val('uFacing'), note: val('uNote'), status: s } }];
    if (s !== 'available') ops.push({ col: 'deals', id: key, data: { name: val('dName'), phone: latin(val('dPhone')), price: nval('dPrice'), paid: nval('dPaid'), date: val('dDate'), until: s === 'reserved' ? val('dUntil') : '', note: val('dNote') } });
    else if (cur) ops.push({ col: 'deals', id: key, data: null });
    const btn = $('.btn.dark', D); btn.disabled = true;
    if (await run(ops, !id ? `أُضيفت شقة ${no}` : s !== st(u) ? `شقة ${no}: من ${ST[st(u)]} إلى ${ST[s]}` : `عُدّلت شقة ${no}`)) { D.close(); if (!id) location.hash = 'unit-' + key; } else btn.disabled = false;
  };
}

function editBuilding(id, vals) {
  const b = id ? bld(id) : { floors: 4 }; if (!b) return; open = { kind: 'building', id };
  show(`<form id="bf" novalidate><h2>${id ? esc(b.name) : 'مبنى جديد'}</h2><div class="grid">${inp('bName', 'اسم المبنى أو رقمه', b.name, 'maxlength="60"')}${inp('bAddr', 'العنوان أو الحي', b.address, 'maxlength="120"')}
    ${inp('bFloors', 'عدد الأدوار فوق الأرضي', b.floors, N)}<label>الدور الأخير<select id="bRoof">${opt([['', 'دور عادي'], ['1', 'ملحق']], b.roof ? '1' : '')}</select></label>
    ${id ? '' : `<h3>إنشاء الشقق تلقائيًا <small>(تعدّلها لاحقًا)</small></h3>${inp('gPer', 'عدد الشقق في كل دور', 4, N)}${inp('gArea', 'المساحة (م²)', '', N)}${inp('gRooms', 'الغرف', 3, N)}${inp('gBaths', 'الحمّامات', 2, N)}${inp('gPrice', 'السعر', '', N)}`}
    <label class="w">صور المبنى ${b.photos?.length ? `<small>(${b.photos.length} محفوظة، الجديدة تظهر أولًا)</small>` : ''}<input type="file" id="bPics" accept="image/*" multiple></label></div>${foot(id && 'حذف المبنى')}</form>`);
  fill(vals);
  if (id) $('[data-del]', D).onclick = async () => {
    const us = S.units.filter(u => u.b === id), ids = new Set(us.map(u => u.id));
    if (!await ask(`حذف ${b.name}؟`, `يُحذف المبنى ومعه ${us.length ? flats(us.length) : 'صوره'} وبيانات عملائه نهائيًا، ولا يمكن التراجع.`, 'احذف المبنى')) return;
    if (F.b === id) F.b = '';
    run([...us.map(u => ({ col: 'units', id: u.id, data: null })), ...us.filter(u => S.deals[u.id]).map(u => ({ col: 'deals', id: u.id, data: null })), ...S.shares.filter(x => ids.has(x.unit)).map(x => ({ col: 'shares', id: x.id, data: null })), { col: 'buildings', id, data: null }], `حُذف ${b.name}`);
  };
  $('#bf').onsubmit = async e => {
    e.preventDefault();
    const name = val('bName'), floors = Math.round(nval('bFloors')), per = id ? 0 : Math.round(nval('gPer')), key = id || uid();
    if (!name) return err('اكتب اسم المبنى.');
    if (floors < 1 || floors > 60) return err('عدد الأدوار من 1 إلى 60.');
    if (floors * per > 200) return err('أكثر من 200 شقة دفعة واحدة. قلّل العدد وأضف الباقي لاحقًا.');
    const btn = $('.btn.dark', D); btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    let added = [];
    try { for (const f of $('#bPics').files) added.push(await upload(f)); } catch (x) { err(x.message); btn.disabled = false; btn.textContent = 'حفظ'; return; }
    const ops = [{ col: 'buildings', id: key, data: { ...(id ? bld(id) : {}), name, address: val('bAddr'), floors, roof: !!val('bRoof'), photos: [...added, ...(b.photos || [])] } }];
    for (let f = 1; f <= floors; f++) for (let i = 1; i <= per; i++) ops.push({ col: 'units', id: `${key}-${f}-${i}`, data: { b: key, no: `${f}${pad(i)}`, floor: f, area: nval('gArea'), rooms: nval('gRooms'), baths: nval('gBaths'), price: nval('gPrice'), facing: '', note: '', status: 'available', photos: [] } });
    if (await run(ops, id ? `عُدّل ${name}` : `أُضيف ${name}${per ? ` ومعه ${flats(floors * per)}` : ''}`)) { D.close(); if (!id) { F.b = key; F.status = F.q = ''; try { localStorage.b = key; } catch {} location.hash = 'units'; draw(true); } }
    else { btn.disabled = false; btn.textContent = 'حفظ'; }
  };
}

async function send(id) {
  const u = unit(id); if (!u) return; const b = bld(u.b);
  let price = true; try { price = localStorage.price !== '0'; } catch {}
  const text = link => { const x = publicUnit({ unit: u, building: b, settings: S.settings, showPrice: price, url: photoUrl }); return [unitTitle(u, b), `${x.floor}، ${num(u.area)} م²، ${rooms(u.rooms)}، ${baths(u.baths)}`, x.price && `السعر: ${x.price}`, x.note, link && `الصور والتفاصيل: ${link}`].filter(Boolean).join('\n'); };
  async function paint() {
    try { localStorage.price = price ? 1 : 0; } catch {}
    let link = '', bad = '';
    if (hosted()) {
      let s = S.shares.find(x => x.unit === id && !!x.price === price);
      if (!s) { s = { id: token(), unit: id, price, at: new Date().toISOString() }; try { await commit([{ col: 'shares', id: s.id, data: s }]); } catch (e) { bad = e.message; } }
      link = shareUrl(s.id);
    }
    const msg = text(link);
    show(`<div class="send"><h2>إرسال شقة ${esc(u.no)}</h2>
      <div class="seg two" role="group" aria-label="السعر"><button data-p="1" aria-pressed="${price}">مع السعر</button><button data-p="" aria-pressed="${!price}">بدون سعر</button></div>
      <pre>${esc(msg)}</pre>
      ${hosted() ? '' : '<p class="note">الرابط الذي يفتح الصور عند العميل يعمل بعد نشر الموقع. الآن تُرسل البيانات كنص.</p>'}
      ${S.settings.whatsapp ? '' : '<p class="note">أضف رقم واتسابك في <a href="#settings" data-close>الإعدادات</a> ليظهر للعميل زر التواصل معك.</p>'}
      ${bad ? `<p class="late">تعذّر إنشاء الرابط: ${esc(bad)}</p>` : `<a class="btn wa wide" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">إرسال عبر واتساب</a>`}
      <div class="pair"><button class="btn quiet" data-copy>${hosted() ? 'نسخ الرابط' : 'نسخ النص'}</button><button class="btn quiet" data-view>معاينة ما يراه العميل</button></div>
      <button class="btn quiet" data-close>إغلاق</button></div>`);
    D.querySelectorAll('[data-p]').forEach(x => x.onclick = () => { price = !!x.dataset.p; paint(); });
    $('[data-copy]', D).onclick = async () => { try { await navigator.clipboard.writeText(link || msg); toast('تم النسخ'); } catch { toast('منع المتصفح النسخ. ظلّل النص وانسخه.'); } };
    $('[data-view]', D).onclick = () => {
      show(`<div class="viewbar"><button class="btn quiet s" data-back>${ico('back')}رجوع</button><span>هذا ما يراه العميل</span></div>${shareView(publicUnit({ unit: u, building: b, settings: S.settings, showPrice: price, url: photoUrl }))}`, 'big');
      shareInit(D); $('[data-back]', D).onclick = paint;
    };
  }
  await paint();
}

async function setStatus(id, s) {
  const u = unit(id); if (!u || st(u) === s) return;
  const had = S.deals[id], old = { ...u };
  if (s !== 'available' && !had?.name) return editUnit(id, null, s);
  if (s === 'available' && had?.name && !await ask(`إعادة شقة ${u.no} إلى المتاحة؟`, `تُحذف بيانات العميل ${had.name} ودفعاته من هذه الشقة.`, 'أعدها متاحة')) return;
  const ops = [{ col: 'units', id, data: { ...u, status: s } }];
  if (s === 'available') { if (had) ops.push({ col: 'deals', id, data: null }); } else ops.push({ col: 'deals', id, data: { ...had, until: s === 'reserved' ? had.until : '' } });
  run(ops, `شقة ${u.no}: من ${ST[st(u)]} إلى ${ST[s]}`, () => run([{ col: 'units', id, data: old }, ...(had ? [{ col: 'deals', id, data: had }] : [])], `عادت شقة ${u.no} إلى ${ST[st(old)]}`));
}

/* ---------- shell ---------- */
let shown = '';
const route = () => { const h = location.hash.slice(1); return h.startsWith('unit-') && unit(h.slice(5)) ? ['unit', unit(h.slice(5))] : [NAV[h] ? h : 'units']; };
const brand = `<a class="brand" href="#units"><svg><use href="#mark"/></svg><span><b>دار القمة</b>إدارة الشقق</span></a>`;
function draw(force) {
  if (!S.ready) {
    const k = S.need || S.error || 'wait'; if (shown === k) return; shown = k;
    A.innerHTML = S.need ? `<div class="gate"><form id="lf">${brand}<label>كلمة المرور<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn dark">دخول</button><p class="msg late" role="alert"></p></form></div>` : `<p class="wait">${esc(S.error || 'جارٍ التحميل…')}</p>`;
    return;
  }
  const [v, u] = route(), key = v + (u?.id || '') + (v === 'units' ? F.b : ''), b = u ? bld(u.b) : v === 'units' ? bld(F.b) : null, fresh = force === true || shown !== key;
  const typing = !fresh && A.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.type !== 'file';
  if (fresh || (!typing && v !== 'settings')) {
    const y = scrollY, title = u ? `شقة ${esc(u.no)}` : v === 'units' ? esc(b?.name || 'كل الشقق') : NAV[v][0];
    A.innerHTML = `<div class="board"><aside class="side">${brand}<nav>${Object.entries(NAV).map(([k, [t, i]]) => `<a href="#${k}" ${k === (u ? 'units' : v) ? 'aria-current="page"' : ''}>${ico(i)}<span>${t}</span></a>`).join('')}</nav></aside>
      <main><header class="ban"><img src="${esc(cover(b))}" alt=""><div>${u ? `<a class="up" href="#units">${ico('back')}الشقق</a>` : ''}<h1>${title}</h1>${u ? `<p>${esc(b?.name)}، ${floorName(u.floor, b)}</p>` : b?.address ? `<p>${esc(b.address)}</p>` : ''}</div>
      ${u ? `<button class="btn white" data-send="${esc(u.id)}">${ico('share')}أرسل لعميل</button>` : v === 'units' ? `<button class="btn white" data-edit="">${ico('plus')}شقة</button>` : v === 'buildings' ? `<button class="btn white" data-bedit="">${ico('plus')}مبنى</button>` : ''}</header>
      <div class="view">${u ? unitPage(u) : V[v]()}</div></main></div>`;
    scrollTo({ top: fresh && force !== true ? 0 : y, behavior: 'instant' });
  }
  shown = key; if (v === 'units') unitsBody();
}
A.addEventListener('input', e => { if (e.target.id === 'q') { F.q = e.target.value; unitsBody(); } });
A.addEventListener('change', async e => {
  if (e.target.id === 'pShow') for (const i of ['pOld', 'pNew', 'pNew2']) $('#' + i).type = e.target.checked ? 'text' : 'password';
  const id = e.target.dataset.up; if (!id) return;
  const files = [...e.target.files], ids = []; let i = 0;
  try { for (const f of files) { toast(`جارٍ رفع الصورة ${++i} من ${files.length}…`); ids.push(await upload(f)); } } catch (x) { toast(x.message || 'تعذّر رفع الصورة'); }
  e.target.value = ''; const u = unit(id);
  if (ids.length && u) await run([{ col: 'units', id, data: { ...u, photos: [...(u.photos || []), ...ids] } }], `أُضيفت ${ids.length === 1 ? 'صورة' : ids.length + ' صور'} لشقة ${u.no}`);
});
document.addEventListener('click', async e => {
  const x = e.target.closest('button,a'); if (!x) return; const d = x.dataset;
  if ('close' in d) D.close();
  if (!A.contains(x)) return;
  if ('set' in d) setStatus(d.id, d.set);
  else if ('send' in d) send(d.send);
  else if ('edit' in d) editUnit(d.edit || null);
  else if ('pins' in d) editPins(d.pins);
  else if ('bedit' in d) editBuilding(d.bedit || null);
  else if ('b' in d || 'open' in d) { F.b = d.b ?? d.open; F.status = F.q = ''; try { localStorage.b = F.b; } catch {} if ('open' in d) location.hash = 'units'; draw(true); }
  else if ('f' in d) { F.status = F.status === d.f ? '' : d.f; unitsBody(); $(`[data-f="${d.f}"]`)?.focus({ preventScroll: true }); }
  else if ('main' in d || 'rm' in d) {
    const u = route()[1], ph = [...u.photos], i = +(d.main ?? d.rm), [p] = ph.splice(i, 1);
    if ('main' in d) run([{ col: 'units', id: u.id, data: { ...u, photos: [p, ...ph] } }], 'تغيّرت الصورة الأولى');
    else if (await ask('حذف الصورة؟', 'تُحذف نهائيًا من الشقة ومن الروابط المرسلة.', 'احذف الصورة') && await run([{ col: 'units', id: u.id, data: { ...u, photos: ph } }], 'حُذفت الصورة')) dropPhoto(p);
  }
  else if ('stop' in d) { if (await ask('إيقاف الرابط؟', 'لن يفتح عند أي عميل أرسلته له. يمكنك إنشاء رابط جديد.', 'أوقف الرابط')) run([{ col: 'shares', id: d.stop, data: null }], 'أُوقف الرابط'); }
  else if ('real' in d) run([{ col: 'settings', id: 'main', data: { ...S.settings, demo: false } }], 'أُخفي التنبيه');
  else if ('out' in d) logout();
});
A.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'lf') { const m = $('.msg', A), b = $('button', e.target); b.disabled = true; m.textContent = ''; try { await login($('#pw').value); } catch (x) { m.textContent = x.message; b.disabled = false; } }
  if (e.target.id === 'pf') {
    const m = $('#pMsg'), b = $('button', e.target), say = (t, i) => { m.className = 'msg late'; m.textContent = t; if (i) $('#' + i).focus(); };
    if (!val('pOld')) return say('اكتب كلمة المرور الحالية.', 'pOld');
    if (val('pNew').length < 8) return say('الجديدة قصيرة. اكتب 8 أحرف على الأقل.', 'pNew');
    if (val('pNew') !== val('pNew2')) return say('الكلمتان الجديدتان غير متطابقتين.', 'pNew2');
    b.disabled = true; m.textContent = '';
    try { await changePassword(val('pOld'), val('pNew')); e.target.reset(); for (const i of ['pOld', 'pNew', 'pNew2']) $('#' + i).type = 'password'; toast('تغيّرت كلمة المرور'); } catch (x) { say(x.message); }
    b.disabled = false;
  }
  if (e.target.id === 'sf') run([{ col: 'settings', id: 'main', data: { ...S.settings, company: val('cCo'), currency: val('cCur'), whatsapp: latin(val('cWa')), phone: latin(val('cPhone')) } }], 'حُفظت الإعدادات');
});
addEventListener('hashchange', () => { if (D.open) D.close(); draw(); });
sub(draw);

/* A new version reloads the preview: put an open form back as it was. */
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ F, form: open && { ...open, vals: Object.fromEntries([...D.querySelectorAll('[id]')].filter(e => 'value' in e && e.type !== 'file').map(e => [e.id, e.value])) } }));
const boot = d => {
  Object.assign(F, d?.F); let f = d?.form;
  if (f) sub(() => { if (!f || !S.ready) return; const x = f; f = null; (x.kind === 'unit' ? editUnit : editBuilding)(x.id, x.vals); });
  start();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
