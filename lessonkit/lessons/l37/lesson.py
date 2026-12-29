"""Lesson 37 · Percentages (clips: four shots). Clip lines as the actors say them; script for approval."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE, GREEN
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.l37.pct import Pct
from lessons.l37.pslides import pct_slide

TITLE = ('Percentages', ['multiply as whole numbers', 'count the decimal places', 'add two for the percent'])
TAG = "Percentages"
QUICK = "[speaking quickly]"

LINES = {
    "s1": Line("s1", "Tenex", "Watch! Saira's plant was seventy-two centimetres tall, and it grew eleven point five three percent. How many centimetres did it grow? That's eleven point five three percent of seventy-two. Percent means divide by a hundred. So multiply the numbers as whole numbers, then count the decimal places, and add two more for the percent. Multiply seventy-two by one thousand one hundred and fifty-three, with criss-cross. Find each place from the left. Step one: seven times one is seven. Step two: seven times one, plus two times one: seven plus two is nine. Step three: seven times five, plus two times one: thirty-five plus two is thirty-seven. Step four: seven times three, plus two times five: twenty-one plus ten is thirty-one. Step five: two times three is six. Now carry the tens to the left, starting from the right. Six: write six. Thirty-one: write one, carry three. Thirty-seven plus three is forty: write zero, carry four. Nine plus four is thirteen: write three, carry one. Seven plus one is eight: write eight. So seventy-two times one thousand one hundred and fifty-three is eighty-three thousand and sixteen. Now count the decimal places: seventy-two has zero, eleven point five three has two, and percent adds two more. That's four. Put the point four places from the right: eight point three zero one six. The plant grew eight point three zero one six centimetres!", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", 'Multiply first, then count the decimals!'),
    "s3": Line("s3", "Tenex", "Now, four hundred and fifty-one percent of ninety-one point zero. Ninety-one point zero is just ninety-one. Multiply four hundred and fifty-one by ninety-one. Ninety-one ends in one, so use the ending-in-one trick. Put one zero before and after: zero, four, five, one, zero. Nine times four is thirty-six, plus the neighbour zero: thirty-six. Write three, six. Nine times five is forty-five, plus four: forty-nine. Write nine, and four on top of the six. Nine times one is nine, plus five: fourteen. Write four, and one on top of the nine. Nine times zero is zero, plus one: one. Write one. Now add the tops, from the left. Three. Six plus four is ten: write zero, and one more on the three, which becomes four. Nine plus one is ten: write zero, and one more on the zero, which becomes one. Four. One. Forty-one thousand and forty-one! Now count the decimal places: ninety-one has zero, four hundred and fifty-one has zero, and percent adds two more. That's two. Put the point two places from the right: four hundred and ten point four one."),
    "s4": Line("s4", "Teju", 'Ninety-one ends in one. A trick inside a trick!', tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, seventy-four percent of four point three eight. Multiply four hundred and thirty-eight by seventy-four, with criss-cross. Find each place from the left. Step one: four times seven is twenty-eight. Step two: four times four, plus three times seven: sixteen plus twenty-one is thirty-seven. Step three: three times four, plus eight times seven: twelve plus fifty-six is sixty-eight. Step four: eight times four is thirty-two. Now carry the tens to the left, starting from the right. Thirty-two: write two, carry three. Sixty-eight plus three is seventy-one: write one, carry seven. Thirty-seven plus seven is forty-four: write four, carry four. Twenty-eight plus four is thirty-two: write thirty-two. So four hundred and thirty-eight times seventy-four is thirty-two thousand four hundred and twelve. Now count the decimal places: four point three eight has two, seventy-four has zero, and percent adds two more. That's four. Put the point four places from the right: three point two four one two."),
    "s6": Line("s6", "Saira", 'Two decimals, plus two for percent: four!'),
    "s7": Line("s7", "Tenex", "Now, five hundred and forty-four percent of zero point three five six. Multiply three hundred and fifty-six by five hundred and forty-four, with criss-cross. Find each place from the left. Step one: three times five is fifteen. Step two: three times four, plus five times five: twelve plus twenty-five is thirty-seven. Step three: three times four, plus five times four, plus six times five: twelve plus twenty plus thirty is sixty-two. Step four: five times four, plus six times four: twenty plus twenty-four is forty-four. Step five: six times four is twenty-four. Now carry the tens to the left, starting from the right. Twenty-four: write four, carry two. Forty-four plus two is forty-six: write six, carry four. Sixty-two plus four is sixty-six: write six, carry six. Thirty-seven plus six is forty-three: write three, carry four. Fifteen plus four is nineteen: write nineteen. So three hundred and fifty-six times five hundred and forty-four is one lakh ninety-three thousand six hundred and sixty-four. Now count the decimal places: zero point three five six has three, five hundred and forty-four has zero, and percent adds two more. That's five. Put the point five places from the right: one point nine three six six four."),
    "s8": Line("s8", "Teju", 'Zero point three five six has three decimal places!', tags=QUICK),
    "s9": Line("s9", "Tenex", "Now, twelve point three percent of seventy-six point two. Multiply seven hundred and sixty-two by one hundred and twenty-three, with criss-cross. Find each place from the left. Step one: seven times one is seven. Step two: seven times two, plus six times one: fourteen plus six is twenty. Step three: seven times three, plus six times two, plus two times one: twenty-one plus twelve plus two is thirty-five. Step four: six times three, plus two times two: eighteen plus four is twenty-two. Step five: two times three is six. Now carry the tens to the left, starting from the right. Six: write six. Twenty-two: write two, carry two. Thirty-five plus two is thirty-seven: write seven, carry three. Twenty plus three is twenty-three: write three, carry two. Seven plus two is nine: write nine. So seven hundred and sixty-two times one hundred and twenty-three is ninety-three thousand seven hundred and twenty-six. Now count the decimal places: seventy-six point two has one, twelve point three has one, and percent adds two more. That's four. Put the point four places from the right: nine point three seven two six."),
    "s10": Line("s10", "Teju", "Percentages! Multiply the numbers as whole numbers: criss-cross, or a trick if there's a pattern. Count the decimal places in both numbers, add two for the percent, and put the point that many places from the right!", tags=QUICK),
    "s11": Line("s11", "Tenex", "Let's check eleven point five three percent of seventy-two. It's a bit more than eleven and a half percent. Ten percent of seventy-two is seven point two, one percent is zero point seven two, and half a percent is zero point three six. Seven point two plus zero point seven two plus zero point three six is eight point two eight. Our answer, eight point three zero one six, is a bit more. That makes sense!"),
}

# clip lines: (speaker, spoken text, caption, clip number), worded as the actors say them
CLIP_LINES = {
    "saira1": ("Saira", "My plant was seventy-two centimetres. It grew eleven point five three percent!",
               "My plant was 72 cm. It grew 11.53%!", 1),
    "tenex2": ("Tenex", "That's eight point three zero one six centimetres!", "That's 8.3016 cm!", 2),
    "teju3": ("Teju", "Percent with decimals? How?", "Percent with decimals? How?", 3),
    "tenex4": ("Tenex", "Multiply, then count the decimals!", "Multiply, then count the decimals!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [Pct('11.53', '72'), Pct('451', '91.0', 'end1', 91), Pct('74', '4.38'), Pct('544', '0.356'), Pct('12.3', '76.2')]
assert [p.ans for p in SUMS] == ['8.3016', '410.41', '3.2412', '1.93664', '9.3726']

HEAD = "PERCENT: MULTIPLY, THEN COUNT"


def rules(at=None):
    at = at or [None, None, None]
    return [(at[0], "multiply as whole numbers", BLUE),
            (at[1], "count the decimal places", ORANGE),
            (at[2], "+ 2 for the percent: place the point", PURPLE)]


def title(i):
    p = SUMS[i]
    return ("Example %d · %s%% of %s" % (i, p.p, p.a)) if i else "Percentages · %s%% of %s" % (p.p, p.a)


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("Saira's plant was 72 cm tall. It grew 11.53%.", "How many centimetres did it grow?")
    c = worked_cues(L["s1"], SUMS[0], "That's eleven point five three percent") + [
        ("rule1", "s1", "So multiply the numbers", "start"), ("rule2", "s1", "then count the decimal places,", "start"),
        ("rule3", "s1", "and add two more", "start")]
    scenes.append(Scene(title(0), pct_slide(SUMS[0], title(0), HEAD, rules(["rule1", "rule2", "rule3"]), story=story),
                        [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), pct_slide(SUMS[i], title(i), HEAD, rules()), lines, worked_cues(L[a], SUMS[i])))
    items = ["Multiply as whole numbers", "Criss-cross, or a trick", "Count the decimal places",
             "Add two for the percent, place the point"]
    sums = ["%s%% of %s = %s" % (p.p, p.a, p.ans) for p in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Percentages")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30)
    scenes.append(Scene("Recap", recap, [L["s10"]],
                        [("item1", "s10", "Multiply the numbers", "start"),
                         ("item2", "s10", "criss-cross, or a trick", "start"),
                         ("item3", "s10", "Count the decimal places", "start"),
                         ("item4", "s10", "add two for the percent,", "start")]))
    rows = [("r1", "10% of 72:", "7.2", BLUE),
            ("r2", "1%:", "0.72", BLUE),
            ("r3", "½%:", "0.36", BLUE),
            ("r4", "11½% of 72:", "8.28, so 8.3016 is a bit more", GREEN)]
    scenes.append(Scene("Check", check_slide("Check · 11.53% of 72", "11.53% of 72", "8.3016", rows,
                                             head="CHECK: ESTIMATE", ok_text="That makes sense!"), [L["s11"]],
                        [("chk", "s11", None, "start"),
                         ("r1", "s11", "Ten percent of seventy-two", "start"),
                         ("r2", "s11", "one percent is", "start"),
                         ("r3", "s11", "and half a percent", "start"),
                         ("r4", "s11", "Seven point two plus", "start"),
                         ("ok", "s11", "That makes sense!", "start")]))
    end = EndCard("Percent of a decimal? Multiply as whole numbers,",
                  "count the decimal places, add two, place the point")
    return scenes, end
