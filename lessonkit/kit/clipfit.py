"""Lip-sync fit of a clip voice onto a Flow clip.

Rules: the voice always plays at speed 1.0 and is only split at its own pauses; each piece starts
on the actor's matching word (lag <= 0.1 s); if the pieces cannot fit, the video is slowed
(setpts + minterpolate, not below 0.62x); the last frame is held so the voice is never cut off.
"""
import json, subprocess
import numpy as np
from . import asr
from .audio import load, save, SR

MIN_SPEED = 0.62
PIECE_GAP = 0.16      # a pause in the voice at least this long may be a split point
MAX_LAG = 0.10


def fit(raw_video, voice_wav, voice_words, line_tokens, out_video, out_voice, out_json, actor_words=None):
    """voice_words: [(start,end)] per line token for the processed voice."""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                raw_video], capture_output=True, text=True).stdout)
    if actor_words is None:
        # automatic fallback; the recogniser's first-word stamps are unreliable, so check by
        # envelope + per-piece transcription and pass actor_words when they disagree
        a = load(raw_video, 16000)
        rec = asr.zip_words(a)
        actor_words, matched = asr.align(line_tokens, rec)
    else:
        matched = 1.0
    vw = voice_words
    voice = load(voice_wav)
    hop = int(0.01 * SR)
    rms = np.array([np.sqrt(np.mean(voice[k:k + hop] ** 2)) for k in range(0, len(voice) - hop, hop)])
    thresh = max(rms.max() * 10 ** (-40 / 20), np.percentile(rms, 10) * 3)

    def split(gap):
        """Pieces of the voice, split only at its own pauses of at least `gap` seconds."""
        pieces = [[0, 0]]
        for i in range(1, len(vw)):
            if vw[i][0] - vw[i - 1][1] >= gap:
                pieces.append([i, i])
            else:
                pieces[-1][1] = i
        spans = []   # start a little before the first word; end where the voice energy fades
        for k, (i, j) in enumerate(pieces):
            s = max(0.0, vw[i][0] - 0.06)
            limit = vw[pieces[k + 1][0]][0] - 0.03 if k + 1 < len(pieces) else len(voice) / SR
            e = vw[j][1]
            while e < min(limit, vw[j][1] + 0.7) and rms[min(len(rms) - 1, int(e / 0.01))] > thresh:
                e += 0.01
            spans.append((s, min(limit, e + 0.04)))
        return pieces, spans

    def layout(pieces, spans, speed):
        """Place the pieces to minimise the worst word lag (binary search on the allowed lag):
        each piece may start anywhere that keeps its words within the lag, pieces never overlap,
        and a piece's fading tail may be trimmed but never its last word."""
        offs = []
        for (i, j), (s, e) in zip(pieces, spans):
            # start = actor/speed - (vw - s) + lag for every word w in the piece
            need = [actor_words[w][0] / speed - (vw[w][0] - s) for w in range(i, j + 1)]
            offs.append((max(need), min(need)))

        def place(L):
            out, prev_min_end = [], 0.0
            for (i, j), (s, e), (hi_need, lo_need) in zip(pieces, spans, offs):
                lo, hi = hi_need - L, lo_need + L
                st = max(lo, prev_min_end, 0.0)
                if st > hi + 1e-9:
                    return None
                if out:   # trim the previous tail if this piece starts inside it
                    ps, pss, pe, pi, pj = out[-1]
                    out[-1] = (ps, pss, min(pe, pss + (st - ps)), pi, pj)
                out.append((st, s, e, i, j))
                prev_min_end = st + (vw[j][1] + 0.03 - s)
            return out

        lo_L, hi_L = 0.0, 2.0
        if place(hi_L) is None:
            hi_L = 10.0
        for _ in range(30):
            mid = (lo_L + hi_L) / 2
            if place(mid) is None:
                lo_L = mid
            else:
                hi_L = mid
        placed = place(hi_L)
        lags = []
        for start, s, e, i, j in placed:
            for w in range(i, j + 1):
                lags.append(round(start + (vw[w][0] - s) - actor_words[w][0] / speed, 3))
        return placed, lags

    # least slow-down (and fewest splits) that keeps every word within MAX_LAG of the actor's mouth
    best = None
    for gap in (PIECE_GAP, 0.10):
        pieces, spans = split(gap)
        sp = 1.0
        while sp >= MIN_SPEED - 1e-9:
            placed, lags = layout(pieces, spans, sp)
            m = max(abs(x) for x in lags)
            key = (m <= MAX_LAG, sp if m <= MAX_LAG else -m)
            if best is None or key > best[0]:
                best = (key, sp, pieces, placed, lags)
            if m <= MAX_LAG:
                break
            sp = round(sp - 0.005, 3)
    _, speed, pieces, placed, lags = best
    t_prev_end = placed[-1][0] + (placed[-1][2] - placed[-1][1])
    vdur = dur / speed
    hold = max(0.0, t_prev_end + 0.15 - vdur)
    total = vdur + hold
    track = np.zeros(int(np.ceil(total * SR)) + SR // 10, np.float32)
    for start, s, e, i, j in placed:
        seg = voice[int(s * SR):int(e * SR)].copy()
        f = min(len(seg), int(0.008 * SR))
        if f:
            seg[:f] *= np.linspace(0, 1, f)
            seg[-f:] *= np.linspace(1, 0, f)
        a = int(start * SR)
        track[a:a + len(seg)] += seg[: len(track) - a]
    track = track[: int(round(total * SR))]
    save(out_voice, track)
    # video
    vf = []
    if speed < 0.999:
        vf.append("setpts=PTS/%.5f" % speed)
        vf.append("minterpolate=fps=24:mi_mode=mci:mc_mode=aobmc:vsbmc=1")
    vf.append("scale=1920:1080:flags=lanczos")
    if hold > 0:
        vf.append("tpad=stop_mode=clone:stop_duration=%.3f" % hold)
    vf.append("fps=24")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw_video, "-an", "-vf", ",".join(vf), "-t", "%.3f" % total,
                    "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p", out_video],
                   check=True)
    info = dict(speed=round(speed, 3), hold=round(hold, 3), dur=round(total, 3), pieces=len(pieces),
                max_lag=max(abs(x) for x in lags), lags=lags, actor_match=round(matched, 2),
                speech=[(round(p[0], 3), round(p[0] + p[2] - p[1], 3)) for p in placed])
    with open(out_json, "w") as f:
        json.dump(info, f, indent=1)
    return info
