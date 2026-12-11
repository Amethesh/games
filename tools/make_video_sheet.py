"""Adds (or refreshes) the "Videos" sheet in data/vedic-maths-questions.xlsx.

One row per technique per level, in lesson order, with a code (VB-01 = Vedic Basics,
technique 1), the lessons it is used in and how many questions the bank has for it.
The school pastes the video link (and optionally a title) into the yellow cells.

Run it again after adding questions or a new level (e.g. Grandmaster): new techniques are
added and every link, title and note already typed in is kept. A technique that is no
longer in the questions keeps its row, marked "not in the questions any more".

    python3 tools/make_video_sheet.py
"""
import re
import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation

SRC = "data/vedic-maths-questions.xlsx"
M3 = "data/m3-genius-questions.xlsx"
M3_LEVELS = ["Beginner", "Mover", "Explorer", "Builder", "Master", "Challenger", "Prodigy", "Grandmaster", "Vedic Champ"]
LEVELS = [("Basics", "VB", 8), ("Advanced", "VA", 10), ("Master", "VM", 12), ("Grandmaster", "VG", 15)]
HEAD = ["Code", "Level", "Tenex age", "Lessons", "Technique", "Questions in the bank",
        "Also shown in M3 Genius", "Video title (optional)", "Video link", "Notes"]
WIDTHS = [9, 12, 9, 27, 40, 11, 30, 34, 46, 40]
TITLE_ROW, HEAD_ROW = 1, 4

BLUE = PatternFill("solid", fgColor="FF0B4DA2")
YELLOW = PatternFill("solid", fgColor="FFFFF2B3")
GREY = PatternFill("solid", fgColor="FFE6E6E6")


def norm(s):
    return re.sub(r"\s+", " ", str(s or "")).strip().lower()


def techniques(wb):
    """[(level, technique, [lessons], count)] in lesson order, first appearance first."""
    out = []
    for level, _, _ in LEVELS:
        if level not in wb.sheetnames:
            continue
        ws = wb[level]
        head = [norm(c.value) for c in ws[1]]
        cL, cT = head.index("lesson"), head.index("technique")
        found = {}
        for row in ws.iter_rows(min_row=2, values_only=True):
            t = str(row[cT] or "").strip()
            if not t:
                continue
            try:
                lesson = int(row[cL])
            except (TypeError, ValueError):
                lesson = 999
            f = found.setdefault(norm(t), {"name": t, "lessons": set(), "n": 0})
            f["lessons"].add(lesson)
            f["n"] += 1
        for f in sorted(found.values(), key=lambda f: (min(f["lessons"]), sorted(f["lessons"]))):
            out.append((level, f["name"], sorted(l for l in f["lessons"] if l != 999), f["n"]))
    return out


def ranges(nums):
    """[1, 2, 3, 5, 7, 8] -> '1–3, 5, 7–8'"""
    out, nums = [], sorted(nums)
    for n in nums:
        if out and n == out[-1][1] + 1:
            out[-1][1] = n
        else:
            out.append([n, n])
    return ", ".join(f"{a}" if a == b else f"{a}–{b}" for a, b in out)


def m3_usage():
    """technique (normalised) -> "Explorer L4; Builder L7–10" from the M3 Genius bank."""
    use = {}
    wb = openpyxl.load_workbook(M3, read_only=True)
    for level in M3_LEVELS:
        if level not in wb.sheetnames:
            continue
        rows = list(wb[level].iter_rows(values_only=True))
        if not rows:
            continue
        head = [norm(c) for c in rows[0]]
        cL, cT = head.index("lesson"), head.index("technique")
        for r in rows[1:]:
            if r[cT]:
                try:
                    use.setdefault(norm(r[cT]), {}).setdefault(level, set()).add(int(r[cL]))
                except (TypeError, ValueError):
                    pass
    return {t: "; ".join(f"{L} L{ranges(ls)}" for L, ls in by.items()) for t, by in use.items()}


def main():
    wb = openpyxl.load_workbook(SRC)
    kept = {}   # (level, technique) -> {code, title, link, notes}
    if "Videos" in wb.sheetnames:
        old = wb["Videos"]
        head = [norm(c.value) for c in old[HEAD_ROW]]
        ix = {h: i for i, h in enumerate(head)}
        for row in old.iter_rows(min_row=HEAD_ROW + 1, values_only=True):
            if not row or not row[ix["technique"]]:
                continue
            kept[(row[ix["level"]], norm(row[ix["technique"]]))] = {
                "code": row[ix["code"]], "title": row[ix["video title (optional)"]],
                "link": row[ix["video link"]], "notes": row[ix["notes"]]}
        del wb["Videos"]
    m3 = m3_usage()
    m3_done = set()
    ws = wb.create_sheet("Videos", 1)

    ws.cell(TITLE_ROW, 1, "Tenex videos: one per Vedic Maths technique").font = Font(bold=True, size=14)
    ws.cell(TITLE_ROW + 1, 1, "Paste each video's link in the yellow column (Vimeo, YouTube or Bunny Stream). "
            "The app will show a \"Watch Tenex explain\" button for every technique that has a link. "
            "Same video for two levels? Paste the same link twice. Codes never change, so teachers can use them in homework. "
            "M3 Genius uses the same videos: the 'Also shown in M3 Genius' column (filled in automatically) shows where.")
    ws.cell(TITLE_ROW + 1, 1).alignment = Alignment(wrap_text=True, vertical="top")
    ws.merge_cells(start_row=TITLE_ROW + 1, start_column=1, end_row=TITLE_ROW + 1, end_column=len(HEAD))
    ws.row_dimensions[TITLE_ROW + 1].height = 46

    for i, h in enumerate(HEAD, 1):
        c = ws.cell(HEAD_ROW, i, h)
        c.font, c.fill = Font(bold=True, color="FFFFFFFF"), BLUE
        c.alignment = Alignment(wrap_text=True, vertical="center")
        ws.column_dimensions[c.column_letter].width = WIDTHS[i - 1]
    ws.freeze_panes = ws.cell(HEAD_ROW + 1, 1)

    rows, used = [], set()
    codes_taken = {v["code"] for v in kept.values() if v["code"]}
    counters = {}
    for level, t, lessons, n in techniques(wb):
        prefix, age = next((p, a) for L, p, a in LEVELS if L == level)
        k = kept.pop((level, norm(t)), None)
        code = k["code"] if k and k["code"] else None
        if not code:
            while True:
                counters[prefix] = counters.get(prefix, 0) + 1
                code = f"{prefix}-{counters[prefix]:02d}"
                if code not in codes_taken:
                    break
        else:
            counters[prefix] = max(counters.get(prefix, 0), int(code.split("-")[1]))
        codes_taken.add(code)
        # M3 Genius shows the video of the first Vedic level that teaches the technique
        shown = m3.get(norm(t)) if norm(t) not in m3_done else None
        m3_done.add(norm(t))
        rows.append([code, level, age, ", ".join(map(str, lessons)), t, n, shown,
                     k and k["title"], k and k["link"], k and k["notes"]])
        used.add(level)
    for (level, _), k in kept.items():   # techniques no longer in the questions: keep the row
        prefix, age = next((p, a) for L, p, a in LEVELS if L == level)
        rows.append([k["code"], level, age, "", _, 0, None, k["title"], k["link"],
                     "not in the questions any more" + (f"; {k['notes']}" if k["notes"] else "")])
    for level, prefix, age in LEVELS:
        if level not in used and not any(r[1] == level for r in rows):
            rows.append([None, level, age, "", "(no questions yet: run this again once they are in the workbook)",
                         0, None, None, None, None])

    for r, row in enumerate(rows, HEAD_ROW + 1):
        for i, v in enumerate(row, 1):
            c = ws.cell(r, i, v)
            c.alignment = Alignment(vertical="top", wrap_text=i in (4, 5, 7, 8, 10),
                                    horizontal="center" if i in (3, 6) else None)
            if i in (8, 9) and row[0]:
                c.fill = YELLOW
            if not row[0]:
                c.fill = GREY
    last = HEAD_ROW + len(rows)
    dv = DataValidation(type="custom", formula1=f'OR(I{HEAD_ROW + 1}="",LEFT(I{HEAD_ROW + 1},4)="http")',
                        showErrorMessage=True, errorTitle="Video link",
                        error="Paste the full link, starting with https://")
    dv.add(f"I{HEAD_ROW + 1}:I{last}")
    ws.add_data_validation(dv)
    ws.auto_filter.ref = f"A{HEAD_ROW}:{ws.cell(HEAD_ROW, len(HEAD)).column_letter}{last}"
    wb.save(SRC)
    have = sum(1 for r in rows if r[8])
    print(f"Videos sheet: {sum(1 for r in rows if r[0])} techniques, {have} with a link")
    for level, _, _ in LEVELS:
        print(f"  {level:12} {sum(1 for r in rows if r[1] == level and r[0])}")
    vedic = {norm(r[4]) for r in rows}
    missing = sorted(t for t in m3 if t not in vedic and not t.startswith("abacus"))
    if missing:
        print("  M3 techniques with no Vedic row (name differs, or not in the Vedic bank):", ", ".join(missing))


if __name__ == "__main__":
    main()
