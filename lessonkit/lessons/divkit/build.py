"""Helpers that tie a worked sum to the approved line that says it."""
from kit.timeline import Line


def place(line: Line, worked):
    """Where the worked text sits inside the approved line: token marks {tag: (first, last)}."""
    txt = " ".join(line.tokens)
    gen = worked.text
    i = txt.find(gen)
    assert i >= 0, "%s: worked text not found in the approved line" % line.key
    assert txt.count(gen) == 1
    offset = len(txt[:i].split())
    return worked.token_marks(offset)


def worked_cues(line, worked, q_phrase=None):
    marks = place(line, worked)
    if hasattr(worked, "steps") and hasattr(worked, "g"):
        from lessons.divkit.steps import caption_subs
        line.cap_subs = getattr(line, "cap_subs", []) + caption_subs(worked)
    cues = [("q", line.key, q_phrase, "start")] if q_phrase is not None else [("q", line.key, None, "start")]
    for tag, (a, b) in marks.items():
        cues.append((tag, line.key, a, "start"))
    return cues
