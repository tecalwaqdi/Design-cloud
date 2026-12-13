/* Mediatrix — حركات متجر سلة (ثيم رائد) */
(function () {
  if (window.__mtx) return;
  window.__mtx = true;

  var WHATSAPP = "966577118808"; // رقم واتساب المتجر بدون + أو أصفار في البداية
  var BAR_TEXT = "منتجات طبية أصلية ومعتمدة  ·  توصيل لجميع مدن المملكة  ·  أسعار خاصة للمنشآت الصحية";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var css = [
    "#mtx-bar{background:linear-gradient(90deg,#b08a52,#a07c45 50%,#b08a52);color:#fff;font:600 12px/1 'IBM Plex Sans Arabic',sans-serif;overflow:hidden;white-space:nowrap;height:30px;display:flex;align-items:center}",
    "#mtx-bar span{display:inline-block;padding-inline:40px;animation:mtxMarq 28s linear infinite}",
    "@keyframes mtxMarq{from{transform:translateX(0)}to{transform:translateX(50%)}}",
    "html[dir=ltr] #mtx-bar span{animation-name:mtxMarqL}@keyframes mtxMarqL{from{transform:translateX(0)}to{transform:translateX(-50%)}}",
    ".mtx-reveal{opacity:0;transform:translateY(22px);transition:opacity .7s cubic-bezier(.2,.8,.2,1),transform .7s cubic-bezier(.2,.8,.2,1)}",
    ".mtx-reveal.mtx-in{opacity:1;transform:none}",
    ".mtx-scrolled .main-nav-container{box-shadow:0 10px 30px -18px rgba(31,95,134,.45) !important}",
    "#mtx-wa{position:fixed;bottom:22px;left:18px;z-index:60;width:54px;height:54px;border-radius:50%;background:#25d366;display:flex;align-items:center;justify-content:center;box-shadow:0 12px 26px -10px rgba(37,211,102,.8),0 0 0 8px rgba(37,211,102,.15);transition:transform .25s}",
    "#mtx-wa:hover{transform:scale(1.08)}",
    "#mtx-wa svg{width:28px;height:28px;fill:#fff}",
    "@media(max-width:767px){body.product-single #mtx-wa,body.cart #mtx-wa{bottom:150px}}",
    ".mtx-dot{position:fixed;z-index:9999;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e8cf98,#a07c45);box-shadow:0 6px 16px -4px rgba(160,124,69,.8);pointer-events:none;transition:transform .75s cubic-bezier(.5,-.3,.6,1),opacity .75s}",
    ".mtx-bump{animation:mtxBump .5s cubic-bezier(.3,1.6,.5,1)}@keyframes mtxBump{50%{transform:scale(1.25)}}",
    ".s-block--hero-slider .swiper-slide > div[style*='background-image']{transition:transform 1.2s cubic-bezier(.2,.8,.2,1);will-change:transform}"
  ].join("\n");

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    // 1) شريط ذهبي متحرك أعلى الصفحة
    if (!document.getElementById("mtx-bar")) {
      var bar = document.createElement("div");
      bar.id = "mtx-bar";
      bar.setAttribute("aria-hidden", "true");
      var t = ("✦  " + BAR_TEXT + "  ").repeat(4);
      bar.innerHTML = "<span>" + t + "</span><span>" + t + "</span>";
      document.body.insertBefore(bar, document.body.firstChild);
      if (reduce) bar.querySelectorAll("span").forEach(function (s) { s.style.animation = "none"; });
    }

    // 2) زر واتساب عائم
    if (WHATSAPP && !document.getElementById("mtx-wa")) {
      var a = document.createElement("a");
      a.id = "mtx-wa";
      a.href = "https://wa.me/" + WHATSAPP;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "واتساب");
      a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2.5a9.4 9.4 0 0 0-8.1 14.2L2.5 21.5l4.9-1.3A9.4 9.4 0 1 0 12 2.5Zm0 17.2c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A7.8 7.8 0 1 1 12 19.7Zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.4 6.4 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.4Z"/></svg>';
      document.body.appendChild(a);
    }

    // 3) ظل للهيدر عند النزول
    var onScroll = function () { document.body.classList.toggle("mtx-scrolled", window.scrollY > 20); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // 4) ظهور البطاقات والأقسام بالتتابع وأنت تنزل
    if (!reduce && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          var el = e.target;
          var i = Array.prototype.indexOf.call(el.parentNode ? el.parentNode.children : [], el);
          el.style.transitionDelay = Math.min(Math.max(i, 0), 6) * 70 + "ms";
          el.classList.add("mtx-in");
          io.unobserve(el);
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      var watch = function () {
        document.querySelectorAll(".s-product-card-entry:not(.mtx-reveal), .s-block--features__item:not(.mtx-reveal), .s-block--categories .slide--cat-entry:not(.mtx-reveal)").forEach(function (el) {
          if (el.getBoundingClientRect().top < window.innerHeight) return; // الظاهر أصلاً لا نخفيه
          el.classList.add("mtx-reveal");
          io.observe(el);
        });
      };
      watch();
      new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
    }

    // 5) البنر يتحرك بخفة مع الماوس
    var hero = document.querySelector(".s-block--hero-slider");
    if (hero && !reduce && window.matchMedia("(pointer:fine)").matches) {
      hero.addEventListener("mousemove", function (e) {
        var r = hero.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width - 0.5) * -14;
        var y = ((e.clientY - r.top) / r.height - 0.5) * -10;
        hero.querySelectorAll(".swiper-slide > div[style*='background-image']").forEach(function (bg) {
          bg.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(1.03)";
        });
      });
      hero.addEventListener("mouseleave", function () {
        hero.querySelectorAll(".swiper-slide > div[style*='background-image']").forEach(function (bg) { bg.style.transform = ""; });
      });
    }

    // 6) كرة ذهبية تطير للسلة عند الإضافة
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("salla-add-product-button button, .sticky-product-bar__btn button");
      if (!btn || reduce) return;
      var cart = document.querySelector(".s-cart-summary-wrapper, salla-cart-summary, .header-btn__icon");
      if (!cart) return;
      var b = btn.getBoundingClientRect(), c = cart.getBoundingClientRect();
      var dot = document.createElement("span");
      dot.className = "mtx-dot";
      dot.style.left = b.left + b.width / 2 - 8 + "px";
      dot.style.top = b.top + b.height / 2 - 8 + "px";
      document.body.appendChild(dot);
      requestAnimationFrame(function () {
        dot.style.transform = "translate(" + (c.left + c.width / 2 - (b.left + b.width / 2)) + "px," + (c.top + c.height / 2 - (b.top + b.height / 2)) + "px) scale(.5)";
        dot.style.opacity = ".3";
      });
      setTimeout(function () {
        dot.remove();
        cart.classList.remove("mtx-bump");
        void cart.offsetWidth;
        cart.classList.add("mtx-bump");
      }, 760);
    }, true);
  });
})();
