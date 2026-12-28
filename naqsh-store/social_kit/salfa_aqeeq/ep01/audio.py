import numpy as np, json, wave
SR=44100; T=34.6; n=int(SR*T); out=np.zeros(n)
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
# beat: 118 bpm, starts quiet in s3 drop
bpm=118; b=60/bpm
bnotes=[55,55,65.4,49]
t=0;k=0
while t<T-.5:
    drop = 5.55<=t<5.9 or 27.15<=t<27.5
    if not drop:
        if k%4 in (0,2) or t>=5.9 and k%2==0: put(kick(),t,.9)
        if k%4 in (1,3): put(clap(),t,.5)
        put(hat(),t+b/2,.8)
        if t>=5.9 and k%2==0: put(bass(bnotes[(k//4)%4],b*1.8),t,.8)
    t+=b;k+=1
beat=out.copy(); out[:]=0
for tt,kind in json.load(open('sfx.json')):
    fn={'boing':boing,'pop':pop,'slam':boom,'tick':tick,'ding':ding,'whoosh':whoosh,'boom':boom,'scribble':scribble}.get(kind)
    if fn: put(fn(),max(0,tt-(.2 if kind=='whoosh' else 0)),{'slam':.5,'boom':.8}.get(kind,1))

fx=out.copy()
import subprocess
raw=subprocess.run(['ffmpeg','-v','error','-i','vo_mix.wav','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
vo=np.frombuffer(raw,np.int16).astype(np.float32)/32768
v=np.zeros(n); off=0; v[off:off+len(vo)]=vo[:n-off]
v/=np.max(np.abs(v))
# ducking envelope
e=np.abs(v); k=int(.08*SR); e=np.convolve(e,np.ones(k)/k,'same'); e=np.clip(e/ (e.max()*.25),0,1)
beat=beat/np.max(np.abs(beat))
mix=v*1.0 + beat*(0.32-0.2*e) + fx/np.max(np.abs(fx))*0.38
fade=int(.75*SR); mix[-fade:]*=np.linspace(1,0,fade)
out=mix/np.max(np.abs(mix))*0.95
w=wave.open('audio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
print('ok')
