#!/usr/bin/env python3
"""
Builds the FastMaths question bank for the M3 GENIUS PROGRAM (lesson-based).

    python3 tools/build_fast_maths_m3.py [data/m3-genius-questions.xlsx]

Reads one sheet per level (Beginner, Mover, Explorer, Builder, Master, Challenger, Prodigy, Grandmaster,
Vedic Champ) with columns Question | Lesson | Technique | Complexity | Correct Answer. Empty sheets are fine
(the level shows as "coming soon"). Writes:
  js/data/fast-maths-m3-bank.js   questions, answers and look-alike wrong answers used by the game
  data/m3-genius-answers.xlsx     what the child will see (question, right answer, wrong choices)

Every answer is re-calculated with the same rules as tools/build_fast_maths.py (method hints removed,
remainders as "98 R 2", Complement, Beejank, √, series sums, powers). If an answer in the file disagrees,
the build stops and lists the rows. Fractions are shown mixed and improper together (1 2/3 = 5/3).
"""
import json, re, sys, datetime
from fractions import Fraction
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_fast_maths import solve, distractors, Bad

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "m3-genius-questions.xlsx"
OUT_JS = ROOT / "js" / "data" / "fast-maths-m3-bank.js"
OUT_XLSX = ROOT / "data" / "m3-genius-answers.xlsx"
LEVELS = ["Beginner", "Mover", "Explorer", "Builder", "Master", "Challenger", "Prodigy", "Grandmaster", "Vedic Champ"]
CX = {"super easy": "superEasy", "easy": "easy", "medium": "medium", "hard": "hard", "super hard": "superHard"}
MINUS = "−"


def to_frac(s):
    s = str(s).strip().replace(",", "").replace(MINUS, "-")
    m = re.fullmatch(r"(-?)(\d+)\s+(\d+)/(\d+)", s)
    if m:
        v = int(m.group(2)) + Fraction(int(m.group(3)), int(m.group(4)))
        return -v if m.group(1) else v
    return Fraction(s)


def frac_show(s):
    """'1 2/3' → '1 2/3 = 5/3' (mixed and improper together when they differ)."""
    f = to_frac(s)
    if f.denominator == 1 or abs(f) < 1:
        return s.replace("-", MINUS)
    return f"{s.replace('-', MINUS)} = {(MINUS if f < 0 else '')}{abs(f.numerator)}/{f.denominator}"


def same(given, calc):
    g = str(given).strip().replace(",", "")
    if re.search(r"R", calc):
        return re.sub(r"\s", "", g.upper()).replace("Q:", "").replace("R:", "R") == re.sub(r"\s", "", calc.upper())
    try:
        return to_frac(g) == to_frac(calc)
    except Exception:
        return g.lower() == calc.lower()


def main():
    import openpyxl
    from openpyxl.styles import Font, PatternFill
    wb = openpyxl.load_workbook(SRC, data_only=True)
    bank, problems, review = {L: [] for L in LEVELS}, [], []
    for ws in wb.worksheets:
        level = next((L for L in LEVELS if L.lower() == ws.title.strip().lower()), None)
        if not level:
            continue
        head = [str(c.value or "").strip().lower() for c in ws[1]]
        col = lambda *names: next((i for i, h in enumerate(head) if any(h.startswith(n) for n in names)), None)
        cQ, cL, cT, cC, cA = col("question"), col("lesson"), col("technique"), col("complexity"), col("correct answer", "answer")
        if cQ is None:
            continue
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
                shown, ans, kind, info, _ = solve(q)
                wrong = distractors(kind, info, ans)
            except Bad as e:
                problems.append(f"{level} row {i}: {q} — {e}"); continue
            given = row[cA] if cA is not None else None
            if given not in (None, "") and not same(given, ans):
                problems.append(f"{level} row {i}: {q} — calculated {ans}, file says {given}"); continue
            if kind == "frac":
                ans, wrong = frac_show(ans), [frac_show(w) for w in wrong]
            ans, wrong = ans.replace("-", MINUS) if ans.startswith("-") else ans, wrong
            key = (int(les), shown)
            if key in seen:
                review.append((level, i, int(les), tech, row[cC], str(q), shown, ans, "", "repeat in the same lesson (skipped)")); continue
            seen.add(key)
            bank[level].append([f"m{LEVELS.index(level)}_{i}", int(les), cx, tech, shown, ans, wrong])
            review.append((level, i, int(les), tech, row[cC], str(q), shown, ans, " | ".join(wrong), ""))
    if problems:
        print("PROBLEMS — fix the Excel file:")
        for p in problems:
            print("  ", p)
        sys.exit(1)
    bank = {L: v for L, v in bank.items() if v}
    with open(OUT_JS, "w", encoding="utf-8") as f:
        f.write("/* FastMaths — M3 GENIUS PROGRAM question bank (lesson-based). GENERATED by tools/build_fast_maths_m3.py\n")
        f.write("   from data/m3-genius-questions.xlsx. Do not edit by hand. Each question: [id, lesson, complexity, technique, question shown, answer, [wrong answers]] */\n")
        f.write(f"window.TENX_FM_M3 = {{ built: {json.dumps(datetime.date.today().isoformat())}, levels: ")
        f.write(json.dumps(bank, ensure_ascii=False, separators=(",", ":")))
        f.write(" };\n")
    out = openpyxl.Workbook(); ws = out.active; ws.title = "What the child sees"
    ws.append(["Level", "Row", "Lesson", "Technique", "Complexity", "Question (file)", "Question shown", "Right answer shown", "Wrong choices (3 are picked each time)", "Note"])
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="0B4DA2")
    for r in review:
        ws.append(list(r))
    for colw, w in zip("ABCDEFGHIJ", [12, 6, 7, 34, 12, 34, 30, 22, 60, 30]):
        ws.column_dimensions[colw].width = w
    ws.freeze_panes = "A2"
    out.save(OUT_XLSX)
    print("questions per level:", {L: len(v) for L, v in bank.items()}, "| repeats skipped:", sum(1 for r in review if r[9]))
    print("wrote", OUT_JS.relative_to(ROOT), "and", OUT_XLSX.relative_to(ROOT))


if __name__ == "__main__":
    main()
