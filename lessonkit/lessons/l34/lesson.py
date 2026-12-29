"""Lesson 34 · Division by repeated 1s (script approved; clips: 'Division by repeated 1s', one file, four shots).

The first two sums are shown both ways (the base way, then the digit way); the rest use the digit way.
"""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE, GREEN
from lessons.divkit.steps import GroupDiv, DigitDiv
from lessons.divkit.slides import group_slide, digit_slide, check_slide, qtext, signed
from lessons.divkit.build import worked_cues
from lessons.divkit.words import ONES
from kit.captions import indian as commas

TITLE = ('Division by Repeated 1s', ['the base way', 'the digit way', 'like ÷11'])
TAG = "Division by repeated 1s"
QUICK = "[speaking quickly]"

# s1 opens by checking the clip's answer (5 lakh ÷ 1111 = 450 R 50), then teaches with 5,78,365 ÷ 111.
LINES = {
    "s1": Line("s1", "Tenex", "Watch! Four hundred and fifty times one thousand one hundred and eleven is four lakh ninety-nine thousand nine hundred and fifty. Add the fifty left over: five lakh. So I'm right! Now let me show you how, with another sum. Our school has five lakh seventy-eight thousand three hundred and sixty-five stickers to share among one hundred and eleven classes. How many does each class get? That's five lakh seventy-eight thousand three hundred and sixty-five divided by one hundred and eleven. There are two ways. First, the base way. One hundred and eleven is just above a hundred, so it's like dividing by a hundred and one, with pairs from the right. The complement: a hundred minus one hundred and eleven is minus eleven. Split it into pairs from the right: sixty-five, then eighty-three, then fifty-seven. The last group, sixty-five, goes after the line, for the remainder. Bring down fifty-seven. Fifty-seven times minus eleven is minus six hundred and twenty-seven. Eighty-three minus six hundred and twenty-seven is minus five hundred and forty-four. Too small! How many one hundred and elevens do we borrow? Cover the last two digits of five hundred and forty-four: five. Five times one hundred and eleven is five hundred and fifty-five. That covers five hundred and forty-four. Borrow five from the fifty-seven: it becomes fifty-two. Minus five hundred and forty-four plus five hundred and fifty-five is eleven. Drop down eleven. Eleven times minus eleven is minus one hundred and twenty-one. Sixty-five minus one hundred and twenty-one is minus fifty-six. Too small! How many one hundred and elevens do we borrow? Cover the last two digits of fifty-six: nothing is left, so borrow just one. Borrow one from the eleven: it becomes ten. Minus fifty-six plus one hundred and eleven is fifty-five. That's the remainder. Read the quotient: fifty-two, ten. That's five thousand two hundred and ten. Five lakh seventy-eight thousand three hundred and sixty-five divided by one hundred and eleven is five thousand two hundred and ten, remainder fifty-five! So each class gets five thousand two hundred and ten stickers, and fifty-five are left over.", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", 'Big multiplying, and borrowing five at once!'),
    "s3": Line("s3", "Tenex", 'Now the quick way, digit by digit, just like dividing by eleven. For eleven, we took away the digit before. For one hundred and eleven, take away the two digits before. The last two digits go after the line. Bring down five. Seven minus five is two. Eight minus five and two: eight minus seven is one. Three minus two and one: three minus three is zero. Now after the line, keep taking away. Six minus one and zero: six minus one is five. Five comes down. The remainder is fifty-five. So five lakh seventy-eight thousand three hundred and sixty-five divided by one hundred and eleven is five thousand two hundred and ten, remainder fifty-five! The same answer, with no big multiplying!'),
    "s4": Line("s4", "Teju", "Take away the two digits before. That's all!", tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, thirty-four lakh fifty-six thousand nine hundred and four divided by one thousand one hundred and eleven. The base way first. One thousand one hundred and eleven is above a thousand, so groups of three from the right. The complement: a thousand minus one thousand one hundred and eleven is minus one hundred and eleven. Split it into groups of three from the right: nine hundred and four, then four hundred and fifty-six, then three. The last group, nine hundred and four, goes after the line, for the remainder. Bring down three. Three times minus one hundred and eleven is minus three hundred and thirty-three. Four hundred and fifty-six minus three hundred and thirty-three is one hundred and twenty-three. Drop down one hundred and twenty-three. One hundred and twenty-three times minus one hundred and eleven is minus thirteen thousand six hundred and fifty-three. Nine hundred and four minus thirteen thousand six hundred and fifty-three is minus twelve thousand seven hundred and forty-nine. Too small! How many one thousand one hundred and elevens do we borrow? Cover the last three digits of twelve thousand seven hundred and forty-nine: twelve. Twelve times one thousand one hundred and eleven is thirteen thousand three hundred and thirty-two. That covers twelve thousand seven hundred and forty-nine. Borrow twelve from the one hundred and twenty-three: it becomes one hundred and eleven. Minus twelve thousand seven hundred and forty-nine plus thirteen thousand three hundred and thirty-two is five hundred and eighty-three. That's the remainder. Read the quotient: three, one hundred and eleven. That's three thousand one hundred and eleven. Thirty-four lakh fifty-six thousand nine hundred and four divided by one thousand one hundred and eleven is three thousand one hundred and eleven, remainder five hundred and eighty-three!"),
    "s6": Line("s6", "Saira", 'Cover the last three digits to see how many to borrow!'),
    "s7": Line("s7", "Tenex", "Now the same sum, the digit way. For one thousand one hundred and eleven, take away the three digits before. The last three digits go after the line. Bring down three. Four minus three is one. Five minus three and one: five minus four is one. Six minus three, one and one: six minus five is one. Now after the line, keep taking away. Nine minus one, one and one: nine minus three is six. Zero minus one and one: zero minus two is minus two. Four minus one is three. After the line it's ordinary borrowing: six, minus two and three. Borrow one from the six: it becomes five, and minus two plus ten is eight. The remainder is five hundred and eighty-three. So thirty-four lakh fifty-six thousand nine hundred and four divided by one thousand one hundred and eleven is three thousand one hundred and eleven, remainder five hundred and eighty-three!"),
    "s8": Line("s8", "Teju", 'Same answer again, and much easier!', tags=QUICK),
    "s9": Line("s9", "Tenex", 'Now, six lakh ninety-one thousand seven hundred and eighty-three divided by one hundred and eleven, the digit way. The last two digits go after the line. Bring down six. Nine minus six is three. One minus six and three: one minus nine? Too small! Borrow one from the three: it becomes two. Add eleven: one plus eleven is twelve, minus nine is three. Seven minus two and three: seven minus five is two. Now after the line, keep taking away. Eight minus three and two: eight minus five is three. Three minus two is one. The remainder is thirty-one. So six lakh ninety-one thousand seven hundred and eighty-three divided by one hundred and eleven is six thousand two hundred and thirty-two, remainder thirty-one!'),
    "s10": Line("s10", "Saira", 'Too small? Borrow one, and add eleven!'),
    "s11": Line("s11", "Tenex", 'Now, fifty-eight lakh ninety-two thousand nine hundred and sixty-eight divided by one thousand one hundred and eleven, the digit way. The last three digits go after the line. Bring down five. Eight minus five is three. Nine minus five and three: nine minus eight is one. Two minus five, three and one: two minus nine? Too small! Borrow one from the one: it becomes zero. Add eleven: two plus eleven is thirteen, minus nine is four. Now after the line, keep taking away. Nine minus three, zero and four: nine minus seven is two. Six minus zero and four: six minus four is two. Eight minus four is four. The remainder is two hundred and twenty-four. So fifty-eight lakh ninety-two thousand nine hundred and sixty-eight divided by one thousand one hundred and eleven is five thousand three hundred and four, remainder two hundred and twenty-four!'),
    "s12": Line("s12", "Teju", 'Three digits before, every time!', tags=QUICK),
    "s13": Line("s13", "Tenex", 'Now, two crore thirty-four lakh sixty-six thousand four hundred and thirty-four divided by eleven thousand one hundred and eleven, the digit way. The last four digits go after the line. Bring down two. Three minus two is one. Four minus two and one: four minus three is one. Six minus two, one and one: six minus four is two. Now after the line, keep taking away. Six minus two, one, one and two: six minus six is zero. Four minus one, one and two: four minus four is zero. Three minus one and two: three minus three is zero. Four minus two is two. The remainder is two. So two crore thirty-four lakh sixty-six thousand four hundred and thirty-four divided by eleven thousand one hundred and eleven is two thousand one hundred and twelve, remainder two!'),
    "s14": Line("s14", "Saira", 'Five ones: take away the four digits before!'),
    "s15": Line("s15", "Tenex", 'Now, two crore forty-five lakh seventy-seven thousand eight hundred and seventy-six divided by eleven thousand one hundred and eleven, the digit way. The last four digits go after the line. Bring down two. Four minus two is two. Five minus two and two: five minus four is one. Seven minus two, two and one: seven minus five is two. Now after the line, keep taking away. Seven minus two, two, one and two: seven minus seven is zero. Eight minus two, one and two: eight minus five is three. Seven minus one and two: seven minus three is four. Six minus two is four. The remainder is three hundred and forty-four. So two crore forty-five lakh seventy-seven thousand eight hundred and seventy-six divided by eleven thousand one hundred and eleven is two thousand two hundred and twelve, remainder three hundred and forty-four!'),
    "s16": Line("s16", "Teju", 'Dividing by one one one, one one one one, or one one one one one! The base way works, but the digit way is quicker. Count the ones. Take away one fewer digits before. The same number of digits, one fewer, go after the line. Too small? Borrow one from the digit before, and add eleven!', tags=QUICK),
    "s17": Line("s17", "Tenex", "Let's check five lakh seventy-eight thousand three hundred and sixty-five divided by one hundred and eleven. Five thousand two hundred and ten times one hundred and eleven: times a hundred is five lakh twenty-one thousand, times ten is fifty-two thousand one hundred, times one is five thousand two hundred and ten. Together, five lakh seventy-eight thousand three hundred and ten. Add the remainder, fifty-five: five lakh seventy-eight thousand three hundred and sixty-five. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, clip number) — as the actors say them, with 1111 classes
# (5,00,000 ÷ 1111 = 450 R 50).
CLIP_LINES = {
    "teju1": ("Teju", "Five lakh stickers for one thousand one hundred eleven classes?", "5 lakh stickers for 1111 classes?", 1),
    "tenex2": ("Tenex", "Four hundred and fifty per class, and fifty left!", "450 per class, and 50 left!", 2),
    "saira3": ("Saira", "Dividing by one one one one? How?", "Dividing by 1111? How?", 3),
    "tenex4": ("Tenex", "Easy! Come, I'll teach.", "Easy! Come, I'll teach.", 4),
}
assert divmod(500000, 1111) == (450, 50)
CLIP_TAGS = {"Teju": QUICK}

BASE = [GroupDiv(578365, 111, k=2, cover=True), GroupDiv(3456904, 1111, k=3, cover=True)]
DIGIT = [DigitDiv(578365, 3, first=True), DigitDiv(3456904, 4), DigitDiv(691783, 3), DigitDiv(5892968, 4),
         DigitDiv(23466434, 5), DigitDiv(24577876, 5)]
assert [(g.Q, g.R) for g in BASE] == [(5210, 55), (3111, 583)]
assert [(g.Q, g.R) for g in DIGIT] == [(5210, 55), (3111, 583), (6232, 31), (5304, 224), (2112, 2), (2212, 344)]


def sum_text(g):
    return "%s ÷ %s" % (commas(g.N), commas(g.D))


def base_rules(g):
    kw = {2: "pairs", 3: "groups of three"}[g.k]
    return [(None, "%s − %s = %s: %s" % (commas(g.B), commas(g.D), signed(g.c), kw), BLUE),
            (None, "times %s, then add to the next group" % signed(g.c), PURPLE),
            (None, "too small? cover digits, borrow, add %s" % commas(g.D), ORANGE)]


def digit_rules(g):
    many = {3: "two", 4: "three", 5: "four"}[g.n]
    return [(None, "take away the %s digits before" % many, BLUE),
            (None, "the last %s digits go after the line" % many, PURPLE),
            (None, "too small? borrow 1, add 11", ORANGE)]


BASE_HEAD = "THE BASE WAY"
DIGIT_HEAD = "THE DIGIT WAY · LIKE ÷11"


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    t0 = "Repeated 1s · %s · base way" % sum_text(BASE[0])
    assert 450 * 1111 + 50 == 500000
    story = [(None, "5 lakh stickers for 1111 classes: 450 each, 50 left?", "450 × 1111 + 50 = 5,00,000"),
             ("st2", "5,78,365 stickers to share among 111 classes.", "How many does each class get?")]
    scenes.append(Scene(t0, group_slide(BASE[0], t0, BASE_HEAD, base_rules(BASE[0]), story=story),
                        [L["s1"], L["s2"]], worked_cues(L["s1"], BASE[0], "That's five lakh seventy-eight") +
                        [("st2", "s1", "Our school has", "start")]))
    t1 = "%s · digit way" % sum_text(DIGIT[0])
    scenes.append(Scene(t1, digit_slide(DIGIT[0], t1, DIGIT_HEAD, digit_rules(DIGIT[0])), [L["s3"], L["s4"]],
                        worked_cues(L["s3"], DIGIT[0])))
    t2 = "Example 1 · %s · base way" % sum_text(BASE[1])
    scenes.append(Scene(t2, group_slide(BASE[1], t2, BASE_HEAD, base_rules(BASE[1])), [L["s5"], L["s6"]],
                        worked_cues(L["s5"], BASE[1])))
    t3 = "Example 1 · %s · digit way" % sum_text(DIGIT[1])
    scenes.append(Scene(t3, digit_slide(DIGIT[1], t3, DIGIT_HEAD, digit_rules(DIGIT[1])), [L["s7"], L["s8"]],
                        worked_cues(L["s7"], DIGIT[1])))
    for i, (a, b) in enumerate([("s9", "s10"), ("s11", "s12"), ("s13", "s14"), ("s15", None)], 2):
        g = DIGIT[i]
        tt = "Example %d · %s" % (i, sum_text(g))
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(tt, digit_slide(g, tt, DIGIT_HEAD, digit_rules(g)), lines, worked_cues(L[a], g)))
    items = ["Count the 1s", "Take away 1 fewer digits before", "1 fewer digits after the line",
             "Too small? Borrow 1, add 11"]
    sums = ["%s = %s" % (sum_text(g), qtext(g.Q, g.R)) for g in DIGIT]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Division by repeated 1s")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=26)
    scenes.append(Scene("Recap", recap, [L["s16"]],
                        [("item1", "s16", "Count the ones.", "start"),
                         ("item2", "s16", "Take away one fewer", "start"),
                         ("item3", "s16", "The same number of digits,", "start"),
                         ("item4", "s16", "Too small?", "start")]))
    g = DIGIT[0]
    rows = [("r1", "Multiply:", "5,210 × 111", BLUE),
            ("r2", "× 100:", "5,21,000", PURPLE),
            ("r3", "× 10:", "52,100", PURPLE),
            ("r4", "× 1:", "5,210", PURPLE),
            ("r5", "Together:", "5,78,310", BLUE),
            ("r6", "Add 55:", "5,78,365", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · %s" % sum_text(g), sum_text(g), qtext(g.Q, g.R), rows), [L["s17"]],
                        [("chk", "s17", None, "start"),
                         ("r1", "s17", "Five thousand two hundred and ten times", "start"),
                         ("r2", "s17", "times a hundred", "start"),
                         ("r3", "s17", "times ten", "start"),
                         ("r4", "s17", "times one", "start"),
                         ("r5", "s17", "Together,", "start"),
                         ("r6", "s17", "Add the remainder,", "start"),
                         ("ok", "s17", "The answer is right!", "start")]))
    end = EndCard("Dividing by 111, 1111 or 11111? Take away the digits before, like ÷11",
                  "Too small? Borrow one, add 11 · the last digits give the remainder")
    return scenes, end
