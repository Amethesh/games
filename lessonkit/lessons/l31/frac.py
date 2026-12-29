"""Lesson 31 slides: multiplying and dividing fractions."""
import math
from fractions import Fraction
from kit import style as S
from kit.style import baloo, faded, WHITE, NAVY, BLUE, PINK, PURPLE, GREEN, GREY

TOPC = BLUE
BOTC = (214, 50, 120)
HCFC = PURPLE
LIGHT_PURPLE = (243, 236, 253)
WORK_X0, WORK_X1 = 90, 1110


def bez(p0, p1, p2, n=40):
    return [((1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * p1[0] + u * u * p2[0],
             (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * p1[1] + u * u * p2[1]) for u in [i / n for i in range(n + 1)]]


def arrow(d, pts, col, w=5, head=18, upto=1.0):
    if upto <= 0:
        return
    k = max(2, int(len(pts) * upto))
    pts = pts[:k]
    d.line(pts, fill=col, width=w, joint="curve")
    (x0, y0), (x1, y1) = pts[-2], pts[-1]
    ang = math.atan2(y1 - y0, x1 - x0)
    a1, a2 = ang + 2.6, ang - 2.6
    d.polygon([(x1 + 4 * math.cos(ang), y1 + 4 * math.sin(ang)),
               (x1 + head * math.cos(a1), y1 + head * math.sin(a1)),
               (x1 + head * math.cos(a2), y1 + head * math.sin(a2))], fill=col)


def frac_w(d, num, den, s):
    f = baloo(s, 800)
    return max(d.textlength(str(num), font=f), d.textlength(str(den), font=f)) + 0.34 * s


def draw_frac(d, cx, cy, num, den, s, cn=NAVY, cd=NAVY, cb=NAVY, a_num=1.0, a_den=1.0, a_bar=1.0, bg=WHITE):
    f = baloo(s, 800)
    w = frac_w(d, num, den, s)
    t = max(4, int(s * 0.065))
    if a_bar > 0:
        d.rectangle((cx - w / 2, cy - t / 2, cx + w / 2, cy + t / 2), fill=faded(cb, a_bar, bg))
    if a_num > 0:
        d.text((cx, cy - 0.12 * s), str(num), font=f, fill=faded(cn, a_num, bg), anchor="ms")
    if a_den > 0:
        d.text((cx, cy + 0.12 * s), str(den), font=f, fill=faded(cd, a_den, bg), anchor="mt")
    return w


def simplest(p, q):
    fr = Fraction(p, q)
    return fr.numerator, fr.denominator, math.gcd(p, q)


class Sum:
    def __init__(self, a, b, c, d, op):
        self.a, self.b, self.c, self.d, self.op = a, b, c, d, op
        if op == "×":
            self.P, self.Q = a * c, b * d
        else:
            self.P, self.Q = a * d, b * c
        self.r, self.s, self.h = simplest(self.P, self.Q)
        assert Fraction(self.r, self.s) == (Fraction(a, b) * Fraction(c, d) if op == "×" else Fraction(a, b) / Fraction(c, d))

    @property
    def text(self):
        return "%d/%d %s %d/%d" % (self.a, self.b, self.op, self.c, self.d)

    @property
    def ans(self):
        return "%d/%d" % (self.r, self.s)

    @property
    def mixed(self):
        return (self.r // self.s, self.r % self.s, self.s) if self.r > self.s and self.r % self.s else None


def work_row(d, sm, t, ev, cy=475, x0=WORK_X0, x1=WORK_X1, smax=96):
    """a/b op c/d = P/Q (÷h) = [r/s]   with arrows and timed reveals."""
    a_q = ev.a("q", t)
    if a_q <= 0:
        return
    a_top, a_bot = ev.a("top", t, 0.6), ev.a("bot", t, 0.6)
    a_topv, a_botv = ev.a("topv", t), ev.a("botv", t)
    a_div, a_ans = ev.a("div", t), ev.a("ans", t)
    a_cross = ev.a("cross", t, 0.4)
    # sizes
    for s in range(smax, 50, -2):
        fo = baloo(s, 800)
        lab = baloo(int(s * 0.42), 800)
        w1, w2 = frac_w(d, sm.a, sm.b, s), frac_w(d, sm.c, sm.d, s)
        w3, w4 = frac_w(d, sm.P, sm.Q, s), frac_w(d, sm.r, sm.s, s) + 0.5 * s
        wop = d.textlength(" × ", font=fo) * (2.0 if sm.op == "÷" else 1.0)
        weq = d.textlength(" = ", font=fo)
        wlab = d.textlength("÷%d" % sm.h, font=lab) + 0.15 * s
        total = w1 + wop + w2 + weq + w3 + wlab + weq + w4
        if total <= x1 - x0:
            break
    x = x0 + (x1 - x0 - total) / 2
    cx1 = x + w1 / 2
    xop = x + w1 + wop / 2
    cx2 = x + w1 + wop + w2 / 2
    xeq1 = x + w1 + wop + w2 + weq / 2
    cx3 = x + w1 + wop + w2 + weq + w3 / 2
    xlab = cx3 + w3 / 2 + 0.08 * s
    xeq2 = x + w1 + wop + w2 + weq + w3 + wlab + weq / 2
    cx4 = xeq2 + weq / 2 + w4 / 2
    draw_frac(d, cx1, cy, sm.a, sm.b, s, a_num=a_q, a_den=a_q, a_bar=a_q)
    draw_frac(d, cx2, cy, sm.c, sm.d, s, a_num=a_q, a_den=a_q, a_bar=a_q)
    op_alpha = a_q * (1 - 0.75 * a_cross) if sm.op == "÷" else a_q
    d.text((xop, cy), sm.op, font=fo, fill=faded(NAVY, op_alpha), anchor="mm")
    ny, dy = cy - 0.62 * s, cy + 0.62 * s
    if sm.op == "×":
        if a_top > 0:
            arrow(d, bez((cx1, ny - 0.55 * s), ((cx1 + cx2) / 2, ny - 1.55 * s), (cx2, ny - 0.62 * s)), TOPC, w=6,
                  upto=a_top)
        if a_bot > 0:
            arrow(d, bez((cx1, dy + 0.6 * s), ((cx1 + cx2) / 2, dy + 1.6 * s), (cx2, dy + 0.66 * s)), BOTC, w=6,
                  upto=a_bot)
    else:
        if a_cross > 0:
            lite = 0.25 * a_cross
            hw1 = frac_w(d, sm.a, sm.b, s) / 2 - 0.1 * s
            hw2 = frac_w(d, sm.c, sm.d, s) / 2 - 0.1 * s
            for (p, q, col, on) in (((cx1 + hw1, ny), (cx2 - hw2, dy + 0.05 * s), TOPC, a_top),
                                    ((cx1 + hw1, dy), (cx2 - hw2, ny - 0.05 * s), BOTC, a_bot)):
                arrow(d, bez(p, ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), q), faded(col, max(lite, on)), w=5)
    if a_topv > 0 or a_botv > 0:
        d.text((xeq1, cy), "=", font=fo, fill=faded(NAVY, max(a_topv, a_botv)), anchor="mm")
        draw_frac(d, cx3, cy, sm.P, sm.Q, s, cn=TOPC, cd=BOTC, a_num=a_topv, a_den=a_botv,
                  a_bar=max(a_topv, a_botv))
    if a_div > 0:
        d.text((xlab, ny + 0.1 * s), "÷%d" % sm.h, font=lab, fill=faded(HCFC, a_div), anchor="lm")
        d.text((xlab, dy - 0.05 * s), "÷%d" % sm.h, font=lab, fill=faded(HCFC, a_div), anchor="lm")
    if a_ans > 0:
        d.text((xeq2, cy), "=", font=fo, fill=faded(NAVY, a_ans), anchor="mm")
        bw = w4
        S.rrect(d, (cx4 - bw / 2, cy - 1.32 * s, cx4 + bw / 2, cy + 1.32 * s), 26,
                fill=faded((233, 247, 235), a_ans), outline=faded(GREEN, a_ans), width=5)
        draw_frac(d, cx4, cy, sm.r, sm.s, s, cn=GREEN, cd=GREEN, cb=GREEN, a_num=a_ans, a_den=a_ans, a_bar=a_ans,
                  bg=(233, 247, 235))
    # HCF pill under P/Q
    a_h = ev.a("hcf", t)
    if a_h > 0:
        f = baloo(40, 800)
        txt = "HCF of %d and %d = %d" % (sm.P, sm.Q, sm.h)
        tw = d.textlength(txt, font=f)
        px = min(max(cx3, x0 + tw / 2 + 30), x1 - tw / 2 - 30)
        py = cy + 1.75 * s + 34
        S.rrect(d, (px - tw / 2 - 30, py - 36, px + tw / 2 + 30, py + 36), 36,
                fill=faded(LIGHT_PURPLE, a_h), outline=faded((205, 186, 245), a_h), width=3)
        d.text((px, py), txt, font=f, fill=faded(HCFC, a_h), anchor="mm")
    # mixed number under the answer
    a_m = ev.a("mixed", t)
    if a_m > 0 and sm.mixed:
        w_, n_, d_ = sm.mixed
        f = baloo(int(s * 0.9), 800)
        my = cy + 1.75 * s + 34 + 100
        txt = "= %d" % w_
        tw = d.textlength(txt, font=f)
        fs = int(s * 0.62)
        fw = frac_w(d, n_, d_, fs)
        left = cx4 - (tw + 12 + fw) / 2
        d.text((left, my), txt, font=f, fill=faded(GREEN, a_m), anchor="lm")
        draw_frac(d, left + tw + 12 + fw / 2, my, n_, d_, fs, cn=GREEN, cd=GREEN, cb=GREEN, a_num=a_m, a_den=a_m,
                  a_bar=a_m)


RULES = {
    "×": ("×: TOP × TOP, BOTTOM × BOTTOM",
          [("top × top  →  new top", TOPC), ("bottom × bottom  →  new bottom", BOTC),
           ("then simplify with the HCF", HCFC)]),
    "÷": ("÷: CROSS-MULTIPLY",
          [("top of 1st × bottom of 2nd  →  top", TOPC), ("bottom of 1st × top of 2nd  →  bottom", BOTC),
           ("then simplify with the HCF", HCFC)]),
}


def side_panel(d, sm, t, ev, rules_from_start=True):
    S.panel(d)
    head, rows = RULES[sm.op]
    S.panel_heading(d, (1190, 297), head)
    fr = baloo(*S.PANEL_ROW_FONT)
    for i, (txt, col) in enumerate(rows):
        a = 1.0 if rules_from_start else ev.a("rule%d" % (i + 1), t)
        if a > 0:
            d.text((1194, 345 + 52 * i), txt, font=fr, fill=faded(col, a, S.PANEL_FILL), anchor="lm")
    steps = []
    if sm.op == "×":
        steps.append(("topv", "%d × %d = %d" % (sm.a, sm.c, sm.P), TOPC))
        steps.append(("botv", "%d × %d = %d" % (sm.b, sm.d, sm.Q), BOTC))
    else:
        steps.append(("topv", "%d × %d = %d  (top)" % (sm.a, sm.d, sm.P), TOPC))
        steps.append(("botv", "%d × %d = %d  (bottom)" % (sm.b, sm.c, sm.Q), BOTC))
    steps.append(("hcf", "HCF of %d and %d = %d" % (sm.P, sm.Q, sm.h), HCFC))
    steps.append(("ans", "%d ÷ %d = %d,  %d ÷ %d = %d" % (sm.P, sm.h, sm.r, sm.Q, sm.h, sm.s), GREEN))
    if sm.mixed:
        w_, n_, d_ = sm.mixed
        steps.append(("mixed", "%d/%d = %d %d/%d" % (sm.r, sm.s, w_, n_, d_), GREEN))
    if ev.on("topv", t) or ev.on("q", t):
        S.panel_heading(d, (1190, 520), "STEPS", col=(150, 160, 190))
    for i, (name, txt, col) in enumerate(steps):
        a = ev.a(name, t)
        if a > 0:
            d.text((1194, 566 + 54 * i), txt, font=fr, fill=faded(col, a, S.PANEL_FILL), anchor="lm")


def work_slide(sm, title, story=None, rules_from_start=True):
    def draw(img, d, t, ev):
        S.header(img, d, title)
        a_story = 1.0 - ev.a("q", t, 0.3) if story else 0
        if story and a_story > 0:
            l1, l2 = story
            S.story_card(d, l1, l2) if a_story >= 1 else None
            if a_story < 1:
                # fade the card out by blending towards white
                S.rrect(d, (200, 280, 1719, 665), 40, fill=faded(S.STORY_FILL, a_story),
                        outline=faded(S.STORY_LINE, a_story), width=4)
                d.text((960, 420), l1, font=baloo(43, 800), fill=faded(NAVY, a_story, S.STORY_FILL), anchor="mm")
                d.text((960, 530), l2, font=baloo(56, 800), fill=faded(S.PINK, a_story, S.STORY_FILL), anchor="mm")
            return
        if ev.on("q", t) or not story:
            ans = ev.on("ans", t)
            S.question_pill(d, sm.text, sm.ans if ans else None, alpha_right=1.0)
            side_panel(d, sm, t, ev, rules_from_start)
            work_row(d, sm, t, ev)
    return draw


def recap_slide(title, items, sums):
    def draw(img, d, t, ev):
        S.header(img, d, title)
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown)
    return draw


def check_slide(sm_check, sm_orig, title):
    """sm_check: the answer times the second fraction (3/2 × 4/9)."""
    def draw(img, d, t, ev):
        S.header(img, d, title)
        S.question_pill(d, sm_orig.text, sm_orig.ans)
        a = ev.a("chk", t)
        if a > 0:
            S.rrect(d, (62, 250, 1858, 885), 30, fill=faded(S.PANEL_FILL, a), outline=faded(S.PANEL_LINE, a), width=3)
            S.panel_heading(d, (100, 300), "CHECK: THE ANSWER × %d/%d SHOULD GIVE BACK %d/%d"
                            % (sm_orig.c, sm_orig.d, sm_orig.a, sm_orig.b), col=faded(BLUE, a, S.PANEL_FILL))
        work_row(d, sm_check, t, ev, cy=520, x0=260, x1=1660, smax=96)
        a_ok = ev.a("ok", t)
        if a_ok > 0:
            f = baloo(46, 800)
            S.tickmark(d, 640, 810, 22, col=faded(GREEN, a_ok, S.PANEL_FILL))
            back = "Back to %d/%d." % (sm_orig.a, sm_orig.b)
            d.text((680, 810), back, font=f, fill=faded(NAVY, a_ok, S.PANEL_FILL), anchor="lm")
            bw = d.textlength(back, font=f)
            d.text((680 + bw + 40, 810), "The answer is right!", font=f, fill=faded(GREEN, a_ok, S.PANEL_FILL),
                   anchor="lm")
    return draw
