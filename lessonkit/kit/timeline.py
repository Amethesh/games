"""Lesson timeline: scenes made of voice lines, word-timed events, captions, and rendering."""
import json, os, re, subprocess
import numpy as np
from PIL import Image, ImageDraw
from . import style as S
from . import captions as C

TAG = re.compile(r"^\[.*\]$|^\[|\]$")


def spoken_tokens(text):
    """Tokens of the spoken text (audio tags like [speaking quickly] removed)."""
    t = re.sub(r"\[[^\]]*\]", " ", text)
    return t.split()


class Line:
    def __init__(self, key, speaker, text, tags=""):
        self.key, self.speaker, self.text, self.tags = key, speaker, text, tags
        self.tokens = spoken_tokens(text)
        self.wav = None          # path to processed (A3) voice
        self.dur = None
        self.words = None        # [(start, end)] per token, seconds from line start

    @property
    def tts_text(self):
        return (self.tags + " " if self.tags else "") + self.text

    def synth_timing(self, wps=1.9):
        """Placeholder timing for previews before voices exist."""
        t, out = 0.0, []
        for w in self.tokens:
            d = 0.18 + 0.075 * len(re.sub(r"\W", "", w))
            pause = 0.35 if re.search(r"[.!?:]$", w) else (0.18 if w.endswith(",") else 0.04)
            out.append((t, t + d))
            t += d + pause
        self.words, self.dur = out, t
        return self

    def load_timing(self, words_json):
        with open(words_json) as f:
            j = json.load(f)
        self.words = [tuple(x) for x in j["words"]]
        self.dur = j["dur"]
        self.wav = j.get("wav", self.wav)
        assert len(self.words) == len(self.tokens), (self.key, len(self.words), len(self.tokens))
        return self

    def find(self, phrase, after=0, end=False):
        """Index of the first token where `phrase` starts (case/punct-insensitive). An int is a token index."""
        if isinstance(phrase, int):
            return phrase
        if "|" in phrase:
            first, rest = phrase.split("|", 1)
            return self.find(rest, after=self.find(first, after) + 1, end=end)
        norm = lambda s: re.sub(r"[^a-z0-9\-']", "", s.lower())
        p = [norm(x) for x in phrase.split()]
        toks = [norm(x) for x in self.tokens]
        for i in range(after, len(toks) - len(p) + 1):
            if toks[i:i + len(p)] == p:
                return i + len(p) - 1 if end else i
        raise KeyError("%s: phrase not found: %r" % (self.key, phrase))


class Events(dict):
    def at(self, name):
        return self.get(name)

    def on(self, name, t):
        v = self.get(name)
        return v is not None and t >= v

    def a(self, name, t, dur=0.3):
        return S.fade(self.get(name), None, t, dur)


class Scene:
    """A slide that stays on screen while one or more lines are spoken."""

    def __init__(self, title, draw, lines, cues=None, head=0.35, gap=0.5, tail=0.9, swish=True):
        self.title, self.draw, self.lines = title, draw, lines
        self.cues = cues or []       # [(event, line_key, phrase, 'start'|'end')]
        self.head, self.gap, self.tail, self.swish = head, gap, tail, swish
        self.kind = "slide"

    def layout(self):
        t = self.head
        self.offsets = {}
        for ln in self.lines:
            self.offsets[ln.key] = t
            t += ln.dur + self.gap
        self.dur = t - self.gap + self.tail
        ev = Events()
        bykey = {ln.key: ln for ln in self.lines}
        for ln in self.lines:
            ev["line:" + ln.key] = self.offsets[ln.key]
        for name, key, phrase, which in self.cues:
            ln = bykey[key]
            if phrase is None:
                ev[name] = self.offsets[key]
                continue
            i = ln.find(phrase, end=(which == "end"))
            w = ln.words[i]
            ev[name] = self.offsets[key] + (w[1] if which == "end" else w[0])
        self.ev = ev
        # captions
        d = ImageDraw.Draw(Image.new("RGB", (10, 10)))
        caps = []
        for ln in self.lines:
            for i0, i1, disp in C.chunks(ln.tokens, lambda s: S.caption_fits(d, s)):
                for x, y in getattr(ln, "cap_subs", []):
                    disp = disp.replace(x, y)
                t0 = self.offsets[ln.key] + ln.words[i0][0]
                caps.append([t0, None, ln.speaker, disp, ln.key, i1])
        for k, c in enumerate(caps):
            ln = [x for x in self.lines if x.key == c[4]][0]
            end_line = self.offsets[ln.key] + ln.words[c[5]][1] + 0.6
            nxt = caps[k + 1][0] if k + 1 < len(caps) else 1e9
            c[1] = min(nxt, end_line) if caps[k + 1:] and caps[k + 1][4] == c[4] else min(nxt, end_line)
        self.caps = caps
        return self

    def caption_at(self, t):
        for t0, t1, who, disp, _, _ in self.caps:
            if t0 <= t < t1:
                return who, disp, min(1.0, (t - t0) / 0.15)
        # speaker ring stays on during a line even between chunks
        for ln in self.lines:
            o = self.offsets[ln.key]
            if o <= t < o + ln.dur:
                return ln.speaker, None, 0
        return None, None, 0

    def frame(self, t, faces):
        img = S.new_frame()
        d = ImageDraw.Draw(img)
        self.draw(img, d, t, self.ev)
        who, disp, a = self.caption_at(t)
        S.caption_band(img, d, faces, who, disp, a)
        return img


class ClipScene:
    """A Flow clip with the brand overlay and the spoken line as a caption pill."""

    def __init__(self, video, line, display, tag, dur=None, voice_offset=0.0):
        self.video, self.line, self.display, self.tag = video, line, display, tag
        self.kind = "clip"
        self.swish = False
        self.dur = dur
        self.voice_offset = voice_offset   # where the fitted voice starts in the clip

    def layout(self):
        if self.dur is None:
            r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                self.video], capture_output=True, text=True)
            self.dur = float(r.stdout)
        return self


def iter_clip_frames(path, n):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-vf",
                          "scale=%d:%d:flags=lanczos,fps=%d" % (S.W, S.H, S.FPS), "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    size = S.W * S.H * 3
    last = None
    for _ in range(n):
        b = p.stdout.read(size)
        if len(b) == size:
            last = Image.frombytes("RGB", (S.W, S.H), b)
        yield last.copy()
    p.stdout.close()
    p.wait()


def timeline(scenes):
    t = 0.0
    out = []
    for sc in scenes:
        sc.layout()
        out.append((t, sc))
        t += sc.dur
    return out, t


def layout(scenes, end=None):
    """The timeline [(start, scene)] and total length, end card included, without rendering."""
    tl, total = timeline(scenes)
    if end is not None:
        tl.append((total, end))
        end.layout()
        total += end.dur
    return tl, total


def render(scenes, faces, out_mp4, end=None, only=None, crf=18, preset="medium", progress=True):
    """Render video only (no audio). only=(t0,t1) renders a time window."""
    tl, total = layout(scenes, end)
    nfr = int(round(total * S.FPS))
    f0, f1 = 0, nfr
    if only:
        f0, f1 = int(only[0] * S.FPS), min(nfr, int(only[1] * S.FPS))
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s",
                            "%dx%d" % (S.W, S.H), "-r", str(S.FPS), "-i", "-", "-c:v", "libx264", "-preset", preset,
                            "-crf", str(crf), "-pix_fmt", "yuv420p", out_mp4], stdin=subprocess.PIPE)
    clip_iters = {}
    for fi in range(f0, f1):
        t = fi / S.FPS
        k = max(i for i, (st, _) in enumerate(tl) if st <= t + 1e-9)
        st, sc = tl[k]
        lt = t - st
        if sc.kind == "clip":
            if k not in clip_iters:
                skip = int(round(lt * S.FPS))
                it = iter_clip_frames(sc.video, int(round(sc.dur * S.FPS)) + 2)
                for _ in range(skip):
                    next(it)
                clip_iters[k] = it
            img = next(clip_iters[k])
            S.clip_overlay(img, sc.tag if (k == 0 and lt < 2.5) else None, sc.display,
                           sc.line.speaker if sc.line else None)
        else:
            img = sc.frame(lt, faces)
        enc.stdin.write(img.tobytes())
        if progress and fi % 240 == 0:
            print("frame %d/%d" % (fi, f1), flush=True)
    enc.stdin.close()
    enc.wait()
    return tl, total


class TitleCard:
    """Lesson title over the blurred last frame of the clip before it (shown between the clips and the slides)."""

    def __init__(self, title, parts, clip, dur=3.0):
        self.title, self.parts, self.clip, self.dur = title, parts, clip, dur
        self.kind = "title"
        self.swish = True
        self._bg = None

    def layout(self):
        return self

    def background(self):
        if self._bg is None:
            from PIL import ImageFilter
            self.clip.layout()
            vd = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0",
                                       self.clip.video], capture_output=True, text=True, check=True).stdout.strip())
            t = max(0.0, min(self.clip.dur, vd) - 0.08)     # a held last frame can outlast the video file
            b = subprocess.run(["ffmpeg", "-v", "error", "-ss", "%.3f" % t, "-i", self.clip.video, "-frames:v", "1",
                                "-vf", "scale=%d:%d:flags=lanczos" % (S.W, S.H), "-f", "rawvideo", "-pix_fmt", "rgb24",
                                "-"], capture_output=True, check=True).stdout
            img = Image.frombytes("RGB", (S.W, S.H), b).filter(ImageFilter.GaussianBlur(32))
            self._bg = Image.blend(img, Image.new("RGB", img.size, S.WHITE), 0.38)
        return self._bg

    def frame(self, t, faces):
        img = self.background().copy()
        S.title_card(img, self.title, self.parts, alpha=min(1.0, t / 0.35), t=t)
        return img


class EndCard:
    def __init__(self, tip1, tip2, dur=4.0):
        self.tip1, self.tip2, self.dur = tip1, tip2, dur
        self.kind = "end"
        self.swish = True

    def layout(self):
        return self

    def frame(self, t, faces):
        img = S.new_frame()
        d = ImageDraw.Draw(img)
        S.end_card(img, d, self.tip1, self.tip2)
        return img
