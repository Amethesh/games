"""One builder for the three repeated-9s lessons: clips, title card, worked sums, recap, Beejank check."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.divkit.words import indian
from lessons.nines.n9 import n9_slide


def now(s):
    return "Now, %s times %s." % (indian(s.a), indian(s.b))


def build_lesson(m, clip_videos=None):
    L = m.LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in m.CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=m.CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, m.TAG))
    scenes.append(TitleCard(m.TITLE[0], m.TITLE[1], scenes[-1]))

    slide = getattr(m, "SLIDE", n9_slide)
    label = getattr(m, "LABEL", lambda s: "%d × %d" % (s.a, s.b))

    def title(i):
        return "%s · Ex %d · %s" % (m.SHORT, i + 1, label(m.SUMS[i]))
    for i, s in enumerate(m.SUMS):
        a, b = "s%d" % (2 * i + 1), "s%d" % (2 * i + 2)
        scenes.append(Scene(title(i), slide(s, title(i), m.STORY if i == 0 else None), [L[a], L[b]],
                            worked_cues(L[a], s, m.Q_PHRASE if i == 0 else None)))
    n = len(m.SUMS)
    rk, ck = "s%d" % (2 * n + 1), "s%d" % (2 * n + 2)
    sums = ["%s = %s" % (label(s), "{:,}".format(s.ans)) for s in m.SUMS]
    items = m.RECAP_ITEMS

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · " + m.TAG)
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30 if n > 4 else 34)
    scenes.append(Scene("Recap", recap, [L[rk]],
                        [("item%d" % (k + 1), rk, ph, "start") for k, ph in enumerate(m.RECAP_CUES)]))
    title_c, pill_l, pill_r, rows, row_cues = m.CHECK
    scenes.append(Scene("Check", check_slide(title_c, pill_l, pill_r, rows, head="CHECK: BEEJANK (DIGIT SUMS)"),
                        [L[ck]],
                        [("chk", ck, None, "start")] + [(r[0], ck, ph, "start") for r, ph in zip(rows, row_cues)]
                        + [("ok", ck, "The answer is right!", "start")]))
    return scenes, EndCard(*m.END)
