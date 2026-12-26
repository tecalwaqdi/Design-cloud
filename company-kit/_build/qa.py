# -*- coding: utf-8 -*-
"""فحص آلي: بنية Word، خط Cairo، المراجع، التنوين، الصفحات، الروابط، حقول المثال."""
import glob,os,re,subprocess,zipfile,sys
from concurrent.futures import ThreadPoolExecutor as TP
from openpyxl import load_workbook
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V=glob.glob('/root/.claude/skills/synced/*/docx/scripts/office/validate.py')[0]
dx=sorted(glob.glob(R+'/[0-9]*/*.docx')); pf=sorted(glob.glob(R+'/[0-9]*/PDF/*.pdf')); xl=sorted(glob.glob(R+'/[0-9]*/*.xlsx'))
sh=lambda *a:subprocess.run(a,capture_output=True,text=True).stdout
b=os.path.basename; n4=TP(4)
bad=[(b(f),o[-200:]) for f,o in zip(dx,n4.map(lambda f:sh('python3',V,f),dx)) if 'PASSED' not in o]; print('docx',len(dx),'غير سليم',bad[:5],len(bad))
def pdf(f):
    fo=sh('pdffonts',f); names={l.split()[0].split('+')[-1] for l in fo.splitlines()[2:]}; t=sh('pdftotext','-layout',f,'-'); pg=t.split('\f')[:-1]
    ink=[len(re.sub(r'\s','',p)) for p in pg]; return names,len(pg),ink,('no' in [l.split()[-5] for l in fo.splitlines()[2:]]),t
P=dict(zip(pf,n4.map(pdf,pf))); print('pdf',len(pf),'صفحات',sum(p[1] for p in P.values()))
print('خطوط',set().union(*[p[0] for p in P.values()]),'بلا Cairo',[b(f) for f,p in P.items() if not any('Cairo' in x for x in p[0])],'غير مضمن',[b(f) for f,p in P.items() if p[3]])
print('صفحة أخيرة قليلة:',[(b(f)[:12],p[1],p[2][-1]) for f,p in P.items() if p[1]>1 and p[2][-1]<230])
print('صفحات وسطى قليلة:',[(b(f)[:12],i+1,x) for f,p in P.items() for i,x in enumerate(p[2][:-1]) if x<330])
def body(p): return [l.strip() for l in p.splitlines() if l.strip()][1:-1]
for f,p in P.items():
    pp=[body(x) for x in p[4].split('\f')[:-1]]
    for i,x in enumerate(pp):
        if x and i<len(pp)-1 and re.match(r'البند\W*\d+',x[-1]) and len(x[-1])<90: print('عنوان يتيم',b(f)[:30],i+1)
        if i and x and 'التوقيع' in x[0] and len(re.sub(r'\W','',x[0]))<22: print('توقيع منفرد',b(f)[:30],i+1)
txt={}
for f in dx:
    z=zipfile.ZipFile(f).read('word/document.xml').decode(); txt[f]=re.sub(r'<[^>]+>','',re.sub(r'</w:p>','\n',z))
for f in xl: txt[f]='\n'.join(str(c.value) for w in load_workbook(f).worksheets for r in w.iter_rows() for c in r if c.value is not None)
codes={re.match(r'[A-Z]+-\d+[A-F]?',b(f)).group() for f in dx+xl if not b(f).startswith('EX')}
merged={'OPS-10','OPS-13','OPS-16','MKT-09','SEC-05'}; base={c.rstrip('ABCDEF') for c in codes}
for f,t in txt.items():
    m={c for c in re.findall(r'\b(?:COR|SAL|PRJ|OPS|MKT|INT|FIN|HR|SEC|AIA|GEN)-\d\d[A-F]?(?![\dA-Za-z])',t) if c not in codes and c not in base and not (c in merged and ('GEN-01' in f or 'GEN-06' in f))}
    if m: print('مرجع مفقود',b(f),m)
    w=re.findall(r'\S*ًا\b|\S*[\u064B]ا\S*',t)
    if w: print('تنوين',b(f),w[:5])
    for x in ('✔','✘','—','اا'): 
        if x in t: print('رمز',x,b(f))
    if '99-' in f and '.docx' in f and re.search(r'\[[^\]]+\]',t): print('حقل متبقٍ',b(f),re.findall(r'\[[^\]]+\]',t)[:8])
for w in load_workbook(glob.glob(R+'/00*/GEN-01*')[0]).worksheets:
    L=[c.hyperlink.target for r in w.iter_rows() for c in r if c.hyperlink]; print('روابط',len(L),'مكسور',[l for l in L if not os.path.exists(os.path.join(R,'00-ابدأ-من-هنا',l))][:3])
