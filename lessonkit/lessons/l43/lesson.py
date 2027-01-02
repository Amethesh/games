"""Lesson 43 · Repeated 9s, type 2: more 9s than digits (58 × 999, 41 × 9999, ...)."""
import sys
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.nines.n9 import N9
from lessons.nines.build import build_lesson, now

TITLE = ("Repeated 9s: more 9s", ["one less: the left part", "the extra 9s in the middle",
                                  "complement: the right part"])
TAG = "Repeated 9s (more)"
SHORT = "More 9s"
QUICK = "[speaking quickly]"
VOICE_TWEAK = None   # original ElevenLabs voices for this lesson (no A3)

SUMS = [N9(58, 999), N9(41, 9999), N9(513, 9999), N9(7615, 999999)]
assert [s.type for s in SUMS] == [2] * 4

S1_PRE = ("Watch! There are fifty-eight bags, with nine hundred and ninety-nine beads in each bag. How many beads in "
          "all? That's fifty-eight times nine hundred and ninety-nine. Here there are more nines than digits. Take "
          "one away for the left part. Write the extra nines in the middle. The complement is the right part: all "
          "from nine, last from ten.")

LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, "Beads counted in a flash!"]),
               tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "One less, the extra nines, then the complement!"),
    "s3": Line("s3", "Tenex", now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Two extra nines, so nine, nine in the middle!", tags=QUICK),
    "s5": Line("s5", "Tenex", now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Just one extra nine this time. Easy!"),
    "s7": Line("s7", "Tenex", now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Six nines, and it still works!", tags=QUICK),
    "s9": Line("s9", "Teju", "Repeated nines, more nines! Take one away for the left part. Count the extra nines and "
                             "write them in the middle. The complement is the right part: all from nine, last from "
                             "ten. Write them together!", tags=QUICK),
    "s10": Line("s10", "Tenex", "Let's check fifty-eight times nine hundred and ninety-nine with Beejank. Fifty-eight: "
                                "five plus eight is thirteen, one plus three is four. Nine hundred and ninety-nine: "
                                "nine plus nine plus nine is twenty-seven, two plus seven is nine. Multiply them: four "
                                "times nine is thirty-six, three plus six is nine. Now the answer, fifty-seven "
                                "thousand nine hundred and forty-two: five plus seven plus nine plus four plus two is "
                                "twenty-seven, two plus seven is nine. Both are nine. The answer is right!"),
}

# clip lines (speaker, spoken, caption, shot), as the actors say them in the Flow clip
CLIP_LINES = {
    "teju1": ("Teju", "Fifty-eight bags, each has nine hundred and ninety-nine beads.",
              "58 bags, each has 999 beads.", 1),
    "saira2": ("Saira", "How many beads in total, Tenex?", "How many beads in total, Tenex?", 2),
    "tenex3": ("Tenex", "Fifty-seven thousand nine hundred and forty-two!", "57,942!", 3),
    "tenex4": ("Tenex", "Same as type one, with extra nines in the middle.",
               "Same as Type 1, with extra 9s in the middle.", 4),
}
CLIP_TAGS = {"Teju": QUICK}

STORY = "58 bags with 999 beads each"
Q_PHRASE = "That's fifty-eight times nine hundred and ninety-nine."
RECAP_ITEMS = ["One less: the left part", "The extra 9s: in the middle",
               "Complement: all from 9, last from 10", "Write them together"]
RECAP_CUES = ["Take one away", "Count the extra", "The complement is", "Write them together"]
CHECK = ("Check · 58 × 999 with Beejank", "58 × 999", "57,942",
         [("r1", "58:", "5 + 8 = 13 → 1 + 3 = 4", BLUE), ("r2", "999:", "9 + 9 + 9 = 27 → 2 + 7 = 9", BLUE),
          ("r3", "4 × 9:", "36 → 3 + 6 = 9", PURPLE), ("r4", "57,942:", "5 + 7 + 9 + 4 + 2 = 27 → 9", BLUE),
          ("r5", "Both are:", "9", BLUE)],
         ["Fifty-eight: five", "Nine hundred and ninety-nine: nine", "Multiply them:", "Now the answer,",
          "Both are nine."])
END = ("Repeated 9s, more 9s: one less, then the extra 9s", "then the complement")


def build(clip_videos=None):
    return build_lesson(sys.modules[__name__], clip_videos)
