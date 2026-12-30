"""Spoken script text -> on-screen caption text, and caption chunking.

Rules (as in the approved lessons):
- numbers inside sums become digits; lakhs and above use Indian commas
- a number before a counted noun keeps its word ("three zeros", "two neighbours", "one more")
- "times" -> "×", "divided by" -> "÷", "N times M is P" -> "N × M = P"
- fractions: "three over four" / "three quarters" -> "3/4", "one whole one over two" -> "1 1/2"
"""
import re

UNITS = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen "
                                    "fourteen fifteen sixteen seventeen eighteen nineteen".split())}
TENS = {w: 10 * (i + 2) for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split())}
SCALES = {"hundred": 100, "thousand": 1000, "lakh": 100000, "lakhs": 100000, "crore": 10 ** 7, "crores": 10 ** 7,
          "million": 10 ** 6}
DENOM = {"half": 2, "halves": 2, "third": 3, "thirds": 3, "quarter": 4, "quarters": 4, "fourth": 4, "fourths": 4,
         "fifth": 5, "fifths": 5, "sixth": 6, "sixths": 6, "seventh": 7, "sevenths": 7, "eighth": 8, "eighths": 8,
         "ninth": 9, "ninths": 9, "tenth": 10, "tenths": 10, "eleventh": 11, "elevenths": 11, "twelfth": 12,
         "twelfths": 12, "fifteenth": 15, "fifteenths": 15, "sixteenth": 16, "sixteenths": 16}
COUNTED = {"zeros", "zeroes", "ones", "neighbours", "neighbour", "digits", "digit", "more", "pairs", "groups",
           "times!", "copies", "pages", "lines", "fractions", "steps", "packets", "classes", "trucks", "students",
           "rules", "ways", "sums", "examples", "nines", "nine's"}

def indian(n):
    s = str(abs(n))
    if len(s) <= 3:
        out = s
    else:
        head, tail = s[:-3], s[-3:]
        parts = []
        while len(head) > 2:
            parts.insert(0, head[-2:])
            head = head[:-2]
        if head:
            parts.insert(0, head)
        out = ",".join(parts + [tail])
    return ("-" if n < 0 else "") + out

def fmt(n):
    if n < 0:
        return "-" + fmt(-n)
    return indian(n) if n >= 100000 else (("{:,}".format(n)) if n >= 10000 else str(n))

def _clean(w):
    return re.sub(r"[^a-z\-']", "", w.lower())

def _number_words(w):
    """'twenty-three' -> [twenty, three]"""
    return [p for p in _clean(w).split("-") if p]

def is_num_word(w):
    parts = _number_words(w)
    return bool(parts) and all(p in UNITS or p in TENS or p in SCALES for p in parts)

def parse_number(tokens, i):
    """Parse a number starting at tokens[i]. Returns (value, next_index) or (None, i)."""
    total, cur, j, seen = 0, 0, i, False
    while j < len(tokens):
        w = tokens[j]
        cw = _clean(w)
        if cw == "and" and seen and j + 1 < len(tokens) and is_num_word(tokens[j + 1]) and cur % 100 == 0 \
                and (cur or total):
            j += 1
            continue
        if cw == "minus" and not seen:
            v, k = parse_number(tokens, j + 1)
            if v is not None:
                return -v, k
            break
        if not is_num_word(w):
            break
        for p in _number_words(w):
            if p in UNITS:
                cur += UNITS[p]
            elif p in TENS:
                cur += TENS[p]
            elif p == "hundred":
                cur = (cur or 1) * 100
            else:
                total += (cur or 1) * SCALES[p]
                cur = 0
        seen = True
        j += 1
        if re.search(r"[.,!?:;]$", w):
            break
    if not seen:
        return None, i
    return total + cur, j

DIGIT = {k: v for k, v in UNITS.items() if v < 10}


def _digit_run(toks, i):
    """Numbers said digit by digit: "nine nine four" -> "994", "one one one one" -> "1111",
    "zero eighteen" -> "018". Returns (digits, next index) or None."""
    ds, j = [], i
    while j < len(toks) and _clean(toks[j]) in DIGIT:
        ds.append(str(DIGIT[_clean(toks[j])]))
        j += 1
        if _trail(toks[j - 1]):
            break
    # "one nine hundred ...": the last digit starts the next number
    if ds and j < len(toks) and not _trail(toks[j - 1]) and is_num_word(toks[j]) \
            and _number_words(toks[j])[0] in SCALES:
        ds.pop()
        j -= 1
    if ds and ds[-1] == "0" and not _trail(toks[j - 1]) and j < len(toks) and is_num_word(toks[j]):
        v, k = parse_number(toks, j)        # "zero eighteen"
        if v is not None:
            return "".join(ds) + str(v), k
    if len(ds) < 2:
        return None
    return "".join(ds), j


def _trail(w):
    m = re.search(r"[.,!?:;]+$", w)
    return m.group(0) if m else ""

_NUMW = set(UNITS) | set(TENS) | {"hundred", "thousand", "million", "billion", "and"}
_INTL = re.compile(r"(international way, that's )([a-z ,-]+?)([.!?])", re.I)


def _intl_value(words):
    """'one million, one hundred and fifty-two thousand, two hundred and fifty' -> 1152250 (None if not a number)."""
    total = cur = 0
    ws = words.replace(",", " ").replace("-", " ").lower().split()
    if not ws or any(w not in _NUMW for w in ws):
        return None
    for w in ws:
        if w in UNITS:
            cur += UNITS[w]
        elif w in TENS:
            cur += TENS[w]
        elif w == "hundred":
            cur *= 100
        elif w in ("thousand", "million", "billion"):
            total += cur * {"thousand": 10 ** 3, "million": 10 ** 6, "billion": 10 ** 9}[w]
            cur = 0
    return total + cur


def _intl(text):
    """The international reading of an answer keeps international commas: 1,152,250, not 1,52,000, 250."""
    def sub(m):
        v = _intl_value(m.group(2))
        return m.group(1) + ("{:,}".format(v) if v is not None else m.group(2)) + m.group(3)
    return _INTL.sub(sub, text)


def convert(text):
    text = _intl(text)
    toks = text.split()
    out = []
    i = 0
    while i < len(toks):
        w = toks[i]
        cw = _clean(w)
        # "divided by"
        if cw == "divided" and i + 1 < len(toks) and _clean(toks[i + 1]) == "by":
            out.append("÷" + _trail(toks[i + 1]))
            i += 2
            continue
        # "seven minus fifteen": a minus between two numbers is the operator
        if cw in ("minus", "plus") and out and re.search(r"\d$", out[-1]):
            out.append(("−" if cw == "minus" else "+") + _trail(w))
            i += 1
            continue
        if cw == "times":
            out.append("×" + _trail(w))
            i += 1
            continue
        run = _digit_run(toks, i)
        if run:
            digits, j = run
            out.append(digits + _trail(toks[j - 1]))
            i = j
            continue
        v, j = parse_number(toks, i)
        if v is not None:
            last = toks[j - 1]
            nxt = toks[j] if j < len(toks) else ""
            ncw = _clean(nxt)
            # decimals: "eleven point five three" -> 11.53; a following "percent" -> %
            if ncw == "point" and not _trail(last) and j + 1 < len(toks) and _clean(toks[j + 1]) in DIGIT:
                ds, k = [], j + 1
                while k < len(toks) and _clean(toks[k]) in DIGIT:
                    ds.append(str(DIGIT[_clean(toks[k])])); k += 1
                    if _trail(toks[k - 1]): break
                txt, tr = "%d.%s" % (v, "".join(ds)), _trail(toks[k - 1])
                if not tr and k < len(toks) and _clean(toks[k]) == "percent":
                    txt, tr, k = txt + "%", _trail(toks[k]), k + 1
                out.append(txt + tr)
                i = k
                continue
            if ncw == "percent" and not _trail(last):
                out.append(fmt(v) + "%" + _trail(nxt))
                i = j + 1
                continue
            # mixed number: "one whole one over two"
            if ncw == "whole" and not _trail(last):
                v2, k = parse_number(toks, j + 1)
                if v2 is not None and k < len(toks) and _clean(toks[k]) == "over" and not _trail(toks[k - 1]):
                    v3, m = parse_number(toks, k + 1)
                    if v3 is not None:
                        out.append("%d %d/%d%s" % (v, v2, v3, _trail(toks[m - 1])))
                        i = m
                        continue
            # "N over M"
            if ncw == "over" and not _trail(last):
                v2, k = parse_number(toks, j + 1)
                if v2 is not None:
                    out.append("%s/%s%s" % (fmt(v), fmt(v2), _trail(toks[k - 1])))
                    i = k
                    continue
            # "three quarters", "eight ninths"
            if ncw in DENOM and not _trail(last) and 0 < v < 100:
                out.append("%d/%d%s" % (v, DENOM[ncw], _trail(nxt)))
                i = j + 1
                continue
            # counted nouns keep the word
            if ncw in COUNTED and not _trail(last) and j - i == 1:
                out.append(w)
                i += 1
                continue
            cap = w[0].isupper() and v is not None
            out.append(fmt(v) + _trail(last))
            i = j
            continue
        out.append(w)
        i += 1
    s = " ".join(out)
    # plurals of a number: "one hundred and elevens" -> 111s
    def _pl(m):
        w = m.group(2)
        if is_num_word(w) and _number_words(w)[0] not in SCALES:
            v, _ = parse_number([w], 0)
            n = int(m.group(1).replace(",", ""))
            if v is not None and v < 100 and n % 100 == 0:
                return fmt(n + v) + "s"
        return m.group(0)
    s = re.sub(r"(\d[\d,]*) and ([a-z-]+?)s\b", _pl, s)
    s = re.sub(r"(?<![\w−])-(\d)", "−\\1", s)          # negative numbers get a real minus sign
    # "3 × 8 is 24" -> "3 × 8 = 24"
    s = re.sub(r"(\d[\d,/]*\s×\s[−-]?\d[\d,/]*)\sis\s([−-]?\d)", r"\1 = \2", s)
    s = re.sub(r"(\d[\d,/]*\s÷\s\d[\d,/]*)\sis\s([−-]?\d)", r"\1 = \2", s)
    s = re.sub(r"(\d[\d,/]*\s[+−-]\s\d[\d,/]*)\sis\s([−-]?\d)", r"\1 = \2", s)
    return s

SPLIT_END = re.compile(r"[.!?:;]$")

def chunks(tokens, fits, convert_fn=convert):
    """Split spoken tokens into caption chunks. fits(display_text)->bool. Returns [(i0, i1, display)]."""
    out = []
    i0 = 0
    for i, w in enumerate(tokens):
        if SPLIT_END.search(w) or i == len(tokens) - 1:
            out.append((i0, i))
            i0 = i + 1
    final = []
    for a, b in out:
        stack = [(a, b)]
        while stack:
            x, y = stack.pop(0)
            disp = convert_fn(" ".join(tokens[x:y + 1]))
            if fits(disp) or x == y:
                final.append((x, y, disp))
                continue
            # split at the comma nearest the middle, else at the middle word
            commas = [k for k in range(x, y) if tokens[k].endswith(",")]
            mid = (x + y) / 2

            def inside_number(c):      # never split a spoken number across two captions
                a, b = _clean(tokens[c]), _clean(tokens[c + 1])
                num_a = is_num_word(tokens[c]) or a in ("minus", "and")
                return num_a and (is_num_word(tokens[c + 1]) or b == "and") and not tokens[c].endswith((",", ":"))
            ok = [c for c in range(x, y) if not inside_number(c)] or list(range(x, y))
            k = min(commas, key=lambda c: abs(c - mid)) if commas else min(ok, key=lambda c: abs(c - mid))
            stack[0:0] = [(x, k), (k + 1, y)]
    return final
