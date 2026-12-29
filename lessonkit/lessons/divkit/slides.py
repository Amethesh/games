"""Division slides: groups (÷999, the base way) and digits (the digit way for repeated 1s).

Every number on screen comes from steps.py, and every step appears when it is spoken:
the cues are token positions taken from the same tagged text the voice says.
"""
from kit import style as S
from kit.style import baloo, faded, WHITE, NAVY, BLUE, GREEN, PURPLE, ORANGE, PINK
from kit.captions import indian as commas
from lessons.l31.frac import arrow, bez

X0, X1 = 90, 1110
MINUS = "−"
REMC = (214, 50, 120)        # the remainder side of the line
FIXC = ORANGE                # a value changed by taking out or borrowing
STRIKE = (214, 50, 92)
LIGHT_PURPLE = (243, 236, 253)
LIGHT_YELLOW = (255, 246, 214)
ANS_FILL = (233, 247, 235)


def signed(v):
    return (MINUS if v < 0 else "") + str(abs(v))


def qtext(Q, R):
    return "%s R %s" % (commas(Q), commas(R))


def cues_from(marks, line_key, names=None):
    """Scene cues from token marks: every tag starts at its first word."""
    out = []
    for tag, (a, b) in marks.items():
        if names is None or tag in names:
            out.append((tag, line_key, a, "start"))
    return out


def strike(d, cx, cy, w, h, a):
    if a > 0:
        d.line((cx - w / 2 - 6, cy + h * 0.3, cx + w / 2 + 6, cy - h * 0.3), fill=faded(STRIKE, a), width=5)


def comp_chip(d, txt, a, x=X0 + 10, y=292):
    if a <= 0:
        return
    f = baloo(40, 800)
    tw = d.textlength(txt, font=f)
    S.rrect(d, (x, y - 34, x + tw + 56, y + 34), 34, fill=faded(LIGHT_PURPLE, a), outline=faded((205, 186, 245), a),
            width=3)
    d.text((x + 28, y), txt, font=f, fill=faded(PURPLE, a), anchor="lm")


def answer_box(d, txt, a, cx=(X0 + X1) / 2, cy=812, size=58):
    if a <= 0:
        return
    f = baloo(size, 800)
    tw = d.textlength(txt, font=f)
    S.rrect(d, (cx - tw / 2 - 40, cy - 44, cx + tw / 2 + 40, cy + 44), 26, fill=faded(ANS_FILL, a),
            outline=faded(GREEN, a), width=5)
    d.text((cx, cy), txt, font=f, fill=faded(GREEN, a, ANS_FILL), anchor="mm")


# ---------------------------------------------------------------- side panel
def side_panel(d, t, ev, head, rules, steps, keep=6):
    """rules: [(event or None, text, colour)]; steps: [(event, text, colour)] shown as they are said (last `keep`)."""
    S.panel(d)
    S.panel_heading(d, (1190, 297), head)
    fr = baloo(*S.PANEL_ROW_FONT)
    for i, (name, txt, col) in enumerate(rules):
        a = 1.0 if name is None else ev.a(name, t)
        if a > 0:
            d.text((1194, 345 + 52 * i), txt, font=fr, fill=faded(col, a, S.PANEL_FILL), anchor="lm")
    shown = [(n, x, c) for n, x, c in steps if ev.on(n, t)]
    if not shown:
        return
    S.panel_heading(d, (1190, 512), "STEPS", col=(150, 160, 190))
    fs = baloo(34, 700)
    for i, (name, txt, col) in enumerate(shown[-keep:]):
        a = ev.a(name, t)
        while d.textlength(txt, font=fs) > 640 and fs.size > 24:
            fs = baloo(fs.size - 2, 700)
        d.text((1194, 556 + 52 * i), txt, font=fs, fill=faded(col, a, S.PANEL_FILL), anchor="lm")
        fs = baloo(34, 700)


# ---------------------------------------------------------------- groups
def gpad(v, i, k, n):
    """A value in a quotient group after the first keeps the group's width: 18 -> 018.
    The remainder group (the last of n), negatives and carries stay as they are."""
    return "%0*d" % (k, v) if 0 < i < n - 1 and 0 <= v < 10 ** k else signed(v)


class GroupLayout:
    def __init__(self, gd):
        self.gd = gd
        k, g = gd.k, gd.g
        self.ncol = len(g)
        self.num = [str(g[0])] + ["%0*d" % (k, x) for x in g[1:]]
        # value chain per column: [(event, text)]
        chains = [[("g0", str(g[0]))]] + [[] for _ in g[1:]]
        self.prod = {}
        for st in gd.steps:
            i = st["i"]
            self.prod[i] = ("p%d" % i, ("+" + gpad(st["prod"], i, k, len(g))) if st["prod"] >= 0 else MINUS + str(-st["prod"]))
            chains[i].append(("v%d" % i, gpad(st["raw"], i, k, len(g))))
            if st["kind"]:
                chains[i - 1].append(("b%d" % i, gpad(st["prev_new"], i - 1, k, len(g))))
                chains[i].append(("n%d" % i, gpad(st["val"], i, k, len(g))))
        self.chains = chains


def group_work(d, gd, t, ev, rem_ev="rem", y_num=388):
    L = GroupLayout(gd)
    if not ev.on("q", t):
        return
    y_prod, y_rule, y_res = y_num + 78, y_num + 120, y_num + 182
    rows = [y_res, y_res + 74, y_res + 140]
    for s in range(70, 36, -2):
        f = baloo(s, 800)
        fsm = baloo(int(s * 0.78), 800)
        cols = []
        for i in range(L.ncol):
            texts = [L.num[i]] + [x for _, x in L.chains[i]] + ([L.prod[i][1]] if i in L.prod else [])
            cols.append(max(d.textlength(x, font=f) for x in texts) + 0.9 * s)
        if sum(cols) + 40 <= X1 - X0:
            break
    total = sum(cols) + 40
    x = X0 + (X1 - X0 - total) / 2
    cx = []
    for i, w in enumerate(cols):
        if i == L.ncol - 1:
            x += 40                       # room for the line
        cx.append(x + w / 2)
        x += w
    xline = cx[-1] - cols[-1] / 2 - 20
    a_split = ev.a("split", t)
    a_line = ev.a("line", t)
    # the number: whole until it is split, then in groups
    if a_split < 1:
        d.text(((X0 + X1) / 2, y_num), commas(gd.N), font=f, fill=faded(NAVY, 1 - a_split), anchor="ms")
    if a_split > 0:
        for i in range(L.ncol):
            col = REMC if (i == L.ncol - 1 and a_line > 0) else NAVY
            d.text((cx[i], y_num), L.num[i], font=f, fill=faded(col, a_split), anchor="ms")
    if a_line > 0:
        d.line((xline, y_num - 70, xline, rows[2] + 30), fill=faded(REMC, a_line), width=6)
    a_rule = ev.a("g0", t)
    if a_rule > 0:
        d.line((cx[0] - cols[0] / 2, y_rule, cx[-1] + cols[-1] / 2, y_rule), fill=faded(NAVY, a_rule), width=5)
    # products, with an arrow from the value on the left
    for i, (name, txt) in L.prod.items():
        a = ev.a(name, t)
        if a <= 0:
            continue
        d.text((cx[i], y_prod), txt, font=fsm, fill=faded(PURPLE, a), anchor="ms")
        nxt = "v%d" % i
        if not ev.on(nxt, t) or t < ev.at(nxt) + 1.2:
            ax0 = cx[i - 1] + cols[i - 1] * 0.25
            arrow(d, bez((ax0, y_res - 0.75 * s), ((ax0 + cx[i]) / 2, y_rule + 8), (cx[i] - cols[i] * 0.42, y_prod - 0.3 * s)),
                  faded(PURPLE, a), w=4, head=14, upto=min(1.0, a * 1.4))
    # the value chains: each value is struck when the next one arrives
    for i in range(L.ncol):
        ch = L.chains[i]
        for j, (name, txt) in enumerate(ch):
            a = ev.a(name, t)
            if a <= 0:
                continue
            ff = f if j == 0 else fsm
            base = REMC if i == L.ncol - 1 else NAVY
            col = base if j == 0 else FIXC
            last = (j == len(ch) - 1) or not ev.on(ch[j + 1][0], t)
            if last and i < L.ncol - 1 and (ev.on("read", t) or ev.on("ans", t)):
                col = GREEN
            if last and i == L.ncol - 1 and ev.on(rem_ev, t):
                col = GREEN
            y = rows[min(j, 2)]
            d.text((cx[i], y), txt, font=ff, fill=faded(col, a), anchor="ms")
            if j + 1 < len(ch):
                strike(d, cx[i], y - 0.33 * s, d.textlength(txt, font=ff), 0.7 * s, ev.a(ch[j + 1][0], t))
    answer_box(d, qtext(gd.Q, gd.R), ev.a("ans", t))


def group_steps(gd):
    """Panel rows for the group method."""
    c = gd.c
    out = [("comp", "%s − %s = %s" % (commas(gd.B), commas(gd.D), signed(c)), PURPLE)]
    for st in gd.steps:
        i, gi = st["i"], "%0*d" % (gd.k, gd.g[st["i"]])
        if c == 1:
            out.append(("v%d" % i, "%s + %s = %s" % (gi, gpad(st["prev"], i, gd.k, len(gd.g)), gpad(st["raw"], i, gd.k, len(gd.g))), BLUE))
        else:
            out.append(("p%d" % i, "%d × %s = %s" % (st["prev"], signed(c), signed(st["prod"])), PURPLE))
            if st["prod"] >= 0:
                out.append(("v%d" % i, "%s + %s = %s" % (gi, gpad(st["prod"], i, gd.k, len(gd.g)), gpad(st["raw"], i, gd.k, len(gd.g))), BLUE))
            else:
                out.append(("v%d" % i, "%s − %d = %s" % (gi, -st["prod"], gpad(st["raw"], i, gd.k, len(gd.g))), BLUE))
        if st["kind"] == "big":
            out.append(("n%d" % i, "%d − %d = %s, so %s → %s" % (st["raw"], gd.D, gpad(st["val"], i, gd.k, len(gd.g)),
                                                                gpad(st["prev"], i - 1, gd.k, len(gd.g)), gpad(st["prev_new"], i - 1, gd.k, len(gd.g))),
                        FIXC))
        elif st["kind"] == "small":
            out.append(("b%d" % i, "borrow %d: %s → %s" % (st["cnt"], gpad(st["prev"], i - 1, gd.k, len(gd.g)), gpad(st["prev_new"], i - 1, gd.k, len(gd.g))), FIXC))
            if st.get("plain"):
                out.append(("n%d" % i, "%d + %s − %d = %s" % (gd.D, gi, -st["prod"], gpad(st["val"], i, gd.k, len(gd.g))), FIXC))
            else:
                out.append(("n%d" % i, "%s + %d = %s" % (signed(st["raw"]), st["cnt"] * gd.D, gpad(st["val"], i, gd.k, len(gd.g))), FIXC))
    out.append(("ans", "%s ÷ %s = %s" % (commas(gd.N), commas(gd.D), qtext(gd.Q, gd.R)), GREEN))
    return out


def group_slide(gd, title, head, rules, story=None, comp_txt=None):
    steps = group_steps(gd)
    comp_txt = comp_txt or steps[0][1]

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            cards = story if isinstance(story, list) else [(None, story[0], story[1])]
            card = [c for c in cards if c[0] is None or ev.on(c[0], t)][-1]
            S.story_card(d, card[1], card[2])
            return
        S.question_pill(d, "%s ÷ %s" % (commas(gd.N), commas(gd.D)), qtext(gd.Q, gd.R) if ev.on("ans", t) else None)
        side_panel(d, t, ev, head, rules, steps)
        comp_chip(d, comp_txt, ev.a("comp", t))
        group_work(d, gd, t, ev)
    return draw


# ---------------------------------------------------------------- digits
def digit_steps(dd):
    out = []
    for st in dd.steps:
        j = st["j"]
        dj = dd.d[j]
        if j == 0:
            out.append(("d0", "bring down %d" % dj, BLUE))
            continue
        s = st["sum"]
        rem = j >= dd.m
        col = REMC if rem else BLUE
        if st["borrow"]:
            out.append(("b%d" % j, "%d − %d too small: borrow 1" % (dj, s), FIXC))
            out.append(("n%d" % j, "%d + 11 − %d = %d" % (dj, s, st["val"]), FIXC))
        elif s == 0 and rem:
            out.append(("d%d" % j, "%d comes down" % dj, col))
        else:
            out.append(("d%d" % j, "%d − %d = %s" % (dj, s, signed(st["val"])), col))
    if dd.ob_at is not None:
        out.append(("ob2", "%s → %s" % (", ".join(signed(x) for x in dd.rd_raw), ", ".join(str(x) for x in dd.rd)),
                    FIXC))
    out.append(("ans", "%s ÷ %s = %s" % (commas(dd.N), commas(dd.D), qtext(dd.Q, dd.R)), GREEN))
    return out


def digit_work(d, dd, t, ev, y_num=400):
    if not ev.on("q", t):
        return
    L = len(dd.d)
    y_rule, y_res, y_fix = y_num + 62, y_num + 160, y_num + 248
    cw = min(118, (X1 - X0 - 60) / L)
    s = int(min(80, cw * 0.78))
    f = baloo(s, 800)
    fsm = baloo(int(s * 0.72), 800)
    total = cw * L + 40
    x = X0 + (X1 - X0 - total) / 2
    cx = []
    for j in range(L):
        if j == dd.m:
            x += 40
        cx.append(x + cw / 2)
        x += cw
    xline = cx[dd.m] - cw / 2 - 20
    a_line = ev.a("line", t)
    # which step is being said now (for the highlights)
    cur = None
    for st in dd.steps:
        if ev.on("d%d" % st["j"], t):
            cur = st
    done_all = ev.on("rem", t)
    if cur is not None and not done_all and cur["j"] > 0:
        j = cur["j"]
        d.rounded_rectangle((cx[j] - cw / 2 + 6, y_num - s * 0.95, cx[j] + cw / 2 - 6, y_num + s * 0.22), 18,
                            fill=LIGHT_YELLOW)
        if cur["src"]:
            a0, a1 = cur["src"][0], cur["src"][-1]
            d.rounded_rectangle((cx[a0] - cw / 2 + 6, y_res - s * 0.95, cx[a1] + cw / 2 - 6, y_res + s * 0.22), 18,
                                fill=LIGHT_PURPLE, outline=(205, 186, 245), width=3)
    for j in range(L):
        col = REMC if (j >= dd.m and a_line > 0) else NAVY
        d.text((cx[j], y_num), str(dd.d[j]), font=f, fill=col, anchor="ms")
    if a_line > 0:
        d.line((xline, y_num - s - 20, xline, y_fix + 30), fill=faded(REMC, a_line), width=6)
    a_rule = ev.a("d0", t)
    if a_rule > 0:
        d.line((cx[0] - cw / 2, y_rule, cx[-1] + cw / 2, y_rule), fill=faded(NAVY, a_rule), width=5)
    # results
    fixes = {}          # column -> (event, new value)
    for st in dd.steps:
        if st["borrow"]:
            fixes[st["j"] - 1] = ("b%d" % st["j"], st["prev_new"])
    if dd.ob_at is not None:
        i = dd.ob_at
        fixes[dd.m + i - 1] = ("ob2", dd.rd[i - 1])
        fixes[dd.m + i] = ("ob2", dd.rd[i])
    ans_on = ev.on("ans", t)
    for st in dd.steps:
        j = st["j"]
        name = ("n%d" % j) if st["borrow"] else ("d%d" % j)
        a = ev.a(name, t)
        if a <= 0:
            continue
        rem = j >= dd.m
        if st["borrow"]:          # the "+11" on the digit
            d.text((cx[j], y_num - s - 8), "+11", font=baloo(int(s * 0.5), 800), fill=faded(FIXC, a), anchor="ms")
        txt = signed(st["val"])
        col = REMC if rem else NAVY
        fx = fixes.get(j)
        fixed = fx is not None and ev.on(fx[0], t)
        if not fixed and ((not rem and ans_on) or (rem and done_all)):
            col = GREEN
        d.text((cx[j], y_res), txt, font=f, fill=faded(col, a), anchor="ms")
        if fx is not None:
            af = ev.a(fx[0], t)
            if af > 0:
                strike(d, cx[j], y_res - 0.33 * s, d.textlength(txt, font=f), 0.7 * s, af)
                c2 = GREEN if ((not rem and ans_on) or (rem and done_all)) else FIXC
                d.text((cx[j], y_fix), str(fx[1]), font=fsm, fill=faded(c2, af), anchor="ms")
    answer_box(d, qtext(dd.Q, dd.R), ev.a("ans", t))


def digit_slide(dd, title, head, rules, story=None):
    steps = digit_steps(dd)

    def draw(img, d, t, ev):
        S.header(img, d, title)
        if story and not ev.on("q", t):
            S.story_card(d, *story)
            return
        S.question_pill(d, "%s ÷ %s" % (commas(dd.N), commas(dd.D)), qtext(dd.Q, dd.R) if ev.on("ans", t) else None)
        side_panel(d, t, ev, head, rules, steps)
        digit_work(d, dd, t, ev)
    return draw


# ---------------------------------------------------------------- check
def check_slide(title, pill_left, pill_right, rows, head="CHECK: MULTIPLY BACK", ok_text="The answer is right!"):
    """rows: [(event, label, text, colour)]; the last row gets the tick at event 'ok'."""
    def draw(img, d, t, ev):
        S.header(img, d, title)
        S.question_pill(d, pill_left, pill_right)
        a = ev.a("chk", t)
        if a <= 0:
            return
        S.rrect(d, (62, 250, 1858, 885), 30, fill=faded(S.PANEL_FILL, a), outline=faded(S.PANEL_LINE, a), width=3)
        S.panel_heading(d, (100, 300), head, col=faded(BLUE, a, S.PANEL_FILL))
        bg = S.PANEL_FILL
        fl, fo = baloo(44, 800), baloo(60, 800)
        n = len(rows)
        gap = min(96, 450 / max(1, n - 1)) if n > 1 else 0
        y0 = 400 if n <= 5 else 375
        for i, (name, label, txt, col) in enumerate(rows):
            ar = ev.a(name, t)
            if ar <= 0:
                continue
            y = y0 + gap * i
            d.text((140, y), label, font=fl, fill=faded(col, ar, bg), anchor="lm")
            d.text((560, y), txt, font=fo, fill=faded(NAVY if i < n - 1 else GREEN, ar, bg), anchor="lm")
            if i == n - 1:
                ao = ev.a("ok", t)
                if ao > 0:
                    x = 560 + d.textlength(txt, font=fo) + 50
                    S.tickmark(d, x, y, 22, col=faded(GREEN, ao, bg))
                    d.text((x + 40, y), ok_text, font=baloo(46, 800), fill=faded(GREEN, ao, bg),
                           anchor="lm")
    return draw
