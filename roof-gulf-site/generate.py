import os, re, html, hashlib
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),"public")
ICONS="/tmp/claude-0/package/icons/outline"
def icon(n, size=28):
    s=open(f"{ICONS}/{n}.svg").read()
    s=re.sub(r'<!--.*?-->','',s,flags=re.S).strip()
    s=re.sub(r'width="\d+"',f'width="{size}"',s,count=1); s=re.sub(r'height="\d+"',f'height="{size}"',s,count=1)
    s=s.replace('class="icon icon-tabler','aria-hidden="true" class="ic icon-tabler')
    return s
PHONE="+966 57 033 0003"; TEL="+966570330003"; WA="966570330003"; MAIL="info@roof-gulf.com"; WEB="www.roofgulf.com"; CR="7042792460"
NAME="روف الخليج"; TAG="للمقاولات وإدارة المشاريع"
NAV=[("/","الرئيسية"),("/about/","من نحن"),("/services/","خدماتنا"),("/projects/","مشاريعنا"),("/contact/","تواصل معنا")]
NAV_IC={"/":"home","/about/":"info-circle","/services/":"tools","/projects/":"building-skyscraper","/contact/":"message-circle"}
def logo(size,cls=""):
    return f'<span class="lg {cls}"><img class="lg-gear" src="/assets/img/logo-gear.png" alt="" width="{size}" height="{size}"><img class="lg-mark" src="/assets/img/logo-mark.png" alt="شعار {NAME}" width="{size}" height="{size}"></span>'

ABOUT_TXT="تأسست روف الخليج عام 2020، وهي شركة رائدة في المقاولات وإدارة المشاريع، متخصصة في تقديم التميّز في التطوير العقاري والإنشاءات. نفّذنا بنجاح العديد من المشاريع المتميزة، من بينها مبادرات رئيسية تدعم بشكل مباشر مستهدفات رؤية المملكة 2030. وبالتزامنا بالجودة والدقة والموثوقية، نحقق باستمرار نتائج استثنائية تلبي الاحتياجات المتجددة لعملائنا وشركائنا."
CAP_TXT="ننطلق في روف الخليج من التزام راسخ بالتميّز والابتكار وتقديم قيمة مستدامة في كل مشروع ننفّذه. ومن خلال تركيزنا على الجودة والدقة ورضا العملاء، نحوّل الرؤى إلى واقع عبر تنفيذ احترافي ومعايير رائدة في القطاع. ويجمع فريقنا بين الخبرة الفنية والنهج المستقبلي لتقديم حلول مستدامة وفعّالة وعالية الجودة تتجاوز التوقعات وتسهم في بناء مجتمعات حديثة."
ORG_TXT="لضمان التميّز التشغيلي وكفاءة تسليم المشاريع، تعتمد روف الخليج هيكلاً تنظيمياً محكماً يدعم التعاون والمساءلة وسرعة اتخاذ القرار في جميع الإدارات والأقسام. صُمّم هيكلنا لرفع الأداء وتحسين استخدام الموارد والحفاظ على أعلى معايير الجودة والاحترافية في كل مرحلة. وبقيادة إدارة ذات خبرة وفرق متخصصة، نعمل وفق تسلسل واضح يضمن التنسيق الفعّال والنمو المستدام والتنفيذ الناجح للمشاريع في مختلف القطاعات."
FIN_TXT="تعكس أعمال التشطيب لدينا التزاماً بالدقة والجمال والحرفية الاستثنائية. نتخصص في تقديم حلول تشطيب معمارية راقية تجمع بين الوظيفة ومعايير التصميم الحديثة، مع تنفيذ كل تفصيل بدقة وجودة. ومن أعمال التجهيز الداخلي إلى حزم التشطيب المتكاملة، ننفّذ مشاريعنا بمواد فاخرة وأيدٍ عاملة ماهرة ومنهجية دقيقة تحوّل المساحات إلى بيئات راقية وملهمة تلبي رؤية عملائنا وتطلعاتهم."
WHY_TXT="تتميّز روف الخليج بالتزامها بالجودة والاحترافية وتقديم التميّز في كل مرحلة من مراحل المشروع. وبفريق عالي الخبرة ونهج مبتكر واهتمام دقيق بالتفاصيل، نضمن تنفيذ كل مشروع بكفاءة وفي موعده ووفق أعلى معايير القطاع. فلسفتنا المتمحورة حول العميل، مع خبرتنا الفنية وإدارتنا الموثوقة للمشاريع، تمكّننا من بناء شراكات طويلة الأمد قائمة على الثقة والشفافية والنتائج المتميزة. في روف الخليج لا ننفّذ المشاريع فحسب، بل نصنع قيمة دائمة ومساحات تعكس الجودة والوظيفة والرؤية الحديثة."
SERVICES=[("building-community","التطوير العقاري","تطوير المشاريع العقارية السكنية والتجارية من الدراسة والتخطيط حتى التسليم.","مدير التطوير، محللو السوق، منسقو التطوير"),
 ("road","مشاريع البنية التحتية","أعمال الحفر وشبكات الصرف الصحي وتصريف مياه الأمطار والتمديدات الأرضية.","مدير مشاريع البنية التحتية، المهندسون، المسّاحون"),
 ("crane","الإنشاءات الهيكلية","تنفيذ الهياكل الخرسانية والحديدية للفلل والمباني بأعلى معايير الجودة.","مدير الإنشاءات، المهندسون المدنيون، مراقبو المواقع"),
 ("paint","التشطيبات المعمارية","تشطيبات داخلية متكاملة وأعمال التجهيز (Fit-out) بمواد فاخرة وحرفية عالية.","مدير التشطيبات والتجهيز، المعماريون، مفتشو الجودة"),
 ("bolt","الكهروميكانيك والتيار المنخفض","أعمال الكهرباء والميكانيك والسباكة (MEP) وأنظمة التيار المنخفض.","مدير MEP، مهندسو الميكانيك والكهرباء والتيار المنخفض"),
 ("plant-2","أعمال تنسيق المواقع","تصميم وتنفيذ المسطحات الخضراء والممرات والمساحات الخارجية.","مدير تنسيق المواقع، مهندسو اللاندسكيب، مشرفو المواقع")]
PROJECTS=[("01","تشطيبات","أعمال التشطيب الكاملة لبرج إتقان العقاري","شركة إتقان العقارية","5,250,000",None),
 ("02","مشاريع سكنية","إنشاء 25 فيلا في حي العليا","شركة الدار العالمية للتطوير العقاري","22,800,000",None),
 ("03","إنشاءات هيكلية","الهيكل الإنشائي لـ 20 فيلا في حي النخيل","مستثمر خاص","12,000,000",None),
 ("04","بنية تحتية","أعمال البنية التحتية في روشن فرونت","نافكو السعودية (NAFCO)","2,000,000",None),
 ("05","بنية تحتية","أعمال البنية التحتية لمنتجع خاص في المزاحمية","مستثمر خاص","4,350,000",None),
 ("06","ترميم","ترميم قصر خاص في حي الخزامى","مالك خاص","3,500,000",None),
 ("07","مشاريع تجارية","مشروع مقهى المربع",None,"2,000,000","شهران"),
 ("08","بنية تحتية","أعمال البنية التحتية لشبكات الصرف الصحي وتصريف مياه الأمطار","شركة العُمير للمقاولات (المشروع الرئيسي: شركة خزام)","2,250,000",None)]

def ver(f): return hashlib.md5(open(ROOT+f,"rb").read()).hexdigest()[:8]
def layout(path,title,desc,body):
    nav="".join(f'<li style="--i:{i}"><a href="{u}"{" aria-current=\"page\"" if u==path else ""}>{icon(NAV_IC[u],22)}<span>{t}</span>{icon("chevron-left",18)}</a></li>' for i,(u,t) in enumerate(NAV))
    full=f"{title} | {NAME}" if path!="/" else f"{NAME} – {TAG}"
    return f'''<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{full}</title>
<meta name="description" content="{html.escape(desc)}">
<meta property="og:title" content="{full}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:image" content="https://{WEB}/assets/img/logo.png">
<meta property="og:locale" content="ar_SA">
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="preload" href="/assets/fonts/IBMPlexSansArabic-400-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/fonts.css?v={ver("/assets/fonts.css")}">
<link rel="preload" href="/assets/fonts/NotoKufiArabic-var-arabic.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css?v={ver("/assets/style.css")}">
<script>(function(d){{var h=d.documentElement;h.classList.add('js');try{{if(sessionStorage.getItem('rg-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)h.classList.add('no-intro');else sessionStorage.setItem('rg-intro','1')}}catch(e){{h.classList.add('no-intro')}}}})(document)</script>
<script src="/assets/site.js?v={ver("/assets/site.js")}" defer></script>
</head>
<body>
<div class="intro" aria-hidden="true"><div class="intro-in">{logo(160,"lg-intro")}<b class="intro-name">{NAME}</b><span class="intro-tag">{TAG}</span><span class="intro-bar"></span></div></div>
<header class="hdr"><div class="wrap hdr-in">
<a class="brand" href="/">{logo(52,"lg-hdr")}<span><b>{NAME}</b><small>{TAG}</small></span></a>
<nav class="nav" id="site-nav" aria-label="القائمة الرئيسية"><div class="nav-head">{logo(44)}<b>{NAME}</b></div><ul>{nav}</ul>
<div class="nav-foot"><a class="btn" href="/contact/">اطلب استشارة</a><div class="nav-quick"><a href="tel:{TEL}" aria-label="اتصل بنا">{icon("phone",20)}<span dir="ltr">{PHONE}</span></a><a href="https://wa.me/{WA}" target="_blank" rel="noopener" aria-label="واتساب">{icon("brand-whatsapp",20)}<span>واتساب</span></a></div></div></nav>
<a class="btn btn-sm hdr-cta" href="/contact/">اطلب استشارة{icon("arrow-left",18)}</a>
<button class="menu-btn" aria-label="فتح القائمة" aria-controls="site-nav" aria-expanded="false"><span></span><span></span><span></span></button>
</div></header>
<div class="nav-overlay"></div>
<main>{body}</main>
<footer class="ftr"><div class="wrap">
<div class="ftr-grid">
<div><a class="brand light" href="/"><img src="/assets/img/logo.png" alt="" width="52" height="52"><span><b>{NAME}</b><small>{TAG}</small></span></a>
<p>دقة في كل تفصيل، وثقة في كل تسليم. نقدّم التميّز في التطوير العقاري والإنشاءات والبنية التحتية والتشطيبات منذ عام 2020.</p>
<p class="cr">الرقم الوطني الموحد (السجل التجاري): <span dir="ltr">{CR}</span></p></div>
<div><h4>روابط سريعة</h4>{"".join(f'<a href="{u}">{t}</a>' for u,t in NAV[1:])}</div>
<div><h4>تواصل معنا</h4><a href="tel:{TEL}" dir="ltr">{PHONE}</a><a href="mailto:{MAIL}">{MAIL}</a><span dir="ltr">{WEB}</span></div>
</div>
<div class="ftr-bottom">© 2026 {NAME} — جميع الحقوق محفوظة | الرقم الوطني الموحد: <span dir="ltr">{CR}</span></div>
</div></footer>
<a class="wa-float" href="https://wa.me/{WA}" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">{icon("brand-whatsapp",30)}</a>
</body>
</html>
'''

def page_header(title,sub):
    return f'<section class="phead"><div class="wrap"><span class="eyebrow light">{NAME}</span><h1>{title}</h1><p>{sub}</p></div></section>'
def cta():
    return f'''<section class="cta"><div class="wrap narrow center"><span class="eyebrow light">رؤيتك. خبرتنا.</span><h2>لنبنِ معاً شيئاً <em>استثنائياً.</em></h2><p>تنفيذ موثوق. إتقان في التفاصيل. قيمة تدوم.</p><div class="btns center"><a class="btn" href="/contact/">تواصل معنا</a><a class="btn btn-white" href="tel:{TEL}">اتصل الآن</a></div></div></section>'''
def svc_cards(teams=False):
    return '<div class="grid g3">'+"".join(f'<article class="card"><div class="ibox">{icon(i)}</div><h3>{t}</h3><p>{d}</p>'+(f'<p class="team">الفريق: {tm}</p>' if teams else '')+'</article>' for i,t,d,tm in SERVICES)+'</div>'
def proj_card(n,cat,title,client,val,dur):
    meta=(f'<div><span>العميل</span><b>{client}</b></div>' if client else '')+f'<div><span>قيمة المشروع</span><b class="val">{val} ريال سعودي</b></div>'+(f'<div><span>مدة الإنجاز</span><b>{dur}</b></div>' if dur else '')
    return f'<article class="card proj"><div class="proj-top"><span class="num">{n}</span><span class="tag">{cat}</span></div><h3>{title}</h3><div class="meta">{meta}</div></article>'
STATS=[("2020","سنة التأسيس"),("8","مشاريع مختارة"),("+54","مليون ريال قيمة مشاريعنا المختارة"),("6","مجالات تخصص")]
def stats(): return '<section class="stats"><div class="wrap grid g4">'+"".join(f'<div><b>{n}</b><span>{l}</span></div>' for n,l in STATS)+'</div></section>'
PILLARS=[("calendar-event","2020","التأسيس — معيار واضح لكل مشروع"),("flag-3","2030","متوافقون مع رؤية المملكة 2030"),("award","الجودة والدقة","نهج منضبط يوجّه كل قرار نتخذه")]
def pillars(): return '<div class="pillars">'+"".join(f'<div class="pillar"><div class="ibox">{icon(i,24)}</div><div><b>{t}</b><span>{d}</span></div></div>' for i,t,d in PILLARS)+'</div>'

home=f'''<section class="hero"><div class="wrap"><div class="hero-txt">
<span class="eyebrow light">{NAME} • تأسست عام 2020</span>
<h1>نبني <em>برؤية</em> وهدف.</h1>
<p class="lead">دقة في كل تفصيل، وثقة في كل تسليم.</p>
<p>{NAME} شركة متخصصة في المقاولات وإدارة المشاريع، نقدّم التميّز في التطوير العقاري والإنشاءات والبنية التحتية والتشطيبات بما يدعم مستهدفات رؤية المملكة 2030.</p>
<div class="btns"><a class="btn" href="/contact/">ناقش مشروعك معنا{icon("arrow-left",18)}</a><a class="btn btn-ghost" href="/projects/">شاهد مشاريعنا</a></div>
</div><div class="hero-logo"><div class="hero-badge">{logo(260,"lg-hero")}</div></div></div></section>
{stats()}
<section class="sec beige"><div class="wrap split"><div><span class="eyebrow">عن {NAME}</span><h2>التميّز <em>هو أساسنا.</em></h2><p class="muted">{ABOUT_TXT}</p><a class="btn" href="/about/">تعرّف علينا أكثر</a></div>{pillars()}</div></section>
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">ماذا نقدّم</span><h2>خبرات متكاملة، ومعيار واحد للجودة.</h2><p class="muted">ست مجالات تخصص تغطي دورة المشروع كاملة، بإدارة موحّدة وفرق متخصصة.</p></div>{svc_cards()}<div class="btns center"><a class="btn btn-outline" href="/services/">تفاصيل الخدمات</a></div></div></section>
<section class="sec beige"><div class="wrap"><span class="eyebrow">أعمال مختارة</span><h2>مشاريع نفخر بإنجازها.</h2><div class="grid g3">{"".join(proj_card(*p) for p in (PROJECTS[1],PROJECTS[2],PROJECTS[0]))}</div><div class="btns center"><a class="btn btn-outline" href="/projects/">كل المشاريع</a></div></div></section>
{cta()}'''

about=page_header("من نحن",f"{TAG} — التميّز هو أساسنا.")+f'''
<section class="sec beige"><div class="wrap split"><div><span class="eyebrow">عن {NAME}</span><h2>بُنيت لتدوم قيمتها.</h2><p class="muted">{ABOUT_TXT}</p></div>{pillars()}</div></section>
<section class="sec"><div class="wrap narrow center"><span class="eyebrow">أساسنا</span><h2 class="xl">التميّز <em>هو أساسنا.</em></h2><p class="muted lg">نهج منضبط في الجودة والدقة والموثوقية يوجّه كل قرار نتخذه.</p><p class="accent">إنشاءات حديثة • جودة تدوم</p></div></section>
<section class="sec beige"><div class="wrap"><div class="split top"><div><span class="eyebrow">الهيكل التنظيمي</span><h2>فرق متناغمة. قرارات فعّالة.</h2><p class="accent">هيكل واضح… تسليم أقوى.</p></div><p class="muted">{ORG_TXT}</p></div>
<div class="org"><div class="org-gm"><b>المدير العام</b><span>القيادة التنفيذية</span></div>
<div class="org-row"><div class="card tint"><h3>الإدارات الإدارية والمساندة</h3><ul><li>الإدارة المالية — مدير مالي، محاسبون ومحللون ماليون</li><li>إدارة الموارد البشرية — مدير موارد بشرية، مساعدون وموظفو شؤون الموظفين</li></ul></div>
<div class="card"><h3>إدارة العمليات والمشاريع</h3><p class="team">مدير المشاريع / مدير مشاريع أول</p><ul class="cols2">{"".join(f"<li>قسم {s[1]}</li>" for s in SERVICES)}</ul></div></div></div></div></section>
<section class="sec"><div class="wrap split top"><div><span class="eyebrow">لماذا {NAME}</span><h2>ما يميّز {NAME}.</h2></div><p class="muted">{WHY_TXT}</p></div></section>
{cta()}'''

services=page_header("خدماتنا","قدراتنا وخدماتنا الأساسية.")+f'''
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">ماذا نقدّم</span><h2>خبرات متكاملة، ومعيار واحد للجودة.</h2><p class="muted">{CAP_TXT}</p></div>{svc_cards(True)}</div></section>
<section class="sec dark"><div class="wrap split top"><div><span class="eyebrow light">أعمالنا في التشطيب</span><h2>مشاريعنا وأعمال التشطيب.</h2></div><div><p>{FIN_TXT}</p><a class="btn" href="/contact/">ناقش مشروعك معنا</a></div></div></section>
{cta()}'''

projects=page_header("مشاريعنا",f"مشاريع مختارة نفّذتها {NAME} بدقة وجودة والتزام.")+f'''
<section class="sec beige"><div class="wrap"><span class="eyebrow">أعمال مختارة</span><h2>مشاريع نفخر بإنجازها.</h2><div class="grid g2">{"".join(proj_card(*p) for p in PROJECTS)}</div></div></section>
{cta()}'''

contact_cards=[("phone","الهاتف",f'<a href="tel:{TEL}" dir="ltr">{PHONE}</a>'),("brand-whatsapp","واتساب",f'<a href="https://wa.me/{WA}" target="_blank" rel="noopener">راسلنا عبر واتساب</a>'),("mail","البريد الإلكتروني",f'<a href="mailto:{MAIL}">{MAIL}</a>'),("world","الموقع الإلكتروني",f'<span dir="ltr">{WEB}</span>')]
contact=page_header("تواصل معنا","نتطلع للعمل معك.")+f'''
<section class="sec"><div class="wrap"><div class="center narrow"><span class="eyebrow">تواصل معنا</span><h2 class="xl">نتطلع للعمل <em>معك.</em></h2><p class="muted lg">لنناقش مشروعك القادم.</p></div>
<div class="grid g4">{"".join(f'<article class="card center"><div class="ibox mx">{icon(i)}</div><h3>{t}</h3><p class="strong">{v}</p></article>' for i,t,v in contact_cards)}</div>
<div class="btns center"><a class="btn btn-wa" href="https://wa.me/{WA}" target="_blank" rel="noopener">{icon("brand-whatsapp",22)} تواصل عبر واتساب الآن</a></div>
<p class="motto">ابنِ بثقة — BUILD WITH CONFIDENCE</p></div></section>'''

notfound=page_header("الصفحة غير موجودة","عذراً، لم نجد الصفحة المطلوبة.")+'<section class="sec"><div class="wrap center"><a class="btn" href="/">العودة للرئيسية</a></div></section>'

pages={"/":("الرئيسية","روف الخليج للمقاولات وإدارة المشاريع — تطوير عقاري، بنية تحتية، إنشاءات هيكلية، تشطيبات معمارية، أعمال كهروميكانيكية وتنسيق مواقع. تأسست عام 2020.",home),
 "/about/":("من نحن","تعرّف على روف الخليج للمقاولات وإدارة المشاريع: نبذتنا، أساسنا، وهيكلنا التنظيمي.",about),
 "/services/":("خدماتنا","خدمات روف الخليج: التطوير العقاري، البنية التحتية، الإنشاءات الهيكلية، التشطيبات المعمارية، الكهروميكانيك وتنسيق المواقع.",services),
 "/projects/":("مشاريعنا","مشاريع مختارة نفّذتها روف الخليج بالعميل وقيمة كل مشروع.",projects),
 "/contact/":("تواصل معنا","تواصل مع روف الخليج: الهاتف وواتساب والبريد الإلكتروني.",contact)}
for p,(t,d,b) in pages.items():
    d_=ROOT+p; os.makedirs(d_,exist_ok=True); open(d_+"index.html","w").write(layout(p,t,d,b))
open(ROOT+"/404.html","w").write(layout("/404","الصفحة غير موجودة","",notfound))
open(ROOT+"/robots.txt","w").write(f"User-agent: *\nAllow: /\nSitemap: https://{WEB}/sitemap.xml\n")
open(ROOT+"/sitemap.xml","w").write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"".join(f"<url><loc>https://{WEB}{p}</loc></url>" for p in pages)+"</urlset>\n")
print("ok")
