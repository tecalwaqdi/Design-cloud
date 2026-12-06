"""Audio mix for the EL-SHATER ad (51.5 s). Writes output/mix_full.wav and output/mix_no_vo.wav.
VO: take A (ElevenLabs, RAED ALOTAIBI, eleven_v4), split in two so a beat of silence lands before «لا…».
Music: music_a, re-edited on its 2-bar grid (120 BPM, downbeats at 16.31 + 2.0025k s) so the drop hits on «الشاطر!».
"""
import os
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets', 'audio')
OUT = os.path.join(ROOT, 'output')
SHIFT = 2.0025  # one music bar of extra room for the re-recorded section (see remotion/src/data.ts)
SH = lambda t: t + SHIFT
DUR = SH(49.5)
VO = os.path.join(A, 'vo_a.mp3')
VO_HOOK = os.path.join(A, 'vo_hook.mp3')  # hook line re-recorded: correct «سِجِلّ تِجَارِيّ»
VO_FIX = os.path.join(A, 'vo_fix.mp3')  # «مكتب مرخّص … وتصاريح السلامة» re-recorded with corrected pronunciation
MUSIC = os.path.join(A, 'music_a.mp3')

# (file, vo_in, vo_out, ad_time)
VO_PARTS = [
    (VO_HOOK, 0.0, 4.10, 0.30),        # «سِجِلّ تِجَارِيّ… رخصة بلدية… دفاع مدني… زكاة وضريبة…» (re-recorded, same word timing)
    (VO, 4.10, 6.45, 4.40),            # «وكل جهة… تبي لها مشوار؟!»
    (VO, 6.45, 10.56, 7.30),           # «لا… خلّها على الشاطر! الشاطر لخدمات الأعمال.»
    (VO_FIX, 0.0, 4.10, 11.29),        # «مكتب مرخّص، بخبرة أكثر من إحدى عشرة سنة.»
    (VO_FIX, 4.16, 8.75, 15.79),       # «نخلّص لك سجلاتك التجارية، ورخص البلدية، وتصاريح السلامة.»
    (VO, 17.90, 42.40, 17.90 + 0.85 + SHIFT),
]
# (music_in, music_out, ad_time): drop 16.31 → ad 8.69; jump back 4 bars at a downbeat (32.33 → 24.32)
# v2: jump of 5 bars (34.33 → 24.32) instead of 4, which adds the extra bar
MUSIC_PARTS = [(7.62, 34.33, 0.0), (24.32, 50.0, 26.71)]

S = lambda n: os.path.join(A, 'sfx', n)
L = lambda n: os.path.join(A, n)

# card / service cue times (ad seconds) — mirror remotion/src/data.ts
cards = [0.38, 1.42, 2.38, 3.26]
svcs = [16.43, 17.95, 19.15] + [SH(t) for t in (18.77, 20.85, 22.61, 24.53, 26.77, 27.89, 29.25)]
cuts = [9.5, 15.75, SH(30.5), SH(36.1), SH(39.4)]

# (file, ad_time, gain_db, trim_len or None, trim_start)
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit (~3.5 s). Mid-video it is cut before the hit (0.95);
# the last one lands its hit right after the last spoken word, never under the voice (client: «صوتين متداخلين»).
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
CUES = [
    (L('sfx_clock.mp3'), 0.0, -11, 6.9, 0.42),
]
for i, t in enumerate(cards):
    CUES += [(S(f'whoosh_{i + 1}.wav'), t - 0.12, -13, None, 0), (L('sfx_stamp.mp3'), t + 0.233 - 0.196, -2, 0.6, 0), (S('bass_impact.wav'), t + 0.233, -14, 0.8, 0)]
CUES += [
    (S('whoosh_big.wav'), 4.45, -10, None, 0),
    *[(S('soft_pop.wav'), 4.6 + k * 0.3, -9, None, 0) for k in range(4)],
    (S('bass_impact.wav'), 5.42, -9, 1.2, 0),
    (S('riser.wav'), 5.7, -15, 1.55, 0),
    # «لا…» freeze
    (S('record_scratch.mp3'), 7.28, -5, 0.45, 0),
    (S('bass_impact.wav'), 7.49, -8, 1.2, 0),
    # «الشاطر!» hit
    (S('whoosh_big.wav'), 8.69 - 0.55, -6, None, 0),
    (S('bass_impact_final.wav'), 8.69, -1, None, 0),
    (L('sfx_paper.mp3'), 8.69 - 0.90, -3, None, 0),
    (S('logo_reveal.wav'), 8.69 - 0.37, -6, 0.95, 0),
    # brand
    (S('ui_click.wav'), 9.62, -10, None, 0),
    (S('whoosh_2.wav'), 11.31, -9, None, 0), (S('gold_pop.wav'), 11.71, -6, None, 0),
    (S('whoosh_3.wav'), 12.52, -9, None, 0), (S('gold_pop.wav'), 14.93, -4, None, 0),
    # services: header + each card + its check stamp
    (S('soft_pop.wav'), 15.86, -6, None, 0),
]
for t in svcs:
    CUES += [(S('whoosh_4.wav'), t - 0.2, -13, None, 0), (L('sfx_stamp.mp3'), t + 0.38 - 0.196, -5, 0.6, 0), (S('soft_pop.wav'), t + 0.40, -10, None, 0)]
CUES += [(S('whoosh_5.wav'), SH(t), -11, None, 0) for t in (18.65, 22.50, 26.65)]
LATE = [
    # 40+ government bodies
    (S('bass_impact.wav'), 30.53, -6, 1.6, 0),
    *[(S('ui_click.wav'), 32.61 + k * 0.17, -14, None, 0) for k in range(6)],
    (S('gold_pop.wav'), 32.61, -7, None, 0),
    *[(S('bass_impact.wav'), t, -8, 1.0, 0) for t in (33.81, 34.61, 35.41)],
    *[(S('whoosh_3.wav'), t - 0.18, -11, None, 0) for t in (33.81, 34.61, 35.41)],
    # slogan
    (S('gold_pop.wav'), 37.33, -9, None, 0),
    (S('gold_pop.wav'), 38.21, -4, None, 0), (S('bass_impact.wav'), 38.21, -10, 1.4, 0),
    # CTA + end card
    (S('gold_pop.wav'), 39.52, -3, None, 0), (S('bass_impact.wav'), 39.52, -6, 1.4, 0),
    (S('logo_reveal.wav'), VO_END - 0.95 - SHIFT, -5, None, 0),
    (S('soft_pop.wav'), 42.37, -6, None, 0),
    (S('whoosh_2.wav'), 43.1, -8, None, 0),
    *[(S('ui_click.wav'), 43.5 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), 48.72, -9, None, 0),
]
CUES += [(fp, SH(t), g, tl, ts) for fp, t, g, tl, ts in LATE]  # everything after the fixed window
for c in cuts:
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
                      f'afade=t=in:d={0.005 if k == 0 else 0.03},afade=t=out:st={b - a - 0.0}:d=0.03,adelay={ms}|{ms}[m{k}]')
        mus.append(f'[m{k}]')
    chains.append(f'{"".join(mus)}amix=inputs={len(mus)}:normalize=0,volume=-5dB,afade=t=out:st={DUR - 0.6}:d=0.6[music]')
    fx = []
    for k, (path, at, gain, tlen, tstart) in enumerate(CUES):
        i = add(path)
        trim = f'atrim={tstart}:{tstart + tlen},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, tlen - 0.15)}:d=0.15,' if tlen else (f'atrim=start={tstart},' if tstart else '')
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
    build(True, os.path.join(OUT, 'mix_full.wav'))
    build(False, os.path.join(OUT, 'mix_no_vo.wav'))
    print('mixes written')
