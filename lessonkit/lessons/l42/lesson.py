"""Lesson 42 · Repeated 9s, type 1: as many 9s as digits (75 × 99, 524 × 999, ...)."""
import sys
from kit.timeline import Line
from kit.style import BLUE, PURPLE
from lessons.nines.n9 import N9
from lessons.nines.build import build_lesson, now

TITLE = ("Repeated 9s: equal digits", ["as many 9s as digits", "one less: the left part",
                                       "complement: the right part"])
TAG = "Repeated 9s (equal)"
SHORT = "Equal 9s"
QUICK = "[speaking quickly]"
VOICE_TWEAK = None   # original ElevenLabs voices for this lesson (no A3)

SUMS = [N9(75, 99), N9(524, 999), N9(8493, 9999), N9(58032, 99999)]
assert [s.type for s in SUMS] == [1] * 4

S1_PRE = ("Watch! A shop sells seventy-five boxes at ninety-nine rupees each. How much in all? That's seventy-five "
          "times ninety-nine. Multiplying by nines is quick! Count the digits and the nines. Take one away for the "
          "left part. The complement is the right part: all from nine, last from ten.")

LINES = {
    "s1": Line("s1", "Tenex", " ".join([S1_PRE, SUMS[0].text, "No long multiplication!"]), tags="[confident] [excited]"),
    "s2": Line("s2", "Saira", "One less on the left, the complement on the right!"),
    "s3": Line("s3", "Tenex", now(SUMS[1]) + " " + SUMS[1].text),
    "s4": Line("s4", "Teju", "Three digits, three nines. Same trick!", tags=QUICK),
    "s5": Line("s5", "Tenex", now(SUMS[2]) + " " + SUMS[2].text),
    "s6": Line("s6", "Saira", "An eight-digit answer in one go. Wow!"),
    "s7": Line("s7", "Tenex", now(SUMS[3]) + " " + SUMS[3].text),
    "s8": Line("s8", "Teju", "Five digits, five nines, and a ten-digit answer!", tags=QUICK),
    "s9": Line("s9", "Teju", "Repeated nines, equal digits! Count the digits and the nines: the same. Take one away "
                             "for the left part. The complement is the right part: all from nine, last from ten. "
                             "Write them together!", tags=QUICK),
    "s10": Line("s10", "Tenex", "Let's check seventy-five times ninety-nine with Beejank. Seventy-five: seven plus "
                                "five is twelve, one plus two is three. Ninety-nine: nine plus nine is eighteen, one "
                                "plus eight is nine. Multiply them: three times nine is twenty-seven, two plus seven "
                                "is nine. Now the answer, seven thousand four hundred and twenty-five: seven plus four "
                                "plus two plus five is eighteen, one plus eight is nine. Both are nine. The answer is "
                                "right!"),
}

# planned clip lines (speaker, spoken, caption, shot); replaced by what the actors say once the Flow clip arrives
CLIP_LINES = {
    "teju1": ("Teju", "Seventy-five times ninety-nine? That's hard!", "75 × 99? That's hard!", 1),
    "tenex2": ("Tenex", "Seven thousand four hundred and twenty-five!", "7,425!", 2),
    "saira3": ("Saira", "That fast? How?", "That fast? How?", 3),
    "tenex4": ("Tenex", "One less, then the complement. Easy!", "One less, then the complement. Easy!", 4),
}
CLIP_TAGS = {"Teju": QUICK}

STORY = "75 boxes at 99 rupees each"
Q_PHRASE = "That's seventy-five times ninety-nine."
RECAP_ITEMS = ["Count: as many 9s as digits", "One less: the left part",
               "Complement: all from 9, last from 10", "Write them together"]
RECAP_CUES = ["Count the digits", "Take one away", "The complement is", "Write them together"]
CHECK = ("Check · 75 × 99 with Beejank", "75 × 99", "7,425",
         [("r1", "75:", "7 + 5 = 12 → 1 + 2 = 3", BLUE), ("r2", "99:", "9 + 9 = 18 → 1 + 8 = 9", BLUE),
          ("r3", "3 × 9:", "27 → 2 + 7 = 9", PURPLE), ("r4", "7,425:", "7 + 4 + 2 + 5 = 18 → 9", BLUE),
          ("r5", "Both are:", "9", BLUE)],
         ["Seventy-five: seven", "Ninety-nine: nine", "Multiply them:", "Now the answer,", "Both are nine."])
END = ("Repeated 9s, equal digits: one less on the left", "the complement on the right")


def build(clip_videos=None):
    return build_lesson(sys.modules[__name__], clip_videos)
