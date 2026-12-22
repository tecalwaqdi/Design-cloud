import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
qr = open(os.path.join(HERE, "qr.svg")).read()
qr = re.sub(r'width="\d+" height="\d+"', 'viewBox="0 0 250 250" width="100%" height="100%"', qr, count=1)

# Hejazi roshan (mashrabiya) lattice tile
lattice = """<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><g fill='none' stroke='%23F2B544' stroke-width='1.2'><path d='M28 2 L54 28 L28 54 L2 28 Z'/><circle cx='28' cy='28' r='7'/><path d='M28 0v8M28 48v8M0 28h8M48 28h8'/></g></svg>"""
lattice_url = "url(\"data:image/svg+xml;utf8," + lattice.replace("#", "%23").replace("\n", "") + "\")"

lantern = """<svg viewBox="0 0 60 150" class="lan"><g fill="none" stroke="#F2B544" stroke-width="2" stroke-linejoin="round">
<path d="M30 0v34"/><path d="M22 34h16l4 10H18z"/><path d="M18 44c-6 10-8 30-6 44h36c2-14 0-34-6-44"/>
<path d="M12 88h36l-6 14H18z"/><path d="M30 102v14"/><circle cx="30" cy="121" r="5"/>
<path d="M24 50v32M36 50v32M30 46v40"/></g><ellipse cx="30" cy="68" rx="10" ry="16" fill="#FFB547" opacity=".55" filter="url(#glow)"/></svg>"""

ic = {
    "clock": '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    "pin": '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    "phone": '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
    "family": '<svg viewBox="0 0 24 24"><circle cx="7" cy="5" r="2"/><circle cx="17" cy="5" r="2"/><circle cx="12" cy="11" r="1.6"/><path d="M4 21v-7l1-5h4l1 5v7M14 21v-7l1-5h4l1 5v7M10.5 21v-4l.5-3h2l.5 3v4"/></svg>',
}

items = ["السلتة", "الفحسة", "المحروقات", "الفول", "التميس", "الملوح", "العريكة", "المعصوب", "المطبق"]
chips = "".join(f"<span>{i}</span>" for i in items)

html = f"""<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=El+Messiri:wght@500;700&family=Lalezar&family=Tajawal:wght@500;700;800&display=swap" rel="stylesheet">
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
:root{{--ink:#24140C;--bg:#2E1A10;--bg2:#5A2A14;--gold:#F2B544;--gold2:#FFE3A1;--terra:#C2412A;--cream:#F8EEDC;--soft:#E9D6B6}}
html,body{{width:1080px;height:var(--H);background:var(--ink)}}
body{{--H:1350px;font-family:Tajawal,sans-serif;color:var(--cream)}}
body.story{{--H:1920px}}
.p{{position:relative;width:1080px;height:var(--H);overflow:hidden;
  background:radial-gradient(ellipse 70% 45% at 50% 46%,#7A3A18 0%,#4A2312 45%,#2A170D 80%,#1E110A 100%);
  display:flex;flex-direction:column;align-items:center;padding:58px 64px 52px}}
.p::before{{content:"";position:absolute;inset:0;background-image:{lattice_url};background-size:56px;opacity:.07;
  -webkit-mask:radial-gradient(ellipse 80% 70% at 50% 45%,transparent 30%,#000 75%);mask:radial-gradient(ellipse 80% 70% at 50% 45%,transparent 30%,#000 75%)}}
.grain{{position:absolute;inset:0;opacity:.16;mix-blend-mode:overlay;pointer-events:none}}
.frame{{position:absolute;inset:22px;border:1.5px solid rgba(242,181,68,.45);border-radius:26px;pointer-events:none}}
.frame::after{{content:"";position:absolute;inset:8px;border:1px solid rgba(242,181,68,.18);border-radius:20px}}
.lan{{position:absolute;top:22px;width:56px;height:140px;z-index:1}}
.lan.r{{right:92px}} .lan.l{{left:92px}}
.z{{position:relative;z-index:2}}
/* header */
.open{{display:flex;align-items:center;gap:18px;color:var(--gold);font:700 25px Tajawal;letter-spacing:.5px}}
.open i{{width:70px;height:1.5px;background:linear-gradient(90deg,transparent,var(--gold))}}
.open i:last-child{{transform:scaleX(-1)}}
.open b{{background:var(--gold);color:var(--ink);padding:9px 26px 7px;border-radius:40px;font-weight:800;box-shadow:0 6px 20px rgba(242,181,68,.25)}}
.logo{{font:700 128px/1.05 "Aref Ruqaa",serif;margin-top:6px;padding:0 20px 44px;margin-bottom:-10px;
  background:linear-gradient(180deg,#FFF6E4 30%,#F2C77A 100%);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 4px 0 rgba(0,0,0,.35))}}
.tag{{font:500 26px "El Messiri";color:var(--gold);margin-top:-6px;display:flex;align-items:center;gap:14px}}
.tag::before,.tag::after{{content:"";width:8px;height:8px;background:var(--gold);transform:rotate(45deg)}}
.name{{font:700 50px/1.2 "El Messiri";margin-top:16px;text-align:center}}
.name em{{font-style:normal;color:var(--gold)}}
/* arch hero */
.arch{{position:relative;width:600px;height:426px;margin-top:20px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:46px}}
.arch svg.a{{position:absolute;inset:0;width:100%;height:100%}}
.arch .k{{font:400 92px/1 Lalezar;color:var(--cream);position:relative}}
.arch .big{{font:400 250px/.82 Lalezar;position:relative;direction:ltr;
  background:linear-gradient(180deg,#FFF1C4 0%,#FFD06A 38%,#E8962A 70%,#B8651A 100%);-webkit-background-clip:text;color:transparent;
  filter:drop-shadow(0 10px 18px rgba(0,0,0,.45))}}
.arch .big small{{font-size:150px}}
.arch .on{{font:700 38px Tajawal;position:relative;margin-top:10px;color:var(--cream)}}
.stamp{{position:absolute;left:-38px;top:96px;width:150px;height:150px;border-radius:50%;background:var(--terra);
  display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-12deg);
  box-shadow:0 12px 30px rgba(0,0,0,.45),inset 0 0 0 5px var(--terra),inset 0 0 0 7px rgba(255,235,200,.7);text-align:center}}
.stamp svg{{width:46px;height:46px;fill:none;stroke:#FFF1DC;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}}
.stamp b{{font:800 22px/1.15 Tajawal;color:#FFF1DC;margin-top:4px}}
/* date */
.date{{position:relative;z-index:3;margin-top:-20px;width:100%;display:flex;align-items:stretch;border-radius:22px;overflow:hidden;
  background:linear-gradient(90deg,#8E2C1B,#C2412A 50%,#8E2C1B);box-shadow:0 14px 34px rgba(0,0,0,.35)}}
.date .d{{flex:1;display:flex;align-items:center;justify-content:center;gap:16px;padding:16px 10px}}
.date .d span{{font:700 24px Tajawal;color:#FFDDB8}}
.date .d b{{font:400 62px/1 Lalezar;color:#fff}}
.date .d em{{font:800 25px/1.15 Tajawal;font-style:normal;color:#fff;text-align:right}}
.date .mid{{width:150px;background:var(--gold);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 21px/1.25 Tajawal;text-align:center}}
.date .mid b{{font:400 30px/1 Lalezar}}
.chips{{margin-top:22px;margin-bottom:20px;display:flex;flex-wrap:wrap;justify-content:center;gap:10px 10px;max-width:900px}}
.chips span{{font:700 22px Tajawal;color:var(--soft);padding:6px 16px 4px;border:1px solid rgba(242,181,68,.35);border-radius:30px;background:rgba(0,0,0,.18)}}
/* footer */
.foot{{margin-top:auto;width:100%;display:flex;align-items:center;gap:26px;padding-top:24px;border-top:1px solid rgba(242,181,68,.3)}}
.info{{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:16px 26px}}
.row{{display:flex;align-items:center;gap:12px}}
.row .ic{{width:46px;height:46px;flex:none;border-radius:50%;border:1.5px solid var(--gold);display:grid;place-items:center}}
.row .ic svg{{width:24px;height:24px;fill:none;stroke:var(--gold);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}}
.row p{{font:700 22px/1.3 Tajawal;color:var(--cream)}}
.row p small{{display:block;font:500 18px Tajawal;color:var(--soft)}}
.row.tel p{{font:800 34px/1 Tajawal;direction:ltr;letter-spacing:1px;color:var(--gold2)}}
.qr{{width:150px;flex:none;text-align:center}}
.qr .box{{background:var(--cream);border-radius:16px;padding:12px;width:150px;height:150px;box-shadow:0 0 0 4px rgba(242,181,68,.6)}}
.qr p{{font:700 16px Tajawal;color:var(--soft);margin-top:10px;line-height:1.3}}
.wel{{font:500 22px "El Messiri";color:var(--gold);margin-top:18px;text-align:center}}
/* story overrides */
.story .p{{padding:150px 70px 210px}}
.story .lan{{top:96px}}
.story .logo{{font-size:150px}} .story .name{{font-size:58px;margin-top:26px}}
.story .arch{{width:720px;height:560px;margin-top:44px}}
.story .arch .big{{font-size:300px}} .story .arch .big small{{font-size:180px}} .story .arch .k{{font-size:110px}} .story .arch .on{{font-size:44px}}
.story .stamp{{width:170px;height:170px;top:120px;left:-40px}}
.story .date{{margin-top:-20px}} .story .chips{{margin-top:40px}} .story .chips span{{font-size:25px}}
.story .info{{grid-template-columns:1fr}} .story .wel{{font-size:26px;margin-top:26px}} .story .foot{{gap:34px}} .story .qr,.story .qr .box{{width:190px}} .story .qr .box{{height:190px}}
</style></head><body class="__CLS__"><div class="p">
<svg width="0" height="0" style="position:absolute"><defs><filter id="glow"><feGaussianBlur stdDeviation="5"/></filter>
<linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A1"/><stop offset="1" stop-color="#C98322"/></linearGradient>
<linearGradient id="af" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B3017" stop-opacity=".95"/><stop offset="1" stop-color="#3A1C0E" stop-opacity=".95"/></linearGradient>
<pattern id="lat" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M20 1 L39 20 L20 39 L1 20Z" fill="none" stroke="#F2B544" stroke-opacity=".12" stroke-width="1"/><circle cx="20" cy="20" r="4" fill="none" stroke="#F2B544" stroke-opacity=".12"/></pattern></defs></svg>
<svg class="grain" width="100%" height="100%"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .6 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>
<div class="frame"></div>
{lantern.replace('class="lan"', 'class="lan r"')}{lantern.replace('class="lan"', 'class="lan l"')}
<div class="open z"><i></i><b>الافتتاح الرسمي</b><i></i></div>
<div class="logo z">شعبيات</div>
<div class="tag z">أكل شعبي بطعم الأصالة</div>
<div class="name z">مطعم وشعبيات <em>العم منصور</em></div>
<div class="arch z">
<svg class="a" viewBox="0 0 600 440" preserveAspectRatio="none"><path d="M20 440 V200 Q20 60 300 14 Q580 60 580 200 V440" fill="url(#af)"/>
<path d="M20 440 V200 Q20 60 300 14 Q580 60 580 200 V440" fill="url(#lat)"/>
<path d="M20 440 V200 Q20 60 300 14 Q580 60 580 200 V440" fill="none" stroke="url(#gg)" stroke-width="4"/>
<path d="M38 440 V204 Q38 78 300 34 Q562 78 562 204 V440" fill="none" stroke="#F2B544" stroke-opacity=".45" stroke-width="1.5"/>
<circle cx="300" cy="14" r="9" fill="#F2B544"/></svg>
<div class="stamp">{ic['family']}<b>قسم خاص<br>للعوائل</b></div>
<div class="k">خصم</div><div class="big">30<small>%</small></div><div class="on">على جميع الطلبات</div>
</div>
<div class="date z">
<div class="d"><span>من</span><b>23</b><em>الأربعاء<br>بعد المغرب</em></div>
<div class="mid"><b>ديسمبر</b>2026</div>
<div class="d"><span>إلى</span><b>26</b><em>السبت</em></div>
</div>
<div class="chips z">{chips}</div>
<div class="foot z">
<div class="info">
<div class="row"><div class="ic">{ic['clock']}</div><p>6 صباحاً – 12 ظهراً<small>و 6 مساءً – منتصف الليل</small></p></div>
<div class="row"><div class="ic">{ic['pin']}</div><p>جدة<small>حي الحمدانية</small></p></div>
<div class="row tel" style="grid-column:1/-1"><div class="ic">{ic['phone']}</div><p>050 035 5400</p><p style="font:500 19px Tajawal;direction:rtl;letter-spacing:0;color:var(--soft)">اتصال وواتساب</p></div>
</div>
<div class="qr"><div class="box">{qr}</div><p>امسح للتواصل<br>عبر واتساب</p></div>
</div>
<div class="wel z">حضوركم يسعدنا وتجربتكم تشرفنا</div>
</div></body></html>"""
for cls in ["post", "story"]:
    open(os.path.join(HERE, f"{cls}.html"), "w").write(html.replace("__CLS__", cls))
