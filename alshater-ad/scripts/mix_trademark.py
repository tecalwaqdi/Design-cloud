"""Mix for «الاسم التجاري والعلامة التجارية» (55 s). Cue times mirror remotion/src/Trademark.tsx (TT / TCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, P, build_all
VO = os.path.join(ROOT, 'assets', 'trademark', 'vo_a.mp3')
D = 4.005  # 2-bar hold for the trademark-services list before «احمِ اسمك…»
FIX = os.path.join(ROOT, 'assets', 'trademark', 'vo_fix_hook.mp3')  # «وتحسب علامتك محمية» + «منشأتك» re-recorded (phonetic), 0.70 s longer
VO_PARTS = [(FIX, 0.0, 11.30, 0.25), (VO, 10.60, 29.0, 11.55), (VO, 29.0, 39.69, 30.01), (VO, 39.69, 43.10, 39.69 + 1.01 + D)]  # beat before «هويتك التجارية…»
# music_a: 7 bars of intro (2.29→16.31), restart → drop at 30.04; jump 32.33 → 44.34 → resolve at 50.07
# + bars 24.32→28.325 repeated once (seamless downbeat loop) for the 2-bar hold
MUSIC_PARTS = [(2.29, 16.31, 0.0), (0.29, 28.325, 14.02), (24.32, 32.33, 42.055), (44.34, 50.0, 46.06 + D)]
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit; it lands right after the last spoken word, never under the voice.
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
CUES = [
    (S('whoosh_2.wav'), 0.2, -10, None, 0), (L('sfx_stamp.mp3'), 0.73 - 0.196, -3, 0.6, 0),
    (S('soft_pop.wav'), 2.57, -8, None, 0),
    (S('bass_impact.wav'), 3.29, -5, 1.2, 0), (S('shatter.wav'), 3.29, -9, 1.0, 0), (P('sfx_alarm.mp3'), 3.25, -9, None, 0),
    *[(S('soft_pop.wav'), t, -8, None, 0) for t in (5.13, 7.25, 8.25)],
    (S('whoosh_3.wav'), 10.8, -9, None, 0), (S('bass_impact.wav'), 11.25, -10, 1.0, 0),
    *[(S('soft_pop.wav'), t, -8, None, 0) for t in (13.53, 14.33, 18.25)],
    (S('gold_pop.wav'), 16.77, -5, None, 0),
    (S('whoosh_3.wav'), 20.3, -9, None, 0), (S('bass_impact.wav'), 20.53, -9, 1.0, 0), (S('soft_pop.wav'), 23.77, -8, None, 0),
    (S('bass_impact.wav'), 27.61, -6, 1.2, 0), (P('sfx_alarm.mp3'), 27.57, -9, None, 0),
    (S('riser.wav'), 28.6, -12, 1.4, 0),
    (S('whoosh_big.wav'), 30.04 - 0.55, -7, None, 0), (S('bass_impact_final.wav'), 30.04, -3, 2.6, 0),
    (S('gold_pop.wav'), 32.45, -5, 0.6, 0),
    (S('whoosh_big.wav'), 34.95 - 0.35, -16, 0.7, 0),  # soft cut under the VO pause (no click on «الشاطر»)
    *[x for t in (37.29, 39.09) for x in ((S('whoosh_4.wav'), t - 0.1, -12, None, 0), (L('sfx_stamp.mp3'), t + 0.38 - 0.196, -5, 0.6, 0))],
    (S('whoosh_3.wav'), 40.65, -10, None, 0), *[(S('soft_pop.wav'), 41.08 + k * 0.3, -9, None, 0) for k in range(6)],
    (S('bass_impact.wav'), 40.99 + D, -8, 1.2, 0),
    (S('gold_pop.wav'), 43.01 + D, -3, None, 0), (S('bass_impact.wav'), 43.01 + D, -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -7, None, 0),  # its chord hit is ~1.0 s in: land it AFTER «كلّم الشاطر», never under the VO
    (S('whoosh_2.wav'), 44.8 + D, -8, None, 0), *[(S('ui_click.wav'), 45.2 + D + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), 50.07 + D, -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.35, -9, None, 0) for c in (3.9, 25.45, 40.9 + D)],
]
# re-timing after the hook fix: hook cues follow the new word times, cues from «أما» to the warning move 0.70 s later
_HOOK = {2.57: 2.77, 3.29: 3.61, 3.25: 3.57, 5.13: 5.45, 7.25: 7.69, 8.25: 8.77, 3.9 - 0.35: 4.2 - 0.35}
def _m(t):
    for k, v in _HOOK.items():
        if abs(t - k) < 1e-6:
            return v
    return t + 0.70 if 10.5 <= t < 28.5 else t
CUES[:] = [(p, _m(t), g, tl, ts) for p, t, g, tl, ts in CUES]
if __name__ == '__main__':
    import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__)))
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('trademark', VO_PARTS, MUSIC_PARTS, CUES, 55.0)
