/* google search console verification */
(function(){try{if(!document.querySelector('meta[name="google-site-verification"]')){var m=document.createElement('meta');m.name='google-site-verification';m.content='Ze0K2F9BChuHEEmwh5CyXPAlZMS0IvitFqY9IsXoYPo';document.head.appendChild(m);}}catch(e){}})();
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
        if (seen.has(el)) return; seen.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen: show at once, no fade
        el.classList.add('nq-reveal'); io.observe(el);
      });
      $$('.s-products-list-wrapper, salla-products-list .s-products-list-wrapper, .s-block .swiper-wrapper, .s-block--features .container > div, .s-block .grid').forEach(function (el) {
        if (seen.has(el) || el.children.length < 2) return; seen.add(el);
        if (el.getBoundingClientRect().top < window.innerHeight) return;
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



  /* ---------- 16. light card images: the theme loads 1600px originals in product cards; swap to Salla's 500px copies ---------- */
  (function () {
    var T = {"QwP8LUiXl49KWtT95u2n33L5O4QVP3BtSqn1vj57":"72aeae1a-9b83-4b52-858a-7318c44631de","dQrZotLtR75MDhM5frK7ynZkP5XOt08LNz9esjBt":"dc04eff2-2367-4bcc-9b79-8f840f74cd24","3I9kWY8P5KTmHQzz1RubTBjb25GziPyzwmOTbhgv":"a55689e7-399c-4b81-b764-172fa87f65f1","Y7pJjbMwVV4HZejBwgZV1TB54iOybybSee64TKGn":"4e6b8346-149e-4937-afb1-4b4881d98091","m409yVrywbzb9QD9n1MYcRQgZQZnGDsec7nbKOvC":"f46a7c71-824e-45ab-862c-a4f952d4b304","hsg6vfRLDSe4sqlYQ6VFmSwjHA5PlAOrmceQuwPH":"f6698474-bb58-47e0-85a6-7bd7dfd4d55f","4AMJW67X7QPBP68sXK87Zg3QGU5KxhVbhnJvxJxa":"21840986-7e69-40b3-9661-20f7e86747a3","VaroqdoiMPwYXsR6A0PTT0dVDcXcgviOxuTL1URY":"74762520-461b-43c9-b24c-79ec34c46693","WQmby3XxU667HP62whwCxZCX39PWcZ4F4EkgTZxb":"8b36dead-d7f0-45d5-a68a-18c5c49b1b66","KDGHPgnEJYzO2aBY5PzFYKaiQBdnobGD7dihgKOV":"2aeef1e0-fb8f-41ee-8ec4-959e0288c950","fudkV0ijWPXE6iF4SE06h8WMKXRM3OOMlotH2gWb":"1dc16938-0f89-44b1-8110-0cface8087ff","2PvRibtEyDqAYo5OamU6iTXwM3KG8aOPYz0hmXmj":"af347b83-1a29-4ef3-a5ca-8235606da49e","L4qvsqobanKYHsyUzlTMZZJNeMweDfesfDPVXHRc":"703867bd-9538-4112-8f45-2e4690cd5191","OIfmePpiNaRKlRfoEjBOzdGXWNolGl9UOdVVvCqj":"4d84c4a6-52ad-4b27-91b3-d46ddce22d90","Yv2QOBMIej8PYmAlnnhIMzQGRtVP6xxwOv1CPd3M":"70db95d0-d545-4c5a-bc8f-6b98284524ac","Mf65yysF6YoS5T78IlqFCuvNxaMH3lGIBpClVrKV":"00764d93-19b1-4ed1-a06a-524123187a5a","NvEp3RGuFoHJ3uOUS5i51nBf3t5zxUqHkMOIIvR3":"bdeff88d-64e7-47e4-bbec-30e3d92c056f","KbYkFLxWoEdxBn90vuovLtCAY09Ut1rTjFSLglp1":"ac7a12c8-84a4-4c93-8686-47875bf54230","plNYnL99rflpaIj3ySoyfVlVXr8jvAsHa6PjONMO":"86f9dfdf-a378-4f32-9aa2-3305be9f0043","K5B6m1AQakCqCnwXphXU9zd0ehJ50Yh8a34VhKTG":"ef93c4eb-033e-4503-afae-6aa11440db1e","2KH3JlhV73GAmmZMZ1ftJpzKKLAmQ2eK5BQUphFN":"7d044836-d92e-4fb5-900d-b785530c1732","X2S3I7GAhZYMFWgVMrs8SVXLeb2rXpG3cxOphyMO":"4e3e807d-ac80-462d-85c8-0c21490e5e29","nbqfFesQ60wTnzn00pYeic6rtIHrOs4jfejx7L66":"d246c0d3-abec-4812-9ddb-c41a6621f7fb","3YHRySA10kLLFHyTjAmSSHrAWwD0ajytNByGwWs1":"7b21473f-bce0-4d3c-8ae7-4e135e79fc49","M5U2GnEXmKHq7Q2UJx6Sw9eBQ0GrSr0Wi7w8CSFa":"40002895-f846-4c6f-945b-327d7617143f","sJ6Uf7laab6f8T96zW1zvErnu8Y6d9WzTUaGV2PF":"c6944bc8-5b04-45ac-95fa-1e6d8faaba22","U6bvIyxZRd1P5FiT7fKlvj4zNb1fCybHGhuQb5Ha":"ef0be9a0-4433-4a8b-9b5f-585b276d7d19","qx0SThQ6dldJb1GKdFiLKpH9cgDK74xhSICUKiUF":"d18e05b9-171e-49f6-9a1e-4a2cec023c47","EpDSt0KWL7c7FPp2lfGxb4YosiN9SVdDD097PMxJ":"ce5640cd-29cb-4900-b7db-64890544311f","SXgEy4HOs9rPk4ETDfqGaQqFUGGkOnwflBEwK5xr":"a74ff5da-07d5-40a4-b5b0-e4d483597c7a","Osxr3fQbJ8Mm21Qjce9KLwD9L7NqsUo6aklR1lcH":"39bbc60a-bfe4-4f67-a43a-f44ccda060b7","gbORBon19alT5LwW4tr0BafCtq0SxywskSBlyp8C":"9083fb8c-1e32-4fa0-8534-4a3870780fe9","cHUuRfIrkylCaeK5FpirCjNSrJQH0ftYDGuglETb":"139be4a5-9346-448f-8dde-420608bdc9da","lwBfltJwJb4hUA0s6y7dGT5hYwtd3pwsGnIKXyTv":"28374a49-df76-484a-8c27-48d23f48d87d","sRFQ8dKrwg05mtE2hVxaEzRrUI0SI09owkItwdPX":"05473c10-6d7a-4c90-9eab-066c5ce69f32","5sr3TT5Z4iAK6tzd1figuAoizzrXGR6TtLASzcMH":"228433c8-dd60-483d-b400-a9b2a7c28cde","ZSdZCMiV8i1dj0oCiawbJjV15Z0sPIboTzdCxpmO":"885a1bb5-76fd-4186-8c9d-0ee129104b94","GiRzidvXRfCwFKqsCXDvh7WhtyhdFee0qLA9HUm0":"2f976c08-d81e-4c82-88dc-e2f9ad15ae8a","mkF7jisQNC7ccp3t5cXqoSPbSykdy55htoU8wb5a":"6efa424b-d619-46bf-b434-3cfcfe62e20a","2pvpziBzb1mNmPx8BVT9wzvNY3Yv9csTb0aCjtR1":"2ce6b3d7-81b8-4899-a0d4-c69d8644a657","w4B67Kw7IkTPScNJWcMVaC2gVucAQK75l1N8Mw3R":"4565f33c-3bc8-47c4-b23d-b640f716463a","HHYEG6OyYopjawk1gzyFxTqhCYmiTctxs1zXi6lm":"8d71f457-3997-4931-b05b-475bc67e0071","aYvZoO6nzEYvjIyiGvwnwumsAUdY4Bpnnan5lUAL":"1eee8c26-c879-4425-8a79-3a7d86b1abdc","648kls4F0bCvE8acFdMmAIMTmeWXDGfT7dLSEgoM":"1d756911-6e68-4f91-a38e-dc33d322eb04","jTyJUmc109LHyK1VTAR77dyS9ESPQA6iE5yDRC2V":"28c68d2e-f7b3-41ee-9e46-e346434d1194","7cqh6fEi77JB0Op5oRUG38tj0kb1vdfe510hRO2D":"5f8ff538-2030-4a9d-bac6-03d52ae71973","G0HCPOYFMCHV32Ty7K1zmQnD0oXgGLogojZLx6dt":"c7059af8-1edd-4bac-89e2-9f56b5e1e4e1","IJj4vOtHfUUNBJvrPFTmXLyNznt1tzUhmVkFCmin":"fd95d02f-2eff-4726-a9a4-f70aab370b5d","ToPNhBC2EWugkJ0UZj4iYXklSyTuGfaVjBQmsbnG":"44893946-063e-4847-b4d2-13b8248cf656","1L4mejeUHRqEUSqRIKBGgCmQ4HrBNlu3P3IbStAh":"5ce07ba8-b8a1-4906-8b87-56c98f67fceb","MIcMRw85wL4TDxljnloRvkzDczpuF5alVmBNfSrA":"5e6e7f3e-f5b6-42c7-a586-2c17982d71b0","ib8CIb2QQF6hzTgoysrEXps6qgEKyXRVHODE2zJ0":"f972bf5b-73d3-4d35-b0bd-f5ed0958c7e9","EfJsYQvPId1H0K39EOKNxttrA2bprgbWE38UpNeS":"ce96db84-f1a0-43ff-b8ec-57f954595bf3","EpD3MH76s0gfiBwcd7ZqbUQh4CEqTZBW8sf8onnf":"f109d454-eec3-4268-abea-6d96bd50f0a8","XBJxtQzom3oX85XESlchwGvJk0heplBemJV2aiX0":"90d3d16e-63fe-42a7-8f83-44008a61a9d5","mK6KHM315OSy1EDVWwDH7moUB3PETd1eHJmPWPoz":"94bf0fe9-565d-4759-93c2-a0cc82cab22d","UOjn9GvGcukyDvuU5sfKOAzgkX3RpqH7HdAYtcpq":"5bec012c-176a-48e2-90ef-eb295e7606ba","5Gz0MHzMvS7j1oqh6r5q3hCsCamADVh31x7Bub9k":"7e5766d3-281a-44e1-a4b7-266b6c550a2f","cKswST46enYsPULKLQdZtbcBKjzSvBC1J2JzWKPO":"31fc7072-eb88-46bf-a435-673aaa7d13ae","mNMHVN9jp2mlXtzE0AFAtj7TM4jL4HltqC86TdrN":"5150e1b9-142b-4ad4-a154-a042ce3ea9fa","mKjEdOhQMBcmetiwQwZa8zPLvDq8Bm1k6NwteIec":"bc492bb9-bf72-403c-9d64-0a247bd7101b","vopK1K0DFTjaupXKKzTAhKBQe7AGlToKaUShyNpB":"d718eab6-2f9d-422b-a62d-11d38929422d","ewE1piOpX87qFswLo1o6yQRtIGwn62wjuTNVdt7w":"d756dbd5-aef9-42cc-b63c-5a219e812c35","wwWxhI5rLu4hYJwPyqINxCt9ynPLx4rTcrLAVdNU":"b3a77d40-f8f2-4f1e-8fb9-15e8beea7a4a","HyL7k4qiq7KTAgpLBQhbv4Uo4edvabHB8SyfSa5c":"08cd21ad-e08c-4f35-aa42-d6328f704bd4","6XX9gcX6ENsn5xooO8fKyoa95mBeCl2lDbR646Xk":"fcf8026f-6d16-4f55-9c9a-e2aa86491bf2","8bWCVfHHKkKlbABee1Mw7VRcpD5oyeNq8RVTSuPR":"1a74b2e7-aef1-42f1-b237-74f47813eeab","2hzNVxOUiS0ETn4XQvaVBj1zURhn8dVTmYunUbHz":"31623138-e938-40ba-9853-a0608d22aa50","6DbfdKM9P7dpwQy8GzAC2GrRtXgsnTxryrItQHJf":"9ce2e0b9-6c0b-4f67-a7ad-b2e28e6eae51","Bjzogi5lruIRjXOCwajRN1vocaHXr31sS5kc8T3A":"16302332-26df-48df-889d-91cbc74fad60","4Bsj2jKrP4EqGIoHIEKSLBZQKjpQZ47MSseGsIqY":"e260495e-1b9e-4d25-9507-daff841fb806","aL0TjUb5bstOSZPiCIMqegzwi0IUVW9hnxxOMb8M":"2b3d33c5-61cf-45a3-a6dc-bd988cb83130","OdOu0Qu5sX7wTHiQ8g681uLAzTmIA8RK2CWtSKlp":"299a3264-4fc3-4658-92f4-3ccd7208a720","KCP5QTYKhoyetoTyPBdoQR9HlI7by0Vjpo67AA1W":"5b21f1b5-31ff-4462-b6a7-6ec7e4781fee","sj9Jyvh2oEYxdSrXMuTxZ7HHLZWEUy8b7CIiyDYk":"3aa25fb6-cf7d-42cd-8d5c-64f2fcaedab3","inTK6ToDVtdpJwdtgqhFRQV0Ti7Ky9zzBG45l1Wc":"81188efb-d333-4884-9b1c-58cbb27b0a9b","qv3URTpTeFAT82FAx1yHUCxvst07o9iRjTX8ObtL":"f8703e78-dd20-401a-acd0-b698982c4d19","MKSJHzcGrKzgaykLMVF9wAdwHMrr3qAKDizmaAwi":"ef72e7a0-9c54-4de5-a8fd-be5549909256"};
    var re = /^(https:\/\/cdn\.salla\.sa\/nEAdKK\/)([A-Za-z0-9]{40})\.(jpg|png|webp)$/;
    var fix = function (img) {
      if (img.__nqT || !img.closest || !img.closest('.s-product-card-image, salla-product-card, .s-product-card-entry, .s-product-card-vertical, .s-product-card-horizontal')) return;
      var m = re.exec(img.getAttribute('src') || ''); if (!m || !T[m[2]]) return;
      img.__nqT = 1; img.setAttribute('src', m[1] + T[m[2]] + '-500x500-' + m[2] + '.' + m[3]);
    };
    var scan = function (root) { (root.querySelectorAll ? root : doc).querySelectorAll('img').forEach(fix); };
    try {
      new MutationObserver(function (ms) { ms.forEach(function (mu) {
        if (mu.type === 'attributes') fix(mu.target);
        else mu.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.tagName === 'IMG') fix(n); else scan(n); } });
      }); }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    } catch (e) {}
    scan(doc);
  })();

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
        var cur = new URLSearchParams(location.search).get('sort');
        /* default listing order: cheapest first (merchant request) */
        if (!cur) { var du = new URL(location.href); du.searchParams.set('sort', 'priceFromLowToTop'); location.replace(du.toString()); return; }
        sel.value = cur;
        sel.addEventListener('change', function (e) {
          e.stopImmediatePropagation();
          var u = new URL(location.href); u.searchParams.set('sort', sel.value); u.searchParams.delete('page');
          location.href = u.toString();
        }, true);
      });
    };
    arm(); var n = 0, t = setInterval(function () { arm(); if (++n > 16) clearInterval(t); }, 500);
  });

  /* ---------- 17. «عرض الكل» in each homepage product slider's title row, opposite the title ---------- */
  var moreButtons = safe(function () {
    if (!doc.getElementById('nq-more-css')) {
      var st = doc.createElement('style'); st.id = 'nq-more-css';
      st.textContent = '.s-slider-block__title-left{display:flex;align-items:center;gap:14px}' +
        '.nq-all{display:inline-flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid rgba(200,160,82,.55);color:var(--nq-gold-dk,#7A5520)!important;font:600 14px/1.4 "IBM Plex Sans Arabic",sans-serif;text-decoration:none;white-space:nowrap;transition:color .2s,border-color .2s}' +
        '.nq-all span{font-size:16px;line-height:1;transition:transform .2s}' +
        '.nq-all:hover{color:var(--nq-agate,#8E2A17)!important;border-color:currentColor}.nq-all:hover span{transform:translateX(-3px)}' +
        'html[lang="en"] .nq-all:hover span{transform:translateX(3px)}';
      doc.head.appendChild(st);
    }
    var lang = doc.documentElement.lang === 'en' ? 'en' : 'ar';
    /* homepage block title -> its Salla category (slug, id, default sort) */
    var CATS = [
      [/النخبة|Elite/i, 'خواتم-النخبة', 272007335, 'priceFromTopToLow'],
      [/أسود|اسود|Black/i, 'عقيق-أسود', 1954759333],
      [/أحمر|احمر|Red/i, 'عقيق-أحمر', 1073270433],
      [/عسلي|Honey|Amber/i, 'عقيق-عسلي', 1645457312],
      [/أزرق|ازرق|سماوي|Blue|Sky/i, 'عقيق-أزرق-وسماوي', 163966370],
      [/شجري|مشجر|Moss|Tree/i, 'عقيق-مشجر', 1181245862]
    ];
    var catUrl = function (title) {
      var c = ['', 'خواتم-عقيق', 2013001828];
      for (var i = 0; i < CATS.length; i++) if (CATS[i][0].test(title)) { c = CATS[i]; break; }
      return '/' + lang + '/' + encodeURIComponent(c[1]) + '/c' + c[2] + '?sort=' + (c[3] || 'priceFromLowToTop');
    };
    var arm = function () {
      $$('salla-products-slider').forEach(function (sl) {
        if (sl.__nqMore) return;
        var left = sl.querySelector('.s-slider-block__title-left');
        if (!left) return; // slider not built yet: try again on the next pass
        sl.__nqMore = true;
        var en = doc.documentElement.lang === 'en';
        var a = doc.createElement('a'); a.className = 'nq-all';
        a.href = catUrl(sl.getAttribute('block-title') || '');
        a.innerHTML = (en ? 'View all' : 'عرض الكل') + ' <span>' + (en ? '→' : '←') + '</span>';
        var sec = sl.closest('.s-block--slider-with-bg');
        var head = sec && sec.querySelector('.slider-bg .container');
        if (head) { // «مختارات نقش»: link + arrows go in the header, across from the title
          var box = doc.createElement('div'); box.className = 'nq-head-side';
          box.appendChild(a); box.appendChild(left); head.appendChild(box);
        } else {
          left.insertBefore(a, left.firstChild);
        }
      });
    };
    arm(); var n = 0, t = setInterval(function () { arm(); if (++n > 15) clearInterval(t); }, 500);
  });

  /* ---------- 18. «باقي قطعة واحدة» badge on product cards + product page (every ring is a single piece) ---------- */
  var lastPiece = safe(function () {
    if (!doc.getElementById('nq-lp-css')) {
      var st = doc.createElement('style'); st.id = 'nq-lp-css';
      st.textContent =
        '.nq-lp{position:absolute;bottom:10px;right:10px;z-index:3;display:inline-flex;align-items:center;gap:7px;padding:6px 12px 6px 11px;border-radius:999px;background:rgba(26,18,12,.86);color:#F6F1E7;font:600 12px/1 "IBM Plex Sans Arabic",sans-serif;box-shadow:0 6px 16px -8px rgba(26,18,12,.7);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);pointer-events:none}' +
        '.nq-lp i,.nq-lp-page i{position:relative;width:7px;height:7px;border-radius:50%;background:#E0533A;flex:none}' +
        '.nq-lp i:after,.nq-lp-page i:after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #E0533A;opacity:0;animation:nqPing 1.8s cubic-bezier(.2,.8,.2,1) infinite}' +
        '.nq-lp b{color:#E2C27E;font-weight:700}' +
        '@keyframes nqPing{0%{transform:scale(.5);opacity:.9}100%{transform:scale(1.6);opacity:0}}' +
        '@media (max-width:640px){.nq-lp{bottom:8px;right:8px;padding:5px 10px 5px 9px;font-size:11px}}' +
        '@media (prefers-reduced-motion:reduce){.nq-lp i:after,.nq-lp-page i:after{animation:none}}' +
        '.nq-lp-page{display:inline-flex;align-items:center;gap:9px;margin:12px 0 4px;padding:8px 14px;border:1px solid rgba(142,42,23,.25);border-radius:999px;background:rgba(142,42,23,.06);color:#8E2A17;font:600 14px/1.2 "IBM Plex Sans Arabic",sans-serif}';
      doc.head.appendChild(st);
    }
    var en = doc.documentElement.lang === 'en';
    var TXT = en ? '<i></i>Only <b>1</b> left' : '<i></i>باقي <b>قطعة واحدة</b> فقط';
    var soldOut = /نفد|نفذ|غير متوفر|out of stock|sold out/i;
    var arm = function () {
      $$('custom-salla-product-card, salla-product-card').forEach(function (c) {
        if (c.__nqLp) return;
        var img = c.querySelector('.s-product-card-image'); if (!img) return;
        c.__nqLp = true;
        if (soldOut.test(c.textContent || '') || c.classList.contains('s-product-card-out-of-stock')) return;
        if (getComputedStyle(img).position === 'static') img.style.position = 'relative';
        var b = doc.createElement('span'); b.className = 'nq-lp'; b.innerHTML = TXT; img.appendChild(b);
      });
      var S = window.salla, slug = null; try { slug = S && S.config && S.config.get('page.slug'); } catch (e) {}
      if (slug === 'product.single' && !$('.nq-lp-page')) {
        var price = $('.product-form .total-price') || $('.total-price') || $('.product-price');
        var anchor = price ? (price.closest('section') || price) : null;
        var btn = $('salla-add-product-button');
        if (anchor && !(btn && soldOut.test(btn.textContent || ''))) {
          var d = doc.createElement('div'); d.className = 'nq-lp-page';
          d.innerHTML = en ? '<i></i>Only 1 piece left' : '<i></i>باقي قطعة واحدة فقط';
          anchor.parentNode.insertBefore(d, anchor.nextSibling);
        }
      }
      // size guide is paused: hide the description bullet that points to it
      $$('li').forEach(function (li) { if (!li.__nqSg && /دليل المقاسات يساعدك/.test(li.textContent)) { li.__nqSg = 1; li.style.display = 'none'; } });
    };
    arm(); var n = 0, t = setInterval(function () { arm(); if (++n > 16) clearInterval(t); }, 600);
  });


  /* ---------- 19. one piece per ring: never more than 1 in the cart ---------- */
  var onePiece = safe(function () {
    var en = doc.documentElement.lang === 'en';
    var cartUrl = '/' + (en ? 'en' : 'ar') + '/cart';
    /* product page: once the ring is in the cart, the button opens the cart instead of adding it again */
    var added = false;
    var markAdded = function () {
      if (added) return;
      added = true;
      $$('.product-form salla-add-product-button').forEach(function (b) {
        var s = b.getAttribute('product-status') || '';
        if (s.indexOf('out') === 0) return;
        var t = b.querySelector('.s-button-text');
        if (t) t.textContent = en ? 'In your cart · Checkout' : 'في السلة ✓ إتمام الطلب';
      });
    };
    doc.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.product-form salla-add-product-button');
      if (!btn || !added) return;
      e.preventDefault(); e.stopImmediatePropagation();
      location.href = cartUrl;
    }, true);
    try {
      if (window.salla && salla.cart && salla.cart.event && salla.cart.event.onItemAdded) {
        salla.cart.event.onItemAdded(function () { if (doc.body.classList.contains('product-single')) markAdded(); });
      }
    } catch (err) {}
    /* fallback: Salla's «added to cart» toast */
    if (doc.body.classList.contains('product-single')) {
      var mo = new MutationObserver(function () {
        if (!added && /تمت الإضافة إلى سلة التسوق|added to (the )?cart/i.test(doc.body.innerText.slice(-6000))) markAdded();
      });
      mo.observe(doc.body, { childList: true, subtree: true });
    }
    /* cart page: bring any ring that sits at 2 or more back to 1 */
    var fixCart = function () {
      $$('salla-quantity-input').forEach(function (q) {
        var inp = q.querySelector('input');
        var dec = q.querySelector('.s-quantity-input-decrease-button');
        var v = inp ? parseInt(inp.value, 10) : 1;
        if (v > 1 && dec && !q.__nqBusy) {
          q.__nqBusy = true; dec.click();
          setTimeout(function () { q.__nqBusy = false; fixCart(); }, 1200);
        }
      });
    };
    if (/\/cart/.test(location.pathname)) {
      fixCart();
      var n = 0, iv = setInterval(function () { fixCart(); if (++n > 12) clearInterval(iv); }, 800);
    }
  });

  /* ---------- 20. card names: «خاتم الملك | عقيق يماني» -> name on top, stone type below ---------- */
  var cardTitles = safe(function () {
    var run = function () {
      $$('.s-product-card-content-title a').forEach(function (a) {
        if (a.__nqT) return;
        var t = (a.textContent || '').trim(), i = t.indexOf('|');
        if (i < 0) return;
        a.__nqT = true;
        var s1 = doc.createElement('span'); s1.className = 'nq-t1'; s1.textContent = t.slice(0, i).trim();
        var s2 = doc.createElement('span'); s2.className = 'nq-t2'; s2.textContent = t.slice(i + 1).trim();
        a.textContent = ''; a.appendChild(s1); a.appendChild(s2);
        if (!a.getAttribute('title')) a.setAttribute('title', t);
      });
    };
    run();
    var mo = new MutationObserver(function () { clearTimeout(mo.t); mo.t = setTimeout(run, 120); });
    mo.observe(doc.body, { childList: true, subtree: true });
  });

  var start = function () { brandLogo(); header(); reveal(); feedback(); glide(); tidy(); /* sizeGuide(); sizePicker(); paused until the merchant sends the ring sizes */ whatsapp(); dedupeGallery(); fixLinks(); sortOptions(); moreButtons(); lastPiece(); onePiece(); cardTitles(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
  /* limited-edition bar removed at the merchant's request */
})();
