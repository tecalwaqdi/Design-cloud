# Build reel_<name>.html: full-bleed scene shots (stills or frame sequences) + captions timed to the VO.
# usage: python3 build_scene.py cfg_gift.json   (frame counts are read from gen_keep/f/<clip>/)
import json, sys, os

cfg = json.load(open(sys.argv[1]))
starts, vo_end = cfg['starts'], cfg['vo_end']
endt = round(.3 + vo_end + 2.2, 2)
shots = []
for s in cfg['shots']:
    s = dict(s)
    if s.get('clip'):
        s['n'] = len([f for f in os.listdir(f"gen_keep/f/{s['clip']}") if f.endswith('.jpg')])
    shots.append(s)
for i, s in enumerate(shots):
    s['t1'] = shots[i + 1]['t0'] + .55 if i + 1 < len(shots) else endt
caps = []
for k, (l1, l2, g) in enumerate(cfg['caps']):
    a = starts[k] + .3
    b = starts[k + 1] + .3 if k + 1 < len(starts) else endt
    caps.append([l1, l2, g, a, b, k == len(cfg['caps']) - 1])
h = open('template_scene.html').read()
h = h.replace('__SHOTS__', json.dumps(shots, ensure_ascii=False)).replace('__CAPS__', json.dumps(caps, ensure_ascii=False)).replace('__ENDT__', str(endt))
open(f"reel_{cfg['name']}.html", 'w').write(h)
print('total', endt, 'shots', len(shots))
