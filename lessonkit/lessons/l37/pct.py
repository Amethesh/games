"""Percent of a decimal: multiply as whole numbers, count the decimal places, add two for the percent.

Criss() is criss-cross (vertically and crosswise) from the left, then carry from the right.
EndOne() is the ending-in-1 trick from Lesson 28 (a zero before and after, digit times d plus the
neighbour, then add the tops from the left). Pct() wraps a whole sum. Each gives its spoken steps as
tagged pieces (the joined text must sit word for word in the approved line).
"""
from fractions import Fraction as Fr
from lessons.divkit.steps import Worked
from lessons.divkit.words import ONES, w2, indian, cap

STEP = "one two three four five six seven".split()


def dec_words(s):
    """'11.53' -> 'eleven point five three', '91.0' -> 'ninety-one point zero'."""
    if "." not in s:
        return indian(int(s))
    a, b = s.split(".")
    return indian(int(a)) + " point " + " ".join(ONES[int(c)] for c in b)


def places(s):
    return len(s.split(".")[1]) if "." in s else 0


class Criss(Worked):
    def __init__(self, a, b):
        super().__init__()
        A, B = list(map(int, str(a))), list(map(int, str(b)))
        m, n = len(A), len(B)
        self.A, self.B = A, B
        self.pairs, self.vals = [], []
        for s in range(m + n - 1):
            pr = [(i, s - i) for i in range(m) if 0 <= s - i < n]
            self.pairs.append(pr)
            self.vals.append(sum(A[i] * B[j] for i, j in pr))
        self.add(None, "Find each place from the left.")
        for s, pr in enumerate(self.pairs):
            v = self.vals[s]
            if len(pr) == 1:
                i, j = pr[0]
                self.add("st%d" % s, f"Step {STEP[s]}: {ONES[A[i]]} times {ONES[B[j]]} is {w2(v)}.")
            else:
                self.add("st%d" % s, f"Step {STEP[s]}: " + ", plus ".join(f"{ONES[A[i]]} times {ONES[B[j]]}" for i, j in pr)
                         + ": " + " plus ".join(w2(A[i] * B[j]) for i, j in pr) + f" is {w2(v)}.")
        self.add("carry", "Now carry the tens to the left, starting from the right.")
        carry, digs, self.carries, self.written = 0, [], {}, {}
        for s in range(len(self.vals) - 1, -1, -1):
            v = self.vals[s]
            t = v + carry
            head = f"{cap(w2(v))} plus {ONES[carry]} is {w2(t)}" if carry else cap(w2(t))
            self.carries[s] = carry
            if s == 0:
                self.add("w%d" % s, f"{head}: write {w2(t)}.")
                digs.insert(0, str(t)); self.written[s] = str(t)
            elif t >= 10:
                self.add("w%d" % s, f"{head}: write {ONES[t % 10]}, carry {ONES[t // 10]}.")
                digs.insert(0, str(t % 10)); self.written[s] = str(t % 10); carry = t // 10
            else:
                self.add("w%d" % s, f"{head}: write {ONES[t]}.")
                digs.insert(0, str(t)); self.written[s] = str(t); carry = 0
        self.prod = int("".join(digs))
        assert self.prod == a * b


class EndOne(Worked):
    """N times a number ending in 1 (d then k ones): Lesson 28's wording."""

    def __init__(self, N, M):
        super().__init__()
        s = str(M)
        k = len(s) - len(s.rstrip("1"))
        d = int(s[:-k]) if s[:-k] else 1
        assert k >= 1 and d < 10
        P = [0] * k + list(map(int, str(N))) + [0] * k
        self.N, self.M, self.d, self.k, self.P = N, M, d, k, P
        steps = [(P[i], P[i - k:i]) for i in range(k, len(P))]
        self.steps = []
        digs, car = [], []
        zs = "one zero" if k == 1 else f"{ONES[k]} zeros"
        self.add("pad", f"Put {zs} before and after: {', '.join(ONES[x] for x in P)}.")
        D = cap(ONES[d])
        for n_, (a, nb) in enumerate(steps):
            v = d * a + sum(nb)
            nbw = ("the neighbour " if n_ == 0 and k == 1 else "") + andlist_ones(nb)
            txt = f"{D} times {ONES[a]} is {w2(d * a)}, plus {nbw}: {w2(v)}."
            if n_ == 0:
                if v < 10:
                    txt += f" Write {w2(v)}."; digs.append(v); car.append(0)
                else:
                    txt += f" Write {ONES[v // 10]}, {ONES[v % 10]}."; digs += [v // 10, v % 10]; car += [0, 0]
            elif v >= 10:
                txt += f" Write {ONES[v % 10]}, and {ONES[v // 10]} on top of the {ONES[digs[-1]]}."
                car[-1] = v // 10; digs.append(v % 10); car.append(0)
            else:
                txt += f" Write {ONES[v]}."; digs.append(v); car.append(0)
            self.steps.append((a, nb, v, len(digs) - 1))
            self.add("e%d" % n_, txt)
        self.digs, self.car = digs, car
        tops = [x + c for x, c in zip(digs, car)]
        self.tops = tops
        if any(car):
            self.add("tops", "Now add the tops, from the left.")
            cur, parts = [], []
            for x, c, t in zip(digs, car, tops):
                parts.append(f"{ONES[x]} plus {ONES[c]} is {w2(t)}" if c else ONES[x])
                cur.append(t)
                if t >= 10:
                    cur[-1] = t - 10
                    j = len(cur) - 2
                    seg = f": write {ONES[t - 10]}, and one more on the {ONES[cur[j]]}, which becomes {w2(cur[j] + 1)}"
                    cur[j] += 1
                    while cur[j] >= 10:
                        cur[j] -= 10
                        seg += f": so {ONES[cur[j]]}, and one more on the {ONES[cur[j - 1]]}, which becomes {w2(cur[j - 1] + 1)}"
                        cur[j - 1] += 1; j -= 1
                    parts[-1] += seg
            self.final = cur
            self.add("add", ". ".join(p[0].upper() + p[1:] for p in parts) + ".")
        else:
            self.final = tops
        self.prod = N * M
        assert int("".join(map(str, self.final))) == self.prod
        self.add("res", cap(indian(self.prod)) + "!")


def andlist_ones(xs):
    xs = [ONES[x] for x in xs]
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]


class Pct(Worked):
    """p% of a: how = 'criss' or 'end1' (p is the multiplier that ends in 1)."""

    def __init__(self, p, a, how="criss", whole_a=None):
        super().__init__()
        self.p, self.a, self.how = p, a, how
        ia = int(a.replace(".", "")) if whole_a is None else whole_a
        ip = int(p.replace(".", ""))
        da = places(a) if whole_a is None else 0
        dp = places(p)
        self.ia, self.ip, self.da, self.dp = ia, ip, da, dp
        self.dd = da + dp + 2
        if how == "criss":
            self.work = Criss(ia, ip)
            self.add("mul", f"Multiply {indian(ia)} by {indian(ip)}, with criss-cross.")
            self.pieces += self.work.pieces
            self.add("prod", f"So {indian(ia)} times {indian(ip)} is {indian(self.work.prod)}.")
        else:
            self.work = EndOne(ip, ia)
            self.add("mul", f"Multiply {indian(ip)} by {indian(ia)}. {cap(indian(ia))} ends in one, so use the ending-in-one trick.")
            self.pieces += self.work.pieces
        self.prod = self.work.prod
        v = Fr(self.prod, 10 ** self.dd)
        assert v == Fr(a) * Fr(p) / 100
        txt = f"{self.prod / 10 ** self.dd:.{self.dd}f}"
        if "." in txt:
            txt = txt.rstrip("0").rstrip(".")
        self.ans = txt
        aw = dec_words(a) if whole_a is None else indian(whole_a)
        self.add("count", "Now count the decimal places:")
        self.add("ca", f"{aw} has {ONES[da]},")
        self.add("cp", f"{dec_words(p)} has {ONES[dp]},")
        self.add("c2", f"and percent adds two more. That's {ONES[self.dd]}.")
        self.add("ans", f"Put the point {ONES[self.dd]} places from the right: {dec_words(txt)}.")
