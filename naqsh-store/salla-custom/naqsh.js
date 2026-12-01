/* =====================================================================
   NAQSH — motion & feedback layer for the Salla storefront.
   Paste into: Salla dashboard → Store design → custom JavaScript.
   Pure vanilla JS, no libraries. Every feature is guarded: if a Salla
   element or API is missing, that feature simply does nothing.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__naqsh) return; window.__naqsh = true;

  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, ctx) { try { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); } catch (e) { return []; } };
  var $ = function (sel, ctx) { try { return (ctx || doc).querySelector(sel); } catch (e) { return null; } };
  var safe = function (fn) { return function () { try { return fn.apply(this, arguments); } catch (e) { /* never break the store */ } }; };
  var replay = function (el, cls, ms) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 700); };
  var isHome = function () { var p = location.pathname.replace(/\/+$/, ''); return p === '' || /^\/(ar|en)$/.test(p) || doc.body.classList.contains('index'); };

  /* ---------- 1. splash: once per visit, homepage only ---------- */
  var splash = safe(function () {
    if (reduce || !isHome()) return;
    if (sessionStorage.getItem('nq-splash')) return;
    sessionStorage.setItem('nq-splash', '1');
    var s = doc.createElement('div'); s.id = 'nq-splash'; s.setAttribute('aria-hidden', 'true');
    s.innerHTML =
      '<svg width="140" height="140" viewBox="0 0 200 200">' +
      '<path class="nq-ring" d="M28 92 A72 72 0 0 0 172 92" fill="none" stroke="#C8A052" stroke-width="20" stroke-linecap="round"/>' +
      '<g class="nq-stone"><ellipse cx="100" cy="52" rx="34" ry="27" fill="#C8A052"/><ellipse cx="100" cy="52" rx="26" ry="20" fill="#a82c16"/>' +
      '<path d="M86 46 Q100 37 114 46" fill="none" stroke="rgba(255,236,214,.75)" stroke-width="4" stroke-linecap="round"/></g></svg>' +
      '<span class="nq-word">نَقْش</span><span class="nq-latin">NAQSH</span>';
    (doc.body || root).appendChild(s);
    var gone = false, out = function () { if (gone) return; gone = true; s.classList.add('nq-out'); setTimeout(function () { s.remove(); }, 700); };
    setTimeout(out, 2000);
    s.addEventListener('click', out);
  });

  /* ---------- 2. header shadow on scroll ---------- */
  var header = safe(function () {
    var on = false, hidden = false, lastY = window.scrollY, ticking = false;
    var tick = function () {
      ticking = false;
      var y = window.scrollY, s = y > 8;
      if (s !== on) { on = s; root.classList.toggle('nq-scrolled', s); }
      var dy = y - lastY;
      if (Math.abs(dy) < 6) return;                      // ignore tiny jitters
      var hide = dy > 0 && y > 160;                       // scrolling down, past the top area
      if (y < 160) hide = false;                          // always show near the top
      if (hide !== hidden) { hidden = hide; root.classList.toggle('nq-hdr-hide', hide); }
      lastY = y;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
    tick();
  });

  /* ---------- 3. scroll reveal + staggered product grids ---------- */
  var reveal = safe(function () {
    if (reduce || !('IntersectionObserver' in window)) return;
    root.classList.add('nq-js');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('nq-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    var seen = new WeakSet();
    var scan = function () {
      $$('.s-block, .store-footer, .product-single .product-details, .product-details').forEach(function (el) {
        if (seen.has(el)) return; seen.add(el); el.classList.add('nq-reveal'); io.observe(el);
      });
      $$('.s-products-list-wrapper, salla-products-list .s-products-list-wrapper, .s-block .swiper-wrapper, .s-block--features .container > div, .s-block .grid').forEach(function (el) {
        if (seen.has(el) || el.children.length < 2) return; seen.add(el);
        Array.prototype.forEach.call(el.children, function (c, i) { c.style.transitionDelay = Math.min(i, 8) * 70 + 'ms'; });
        el.classList.add('nq-stagger'); io.observe(el);
      });
    };
    scan();
    // Salla renders some blocks late (web components) — rescan as the DOM grows.
    var mo = new MutationObserver(function () { clearTimeout(mo.t); mo.t = setTimeout(scan, 120); });
    mo.observe(doc.body, { childList: true, subtree: true });
    // Fail-safe: nothing may stay hidden.
    setTimeout(function () { $$('.nq-reveal, .nq-stagger').forEach(function (el) { el.classList.add('nq-in'); }); }, 5000);
  });

  /* ---------- 4. feedback: wishlist pop, cart bump, add-to-cart success ---------- */
  var bumpCart = function () { replay($('.s-cart-summary-count') || $('salla-cart-summary'), 'nq-bump', 600); };
  var lastAddBtn = null;
  var feedback = safe(function () {
    doc.addEventListener('click', function (e) {
      var w = e.target.closest && e.target.closest('.s-product-card-wishlist-btn, salla-button[shape="icon"].s-product-card-wishlist-btn, .btn--wishlist');
      if (w) replay(w, 'nq-pop', 500);
      var a = e.target.closest && e.target.closest('salla-add-product-button, .s-product-card-content-footer salla-button, .s-add-product-button-main');
      if (a) lastAddBtn = a.querySelector('button') || a;
    }, true);

    var onAdded = function () {
      bumpCart();
      var b = lastAddBtn; if (!b) return;
      b.classList.add('nq-added'); setTimeout(function () { b.classList.remove('nq-added'); }, 1600);
    };
    var hook = function () {
      var S = window.salla; if (!S) return false;
      var ok = false;
      try { if (S.cart && S.cart.event && S.cart.event.onItemAdded) { S.cart.event.onItemAdded(onAdded); ok = true; } } catch (e) {}
      try { if (!ok && S.event && S.event.on) { S.event.on('cart::item.added', onAdded); ok = true; } } catch (e) {}
      return ok;
    };
    if (!hook()) { var n = 0, t = setInterval(function () { if (hook() || ++n > 40) clearInterval(t); }, 250); }
  });

  /* ---------- 5. product page: scarcity bar "متبقٍّ X من 5" ---------- */
  var EDITION = 5;
  var scarcity = safe(function () {
    var S = window.salla; if (!S || !S.config || !S.config.get) return;
    var slug = S.config.get('page.slug'); var id = S.config.get('page.id');
    if (!id || (slug && String(slug).indexOf('product') === -1)) return;
    var put = function (qty) {
      qty = parseInt(qty, 10); if (!(qty > 0) || qty > EDITION || $('.nq-scarcity')) return;
      var price = $('.product-form .total-price') || $('.total-price') || $('.product-price');
      var anchor = price ? (price.closest('section') || price) : $('.product-form salla-add-product-button');
      if (!anchor) return;
      var box = doc.createElement('div'); box.className = 'nq-scarcity';
      box.innerHTML = qty >= EDITION
        ? '<span>إصدار محدود — ' + EDITION + ' قطع فقط من هذا التصميم</span>'
        : '<span>' + (qty === 1 ? 'القطعة الأخيرة من ' + EDITION : 'متبقٍّ ' + qty + ' من ' + EDITION + ' قطع فقط') + '</span><i><b style="width:' + (qty / EDITION * 100) + '%"></b></i>';
      anchor.parentNode.insertBefore(box, anchor.nextSibling);
    };
    // Salla hides the raw stock (quantity = -1) but exposes the orderable maximum.
    var fromDom = function () { var q = $('salla-quantity-input[max]') || $('input[name="quantity"][max]'); return q ? q.getAttribute('max') : null; };
    var pick = function (d) { d = d || {}; return (d.quantity != null && d.quantity >= 0) ? d.quantity : (d.max_quantity != null ? d.max_quantity : fromDom()); };
    var p = S.config.get('page.product');
    if (p && pick(p) != null) return put(pick(p));
    if (S.product && S.product.getDetails) {
      S.product.getDetails(id).then(function (r) { put(pick(r && r.data)); }).catch(function () { put(fromDom()); });
    } else put(fromDom());
  });

  /* ---------- 6. soft fade between pages ---------- */
  var pageFade = safe(function () {
    if (reduce) return;
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download') || a.getAttribute('href').charAt(0) === '#') return;
      var u; try { u = new URL(a.href, location.href); } catch (x) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash)) return;
      if (/^javascript:/i.test(a.getAttribute('href'))) return;
      e.preventDefault(); doc.body.classList.add('nq-leave');
      setTimeout(function () { location.href = u.href; }, 200);
    });
    window.addEventListener('pageshow', function () { doc.body.classList.remove('nq-leave'); });
  });


  /* ---------- 7. product rows glide on their own (pause on touch / hover) ---------- */
  var glide = safe(function () {
    if (reduce) return;
    var started = new WeakSet();
    var arm = function () {
      $$('salla-products-slider .swiper, .s-products-slider-wrapper .swiper').forEach(function (el) {
        var sw = el.swiper; if (!sw || started.has(el)) return; started.add(el);
        if (sw.autoplay && sw.autoplay.running) return;
        var paused = false, hold = function () { paused = true; clearTimeout(el.__nqT); el.__nqT = setTimeout(function () { paused = false; }, 6000); };
        ['touchstart', 'pointerdown', 'mouseenter', 'wheel'].forEach(function (ev) { el.addEventListener(ev, hold, { passive: true }); });
        setInterval(function () {
          if (paused || document.hidden) return;
          var r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
          if (sw.isEnd) sw.slideTo(0, 900); else sw.slideNext(700);
        }, 3200);
      });
    };
    arm(); var n = 0, t = setInterval(function () { arm(); if (++n > 20) clearInterval(t); }, 500);
  });


  /* ---------- 8. product page: hide empty blocks that only add blank space ---------- */
  var tidy = safe(function () {
    var isEmpty = function (el) { return el && !(el.innerText || '').trim() && !el.querySelector('img, .swiper-slide, .s-product-card-entry'); };
    var run = function () {
      $$('.s-block--bundle-out-of-stock-alternative, salla-comments, .s-comments-product').forEach(function (el) {
        if (isEmpty(el)) el.style.display = 'none';
      });
    };
    run(); var n = 0, t = setInterval(function () { run(); if (++n > 12) clearInterval(t); }, 500);
  });


  /* ---------- 9. ring size guide: in-store modal (product pages, footer link, #size-guide) ---------- */
  var sizeGuide = safe(function () {
    var CARD = 53.98; // short side of a bank / ID card in mm
    var mem = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
    var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    var cardPx = parseFloat(mem.get('nq-cardpx2')) || Math.round(CARD * (coarse ? 6.05 : 3.78));
    var calibrated = !!mem.get('nq-cardpx2');
    var d = 19.8, modal = null;
    var sizeOf = function (dd) { return (dd - 11.63) / 0.8128; };
    var dOf = function (s) { return 11.63 + 0.8128 * s; };
    var f1 = function (n) { return (Math.round(n * 10) / 10).toString(); };

    var build = function () {
      modal = doc.createElement('div'); modal.id = 'nq-sg'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'دليل المقاسات');
      var rows = ''; for (var s = 6; s <= 14; s += 0.5) rows += '<tr data-s="' + s + '"><td>' + s + '</td><td>' + Math.round(dOf(s) * Math.PI - 40) + '</td><td>' + f1(dOf(s)) + ' مم</td><td>' + f1(dOf(s) * Math.PI) + ' مم</td></tr>';
      modal.innerHTML =
        '<div class="nq-sg-back" data-x="1"></div>' +
        '<div class="nq-sg-box">' +
          '<div class="nq-sg-head"><h3>دليل المقاسات</h3><button type="button" class="nq-sg-x" data-x="1" aria-label="إغلاق">×</button></div>' +
          '<div class="nq-sg-tabs" role="tablist"><button type="button" data-t="ring" class="on">عندي خاتم</button><button type="button" data-t="str">خيط أو ورقة</button><button type="button" data-t="tbl">الجدول</button></div>' +
          '<div class="nq-sg-pane" data-p="ring">' +
            '<p class="nq-sg-hint">ضع خاتماً تلبسه فوق الحلقة الذهبية، وحرّك حتى تلامس حافته <b>الداخلية</b>.</p>' +
            '<div class="nq-sg-stage"><div class="nq-sg-ring"></div></div>' +
            '<div class="nq-sg-row"><button type="button" class="nq-sg-step" data-d="-0.1" aria-label="أصغر">−</button><input type="range" class="nq-sg-range" min="14" max="24" step="0.1" value="19.8" aria-label="قطر الخاتم"><button type="button" class="nq-sg-step" data-d="0.1" aria-label="أكبر">+</button></div>' +
            '<details class="nq-sg-cal"' + (calibrated ? '' : ' open') + '><summary>' + (calibrated ? 'اضبط الشاشة ببطاقة' : 'خطوة مهمة: اضبط الشاشة ببطاقة أولاً (مرة واحدة)') + '</summary>' +
              '<p class="nq-sg-hint">ضع بطاقة بنكية أو بطاقة الهوية على الشاشة <b>بالطول</b>، وطابق الشريط الذهبي مع ضلعها القصير.</p>' +
              '<div class="nq-sg-cardbar"></div>' +
              '<div class="nq-sg-row"><button type="button" class="nq-sg-step" data-c="-1" aria-label="أقصر">−</button><input type="range" class="nq-sg-calr" min="150" max="380" step="1" aria-label="طول البطاقة"><button type="button" class="nq-sg-step" data-c="1" aria-label="أطول">+</button></div>' +
              '<button type="button" class="nq-sg-done">تم الضبط</button>' +
            '</details>' +
          '</div>' +
          '<div class="nq-sg-pane" data-p="str" hidden>' +
            '<ol class="nq-sg-steps"><li>لفّ خيطاً أو شريط ورق حول قاعدة إصبعك، مريحاً لا ضاغطاً.</li><li>علّم نقطة التقاء الطرفين.</li><li>قِس الطول بالمسطرة بالمليمتر واكتبه هنا:</li></ol>' +
            '<label class="nq-sg-lab">محيط الإصبع (مم)<input type="number" inputmode="decimal" class="nq-sg-circ" min="44" max="76" step="0.5" value="62"></label>' +
          '</div>' +
          '<div class="nq-sg-pane" data-p="tbl" hidden><table class="nq-sg-tbl"><thead><tr><th>أمريكي</th><th>خليجي/أوروبي</th><th>القطر</th><th>المحيط</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<div class="nq-sg-res" aria-live="polite"><span class="nq-sg-k">مقاسك (الأمريكي)</span><b class="nq-sg-big">10</b><span class="nq-sg-gulf"></span><span class="nq-sg-dim"></span><p class="nq-sg-adv"></p><button type="button" class="nq-sg-use">اعتمد هذا المقاس</button></div>' +
          '<p class="nq-sg-foot">نصيحة: قِس في المساء، وإن كنت بين مقاسين فاختر الأكبر لأن حلقات نقش عريضة.</p>' +
        '</div>';
      doc.body.appendChild(modal);
      var q = function (s) { return modal.querySelector(s); };
      q('.nq-sg-calr').value = cardPx;
      modal.addEventListener('click', function (e) {
        var t = e.target;
        if (t.getAttribute('data-x')) return close();
        if (t.getAttribute('data-t')) { $$('.nq-sg-tabs button', modal).forEach(function (b) { b.classList.toggle('on', b === t); }); $$('.nq-sg-pane', modal).forEach(function (pn) { pn.hidden = pn.getAttribute('data-p') !== t.getAttribute('data-t'); }); }
        if (t.getAttribute('data-d')) { d = Math.min(24, Math.max(14, Math.round((d + parseFloat(t.getAttribute('data-d'))) * 10) / 10)); render(); }
        if (t.getAttribute('data-c')) { cardPx = Math.min(380, Math.max(150, cardPx + parseFloat(t.getAttribute('data-c')))); q('.nq-sg-calr').value = cardPx; render(); }
        if (t.classList.contains('nq-sg-use')) { var v = modal.querySelector('.nq-sg-big').textContent; if (window.__nqChooseSize) window.__nqChooseSize(String(v)); return close(); }
        if (t.classList.contains('nq-sg-done')) { calibrated = true; mem.set('nq-cardpx2', String(cardPx)); q('.nq-sg-cal').open = false; render(); }
      });
      q('.nq-sg-range').addEventListener('input', function (e) { d = parseFloat(e.target.value); render(true); });
      q('.nq-sg-calr').addEventListener('input', function (e) { cardPx = parseFloat(e.target.value); render(); });
      q('.nq-sg-circ').addEventListener('input', function (e) { var c = parseFloat(e.target.value); if (c > 40 && c < 80) { d = c / Math.PI; render(); } });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
    };
    var render = function (fromRange) {
      var q = function (s) { return modal.querySelector(s); };
      var px = d * cardPx / CARD, raw = sizeOf(d), half = Math.min(14, Math.max(6, Math.round(raw * 2) / 2));
      var ring = q('.nq-sg-ring'); ring.style.width = ring.style.height = px + 'px';
      q('.nq-sg-cardbar').style.width = cardPx + 'px';
      if (!fromRange) q('.nq-sg-range').value = d;
      q('.nq-sg-big').textContent = half;
      q('.nq-sg-gulf').textContent = 'يعادل المقاس الخليجي/الأوروبي: ' + Math.round(d * Math.PI - 40);
      q('.nq-sg-dim').textContent = 'القطر ' + f1(d) + ' مم · المحيط ' + f1(d * Math.PI) + ' مم' + (calibrated ? '' : ' · تقريبي حتى تضبط الشاشة');
      var between = Math.abs(raw - half) > 0.15;
      q('.nq-sg-adv').textContent = (raw < 6 || raw > 14) ? 'المقاس خارج الجدول، راسلنا ونساعدك.' : (between ? 'بين مقاسين، ننصحك بالأكبر: ' + (Math.ceil(raw * 2) / 2) : 'اختر المقاس ' + half + ' عند الطلب.');
      $$('.nq-sg-tbl tr[data-s]', modal).forEach(function (tr) { tr.classList.toggle('hit', parseFloat(tr.getAttribute('data-s')) === half); });
    };
    var open = function () { if (!modal) build(); render(); var u = modal.querySelector('.nq-sg-use'); if (u) u.style.display = (document.querySelector('.nq-size') || (window.__nqSheetOpen && window.__nqSheetOpen())) ? '' : 'none'; modal.classList.add('open'); doc.documentElement.style.overflow = 'hidden'; var x = modal.querySelector('.nq-sg-x'); if (x) x.focus(); };
    var close = function () { if (!modal) return; modal.classList.remove('open'); doc.documentElement.style.overflow = (window.__nqSheetOpen && window.__nqSheetOpen()) ? 'hidden' : ''; if (location.hash === '#size-guide') history.replaceState(null, '', location.pathname + location.search); };

    doc.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-nq-size-guide], a[href$="#size-guide"]'); if (a) { e.preventDefault(); open(); } }, true);
    window.addEventListener('hashchange', function () { if (location.hash === '#size-guide') open(); });
    if (location.hash === '#size-guide') setTimeout(open, 400);

    var place = function () {
      if (!$('[data-nq-size-guide]')) {
        var price = $('.product-form .total-price') || $('.total-price');
        var sec = price && (price.closest('section') || price);
        if (sec && sec.parentNode) {
          var btn = doc.createElement('button'); btn.type = 'button'; btn.className = 'nq-sg-link'; btn.setAttribute('data-nq-size-guide', '1');
          btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg><span>دليل المقاسات — اعرف مقاسك في دقيقة</span>';
          var sc = $('.nq-scarcity'); (sc || sec).parentNode.insertBefore(btn, (sc || sec).nextSibling);
        }
      }
      var foot = $('.store-footer');
      if (foot && !foot.querySelector('.nq-sg-foot-link')) {
        var links = [].slice.call(foot.querySelectorAll('a')).filter(function (a) { return /من نحن|الشروط|الخصوصية/.test(a.textContent); });
        var host = links.length ? links[links.length - 1].closest('li') || links[links.length - 1] : null;
        if (host && host.parentNode) {
          var li = doc.createElement(host.tagName === 'LI' ? 'li' : 'div'); li.className = 'nq-sg-foot-link';
          li.innerHTML = '<a href="#size-guide" data-nq-size-guide="1">دليل المقاسات</a>';
          if (host.className) li.className += ' ' + host.className;
          host.parentNode.appendChild(li);
        }
      }
    };
    place(); var n = 0, t = setInterval(function () { place(); if (++n > 16) clearInterval(t); }, 500);
  });


  /* ---------- 10. size picker: required size on product page, sent as the cart-item note ---------- */
  var sizePicker = safe(function () {
    var S = window.salla;
    var SIZES = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12', '12.5', '13'];
    var mem = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
    var chosen = null;
    var pid = function () { try { return S && S.config && S.config.get('page.slug') === 'product.single' ? S.config.get('page.id') : null; } catch (e) { return null; } };

    // product cards (home, category, related): send shoppers to the product page to choose a size
    var relabel = function () {};
    // quick-add sheet for product cards: pick a size without leaving the page
    var sheet = null, sheetPid = null;
    var openSheet = function (card, id) {
      sheetPid = id;
      if (!sheet) {
        sheet = doc.createElement('div'); sheet.id = 'nq-qa'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'اختر المقاس');
        sheet.innerHTML = '<div class="nq-qa-back" data-qx="1"></div><div class="nq-qa-box">' +
          '<div class="nq-qa-top"><img alt=""><div><b class="nq-qa-name"></b><span class="nq-qa-price"></span></div><button type="button" class="nq-qa-x" data-qx="1" aria-label="إغلاق">×</button></div>' +
          '<div class="nq-size-head"><b>اختر مقاسك</b><button type="button" class="nq-size-help" data-nq-size-guide="1">لا أعرف مقاسي</button></div>' +
          '<div class="nq-size-chips" role="group" aria-label="المقاس">' + SIZES.map(function (s) { return '<button type="button" class="nq-size-chip" data-v="' + s + '" aria-pressed="false">' + s + '</button>'; }).join('') + '</div>' +
          '<p class="nq-size-msg" aria-live="polite"></p>' +
          '<button type="button" class="nq-qa-add">أضف إلى السلة</button></div>';
        doc.body.appendChild(sheet);
        sheet.addEventListener('click', function (e) {
          var t = e.target;
          if (t.getAttribute('data-qx')) return closeSheet();
          var c = t.closest('.nq-size-chip'); if (c) return choose(c.getAttribute('data-v'));
          if (t.closest('.nq-qa-add')) {
            var m = sheet.querySelector('.nq-size-msg');
            if (!chosen) { var g = sheet.querySelector('.nq-size-chips'); g.classList.remove('nq-shake'); void g.offsetWidth; g.classList.add('nq-shake'); m.textContent = 'اختر مقاسك أولاً'; return; }
            var add = sheet.querySelector('.nq-qa-add'); add.disabled = true; add.textContent = '...';
            lastAddBtn = add;
            S.cart.addItem({ id: sheetPid, quantity: 1, notes: 'المقاس: ' + chosen })
              .then(function () { add.textContent = 'أُضيف ✓'; setTimeout(closeSheet, 700); })
              .catch(function () { m.textContent = 'تعذّرت الإضافة، حاول مرة أخرى'; })
              .then(function () { setTimeout(function () { add.disabled = false; add.textContent = 'أضف إلى السلة'; }, 900); });
          }
        });
      }
      var img = card.querySelector('.s-product-card-image img'); var nm = card.querySelector('.s-product-card-content-title'); var pr = card.querySelector('.s-product-card-price, .s-product-card-sale-price h4');
      sheet.querySelector('.nq-qa-top img').src = img ? (img.currentSrc || img.src) : '';
      sheet.querySelector('.nq-qa-name').textContent = nm ? nm.textContent.trim() : '';
      sheet.querySelector('.nq-qa-price').textContent = pr ? pr.textContent.trim() : '';
      sheet.querySelector('.nq-size-msg').textContent = chosen ? 'مقاسك: ' + chosen : '';
      choose(chosen || null);
      sheet.classList.add('open'); root.style.overflow = 'hidden';
    };
    var closeSheet = function () { if (sheet) { sheet.classList.remove('open'); root.style.overflow = ''; } };
    window.__nqSheetOpen = function () { return !!(sheet && sheet.classList.contains('open')); };
    doc.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('salla-add-product-button');
      if (!btn) return;
      var card = btn.closest('.s-product-card-entry');
      if (card) {
        var cid = parseInt(btn.getAttribute('product-id') || (btn.querySelector('[product-id]') || {}).getAttribute && btn.querySelector('[product-id]').getAttribute('product-id'), 10);
        if (!cid) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        openSheet(card, cid);
        return;
      }
      var id = pid(); if (!id) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      var box = $('.nq-size');
      if (!chosen) {
        if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.classList.remove('nq-shake'); void box.offsetWidth; box.classList.add('nq-shake'); var m = box.querySelector('.nq-size-msg'); if (m) m.textContent = 'اختر مقاسك أولاً — أو اضغط «لا أعرف مقاسي»'; }
        return;
      }
      var qEl = $('salla-quantity-input input, input[name="quantity"]'); var qty = Math.max(1, parseInt(qEl && qEl.value, 10) || 1);
      var inner = btn.querySelector('button'); if (inner) inner.setAttribute('disabled', 'disabled');
      lastAddBtn = inner || btn;
      S.cart.addItem({ id: id, quantity: qty, notes: 'المقاس: ' + chosen })
        .catch(function () {})
        .then(function () { if (inner) inner.removeAttribute('disabled'); });
    }, true);

    var choose = function (v) {
      chosen = v; if (v) mem.set('nq-size', v);
      $$('.nq-size-chip').forEach(function (c) { var on = c.getAttribute('data-v') === v; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      $$('.nq-size-msg').forEach(function (m) { m.textContent = v ? 'مقاسك: ' + v : ''; });
    };
    window.__nqChooseSize = choose;

    var place = function () {
      relabel();
      if (!pid() || $('.nq-size')) return;
      var price = $('.product-form .total-price') || $('.total-price');
      var sec = price && (price.closest('section') || price);
      if (!sec || !sec.parentNode) return;
      var box = doc.createElement('div'); box.className = 'nq-size';
      box.innerHTML = '<div class="nq-size-head"><b>اختر مقاسك</b><button type="button" class="nq-size-help" data-nq-size-guide="1">لا أعرف مقاسي</button></div>' +
        '<div class="nq-size-chips" role="group" aria-label="المقاس">' + SIZES.map(function (s) { return '<button type="button" class="nq-size-chip" data-v="' + s + '" aria-pressed="false">' + s + '</button>'; }).join('') + '</div>' +
        '<p class="nq-size-msg" aria-live="polite"></p>';
      sec.parentNode.insertBefore(box, sec.nextSibling);
      box.addEventListener('click', function (e) { var c = e.target.closest('.nq-size-chip'); if (c) choose(c.getAttribute('data-v')); });
      var last = mem.get('nq-size'); if (last && SIZES.indexOf(last) > -1) choose(last);
    };
    var remembered = mem.get('nq-size'); if (remembered && SIZES.indexOf(remembered) > -1) chosen = remembered;
    place(); var n = 0, t = setInterval(function () { place(); if (++n > 16) clearInterval(t); }, 500);
    var mo = new MutationObserver(function () { clearTimeout(mo.t); mo.t = setTimeout(relabel, 150); });
    mo.observe(doc.body, { childList: true, subtree: true });
  });


  /* ---------- 11. WhatsApp contact button (pre-filled with the product name) ---------- */
  var whatsapp = safe(function () {
    if ($('#nq-wa')) return;
    var NUM = '966577118808';
    var a = doc.createElement('a'); a.id = 'nq-wa'; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', 'تواصل معنا عبر واتساب');
    a.innerHTML = '<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.8-1.9-5.9C5 10 9.9 5.3 16 5.3S27 10 27 15.8s-4.9 10.6-11 10.6zm6-7.9c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.7-1.6-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.5c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.9 5.1 2.9 1.1 3.5.9 4.1.8.6-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6-.1-.1-.4-.2-.7-.4z"/></svg><span>تواصل معنا</span>';
    var link = function () {
      var name = '';
      try { if (window.salla && salla.config.get('page.slug') === 'product.single') { var h = $('.product-entry__title, .main-content h1, h1'); name = h ? h.textContent.trim() : ''; } } catch (e) {}
      var msg = name ? ('السلام عليكم، أستفسر عن ' + name + ' من متجر نقش') : 'السلام عليكم، لدي استفسار عن خواتم نقش';
      a.href = 'https://wa.me/' + NUM + '?text=' + encodeURIComponent(msg);
    };
    link(); setTimeout(link, 2500);
    doc.body.appendChild(a);
    if (doc.body.classList.contains('is-sticky-product-bar') || $('.sticky-product-bar')) root.classList.add('nq-has-sticky');
    setTimeout(function () { a.classList.add('nq-wa-in'); }, 1200);
    setTimeout(function () { a.classList.add('nq-wa-tuck'); }, 7000);   // label tucks away after a few seconds
  });


  /* ---------- 12. product gallery: hide the old heavy originals replaced by light copies ---------- */
  var dedupeGallery = safe(function () {
    var OLD = ['fIRXXiaRvMivc0mGyHx1iLuPFVHgwV4G9YRO5S26', 'sYjHzP8mzrRwIsI4bkCFIh6PsU8WEyZw7nXaPppQ', 'Dg6SSeWBGilzOCOBttszdabccbbz65PzfRKtSH9x',
      'BVwkWyxOqvuys7CS93Hi2tHjmYW4dRaXJbla9UEO', 'ZcrqLA45GiGDucUll1LITYswGyi5HIcRRpzaYc7D', 'rPMaGdTuwDvdlt4oKihkv3zCTrMdMbeb5g9av9dm',
      'am36J2MGvdRHKOndJocpv9fZGlPPBQIpi90Rddq9', 'WvDtbI6salIgVWDWeV7WRHnYohMj78gTtLUrU9zY', 'yBI0ew67yfBzRmXvPfjvQK0EiwB0pArL71Mxr4aa',
      'zAXb5dDHyDLLXcyNFmFZgfwxBhPYPlJS2G7GsCMo'];
    var run = function () {
      var changed = false;
      $$('salla-slider.details-slider, salla-slider.details-slider ~ salla-slider, .s-slider-thumbs, [class*="thumbs"]').forEach(function (sl) {
        $$('.swiper-slide', sl).forEach(function (sd) {
          if (sd.style.display === 'none') return;
          var img = sd.querySelector('img'); var src = img ? (img.getAttribute('src') || img.getAttribute('data-src') || '') : '';
          var bg = sd.getAttribute('style') || '';
          for (var i = 0; i < OLD.length; i++) { if ((src + bg).indexOf(OLD[i]) > -1) { sd.style.display = 'none'; changed = true; break; } }
        });
        var sw = sl.querySelector('.swiper'); if (changed && sw && sw.swiper) { try { sw.swiper.update(); sw.swiper.slideTo(0, 0); } catch (e) {} }
        // a thumbnail strip with a single image is pointless: hide it
        $$('.s-slider-thumbs', sl).forEach(function (th) {
          var vis = $$('.swiper-slide', th).filter(function (x) { return x.style.display !== 'none'; }).length;
          th.style.display = vis <= 1 ? 'none' : '';
        });
      });
    };
    run(); var n = 0, t = setInterval(function () { run(); if (++n > 10) clearInterval(t); }, 400);
  });


  /* ---------- 13. repair "redirect/manual/..." links saved by the design API (they return 410) ---------- */
  var fixLinks = safe(function () {
    var CATS = ['2013001828'];
    var fix = function () {
      $$('a[href*="/redirect/manual/"]').forEach(function (a) {
        var href = a.getAttribute('href'); var i = href.indexOf('/redirect/manual/'); if (i < 0) return;
        var base = href.slice(0, i); var v = decodeURIComponent(href.slice(i + 17));
        if (/^https?:\/\//.test(v)) a.setAttribute('href', v);
        else if (/^\d+$/.test(v)) a.setAttribute('href', base + '/redirect/' + (CATS.indexOf(v) > -1 ? 'categories' : 'products') + '/' + v);
      });
    };
    fix(); var n = 0, t = setInterval(function () { fix(); if (++n > 10) clearInterval(t); }, 500);
  });


  /* ---------- 14. header logo: crisp transparent brand mark + wordmark instead of the square JPEG ---------- */
  var brandLogo = safe(function () {
    var put = function () {
      $$('.navbar-brand').forEach(function (a) {
        if (a.querySelector('.nq-logo')) return;
        var s = doc.createElement('span'); s.className = 'nq-logo'; s.setAttribute('aria-hidden', 'true');
        s.innerHTML =
          '<svg class="nq-logo-mark" viewBox="0 0 200 200" width="40" height="40">' +
            '<defs><linearGradient id="nqlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9C97F"/><stop offset=".55" stop-color="#C8A052"/><stop offset="1" stop-color="#8C6627"/></linearGradient>' +
            '<radialGradient id="nqls" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#F07A52"/><stop offset=".45" stop-color="#A82C16"/><stop offset="1" stop-color="#3A0905"/></radialGradient></defs>' +
            '<path d="M28 92 A72 72 0 0 0 172 92" fill="none" stroke="url(#nqlg)" stroke-width="22" stroke-linecap="round"/>' +
            '<ellipse cx="100" cy="52" rx="34" ry="27" fill="url(#nqlg)"/><ellipse cx="100" cy="52" rx="26" ry="20" fill="url(#nqls)"/>' +
            '<path d="M86 45 Q100 36 114 45" fill="none" stroke="rgba(255,236,214,.75)" stroke-width="4" stroke-linecap="round"/>' +
          '</svg>' +
          '<span class="nq-logo-word">نَقْش</span>';
        a.insertBefore(s, a.firstChild);
        a.classList.add('nq-logo-on');
      });
    };
    put(); var n = 0, t = setInterval(function () { put(); if (++n > 8) clearInterval(t); }, 400);
  });


  /* lift the CSS splash as soon as the page has loaded (never earlier than the logo draw, ~1.1s) */
  (function () {
    var t0 = (window.performance && performance.now) ? performance.now() : 0;
    var lift = function () { var wait = Math.max(0, 1100 - ((window.performance && performance.now) ? performance.now() - t0 : 0)); setTimeout(function () { root.classList.add('nq-loaded'); }, wait); };
    if (doc.readyState === 'complete') lift(); else window.addEventListener('load', lift);
  })();


  /* ---------- 15. sort list: add price / best-seller options (store settings only expose «مقترحاتنا») ---------- */
  var sortOptions = safe(function () {
    var OPTS = [['ourSuggest', 'مقترحاتنا'], ['priceFromLowToTop', 'السعر: من الأقل إلى الأعلى'], ['priceFromTopToLow', 'السعر: من الأعلى إلى الأقل'], ['bestSell', 'الأكثر مبيعاً'], ['topRated', 'الأعلى تقييماً']];
    var arm = function () {
      $$('select').forEach(function (sel) {
        if (sel.__nqSort) return;
        var vals = [].map.call(sel.options, function (o) { return o.value; });
        if (vals.indexOf('ourSuggest') < 0) return;
        sel.__nqSort = true;
        OPTS.forEach(function (o) { if (vals.indexOf(o[0]) < 0) { var op = doc.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); } });
        var cur = new URLSearchParams(location.search).get('sort'); if (cur) sel.value = cur;
        sel.addEventListener('change', function (e) {
          e.stopImmediatePropagation();
          var u = new URL(location.href); u.searchParams.set('sort', sel.value); u.searchParams.delete('page');
          location.href = u.toString();
        }, true);
      });
    };
    arm(); var n = 0, t = setInterval(function () { arm(); if (++n > 16) clearInterval(t); }, 500);
  });

  var start = function () { brandLogo(); header(); reveal(); feedback(); glide(); tidy(); sizeGuide(); sizePicker(); whatsapp(); dedupeGallery(); fixLinks(); sortOptions(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
  /* limited-edition bar removed at the merchant's request */
})();
