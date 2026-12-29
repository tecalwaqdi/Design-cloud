# Build reel_<name>.html from template.html + a script of 9 captions, with VO sentence times
import json,sys
RINGS=[('5009','in'),('4997','out'),('5004','in'),('5041','out'),('5015','in'),('4985','out'),('5007','in'),('5018','out'),('4995','in'),('5036','cta')]
def build(name,caps,seg):
    sh=[];vi=0
    for k,(rid,mv) in enumerate(RINGS):
        if rid=='5007': sh.append([rid,mv,None,-1]);continue
        l1,l2,g=caps[vi];sh.append([rid,mv,[l1,l2,g],vi]);vi+=1
    h=open('template.html').read().replace('__SH__',json.dumps(sh,ensure_ascii=False)).replace('__SEG__',json.dumps(seg))
    open(f'reel_{name}.html','w').write(h)
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1]));build(cfg['name'],cfg['caps'],cfg['seg'])
