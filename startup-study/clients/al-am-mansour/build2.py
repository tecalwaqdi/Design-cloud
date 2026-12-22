import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
qr = open(os.path.join(HERE, "qr.svg")).read().replace("#2a1810", "#141414")
qr = re.sub(r'width="\d+" height="\d+"', 'viewBox="0 0 250 250" width="100%" height="100%"', qr, count=1)

# flat illustration: tamees bread behind a stone pot of bubbling saltah, with steam
pot = """<svg class="pot" viewBox="0 0 460 440">
<g transform="translate(250 250)">
 <circle r="150" fill="#F0A93A"/><circle r="150" fill="none" stroke="#C97B1E" stroke-width="6" stroke-dasharray="2 18" opacity=".7"/>
 <g fill="#B8661A" opacity=".85"><ellipse cx="-60" cy="-70" rx="16" ry="11"/><ellipse cx="40" cy="-95" rx="12" ry="8"/><ellipse cx="85" cy="-30" rx="18" ry="12"/>
 <ellipse cx="-95" cy="10" rx="11" ry="8"/><ellipse cx="60" cy="70" rx="14" ry="9"/><ellipse cx="-30" cy="95" rx="17" ry="10"/><ellipse cx="0" cy="-20" rx="10" ry="7"/></g>
</g>
<g transform="translate(190 290)">
 <ellipse cx="0" cy="118" rx="150" ry="22" fill="#000" opacity=".28"/>
 <path d="M-150 0 C-150 95 -95 130 0 130 C95 130 150 95 150 0 Z" fill="#1A1A1A"/>
 <path d="M-150 0 C-150 95 -95 130 0 130" fill="none" stroke="#3A3A3A" stroke-width="6"/>
 <rect x="-185" y="-6" width="46" height="22" rx="11" fill="#1A1A1A"/><rect x="139" y="-6" width="46" height="22" rx="11" fill="#1A1A1A"/>
 <ellipse cx="0" cy="0" rx="152" ry="40" fill="#2A2A2A"/>
 <ellipse cx="0" cy="2" rx="132" ry="30" fill="#7A3B12"/>
 <g fill="#B7C25A"><ellipse cx="-40" cy="-4" rx="60" ry="18"/><ellipse cx="38" cy="4" rx="64" ry="17"/><ellipse cx="0" cy="-10" rx="42" ry="12" fill="#D6DD86"/></g>
 <g fill="#F3F0C8"><circle cx="-70" cy="0" r="6"/><circle cx="62" cy="-4" r="5"/><circle cx="10" cy="10" r="4"/><circle cx="-18" cy="-14" r="3.5"/></g>
</g>
<g fill="none" stroke="#FFF3DF" stroke-width="9" stroke-linecap="round" opacity=".95">
 <path d="M130 225 c-22 -30 22 -50 0 -82 c-18 -26 18 -44 4 -70"/>
 <path d="M195 215 c-24 -34 24 -56 0 -92 c-20 -30 20 -50 4 -80"/>
 <path d="M258 225 c-22 -30 22 -50 0 -82"/>
</g></svg>"""

ic = {
    "pin": '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    "phone": '<svg viewBox="0 0 24 24"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>',
}
items = " • ".join(["سلتة", "فحسة", "معصوب", "مطبق", "عريكة", "ملوح", "فول", "تميس"])

html = f"""<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap" rel="stylesheet">
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
:root{{--red:#E0321F;--red2:#B8220F;--cream:#FFF3DF;--ink:#141414;--yel:#FFC531}}
body{{width:1080px;font-family:Cairo,sans-serif;background:var(--red)}}
.p{{width:1080px;height:1350px;position:relative;overflow:hidden;display:flex;flex-direction:column;background:var(--red)}}
.story .p{{height:1920px}}
.top{{position:relative;flex:1;padding:62px 70px 0;color:var(--cream)}}
.top::before{{content:"";position:absolute;inset:0;background:radial-gradient(circle at 18% 30%,rgba(255,255,255,.10),transparent 45%);pointer-events:none}}
.hd{{display:flex;justify-content:space-between;align-items:flex-start;position:relative}}
.brand b{{display:block;font:900 70px/1 Cairo;letter-spacing:-1px}}
.brand span{{display:block;font:700 25px/1.4 Cairo;opacity:.92;margin-top:6px}}
.pill{{background:var(--yel);color:var(--ink);font:900 27px/1 Cairo;padding:16px 28px 18px;border-radius:60px;box-shadow:0 8px 0 var(--red2)}}
.hero{{position:relative;margin-top:34px;display:grid;grid-template-columns:1fr auto}}
.k{{grid-column:1;font:900 200px/.9 Cairo;text-align:right}}
.pot{{grid-column:2;grid-row:1/3;width:430px;height:410px;margin-top:-30px;margin-left:-40px;filter:drop-shadow(0 18px 0 rgba(0,0,0,.12))}}
.big{{grid-column:1/-1;grid-row:2;align-self:end;direction:ltr;text-align:right;font:900 440px/.74 Cairo;letter-spacing:-18px;margin-top:20px;position:relative;z-index:2}}
.big small{{font-size:270px;letter-spacing:0;margin-left:6px}}
.strip{{display:inline-block;margin-top:44px;background:var(--ink);color:var(--yel);font:900 48px/1 Cairo;padding:18px 34px 22px;transform:rotate(-3deg);box-shadow:10px 10px 0 var(--yel)}}
.items{{margin-top:34px;font:800 26px/1.4 Cairo;color:var(--cream);opacity:.95}}
.bot{{position:relative;background:var(--cream);color:var(--ink);padding:58px 70px 54px;display:flex;gap:36px;align-items:center;
  clip-path:polygon(0 34px,100% 0,100% 100%,0 100%);margin-top:-34px}}
.info{{flex:1}}
.date{{display:flex;align-items:baseline;gap:18px;flex-wrap:wrap}}
.date b{{font:900 96px/1 Cairo;letter-spacing:-2px}}
.date span{{font:900 50px/1 Cairo}}
.sub{{font:700 27px/1.4 Cairo;color:#3A3A3A;margin-top:8px}}
.rows{{display:flex;gap:30px;margin-top:22px;flex-wrap:wrap;align-items:center}}
.r{{display:flex;align-items:center;gap:10px;font:800 27px/1 Cairo}}
.r svg{{width:30px;height:30px;fill:none;stroke:var(--red);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
.r.tel{{font:900 38px/1 Cairo;color:var(--red);direction:ltr}}
.meta{{margin-top:16px;font:700 22px/1.4 Cairo;color:#555}}
.tags{{display:flex;flex-direction:column;align-items:center;gap:16px}}
.fam{{font:800 22px/1 Cairo;color:var(--cream);border:2px solid var(--cream);padding:9px 18px 11px;border-radius:40px}}
.meta i{{font-style:normal;background:var(--ink);color:var(--cream);padding:3px 12px 5px;border-radius:8px;margin-inline-start:8px}}
.qr{{width:178px;text-align:center;flex:none}}
.qr .box{{width:178px;height:178px;background:#fff;border-radius:18px;padding:14px;border:4px solid var(--ink)}}
.qr p{{font:800 18px/1.3 Cairo;margin-top:10px}}
/* story */
.story .top{{padding:170px 70px 0}}
.story .hero{{margin-top:60px}} .story .k{{font-size:220px}} .story .pot{{width:420px;height:400px;margin-left:-70px}}
.story .big{{font-size:450px;margin-top:70px}} .story .big small{{font-size:280px}}
.story .strip{{margin-top:60px;font-size:54px}} .story .items{{margin-top:46px;font-size:30px}}
.story .bot{{padding:80px 70px 230px}}

</style></head><body class="__CLS__"><div class="p">
<div class="top">
 <div class="hd"><div class="brand"><b>شعبيات</b><span>مطعم وشعبيات العم منصور</span></div><div class="tags"><div class="pill">الافتتاح الرسمي</div><div class="fam">قسم خاص للعوائل</div></div></div>
 <div class="hero"><div class="k">خصم</div>{pot}<div class="big">30<small>%</small></div></div>
 <div class="strip">على جميع الطلبات</div>
 <div class="items">{items}</div>
</div>
<div class="bot">
 <div class="info">
  <div class="date"><b>23–26</b><span>ديسمبر</span></div>
  <div class="sub">من الأربعاء بعد المغرب وحتى السبت</div>
  <div class="rows"><div class="r">{ic['pin']}جدة · حي الحمدانية</div><div class="r tel">{ic['phone']}050 035 5400</div></div>
  <div class="meta">الدوام: 6 صباحاً – 12 ظهراً · 6 مساءً – 12 ليلاً</div>
 </div>
 <div class="qr"><div class="box">{qr}</div><p>امسح وتواصل<br>عبر واتساب</p></div>
</div>
</div></body></html>"""
for cls in ["post", "story"]:
    open(os.path.join(HERE, f"{cls}2.html"), "w").write(html.replace("__CLS__", cls))
