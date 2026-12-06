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
VO2 = os.path.join(N, 'vo2_a.mp3')  # v2: first-video tone, every «سجل» phonetic (/sidʒillak/, /assidʒill/)
VO_PARTS = [(VO2, 0.0, 4.18, 0.25), (VO2, 4.18, 23.98, 0.70 + 4.18), (VO2, 24.0, 35.95, 24.0 + 1.977)]
# music_a on its 2-bar grid (downbeats 16.31 ± 2.0025k): 5 intro bars, restart the intro so the drop (16.31) hits at 26.03,
# then jump 30.33 → 44.34 so the resolve (48.35) lands at 44.06
MUSIC_PARTS = [(6.30, 16.31, 0.0), (0.29, 30.33, 10.01), (44.34, 50.0, 40.05)]

S = lambda n: os.path.join(A, 'sfx', n)
L = lambda n: os.path.join(A, n)
P = lambda n: os.path.join(B, n)

# (file, ad_time, gain_db, trim_len or None, trim_start) — times mirror Annual.tsx (AT)
T = dict(yitallaq=1.57, stamp=2.93, tadri=3.77, nidham=5.01, lazim=6.22, kulSana=8.62,
         qayd=10.17, yabda=11.18, tisaeen=14.22, yitallaq2=15.06, taaleeq=17.26, struck=18.95,
         qaim=22.34, muallaq=23.06, mashtub=23.85, khalli=26.03, qayim=27.10, shater=28.02, name=28.83,
         taakeed=31.02, wagtih=33.54, ihtirafia=34.14, qabl=35.38, kallimna=36.86, card=38.6, final=44.06)
# logo_reveal.wav: riser 0–1.0 s, then a choir-like chord hit (~3.5 s). Mid-video it is cut before the hit (0.95);
# the last one lands its hit right after the last spoken word, never under the voice (client: «صوتين متداخلين»).
VO_END = max(at + b - a for _, a, b, at in VO_PARTS)
CUES = [
    (S('whoosh_2.wav'), 0.0, -10, None, 0),
    (L('sfx_clock.mp3'), 0.0, -14, 4.8, 0.42),
    (P('sfx_alarm.mp3'), T['yitallaq'] - 0.05, -8, None, 0),
    (L('sfx_stamp.mp3'), T['stamp'] - 0.196, -1, 0.6, 0), (S('bass_impact.wav'), T['stamp'], -6, 1.2, 0),
    (S('soft_pop.wav'), T['tadri'], -7, None, 0),
    (S('whoosh_big.wav'), 4.55, -8, None, 0), (S('bass_impact.wav'), T['nidham'], -10, 1.0, 0),
    (S('ui_click.wav'), T['lazim'], -10, None, 0),
    (S('gold_pop.wav'), T['kulSana'], -5, None, 0), (S('bass_impact.wav'), T['kulSana'], -10, 1.0, 0),
    *[(S('soft_pop.wav'), T[k], -7, None, 0) for k in ('qayd', 'yabda', 'taaleeq')],
    *[(S('whoosh_4.wav'), T[k] - 0.2, -13, None, 0) for k in ('qayd', 'yabda', 'yitallaq2', 'taaleeq')],
    (S('whoosh_4.wav'), T['struck'] - 0.33, -13, None, 0),
    (L('sfx_clock.mp3'), T['tisaeen'], -11, 0.9, 0.42),
    (P('sfx_alarm.mp3'), T['yitallaq2'] - 0.04, -9, None, 0),
    (L('sfx_stamp.mp3'), T['struck'] - 0.196, -3, 0.6, 0), (S('bass_impact.wav'), T['struck'], -6, 1.2, 0),
    (S('whoosh_big.wav'), 19.6, -9, None, 0),
    *[x for k in ('qaim', 'muallaq', 'mashtub') for x in ((S('whoosh_3.wav'), T[k] - 0.2, -11, None, 0), (S('bass_impact.wav'), T[k], -9, 1.0, 0))],
    (S('riser.wav'), 24.45, -12, 1.55, 0),
    (S('whoosh_big.wav'), T['khalli'] - 0.55, -7, None, 0),
    (S('bass_impact_final.wav'), T['khalli'], -2, None, 0),
    (S('gold_pop.wav'), T['qayim'], -3, None, 0),
    (S('logo_reveal.wav'), T['shater'] - 0.37, -5, 0.95, 0),
    (S('ui_click.wav'), T['name'], -10, None, 0),
    (S('whoosh_4.wav'), T['taakeed'] - 0.1, -12, None, 0), (L('sfx_stamp.mp3'), T['taakeed'] + 0.28 - 0.196, -5, 0.6, 0), (S('soft_pop.wav'), T['taakeed'] + 0.3, -10, None, 0),
    (S('gold_pop.wav'), T['taakeed'] + 0.47, -7, None, 0),
    (S('bass_impact.wav'), T['wagtih'], -9, 1.0, 0), (S('gold_pop.wav'), T['ihtirafia'], -5, None, 0),
    (S('bass_impact.wav'), T['qabl'], -8, 1.2, 0),
    (S('gold_pop.wav'), T['kallimna'], -3, None, 0), (S('bass_impact.wav'), T['kallimna'], -6, 1.4, 0),
    (S('logo_reveal.wav'), VO_END - 0.95, -5, None, 0),
    (S('whoosh_2.wav'), T['card'] - 0.2, -8, None, 0),
    *[(S('ui_click.wav'), T['card'] + 0.2 + k * 0.17, -12, None, 0) for k in range(5)],
    (S('bass_impact_final.wav'), T['final'], -9, None, 0),
]
for c in (9.3, 28.75, 35.1):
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
    build(True, os.path.join(OUT, 'annual_mix_full.wav'))
    build(False, os.path.join(OUT, 'annual_mix_no_vo.wav'))
    print('mixes written')
