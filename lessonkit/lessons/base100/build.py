"""One builder for both base-100 lessons (above / below): clips, title card, worked sums, recap, Beejank check."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, GREEN, RED, PURPLE, ORANGE
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.base100.b100 import b100_slide


def rules(above, at=None):
    at = at or [None, None, None]
    col = GREEN if above else RED
    if above:
        txt = ["how much more than 100?", "cross-add → left part", "× the extras → 2 digits"]
    else:
        txt = ["how much less than 100?", "cross-subtract → left part", "× the differences → 2 digits"]
    return [(at[0], txt[0], BLUE), (at[1], txt[1], col), (at[2], txt[2], PURPLE)]


def build_lesson(m, clip_videos=None):
    """m: the lesson module (SUMS, LINES, CLIP_LINES, CLIP_TAGS, TITLE, TAG, HEAD, STORY, Q_PHRASE, RULE_CUES,
    RECAP_ITEMS, RECAP_CUES, CHECK, END)."""
    L = m.LINES
    above = m.SUMS[0].above
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in m.CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=m.CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, m.TAG))
    scenes.append(TitleCard(m.TITLE[0], m.TITLE[1], scenes[-1]))

    def title(i):
        s = m.SUMS[i]
        return ("Example %d · %d × %d" % (i, s.a, s.b)) if i else ("%s · %d × %d" % (m.TAG, s.a, s.b))
    c = worked_cues(L["s1"], m.SUMS[0], m.Q_PHRASE) + [
        ("rule%d" % (k + 1), "s1", ph, "start") for k, ph in enumerate(m.RULE_CUES)]
    scenes.append(Scene(title(0), b100_slide(m.SUMS[0], title(0), m.HEAD, rules(above, ["rule1", "rule2", "rule3"]),
                                             story=m.STORY), [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8")]
    for i, (a, b) in enumerate(pairs, 1):
        scenes.append(Scene(title(i), b100_slide(m.SUMS[i], title(i), m.HEAD, rules(above)), [L[a], L[b]],
                            worked_cues(L[a], m.SUMS[i])))
    sums = ["%d × %d = %s" % (s.a, s.b, "{:,}".format(s.ans)) for s in m.SUMS]
    items = m.RECAP_ITEMS

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · " + m.TAG)
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=34)
    scenes.append(Scene("Recap", recap, [L["s9"]],
                        [("item%d" % (k + 1), "s9", ph, "start") for k, ph in enumerate(m.RECAP_CUES)]))
    title_c, pill_l, pill_r, rows, row_cues = m.CHECK
    scenes.append(Scene("Check", check_slide(title_c, pill_l, pill_r, rows, head="CHECK: BEEJANK (DIGIT SUMS)"),
                        [L["s10"]],
                        [("chk", "s10", None, "start")] + [(r[0], "s10", ph, "start") for r, ph in zip(rows, row_cues)]
                        + [("ok", "s10", "The answer is right!", "start")]))
    return scenes, EndCard(*m.END)
