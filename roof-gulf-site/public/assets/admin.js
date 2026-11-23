/* لوحة تحكم روف الخليج — تعديل محتوى الموقع */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var state = { content: null, defaults: null, icons: [], dirty: false, tab: 'company', meta: null };

  var HL = 'ضع الكلمة المراد تمييزها باللون الأزرق بين قوسين مربعين، مثل: نبني [برؤية] وهدف.';
  var PARA = 'اترك سطراً فارغاً بين الفقرات.';
  var TABS = [
    { id: 'company', title: 'معلومات الشركة', icon: 'building', obj: 'company', fields: [
      ['name', 'اسم الشركة'], ['tagline', 'الوصف المختصر (يظهر تحت الاسم)'],
      ['phone', 'رقم الهاتف كما يظهر', 'text', 'مثال: +966 57 033 0003', 'ltr'],
      ['whatsapp', 'رقم واتساب (أرقام فقط بالصيغة الدولية)', 'text', 'مثال: 966570330003', 'ltr'],
      ['email', 'البريد الإلكتروني', 'text', '', 'ltr'], ['website', 'عنوان الموقع', 'text', '', 'ltr'],
      ['cr', 'الرقم الوطني الموحد (السجل التجاري)', 'text', '', 'ltr'],
      ['footer_text', 'نص التذييل (أسفل كل الصفحات)', 'textarea']] },
    { id: 'home', title: 'الصفحة الرئيسية', icon: 'home', obj: 'home', fields: [
      ['eyebrow', 'السطر الصغير أعلى العنوان'], ['title', 'العنوان الرئيسي', 'text', HL], ['lead', 'العبارة تحت العنوان'],
      ['text', 'الفقرة التعريفية', 'textarea', PARA], ['about_title', 'عنوان قسم «عن الشركة»', 'text', HL],
      ['services_title', 'عنوان قسم الخدمات'], ['services_sub', 'وصف قسم الخدمات', 'textarea'],
      ['projects_title', 'عنوان قسم المشاريع'], ['featured', 'أرقام المشاريع المعروضة في الرئيسية', 'text', 'أرقام المشاريع من تبويب «المشاريع» مفصولة بفاصلة، مثل: 2,3,1', 'ltr']] },
    { id: 'about', title: 'من نحن والنصوص', icon: 'info-circle', obj: 'about', fields: [
      ['text', 'نبذة عن الشركة (الرئيسية ومن نحن)', 'textarea', PARA], ['capabilities', 'مقدمة صفحة الخدمات', 'textarea', PARA],
      ['organization', 'الهيكل التنظيمي', 'textarea', PARA], ['finishing', 'أعمال التشطيب (صفحة الخدمات)', 'textarea', PARA],
      ['why', 'لماذا روف الخليج', 'textarea', PARA]] },
    { id: 'services', title: 'الخدمات', icon: 'tools', list: 'services', item: 'خدمة', fields: [
      ['icon', 'الأيقونة', 'icon'], ['title', 'اسم الخدمة'], ['text', 'الوصف', 'textarea'], ['team', 'الفريق (يظهر في صفحة الخدمات)']] },
    { id: 'projects', title: 'المشاريع', icon: 'building-skyscraper', list: 'projects', item: 'مشروع', numbered: true, fields: [
      ['title', 'اسم المشروع'], ['category', 'التصنيف (مثل: بنية تحتية)'], ['client', 'العميل (اختياري)'],
      ['value', 'قيمة المشروع بالريال (اختياري)', 'text', 'مثال: 2,250,000', 'ltr'], ['duration', 'مدة الإنجاز (اختياري)']] },
    { id: 'stats', title: 'الإحصائيات', icon: 'chart-bar', list: 'stats', item: 'رقم', fields: [
      ['value', 'الرقم', 'text', 'مثال: +54 أو 2020'], ['label', 'الوصف']] },
    { id: 'pillars', title: 'نقاط التميّز', icon: 'award', list: 'pillars', item: 'نقطة', fields: [
      ['icon', 'الأيقونة', 'icon'], ['title', 'العنوان'], ['text', 'الوصف']] },
    { id: 'cta', title: 'قسم «تواصل» والتواصل', icon: 'message-circle', groups: [
      { obj: 'cta', title: 'الدعوة للتواصل (أسفل الصفحات)', fields: [['eyebrow', 'السطر الصغير'], ['title', 'العنوان', 'text', HL], ['text', 'النص', 'textarea']] },
      { obj: 'contact', title: 'صفحة تواصل معنا', fields: [['title', 'العنوان', 'text', HL], ['sub', 'العبارة تحت العنوان'], ['motto', 'الشعار أسفل الصفحة']] }] },
    { id: 'account', title: 'الحساب', icon: 'shield-check', special: 'account' }
  ];

  /* ---------- أدوات ---------- */
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  var ICON_CACHE = {};
  function iconSvg(name) { return ICON_CACHE[name] || ''; }
  function api(method, path, body) {
    return fetch(path, { method: method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (r.status === 401) { location.href = '/admin'; throw new Error(d.error || 'انتهت الجلسة'); }
          if (!r.ok) throw new Error(d.error || ('خطأ ' + r.status)); return d;
        });
      });
  }
  var toastT;
  function toast(msg, kind) {
    var t = document.querySelector('.toast') || document.body.appendChild(h('div', { class: 'toast', role: 'status' }));
    t.textContent = msg; t.className = 'toast show ' + (kind || '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast ' + (kind || ''); }, 3500);
  }
  function setDirty(v) {
    state.dirty = v;
    var b = document.querySelector('.save-bar'); if (b) b.classList.toggle('dirty', v);
    var s = document.querySelector('.save-state'); if (s) s.textContent = v ? 'تغييرات غير محفوظة' : (state.meta && state.meta.saved_at ? 'آخر حفظ: ' + new Date(state.meta.saved_at).toLocaleString('ar-SA') : 'لا توجد تغييرات');
  }
  window.addEventListener('beforeunload', function (e) { if (state.dirty) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- الحقول ---------- */
  function field(obj, f) {
    var key = f[0], label = f[1], type = f[2] || 'text', hint = f[3], dir = f[4];
    var id = 'f-' + Math.random().toString(36).slice(2);
    var input;
    function onInput(e) { obj[key] = e.target.value; setDirty(true); }
    if (type === 'textarea') {
      input = h('textarea', { id: id, rows: Math.min(10, Math.max(3, Math.ceil(String(obj[key] || '').length / 90) + 1)), dir: dir || null, oninput: onInput });
      input.value = obj[key] || '';
    } else if (type === 'icon') {
      var prev = h('span', { class: 'icon-prev', html: iconSvg(obj[key]) });
      input = h('select', { id: id, onchange: function (e) { obj[key] = e.target.value; prev.innerHTML = iconSvg(e.target.value); setDirty(true); } },
        state.icons.map(function (n) { return h('option', { value: n, text: n, selected: n === obj[key] }); }));
      return h('div', { class: 'field' }, [h('label', { for: id, text: label }), h('div', { class: 'icon-row' }, [prev, input])]);
    } else {
      input = h('input', { id: id, type: 'text', dir: dir || null, oninput: onInput });
      input.value = obj[key] || '';
    }
    return h('div', { class: 'field' + (type === 'textarea' ? ' wide' : '') }, [h('label', { for: id, text: label }), input, hint ? h('small', { text: hint }) : null]);
  }

  function renderList(tab, panel) {
    var arr = state.content[tab.list];
    var wrap = h('div', { class: 'list' });
    arr.forEach(function (item, i) {
      var title = item.title || item.label || item.value || (tab.item + ' جديد');
      var head = h('div', { class: 'item-head' }, [
        h('span', { class: 'item-num', text: tab.numbered ? String(i + 1).padStart(2, '0') : String(i + 1) }),
        item.icon !== undefined ? h('span', { class: 'item-ic', html: iconSvg(item.icon) }) : null,
        h('b', { text: title }),
        h('div', { class: 'item-actions' }, [
          h('button', { type: 'button', class: 'ib', title: 'تحريك للأعلى', disabled: i === 0, onclick: function () { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); setDirty(true); show(); }, html: '↑' }),
          h('button', { type: 'button', class: 'ib', title: 'تحريك للأسفل', disabled: i === arr.length - 1, onclick: function () { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); setDirty(true); show(); }, html: '↓' }),
          h('button', { type: 'button', class: 'ib danger', title: 'حذف', onclick: function () { if (confirm('حذف «' + title + '»؟')) { arr.splice(i, 1); setDirty(true); show(); } }, html: '✕' })])
      ]);
      var body = h('div', { class: 'grid-f' }, tab.fields.map(function (f) { return field(item, f); }));
      var det = h('details', { class: 'item', open: item.__open || null }, [h('summary', null, [head]), body]);
      det.addEventListener('toggle', function () { item.__open = det.open; });
      wrap.appendChild(det);
    });
    panel.appendChild(wrap);
    panel.appendChild(h('button', { type: 'button', class: 'btn btn-outline add', onclick: function () {
      var tpl = {}; tab.fields.forEach(function (f) { tpl[f[0]] = f[2] === 'icon' ? 'star' : ''; });
      tpl.__open = true; arr.push(tpl); setDirty(true); show();
      setTimeout(function () { var l = document.querySelectorAll('.item'); if (l.length) l[l.length - 1].scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 50);
    } }, ['+ إضافة ' + tab.item]));
  }

  function renderAccount(panel) {
    var cur = h('input', { type: 'password', autocomplete: 'current-password' }), nx = h('input', { type: 'password', autocomplete: 'new-password' }), nx2 = h('input', { type: 'password', autocomplete: 'new-password' });
    panel.appendChild(h('div', { class: 'card' }, [h('h3', { text: 'تغيير كلمة المرور' }),
      h('div', { class: 'grid-f' }, [h('div', { class: 'field' }, [h('label', { text: 'كلمة المرور الحالية' }), cur]), h('div', { class: 'field' }, [h('label', { text: 'كلمة المرور الجديدة (10 أحرف على الأقل)' }), nx]), h('div', { class: 'field' }, [h('label', { text: 'تأكيد كلمة المرور الجديدة' }), nx2])]),
      h('button', { type: 'button', class: 'btn', onclick: function () {
        if (nx.value !== nx2.value) return toast('كلمتا المرور غير متطابقتين.', 'err');
        api('POST', '/admin/api/password', { current: cur.value, next: nx.value }).then(function () { cur.value = nx.value = nx2.value = ''; toast('تم تغيير كلمة المرور. سيتم تسجيل خروج الأجهزة الأخرى.', 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      } }, ['حفظ كلمة المرور'])]));
    panel.appendChild(h('div', { class: 'card' }, [h('h3', { text: 'استعادة المحتوى الأصلي' }), h('p', { class: 'muted', text: 'يعيد كل نصوص الموقع إلى المحتوى الأصلي ويحذف كل التعديلات المحفوظة.' }),
      h('button', { type: 'button', class: 'btn btn-danger', onclick: function () {
        if (!confirm('سيتم حذف كل التعديلات وإرجاع المحتوى الأصلي. متأكد؟')) return;
        api('POST', '/admin/api/reset', {}).then(function (d) { state.content = d.content; state.meta = null; setDirty(false); show(); toast('تمت استعادة المحتوى الأصلي.', 'ok'); }).catch(function (e) { toast(e.message, 'err'); });
      } }, ['استعادة المحتوى الأصلي'])]));
  }

  /* ---------- الواجهة ---------- */
  function show() {
    var tab = TABS.filter(function (t) { return t.id === state.tab; })[0];
    var y = window.scrollY;
    app.innerHTML = '';
    var side = h('aside', { class: 'side' }, [
      h('a', { class: 'side-brand', href: '/', target: '_blank' }, [h('img', { src: '/assets/img/logo.png', alt: '', width: 40, height: 40 }), h('span', null, [h('b', { text: 'لوحة التحكم' }), h('small', { text: 'روف الخليج' })])]),
      h('nav', null, TABS.map(function (t) {
        return h('button', { type: 'button', class: 'tab' + (t.id === state.tab ? ' on' : ''), onclick: function () { state.tab = t.id; show(); window.scrollTo(0, 0); document.body.classList.remove('side-open'); } }, [h('span', { class: 'tab-ic', html: iconSvg(t.icon) }), t.title]);
      })),
      h('div', { class: 'side-foot' }, [h('a', { href: '/', target: '_blank', text: 'عرض الموقع ↗' }), h('a', { href: '/admin/logout', text: 'تسجيل الخروج' })])
    ]);
    var panel = h('section', { class: 'panel' });
    panel.appendChild(h('div', { class: 'panel-head' }, [h('button', { type: 'button', class: 'menu', 'aria-label': 'القائمة', onclick: function () { document.body.classList.toggle('side-open'); }, text: '☰' }), h('h1', { text: tab.title })]));
    if (tab.special === 'account') renderAccount(panel);
    else if (tab.list) renderList(tab, panel);
    else (tab.groups || [{ obj: tab.obj, fields: tab.fields }]).forEach(function (g) {
      panel.appendChild(h('div', { class: 'card' }, [g.title ? h('h3', { text: g.title }) : null, h('div', { class: 'grid-f' }, g.fields.map(function (f) { return field(state.content[g.obj], f); }))]));
    });
    var bar = h('div', { class: 'save-bar' + (state.dirty ? ' dirty' : '') }, [h('span', { class: 'save-state' }), h('div', null, [
      h('button', { type: 'button', class: 'btn btn-outline', onclick: function () { if (!state.dirty || confirm('تجاهل التغييرات غير المحفوظة؟')) load(); }, text: 'تراجع' }),
      h('button', { type: 'button', class: 'btn save', onclick: save, text: 'حفظ ونشر' })])]);
    app.appendChild(h('div', { class: 'shell' }, [side, h('div', { class: 'main' }, [panel, bar])]));
    app.appendChild(h('div', { class: 'side-ov', onclick: function () { document.body.classList.remove('side-open'); } }));
    setDirty(state.dirty);
    window.scrollTo(0, y);
  }
  function clean(o) { return JSON.parse(JSON.stringify(o, function (k, v) { return k === '__open' ? undefined : v; })); }
  function save() {
    var btn = document.querySelector('.save'); btn.disabled = true; btn.textContent = 'جارٍ الحفظ…';
    api('PUT', '/admin/api/content', { content: clean(state.content) }).then(function (d) {
      state.meta = d.meta; setDirty(false); toast('تم الحفظ والنشر. قد يستغرق ظهور التعديل حتى دقيقة.', 'ok');
    }).catch(function (e) { toast(e.message, 'err'); }).then(function () { btn.disabled = false; btn.textContent = 'حفظ ونشر'; });
  }
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save(); } });

  function load() {
    api('GET', '/admin/api/content').then(function (d) {
      state.content = d.content; state.defaults = d.defaults; state.icons = d.icons; state.meta = d.meta;
      d.icons.forEach(function (n) { ICON_CACHE[n] = '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (d.iconSvgs[n] || '') + '</svg>'; });
      state.dirty = false; show();
    }).catch(function (e) { app.innerHTML = ''; app.appendChild(h('div', { class: 'loading', text: e.message })); });
  }
  load();
})();
