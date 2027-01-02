"""Multiplication by repeated 9s (99, 999, ...), the three types, as the approved methods say them.

Type 1, equal 9s:  75 × 99     -> 75 − 1 = 74 | complement of 75 = 25          -> 7425
Type 2, more 9s:   58 × 999    -> 58 − 1 = 57 | one extra 9 | complement 42     -> 57942
Type 3, fewer 9s:  358 × 99    -> split 3 | 58; 3 + 1 = 4; 358 − 4 = 354 | complement of 58 = 42 -> 35442
The complement is "all from 9, last from 10". Answers of a lakh or more are read the Indian way, then the
international way.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, GREEN, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, w2, w3, cap

MINUS = "\u2212"
WHITE_ = (255, 255, 255)


def ind(n):
    """Indian words, with crores up to 999."""
    cr, n = divmod(n, 10 ** 7)
    lk, n = divmod(n, 10 ** 5)
    th, r = divmod(n, 1000)
    p = []
    if cr:
        p.append(w3(cr) + " crore")
    if lk:
        p.append(w2(lk) + " lakh")
    if th:
        p.append(w2(th) + " thousand")
    if r:
        p.append(("and " if r < 100 and p else "") + w3(r))
    return " ".join(p) or "zero"


def intl(n):
    parts, names = [], ["", " thousand", " million", " billion"]
    i = 0
    while n:
        n, g = divmod(n, 1000)
        if g:
            parts.append((i, g))
        i += 1
    out = []
    for i, g in reversed(parts):
        s = w3(g) + names[i]
        if i == 0 and g < 100 and out:
            s = "and " + s
        out.append(s)
    return ", ".join(out)


def digits_said(s):
    return ", ".join(ONES[int(c)] for c in s)


def block_said(s):
    """A right-hand block: a number if it reads as one (25, 42), else digit by digit (087, 1507)."""
    return ind(int(s)) if len(s) <= 3 and s[0] != "0" else digits_said(s)


def complement(s):
    return "".join(str(9 - int(c)) for c in s[:-1]) + str(10 - int(s[-1]))


class N9(Worked):
    def __init__(self, a, b):
        super().__init__()
        assert set(str(b)) == {"9"}
        self.a, self.b = a, b
        sa = str(a)
        self.k, self.d = len(str(b)), len(sa)
        self.type = 1 if self.d == self.k else (2 if self.d < self.k else 3)
        A, k, d = ind(a), self.k, self.d
        nines = lambda n: "%s nine%s" % (ONES[n], "" if n == 1 else "s")
        if self.type == 1:
            self.add("count", f"{cap(A)} has {ONES[d]} digits, and there are {nines(k)}: the same number.")
        elif self.type == 2:
            self.e = k - d
            self.add("count", f"{cap(A)} has {ONES[d]} digits, but there are {nines(k)}: "
                              f"{ONES[self.e]} extra nine{'' if self.e == 1 else 's'}.")
        else:
            self.add("count", f"{cap(A)} has {ONES[d]} digits, but only {nines(k)}.")
        if self.type == 3:
            self.L, self.R = int(sa[:-k]), sa[-k:]
            self.add("split", f"Split it to match the nines: {block_said(self.R)} on the right, "
                              f"{ind(self.L)} on the left.")
            self.add("plus1", f"Add one to the left part: {ind(self.L)} plus one is {ind(self.L + 1)}.")
            self.left = a - (self.L + 1)
            self.add("left", f"Take that from the whole number: {A} minus {ind(self.L + 1)} is {ind(self.left)}.")
            src = self.R
        else:
            self.left = a - 1
            self.add("left", f"Take one away for the left part: {A} minus one is {ind(self.left)}.")
            src = sa
        self.extra = ""
        if self.type == 2:
            self.extra = "9" * self.e
            self.add("extra", "Then write the extra nine." if self.e == 1 else
                     f"Then write the {ONES[self.e]} extra nines: {digits_said(self.extra)}.")
        self.src = src
        assert src[-1] != "0", "complement rule here assumes the last digit is not zero"
        self.comp = complement(src)
        ops = [f"nine minus {ONES[int(c)]} is {ONES[9 - int(c)]}" for c in src[:-1]]
        ops.append(f"ten minus {ONES[int(src[-1])]} is {ONES[10 - int(src[-1])]}")
        of = A if self.type != 3 else block_said(src)
        self.add("comp", f"The complement of {of} is the right part. All from nine, last from ten: {', '.join(ops)}.")
        self.add("compr", f"That's {block_said(self.comp)}.")
        self.ans = int(str(self.left) + self.extra + self.comp)
        assert self.ans == a * b, (a, b)
        self.add("ans", f"Write them together: {A} times {ind(b)} is {ind(self.ans)}!")
        if self.ans >= 10 ** 5:
            self.add("intl", f"In the international way, that's {intl(self.ans)}.")


# ---------------------------------------------------------------- slide (approved "High & Low" style)
from lessons.base100.b100 import pill, STEPS_FILL, STEPS_LINE, ANSWER_FILL, DIM, LABEL

CHIPS = {1: [("Count the 9s", "count", "left"), ("One less", "left", "comp"), ("Complement", "comp", "ans")],
         2: [("Count 9s", "count", "left"), ("One less", "left", "extra"), ("Extra 9s", "extra", "comp"),
             ("Complement", "comp", "ans")],
         3: [("Count & split", "count", "plus1"), ("Add 1, subtract", "plus1", "comp"), ("Complement", "comp", "ans")]}
CHIP_COLS = [PURPLE, GREEN, (200, 60, 160), ORANGE]


def draw_chips(d, items, t, ev, left):
    size, pad = 30, 96
    while True:
        f = baloo(size, 700)
        widths = [d.textlength(txt, font=f) + pad for txt, _, _ in items]
        x = 1865 - sum(widths) - 14 * (len(items) - 1)
        if x >= left + 24 or size <= 18:
            break
        size -= 1
        pad = 96 if size > 24 else 84
    cols = CHIP_COLS if len(items) == 4 else [CHIP_COLS[0], CHIP_COLS[1], CHIP_COLS[3]]
    for (txt, a_ev, b_ev), w, col in zip(items, widths, cols):
        box = (x, 33, x + w, 97)
        cx, cy = x + 34, 65
        if ev.on(b_ev, t):
            S.rrect(d, box, 32, fill=S.mix(WHITE_, col, 0.10), outline=S.mix(WHITE_, col, 0.35), width=3)
            S.tickmark(d, cx, cy, r=17, col=col)
            d.text((x + 62, cy), txt, font=f, fill=col, anchor="lm")
        elif ev.on(a_ev, t):
            S.rrect(d, box, 32, fill=col)
            d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=WHITE_)
            d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=col)
            d.text((x + 62, cy), txt, font=f, fill=WHITE_, anchor="lm")
        else:
            S.rrect(d, box, 32, fill=WHITE_, outline=(221, 225, 236), width=3)
            d.ellipse((cx - 17, cy - 17, cx + 17, cy + 17), fill=(221, 225, 236))
            d.text((x + 62, cy), txt, font=f, fill=DIM, anchor="lm")
        x += w + 14


def steps_rows(n):
    k, d = n.k, n.d
    if n.type == 1:
        rows = [("count", "%d digits, %d nines: equal" % (d, k), NAVY)]
    elif n.type == 2:
        rows = [("count", "%d digits, %d nines: %d extra" % (d, k, n.e), NAVY)]
    else:
        rows = [("count", "%d digits, %d nines" % (d, k), NAVY),
                ("split", "Split:  %d | %s" % (n.L, n.R), NAVY),
                ("plus1", "Add 1:  %d + 1 = %d" % (n.L, n.L + 1), NAVY)]
    if n.type == 3:
        rows.append(("left", "Left:  %d %s %d = %d" % (n.a, MINUS, n.L + 1, n.left), NAVY))
    else:
        rows.append(("left", "Left:  %d %s 1 = %d" % (n.a, MINUS, n.left), NAVY))
    if n.type == 2:
        rows.append(("extra", "Extra nines:  %s" % n.extra, NAVY))
    rows.append(("compr", "Right:  complement of %s = %s" % (n.src, n.comp), NAVY))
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
Y_TOP, Y_9, Y_LINE, Y_ANS = 300, 402, 452, 532


def col_x(c):
    """Centre of digit column c, counted from the right (0 = units)."""
    return XR - DX * c


def put(d, s, c0, y, col, a, f):
    for j, ch in enumerate(reversed(s)):
        d.text((col_x(c0 + j), y), ch, font=f, fill=faded(col, a), anchor="mm")


def n9_work(d, n, t, ev):
    fN = baloo(84, 800)
    aq = max(ev.a("q", t), ev.a("count", t))
    sa, k = str(n.a), n.k
    if aq <= 0:
        return
    S.rrect(d, (45, 265, 290, 348), 42, fill=faded(PURPLE, aq))
    d.text((167, 306), "Repeated 9s", font=baloo(34, 800), fill=faded(WHITE_, aq), anchor="mm")
    split = n.type == 3 and ev.on("split", t)
    # the number, the 9s, ×, the line
    for j, ch in enumerate(reversed(sa)):
        col = PURPLE if (split and j >= k) else NAVY
        d.text((col_x(j), Y_TOP), ch, font=fN, fill=faded(col, aq), anchor="mm")
    put(d, str(n.b), 0, Y_9, NAVY, aq, fN)
    width = max(len(sa), k, len(str(n.ans)))
    d.text((col_x(max(k, len(sa))) - 10, Y_9), "×", font=baloo(60, 800), fill=faded(DIM, aq), anchor="mm")
    d.line((col_x(width - 1) - 60, Y_LINE, XR + 50, Y_LINE), fill=faded(NAVY, aq), width=7)
    # the divider: the right part is as wide as the number of 9s
    ac = ev.a("count", t)
    if ac > 0:
        x = col_x(k - 1) - DX / 2
        y = Y_TOP - 60
        while y < Y_ANS + 50:
            d.line((x, y, x, min(y + 14, Y_ANS + 50)), fill=faded((150, 120, 230), ac), width=4)
            y += 24
        d.text(((x + XR + 40) / 2, Y_TOP - 78), "%d digit%s" % (k, "" if k == 1 else "s"), font=baloo(28, 800),
               fill=faded((150, 120, 230), ac), anchor="mm")
    # answer row: left (green), extra 9s (purple), right (orange)
    fa = baloo(34, 800)
    y_note = 622
    if n.type == 3:
        ap = ev.a("plus1", t)
        if ap > 0:
            d.text((150, y_note), "left part:  %d + 1 = %d" % (n.L, n.L + 1), font=fa, fill=faded(PURPLE, ap),
                   anchor="lm")
        y_note += 50
    al = ev.a("left", t)
    if al > 0:
        put(d, str(n.left), len(n.extra) + len(n.comp), Y_ANS, GREEN, al, fN)
        sub = n.L + 1 if n.type == 3 else 1
        d.text((150, y_note), "%d %s %d = %d" % (n.a, MINUS, sub, n.left), font=fa, fill=faded(GREEN, al), anchor="lm")
    y_note += 50
    if n.type == 2:
        ae = ev.a("extra", t)
        if ae > 0:
            put(d, n.extra, len(n.comp), Y_ANS, (200, 60, 160), ae, fN)
            d.text((150, y_note), "%d extra nine%s:  %s" % (n.e, "" if n.e == 1 else "s", n.extra), font=fa,
                   fill=faded((200, 60, 160), ae), anchor="lm")
        y_note += 50
    aco = ev.a("comp", t)
    if aco > 0:
        ops = ["9%s%s=%d" % (MINUS, c, 9 - int(c)) for c in n.src[:-1]] + ["10%s%s=%d" % (MINUS, n.src[-1],
                                                                                          10 - int(n.src[-1]))]
        txt = "complement of %s:  %s" % (n.src, "   ".join(ops))
        f2 = fa
        while d.textlength(txt, font=f2) > 990 and f2.size > 24:
            f2 = baloo(f2.size - 2, 800)
        d.text((150, y_note), txt, font=f2, fill=faded(ORANGE, aco), anchor="lm")
    ar = ev.a("compr", t)
    if ar > 0:
        put(d, n.comp, 0, Y_ANS, ORANGE, ar, fN)
    aa = ev.a("ans", t)
    if aa > 0:
        w = len(str(n.ans))
        S.rrect(d, (col_x(w - 1) - 48, Y_ANS - 56, XR + 48, Y_ANS + 56), 26, outline=faded((160, 214, 172), aa), width=4)
        txt = "%d × %d = %s" % (n.a, n.b, commas(n.ans))
        f = baloo(48, 800)
        while d.textlength(txt, font=f) > 660:
            f = baloo(f.size - 2, 800)
        tw = d.textlength(txt, font=f)
        S.rrect(d, (1865 - tw - 80, 796, 1865, 882), 43, fill=faded(GREEN, aa))
        d.text((1865 - tw / 2 - 40, 839), txt, font=f, fill=faded(WHITE_, aa, GREEN), anchor="mm")


def n9_slide(n, title, story=None):
    def draw(img, d, t, ev):
        S.header(img, d, title)
        draw_chips(d, CHIPS[n.type], t, ev, left=510 + d.textlength(title, font=baloo(*S.TITLE_FONT)) + 62)
        pill(d, story if story else "%d × %d = ?" % (n.a, n.b))
        steps_panel(d, n, t, ev)
        n9_work(d, n, t, ev)
    return draw
