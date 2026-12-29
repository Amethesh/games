"""Lesson 37 slides: criss-cross (vertically and crosswise) and the ending-in-1 trick, then the decimal point."""
from kit import style as S
from kit.style import baloo, faded, NAVY, BLUE, GREEN, PURPLE, ORANGE, PINK, GREY
from kit.captions import indian as commas
from lessons.divkit.slides import side_panel, answer_box, comp_chip, X0, X1, LIGHT_YELLOW, LIGHT_PURPLE

CX = (X0 + X1) / 2


def decimal_row(d, p, t, ev, y):
    """'72: 0 + 11.53: 2 + %: 2 = 4 places', built up as it is said."""
    a_txt = p.a if p.how == "criss" or "." not in p.a else str(p.ia)
    parts = [("ca", "%s: %d" % (a_txt, p.da), ORANGE), ("cp", "%s: %d" % (p.p, p.dp), ORANGE),
             ("c2", "%%: 2  =  %d places" % p.dd, PURPLE)]
    f = baloo(42, 800)
    shown = [(n, s, c) for n, s, c in parts if ev.on(n, t)]
    if not shown:
        return
    sep = "   +   "
    txt = sep.join(s for _, s, _ in parts)
    x = CX - d.textlength(txt, font=f) / 2
    for i, (n, s, c) in enumerate(shown):
        a = ev.a(n, t)
        if i:
            d.text((x, y), sep, font=f, fill=faded(NAVY, a), anchor="ls")
            x += d.textlength(sep, font=f)
        d.text((x, y), s, font=f, fill=faded(c, a), anchor="ls")
        x += d.textlength(s, font=f)


def point_marks(d, chars, p, t, ev, y, f, col):
    """chars: [(x, ch)] of the product; at 'ans' put a pink point p.dd places from the right and arc the hops."""
    a = ev.a("ans", t)
    if a <= 0:
        return
    k = len(chars) - p.dd
    if k <= 0:          # point before every digit (not needed for these sums)
        return
    xl, xr = chars[k - 1][0], chars[k][0]
    xm = (xl + xr) / 2
    d.text((xm, y + 6), ".", font=baloo(int(f.size * 1.3), 800), fill=faded(PINK, a), anchor="ms")
    # hop arcs under the digits: one per decimal place, from the right end to the point
    gaps = [xm] + [(chars[i][0] + chars[i + 1][0]) / 2 for i in range(k, len(chars) - 1)]
    gaps.append(chars[-1][0] + (chars[-1][0] - chars[-2][0]) / 2)
    xs = gaps
    for i in range(len(xs) - 1):
        x0, x1 = xs[i], xs[i + 1]
        d.arc((x0, y + 10, x1, y + 46), 0, 180, fill=faded(PINK, a), width=4)


# ---------------------------------------------------------------- criss-cross
def criss_work(d, p, t, ev):
    c = p.work
    A, B = c.A, c.B
    n = len(c.vals)
    if not ev.on("mul", t):
        return
    am = ev.a("mul", t)
    f = baloo(76, 800)
    cw = 96
    ncol = max(len(A), len(B))
    x0 = CX - ncol * cw / 2 + 30
    yA, yB = 345, 440
    xa = [x0 + cw * (i + 0.5) for i in range(len(A))]
    xb = [x0 + cw * (j + 0.5) for j in range(len(B))]
    cur = None
    for s in range(n):
        if ev.on("st%d" % s, t):
            cur = s
    if ev.on("carry", t):
        cur = None
    if cur is not None:
        for i, j in c.pairs[cur]:
            d.line((xa[i], yA + 12, xb[j], yB - 62), fill=PINK, width=6)
            for x, y in ((xa[i], yA), (xb[j], yB)):
                d.rounded_rectangle((x - 40, y - 66, x + 40, y + 14), 16, outline=PINK, width=4)
    for i, v in enumerate(A):
        d.text((xa[i], yA), str(v), font=f, fill=faded(NAVY, am), anchor="ms")
    for j, v in enumerate(B):
        d.text((xb[j], yB), str(v), font=f, fill=faded(NAVY, am), anchor="ms")
    d.text((x0 - 50, yB), "×", font=baloo(62, 800), fill=faded(BLUE, am), anchor="ms")
    d.line((x0 - 80, yB + 26, x0 + ncol * cw, yB + 26), fill=faded(NAVY, am), width=5)
    # step boxes
    bw = min(150, (X1 - X0 - 40) / n)
    bx0 = CX - n * bw / 2
    yb = 540
    fv = baloo(60, 800)
    for s in range(n):
        a = ev.a("st%d" % s, t)
        if a <= 0:
            continue
        x = bx0 + bw * s
        fill = LIGHT_YELLOW if s == cur else (250, 251, 254)
        d.rounded_rectangle((x + 8, yb - 50, x + bw - 8, yb + 30), 18, fill=faded(fill, a), outline=faded((210, 214, 230), a), width=3)
        d.text((x + bw / 2, yb + 10), str(c.vals[s]), font=fv, fill=faded(BLUE, a), anchor="ms")
    # carries and written digits (right to left)
    yw = 680
    fw = baloo(70, 800)
    fc = baloo(36, 800)
    chars = []
    green = ev.on("prod", t)
    for s in range(n - 1, -1, -1):
        a = ev.a("w%d" % s, t)
        if a <= 0:
            continue
        x = bx0 + bw * s + bw / 2
        cin = c.carries[s]
        if cin:
            d.text((x, yb + 72), "+%d" % cin, font=fc, fill=faded(ORANGE, a), anchor="ms")
        w = c.written[s]
        col = GREEN if green else NAVY
        if len(w) == 1:
            d.text((x, yw), w, font=fw, fill=faded(col, a), anchor="ms")
        else:
            d.text((x, yw), w, font=fw, fill=faded(col, a), anchor="ms")
    if ev.on("w0", t):
        fwid = d.textlength("0", font=fw)
        for s in range(n):
            x = bx0 + bw * s + bw / 2
            w = c.written[s]
            if len(w) == 1:
                chars.append((x, w))
            else:
                for k, ch in enumerate(w):
                    chars.append((x + (k - (len(w) - 1) / 2) * fwid, ch))
        point_marks(d, chars, p, t, ev, yw, fw, PINK)
    decimal_row(d, p, t, ev, 770)
    answer_box(d, p.ans, ev.a("ans", t), cy=842, size=54)


def criss_steps(p):
    c = p.work
    A, B = c.A, c.B
    out = []
    for s, pr in enumerate(c.pairs):
        out.append(("st%d" % s, "step %d: " % (s + 1) + " + ".join("%d×%d" % (A[i], B[j]) for i, j in pr)
                    + " = %d" % c.vals[s], BLUE))
    for s in range(len(c.vals) - 1, -1, -1):
        v, cin, w = c.vals[s], c.carries[s], c.written[s]
        tot = v + cin
        head = ("%d + %d = %d" % (v, cin, tot)) if cin else str(v)
        out.append(("w%d" % s, head + ": write %s" % w + (", carry %d" % (tot // 10) if s and tot >= 10 else ""), NAVY))
    out.append(("prod", "%s × %s = %s" % (commas(p.ia), commas(p.ip), commas(p.prod)), GREEN))
    out.append(("c2", "%d + %d + 2 = %d places" % (p.da, p.dp, p.dd), PURPLE))
    out.append(("ans", "%s%% of %s = %s" % (p.p, p.a, p.ans), GREEN))
    return out


# ---------------------------------------------------------------- ending in 1
def end1_work(d, p, t, ev):
    e = p.work
    if not ev.on("mul", t):
        return
    am = ev.a("mul", t)
    f = baloo(74, 800)
    fs = baloo(40, 800)
    # the multiplication, then the padded digits
    d.text((CX, 318), "%s × %s" % (commas(e.N), commas(e.M)), font=baloo(56, 800), fill=faded(NAVY, am), anchor="ms")
    ap = ev.a("pad", t)
    cw = 92
    P = e.P
    x0 = CX - len(P) * cw / 2
    xs = [x0 + cw * (i + 0.5) for i in range(len(P))]
    yP = 420
    cur = None
    for i in range(len(e.steps)):
        if ev.on("e%d" % i, t):
            cur = i
    if ev.on("tops", t):
        cur = None
    if ap > 0:
        if cur is not None:
            a_, nb, v, _ = e.steps[cur]
            ia = cur + e.k
            d.rounded_rectangle((xs[ia] - 40, yP - 68, xs[ia] + 40, yP + 14), 16, fill=LIGHT_YELLOW)
            d.rounded_rectangle((xs[ia - e.k] - 40, yP - 68, xs[ia - 1] + 40, yP + 14), 16, fill=LIGHT_PURPLE,
                                outline=(205, 186, 245), width=3)
        for i, v in enumerate(P):
            pad = i < e.k or i >= len(P) - e.k
            d.text((xs[i], yP), str(v), font=f, fill=faded(ORANGE if pad else NAVY, ap), anchor="ms")
    if cur is not None:
        a_, nb, v, _ = e.steps[cur]
        txt = "%d × %d  +  %s  =  %d" % (e.d, a_, " + ".join(map(str, nb)), v)
        d.text((CX, 497), txt, font=fs, fill=PURPLE, anchor="ms")
    # written digits with tops
    n = len(e.digs)
    cw2 = 100
    x2 = CX - n * cw2 / 2
    xd = [x2 + cw2 * (i + 0.5) for i in range(n)]
    yd = 618
    shown = 0
    tops_on = {}
    for i, (a_, nb, v, last) in enumerate(e.steps):
        if ev.on("e%d" % i, t):
            shown = last + 1
            if i > 0 and v >= 10:
                tops_on[last - 1] = ev.a("e%d" % i, t)
    add_on = ev.on("add", t)
    for i in range(shown):
        col = GREY if add_on else NAVY
        d.text((xd[i], yd), str(e.digs[i]), font=f, fill=col, anchor="ms")
        if i in tops_on and e.car[i]:
            d.text((xd[i] + 30, yd - 74), str(e.car[i]), font=baloo(40, 800), fill=faded(ORANGE, tops_on[i]), anchor="ms")
    if add_on:
        a = ev.a("add", t)
        col = GREEN if ev.on("res", t) else NAVY
        fin = e.final
        x3 = CX - len(fin) * cw2 / 2
        chars = [(x3 + cw2 * (i + 0.5), str(v)) for i, v in enumerate(fin)]
        d.line((xd[0] - 50, yd + 24, xd[-1] + 50, yd + 24), fill=faded(NAVY, a), width=4)
        # final digits replace the row below the line
        for x, ch in chars:
            d.text((x, yd + 90), ch, font=f, fill=faded(col, a), anchor="ms")
        point_marks(d, chars, p, t, ev, yd + 90, f, PINK)
    decimal_row(d, p, t, ev, 790)
    answer_box(d, p.ans, ev.a("ans", t), cy=852, size=54)


def end1_steps(p):
    e = p.work
    out = [("pad", "0 before and after: " + " ".join(map(str, e.P)), ORANGE)]
    for i, (a_, nb, v, _) in enumerate(e.steps):
        out.append(("e%d" % i, "%d×%d + %s = %d" % (e.d, a_, " + ".join(map(str, nb)), v), PURPLE))
    if any(e.car):
        out.append(("add", "add the tops: %s" % commas(e.prod), NAVY))
    out.append(("c2", "%d + %d + 2 = %d places" % (p.da, p.dp, p.dd), PURPLE))
    out.append(("ans", "%s%% of %s = %s" % (p.p, p.a, p.ans), GREEN))
    return out


def pct_slide(p, title, head, rules, story=None):
    steps = criss_steps(p) if p.how == "criss" else end1_steps(p)
    work = criss_work if p.how == "criss" else end1_work

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "%s%% of %s" % (p.p, p.a), p.ans if ev.on("ans", t) else None)
        side_panel(d, t, ev, head, rules, steps, keep=6)
        tq = technique(p)
        comp_chip(d, tq, ev.a("mul", t), x=1858 - d.textlength(tq, font=baloo(40, 800)) - 56, y=172)
        work(d, p, t, ev)
    return draw


def technique(p):
    """The technique's name for the chip: criss-cross, or the trick the numbers allow."""
    if p.how == "criss":
        return "Technique: criss-cross"
    return "Technique: ending in 1 (× %s)" % commas(p.work.M)
