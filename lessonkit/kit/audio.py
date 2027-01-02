"""Audio for lesson videos: voice tweak A3, music bed, slide swish, mixing.

Tweak A3 ("older" kids' voices): pitch and formants down 1.5 semitones
(ratio 0.917), timing unchanged. Measured from Lesson 29: the approved video
matches the untweaked ElevenLabs takes processed this way within +-1 dB from
200 Hz to 12 kHz, with identical word timing.

Music bed: soft sine pad, C - G - Am - F, 2.5 s per chord (10 s loop), a bell
note on the chord every 1.25 s, about 12 dB under the voices. Never under a
clip speaker. A soft high swish marks every slide cut.
"""
import subprocess
import numpy as np

SR = 48000
A3_RATIO = 0.917
A3_FILTER = "asetrate=44100*{r},aresample=44100,atempo={t:.5f}".format(r=A3_RATIO, t=1 / A3_RATIO)


def run(cmd):
    subprocess.run(cmd, check=True)


def a3(src, dst):
    """Apply tweak A3 to an ElevenLabs mp3 (44.1 kHz). Writes 48 kHz wav or mp3."""
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", "44100", "-ac", "1",
         "-af", A3_FILTER + ",aresample=48000"] + (["-b:a", "192k"] if dst.endswith(".mp3") else []) + [dst])


def plain(src, dst):
    """The ElevenLabs take as it is (no tweak), as 48 kHz mono, the same shape a3() writes."""
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ar", "44100", "-ac", "1", "-af", "aresample=48000", dst])


SAIRA_CLEAN = ("aresample=48000,highpass=f=90,arnndn=m={model}:mix=0.85,afftdn=nr=14:nf=-48:tn=1,"
               "deesser=i=0.5,lowpass=f=9000,adeclick")


def clean_clip_voice(src, dst, speaker, model):
    af = SAIRA_CLEAN.format(model=model) if speaker == "Saira" else "aresample=48000,adeclick"
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-af", af, dst])


def load(path, sr=SR):
    b = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                       capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).copy()


def save(path, x, sr=SR):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                          path], stdin=subprocess.PIPE)
    p.communicate(np.asarray(x, np.float32).tobytes())


# ---- music bed -----------------------------------------------------------
NOTE = {n: i for i, n in enumerate("C C# D D# E F F# G G# A A# B".split())}


def hz(name):
    n, o = name[:-1], int(name[-1])
    return 440.0 * 2 ** ((NOTE[n] + 12 * (o + 1) - 69) / 12)


CHORDS = [  # (pad voicing, bell notes)
    (["C3", "C4", "E4", "G4", "C5"], ["E5", "G5"]),
    (["G2", "G3", "B3", "D4", "G4"], ["D5", "B4"]),
    (["A2", "A3", "C4", "E4", "A4"], ["A5", "E5"]),
    (["F2", "F3", "A3", "C4", "E4", "F4"], ["C5", "A4"]),
]
CHORD_LEN = 2.5


def bed(duration, sr=SR, seed=7):
    n = int(duration * sr) + sr
    out = np.zeros(n, np.float32)
    t_chord = np.arange(int((CHORD_LEN + 1.5) * sr)) / sr
    env = np.minimum(1, t_chord / 0.6) * np.exp(-np.maximum(0, t_chord - CHORD_LEN) / 0.45)
    k = 0
    start = 0.0
    while start < duration + 0.1:
        pad, bells = CHORDS[k % 4]
        i0 = int(start * sr)
        seg = np.zeros(len(t_chord))
        for j, nm in enumerate(pad):
            f = hz(nm)
            amp = 0.55 if j == 0 else 0.8
            seg += amp * (np.sin(2 * np.pi * f * t_chord) + 0.12 * np.sin(4 * np.pi * f * t_chord))
        seg *= env / len(pad)
        # bell notes, two per chord
        for b, nm in enumerate(bells):
            tb = t_chord - b * CHORD_LEN / 2
            on = tb >= 0
            f = hz(nm)
            be = np.where(on, np.exp(-np.maximum(tb, 0) / 0.9) * np.minimum(1, np.maximum(tb, 0) / 0.01), 0)
            seg += 0.35 * be * (np.sin(2 * np.pi * f * tb) + 0.18 * np.sin(2 * np.pi * 4 * f * tb))
        e = min(n, i0 + len(seg))
        out[i0:e] += seg[: e - i0]
        start += CHORD_LEN
        k += 1
    out = out[: int(duration * sr)]
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-9)  # unit RMS


def swish(sr=SR, seed=3):
    rng = np.random.default_rng(seed)
    n = int(0.32 * sr)
    x = rng.standard_normal(n)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / sr)
    X *= np.exp(-0.5 * ((np.log(np.maximum(f, 1)) - np.log(4800)) / 0.45) ** 2)
    y = np.fft.irfft(X, n)
    t = np.arange(n) / n
    y *= np.sin(np.pi * t) ** 2
    return (y / (np.sqrt(np.mean(y ** 2)) + 1e-9)).astype(np.float32)


def db(x):
    return 20 * np.log10(x)


def lufs(path):
    r = subprocess.run(["ffmpeg", "-v", "info", "-nostats", "-i", path, "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    for line in reversed(r.splitlines()):
        if line.strip().startswith("I:"):
            return float(line.split()[1])
    return None


def place(track, x, t, sr=SR, gain=1.0):
    i = int(round(t * sr))
    if i < 0:
        x = x[-i:]
        i = 0
    e = min(len(track), i + len(x))
    if e > i:
        track[i:e] += gain * x[: e - i]


def loudnorm(src, dst, target=-16.0, tp=-1.5, lra=11):
    """Two-pass EBU R128 loudness normalisation."""
    import json, re
    r = subprocess.run(["ffmpeg", "-v", "info", "-nostats", "-i", src, "-af",
                        "loudnorm=I=%s:TP=%s:LRA=%s:print_format=json" % (target, tp, lra), "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    af = ("loudnorm=I={t}:TP={tp}:LRA={lra}:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:"
          "measured_thresh={input_thresh}:offset={target_offset}:linear=true").format(t=target, tp=tp, lra=lra, **j)
    run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af + ",aresample=48000", "-ar", "48000", dst])


def mixdown(voice, speech_spans, swish_times, out_path, sr=SR, bed_rel_db=-14.5, swish_rel_db=-24.0,
            target_lufs=-16.0, end_fade=1.0, tmpdir="/tmp"):
    """voice: full-length voice track (float). speech_spans: [(t0,t1)] where the music must be silent
    (clip speakers). The bed sits bed_rel_db under the voice loudness; the mix is then loudness-normalised."""
    import os
    dur = len(voice) / sr
    vtmp = os.path.join(tmpdir, "_voice_only.wav")
    save(vtmp, voice, sr)
    L = lufs(vtmp)
    ref = 10 ** ((L + 0.7) / 20)   # approx RMS of speech at that loudness
    m = bed(dur, sr) * ref * 10 ** (bed_rel_db / 20)
    m = np.pad(m, (0, max(0, len(voice) - len(m))))[:len(voice)]   # bed length can round one sample short
    duck = np.ones(len(voice), np.float32)
    ramp = int(0.25 * sr)
    for a, b in speech_spans:
        i0, i1 = max(0, int((a - 0.25) * sr)), min(len(voice), int((b + 0.15) * sr))
        duck[i0:i1] = 0
        r0 = max(0, i0 - ramp)
        duck[r0:i0] = np.minimum(duck[r0:i0], np.linspace(1, 0, i0 - r0))
        r1 = min(len(voice), i1 + ramp)
        duck[i1:r1] = np.minimum(duck[i1:r1], np.linspace(0, 1, r1 - i1))
    m *= duck
    s = swish(sr) * ref * 10 ** (swish_rel_db / 20)
    for t in swish_times:
        place(m, s, t - 0.22, sr)
    mixed = voice + m
    nf = int(end_fade * sr)
    if nf > 0:
        mixed[-nf:] *= np.linspace(1, 0, nf) ** 1.5
    pre = os.path.join(tmpdir, "_premix.wav")
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-",
                          "-c:a", "pcm_f32le", pre], stdin=subprocess.PIPE)
    p.communicate(mixed.astype(np.float32).tobytes())
    loudnorm(pre, out_path, target_lufs)
    return lufs(out_path)
