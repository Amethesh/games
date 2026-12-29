import re
"""Worked steps for the division lessons, with the exact approved wording.

Each worker returns the spoken text as tagged pieces, so a slide can show each step
when Tenex says it, plus the numbers the slide needs. The joined text must appear,
word for word, inside the approved voice line (lesson.py checks this).

GroupDiv: near-base division in groups (÷999 and the "base way" for ÷111, ÷1111).
DigitDiv: the digit way for repeated 1s (like ÷11, take away the digits before).
"""
from .words import ONES, w2, indian, N_, cap, grp, andlist

BASEW = {10: "ten", 100: "a hundred", 1000: "a thousand", 10000: "ten thousand", 100000: "a lakh"}
KW = {2: "pairs", 3: "groups of three", 4: "groups of four", 5: "groups of five"}


class Worked:
    """Tagged pieces of speech: [(tag or None, text)]."""

    def __init__(self):
        self.pieces = []

    def add(self, tag, text):
        self.pieces.append((tag, text.strip()))

    @property
    def text(self):
        return " ".join(t for _, t in self.pieces)

    def token_marks(self, offset=0):
        """{tag: (first token index, last token index)} with token indices counted from `offset`."""
        out, i = {}, offset
        for tag, t in self.pieces:
            n = len(t.split())
            if tag:
                out[tag] = (i, i + n - 1)
            i += n
        return out


class GroupDiv(Worked):
    def __init__(self, N, D, k=None, cover=False):
        super().__init__()
        if k is None:
            k = len(str(D)) if str(D)[0] == "9" else len(str(D)) - 1
        B = 10 ** k
        c = B - D
        s = str(N)
        g = []
        while s:
            g.insert(0, int(s[-k:]))
            s = s[:-k]
        self.N, self.D, self.k, self.B, self.c, self.g = N, D, k, B, c, g
        self.add("comp", f"The complement: {BASEW[B]} minus {indian(D)} is {N_(c)}.")
        self.add("split", f"Split it into {KW.get(k, 'groups')} from the right: "
                          f"{', then '.join(grp(x, k) if i else indian(x) for i, x in reversed(list(enumerate(g))))}.")
        self.add("line", f"The last group, {grp(g[-1], k)}, goes after the line, for the remainder.")
        self.add("g0", f"Bring down {indian(g[0])}.")
        q = [g[0]]
        self.steps = []
        for i in range(1, len(g)):
            gi = grp(g[i], k)
            p = q[-1] * c
            last = i == len(g) - 1
            st = dict(i=i, prev=q[-1], prod=p, raw=g[i] + p, kind=None, cnt=0)
            if c == 1:
                self.add("p%d" % i, "Add it to the next group.")
                self.add("v%d" % i, f"{cap(gi)} plus {indian(q[-1])} is {indian(g[i] + p)}.")
            elif c > 0:
                self.add("p%d" % i, f"{cap(indian(q[-1]))} times {indian(c)} is {indian(p)}.")
                self.add("v%d" % i, f"{cap(gi)} plus {indian(p)} is {indian(g[i] + p)}.")
            else:
                self.add("p%d" % i, f"{cap(indian(q[-1]))} times minus {indian(-c)} is minus {indian(-p)}.")
            v = g[i] + p
            if v >= D:
                self.add("f%d" % i, f"{cap(indian(v))} is bigger than {indian(D)}. One {indian(D)} fits.")
                self.add("b%d" % i, f"Add one to the {indian(q[-1])}, making {indian(q[-1] + 1)}.")
                self.add("n%d" % i, f"{cap(indian(v))} minus {indian(D)} leaves {indian(v - D)}.")
                v -= D
                q[-1] += 1
                st.update(kind="big", cnt=1)
                assert v < D
            elif v < 0 and not cover:
                # plain borrowing: borrow one from the left, add the divisor to this group
                assert v + D >= 0, "plain borrowing needs a single borrow"
                self.add("v%d" % i, f"{cap(gi)} minus {indian(-p)}?")
                self.add("f%d" % i, "Too small!")
                self.add("b%d" % i, f"So borrow one from the {indian(q[-1])}: it becomes {indian(q[-1] - 1)}.")
                self.add("n%d" % i, f"Add {indian(D)} to the {gi}: {indian(D)} plus {gi} is {indian(D + g[i])}, "
                                    f"minus {indian(-p)} is {indian(v + D)}.")
                q[-1] -= 1
                v += D
                st.update(kind="small", cnt=1, front=0, plain=True)
            elif v < 0:
                S = -v
                front = S // B
                cnt = front if front * D >= S else front + 1
                self.add("v%d" % i, f"{cap(gi)} minus {indian(-p)} is minus {indian(S)}.")
                t = (f"Too small! How many {indian(D)}s do we borrow? Cover the last {ONES[k]} digits of "
                     f"{indian(S)}: ")
                if cnt == front:
                    t += (f"{indian(front)}. {cap(indian(front))} times {indian(D)} is {indian(front * D)}. "
                          f"That covers {indian(S)}.")
                elif front == 0:
                    t += "nothing is left, so borrow just one."
                else:
                    t += (f"{indian(front)}. {cap(indian(front))} times {indian(D)} is {indian(front * D)}. "
                          f"Not enough, so one more: {indian(cnt)}.")
                self.add("f%d" % i, t)
                self.add("b%d" % i, f"Borrow {indian(cnt)} from the {indian(q[-1])}: it becomes {indian(q[-1] - cnt)}.")
                self.add("n%d" % i, f"Minus {indian(S)} plus {indian(cnt * D)} is {indian(cnt * D - S)}.")
                q[-1] -= cnt
                v += cnt * D
                st.update(kind="small", cnt=cnt, front=front)
                assert 0 <= v < D
            elif c < 0:
                self.add("v%d" % i, f"{cap(gi)} minus {indian(-p)} is {indian(v)}.")
            st.update(prev_new=q[-1], val=v)
            self.steps.append(st)
            if last:
                self.add("rem", "That's the remainder.")
            elif v >= B // 10 or k == 1:
                self.add("d%d" % i, f"Drop down {indian(v)}.")
            else:
                self.add("d%d" % i, f"Write it as {grp(v, k)}.")
            q.append(v)
        R = q.pop()
        Q = sum(x * B ** (len(q) - 1 - i) for i, x in enumerate(q))
        assert Q * D + R == N and 0 <= R < D and min(q) >= 0, (N, D)
        self.q, self.Q, self.R = q, Q, R
        if len(q) > 1:
            self.add("read", f"Read the quotient: {', '.join([indian(q[0])] + [grp(x, k) for x in q[1:]])}. "
                             f"That's {indian(Q)}.")
        self.add("ans", f"{cap(indian(N))} divided by {indian(D)} is {indian(Q)}, remainder {indian(R)}!")


def _gpad(v, i, k, n):
    return "%0*d" % (k, v) if 0 < i < n - 1 and 0 <= v < 10 ** k else None


def caption_subs(gd):
    """Caption fixes for the group method: values in later groups keep the group's width (18 -> 018)."""
    from kit.captions import convert
    out = []
    pieces = {t: x for t, x in gd.pieces if t}
    for st in gd.steps:
        i, k = st["i"], gd.k
        want = {}
        for v, col in ((st["raw"], i), (st["prod"], i), (st.get("val", -1), i)):
            if isinstance(v, int) and _gpad(v, col, k, len(gd.g)):
                want[str(v)] = _gpad(v, col, k, len(gd.g))
        if st["kind"]:
            for v in (st["prev"], st["prev_new"]):
                if _gpad(v, i - 1, k, len(gd.g)):
                    want[str(v)] = _gpad(v, i - 1, k, len(gd.g))
        if gd.c == 1 and _gpad(st["prev"], i, k, len(gd.g)):
            want.setdefault(str(st["prev"]), _gpad(st["prev"], i, k, len(gd.g)))
        for tag in ("v%d" % i, "n%d" % i, "b%d" % i):
            if tag not in pieces:
                continue
            orig = convert(pieces[tag])
            new = re.sub(r"(?<![\d,.−-])\d+(?![\d,])", lambda m: want.get(m.group(0), m.group(0)), orig)
            if new != orig:
                out.append((orig, new))
    return out


class DigitDiv(Worked):
    def __init__(self, N, n, first=False):
        super().__init__()
        D = int("1" * n)
        d = list(map(int, str(N)))
        m = len(d) - (n - 1)
        self.N, self.n, self.D, self.d, self.m = N, n, D, d, m
        many = {2: "the digit before", 3: "the two digits before", 4: "the three digits before",
                5: "the four digits before"}[n]
        if first:
            self.add("rule", f"For eleven, we took away the digit before. For {indian(D)}, take away {many}.")
        self.add("line", f"The last {ONES[n - 1]} digits go after the line." if n > 2 else
                 "The last digit goes after the line.")
        self.add("d0", f"Bring down {ONES[d[0]]}.")
        q = [d[0]]
        rd = []
        self.steps = [dict(j=0, src=[], val=d[0], borrow=False)]
        for j in range(1, len(d)):
            src_idx = list(range(max(0, j - (n - 1)), min(j, m)))
            src = [q[x] for x in src_idx]
            s = sum(src)
            v = d[j] - s
            if j == m:
                self.add("after", "Now after the line, keep taking away.")
            if len(src) == 1:
                head = f"{cap(ONES[d[j]])} minus {ONES[src[0]]}"
            else:
                head = f"{cap(ONES[d[j]])} minus {andlist(ONES[x] for x in src)}: {ONES[d[j]]} minus {w2(s)}"
            st = dict(j=j, src=src_idx, borrow=False)
            if j < m:
                if v >= 0:
                    self.add("d%d" % j, f"{head} is {ONES[v]}.")
                else:
                    assert q[-1] > 0
                    self.add("d%d" % j, f"{head}? Too small!")
                    self.add("b%d" % j, f"Borrow one from the {ONES[q[-1]]}: it becomes {ONES[q[-1] - 1]}.")
                    self.add("n%d" % j, f"Add eleven: {ONES[d[j]]} plus eleven is {w2(d[j] + 11)}, "
                                        f"minus {w2(s)} is {ONES[v + 11]}.")
                    st.update(borrow=True, prev_new=q[-1] - 1, sum=s)
                    q[-1] -= 1
                    v += 11
                assert 0 <= v <= 9
                q.append(v)
            else:
                self.add("d%d" % j, f"{head} is {N_(v)}." if s else f"{cap(ONES[d[j]])} comes down.")
                rd.append(v)
            st.update(val=v, sum=s)
            self.steps.append(st)
        R = sum(v * 10 ** (len(rd) - 1 - i) for i, v in enumerate(rd))
        Q = int("".join(map(str, q)))
        self.rd_raw = rd[:]
        self.rd = rd[:]
        if min(rd) < 0:
            i = rd.index(min(rd))
            assert i > 0 and rd[i - 1] > 0 and rd.count(min(rd)) == 1
            rd2 = rd[:]
            rd2[i - 1] -= 1
            rd2[i] += 10
            self.add("ob", f"After the line it's ordinary borrowing: {andlist(N_(x) for x in rd)}.")
            self.add("ob2", f"Borrow one from the {ONES[rd[i - 1]]}: it becomes {ONES[rd2[i - 1]]}, and minus "
                            f"{ONES[-rd[i]]} plus ten is {ONES[rd2[i]]}.")
            self.add("rem", f"The remainder is {indian(R)}.")
            self.rd = rd2
            self.ob_at = i
        else:
            self.ob_at = None
            self.add("rem", f"The remainder is {indian(R)}.")
        assert 0 <= R < D and Q * D + R == N
        self.q, self.Q, self.R = q, Q, R
        self.add("ans", f"So {indian(N)} divided by {indian(D)} is {indian(Q)}, remainder {indian(R)}!")
