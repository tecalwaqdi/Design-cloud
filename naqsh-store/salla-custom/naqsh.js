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
    var on = false;
    var tick = function () { var y = window.scrollY > 8; if (y !== on) { on = y; root.classList.toggle('nq-scrolled', y); } };
    window.addEventListener('scroll', tick, { passive: true }); tick();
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

  var start = function () { splash(); header(); reveal(); feedback(); pageFade(); glide(); tidy(); };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();
  if (window.salla && salla.onReady) { try { salla.onReady(scarcity); } catch (e) { setTimeout(scarcity, 1500); } }
  else window.addEventListener('load', function () { setTimeout(scarcity, 600); });
})();
