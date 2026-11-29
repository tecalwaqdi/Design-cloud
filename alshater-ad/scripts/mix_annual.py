"""Audio mix for «التأكيد السنوي لبيانات السجل التجاري» (45.2 s).
Writes output/annual_mix_full.wav and output/annual_mix_no_vo.wav. Cue times mirror remotion/src/Annual.tsx (AT).
"""
import os
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets', 'audio')
B = os.path.join(ROOT, 'assets', 'balady')
N = os.path.join(ROOT, 'assets', 'annual')
OUT = os.path.join(ROOT, 'output')
DUR = 45.2
VO = os.path.join(N, 'vo_a.mp3')
MUSIC = os.path.join(A, 'music_a.mp3')  # brand track

# beat of silence before the solution line («خلّ سجلّك دايم قايم…») so the music drop lands on «خلّ»
VO_HOOK = os.path.join(N, 'vo_hook_c.mp3')  # approved: first-video tone + phonetic «سِجِلَّك» (/sidʒillak/)
VO_PARTS = [(VO_HOOK, 0.0, 4.45, 0.25), (VO, 4.62, 24.55, 4.87), (VO, 24.60, 36.40, 25.93)]
# music_a on its 2-bar grid (downbeats 16.31 ± 2.0025k): 5 intro bars, restart the intro so the drop (16.31) hits at 26.03,
# then jump 30.33 → 44.34 so the resolve (48.35) lands at 44.06
MUSIC_PARTS = [(6.30, 16.31, 0.0), (0.29, 30.33, 10.01), (44.34, 50.0, 40.05)]

S = lambda n: os.path.join(A, 'sfx', n)
L = lambda n: os.path.join(A, n)
P = lambda n: os.path.join(B, n)

# (file, ad_time, gain_db, trim_len or None, trim_start)
CUES = [
    # hook: card slides in, «يتعلّق» (amber), «وينشطب!» (red stamp)
    (S('whoosh_2.wav'), 0.0, -10, None, 0),
    (L('sfx_clock.mp3'), 0.0, -14, 4.8, 0.42),
    (P('sfx_alarm.mp3'), 1.52, -8, None, 0),
    (L('sfx_stamp.mp3'), 3.17 - 0.196, -1, 0.6, 0), (S('bass_impact.wav'), 3.17, -6, 1.2, 0),
    (S('soft_pop.wav'), 4.17, -7, None, 0),
    # the new system
    (S('whoosh_big.wav'), 4.55, -8, None, 0), (S('bass_impact.wav'), 5.05, -10, 1.0, 0),
    (S('ui_click.wav'), 6.33, -10, None, 0),
    (S('gold_pop.wav'), 8.65, -5, None, 0), (S('bass_impact.wav'), 8.65, -10, 1.0, 0),
    # timeline
    *[(S('soft_pop.wav'), t, -7, None, 0) for t in (10.21, 11.13, 17.21)],
    *[(S('whoosh_4.wav'), t - 0.2, -13, None, 0) for t in (10.21, 11.13, 15.09, 17.21, 18.85)],
    (L('sfx_clock.mp3'), 14.21, -11, 0.9, 0.42),
    (P('sfx_alarm.mp3'), 15.05, -9, None, 0),
    (L('sfx_stamp.mp3'), 19.0 - 0.196, -3, 0.6, 0), (S('bass_impact.wav'), 19.0, -6, 1.2, 0),
    # three states
    (S('whoosh_big.wav'), 19.75, -9, None, 0),
    *[x for t in (22.25, 23.05, 23.97) for x in ((S('whoosh_3.wav'), t - 0.2, -11, None, 0), (S('bass_impact.wav'), t, -9, 1.0, 0))],
    (S('riser.wav'), 24.45, -12, 1.55, 0),
    # solution: drop on «خلّ», «قايم», logo on «الشاطر»
    (S('whoosh_big.wav'), 26.03 - 0.55, -7, None, 0),
    (S('bass_impact_final.wav'), 26.03, -2, None, 0),
    (S('gold_pop.wav'), 27.09, -3, None, 0),
    (S('logo_reveal.wav'), 27.97 - 0.37, -5, None, 0),
    # service
    (S('ui_click.wav'), 28.83, -10, None, 0),
    (S('whoosh_4.wav'), 30.91, -12, None, 0), (L('sfx_stamp.mp3'), 31.29 - 0.196, -5, 0.6, 0), (S('soft_pop.wav'), 31.31, -10, None, 0),
    (S('gold_pop.wav'), 31.48, -7, None, 0),
    (S('bass_impact.wav'), 33.37, -9, 1.0, 0), (S('gold_pop.wav'), 33.97, -5, None, 0),
    # CTA + end card
    (S('bass_impact.wav'), 35.22, -8, 1.2, 0),
    (S('gold_pop.wav'), 36.65, -3, None, 0), (S('bass_impact.wav'), 36.65, -6, 1.4, 0),
    (S('logo_reveal.wav'), 36.55, -5, None, 0),
    (S('whoosh_2.wav'), 38.4, -8, None, 0),
    *[(S('ui_click.wav'), 38.8 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), 44.06, -9, None, 0),
]
for c in (9.45, 28.75, 35.1):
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
                      'acompressor=threshold=-20dB:ratio=3.5:attack=4:release=110:makeup=5dB,volume=2dB,asplit=2[vo][key]')
        chains.append('[music][key]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=320:makeup=1[md]')
        chains.append('[md][sfx][vo]amix=inputs=3:normalize=0[pre]')
    else:
        chains.append('[music][sfx]amix=inputs=2:normalize=0[pre]')
    chains.append(f'[pre]apad=whole_dur={DUR},atrim=0:{DUR},alimiter=limit=0.89:attack=3:release=50,loudnorm=I=-14:TP=-1.0:LRA=9,aresample=48000[out]')
    run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(chains), '-map', '[out]', '-ar', '48000', '-ac', '2', out_wav])


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    build(True, os.path.join(OUT, 'annual_mix_full.wav'))
    build(False, os.path.join(OUT, 'annual_mix_no_vo.wav'))
    print('mixes written')
