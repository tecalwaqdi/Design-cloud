"""Shared audio-mix builder for the EL-SHATER videos (FFmpeg).
A video script defines VO_PARTS, MUSIC_PARTS, CUES and DUR, then calls build_all(name, ...).
"""
import os
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
A = os.path.join(ROOT, 'assets', 'audio')
OUT = os.path.join(ROOT, 'output')
MUSIC = os.path.join(A, 'music_a.mp3')  # brand track — sonic identity
S = lambda n: os.path.join(A, 'sfx', n)
L = lambda n: os.path.join(A, n)
P = lambda n: os.path.join(ROOT, 'assets', 'balady', n)


def _build(vo_parts, music_parts, cues, dur, with_vo, out_wav):
    inputs, chains = [], []

    def add(path):
        inputs.extend(['-i', path])
        return len(inputs) // 2 - 1

    mus = []
    for k, (a, b, at) in enumerate(music_parts):
        i = add(MUSIC)
        ms = int(round(at * 1000))
        chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={a}:{b + 0.03},asetpts=PTS-STARTPTS,'
                      f'afade=t=in:d={0.3 if k == 0 else 0.03},afade=t=out:st={b - a}:d=0.03,adelay={ms}|{ms}[m{k}]')
        mus.append(f'[m{k}]')
    chains.append(f'{"".join(mus)}amix=inputs={len(mus)}:normalize=0,volume=-5dB,afade=t=out:st={dur - 0.8}:d=0.8[music]')
    fx = []
    for k, (path, at, gain, tlen, tstart) in enumerate(cues):
        i = add(path)
        trim = f'atrim={tstart}:{tstart + tlen},asetpts=PTS-STARTPTS,afade=t=out:st={max(0, tlen - 0.12)}:d=0.12,' if tlen else (f'atrim=start={tstart},' if tstart else '')
        ms = max(0, int(round(at * 1000)))
        chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,{trim}asetpts=PTS-STARTPTS,volume={gain}dB,adelay={ms}|{ms}[f{k}]')
        fx.append(f'[f{k}]')
    chains.append(f'{"".join(fx)}amix=inputs={len(fx)}:normalize=0[sfx]')
    if with_vo:
        vo = []
        for k, (src, a, b, at) in enumerate(vo_parts):
            i = add(src)
            ms = int(round(at * 1000))
            chains.append(f'[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={a}:{b},asetpts=PTS-STARTPTS,'
                          f'afade=t=in:d=0.01,afade=t=out:st={b - a - 0.04}:d=0.04,adelay={ms}|{ms}[v{k}]')
            vo.append(f'[v{k}]')
        chains.append(f'{"".join(vo)}amix=inputs={len(vo)}:normalize=0,highpass=f=70,equalizer=f=3000:t=q:w=1.2:g=2.5,'
                      'acompressor=threshold=-20dB:ratio=3.5:attack=4:release=110:makeup=5dB,volume=2dB,'
                      f'apad=whole_dur={dur},atrim=0:{dur},asplit=2[vo][key]')  # padded: the sidechain key must never end early (it silenced the music)
        chains.append('[music][key]sidechaincompress=threshold=0.03:ratio=8:attack=15:release=320:makeup=1[md]')
        chains.append('[md][sfx][vo]amix=inputs=3:normalize=0[pre]')
    else:
        chains.append('[music][sfx]amix=inputs=2:normalize=0[pre]')
    chains.append(f'[pre]apad=whole_dur={dur},atrim=0:{dur},alimiter=limit=0.89:attack=3:release=50,loudnorm=I=-14:TP=-1.0:LRA=9,aresample=48000[out]')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(chains), '-map', '[out]', '-ar', '48000', '-ac', '2', out_wav], check=True)


def build_all(name, vo_parts, music_parts, cues, dur):
    os.makedirs(OUT, exist_ok=True)
    _build(vo_parts, music_parts, cues, dur, True, os.path.join(OUT, f'{name}_mix_full.wav'))
    _build(vo_parts, music_parts, cues, dur, False, os.path.join(OUT, f'{name}_mix_no_vo.wav'))
    print(name, 'mixes written')
