"""Mix for «من هو المستفيد الحقيقي في الشركة؟» (39.5 s, voice: Rashed). Cue times mirror remotion/src/Beneficial.tsx (BT / BCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, P, build_all
VO = os.path.join(ROOT, 'assets', 'beneficial', 'vo.mp3')
# part 2 starts in the pause before «بياناتك» and is held so «بياناتك» lands on the music drop (26.03 s)
VO_PARTS = [(VO, 0.0, 24.40, 0.25), (VO, 24.40, 31.556, 24.40 + 1.276)]  # cut in the silence 24.22–24.47 (24.62 split «بياناتك» and left a stray «ب» before the pause)
# music_a on its 2-bar grid (downbeats 16.31 ± 2.0025k): 5 intro bars, restart → drop (16.31) at 26.03;
# jump 24.32 → 44.34 at 34.04 so the resolve (48.35) lands at 38.05
MUSIC_PARTS = [(6.2975, 16.31, 0.0), (0.29, 24.32, 10.0125), (44.34, 50.0, 34.0425)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
B = lambda v: v + 1.276
T = dict(mustafid=A(0.48), wahal=A(2.92), def_=A(4.533), khamsa=A(7.04), bilmiya=A(7.84), yatahakkam=A(10.32),
         mudir=A(12.84), udw=A(13.72), mustathmir=A(15.12), mulzama=A(17.92), tifsih=A(18.48), ma3ada=A(19.44),
         itha=A(21.6), gharama=A(22.96), sharika=A(23.64),
         drop=B(24.754), ifsahak=B(25.92), shater=B(27.6), la=B(28.4), ibda=B(29.92), card=34.1, final=38.05)
CUTS = (4.45, 12.3, 16.3, 21.65, 25.75, 29.5)
CUES = [
    (S('bass_impact.wav'), 0.3, -10, 1.0, 0),
    *[(S('soft_pop.wav'), 0.15 + k * 0.1, -12, None, 0) for k in range(6)],
    (S('whoosh_3.wav'), T['mustafid'] - 0.2, -12, None, 0),
    (S('gold_pop.wav'), T['mustafid'] + 1.0, -6, None, 0),
    (S('bass_impact.wav'), T['wahal'], -9, 1.0, 0),
    # definition: counter ticks to 25 %
    *[(S('ui_click.wav'), T['khamsa'] + k * 0.1, -14, None, 0) for k in range(8)],
    (S('gold_pop.wav'), T['bilmiya'] + 0.2, -6, None, 0),
    (S('whoosh_4.wav'), T['yatahakkam'] - 0.25, -11, None, 0),
    *[x for k in ('mudir', 'udw', 'mustathmir') for x in ((S('whoosh_4.wav'), T[k] - 0.3, -12, None, 0), (S('soft_pop.wav'), T[k] - 0.05, -8, None, 0))],
    (S('bass_impact.wav'), T['mulzama'], -8, 1.0, 0),
    (L('sfx_paper.mp3'), T['mulzama'] - 0.2, -8, None, 0),
    *[(S('ui_click.wav'), T['tifsih'] + k * 0.23, -13, None, 0) for k in range(4)],
    (S('soft_pop.wav'), T['ma3ada'], -8, None, 0),
    # problem
    (S('bass_impact.wav'), T['itha'], -7, 1.2, 0),
    (L('sfx_stamp.mp3'), T['gharama'] - 0.05, -2, 0.7, 0),
    (S('bass_impact.wav'), T['gharama'], -6, 1.2, 0),
    (S('riser.wav'), T['drop'] - 1.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['drop'] - 0.55, -7, None, 0), (S('bass_impact_final.wav'), T['drop'], -3, 2.4, 0),
    (S('soft_pop.wav'), T['ifsahak'], -8, None, 0),
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0), (S('gold_pop.wav'), T['shater'], -5, None, 0),
    (S('bass_impact.wav'), T['la'], -8, 1.2, 0),
    (S('bass_impact.wav'), T['ibda'], -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.35, -9, 1.2, 0) for c in CUTS],
]
if __name__ == '__main__':
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('beneficial', VO_PARTS, MUSIC_PARTS, CUES, 39.5)
