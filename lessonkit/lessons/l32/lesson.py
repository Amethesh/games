"""Lesson 32 · Complex fractions (script approved; clips: 'Complex Fraction' S1-S4)."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from .cfrac import CSum, work_slide, check_slide

TITLE = ('Complex Fractions', ['fractions on top & bottom', 'criss-cross', 'simplest form'])
TAG = "Complex fractions"
QUICK = "[speaking quickly]"

LINES = {
    "s1": Line("s1", "Tenex", "Watch! Teju found this on the board: two over three plus four over seven, all divided by one over three minus five over seven. It looks scary, but look at the denominators. Three and seven on top, three and seven at the bottom. The same! So just criss-cross: numerator times the other denominator, plus or minus, denominator times the other numerator. Do the top, then the bottom. We don't need three times seven at all: it's the same on top and at the bottom, so it cancels. Top: two times seven plus three times four: fourteen plus twelve is twenty-six. Bottom: one times seven minus three times five: seven minus fifteen is minus eight. So minus twenty-six over eight. Simplify: minus thirteen over four. That's minus three whole one over four.", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "The three times sevens cancel. No need to work them out!"),
    "s3": Line("s3", "Tenex", "Now, one over two plus two over five, all divided by three over two minus one over five. The denominators are two and five, top and bottom. Criss-cross. Top: one times five plus two times two: five plus four is nine. Bottom: three times five minus two times one: fifteen minus two is thirteen. So nine over thirteen."),
    "s4": Line("s4", "Teju", "Criss-cross the top, criss-cross the bottom!", tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, three over four plus one over three, all divided by five over four minus one over three. The denominators are four and three, top and bottom. Criss-cross. Top: three times three plus four times one: nine plus four is thirteen. Bottom: five times three minus four times one: fifteen minus four is eleven. So thirteen over eleven. That's one whole two over eleven."),
    "s6": Line("s6", "Saira", "Even with a minus on top, it works!"),
    "s7": Line("s7", "Tenex", "Now, five over six minus one over four, all divided by one over six plus three over four. The denominators are six and four, top and bottom. Criss-cross. Top: five times four minus six times one: twenty minus six is fourteen. Bottom: one times four plus six times three: four plus eighteen is twenty-two. So fourteen over twenty-two. Simplify: seven over eleven."),
    "s8": Line("s8", "Teju", "A complex fraction with the same denominators on top and at the bottom? Criss-cross the top, criss-cross the bottom. The denominators cancel, so leave them out. Then simplify!", tags=QUICK),
    "s9": Line("s9", "Tenex", "Let's check one over two plus two over five, divided by three over two minus one over five, the long way. Top: one over two plus two over five is nine over ten. Bottom: three over two minus one over five is thirteen over ten. Nine over ten divided by thirteen over ten: the tens cancel, and we get nine over thirteen. The same answer!"),
}

# clip lines: (speaker, spoken text, caption, clip number) — worded as the actors say them
CLIP_LINES = {
    "teju1": ("Teju", "Look at this scary fraction on the board!", "Look at this scary fraction on the board!", 1),
    "tenex2": ("Tenex", "It's minus thirteen over four!", "It's −13/4!", 2),
    "saira3": ("Saira", "Minus? How did you get that?", "Minus? How did you get that?", 3),
    "tenex4": ("Tenex", "Criss-cross the top number, then the bottom!", "Criss-cross the top number, then the bottom!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [CSum(2, 3, "+", 4, 7, 1, "-", 5), CSum(1, 2, "+", 2, 5, 3, "-", 1),
        CSum(3, 4, "+", 1, 3, 5, "-", 1), CSum(5, 6, "-", 1, 4, 1, "+", 3)]
assert [s.ans for s in SUMS] == ["−13/4", "9/13", "13/11", "7/11"]
assert [(s.P, s.Q) for s in SUMS] == [(26, -8), (9, 13), (13, 11), (14, 22)]


def ex_cues(k, topx, topv, botx, botv, ans, extra=()):
    return [("q", k, "Now,", "start"), ("den", k, "The denominators are", "start"),
            ("top", k, "Criss-cross.|Top:", "start"), ("topx", k, topx, "start"), ("topv", k, topv, "end"),
            ("bot", k, "Criss-cross.|Bottom:", "start"), ("botx", k, botx, "start"), ("botv", k, botv, "end"),
            ("ans", k, ans, "start")] + list(extra)


def title(i):
    return "Example %d · %s" % (i, SUMS[i].text) if i else "Complex fractions · %s" % SUMS[0].text


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("Teju found this scary fraction on the board:", SUMS[0].text)
    c1 = [("q", "s1", "two over three plus four", "start"),
          ("den", "s1", "look at the denominators.", "start"),
          ("rule1", "s1", "numerator times the other denominator,", "start"),
          ("rule2", "s1", "Do the top, then the bottom.", "start"),
          ("rule3", "s1", "We don't need", "start"),
          ("cancel", "s1", "We don't need", "start"),
          ("top", "s1", "Top: two times seven", "start"),
          ("topx", "s1", "fourteen plus twelve", "start"),
          ("topv", "s1", "fourteen plus twelve is twenty-six.", "end"),
          ("bot", "s1", "Bottom: one times seven", "start"),
          ("botx", "s1", "seven minus fifteen", "start"),
          ("botv", "s1", "seven minus fifteen is minus eight.", "end"),
          ("div", "s1", "Simplify:", "start"),
          ("ans", "s1", "Simplify:|minus thirteen over four.", "start"),
          ("mixed", "s1", "That's minus three whole", "start")]
    scenes.append(Scene(title(0), work_slide(SUMS[0], title(0), story=story, rules_from_start=False),
                        [L["s1"], L["s2"]], c1))
    scenes.append(Scene(title(1), work_slide(SUMS[1], title(1)), [L["s3"], L["s4"]],
                        ex_cues("s3", "five plus four", "five plus four is nine.", "fifteen minus two",
                                "fifteen minus two is thirteen.", "So nine over thirteen.")))
    scenes.append(Scene(title(2), work_slide(SUMS[2], title(2)), [L["s5"]],
                        ex_cues("s5", "nine plus four", "nine plus four is thirteen.", "fifteen minus four",
                                "fifteen minus four is eleven.", "So thirteen over eleven.",
                                [("mixed", "s5", "That's one whole", "start")])))
    # Saira's "Even with a minus on top" follows Example 3, the one with a minus on top
    scenes.append(Scene(title(3), work_slide(SUMS[3], title(3)), [L["s7"], L["s6"]],
                        ex_cues("s7", "twenty minus six", "twenty minus six is fourteen.", "four plus eighteen",
                                "four plus eighteen is twenty-two.", "Simplify:|seven over eleven.",
                                [("div", "s7", "Simplify:", "start")])))
    items = ["Criss-cross the top", "Criss-cross the bottom", "Denominators cancel, simplify"]
    sums = ["%s = %s" % (s.text.replace(" ", ""), s.ans) for s in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Complex fractions")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30)
    scenes.append(Scene("Recap", recap, [L["s8"]],
                        [("item1", "s8", "Criss-cross the top,", "start"),
                         ("item2", "s8", "criss-cross the bottom.", "start"),
                         ("item3", "s8", "The denominators cancel,", "start")]))
    scenes.append(Scene("Check", check_slide(SUMS[1], "Check · %s" % SUMS[1].text), [L["s9"]],
                        [("chk", "s9", None, "start"),
                         ("row1", "s9", "the long way.|Top:", "start"),
                         ("row2", "s9", "Bottom:", "start"),
                         ("row3", "s9", "Nine over ten divided by", "start"),
                         ("tens", "s9", "the tens cancel,", "start"),
                         ("ok", "s9", "we get nine over thirteen.", "start")]))
    end = EndCard("Same denominators on top and at the bottom? Criss-cross each row",
                  "The denominators cancel · then simplify")
    return scenes, end
