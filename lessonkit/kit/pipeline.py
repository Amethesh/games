"""End-to-end steps for a lesson once its voice takes exist."""
import json, os, subprocess, urllib.request
import numpy as np
from . import audio as A, asr, clipfit, timeline as T


def fetch(gen_json, keymap, workdir):
    """gen_json: list of {id, content_url, words?} (from the ElevenLabs run status).
    keymap: {key: generation_id}. Downloads tts/<key>.mp3 (+ .el.json word lists)."""
    with open(gen_json) as f:
        gens = {g["id"]: g for g in json.load(f)}
    os.makedirs(os.path.join(workdir, "tts"), exist_ok=True)
    for key, gid in keymap.items():
        g = gens[gid]
        dst = os.path.join(workdir, "tts", key + ".mp3")
        if not os.path.exists(dst):
            urllib.request.urlretrieve(g["content_url"], dst)
        with open(os.path.join(workdir, "tts", key + ".el.json"), "w") as f:
            json.dump(g.get("words") or [], f)


def timing(line, mp3, wav, el_json):
    """A3 the take, then word timings (ElevenLabs list if it matches, else recogniser alignment)."""
    if not os.path.exists(wav):
        A.a3(mp3, wav)
    el = json.load(open(el_json)) if os.path.exists(el_json) else []
    words = asr.el_words(el, line.tokens) if el else None
    src = "elevenlabs"
    x16 = A.load(wav, 16000)
    rec = asr.zip_words(x16)
    asr_w, matched = asr.align(line.tokens, rec)
    if words is None:
        words, src = asr_w, "recogniser"
    heard = " ".join(w for w, _, _ in rec)
    dur = len(x16) / 16000
    out = dict(words=words, dur=dur, wav=wav, source=src, asr_match=round(matched, 3), heard=heard)
    with open(wav.replace(".wav", ".words.json"), "w") as f:
        json.dump(out, f, indent=0)
    line.wav, line.words, line.dur = wav, [tuple(w) for w in words], dur
    return out


def prepare_lines(lines, workdir):
    report = {}
    for ln in lines:
        base = os.path.join(workdir, "tts", ln.key)
        report[ln.key] = timing(ln, base + ".mp3", base + ".wav", base + ".el.json")
    return report


def prepare_clip(scene, workdir, raw_video, rnn_model):
    ln = scene.line
    base = os.path.join(workdir, "tts", ln.key)
    a3wav = base + ".wav"
    info = timing(ln, base + ".mp3", a3wav, base + ".el.json")
    clean = base + "_clean.wav"
    A.clean_clip_voice(a3wav, clean, ln.speaker, rnn_model)
    os.makedirs(os.path.join(workdir, "in"), exist_ok=True)
    fit = clipfit.fit(raw_video, clean, ln.words, ln.tokens, os.path.join(workdir, "in", ln.key + ".mp4"),
                      base + "_fit.wav", os.path.join(workdir, "chk", ln.key + "_fit.json"))
    scene.video = os.path.join(workdir, "in", ln.key + ".mp4")
    scene.fit_voice = base + "_fit.wav"
    scene.fit = fit
    scene.dur = fit["dur"]
    return fit, info


def assemble(scenes, end, faces, workdir, out_mp4):
    os.makedirs(os.path.join(workdir, "out"), exist_ok=True)
    vid = os.path.join(workdir, "out", "_video.mp4")
    if os.environ.get("REUSE_VIDEO") and not os.path.exists(vid) and os.path.exists(out_mp4):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out_mp4, "-an", "-c:v", "copy", vid], check=True)
    if os.environ.get("REUSE_VIDEO") and os.path.exists(vid):   # re-mix only: keep the rendered picture
        tl, total = T.layout(scenes, end=end)
    else:
        tl, total = T.render(scenes, faces, vid, end=end)
    voice = np.zeros(int((total + 1) * A.SR), np.float32)
    spans, swishes = [], []
    for st, sc in tl:
        if sc.kind == "clip":
            A.place(voice, A.load(sc.fit_voice), st)
            for a, b in sc.fit["speech"]:
                spans.append((st + a, st + b))
        elif sc.kind == "slide":
            swishes.append(st)
            for ln in sc.lines:
                A.place(voice, A.load(ln.wav), st + sc.offsets[ln.key])
        else:
            swishes.append(st)
    voice = voice[: int(total * A.SR)]
    mix = os.path.join(workdir, "out", "_mix.wav")
    L = A.mixdown(voice, spans, swishes, mix, tmpdir=os.path.join(workdir, "out"))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-i", mix, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-shortest", "-movflags", "+faststart", out_mp4], check=True)
    for f in (mix, vid):
        os.remove(f)
    return tl, total, L
