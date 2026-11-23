// قوالب صفحات موقع روف الخليج — تُبنى من بيانات المحتوى (KV أو الافتراضي)
import ICONS from './icons.js';
import STATIC from './static.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// [نص] داخل العناوين يُعرض بلون التمييز
const hl = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<em>$1</em>');
const strip = (s) => String(s ?? '').replace(/[\[\]]/g, '');
// فقرات: سطر فارغ يفصل بين الفقرات
const paras = (s, cls = '') => String(s ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p) => `<p${cls ? ` class="${cls}"` : ''}>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const digits = (s) => String(s ?? '').replace(/\D/g, '');

export function icon(name, size = 28) {
  const body = ICONS[name] || ICONS['star'] || '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ic">${body}</svg>`;
}
export const ICON_NAMES = Object.keys(ICONS);
const v = (p) => (STATIC[p] ? `${p}?v=${STATIC[p][2]}` : p);

const NAV = [['/', 'الرئيسية', 'home'], ['/about/', 'من نحن', 'info-circle'], ['/services/', 'خدماتنا', 'tools'], ['/projects/', 'مشاريعنا', 'building-skyscraper'], ['/contact/', 'تواصل معنا', 'message-circle']];

function logo(c, size, cls = '') {
  return `<span class="lg ${cls}"><img class="lg-gear" src="${v('/assets/img/logo-gear.png')}" alt="" width="${size}" height="${size}"><img class="lg-mark" src="${v('/assets/img/logo-mark.png')}" alt="شعار ${esc(c.company.name)}" width="${size}" height="${size}"></span>`;
}

function layout(c, path, title, desc, body) {
  const co = c.company, name = esc(co.name), tag = esc(co.tagline), tel = '+' + digits(co.phone), wa = digits(co.whatsapp);
  const full = path === '/' ? `${name} – ${tag}` : `${esc(title)} | ${name}`;
  const nav = NAV.map(([u, t, ic], i) => `<li style="--i:${i}"><a href="${u}"${u === path ? ' aria-current="page"' : ''}>${icon(ic, 22)}<span>${t}</span>${icon('chevron-left', 18)}</a></li>`).join('');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${full}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${full}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="https://${esc(co.website || 'www.roofgulf.com')}/assets/img/logo.png">
<meta property="og:locale" content="ar_SA">
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/IBMPlexSansArabic-400-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/NotoKufiArabic-var-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${v('/assets/fonts.css')}">
<link rel="stylesheet" href="${v('/assets/style.css')}">
<script>(function(d){var h=d.documentElement;h.classList.add('js');try{if(sessionStorage.getItem('rg-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)h.classList.add('no-intro');else sessionStorage.setItem('rg-intro','1')}catch(e){h.classList.add('no-intro')}})(document)</script>
<script src="${v('/assets/site.js')}" defer></script>
</head>
<body>
<div class="intro" aria-hidden="true"><div class="intro-in">${logo(c, 160, 'lg-intro')}<b class="intro-name">${name}</b><span class="intro-tag">${tag}</span><span class="intro-bar"></span></div></div>
<header class="hdr"><div class="wrap hdr-in">
<a class="brand" href="/">${logo(c, 52, 'lg-hdr')}<span><b>${name}</b><small>${tag}</small></span></a>
<nav class="nav" id="site-nav" aria-label="القائمة الرئيسية"><div class="nav-head">${logo(c, 44)}<b>${name}</b></div><ul>${nav}</ul>
<div class="nav-foot"><a class="btn" href="/contact/">اطلب استشارة</a><div class="nav-quick"><a href="tel:${tel}" aria-label="اتصل بنا">${icon('phone', 20)}<span dir="ltr">${esc(co.phone)}</span></a><a href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="واتساب">${icon('brand-whatsapp', 20)}<span>واتساب</span></a></div></div></nav>
<a class="btn btn-sm hdr-cta" href="/contact/">اطلب استشارة${icon('arrow-left', 18)}</a>
<button class="menu-btn" aria-label="فتح القائمة" aria-controls="site-nav" aria-expanded="false"><span></span><span></span><span></span></button>
</div></header>
<div class="nav-overlay"></div>
<main>${body}</main>
<footer class="ftr"><div class="wrap">
<div class="ftr-grid">
<div><a class="brand light" href="/"><img src="${v('/assets/img/logo.png')}" alt="" width="52" height="52"><span><b>${name}</b><small>${tag}</small></span></a>
${paras(co.footer_text)}
<p class="cr">الرقم الوطني الموحد (السجل التجاري): <span dir="ltr">${esc(co.cr)}</span></p></div>
<div><h4>روابط سريعة</h4>${NAV.slice(1).map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}</div>
<div><h4>تواصل معنا</h4><a href="tel:${tel}" dir="ltr">${esc(co.phone)}</a><a href="mailto:${esc(co.email)}">${esc(co.email)}</a><span dir="ltr">${esc(co.website)}</span></div>
</div>
<div class="ftr-bottom">© ${new Date().getFullYear()} ${name} — جميع الحقوق محفوظة | الرقم الوطني الموحد: <span dir="ltr">${esc(co.cr)}</span></div>
</div></footer>
<a class="wa-float" href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">${icon('brand-whatsapp', 30)}</a>
</body>
</html>
`;
}

const pageHeader = (c, title, sub) => `<section class="phead"><div class="wrap"><span class="eyebrow light">${esc(c.company.name)}</span><h1>${hl(title)}</h1><p>${esc(sub)}</p></div></section>`;
const cta = (c) => `<section class="cta"><div class="wrap narrow center"><span class="eyebrow light">${esc(c.cta.eyebrow)}</span><h2>${hl(c.cta.title)}</h2>${paras(c.cta.text)}<div class="btns center"><a class="btn" href="/contact/">تواصل معنا</a><a class="btn btn-white" href="tel:+${digits(c.company.phone)}">اتصل الآن</a></div></div></section>`;
const svcCards = (c, teams) => '<div class="grid g3">' + c.services.map((s) => `<article class="card"><div class="ibox">${icon(s.icon)}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>${teams && s.team ? `<p class="team">الفريق: ${esc(s.team)}</p>` : ''}</article>`).join('') + '</div>';
function projCard(p, i) {
  const n = String(i + 1).padStart(2, '0');
  const meta = (p.client ? `<div><span>العميل</span><b>${esc(p.client)}</b></div>` : '') +
    (p.value ? `<div><span>قيمة المشروع</span><b class="val">${esc(p.value)} ريال سعودي</b></div>` : '') +
    (p.duration ? `<div><span>مدة الإنجاز</span><b>${esc(p.duration)}</b></div>` : '');
  return `<article class="card proj"><div class="proj-top"><span class="num">${n}</span>${p.category ? `<span class="tag">${esc(p.category)}</span>` : ''}</div><h3>${esc(p.title)}</h3>${meta ? `<div class="meta">${meta}</div>` : ''}</article>`;
}
const stats = (c) => '<section class="stats"><div class="wrap grid g4">' + c.stats.map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('') + '</div></section>';
const pillars = (c) => '<div class="pillars">' + c.pillars.map((p) => `<div class="pillar"><div class="ibox">${icon(p.icon, 24)}</div><div><b>${esc(p.title)}</b><span>${esc(p.text)}</span></div></div>`).join('') + '</div>';

function featured(c) {
  const idx = String(c.home.featured || '').split(/[,،\s]+/).map((x) => parseInt(x, 10) - 1).filter((i) => i >= 0 && i < c.projects.length);
  const list = idx.length ? idx : c.projects.slice(0, 3).map((_, i) => i);
  return list.map((i) => projCard(c.projects[i], i)).join('');
}

const PAGES = {
  '/': (c) => ['الرئيسية', `${c.company.name} ${c.company.tagline} — ${c.services.map((s) => s.title).join('، ')}.`, `<section class="hero"><div class="wrap"><div class="hero-txt">
<span class="eyebrow light">${esc(c.home.eyebrow)}</span>
<h1>${hl(c.home.title)}</h1>
<p class="lead">${esc(c.home.lead)}</p>
${paras(c.home.text)}
<div class="btns"><a class="btn" href="/contact/">ناقش مشروعك معنا${icon('arrow-left', 18)}</a><a class="btn btn-ghost" href="/projects/">شاهد مشاريعنا</a></div>
</div><div class="hero-logo"><div class="hero-badge">${logo(c, 260, 'lg-hero')}</div></div></div></section>
${stats(c)}
<section class="sec beige"><div class="wrap split"><div><span class="eyebrow">عن ${esc(c.company.name)}</span><h2>${hl(c.home.about_title)}</h2>${paras(c.about.text, 'muted')}<a class="btn" href="/about/">تعرّف علينا أكثر</a></div>${pillars(c)}</div></section>
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">ماذا نقدّم</span><h2>${hl(c.home.services_title)}</h2>${paras(c.home.services_sub, 'muted')}</div>${svcCards(c, false)}<div class="btns center"><a class="btn btn-outline" href="/services/">تفاصيل الخدمات</a></div></div></section>
<section class="sec beige"><div class="wrap"><span class="eyebrow">أعمال مختارة</span><h2>${hl(c.home.projects_title)}</h2><div class="grid g3">${featured(c)}</div><div class="btns center"><a class="btn btn-outline" href="/projects/">كل المشاريع</a></div></div></section>
${cta(c)}`],

  '/about/': (c) => ['من نحن', `تعرّف على ${c.company.name} ${c.company.tagline}: نبذتنا، أساسنا، وهيكلنا التنظيمي.`, pageHeader(c, 'من نحن', `${c.company.tagline} — التميّز هو أساسنا.`) + `
<section class="sec beige"><div class="wrap split"><div><span class="eyebrow">عن ${esc(c.company.name)}</span><h2>بُنيت لتدوم قيمتها.</h2>${paras(c.about.text, 'muted')}</div>${pillars(c)}</div></section>
<section class="sec"><div class="wrap narrow center"><span class="eyebrow">أساسنا</span><h2 class="xl">${hl(c.home.about_title)}</h2><p class="muted lg">نهج منضبط في الجودة والدقة والموثوقية يوجّه كل قرار نتخذه.</p><p class="accent">إنشاءات حديثة • جودة تدوم</p></div></section>
<section class="sec beige"><div class="wrap"><div class="split top"><div><span class="eyebrow">الهيكل التنظيمي</span><h2>فرق متناغمة. قرارات فعّالة.</h2><p class="accent">هيكل واضح… تسليم أقوى.</p></div><div>${paras(c.about.organization, 'muted')}</div></div>
<div class="org"><div class="org-gm"><b>المدير العام</b><span>القيادة التنفيذية</span></div>
<div class="org-row"><div class="card tint"><h3>الإدارات الإدارية والمساندة</h3><ul><li>الإدارة المالية — مدير مالي، محاسبون ومحللون ماليون</li><li>إدارة الموارد البشرية — مدير موارد بشرية، مساعدون وموظفو شؤون الموظفين</li></ul></div>
<div class="card"><h3>إدارة العمليات والمشاريع</h3><p class="team">مدير المشاريع / مدير مشاريع أول</p><ul class="cols2">${c.services.map((s) => `<li>قسم ${esc(s.title)}</li>`).join('')}</ul></div></div></div></div></section>
<section class="sec"><div class="wrap split top"><div><span class="eyebrow">لماذا ${esc(c.company.name)}</span><h2>ما يميّز ${esc(c.company.name)}.</h2></div><div>${paras(c.about.why, 'muted')}</div></div></section>
${cta(c)}`],

  '/services/': (c) => ['خدماتنا', `خدمات ${c.company.name}: ${c.services.map((s) => s.title).join('، ')}.`, pageHeader(c, 'خدماتنا', 'قدراتنا وخدماتنا الأساسية.') + `
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">ماذا نقدّم</span><h2>${hl(c.home.services_title)}</h2>${paras(c.about.capabilities, 'muted')}</div>${svcCards(c, true)}</div></section>
<section class="sec dark"><div class="wrap split top"><div><span class="eyebrow light">أعمالنا في التشطيب</span><h2>مشاريعنا وأعمال التشطيب.</h2></div><div>${paras(c.about.finishing)}<a class="btn" href="/contact/">ناقش مشروعك معنا</a></div></div></section>
${cta(c)}`],

  '/projects/': (c) => ['مشاريعنا', `مشاريع مختارة نفّذتها ${c.company.name} بالعميل وقيمة كل مشروع.`, pageHeader(c, 'مشاريعنا', `مشاريع مختارة نفّذتها ${c.company.name} بدقة وجودة والتزام.`) + `
<section class="sec beige"><div class="wrap"><span class="eyebrow">أعمال مختارة</span><h2>${hl(c.home.projects_title)}</h2><div class="grid g2">${c.projects.map(projCard).join('')}</div></div></section>
${cta(c)}`],

  '/contact/': (c) => {
    const co = c.company;
    const cards = [['phone', 'الهاتف', `<a href="tel:+${digits(co.phone)}" dir="ltr">${esc(co.phone)}</a>`], ['brand-whatsapp', 'واتساب', `<a href="https://wa.me/${digits(co.whatsapp)}" target="_blank" rel="noopener">راسلنا عبر واتساب</a>`], ['mail', 'البريد الإلكتروني', `<a href="mailto:${esc(co.email)}">${esc(co.email)}</a>`], ['world', 'الموقع الإلكتروني', `<span dir="ltr">${esc(co.website)}</span>`]];
    return ['تواصل معنا', `تواصل مع ${co.name}: الهاتف وواتساب والبريد الإلكتروني.`, pageHeader(c, 'تواصل معنا', strip(c.contact.title)) + `
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">تواصل معنا</span><h2 class="xl">${hl(c.contact.title)}</h2><p class="muted lg">${esc(c.contact.sub)}</p></div>
<div class="grid g4">${cards.map(([i, t, val]) => `<article class="card center"><div class="ibox mx">${icon(i)}</div><h3>${t}</h3><p class="strong">${val}</p></article>`).join('')}</div>
<div class="btns center"><a class="btn btn-wa" href="https://wa.me/${digits(co.whatsapp)}" target="_blank" rel="noopener">${icon('brand-whatsapp', 22)} تواصل عبر واتساب الآن</a></div>
${c.contact.motto ? `<p class="motto">${esc(c.contact.motto)}</p>` : ''}</div></section>`];
  },
};

export const PAGE_PATHS = Object.keys(PAGES);

export function renderPage(c, path) {
  const fn = PAGES[path];
  if (!fn) return null;
  const [title, desc, body] = fn(c);
  return layout(c, path, title, desc, body);
}
export function render404(c) {
  return layout(c, '/404', 'الصفحة غير موجودة', '', pageHeader(c, 'الصفحة غير موجودة', 'عذراً، لم نجد الصفحة المطلوبة.') + '<section class="sec"><div class="wrap center"><a class="btn" href="/">العودة للرئيسية</a></div></section>');
}
