"""Lesson 40 · Base 100, above (both numbers just above a hundred). Extras in the teens use base 10."""
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.base100.b100 import B100
from lessons.base100.build import build_lesson

TITLE = ('Base 100: just above', ['how much more than 100?', 'cross-add: the left part',
                                  '× the extras: two digits on the right'])
TAG = "Base 100 (above)"
SHORT = "Above 100"
HEAD = "BASE 100 · ABOVE"
QUICK = "[speaking quickly]"
VOICE_TWEAK = None   # original ElevenLabs voices for this lesson (no A3)

SUMS = [B100(103, 102), B100(108, 112), B100(115, 114), B100(117, 119)]
assert [s.ans for s in SUMS] == [10506, 12096, 13110, 13923]

S1_PRE = ("Watch! There are one hundred and three boxes, with one hundred and two pencils in each box. How many "
          "pencils in all? That's one hundred and three times one hundred and two. Both numbers are just above a "
          "hundred, so we use base one hundred. Find how much more than a hundred each number is. Cross-add for the "
          "left part. Multiply the extras for the right part, in two digits.")
S1_END = "That's a lot of pencils!"


def _now(s):
    from lessons.divkit.words import indian
    return "Now, %s times %s." % (indian(s.a), indian(s.b))


LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, S1_END]), tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Cross-add on the left, multiply the extras on the right!"),
    "s3": Line("s3", "Tenex", _now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Cross either way: one hundred and twelve plus eight is also one hundred and twenty!",
               tags=QUICK),
    "s5": Line("s5", "Tenex", _now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Base ten inside base one hundred. So neat!"),
    "s7": Line("s7", "Tenex", _now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Three digits on the right? Carry to the left!", tags=QUICK),
    "s9": Line("s9", "Teju", "Base one hundred, above! Find how much more than a hundred each number is. Cross-add "
                             "for the left part. Multiply the extras for the right part, in two digits. More than two "
                             "digits? Carry to the left!", tags=QUICK),
    "s10": Line("s10", "Tenex", "Let's check one hundred and three times one hundred and two with Beejank. One hundred "
                                "and three: one plus zero plus three is four. One hundred and two: one plus zero plus "
                                "two is three. Multiply them: four times three is twelve, one plus two is three. Now "
                                "the answer, ten thousand five hundred and six: one plus zero plus five plus zero plus "
                                "six is twelve, one plus two is three. Both are three. The answer is right!"),
}

# clip lines: (speaker, spoken text, caption, raw shot file), as the actors say them in the Flow clip (one file, four shots).
CLIP_LINES = {
    "teju1": ("Teju", "Tenex, we know two-digit bases now. Does it work for three-digit bases too?",
              "Tenex, we know 2-digit bases now. Does it work for 3-digit bases too?", 1),
    "tenex2": ("Tenex", "Yes, absolutely!", "Yes, absolutely!", 2),
    "saira3": ("Saira", "Three digits too? How?", "3 digits too? How?", 3),
    "tenex4": ("Tenex", "Base hundreds, cross-add, times by base, times the extras and add.",
               "Base 100s: cross-add, × by base, × the extras and add.", 4),
}
CLIP_TAGS = {"Teju": QUICK}

STORY = ("103 boxes with 102 pencils each",)
Q_PHRASE = "That's one hundred and three times one hundred and two."
RULE_CUES = ["Find how much more", "Cross-add for the", "Multiply the extras for"]
RECAP_ITEMS = ["How much more than 100? (the extras)", "Cross-add: the left part",
               "× the extras: the right part, in 2 digits", "More than 2 digits? Carry to the left"]
RECAP_CUES = ["Find how much more", "Cross-add for", "Multiply the extras", "More than two"]
CHECK = ("Check · 103 × 102 with Beejank", "103 × 102", "10,506",
         [("r1", "103:", "1 + 0 + 3 = 4", BLUE), ("r2", "102:", "1 + 0 + 2 = 3", BLUE),
          ("r3", "4 × 3:", "12 → 1 + 2 = 3", PURPLE), ("r4", "10,506:", "1 + 0 + 5 + 0 + 6 = 12 → 3", BLUE),
          ("r5", "Both are:", "3", BLUE)],
         ["One hundred and three: one", "One hundred and two: one", "Multiply them:", "Now the answer,",
          "Both are three."])
END = ("Base 100, above: cross-add for the left part", "× the extras for the right part, in two digits")


def build(clip_videos=None):
    import sys
    return build_lesson(sys.modules[__name__], clip_videos)
