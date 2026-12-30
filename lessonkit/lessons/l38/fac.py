"""Factorise and multiply: a × b = (a × f1) × f2, each step with a trick the students already know.

Fac() gives the spoken steps as tagged pieces (the joined text must sit word for word in the approved
line), and fac_slide() shows each step when it is said.
"""
from kit import style as S
from kit.style import baloo, faded, NAVY, BLUE, GREEN, PURPLE, ORANGE
from kit.captions import indian as commas
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, indian, cap
from lessons.divkit.slides import side_panel, answer_box, comp_chip, X0, X1

F1, F2 = ORANGE, PURPLE
MINUS = "\u2212"

METHOD = {11: "neighbour addition", 25: "× 100, then ÷ 4", 5: "× 10, then halve", 99: "× 100, then − the number",
          12: "× 10, plus × 2", 13: "× 10, plus × 3"}


def eleven(n):
    """Neighbour addition, as in the approved Times-11 wording: [(sentence, chip text, digits after it)]."""
    d = list(map(int, str(n)))
    res = [d[0]]
    out = [("Bring down the %s." % ONES[d[0]], str(d[0]), list(res), None)]
    for x, y in zip(d, d[1:]):
        s = x + y
        if s > 9:
            res.append(s - 10)
            j = len(res) - 2
            res[j] += 1
            assert res[j] <= 9
            out.append(("%s plus %s is %s: write %s, and carry one to the %s, making %s."
                        % (cap(ONES[x]), ONES[y], indian(s), ONES[s - 10], ONES[res[j] - 1], indian(res[j])),
                        "%d+%d" % (x, y), list(res), j))
        else:
            res.append(s)
            out.append(("%s plus %s, %s." % (cap(ONES[x]), ONES[y], ONES[s]), "%d+%d" % (x, y), list(res), None))
    res.append(d[-1])
    out.append(("Bring down the %s." % ONES[d[-1]], str(d[-1]), list(res), None))
    assert int("".join(map(str, res))) == n * 11
    return out


class Fac(Worked):
    def __init__(self, a, b, f1, f2, intl=None):
        super().__init__()
        assert f1 * f2 == b
        self.a, self.b, self.f = a, b, (f1, f2)
        self.mid = a * f1
        self.ans = self.mid * f2
        self.blocks = []
        self.add("split", f"{cap(indian(b))} is {indian(f1)} times {indian(f2)}.")
        self.add("plan", f"So times {indian(f1)} first, then times {indian(f2)}.")
        for k, (n, f) in enumerate(((a, f1), (self.mid, f2)), 1):
            self.blocks.append(self._step(k, n, f))
        self.add("ans", f"So {indian(a)} times {indian(b)} is {indian(self.ans)}!")
        self.intl = intl
        if intl:
            self.add("intl", f"In the international way, that's {intl}.")

    def _step(self, k, n, f):
        p = n * f
        h = "h%d" % k
        blk = {"k": k, "n": n, "f": f, "p": p, "h": h, "rows": [], "chips": None, "res": None}
        tag = lambda j: "k%d_%d" % (k, j)
        if f == 11:
            self.add(h, "Times eleven, with neighbour addition.")
            blk["method"] = METHOD[11]
            ch = eleven(n)
            for j, (txt, chip, digs, carry) in enumerate(ch):
                self.add(tag(j), txt)
            blk["chips"] = [(tag(j), chip, digs, carry) for j, (txt, chip, digs, carry) in enumerate(ch)]
            self.add("r%d" % k, f"That's {indian(p)}.")
        elif f == 25:
            self.add(h, "Times twenty-five: times a hundred, then divide by four.")
            blk["method"] = METHOD[25]
            self.add(tag(0), f"{cap(indian(n))} times a hundred is {indian(n * 100)}.")
            self.add("r%d" % k, f"Divided by four is {indian(p)}.")
            blk["rows"] = [(tag(0), "%s × 100 = %s" % (commas(n), commas(n * 100))),
                           ("r%d" % k, "%s ÷ 4 = %s" % (commas(n * 100), commas(p)))]
        elif f == 5:
            self.add(h, "Times five: times ten, then halve.")
            blk["method"] = METHOD[5]
            self.add(tag(0), f"{cap(indian(n))} times ten is {indian(n * 10)}.")
            self.add("r%d" % k, f"Half of that is {indian(p)}.")
            blk["rows"] = [(tag(0), "%s × 10 = %s" % (commas(n), commas(n * 10))),
                           ("r%d" % k, "%s ÷ 2 = %s" % (commas(n * 10), commas(p)))]
        elif f == 99:
            self.add(h, "Times ninety-nine: times a hundred, then take away the number.")
            blk["method"] = METHOD[99]
            self.add("r%d" % k, f"{cap(indian(n * 100))} minus {indian(n)} is {indian(p)}.")
            blk["rows"] = [(h, "%s × 100 = %s" % (commas(n), commas(n * 100))),
                           ("r%d" % k, "%s %s %s = %s" % (commas(n * 100), MINUS, commas(n), commas(p)))]
        elif f in (12, 13):
            u = f - 10
            self.add(h, f"Times {indian(f)}: times ten, plus times {ONES[u]}.")
            blk["method"] = METHOD[f]
            self.add("r%d" % k, f"{cap(indian(n * 10))} plus {indian(n * u)} is {indian(p)}.")
            blk["rows"] = [(h, "%s × 10 = %s,  %s × %d = %s" % (commas(n), commas(n * 10), commas(n), u, commas(n * u))),
                           ("r%d" % k, "%s + %s = %s" % (commas(n * 10), commas(n * u), commas(p)))]
        else:  # a one-digit factor, from the left
            unit = 100 if n < 1000 else 1000
            big, small = divmod(n, unit)
            self.add(h, f"Times {ONES[f]}, from the left.")
            blk["method"] = "from the left"
            self.add(tag(0), f"{cap(indian(big * unit))} times {ONES[f]} is {indian(big * unit * f)}.")
            self.add(tag(1), f"{cap(indian(small))} times {ONES[f]} is {indian(small * f)}.")
            self.add("r%d" % k, f"Together, {indian(p)}.")
            blk["rows"] = [(tag(0), "%s × %d = %s" % (commas(big * unit), f, commas(big * unit * f))),
                           (tag(1), "%s × %d = %s" % (commas(small), f, commas(small * f))),
                           ("r%d" % k, "%s + %s = %s" % (commas(big * unit * f), commas(small * f), commas(p)))]
        blk["res"] = "r%d" % k
        return blk


def technique(fc):
    return "Technique: factorise (%d × %d)" % fc.f


def fac_steps(fc):
    f1, f2 = fc.f
    out = [("split", "%d = %d × %d" % (fc.b, f1, f2), NAVY),
           ("r1", "%s × %d = %s" % (commas(fc.a), f1, commas(fc.mid)), F1),
           ("r2", "%s × %d = %s" % (commas(fc.mid), f2, commas(fc.ans)), F2)]
    if fc.intl:
        out.append(("intl", "international: {:,}".format(fc.ans), GREEN))
    return out


def _chips(d, blk, t, ev, y, col):
    """×11: neighbour chips, and below them the digits as written (a carry turns the digit before it orange)."""
    chips = blk["chips"]
    fc_ = baloo(38, 800)
    fd = baloo(56, 800)
    w = 132
    x0 = X0 + 40
    shown = [c for c in chips if ev.on(c[0], t)]
    if not shown:
        return
    digs = shown[-1][2]
    carried = {c[3] for c in shown if c[3] is not None}
    for i, (name, txt, _, _) in enumerate(chips):
        a = ev.a(name, t)
        if a <= 0:
            continue
        cx = x0 + w * i + w / 2
        S.rrect(d, (cx - 56, y - 30, cx + 56, y + 30), 16, fill=faded((244, 240, 255), a), outline=faded((205, 186, 245), a), width=3)
        d.text((cx, y), txt, font=fc_, fill=faded(col, a), anchor="mm")
    for i, v in enumerate(digs):
        cx = x0 + w * i + w / 2
        a = ev.a(chips[i][0], t) if i < len(chips) else 1
        c = ORANGE if i in carried else NAVY
        d.text((cx, y + 90), str(v), font=fd, fill=faded(c, a), anchor="ms")


def fac_work(d, fc, t, ev):
    cx = (X0 + X1) / 2
    f1, f2 = fc.f
    # the split of the multiplier
    a = ev.a("split", t)
    if a > 0:
        fs = baloo(56, 800)
        parts = [("%d = " % fc.b, NAVY), (str(f1), F1), (" × ", NAVY), (str(f2), F2)]
        tw = sum(d.textlength(p, font=fs) for p, _ in parts)
        x = cx - tw / 2
        for p, c in parts:
            d.text((x, 318), p, font=fs, fill=faded(c, a), anchor="ls")
            x += d.textlength(p, font=fs)
    fh = baloo(52, 800)
    fm = baloo(32, 700)
    fr = baloo(40, 800)
    for blk, y, col in ((fc.blocks[0], 400, F1), (fc.blocks[1], 606, F2)):
        ah = ev.a(blk["h"], t)
        if ah <= 0:
            continue
        head = "%s × %d" % (commas(blk["n"]), blk["f"])
        ar = ev.a(blk["res"], t)
        d.text((X0 + 30, y), head, font=fh, fill=faded(col, ah), anchor="ls")
        x = X0 + 30 + d.textlength(head, font=fh)
        if ar > 0:
            r = " = %s" % commas(blk["p"])
            d.text((x, y), r, font=fh, fill=faded(NAVY, ar), anchor="ls")
            x += d.textlength(r, font=fh)
        m = blk["method"]
        mw = d.textlength(m, font=fm)
        mx = max(x + 30, X1 - mw - 40)
        S.rrect(d, (mx - 18, y - 46, mx + mw + 18, y - 2), 22, fill=faded((255, 244, 230) if col == F1 else (244, 240, 255), ah))
        d.text((mx, y - 24), m, font=fm, fill=faded(col, ah), anchor="lm")
        if blk["chips"]:
            _chips(d, blk, t, ev, y + 54, col)
        else:
            for j, (name, txt) in enumerate(blk["rows"]):
                a = ev.a(name, t)
                if a > 0:
                    d.text((X0 + 70, y + 54 + 46 * j), txt, font=fr, fill=faded(NAVY, a), anchor="ls")
    answer_box(d, commas(fc.ans), ev.a("ans", t), cy=842)


def fac_slide(fc, title, head, rules, story=None):
    steps = fac_steps(fc)
    tq = technique(fc)

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "%s × %d" % (commas(fc.a), fc.b), commas(fc.ans) if ev.on("ans", t) else None)
        f = baloo(40, 800)
        comp_chip(d, tq, ev.a("split", t), x=1858 - d.textlength(tq, font=f) - 56, y=172)
        side_panel(d, t, ev, head, rules, steps, keep=6)
        fac_work(d, fc, t, ev)
    return draw
