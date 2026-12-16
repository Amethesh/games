#!/usr/bin/env python3
"""
Builds the FastMaths question bank for 10X SMART MATHS (the Vedic Maths question bank).

    python3 tools/build_fast_maths_vedic.py [data/vedic-maths-questions.xlsx]

Reads one sheet per level (Accelerator, Strategist, Master, Grand Master — or Level 1 … Level 4; the old
names Basics, Advanced and Grandmaster still work) with columns
Question | Lesson | Technique | Complexity | Correct Answer.
Writes:
  js/data/fast-maths-vedic-bank.js   questions, answers and look-alike wrong answers used by the game
  data/vedic-maths-answers.xlsx      what the child will see (question, answer, wrong choices) + any problems

The teachers' answers are used, but every answer is also re-calculated; a disagreement is reported
(and the build stops) so a typing slip never reaches a child.

Answer display:
  fractions        simplest form; mixed and improper together when they differ:  1 2/3 = 5/3
  Imp. √N          working form and simplified form together:                   56 36/112 = 56 9/28
  decimals         exactly as written by the teacher (decimal places are kept)
  Q:99 R:5         shown as 99 R 5
  Verify … Beejank two choices: "May be correct" / "Wrong"
Wrong choices end in the same digit as the right answer (same remainder / denominator), as for M3 Genius.
"""
import json, math, re, sys, datetime, collections
from fractions import Fraction as F
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_fast_maths import int_cands, coprime_nums  # same look-alike rules as M3 Genius

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "vedic-maths-questions.xlsx"
OUT_JS = ROOT / "js" / "data" / "fast-maths-vedic-bank.js"
OUT_XLSX = ROOT / "data" / "vedic-maths-answers.xlsx"
LEVELS = ["Accelerator", "Strategist", "Master", "Grand Master"]   # Fundamental has no FastMaths
OLD_NAMES = {"basics": "Accelerator", "advanced": "Strategist", "grandmaster": "Grand Master"}
# question ids keep the old level letters (vB…, vA…, vM…, vG…) so results saved before the rename still match
ID_LETTER = {"Accelerator": "B", "Strategist": "A", "Master": "M", "Grand Master": "G"}
CX = {"super easy": "superEasy", "easy": "easy", "medium": "medium", "hard": "hard", "super hard": "superHard"}
MINUS = "−"


class Bad(Exception):
    pass


dr = lambda n: 0 if n == 0 else 1 + (n - 1) % 9


def lcm(*a):
    x = 1
    for v in a:
        x = x * v // math.gcd(x, v)
    return x


def ev(expr):
    e = expr.replace("–", "-").replace("−", "-").replace("x", "*").replace("×", "*").replace("÷", "|")
    e = re.sub(r"(\d+(?:\.\d+)?)", lambda m: f'F("{m.group(1)}")', e)
    e = re.sub(r'(F\("[\d.]+"\)/F\("[\d.]+"\))', r"(\1)", e).replace("|", "/")
    return eval(e, {"F": F, "__builtins__": {}})


# ---------------------------------------------------------------- formatting
def mixed(f):
    if f.denominator == 1:
        return str(f.numerator).replace("-", MINUS)
    neg = f < 0
    a = abs(f)
    w, r = divmod(a.numerator, a.denominator)
    s = f"{w} {r}/{a.denominator}" if w else f"{r}/{a.denominator}"
    return (MINUS if neg else "") + s


def frac_show(f):
    """'1 2/3 = 5/3' when mixed and improper differ, else the single form."""
    m = mixed(f)
    if f.denominator != 1 and abs(f) > 1:
        return f"{m} = {(MINUS if f < 0 else '')}{abs(f.numerator)}/{f.denominator}"
    return m


def imp_show(r, num, den):
    raw = f"{r} {num}/{den}"
    simp = mixed(r + F(num, den))
    return raw if raw == simp else f"{raw} = {simp}"


def dec_str(v, k):
    neg = v < 0
    v = abs(v)
    scaled = v * 10 ** k
    if scaled.denominator != 1:
        raise Bad(f"{v} does not have {k} decimal places")
    n = scaled.numerator
    s = str(n) if k == 0 else f"{n // 10 ** k}.{str(n % 10 ** k).zfill(k)}"
    return (MINUS if neg else "") + s


def show_question(q):
    s = str(q).strip()
    m = re.match(r"verify answer using beejank of:\s*(.+)$", s, re.I)
    if m:
        return "Check with Beejank: " + show_question(m.group(1))
    m = re.match(r"imp\.?\s*√\s*(\d+)$", s, re.I)
    if m:
        return f"Imperfect √{m.group(1)}"
    m = re.match(r"sum of (.+)$", s, re.I)
    if m:
        nums = re.findall(r"\d+", m.group(1))
        return " + ".join(nums[:-1]) + " + … + " + nums[-1]
    s = re.sub(r"(\d)\s*√\s*(\d+)", lambda mm: {"2": "√", "3": "∛", "4": "∜"}.get(mm.group(1), mm.group(1) + "√") + mm.group(2), s)
    s = re.sub(r"\^\s*2\b", "²", s)
    s = re.sub(r"\^\s*3\b", "³", s)
    s = re.sub(r"(?<=[\d)])\s*[x×]\s*(?=[\d(])", " × ", s)
    s = re.sub(r"(?<=[\d)])\s*[–−-]\s*(?=[\d(])", f" {MINUS} ", s)
    s = re.sub(r"(?<=[\d)])\s*\+\s*(?=[\d(])", " + ", s)
    s = re.sub(r"(?<=[\d)])\s*÷\s*(?=[\d(])", " ÷ ", s)
    s = re.sub(r"(\d)\s*%\s*of", r"\1% of", s)
    return re.sub(r"\s+", " ", s)


# ---------------------------------------------------------------- answers
def given_to_fraction(a):
    if isinstance(a, datetime.datetime):
        return F(a.day, a.month) if a.year == datetime.date.today().year else F(a.month, a.year % 100)
    if isinstance(a, (int, float)):
        return F(str(a))
    s = str(a).strip().replace(",", "").replace(MINUS, "-")
    s = s.split("(")[0].split("=")[0].strip()
    m = re.fullmatch(r"(-?)(\d+)\s+(\d+)/(\d+)", s)
    if m:
        v = int(m.group(2)) + F(int(m.group(3)), int(m.group(4)))
        return -v if m.group(1) else v
    return F(s)


def solve(q, a):
    """Returns (shown_answer, kind, info). kind: int | dec | qr | frac | imp | digit | verify."""
    s = str(q).strip()
    ga = a if not isinstance(a, str) else a.strip()
    if re.match(r"verify answer using beejank of:", s, re.I):
        m = re.search(r"(\d+)\s*([x×÷])\s*(\d+)\s*=\s*(\d+)", s)
        x, op, y, z = int(m.group(1)), m.group(2), int(m.group(3)), int(m.group(4))
        ok = dr(dr(x) * dr(y)) == dr(z) if op in "x×" else dr(dr(y) * dr(z)) == dr(x)
        want = "May be correct" if ok else "Wrong"
        if str(ga).strip().lower() != want.lower():
            raise Bad(f"Beejank check gives '{want}', file says '{ga}'")
        return want, "verify", {}
    if re.match(r"beejank of", s, re.I):
        v = dr(int(re.findall(r"\d+", s)[0]))
        if given_to_fraction(ga) != v:
            raise Bad(f"Beejank is {v}, file says {ga}")
        return str(v), "digit", {"v": v}
    m = re.match(r"imp\.?\s*√\s*(\d+)$", s, re.I)
    if m:
        n = int(m.group(1)); r = math.isqrt(n); num, den = n - r * r, 2 * r
        if given_to_fraction(ga) != r + F(num, den):
            raise Bad(f"imperfect root is {r} {num}/{den}, file says {ga}")
        return imp_show(r, num, den), "imp", {"r": r, "num": num, "den": den}
    m = re.fullmatch(r"(\d+)\s*÷\s*(\d+)", s)
    if m:
        x, y = int(m.group(1)), int(m.group(2))
        if isinstance(ga, str) and ga.upper().startswith("Q"):
            qq, rr = map(int, re.findall(r"\d+", ga))
            if (qq, rr) != divmod(x, y):
                raise Bad(f"{x} ÷ {y} = Q:{x // y} R:{x % y}, file says {ga}")
            return f"{qq} R {rr}", "qr", {"q": qq, "r": rr, "b": y}
        v = F(x, y)
        if given_to_fraction(ga) != v:
            raise Bad(f"{x} ÷ {y} = {float(v)}, file says {ga}")
        k = len(str(ga).split(".")[1]) if "." in str(ga) else 0
        return dec_str(v, k), ("dec" if k else "int"), {"v": v, "k": k}
    # value from the question
    if re.match(r"complement of", s, re.I):
        x = re.findall(r"\d+", s)[0]; v = F(10 ** len(x) - int(x))
    elif re.match(r"(lcm|hcf) of", s, re.I):
        nums = list(map(int, re.findall(r"\d+", s)))
        v = F(lcm(*nums) if s.lower().startswith("lcm") else math.gcd(*nums))
    elif re.match(r"sum of", s, re.I):
        nums = list(map(int, re.findall(r"\d+", s))); d = nums[1] - nums[0]
        if d <= 0 or (nums[-1] - nums[0]) % d or any(nums[k + 1] - nums[k] != d for k in range(len(nums) - 2)):
            raise Bad("series terms are not evenly spaced")
        v = F(((nums[-1] - nums[0]) // d + 1) * (nums[0] + nums[-1]), 2)
    elif re.fullmatch(r"(\d)\s*√\s*(\d+)", s):
        k, n = map(int, re.findall(r"\d+", s)); r = round(n ** (1 / k))
        if r ** k != n: raise Bad("not a perfect power")
        v = F(r)
    elif re.fullmatch(r"√\s*(\d+)", s):
        n = int(re.findall(r"\d+", s)[0]); r = math.isqrt(n)
        if r * r != n: raise Bad("not a perfect square")
        v = F(r)
    elif "%" in s:
        p_, n_ = re.findall(r"[\d.]+", s); v = F(p_) * F(n_) / 100
    elif "^" in s:
        b_, e_ = s.split("^"); v = F(b_.strip()) ** int(e_)
    else:
        v = ev(s)
    if given_to_fraction(ga) != v:
        raise Bad(f"calculated {mixed(v)}, file says {ga}")
    if re.search(r"\d\s*/\s*\d", s):  # fraction question → fraction answer
        return frac_show(v), "frac", {"f": v}
    if v.denominator == 1:
        return str(v.numerator).replace("-", MINUS), "int", {"v": int(v)}
    gs = str(ga).replace(",", "")
    k = len(gs.split(".")[1]) if "." in gs else 0
    return dec_str(v, k), "dec", {"v": v, "k": k}


# ---------------------------------------------------------------- wrong answers (same last digit)
def wrongs(kind, info, answer):
    pool = []
    if kind == "int":
        n = info["v"]
        cands = int_cands(n) if n >= 0 else [-c for c in int_cands(-n)]
        pool = [str(x).replace("-", MINUS) for x in cands if not (n > 0 and x == 0)]
    elif kind == "digit":
        d = info["v"]; pool = [str(x) for x in sorted(range(1, 10), key=lambda x: (abs(x - d), x)) if x != d]
    elif kind == "dec":
        v, k = info["v"], info["k"]; u = F(1, 10 ** k)
        steps = [10 * u, -10 * u, 20 * u, -20 * u, F(1), F(-1), 30 * u, -30 * u, F(2)]
        pool = [dec_str(v + st, k) for st in steps if (v + st > 0) == (v > 0)]
    elif kind == "qr":
        q, r = info["q"], info["r"]
        pool = [f"{a} R {r}" for a in [q + 1, q - 1, q + 10, q - 10, q + 2, q - 2, q + 11] if a >= 0]
    elif kind == "frac":
        f = info["f"]; neg = f < 0; a = abs(f); d = a.denominator; w, n = divmod(a.numerator, d)
        nums = sorted((x for x in coprime_nums(d) if x != n), key=lambda x: (abs(x - n), x)) if d > 1 else []
        cands = [F(w * d + x, d) for x in nums[:4]] + [a + 1, a - 1 if w >= 1 else None, a + 2, a + 3]
        if d == 1:
            cands = [a + 1, a - 1, a + 10, a + 2]
        cands = [c for c in cands if c is not None and c > 0]
        pool = [frac_show(-c if neg else c) for c in cands]
    elif kind == "imp":
        r, num, den = info["r"], info["num"], info["den"]
        alts = [(r, num + 1), (r, num - 1), (r, num + 2), (r, num - 2), (r + 1, num), (r - 1, num), (r, num + 3)]
        pool = [imp_show(a, b, den) for a, b in alts if 0 < b < den and a > 0]
    elif kind == "verify":
        return ["Wrong" if answer == "May be correct" else "May be correct"]
    out, seen = [], {answer}
    for p in pool:
        if p not in seen:
            seen.add(p); out.append(p)
    if len(out) < 3:
        raise Bad(f"not enough wrong answers for {answer}")
    return out[:6]


def main():
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = openpyxl.load_workbook(SRC, data_only=True)
    bank, problems, review = {}, [], []
    for ws in wb.worksheets:
        name = ws.title.strip()
        m = re.fullmatch(r"level\s*(\d)", name, re.I)
        level = LEVELS[int(m.group(1)) - 1] if m else next((L for L in LEVELS if L.lower() == name.lower()), OLD_NAMES.get(name.lower()))
        if not level:
            continue
        head = [str(c.value or "").strip().lower() for c in ws[1]]
        col = lambda *names: next((i for i, h in enumerate(head) if any(h.startswith(n) for n in names)), None)
        cQ, cL, cT, cC, cA = col("question"), col("lesson"), col("technique"), col("complexity"), col("correct answer", "answer")
        items = []
        seen = set()
        for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            q = row[cQ]
            if q is None or str(q).strip() == "":
                continue
            les, cx = row[cL], CX.get(str(row[cC] or "").strip().lower())
            tech = str(row[cT]).strip() if cT is not None and row[cT] else ""
            if not isinstance(les, (int, float)) or not 1 <= int(les) <= 10 or not cx:
                problems.append(f"{level} row {i}: lesson or complexity missing"); continue
            try:
                ans, kind, info = solve(q, row[cA])
                wr = wrongs(kind, info, ans)
            except Bad as e:
                problems.append(f"{level} row {i}: {q} — {e}"); continue
            shown = show_question(q)
            key = (int(les), shown)
            if key in seen:
                review.append((level, i, int(les), tech, row[cC], str(q), shown, ans, "", "repeat of a question in the same lesson (skipped in the game)")); continue
            seen.add(key)
            items.append([f"v{ID_LETTER[level]}{i}", int(les), cx, tech, shown, ans, wr] + (["v"] if kind == "verify" else []))
            review.append((level, i, int(les), tech, row[cC], str(q), shown, ans, " | ".join(wr[:6]), ""))
        bank[level] = items
    if problems:
        print("PROBLEMS — fix the Excel file:")
        for p in problems:
            print("  ", p)
        sys.exit(1)
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("/* FastMaths — 10X SMART MATHS question bank (Vedic Maths bank). GENERATED by tools/build_fast_maths_vedic.py from data/vedic-maths-questions.xlsx.\n")
        f.write("   Do not edit by hand. Each question: [id, lesson, complexity, technique, question shown, answer, [wrong answers], (\"v\" = two-choice Beejank check)] */\n")
        f.write(f"window.TENX_FM_VEDIC = {{ built: {json.dumps(datetime.date.today().isoformat())}, levels: ")
        f.write(json.dumps(bank, ensure_ascii=False, separators=(",", ":")))
        f.write(" };\n")
    out = openpyxl.Workbook(); ws = out.active; ws.title = "What the child sees"
    ws.append(["Level", "Row", "Lesson", "Technique", "Complexity", "Question (file)", "Question shown", "Right answer shown", "Wrong choices (3 are picked each time)", "Note"])
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="0B4DA2")
    for r in review:
        ws.append(list(r))
    for colw, w in zip("ABCDEFGHIJ", [12, 6, 7, 30, 12, 34, 34, 24, 60, 30]):
        ws.column_dimensions[colw].width = w
    ws.freeze_panes = "A2"
    out.save(OUT_XLSX)
    counts = {L: len(v) for L, v in bank.items()}
    print("questions per level:", counts, "| repeats skipped:", sum(1 for r in review if r[9]))
    print("wrote", OUT_JS.relative_to(ROOT), "and", OUT_XLSX.relative_to(ROOT))


if __name__ == "__main__":
    main()
