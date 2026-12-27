import sys,subprocess; sys.path.insert(0,'pylib'); import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;D=33;N=SR*D;rng=np.random.default_rng(3)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
M=load('music.mp3');V=load('vo2.mp3').mean(1);C=load('cta.mp3').mean(1) # الجملة الأخيرة «احجز وحدتك» مسجّلة وحدها
def onset(t):
    x=M.mean(1);a=int((t-.6)*SR);h=240;e=np.array([np.sqrt((x[a+i*h:a+i*h+h*4]**2).mean()) for i in range(240)]);d=e[4:]-e[:-4];return a/SR+(np.argmax(d)+3)*h/SR
for t in (7.5,11.5,15.5,19.5,23.2,27.2,31.1,35.1,39.1): print(t,round(onset(t),3),end=' | ')
sfx=np.zeros((N,2))
def add(x,t,g=1,pan=0):
    i=int(t*SR);x=x[:max(0,N-i)];l=np.cos((pan+1)*np.pi/4)*1.41;r=np.sin((pan+1)*np.pi/4)*1.41;sfx[i:i+len(x)]+=np.stack([x*l,x*r],1)*g
T=lambda d:np.arange(int(d*SR))/SR
def bp(x,a,b): return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def lp(x,a): return sosfilt(butter(3,a,'low',fs=SR,output='sos'),x)
nz=lambda d:rng.standard_normal(int(d*SR))
def boom(d=1.6,f=48,k=1):
    t=T(d);p=2*np.pi*np.cumsum(f+70*np.exp(-t*28))/SR;return np.sin(p)*np.exp(-t*3.2)+k*.35*lp(nz(d),900)*np.exp(-t*22)
def whoosh(d,a=300,b=5000,pk=.6):
    t=T(d)/d;n=nz(d);e=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.6);lo,hi=bp(n,a,a*3),bp(n,b/3,b);return (lo*(1-t)+hi*t*.7)*e
def stone(): t=T(.22);return bp(nz(.22),700,3200)*np.exp(-t*42)+.7*np.sin(2*np.pi*150*t)*np.exp(-t*36)
def bell(f,d=1.8): t=T(d);return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*q) for m,a,q in((1,1,3),(2.0,.35,5),(3.01,.12,9)))*np.minimum(1,t/.004)
add(whoosh(2.2,80,900,.8),0,.22)
for i in range(4): add(boom(1.7,46+i*4),.62+i*.42,.62,-.4+i*.27);add(whoosh(.5,300,3500,.8),.2+i*.42,.22,-.4+i*.27)
add(whoosh(1.8,120,1600,.6),4.1,.35)
for f in range(7):
    for j in range(5): add(stone(),3.95+f*.4+j*.085+rng.random()*.03,.26*(.6+.5*rng.random()),rng.uniform(-.7,.7))
    add(boom(.6,70,.5),4.1+f*.4,.24)
add(whoosh(1.0,300,6000,.85),6.65,.34);add(boom(2.6,40),7.5,.55)
def wind(d,g): t=T(d);return bp(nz(d),200,900)*(.6+.4*np.sin(t*1.7))*np.sin(np.pi*np.clip(t/d,0,1))*g
add(wind(4,.07),7.5)
for c in(11.5,15.5,19.5): add(whoosh(.55,300,6000,.8),c-.44,.30);add(boom(1.6,44),c,.32)
for c in(12.95,14.2): add(whoosh(.35,500,7000,.75),c-.26,.2)
for i in range(16): add(bell(1760*2**([0,4,7,11,12][i%5]/12)*(1+i//10),.5),11.6+i*.07,.018,-.5+i/16)
add(bp(nz(1.4),2500,8000)*(.3+.7*np.abs(np.sin(T(1.4)*9+np.sin(T(1.4)*5))))*np.sin(np.pi*T(1.4)/1.4),14.15,.075,.3)
t=T(2.3);rp=62-26*np.clip(t/1.9,0,1)**.6;ph=2*np.pi*np.cumsum(rp)/SR;eng=sum(np.sin(ph*k+k)*a for k,a in((1,1),(2,.8),(3,.5),(4,.45),(6,.25),(8,.15)));eng=lp(eng+.5*bp(nz(2.3),80,600),700)*np.minimum(1,t/.5)*np.clip((2.3-t)/.7,0,1);add(eng,15.4,.10,.35)
add(bp(nz(1.9),900,3500)*np.exp(-((T(1.9)-.8)/.5)**2),15.4,.09,.3)
add(whoosh(2.1,200,3500,.85),17.5,.22)
sc=[293.66,369.99,440,587.33,739.99,880,1174.66]
for i in range(23): add(bell(sc[(i*3)%7]*(1 if i<15 else 2),1.3),20.0+i*.123,.055,np.sin(i*2.1)*.6)
def click(): t=T(.09);return bp(nz(.09),1800,7000)*np.exp(-t*160)+.5*np.sin(2*np.pi*420*t)*np.exp(-t*90)
add(click(),25.27,.9);add(click(),25.32,.5);add(bell(587.33,2),25.33,.10)
add(whoosh(1.62,150,8000,.97),25.4,.55);add(boom(3.2,38),27,.8)
for i in range(4): add(stone(),27.25+i*.13,.4,-.4+i*.27)
for i,f in enumerate((1174.66,1479.98,1760,2349.3)): add(bell(f,1.2),29.5+i*.09,.025,-.3+i*.2)
# صدى
ir=np.stack([nz(2.2)*np.exp(-T(2.2)*3.1) for _ in(0,1)],1);ir=np.stack([bp(ir[:,c],180,6000) for c in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
rev=lambda x:np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)
sfx=sfx+.28*rev(sfx)
# تعليق
vo=np.zeros(N)
for a,b,t in[(0,2.6,.5),(3.3,7.0,3.86),(7.68,10.15,7.95),(10.85,14.8,11.68),(15.42,19.1,15.72),(19.68,22.35,20.0),(22.7,24.75,23.3),(None,2.95,27.55)]:
    x=(C[:int(b*SR)] if a is None else V[int(a*SR):int(b*SR)]).copy();f=int(.02*SR);x[:f]*=np.linspace(0,1,f);x[-f*2:]*=np.linspace(1,0,f*2);x*=.11/np.sqrt((x[np.abs(x)>.01]**2).mean());i=int(t*SR);vo[i:i+len(x)]+=x
vo=sosfilt(butter(2,75,'high',fs=SR,output='sos'),vo);vo=vo+.18*bp(vo,2500,6000);vo=np.tanh(vo*1.6)/1.6
# موسيقى: صمت عند النافذة ثم عودة على الضربة وخاتمة على آخر وتر
mu=np.zeros((N,2));o1,o2,o3,o4=[onset(x) for x in(7.5,27.2,31.1,39.1)]
def put(src,dst,d,fi=.01,fo=.05):
    x=M[int(src*SR):int((src+d)*SR)].copy();a,b=int(fi*SR),int(fo*SR);x[:a]*=np.linspace(0,1,a)[:,None];x[-b:]*=np.linspace(1,0,b)[:,None]**1.5;i=int(dst*SR);x=x[:N-i];mu[i:i+len(x)]+=x
put(o1-7.5 if o1>7.5 else 0,max(0,7.5-o1),22.95,.02,1.1)
put(o2-.02,26.98,o3-o2+.03,.01,.03);put(o4-.02,26.98+o3-o2,33,.01,.05)
g=np.ones(N);env=np.convolve(np.abs(vo),np.ones(9600)/9600,'same');g=1-.52*np.clip(env/.03,0,1);g=np.convolve(g,np.ones(7200)/7200,'same')
mix=mu*.62*g[:,None]+sfx*.55*(1-.25*np.clip(env/.03,0,1))[:,None]+np.stack([vo,vo],1)*1.35+rev(np.stack([vo,vo],1))*.07
tt=np.arange(N)/SR;mix*=np.clip((33-tt)/1.1,0,1)[:,None]
mix/=np.abs(mix).max()*1.02;(mix.astype(np.float32)).tofile('mix.f32')
rms=lambda x,a,b:20*np.log10(np.sqrt((x[int(a*SR):int(b*SR)]**2).mean())+1e-9)
print();[print(n,round(rms(mu*.62*g[:,None],a,b)),round(rms(sfx*.55,a,b)),round(rms(vo*1.35,a,b))) for n,a,b in(('l1',.8,2.8),('l2',4,7.3),('l3',8,10),('l4',11.7,15.3),('l5',15.8,19),('l6',20.1,22.4),('l7',23.4,25.2),('l8',27.6,30))]
