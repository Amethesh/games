"""Lesson 32 slides: complex fractions with the same two denominators on top and at the bottom.

(a/b ± c/d) ÷ (e/b ± g/d): criss-cross each row; the b×d cancels.
  top    = a×d ± b×c
  bottom = e×d ± b×g
"""
import math
from fractions import Fraction
from kit import style as S
from kit.style import baloo, faded, WHITE, NAVY, BLUE, GREEN, PURPLE
from lessons.l31.frac import arrow, bez, frac_w, draw_frac

TOPC = BLUE
BOTC = (214, 50, 120)
DENC = (214, 110, 0)          # denominators, when we point them out
HCFC = PURPLE
LIGHT_PURPLE = (243, 236, 253)
ANS_FILL = (233, 247, 235)
X0, X1 = 90, 1110
MINUS = "−"


def sgn(op):
    return 1 if op == "+" else -1


class CSum:
    def __init__(self, a, b, op1, c, d, e, op2, g):
        self.a, self.b, self.op1, self.c, self.d, self.e, self.op2, self.g = a, b, op1, c, d, e, op2, g
        self.t1, self.t2 = a * d, b * c            # top: a×d ± b×c
        self.b1, self.b2 = e * d, b * g            # bottom: e×d ± b×g
        self.P = self.t1 + sgn(op1) * self.t2
        self.Q = self.b1 + sgn(op2) * self.b2
        fr = Fraction(self.P, self.Q)
        self.r, self.s = fr.numerator, fr.denominator      # sign carried by r
        self.h = math.gcd(self.P, self.Q)
        exact = (Fraction(a, b) + sgn(op1) * Fraction(c, d)) / (Fraction(e, b) + sgn(op2) * Fraction(g, d))
        assert fr == exact, (fr, exact)
        self.neg = fr < 0

    @property
    def text(self):
        return "(%d/%d %s %d/%d) ÷ (%d/%d %s %d/%d)" % (self.a, self.b, self.op1.replace("-", MINUS), self.c, self.d,
                                                       self.e, self.b, self.op2.replace("-", MINUS), self.g, self.d)

    @property
    def ans(self):
        return "%s%d/%d" % (MINUS if self.neg else "", abs(self.r), self.s)

    @property
    def simplifies(self):
        return self.h > 1 or self.Q < 0

    @property
    def mixed(self):
        n = abs(self.r)
        return (MINUS if self.neg else "", n // self.s, n % self.s, self.s) if n > self.s and n % self.s else None

    def opch(self, op):
        return "+" if op == "+" else MINUS


def signed_frac(d, cx, cy, num, den, s, neg, col, a, bg=WHITE):
    """A fraction with an optional minus sign in front; cx is the centre of the whole thing."""
    f = baloo(s, 800)
    w = frac_w(d, num, den, s)
    mw = d.textlength(MINUS, font=f) + 0.08 * s if neg else 0
    left = cx - (w + mw) / 2
    if neg:
        d.text((left, cy), MINUS, font=f, fill=faded(col, a, bg), anchor="lm")
    draw_frac(d, left + mw + w / 2, cy, num, den, s, cn=col, cd=col, cb=col, a_num=a, a_den=a, a_bar=a, bg=bg)
    return w + mw


def expr_w(d, txt, s):
    return d.textlength(txt, font=baloo(s, 800))


def complex_frac(d, cs, cx, cy, s, ev, t, rows_alpha=1.0):
    """The big stacked fraction, with the criss-cross X in each row. Returns its width."""
    fo = baloo(s, 800)
    w1 = frac_w(d, cs.a, cs.b, s)
    w2 = frac_w(d, cs.c, cs.d, s)
    wop = d.textlength(" + ", font=fo) * 2.1
    row_w = w1 + wop + w2
    gap = 1.05 * s                    # half the distance between the two row centres
    a_q = ev.a("q", t) * rows_alpha
    a_den = ev.a("den", t)
    den_col = lambda base: tuple(int(base[k] + (DENC[k] - base[k]) * a_den) for k in range(3))
    for (row, (n1, n2, op), cyr, col, key) in ((0, (cs.a, cs.c, cs.op1), cy - gap, TOPC, "top"),
                                                (1, (cs.e, cs.g, cs.op2), cy + gap, BOTC, "bot")):
        x = cx - row_w / 2
        c1, c2 = x + w1 / 2, x + w1 + wop + w2 / 2
        draw_frac(d, c1, cyr, n1, cs.b, s, cd=den_col(NAVY), a_num=a_q, a_den=a_q, a_bar=a_q)
        draw_frac(d, c2, cyr, n2, cs.d, s, cd=den_col(NAVY), a_num=a_q, a_den=a_q, a_bar=a_q)
        a_x = ev.a(key, t, 0.6)
        if a_x > 0:
            ny, dy = cyr - 0.6 * s, cyr + 0.62 * s
            hw1, hw2 = w1 / 2 - 0.12 * s, w2 / 2 - 0.12 * s
            arrow(d, bez((c1 + hw1, ny), ((c1 + c2) / 2, cyr), (c2 - hw2, dy)), col, w=5, head=15, upto=a_x)
            arrow(d, bez((c1 + hw1, dy), ((c1 + c2) / 2, cyr), (c2 - hw2, ny)), col, w=5, head=15, upto=a_x)
        # the + / − sits on a white badge where the X crosses, so it stays readable
        xo, r = x + w1 + wop / 2, 0.36 * s
        if a_x > 0:
            d.ellipse((xo - r, cyr - r, xo + r, cyr + r), fill=WHITE, outline=faded(col, a_x), width=3)
        d.text((xo, cyr), cs.opch(op), font=fo, fill=faded(NAVY, a_q), anchor="mm")
    # the main bar
    t_bar = max(6, int(s * 0.09))
    bw = row_w + 0.5 * s
    d.rectangle((cx - bw / 2, cy - t_bar / 2, cx + bw / 2, cy + t_bar / 2), fill=faded(NAVY, a_q))
    return bw


def work(d, cs, t, ev, cy=545, x0=X0, x1=X1):
    if ev.a("q", t) <= 0:
        return
    # layout: [complex] = [expr fraction] = [P/Q] (÷h) = [answer]
    for s in range(84, 40, -2):
        sc = int(s * 0.9)
        fo = baloo(s, 800)
        top_txt = "%d %s %d" % (cs.t1, cs.opch(cs.op1), cs.t2)
        bot_txt = "%d %s %d" % (cs.b1, cs.opch(cs.op2), cs.b2)
        wc = frac_w(d, cs.a, cs.b, sc) + frac_w(d, cs.c, cs.d, sc) + d.textlength(" + ", font=baloo(sc, 800)) * 2.1 + 0.5 * sc
        we = max(expr_w(d, top_txt, s), expr_w(d, bot_txt, s)) + 0.34 * s
        weq = d.textlength(" = ", font=fo)
        wr = frac_w(d, abs(cs.P), abs(cs.Q), s) + (d.textlength(MINUS, font=fo) if cs.P * cs.Q < 0 else 0)
        wl = d.textlength("÷%d" % max(cs.h, 2), font=baloo(int(s * 0.42), 800)) + 0.15 * s if cs.simplifies else 0
        wa = (frac_w(d, abs(cs.r), cs.s, s) + (d.textlength(MINUS, font=fo) if cs.neg else 0) + 0.5 * s
              if cs.simplifies else 0.5 * s)
        total = wc + weq + we + weq + wr + wl + (weq + wa if cs.simplifies else wa)
        if total <= x1 - x0:
            break
    x = x0 + (x1 - x0 - total) / 2
    cxc = x + wc / 2
    complex_frac(d, cs, cxc, cy, sc, ev, t)
    x += wc
    # = expression fraction (top fills at "topx", bottom at "botx")
    a_tx, a_bx = ev.a("topx", t), ev.a("botx", t)
    if max(a_tx, a_bx) > 0:
        d.text((x + weq / 2, cy), "=", font=fo, fill=faded(NAVY, max(a_tx, a_bx)), anchor="mm")
        cxe = x + weq + we / 2
        tb = max(4, int(s * 0.065))
        d.rectangle((cxe - we / 2, cy - tb / 2, cxe + we / 2, cy + tb / 2), fill=faded(NAVY, max(a_tx, a_bx)))
        if a_tx > 0:
            d.text((cxe, cy - 0.12 * s), top_txt, font=fo, fill=faded(TOPC, a_tx), anchor="ms")
        if a_bx > 0:
            d.text((cxe, cy + 0.12 * s), bot_txt, font=fo, fill=faded(BOTC, a_bx), anchor="mt")
    x += weq + we
    # = P/Q  (values at "topv" / "botv"); the minus goes in front, as it is read
    a_tv, a_bv = ev.a("topv", t), ev.a("botv", t)
    cxr = x + weq + wr / 2
    boxed = not cs.simplifies
    a_ans = ev.a("ans", t)
    if max(a_tv, a_bv) > 0:
        d.text((x + weq / 2, cy), "=", font=fo, fill=faded(NAVY, max(a_tv, a_bv)), anchor="mm")
        neg = cs.P * cs.Q < 0
        fw = frac_w(d, abs(cs.P), abs(cs.Q), s)
        mw = d.textlength(MINUS, font=fo) if neg else 0
        left = cxr - (fw + mw) / 2
        if boxed and a_ans > 0:
            S.rrect(d, (cxr - wr / 2 - 0.25 * s, cy - 1.32 * s, cxr + wr / 2 + 0.25 * s, cy + 1.32 * s), 26,
                    fill=faded(ANS_FILL, a_ans), outline=faded(GREEN, a_ans), width=5)
        bg = ANS_FILL if (boxed and a_ans >= 1) else WHITE
        cn = GREEN if (boxed and a_ans >= 1) else TOPC
        cd = GREEN if (boxed and a_ans >= 1) else BOTC
        if neg and a_bv > 0:
            d.text((left, cy), MINUS, font=fo, fill=faded(cd, a_bv, bg), anchor="lm")
        draw_frac(d, left + mw + fw / 2, cy, abs(cs.P), abs(cs.Q), s, cn=cn, cd=cd,
                  cb=GREEN if (boxed and a_ans >= 1) else NAVY, a_num=a_tv, a_den=a_bv, a_bar=max(a_tv, a_bv), bg=bg)
    x += weq + wr
    ny, dy = cy - 0.62 * s, cy + 0.62 * s
    if cs.simplifies:
        a_div = ev.a("div", t)
        lab = baloo(int(s * 0.42), 800)
        if a_div > 0 and cs.h > 1:
            d.text((x + 0.08 * s, ny + 0.1 * s), "÷%d" % cs.h, font=lab, fill=faded(HCFC, a_div), anchor="lm")
            d.text((x + 0.08 * s, dy - 0.05 * s), "÷%d" % cs.h, font=lab, fill=faded(HCFC, a_div), anchor="lm")
        x += wl
        if a_ans > 0:
            d.text((x + weq / 2, cy), "=", font=fo, fill=faded(NAVY, a_ans), anchor="mm")
            cxa = x + weq + wa / 2
            S.rrect(d, (cxa - wa / 2, cy - 1.32 * s, cxa + wa / 2, cy + 1.32 * s), 26,
                    fill=faded(ANS_FILL, a_ans), outline=faded(GREEN, a_ans), width=5)
            signed_frac(d, cxa, cy, abs(cs.r), cs.s, s, cs.neg, GREEN, a_ans, bg=ANS_FILL)
        cx_ans = x + weq + wa / 2
    else:
        cx_ans = cxr
    # under the work: the "3 × 7 cancels" note (left) and the mixed number (under the answer)
    a_c = ev.a("cancel", t)
    if a_c > 0:
        f = baloo(38, 800)
        txt = "%d × %d is on top and at the bottom: it cancels" % (cs.b, cs.d)
        tw = d.textlength(txt, font=f)
        py = cy + 2.2 * sc + 70
        S.rrect(d, (x0 + 10, py - 34, x0 + 10 + tw + 60, py + 34), 34,
                fill=faded(LIGHT_PURPLE, a_c), outline=faded((205, 186, 245), a_c), width=3)
        d.text((x0 + 40, py), txt, font=f, fill=faded(HCFC, a_c), anchor="lm")
    a_m = ev.a("mixed", t)
    if a_m > 0 and cs.mixed:
        sign, w_, n_, d_ = cs.mixed
        f = baloo(int(s * 0.85), 800)
        my = cy + 1.32 * s + 0.75 * s
        txt = "= %s%d" % (sign, w_)
        tw = d.textlength(txt, font=f)
        fs = int(s * 0.6)
        fw = frac_w(d, n_, d_, fs)
        left = min(cx_ans - (tw + 12 + fw) / 2, x1 - (tw + 12 + fw))
        d.text((left, my), txt, font=f, fill=faded(GREEN, a_m), anchor="lm")
        draw_frac(d, left + tw + 12 + fw / 2, my, n_, d_, fs, cn=GREEN, cd=GREEN, cb=GREEN,
                  a_num=a_m, a_den=a_m, a_bar=a_m)


RULE_HEAD = "SAME DENOMINATORS? CRISS-CROSS"
RULES = [("top: criss-cross the two fractions", TOPC),
         ("bottom: criss-cross the same way", BOTC),
         ("the denominators cancel · simplify", HCFC)]


def side_panel(d, cs, t, ev, rules_from_start=True):
    S.panel(d)
    S.panel_heading(d, (1190, 297), RULE_HEAD)
    fr = baloo(*S.PANEL_ROW_FONT)
    for i, (txt, col) in enumerate(RULES):
        a = 1.0 if rules_from_start else ev.a("rule%d" % (i + 1), t)
        if a > 0:
            d.text((1194, 345 + 52 * i), txt, font=fr, fill=faded(col, a, S.PANEL_FILL), anchor="lm")
    o1, o2 = cs.opch(cs.op1), cs.opch(cs.op2)
    steps = [("topv", "%d×%d %s %d×%d = %d  (top)" % (cs.a, cs.d, o1, cs.b, cs.c, cs.P), TOPC),
             ("botv", "%d×%d %s %d×%d = %s%d  (bottom)" % (cs.e, cs.d, o2, cs.b, cs.g,
                                                           MINUS if cs.Q < 0 else "", abs(cs.Q)), BOTC)]
    if cs.simplifies:
        neg = cs.P * cs.Q < 0
        steps.append(("ans", "%s%d/%d = %s" % (MINUS if neg else "", abs(cs.P), abs(cs.Q), cs.ans), GREEN))
    else:
        steps.append(("ans", "answer: %s" % cs.ans, GREEN))
    if cs.mixed:
        sign, w_, n_, d_ = cs.mixed
        steps.append(("mixed", "%s = %s%d %d/%d" % (cs.ans, sign, w_, n_, d_), GREEN))
    if ev.on("q", t):
        S.panel_heading(d, (1190, 520), "STEPS", col=(150, 160, 190))
    for i, (name, txt, col) in enumerate(steps):
        a = ev.a(name, t)
        if a > 0:
            d.text((1194, 566 + 54 * i), txt, font=fr, fill=faded(col, a, S.PANEL_FILL), anchor="lm")


def work_slide(cs, title, story=None, rules_from_start=True):
    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, cs.text, cs.ans if ev.on("ans", t) else None)
        side_panel(d, cs, t, ev, rules_from_start)
        work(d, cs, t, ev)
    return draw


def check_slide(cs, title):
    """The long way: add/subtract each row over the common denominator, then divide."""
    from lessons.l31.frac import frac_w as fw
    bd = cs.b * cs.d
    top = Fraction(cs.a, cs.b) + sgn(cs.op1) * Fraction(cs.c, cs.d)
    bot = Fraction(cs.e, cs.b) + sgn(cs.op2) * Fraction(cs.g, cs.d)
    assert top.denominator == bot.denominator

    def draw(img, d, t, ev):
        S.header(img, d, title)
        S.question_pill(d, cs.text, cs.ans)
        a = ev.a("chk", t)
        if a <= 0:
            return
        S.rrect(d, (62, 250, 1858, 885), 30, fill=faded(S.PANEL_FILL, a), outline=faded(S.PANEL_LINE, a), width=3)
        S.panel_heading(d, (100, 300), "CHECK THE LONG WAY", col=faded(BLUE, a, S.PANEL_FILL))
        s = 64
        fo = baloo(s, 800)
        lab = baloo(44, 800)
        bg = S.PANEL_FILL

        def row(y, label, parts, alpha, col):
            if alpha <= 0:
                return
            d.text((140, y), label, font=lab, fill=faded(col, alpha, bg), anchor="lm")
            x = 420
            for p in parts:
                if isinstance(p, str):
                    w = d.textlength(p, font=fo)
                    d.text((x + w / 2, y), p, font=fo, fill=faded(NAVY, alpha, bg), anchor="mm")
                    x += w
                else:
                    n, dd, c = p
                    w = fw(d, n, dd, s)
                    draw_frac(d, x + w / 2, y, n, dd, s, cn=c, cd=c, cb=NAVY, a_num=alpha, a_den=alpha,
                              a_bar=alpha, bg=bg)
                    x += w
            return x

        o1, o2 = cs.opch(cs.op1), cs.opch(cs.op2)
        row(420, "Top:", [(cs.a, cs.b, NAVY), "  %s  " % o1, (cs.c, cs.d, NAVY), "  =  ",
                          (top.numerator, top.denominator, TOPC)], ev.a("row1", t), TOPC)
        row(600, "Bottom:", [(cs.e, cs.b, NAVY), "  %s  " % o2, (cs.g, cs.d, NAVY), "  =  ",
                             (bot.numerator, bot.denominator, BOTC)], ev.a("row2", t), BOTC)
        a3 = ev.a("row3", t)
        if a3 > 0:
            y = 780
            d.text((140, y), "Divide:", font=lab, fill=faded(NAVY, a3, bg), anchor="lm")
            x = 420
            parts = [(top.numerator, top.denominator, TOPC), "  ÷  ", (bot.numerator, bot.denominator, BOTC), "  =  "]
            cents = []
            for p in parts:
                if isinstance(p, str):
                    w = d.textlength(p, font=fo)
                    d.text((x + w / 2, y), p, font=fo, fill=faded(NAVY, a3, bg), anchor="mm")
                else:
                    w = fw(d, p[0], p[1], s)
                    draw_frac(d, x + w / 2, y, p[0], p[1], s, cn=p[2], cd=p[2], a_num=a3, a_den=a3, a_bar=a3, bg=bg)
                    cents.append(x + w / 2)
                x += w
            a_x = ev.a("tens", t)
            if a_x > 0:      # strike the matching denominators
                for c in cents:
                    dw = d.textlength(str(top.denominator), font=fo) / 2 + 8
                    d.line((c - dw, y + 0.95 * s, c + dw, y + 0.3 * s), fill=faded(PURPLE, a_x, bg), width=6)
            a_ok = ev.a("ok", t)
            if a_ok > 0:
                w = fw(d, abs(cs.r), cs.s, s)
                draw_frac(d, x + w / 2, y, abs(cs.r), cs.s, s, cn=GREEN, cd=GREEN, cb=GREEN, a_num=a_ok, a_den=a_ok,
                          a_bar=a_ok, bg=bg)
                x += w + 60
                S.tickmark(d, x, y, 22, col=faded(GREEN, a_ok, bg))
                d.text((x + 40, y), "The same answer!", font=baloo(46, 800), fill=faded(GREEN, a_ok, bg),
                       anchor="lm")
    return draw
