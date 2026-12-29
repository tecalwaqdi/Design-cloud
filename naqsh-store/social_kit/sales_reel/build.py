# Build reel_<name>.html from template.html + a script of 9 captions, with VO sentence times
import json,sys
RINGS=[('5009','in'),('4997','out'),('5004','in'),('5041','out'),('5015','in'),('4985','out'),('5018','in'),('4995','out'),('5036','cta')]
def build(name,caps,starts,vo_end,rings=None):
    R=[r for r in RINGS if rings is None or r[0] in rings]
    st=[0]+[round(.3+s-.3,2) for s in starts[1:]]
    sh=[];vi=0
    for k,(rid,mv) in enumerate(R):
        l1,l2,g=caps[vi];sh.append([rid,mv,[l1,l2,g],vi]);vi+=1
    h=open('template.html').read().replace('__SH__',json.dumps(sh,ensure_ascii=False)).replace('__STARTS__',json.dumps(st)).replace('__ENDT__',str(round(.3+vo_end+2.2,2)))
    open(f'reel_{name}.html','w').write(h)
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1]));build(cfg['name'],cfg['caps'],cfg['starts'],cfg['vo_end'],cfg.get('rings'))
