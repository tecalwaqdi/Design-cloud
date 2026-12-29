import numpy as np, json, wave, os
SR=44100; T=float(os.environ.get('T','36')); n=int(SR*T); out=np.zeros(n)
rng=np.random.default_rng(7)
def env(L,a=.002,d=.2):
    t=np.arange(L)/SR; return np.minimum(1,t/a)*np.exp(-t/d)
def put(sig,t,g=1):
    i=int(t*SR); j=min(n,i+len(sig)); 
    if i<n: out[i:j]+=g*sig[:j-i]
def kick():
    L=int(.35*SR); t=np.arange(L)/SR; f=50+90*np.exp(-t*30); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*env(L,.001,.12)
def clap():
    L=int(.2*SR); return rng.standard_normal(L)*env(L,.001,.05)*.6
def hat():
    L=int(.06*SR); x=rng.standard_normal(L); x=np.diff(np.concatenate([[0],x])); return x*env(L,.0005,.015)*.25
def bass(f,dur):
    L=int(dur*SR); t=np.arange(L)/SR; return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*env(L,.005,dur*.6)*.5
def pop():
    L=int(.09*SR); t=np.arange(L)/SR; f=500+1400*t/ .09; return np.sin(2*np.pi*np.cumsum(f)/SR)*env(L,.001,.03)*.5
def tick():
    L=int(.05*SR); t=np.arange(L)/SR; return np.sin(2*np.pi*1800*t)*env(L,.0005,.01)*.35
def ding():
    L=int(1.0*SR); t=np.arange(L)/SR; return sum(np.sin(2*np.pi*f*t)*a for f,a in [(1318,1),(2637,.4),(3951,.15)])*env(L,.001,.35)*.35
def whoosh():
    L=int(.45*SR); x=rng.standard_normal(L); t=np.arange(L)/SR
    # moving one-pole lowpass
    y=np.zeros(L); a=0
    for i in range(L):
        c=.02+.25*np.sin(np.pi*t[i]/.45); a+=c*(x[i]-a); y[i]=a
    return y*np.sin(np.pi*t/.45)**2*1.2
def boom():
    L=int(1.2*SR); t=np.arange(L)/SR; f=40+60*np.exp(-t*8); return (np.sin(2*np.pi*np.cumsum(f)/SR)*env(L,.002,.4)+rng.standard_normal(L)*env(L,.001,.05)*.3)*.9
def boing():
    L=int(.35*SR); t=np.arange(L)/SR; f=220+180*np.sin(2*np.pi*9*t)*np.exp(-t*6)+120*np.exp(-t*10); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(L,.003,.16)*.35
def scribble():
    L=int(.55*SR); x=rng.standard_normal(L); t=np.arange(L)/SR; am=.5+.5*np.sign(np.sin(2*np.pi*14*t)); return x*am*np.exp(-t*2)*.12
bpm=80; b=60/bpm
t=0;k=0
while t<T-1.0:
    if t>=1.0: put(kick(),t,.45 if k%2==0 else .22)
    if t>=5.0: put(hat(),t+b/2,.22)
    t+=b;k+=1
tt=np.arange(n)/SR
notes=[73.4,73.4,87.3,65.4]
for i in range(int(T/(4*b))+1):
    f=notes[i%4]; put(bass(f,4*b*.95),i*4*b,.55)
pad=sum(np.sin(2*np.pi*f*tt+ph)*a for f,a,ph in [(146.8,.32,0),(174.6,.22,1),(220,.22,2),(293.7,.1,1.5),(440,.04,.4)])
pad*=(.7+.3*np.sin(2*np.pi*.12*tt))*np.minimum(1,tt/1.5)
out+=pad*.5
beat=out.copy(); out[:]=0
for t0,kind in json.load(open('sfx.json')):
    fn={'pop':pop,'ding':ding,'whoosh':whoosh,'boom':boom}.get(kind)
    if fn: put(fn(),max(0,t0-(.2 if kind=='whoosh' else 0)),{'whoosh':.3,'ding':.6}.get(kind,1))
fx=out.copy()
import subprocess
raw=subprocess.run(['ffmpeg','-v','error','-i',os.environ.get('VO','vo.mp3'),'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
vo=np.frombuffer(raw,np.int16).astype(np.float32)/32768
v=np.zeros(n)
for at,s0,s1 in json.load(open('vo.json')):
    i0=max(0,int((s0-.04)*SR));i1=min(len(vo),int(s1*SR));seg_=vo[i0:i1].copy()
    r=int(.015*SR);seg_[:r]*=np.linspace(0,1,r);seg_[-r:]*=np.linspace(1,0,r)
    j=int(at*SR);v[j:j+len(seg_)]+=seg_[:n-j]
v/=np.max(np.abs(v))
e=np.abs(v);k=int(.12*SR);e=np.convolve(e,np.ones(k)/k,'same');e=np.clip(e/(e.max()*.2),0,1)
beat=beat/np.max(np.abs(beat))
mix=v*1.0+beat*(0.28-0.17*e)+fx/np.max(np.abs(fx))*0.07
fade=int(1.2*SR); mix[-fade:]*=np.linspace(1,0,fade)
out=mix/np.max(np.abs(mix))*0.95
w=wave.open('audio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
print('ok')
