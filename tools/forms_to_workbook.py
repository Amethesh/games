"""Turns the Google Forms export into exam workbooks the app is built from.

    python3 tools/forms_to_workbook.py

Reads  data/google-forms-answer-keys-2026-12-09.xlsx  (made by tools/google-forms/AnswerKeys.gs)
Writes data/m3-practice-papers-DRAFT.xlsx  one sheet per model / revision paper
       data/m3-final-exams-DRAFT.xlsx      adds (or replaces) the "Challenger" sheet; the other levels are kept

Sums are worked out by tools/mathexpr.py (school rules: remainders, ÷25/50/125 as decimals, fractions).
Word problems and anything the computer can't read are in OVERRIDES below, with a note. Rows to check are
yellow. Questions that need a picture we don't have yet are listed as "Waiting for picture" and left out
of the app until the picture is added.
Then run: python3 tools/build_exams.py
"""
import re
import sys
from pathlib import Path

import openpyxl
from openpyxl.styles import Alignment, Font, PatternFill

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mathexpr import solve  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "google-forms-answer-keys-2026-12-09.xlsx"   # with the corrected Builder model
PRACTICE = ROOT / "data" / "m3-practice-papers-DRAFT.xlsx"
FINALS = ROOT / "data" / "m3-final-exams-DRAFT.xlsx"
HEAD = ["No.", "Section", "Question (as in the form)", "Answer type", "Choices", "Correct Answer", "Also accept", "To check", "Marks"]
YELLOW = PatternFill("solid", fgColor="FFF2B3")
GREY = PatternFill("solid", fgColor="E6E6E6")

# (tab number in the export, level, paper, suggested minutes).
PAPERS = [
    (2, "Beginner", "Revision 1", 30), (3, "Beginner", "Revision 2", 30), (4, "Beginner", "Model", 60),
    (6, "Mover", "Revision 1", 30), (5, "Mover", "Revision 2", 30), (7, "Mover", "Model", 60),
    (9, "Explorer", "Revision 1", 30), (10, "Explorer", "Revision 2", 30), (11, "Explorer", "Model", 60),
    (13, "Builder", "Revision 1", 30), (14, "Builder", "Revision 2", 30), (15, "Builder", "Model", 40),
    (17, "Master", "Revision 1", 30), (18, "Master", "Revision 2", 30), (19, "Master", "Model", 50),
    (21, "Challenger", "Revision 1", 30), (22, "Challenger", "Revision 2", 30), (23, "Challenger", "Model", 60),
]
CHALLENGER_FINAL = 24

# The school's peg key: 1 arrow, 2 hanger, 3 butterfly, 4 sailing boat, 5 shark (fish), 6 clown, 7 flag, 8 spider,
# 9 ice-cream, 10 dining plate. ⬆️ and [hanger] are shown with the school's arrow and hanger pictures
# (there is no hanger emoji: 🪝 is a hook, so the text says [hanger]).
PEGS = {"⬆️": 1, "[hanger]": 2, "🦋": 3, "⛵": 4, "🦈": 5, "🤡": 6, "🏁": 7, "🕷️": 8, "🍦": 9, "🍽️": 10}
PEG_NAMES = {1: "arrow", 2: "hanger", 3: "butterfly", 4: "boat", 5: "shark", 6: "clown", 7: "flag", 8: "spider", 9: "ice-cream", 10: "plate"}


def peg_sum(text):
    """'[hanger] + ⛵ − ⬆️' → (5, '2 + 4 − 1'). Checks the running total never goes below zero."""
    total, sign, parts = 0, 1, []
    for tok in text.split():
        if tok in ("+", "−", "-"): sign = 1 if tok == "+" else -1; parts.append(tok); continue
        v = PEGS[tok]; total += sign * v; parts.append(str(v))
        assert total >= 0, text
    return total, " ".join(parts)


def peg_question(text):
    total, working = peg_sum(text)
    return {"text": "Memory Maths: " + text, "answer": str(total),
            "note": f"New peg sum made for the website (the school asked): {working} = {total}."}


def school_peg(text):
    """A peg sum the school sent as pictures (the form's own question)."""
    total, working = peg_sum(text)
    return {"text": "Memory Maths: " + text, "answer": str(total),
            "note": f"The form's question, from the school's pictures (9 Dec): {working} = {total}."}


PICTURE = "picture needed: will be added when the school sends the pictures"
OVERRIDES = {
    # --- Beginner model
    (4, 32): {"type": "Short answer", "text": "Write the correct colour of the Girl. [drawing: girl]", "answer": "Pink",
              "accept": "magenta", "note": "The school: the question shows the girl; she is pink on the Memory Boost page."},
    (4, 33): {"hint": "drawings", "note": "Shown with the Memory Boost drawings (all in one colour)."},
    (4, 34): {"type": "MCQ", "text": "Select the correct order of these objects: Boy, Dinosaur, Elephant",
              "choices": "Boy, Dinosaur, Elephant | Dinosaur, Boy, Elephant | Elephant, Dinosaur, Boy | Dinosaur, Elephant, Boy",
              "answer": "Dinosaur, Boy, Elephant", "marks": 1,
              "note": "The school: the objects are Boy, Dinosaur and Elephant. Memory Boost order: dinosaur 5th, boy 7th, elephant 8th. "
                      "The form had a tick-box grid (marks not readable): made a 1-mark choice question. Please check."},
    # --- Mover
    (6, 22): {"type": "Short answer", "answer": "clock", "accept": "a clock | watch", "note": "Riddle: answer worked out (a clock)."},
    (6, 23): {"type": "Short answer", "answer": "elephant", "accept": "an elephant", "note": "E L E P H A N T."},
    (6, 24): {"choices": "Coffee cup | Handshake | Beach ball", "answer": "Handshake",
              "note": "Week 09 Memory Boost list (Bicycle … 9): the 7th object is the handshake; the other choices are the 6th and 8th."},
    (7, 26): {"type": "Teacher marks", "note": "Depends on the workbook list: the teacher marks it."},
    (7, 27): {"type": "Teacher marks", "note": "Depends on the workbook list: the teacher marks it."},
    # --- Explorer: Memory Maths are peg sums. The form's pictures weren't exported, so (as the school asked)
    #     these are new sums made with the same peg pictures; the answers are worked out by peg_sum().
    #     Explorer revision 2: the form's own peg sums, sent by the school as pictures (9 Dec).
    **{(10, n): school_peg(t) for n, t in zip((36, 37, 38, 39), (
        "🕷️ − ⛵ + 🏁 − 🍦 + 🦋 + 🍽️", "🤡 + 🦈 − 🕷️ + ⛵ + 🦋 − 🤡", "⬆️ + ⛵ + 🦋 + 🦈 + 🍦 + 🕷️ + 🤡",
        "🦋 + 🦋 + 🦋 + 🦋 + ⛵ + 🦈 − 🕷️"))},
    **{(11, n): peg_question(t) for n, t in zip((34, 35, 36, 37, 38), (
        "⬆️ + [hanger] + 🦋 + ⛵ + 🦈", "🍦 − 🏁 + 🍽️ − 🤡 + 🕷️", "🤡 + [hanger] − ⛵ + 🍦 − 🦋 + ⬆️",
        "🍽️ + 🕷️ − 🍦 + 🦈 − [hanger] + 🏁", "🦋 + ⛵ + 🦈 + 🤡 − 🍽️ + 🍦 − ⬆️"))},
    (9, 31): {"answer": "10000", "note": "Complement of 531 = 469; 469 × 11 = 5159; complement of 5159 = 4841; 5159 + 4841 = 10000."},
    (11, 28): {"answer": "5130", "note": "974 × 5 = 4870; complement = 5130."},
    # --- Builder revision 1
    # --- Builder model (corrected form, 9 Dec)
    (15, 48): {"text": "Find out the answer: 🏁 + 🍦 − 🦈 + 🤡 + 🕷️", "answer": "25",
               "note": "Peg pictures from the school's sheet: flag 7 + ice-cream 9 − fish 5 + clown 6 + spider 8 = 25."},
    (15, 51): {"choices": "Dinner | Train | Mars | Forest", "note": "Choices made from Journey System words used in the forms (confirmed by the school)."},
    (15, 52): {"choices": "Dinosaur | Diamond | Vegetables | Rain", "note": "Choices made from Journey System words used in the forms (confirmed by the school)."},
    (13, 31): {"answer": "Wrong", "note": "The form's key said 'May be correct'; the school confirmed it is Wrong."},
    (13, 38): {"text": "Find out the answer: 🦋 + 🕷️ − ⛵ + 🏁 − 🦈 + 🤡", "answer": "15",
               "note": "Peg sum from the school: 3 + 8 − 4 + 7 − 5 + 6 = 15."},
    # --- Builder revision 2 (word problems)
    (14, 22): {"answer": "639480", "note": "876 × 730 days."},
    (14, 28): {"answer": "24 R 2", "note": "218 ÷ 9 = 24 in each box, 2 left over."},
    (14, 29): {"answer": "16397.6", "note": "398 × 41.2 kg."},
    (14, 30): {"answer": "120000", "note": "9.6 × 12,500 kg."},
    (14, 31): {"answer": "620935", "note": "785 × 791."},
    (14, 32): {"answer": "373257", "note": "603 × 619."},
    (14, 33): {"answer": "262144", "note": "512 × 512 square metres."},
    (14, 34): {"answer": "66.4225", "note": "8.15 × 8.15 square metres."},
    (14, 35): {"type": "Teacher marks", "note": "Explain: Jack is right (the total really is 1661; Beejank says 'may be correct'). The teacher marks the reasoning."},
    (14, 36): {"answer": "478 R 7", "note": "3831 ÷ 8 = 478 each, 7 left over."},
    (14, 37): {"type": "Short answer", "answer": "Vegetables", "note": "Journey list: … Diamond, Dinosaur, Skating, Vegetables … (from Revision 1, Q36)."},
    # --- Master model
    (19, 35): {"answer": "8318.2", "note": "2.2 × 3781 litres."},
    (19, 36): {"answer": "254.881", "note": "5.17 × 49.3 litres."},
    (19, 37): {"answer": "286912.8", "note": "2872 × 99.9 kg."},
    (19, 38): {"answer": "3745.08", "note": "618 × 6.06 kg."},
    (19, 39): {"answer": "1531.62", "note": "381 × 4.02 litres."},
    (19, 45): {"type": "Short answer", "answer": "Fees", "accept": "fee", "note": "Answer from the school's sheet."},
    (19, 46): {"type": "Short answer", "answer": "Safe", "accept": "safely", "note": "Answer from the school's sheet."},
    (19, 47): {"type": "Short answer", "answer": "Interest", "note": "Answer from the school's sheet."},
    (19, 50): {"answer": "12", "note": "7200 ÷ 600 months."},
    # --- Challenger revisions and model
    (21, 35): {"answer": "562.5", "note": "7.5% of 7500."},
    (21, 36): {"answer": "36000", "note": "Flat interest: 12% of 100,000 × 3 years."},
    (22, 35): {"answer": "1386", "note": "9.9% of 14000."},
    (22, 36): {"answer": "168000", "note": "Loan 150,000 + 12% interest (18,000)."},
    (23, 38): {"answer": "5/4", "note": "2 − 3/8 × 2 = 2 − 3/4 = 5/4 = 1 1/4 pizzas. Please check (\"3/8 of 2 pizzas\")."},
    (23, 54): {"type": "Teacher marks", "note": "Depends on how the 3S jars are split in class: the teacher marks it."},
    (23, 56): {"answer": "510000", "note": "Flat interest: 8.5% of 10,00,000 × 6 years. Please check (flat, not reducing balance)."},
    (23, 58): {"type": "True / False", "choices": "True | False", "answer": "False", "note": "No answer in the form: saving first is better, so False. Please check."},
    (23, 60): {"answer": "12000", "note": "500 × 24 months."},
    # --- Challenger final
    (24, 34): {"answer": "66795", "note": "1 + 2 + … + 365 = 365 × 366 ÷ 2. Please check (365 days)."},
    (24, 35): {"answer": "5/11", "note": "1 − 6/11 litre."},
    (24, 37): {"answer": "34", "note": "442 ÷ 13 cm."},
    (24, 39): {"answer": "1533", "note": "School's method: add up to 84 (1534), then take away 1 = 1533."},
    (24, 40): {"answer": "9580", "note": "School's method: add up to 209 (9581), then take away 1 = 9580."},
    (24, 44): {"answer": "130", "note": "1571 ÷ 12 = 130 full packets (11 left over)."},
    (24, 45): {"answer": "76950", "note": "475 × 162."},
    (24, 46): {"answer": "38.4", "note": "√1474.56 metres."},
    (24, 48): {"type": "Teacher marks", "note": "Oasis: 1200 for the year; Tennex: 800 for six months. The teacher marks the choice and the reason."},
    (24, 49): {"answer": "4320", "note": "5000 − 750 − 250 = 4000; + 8% = 4320."},
    (24, 50): {"answer": "20800", "note": "200 × 104 weeks (52 weeks a year)."},
}

SECTION_PREFIX = re.compile(r"^(Abacus|Mind Abacus|Vedic Maths|Finger Abacus|Financial Literacy|Memory|Memory Booster)\s*:\s*", re.I)


def split_choices(text):
    s = str(text or "").strip()
    if not s: return []
    parts = s.split(" | ") if " | " in s else s.split("\n")
    return [p.strip() for p in parts if p.strip()]


def flatten(text):
    """Multi-line sums (Dot method, Beejank) → one line: '419 +360 +532'."""
    lines = [ln.strip() for ln in str(text).replace("\r", "").split("\n") if ln.strip() and not set(ln.strip()) <= set("-_")]
    return re.sub(r"\s+", " ", " ".join(lines)).strip()


def beejank(expr):
    """'233 +987 –657 +515 –192 = 868' → ('May be correct' | 'Wrong', real total)."""
    left, right = expr.split("=")
    total = solve(left)
    nums = re.findall(r"[+\-–−]?\s*\d+", left.replace(" ", ""))
    digit = lambda n: n % 9
    b = sum((-1 if s.strip().startswith(("-", "–", "−")) else 1) * digit(int(re.sub(r"\D", "", s))) for s in nums) % 9
    return ("May be correct" if b == digit(int(right.strip())) else "Wrong"), total


def convert(ws, tab):
    """Export tab → workbook rows [no, section, text, type, choices, answer, accept, note, marks, check?]."""
    rows, title, section, no = [], None, None, 0
    for r in ws.iter_rows(min_row=2, values_only=True):
        sec, qno, text, typ, marks, choices, correct = r[0], r[1], r[2], r[3], r[4], r[5], r[6]
        if title is None: title = sec
        text = "" if text is None else str(text).strip()
        if qno in (None, ""):
            m = re.match(r"^Text:\s*(.*)$", text)
            if m: section = m.group(1).strip()
            continue
        if text in ("Name", "Time") or typ == "TIME": continue
        sec = section if sec == title and section else sec
        m = SECTION_PREFIX.match(text)
        if m and (sec in (title, None) or sec.startswith("Answer all")):
            sec = m.group(1).title().replace("Maths", "Maths")
            text = text[m.end():].strip()
        elif m:
            text = text[m.end():].strip()
        o = OVERRIDES.get((tab, qno), {})
        text = o.get("text", text)
        row = {"section": sec, "text": text, "marks": o.get("marks", marks), "check": False, "note": o.get("note", ""), "accept": o.get("accept", "")}
        kind = o.get("type")
        if re.match(r"^Dot me(?:th|t)od", text, re.I):
            text = "Dot method: " + flatten(re.sub(r"^Dot me(?:th|t)od\s*:?", "", text, flags=re.I))
            row["text"] = text
        if re.match(r"^Verify (?:answer )?using Beejank", text, re.I):
            row["text"] = "Verify answer using Beejank: " + flatten(re.sub(r"^Verify (?:answer )?using Beejank\s*:?", "", text, flags=re.I))
            want, total = beejank(row["text"].split(":", 1)[1])
            kind, row["choices"], row["answer"] = "True / False", "May be correct | Wrong", o.get("answer") or str(correct or "").strip()
            stated = row["text"].split("=")[-1].strip()
            row["note"] = f"Beejank says '{want}' (the real total is {total})." + (" " + o["note"] if o.get("note") else "")
            if row["answer"] != want: row["check"], row["note"] = True, row["note"] + f" The form's key says '{row['answer']}'."
        elif kind == "Waiting for picture" or text in ("None", "") or (typ in ("Checkboxes", "Multiple choice", "Drop-down") and any(c.startswith("Option ") for c in split_choices(o.get("choices") or choices))):
            kind = "Waiting for picture"
            row["note"] = row["note"] or PICTURE
        elif typ in ("CHECKBOX_GRID", "Multiple-choice grid", "GRID") and not kind:
            kind, row["note"] = "Waiting for picture", row["note"] or PICTURE
        elif typ == "File upload":
            kind = "Upload"
        elif typ in ("Multiple choice", "Checkboxes", "Drop-down") or kind in ("True / False", "MCQ"):
            ch = split_choices(o.get("choices") or choices)
            ans = o.get("answer") or str(correct or "").strip()
            kind = kind or "MCQ"
            row["choices"], row["answer"] = " | ".join(ch), ans
            calc = solve(text)
            if calc is not None:
                norm = lambda s: re.sub(r"\s*;\s*", " R ", s.strip())
                if norm(ans) != calc and not (norm(ans).endswith(" R 0") and norm(ans)[:-4] == calc):
                    row["check"], row["note"] = True, f"Worked out: {calc}. The form's key says {ans}."
            if o.get("hint"): row["choices"] += f" ({o['hint']})"
            if not ans or ans not in ch:
                row["check"], row["note"] = True, (row["note"] + " No correct answer in the form." if not ans else row["note"])
        else:   # short answer
            if kind in ("Teacher marks",):
                pass
            elif kind == "Short answer":
                row["answer"] = o["answer"]
            elif "answer" in o:
                kind, row["answer"] = "Number", o["answer"]
            else:
                calc = solve(text)
                if calc is not None:
                    kind, row["answer"] = "Number", calc
                elif re.match(r"^\s*\d[\d,]*(?:\.\d+)?(?:\s|$)", str(correct or "")):   # the school typed a number answer
                    kind, row["answer"] = "Number", re.match(r"^\s*(\d[\d,]*(?:\.\d+)?)", str(correct)).group(1).replace(",", "")
                    row["note"] = row["note"] or f"Answer from the school's sheet: {correct}."
                elif choices:   # the school typed the answer in the export
                    kind, row["answer"] = "Short answer", str(choices).strip()
                else:
                    kind = "Teacher marks"
                    row["note"] = row["note"] or "Open answer: the teacher marks it."
        if "Please check" in row["note"] or "mistake" in row["note"]: row["check"] = True
        if kind == "Number" and re.match(r"^\s*[\d.]+\s*/\s*\d+\s*$", row["text"]):
            row["text"] = re.sub(r"\s*/\s*", " ÷ ", row["text"].strip())
        row["type"] = kind
        if kind != "Waiting for picture": no += 1
        row["no"] = no if kind != "Waiting for picture" else ""
        rows.append(row)
    return title, rows


def write_sheet(ws, rows):
    ws.append(HEAD)
    for c in ws[1]: c.font = Font(bold=True)
    for r in rows:
        ws.append([r["no"], r["section"], r["text"], r["type"], r.get("choices", ""), r.get("answer", ""), r.get("accept", ""), r["note"],
                   r["marks"] if r["marks"] not in (None, "") else ""])
        if r["check"]:
            for c in ws[ws.max_row]: c.fill = YELLOW
        elif r["type"] == "Waiting for picture":
            for c in ws[ws.max_row]: c.fill = GREY
    for col, w in zip("ABCDEFGHI", (5, 18, 60, 16, 40, 22, 16, 60, 7)):
        ws.column_dimensions[col].width = w
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "A2"


def main():
    src = openpyxl.load_workbook(SRC, data_only=True)
    tabs = {int(w.title.split(".")[0]): w for w in src.worksheets if w.title[0].isdigit()}

    wb = openpyxl.Workbook()
    rd = wb.active
    rd.title = "Read me"
    rd.append(["M3 Genius Program — practice papers (model exams and revision tests), from the Google Forms export"])
    rd.append(["Yellow = please check · Grey = waiting for a picture (left out of the app until the picture is added)"])
    rd.append(["Sums were worked out by the computer (tools/mathexpr.py); word problems by hand, with the working in 'To check'."])
    rd.append([])
    rd.append(["Sheet", "Level", "Paper", "Minutes", "Questions", "Marks", "Form total", "Waiting for picture", "To check"])
    for c in rd[5]: c.font = Font(bold=True)
    rd.column_dimensions["A"].width = 26
    for tab, level, paper, minutes in PAPERS:
        title, rows = convert(tabs[tab], tab)
        name = f"{level} {paper}"
        write_sheet(wb.create_sheet(name), rows)
        live = [r for r in rows if r["type"] != "Waiting for picture"]
        marks = sum(float(r["marks"] or 0) for r in live)
        form_total = sum(float(r["marks"] or 0) for r in rows)
        rd.append([name, level, paper, minutes, len(live), marks, form_total,
                   sum(r["type"] == "Waiting for picture" for r in rows), sum(r["check"] for r in rows)])
        print(f"{name:22} {len(live):3} questions {marks:5} marks  waiting {sum(r['type'] == 'Waiting for picture' for r in rows)}  check {sum(r['check'] for r in rows)}")
    wb.save(PRACTICE)
    print("wrote", PRACTICE.relative_to(ROOT))

    # Challenger final → the finals workbook (other levels untouched)
    title, rows = convert(tabs[CHALLENGER_FINAL], CHALLENGER_FINAL)
    fin = openpyxl.load_workbook(FINALS)
    if "Challenger" in fin.sheetnames: del fin["Challenger"]
    write_sheet(fin.create_sheet("Challenger"), rows)
    rd = fin["Read me"]
    lv_rows = {rd.cell(r, 1).value: r for r in range(1, rd.max_row + 1)}
    marks = sum(float(r["marks"] or 0) for r in rows)
    if "Challenger" not in lv_rows:
        at = lv_rows["All"]
        rd.insert_rows(at)
        lv_rows["Challenger"] = at
    r = lv_rows["Challenger"]
    for col, v in enumerate(["Challenger", len(rows), marks, "1 hour", sum(r_["check"] for r_ in rows)], 1):
        rd.cell(r, col).value = v
    tot = next(i for i in range(1, rd.max_row + 1) if rd.cell(i, 1).value == "All")
    levels = [i for i in range(6, tot)]
    for col in (2, 3, 5):
        rd.cell(tot, col).value = sum(rd.cell(i, col).value or 0 for i in levels)
    fin.save(FINALS)
    print(f"Challenger final: {len(rows)} questions, {marks} marks, check {sum(r_['check'] for r_ in rows)} → {FINALS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
