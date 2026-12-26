import subprocess
CP='../cinematic_posts/'
slides=[('hook.png',2.4)]+[(CP+f,2.3) for f in ['01_الملك_story.jpg','02_المحيط_story.jpg','04_الأمير_story.jpg','06_الأرجوان_story.jpg','05_الغابة_story.jpg','07_الياسمين_story.jpg','10_الشهد_story.jpg']]+[('end.png',3.2)]
X=0.4; FPS=30
tr=['fadeblack','smoothleft','fade','smoothup','zoomin','smoothleft','fade','smoothup','fade']
inp=[];fil=[]
for i,(f,d) in enumerate(slides):
    L=d+X
    inp+=['-loop','1','-t',f'{L:.2f}','-i',f]
    z=0.07 if i not in (0,len(slides)-1) else 0.03
    fil.append(f"[{i}:v]scale=1080:1920,setsar=1,fps={FPS},scale=w='trunc(1080*(1+{z}*t/{L:.2f})/2)*2':h=-2:eval=frame,crop=1080:1920,format=yuv420p[v{i}]")
cur='v0';off=0
for i in range(1,len(slides)):
    off+=slides[i-1][1]
    fil.append(f"[{cur}][v{i}]xfade=transition={tr[i-1]}:duration={X}:offset={off:.2f}[x{i}]");cur=f'x{i}'
T=sum(d for _,d in slides)+X
# soft ambient pad (generated, royalty-free)
a=("aevalsrc='0.16*sin(2*PI*110*t)+0.12*sin(2*PI*164.81*t)+0.10*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*0.25*t))"
   "+0.07*sin(2*PI*261.63*t)*(0.5+0.5*sin(2*PI*0.18*t+1))+0.06*sin(2*PI*329.63*t)*(0.5+0.5*sin(2*PI*0.21*t+2))"
   f"+0.03*sin(2*PI*659.25*t)*(0.5+0.5*sin(2*PI*0.5*t))':s=44100:d={T:.2f},lowpass=f=1800,aecho=0.8:0.7:120|240:0.3|0.2,"
   f"afade=t=in:d=1.2,afade=t=out:st={T-1.5:.2f}:d=1.5,volume=0.55[a]")
fil.append(a)
cmd=['ffmpeg','-y','-hide_banner','-loglevel','error']+inp+['-filter_complex',';'.join(fil),'-map',f'[{cur}]','-map','[a]',
 '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-r',str(FPS),'-c:a','aac','-b:a','160k','-movflags','+faststart','-t',f'{T-X:.2f}','naqsh_ad_safe_9x16.mp4']
subprocess.run(cmd,check=True);print('ok',T-X)
