"""Lesson 41 · Base 100, below (both numbers just below a hundred). Differences in the teens use base 10."""
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.base100.b100 import B100
from lessons.base100.build import build_lesson

TITLE = ('Base 100: just below', ['how much less than 100?', 'cross-subtract: the left part',
                                  '× the differences: two digits on the right'])
TAG = "Base 100 (below)"
SHORT = "Below 100"
HEAD = "BASE 100 · BELOW"
QUICK = "[speaking quickly]"
VOICE_TWEAK = None   # original ElevenLabs voices for this lesson (no A3)

SUMS = [B100(98, 95), B100(89, 92), B100(97, 81), B100(84, 82)]
assert [s.ans for s in SUMS] == [9310, 8188, 7857, 6888]

S1_PRE = ("Watch! A hall has ninety-eight rows, with ninety-five seats in each row. How many seats in all? That's "
          "ninety-eight times ninety-five. Both numbers are just below a hundred, so we use base one hundred. Find "
          "how much less than a hundred each number is. Cross-subtract for the left part. Multiply the differences "
          "for the right part, in two digits.")
S1_END = "That's a big hall!"


def _now(s):
    from lessons.divkit.words import indian
    return "Now, %s times %s." % (indian(s.a), indian(s.b))


LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, S1_END]), tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Cross-subtract on the left, multiply the differences on the right!"),
    "s3": Line("s3", "Tenex", _now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Cross either way: ninety-two minus eleven is also eighty-one!", tags=QUICK),
    "s5": Line("s5", "Tenex", _now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Nineteen less than a hundred, and it still works!"),
    "s7": Line("s7", "Tenex", _now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Base ten for sixteen times eighteen, then carry the two!", tags=QUICK),
    "s9": Line("s9", "Teju", "Base one hundred, below! Find how much less than a hundred each number is. "
                             "Cross-subtract for the left part. Multiply the differences for the right part, in two "
                             "digits. More than two digits? Carry to the left!", tags=QUICK),
    "s10": Line("s10", "Tenex", "Let's check ninety-eight times ninety-five with Beejank. Ninety-eight: cross out the "
                                "nine, eight. Ninety-five: cross out the nine, five. Multiply them: eight times five is "
                                "forty, four plus zero is four. Now the answer, nine thousand three hundred and ten: "
                                "cross out the nine, three plus one plus zero is four. Both are four. The answer is "
                                "right!"),
}

CLIP_LINES = {
    "teju1": ("Teju", "Ninety-eight rows with ninety-five seats each. How many seats?",
              "98 rows, 95 seats each. How many seats?", 1),
    "tenex2": ("Tenex", "Nine thousand three hundred and ten!", "9,310!", 2),
    "saira3": ("Saira", "Without a calculator?", "Without a calculator?", 3),
    "tenex4": ("Tenex", "Both are just below a hundred!", "Both are just below 100!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

STORY = ("98 rows with 95 seats each",)
Q_PHRASE = "That's ninety-eight times ninety-five."
RULE_CUES = ["Find how much less", "Cross-subtract for the", "Multiply the differences for"]
RECAP_ITEMS = ["How much less than 100? (the differences)", "Cross-subtract: the left part",
               "× the differences: the right part, in 2 digits", "More than 2 digits? Carry to the left"]
RECAP_CUES = ["Find how much less", "Cross-subtract for", "Multiply the differences", "More than two"]
CHECK = ("Check · 98 × 95 with Beejank", "98 × 95", "9,310",
         [("r1", "98:", "cross out 9 → 8", BLUE), ("r2", "95:", "cross out 9 → 5", BLUE),
          ("r3", "8 × 5:", "40 → 4 + 0 = 4", PURPLE), ("r4", "9,310:", "cross out 9: 3 + 1 + 0 = 4", BLUE),
          ("r5", "Both are:", "4", BLUE)],
         ["Ninety-eight: cross", "Ninety-five: cross", "Multiply them:", "Now the answer,", "Both are four."])
END = ("Base 100, below: cross-subtract for the left part", "× the differences for the right part, in two digits")


def build(clip_videos=None):
    import sys
    return build_lesson(sys.modules[__name__], clip_videos)
