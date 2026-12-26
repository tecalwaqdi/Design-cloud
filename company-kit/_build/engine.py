# -*- coding: utf-8 -*-
"""محرك إنشاء حقيبة النماذج: Word بصيغة RTL وخط Cairo مضمّن. المحتوى في ملفات c_*.py"""
import re, zipfile, uuid, os, copy
from xml.sax.saxutils import escape
HERE=os.path.dirname(os.path.abspath(__file__))
PET='0B4F5C'; MID='1F7A8C'; LIGHT='E6F0F2'; ZEB='F6FAFB'; LINE='B7CDD2'; GREY='8A9AA0'; INK='1E2B30'; FLD='1F7A8C'
VERSION='1.0'; ISSUE='2026/12/26'
W_P=9638; W_L=14570
DOCS=[]   # كل نماذج Word
BOOKS=[]  # كل سجلات Excel

def fix(s):
    s=s.replace('\u064b\u0627','\u0627\u064b')   # تنوين الفتح بعد الألف: اً
    return s
# ---------- عناصر المحتوى ----------
def H(t): return ('h1',t)
def H2(t): return ('h2',t)
def P(t): return ('p',t)
def L(*i): return ('ul',list(i))
def N(*i): return ('ol',list(i))
def F(*i): return ('f',list(i))
def T(heads,rows=4,w=None,key=None): return ('t',heads,rows,w,key)
def CHK(items,col='الحالة',opts=('مكتمل','ناقص','لا ينطبق'),note='ملاحظات / مرجع'): return ('chk',items,col,opts,note)
def C(title,*paras): return ('c',title,list(paras))
def NOTE(t): return ('note',t)
def SIGN(*roles): return ('sign',list(roles))
def BOX(label,lines=3): return ('box',label,lines)
def PB(): return ('pb',)

def D(code,title,en,body,purpose,dept,filler,approver,when,stage='أساسي',kind='نموذج',client=False,sign='',guide=(),ref=True,land=False,cover=True,folder=None):
    d=dict(code=code,title=title,en=en,body=body,purpose=purpose,dept=dept,filler=filler,approver=approver,when=when,
           stage=stage,kind=kind,client=client,sign=sign,guide=list(guide),ref=ref,land=land,cover=cover,folder=folder,fmt='Word + PDF')
    DOCS.append(d); return d

# ---------- XML ----------
_id=[1000]
CUR=['']; BUMP={('SAL-16',12),('SAL-05',3)}; COMPACT=set(); STANDSIGN=set()  # مسافة إضافية تمنع بقاء عنوان البند وحده آخر الصفحة
def nid(): _id[0]+=1; return _id[0]
FONT='<w:rFonts w:ascii="Cairo" w:hAnsi="Cairo" w:cs="Cairo" w:eastAsia="Cairo"/>'
def rpr(b=False,sz=None,color=None,extra=''):
    return '<w:rPr>'+FONT+('<w:b/><w:bCs/>' if b else '')+(f'<w:color w:val="{color}"/>' if color else '')+(f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>' if sz else '')+extra+'<w:rtl/></w:rPr>'
def run(t,**k): return f'<w:r>{rpr(**k)}<w:t xml:space="preserve">{escape(t)}</w:t></w:r>'
def rich(t,b=False,sz=None,color=None):
    out=[]
    t=re.sub(r'([☐☒]) ','\\1\u00a0',t)
    for part in re.split(r'(\*\*.+?\*\*|\[[^\[\]]+\]|☐|☒)',fix(t)):
        if not part: continue
        if part.startswith('**'): out.append(rich(part[2:-2],b=True,sz=sz,color=color or PET))
        elif part[0]=='[' : out.append(field(part,b=b,sz=sz))
        elif part in '☐☒': out.append(cbox(part=='☒',sz))
        else: out.append(run(part,b=b,sz=sz,color=color))
    return ''.join(out)
def field(txt,b=False,sz=None,date=False,light=False):
    pr='<w:rPr>'+FONT+(f'<w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>' if sz else '')+'<w:rtl/></w:rPr>'
    kind='<w:date><w:dateFormat w:val="yyyy/MM/dd"/><w:lid w:val="ar-SA"/><w:storeMappedDataAs w:val="dateTime"/><w:calendar w:val="gregorian"/></w:date>' if date else '<w:text/>'
    return f'<w:sdt><w:sdtPr>{pr}<w:alias w:val="{escape(txt.strip("[]")[:60],{chr(34):""})}"/><w:id w:val="{nid()}"/><w:showingPlcHdr/>{kind}</w:sdtPr><w:sdtContent>{run(txt,b=b,sz=sz,color=GREY if (light or txt=='[يُعبأ]') else FLD)}</w:sdtContent></w:sdt>'
def cbox(on=False,sz=None):
    s=sz or 20; f='<w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:eastAsia="Segoe UI Symbol" w:cs="Segoe UI Symbol"/>'
    r=f'<w:rPr>{f}<w:color w:val="{PET}"/><w:sz w:val="{s}"/><w:szCs w:val="{s}"/></w:rPr>'
    return f'<w:sdt><w:sdtPr>{r}<w:id w:val="{nid()}"/><w14:checkbox><w14:checked w14:val="{int(on)}"/><w14:checkedState w14:val="2612" w14:font="Segoe UI Symbol"/><w14:uncheckedState w14:val="2610" w14:font="Segoe UI Symbol"/></w14:checkbox></w:sdtPr><w:sdtContent><w:r>{r}<w:t>{"☒" if on else "☐"}</w:t></w:r></w:sdtContent></w:sdt>'
def para(inner,style=None,jc=None,keep=False,num=None,sp=None,ind=None,shade=None,border=None,lines=False):
    x='<w:p><w:pPr>'
    if style: x+=f'<w:pStyle w:val="{style}"/>'
    if keep: x+='<w:keepNext/>'
    if lines: x+='<w:keepLines/>'
    if num: x+=f'<w:numPr><w:ilvl w:val="{num[1]}"/><w:numId w:val="{num[0]}"/></w:numPr>'
    if border: x+=border
    if shade: x+=f'<w:shd w:val="clear" w:color="auto" w:fill="{shade}"/>'
    x+='<w:bidi/>'
    if sp: x+=f'<w:spacing w:before="{sp[0]}" w:after="{sp[1]}"/>'
    if ind: x+=ind
    if jc: x+=f'<w:jc w:val="{jc}"/>'
    return x+'</w:pPr>'+inner+'</w:p>'
def cell(inner,w,fill=None,span=1,keep=False,b=False,color=None,jc=None,sz=18,raw=False,va='center'):
    c=f'<w:tc><w:tcPr><w:tcW w:w="{w}" w:type="dxa"/>'+(f'<w:gridSpan w:val="{span}"/>' if span>1 else '')+(f'<w:shd w:val="clear" w:color="auto" w:fill="{fill}"/>' if fill else '')+f'<w:vAlign w:val="{va}"/></w:tcPr>'
    if raw: return c+inner+'</w:tc>'
    ps=inner.split('\n') if isinstance(inner,str) else inner
    return c+''.join(para(rich(p,b=b,color=color,sz=sz),style='TableText',keep=keep,jc=jc) for p in ps)+'</w:tc>'
def row(cells,head=False,h=None,exact=False):
    if h and CUR[0] in COMPACT: h=int(h*.78)
    return '<w:tr><w:trPr><w:cantSplit/>'+(f'<w:trHeight w:val="{h}" w:hRule="atLeast"/>' if h else '')+('<w:tblHeader/>' if head else '')+'</w:trPr>'+''.join(cells)+'</w:tr>'
def table(rows,widths):
    return f'<w:tbl><w:tblPr><w:tblStyle w:val="KitTable"/><w:bidiVisual/><w:tblW w:w="{sum(widths)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>'+''.join(f'<w:gridCol w:w="{w}"/>' for w in widths)+'</w:tblGrid>'+''.join(rows)+'</w:tbl>'
GAP=para('',style='Gap')
def scale(ws,total):
    s=sum(ws); r=[int(total*w/s) for w in ws]; r[-1]+=total-sum(r); return r

class Fill:
    """تعبئة قالب ببيانات المثال: fields حسب التسمية، tables حسب المفتاح، inline لاستبدال الحقول"""
    def __init__(s,fields=None,tables=None,inline=None,meta=None,note=None):
        s.f=fields or {}; s.t=tables or {}; s.i=inline or {}; s.meta=meta or {}; s.used=set(); s.note=note
    def inl(s,x):
        if isinstance(x,str):
            for a,b in s.i.items():
                if a in x: s.used.add(('i',a)); x=x.replace(a,b)
        return x

def render_body(body,W,fill=None):
    out=[]; clause=0; nums=[]   # nums: قوائم مرقمة مستقلة
    lasthead=''
    fl=(lambda s: fill.inl(s)) if fill else (lambda s:s)
    for e in body:
        k=e[0]
        if k=='h1': lasthead=e[1]; out.append(para(rich(fl(e[1]),color=PET,b=True,sz=26),style='Heading1',keep=True))
        elif k=='h2': lasthead=e[1]; out.append(para(rich(fl(e[1]),color=MID,b=True,sz=22),style='Heading2',keep=True))
        elif k=='p': out.append(para(rich(fl(e[1])),style='BodyText'))
        elif k=='note':
            bd=f'<w:pBdr><w:right w:val="single" w:sz="24" w:space="6" w:color="{MID}"/></w:pBdr>'
            out.append(para(rich(fl(e[1]),sz=18),style='Note',shade=LIGHT,border=bd,lines=True))
        elif k=='ul':
            for i in e[1]: out.append(para(rich(fl(i)),style='ListText',num=(1,0)))
        elif k=='ol':
            n=10+len(nums); nums.append(n)
            for i in e[1]: out.append(para(rich(fl(i)),style='ListText',num=(n,0)))
        elif k=='pb': out.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
        elif k=='c':
            clause+=1; lasthead=e[1]
            out.append(para(rich(f'البند ({clause}): {e[1]}',color=PET,b=True,sz=22),style='Heading2',keep=True,sp=(560,60) if (CUR[0],clause) in BUMP else None))
            for j,p in enumerate(e[2],1):
                if isinstance(p,(list,tuple)) and p and p[0] in('t','f','note','ul','ol','p','h2','chk','box'): 
                    x,nn=render_body([p],W,fill); out.append(x.replace('w:numId w:val="10"',f'w:numId w:val="{10+len(nums)}"')); nums+=[10+len(nums)] if nn else []; continue
                m=sum(1 for q in e[2][:j] if isinstance(q,str))
                out.append(para(run(f'{clause}.{m}',b=True,color=MID)+'<w:r><w:tab/></w:r>'+rich(fl(p)),style='Clause',lines=True))
        elif k=='f':
            lw=int(W*.19); vw=W//2-lw; ws=[lw,vw,lw,W-lw*2-vw]; rows=[]; pend=None
            items=e[1]; keep=len(items)<=26
            def val(label,opts,w,span,isdate):
                kp=keep and True
                if fill and label in fill.f:
                    v=fill.f[label]; fill.used.add(('f',label))
                    if opts:
                        sel=v if isinstance(v,(list,tuple)) else [v]
                        for s_ in sel: assert s_ in opts,(label,s_,opts)
                        return cell('   '.join(('☒ ' if o in sel else '☐ ')+o for o in opts),w,span=span,keep=kp)
                    return cell(v,w,span=span,keep=kp)
                if opts: return cell('   '.join('☐ '+o for o in opts),w,span=span,keep=kp)
                return cell(para(field('[يوم/شهر/سنة]' if isdate else '[يُعبأ]',sz=18,date=isdate,light=True),style='TableText',keep=kp),w,span=span,raw=True)
            for it in items:
                label,_,o=it.partition('|'); full=label.endswith('!'); label=label.rstrip('!')
                isdate=label.endswith('@'); label=label.rstrip('@')
                opts=[x.strip() for x in o.split('/')] if o else None
                if opts and sum(len(x)+5 for x in opts)>40: full=True
                if fill and not opts and isinstance(fill.f.get(label),str) and len(fill.f[label])>75: full=True
                if full:
                    if pend: rows.append(row(pend+[cell('',ws[2],fill=LIGHT,keep=keep),cell('',ws[3],keep=keep)],h=400)); pend=None
                    rows.append(row([cell(label,ws[0],fill=LIGHT,b=True,color=PET,keep=keep),val(label,opts,sum(ws[1:]),3,isdate)],h=400))
                else:
                    c=[cell(label,ws[0] if not pend else ws[2],fill=LIGHT,b=True,color=PET,keep=keep),val(label,opts,ws[1] if not pend else ws[3],1,isdate)]
                    if pend: rows.append(row(pend+c,h=400)); pend=None
                    else: pend=c
            if pend: rows.append(row([pend[0],pend[1],cell('',ws[2],fill=LIGHT,keep=keep),cell('',ws[3],keep=keep)],h=400))
            rows[-1]=rows[-1].replace('<w:keepNext/>','')
            out+= [table(rows,ws),GAP]
        elif k=='t':
            _,heads,rows_,w,key=e; ws=scale(w or [1]*len(heads),W); key=key or lasthead
            if fill and key in fill.t: rows_=fill.t[key]; fill.used.add(('t',key))
            blank=isinstance(rows_,int); data=[['']*len(heads)]*rows_ if blank else rows_
            keep=len(data)<=9 and sum(len(str(c)) for r in data for c in r)<1500
            rs=[row([cell(h,x,fill=PET,b=True,color='FFFFFF',keep=True,jc='center') for h,x in zip(heads,ws)],head=True)]
            for i,r in enumerate(data):
                r=list(r)+['']*(len(heads)-len(r)); kp=(keep and i<len(data)-1) or (i==0 and len(data)>1)
                assert len(r)==len(heads),(heads,r)
                rs.append(row([cell(fl(str(c)),x,fill=ZEB if i%2 else None,keep=kp) for c,x in zip(r,ws)],h=440 if blank else 380))
            out+=[table(rs,ws),GAP]
        elif k=='chk':
            _,items,col,opts,note=e; ow=max(1.6,sum(len(o)+4 for o in opts)/9.5); ws=scale([.45,5.2,ow,2.2],W)
            rs=[row([cell(h,x,fill=PET,b=True,color='FFFFFF',keep=True,jc='center') for h,x in zip(['م','البند',col,note],ws)],head=True)]
            keep=len(items)<=6
            for i,it in enumerate(items,1):
                st=' '.join('☐ '+o for o in opts); nt=''
                if fill and it in fill.f:
                    v=fill.f[it]; fill.used.add(('f',it)); v,nt=(v if isinstance(v,tuple) else (v,''))
                    assert v in opts,(it,v); st=' '.join(('☒ ' if o==v else '☐ ')+o for o in opts)
                kp=(keep and i<len(items)) or i==1
                f_=ZEB if i%2==0 else None
                rs.append(row([cell(str(i),ws[0],jc='center',fill=f_,keep=kp),cell(fl(it),ws[1],fill=f_,keep=kp),cell(st,ws[2],fill=f_,sz=16,keep=kp,jc='center'),cell(nt,ws[3],fill=f_,keep=kp)]))
            out+=[table(rs,ws),GAP]
        elif k=='box':
            _,label,lines=e; v=fill.f.get(label) if fill else None
            if v: fill.used.add(('f',label))
            rs=[row([cell(label,W,fill=LIGHT,b=True,color=PET,keep=True)]),
                row([cell(v,W,va='top') if v else cell(para(field('[يُعبأ]',sz=18,light=True),style='TableText'),W,raw=True,va='top')],h=lines*400)]
            out+=[table(rs,[W]),GAP]
        elif k=='sign':
            if out and out[-1].startswith('<w:p>') and '<w:keepNext/>' not in out[-1] and 'KitGap' not in out[-1]: out[-1]=re.sub(r'(<w:pStyle [^>]*/>)',r'\1<w:keepNext/>',out[-1],count=1)
            if out and out[-1]==GAP and len(out)>1 and out[-2].startswith('<w:tbl>'):
                tb=out[-2]; i=tb.rfind('<w:tr>'); i=max(i,tb.rfind('<w:tr ')); tail=re.sub(r'(<w:pStyle [^>]*/>)(?!<w:keepNext/>)',r'\1<w:keepNext/>',tb[i:]); out[-2]=tb[:i]+tail; out[-1]=para('',style='Gap',keep=True)
            roles=e[1]; ws=scale([2.1,2.2,1.8,2.2,1.5],W)
            if CUR[0] in STANDSIGN: out.append(para(rich('يشمل هذا التوقيع جميع الصفحات السابقة من المستند وملاحقه المذكورة فيه.',sz=18),style='BodyText',keep=True))
            out.append(para(rich('الاعتماد والتوقيع',color=PET,b=True,sz=24),style='Heading1',keep=True))
            rs=[row([cell(h,x,fill=PET,b=True,color='FFFFFF',jc='center',keep=True) for h,x in zip(['الصفة','الاسم','المنصب','التوقيع / الاعتماد','التاريخ'],ws)])]
            for i,r in enumerate(roles):
                kp=i<len(roles)-1; v=fill.t.get('sign',{}).get(r) if fill else None
                if v: cs=[cell(c,x,keep=kp) for c,x in zip([r]+list(v),ws)]
                else: cs=[cell(r,ws[0],fill=LIGHT,b=True,color=PET,keep=kp)]+[cell(para(field('[يُعبأ]',sz=18,light=True),style='TableText',keep=kp),x,raw=True) for x in ws[1:3]]+[cell('',ws[3],keep=kp),cell(para(field('[التاريخ]',sz=18,date=True,light=True),style='TableText',keep=kp),ws[4],raw=True)]
                rs.append(row(cs,h=600))
            out+=[table(rs,ws),GAP]
        else: raise ValueError(k)
    return ''.join(out),nums

NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" mc:Ignorable="w14"'
XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
def styles():
    def ps(id,name,ppr='',r='',based='Normal',q=True): return f'<w:style w:type="paragraph" w:styleId="{id}"><w:name w:val="{name}"/>'+(f'<w:basedOn w:val="{based}"/>' if based else '')+('<w:qFormat/>' if q else '')+f'<w:pPr>{ppr}</w:pPr><w:rPr>{r}</w:rPr></w:style>'
    def hr(sz,c): return f'<w:b/><w:bCs/><w:color w:val="{c}"/><w:sz w:val="{sz}"/><w:szCs w:val="{sz}"/>'
    b=lambda s:f'<w:{s} w:val="single" w:sz="4" w:space="0" w:color="{LINE}"/>'
    return XH+f'<w:styles {NS}><w:docDefaults><w:rPrDefault><w:rPr>{FONT}<w:color w:val="{INK}"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="0" w:after="100" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>'\
    +'<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr><w:bidi/></w:pPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'\
    +ps('Title','Title','<w:keepNext/><w:spacing w:before="60" w:after="0"/>',hr(36,PET))\
    +ps('Heading1','heading 1','<w:keepNext/><w:keepLines/><w:spacing w:before="220" w:after="90"/><w:outlineLvl w:val="0"/>',hr(26,PET))\
    +ps('Heading2','heading 2','<w:keepNext/><w:keepLines/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="1"/>',hr(22,MID))\
    +ps('BodyText','Body Text','<w:widowControl/><w:spacing w:after="110"/>')\
    +ps('Clause','Clause','<w:widowControl/><w:tabs><w:tab w:val="left" w:pos="567"/></w:tabs><w:spacing w:after="80"/><w:ind w:left="567" w:hanging="567"/>')\
    +ps('ListText','List Text','<w:spacing w:after="50"/>')\
    +ps('Note','Note','<w:spacing w:before="60" w:after="140"/><w:ind w:left="113" w:right="113"/>')\
    +ps('TableText','Table Text','<w:spacing w:before="30" w:after="30" w:line="240" w:lineRule="auto"/>','<w:sz w:val="18"/><w:szCs w:val="18"/>')\
    +ps('Gap','Gap','<w:spacing w:before="0" w:after="0" w:line="140" w:lineRule="exact"/>','<w:sz w:val="8"/><w:szCs w:val="8"/>',q=False)\
    +ps('Header','header','<w:spacing w:after="0"/>','<w:sz w:val="16"/><w:szCs w:val="16"/>',q=False)+ps('Footer','footer','<w:spacing w:after="0"/>','<w:sz w:val="16"/><w:szCs w:val="16"/>',q=False)\
    +'<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="1F7A8C"/><w:u w:val="single"/></w:rPr></w:style>'\
    +f'<w:style w:type="table" w:customStyle="1" w:styleId="KitTable"><w:name w:val="Kit Table"/><w:basedOn w:val="TableNormal"/><w:tblPr><w:tblBorders>{b("top")}{b("left")}{b("bottom")}{b("right")}{b("insideH")}{b("insideV")}</w:tblBorders><w:tblCellMar><w:left w:w="85" w:type="dxa"/><w:right w:w="85" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>'
def numbering(nums):
    lv=lambda fmt,txt,f='':f'<w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="{fmt}"/><w:lvlText w:val="{txt}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="454" w:hanging="340"/></w:pPr><w:rPr>{FONT}<w:b/><w:bCs/><w:color w:val="{MID}"/></w:rPr></w:lvl>'
    s=XH+f'<w:numbering {NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/>{lv("bullet","•")}</w:abstractNum><w:abstractNum w:abstractNumId="1"><w:multiLevelType w:val="hybridMultilevel"/>{lv("decimal","%1.")}</w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num>'
    return s+''.join(f'<w:num w:numId="{n}"><w:abstractNumId w:val="1"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="1"/></w:lvlOverride></w:num>' for n in nums)+'</w:numbering>'
def odttf(path,guid):
    data=bytearray(open(path,'rb').read()); key=bytes.fromhex(guid.replace('-',''))[::-1]
    for i in range(32): data[i]^=key[i%16]
    return bytes(data)
G1='6B2F1C80-3A5D-4E11-9C77-1A2B3C4D5E6F'; G2='7C3F2D91-4B6E-4F22-8D88-2B3C4D5E6F70'
_F=None
def fonts():
    global _F
    if not _F: _F=(odttf(HERE+'/fonts/embed-Regular.ttf',G1),odttf(HERE+'/fonts/embed-Bold.ttf',G2))
    return _F
STAT={'نموذج':'نموذج جاهز للتعبئة','مسودة':'مسودة للمراجعة القانونية قبل الاعتماد','سياسة':'مسودة سياسة للاعتماد الداخلي','دليل':'وثيقة إرشادية','مثال':'مثال توضيحي – بيانات افتراضية'}
def write_docx(d,path,fill=None,links=()):
    W=W_L if d['land'] else W_P
    kind='مثال' if fill else d['kind']; CUR[0]=d['code']
    title=d['title']; code=d['code']
    head=''
    if fill: head+=para(rich('مثال معبأ ببيانات افتراضية بالكامل – للتوضيح فقط وليس مستنداً ملزماً ولا يمثل عميلاً أو سعراً حقيقياً',sz=17,b=True,color='FFFFFF'),style='Note',shade=MID)
    if d['cover']:
        head+=para(rich(title,b=True,sz=36,color=PET),style='Title')
        head+=para(rich(d['en'],sz=18,color=GREY),style='BodyText',sp=(0,80)) if d['en'] else ''
        m=fill.meta if fill else {}
        ws=scale([1.15,1.6,.95,1.45,1.25,3.1],W)
        lab=lambda s,w:cell(s,w,fill=LIGHT,b=True,color=PET,sz=17); 
        v=lambda s,w,dt=False:cell(m[s],w,sz=17) if s in m else cell(para(field('[يوم/شهر/سنة]' if dt else f'[{s}]',sz=17,date=dt,light=True),style='TableText'),w,raw=True)
        if d['ref']:
            rs=[row([lab('رقم المستند',ws[0]),v('رقم المستند',ws[1]),lab('الإصدار',ws[2]),cell(m.get('الإصدار',VERSION),ws[3],sz=17),lab('التاريخ',ws[4]),v('التاريخ',ws[5],True)]),
                row([lab('مرجع العميل',ws[0]),v('مرجع العميل',ws[1]),lab('المشروع',ws[2]),v('مرجع المشروع',ws[3]),lab('حالة الاعتماد',ws[4]),cell(m.get('حالة الاعتماد','☐ مسودة ☐ قيد المراجعة ☐ معتمد'),ws[5],sz=16)])]
        else:
            rs=[row([lab('رمز الوثيقة',ws[0]),cell(code,ws[1],sz=17),lab('الإصدار',ws[2]),cell(VERSION,ws[3],sz=17),lab('تاريخ الإصدار',ws[4]),cell(ISSUE,ws[5],sz=17)])]
        head+=table(rs,ws)+GAP
        if kind=='مسودة': head+=para(rich('**مسودة مهنية غير معتمدة رسمياً.** تُراجع من مختص قانوني مرخص وتُستكمل حقولها قبل التوقيع، ويُحذف هذا التنبيه من نسخة التوقيع النهائية.',sz=17),style='Note',shade='FFF6E5')
    body,nums=render_body(d['body'],W,fill)
    hdr_t=lambda: table([row([cell('[الشعار]',int(W*.18),sz=16,color=GREY) if not fill else cell('شعار افتراضي',int(W*.18),sz=16,color=GREY),cell('[اسم الشركة]' if not fill else fill.meta['الشركة'],int(W*.42),b=True,color=PET,sz=18),cell(f'{code} | {title}',W-int(W*.18)-int(W*.42),sz=15,color=GREY,jc='end')])],[int(W*.18),int(W*.42),W-int(W*.18)-int(W*.42)])
    hdr=XH+f'<w:hdr {NS}>'+hdr_t().replace('<w:tblStyle w:val="KitTable"/>',f'').replace('<w:tblLayout',f'<w:tblBorders><w:bottom w:val="single" w:sz="8" w:space="0" w:color="{PET}"/></w:tblBorders><w:tblLayout')+para('',style='Gap')+'</w:hdr>'
    fld=lambda c:f'<w:r>{rpr(sz=15,color=GREY)}<w:fldChar w:fldCharType="begin"/></w:r><w:r>{rpr(sz=15,color=GREY)}<w:instrText xml:space="preserve"> {c} </w:instrText></w:r><w:r>{rpr(sz=15,color=GREY)}<w:fldChar w:fldCharType="separate"/></w:r>{run("1",sz=15,color=GREY)}<w:r>{rpr(sz=15,color=GREY)}<w:fldChar w:fldCharType="end"/></w:r>'
    use='داخلي' if not d['client'] else 'مشترك مع الطرف الآخر'
    ftr=XH+f'<w:ftr {NS}>'+para(run(f'{STAT[kind]}  |  الاستخدام: {use}  |  الإصدار {VERSION}',sz=15,color=GREY)+f'<w:r><w:tab/></w:r>'+run('صفحة ',sz=15,color=GREY)+fld('PAGE')+run(' من ',sz=15,color=GREY)+fld('NUMPAGES'),style='Footer',border=f'<w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="{LINE}"/></w:pBdr>').replace('<w:bidi/>',f'<w:tabs><w:tab w:val="right" w:pos="{W}"/></w:tabs><w:bidi/>',1)+'</w:ftr>'
    size='<w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>' if d['land'] else '<w:pgSz w:w="11906" w:h="16838"/>'
    doc=XH+f'<w:document {NS}><w:body>{head}{body}<w:sectPr><w:headerReference w:type="default" r:id="rId10"/><w:footerReference w:type="default" r:id="rId11"/>{size}<w:pgMar w:top="1360" w:right="1134" w:bottom="1020" w:left="1134" w:header="510" w:footer="454" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>'
    rel=lambda i,t,g,x='':f'<Relationship Id="{i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/{t}" Target="{g}"{x}/>'
    for i,(tok,url) in enumerate(links): 
        doc=doc.replace(f'<w:t xml:space="preserve">{escape(tok)}</w:t></w:r>',f'<w:t xml:space="preserve">{escape(tok)}</w:t></w:r>')
    rels=''.join([rel('rId1','styles','styles.xml'),rel('rId2','numbering','numbering.xml'),rel('rId3','settings','settings.xml'),rel('rId4','fontTable','fontTable.xml'),rel('rId10','header','header1.xml'),rel('rId11','footer','footer1.xml')])
    def link(m):
        i=100+len(lk); u=m.group(2); lk.append(rel(f'rId{i}','hyperlink',escape(u,{'"':'%22'}),' TargetMode="External"')); return f'<w:hyperlink r:id="rId{i}">{m.group(0).replace(u,"فتح الرابط").replace("<w:rtl/>",'<w:u w:val="single"/><w:rtl/>')}</w:hyperlink>'
    lk=[]
    doc=re.sub(r'<w:r>(?:(?!</w:r>).)*?<w:t xml:space="preserve">(\s*)(https?://[^<\s]+)</w:t></w:r>',link,doc)
    P0='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    ct=XH+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/>'+''.join(f'<Override PartName="/word/{a}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.{b}+xml"/>' for a,b in(('document','document.main'),('styles','styles'),('numbering','numbering'),('settings','settings'),('fontTable','fontTable'),('header1','header'),('footer1','footer')))+'<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'
    os.makedirs(os.path.dirname(path),exist_ok=True)
    reg,bold=fonts()
    with zipfile.ZipFile(path,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml',ct)
        z.writestr('_rels/.rels',XH+P0+rel('rId1','officeDocument','word/document.xml')+'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
        z.writestr('docProps/core.xml',XH+f'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>{escape(code+" - "+title)}</dc:title><dc:language>ar-SA</dc:language></cp:coreProperties>')
        z.writestr('word/document.xml',doc); z.writestr('word/_rels/document.xml.rels',XH+P0+rels+''.join(lk)+'</Relationships>')
        z.writestr('word/styles.xml',styles()); z.writestr('word/numbering.xml',numbering(nums)); z.writestr('word/header1.xml',hdr); z.writestr('word/footer1.xml',ftr)
        z.writestr('word/settings.xml',XH+f'<w:settings {NS}><w:embedTrueTypeFonts/><w:defaultTabStop w:val="567"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat><w:themeFontLang w:val="en-US" w:bidi="ar-SA"/></w:settings>')
        z.writestr('word/fontTable.xml',XH+f'<w:fonts {NS}><w:font w:name="Cairo"><w:charset w:val="00"/><w:family w:val="auto"/><w:pitch w:val="variable"/><w:embedRegular r:id="rId1" w:fontKey="{{{G1}}}"/><w:embedBold r:id="rId2" w:fontKey="{{{G2}}}"/></w:font></w:fonts>')
        z.writestr('word/_rels/fontTable.xml.rels',XH+P0+rel('rId1','font','fonts/font1.odttf')+rel('rId2','font','fonts/font2.odttf')+'</Relationships>')
        z.writestr('word/fonts/font1.odttf',reg); z.writestr('word/fonts/font2.odttf',bold)
