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


def fit(raw_video, voice_wav, voice_words, line_tokens, out_video, out_voice, out_json, actor_words=None):
    """voice_words: [(start,end)] per line token for the processed voice."""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                raw_video], capture_output=True, text=True).stdout)
    if actor_words is None:
        a = load(raw_video, 16000)
        rec = asr.zip_words(a)
        actor_words, matched = asr.align(line_tokens, rec)
    else:
        matched = 1.0
    vw = voice_words
    # split the voice into pieces at its pauses
    pieces = [[0, 0]]
    for i in range(1, len(vw)):
        if vw[i][0] - vw[i - 1][1] >= PIECE_GAP:
            pieces.append([i, i])
        else:
            pieces[-1][1] = i
    # piece audio spans: start a little before the first word; end where the voice energy fades
    voice = load(voice_wav)
    hop = int(0.01 * SR)
    rms = np.array([np.sqrt(np.mean(voice[k:k + hop] ** 2)) for k in range(0, len(voice) - hop, hop)])
    thresh = max(rms.max() * 10 ** (-40 / 20), np.percentile(rms, 10) * 3)
    spans = []
    for k, (i, j) in enumerate(pieces):
        s = max(0.0, vw[i][0] - 0.06)
        limit = vw[pieces[k + 1][0]][0] - 0.03 if k + 1 < len(pieces) else len(voice) / SR
        e = vw[j][1]
        while e < min(limit, vw[j][1] + 0.7) and rms[min(len(rms) - 1, int(e / 0.01))] > thresh:
            e += 0.01
        e = min(limit, e + 0.04)
        spans.append((s, e))
    # choose the speed: least slow-down that lets each piece end before the next starts
    speed = 1.0
    for k in range(len(pieces) - 1):
        gap_actor = actor_words[pieces[k + 1][0]][0] - actor_words[pieces[k][0]][0]
        need = (vw[pieces[k][1]][1] - vw[pieces[k][0]][0]) + 0.05
        if gap_actor > 0:
            speed = min(speed, gap_actor / need)
    speed = max(MIN_SPEED, min(1.0, speed))
    # place pieces: start of piece k at actor word time / speed, shifted by the voice's onset inside the span
    placed = []
    for k, ((i, j), (s, e)) in enumerate(zip(pieces, spans)):
        start = actor_words[i][0] / speed - (vw[i][0] - s)
        if placed:
            ps, pss, pe, pi, pj = placed[-1]
            if ps + (pe - pss) > start:
                # trim the previous piece's fading tail, but never inside its last word
                min_e = vw[pj][1] + 0.03
                pe = max(min_e, pss + (start - ps))
                placed[-1] = (ps, pss, pe, pi, pj)
                start = max(start, ps + (pe - pss))
        placed.append((max(0.0, start), s, e, i, j))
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
    # lags (voice word start vs actor word start, in output time)
    lags = []
    for start, s, e, i, j in placed:
        for w in range(i, j + 1):
            tv = start + (vw[w][0] - s)
            ta = actor_words[w][0] / speed
            lags.append(round(tv - ta, 3))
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
