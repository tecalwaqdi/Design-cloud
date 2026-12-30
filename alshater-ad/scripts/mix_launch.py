"""Mix for «أضفنا قسم البرمجيات والتسويق الرقمي» (43.3 s, voice: Raed). Times mirror remotion/src/Launch.tsx (UT / UCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, build_all
VO = os.path.join(ROOT, 'assets', 'launch', 'vo.mp3')
HOOK = os.path.join(ROOT, 'assets', 'launch', 'vo_hook.mp3')  # «الكل يعرفنا…» (client: «تعرفنا» was wrong)
# three parts: hook+departments at +0.25, solution at +0.5 (breath before the drop), CTA at +0.6
VO_PARTS = [(HOOK, 0.0, 5.45, 0.05), (VO, 5.3, 28.9, 5.55), (VO, 28.9, 33.9, 29.4), (VO, 33.9, 37.07, 34.5)]
# music_a (downbeats 16.31 ± 2.0025k): drop (16.31) at 29.69 on «من الترخيص», resolve 41.71
MUSIC_PARTS = [(2.64, 16.31, 0.0), (0.29, 24.32, 13.67), (44.34, 50.0, 37.70)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
B = lambda v: v + 0.5
K = lambda v: v + 0.6
T = dict(tarakhis=2.09, alheen=3.29, qismain=4.37, jdad=4.77,
         qism=A(5.8), nutawwir=A(7.6), mawaqi=A(12.88), matajir=A(14.24), tatbiqat=A(15.067), idariya=A(16.32), mabiat=A(17.6),
         qism2=A(19.72), nuassis=A(21.28), nusammim=A(23.12), muhtawa=A(25.6), nujahhiz=A(26.96),
         drop=B(29.187), amalak=B(31.04), saqf=B(32.48), shater=B(33.36),
         otlub=K(34.08), min2=K(36.16), card=38.5, final=41.71)
CUTS = (5.8, 19.75, 29.35, 34.35)
# client rule: no SFX under speech — chip pops / typing clicks removed, hits only in pauses
CUES = [
    (S('riser.wav'), 0.2, -16, 1.2, 0),
    (S('soft_pop.wav'), 0.5, -10, None, 0),
    (S('ui_click.wav'), T['alheen'] - 0.1, -6, None, 0), (S('soft_pop.wav'), T['alheen'] - 0.05, -8, None, 0),
    (S('gold_pop.wav'), T['jdad'] + 0.85, -8, None, 0),
    (S('bass_impact.wav'), T['jdad'] + 0.85, -9, 1.0, 0),
    (S('ui_click.wav'), T['qism'] - 0.1, -7, None, 0),
    (S('ui_click.wav'), T['qism2'] - 0.1, -7, None, 0),
    (S('riser.wav'), T['drop'] - 1.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['drop'] - 0.55, -7, None, 0), (S('bass_impact_final.wav'), T['drop'] - 0.15, -3, 2.4, 0),
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0),
    (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.3, -9, 1.2, 0) for c in CUTS],
]
if __name__ == '__main__':
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('launch', VO_PARTS, MUSIC_PARTS, CUES, 43.3)
