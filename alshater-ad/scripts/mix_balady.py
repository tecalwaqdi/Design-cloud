"""Audio mix for the «تنبيه: الترخيص البلدي خلال 30 يوم» video (31.5 s).
Writes output/balady_mix_full.wav and output/balady_mix_no_vo.wav. Cue times mirror remotion/src/Balady.tsx (BT).
"""
import os
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets', 'audio')
B = os.path.join(ROOT, 'assets', 'balady')
OUT = os.path.join(ROOT, 'output')
DUR = 31.5
VO = os.path.join(B, 'vo_a.mp3')
MUSIC = os.path.join(A, 'music_a.mp3')  # brand track (same as the main ad) — sonic identity

# (file, vo_in, vo_out, ad_time): beat of silence after «…من سجلّك التجاري!»
VO_FIX = os.path.join(B, 'vo_fix.mp3')  # «عندك ثلاثين يوم بس… تِجَهِز فِيهَا الترخيص البلدي لنشاطك.» re-recorded (client chose «تِجَهِز»)
VO_PARTS = [
    (VO, 0.0, 1.55, 0.25),              # «وصلتك هالرسالة؟!»
    (VO_FIX, 0.0, 1.96, 1.64),          # «عندك ثلاثين يوم بس…»
    (VO_FIX, 1.96, 4.45, 3.60),         # «تِجَهِز فيها الترخيص البلدي لنشاطك.»
    (VO, 5.90, 9.80, 6.15),             # «وإذا ما التزمت؟ …»
    (VO, 9.85, 22.62, 10.65),
]
# music_a: drop 16.31 → «الشاطر!» at 12.36 (offset 3.95); bar-aligned jump 30.33 → 44.34 lands the resolve (48.35) at 30.39
MUSIC_PARTS = [(3.95, 30.33, 0.0), (44.34, 50.0, 26.38)]

S = lambda n: os.path.join(A, 'sfx', n)
L = lambda n: os.path.join(A, n)
P = lambda n: os.path.join(B, n)

# (file, ad_time, gain_db, trim_len or None, trim_start)
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit (~3.5 s). Mid-video it is cut before the hit (0.95);
# the last one lands its hit right after the last spoken word, never under the voice (client: «صوتين متداخلين»).
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
CUES = [
    # hook: phone buzz + SMS chime, message opens, highlights
    (P('sfx_phone.mp3'), 0.0, -2, 0.65, 0),
    (P('sfx_phone.mp3'), 0.22, -5, 0.70, 1.98),
    (S('whoosh_2.wav'), 1.70, -11, None, 0),
    (S('whoosh_3.wav'), 1.80, -12, None, 0),
    (L('sfx_stamp.mp3'), 2.25 - 0.196, -4, 0.6, 0), (S('bass_impact.wav'), 2.25, -10, 1.0, 0),
    (S('soft_pop.wav'), 2.30, -8, None, 0),
    (S('whoosh_4.wav'), 4.20, -12, None, 0), (S('ui_click.wav'), 4.33, -8, None, 0),
    # risk
    (P('sfx_alarm.mp3'), 5.92, -3, None, 0),
    (L('sfx_clock.mp3'), 5.95, -12, 4.4, 0.42),
    (S('whoosh_4.wav'), 7.25, -10, None, 0),
    (S('bass_impact.wav'), 7.77, -8, 1.2, 0),
    (L('sfx_paper.mp3'), 7.97 - 0.90, -5, None, 0),
    (S('shatter.wav'), 7.97, -10, 1.0, 0),
    (S('record_scratch.mp3'), 9.95, -7, 0.45, 0),
    # «لا تشيل هم… خلّها على الشاطر!»
    (S('whoosh_1.wav'), 10.70, -11, None, 0),
    (S('whoosh_big.wav'), 12.36 - 0.55, -6, None, 0),
    (S('bass_impact_final.wav'), 12.36, -1, None, 0),
    (S('logo_reveal.wav'), 12.36 - 0.37, -6, 0.95, 0),
    # solution
    (S('ui_click.wav'), 13.33, -10, None, 0),
    *[x for t in (15.92, 17.36) for x in ((S('whoosh_4.wav'), t - 0.2, -12, None, 0), (L('sfx_stamp.mp3'), t + 0.38 - 0.196, -5, 0.6, 0), (S('soft_pop.wav'), t + 0.40, -10, None, 0))],
    (S('gold_pop.wav'), 16.45, -6, None, 0),
    (S('bass_impact.wav'), 19.04, -9, 1.0, 0), (S('gold_pop.wav'), 19.68, -5, None, 0),
    # CTA + end card
    (S('bass_impact.wav'), 20.85, -7, 1.2, 0),
    (L('sfx_paper.mp3'), 21.36 - 0.90, -7, None, 0),
    (S('gold_pop.wav'), 22.08, -3, None, 0), (S('bass_impact.wav'), 22.08, -6, 1.4, 0),
    (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), 24.0, -8, None, 0),
    *[(S('ui_click.wav'), 24.4 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), 30.39, -9, None, 0),
]
for c in (13.25, 20.75):
    CUES.append((S('whoosh_big.wav'), c - 0.45, -8, None, 0))


def run(cmd):
    subprocess.run(cmd, check=True)


def build(with_vo, out_wav):
    inputs, chains = [], []

    def add(path):
        inputs.extend(['-i', path])
        return len(inputs) // 2 - 1

    mus = []
    for k, (a, b, at) in enumerate(MUSIC_PARTS):
        i = add(MUSIC)
        ms = int(round(at * 1000))
        chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={a}:{b + 0.03},asetpts=PTS-STARTPTS,'
                      f'afade=t=in:d={0.3 if k == 0 else 0.03},afade=t=out:st={b - a}:d=0.03,adelay={ms}|{ms}[m{k}]')
        mus.append(f'[m{k}]')
    chains.append(f'{"".join(mus)}amix=inputs={len(mus)}:normalize=0,volume=-5dB,afade=t=out:st={DUR - 0.8}:d=0.8[music]')
    fx = []
    for k, (path, at, gain, tlen, tstart) in enumerate(CUES):
        i = add(path)
        trim = f'atrim={tstart}:{tstart + tlen},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, tlen - 0.12)}:d=0.12,' if tlen else (f'atrim=start={tstart},' if tstart else '')
        ms = max(0, int(round(at * 1000)))
        chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,{trim}asetpts=PTS-STARTPTS,volume={gain}dB,adelay={ms}|{ms}[f{k}]')
        fx.append(f'[f{k}]')
    chains.append(f'{"".join(fx)}amix=inputs={len(fx)}:normalize=0[sfx]')
    if with_vo:
        vo = []
        for k, (src, a, b, at) in enumerate(VO_PARTS):
            i = add(src)
            ms = int(round(at * 1000))
            chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={a}:{b},asetpts=PTS-STARTPTS,'
                          f'afade=t=in:d=0.01,afade=t=out:st={b - a - 0.04}:d=0.04,adelay={ms}|{ms}[v{k}]')
            vo.append(f'[v{k}]')
        chains.append(f'{"".join(vo)}amix=inputs={len(vo)}:normalize=0,highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=2.5,'
                      'acompressor=threshold=-20dB:ratio=3.5:attack=4:release=110:makeup=5dB,volume=2dB,'
                      f'apad=whole_dur={DUR},atrim=0:{DUR},asplit=2[vo][key]')  # key must not end early
        chains.append('[music][key]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=320:makeup=1[md]')
        chains.append('[md][sfx][vo]amix=inputs=3:normalize=0[pre]')
    else:
        chains.append('[music][sfx]amix=inputs=2:normalize=0[pre]')
    chains.append(f'[pre]apad=whole_dur={DUR},atrim=0:{DUR},alimiter=limit=0.89:attack=3:release=50,loudnorm=I=-14:TP=-1.0:LRA=9,aresample=48000[out]')
    run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(chains), '-map', '[out]', '-ar', '48000', '-ac', '2', out_wav])


if __name__ == '__main__':
    import sys as _s, os as _o; _s.path.insert(0, _o.path.dirname(_o.path.abspath(__file__)))
    from cuefix import tame
    CUES[:] = tame(CUES, VO_PARTS)
    os.makedirs(OUT, exist_ok=True)
    build(True, os.path.join(OUT, 'balady_mix_full.wav'))
    build(False, os.path.join(OUT, 'balady_mix_no_vo.wav'))
    print('mixes written')
