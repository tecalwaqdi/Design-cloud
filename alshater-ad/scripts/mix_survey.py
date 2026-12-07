"""Mix for «القرار المساحي» (46 s). Cue times mirror remotion/src/Survey.tsx (ST / SCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, P, build_all
VO = os.path.join(ROOT, 'assets', 'survey', 'vo_a.mp3')
HOOK = os.path.join(ROOT, 'assets', 'survey', 'vo_hook_khatwa.mp3')  # «قبل أول خَطْوَة» (client: replaces «طوبة»), same word timing
VO_PARTS = [(HOOK, 0.0, 4.25, 0.25), (VO, 4.25, 23.65, 4.50), (VO, 23.70, 36.70, 25.00)]  # beat before «الدقة تبدأ…»
# music_a: 18 beats of intro (7.30→16.31), restart → drop (16.31) at 25.03; jump 32.33 → 44.34 → resolve at 45.06
MUSIC_PARTS = [(7.30, 16.31, 0.0), (0.29, 32.33, 9.01), (44.34, 50.0, 41.05)]
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit (~3.5 s). Mid-video it is cut before the hit (0.95);
# the last one lands its hit right after the last spoken word, never under the voice (client: «صوتين متداخلين»).
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
CUES = [
    (S('bass_impact.wav'), 0.69, -10, 1.0, 0),
    (S('whoosh_3.wav'), 2.35, -11, None, 0),
    *[(S('soft_pop.wav'), 3.75 + k * 0.17, -9, None, 0) for k in range(4)],
    (S('gold_pop.wav'), 3.85, -6, None, 0),
    (S('bass_impact.wav'), 4.78, -9, 1.0, 0), (S('soft_pop.wav'), 6.33, -8, None, 0),
    (S('whoosh_4.wav'), 8.25, -11, None, 0), (L('sfx_stamp.mp3'), 8.74 - 0.196, -3, 0.6, 0),
    (S('soft_pop.wav'), 9.93, -8, None, 0),
    *[(S('ui_click.wav'), 10.65 + k * 0.18, -11, None, 0) for k in range(4)],
    (S('gold_pop.wav'), 11.45, -6, None, 0), (S('soft_pop.wav'), 12.41, -7, None, 0), (S('bass_impact.wav'), 12.45, -12, 0.8, 0),
    (S('whoosh_2.wav'), 14.75, -11, None, 0), (L('sfx_paper.mp3'), 15.93 - 0.9, -7, None, 0),
    *[x for t in (17.82, 19.21, 21.41) for x in ((S('whoosh_4.wav'), t - 0.2, -12, None, 0), (S('bass_impact.wav'), t, -10, 1.0, 0))],
    (S('gold_pop.wav'), 23.33, -6, None, 0),
    (S('riser.wav'), 23.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), 25.03 - 0.55, -7, None, 0), (S('bass_impact_final.wav'), 25.03, -2, None, 0),
    *[(S('ui_click.wav'), 26.74 + k * 0.12, -13, None, 0) for k in range(5)],
    (S('logo_reveal.wav'), 27.34 - 0.37, -5, 0.95, 0), (S('gold_pop.wav'), 27.34, -5, None, 0),
    (S('ui_click.wav'), 29.12, -10, None, 0),
    *[x for t in (31.34, 32.42) for x in ((S('whoosh_4.wav'), t - 0.1, -12, None, 0), (L('sfx_stamp.mp3'), t + 0.3 - 0.196, -5, 0.6, 0))],
    (S('gold_pop.wav'), 34.66, -3, None, 0),
    (S('bass_impact.wav'), 35.43, -8, 1.2, 0),
    (S('gold_pop.wav'), 36.78, -3, None, 0), (S('bass_impact.wav'), 36.78, -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), 39.3, -8, None, 0), *[(S('ui_click.wav'), 39.7 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), 45.06, -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.35, -9, None, 0) for c in (4.6, 9.3, 13.85, 16.9, 29.0, 35.3)],
]
if __name__ == '__main__':
    import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__)))
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('survey', VO_PARTS, MUSIC_PARTS, CUES, 46.0)
