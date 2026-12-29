"""Lesson 35 · Division by a number near a base (clips: 'Division by around Base', one file, four shots).

The clips tell the story with 30,00,400 bricks (3,018 trucks, 508 left), so s1 works that sum.
The script's story sum, 31,11,588 ÷ 994, becomes Example 1 (it has the "too big" step).
"""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE, GREEN, RED
from lessons.divkit.steps import GroupDiv
from lessons.divkit.slides import group_slide, check_slide, qtext
from lessons.divkit.build import worked_cues
from kit.captions import indian as commas

TITLE = ('Division Near a Base', ['below the base: add', 'above the base: take away', 'too big? too small?'])
TAG = "Division near a base"
QUICK = "[speaking quickly]"

LINES = {
    "s1": Line("s1", "Tenex", "Watch! The factory sends thirty lakh four hundred bricks, nine hundred and ninety-four in each truck. How many trucks? Nine hundred and ninety-four is just below a thousand. So it's just like dividing by ninety-seven or ninety-eight, with groups of three. The complement: a thousand minus nine hundred and ninety-four is six. Split it into groups of three from the right: four hundred, then zero zero zero, then three. The last group, four hundred, goes after the line, for the remainder. Bring down three. Three times six is eighteen. Zero zero zero plus eighteen is eighteen. Write it as zero eighteen. Eighteen times six is one hundred and eight. Four hundred plus one hundred and eight is five hundred and eight. That's the remainder. Read the quotient: three, zero eighteen. That's three thousand and eighteen. Thirty lakh four hundred divided by nine hundred and ninety-four is three thousand and eighteen, remainder five hundred and eight!", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", 'Six times the group, then add. Just like ninety-four!'),
    "s3": Line("s3", "Tenex", "Now, thirty-one lakh eleven thousand five hundred and eighty-eight divided by nine hundred and ninety-four. The complement: a thousand minus nine hundred and ninety-four is six. Split it into groups of three from the right: five hundred and eighty-eight, then one hundred and eleven, then three. The last group, five hundred and eighty-eight, goes after the line, for the remainder. Bring down three. Three times six is eighteen. One hundred and eleven plus eighteen is one hundred and twenty-nine. Drop down one hundred and twenty-nine. One hundred and twenty-nine times six is seven hundred and seventy-four. Five hundred and eighty-eight plus seven hundred and seventy-four is one thousand three hundred and sixty-two. One thousand three hundred and sixty-two is bigger than nine hundred and ninety-four. One nine hundred and ninety-four fits. Add one to the one hundred and twenty-nine, making one hundred and thirty. One thousand three hundred and sixty-two minus nine hundred and ninety-four leaves three hundred and sixty-eight. That's the remainder. Read the quotient: three, one hundred and thirty. That's three thousand one hundred and thirty. Thirty-one lakh eleven thousand five hundred and eighty-eight divided by nine hundred and ninety-four is three thousand one hundred and thirty, remainder three hundred and sixty-eight!"),
    "s4": Line("s4", "Teju", 'Too big? Take out nine nine four, and add one to the left!', tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, one crore fifty-seven lakh thirty-two thousand three hundred and sixteen divided by nine thousand nine hundred and ninety-six. The complement: ten thousand minus nine thousand nine hundred and ninety-six is four. Split it into groups of four from the right: two thousand three hundred and sixteen, then one thousand five hundred and seventy-three. The last group, two thousand three hundred and sixteen, goes after the line, for the remainder. Bring down one thousand five hundred and seventy-three. One thousand five hundred and seventy-three times four is six thousand two hundred and ninety-two. Two thousand three hundred and sixteen plus six thousand two hundred and ninety-two is eight thousand six hundred and eight. That's the remainder. One crore fifty-seven lakh thirty-two thousand three hundred and sixteen divided by nine thousand nine hundred and ninety-six is one thousand five hundred and seventy-three, remainder eight thousand six hundred and eight!"),
    "s6": Line("s6", "Saira", 'Four zeros in ten thousand: groups of four!'),
    "s7": Line("s7", "Tenex", "Now, forty-five crore seventy-nine lakh fourteen thousand four hundred and thirty-four divided by ninety-nine thousand nine hundred and ninety-seven. The complement: a lakh minus ninety-nine thousand nine hundred and ninety-seven is three. Split it into groups of five from the right: fourteen thousand four hundred and thirty-four, then four thousand five hundred and seventy-nine. The last group, fourteen thousand four hundred and thirty-four, goes after the line, for the remainder. Bring down four thousand five hundred and seventy-nine. Four thousand five hundred and seventy-nine times three is thirteen thousand seven hundred and thirty-seven. Fourteen thousand four hundred and thirty-four plus thirteen thousand seven hundred and thirty-seven is twenty-eight thousand one hundred and seventy-one. That's the remainder. Forty-five crore seventy-nine lakh fourteen thousand four hundred and thirty-four divided by ninety-nine thousand nine hundred and ninety-seven is four thousand five hundred and seventy-nine, remainder twenty-eight thousand one hundred and seventy-one!"),
    "s8": Line("s8", "Teju", 'A lakh has five zeros: groups of five!', tags=QUICK),
    "s9": Line("s9", "Tenex", "Now, fourteen lakh thirty-three thousand eight hundred and twenty-eight divided by one thousand and two. The complement: a thousand minus one thousand and two is minus two. Split it into groups of three from the right: eight hundred and twenty-eight, then four hundred and thirty-three, then one. The last group, eight hundred and twenty-eight, goes after the line, for the remainder. Bring down one. One times minus two is minus two. Four hundred and thirty-three minus two is four hundred and thirty-one. Drop down four hundred and thirty-one. Four hundred and thirty-one times minus two is minus eight hundred and sixty-two. Eight hundred and twenty-eight minus eight hundred and sixty-two? Too small! So borrow one from the four hundred and thirty-one: it becomes four hundred and thirty. Add one thousand and two to the eight hundred and twenty-eight: one thousand and two plus eight hundred and twenty-eight is one thousand eight hundred and thirty, minus eight hundred and sixty-two is nine hundred and sixty-eight. That's the remainder. Read the quotient: one, four hundred and thirty. That's one thousand four hundred and thirty. Fourteen lakh thirty-three thousand eight hundred and twenty-eight divided by one thousand and two is one thousand four hundred and thirty, remainder nine hundred and sixty-eight!"),
    "s10": Line("s10", "Saira", "Above the base? Take away, and borrow if it's too small!"),
    "s11": Line("s11", "Tenex", "Now, sixteen lakh fifty-three thousand six hundred and nineteen divided by ten thousand and four. The complement: ten thousand minus ten thousand and four is minus four. Split it into groups of four from the right: three thousand six hundred and nineteen, then one hundred and sixty-five. The last group, three thousand six hundred and nineteen, goes after the line, for the remainder. Bring down one hundred and sixty-five. One hundred and sixty-five times minus four is minus six hundred and sixty. Three thousand six hundred and nineteen minus six hundred and sixty is two thousand nine hundred and fifty-nine. That's the remainder. Sixteen lakh fifty-three thousand six hundred and nineteen divided by ten thousand and four is one hundred and sixty-five, remainder two thousand nine hundred and fifty-nine!"),
    "s12": Line("s12", "Teju", 'Ten thousand and four: minus four!', tags=QUICK),
    "s13": Line("s13", "Tenex", "Now, thirty-one lakh forty-three thousand eight hundred and ninety divided by one thousand and five. The complement: a thousand minus one thousand and five is minus five. Split it into groups of three from the right: eight hundred and ninety, then one hundred and forty-three, then three. The last group, eight hundred and ninety, goes after the line, for the remainder. Bring down three. Three times minus five is minus fifteen. One hundred and forty-three minus fifteen is one hundred and twenty-eight. Drop down one hundred and twenty-eight. One hundred and twenty-eight times minus five is minus six hundred and forty. Eight hundred and ninety minus six hundred and forty is two hundred and fifty. That's the remainder. Read the quotient: three, one hundred and twenty-eight. That's three thousand one hundred and twenty-eight. Thirty-one lakh forty-three thousand eight hundred and ninety divided by one thousand and five is three thousand one hundred and twenty-eight, remainder two hundred and fifty!"),
    "s14": Line("s14", "Teju", "Dividing by a number near a base! Count the zeros in the base: that's the size of each group. Below the base, add the complement. Above the base, take it away. Too big? Take out the divisor. Too small? Borrow one. The last group gives the remainder!", tags=QUICK),
    "s15": Line("s15", "Tenex", "Let's check thirty lakh four hundred divided by nine hundred and ninety-four. Three thousand and eighteen times nine hundred and ninety-four: times a thousand is thirty lakh eighteen thousand, then take away six times three thousand and eighteen, that's eighteen thousand one hundred and eight. Thirty lakh eighteen thousand minus eighteen thousand one hundred and eight is twenty-nine lakh ninety-nine thousand eight hundred and ninety-two. Add the remainder, five hundred and eight: thirty lakh four hundred. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, clip number), worded as the actors say them
CLIP_LINES = {
    "saira1": ("Saira", "Thirty lakh four hundred bricks, nine hundred ninety-four on each truck.",
               "30,00,400 bricks, 994 on each truck.", 1),
    "teju2": ("Teju", "Nine nine four? That's hard!", "994? That's hard!", 2),
    "tenex3": ("Tenex", "Three thousand eighteen trucks, five hundred eight left!", "3018 trucks, 508 left!", 3),
    "tenex4": ("Tenex", "It's near a thousand. Easy!", "It's near a thousand. Easy!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [GroupDiv(3000400, 994), GroupDiv(3111588, 994), GroupDiv(15732316, 9996), GroupDiv(457914434, 99997),
        GroupDiv(1433828, 1002), GroupDiv(1653619, 10004), GroupDiv(3143890, 1005)]
assert [(g.Q, g.R) for g in SUMS] == [(3018, 508), (3130, 368), (1573, 8608), (4579, 28171), (1430, 968),
                                      (165, 2959), (3128, 250)]

HEAD = "NEAR A BASE: GROUPS FROM THE RIGHT"


def rules(g, at=None):
    at = at or [None, None, None]
    zeros = {3: "three", 4: "four", 5: "five"}[g.k]
    if g.c > 0:
        r2 = (at[1], "below the base: × %d, then add" % g.c, GREEN)
        r3 = (at[2], "too big? take out %s, +1 on the left" % commas(g.D), ORANGE)
    else:
        r2 = (at[1], "above the base: × %d, then take away" % -g.c, RED)
        r3 = (at[2], "too small? borrow 1, add %s" % commas(g.D), ORANGE)
    return [(at[0], "%s has %s zeros: groups of %d" % (commas(g.B), zeros, g.k), BLUE), r2, r3]


def sum_text(g):
    return "%s ÷ %s" % (commas(g.N), commas(g.D))


def title(i):
    return "Example %d · %s" % (i, sum_text(SUMS[i])) if i else "Near a base · %s" % sum_text(SUMS[0])


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("The factory sends 30,00,400 bricks, 994 in each truck.", "How many trucks?")
    c = worked_cues(L["s1"], SUMS[0], "How many trucks?") + [
        ("rule1", "s1", "with groups of three.", "start"), ("rule2", "s1", "Three times six", "start"),
        ("rule3", "s2", None, "start")]
    scenes.append(Scene(title(0), group_slide(SUMS[0], title(0), HEAD, rules(SUMS[0], ["rule1", "rule2", "rule3"]),
                                              story=story), [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", "s10"), ("s11", "s12"), ("s13", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), group_slide(SUMS[i], title(i), HEAD, rules(SUMS[i])), lines,
                            worked_cues(L[a], SUMS[i])))
    items = ["Count the zeros: group size", "Below the base: add", "Above the base: take away",
             "Too big? Take out · too small? Borrow", "Last group: the remainder"]
    sums = ["%s = %s" % (sum_text(g), qtext(g.Q, g.R)) for g in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Division near a base")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=24)
    scenes.append(Scene("Recap", recap, [L["s14"]],
                        [("item1", "s14", "Count the zeros", "start"),
                         ("item2", "s14", "Below the base,", "start"),
                         ("item3", "s14", "Above the base,", "start"),
                         ("item4", "s14", "Too big?", "start"),
                         ("item5", "s14", "The last group", "start")]))
    g = SUMS[0]
    rows = [("r1", "Multiply:", "3,018 × 994", BLUE),
            ("r2", "× 1000, take away:", "30,18,000 − 18,108", PURPLE),
            ("r3", "That's:", "29,99,892", BLUE),
            ("r4", "Add 508:", "30,00,400", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · %s" % sum_text(g), sum_text(g), qtext(g.Q, g.R), rows), [L["s15"]],
                        [("chk", "s15", None, "start"),
                         ("r1", "s15", "Three thousand and eighteen times", "start"),
                         ("r2", "s15", "times a thousand", "start"),
                         ("r3", "s15", "Thirty lakh eighteen thousand minus|is", "start"),
                         ("r4", "s15", "Add the remainder,", "start"),
                         ("ok", "s15", "The answer is right!", "start")]))
    end = EndCard("Dividing by 994, 9996 or 1005? Count the zeros in the base: that's the group size",
                  "Below the base: add · above the base: take away · the last group is the remainder")
    return scenes, end
