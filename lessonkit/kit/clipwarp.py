"""Lip-sync by varying the Flow video's speed word by word.

The voice plays whole, at speed 1.0, with no splits. The video is re-timed piecewise: between one
actor word and the next it runs at its own speed (between MIN_SPEED and MAX_SPEED), so each actor
word lands on the matching voice word. Used when a single speed cannot keep every word within
0.1 s, e.g. when the voice has more words than the actor's mouth.
"""
import json, subprocess
import numpy as np
from .audio import load, save, SR

MIN_SPEED = 0.62
MAX_SPEED = 1.0


def _plan(a, v, L, o, smin, smax):
    """Output times T for actor word starts a, each within L of voice word o+v, slopes within [smin, smax].
    Returns None if impossible. Prefers speed 1.0 where there is room."""
    n = len(a)
    I = []
    lo, hi = a[0] / smax, a[0] / smin
    for i in range(n):
        if i:
            da = a[i] - a[i - 1]
            lo, hi = lo + da / smax, hi + da / smin
        lo, hi = max(lo, o + v[i] - L), min(hi, o + v[i] + L)
        if lo > hi + 1e-9:
            return None
        I.append((lo, hi))
    B = [None] * n           # backward-feasible sets
    B[-1] = I[-1]
    for i in range(n - 2, -1, -1):
        da = a[i + 1] - a[i]
        lo, hi = max(I[i][0], B[i + 1][0] - da / smin), min(I[i][1], B[i + 1][1] - da / smax)
        if lo > hi + 1e-9:
            return None
        B[i] = (lo, hi)
    T = []
    for i in range(n):
        want = a[0] if i == 0 else T[-1] + (a[i] - a[i - 1])
        lo, hi = B[i]
        if i:
            da = a[i] - a[i - 1]
            lo, hi = max(lo, T[-1] + da / smax), min(hi, T[-1] + da / smin)
        T.append(min(max(want, lo), hi))
    return T


def fit(raw_video, voice_wav, voice_words, actor_starts, out_video, out_voice, out_json,
        smin=MIN_SPEED, smax=MAX_SPEED):
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                raw_video], capture_output=True, text=True).stdout)
    a = list(actor_starts)
    v = [w[0] for w in voice_words]
    voice = load(voice_wav)
    vlen = len(voice) / SR
    best = None
    for o in np.arange(0.0, max(a) + 0.5, 0.01):
        lo_L, hi_L = 0.0, 1.0
        if _plan(a, v, hi_L, o, smin, smax) is None:
            continue
        for _ in range(24):
            mid = (lo_L + hi_L) / 2
            if _plan(a, v, mid, o, smin, smax) is None:
                lo_L = mid
            else:
                hi_L = mid
        if best is None or hi_L < best[0] - 1e-4:
            best = (hi_L, o)
    L, o = best
    T = _plan(a, v, L + 1e-6, o, smin, smax)
    # segments of the source video: [src0, src1] -> speed
    knots = [(0.0, 0.0)] + list(zip(a, T))
    segs = []
    for (s0, t0), (s1, t1) in zip(knots, knots[1:]):
        if s1 - s0 > 1e-3:
            segs.append((s0, s1, (s1 - s0) / max(1e-3, t1 - t0)))
    tail_speed = min(smax, max(smin, segs[-1][2])) if segs else 1.0
    segs.append((a[-1], dur, tail_speed))
    vdur = sum((s1 - s0) / sp for s0, s1, sp in segs)
    total = max(vdur, o + vlen + 0.15)
    hold = total - vdur
    # voice track: the whole voice at offset o
    track = np.zeros(int(round(total * SR)), np.float32)
    i0 = int(round(o * SR))
    track[i0:i0 + len(voice)] = voice[: len(track) - i0]
    save(out_voice, track)
    # video: trim + setpts per segment, concat, interpolate to 24 fps
    parts, labels = [], []
    for k, (s0, s1, sp) in enumerate(segs):
        parts.append("[0:v]trim=start=%.4f:end=%.4f,setpts=(PTS-STARTPTS)/%.5f[v%d]" % (s0, s1, sp, k))
        labels.append("[v%d]" % k)
    chain = "".join(labels) + "concat=n=%d:v=1:a=0," % len(segs)
    chain += "minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1,scale=1920:1080:flags=lanczos"
    if hold > 0:
        chain += ",tpad=stop_mode=clone:stop_duration=%.3f" % hold
    chain += ",fps=24[out]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw_video, "-an", "-filter_complex", ";".join(parts + [chain]),
                    "-map", "[out]", "-t", "%.3f" % total, "-c:v", "libx264", "-crf", "14", "-preset", "medium",
                    "-pix_fmt", "yuv420p", out_video], check=True)
    lags = [round(o + v[i] - T[i], 3) for i in range(len(a))]
    info = dict(mode="warp", voice_offset=round(o, 3), speeds=[round(s[2], 3) for s in segs],
                min_speed=round(min(s[2] for s in segs), 3), hold=round(hold, 3), dur=round(total, 3), pieces=1,
                max_lag=round(max(abs(x) for x in lags), 3), lags=lags,
                speech=[(round(o, 3), round(o + vlen, 3))])
    with open(out_json, "w") as f:
        json.dump(info, f, indent=1)
    return info
