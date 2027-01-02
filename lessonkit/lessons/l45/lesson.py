"""Lesson 45 · Squares of numbers starting with 5 (59², 53², 517², 504², 523²)."""
import sys
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.sq5.s5 import SQ5, sq5_slide, label
from lessons.nines.build import build_lesson
from lessons.nines.n9 import ind

TITLE = ("Squares starting with 5", ["split off the 5", "5² + the right part: the left part",
                                     "square the right part"])
TAG = "Squares starting with 5"
SHORT = "Starts with 5"
QUICK = "[speaking quickly]"
VOICE_TWEAK = "a3"   # kids' voices with the usual Tweak A3
SLIDE, LABEL = sq5_slide, label

SUMS = [SQ5(59), SQ5(53), SQ5(517), SQ5(504), SQ5(523)]


def now(s):
    return "Now, %s squared." % ind(s.a)


S1_PRE = ("Watch! Let's square fifty-nine. When a number starts with five, split off the five. Square the five, and "
          "add the right part: that's the left part of the answer. Then square the right part: that's the right part "
          "of the answer.")

LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, "That's the whole trick!"]),
               tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Twenty-five plus the right part, then the square of the right part!"),
    "s3": Line("s3", "Tenex", now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Three squared is nine, so we write zero, nine!", tags=QUICK),
    "s5": Line("s5", "Tenex", "Three digits work too. " + now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Three digits, so twenty-five becomes two hundred and fifty!"),
    "s7": Line("s7", "Tenex", now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Four squared is sixteen, written as zero, one, six!", tags=QUICK),
    "s9": Line("s9", "Tenex", now(SUMS[4]) + " " + SUMS[4].text),
    "s10": Line("s10", "Saira", "Big squares in a flash!"),
    "s11": Line("s11", "Teju", "Squares starting with five! Split off the five. Square the five and add the right "
                               "part: that's the left part. For three digits, use two hundred and fifty. Then square "
                               "the right part. Write them together!", tags=QUICK),
    "s12": Line("s12", "Tenex", "Let's check fifty-nine squared with Beejank. Fifty-nine: five plus nine is fourteen, "
                                "one plus four is five. Square it: five times five is twenty-five, two plus five is "
                                "seven. Now the answer, three thousand four hundred and eighty-one: three plus four "
                                "plus eight plus one is sixteen, one plus six is seven. Both are seven. The answer is "
                                "right!"),
}

# clip lines (speaker, spoken, caption, clip). Shot 1 (4 s, music only) is left out; the clip is cut after
# Saira's question, so each speaker has their own clip. Tenex says "ending in 5" in the clip: changed to
# "starting with 5" (the topic of this lesson).
CLIP_LINES = {
    "saira1": ("Saira", "Tenex, what if the number starts with five? Can we square that too?",
               "Tenex, what if the number starts with 5? Can we square that too?", 1),
    "tenex2": ("Tenex", "Of course! Numbers starting with five have a special shortcut. I'll show you how easy it is.",
               "Of course! Numbers starting with 5 have a special shortcut. I'll show you how easy it is.", 2),
}
CLIP_TAGS = {}

STORY = None
Q_PHRASE = "Let's square fifty-nine."
RECAP_ITEMS = ["Split off the 5", "5² + right part: the left part", "3 digits? Use 250", "Square the right part"]
RECAP_CUES = ["Split off the", "Square the five and", "For three digits,", "Then square the"]
CHECK = ("Check · 59² with Beejank", "59²", "3,481",
         [("r1", "59:", "5 + 9 = 14 → 1 + 4 = 5", BLUE), ("r2", "5²:", "25 → 2 + 5 = 7", PURPLE),
          ("r3", "3,481:", "3 + 4 + 8 + 1 = 16 → 1 + 6 = 7", BLUE), ("r4", "Both are:", "7", BLUE)],
         ["Fifty-nine: five", "Square it:", "Now the answer,", "Both are seven."])
END = ("Squares starting with 5: 5² + the right part", "then the square of the right part")


def build(clip_videos=None):
    return build_lesson(sys.modules[__name__], clip_videos)
