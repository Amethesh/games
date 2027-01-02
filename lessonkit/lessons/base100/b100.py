"""Base 100 multiplication (both numbers just above, or just below, a hundred).

Above: 103 × 102 -> extras +3, +2; left 103 + 2 = 105; right 3 × 2 = 06 -> 10506.
Below: 98 × 95 -> differences −2, −5; left 98 − 5 = 93; right 2 × 5 = 10 -> 9310.
The right part keeps two digits: a one-digit product is written 06, and a three-digit one
keeps its last two digits and carries the rest to the left part.

B100() gives the spoken steps as tagged pieces (the joined text must sit word for word in the
approved line), and b100_slide() shows each step when it is said.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, GREEN, RED, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, indian, cap
from lessons.divkit.slides import side_panel, answer_box, comp_chip, strike, X0, X1
from lessons.l31.frac import arrow, bez

MINUS = "\u2212"


class B100(Worked):
    def __init__(self, a, b):
        super().__init__()
        self.a, self.b = a, b
        self.da, self.db = a - 100, b - 100
        assert self.da and self.db and (self.da > 0) == (self.db > 0)
        self.above = self.da > 0
        x, y = abs(self.da), abs(self.db)
        self.left = a + self.db                      # cross-add / cross-subtract
        self.prod = x * y
        self.carry, self.right = divmod(self.prod, 100)
        self.left2 = self.left + self.carry
        self.ans = self.left2 * 100 + self.right
        assert self.ans == a * b
        more = "more" if self.above else "less"
        self.add("ea", f"{cap(indian(a))} is {indian(x)} {more} than a hundred.")
        self.add("eb", f"{cap(indian(b))} is {indian(y)} {more}.")
        op = "plus" if self.above else "minus"
        self.add("left", f"Start from the left: {indian(a)} {op} {indian(y)} is {indian(self.left)}.")
        what = "extras" if self.above else "differences"
        # both extras in the teens: work them out with base 10 (same pattern, one digit on the right)
        self.teen = 10 < x < 20 and 10 < y < 20
        if self.teen:
            self.l10 = x + y % 10
            self.p10 = (x % 10) * (y % 10)
            self.c10, r10 = divmod(self.p10, 10)
            assert (self.l10 + self.c10) * 10 + r10 == self.prod
            self.add("right", f"Now multiply the {what}.")
            self.add("t10", f"{cap(indian(x))} times {indian(y)}, with base ten: {indian(x)} plus {ONES[y % 10]} is "
                            f"{indian(self.l10)}, and {ONES[x % 10]} times {ONES[y % 10]} is {indian(self.p10)}.")
            if self.c10:
                self.add("t10c", f"Write the {ONES[r10]}, carry the {ONES[self.c10]}: {indian(self.l10)} plus "
                                 f"{ONES[self.c10]} is {indian(self.l10 + self.c10)}.")
            self.add("prod", f"So {indian(x)} times {indian(y)} is {indian(self.prod)}.")
        else:
            self.add("right", f"Now multiply the {what}: {indian(x)} times {indian(y)} is {indian(self.prod)}.")
        if self.prod < 10:
            self.add("pad", f"Write it as zero {ONES[self.prod]}.")
        if self.carry:
            self.add("carry", f"Only two digits fit on the right, so write {indian(self.right)} "
                              f"and carry the {ONES[self.carry]}.")
            self.add("fix", f"{cap(indian(self.left))} plus {ONES[self.carry]} is {indian(self.left2)}.")
        self.add("ans", f"So {indian(a)} times {indian(b)} is {indian(self.ans)}!")

    def sgn(self, v):
        return ("+" if v > 0 else MINUS) + str(abs(v))


# ---------------------------------------------------------------- slide, in the "High & Low" reference style
PLUS_BOX = ((255, 240, 225), (247, 200, 160), ORANGE)      # extra over 100
MINUS_BOX = ((231, 241, 255), (160, 192, 242), (30, 100, 220))  # difference from 100
DIM = (170, 176, 196)
LABEL = (74, 80, 108)
STEPS_FILL, STEPS_LINE = (236, 248, 238), (176, 222, 186)
ANSWER_FILL = (233, 247, 235)
CHIP_COLS = [PURPLE, GREEN, ORANGE]


def chips(bs):
    """The three step chips: (text, event that starts it, event that finishes it)."""
    n1 = "Extras" if bs.above else "Differences"
    n2 = "Cross-add" if bs.above else "Cross-subtract"
    return [(n1, "ea", "left"), (n2, "left", "right"), ("Multiply, 2 digits", "right", "ans")]


def draw_chips(d, bs, t, ev, left=960):
    """left: where the title pill ends; the chips shrink until they fit after it."""
    items = chips(bs)
    size = 30
    while True:
        f = baloo(size, 700)
        widths = [d.textlength(txt, font=f) + 96 for txt, _, _ in items]
        x = 1865 - sum(widths) - 14 * (len(items) - 1)
        if x >= left + 24 or size <= 22:
            break
        size -= 1
    for (txt, a_ev, b_ev), w, col in zip(items, widths, CHIP_COLS):
        box = (x, 33, x + w, 97)
        cx, cy = x + 34, 65
        if ev.on(b_ev, t):            # done: light fill, tick
            S.rrect(d, box, 32, fill=S.mix(WHITE_, col, 0.10), outline=S.mix(WHITE_, col, 0.35), width=3)
            S.tickmark(d, cx, cy, r=17, col=col)
            d.text((x + 62, cy), txt, font=f, fill=col, anchor="lm")
        elif ev.on(a_ev, t):          # active: filled, ring
            S.rrect(d, box, 32, fill=col)
            d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=WHITE_)
            d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=col)
            d.text((x + 62, cy), txt, font=f, fill=WHITE_, anchor="lm")
        else:                         # to come
            S.rrect(d, box, 32, fill=WHITE_, outline=(221, 225, 236), width=3)
            d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=(221, 225, 236))
            d.text((x + 62, cy), txt, font=f, fill=DIM, anchor="lm")
        x += w + 14


WHITE_ = (255, 255, 255)


def pill(d, txt, a=1.0):
    f = baloo(44, 800)
    tw = d.textlength(txt, font=f)
    S.rrect(d, (92, 140, 92 + tw + 80, 218), 39, fill=faded((255, 247, 214), a), outline=faded((240, 206, 110), a),
            width=4)
    d.text((132, 179), txt, font=f, fill=faded(NAVY, a), anchor="lm")


def dotted(d, p0, p1, col, a, dash=12, gap=10, w=5):
    import math
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    n = int(L * min(1.0, a * 1.5))
    k = 0
    while k < n:
        e = min(k + dash, n)
        d.line((x0 + (x1 - x0) * k / L, y0 + (y1 - y0) * k / L, x0 + (x1 - x0) * e / L, y0 + (y1 - y0) * e / L),
               fill=col, width=w)
        k += dash + gap


def steps_rows(bs):
    x, y = abs(bs.da), abs(bs.db)
    op = "+" if bs.above else MINUS
    name = "Extras" if bs.above else "Differences"
    rows = [("ea", "%s:  %d → %s,  %d → %s" % (name, bs.a, bs.sgn(bs.da), bs.b, bs.sgn(bs.db)), NAVY),
            ("left", "Cross:  %d %s %d = %d" % (bs.a, op, y, bs.left), NAVY),
            ("left", "   (or %d %s %d = %d)" % (bs.b, op, x, bs.left), LABEL)]
    if bs.prod >= 100:
        rows.append(("prod", "Multiply:  %d × %d = %d" % (x, y, bs.prod), NAVY))
        rows.append(("carry", "Keep %02d, carry %d:  %d + %d = %d" % (bs.right, bs.carry, bs.left, bs.carry, bs.left2),
                     NAVY))
    else:
        rows.append(("prod" if bs.teen else "right", "Multiply:  %d × %d = %02d" % (x, y, bs.prod), NAVY))
    rows.append(("ans", "Answer:  %d" % bs.ans, GREEN))
    return rows


def steps_panel(d, bs, t, ev):
    shown = [(n, txt, c) for n, txt, c in steps_rows(bs) if ev.on(n, t)]
    if not shown:
        return 140
    f = baloo(34, 700)
    bottom = 140 + 66 + 48 * len(shown)
    S.rrect(d, (1155, 140, 1865, bottom), 28, fill=STEPS_FILL, outline=STEPS_LINE, width=4)
    d.text((1190, 173), "STEPS", font=baloo(26, 800), fill=GREEN, anchor="lm")
    for i, (n, txt, c) in enumerate(shown):
        a = ev.a(n, t)
        d.text((1203, 220 + 48 * i), txt, font=f, fill=faded(c, a, STEPS_FILL), anchor="lm")
    return bottom


def base10_card(d, bs, t, ev, top):
    """Teen × teen extras: base 10, in a card under the steps."""
    a = ev.a("t10", t)
    if a <= 0:
        return
    x, y = abs(bs.da), abs(bs.db)
    rows = [("t10", "%d + %d = %d" % (x, y % 10, bs.l10), NAVY), ("t10", "%d × %d = %d" % (x % 10, y % 10, bs.p10), NAVY)]
    if bs.c10:
        rows.append(("t10c", "%d + %d = %d  (carry %d)" % (bs.l10, bs.c10, bs.l10 + bs.c10, bs.c10), ORANGE))
    shown = [r for r in rows if ev.on(r[0], t)]
    y0 = top + 20
    fill, line = (245, 240, 255), (212, 196, 247)
    S.rrect(d, (1155, y0, 1865, y0 + 60 + 44 * len(shown)), 28, fill=fill, outline=line, width=4)
    d.text((1190, y0 + 32), "%d × %d  WITH BASE 10" % (x, y), font=baloo(26, 800), fill=PURPLE, anchor="lm")
    f = baloo(34, 700)
    for i, (n, txt, c) in enumerate(shown):
        d.text((1203, y0 + 78 + 44 * i), txt, font=f, fill=faded(c, ev.a(n, t), fill), anchor="lm")


DX, XR = 89, 705          # digit spacing; centre of the last digit column


def digits(d, txt, cols_from_right, y, col, a, f):
    """Write txt one digit per column, its last digit in column cols_from_right (0 = last column)."""
    for k, ch in enumerate(reversed(txt)):
        d.text((XR - DX * (cols_from_right + k), y), ch, font=f, fill=faded(col, a), anchor="mm")


def b100_work(d, bs, t, ev):
    x, y = abs(bs.da), abs(bs.db)
    box1 = PLUS_BOX if bs.da > 0 else MINUS_BOX
    fN = baloo(104, 800)
    aq = max(ev.a("q", t), ev.a("ea", t))
    # Base 100 chip, the two numbers, ×
    if aq > 0:
        S.rrect(d, (45, 265, 240, 348), 42, fill=faded(PURPLE, aq))
        d.text((142, 306), "Base 100", font=baloo(34, 800), fill=faded(WHITE_, aq), anchor="mm")
        d.text((495, 342), str(bs.a), font=fN, fill=faded(NAVY, aq), anchor="rs")
        d.text((495, 462), str(bs.b), font=fN, fill=faded(NAVY, aq), anchor="rs")
        d.text((237, 426), "×", font=baloo(56, 800), fill=faded(DIM, aq), anchor="mm")
        d.line((225, 498, 840, 498), fill=faded(NAVY, aq), width=7)
    # the boxed extras / differences with their labels
    fE = baloo(76, 800)
    fl = baloo(31, 700)
    lab = ("extra over", "100") if bs.above else ("difference", "from 100")
    for ev_n, v, y0 in (("ea", bs.da, 253), ("eb", bs.db, 373)):
        a = ev.a(ev_n, t)
        if a <= 0:
            continue
        fill, line, tc = box1
        S.rrect(d, (620, y0, 787, y0 + 105), 26, fill=faded(fill, a), outline=faded(line, a), width=4)
        d.text((703, y0 + 54), bs.sgn(v), font=fE, fill=faded(tc, a), anchor="mm")
        d.text((824, y0 + 44), lab[0], font=fl, fill=faded(LABEL, a), anchor="ls")
        d.text((824, y0 + 80), lab[1], font=fl, fill=faded(LABEL, a), anchor="ls")
    # the cross: first number to the second's box
    al = ev.a("left", t)
    fD = baloo(80, 800)
    fa = baloo(31, 800)
    if al > 0:
        dotted(d, (505, 332), (603, 414), faded(GREEN, al), al)
        digits(d, str(bs.left), 2, 577, GREEN, al, fD)
        op = "+" if bs.above else MINUS
        d.text((803, 556), "%d %s %d = %d" % (bs.a, op, y, bs.left), font=fa, fill=faded(GREEN, al), anchor="lm")
    # the right part: two digits
    pev = "prod" if bs.teen else "right"
    ar = ev.a(pev, t)
    if ar > 0:
        note = "%d × %d = %d" % (x, y, bs.prod)
        if bs.prod < 10:
            digits(d, str(bs.prod), 0, 577, ORANGE, ar, fD)
            ap = ev.a("pad", t)
            if ap > 0:
                digits(d, "0", 1, 577, ORANGE, ap, fD)
                note = "%d × %d = %d → 0%d" % (x, y, bs.prod, bs.prod)
            d.text((803, 602), note, font=fa, fill=faded(ORANGE, ar), anchor="lm")
        elif bs.prod < 100:
            digits(d, str(bs.prod), 0, 577, ORANGE, ar, fD)
            d.text((803, 602), note, font=fa, fill=faded(ORANGE, ar), anchor="lm")
        else:
            d.text((803, 602), note, font=fa, fill=faded(ORANGE, ar), anchor="lm")
            ac = ev.a("carry", t)
            if ac > 0:
                digits(d, "%02d" % bs.right, 0, 577, ORANGE, ac, fD)
                d.text((262, 677), "+", font=fD, fill=faded(PURPLE, ac), anchor="mm")
                digits(d, str(bs.carry), 2, 677, PURPLE, ac, fD)
                d.text((803, 666), "keep %02d, carry %d" % (bs.right, bs.carry), font=fa, fill=faded(PURPLE, ac),
                       anchor="lm")
                d.text((803, 710), "%d + %d = %d" % (bs.left, bs.carry, bs.left2), font=fa, fill=faded(PURPLE, ac),
                       anchor="lm")
    # the answer: boxed digits, and the green pill
    aa = ev.a("fix" if bs.carry else "ans", t)
    if aa > 0:
        n = len(str(bs.ans))
        xl = XR - DX * (n - 1) - 50
        if bs.carry:
            d.line((240, 738, 765, 738), fill=faded(NAVY, aa), width=7)
            S.rrect(d, (xl, 748, XR + 50, 866), 28, fill=faded(ANSWER_FILL, aa), outline=faded((160, 214, 172), aa),
                    width=4)
            digits(d, str(bs.ans), 0, 808, GREEN, aa, fD)
        else:
            S.rrect(d, (xl, 518, XR + 50, 636), 28, outline=faded((160, 214, 172), aa), width=4)
    a_ans = ev.a("ans", t)
    if a_ans > 0:
        txt = "%d × %d = %s" % (bs.a, bs.b, commas(bs.ans))
        f = baloo(48, 800)
        tw = d.textlength(txt, font=f)
        S.rrect(d, (1865 - tw - 80, 796, 1865, 882), 43, fill=faded(GREEN, a_ans))
        d.text((1865 - tw / 2 - 40, 839), txt, font=f, fill=faded(WHITE_, a_ans, GREEN), anchor="mm")


def b100_slide(bs, title, head, rules, story=None):
    """head and rules are kept for the builder's signature; the chips and steps box replace the side panel."""
    def draw(img, d, t, ev):
        S.header(img, d, title)
        draw_chips(d, bs, t, ev, left=510 + d.textlength(title, font=baloo(*S.TITLE_FONT)) + 62)
        pill(d, story[0] if story else "%d × %d = ?" % (bs.a, bs.b))
        top = steps_panel(d, bs, t, ev)
        if bs.teen:
            base10_card(d, bs, t, ev, top)
        b100_work(d, bs, t, ev)
    return draw
