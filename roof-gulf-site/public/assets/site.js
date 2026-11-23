(function () {
  var d = document, b = d.body, h = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- القائمة ---------- */
  var btn = d.querySelector('.menu-btn'), nav = d.getElementById('site-nav'), ov = d.querySelector('.nav-overlay');
  function setMenu(open) {
    b.classList.toggle('nav-open', open);
    if (btn) { btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة'); }
  }
  if (btn) btn.addEventListener('click', function () { setMenu(!b.classList.contains('nav-open')); });
  if (ov) ov.addEventListener('click', function () { setMenu(false); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', function () { if (innerWidth > 900) setMenu(false); });

  /* ---------- الهيدر عند التمرير ---------- */
  var hdr = d.querySelector('.hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('scrolled', scrollY > 12); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- انتهاء شاشة الافتتاح ---------- */
  if (!h.classList.contains('no-intro')) {
    setTimeout(function () { h.classList.add('intro-done'); }, 2500);
  }

  /* ---------- ظهور العناصر عند التمرير ---------- */
  var sel = '.sec .eyebrow,.sec h2,.sec .muted,.sec .accent,.sec .btns,.card,.pillar,.stats .grid>div,.phead .wrap>*,.cta .wrap>*,.org-gm,.motto';
  var els = [].slice.call(d.querySelectorAll(sel));
  els.forEach(function (el) {
    el.classList.add('rv');
    var p = el.parentElement;
    if (p && (p.classList.contains('grid') || p.classList.contains('pillars') || p.classList.contains('org-row'))) {
      el.style.setProperty('--i', [].indexOf.call(p.children, el));
    }
  });
  function countUp(el) {
    var m = el.textContent.match(/^(\D*)(\d+)(\D*)$/); if (!m || reduce) return;
    var end = +m[2], start = end > 1000 ? end - 30 : 0, t0 = null, dur = 1400;
    function step(t) {
      if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = m[1] + Math.round(start + (end - start) * e) + m[3];
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in'); io.unobserve(en.target);
        var n = en.target.querySelector && en.target.querySelector('b');
        if (n && en.target.parentElement.parentElement.classList.contains('stats')) countUp(n);
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('in'); });
  }
})();
