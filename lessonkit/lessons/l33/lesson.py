"""Lesson 33 · Division by repeated 9s (script approved; clips: 'Division by repeated 9s', one file, four shots)."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE
from lessons.divkit.steps import GroupDiv
from lessons.divkit.slides import group_slide, check_slide, qtext
from lessons.divkit.build import worked_cues
from kit.captions import indian as commas

TITLE = ('Division by Repeated 9s', ['groups from the right', 'add to the next group', 'quotient & remainder'])
TAG = "Division by repeated 9s"
QUICK = "[speaking quickly]"

# The approved lines. s1 says "boxes" (the script had "packets") because the clip says "999 per box?".
LINES = {
    "s1": Line("s1", "Tenex", "Watch! The garden has two lakh fourteen thousand two hundred seeds, in boxes of nine hundred and ninety-nine. How many boxes? Dividing by nine hundred and ninety-nine is just like dividing by ninety-nine. A thousand has three zeros, so groups of three. The complement: a thousand minus nine hundred and ninety-nine is one. Split it into groups of three from the right: two hundred, then two hundred and fourteen. The last group, two hundred, goes after the line, for the remainder. Bring down two hundred and fourteen. Add it to the next group. Two hundred plus two hundred and fourteen is four hundred and fourteen. That's the remainder. Two lakh fourteen thousand two hundred divided by nine hundred and ninety-nine is two hundred and fourteen, remainder four hundred and fourteen!", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", 'Groups of three, because a thousand has three zeros!'),
    "s3": Line("s3", "Tenex", "Now, ninety-six lakh fifty-nine thousand seven hundred and twenty divided by nine hundred and ninety-nine. The complement: a thousand minus nine hundred and ninety-nine is one. Split it into groups of three from the right: seven hundred and twenty, then six hundred and fifty-nine, then nine. The last group, seven hundred and twenty, goes after the line, for the remainder. Bring down nine. Add it to the next group. Six hundred and fifty-nine plus nine is six hundred and sixty-eight. Drop down six hundred and sixty-eight. Add it to the next group. Seven hundred and twenty plus six hundred and sixty-eight is one thousand three hundred and eighty-eight. One thousand three hundred and eighty-eight is bigger than nine hundred and ninety-nine. One nine hundred and ninety-nine fits. Add one to the six hundred and sixty-eight, making six hundred and sixty-nine. One thousand three hundred and eighty-eight minus nine hundred and ninety-nine leaves three hundred and eighty-nine. That's the remainder. Read the quotient: nine, six hundred and sixty-nine. That's nine thousand six hundred and sixty-nine. Ninety-six lakh fifty-nine thousand seven hundred and twenty divided by nine hundred and ninety-nine is nine thousand six hundred and sixty-nine, remainder three hundred and eighty-nine!"),
    "s4": Line("s4", "Teju", 'Too big? Take out nine nine nine, and add one to the left!', tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, one crore seventy-six lakh sixty-three thousand one hundred and ninety-five divided by nine thousand nine hundred and ninety-nine. The complement: ten thousand minus nine thousand nine hundred and ninety-nine is one. Split it into groups of four from the right: three thousand one hundred and ninety-five, then one thousand seven hundred and sixty-six. The last group, three thousand one hundred and ninety-five, goes after the line, for the remainder. Bring down one thousand seven hundred and sixty-six. Add it to the next group. Three thousand one hundred and ninety-five plus one thousand seven hundred and sixty-six is four thousand nine hundred and sixty-one. That's the remainder. One crore seventy-six lakh sixty-three thousand one hundred and ninety-five divided by nine thousand nine hundred and ninety-nine is one thousand seven hundred and sixty-six, remainder four thousand nine hundred and sixty-one!"),
    "s6": Line("s6", "Saira", 'Nine nine nine nine: groups of four!'),
    "s7": Line("s7", "Tenex", "Now, five crore fifty-seven lakh forty-eight thousand three hundred and forty-three divided by nine thousand nine hundred and ninety-nine. The complement: ten thousand minus nine thousand nine hundred and ninety-nine is one. Split it into groups of four from the right: eight thousand three hundred and forty-three, then five thousand five hundred and seventy-four. The last group, eight thousand three hundred and forty-three, goes after the line, for the remainder. Bring down five thousand five hundred and seventy-four. Add it to the next group. Eight thousand three hundred and forty-three plus five thousand five hundred and seventy-four is thirteen thousand nine hundred and seventeen. Thirteen thousand nine hundred and seventeen is bigger than nine thousand nine hundred and ninety-nine. One nine thousand nine hundred and ninety-nine fits. Add one to the five thousand five hundred and seventy-four, making five thousand five hundred and seventy-five. Thirteen thousand nine hundred and seventeen minus nine thousand nine hundred and ninety-nine leaves three thousand nine hundred and eighteen. That's the remainder. Five crore fifty-seven lakh forty-eight thousand three hundred and forty-three divided by nine thousand nine hundred and ninety-nine is five thousand five hundred and seventy-five, remainder three thousand nine hundred and eighteen!"),
    "s8": Line("s8", "Teju", 'Just add the group again. So quick!', tags=QUICK),
    "s9": Line("s9", "Tenex", "Now, four crore fifty-six lakh twelve thousand three hundred and forty-five divided by ninety-nine thousand nine hundred and ninety-nine. The complement: a lakh minus ninety-nine thousand nine hundred and ninety-nine is one. Split it into groups of five from the right: twelve thousand three hundred and forty-five, then four hundred and fifty-six. The last group, twelve thousand three hundred and forty-five, goes after the line, for the remainder. Bring down four hundred and fifty-six. Add it to the next group. Twelve thousand three hundred and forty-five plus four hundred and fifty-six is twelve thousand eight hundred and one. That's the remainder. Four crore fifty-six lakh twelve thousand three hundred and forty-five divided by ninety-nine thousand nine hundred and ninety-nine is four hundred and fifty-six, remainder twelve thousand eight hundred and one!"),
    "s10": Line("s10", "Saira", 'Five nines? Groups of five!'),
    "s11": Line("s11", "Tenex", "Now, eight crore seventy-six lakh ninety-nine thousand eight hundred and seventy-six divided by ninety-nine thousand nine hundred and ninety-nine. The complement: a lakh minus ninety-nine thousand nine hundred and ninety-nine is one. Split it into groups of five from the right: ninety-nine thousand eight hundred and seventy-six, then eight hundred and seventy-six. The last group, ninety-nine thousand eight hundred and seventy-six, goes after the line, for the remainder. Bring down eight hundred and seventy-six. Add it to the next group. Ninety-nine thousand eight hundred and seventy-six plus eight hundred and seventy-six is one lakh seven hundred and fifty-two. One lakh seven hundred and fifty-two is bigger than ninety-nine thousand nine hundred and ninety-nine. One ninety-nine thousand nine hundred and ninety-nine fits. Add one to the eight hundred and seventy-six, making eight hundred and seventy-seven. One lakh seven hundred and fifty-two minus ninety-nine thousand nine hundred and ninety-nine leaves seven hundred and fifty-three. That's the remainder. Eight crore seventy-six lakh ninety-nine thousand eight hundred and seventy-six divided by ninety-nine thousand nine hundred and ninety-nine is eight hundred and seventy-seven, remainder seven hundred and fifty-three!"),
    "s12": Line("s12", "Teju", "Dividing by nine nine nine, nine nine nine nine, or nine nine nine nine nine! Count the nines: that's the size of each group, from the right. Bring down the first group, and add it to the next. Too big? Take out the divisor, and add one to the left. The last group gives the remainder!", tags=QUICK),
    "s13": Line("s13", "Tenex", "Let's check ninety-six lakh fifty-nine thousand seven hundred and twenty divided by nine hundred and ninety-nine. Times nine thousand six hundred and sixty-nine by nine hundred and ninety-nine: times by a thousand, then take away nine thousand six hundred and sixty-nine. Ninety-six lakh sixty-nine thousand minus nine thousand six hundred and sixty-nine is ninety-six lakh fifty-nine thousand three hundred and thirty-one. Add the remainder, three hundred and eighty-nine: ninety-six lakh fifty-nine thousand seven hundred and twenty. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, clip number) — worded as the actors say them
CLIP_LINES = {
    "saira1": ("Saira", "Two lakh fourteen thousand two hundred seeds.", "2,14,200 seeds.", 1),
    "teju2": ("Teju", "Nine hundred and ninety-nine per box?", "999 per box?", 2),
    "saira3": ("Saira", "Tenex, how many boxes?", "Tenex, how many boxes?", 3),
    "tenex4": ("Tenex", "Just like dividing by ninety-nine!", "Just like dividing by 99!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [GroupDiv(214200, 999), GroupDiv(9659720, 999), GroupDiv(17663195, 9999), GroupDiv(55748343, 9999),
        GroupDiv(45612345, 99999), GroupDiv(87699876, 99999)]
assert [(g.Q, g.R) for g in SUMS] == [(214, 414), (9669, 389), (1766, 4961), (5575, 3918), (456, 12801), (877, 753)]

HEAD = "REPEATED 9s: GROUPS FROM THE RIGHT"


def rules(g, at=None):
    at = at or [None, None, None]
    return [(at[0], "count the 9s: groups of %d" % g.k, BLUE),
            (at[1], "bring down, add to the next group", PURPLE),
            (at[2], "too big? take out %s, +1 on the left" % commas(g.D), ORANGE)]


def sum_text(g):
    return "%s ÷ %s" % (commas(g.N), commas(g.D))


def title(i):
    return "Example %d · %s" % (i, sum_text(SUMS[i])) if i else "Repeated 9s · %s" % sum_text(SUMS[0])


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("The garden has 2,14,200 seeds, in boxes of 999.", "How many boxes?")
    c = worked_cues(L["s1"], SUMS[0], "How many boxes?") + [
        ("rule1", "s1", "A thousand has three zeros", "start"), ("rule2", "s1", "Bring down", "start"),
        ("rule3", "s2", None, "start")]
    scenes.append(Scene(title(0), group_slide(SUMS[0], title(0), HEAD, rules(SUMS[0], ["rule1", "rule2", "rule3"]),
                                              story=story), [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", "s10"), ("s11", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), group_slide(SUMS[i], title(i), HEAD, rules(SUMS[i])), lines,
                            worked_cues(L[a], SUMS[i])))
    items = ["Count the 9s: group size", "Bring down, add to the next", "Too big? Take out, +1 left",
             "Last group: the remainder"]
    sums = ["%s = %s" % (sum_text(g), qtext(g.Q, g.R)) for g in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Division by repeated 9s")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=26)
    scenes.append(Scene("Recap", recap, [L["s12"]],
                        [("item1", "s12", "Count the nines:", "start"),
                         ("item2", "s12", "Bring down the first group,", "start"),
                         ("item3", "s12", "Too big?", "start"),
                         ("item4", "s12", "The last group", "start")]))
    g = SUMS[1]
    rows = [("r1", "Multiply:", "9,669 × 999", BLUE),
            ("r2", "× 1000, take away:", "96,69,000 − 9,669", PURPLE),
            ("r3", "That's:", "96,59,331", BLUE),
            ("r4", "Add 389:", "96,59,720", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · %s" % sum_text(g), sum_text(g), qtext(g.Q, g.R), rows), [L["s13"]],
                        [("chk", "s13", None, "start"),
                         ("r1", "s13", "Times nine thousand", "start"),
                         ("r2", "s13", "times by a thousand,", "start"),
                         ("r3", "s13", "Ninety-six lakh sixty-nine thousand minus|is", "start"),
                         ("r4", "s13", "Add the remainder,", "start"),
                         ("ok", "s13", "The answer is right!", "start")]))
    end = EndCard("Dividing by 999, 9999 or 99999? Groups from the right, as many digits as 9s",
                  "Bring down · add to the next group · the last group is the remainder")
    return scenes, end
