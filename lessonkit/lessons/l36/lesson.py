"""Lesson 36 · Cubing (clips: 'Cubing', one file, four shots). Clip lines and script as approved."""
from kit.timeline import Line, Scene, ClipScene, EndCard, TitleCard
from kit import style as S
from kit.style import BLUE, PURPLE, ORANGE, GREEN
from lessons.divkit.slides import check_slide
from lessons.divkit.build import worked_cues
from lessons.l36.cube import Cube, cube_slide
from kit.captions import indian as commas

TITLE = ('Cubing', ['split off the last digit', 'front³ | last³', 'add front × last × 3 × number'])
TAG = "Cubing"
QUICK = "[speaking quickly]"

LINES = {
    "s1": Line("s1", "Tenex", "Watch! Teju's cube-shaped box is twenty-three centimetres on each side. How much does it hold? That's twenty-three cubed. Cubing is a lot like squaring. Split off the last digit: twenty and three. Cube the front: two cubed is eight. Write three cubed, twenty-seven, beside it in three digits: zero two seven. That makes eight thousand and twenty-seven. Now twenty times three times three times twenty-three: twenty times three is sixty, times three is one hundred and eighty, times twenty-three is four thousand one hundred and forty. Add: eight thousand and twenty-seven plus four thousand one hundred and forty is twelve thousand one hundred and sixty-seven! The box holds twelve thousand one hundred and sixty-seven cubic centimetres!", tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", 'Front cubed, last cubed in three digits, then add!'),
    "s3": Line("s3", "Tenex", "Now, fifty-eight cubed. Split off the last digit: fifty and eight. Cube the front: five cubed is one hundred and twenty-five. Write eight cubed, five hundred and twelve, beside it in three digits: five one two. That makes one lakh twenty-five thousand five hundred and twelve. Now fifty times eight times three times fifty-eight: fifty times eight is four hundred, times three is one thousand two hundred, times fifty-eight is sixty-nine thousand six hundred. Add: one lakh twenty-five thousand five hundred and twelve plus sixty-nine thousand six hundred is one lakh ninety-five thousand one hundred and twelve! In the international way, that's one hundred and ninety-five thousand, one hundred and twelve."),
    "s4": Line("s4", "Teju", 'Fifty times eight times three times fifty-eight. Big, but easy!', tags=QUICK),
    "s5": Line("s5", "Tenex", 'Now, thirty-four cubed. Split off the last digit: thirty and four. Cube the front: three cubed is twenty-seven. Write four cubed, sixty-four, beside it in three digits: zero six four. That makes twenty-seven thousand and sixty-four. Now thirty times four times three times thirty-four: thirty times four is one hundred and twenty, times three is three hundred and sixty, times thirty-four is twelve thousand two hundred and forty. Add: twenty-seven thousand and sixty-four plus twelve thousand two hundred and forty is thirty-nine thousand three hundred and four!'),
    "s6": Line("s6", "Saira", 'We need thirty-four cubed for the next one!'),
    "s7": Line("s7", "Tenex", "Now a three-digit number: three hundred and forty-one cubed. We just found thirty-four cubed, so this is easy. Split off the last digit: three hundred and forty and one. Cube the front: thirty-four cubed is thirty-nine thousand three hundred and four. Write one cubed, one, beside it in three digits: zero zero one. That makes three crore ninety-three lakh four thousand and one. Now three hundred and forty times one times three times three hundred and forty-one: three hundred and forty times one is three hundred and forty, times three is one thousand and twenty, times three hundred and forty-one is three lakh forty-seven thousand eight hundred and twenty. Add: three crore ninety-three lakh four thousand and one plus three lakh forty-seven thousand eight hundred and twenty is three crore ninety-six lakh fifty-one thousand eight hundred and twenty-one! In the international way, that's thirty-nine million, six hundred and fifty-one thousand, eight hundred and twenty-one."),
    "s8": Line("s8", "Teju", 'Three digits, same steps!', tags=QUICK),
    "s9": Line("s9", "Tenex", 'Now, twenty-one cubed. Split off the last digit: twenty and one. Cube the front: two cubed is eight. Write one cubed, one, beside it in three digits: zero zero one. That makes eight thousand and one. Now twenty times one times three times twenty-one: twenty times one is twenty, times three is sixty, times twenty-one is one thousand two hundred and sixty. Add: eight thousand and one plus one thousand two hundred and sixty is nine thousand two hundred and sixty-one!'),
    "s10": Line("s10", "Saira", 'Twenty-one cubed, ready for two hundred and twelve!'),
    "s11": Line("s11", "Tenex", "And two hundred and twelve cubed. We just found twenty-one cubed. Split off the last digit: two hundred and ten and two. Cube the front: twenty-one cubed is nine thousand two hundred and sixty-one. Write two cubed, eight, beside it in three digits: zero zero eight. That makes ninety-two lakh sixty-one thousand and eight. Now two hundred and ten times two times three times two hundred and twelve: two hundred and ten times two is four hundred and twenty, times three is one thousand two hundred and sixty, times two hundred and twelve is two lakh sixty-seven thousand one hundred and twenty. Add: ninety-two lakh sixty-one thousand and eight plus two lakh sixty-seven thousand one hundred and twenty is ninety-five lakh twenty-eight thousand one hundred and twenty-eight! In the international way, that's nine million, five hundred and twenty-eight thousand, one hundred and twenty-eight."),
    "s12": Line("s12", "Teju", "Cubing! Split off the last digit. Cube the front, and write the last digit's cube beside it, in three digits. Then add the front, times the last digit, times three, times the number!", tags=QUICK),
    "s13": Line("s13", "Tenex", "Let's check twenty-three cubed with Beejank. Twenty-three: two plus three is five. Five cubed is one hundred and twenty-five: one plus two plus five is eight. Now the answer, twelve thousand one hundred and sixty-seven: one plus two plus one plus six plus seven is seventeen, one plus seven is eight. Both are eight. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, clip number), worded as the actors say them
CLIP_LINES = {
    "teju1": ("Teju", "My cube box is twenty-three centimetres on each side. How much does it hold?",
              "My cube box is 23 cm on each side. How much does it hold?", 1),
    "tenex2": ("Tenex", "Twelve thousand one hundred sixty-seven cubic centimetres!", "12,167 cubic centimetres!", 2),
    "saira3": ("Saira", "Cubing in your head? How?", "Cubing in your head? How?", 3),
    "tenex4": ("Tenex", "Split off the last digit!", "Split off the last digit!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

SUMS = [Cube(23), Cube(58, "one hundred and ninety-five thousand, one hundred and twelve"), Cube(34),
        Cube(341, "thirty-nine million, six hundred and fifty-one thousand, eight hundred and twenty-one"), Cube(21),
        Cube(212, "nine million, five hundred and twenty-eight thousand, one hundred and twenty-eight")]
assert [c.ans for c in SUMS] == [12167, 195112, 39304, 39651821, 9261, 9528128]

HEAD = "CUBING: SPLIT OFF THE LAST DIGIT"


def rules(at=None):
    at = at or [None, None, None]
    return [(at[0], "split off the last digit", BLUE),
            (at[1], "front³ | last³ in three digits", ORANGE),
            (at[2], "+ front × last × 3 × number", PURPLE)]


def title(i):
    return "Example %d · %s³" % (i, commas(SUMS[i].n)) if i else "Cubing · %s³" % commas(SUMS[0].n)


def build(clip_videos=None):
    L = LINES
    scenes = []
    clip_videos = clip_videos or {}
    for key, (who, spoken, disp, n) in CLIP_LINES.items():
        ln = Line(key, who, spoken, tags=CLIP_TAGS.get(who, ""))
        scenes.append(ClipScene(clip_videos.get(key, "raw/s%d.mov" % n), ln, disp, TAG))
    scenes.append(TitleCard(TITLE[0], TITLE[1], scenes[-1]))
    story = ("Teju's cube-shaped box is 23 cm on each side.", "How much does it hold?")
    c = worked_cues(L["s1"], SUMS[0], "That's twenty-three cubed.") + [
        ("rule1", "s1", "Split off the last digit:", "start"), ("rule2", "s1", "Write three cubed,", "start"),
        ("rule3", "s1", "Now twenty times", "start")]
    scenes.append(Scene(title(0), cube_slide(SUMS[0], title(0), HEAD, rules(["rule1", "rule2", "rule3"]), story=story),
                        [L["s1"], L["s2"]], c))
    pairs = [("s3", "s4"), ("s5", "s6"), ("s7", "s8"), ("s9", "s10"), ("s11", None)]
    for i, (a, b) in enumerate(pairs, 1):
        lines = [L[a]] + ([L[b]] if b else [])
        scenes.append(Scene(title(i), cube_slide(SUMS[i], title(i), HEAD, rules()), lines, worked_cues(L[a], SUMS[i])))
    items = ["Split off the last digit", "Cube the front", "Last digit's cube: three digits",
             "Add front × last × 3 × number"]
    sums = ["%s³ = %s" % (commas(c.n), commas(c.ans)) for c in SUMS]

    def recap(img, d, t, ev):
        S.header(img, d, "Recap · Cubing")
        shown = sum(ev.a("item%d" % (i + 1), t, 0.35) for i in range(len(items)))
        S.recap(img, d, items, sums, shown, sums_size=30)
    scenes.append(Scene("Recap", recap, [L["s12"]],
                        [("item1", "s12", "Split off the last digit.", "start"),
                         ("item2", "s12", "Cube the front,", "start"),
                         ("item3", "s12", "and write the last", "start"),
                         ("item4", "s12", "Then add", "start")]))
    rows = [("r1", "23:", "2 + 3 = 5", BLUE),
            ("r2", "5³ = 125:", "1 + 2 + 5 = 8", PURPLE),
            ("r3", "12,167:", "1 + 2 + 1 + 6 + 7 = 17 → 8", BLUE),
            ("r4", "Both are:", "8", BLUE)]
    scenes.append(Scene("Check", check_slide("Check · 23³ with Beejank", "23³", "12,167", rows,
                                             head="CHECK: BEEJANK (DIGIT SUMS)"), [L["s13"]],
                        [("chk", "s13", None, "start"),
                         ("r1", "s13", "Twenty-three: two plus three", "start"),
                         ("r2", "s13", "Five cubed is", "start"),
                         ("r3", "s13", "Now the answer,", "start"),
                         ("r4", "s13", "Both are eight.", "start"),
                         ("ok", "s13", "The answer is right!", "start")]))
    end = EndCard("Cubing? Split off the last digit: front³ | last³ in three digits",
                  "then add front × last × 3 × the number")
    return scenes, end
