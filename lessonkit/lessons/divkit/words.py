"""Numbers in words, as the approved division scripts say them (Indian system)."""
ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
        "seventeen eighteen nineteen").split()
TENS = {2: "twenty", 3: "thirty", 4: "forty", 5: "fifty", 6: "sixty", 7: "seventy", 8: "eighty", 9: "ninety"}


def w2(n):
    return ONES[n] if n < 20 else TENS[n // 10] + ("" if n % 10 == 0 else "-" + ONES[n % 10])


def w3(n):
    h, r = divmod(n, 100)
    p = []
    if h:
        p.append(ONES[h] + " hundred")
    if r:
        p.append(("and " if h else "") + w2(r))
    return " ".join(p)


def indian(n):
    cr, n = divmod(n, 10 ** 7)
    lk, n = divmod(n, 10 ** 5)
    th, r = divmod(n, 1000)
    p = []
    if cr:
        p.append(w2(cr) + " crore")
    if lk:
        p.append(w2(lk) + " lakh")
    if th:
        p.append(w2(th) + " thousand")
    if r:
        p.append(("and " if r < 100 and p else "") + w3(r))
    return " ".join(p) or "zero"


def N_(n):
    return ("minus " + indian(-n)) if n < 0 else indian(n)


def cap(s):
    return s[0].upper() + s[1:]


def grp(x, k):
    """A group of k digits, with its leading zeros said."""
    s = f"{x:0{k}d}"
    z = len(s) - len(str(x))
    return " ".join(["zero"] * z + [indian(x)]) if x else " ".join(["zero"] * k)


def andlist(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]
