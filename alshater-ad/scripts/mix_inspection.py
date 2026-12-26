"""Mix for «تقرير المعاينة الهندسية» (37.8 s, voice: Rashed). Cue times mirror remotion/src/Inspection.tsx (IT / ICUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, build_all
VO = os.path.join(ROOT, 'assets', 'inspection', 'vo.mp3')
CTA = os.path.join(ROOT, 'assets', 'inspection', 'vo_cta.mp3')  # «ابدأ ترخيصك بثقة… اطلب تقريرك مع الشاطر» (client pick: «رخّص منشأتك» kept mispronouncing)
VO_PARTS = [(VO, 0.0, 27.37, 0.25), (CTA, 0.0, 3.866, 27.63)]  # speech starts at 0.03 s in the take
# music_a (downbeats 16.31 ± 2.0025k): intro 8.28 s ending on a downbeat, restart → drop (16.31) at 24.30 on «مبناك سليم»;
# jump 24.32 → 44.34 at 32.31 so the resolve (48.35) lands at 36.32
MUSIC_PARTS = [(8.35, 16.31, 0.0), (0.29, 24.32, 7.96), (44.34, 50.0, 31.99)]  # drop 23.98 on «مبناك سليم», resolve 36.00
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
T = dict(funduq=A(0.08), jahiz=A(2.0), rukhsa=A(3.08), waqfa=A(3.56), taqrir=A(5.52), wathiqa=A(7.76),
         salama=A(9.36), halatu=A(10.4), tatamiduha=A(11.84), fanadiq=A(15.92), mabani=A(16.6), idariya=A(17.76),
         ay=A(18.88), yataakhar=A(21.12), mashruak=A(22.04), drop=A(23.726), taqrirak=A(24.84), shater=A(26.48),
         rakhis=27.66, otlub=29.59, card=32.6, final=36.0)
CUTS = (4.45, 13.45, 19.0, 23.8, 27.5)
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
