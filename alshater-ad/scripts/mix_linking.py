"""Mix for «ربط الرخص البلدية والتشغيلية بالسجل التجاري» (39.6 s, voice: Rashed). Times mirror remotion/src/Linking.tsx (LT / LCUTS)."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from mixlib import ROOT, S, L, build_all
VO = os.path.join(ROOT, 'assets', 'linking', 'vo.mp3')
SOL = os.path.join(ROOT, 'assets', 'linking', 'vo_sol.mp3')  # «رخصتك وسجلك على خط واحد… والشاطر يربطها لك» (client fix)
CTA = os.path.join(ROOT, 'assets', 'linking', 'vo_cta.mp3')  # «اربط رخصتك اليوم… واترك المتابعة على الشاطر»
HOOK = os.path.join(ROOT, 'assets', 'linking', 'vo_hook.wav')  # «رخصك التشغيلية، ومنها رخصتك البلدية…» (client: municipal licence is one of the operational licences)
VO_PARTS = [(HOOK, 0.0, 5.19, 0.05), (VO, 5.0, 25.36, 5.25), (SOL, 0.0, 4.96, 25.72), (CTA, 0.0, 3.84, 30.75)]
# music_a: intro ends on a downbeat, restart → drop (16.31) at 25.83 on «سجلك ورخصك»; jump 24.32 → 44.34 so the resolve lands at 37.85
MUSIC_PARTS = [(6.50, 16.31, 0.0), (0.29, 24.32, 9.81), (44.34, 50.0, 33.84)]
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
A = lambda v: v + 0.25
T = dict(rukhsa1=0.2, rukhsa2=1.65, marbuta=3.72, rabt=A(5.253), jihat=A(7.32), yarbut=A(8.72),
         tijara=A(13.2), baladiyat=A(14.36), maniha=A(16.4), idha=A(19.0), tataarad=A(20.4), gharamat=A(21.84), tajdid=A(23.44),
         drop=25.63, khat=27.28, shater=28.76, irbit=30.96, utruk=32.51, card=35.6, final=37.85)
CUTS = (5.32, 12.45, 19.1, 25.55, 30.6)
CUES = [
    (S('bass_impact.wav'), 0.3, -10, 1.0, 0),
    (S('riser.wav'), 0.2, -16, 1.2, 0),
    (S('soft_pop.wav'), T['rukhsa1'], -9, None, 0), (S('soft_pop.wav'), T['rukhsa2'], -9, None, 0),
    (S('whoosh_3.wav'), T['marbuta'] - 0.25, -11, None, 0),
    (S('ui_click.wav'), T['rabt'] + 0.05, -6, None, 0), (S('bass_impact.wav'), T['rabt'] + 0.2, -9, 1.0, 0),
    (L('sfx_paper.mp3'), T['yarbut'] - 0.2, -8, None, 0),
    *[x for k in ('tijara', 'baladiyat', 'maniha') for x in ((S('whoosh_4.wav'), T[k] - 0.3, -12, None, 0), (S('ui_click.wav'), T[k] - 0.02, -8, None, 0))],
    (S('bass_impact.wav'), T['idha'] + 0.45, -7, 1.2, 0), (S('record_scratch.mp3'), T['idha'] + 0.4, -15, 0.5, 0),
    (S('bass_impact.wav'), T['tataarad'], -8, 1.0, 0),
    (S('bass_impact.wav'), T['gharamat'], -8, 1.0, 0),
    (L('sfx_clock.mp3'), T['tajdid'], -10, 1.6, 0),
    (S('riser.wav'), T['drop'] - 1.5, -12, 1.5, 0),
    (S('whoosh_big.wav'), T['drop'] - 0.55, -7, None, 0), (S('bass_impact_final.wav'), T['drop'] + 0.25, -3, 2.4, 0),
    (S('ui_click.wav'), T['drop'] + 0.3, -6, None, 0),
    (S('whoosh_4.wav'), T['khat'] + 0.05, -11, None, 0),
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0), (S('gold_pop.wav'), T['shater'], -5, None, 0),
    (S('bass_impact.wav'), T['irbit'], -8, 1.2, 0),
    (S('bass_impact.wav'), T['utruk'], -6, 1.4, 0), (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0), *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
    *[(S('whoosh_big.wav'), c - 0.3, -9, 1.2, 0) for c in CUTS],
]
if __name__ == '__main__':
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    build_all('linking', VO_PARTS, MUSIC_PARTS, CUES, 39.6)
