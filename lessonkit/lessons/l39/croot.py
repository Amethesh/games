"""Cube roots of 6-digit perfect cubes: cover the last three digits; the biggest cube at or below the rest gives the
tens digit; the last digit gives the units digit (1, 4, 5, 6, 9 stay; 2<->8, 3<->7 swap).

Croot() gives the spoken steps as tagged pieces (the joined text must sit word for word in the approved line), and
croot_slide() shows each step when it is said.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, BLUE, GREEN, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, indian, cap
from lessons.divkit.slides import side_panel, answer_box, comp_chip, X0, X1

UNIT = {1: 1, 2: 8, 3: 7, 4: 4, 5: 5, 6: 6, 7: 3, 8: 2, 9: 9, 0: 0}
GREY = (150, 160, 190)
TABLE = [("t1", "One cubed is one."), ("t2", "Two cubed, eight."), ("t3", "Three cubed, twenty-seven."),
         ("t4", "Four cubed, sixty-four."), ("t5", "Five cubed, one hundred and twenty-five."),
         ("t6", "Six cubed, two hundred and sixteen."), ("t7", "Seven cubed, three hundred and forty-three."),
         ("t8", "Eight cubed, five hundred and twelve."), ("t9", "Nine cubed, seven hundred and twenty-nine.")]


class Croot(Worked):
    def __init__(self, N, table=False):
        super().__init__()
        lead = N // 1000
        t = max(i for i in range(1, 10) if i ** 3 <= lead)
        last = N % 10
        u = UNIT[last]
        r = 10 * t + u
        assert r ** 3 == N
        self.N, self.lead, self.t, self.last, self.u, self.r = N, lead, t, last, u, r
        self.table = table
        if table:
            for tag, txt in TABLE:
                self.add(tag, txt)
            self.add("same", "Look at the last digits. One, four, five, six and nine: the cube ends in the same digit.")
            self.add("sw28", "Two and eight swap.")
            self.add("sw37", "Three and seven swap.")
        self.add("cover", "Cover the last three digits.")
        self.add("lead", f"That leaves {indian(lead)}.")
        self.add("big", f"The biggest cube at or below {indian(lead)} is {indian(t ** 3)}, that's {ONES[t]} cubed.")
        self.add("tens", f"So the tens digit is {ONES[t]}.")
        self.add("end", f"It ends in {ONES[last]}.")
        same = ", the same digit." if last == u else f": {ONES[u]} cubed ends in {ONES[last]}."
        self.add("unit", f"A cube ending in {ONES[last]} has a cube root ending in {ONES[u]}{same}")
        self.add("ans", f"So the cube root of {indian(N)} is {indian(r)}!")


def croot_steps(c):
    return [("lead", "cover: %s | %03d → %s" % (commas(c.lead), c.N % 1000, commas(c.lead)), BLUE),
            ("big", "%d³ = %d ≤ %s → tens %d" % (c.t, c.t ** 3, commas(c.lead), c.t), ORANGE),
            ("unit", "ends in %d → units %d" % (c.last, c.u), PURPLE),
            ("ans", "³√%s = %d" % (commas(c.N), c.r), GREEN)]


def _table(d, c, t, ev):
    """The cube table: 1³ … 9³, the cube's last digit in pink. The tens cube lights orange, the units one purple."""
    w, h, y = 110, 92, 300
    x0 = (X0 + X1) / 2 - 9 * w / 2
    ft, fv = baloo(28, 800), baloo(36, 800)
    for i in range(1, 10):
        a = ev.a("t%d" % i, t) if c.table else 1.0
        if a <= 0:
            continue
        x = x0 + (i - 1) * w
        hl = None
        if ev.on("big", t) and i == c.t:
            hl = ORANGE
        if ev.on("unit", t) and i == c.u:
            hl = PURPLE
        fill = (255, 244, 230) if hl == ORANGE else (244, 240, 255) if hl == PURPLE else (246, 248, 252)
        S.rrect(d, (x + 6, y, x + w - 6, y + h), 16, fill=faded(fill, a),
                outline=faded(hl or (214, 220, 234), a), width=4 if hl else 2)
        d.text((x + w / 2, y + 28), "%d³" % i, font=ft, fill=faded(hl or NAVY, a), anchor="mm")
        v = str(i ** 3)
        fv_w = d.textlength(v, font=fv)
        xv = x + w / 2 - fv_w / 2
        d.text((xv, y + 70), v[:-1], font=fv, fill=faded(NAVY, a), anchor="lm")
        d.text((xv + d.textlength(v[:-1], font=fv), y + 70), v[-1], font=fv, fill=faded((222, 60, 120), a), anchor="lm")
    # the last-digit rule, as it is said (lesson's first sum)
    if c.table:
        fr = baloo(32, 800)
        parts = [(n, x, col) for n, x, col in (("same", "last digit: 1, 4, 5, 6, 9 stay", NAVY), ("sw28", "2 & 8 swap", PURPLE),
                                                ("sw37", "3 & 7 swap", PURPLE)) if ev.on(n, t)]
        if parts and not ev.on("cover", t):
            txt = "     ".join(x for _, x, _ in parts)
            d.text(((X0 + X1) / 2, y + h + 70), txt, font=fr, fill=faded(NAVY, ev.a(parts[-1][0], t)), anchor="ms")


def croot_work(d, c, t, ev):
    cx = (X0 + X1) / 2
    _table(d, c, t, ev)
    if not ev.on("cover", t) and c.table:
        return
    # the number, last three digits covered
    f = baloo(80, 800)
    y = 530
    head, tail = commas(c.lead) if c.N >= 100000 else str(c.lead), "%03d" % (c.N % 1000)
    head = str(c.lead)
    gap = 36
    wh, wt = d.textlength(head, font=f), d.textlength(tail, font=f)
    x0 = cx - (wh + gap + wt) / 2
    ac = ev.a("cover", t)
    al = ev.a("lead", t)
    d.text((x0, y), head, font=f, fill=faded(BLUE, al) if al > 0 else NAVY, anchor="ls")
    d.text((x0 + wh + gap, y), tail, font=f, fill=NAVY, anchor="ls")
    if ac > 0:
        S.rrect(d, (x0 + wh + gap - 14, y - 74, x0 + wh + gap + wt + 14, y + 14), 18, fill=faded((200, 206, 222), ac))
        d.text((x0 + wh + gap + wt / 2, y - 30), "covered", font=baloo(30, 800), fill=faded((255, 255, 255), ac, (200, 206, 222)), anchor="mm")
    # tens and units
    fs = baloo(46, 800)
    ab = ev.a("big", t)
    if ab > 0:
        d.text((X0 + 40, 640), "%d³ = %d ≤ %s" % (c.t, c.t ** 3, c.lead), font=fs, fill=faded(NAVY, ab), anchor="ls")
    at = ev.a("tens", t)
    if at > 0:
        d.text((X1 - 40, 640), "tens: %d" % c.t, font=fs, fill=faded(ORANGE, at), anchor="rs")
    ae = ev.a("end", t)
    if ae > 0:
        d.text((X0 + 40, 718), "ends in %d" % c.last, font=fs, fill=faded(NAVY, ae), anchor="ls")
    au = ev.a("unit", t)
    if au > 0:
        rule = "same digit" if c.last == c.u else "%d³ ends in %d" % (c.u, c.last)
        d.text((X0 + 40 + d.textlength("ends in %d" % c.last, font=fs) + 30, 718), "(%s)" % rule,
               font=baloo(36, 800), fill=faded(PURPLE, au), anchor="ls")
        d.text((X1 - 40, 718), "units: %d" % c.u, font=fs, fill=faded(PURPLE, au), anchor="rs")
    answer_box(d, str(c.r), ev.a("ans", t), cy=830)


def croot_slide(c, title, head, rules, story=None):
    steps = croot_steps(c)
    tq = "Technique: cube root (cover 3 digits)"

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "³√%s" % commas(c.N), str(c.r) if ev.on("ans", t) else None)
        f = baloo(40, 800)
        comp_chip(d, tq, 1.0, x=1858 - d.textlength(tq, font=f) - 56, y=172)
        side_panel(d, t, ev, head, rules, steps, keep=6)
        croot_work(d, c, t, ev)
    return draw
