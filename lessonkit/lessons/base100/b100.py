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


def technique(bs):
    return "Technique: base 100 (%s)" % ("above 100" if bs.above else "below 100")


def b100_steps(bs):
    col = GREEN if bs.above else RED
    x, y = abs(bs.da), abs(bs.db)
    op = "+" if bs.above else MINUS
    out = [("ea", "%d = 100 %s %d" % (bs.a, op, x), col),
           ("eb", "%d = 100 %s %d" % (bs.b, op, y), col),
           ("left", "left: %d %s %d = %d" % (bs.a, op, y, bs.left), col),
           ("prod" if bs.teen else "right", "right: %d × %d = %s" % (x, y, "%02d" % bs.prod if bs.prod < 100 else str(bs.prod)), PURPLE)]
    if bs.carry:
        out += [("carry", "%d: keep %02d, carry %d" % (bs.prod, bs.right, bs.carry), ORANGE),
                ("fix", "%d + %d = %d" % (bs.left, bs.carry, bs.left2), ORANGE)]
    return out


def base10_card(d, bs, t, ev):
    """Teen × teen extras: a small base-10 card at the top right of the working area."""
    a = ev.a("t10", t)
    if a <= 0:
        return
    x, y = abs(bs.da), abs(bs.db)
    box = (800, 300, 1100, 612)
    S.rrect(d, box, 24, fill=faded((244, 240, 255), a), outline=faded((205, 186, 245), a), width=3)
    d.text((950, 340), "%d × %d · base 10" % (x, y), font=baloo(34, 800), fill=faded(PURPLE, a), anchor="mm")
    f = baloo(38, 800)
    d.text((830, 408), "%d + %d = %d" % (x, y % 10, bs.l10), font=f, fill=faded(NAVY, a), anchor="ls")
    d.text((830, 460), "%d × %d = %d" % (x % 10, y % 10, bs.p10), font=f, fill=faded(NAVY, a), anchor="ls")
    if bs.c10:
        ac = ev.a("t10c", t)
        if ac > 0:
            d.text((830, 512), "%d + %d = %d" % (bs.l10, bs.c10, bs.l10 + bs.c10), font=f, fill=faded(ORANGE, ac),
                   anchor="ls")
    ap = ev.a("prod", t)
    if ap > 0:
        yp = 580 if bs.c10 else 528
        d.text((830, yp), "= %d" % bs.prod, font=baloo(46, 800), fill=faded(PURPLE, ap), anchor="ls")


def b100_work(d, bs, t, ev):
    """The two-column layout: numbers | extras, a line, then left part | right part."""
    col = GREEN if bs.above else RED
    fn = baloo(88, 800)
    xl, xbar, xr = 420, 490, 560        # number column right edge, the bar, extras column left edge
    y1, y2, yline, y3 = 410, 520, 560, 670
    a1, a2 = ev.a("ea", t), ev.a("eb", t)
    aq = max(ev.a("q", t), a1)          # the two numbers are on screen from the start of the sum
    for y, n, a_ex, e in ((y1, bs.a, a1, bs.da), (y2, bs.b, a2, bs.db)):
        d.text((xl, y), str(n), font=fn, fill=faded(NAVY, aq), anchor="rs")
        if a_ex > 0:
            d.text((xr, y), bs.sgn(e), font=fn, fill=faded(col, a_ex), anchor="ls")
    if aq > 0:
        d.line((xbar, y1 - 86, xbar, y3 + 14), fill=faded((200, 206, 224), aq), width=5)
        d.line((xl - 230, yline, xr + 230, yline), fill=faded(NAVY, aq), width=6)
    # cross: the first number with the second's extra
    al = ev.a("left", t)
    if al > 0:
        p0 = (xl - 70, y1 + 16)
        p2 = (xr + 30, y2 - 78)
        arrow(d, bez(p0, ((p0[0] + p2[0]) / 2, y1 + 40), p2), faded(col, al), w=6, head=22, upto=min(1, al * 1.4))
        struck = ev.on("fix", t)
        d.text((xl, y3), str(bs.left), font=fn, fill=faded((190, 196, 214) if struck else col, al), anchor="rs")
        if struck:
            af = ev.a("fix", t)
            tw = d.textlength(str(bs.left), font=fn)
            strike(d, xl - tw / 2, y3 - 30, tw, 56, af)
            d.text((xl, y3 + 84), str(bs.left2), font=baloo(72, 800), fill=faded(ORANGE, af), anchor="rs")
    # right part: the product, padded or carried
    pev = "prod" if bs.teen else "right"
    ar = ev.a(pev, t)
    if ar > 0:
        s = str(bs.prod)
        if bs.prod >= 100:
            d.text((xr, y3), s[0], font=fn, fill=faded(ORANGE if ev.on("carry", t) else PURPLE, ar), anchor="ls")
            x = xr + d.textlength(s[0], font=fn)
            d.text((x, y3), s[1:], font=fn, fill=faded(PURPLE, ar), anchor="ls")
            ac = ev.a("carry", t)
            if ac > 0:   # box the two digits that stay; the carry goes to the left part
                w2 = d.textlength(s[1:], font=fn)
                S.rrect(d, (x - 8, y3 - 76, x + w2 + 8, y3 + 14), 16, outline=faded(PURPLE, ac), width=4)
                c0 = (xr + 22, y3 + 20)
                arrow(d, bez(c0, ((c0[0] + xl) / 2 - 20, y3 + 90), (xl + 14, y3 + 40)), faded(ORANGE, ac), w=5,
                      head=20, upto=min(1, ac * 1.4))
        else:
            padded = bs.prod >= 10 or "pad" not in ev or ev.on("pad", t)
            d.text((xr, y3), "%02d" % bs.prod if padded else s, font=fn, fill=faded(PURPLE, ar), anchor="ls")
    if bs.teen:
        base10_card(d, bs, t, ev)
    answer_box(d, commas(bs.ans), ev.a("ans", t), cy=842)


def b100_slide(bs, title, head, rules, story=None):
    steps = b100_steps(bs)
    tq = technique(bs)

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "%d × %d" % (bs.a, bs.b), commas(bs.ans) if ev.on("ans", t) else None)
        f = baloo(40, 800)
        comp_chip(d, tq, ev.a("ea", t), x=1858 - d.textlength(tq, font=f) - 56, y=172)
        side_panel(d, t, ev, head, rules, steps, keep=6)
        b100_work(d, bs, t, ev)
    return draw
