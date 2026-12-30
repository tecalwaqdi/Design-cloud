import numpy as np, json, wave
SR=44100; T=35.0; n=int(SR*T); out=np.zeros(n)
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
bpm=92; b=60/bpm
t=0;k=0
while t<T-.5:
    if t>=5.4 and k%2==0: put(kick(),t,.45)
    if t>=5.4: put(hat(),t+b/2,.28)
    t+=b;k+=1
tt=np.arange(n)/SR
pad=sum(np.sin(2*np.pi*f*tt+ph)*a for f,a,ph in [(55,.5,0),(82.4,.35,1),(110,.3,2),(164.8,.18,3),(220,.08,1.5)])
pad*=(.75+.25*np.sin(2*np.pi*.11*tt))*np.minimum(1,tt/1.5)
out+=pad*.5
beat=out.copy(); out[:]=0
for tt,kind in json.load(open('sfx.json')):
    fn={'boing':boing,'pop':pop,'slam':boom,'tick':tick,'ding':ding,'whoosh':whoosh,'boom':boom,'scribble':scribble}.get(kind)
    if fn: put(fn(),max(0,tt-(.2 if kind=='whoosh' else 0)),{'slam':.35,'boom':.5,'whoosh':.45,'pop':.6}.get(kind,.8))

fx=out.copy()
import subprocess
raw=subprocess.run(['ffmpeg','-v','error','-i','vo_narr.mp3','-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
vo=np.frombuffer(raw,np.int16).astype(np.float32)/32768
v=np.zeros(n); off=int(.3*SR); v[off:off+len(vo)]=vo[:n-off]
v/=np.max(np.abs(v))
# ducking envelope
e=np.abs(v); k=int(.08*SR); e=np.convolve(e,np.ones(k)/k,'same'); e=np.clip(e/ (e.max()*.25),0,1)
beat=beat/np.max(np.abs(beat))
mix=v*1.0 + beat*(0.26-0.15*e) + fx/np.max(np.abs(fx))*0.18
fade=int(.75*SR); mix[-fade:]*=np.linspace(1,0,fade)
out=mix/np.max(np.abs(mix))*0.95
w=wave.open('audio.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out*32767).astype(np.int16).tobytes()); w.close()
print('ok')
