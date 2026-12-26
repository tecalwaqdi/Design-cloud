/* Shared helpers + the public site */
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ST = { available: 'متاحة', reserved: 'محجوزة', sold: 'مباعة' };
const st = u => ST[u.status] ? u.status : 'available';
const FLOORS = { 1: 'الدور الأول', 2: 'الدور الثاني', 3: 'الدور الثالث', 4: 'الدور الرابع', 5: 'الملحق' };
const num = n => Number(n || 0).toLocaleString('en-US');
const cash = n => num(n) + ' ' + (Store.S.settings.currency || 'ر.س');
const count = s => Store.S.units.filter(u => st(u) === s).length;
const sorted = a => [...a].sort((x, y) => x.floor - y.floor || String(x.no).localeCompare(String(y.no), 'en', { numeric: true }));
const priceOf = u => Store.S.settings.hidePrices || !u.price ? 'السعر عند الطلب' : cash(u.price);
const rooms = n => n == 1 ? 'غرفة' : n == 2 ? 'غرفتان' : n <= 10 ? n + ' غرف' : n + ' غرفة';
const baths = n => n == 1 ? 'حمّام' : n == 2 ? 'حمّامان' : n + ' حمّامات';

let toastT;
function toast(text, undo) {
  const t = $('#toast'); t.textContent = text;
  if (undo) { const b = document.createElement('button'); b.textContent = 'تراجع'; b.onclick = () => { t.className = ''; undo(); }; t.append(b); }
  t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', undo ? 9000 : 4000);
}

/* Where each apartment sits on the facade photo (px in facade.jpg, 1100×980), numbered from the right. */
const ROWS = { 5: [98, 100], 4: [237, 138], 3: [378, 138], 2: [519, 138], 1: [660, 140] };
const BAYS = [[762, 306], [590, 170], [417, 171], [245, 170]];
function wall(sel, dim) {
  const out = [];
  for (const f in ROWS) {
    const us = sorted(Store.S.units.filter(u => u.floor == f)), n = us.length, [y, h] = ROWS[f];
    us.forEach((u, i) => {
      const [l, r] = f == 5 ? [388, 1072] : [245, 1068], w = (r - l) / n;
      const [x, ww] = f != 5 && n === 4 ? BAYS[i] : [r - w * (i + 1), w - 3];
      out.push(`<button data-u="${esc(u.id)}" data-s="${st(u)}" class="${dim && dim !== st(u) ? 'off' : ''}" aria-pressed="${sel === u.id}" aria-label="شقة ${esc(u.no)}، ${ST[st(u)]}" title="شقة ${esc(u.no)}: ${ST[st(u)]}" style="left:${x / 11}%;top:${y / 9.8}%;width:${ww / 11}%;height:${h / 9.8}%"><b>${esc(u.no)}</b></button>`);
    });
  }
  return out.join('');
}

const Site = { sel: null, dim: '' };
{
  const S = Store.S;
  const paint = (el, html) => { if (el._h !== html) { el.innerHTML = el._h = html; } };

  function draw() {
    if (!S.ready) {
      const m = S.error || 'جارٍ تحميل الشقق…';
      paint($('#now'), ''); paint($('#rows'), `<p class="empty">${esc(m)}</p>`); paint($('#picked'), `<p>${esc(m)}</p>`);
      return;
    }
    paint($('#now'), S.units.length ? Object.keys(ST).map(k => `<div><b class="num">${count(k)}</b><span>${ST[k]}</span></div>`).join('') : '');
    paint($('#key'), [['', 'الكل'], ...Object.entries(ST)].map(([k, v]) => `<button data-k="${k}" aria-pressed="${Site.dim === k}"><span ${k ? `class="tag" data-s="${k}"` : ''}>${v}</span></button>`).join(''));
    const u = S.units.find(x => x.id === Site.sel) || sorted(S.units).find(x => st(x) === 'available') || S.units[0];
    Site.sel = u?.id;
    paint($('#wall'), wall(Site.sel, Site.dim));
    paint($('#picked'), u ? card(u) : '<h3>لا توجد شقق بعد</h3><p>تُضاف الشقق من لوحة التحكم وتظهر هنا مباشرة.</p>');
    const fr = $('#fRooms'), keep = fr.value;
    paint(fr, '<option value="">الكل</option>' + [...new Set(S.units.map(x => +x.rooms).filter(Boolean))].sort((a, b) => a - b).map(n => `<option value="${n}">${rooms(n)}</option>`).join('')); fr.value = keep;
    list();
    const lu = $('#lUnit'), k2 = lu.value;
    paint(lu, '<option value="">لم أحدد بعد</option>' + sorted(S.units).filter(x => st(x) !== 'sold').map(x => `<option value="${esc(x.id)}">شقة ${esc(x.no)}${st(x) === 'reserved' ? ' (محجوزة، أعلموني إن توفرت)' : ''}</option>`).join('')); lu.value = k2;
    const c = S.settings, w = String(c.whatsapp || '').replace(/\D/g, '');
    const line = (t, h, v) => v ? `<a href="${esc(h)}"${h.startsWith('https') ? ' target="_blank" rel="noopener"' : ''}><small>${t}</small><bdi dir="ltr">${esc(v)}</bdi></a>` : '';
    paint($('#ways'), line('اتصال', 'tel:' + c.phone, c.phone) + (w ? line('واتساب', 'https://wa.me/' + w, c.whatsapp) : '') + line('البريد', 'mailto:' + c.email, c.email));
    $('#addr').textContent = c.address || '';
    $('#demo').textContent = c.demo ? 'المساحات والأسعار والحالات المعروضة بيانات تجريبية.' : '';
  }

  const card = u => `<div><span class="tag" data-s="${st(u)}">${ST[st(u)]}</span><div class="big num">${esc(u.no)}</div>${FLOORS[u.floor] || ''}</div>
    ${st(u) === 'sold' ? '' : `<div class="price num">${priceOf(u)}</div>`}
    <dl><dt>المساحة</dt><dd class="num">${num(u.area)} م²</dd><dt>الغرف</dt><dd>${rooms(+u.rooms)}</dd><dt>الحمّامات</dt><dd>${baths(+u.baths)}</dd>${u.facing ? `<dt>الاتجاه</dt><dd>${esc(u.facing)}</dd>` : ''}</dl>
    ${u.note ? `<p>${esc(u.note)}</p>` : ''}
    ${st(u) === 'sold' ? '<p>تم بيع هذه الشقة.</p>' : `<button class="btn dark" data-ask="${esc(u.id)}">${st(u) === 'reserved' ? 'أعلموني إن توفرت' : 'اطلب هذه الشقة'}</button>`}`;

  function list() {
    const s = $('#fStatus').value, r = $('#fRooms').value, o = $('#fSort').value;
    const us = sorted(S.units).filter(u => (!s || st(u) === s) && (!r || u.rooms == r));
    const row = u => `<div class="unit ${st(u)}"><b class="num">${esc(u.no)}</b><span class="r">${rooms(+u.rooms)}، ${baths(+u.baths)}</span><span class="a num">${num(u.area)} م²</span><span class="p num">${st(u) === 'sold' ? '' : priceOf(u)}</span><span class="tag" data-s="${st(u)}">${ST[st(u)]}</span>${st(u) === 'sold' ? '<span></span>' : `<button class="btn quiet s" data-show="${esc(u.id)}">التفاصيل</button>`}</div>`;
    let h;
    if (!us.length) h = `<p class="empty">${S.units.length ? 'لا توجد شقق بهذه المواصفات. غيّر الحالة أو عدد الغرف.' : 'لا توجد شقق بعد.'}</p>`;
    else if (o === 'no') h = Object.keys(FLOORS).map(f => { const x = us.filter(u => u.floor == f); return x.length ? `<div class="floor"><h3>${FLOORS[f]}</h3><div>${x.map(row).join('')}</div></div>` : ''; }).join('');
    else h = `<div class="floor"><h3>${o === 'low' ? 'الأقل سعرًا' : 'الأكبر مساحة'}</h3><div>${us.sort((a, b) => o === 'low' ? (a.price || 1e12) - (b.price || 1e12) : b.area - a.area).map(row).join('')}</div></div>`;
    paint($('#rows'), h);
  }

  $('#light').oninput = e => $('#shot').style.setProperty('--x', e.target.value + '%');
  $('#light').dispatchEvent(new Event('input'));
  for (const i of ['fStatus', 'fRooms', 'fSort']) $('#' + i).onchange = list;
  $('#key').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { Site.dim = b.dataset.k; draw(); } };
  $('#wall').onclick = e => {
    const b = e.target.closest('[data-u]'); if (!b) return;
    Site.sel = b.dataset.u; draw(); $(`#wall [data-u="${CSS.escape(Site.sel)}"]`)?.focus({ preventScroll: true });
    if (innerWidth <= 860) $('#picked').scrollIntoView({ block: 'nearest' });
  };
  $('#site').addEventListener('click', e => {
    const a = e.target.closest('[data-ask]'), s = e.target.closest('[data-show]');
    if (a) { $('#lUnit').value = a.dataset.ask; $('#contact').scrollIntoView(); $('#lName').focus({ preventScroll: true }); }
    if (s) { Site.sel = s.dataset.show; Site.dim = ''; draw(); $(innerWidth <= 860 ? '#picked' : '#facade').scrollIntoView({ block: innerWidth <= 860 ? 'center' : 'start' }); }
  });
  $('#lead').onsubmit = async e => {
    e.preventDefault();
    const m = $('#lMsg'), b = $('#lead button'), name = $('#lName').value.trim();
    const phone = $('#lPhone').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    if (name.length < 2) { m.textContent = 'اكتب اسمك.'; return $('#lName').focus(); }
    if (!/^\+?[\d\s-]{8,18}$/.test(phone)) { m.textContent = 'اكتب رقم جوال صحيحًا.'; return $('#lPhone').focus(); }
    b.disabled = true; m.textContent = 'جارٍ الإرسال…';
    try { await Store.addLead({ name, phone, unit: $('#lUnit').value, note: $('#lNote').value.trim() }); e.target.reset(); m.textContent = 'وصلنا طلبك، وسنتواصل معك على رقمك.'; }
    catch (x) { m.textContent = 'لم يُرسل الطلب: ' + (x.message || 'حاول مرة أخرى'); }
    b.disabled = false;
  };
  Store.sub(draw); draw();
}
