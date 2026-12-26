# -*- coding: utf-8 -*-
"""محرك سجلات Excel: من اليمين لليسار، خط Cairo، قوائم منسدلة، معادلات، وورقة تعليمات."""
import os
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter as CL
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from engine import fix,BOOKS,VERSION,ISSUE,PET,MID,LIGHT,ZEB,LINE,GREY,INK
S=Side(style='thin',color=LINE); BR=Border(left=S,right=S,top=S,bottom=S)
def ft(sz=10,b=False,c=INK,u=None): return Font(name='Cairo',size=sz,bold=b,color=c,underline=u)
def fl(c): return PatternFill('solid',fgColor=c)
FMT={'d':'yyyy/mm/dd','n':'#,##0.00;[Red]-#,##0.00;"-"','i':'0','p':'0.0%','t':'yyyy/mm/dd hh:mm'}
def B(code,title,en,sheets,purpose,dept,filler,approver,when,stage='أساسي',notes=(),kind='سجل'):
    BOOKS.append(dict(code=code,title=title,en=en,sheets=sheets,purpose=purpose,dept=dept,filler=filler,approver=approver,when=when,stage=stage,notes=list(notes),kind=kind,fmt='Excel',client=False,sign='لا يلزم توقيع',guide=list(notes),folder=None))
def SH(name,cols,rows=60,note='',inputs=(),flag=None):
    """cols: (عنوان، عرض، نوع، مثال). النوع: None/'d'/'n'/'i'/'p'/'t' أو قائمة أو معادلة تبدأ بـ=.
       أو (معادلة، تنسيق). inputs: (تسمية، قيمة/معادلة، تنسيق، إدخال؟) كتلة علوية."""
    return dict(name=name,cols=cols,rows=rows,note=note,inputs=list(inputs),flag=flag)
def SUM(name,items,note=''): return dict(name=name,summary=items,note=note)
def put(ws,a,v,font=None,fill=None,al=None,nf=None,bd=True):
    c=ws[a] if isinstance(a,str) else ws.cell(*a)
    c.value=fix(v) if isinstance(v,str) and not v.startswith('=') else v
    c.font=font or ft(); c.alignment=al or Alignment(horizontal='right',vertical='center',wrap_text=True,readingOrder=2)
    if fill: c.fill=fl(fill)
    if nf: c.number_format=nf
    if bd: c.border=BR
    return c
CEN=Alignment(horizontal='center',vertical='center',wrap_text=True,readingOrder=2)
def head(ws,bk,title,span,note=''):
    ws.sheet_view.rightToLeft=True; ws.sheet_view.showGridLines=False
    e=CL(span)
    for r,(v,f,fi,h) in enumerate([(f'[اسم الشركة]   |   {title}',ft(14,True,'FFFFFF'),PET,30),(f"{bk['code']}  |  الإصدار {VERSION}  |  آخر تحديث للسجل: [التاريخ]  |  المسؤول: [الاسم]",ft(9,False,PET),LIGHT,20),(note or bk['purpose'],ft(9,False,'5B6B70'),None,30)],1):
        ws.merge_cells(f'A{r}:{e}{r}'); put(ws,(r,1),v,f,fi,bd=False); ws.row_dimensions[r].height=h
        if fi:
            for c in range(1,span+1): ws.cell(r,c).fill=fl(fi)
def page(ws,span,last,hr=None,land=True):
    ws.page_setup.orientation='landscape' if land else 'portrait'; ws.page_setup.paperSize=9; ws.page_setup.fitToWidth=1; ws.page_setup.fitToHeight=0
    ws.sheet_properties.pageSetUpPr.fitToPage=True
    ws.page_margins.left=ws.page_margins.right=.4; ws.page_margins.top=.5; ws.page_margins.bottom=.6
    ws.print_area=f'A1:{CL(span)}{last}'
    if hr: ws.print_title_rows=f'{hr}:{hr}'
    ws.oddFooter.center.text=f'&"Cairo"&8 صفحة &P من &N'
def write_book(bk,path,data=None):
    """data: {اسم الورقة: {'rows':[...], 'inputs':{تسمية:قيمة}}} لإنتاج الأمثلة."""
    wb=Workbook(); wb.remove(wb.active); data=data or {}
    wi=wb.create_sheet('تعليمات'); 
    for s in bk['sheets']:
        ws=wb.create_sheet(s['name'])
        if 'summary' in s:
            head(ws,bk,s['name'],4,s['note'])
            for i,w in enumerate((44,22,60,4),1): ws.column_dimensions[CL(i)].width=w
            r=5
            for i,h in enumerate(('المؤشر','القيمة','طريقة الحساب'),1): put(ws,(r,i),h,ft(10,True,'FFFFFF'),MID,CEN)
            for k,v,nf,d in s['summary']:
                r+=1; put(ws,(r,1),k,ft(10,True)); put(ws,(r,2),v,ft(11,True,PET),al=CEN,nf=FMT.get(nf,nf)); put(ws,(r,3),d,ft(9,c='5B6B70')); ws.row_dimensions[r].height=24
            page(ws,3,r,5); continue
        n=len(s['cols']); head(ws,bk,s['name'],n,s['note']); r=5; dd=data.get(s['name'],{})
        s['cells']={}
        for lab,v,nf,inp in s['inputs']:
            put(ws,(r,1),'',fill=LIGHT); ws.merge_cells(start_row=r,start_column=1,end_row=r,end_column=2); put(ws,(r,1),lab,ft(10,True,PET),LIGHT); ws.cell(r,2).border=BR
            val=dd.get('inputs',{}).get(lab,v); put(ws,(r,3),val,ft(10,True,'0000FF' if inp else INK),'FFFBEA' if inp else None,CEN,FMT.get(nf,nf)); r+=1
        if s['inputs']: r+=1
        hr=r
        for i,c in enumerate(s['cols'],1):
            put(ws,(hr,i),c[0],ft(9.5,True,'FFFFFF'),MID,CEN); ws.column_dimensions[CL(i)].width=c[1]
        ws.row_dimensions[hr].height=36; ws.freeze_panes=ws.cell(hr+1,3 if n>6 else 2); last=hr+s['rows']
        assert s.get('hr',hr)==hr; rows=dd.get('rows',[])
        for k in range(s['rows']):
            q=hr+1+k; ex=rows[k] if k<len(rows) else []; j=0
            for i,c in enumerate(s['cols'],1):
                t=c[2] if len(c)>2 else None; nf=None; f=None
                if isinstance(t,tuple): f,nf=t
                elif isinstance(t,str) and t.startswith('='): f=t
                elif isinstance(t,str): nf=t
                if f: v=f.replace('{r}',str(q)).replace('{h}',str(hr)).replace('{first}',str(hr+1)).replace('{last}',str(last))
                else: v=ex[j] if j<len(ex) else None; j+=1
                put(ws,(q,i),v,ft(9.5,False,INK if f or not ex else '0000FF'),('EEF3F4' if f else (ZEB if k%2 else None)),CEN if (nf or f or isinstance(t,list)) else None,FMT.get(nf,nf) if nf else None)
        for i,c in enumerate(s['cols'],1):
            t=c[2] if len(c)>2 else None; rg=f'{CL(i)}{hr+1}:{CL(i)}{last}'
            if isinstance(t,list):
                x='"'+','.join(t)+'"'; assert len(x)<=257 and all(',' not in y for y in t),(bk['code'],c[0],len(x))
                dv=DataValidation(type='list',formula1=x,allow_blank=True); dv.error='اختر قيمة من القائمة'; dv.errorTitle='قيمة غير مدرجة'
            elif t=='d': dv=DataValidation(type='date',operator='greaterThan',formula1='36526',allow_blank=True); dv.error='أدخل تاريخاً صحيحاً'; dv.errorTitle='تاريخ'
            elif t in('n','p','i'): dv=DataValidation(type='decimal',operator='between',formula1='-999999999',formula2='999999999',allow_blank=True); dv.error='أدخل رقماً'; dv.errorTitle='رقم'
            else: continue
            dv.showErrorMessage=True; ws.add_data_validation(dv); dv.add(rg)
        for fml,col in (s['flag'] or []): ws.conditional_formatting.add(f'A{hr+1}:{CL(n)}{last}',FormulaRule(formula=[fml.replace('{r}',str(hr+1))],fill=PatternFill('solid',bgColor=col,fgColor=col)))
        ws.auto_filter.ref=f'A{hr}:{CL(n)}{last}'; page(ws,n,last,hr)
    # تعليمات
    head(wi,bk,'تعليمات الاستخدام',4,'ورقة داخلية: تُحذف أو تُخفى قبل مشاركة السجل مع العميل.')
    for i,w in enumerate((30,34,40,36),1): wi.column_dimensions[CL(i)].width=w
    r=5
    def line(k,v):
        nonlocal r
        put(wi,(r,1),k,ft(10,True,PET),LIGHT); wi.merge_cells(start_row=r,start_column=2,end_row=r,end_column=4); put(wi,(r,2),v)
        for c in (3,4): wi.cell(r,c).border=BR
        wi.row_dimensions[r].height=max(22,17*(len(str(v))//105+1)); r+=1
    line('الغرض',bk['purpose']); line('القسم',bk['dept']); line('المسؤول عن التعبئة',bk['filler']); line('المعتمد أو المراجع',bk['approver']); line('وقت الاستخدام',bk['when']); line('المرحلة',bk['stage'])
    line('مفتاح الألوان','الأزرق على خلفية صفراء = مدخلات أعلى الورقة. الخلايا البيضاء = تعبئة. الخلايا الرمادية = معادلات لا تُعدّل.')
    line('الخط','يستخدم الملف خط Cairo. لا يدعم Excel تضمين الخطوط؛ ثبّت الخط من مجلد «الخطوط» المرفق ليظهر كما صُمم.')
    line('الأمان','لا تكتب كلمات مرور أو مفاتيح API أو بيانات بطاقات في أي خلية.')
    for x in bk['notes']: line('ملاحظة',x)
    for s in bk['sheets']:
        if 'summary' in s: continue
        r+=1; wi.merge_cells(start_row=r,start_column=1,end_row=r,end_column=4); put(wi,(r,1),f"ورقة «{s['name']}» – شرح الأعمدة وصف مثال (بيانات افتراضية)",ft(11,True,'FFFFFF'),PET); r+=1
        for i,h in enumerate(('العمود','نوع الإدخال','مثال','القيم المتاحة'),1): put(wi,(r,i),h,ft(9.5,True,'FFFFFF'),MID,CEN)
        r+=1
        for c in s['cols']:
            t=c[2] if len(c)>2 else None
            ty='معادلة – لا تُعدّل' if isinstance(t,tuple) or (isinstance(t,str) and t.startswith('=')) else 'قائمة منسدلة' if isinstance(t,list) else {'d':'تاريخ (سنة/شهر/يوم)','n':'مبلغ بالريال','i':'رقم','p':'نسبة مئوية','t':'تاريخ ووقت'}.get(t,'نص')
            put(wi,(r,1),c[0],ft(9.5,True)); put(wi,(r,2),ty,ft(9.5)); put(wi,(r,3),c[3] if len(c)>3 else '–',ft(9.5,c='0000FF'),al=Alignment(horizontal='right',vertical='center',wrap_text=True,readingOrder=2)); put(wi,(r,4),' / '.join(t) if isinstance(t,list) else '–',ft(8.5,c='5B6B70')); r+=1
    page(wi,4,r-1,land=False); wi.freeze_panes='A4'
    # تفتح على أول سجل
    wb.active=1; 
    for i,ws in enumerate(wb.worksheets): ws.sheet_view.tabSelected=(i==1); ws.sheet_properties.tabColor=GREY if i==0 else PET
    wb.properties.title=f"{bk['code']} - {fix(bk['title'])}"; wb.properties.creator=''; os.makedirs(os.path.dirname(path),exist_ok=True); wb.properties.creator='[اسم الشركة]'; wb.save(path)
