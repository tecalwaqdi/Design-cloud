import json, sys
NAVY="#13293D"; NAVY2="#0C1D2C"; CY="#1CA3D9"; CYD="#1287B8"; BEIGE="#F5F3EF"; TINT="#E3F3FA"; LINE="#E3E8EE"; MUTED="#5B6B7F"; TXT="#13293D"
GRAD="linear-gradient(135deg,#0C1D2C 0%,#13293D 60%,#1A3A55 100%)"
OUT=sys.argv[1] if len(sys.argv)>1 else "/tmp/claude-0/wpcom3"
def j(o): return json.dumps(o,ensure_ascii=False,separators=(',',':'))

def p(text,color=None,size=None,align=None,weight=None,mt=None,mb=None,lh=None):
    a={};st={};css=[];c=[]
    if align: a["align"]=align; c.append(f"has-text-align-{align}")
    if color: st["color"]={"text":color}; c.append("has-text-color"); css.append(f"color:{color}")
    sp={}
    if mt: sp["top"]=mt; css.append(f"margin-top:{mt}")
    if mb: sp["bottom"]=mb; css.append(f"margin-bottom:{mb}")
    if sp: st["spacing"]={"margin":sp}
    ty={}
    if size: ty["fontSize"]=size; css.append(f"font-size:{size}")
    if weight: ty["fontWeight"]=weight; css.append(f"font-weight:{weight}")
    if lh: ty["lineHeight"]=lh; css.append(f"line-height:{lh}")
    if ty: st["typography"]=ty
    if st: a["style"]=st
    ca=f' class="{" ".join(c)}"' if c else ''; sa=f' style="{";".join(css)}"' if css else ''
    head=f'<!-- wp:paragraph {j(a)} -->' if a else '<!-- wp:paragraph -->'
    return f'{head}\n<p{ca}{sa}>{text}</p>\n<!-- /wp:paragraph -->'

def h(text,level=2,color=NAVY,size=None,align=None,mt=None,mb=None):
    a={"level":level} if level!=2 else {}
    st={"color":{"text":color}}; css=[f"color:{color}"]; c=["wp-block-heading"]
    if align: a["textAlign"]=align; c.append(f"has-text-align-{align}")
    c.append("has-text-color")
    sp={}
    if mt: sp["top"]=mt; css.append(f"margin-top:{mt}")
    if mb: sp["bottom"]=mb; css.append(f"margin-bottom:{mb}")
    if sp: st["spacing"]={"margin":sp}
    ty={"fontWeight":"700","lineHeight":"1.4"}
    if size: ty["fontSize"]=size; css.append(f"font-size:{size}")
    css+=["font-weight:700","line-height:1.4"]
    st["typography"]=ty; a["style"]=st
    return f'<!-- wp:heading {j(a)} -->\n<h{level} class="{" ".join(c)}" style="{";".join(css)}">{text}</h{level}>\n<!-- /wp:heading -->'

def eyebrow(text,align=None,light=False):
    col="#7FD3F3" if light else CY
    g={"style":{"spacing":{"blockGap":"0.5rem"}},"layout":{"type":"flex","orientation":"vertical","justifyContent":"center" if align=="center" else "right"}}
    bar=f'<!-- wp:separator {j({"style":{"color":{"background":col},"spacing":{"margin":{"top":"0","bottom":"0"}}},"className":"is-style-wide"})} -->\n<hr class="wp-block-separator has-text-color has-alpha-channel-opacity has-background is-style-wide" style="margin-top:0;margin-bottom:0;background-color:{col};color:{col};width:48px;height:3px;border:none"/>\n<!-- /wp:separator -->'
    return p(text,col,"0.85rem",align,"700",mb="0.25rem")

def btn(text,href,bg=CY,fg="#FFFFFF",outline=False):
    if outline:
        a={"style":{"color":{"text":fg},"border":{"width":"2px","color":fg,"radius":"8px"},"typography":{"fontWeight":"700"}},"className":"is-style-outline"}
        return f'<!-- wp:button {j(a)} -->\n<div class="wp-block-button is-style-outline" style="font-weight:700"><a class="wp-block-button__link has-text-color has-border-color wp-element-button" href="{href}" style="border-color:{fg};border-width:2px;border-radius:8px;color:{fg}">{text}</a></div>\n<!-- /wp:button -->'
    a={"style":{"color":{"background":bg,"text":fg},"border":{"radius":"8px"},"typography":{"fontWeight":"700"}}}
    return f'<!-- wp:button {j(a)} -->\n<div class="wp-block-button" style="font-weight:700"><a class="wp-block-button__link has-text-color has-background wp-element-button" href="{href}" style="border-radius:8px;color:{fg};background-color:{bg}">{text}</a></div>\n<!-- /wp:button -->'

def btns(*bs,justify=None,mt=None):
    a={}
    if justify: a["layout"]={"type":"flex","justifyContent":justify}
    sty=""
    if mt: a["style"]={"spacing":{"margin":{"top":mt}}}; sty=f' style="margin-top:{mt}"'
    head=f'<!-- wp:buttons {j(a)} -->' if a else '<!-- wp:buttons -->'
    return f'{head}\n<div class="wp-block-buttons"{sty}>{"".join(bs)}</div>\n<!-- /wp:buttons -->'

def section(inner,bg=None,grad=None,pt="5rem",pb="5rem"):
    st={"spacing":{"padding":{"top":pt,"bottom":pb,"left":"1.5rem","right":"1.5rem"},"margin":{"top":"0","bottom":"0"}}}
    css=["margin-top:0","margin-bottom:0",f"padding-top:{pt}","padding-right:1.5rem",f"padding-bottom:{pb}","padding-left:1.5rem"]
    c=["wp-block-group","alignfull"]
    if bg: st["color"]={"background":bg}; css.append(f"background-color:{bg}"); c.append("has-background")
    if grad: st["color"]={"gradient":grad}; css.append(f"background:{grad}"); c.append("has-background")
    a={"align":"full","style":st,"layout":{"type":"constrained","contentSize":"1200px"}}
    return f'<!-- wp:group {j(a)} -->\n<div class="{" ".join(c)}" style="{";".join(css)}">{inner}</div>\n<!-- /wp:group -->'

def narrow(inner,width="720px"):
    return f'<!-- wp:group {j({"layout":{"type":"constrained","contentSize":width}})} -->\n<div class="wp-block-group">{inner}</div>\n<!-- /wp:group -->'

def card(inner,bg="#FFFFFF",border=LINE,pad="2rem",top=None):
    st={"border":{"radius":"16px"},"spacing":{"padding":{"top":pad,"bottom":pad,"left":"1.75rem","right":"1.75rem"}},"color":{"background":bg},"dimensions":{"minHeight":"100%"}}
    css=["border-radius:16px","min-height:100%"]
    cls="wp-block-group has-background"
    if border: st["border"].update({"width":"1px","color":border}); css+=[f"border-color:{border}","border-width:1px"]; cls+=" has-border-color"
    if top: st["border"]["top"]={"color":top,"width":"4px"}; css+=[f"border-top-color:{top}","border-top-width:4px"]
    css+=[f"background-color:{bg}",f"padding-top:{pad}","padding-right:1.75rem",f"padding-bottom:{pad}","padding-left:1.75rem"]
    return f'<!-- wp:group {j({"style":st,"layout":{"type":"default"}})} -->\n<div class="{cls}" style="{";".join(css)}">{inner}</div>\n<!-- /wp:group -->'

def cols(items,gap="1.5rem",mt="2.5rem",valign=None,widths=None,stack=True):
    a={"align":"wide","style":{"spacing":{"blockGap":{"left":gap},"margin":{"top":mt}}}}
    if valign: a["verticalAlignment"]=valign
    if not stack: a["isStackedOnMobile"]=False
    c="wp-block-columns alignwide"+(f" are-vertically-aligned-{valign}" if valign else "")+("" if stack else " is-not-stacked-on-mobile")
    out=[]
    for i,it in enumerate(items):
        ca={}; cs=""; cc="wp-block-column"
        if valign: ca["verticalAlignment"]=valign; cc+=f" is-vertically-aligned-{valign}"
        if widths and widths[i]: ca["width"]=widths[i]; cs=f' style="flex-basis:{widths[i]}"'
        head=f'<!-- wp:column {j(ca)} -->' if ca else '<!-- wp:column -->'
        out.append(f'{head}\n<div class="{cc}"{cs}>{it}</div>\n<!-- /wp:column -->')
    return f'<!-- wp:columns {j(a)} -->\n<div class="{c}" style="margin-top:{mt}">{"".join(out)}</div>\n<!-- /wp:columns -->'

def icon(name,center=False,size=56,img=28,bg=TINT,color="1287b8"):
    url=f"https://api.iconify.design/tabler/{name}.svg?color=%23{color}"
    im=f'<!-- wp:image {j({"width":f"{img}px","height":f"{img}px","sizeSlug":"full","linkDestination":"none","style":{"spacing":{"margin":{"top":"0","bottom":"0"}}}})} -->\n<figure class="wp-block-image size-full is-resized" style="margin-top:0;margin-bottom:0"><img src="{url}" alt="" style="width:{img}px;height:{img}px"/></figure>\n<!-- /wp:image -->'
    box={"style":{"dimensions":{"minHeight":f"{size}px"},"layout":{"selfStretch":"fixed","flexSize":f"{size}px"},"border":{"radius":"14px"},"color":{"background":bg}},"layout":{"type":"flex","justifyContent":"center","verticalAlignment":"center"}}
    boxh=f'<!-- wp:group {j(box)} -->\n<div class="wp-block-group has-background" style="border-radius:14px;background-color:{bg};min-height:{size}px">{im}</div>\n<!-- /wp:group -->'
    row={"style":{"spacing":{"margin":{"bottom":"1rem"}}},"layout":{"type":"flex","justifyContent":"center" if center else "left"}}
    return f'<!-- wp:group {j(row)} -->\n<div class="wp-block-group" style="margin-bottom:1rem">{boxh}</div>\n<!-- /wp:group -->'

def ulist(items,color=TXT):
    li="".join(f'<!-- wp:list-item -->\n<li>{t}</li>\n<!-- /wp:list-item -->' for t in items)
    return f'<!-- wp:list {j({"style":{"typography":{"lineHeight":"2"},"color":{"text":color}}})} -->\n<ul style="color:{color};line-height:2" class="wp-block-list has-text-color">{li}</ul>\n<!-- /wp:list -->'

PHONE="+966 57 033 0003"; TEL="+966570330003"; WA="966570330003"; MAIL="info@roof-gulf.co"; WEB="www.roof-gulf.co"

ABOUT_TXT="تأسست Roof Gulf عام 2020، وهي شركة رائدة في المقاولات وإدارة المشاريع، متخصصة في تقديم التميّز في التطوير العقاري والإنشاءات. نفّذنا بنجاح العديد من المشاريع المتميزة، من بينها مبادرات رئيسية تدعم بشكل مباشر مستهدفات رؤية المملكة 2030. وبالتزامنا بالجودة والدقة والموثوقية، نحقق باستمرار نتائج استثنائية تلبي الاحتياجات المتجددة لعملائنا وشركائنا."
CAP_TXT="ننطلق في Roof Gulf من التزام راسخ بالتميّز والابتكار وتقديم قيمة مستدامة في كل مشروع ننفّذه. ومن خلال تركيزنا على الجودة والدقة ورضا العملاء، نحوّل الرؤى إلى واقع عبر تنفيذ احترافي ومعايير رائدة في القطاع. ويجمع فريقنا بين الخبرة الفنية والنهج المستقبلي لتقديم حلول مستدامة وفعّالة وعالية الجودة تتجاوز التوقعات وتسهم في بناء مجتمعات حديثة."
ORG_TXT="لضمان التميّز التشغيلي وكفاءة تسليم المشاريع، تعتمد Roof Gulf هيكلاً تنظيمياً محكماً يدعم التعاون والمساءلة وسرعة اتخاذ القرار في جميع الإدارات والأقسام. صُمّم هيكلنا لرفع الأداء وتحسين استخدام الموارد والحفاظ على أعلى معايير الجودة والاحترافية في كل مرحلة. وبقيادة إدارة ذات خبرة وفرق متخصصة، نعمل وفق تسلسل واضح يضمن التنسيق الفعّال والنمو المستدام والتنفيذ الناجح للمشاريع في مختلف القطاعات."
FIN_TXT="تعكس أعمال التشطيب لدينا التزاماً بالدقة والجمال والحرفية الاستثنائية. نتخصص في تقديم حلول تشطيب معمارية راقية تجمع بين الوظيفة ومعايير التصميم الحديثة، مع تنفيذ كل تفصيل بدقة وجودة. ومن أعمال التجهيز الداخلي إلى حزم التشطيب المتكاملة، ننفّذ مشاريعنا بمواد فاخرة وأيدٍ عاملة ماهرة ومنهجية دقيقة تحوّل المساحات إلى بيئات راقية وملهمة تلبي رؤية عملائنا وتطلعاتهم."
WHY_TXT="تتميّز Roof Gulf بالتزامها بالجودة والاحترافية وتقديم التميّز في كل مرحلة من مراحل المشروع. وبفريق عالي الخبرة ونهج مبتكر واهتمام دقيق بالتفاصيل، نضمن تنفيذ كل مشروع بكفاءة وفي موعده ووفق أعلى معايير القطاع. فلسفتنا المتمحورة حول العميل، مع خبرتنا الفنية وإدارتنا الموثوقة للمشاريع، تمكّننا من بناء شراكات طويلة الأمد قائمة على الثقة والشفافية والنتائج المتميزة. في Roof Gulf لا ننفّذ المشاريع فحسب، بل نصنع قيمة دائمة ومساحات تعكس الجودة والوظيفة والرؤية الحديثة."

SERVICES=[("building-community","التطوير العقاري","تطوير المشاريع العقارية السكنية والتجارية من الدراسة والتخطيط حتى التسليم."),
 ("road","مشاريع البنية التحتية","أعمال الحفر وشبكات الصرف الصحي وتصريف مياه الأمطار والتمديدات الأرضية."),
 ("crane","الإنشاءات الهيكلية","تنفيذ الهياكل الخرسانية والحديدية للفلل والمباني بأعلى معايير الجودة."),
 ("paint","التشطيبات المعمارية","تشطيبات داخلية متكاملة وأعمال التجهيز (Fit-out) بمواد فاخرة وحرفية عالية."),
 ("bolt","الأعمال الكهروميكانيكية وأنظمة التيار المنخفض","أعمال الكهرباء والميكانيك والسباكة (MEP) وأنظمة التيار المنخفض."),
 ("plant-2","أعمال تنسيق المواقع","تصميم وتنفيذ المسطحات الخضراء والممرات والمساحات الخارجية.")]
TEAMS={"التطوير العقاري":"مدير التطوير، محللو السوق، منسقو التطوير","مشاريع البنية التحتية":"مدير مشاريع البنية التحتية، المهندسون، المسّاحون",
 "الإنشاءات الهيكلية":"مدير الإنشاءات، المهندسون المدنيون، مراقبو المواقع","التشطيبات المعمارية":"مدير التشطيبات والتجهيز، المعماريون، مفتشو الجودة",
 "الأعمال الكهروميكانيكية وأنظمة التيار المنخفض":"مدير MEP، مهندسو الميكانيك والكهرباء والتيار المنخفض","أعمال تنسيق المواقع":"مدير تنسيق المواقع، مهندسو اللاندسكيب، مشرفو المواقع"}

PROJECTS=[("01","تشطيبات","أعمال التشطيب الكاملة لبرج إتقان العقاري","شركة إتقان العقارية","5,250,000",None),
 ("02","مشاريع سكنية","إنشاء 25 فيلا في حي العليا","شركة الدار العالمية للتطوير العقاري","22,800,000",None),
 ("03","إنشاءات هيكلية","إنشاء الهيكل الإنشائي لـ 20 فيلا في حي النخيل","مستثمر خاص","12,000,000",None),
 ("04","بنية تحتية","أعمال البنية التحتية في روشن فرونت","نافكو السعودية (NAFCO)","2,000,000",None),
 ("05","بنية تحتية","أعمال البنية التحتية لمنتجع خاص في المزاحمية","مستثمر خاص","4,350,000",None),
 ("06","ترميم","ترميم قصر خاص في حي الخزامى","مالك خاص","3,500,000",None),
 ("07","مشاريع تجارية","مشروع مقهى المربع",None,"2,000,000","شهران"),
 ("08","بنية تحتية","أعمال البنية التحتية لشبكات الصرف الصحي وتصريف مياه الأمطار","شركة العُمير للمقاولات (المشروع الرئيسي: شركة خزام)","2,250,000",None)]

def hero():
    inner=narrow(p("تأسست عام 2020","#7FD3F3","0.9rem",weight="700")+
        h('نبني <span style="color:#1CA3D9" class="has-inline-color">برؤية</span> وهدف.',1,"#FFFFFF","clamp(2.4rem,5vw,3.8rem)")+
        p("دقة في كل تفصيل، وثقة في كل تسليم.","#D6E2EC","1.35rem",lh="1.8")+
        p("Roof Gulf شركة متخصصة في المقاولات وإدارة المشاريع، نقدّم التميّز في التطوير العقاري والإنشاءات والبنية التحتية والتشطيبات بما يدعم مستهدفات رؤية المملكة 2030.","#AFC1D1",lh="1.9")+
        btns(btn("ناقش مشروعك معنا","/contact/"),btn("شاهد مشاريعنا","/projects/",fg="#FFFFFF",outline=True),mt="1.5rem"),"720px")
    return section(inner,grad=GRAD,pt="7rem",pb="7rem")
def stats():
    S=[("2020","سنة التأسيس"),("8","مشاريع مختارة"),("+54","مليون ريال قيمة مشاريعنا المختارة"),("6","مجالات تخصص")]
    return section(cols([p(n,CY,"2.6rem","center","800",mb="0")+p(l,"#C9D6E2",align="center",mt="0.25rem") for n,l in S],mt="0",stack=False),bg=NAVY,pt="3rem",pb="3rem")
def foundation(short=False):
    left=(eyebrow("من نحن")+h("بُنيت لتدوم قيمتها.",size="2.4rem")+p(ABOUT_TXT,MUTED,lh="1.9")+(btns(btn("تعرّف علينا أكثر","/about/")) if short else ""))
    C=[("calendar-event","2020","التأسيس — معيار واضح لكل مشروع"),("flag-3","2030","متوافقون مع رؤية المملكة 2030"),("award","الجودة والدقة","نهج منضبط يوجّه كل قرار نتخذه")]
    right="".join(f'<!-- wp:group {j({"style":{"spacing":{"margin":{"bottom":"1rem"}}},"layout":{"type":"default"}})} -->\n<div class="wp-block-group" style="margin-bottom:1rem">'+card(cols([icon(ic,size=52,img=26),h(t,3,size="1.4rem",mb="0")+p(d,MUTED,"0.95rem",mt="0.25rem")],gap="1rem",mt="0",valign="center",widths=["72px",None],stack=False),pad="1.25rem")+'</div>\n<!-- /wp:group -->' for ic,t,d in C)
    return section(cols([left,right],gap="4rem",mt="0",valign="center",widths=["55%","45%"]),bg=BEIGE)
def excellence():
    return section(narrow(eyebrow("أساسنا","center")+h('التميّز <span style="color:#1CA3D9" class="has-inline-color">هو أساسنا.</span>',size="2.6rem",align="center")+p("نهج منضبط في الجودة والدقة والموثوقية يوجّه كل قرار نتخذه.",MUTED,"1.2rem","center")+p("إنشاءات حديثة • جودة تدوم",CY,"0.95rem","center","700",mt="1.5rem"),"760px"))
def services(intro=False):
    head=narrow(eyebrow("ماذا نقدّم","center")+h("خبرات متكاملة، ومعيار واحد للجودة.",size="2.4rem",align="center")+p(CAP_TXT if intro else "ست مجالات تخصص تغطي دورة المشروع كاملة، بإدارة موحّدة وفرق متخصصة.",MUTED,align="center",lh="1.9"),"780px")
    def sc(ic,t,d):
        extra=p("الفريق: "+TEAMS[t],CYD,"0.85rem",weight="500",mt="1rem") if intro else ""
        return card(icon(ic)+h(t,3,size="1.3rem")+p(d,MUTED)+extra)
    rows="".join(cols([sc(*x) for x in SERVICES[i:i+3]],mt="2rem" if i else "2.5rem") for i in (0,3))
    return section(head+rows)
def finishing():
    return section(cols([eyebrow("أعمالنا في التشطيب",light=True)+h("مشاريعنا وأعمال التشطيب.",color="#FFFFFF",size="2.4rem"),p(FIN_TXT,"#C9D6E2",lh="2")],gap="4rem",mt="0",widths=["38%",None]),grad=GRAD)
def pcard(n,cat,title,client,val,dur):
    meta=""
    if client: meta+=p("العميل",MUTED,"0.8rem",mb="0")+p(client,TXT,"1rem","right","600",mt="0.1rem")
    meta+=p("قيمة المشروع",MUTED,"0.8rem",mb="0",mt="0.75rem")+p(f"{val} ريال سعودي",CYD,"1.15rem",weight="700",mt="0.1rem")
    if dur: meta+=p("مدة الإنجاز",MUTED,"0.8rem",mb="0",mt="0.75rem")+p(dur,TXT,"1rem",weight="600",mt="0.1rem")
    top=cols([p(n,"#BFE3F3","2.6rem",weight="300",mb="0",lh="1"),p(cat,CY,"0.85rem","left","700")],mt="0",valign="center",stack=False)
    sep=f'<!-- wp:separator {j({"style":{"color":{"background":LINE},"spacing":{"margin":{"top":"1.25rem","bottom":"1.25rem"}}},"className":"is-style-wide"})} -->\n<hr class="wp-block-separator has-text-color has-alpha-channel-opacity has-background is-style-wide" style="margin-top:1.25rem;margin-bottom:1.25rem;background-color:{LINE};color:{LINE}"/>\n<!-- /wp:separator -->'
    return card(top+h(title,3,size="1.3rem",mt="0.75rem")+sep+meta)
def projects(full=True):
    head=cols([eyebrow("أعمال مختارة")+h("مشاريع نفخر بإنجازها.",size="2.4rem"),btns(btn("كل المشاريع","/projects/",fg=NAVY,outline=True),justify="left") if not full else ""],mt="0",valign="bottom")
    items=PROJECTS if full else [PROJECTS[1],PROJECTS[2],PROJECTS[0]]
    n=2 if full else 3
    rows="".join(cols([pcard(*x) for x in items[i:i+n]],mt="1.5rem" if i else "2.5rem") for i in range(0,len(items),n))
    return section(head+rows,bg=BEIGE if full else None)
def org():
    gm=card(p("المدير العام","#FFFFFF","1.25rem","center","700",mb="0")+p("القيادة التنفيذية","#AFC1D1","0.9rem","center",mt="0.25rem"),bg=NAVY,border=None,pad="1.25rem")
    adm=card(h("الإدارات الإدارية والمساندة",3,size="1.15rem")+ulist(["الإدارة المالية — مدير مالي، محاسبون ومحللون ماليون","إدارة الموارد البشرية — مدير موارد بشرية، مساعدون وموظفو شؤون الموظفين"],MUTED),bg=TINT,border=None)
    ops=card(h("إدارة العمليات والمشاريع",3,size="1.15rem")+p("مدير المشاريع / مدير مشاريع أول",CYD,"0.9rem",weight="600")+ulist(["قسم التطوير العقاري","قسم البنية التحتية","قسم الإنشاءات الهيكلية","قسم التشطيبات المعمارية","قسم الكهروميكانيك والتيار المنخفض","قسم تنسيق المواقع"],MUTED),bg="#FFFFFF")
    return section(cols([eyebrow("الهيكل التنظيمي")+h("فرق متناغمة. قرارات فعّالة.",size="2.3rem")+p("هيكل واضح… تسليم أقوى.",CY,"1.1rem",weight="700"),p(ORG_TXT,MUTED,lh="2")],gap="4rem",mt="0",widths=["38%",None])+
        narrow(gm,"420px").replace('<div class="wp-block-group">','<div class="wp-block-group" style="margin-top:2.5rem">',1)+cols([adm,ops],mt="1.5rem",widths=["40%",None]),bg=BEIGE)
def why():
    return section(cols([eyebrow("لماذا Roof Gulf")+h("ما يميّز Roof Gulf.",size="2.4rem"),p(WHY_TXT,MUTED,lh="2")],gap="4rem",mt="0",widths=["36%",None]))
def cta():
    inner=narrow(p("رؤيتك. خبرتنا.","#7FD3F3","0.95rem","center","700")+h('لنبنِ معاً شيئاً <span style="color:#1CA3D9" class="has-inline-color">استثنائياً.</span>',color="#FFFFFF",size="2.4rem",align="center")+p("تنفيذ موثوق. إتقان في التفاصيل. قيمة تدوم.","#C9D6E2","1.1rem","center")+btns(btn("تواصل معنا","/contact/"),btn("اتصل الآن",f"tel:{TEL}",bg="#FFFFFF",fg=NAVY),justify="center",mt="1.5rem"),"760px")
    return section(inner,grad=GRAD,pt="4.5rem",pb="4.5rem")
def page_header(title,sub):
    return section(p("Roof Gulf","#7FD3F3","0.9rem",weight="700",mb="0.25rem")+h(title,1,"#FFFFFF","clamp(2rem,4vw,2.8rem)")+p(sub,"#C9D6E2","1.1rem"),grad=GRAD,pt="4.5rem",pb="4.5rem")
def contact():
    C=[("phone","الهاتف",f'<a href="tel:{TEL}"><span dir="ltr">{PHONE}</span></a>'),("brand-whatsapp","واتساب",f'<a href="https://wa.me/{WA}">راسلنا عبر واتساب</a>'),
       ("mail","البريد الإلكتروني",f'<a href="mailto:{MAIL}">{MAIL}</a>'),("world","الموقع الإلكتروني",f'<span dir="ltr">{WEB}</span>')]
    head=narrow(eyebrow("تواصل معنا","center")+h('نتطلع للعمل <span style="color:#1CA3D9" class="has-inline-color">معك.</span>',size="2.6rem",align="center")+p("لنناقش مشروعك القادم.",MUTED,"1.2rem","center"),"640px")
    grid=cols([card(icon(ic,True)+h(t,3,size="1.15rem",align="center")+p(v,align="center",weight="600")) for ic,t,v in C])
    tail=p("ابنِ بثقة — BUILD WITH CONFIDENCE","#BFCAD5","clamp(1.4rem,3vw,2rem)","center","300",mt="3rem")
    return section(head+grid+btns(btn("تواصل عبر واتساب الآن",f"https://wa.me/{WA}",bg="#25D366"),justify="center",mt="2.5rem")+tail)

pages={
 "home":[hero(),stats(),foundation(True),services(),projects(False),why(),cta()],
 "about":[page_header("من نحن","Roof Gulf للمقاولات وإدارة المشاريع — التميّز هو أساسنا."),foundation(),excellence(),org(),why(),cta()],
 "services":[page_header("خدماتنا","قدراتنا وخدماتنا الأساسية."),services(True),finishing(),cta()],
 "projects":[page_header("مشاريعنا","مشاريع مختارة نفّذتها Roof Gulf بدقة وجودة والتزام."),projects(True),cta()],
 "contact":[page_header("تواصل معنا","نتطلع للعمل معك."),contact()],
}
import os
os.makedirs(OUT,exist_ok=True)
for k,v in pages.items():
    s="\n\n".join(v); open(f"{OUT}/{k}.html","w").write(s); print(k,len(s))
