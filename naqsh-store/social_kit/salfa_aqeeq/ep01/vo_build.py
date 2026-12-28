# Splice narrator phrases with Gulf reaction lines -> vo_mix.wav + timeline.json
import numpy as np, subprocess, json, wave
SR=44100
def load(f):
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.int16).astype(np.float32)/32768; return a/np.max(np.abs(a))
N=load('vo_narr.mp3'); R=load('vo_react.mp3')
P=[(0,4.30),(4.30,6.45),(6.45,10.47),(10.47,13.90),(13.90,17.62),(17.62,21.30),(21.30,23.76),(23.76,27.17)]
RX=[(0.0,0.88),(0.95,2.12),(2.12,3.53),(3.53,5.05),(5.05,5.95)]
seq=[('n',0),('r',0),('n',1),('n',2),('r',1),('n',3),('n',4),('r',2),('n',5),('r',3),('n',6),('r',4),('n',7)]
out=[np.zeros(int(.3*SR))];t=.3;nmap=[];rmap=[]
def fade(x):
    k=min(len(x)//4,int(.012*SR));x=x.copy();x[:k]*=np.linspace(0,1,k);x[-k:]*=np.linspace(1,0,k);return x
for kind,i in seq:
    if kind=='n':
        a,b=P[i];seg=fade(N[int(a*SR):int(b*SR)]);nmap.append([a,b,t])
    else:
        a,b=RX[i];seg=fade(R[int(a*SR):int(b*SR)])*0.92;rmap.append([i,t,t+b-a]);out.append(np.zeros(int(.06*SR)));t+=.06
    out.append(seg);t+=len(seg)/SR
    if kind=='r':out.append(np.zeros(int(.08*SR)));t+=.08
out.append(np.zeros(int(.6*SR)));y=np.concatenate(out)
w=wave.open('vo_mix.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((y*0.95*32767).astype(np.int16).tobytes());w.close()
json.dump({'n':nmap,'r':rmap,'dur':len(y)/SR},open('timeline.json','w'),indent=1)
print(json.dumps({'n':nmap,'r':rmap,'dur':round(len(y)/SR,2)}))
