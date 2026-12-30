"""Mix for «نهاية 2026 — شكراً لعملائنا» (36.4 s, voice: Raed). Times mirror remotion/src/NewYear.tsx (NT / NCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, build_all
VO = os.path.join(ROOT, 'assets', 'newyear', 'vo.mp3')
# seven parts cut in the pauses between sections, each shifted by OFF[k] (breaths, room for the 6→7 roll)
SRC = [0.0, 3.30, 9.82, 14.60, 18.98, 23.12, 25.38, 27.87]
OFF = [0.3, 0.5, 0.68, 1.0, 1.62, 2.18, 2.62]
VO_PARTS = [(VO, SRC[k], SRC[k + 1], SRC[k] + OFF[k]) for k in range(7)]
# music_a (downbeats 16.31 ± 2.0025k): drop (16.31) at 20.66 on «وألفين وسبعة وعشرين», resolve 34.68
MUSIC_PARTS = [(11.67, 16.31, 0.0), (0.29, 26.32, 4.64), (44.34, 50.04, 30.67)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
T = dict(alfain=0.37, sana2=4.19, injazat=4.98, jiha=9.86, maa=8.34, arbain=9.46, atlaqna=10.59, barm=12.36, taswiq=14.04,
         kul=15.77, shukran=17.8, alfain2=20.66, wahna=23.38, lianna=25.44, najah=26.85, min=29.58, card=31.5, final=34.68)
CUTS = (3.7, 10.4, 15.42, 20.3, 25.05, 27.75)
# client rule: no SFX under speech — hits only in pauses / on scene cuts
CUES = [
    (S('riser.wav'), 0.0, -16, 0.6, 0),
    *[(S('ui_click.wav'), 0.25 + k * 0.206, -18, None, 0) for k in range(12)],
    (S('soft_pop.wav'), T['jiha'] + 0.5, -9, None, 0),
    (S('soft_pop.wav'), T['barm'] - 0.25, -12, None, 0), (S('soft_pop.wav'), T['taswiq'] - 0.25, -12, None, 0),
    (S('riser.wav'), T['alfain2'] - 1.6, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['alfain2'] - 0.5, -7, None, 0), (S('bass_impact_final.wav'), T['alfain2'] - 0.12, -4, 2.2, 0),
    (S('gold_pop.wav'), T['alfain2'] + 0.05, -10, None, 0),
    (S('logo_reveal.wav'), T['najah'] - 0.4, -6, 0.95, 0),
    (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.35, -10, 1.0, 0) for c in CUTS],
]
if __name__ == '__main__':
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('newyear', VO_PARTS, MUSIC_PARTS, CUES, 36.4)
    print('newyear mixes written')
