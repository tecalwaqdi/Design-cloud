import sys; sys.path.insert(0,'pylib')
import cv2, numpy as np, json
f=cv2.imread('facade.png'); d=cv2.imread('dusk.png'); side=cv2.imread('side.jpg')
# car
c=cv2.imread('car.png',-1); a=np.zeros(c.shape[:2],np.uint8)
P=np.array([[30,110],[30,95],[60,78],[130,67],[205,64],[255,36],[300,23],[370,21],[430,29],[485,51],[540,59],[598,63],[601,85],[608,110],[608,146],[590,156],[540,162],[190,170],[110,166],[26,160]])
cv2.fillPoly(a,[P],255); cv2.circle(a,(150,142),42,255,-1); cv2.circle(a,(494,142),42,255,-1)
a=np.maximum(cv2.erode(a,np.ones((3,3))),c[...,3]); a[176:]=0; c[...,3]=cv2.GaussianBlur(a,(3,3),0); cv2.imwrite('car.png',c)
# windows
wins=[]; idm=np.zeros((980,1100),np.uint8); full=np.zeros_like(idm)
for r,(t,b) in enumerate([(255,341),(396,484),(537,626),(678,768)]):
    for x0,x1,p in [(248,307,0),(478,537,1),(682,741,0),(826,884,1),(970,1028,1)]:
        wins.append([x0,x1,t,b-(12 if p else 0),4-r])
for x0,x1 in [(545,604),(682,741),(826,884),(970,1028)]: wins.append([x0,x1,124,191,5])
for i,(x0,x1,t,b,_) in enumerate(wins): idm[t:b,x0:x1]=i+1
for t in (254,396,537,678):
    for x0,x1 in [(395,407),(595,612)]: idm[t:t+86,x0:x1]=99
wood=0
g=np.zeros((980,1100),np.float32); core=g.copy(); yy,xx=np.mgrid[0:980,0:1100].astype(np.float32)
def hs(x0,x1,y,fall):
    inx=(xx>=x0)&(xx<=x1); dy=yy-y; e=np.where((dy>=-1)&inx,np.exp(-dy/fall),0); np.maximum(g,e,out=g); core[(abs(dy)<2.5)&inx]=1
for y in (238,379,521,662): hs(417,580,y,22); hs(761,1066,y,22)
hs(122,385,163,20)
e=np.where((xx>=121)&(xx<=230)&(yy>=162)&(yy<=768),np.exp(-(xx-122)/20),0); g=np.maximum(g,e); core[162:768,120:125]=1
e=np.where((xx>=121)&(xx<=230)&(yy<=767)&(yy>=600),np.exp(-(767-yy)/20),0); g=np.maximum(g,e); core[763:768,121:229]=1
hsv=cv2.cvtColor(cv2.resize(f,(1100,980),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2HSV).astype(int)
f1=cv2.resize(f,(1100,980),interpolation=cv2.INTER_AREA).astype(int)
gr=((f1[...,1]-f1[...,0])>8)&((f1[...,1]-f1[...,2])>-6)
band=np.zeros_like(gr)
for t in (310,452,578,732): band[t:t+58 if t!=578 else 645,416:581]=1; band[t:t+58 if t!=578 else 645,760:1070]=1
pl=cv2.GaussianBlur(cv2.morphologyEx((gr&band).astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((5,5))),(3,3),0)
g[pl>120]*=.6
cv2.imwrite('mask.png',np.dstack([(np.clip(g,0,1)*255).astype(np.uint8),(core*255).astype(np.uint8),idm])) # B glow,G core,R id
fp=np.dstack([f,cv2.resize(pl,(2200,1960))]); cv2.imwrite('plants.png',fp[600:1600])
# side: ids + warm glow
sid=np.zeros((672,620),np.uint8); sw=[]
for r,(t,b) in enumerate([(118,216),(260,352),(400,494),(546,638)]):
    for x0,x1 in [(12,69),(200,244),(334,381),(511,614)]: sw.append(1); sid[t:b,x0:x1]=40+len(sw)
s1=cv2.resize(side,(620,672),interpolation=cv2.INTER_AREA).astype(int); warm=np.clip(((s1[...,2]-s1[...,0])-45)/70,0,1)*(sid==0)*np.clip((s1.max(2)-120)/90,0,1)
sg=np.zeros((672,620)); 
for x0,x1,y0,y1 in [(70,112,170,216),(245,322,160,208),(446,500,150,205),(138,180,310,354),(446,500,430,492),(70,112,490,536),(138,180,620,672),(446,500,610,672),(245,310,540,662),(295,350,0,85)]: sg[y0:y1,x0:x1]=1
sg=cv2.GaussianBlur(sg*warm,(5,5),0); 
cv2.imwrite('smask.png',np.dstack([(sg*255).astype(np.uint8),np.zeros_like(sid),sid]))
# trees
t=d[1040:1790,0:230]; l=t.max(2).astype(float); m=(np.clip((110-l)/25,0,1)*255).astype(np.uint8); m=cv2.GaussianBlur(cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5))),(3,3),0); cv2.imwrite('tree.png',np.dstack([t,m]))
# logo
im=cv2.imread('/root/.claude/uploads/febdc0af-d07f-5286-9900-79d594f01d00/433d2920-image.jpg',0).astype(float)
al=lambda x:np.clip((x-52)/180,0,1)
L=(al(im[222:885,355:925])*255).astype(np.uint8); L=cv2.resize(L,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); cv2.imwrite('logo.png',np.dstack([np.full_like(L,255)]*3+[L]))
Q=(np.clip((im[1055:1208]-40)/130,0,1)*255).astype(np.uint8); Q=cv2.resize(Q,None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC); cv2.imwrite('pattern.png',np.dstack([np.full_like(Q,255)]*3+[Q]))
json.dump(wins,open('wins.json','w')); print(len(wins),len(sw))
o=cv2.imread('mask.png'); o[...,2]=np.where(o[...,2]>0,200,0); cv2.imwrite('p.png',np.hstack([cv2.resize(cv2.addWeighted(f1.astype(np.uint8),.5,o,.6,0),(880,784)),cv2.resize(np.where(cv2.imread('smask.png')>0,220,s1.astype(np.uint8)).astype(np.uint8),(723,784)),cv2.resize(cv2.merge([pl]*3),(880,784))]))
