"""Lesson 38 · Factorise and multiply (clips: 'Factorise', one file, three shots; the third shot has two speakers)."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.l38.fac import Fac, fac_slide
from kit.captions import indian as commas

TITLE = ('Factorise and multiply', ['split the multiplier: two easy factors', '× the first', 'then × the second'])
TAG = "Factorise and multiply"
QUICK = "[speaking quickly]"

SUMS = [Fac(319, 56, 7, 8), Fac(718, 121, 11, 11),
        Fac(9218, 125, 25, 5, "one million, one hundred and fifty-two thousand, two hundred and fifty"),
        Fac(273, 495, 99, 5, "one hundred and thirty-five thousand, one hundred and thirty-five"),
        Fac(5243, 156, 12, 13, "eight hundred and seventeen thousand, nine hundred and eight")]
assert [s.ans for s in SUMS] == [17864, 86878, 1152250, 135135, 817908]

S1_PRE = ("Watch! Three hundred and nineteen students are going on a trip, and each pays fifty-six dollars. "
          "How much is that in all? That's three hundred and nineteen times fifty-six. Here's a trick: break the "
          "multiplier into two easy factors. Multiply by the first, then multiply that answer by the second.")
S1_END = "So the trip collects seventeen thousand eight hundred and sixty-four dollars!"


def _now(s):
    from lessons.divkit.words import indian
    return "Now, %s times %s." % (indian(s.a), indian(s.b))


LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, S1_END]), tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Fifty-six is seven times eight. Two easy steps!"),
    "s3": Line("s3", "Tenex", _now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Eleven times eleven: the eleven trick, twice!", tags=QUICK),
    "s5": Line("s5", "Tenex", _now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Twenty-five, then five. Both so easy!"),
    "s7": Line("s7", "Tenex", _now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Ninety-nine and five. I love that one!", tags=QUICK),
    "s9": Line("s9", "Tenex", _now(SUMS[4]) + " " + SUMS[4].text),
    "s10": Line("s10", "Teju", "Factorise and multiply! Break the multiplier into two easy factors. Multiply by the "
                               "first factor, then multiply that answer by the second!", tags=QUICK),
    "s11": Line("s11", "Tenex", "Let's check three hundred and nineteen times fifty-six with Beejank. Three hundred and "
                                "nineteen: cross out the nine, three plus one is four. Fifty-six: five plus six is "
                                "eleven, one plus one is two. Multiply them: four times two is eight. Now the answer, "
                                "seventeen thousand eight hundred and sixty-four: one plus seven plus eight plus six plus "
                                "four is twenty-six, two plus six is eight. Both are eight. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, raw shot file), worded as the actors say them.
# Shot 3 has two speakers, so it is cut in two at the pause (raw/s3.mov and raw/s4.mov).
CLIP_LINES = {
    "teju1": ("Teju", "Three hundred nineteen students pay fifty-six dollars each. Total?",
              "319 students pay $56 each. Total?", 1),
    "tenex2": ("Tenex", "Seventeen thousand eight hundred sixty-four dollars!", "$17,864!", 2),
    "saira3": ("Saira", "Times fifty-six? That's hard!", "Times 56? That's hard!", 3),
    "tenex4": ("Tenex", "Fifty-six is seven times eight!", "56 is 7 × 8!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

HEAD = "FACTORISE AND MULTIPLY"


def rules(at=None):
    at = at or [None, None, None]
    return [(at[0], "split the multiplier: two easy factors", BLUE),
            (at[1], "× the first factor", ORANGE),
            (at[2], "then × the second factor", PURPLE)]


def title(i):
    s = SUMS[i]
    return ("Example %d · %s × %d" if i else "Factorise · %s × %d") % ((i, commas(s.a), s.b) if i else (commas(s.a), s.b))


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("319 students pay $56 each for a trip.", "How much is that in all?")
    c = worked_cues(L["s1"], SUMS[0], "That's three hundred and nineteen times fifty-six.") + [
        ("rule1", "s1", "break the multiplier", "start"), ("rule2", "s1", "Multiply by the first,", "start"),
        ("rule3", "s1", "then multiply that answer", "start")]
    scenes.append(Scene(title(0), fac_slide(SUMS[0], title(0), HEAD, rules(["rule1", "rule2", "rule3"]), story=story),
                        [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), fac_slide(SUMS[i], title(i), HEAD, rules()), lines, worked_cues(L[a], SUMS[i])))
    items = ["Break the multiplier into two easy factors", "Multiply by the first factor",
             "Multiply that answer by the second"]
    sums = ["%s × %d = %s" % (commas(s.a), s.b, commas(s.ans)) for s in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Factorise and multiply")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30)
    scenes.append(Scene("Recap", recap, [L["s10"]],
                        [("item1", "s10", "Break the multiplier", "start"),
                         ("item2", "s10", "Multiply by the first", "start"),
                         ("item3", "s10", "then multiply that answer", "start")]))
    rows = [("r1", "319:", "cross out 9: 3 + 1 = 4", BLUE),
            ("r2", "56:", "5 + 6 = 11 → 2", BLUE),
            ("r3", "4 × 2:", "8", PURPLE),
            ("r4", "17,864:", "1 + 7 + 8 + 6 + 4 = 26 → 8", BLUE),
            ("r5", "Both are:", "8", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · 319 × 56 with Beejank", "319 × 56", "17,864", rows,
                                             head="CHECK: BEEJANK (DIGIT SUMS)"), [L["s11"]],
                        [("chk", "s11", None, "start"),
                         ("r1", "s11", "Three hundred and nineteen: cross", "start"),
                         ("r2", "s11", "Fifty-six: five plus", "start"),
                         ("r3", "s11", "Multiply them:", "start"),
                         ("r4", "s11", "Now the answer,", "start"),
                         ("r5", "s11", "Both are eight.", "start"),
                         ("ok", "s11", "The answer is right!", "start")]))
    end = EndCard("Factorise and multiply: split the multiplier into two easy factors",
                  "× the first, then × the second")
    return scenes, end
