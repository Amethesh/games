"""Lesson 39 · Cube roots of 6-digit cubes (clips: 'Cube root', one file, four shots)."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.divkit.words import indian
from lessons.l39.croot import Croot, croot_slide
from kit.captions import indian as commas

TITLE = ('Cube roots', ['cover the last three digits', 'biggest cube below: the tens digit', 'last digit: the units digit'])
TAG = "Cube roots"
QUICK = "[speaking quickly]"

SUMS = [Croot(493039, table=True), Croot(110592), Croot(857375), Croot(389017), Croot(636056)]
assert [c.r for c in SUMS] == [79, 48, 95, 73, 86]

S1_PRE = ("Watch! A cube-shaped water tank holds four lakh ninety-three thousand and thirty-nine cubic centimetres. "
          "How long is each side? That's the cube root of four lakh ninety-three thousand and thirty-nine. "
          "First, the cube table.")
S1_END = "Each side is seventy-nine centimetres!"

LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, S1_END]), tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Cover three digits, find the cube below, then look at the end!"),
    "s3": Line("s3", "Tenex", "Now, the cube root of %s. %s" % (indian(SUMS[1].N), SUMS[1].text)),
    "s4": Line("s4", "Teju", "Ends in two? The root ends in eight!", tags=QUICK),
    "s5": Line("s5", "Tenex", "Now, the cube root of %s. %s" % (indian(SUMS[2].N), SUMS[2].text)),
    "s6": Line("s6", "Saira", "Ends in five, so it ends in five!"),
    "s7": Line("s7", "Tenex", "Now, the cube root of %s. %s" % (indian(SUMS[3].N), SUMS[3].text)),
    "s8": Line("s8", "Teju", "Seven and three swap!", tags=QUICK),
    "s9": Line("s9", "Tenex", "Now, the cube root of %s. %s" % (indian(SUMS[4].N), SUMS[4].text)),
    "s10": Line("s10", "Teju", "Cube roots! Cover the last three digits. The biggest cube at or below the rest gives the "
                               "tens digit. The last digit gives the units: one, four, five, six, nine stay the same; "
                               "two and eight swap; three and seven swap!", tags=QUICK),
    "s11": Line("s11", "Tenex", "Let's check seventy-nine with cubing. Seven cubed is three hundred and forty-three. Nine "
                                "cubed is seven hundred and twenty-nine, so write it beside: three lakh forty-three "
                                "thousand seven hundred and twenty-nine. Seventy times nine times three times seventy-nine "
                                "is one lakh forty-nine thousand three hundred and ten. Add them: four lakh ninety-three "
                                "thousand and thirty-nine. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, raw shot file), worded as the actors say them
CLIP_LINES = {
    "teju1": ("Teju", "This cube tank holds four lakh ninety-three thousand thirty-nine cubic centimetres!",
              "This cube tank holds 4,93,039 cm³!", 1),
    "tenex2": ("Tenex", "Each side is seventy-nine!", "Each side is 79!", 2),
    "saira3": ("Saira", "How did you find the cube root?", "How did you find the cube root?", 3),
    "tenex4": ("Tenex", "It is easier than square root!", "It is easier than square root!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

HEAD = "CUBE ROOTS: COVER 3 DIGITS"


def rules(at=None):
    at = at or [None, None, None]
    return [(at[0], "cover the last three digits", BLUE),
            (at[1], "biggest cube ≤ the rest: tens digit", ORANGE),
            (at[2], "last digit: units (2 & 8, 3 & 7 swap)", PURPLE)]


def title(i):
    n = commas(SUMS[i].N)
    return "Example %d · ³√%s" % (i, n) if i else "Cube roots · ³√%s" % n


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("A cube-shaped water tank holds 4,93,039 cm³.", "How long is each side?")
    c = worked_cues(L["s1"], SUMS[0], "That's the cube root of") + [
        ("rule1", "s1", "Cover the last three digits.", "start"), ("rule2", "s1", "The biggest cube at", "start"),
        ("rule3", "s1", "It ends in nine.", "start")]
    scenes.append(Scene(title(0), croot_slide(SUMS[0], title(0), HEAD, rules(["rule1", "rule2", "rule3"]), story=story),
                        [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), croot_slide(SUMS[i], title(i), HEAD, rules()), lines, worked_cues(L[a], SUMS[i])))
    items = ["Cover the last three digits", "Biggest cube at or below the rest: tens digit",
             "Last digit: units digit (2 & 8, 3 & 7 swap)"]
    sums = ["³√%s = %d" % (commas(c.N), c.r) for c in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Cube roots")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30)
    scenes.append(Scene("Recap", recap, [L["s10"]],
                        [("item1", "s10", "Cover the last three digits.", "start"),
                         ("item2", "s10", "The biggest cube", "start"),
                         ("item3", "s10", "The last digit gives", "start")]))
    rows = [("r1", "7³:", "343", BLUE),
            ("r2", "9³ = 729:", "343 | 729 = 3,43,729", ORANGE),
            ("r3", "70 × 9 × 3 × 79:", "1,49,310", PURPLE),
            ("r4", "Add:", "3,43,729 + 1,49,310 = 4,93,039", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · 79³ by cubing", "79³", "4,93,039", rows,
                                             head="CHECK: CUBE IT BACK"), [L["s11"]],
                        [("chk", "s11", None, "start"),
                         ("r1", "s11", "Seven cubed is", "start"),
                         ("r2", "s11", "Nine cubed is", "start"),
                         ("r3", "s11", "Seventy times nine", "start"),
                         ("r4", "s11", "Add them:", "start"),
                         ("ok", "s11", "The answer is right!", "start")]))
    end = EndCard("Cube roots: cover the last three digits; the biggest cube below gives the tens digit",
                  "the last digit gives the units digit (2 & 8, 3 & 7 swap)")
    return scenes, end
