"""Builds the final-exam question bank for the app from the exam workbook.

    python3 tools/build_exams.py

Reads data/m3-final-exams-DRAFT.xlsx (one sheet per level: No., Section, Question, Answer type, Choices,
Correct Answer, Also accept, To check, Marks) and writes supabase/functions/exams/bank-finals.js.
Reads data/m3-practice-papers-DRAFT.xlsx (one sheet per model / revision paper, same columns; made by
tools/forms_to_workbook.py) and writes supabase/functions/exams/bank-practice.js.
Both files belong to the exams Edge Function: after a change, run  supabase functions deploy exams

Answer types in the workbook → in the app:
  Number            typed number (spaces, commas, $ / ₹ and units are ignored; remainders as 7 R 32)
  Short answer      typed words, small spelling slips accepted
  MCQ / True / False / Picture choice   tap one choice
  Fill in the blank one typed word
  Grid              a number for each letter of the grid
  Teacher marks     open answer saved for the teacher (also a fill-in-the-blank with no answer yet)
  Upload            work shown to the teacher (photos need the website)
  Waiting for picture  left out until the picture is added
Numbers can be fractions (31/24; the app also accepts 1 7/24).

Marks (column I): empty = 1 (Grid: 1 per letter), 0 = not marked.
The answer key stays on the server: the Edge Function marks the papers and sends children the questions only.
(In the bank files it is lightly scrambled, so it is not readable at a glance.)
"""
import base64
import hashlib
import json
import re
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "m3-final-exams-DRAFT.xlsx"
OUT = ROOT / "supabase" / "functions" / "exams" / "bank-finals.js"
PRACTICE_SRC = ROOT / "data" / "m3-practice-papers-DRAFT.xlsx"
PRACTICE_OUT = ROOT / "supabase" / "functions" / "exams" / "bank-practice.js"
PAPER_CODES = {"Model": "MO", "Revision 1": "R1", "Revision 2": "R2"}
SALT = "10x-exam"

# Pictures for "Picture choice" answers: the workbook's Memory Boost drawings (assets/exams/m3-beginner-*.png,
# all in one colour so colour questions give nothing away), emoji for anything else.
DRAWINGS = {n: f"assets/exams/m3-beginner-{n}.png" for n in
            ("bear", "pen", "peacock", "dog", "dinosaur", "phone", "man", "elephant", "cat", "girl")}
DRAWINGS["boy"] = DRAWINGS["man"]
EMOJI = {"peacock": "🦚", "man": "👨", "elephant": "🐘", "girl": "👧", "phone": "📱", "dinosaur": "🦖", "pen": "🖊️",
         "dog": "🐕", "cat": "🐈‍⬛", "bear": "🧸", "boy": "👦"}
COLOURS = {"brown": "#8b5a2b", "black": "#1e1e1e", "green": "#2fa84f", "grey": "#9aa0a6", "gray": "#9aa0a6",
           "purple": "#8e44ad", "red": "#e5484d", "blue": "#2f7fd8", "yellow": "#f5c518", "pink": "#f06aa8"}
MAZE = {"image": "assets/exams/m3-beginner-maze.webp",
        "colors": {"A": "#c45bc9", "B": "#3f8fe0", "C": "#e5832f", "D": "#d9493c", "E": "#4f9d3a"}}
FRUIT = {"jam": "🍯", "cookie": "🍪", "popcorn": "🍿"}
TYPES = {"Waiting for picture": None, "Number": "number", "Short answer": "short", "MCQ": "mcq", "True / False": "mcq", "Picture choice": "mcq",
         "Fill in the blank": "fill", "Grid": "grid", "Teacher marks": "teacher", "Upload": "upload"}


def scramble(obj):
    """JSON → XOR with SALT → base64 (decoded by supabase/functions/exams/marking.js)."""
    raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
    key = SALT.encode()
    return base64.b64encode(bytes(b ^ key[i % len(key)] for i, b in enumerate(raw))).decode()


def minutes(text):
    text = (text or "").lower()
    m = re.search(r"(\d+)\s*hour", text)
    if m: return int(m.group(1)) * 60
    m = re.search(r"(\d+)\s*min", text)
    return int(m.group(1)) if m else 60


def pretty(expr):
    """Display form: x → ×, ^2 → ², minus signs as −."""
    s = re.sub(r"(?<=[\d)\s])x(?=[\s\d(])", "×", expr)
    s = s.replace("^2", "²").replace(" -", " −").replace("+", "+ ").replace("−", "− ")
    s = re.sub(r"\s+", " ", s).replace("+ +", "+").strip()
    s = re.sub(r"([+−]) (\d)", r"\1 \2", s)
    return s


CHAIN = re.compile(r"^\s*\d+(?:\.\d+)?(?:\s*[+\-−]\s*\d+(?:\.\d+)?){2,}\s*$")
DIV = re.compile(r"^\s*[\d.]+(?:\^2|²)?\s*÷\s*\d+\s*$")


def build_question(level, row, paper=None):
    no, section, text, typ, choices, answer, accept, note, marks = (list(row) + [None] * 9)[:9]
    text = str(text).strip()
    drawing = re.search(r"\s*\[drawing:\s*(\w+)\]\s*$", text)     # "… [drawing: girl]" shows that drawing
    if drawing: text = text[:drawing.start()].strip()
    kind = TYPES[typ]
    qid = f"{level[:3].upper()}-{PAPER_CODES[paper]}-{int(no):02d}" if paper else f"{level[:3].upper()}{int(no):02d}"
    q = {"id": qid, "no": int(no), "section": section, "type": kind}
    key = {}
    answer = None if answer in (None, "") else str(answer).strip()
    # "any 2 of: Bharati / Bharathi, Krishna, Tirthaji / Tirtha": at least 2 parts of a name, any order, each
    # part with its own spellings (small slips are accepted too).
    parts = re.match(r"^any (\d+) of:\s*(.+)$", str(accept or "").strip(), re.I)
    accept = [] if parts else [a.strip() for a in str(accept or "").split("|") if a.strip()]

    if kind == "fill" and not answer:          # no agreed answer yet: the teacher marks it
        kind = q["type"] = "teacher"

    if kind == "number":
        q["view"] = "column" if CHAIN.match(text) else "line"
        if DIV.match(text) and re.fullmatch(r"\d+(?: R \d+)?", str(answer or "")): q["remainder"] = True
        m = re.match(r"^(Answer correctly|Memory Maths|Find out the answer|Dot method):\s*(.*)$", text)
        if m and re.search(r"[^\x00-⿿]|\[hanger\]", m.group(2)):   # peg pictures
            q["lead"], q["text"], q["view"] = m.group(1), m.group(2), "pictures"
        elif m and m.group(1) == "Dot method":
            q["lead"], q["text"] = "Dot method", pretty(m.group(2))
            q["view"] = "column" if CHAIN.match(m.group(2)) else "line"
        else:
            q["text"] = text if len(text) > 60 else pretty(text)
            if len(text) > 60: q["view"] = "word"
        key = {"a": answer, "ok": accept}
    elif kind == "mcq":
        hint = ""
        m = re.match(r"^(.*?)\s*\(([^)]*)\)\s*$", str(choices or ""))
        opts_text = m.group(1) if m else str(choices or "")
        if m: hint = m.group(2)
        opts = [o.strip() for o in opts_text.split("|") if o.strip()]
        out = []
        for o in opts:
            c = {"label": o}
            if "colour" in hint: c["color"] = COLOURS.get(o.lower())
            if "drawing" in hint:
                if o.lower() in DRAWINGS: c["img"] = DRAWINGS[o.lower()]
                else: c["emoji"] = EMOJI.get(o.lower())
            out.append(c)
        if "maze" in text:
            text = re.sub(r"\s*\(maze picture\)", "", text)
            q["image"] = MAZE["image"]
            for c in out: c["color"] = MAZE["colors"].get(c["label"])
        if "Find the value of each fruit" in text:
            clues = text.split(":", 1)[1]
            for word, e in FRUIT.items(): clues = re.sub(rf"\b{word}\b", f"{e} {word.capitalize()}", clues)
            q["clues"] = [c.strip() for c in clues.split(",")]
            text = "Find the value of each picture, then answer:"
        m = re.match(r"^(Verify answer using Beejank):\s*(.*)$", text)
        if m: q["lead"], text = m.group(1), pretty(m.group(2))
        q["text"], q["choices"] = text, out
        if typ == "True / False": q["tf"] = True
        key = {"a": answer, "ok": accept}
        assert answer in opts, (level, no, answer, opts)
    elif kind == "grid":
        m = re.match(r"^(.*?)\s*\((\d)\s*×\s*\d\s*grid:\s*(.*)\)\s*$", text)
        size, rows = int(m.group(2)), [r.split() for r in m.group(3).split("/")]
        assert len(rows) == size and all(len(r) == size for r in rows), (level, no, rows)
        q["text"], q["grid"], q["values"] = m.group(1), rows, list(range(1, size + 1))
        q["letters"] = [c for r in rows for c in r if c.isalpha()]
        key = {"a": dict((k, int(v)) for k, v in re.findall(r"([A-Z])\s*(\d)", answer))}
        assert sorted(key["a"]) == sorted(q["letters"]), (level, no)
    elif kind in ("short", "fill"):
        q["text"] = text
        key = {"a": answer, "ok": accept}
        if parts:
            key["need"] = int(parts.group(1))
            key["parts"] = [[w.strip() for w in p.split("/") if w.strip()] for p in parts.group(2).split(",")]
            assert 1 <= key["need"] <= len(key["parts"]), (level, no)
    else:  # teacher, upload
        q["text"] = text
        if kind == "upload":
            q["text"] = re.sub(r"\s*Upload the image\.?$", "", text)
            q["note"] = "Draw it on paper and show it to your teacher."

    if drawing: q["image"] = DRAWINGS[drawing.group(1).lower()]
    if marks in (None, ""):
        marks = len(q["letters"]) if kind == "grid" else 1
    q["marks"] = float(marks) if float(marks) % 1 else int(marks)
    if kind not in ("teacher", "upload"):
        if not key.get("a"):
            sys.exit(f"{level} question {no}: no correct answer in the workbook")
        q["k"] = scramble(key)
    return q


def sheet_questions(ws, level, paper=None):
    head = [c.value for c in ws[1]]
    assert head[:3] == ["No.", "Section", "Question (as in the form)"], head
    return [build_question(level, row, paper) for row in ws.iter_rows(min_row=2, values_only=True)
            if row[0] not in (None, "") and row[3] != "Waiting for picture"]


def sections_of(qs):
    out = []
    for q in qs:
        if q["section"] not in out: out.append(q["section"])
    return out


def build_practice():
    wb = openpyxl.load_workbook(PRACTICE_SRC, data_only=True)
    levels = {}
    for r in wb["Read me"].iter_rows(min_row=6, values_only=True):
        if not r or r[0] not in wb.sheetnames: continue
        sheet, level, paper, minutes = r[0], r[1], r[2], r[3]
        qs = sheet_questions(wb[sheet], level, paper)
        levels.setdefault(level, {})[paper] = {"minutes": int(minutes or 30), "sections": sections_of(qs), "questions": qs}
    body = json.dumps(levels, ensure_ascii=False, separators=(",", ":"))
    version = hashlib.sha1(body.encode()).hexdigest()[:8]
    PRACTICE_OUT.write_text(
        "// M3 Genius practice papers (model exams and revision tests). Made by tools/build_exams.py from\n"
        "// data/m3-practice-papers-DRAFT.xlsx: do not edit by hand.\n"
        f"export default {{\"program\":\"m3\",\"version\":\"{version}\",\"salt\":\"{SALT}\",\"levels\":{body}}};\n",
        encoding="utf-8")
    for level, papers in levels.items():
        for paper, p in papers.items():
            total = sum(q["marks"] for q in p["questions"])
            auto = sum(q["marks"] for q in p["questions"] if q["type"] not in ("teacher", "upload"))
            print(f"  {level:10} {paper:10} {len(p['questions']):3} questions  {total:3} marks ({auto} by the app)")
    print("wrote", PRACTICE_OUT.relative_to(ROOT), "version", version)


def main():
    wb = openpyxl.load_workbook(SRC, data_only=True)
    info = {}
    for r in wb["Read me"].iter_rows(values_only=True):
        if r and r[0] in wb.sheetnames and r[0] != "Read me":
            info[r[0]] = {"formPoints": r[2], "minutes": minutes(r[3])}
    levels = {}
    for name in wb.sheetnames[1:]:
        qs = sheet_questions(wb[name], name)
        sections = sections_of(qs)
        levels[name] = {"minutes": info.get(name, {}).get("minutes", 60), "formPoints": info.get(name, {}).get("formPoints"),
                        "sections": sections, "questions": qs}
    body = json.dumps(levels, ensure_ascii=False, separators=(",", ":"))
    version = hashlib.sha1(body.encode()).hexdigest()[:8]
    js = ("// M3 Genius final exams. Made by tools/build_exams.py from data/m3-final-exams-DRAFT.xlsx: do not edit by hand.\n"
          f"export default {{\"program\":\"m3\",\"version\":\"{version}\",\"salt\":\"{SALT}\",\"levels\":{body}}};\n")
    OUT.write_text(js, encoding="utf-8")
    for n, lv in levels.items():
        total = sum(q["marks"] for q in lv["questions"])
        auto = sum(q["marks"] for q in lv["questions"] if q["type"] not in ("teacher", "upload"))
        print(f"{n:9} {len(lv['questions']):3} questions  {total:3} marks ({auto} marked by the app)  form: {lv['formPoints']}  {lv['minutes']} min")
    print("wrote", OUT.relative_to(ROOT), "version", version)
    print("Practice papers:")
    build_practice()


if __name__ == "__main__":
    main()
