"""Squares of numbers starting with 5, as the approved method says it.

2 digits:  59²  -> 5² = 25, 25 + 9 = 34 | 9² = 81        -> 3481   (the right part is 2 digits: 3² = 09)
3 digits:  517² -> 5² = 25, with a zero 250, 250 + 17 = 267 | 17² = 289 -> 267289 (the right part is 3 digits)
Answers of a lakh or more are read the Indian way, then the international way.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, GREEN, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, cap
from lessons.nines.n9 import ind, intl, digits_said, draw_chips, MINUS, WHITE_
from lessons.base100.b100 import pill, STEPS_FILL, STEPS_LINE, DIM

SQ = "\u00b2"


def sq_said(n):
    return "%s times %s" % (ind(n), ind(n))


class SQ5(Worked):
    def __init__(self, a):
        super().__init__()
        sa = str(a)
        assert sa[0] == "5" and len(sa) in (2, 3)
        self.a, self.d = a, len(sa)
        self.R = int(sa[1:])
        self.w = self.d                          # width of the right part: 2 for 2 digits, 3 for 3 digits
        self.base = 25 if self.d == 2 else 250
        self.left = self.base + self.R
        self.rsq = self.R * self.R
        assert self.rsq < 10 ** self.w, "no carry in these examples"
        self.rstr = str(self.rsq).zfill(self.w)
        A, R = ind(a), ind(self.R)
        right_said = R if self.d == 2 else (ind(self.R) if self.R >= 10 else digits_said(sa[1:]))
        self.right_said = right_said
        self.add("split", f"{cap(A)} starts with five. Split it: five, and {right_said} on the right.")
        if self.d == 2:
            self.add("sq5", "Square the five: five times five is twenty-five.")
        else:
            self.add("sq5", "Square the five: twenty-five. The number has three digits, so write twenty-five with a zero: "
                            "two hundred and fifty.")
        self.add("left", f"Add the right part: {ind(self.base)} plus {R} is {ind(self.left)}. That's the left part.")
        said = ind(self.rsq)
        if self.rstr != str(self.rsq):
            self.add("sqr", f"Now square the right part: {sq_said(self.R)} is {said}. "
                            f"Write it with {ONES[self.w]} digits: {digits_said(self.rstr)}.")
        else:
            self.add("sqr", f"Now square the right part: {sq_said(self.R)} is {said}.")
        self.ans = int(str(self.left) + self.rstr)
        assert self.ans == a * a, a
        self.add("ans", f"Write them together: {A} squared is {ind(self.ans)}!")
        if self.ans >= 10 ** 5:
            self.add("intl", f"In the international way, that's {intl(self.ans)}.")


# ---------------------------------------------------------------- slide (same style as the repeated-9s lessons)
CHIPS = [("Split off the 5", "split", "sq5"), ("5" + SQ + " + right part", "sq5", "sqr"),
         ("Square the right part", "sqr", "ans")]


def steps_rows(n):
    rows = [("split", "Split:  5 | %s" % str(n.a)[1:], NAVY)]
    rows.append(("sq5", "5%s = 25" % SQ if n.d == 2 else "5%s = 25,  with a zero: 250" % SQ, NAVY))
    rows.append(("left", "Left:  %d + %d = %d" % (n.base, n.R, n.left), NAVY))
    r = "Right:  %d%s = %d" % (n.R, SQ, n.rsq)
    if n.rstr != str(n.rsq):
        r += "  \u2192  %s" % n.rstr
    rows.append(("sqr", r, NAVY))
    rows.append(("ans", "Answer:  %s" % commas(n.ans), GREEN))
    if n.ans >= 10 ** 5:
        rows.append(("intl", "International:  {:,}".format(n.ans), GREEN))
    return rows


def steps_panel(d, n, t, ev):
    shown = [r for r in steps_rows(n) if ev.on(r[0], t)]
    if not shown:
        return
    f = baloo(34, 700)
    S.rrect(d, (1155, 140, 1865, 140 + 66 + 48 * len(shown)), 28, fill=STEPS_FILL, outline=STEPS_LINE, width=4)
    d.text((1190, 173), "STEPS", font=baloo(26, 800), fill=GREEN, anchor="lm")
    for i, (nm, txt, c) in enumerate(shown):
        d.text((1203, 220 + 48 * i), txt, font=f, fill=faded(c, ev.a(nm, t), STEPS_FILL), anchor="lm")


DX, XR = 86, 1040
Y_TOP, Y_ANS = 330, 530


def col_x(c):
    return XR - DX * c


def put(d, s, c0, y, col, a, f):
    for j, ch in enumerate(reversed(s)):
        d.text((col_x(c0 + j), y), ch, font=f, fill=faded(col, a), anchor="mm")


def sq5_work(d, n, t, ev):
    fN = baloo(84, 800)
    aq = max(ev.a("q", t), ev.a("split", t))
    if aq <= 0:
        return
    S.rrect(d, (45, 265, 290, 348), 42, fill=faded(PURPLE, aq))
    d.text((167, 306), "Starts with 5", font=baloo(32, 800), fill=faded(WHITE_, aq), anchor="mm")
    sa, w = str(n.a), n.w
    width = len(str(n.ans))
    # the number, right-aligned over the answer's left columns, with a small ²
    c0 = 0                      # right-aligned over the answer, like column sums
    split = ev.on("split", t)
    for j, ch in enumerate(reversed(sa)):
        col = PURPLE if (split and j == len(sa) - 1) else NAVY
        d.text((col_x(c0 + j), Y_TOP), ch, font=fN, fill=faded(col, aq), anchor="mm")
    d.text((col_x(c0) + 52, Y_TOP - 40), "2", font=baloo(48, 800), fill=faded(NAVY, aq), anchor="mm")
    d.line((col_x(width - 1) - 60, Y_TOP + 80, XR + 50, Y_TOP + 80), fill=faded(NAVY, aq), width=7)
    asp = ev.a("split", t)
    if asp > 0:                 # dotted divider after the 5
        x = col_x(c0 + len(sa) - 1) + DX / 2
        y = Y_TOP - 60
        while y < Y_TOP + 60:
            d.line((x, y, x, min(y + 14, Y_TOP + 60)), fill=faded((150, 120, 230), asp), width=4)
            y += 24
    # the answer divider: the right part is w digits
    asq = ev.a("sqr", t)
    if asq > 0:
        x = col_x(w - 1) - DX / 2
        y = Y_ANS - 60
        while y < Y_ANS + 60:
            d.line((x, y, x, min(y + 14, Y_ANS + 60)), fill=faded((150, 120, 230), asq), width=4)
            y += 24
        d.text(((x + XR + 40) / 2, Y_ANS + 86), "%d digits" % w, font=baloo(28, 800),
               fill=faded((150, 120, 230), asq), anchor="mm")
    fa = baloo(36, 800)
    y_note = 660
    a5 = ev.a("sq5", t)
    if a5 > 0:
        txt = "5%s = 25" % SQ if n.d == 2 else "5%s = 25   \u2192   250" % SQ
        d.text((150, y_note), txt, font=fa, fill=faded(PURPLE, a5), anchor="lm")
    y_note += 54
    al = ev.a("left", t)
    if al > 0:
        put(d, str(n.left), w, Y_ANS, GREEN, al, fN)
        d.text((150, y_note), "%d + %d = %d" % (n.base, n.R, n.left), font=fa, fill=faded(GREEN, al), anchor="lm")
    y_note += 54
    if asq > 0:
        put(d, n.rstr, 0, Y_ANS, ORANGE, asq, fN)
        txt = "%d%s = %d" % (n.R, SQ, n.rsq) + ("   \u2192   %s" % n.rstr if n.rstr != str(n.rsq) else "")
        d.text((150, y_note), txt, font=fa, fill=faded(ORANGE, asq), anchor="lm")
    aa = ev.a("ans", t)
    if aa > 0:
        S.rrect(d, (col_x(width - 1) - 48, Y_ANS - 56, XR + 48, Y_ANS + 56), 26,
                outline=faded((160, 214, 172), aa), width=4)
        txt = "%d%s = %s" % (n.a, SQ, commas(n.ans))
        f = baloo(48, 800)
        tw = d.textlength(txt, font=f)
        S.rrect(d, (1865 - tw - 80, 796, 1865, 882), 43, fill=faded(GREEN, aa))
        d.text((1865 - tw / 2 - 40, 839), txt, font=f, fill=faded(WHITE_, aa, GREEN), anchor="mm")


def sq5_slide(n, title, story=None):
    def draw(img, d, t, ev):
        S.header(img, d, title)
        draw_chips(d, CHIPS, t, ev, left=510 + d.textlength(title, font=baloo(*S.TITLE_FONT)) + 62)
        pill(d, story if story else "%d%s = ?" % (n.a, SQ))
        steps_panel(d, n, t, ev)
        sq5_work(d, n, t, ev)
    return draw


def label(n):
    return "%d%s" % (n.a, SQ)
