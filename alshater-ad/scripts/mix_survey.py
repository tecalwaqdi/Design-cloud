"""Mix for «القرار المساحي» v2 (41.5 s): steps removed → problem + our solution (client-approved script).
Cue times mirror remotion/src/Survey.tsx (ST / SCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, P, build_all
VO = os.path.join(ROOT, 'assets', 'survey', 'vo_v2.mp3')
# 4 parts, all cut inside natural pauses: hook | definition+deed | beat, «لكن…» problem | beat, solution → CTA
VO_PARTS = [(VO, 0.0, 4.10, 0.25), (VO, 4.10, 11.49, 4.45), (VO, 11.49, 19.59, 12.44), (VO, 19.59, 31.48, 19.59 + 2.2675)]
# music_a on its 2-bar grid (downbeats 16.31 ± 2.0025k): 4 intro bars, restart → drop (16.31) at 22.03 on «الدقة»;
# jump 28.325 → 44.34 so the resolve (48.35) lands at 40.05
MUSIC_PARTS = [(8.3025, 16.31, 0.0), (0.29, 28.325, 8.0075), (44.34, 50.0, 36.0425)]
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit. Mid-video it is cut before the hit (0.95);
# the last one lands its hit right after the last spoken word, never under the voice.
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
T = dict(tabni=0.69, ardak=2.49, arqam=3.69, qarar=4.723, i3timad=6.03, rukhsa=8.03, tahdith=10.03, sakk=10.99,
         lakin=12.63, khata=13.51, hudood=13.937, atwal=14.67, misaha=15.31, mulahazat=16.39, rukhsatak=17.91, murajaat=19.11,
         drop=22.0275, matr=23.6275, shater=24.1875, name=26.08, yutabi3=27.7075, bidaya=29.5075, yasdur=30.5875,
         sah=32.1075, ittasil=32.5875, card=35.3, final=40.05)
CUTS = (4.5, 8.9, 12.2, 25.75, 31.15)
CUES = [
    (S('bass_impact.wav'), T['tabni'], -10, 1.0, 0),
    (S('whoosh_3.wav'), T['ardak'] - 0.15, -11, None, 0),
    *[(S('soft_pop.wav'), T['arqam'] - 0.1 + k * 0.17, -9, None, 0) for k in range(4)],
    (S('gold_pop.wav'), T['arqam'], -6, None, 0),
    (S('bass_impact.wav'), T['qarar'], -9, 1.0, 0), (S('soft_pop.wav'), T['i3timad'], -8, None, 0),
    (S('whoosh_4.wav'), T['rukhsa'] - 0.2, -11, None, 0), (L('sfx_stamp.mp3'), T['rukhsa'] + 0.33 - 0.196, -3, 0.6, 0),
    (S('soft_pop.wav'), T['tahdith'], -8, None, 0), (L('sfx_paper.mp3'), T['sakk'] - 0.9, -7, None, 0),
    # problem: tension, a hit on each wrong measure, a heavy stamp on each consequence
    (S('bass_impact.wav'), T['lakin'], -7, 1.2, 0), (P('sfx_alarm.mp3'), T['khata'] - 0.05, -13, None, 0),
    *[(S('bass_impact.wav'), T[k], -11, 0.7, 0) for k in ('hudood', 'atwal', 'misaha')],
    *[x for k in ('mulahazat', 'rukhsatak', 'murajaat') for x in ((S('whoosh_4.wav'), T[k] - 0.3, -12, None, 0), (L('sfx_stamp.mp3'), T[k] + 0.27 - 0.196, -4, 0.6, 0))],
    (S('riser.wav'), T['drop'] - 1.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['drop'] - 0.55, -7, None, 0), (S('bass_impact_final.wav'), T['drop'], -3, 2.6, 0),
    *[(S('ui_click.wav'), T['matr'] + k * 0.12, -13, None, 0) for k in range(5)],
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0), (S('gold_pop.wav'), T['shater'], -5, None, 0),
    *[x for k in ('yutabi3', 'bidaya') for x in ((S('whoosh_4.wav'), T[k] - 0.2, -12, None, 0), (L('sfx_stamp.mp3'), T[k] + 0.3 - 0.196, -5, 0.6, 0))],
    (S('gold_pop.wav'), T['yasdur'] + 0.4, -4, None, 0),
    (S('bass_impact.wav'), T['sah'], -8, 1.2, 0),
    (S('bass_impact.wav'), T['ittasil'], -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.35, -9, 1.2, 0) for c in CUTS],
]
if __name__ == '__main__':
    import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__)))
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('survey', VO_PARTS, MUSIC_PARTS, CUES, 41.5)
