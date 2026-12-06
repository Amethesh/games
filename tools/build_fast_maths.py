#!/usr/bin/env python3
"""
Builds the FastMaths question bank from the teachers' Excel file.

    python3 tools/build_fast_maths.py [data/fast-maths-questions.xlsx]

Reads one sheet per level ("Level 1" … "Level 6"), columns A = Question, B = Complexity.
Writes:
  js/data/fast-maths-bank.js     the questions, answers and look-alike wrong answers used by the game
  data/fast-maths-answers.xlsx   the same questions with the calculated answers and notes, for teachers to check

Answers are calculated, never typed by hand:
  sums and products        normal order of operations (× and fractions before + and −)
  a / b (on its own)       quotient and remainder, e.g. 688 / 7 → "98 R 2"
  fractions (4/7 + 3/9)    simplest fraction; mixed number when bigger than 1 (16 6/37)
  Complement of N          to the next power of ten (nearest prime base): 863 → 137
  Beejank of N             digit sum reduced to one digit: 671 → 14 → 5
  √N                       whole-number square root
  1 + 3 + 5 + … + 17       sum of the series
Method hints such as "Dot method:" or "10 Base:" are removed — the child must choose the technique.
"""
import json, math, re, sys, random, collections, datetime
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "fast-maths-questions.xlsx"
OUT_JS = ROOT / "js" / "data" / "fast-maths-bank.js"
OUT_XLSX = ROOT / "data" / "fast-maths-answers.xlsx"

CX = {"super easy": "superEasy", "easy": "easy", "medium": "medium", "hard": "hard", "super hard": "superHard"}
CX_LABEL = {"superEasy": "Super Easy", "easy": "Easy", "medium": "Medium", "hard": "Hard", "superHard": "Super Hard"}
MINUS = "−"

rng = random.Random(10)  # fixed seed → the same file always builds the same bank


class Bad(Exception):
    pass


# ---------------------------------------------------------------- formatting
def fmt_dec(v, dp):
    s = f"{float(v):.{dp}f}" if dp else str(int(v))
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return s


def fmt_frac(f):
    if f.denominator == 1:
        return str(f.numerator)
    neg = f < 0
    f = abs(f)
    w, r = divmod(f.numerator, f.denominator)
    s = f"{w} {r}/{f.denominator}" if w else f"{r}/{f.denominator}"
    return ("-" if neg else "") + s


def show_expr(e):
    """'48 +51-10' → '48 + 51 − 10'; 'x' → '×'; fractions stay '4/7'."""
    e = re.sub(r"\s+", "", e)
    out = re.sub(r"([+\-x])", lambda m: f" {'×' if m.group(1) == 'x' else MINUS if m.group(1) == '-' else '+'} ", e)
    return out.strip()


# ---------------------------------------------------------------- answers
def solve(raw):
    """Returns (shown_question, answer_text, kind, info, note)."""
    q = str(raw).strip().replace("–", "-").replace("—", "-").replace("−", "-").replace("×", "x").replace("÷", "/")
    note = []
    m = re.match(r"^beejank\s*of\s*(\d+)$", q, re.I)
    if m:
        n = int(m.group(1))
        if not re.match(r"^beejank of \d+$", q, re.I):
            note.append("spacing fixed")
        d = 1 + (n - 1) % 9 if n else 0
        return f"Beejank of {n}", str(d), "digit", {"v": d}, note
    m = re.match(r"^complement\s*of\s*(\d+)$", q, re.I)
    if m:
        n = int(m.group(1))
        base = 10 ** len(str(n))
        return f"Complement of {n}", str(base - n), "int", {"v": base - n, "base": base}, note
    # method hints: "Dot method: 745 – 167", "10 Base: 13 x 15", "Add using complement: …"
    if ":" in q:
        note.append(f'hint removed: "{q.split(":")[0].strip()}"')
        q = q.split(":")[-1].strip()
    m = re.match(r"^dot method\s*", q, re.I)
    if m:
        note.append('hint removed: "Dot method"')
        q = q[m.end():]
    q = q.strip()
    compact = re.sub(r"\s+", "", q)

    m = re.fullmatch(r"(\d+(?:\.\d+)?)\^(\d)", compact)
    if m:  # powers: 472^2 → 472²
        base, e = Fraction(m.group(1)), int(m.group(2))
        val = base ** e
        shown = m.group(1) + {"2": "²", "3": "³"}.get(m.group(2), "^" + m.group(2))
        if val.denominator == 1:
            return shown, str(val.numerator), "int", {"v": int(val)}, note
        dp = len(m.group(1).split(".")[1]) * e
        return shown, fmt_dec(val, dp), "dec", {"v": val, "dp": dp}, note
    m = re.fullmatch(r"√(\d+)", compact)
    if m:
        n = int(m.group(1)); r = math.isqrt(n)
        if r * r != n:
            raise Bad(f"√{n} is not a whole number")
        return f"√{n}", str(r), "int", {"v": r}, note

    if "..." in compact or ". . ." in q:
        nums = [int(x) for x in re.findall(r"\d+", q)]
        a1, a2, last = nums[0], nums[1], nums[-1]
        d = a2 - a1
        if d <= 0 or (last - a1) % d:
            raise Bad("series does not end on a term")
        if any(nums[k + 1] - nums[k] != d for k in range(len(nums) - 2)):
            raise Bad("the first numbers of the series are not evenly spaced")
        cnt = (last - a1) // d + 1
        total = cnt * (a1 + last) // 2
        shown = " + ".join(str(x) for x in nums[:-1]) + " + … + " + str(last)
        return shown, str(total), "int", {"v": total}, note

    m = re.fullmatch(r"(\d+)/(\d+)", compact)
    if m:  # a / b on its own = division with remainder
        a, b = int(m.group(1)), int(m.group(2))
        qq, rr = divmod(a, b)
        shown = f"{a} ÷ {b}"
        if rr == 0:
            return shown, str(qq), "int", {"v": qq}, note
        return shown, f"{qq} R {rr}", "qr", {"q": qq, "r": rr, "b": b}, note

    if not re.fullmatch(r"[\d.+\-x/]+", compact):
        raise Bad(f"cannot read: {raw!r}")
    expr = re.sub(r"(\d+(?:\.\d+)?)", lambda mm: f'Fraction("{mm.group(1)}")', compact.replace("x", "*"))
    try:
        val = eval(expr, {"Fraction": Fraction, "__builtins__": {}})
    except Exception:
        raise Bad(f"cannot work out: {raw!r}")
    shown = show_expr(compact)
    if val < 0:
        note.append("ANSWER IS NEGATIVE")
    if "/" in compact:
        return shown, fmt_frac(val), "frac", {"f": val}, note
    dps = [len(x.split(".")[1]) for x in re.findall(r"\d+\.\d+", compact)]
    if dps:
        dp = max(dps)
        return shown, fmt_dec(val, dp), "dec", {"v": val, "dp": dp}, note
    return shown, str(val.numerator), "int", {"v": int(val)}, note


# ---------------------------------------------------------------- look-alike wrong answers
# Every wrong answer ENDS IN THE SAME DIGIT as the right answer (and has the same remainder / denominator),
# so a child cannot find the answer just by working out the last digit.
def int_cands(n):
    if n < 10:  # one-digit answers: the last digit IS the answer, so use the nearest numbers
        return [x for x in [n + 1, n - 1, n + 2, n - 2, n + 3, n - 3, n + 4] if x >= 0]
    c = [n + 10, n - 10, n + 20, n - 20, n + 30, n - 30]
    s = str(n)
    if len(s) >= 3 and s[-2] != s[-3]:  # swap the tens and hundreds digits, keep the last digit
        c.insert(4, int(s[:-3] + s[-2] + s[-3] + s[-1]))
    if n >= 100:
        c += [n + 100, n - 100]
    return [x for x in c if x >= 0 and (n < 10 or x >= 1)]


def coprime_nums(den):
    return [a for a in range(1, den) if math.gcd(a, den) == 1]


def distractors(kind, info, answer):
    pool = []
    if kind == "int":
        pool = [str(x) for x in int_cands(info["v"])]
    elif kind == "digit":  # Beejank: a single digit 1–9
        d = info["v"]
        pool = [str(x) for x in sorted(range(1, 10), key=lambda x: (abs(x - d), x)) if x != d]
    elif kind == "dec":
        v = info["v"]
        shown_dp = len(answer.split(".")[1]) if "." in answer else 0
        if shown_dp == 0:
            pool = [str(x) for x in int_cands(int(v))]
        else:
            u = Fraction(1, 10 ** shown_dp)  # change the digit just before the last one, or the whole number
            steps = [10 * u, -10 * u, 20 * u, -20 * u, Fraction(1), Fraction(-1), 30 * u, -30 * u]
            pool = [f"{float(v + st):.{shown_dp}f}" for st in steps if v + st >= 0]
    elif kind == "qr":  # same remainder, different quotient
        q, r = info["q"], info["r"]
        pool = [f"{a} R {r}" for a in [q + 1, q - 1, q + 10, q - 10, q + 2, q - 2, q + 11] if a >= 0]
    elif kind == "frac":  # same denominator, different numerator or whole number
        f = info["f"]
        den = f.denominator
        w, a = divmod(f.numerator, den)
        nums = sorted((x for x in coprime_nums(den) if x != a), key=lambda x: (abs(x - a), x))
        cands = [Fraction(w * den + x, den) for x in nums[:4]]
        cands += [f + 1, f - 1 if w >= 1 else None, f + 2]
        pool = [fmt_frac(x) for x in cands if x is not None and x > 0]
        # order: close numerators first, then whole-number changes
        pool = pool[:2] + pool[4:5] + pool[2:4] + pool[5:]
    seen, out = {answer}, []
    for p in pool:
        if p not in seen:
            seen.add(p); out.append(p)
    if len(out) < 3:
        raise Bad(f"not enough wrong answers for {answer}")
    return out[:6]


# ---------------------------------------------------------------- main
def main():
    import openpyxl
    from openpyxl.styles import Font, PatternFill, Alignment

    wb = openpyxl.load_workbook(SRC, data_only=True)
    bank, rows_out, problems = {}, [], []
    where = collections.defaultdict(list)
    for ws in wb.worksheets:
        m = re.search(r"(\d+)", ws.title)
        if not m:
            continue
        lv = m.group(1)
        bank.setdefault(lv, {k: [] for k in CX_LABEL})
        seen_here = {}
        for i, r in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
            raw, cx = r[0], r[1]
            if raw is None or cx is None or str(raw).strip().lower() == "question":
                continue
            key = CX.get(str(cx).strip().lower())
            if not key:
                problems.append(f"Level {lv} row {i}: unknown complexity {cx!r}")
                continue
            try:
                shown, ans, kind, info, note = solve(raw)
                wrong = distractors(kind, info, ans)
            except Bad as e:
                problems.append(f"Level {lv} row {i}: {e}")
                rows_out.append((lv, i, str(raw), "", CX_LABEL[key], "", f"PROBLEM: {e}"))
                continue
            norm = shown.replace(" ", "")
            where[norm].append((lv, CX_LABEL[key], i))
            dup_key = (key, norm)
            if dup_key in seen_here:
                note.append(f"REPEAT of row {seen_here[dup_key]} (same level and complexity) — skipped in the game")
                rows_out.append((lv, i, str(raw), shown, CX_LABEL[key], ans, "; ".join(note)))
                continue
            seen_here[dup_key] = i
            bank[lv][key].append([f"{lv}{key[0:2]}{i}", shown, ans, wrong])
            rows_out.append((lv, i, str(raw), shown, CX_LABEL[key], ans, "; ".join(note)))

    # notes for questions that appear in more than one place
    notes = {}
    for norm, places in where.items():
        if len(places) < 2:
            continue
        for p in places:
            others = [f"L{l} {c} row {r}" for (l, c, r) in places if (l, c, r) != p]
            notes[p] = "also at " + ", ".join(others)
    rows_final = []
    for lv, i, raw, shown, cxl, ans, note in rows_out:
        extra = notes.get((lv, cxl, i))
        if extra and "REPEAT" not in note:
            note = (note + "; " if note else "") + extra
        rows_final.append((lv, i, raw, shown, cxl, ans, note))

    # --- JS bank
    counts = {lv: {k: len(v) for k, v in d.items()} for lv, d in bank.items()}
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    stamp = datetime.date.today().isoformat()
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("/* FastMaths question bank — GENERATED by tools/build_fast_maths.py from data/fast-maths-questions.xlsx.\n")
        f.write("   Do not edit by hand: change the Excel file and run the tool again.\n")
        f.write("   Each question: [id, question shown, correct answer, [look-alike wrong answers]] */\n")
        f.write(f"window.TENX_FM_BANK = {{ built: {json.dumps(stamp)}, levels: ")
        f.write(json.dumps(bank, ensure_ascii=False, separators=(",", ":")))
        f.write(" };\n")

    # --- answers workbook for teachers
    out = openpyxl.Workbook()
    summ = out.active
    summ.title = "Summary"
    summ.append(["FastMaths — calculated answers and checks"])
    summ["A1"].font = Font(bold=True, size=14)
    summ.append([f"Built {stamp} from {SRC.name}"])
    summ.append([])
    summ.append(["Level"] + list(CX_LABEL.values()) + ["Total used in game"])
    for c in summ[4]:
        c.font = Font(bold=True)
    for lv in sorted(counts, key=int):
        row = [f"Level {lv}"] + [counts[lv][k] for k in CX_LABEL] + [sum(counts[lv].values())]
        summ.append(row)
    summ.append([])
    summ.append(["Rules used for answers"])
    summ[summ.max_row][0].font = Font(bold=True)
    for line in __doc__.split("Answers are calculated, never typed by hand:")[1].strip().splitlines():
        summ.append([line.strip()])
    if problems:
        summ.append([])
        summ.append(["Problems"]); summ[summ.max_row][0].font = Font(bold=True)
        for p in problems:
            summ.append([p])
    summ.column_dimensions["A"].width = 70
    yellow = PatternFill("solid", fgColor="FFF2B3")
    red = PatternFill("solid", fgColor="F8C7C7")
    for lv in sorted(bank, key=int):
        ws = out.create_sheet(f"Level {lv}")
        ws.append(["Row in your file", "Question (your file)", "Shown to the child", "Complexity", "Answer", "Note"])
        for c in ws[1]:
            c.font = Font(bold=True)
        for (l, i, raw, shown, cxl, ans, note) in rows_final:
            if l != lv:
                continue
            ws.append([i, raw, shown, cxl, ans, note])
            if "REPEAT" in note or "PROBLEM" in note or "NEGATIVE" in note:
                for c in ws[ws.max_row]:
                    c.fill = red
            elif "also at" in note:
                for c in ws[ws.max_row]:
                    c.fill = yellow
        for col, w in zip("ABCDEF", [10, 34, 34, 12, 14, 70]):
            ws.column_dimensions[col].width = w
        ws.freeze_panes = "A2"
    out.save(OUT_XLSX)

    print("questions per level:", json.dumps(counts))
    print("problems:", len(problems))
    for p in problems:
        print("  ", p)
    print("repeats skipped:", sum(1 for r in rows_final if "REPEAT" in r[6]), "| appear in more than one place:", sum(1 for v in where.values() if len(v) > 1))
    print("wrote", OUT_JS.relative_to(ROOT), "and", OUT_XLSX.relative_to(ROOT))


if __name__ == "__main__":
    main()
