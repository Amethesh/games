"""Lesson 44 · Repeated 9s, type 3: fewer 9s than digits (358 × 99, 507 × 99, ...)."""
import sys
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.nines.n9 import N9
from lessons.nines.build import build_lesson, now

TITLE = ("Repeated 9s: fewer 9s", ["split: as many digits on the right as 9s",
                                   "left part + 1, take from the number", "complement of the right part"])
TAG = "Repeated 9s (fewer)"
SHORT = "Fewer 9s"
QUICK = "[speaking quickly]"
VOICE_TWEAK = None   # original ElevenLabs voices for this lesson (no A3)

SUMS = [N9(358, 99), N9(507, 99), N9(7383, 999), N9(8382, 99), N9(10913, 999)]
assert [s.type for s in SUMS] == [3] * 5

S1_PRE = ("Watch! Three hundred and fifty-eight passes cost ninety-nine dollars each. How much in all? That's three "
          "hundred and fifty-eight times ninety-nine. Here there are fewer nines than digits. Split the number: as "
          "many digits on the right as there are nines. Add one to the left part, and take that from the whole "
          "number. The complement of the right part gives the right part of the answer.")

LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, "Fewer nines, still fast!"]),
               tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "Add one to the left part, then take it from the whole number!"),
    "s3": Line("s3", "Tenex", now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Zero, seven on the right, and its complement is ninety-three!", tags=QUICK),
    "s5": Line("s5", "Tenex", now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "Three nines, so three digits on the right!"),
    "s7": Line("s7", "Tenex", now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "A two-digit left part works the same way!", tags=QUICK),
    "s9": Line("s9", "Tenex", now(SUMS[4]) + " " + SUMS[4].text),
    "s10": Line("s10", "Saira", "Ten on the left, plus one is eleven. So neat!"),
    "s11": Line("s11", "Teju", "Repeated nines, fewer nines! Split the number: as many digits on the right as there "
                               "are nines. Add one to the left part, and take that from the whole number. The "
                               "complement of the right part is the right part. Write them together!", tags=QUICK),
    "s12": Line("s12", "Tenex", "Let's check three hundred and fifty-eight times ninety-nine with Beejank. Three "
                                "hundred and fifty-eight: three plus five plus eight is sixteen, one plus six is "
                                "seven. Ninety-nine: nine plus nine is eighteen, one plus eight is nine. Multiply "
                                "them: seven times nine is sixty-three, six plus three is nine. Now the answer, "
                                "thirty-five thousand four hundred and forty-two: three plus five plus four plus four "
                                "plus two is eighteen, one plus eight is nine. Both are nine. The answer is right!"),
}

# clip lines (speaker, spoken, caption, shot), as the actors say them in the Flow clip
CLIP_LINES = {
    "teju1": ("Teju", "Three hundred and fifty-eight passes, each ninety-nine dollars, total is...?",
              "358 passes, each 99 dollars, total is...?", 1),
    "tenex2": ("Tenex", "Thirty-five thousand four hundred and forty-two dollars!", "35,442 dollars!", 2),
    "saira3": ("Saira", "Only two nines?", "Only two 9s?", 3),
    "tenex4": ("Tenex", "Yes! Split it, add one, subtract, then the complement!",
               "Yes! Split it, add 1, subtract, then the complement!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

STORY = "358 passes at 99 dollars each"
Q_PHRASE = "That's three hundred and fifty-eight times ninety-nine."
RECAP_ITEMS = ["Split: right part as long as the 9s", "Left part + 1: take it away",
               "Complement of the right part", "Write them together"]
RECAP_CUES = ["Split the number", "Add one to", "The complement of", "Write them together"]
CHECK = ("Check · 358 × 99 with Beejank", "358 × 99", "35,442",
         [("r1", "358:", "3 + 5 + 8 = 16 → 1 + 6 = 7", BLUE), ("r2", "99:", "9 + 9 = 18 → 1 + 8 = 9", BLUE),
          ("r3", "7 × 9:", "63 → 6 + 3 = 9", PURPLE), ("r4", "35,442:", "3 + 5 + 4 + 4 + 2 = 18 → 9", BLUE),
          ("r5", "Both are:", "9", BLUE)],
         ["Three hundred and fifty-eight: three", "Ninety-nine: nine", "Multiply them:", "Now the answer,",
          "Both are nine."])
END = ("Repeated 9s, fewer 9s: split, add 1, subtract", "then the complement of the right part")


def build(clip_videos=None):
    return build_lesson(sys.modules[__name__], clip_videos)
