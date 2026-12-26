# -*- coding: utf-8 -*-
import os,sys,glob,shutil,subprocess,json,re,zipfile,datetime as dt
import engine,engine_x
from engine import write_docx,DOCS,fix,NOTE,H,P,T,L,Fill
import c_01,c_02a,c_02b,c_03,c_04,c_05,c_06,c_07,c_08,c_x,c_gen,c_ex
from c_gen import *
from engine_x import *
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE); TMP=os.environ.get('KITTMP','/tmp/kit')
RC=glob.glob('/root/.claude/skills/synced/*/xlsx/scripts/recalc.py')[0]
FULL=os.environ.get('VERIFIED','')
gen04('',f'تاريخ البحث والتحقق: **{VDATE}**. عمود «التحقق» يبين درجته: **النص الأصلي** يعني أن الصفحة أو الوثيقة الرسمية فُتحت وطوبقت عليها المواد المستخدمة. و**مقتطف بحث** يعني الاعتماد على مقتطف من الصفحة الرسمية في نتائج البحث، لأن موقعها لم يستجب من بيئة الإعداد (ومنها هيئة الخبراء ووزارة التجارة والمركز السعودي للأعمال). ويلزم المختص فتح هذه النصوص قبل الاعتماد.')
slug=lambda t: re.sub(r'[\\/:*?"<>|،()]+','',fix(t)).strip().replace(' ','-')
fold={p:f for p,f,_ in PK}
order=lambda c:(['GEN']+[p for p,_,_ in PK]).index(c.split('-')[0]).__str__().zfill(2)+c
for d in DOCS+BOOKS:
    d['folder']=d['folder'] or fold[d['code'].split('-')[0]]; d['base']=f"{d['code']}_{slug(d['title'])}"
for d in list(DOCS): 
    if not d['guide'] and not d['code'].startswith('GEN'): print('بلا تعليمات',d['code'])
gds=[guide_doc(p,f,n,sorted([d for d in DOCS+BOOKS if d['code'].startswith(p+'-')],key=lambda d:d['code'])) for p,f,n in PK]
for g in gds: g['base']=f"{g['code']}_تعليمات-التعبئة-داخلي"
ALL=sorted(DOCS+gds,key=lambda d:order(d['code'])); BYC={d['code']:d for d in ALL+BOOKS}; assert len(BYC)==len(ALL)+len(BOOKS)
cov=coverage()
for c in cov:
    for k in c[5]: assert k in BYC,k
nW=len([d for d in DOCS if not d['code'].startswith('GEN')]); nX=len(BOOKS); nM=sum(1 for c in cov if 'مدمج' in c[6])
b7=[H('ما أُنجز'),T(['البند','العدد'],[['قوالب Word قابلة للتعديل، ولكل منها PDF',str(nW)],['سجلات Excel',str(nX)],['ملفات تعليمات داخلية، واحد لكل حزمة',str(len(gds))],['بنود الطلب المغطاة في الحزم العشر',f'{len(cov)} من {len(cov)}، منها {nM} مدمجة في سجل مشترك'],['مستندات المثال المعبأ','8 مستندات وخريطة وسجل مالي']],[4,2]),
 P('التفاصيل بنداً بنداً في GEN-06، والروابط في GEN-01.'),H('الفحوص المنفذة'),L('التحقق من بنية كل ملفات Word.','تصدير PDF من ملف Word نفسه، والتأكد من تضمين خط Cairo في كل ملف.','إعادة حساب كل معادلات Excel دون أخطاء، واختبارها ببيانات تجريبية.','مطابقة كل الرموز المشار إليها داخل المستندات مع ملفات موجودة.','فحص التنوين، واتجاه الكتابة، والجداول، وتماسك جداول التوقيع في PDF.','مراجعة بنود الملكية: منتجات الشركة وتخصيصاتها العامة مرخصة لا منقولة الملكية.'),
 H('حدود يجب معرفتها'),L('العقود مسودات مهنية غير معتمدة رسمياً، ولم يراجعها محامٍ.','طوبق نظام العمل ولائحة حماية البيانات ولائحة نقلها ودليل الفواتير على نصوصها الأصلية. أما أنظمة الشركات والتجارة الإلكترونية والسجل التجاري وحقوق المؤلف فاعتُمد فيها على مقتطفات من الصفحات الرسمية، بحسب GEN-04.','مربعات الاختيار ☐ ☒ تظهر بخط رموز بديل، لأن خط Cairo لا يتضمنها؛ وبقية النصوص بخط Cairo.','لا يتيح Excel تضمين الخطوط، فيلزم تثبيت خط Cairo المرفق. ولا توجد نسخ PDF من سجلات Excel لأنها أدوات عمل.','عُرضت الملفات واختُبرت عبر LibreOffice، ولم تُفتح في Microsoft Word أو Excel.','القوالب لا تنفذ الفوترة الإلكترونية ولا توثيق العقود في قوى.'),
 H('ما يحتاج مراجعة متخصصة'),T(['المختص','المستندات','نقاط التركيز'],[
 ['محامٍ مرخص','COR-05، COR-08، COR-12، SAL-05، SAL-09 إلى SAL-22، MKT-19، HR-06، HR-07','الملكية ونقل الحقوق، سقف المسؤولية، الإنهاء، التخارج، عدم المنافسة، جهة النزاع'],
 ['محاسب أو مستشار ضريبي','FIN-02، FIN-06، FIN-14، COR-10','التسجيل الضريبي، الفوترة الإلكترونية، راتب الشريك والسكن، ميزانية إعلان تدفعها الشركة'],
 ['مختص موارد بشرية','HR-02، HR-04، HR-05، HR-12، SAL-19','نوع العلاقة، قوى، التأمينات، المهن'],
 ['مختص خصوصية','SAL-20، SEC-03، SEC-04، SEC-06، SEC-07، SEC-09','المسوغات، النقل، مدد الاحتفاظ، الإشعارات'],
 ['جهات الترخيص','COR-01، SAL-12، MKT-14، MKT-19','ترخيص الدعاية والإعلان، موثوق، التخفيضات']],[1.4,2.8,3]),
 H('الخطوة التالية'),P('أكمل القرارات ذات الأولوية في GEN-05، ثم افتح GEN-03.')]
g7=G('GEN-07','ملخص التسليم والمراجعات المطلوبة','Delivery Summary',b7,'ما أُنجز فعلياً وحدوده','عند استلام الحقيبة'); g7['base']='GEN-07_'+slug(g7['title']); ALL.append(g7); BYC['GEN-07']=g7
def path(d,ext): return os.path.join(ROOT,d['folder'],('PDF' if ext=='pdf' else ''),d['base']+'.'+ext)
def lonesign(p):
    pg=subprocess.run(['pdftotext','-layout',p,'-'],capture_output=True,text=True).stdout.split('\f')[:-1]
    for x in pg[1:]:
        l=[y.strip() for y in x.splitlines() if y.strip()][1:]
        if any('التوقيع' in y and len(re.sub(r'\W','',y))<22 for y in l[:2]) and not any('ملاحقه' in y for y in l[:2]): return True
    return False
def clean():
    for n in os.listdir(ROOT):
        if re.match(r'\d\d-',n) or n=='الخطوط' or n.endswith('.zip'): 
            q=os.path.join(ROOT,n); shutil.rmtree(q) if os.path.isdir(q) else os.remove(q)
def simple(pth,code,title,note,heads,widths,rows,links=(),lists={},extra=None):
    wb=Workbook(); ws=wb.active; ws.title=title[:28]; bk=dict(code=code,purpose=note); n=len(heads); head(ws,bk,title,n,note)
    put(ws,(2,1),f'{code}  |  الإصدار {VERSION}  |  {ISSUE}',ft(9,c=PET),LIGHT,bd=False)
    for i,(h,w) in enumerate(zip(heads,widths),1): put(ws,(5,i),h,ft(9.5,True,'FFFFFF'),MID,CEN); ws.column_dimensions[CL(i)].width=w
    ws.row_dimensions[5].height=30
    for k,r in enumerate(rows):
        q=6+k
        for i,v in enumerate(r,1):
            f=ft(9.5); 
            if isinstance(v,tuple): c=put(ws,(q,i),v[0],ft(9.5,c='0563C1',u='single'),ZEB if k%2 else None,CEN); c.hyperlink=v[1]; c.font=ft(9.5,c='0563C1',u='single')
            else: put(ws,(q,i),v,ft(9.5,i==1),ZEB if k%2 else None)
        ln=max((len(str(v if not isinstance(v,tuple) else v[0]))/(widths[i]*1.05) for i,v in enumerate(r)),default=1); ws.row_dimensions[q].height=max(22,18*(int(ln)+1))
    for i,l in lists.items(): dv=DataValidation(type='list',formula1='"'+','.join(l)+'"',allow_blank=True); ws.add_data_validation(dv); dv.add(f'{CL(i)}6:{CL(i)}{5+len(rows)+20}')
    ws.freeze_panes='C6'; ws.auto_filter.ref=f'A5:{CL(n)}{5+len(rows)}'; page(ws,n,5+len(rows),5); ws.sheet_properties.tabColor=PET
    wb.properties.creator=''; wb.properties.title=code; os.makedirs(os.path.dirname(pth),exist_ok=True); wb.properties.creator='[اسم الشركة]'; wb.save(pth)
def main():
    clean(); os.makedirs(TMP,exist_ok=True)
    for d in ALL: write_docx(d,path(d,'docx'))
    for b in BOOKS: write_book(b,path(b,'xlsx'),{'الالتزامات':{'rows':c_x.SEED13}} if b['code']=='COR-13' else None)
    # المثال
    exb=[]
    m=dict(code='EX-00',title='خريطة دورة العميل الافتراضية',en='Demo Cycle Map',body=[NOTE('**كل الأسماء والمبالغ والمدد افتراضية بالكامل.** لا تمثل عميلاً حقيقياً أو سعراً مقترحاً. القوالب الأصلية بقيت فارغة في مجلداتها.'),H('التسلسل'),T(['م','المستند','الرقم','التاريخ','قيمة العقد','دوره في الربط'],c_ex.MAP,[.4,1.5,1.5,1.2,1,3]),H('مطابقة المبالغ'),T(['البيان','المبلغ (ريال)'],[['قيمة العرض بعد الخصم','9,000'],['طلب التغيير CR-DEMO-01','1,200'],['القيمة المعدلة','10,200'],['المسدد: الدفعة 1 + الدفعة 2','7,200'],['المتبقي بالمطالبة CLM-DEMO-03','3,000']],[3,1.5]),P('لاحظ في نطاق العمل: انتقلت ملكية البنرات وحدها بعد السداد، وبقي القالب وتخصيصاته ملكاً للشركة بترخيص غير حصري. ولم يدرج المثال العقد والعرض الفني ومحضري PRJ-16 وPRJ-17، وأشار إليها فقط.')],purpose='',dept='',filler='',approver='',when='',stage='',kind='مثال',client=False,sign='',guide=[],ref=False,land=False,cover=True,folder=XF,base='EX-00_خريطة-الدورة')
    write_docx(m,path(m,'docx')); exb.append(m)
    for code,s,f in c_ex.EX:
        d=dict(BYC[code]); d['folder']=XF; d['base']=f'EX-{s}_{code}'; write_docx(d,path(d,'docx'),f)
        un=[k for k in f.f if ('f',k) not in f.used]+[k for k in f.t if k!='sign' and ('t',k) not in f.used]; assert not un,(code,un); exb.append(d)
    D_=lambda s: dt.datetime.strptime(s,'%Y/%m/%d')
    fb=[b for b in BOOKS if b['code']=='FIN-05'][0]; fx=os.path.join(ROOT,XF,'EX-9_سجل-العقد-والدفعات_FIN-05.xlsx')
    write_book(dict(fb,title='مثال افتراضي – '+fb['title']),fx,{'العقود':{'rows':[['CON-DEMO-01','متجر واحة المثال (افتراضي)','ترخيص منتج',D_('2027/01/12'),D_('2027/01/17'),D_('2027/02/23'),9000,1200,None,'ساري']]},'الدفعات والفواتير':{'rows':[[1,'CON-DEMO-01','دفعة البدء','توقيع العقد',D_('2027/01/12'),'CLM-DEMO-01','INV-DEMO-01',3600,0,3600,'RV-DEMO-01',D_('2027/01/13'),'مدفوع'],[2,'CON-DEMO-01','التصميم والتهيئة','MS-DEMO-02',D_('2027/01/31'),'CLM-DEMO-02','INV-DEMO-02',3600,0,3600,'RV-DEMO-02',D_('2027/02/02'),'مدفوع'],[3,'CON-DEMO-01','التسليم النهائي + CR-DEMO-01','HO-DEMO-01',D_('2027/03/02'),'CLM-DEMO-03','INV-DEMO-03',3000,0,None,None,None,'مستحق']]}})
    # الفهرس والقرارات والتغطية
    rel=lambda p:os.path.relpath(p,os.path.join(ROOT,GF)).replace(os.sep,'/')
    lnk=lambda t,p:(t,rel(p))
    gx=[('GEN-01','الفهرس الرئيسي','الوصول إلى كل ملف'),('GEN-05','سجل الحقول والقرارات المطلوبة','استكمال ما تركته الحقيبة للشركة'),('GEN-06','سجل الإنجاز والتغطية','مطابقة المطلوب مع المنجز')]
    rows=[]; items=[(d,'docx') for d in ALL]+[(b,'xlsx') for b in BOOKS]
    for c,t,p in gx: items.append((dict(code=c,title=t,purpose=p,dept='الإدارة',filler='مدير الشركة' if c=='GEN-05' else '–',approver='مدير الشركة',when='عند البدء ثم عند الحاجة',stage='أساسي',kind='سجل',fmt='Excel',sign='لا يلزم',folder=GF,base=f'{c}_{slug(t)}'),'xlsx'))
    for d,e in sorted(items,key=lambda x:order(x[0]['code'])):
        rows.append([d['code'],d['title'],d['purpose'],d['dept'],d['filler'],d['approver'],d['when'],d['stage'],{'نموذج':'نموذج جاهز للتعبئة','مسودة':'مسودة للمراجعة القانونية','سياسة':'سياسة للاعتماد الداخلي','دليل':'دليل','سجل':'سجل جاهز للتعبئة'}[d['kind']],d['sign'] or 'لا يلزم',d['fmt'],lnk('فتح '+('Word' if e=='docx' else 'Excel'),path(d,e)),lnk('فتح PDF',path(d,'pdf')) if e=='docx' else '–'])
    for p,n,i,t,c,codes,nt in cov:
        if 'مدمج' in nt: k=BYC[codes[0]]; rows.append([c,t,nt,k['dept'],k['filler'],k['approver'],k['when'],k['stage'],'مدمج في '+codes[0],'لا يلزم','Excel',lnk('فتح Excel',path(k,'xlsx')),'–'])
    for d in exb: rows.append(['مثال',d['title'],'مثال معبأ ببيانات افتراضية','تدريب','–','–','للتعلم فقط','مثال','مثال افتراضي','–','Word + PDF',lnk('فتح Word',path(d,'docx')),lnk('فتح PDF',path(d,'pdf'))])
    rows.append(['مثال','سجل العقد والدفعات','مثال معبأ مرتبط بالدورة','تدريب','–','–','للتعلم فقط','مثال','مثال افتراضي','–','Excel',lnk('فتح Excel',fx),'–'])
    g=lambda c:os.path.join(ROOT,GF,[f'{a}_{slug(t)}' for a,t,_ in gx if a==c][0]+'.xlsx')
    simple(g('GEN-01'),'GEN-01','الفهرس الرئيسي','رشّح بعمود «المرحلة»: أساسي من البداية، أو عند الحاجة، أو التوسع. الروابط نسبية؛ أبقِ المجلدات كما هي بعد فك الضغط.',['الرمز','اسم النموذج','الغرض','القسم','المسؤول عن التعبئة','المعتمد','وقت الاستخدام','المرحلة','الحالة والنوع','الاعتماد المطلوب','الصيغة','ملف التعديل','PDF'],[10,34,34,14,20,20,28,12,20,24,12,12,11],rows)
    simple(g('GEN-05'),'GEN-05','سجل الحقول والقرارات المطلوبة','قرارات لم تُفترض في الحقيبة، ويجب أن تستكملها الشركة قبل الاستخدام.',['م','القرار أو البيان','لماذا يهم؟','أين يُستخدم؟','صاحب القرار','الأولوية','القرار المعتمد','التاريخ','الحالة'],[6,42,34,28,22,18,32,13,14],[[i,*r,'','','مفتوح'] for i,r in enumerate(c_gen.DEC,1)],lists={9:['مفتوح','قيد الدراسة','معتمد','لا ينطبق']})
    simple(g('GEN-06'),'GEN-06','سجل الإنجاز والتغطية','كل بند ورد في الطلب، ومكان تنفيذه. يسمح باستكمال أي تحديث دون تكرار.',['الحزمة','رقم البند','المطلوب','الرمز','ملفات التنفيذ','طريقة التنفيذ','الصيغة','الحالة','مراجعة لازمة','إصدار','ملاحظات التحديث'],[24,9,44,11,30,44,14,12,24,9,28],[[n,i,t,c,'، '.join(codes),nt,' / '.join(sorted({BYC[k]['fmt'] for k in codes})),'منجز','قانونية قبل التوقيع' if any(BYC[k]['kind']=='مسودة' for k in codes) else ('اعتماد داخلي' if any(BYC[k]['kind']=='سياسة' for k in codes) else 'تخصيص الشركة'),VERSION,''] for p,n,i,t,c,codes,nt in cov])
    # حساب
    for f in glob.glob(ROOT+'/*/*.xlsx'):
        j=json.loads(subprocess.run(['python3',RC,f,'90'],capture_output=True,text=True).stdout or '{}'); 
        if j.get('status')!='success' and 'No formulas' not in str(j): print('XLSX',os.path.basename(f),j)
    # PDF
    for fo in sorted({d['folder'] for d in ALL+exb}):
        fs=glob.glob(os.path.join(ROOT,fo,'*.docx')); out=os.path.join(ROOT,fo,'PDF'); os.makedirs(out,exist_ok=True)
        r=subprocess.run(['soffice','--headless','--convert-to','pdf','--outdir',out,*fs],capture_output=True,text=True,timeout=560)
        for f in fs:
            if not os.path.exists(os.path.join(out,os.path.basename(f)[:-4]+'pdf')): print('لا PDF',f,r.stderr[-300:])
    # توقيع منفرد في صفحة: ضغط ارتفاع الصفوف ثم إضافة عبارة ربط
    for stage in (engine.COMPACT,engine.STANDSIGN):
        lone=[d for d in ALL+exb if lonesign(path(d,'pdf'))]
        if not lone: break
        fills={'EX-'+s+'_'+c:f for c,s,f in c_ex.EX}
        stage|={d['code'] for d in lone}; again=[d for d in ALL+exb if d['code'] in stage]
        for d in again: write_docx(d,path(d,'docx'),fills.get(d['base']))
        for fo in {d['folder'] for d in again}: subprocess.run(['soffice','--headless','--convert-to','pdf','--outdir',os.path.join(ROOT,fo,'PDF'),*[path(d,'docx') for d in again if d['folder']==fo]],capture_output=True,timeout=300)
        print('توقيع منفرد عولج',len(lone))
    fd=os.path.join(ROOT,'الخطوط'); os.makedirs(fd,exist_ok=True)
    for n in('Cairo-Regular.ttf','Cairo-Bold.ttf','OFL.txt'): shutil.copy(os.path.join(HERE,'fonts',n),fd)
    print('Word',len(ALL)+len(exb),'قوالب',nW,'Excel',nX,'بنود',len(cov),'مدمج',nM)
def pack():
    z=os.path.join(ROOT,'حقيبة-التأسيس-والتشغيل_v1.0.zip')
    if os.path.exists(z): os.remove(z)
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as q:
        for dp,dn,fn in os.walk(ROOT):
            if '_build' in dp: continue
            for f in sorted(fn):
                p=os.path.join(dp,f)
                if not f.endswith('.zip'): q.write(p,'حقيبة-التأسيس-والتشغيل/'+os.path.relpath(p,ROOT))
    print(z,os.path.getsize(z)//1024,'KB')
if __name__=='__main__': 
    if 'zip' not in sys.argv: main()
    pack()
