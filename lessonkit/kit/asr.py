"""Word timings for a voice take: ElevenLabs' own word list when it has one, otherwise the
zipformer recogniser aligned to the script words. Also a 'what did it say' check with both recognisers."""
import json, os, re
import numpy as np
from . import captions as C

MODELS = os.environ.get("LESSONKIT_MODELS", "/home/user/work/models")
ZIP = os.path.join(MODELS, "sherpa-onnx-zipformer-en-2023-06-26")
WHI = os.path.join(MODELS, "sherpa-onnx-whisper-small.en")
_rec = {}


def _zip():
    import sherpa_onnx
    if "zip" not in _rec:
        _rec["zip"] = sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=os.path.join(ZIP, "encoder-epoch-99-avg-1.int8.onnx"),
            decoder=os.path.join(ZIP, "decoder-epoch-99-avg-1.onnx"),
            joiner=os.path.join(ZIP, "joiner-epoch-99-avg-1.int8.onnx"),
            tokens=os.path.join(ZIP, "tokens.txt"), num_threads=4, decoding_method="greedy_search")
    return _rec["zip"]


def _whisper():
    import sherpa_onnx
    if "whi" not in _rec:
        _rec["whi"] = sherpa_onnx.OfflineRecognizer.from_whisper(
            encoder=os.path.join(WHI, "small.en-encoder.int8.onnx"),
            decoder=os.path.join(WHI, "small.en-decoder.int8.onnx"),
            tokens=os.path.join(WHI, "small.en-tokens.txt"), num_threads=4)
    return _rec["whi"]


def _decode(rec, x, sr=16000):
    s = rec.create_stream()
    s.accept_waveform(sr, x)
    rec.decode_stream(s)
    return s.result


def zip_words(x, sr=16000, chunk=25.0):
    """Recognise with zipformer in chunks; returns [(word, start, end)]."""
    out = []
    n = int(chunk * sr)
    i = 0
    while i < len(x):
        seg = x[i:i + n + int(1.0 * sr)]
        # cut at a quiet point near the chunk end
        if i + n < len(x):
            hop = int(0.02 * sr)
            win = seg[n - int(2 * sr):n + int(1.0 * sr)]
            e = np.array([np.sqrt(np.mean(win[k:k + hop] ** 2)) for k in range(0, len(win) - hop, hop)])
            cut = n - int(2 * sr) + int(np.argmin(e)) * hop
        else:
            cut = len(seg)
        r = _decode(_zip(), seg[:cut], sr)
        words, cur = [], None
        for tok, ts in zip(r.tokens, r.timestamps):
            if tok.startswith(("▁", " ")) or cur is None:
                if cur:
                    words.append(cur)
                cur = [tok.lstrip("▁ "), ts, ts]
            else:
                cur[0] += tok
                cur[2] = ts
        if cur:
            words.append(cur)
        for w, a, b in words:
            if w:
                out.append((w.lower(), i / sr + a, i / sr + b + 0.08))
        i += cut
    return out


def whisper_text(x, sr=16000):
    return _decode(_whisper(), x, sr).text.strip()


def norm_words(tokens):
    """Script tokens -> list of (spoken word, token index); numbers expanded like the recogniser hears them."""
    out = []
    for i, t in enumerate(tokens):
        for p in re.sub(r"[^a-z0-9'\- ]", " ", t.lower()).replace("-", " ").split():
            out.append((p, i))
    return out


def _same(a, b):
    a, b = a.replace("our", "or"), b.replace("our", "or")
    return a == b or (len(a) > 3 and a.rstrip("s") == b.rstrip("s"))


def align(tokens, rec):
    """Map each script token to (start, end) using recogniser words. DP edit alignment."""
    sw = norm_words(tokens)
    rw = [(re.sub(r"[^a-z0-9']", "", w), a, b) for w, a, b in rec]
    n, m = len(sw), len(rw)
    D = np.zeros((n + 1, m + 1))
    D[:, 0] = np.arange(n + 1)
    D[0, :] = np.arange(m + 1)
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            c = 0 if _same(sw[i - 1][0], rw[j - 1][0]) else (0.6 if sw[i - 1][0][:3] == rw[j - 1][0][:3] else 1)
            D[i, j] = min(D[i - 1, j - 1] + c, D[i - 1, j] + 1, D[i, j - 1] + 1)
    i, j, pairs = n, m, {}
    while i > 0 and j > 0:
        c = 0 if _same(sw[i - 1][0], rw[j - 1][0]) else (0.6 if sw[i - 1][0][:3] == rw[j - 1][0][:3] else 1)
        if D[i, j] == D[i - 1, j - 1] + c:
            pairs[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif D[i, j] == D[i - 1, j] + 1:
            i -= 1
        else:
            j -= 1
    times = {}
    for k, (w, ti) in enumerate(sw):
        if k in pairs:
            a, b = rw[pairs[k]][1], rw[pairs[k]][2]
            s, e = times.get(ti, (a, b))
            times[ti] = (min(s, a), max(e, b))
    # fill unmatched tokens by interpolation
    res = []
    known = sorted(times)
    for ti in range(len(tokens)):
        if ti in times:
            res.append(times[ti])
        else:
            prev = max([k for k in known if k < ti], default=None)
            nxt = min([k for k in known if k > ti], default=None)
            a = times[prev][1] if prev is not None else 0.0
            b = times[nxt][0] if nxt is not None else a + 0.4
            res.append((a, max(a + 0.05, b)))
    matched = len(pairs) / max(1, len(sw))
    return res, matched


def el_words(gen_words, tokens):
    """ElevenLabs word list (tags removed) -> [(start,end)] if it matches the script tokens."""
    ws = [w for w in gen_words if w.get("type", "word") == "word" and not re.match(r"^\[|\]$", w["text"])]
    if len(ws) != len(tokens):
        return None
    return [(w["start"], w["end"]) for w in ws]
