"""Mix for «تقرير المعاينة الهندسية» (37.8 s, voice: Rashed). Cue times mirror remotion/src/Inspection.tsx (IT / ICUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, build_all
VO = os.path.join(ROOT, 'assets', 'inspection', 'vo.mp3')
FIX = os.path.join(ROOT, 'assets', 'inspection', 'vo_fix_cta.mp3')  # «رَخِّص مُنْشَأَتَك بِثِقَة» re-recorded (client: wrong pronunciation)
VO_PARTS = [(VO, 0.0, 27.3, 0.25), (FIX, 0.0, 2.15, 27.747), (VO, 29.2, 31.24, 29.9)]
# music_a (downbeats 16.31 ± 2.0025k): intro 8.28 s ending on a downbeat, restart → drop (16.31) at 24.30 on «مبناك سليم»;
# jump 24.32 → 44.34 at 32.31 so the resolve (48.35) lands at 36.32
MUSIC_PARTS = [(8.03, 16.31, 0.0), (0.29, 24.32, 8.28), (44.34, 50.0, 32.31)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
T = dict(funduq=A(0.08), jahiz=A(2.0), rukhsa=A(3.12), waqfa=A(3.52), taqrir=A(5.68), wathiqa=A(7.76),
         salama=A(9.44), halatu=A(10.32), tatamiduha=A(11.84), fanadiq=A(15.96), mabani=A(16.68), idariya=A(17.88),
         ay=A(19.08), yataakhar=A(21.2), mashruak=A(22.28), drop=A(24.046), taqrirak=A(25.08), shater=A(26.64),
         rakhis=27.827, otlub=30.1, card=32.6, final=36.32)
CUTS = (4.55, 13.62, 19.2, 24.05, 27.5)
CUES = [
    (S('bass_impact.wav'), 0.3, -10, 1.0, 0),
    (S('riser.wav'), 0.2, -16, 1.2, 0),
    (S('whoosh_3.wav'), T['rukhsa'] - 0.2, -12, None, 0),
    (S('bass_impact.wav'), T['waqfa'], -7, 1.2, 0), (S('record_scratch.mp3'), T['waqfa'] - 0.05, -14, 0.5, 0),
    (S('whoosh_4.wav'), T['taqrir'] - 0.25, -11, None, 0),
    (L('sfx_paper.mp3'), T['wathiqa'] - 0.3, -7, None, 0),
    *[(S('soft_pop.wav'), T[k] - 0.05, -8, None, 0) for k in ('salama', 'halatu', 'tatamiduha')],
    *[x for k in ('fanadiq', 'mabani', 'idariya') for x in ((S('whoosh_4.wav'), T[k] - 0.3, -12, None, 0), (S('soft_pop.wav'), T[k] - 0.05, -8, None, 0))],
    (S('bass_impact.wav'), T['ay'], -7, 1.2, 0),
    (L('sfx_clock.mp3'), T['yataakhar'] - 0.1, -10, 1.6, 0),
    (S('bass_impact.wav'), T['yataakhar'], -7, 1.0, 0),
    (S('riser.wav'), T['drop'] - 1.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['drop'] - 0.55, -7, None, 0), (S('bass_impact_final.wav'), T['drop'], -3, 2.4, 0),
    *[(S('ui_click.wav'), T['taqrirak'] + 0.07 + k * 0.133, -12, None, 0) for k in range(4)],
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0), (S('gold_pop.wav'), T['shater'], -5, None, 0),
    (S('bass_impact.wav'), T['rakhis'], -8, 1.2, 0),
    (S('bass_impact.wav'), T['otlub'], -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.3, -9, 1.2, 0) for c in CUTS],
]
if __name__ == '__main__':
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('inspection', VO_PARTS, MUSIC_PARTS, CUES, 37.8)
