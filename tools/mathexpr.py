"""Works out the answers to the sums in the exam papers (used by tools/forms_to_workbook.py).

solve(text) returns the answer as text ("768", "722 R 6", "31/24", "53.29") or None when the
question isn't a plain sum (word problems, open questions). School rules:
  - divisions are answered with a remainder (7 R 32), except dividing by 25, 50 or 125 (or their
    decimals, e.g. 2.5, 0.125): those are answered as decimals (the Vedic shortcut).
  - fractions are answered as a fraction in lowest terms; the app also accepts the mixed number.
  - square roots: just the number.
"""
import re
from fractions import Fraction

DEC_DIVISORS = {Fraction(25), Fraction(50), Fraction(125)}


def _is_dec_divisor(d):
    d = Fraction(d)
    if d <= 0: return False
    while d < 25: d *= 10
    while d > 125 and d.denominator == 1 and d.numerator % 10 == 0: d /= 10
    return d in DEC_DIVISORS


def num_text(v):
    """Fraction → shortest decimal text (or None when it doesn't end)."""
    v = Fraction(v)
    d = v.denominator
    while d % 2 == 0: d //= 2
    while d % 5 == 0: d //= 5
    if d != 1: return None
    s = f"{float(v):.10f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def frac_text(v):
    v = Fraction(v)
    return str(v.numerator) if v.denominator == 1 else f"{v.numerator}/{v.denominator}"


def clean(text):
    t = str(text).strip()
    t = re.sub(r"^[A-Za-z ]+:\s*", "", t) if re.match(r"^(Abacus|Mind Abacus|Vedic Maths|Finger Abacus)\s*:", t) else t
    t = t.replace("–", "-").replace("−", "-").replace("—", "-").replace("×", "x").replace("÷", "/")
    t = t.replace("²", "^2").replace("³", "^3").replace(",", "")
    return re.sub(r"\s+", " ", t).strip()


def _tokens(s):
    return re.findall(r"\d+\.\d+|\d+|\.\d+|[-+x*/()^√]", s)


def _eval(s):
    """Exact arithmetic with + - x / ^ √ and brackets. Returns (value, last_op_was_division_info)."""
    toks = _tokens(s)
    if "".join(toks).replace(" ", "") != s.replace(" ", "").replace("X", "x"):
        raise ValueError("unknown text")
    pos = 0

    def peek(): return toks[pos] if pos < len(toks) else None

    def take():
        nonlocal pos
        pos += 1
        return toks[pos - 1]

    def atom():
        t = take()
        if t == "(":
            v = expr()
            assert take() == ")"
        elif t == "√":
            v = atom()
            r = _isqrt(v)
            if r is None: raise ValueError("not a square")
            v = r
        elif t == "-":
            v = -atom()
        else:
            v = Fraction(t)
        if peek() == "^":
            take()
            v = v ** int(take())
        return v

    def term():
        v = atom()
        while peek() in ("x", "*", "/"):
            op = take()
            w = atom()
            v = v * w if op in ("x", "*") else v / w
        return v

    def expr():
        v = term()
        while peek() in ("+", "-"):
            op = take()
            w = term()
            v = v + w if op == "+" else v - w
        return v

    v = expr()
    if pos != len(toks): raise ValueError("left over")
    return v


def _isqrt(v):
    v = Fraction(v)
    for part in (v.numerator, v.denominator):
        r = int(part ** 0.5 + 0.5)
        if r * r != part: return None
    return Fraction(int(v.numerator ** 0.5 + 0.5), int(v.denominator ** 0.5 + 0.5))


def series_sum(t):
    """'Sum of 6 +8 +10 . . . +124' → arithmetic series total."""
    m = re.match(r"^sum of\s*([\d\s+.]+?)\s*(?:\.\s*){2,}\s*\+?\s*(\d+)\s*$", t, re.I)
    if not m: return None
    first = [int(x) for x in re.findall(r"\d+", m.group(1))]
    last = int(m.group(2))
    if len(first) < 2: return None
    step = first[1] - first[0]
    if step <= 0 or (last - first[0]) % step: return None
    n = (last - first[0]) // step + 1
    return n * (first[0] + last) // 2


def solve(text):
    t = clean(text)
    if not t: return None
    s = series_sum(t)
    if s is not None: return str(s)
    m = re.match(r"^\(?complement of (\d+)\)?\s*x\s*([\d.]+)$", t, re.I)
    if m:
        n = m.group(1)
        comp = 10 ** len(n) - int(n)
        return num_text(Fraction(comp) * Fraction(m.group(2)))
    m = re.match(r"^\(?\s*complement of (\d+)\s*\)?$", t, re.I)
    if m: return str(10 ** len(m.group(1)) - int(m.group(1)))
    if re.search(r"[a-wyzA-WYZ]", t): return None
    t = re.sub(r"(?<=\d)\s*[xX]\s*(?=[\d(√])", " x ", t)
    try:
        v = _eval(t)
    except Exception:
        return None
    # A single division a / b with whole numbers → remainder form (unless the Vedic ÷25/50/125 rule).
    m = re.match(r"^\s*([\d.]+(?:\^2)?)\s*/\s*([\d.]+)\s*$", t)
    if m:
        a, b = _eval(m.group(1)), Fraction(m.group(2))
        if _is_dec_divisor(b):
            return num_text(a / b) or frac_text(a / b)
        if a.denominator == 1 and b.denominator == 1:
            q, r = divmod(a.numerator, b.numerator)
            return f"{q} R {r}" if r else str(q)
    has_fraction = re.search(r"\d\s*/\s*\d", t) and not re.match(r"^\s*[\d.]+\s*/\s*[\d.]+\s*$", t)
    if has_fraction and v.denominator != 1:
        return frac_text(v)
    out = num_text(v)
    return out if out is not None else frac_text(v)


if __name__ == "__main__":
    for e in ["601 +231 –64", "5782 ÷ 8", "7960 / 48", "5/8 + 4/6", "2 – 29/58", "√17424", "Sum of 6 +8 +10 . . . +124",
              "(Complement of 37) x 5", "305²", "7.3²", "(504 ÷ 7) + (504 ÷ 8) + (504 ÷ 9)", "Abacus: 938 x 5.4", "478 ÷ 25",
              "78^2 ÷ 13", "Complement of 585 x 3.97", "Sum of 34 +36 +38 ... + 83", "12.5 ÷ 2.5", "1 / 125"]:
        print(f"{e:40} {solve(e)}")
