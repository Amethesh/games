"""Lesson 31 · Multiplying and dividing fractions (script approved; clips: Fraction_x S1-S4)."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from .frac import Sum, work_slide, recap_slide, check_slide

TITLE = ('Multiplying & Dividing Fractions', ['top × top, bottom × bottom', '÷: cross multiply', 'simplest form'])
TAG = "Multiplying and dividing fractions"
QUICK = "[speaking quickly]"

LINES = {
    "s1": Line("s1", "Tenex", "Watch! Three quarters of our school garden grows vegetables, and eight ninths of the vegetables are tomatoes. What part of the garden is tomatoes? That's three over four times eight over nine. Multiplying fractions is simple: top times top, and bottom times bottom. Then simplify. Top times top: three times eight is twenty-four. Bottom times bottom: four times nine is thirty-six. So twenty-four over thirty-six. Now simplify: the HCF of twenty-four and thirty-six is twelve. Divide both by twelve: two over three. So two thirds of the garden is tomatoes!", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Top times top, bottom times bottom!"),
    "s3": Line("s3", "Tenex", "Now, five over six times nine over ten. Top times top: five times nine is forty-five. Bottom times bottom: six times ten is sixty. So forty-five over sixty. Now simplify: the HCF of forty-five and sixty is fifteen. Divide both by fifteen: three over four."),
    "s4": Line("s4", "Teju", "And the HCF makes it simple!", tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, four over seven times fourteen over fifteen. Top times top: four times fourteen is fifty-six. Bottom times bottom: seven times fifteen is one hundred and five. So fifty-six over one hundred and five. Now simplify: the HCF of fifty-six and one hundred and five is seven. Divide both by seven: eight over fifteen."),
    "s6": Line("s6", "Saira", "Fourteen and seven share a seven. Nice!"),
    "s7": Line("s7", "Tenex", "Now dividing. To divide fractions, cross-multiply: the top of the first times the bottom of the second goes on top, and the bottom of the first times the top of the second goes below. Then simplify. Two over three divided by four over nine. Cross-multiply. Two times nine is eighteen: that goes on top. Three times four is twelve: that goes below. So eighteen over twelve. Now simplify: the HCF of eighteen and twelve is six. Divide both by six: three over two. That's one whole one over two."),
    "s8": Line("s8", "Teju", "Dividing? Just cross-multiply!", tags=QUICK),
    "s9": Line("s9", "Tenex", "Now, five over eight divided by fifteen over sixteen. Cross-multiply. Five times sixteen is eighty: that goes on top. Eight times fifteen is one hundred and twenty: that goes below. So eighty over one hundred and twenty. Now simplify: the HCF of eighty and one hundred and twenty is forty. Divide both by forty: two over three."),
    "s10": Line("s10", "Saira", "Then simplify, just like before!"),
    "s11": Line("s11", "Tenex", "Now, seven over twelve divided by fourteen over fifteen. Cross-multiply. Seven times fifteen is one hundred and five: that goes on top. Twelve times fourteen is one hundred and sixty-eight: that goes below. So one hundred and five over one hundred and sixty-eight. Now simplify: the HCF of one hundred and five and one hundred and sixty-eight is twenty-one. Divide both by twenty-one: five over eight."),
    "s12": Line("s12", "Teju", "Multiplying fractions? Top times top, bottom times bottom. Dividing fractions? Cross-multiply: top times bottom goes on top, bottom times top goes below. And always simplify with the HCF!", tags=QUICK),
    "s13": Line("s13", "Tenex", "Let's check two over three divided by four over nine. The answer, times four over nine, should give back two over three. Three over two times four over nine: three times four is twelve, two times nine is eighteen. Twelve over eighteen. Divide both by six: two over three. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, clip number)
CLIP_LINES = {
    "saira1": ("Saira", "Three quarters of our garden is vegetables, eight ninths of that is tomatoes!",
               "3/4 of our garden is vegetables, 8/9 of that is tomatoes!", 1),
    "tenex2": ("Tenex", "Then two thirds of the garden is tomatoes!", "Then 2/3 of the garden is tomatoes!", 2),
    "teju3": ("Teju", "That fast? How?", "That fast? How?", 3),
    "tenex4": ("Tenex", "Top number times top, bottom number times bottom!", "Top number × top, bottom number × bottom!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [Sum(3, 4, 8, 9, "×"), Sum(5, 6, 9, 10, "×"), Sum(4, 7, 14, 15, "×"),
        Sum(2, 3, 4, 9, "÷"), Sum(5, 8, 15, 16, "÷"), Sum(7, 12, 14, 15, "÷")]
assert [s.ans for s in SUMS] == ["2/3", "3/4", "8/15", "3/2", "2/3", "5/8"]
CHECK = Sum(3, 2, 4, 9, "×")
assert CHECK.ans == "2/3"


def mul_cues(k, a, b, c, d, P, Q, h, r, s, first=False):
    p = "Then simplify.|" if first else ""
    c = [
        ("q", k, ("That's" if first else "Now,"), "start"),
        ("top", k, p + "Top times top:", "start"),
        ("topv", k, p + "Top times top:|is", "end"),
        ("bot", k, p + "Bottom times bottom:", "start"),
        ("botv", k, p + "Bottom times bottom:|is", "end"),
        ("raw", k, "So", "start"),
        ("hcf", k, "Now simplify:", "start"),
        ("div", k, "Divide both by", "start"),
        ("ans", k, "Divide both by|over", "start"),
    ]
    if first:
        c += [("rule1", k, "top times top, and", "start"), ("rule2", k, "and bottom times bottom.", "start"),
              ("rule3", k, "Then simplify.", "start")]
    return c


def div_cues(k, intro=False):
    c = [
        ("q", k, ("Two over three divided by" if intro else "Now,"), "start"),
        ("cross", k, ("Cross-multiply.|Cross-multiply." if intro else "Cross-multiply."), "start"),
        ("top", k, "that goes on top", "start"),
        ("topv", k, "that goes on top", "start"),
        ("bot", k, "that goes below", "start"),
        ("botv", k, "that goes below", "start"),
        ("raw", k, "So", "start"),
        ("hcf", k, "Now simplify:", "start"),
        ("div", k, "Divide both by", "start"),
        ("ans", k, "Divide both by|over", "start"),
    ]
    return c


def build(clip_videos=None, clip_lines_fitted=None):
    L = LINES
    story = ("3/4 of our school garden grows vegetables",
             "and 8/9 of them are tomatoes. What part is tomatoes?")
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mp4" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    s1 = mul_cues("s1", 3, 4, 8, 9, 24, 36, 12, 2, 3, first=True)
    s1[0] = ("q", "s1", "That's", "start")
    scenes.append(Scene("Multiplying fractions · 3/4 × 8/9", work_slide(SUMS[0], "Multiplying fractions · 3/4 × 8/9",
                                                                       story=story, rules_from_start=False),
                        [L["s1"], L["s2"]], s1))
    scenes.append(Scene("Example 1 · 5/6 × 9/10", work_slide(SUMS[1], "Example 1 · 5/6 × 9/10"),
                        [L["s3"], L["s4"]], mul_cues("s3", 0, 0, 0, 0, 0, 0, 0, 0, 0)))
    scenes.append(Scene("Example 2 · 4/7 × 14/15", work_slide(SUMS[2], "Example 2 · 4/7 × 14/15"),
                        [L["s5"], L["s6"]], mul_cues("s5", 0, 0, 0, 0, 0, 0, 0, 0, 0)))
    c7 = div_cues("s7", intro=True) + [("mixed", "s7", "That's one whole", "start"),
                                         ("rule1", "s7", "the top of the first", "start"),
                                         ("rule2", "s7", "and the bottom of the first", "start"),
                                         ("rule3", "s7", "Then simplify.", "start")]
    c7[1] = ("cross", "s7", "Two over three divided by|Cross-multiply.", "start")
    scenes.append(Scene("Example 3 · 2/3 ÷ 4/9", work_slide(SUMS[3], "Example 3 · 2/3 ÷ 4/9", rules_from_start=False),
                        [L["s7"], L["s8"]], c7))
    scenes.append(Scene("Example 4 · 5/8 ÷ 15/16", work_slide(SUMS[4], "Example 4 · 5/8 ÷ 15/16"),
                        [L["s9"], L["s10"]], div_cues("s9")))
    scenes.append(Scene("Example 5 · 7/12 ÷ 14/15", work_slide(SUMS[5], "Example 5 · 7/12 ÷ 14/15"),
                        [L["s11"]], div_cues("s11")))
    items = ["×: top × top, bottom × bottom", "÷: cross-multiply", "Simplify with the HCF"]
    sums = ["%s  =  %s" % (s.text, s.ans) for s in SUMS]
    scenes.append(Scene("Recap", recap_slide("Recap · Multiplying and dividing fractions", items, sums),
                        [L["s12"]], [("item1", "s12", "Multiplying fractions?", "start"),
                                     ("item2", "s12", "Dividing fractions?", "start"),
                                     ("item3", "s12", "And always simplify", "start")]))
    scenes.append(Scene("Check", check_slide(CHECK, SUMS[3], "Check · 2/3 ÷ 4/9"), [L["s13"]],
                        [("chk", "s13", None, "start"),
                         ("q", "s13", "Three over two times", "start"),
                         ("top", "s13", "three times four", "start"),
                         ("topv", "s13", "three times four is twelve,", "end"),
                         ("bot", "s13", "two times nine", "start"),
                         ("botv", "s13", "two times nine is eighteen.", "end"),
                         ("hcf", "s13", "Divide both by six", "start"),
                         ("div", "s13", "Divide both by six", "start"),
                         ("ans", "s13", "Divide both by six:|two over three.", "start"),
                         ("ok", "s13", "The answer is right!", "start")]))
    end = EndCard("×: top × top, bottom × bottom  ·  ÷: cross-multiply", "Then simplify with the HCF")
    return scenes, end
