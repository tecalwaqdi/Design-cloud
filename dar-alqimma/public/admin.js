/* Management dashboard */
{
  const S = Store.S, A = $('#admin'), D = $('#dlg');
  const VIEWS = { admin: 'نظرة عامة', 'admin-units': 'الشقق', 'admin-deals': 'الحجوزات والمبيعات', 'admin-leads': 'طلبات العملاء', 'admin-log': 'سجل التغييرات', 'admin-settings': 'الإعدادات' };
  const LEAD = { new: 'جديد', contacted: 'تم التواصل', done: 'منتهٍ' };
  const F = { q: '', status: '', floor: '' };
  let gate = '', shown = '', open = null;
  const view = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : null; };
  const unit = id => S.units.find(u => u.id === id);
  const deal = id => S.deals[id] || {};
  const pad = n => String(n).padStart(2, '0');
  const day = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => day(new Date());
  const when = t => { const d = new Date(t); return isNaN(d) ? '' : `${day(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const late = u => st(u) === 'reserved' && deal(u.id).until && deal(u.id).until < today();
  const worth = u => +deal(u.id).price || +u.price || 0;
  const sum = (a, f) => a.reduce((t, x) => t + (+f(x) || 0), 0);
  const seg = u => `<div class="seg" role="group" aria-label="حالة شقة ${esc(u.no)}">${Object.entries(ST).map(([k, v]) => `<button data-set="${k}" data-id="${esc(u.id)}" data-s="${k}" aria-pressed="${st(u) === k}">${v}</button>`).join('')}</div>`;
  const opt = (o, v) => Object.entries(o).map(([k, t]) => `<option value="${esc(k)}" ${String(v ?? '') === k ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const table = (heads, rows) => `<div class="scroll"><table class="stack"><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td data-l="${heads[i]}"><div>${c}</div></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* ---------- changes ---------- */
  async function run(ops, text, undo) {
    try { await Store.commit(ops, text); toast(text, undo); return true; }
    catch (e) { toast('لم يُحفظ التغيير: ' + (e.message || 'حاول مرة أخرى')); return false; }
  }
  async function setStatus(id, s) {
    const u = unit(id); if (!u || st(u) === s) return;
    const had = S.deals[id], old = { ...u };
    if (s === 'available' && had && !await ask(`إعادة شقة ${u.no} إلى المتاحة؟`, `سيُحذف سجل العميل ${had.name || ''} ودفعاته من هذه الشقة.`, 'أعدها متاحة')) return;
    const ops = [{ col: 'units', id, data: { ...u, status: s } }];
    if (s === 'available') { if (had) ops.push({ col: 'deals', id, data: null }); }
    else ops.push({ col: 'deals', id, data: { price: u.price || 0, paid: 0, ...had, date: had?.date || today() } });
    const back = () => run([{ col: 'units', id, data: old }, { col: 'deals', id, data: had || null }], `أُعيدت شقة ${u.no} إلى: ${ST[st(old)]}`);
    const ok = await run(ops, `شقة ${u.no}: ${ST[st(u)]} ← ${ST[s]}`, back);
    if (ok && s !== 'available' && !had?.name) edit(id);
  }

  /* ---------- dialogs ---------- */
  function ask(title, text, yes) {
    return new Promise(done => {
      D.innerHTML = `<form method="dialog"><h2 style="font-size:24px">${esc(title)}</h2><p>${esc(text)}</p><div class="foot"><button class="btn bad" value="y">${esc(yes)}</button><button class="btn quiet" value="">إلغاء</button></div></form>`;
      open = null; D.returnValue = ''; if (!D.open) D.showModal();
      D.addEventListener('close', () => done(D.returnValue === 'y'), { once: true });
    });
  }
  const inp = (id, label, v, x = '') => `<label>${label}<input id="${id}" value="${esc(v)}" ${x}></label>`;
  const N = 'type="number" min="0" step="any" inputmode="decimal" dir="ltr"';
  function edit(id, vals) {
    const u = id ? unit(id) : { floor: F.floor || 1, status: 'available', rooms: 3, baths: 2 }; if (!u) return;
    const d = id ? deal(id) : {}; open = { id: id || '' };
    D.innerHTML = `<form id="uf" novalidate><h2 style="font-size:26px">${id ? 'شقة ' + esc(u.no) : 'إضافة شقة'}</h2>
      <div class="grid">${inp('uNo', 'رقم الشقة', u.no, 'maxlength="12" required')}<label>الدور<select id="uFloor">${opt(FLOORS, u.floor)}</select></label>
      ${inp('uArea', 'المساحة (م²)', u.area, N)}${inp('uPrice', 'السعر المعلن', u.price, N)}${inp('uRooms', 'الغرف', u.rooms, N)}${inp('uBaths', 'الحمّامات', u.baths, N)}
      ${inp('uFacing', 'الاتجاه', u.facing, 'maxlength="40"')}<label>الحالة<select id="uStatus">${opt(ST, st(u))}</select></label>
      <label class="w">وصف يظهر للزوار<textarea id="uNote" rows="2" maxlength="400">${esc(u.note)}</textarea></label></div>
      <div class="grid" id="dealBox"><h3>العميل والدفعات <small class="small">(للإدارة فقط)</small></h3>
      ${inp('dName', 'اسم العميل', d.name, 'maxlength="80"')}${inp('dPhone', 'جوال العميل', d.phone, 'type="tel" dir="ltr" maxlength="20"')}
      ${inp('dPrice', 'السعر المتفق عليه', d.price || u.price, N)}${inp('dPaid', 'المدفوع', d.paid, N)}
      ${inp('dDate', 'تاريخ العملية', d.date || today(), 'type="date"')}<span id="untilBox">${inp('dUntil', 'ينتهي الحجز في', d.until, 'type="date"')}</span>
      <label class="w">ملاحظات داخلية<textarea id="dNote" rows="2" maxlength="600">${esc(d.note)}</textarea></label></div>
      <p class="msg late" id="uMsg" role="alert"></p>
      <div class="foot"><button class="btn dark">حفظ</button><button type="button" class="btn quiet" data-close>إلغاء</button>${id ? '<button type="button" class="btn quiet push late" data-del>حذف الشقة</button>' : ''}</div></form>`;
    if (vals) for (const k in vals) { const e = $('#' + k, D); if (e) e.value = vals[k]; }
    const sync = () => { $('#dealBox').hidden = $('#uStatus').value === 'available'; $('#untilBox').hidden = $('#uStatus').value !== 'reserved'; };
    $('#uStatus').onchange = sync; sync();
    $('[data-close]', D).onclick = () => D.close();
    if (id) $('[data-del]', D).onclick = async () => {
      const od = S.deals[id], ou = { ...u };
      if (await ask(`حذف شقة ${u.no}؟`, 'تختفي من الموقع ومعها بيانات العميل إن وجدت.', 'احذف الشقة'))
        run([{ col: 'units', id, data: null }, { col: 'deals', id, data: null }], `حُذفت شقة ${u.no}`, () => run([{ col: 'units', id, data: ou }, ...(od ? [{ col: 'deals', id, data: od }] : [])], `استُعيدت شقة ${u.no}`));
    };
    $('#uf').onsubmit = async e => {
      e.preventDefault();
      const v = k => $('#' + k).value.trim(), n = k => Math.max(0, +v(k) || 0), no = v('uNo'), s = v('uStatus'), err = t => { $('#uMsg').textContent = t; };
      if (!no) return err('اكتب رقم الشقة.');
      if (S.units.some(x => x.id !== id && String(x.no) === no)) return err('رقم الشقة مستخدم لشقة أخرى.');
      if (!n('uArea')) return err('اكتب المساحة.');
      if (s !== 'available' && n('dPaid') > n('dPrice')) return err('المدفوع أكبر من السعر المتفق عليه.');
      const cur = id ? S.deals[id] : null, uid = id || Store.uid();
      if (s === 'available' && cur?.name && !$('#uf').dataset.sure) { $('#uf').dataset.sure = 1; return err(`الحفظ سيحذف بيانات العميل ${cur.name}. اضغط حفظ مرة أخرى للتأكيد.`); }
      const ops = [{ col: 'units', id: uid, data: { no, floor: +v('uFloor'), area: n('uArea'), price: n('uPrice'), rooms: n('uRooms'), baths: n('uBaths'), facing: v('uFacing'), note: v('uNote'), status: s } }];
      if (s !== 'available') ops.push({ col: 'deals', id: uid, data: { name: v('dName'), phone: v('dPhone'), price: n('dPrice'), paid: n('dPaid'), date: v('dDate'), until: s === 'reserved' ? v('dUntil') : '', note: v('dNote') } });
      else if (cur) ops.push({ col: 'deals', id: uid, data: null });
      const b = $('.btn.dark', D); b.disabled = true;
      if (await run(ops, !id ? `أُضيفت شقة ${no}` : s !== st(u) ? `شقة ${no}: ${ST[st(u)]} ← ${ST[s]}` : `عُدّلت بيانات شقة ${no}`)) D.close(); else b.disabled = false;
    };
    if (!D.open) D.showModal();
  }
  D.addEventListener('close', () => { open = null; });

  /* ---------- views ---------- */
  const V = {
    admin() {
      const g = k => S.units.filter(u => st(u) === k), sold = g('sold'), res = g('reserved'), both = [...sold, ...res];
      const paid = sum(both, u => deal(u.id).paid), fresh = S.leads.filter(l => (l.status || 'new') === 'new'), over = S.units.filter(late);
      return `<div class="sheet"><div class="kpi">${Object.keys(ST).map(k => `<button data-goto="${k}" data-s="${k}"><b class="num">${count(k)}</b>${ST[k]}</button>`).join('')}</div>
        <div class="bar" role="img" aria-label="توزيع حالات الشقق">${Object.keys(ST).map(k => count(k) ? `<i data-s="${k}" style="flex:${count(k)}"></i>` : '').join('')}</div></div>
      <div class="sheet money num"><div><span>قيمة المبيعات</span><b>${cash(sum(sold, worth))}</b></div><div><span>المحصّل من البيع والحجز</span><b>${cash(paid)}</b></div><div><span>المتبقي على العملاء</span><b>${cash(sum(both, worth) - paid)}</b></div></div>
      <div class="duo"><div class="sheet"><h2>اضغط على الشقة لتعديلها</h2><div class="wall">${wall()}</div></div><div>
      ${over.length ? `<div class="sheet"><h2 class="late">حجوزات انتهت مدتها</h2><ul class="feed">${over.map(u => `<li><span>شقة ${esc(u.no)}<small>${esc(deal(u.id).name || 'بلا اسم')}، انتهى <bdi dir="ltr">${esc(deal(u.id).until)}</bdi></small></span><button class="btn quiet s" data-edit="${esc(u.id)}">راجع</button></li>`).join('')}</ul></div>` : ''}
      <div class="sheet"><h2>طلبات جديدة</h2>${fresh.length ? `<ul class="feed">${fresh.slice(0, 5).map(l => `<li><span>${esc(l.name)}<small>${l.unit ? 'شقة ' + esc(unit(l.unit)?.no ?? l.unit) + '، ' : ''}<bdi dir="ltr">${esc(l.phone)}</bdi></small></span><a class="btn quiet s" href="#admin-leads">افتح</a></li>`).join('')}</ul>` : '<p>لا توجد طلبات تنتظر الرد.</p>'}</div>
      <div class="sheet"><h2>آخر التغييرات</h2>${S.log.length ? `<ul class="feed">${S.log.slice(0, 5).map(l => `<li><span>${esc(l.text)}<small class="num"><bdi dir="ltr">${when(l.at)}</bdi></small></span></li>`).join('')}</ul>` : '<p>يظهر هنا كل تغيير على الشقق.</p>'}</div></div></div>`;
    },
    'admin-units': () => `<div class="sheet"><div class="filters"><input id="aq" type="search" placeholder="ابحث برقم الشقة أو اسم العميل أو جواله" aria-label="بحث" value="${esc(F.q)}"><select id="as" aria-label="الحالة">${opt({ '': 'كل الحالات', ...ST }, F.status)}</select><select id="af" aria-label="الدور"><option value="">كل الأدوار</option>${opt(FLOORS, F.floor)}</select></div><div id="utable"></div></div>`,
    'admin-deals'() {
      const us = sorted(S.units).filter(u => st(u) !== 'available');
      return `<div class="sheet">${us.length ? table(['الشقة', 'العميل', 'الحالة', 'السعر', 'المدفوع', 'المتبقي', ''], us.map(u => {
        const d = deal(u.id), w = worth(u), p = +d.paid || 0;
        return [`<b>${esc(u.no)}</b>`, `${esc(d.name || 'أضف اسم العميل')}<small><bdi dir="ltr">${esc(d.phone)}</bdi></small>`, `<span class="tag" data-s="${st(u)}">${ST[st(u)]}</span>${st(u) === 'reserved' && d.until ? `<small class="${late(u) ? 'late' : ''}">${late(u) ? 'انتهى' : 'حتى'} <bdi dir="ltr">${esc(d.until)}</bdi></small>` : ''}`, cash(w), `${cash(p)}<div class="paid"><i style="width:${w ? Math.min(100, p / w * 100) : 0}%"></i></div>`, cash(Math.max(0, w - p)), `<button class="btn quiet s" data-edit="${esc(u.id)}">تعديل</button>`];
      })) : '<p class="empty">لا توجد حجوزات أو مبيعات. غيّر حالة أي شقة إلى محجوزة أو مباعة لتظهر هنا.</p>'}</div>`;
    },
    'admin-leads': () => `<div class="sheet">${S.leads.length ? table(['العميل', 'الشقة', 'الملاحظة', 'وصل في', 'المتابعة', ''], S.leads.map(l => {
      const u = unit(l.unit);
      return [`${esc(l.name)}<small><a href="tel:${esc(String(l.phone).replace(/[^\d+]/g, ''))}"><bdi dir="ltr">${esc(l.phone)}</bdi></a></small>`, l.unit ? `<b>${esc(u?.no ?? l.unit)}</b>${u ? `<small>${ST[st(u)]}</small>` : ''}` : 'لم يحدد', esc(l.note) || '—', `<bdi dir="ltr" class="num">${when(l.at)}</bdi>`, `<select data-lead="${esc(l.id)}" aria-label="حالة الطلب">${opt(LEAD, l.status || 'new')}</select>`, `<span style="display:flex;gap:6px">${u && st(u) === 'available' ? `<button class="btn dark s" data-book="${esc(l.id)}">احجز له</button>` : ''}<button class="btn quiet s" data-dl="${esc(l.id)}">حذف</button></span>`];
    })) : '<p class="empty">لا توجد طلبات بعد. تصل هنا من نموذج التواصل في الموقع.</p>'}</div>`,
    'admin-log': () => `<div class="sheet">${S.log.length ? `<ul class="feed">${S.log.slice(0, 100).map(l => `<li><span>${esc(l.text)}</span><small class="num"><bdi dir="ltr">${when(l.at)}</bdi></small></li>`).join('')}</ul>` : '<p class="empty">لا توجد تغييرات مسجلة بعد.</p>'}</div>`,
    'admin-settings'() {
      const c = S.settings, L = 'dir="ltr" maxlength="60"';
      return `<form class="sheet grid" id="sf">${inp('cPhone', 'رقم الاتصال', c.phone, L)}${inp('cWa', 'واتساب مع رمز الدولة', c.whatsapp, L)}${inp('cMail', 'البريد', c.email, L)}${inp('cCur', 'رمز العملة', c.currency || 'ر.س', 'maxlength="12"')}<span class="w">${inp('cAddr', 'العنوان', c.address, 'maxlength="160"')}</span>
      <label class="check w"><input type="checkbox" id="cHide" ${c.hidePrices ? 'checked' : ''}>إخفاء الأسعار عن الزوار</label>
      <label class="check w"><input type="checkbox" id="cDemo" ${c.demo ? 'checked' : ''}>إظهار تنبيه «بيانات تجريبية» في الموقع</label>
      <button class="btn dark">حفظ الإعدادات</button></form>`;
    }
  };
  function units() {
    const el = $('#utable'); if (!el) return;
    const q = F.q.trim().toLowerCase();
    const us = sorted(S.units).filter(u => (!F.status || st(u) === F.status) && (!F.floor || u.floor == F.floor) && (!q || [u.no, deal(u.id).name, deal(u.id).phone].some(x => String(x ?? '').toLowerCase().includes(q))));
    el.innerHTML = us.length ? table(['الشقة', 'المواصفات', 'السعر', 'الحالة', 'العميل', ''], us.map(u => [`<b>${esc(u.no)}</b><small>${FLOORS[u.floor] || ''}</small>`, `${num(u.area)} م²<small>${rooms(+u.rooms)}، ${baths(+u.baths)}</small>`, u.price ? cash(u.price) : 'عند الطلب', seg(u), esc(deal(u.id).name) || '—', `<button class="btn quiet s" data-edit="${esc(u.id)}">تعديل</button>`])) : `<p class="empty">${S.units.length ? 'لا توجد نتائج. غيّر البحث أو التصفية.' : 'ابدأ بإضافة أول شقة.'}</p>`;
  }

  async function draw() {
    const v = view(); $('#site').hidden = !!v; A.hidden = !v;
    if (!v) { shown = ''; return; }
    if (!S.admin) {
      if (S.mode === 'server') { if (gate !== 'login') { gate = 'login'; A.innerHTML = `<div class="gate"><form id="lf"><a class="brand" href="#home"><svg><use href="#mark"/></svg><span><b>دار القمة</b>لوحة التحكم</span></a><h1 style="font-size:26px">دخول الإدارة</h1><label>كلمة المرور<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn dark">دخول</button><p class="msg late" role="alert"></p></form></div>`; } return; }
      const ok = S.ready && await Store.openAdmin();
      if (!ok) { gate = 'wait'; shown = ''; A.innerHTML = `<div class="gate"><div class="box"><a class="brand" href="#home"><svg><use href="#mark"/></svg><span><b>دار القمة</b>لوحة التحكم</span></a><p>${S.ready ? 'لوحة التحكم متاحة لفريق الإدارة فقط.' : esc(S.error || 'جارٍ التحميل…')}</p><a class="btn dark" href="#home">العودة للموقع</a></div></div>`; return; }
    }
    gate = '';
    const fresh = S.leads.filter(l => (l.status || 'new') === 'new').length, typing = A.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
    const side = Object.entries(VIEWS).map(([k, t]) => `<a class="go" href="#${k}" ${k === v ? 'aria-current="page"' : ''}>${ico(k.split('-')[1] || 'home')}<span>${t}</span>${k === 'admin-leads' && fresh ? `<i class="num">${fresh}</i>` : ''}</a>`).join('');
    if (shown !== v || !$('.board', A)) {
      A.innerHTML = `<div class="board"><aside class="side"><a class="brand" href="#home"><svg><use href="#mark"/></svg><span><b>دار القمة</b>لوحة التحكم</span></a><span id="sd" style="display:contents"></span><a class="go end" href="#home">${ico('site')}<span>عرض الموقع</span></a>${S.mode === 'server' ? '<button data-out>خروج</button>' : ''}</aside><main class="main"><header><h1>${VIEWS[v]}</h1>${/admin(-units)?$/.test(v) ? '<span class="acts"><button class="btn ghost" data-copy>نسخ كجدول</button><button class="btn white" data-edit="">إضافة شقة</button></span>' : ''}</header><div id="view"></div></main></div>`;
      $('#view').innerHTML = V[v](); if (shown !== v) scrollTo({ top: 0, behavior: 'instant' }); shown = v;
    } else if (v === 'admin-settings') { /* keep what is being typed */ }
    else if (v !== 'admin-units' && !typing) $('#view').innerHTML = V[v]();
    if ($('#sd')._h !== side) { $('#sd').innerHTML = $('#sd')._h = side; $('#sd [aria-current]').scrollIntoView({ block: 'nearest', inline: 'nearest' }); } if (v === 'admin-units') units();
  }

  A.addEventListener('input', e => { const k = { aq: 'q', as: 'status', af: 'floor' }[e.target.id]; if (k) { F[k] = e.target.value; units(); } });
  A.addEventListener('change', e => { const l = S.leads.find(x => x.id === e.target.dataset.lead); if (l) { const v = e.target.value; e.target.blur(); run([{ col: 'leads', id: l.id, data: { ...l, status: v } }], `طلب ${l.name}: ${LEAD[v]}`); } });
  A.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('set' in d) { b.disabled = true; await setStatus(d.id, d.set); b.disabled = false; }
    else if ('edit' in d) edit(d.edit || null);
    else if ('u' in d) edit(d.u);
    else if ('goto' in d) { F.status = d.goto; F.q = F.floor = ''; location.hash = 'admin-units'; }
    else if ('out' in d) { await Store.logout(); location.hash = 'home'; }
    else if ('dl' in d) { const l = S.leads.find(x => x.id === d.dl); if (l && await ask(`حذف طلب ${l.name}؟`, 'يُحذف الطلب ورقم الجوال نهائيًا.', 'احذف الطلب')) run([{ col: 'leads', id: l.id, data: null }], `حُذف طلب ${l.name}`, () => run([{ col: 'leads', id: l.id, data: l }], `استُعيد طلب ${l.name}`)); }
    else if ('book' in d) {
      const l = S.leads.find(x => x.id === d.book), u = unit(l?.unit); if (!u || st(u) !== 'available') return;
      const t = new Date(); t.setDate(t.getDate() + 7);
      if (await run([{ col: 'units', id: u.id, data: { ...u, status: 'reserved' } }, { col: 'deals', id: u.id, data: { name: l.name, phone: l.phone, price: u.price || 0, paid: 0, date: today(), until: day(t), note: l.note || '' } }, { col: 'leads', id: l.id, data: { ...l, status: 'done' } }], `حُجزت شقة ${u.no} باسم ${l.name}`)) edit(u.id);
    }
    else if ('copy' in d) {
      const safe = x => String(x ?? '').replace(/[\t\n\r]+/g, ' ').replace(/^[=+@-]/, "'$&");
      const t = [['الشقة', 'الدور', 'المساحة', 'الغرف', 'السعر', 'الحالة', 'العميل', 'الجوال', 'المتفق عليه', 'المدفوع'], ...sorted(S.units).map(u => { const x = deal(u.id); return [u.no, FLOORS[u.floor], u.area, u.rooms, u.price, ST[st(u)], x.name, x.phone, x.price, x.paid].map(safe); })].map(r => r.join('\t')).join('\n');
      try { await navigator.clipboard.writeText(t); toast('نُسخ الجدول. الصقه في Excel أو Google Sheets.'); } catch { toast('منع المتصفح النسخ.'); }
    }
  });
  A.addEventListener('submit', async e => {
    e.preventDefault();
    if (e.target.id === 'lf') {
      const m = $('.msg', A), b = $('button', e.target); b.disabled = true; m.textContent = '';
      try { await Store.login($('#pw').value); } catch (x) { m.textContent = x.message; b.disabled = false; }
    } else if (e.target.id === 'sf') {
      const v = k => $('#' + k).value.trim();
      run([{ col: 'settings', id: 'main', data: { ...S.settings, phone: v('cPhone'), whatsapp: v('cWa'), email: v('cMail'), currency: v('cCur'), address: v('cAddr'), hidePrices: $('#cHide').checked, demo: $('#cDemo').checked } }], 'حُفظت الإعدادات');
    }
  });
  addEventListener('hashchange', () => { draw(); const h = location.hash.slice(1); if (!view() && h) document.getElementById(h)?.scrollIntoView(); });
  Store.sub(draw);

  /* A republish reloads the preview: carry unsent text and the open form across it. */
  const hot = window.claude?.hot, ids = ['lName', 'lPhone', 'lUnit', 'lNote'];
  const read = r => Object.fromEntries([...r.querySelectorAll('input[id],select[id],textarea[id]')].map(e => [e.id, e.value]));
  hot?.snapshot?.(() => ({ form: Object.fromEntries(ids.map(i => [i, $('#' + i).value])), dlg: open && { id: open.id, vals: read(D) }, F }));
  const boot = d => {
    Object.assign(F, d?.F);
    let once = d; const put = () => { if (!once || !S.ready) return; const x = once; if (x.dlg && !S.admin) return; once = null; for (const i in x.form) $('#' + i).value = x.form[i]; if (x.dlg) edit(x.dlg.id || null, x.dlg.vals); };
    if (d) Store.sub(put);
    draw(); Store.start();
  };
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
