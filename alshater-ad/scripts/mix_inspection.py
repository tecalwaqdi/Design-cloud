"""Mix for «تقرير المعاينة الهندسية» (37.8 s, voice: Rashed). Cue times mirror remotion/src/Inspection.tsx (IT / ICUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, build_all
VO = os.path.join(ROOT, 'assets', 'inspection', 'vo.mp3')
CTA = os.path.join(ROOT, 'assets', 'inspection', 'vo_cta.mp3')  # «ابدأ ترخيصك بثقة… اطلب تقريرك مع الشاطر» (client pick: «رخّص منشأتك» kept mispronouncing)
HOOK = os.path.join(ROOT, 'assets', 'inspection', 'vo_hook.mp3')  # «نشاطك جاهز… بس الرخصة واقفة؟» (client: don't limit to hotels)
WHEN = os.path.join(ROOT, 'assets', 'inspection', 'vo_when.wav')  # «ويُطلب في خدمات كثيرة: …» (1.05× tempo)
# v3 (client): «السبب غالباً:» cut (VO starts at 5.47, the silence before «تقرير») and the «وأي نقص فيه… ومشروعك ينتظر» scene removed
E1, E2 = -1.12, -5.72
VO_PARTS = [(HOOK, 0.0, 3.25, 0.45), (VO, 5.47, 13.2, 4.6), (WHEN, 0.0, 6.34, 13.45 + E1), (VO, 23.47, 27.37, 18.85), (CTA, 0.0, 3.866, 28.48 + E2)]
# music_a: drop (16.31) on «مبناك سليم» at 19.11, resolve at 31.13
MUSIC_PARTS = [(13.22, 16.31, 0.0), (0.29, 24.32, 3.09), (44.34, 50.0, 27.12)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
T = dict(funduq=0.53, jahiz=1.13, rukhsa=2.53, waqfa=2.93, taqrir=A(5.52) + E1, wathiqa=A(7.76) + E1,
         salama=A(9.36) + E1, halatu=A(10.4) + E1, tatamiduha=A(11.84) + E1, fanadiq=15.25 + E1, mabani=16.39 + E1, idariya=17.95 + E1,
         drop=A(23.726) + 0.85 + E2, taqrirak=A(24.84) + 0.85 + E2, shater=A(26.48) + 0.85 + E2,
         rakhis=28.51 + E2, otlub=30.44 + E2, card=33.45 + E2, final=36.85 + E2)
CUTS = (4.45, 13.45 + E1, 18.75, 28.35 + E2)
CUES = [
    (S('bass_impact.wav'), 0.3, -10, 1.0, 0),
    (S('riser.wav'), 0.2, -16, 1.2, 0),
    (S('whoosh_3.wav'), T['rukhsa'] - 0.2, -12, None, 0),
    (S('bass_impact.wav'), T['waqfa'] + 0.82, -7, 1.2, 0), (S('record_scratch.mp3'), T['waqfa'] + 0.8, -14, 0.5, 0),  # after «واقفة» ends (masked the word)
    (S('whoosh_4.wav'), T['taqrir'] - 0.25, -11, None, 0),
    (L('sfx_paper.mp3'), T['wathiqa'] - 0.3, -7, None, 0),
    *[(S('soft_pop.wav'), T[k] - 0.05, -8, None, 0) for k in ('salama', 'halatu', 'tatamiduha')],
    *[x for k in ('fanadiq', 'mabani', 'idariya') for x in ((S('whoosh_4.wav'), T[k] - 0.3, -12, None, 0), (S('soft_pop.wav'), T[k] - 0.05, -8, None, 0))],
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
    build_all('inspection', VO_PARTS, MUSIC_PARTS, CUES, 38.65 + E2)
