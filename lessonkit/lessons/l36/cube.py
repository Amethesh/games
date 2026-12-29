"""Cubing by splitting off the last digit: (10a + b)³ = a³ | b³ (three digits) + 10a × b × 3 × (10a + b).

Cube() gives the spoken steps as tagged pieces (the joined text must sit word for word in the approved
line), and cube_slide() shows each step when it is said.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, BLUE, GREEN, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, indian, cap
from lessons.divkit.slides import side_panel, answer_box, X0, X1

FRONT = BLUE
LAST = ORANGE


class Cube(Worked):
    def __init__(self, n, intl=None):
        super().__init__()
        a, b = divmod(n, 10)
        f = a * 10
        A3, B3 = a ** 3, b ** 3
        joined = A3 * 1000 + B3
        p1, p2 = f * b, f * b * 3
        p3 = p2 * n
        self.n, self.a, self.b, self.f = n, a, b, f
        self.A3, self.B3, self.joined, self.p = A3, B3, joined, (p1, p2, p3)
        self.ans = joined + p3
        assert self.ans == n ** 3
        self.add("split", f"Split off the last digit: {indian(f)} and {indian(b)}.")
        self.add("front", f"Cube the front: {indian(a)} cubed is {indian(A3)}.")
        self.add("last", f"Write {indian(b)} cubed, {indian(B3)}, beside it in three digits: "
                         f"{' '.join(ONES[int(c)] for c in '%03d' % B3)}.")
        self.add("join", f"That makes {indian(joined)}.")
        self.add("ph", f"Now {indian(f)} times {indian(b)} times three times {indian(n)}:")
        self.add("m1", f"{indian(f)} times {indian(b)} is {indian(p1)},")
        self.add("m2", f"times three is {indian(p2)},")
        self.add("m3", f"times {indian(n)} is {indian(p3)}.")
        self.add("ans", f"Add: {indian(joined)} plus {indian(p3)} is {indian(self.ans)}!")
        if intl:
            self.add("intl", f"In the international way, that's {intl}.")


def intl_commas(n):
    return f"{n:,}"


def cube_steps(c):
    p1, p2, p3 = c.p
    return [("front", "%d³ = %s" % (c.a, commas(c.A3)), FRONT),
            ("last", "%d³ = %d → %03d" % (c.b, c.B3, c.B3), LAST),
            ("join", "%s | %03d = %s" % (commas(c.A3), c.B3, commas(c.joined)), NAVY),
            ("m1", "%s × %d = %s" % (commas(c.f), c.b, commas(p1)), PURPLE),
            ("m2", "%s × 3 = %s" % (commas(p1), commas(p2)), PURPLE),
            ("m3", "%s × %s = %s" % (commas(p2), commas(c.n), commas(p3)), PURPLE),
            ("ans", "%s + %s = %s" % (commas(c.joined), commas(p3), commas(c.ans)), GREEN)]


def cube_work(d, c, t, ev):
    cx = (X0 + X1) / 2
    f = baloo(76, 800)
    fs = baloo(46, 800)
    fl = baloo(36, 800)
    # 1. the number, then split into front | last
    y = 330
    a = ev.a("split", t)
    if a < 1:
        d.text((cx, y), "%s³" % commas(c.n), font=f, fill=faded(NAVY, 1 - a), anchor="ms")
    if a > 0:
        sf, sb = str(c.f), str(c.b)
        wf, wb = d.textlength(sf, font=f), d.textlength(sb, font=f)
        gap = 70
        x0 = cx - (wf + gap + wb) / 2
        d.text((x0, y), sf, font=f, fill=faded(FRONT, a), anchor="ls")
        d.text((x0 + wf + gap, y), sb, font=f, fill=faded(LAST, a), anchor="ls")
        d.line((x0 + wf + gap / 2, y - 70, x0 + wf + gap / 2, y + 10), fill=faded(NAVY, a), width=5)
        d.text((x0 + wf / 2, y + 44), "front", font=fl, fill=faded(FRONT, a), anchor="ms")
        d.text((x0 + wf + gap + wb / 2, y + 44), "last", font=fl, fill=faded(LAST, a), anchor="ms")
    # 2. front³ | last³ in three digits
    y = 560
    af, al = ev.a("front", t), ev.a("last", t)
    tf, tl = commas(c.A3), "%03d" % c.B3
    wf, wl = d.textlength(tf, font=f), d.textlength(tl, font=f)
    gap = 60
    fj = baloo(54, 800)
    wj = 40 + d.textlength("= %s" % commas(c.joined), font=fj)
    x0 = cx - (wf + gap + wl + wj) / 2
    if af > 0:
        d.text((x0 + wf / 2, y - 92), "%d³" % c.a, font=fs, fill=faded(FRONT, af), anchor="ms")
        d.text((x0, y), tf, font=f, fill=faded(FRONT, af), anchor="ls")
    if al > 0:
        d.text((x0 + wf + gap + wl / 2, y - 92), "%d³" % c.b, font=fs, fill=faded(LAST, al), anchor="ms")
        d.text((x0 + wf + gap, y), tl, font=f, fill=faded(LAST, al), anchor="ls")
        d.line((x0 + wf + gap / 2, y - 66, x0 + wf + gap / 2, y + 8), fill=faded(NAVY, al), width=5)
    aj = ev.a("join", t)
    if aj > 0:
        d.text((x0 + wf + gap + wl + 40, y), "= %s" % commas(c.joined), font=baloo(54, 800), fill=faded(NAVY, aj), anchor="ls")
    # 3. + front × last × 3 × number, built up as it is said
    y = 662
    p1, p2, p3 = c.p
    parts = [("ph", "+ %s × %d × 3 × %s" % (commas(c.f), c.b, commas(c.n)))]
    ah = ev.a("ph", t)
    if ah > 0:
        d.text((cx, y), parts[0][1], font=fs, fill=faded(PURPLE, ah), anchor="ms")
    chain = [("m1", commas(p1)), ("m2", commas(p2)), ("m3", commas(p3))]
    shown = [(n, x) for n, x in chain if ev.on(n, t)]
    if shown:
        txt = "  →  ".join(x for _, x in shown)
        d.text((cx, y + 60), txt, font=fs, fill=faded(PURPLE, ev.a(shown[-1][0], t)), anchor="ms")
    aa = ev.a("ans", t)
    answer_box(d, commas(c.ans), aa)
    ai = ev.a("intl", t)
    if ai > 0:
        d.text((cx, 900 - 16), "international: %s" % intl_commas(c.ans), font=baloo(36, 800),
               fill=faded(GREEN, ai), anchor="ms")


def cube_slide(c, title, head, rules, story=None):
    steps = cube_steps(c)

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "%s³" % commas(c.n), commas(c.ans) if ev.on("ans", t) else None)
        side_panel(d, t, ev, head, rules, steps, keep=6)
        cube_work(d, c, t, ev)
    return draw
