import sys; sys.path.insert(0,'pylib')
import cv2, numpy as np
f=cv2.imread('facade.png'); d=cv2.imread('dusk.png')
src=np.float32([[112,196],[690,50],[690,845],[112,843]])*2
W,H=1240,1344
side=cv2.warpPerspective(d,cv2.getPerspectiveTransform(src,np.float32([[0,0],[W,0],[W,H],[0,H]])),(W,H),flags=cv2.INTER_CUBIC)
cv2.imwrite('side.jpg',side,[1,94]); cv2.imwrite('facade.jpg',f,[1,95])
# السيارة
x0,y0,x1,y1=1380,1780,2010,1960; c=f[y0:y1,x0:x1].copy()
m=np.full(c.shape[:2],cv2.GC_PR_BGD,np.uint8)
hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV); red=((hsv[...,0]<8)|(hsv[...,0]>172))&(hsv[...,1]>130)&(hsv[...,2]>60)
m[red]=cv2.GC_FGD; m[:12]=0; m[:, :14]=0; m[:, -14:]=0
bg=np.zeros((1,65));fg=np.zeros((1,65)); cv2.grabCut(c,m,None,bg,fg,6,cv2.GC_INIT_WITH_MASK)
a=np.where((m==1)|(m==3),255,0).astype(np.uint8)
n,l,s,_=cv2.connectedComponentsWithStats(a); a=np.where(l==1+np.argmax(s[1:,4]),255,0).astype(np.uint8)
a=cv2.GaussianBlur(cv2.morphologyEx(a,cv2.MORPH_CLOSE,np.ones((9,9))),(3,3),0)
cv2.imwrite('car.png',np.dstack([c,a]))
g=np.full_like(c,(0,200,0)); k=a[...,None]/255; prev=(c*k+g*(1-k)).astype(np.uint8)
s=cv2.resize(side,(620,672)); o=np.zeros((900,1300,3),np.uint8); o[:672,:620]=s; o[:180,640:640+630]=prev; o[200:380,640:1270]=c
z=f[1080:1500,960:1600]; o[400:820,640:1280]=z; cv2.imwrite('p.png',o)
