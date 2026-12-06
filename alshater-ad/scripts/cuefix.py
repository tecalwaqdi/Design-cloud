"""Client rule: no tonal SFX on top of the voice (it reads as a second voice).
gold_pop.wav has a bright harmonic «ding» (~0.6 s, long tail): under speech it is shortened and pulled down."""


def tame(cues, vo_parts):
    spans = [(at, at + b - a) for _, a, b, at in vo_parts]
    out = []
    for path, at, gain, tlen, ts in cues:
        if path.endswith('gold_pop.wav') and any(s - 0.1 <= at <= e for s, e in spans):
            out.append((path, at, min(gain, -12), 0.3, ts))
        else:
            out.append((path, at, gain, tlen, ts))
    return out
