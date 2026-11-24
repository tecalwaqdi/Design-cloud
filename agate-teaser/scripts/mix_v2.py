# Synthesised soundtrack: warm Hijaz-flavoured pad, stone "glint" bells, whooshes, impacts and a riser.
import numpy as np, wave, sys
SR=44100; END=42.0; N=int(SR*END)
t=np.arange(N)/SR
out=np.zeros((N,2))
rng=np.random.default_rng(3)
def env(n,a,r):
    e=np.ones(n); ai=int(a*SR); ri=int(r*SR)
    e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
def add(sig,start,pan=0.0,gain=1.0):
    i=int(start*SR); j=min(N,i+len(sig)); s=sig[:j-i]*gain
    out[i:j,0]+=s*(1-pan)/1; out[i:j,1]+=s*(1+pan)/1
def hz(m): return 440*2**((m-69)/12)
def pad(notes,start,dur,g=.05):
    n=int(dur*SR); tt=np.arange(n)/SR; s=np.zeros(n)
    for m in notes:
        f=hz(m)
        for d in (-0.12,0,0.12):  # detuned saw-ish via few harmonics
            ff=f*2**(d/12)
            for h in range(1,7): s+=np.sin(2*np.pi*ff*h*tt+rng.random()*6)/h**1.6
    s*=env(n,1.2,1.2)*(1+.15*np.sin(2*np.pi*.25*tt))
    add(s,start,0,g/len(notes))
# chord progression (D Hijaz) across 42s
prog=[([50,57,62,65],0),([51,58,63,67],5.6),([50,57,62,66],13.7),([48,55,60,63],21.8),([43,55,58,62],28.5),([50,57,62,66,69],33.4)]
for i,(ch,s0) in enumerate(prog):
    e=prog[i+1][1]+1.2 if i+1<len(prog) else END
    pad(ch,s0,e-s0)
add(np.sin(2*np.pi*hz(38)*t)*.06*env(N,2,2),0)
def bell(f,dur=2.5,g=.12):
    n=int(dur*SR); tt=np.arange(n)/SR
    return g*sum(np.sin(2*np.pi*f*r*tt)*np.exp(-tt*k)*a for r,k,a in [(1,2.2,1),(2.76,3.5,.5),(5.4,5,.25),(8.9,7,.12)])
def boom(g=.6):
    n=int(2.5*SR); tt=np.arange(n)/SR; f=55*np.exp(-tt*3)+32
    return g*(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*1.8)+rng.normal(0,1,n)*np.exp(-tt*25)*.3)
def whoosh(dur=.7,g=.25):
    n=int(dur*SR); nz=rng.normal(0,1,n); k=np.linspace(40,6,n); cs=np.cumsum(nz)
    s=np.array([(cs[i]-cs[max(0,i-int(k[i]))])/k[i] for i in range(n)])
    return s*np.sin(np.pi*np.linspace(0,1,n))**2*g*3
add(bell(hz(74)),0.3,-.3,.8); add(bell(hz(81)),1.0,.3,.9)
for i,c in enumerate([3.0,3.87,4.74]):
    add(boom(.35 if i else .5),c); add(bell(hz([86,89,93][i]),1.5,.07),c,(i-1)*.4)
S3,RD,SH=5.6,2.7,[0,1.0,1.85]
scale=[74,77,79,81,82,86,81,79,77,86]
for i in range(10):
    a=S3+i*RD
    add(whoosh(.55,.22),a-.15,(-.5 if i%2==0 else .5))
    add(bell(hz(scale[i]),2.0,.11),a+.35,(.3 if i%2 else -.3))
    add(bell(hz(scale[i]+7),1.0,.045),a+SH[1],.2); add(bell(hz(scale[i]+12),1.0,.04),a+SH[2],-.2)
S4=S3+10*RD
n=int(2.2*SR); tt=np.arange(n)/SR
add(np.sin(2*np.pi*np.cumsum(200+600*(tt/2.2)**2)/SR)*.05*(tt/2.2)**2+rng.normal(0,1,n)*.04*(tt/2.2)**3,S4+.8-2.2)
add(boom(.75),S4+.8); add(bell(hz(74),3.5,.14),S4+.8); add(bell(hz(81),3.5,.08),S4+.85)
S5=S4+2.8
for i in range(10): add(bell(hz(86+[0,2,3,5,7,8,7,5,3,2][i]),1.0,.045),S5+.25+i*.11,(i-4.5)/6)
add(bell(hz(74),3,.1),S5+2.6)
# simple stereo reverb (feedback delays)
for d,g in [(.031,.35),(.047,.3),(.071,.25),(.113,.2),(.173,.15)]:
    k=int(d*SR); out[k:,0]+=out[:-k,1]*g*.5; out[k:,1]+=out[:-k,0]*g*.5
out*=env(N,.05,1.5)[:,None]
out=np.tanh(out/np.max(np.abs(out))*1.6)*.89
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out*32767).astype('<i2').tobytes()); w.close()
