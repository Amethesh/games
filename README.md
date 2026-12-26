# The 10X School · Brain Games

Short, child-friendly brain-training games (ages 5–15) that feed into the **Whole Brain Score** alongside FastMath.

Plain HTML/CSS/JavaScript: no build step and no server code. You can upload the folder to any web host, or open `index.html` from a local web server.

## Games status

| Category | Game | Status |
|---|---|---|
| Memory | FlipCard | ✅ Pilot |
| Memory | Hide & Seek | ✅ Pilot |
| Memory | Swap & Spot | ✅ Pilot |
| Working Memory | Mind Hold | ✅ Built |
| Working Memory | Code Echo (was Number Echo) | ✅ Built |
| Working Memory | Shape Squad | Planned |
| Focus & Attention | Spot the Target (replaces Select Me) | ✅ Built |
| Focus & Attention | Catch Me, Follow Me | Planned |
| Observation | Face Match, Odd One Out, Spot the Difference | ✅ Built |
| Logic | More or Equal, Pattern Builder, Number Logic | Planned |
| Speed & Accuracy | Rapid Order, Quick Maths, Alphanumeric | Planned |

## Classroom use

1. On the hub page (`index.html`), the teacher uses **"For teachers: make a game link"**. They pick a game, type the student's name and a target %, then copy the link into Google Meet chat.
2. The link looks like `games/hide-and-seek.html?name=Aarav&target=70`.
3. The student can practise (unscored), then play as many times as they like. The result card shows:
   - score
   - target reached or not
   - try number and best score today
   - date and time
   - a **check code**
4. When playing at home, the student screenshots the result card and sends it to the teacher.

## Scoring

All timings and scoring tables are in **`js/scoring-config.js`**, so they can be changed without touching game code.

- **FlipCard:**
  - +1 per pair found.
  - −0.5 for a miss where an already-seen card was opened again.
  - The last pair opens by itself once the second-last pair is found, and is not scored.
  - `% = real score ÷ 9` (the scored pairs on a 20-card board).
- **Hide & Seek / Swap & Spot:**
  - Each round is scored from the "wrong table" in the brief: for example, 4 items gives 0 wrong → 100%, 1 → 80%, 2 → 50%, 3 → 0%.
  - The last item is automatic (only one choice is left), so the maximum is n−1 wrong, as in the tables.
  - 8 rounds per game: 3× 3 items, 3× 4 items, 2× 5 items. The game score is the average of the 8 rounds.
- **Mind Hold:** 8 rounds (2× 3, 2× 4, 2× 5, 1× 6, 1× 8 cards). The child picks the cards they saw from twice as many cards. Each wrong pick, or card not picked in time, counts as wrong, and the round is scored from the brief's wrong table.
- **Code Echo:** 8 rounds (2× 3, 2× 4, 2× 5, 1× 6, 1× 8 characters). The child picks the exact code from 4 look-alikes. 1 for correct, 0 for wrong; `% = correct ÷ 8`.
- **Spot the Target:** 2 rounds (6 targets in 10 s, then 10 targets in 20 s). Round `% = (correct taps − wrong taps) ÷ targets`, never below 0. The game score is the average of the 2 rounds.
- **Face Match:** 5 rounds (2 easy, 2 medium, 1 hard). An original bird face is shown, then the child picks it from 3 look-alikes. 1 for correct, 0 for wrong.
- **Odd One Out:** 8 rounds (3 easy, 3 medium, 2 hard) from a bank of 50 questions. Questions used in the last 5 games on the device are skipped. 1 for correct, 0 for wrong.
- **Spot the Difference:** 3 rounds (6, 8 and 10 differences; 60, 75 and 90 seconds). Pictures are generated fresh every round from 6 scene themes, so they never repeat. Round `% = found ÷ differences`; a wrong tap costs 3 seconds.

## Connecting to the10xschool.com (for the web developer)

Every finished game produces a result record:

```json
{
  "type": "tenx:brain-game-result", "schema": 1, "configVersion": 2,
  "gameId": "hideSeek", "gameTitle": "Hide & Seek", "category": "memory",
  "measures": "Associative memory", "player": "Aarav", "target": 70,
  "scorePct": 97, "targetMet": true, "attempt": 1, "bestToday": 97,
  "rounds": [{ "label": "Round 1", "detail": "3 pots · 0 wrong", "pct": 100 }],
  "raw": [ /* per-round raw data: every answer, time used, etc. */ ],
  "startedAt": "2026-11-29T08:28:10.000Z", "finishedAt": "2026-11-29T08:28:23.000Z",
  "durationSec": 13, "code": "SM4-MLF"
}
```

It is delivered in three ways, so you can use whichever suits the website:

- **iframe embed:** `window.parent.postMessage(record, "*")`. The website listens with `window.addEventListener("message", e => …)` and saves `e.data` against the logged-in student.
- **Same page:** a `tenx:result` DOM event, or push a function into `TenX.reporters`.
- **This browser:** saved under `localStorage["tenx.history"]` and shown on the hub page.

Raw round data is always included, so scores can be recomputed if the scoring rules change later.

## Word Wizard games

Stand-alone classroom quizzes in `word-wizard/` (one HTML file each, no other files needed; the school logo is built in):

- `index.html`: the Word Wizard hub page, with a card and Play button for each game below
- `animal-scramble.html`
- `fruit-veg-scramble.html`
- `country-scramble.html`
- `peekaboo-pictures.html` (ages 4–6, for online classes: the teacher shares the screen and runs it, children answer out loud)
- `picture-puzzles.html` (ages 4–6, for online classes: What's Missing?, Who Am I?, Count It! and What Comes Next?)
- `true-or-false.html` (ages 5–13: statements read aloud, teams show thumbs up or down)
- `quick-maths-race.html` (ages 5–10: fresh sums against the clock)
- `spell-and-sound.html` (ages 5–13: word endings and homophones)
- `rebus-riddles.html` (ages 5–13: picture rebus puzzles in three age levels)
- `doodle-guess.html` (a drawing-and-guessing game for ages 4–6: picture cards, no reading needed)

Up to 6 teams (or the whole class). Teacher keys: **Space** reveal, **H** hint, **S** shuffle, **P** pause, **1–6** give points to a team, **0** nobody.

**Doodle Guess:** one child presses and holds the secret card to peek at a picture, then draws it on the screen (or on the whiteboard) while the class guesses. Keys: **Space** start / show answer, **S** swap picture, **H** clue, **U** undo, **P** pause, **1–6** who guessed, **0** nobody. Each right guess gives a star to the guessers and a star to the artist's team. The end screen shows the class's drawings as a gallery.

**Peekaboo Pictures:** made for online classes where only the teacher shares and controls the screen. Two round types: *Peekaboo* (a picture fills a card hidden behind 9 numbered windows; children call out a number to open one, and the middle window 5 stays locked until the other 8 are open) and *Zoom Detective* (starts zoomed right in on the same square card, then zooms out in 9 steps to the whole picture). Both rounds score the same way: 3 stars for a guess within the first 3 windows or zoom-outs, 2 stars within 6, then 1 star. Each team (or each child, in whole-class play) takes the two round types in turn, and every round mixes them across the teams. 246 pictures in 4 topics (about 60 each); a picture only comes back after every other picture in its topic has been shown, so a topic lasts about 10 games of 6 pictures. Keys: **Space** open a window / zoom out, **1–9** open that window, **G** they got it, **X** wrong, try again (buzzer, no penalty), **C** not sure? check the answer (shows it, then **Y** yes = the stars they had earned, **N** no = 0), **H** clue, **Enter** next picture.

**Picture Puzzles:** a second teacher-led game for online classes, using the same 246 pictures, teams and stars as Peekaboo Pictures. Four round types, mixed in turn: *What's Missing?* (remember 5–7 pictures, eyes closed for a 3-second countdown, then say which one disappeared; at the hardest level the cards also swap places), *Who Am I?* (40 riddles with three clues each, read aloud by the game; 3, 2 or 1 stars depending on how many clues were needed), *Count It!* (a scattered scene with 2–3 other kinds of picture to ignore, counting 4–7, then 6–9, then 7–10; children show how many of one picture with their fingers and the teacher taps that number; the answer is counted out with numbered badges) and *What Comes Next?* (AAB/ABB/ABC, then AABB/ABCC/AABC, then ABAC/ABCB/ABCD patterns; after the first level the "?" can be any picture in the pattern, and long patterns wrap onto two rows). Each team takes the chosen puzzle types in turn, and every round mixes them across the teams. Each team's turns get a little harder, the same for every team. Keys: **Space** close eyes / next clue, **1–9, 0** count answer (0 = 10), **G** they got it, **X** wrong, try again, **C** not sure? check the answer (then **Y** yes / **N** no), **H** help, **A** show answer (Count It!), **Enter** next.

**Rebus Riddles:** pictures, letters and numbers that hide a word or saying, for ages 5–13. 154 puzzles in three levels: *Ages 5–7* (picture + picture, no reading needed, 55 puzzles, 1 point), *Ages 8–10* (sounds like, plus letter maths such as 🍐 − P + B = Bear, 50 puzzles, 2 points) and *Ages 11–13* (where the words sit is the clue, 49 puzzles, 3 points), or *All ages*, which starts easy and gets harder. Up to 6 teams, optional timer, three hints (answer shape, clue, first letter), and the answer is read aloud. A puzzle only comes back after every other puzzle in its level has been played. Keys: **Space** reveal, **H** hint, **P** pause timer, **1–6** give points, **0** nobody.

**True or False:** 105 statements in three age levels (5–7, 8–10, 11–13), or All ages. Each statement is read aloud; the team shows 👍 or 👎 on camera and the teacher clicks what they showed. A right answer wins 1, 2 or 3 stars by level, and every answer shows a fun fact. Keys: **T** they said true, **F** they said false, **R** read again, **A** show answer, **Enter** next.

**Quick Maths Race:** questions are made up fresh every game, in three levels: ages 5–6 (adding and taking away within 10, with pictures to count, one more/less, make 10), ages 7–8 (within 20, doubles, halves, adding tens, missing numbers) and ages 9–10 (times tables to 12, dividing, two-digit adding and taking away, missing numbers, two-step sums). The teacher types the number the team says and the game checks it. Stars: 3 in the first third of the time, 2 in the second, 1 after that; a wrong answer costs a star and a second wrong answer ends the question. Time per question 20, 30 or 45 seconds, or no timer. A separate *Division* round can be ticked on the setup screen (on its own or with the mixed sums, in which case every team swaps between them): ages 5–6 share up to 10 things between 2 or 3 friends with pictures (the answer shows each friend's plate), ages 7–8 do bigger sharing and ÷2, ÷3, ÷4, ÷5, ÷10 facts, ages 9–10 do division facts to 12 × 12, missing numbers (? ÷ 6 = 7, 42 ÷ ? = 6) and sharing word problems. Keys: **0–9** type, **Enter** check, **Backspace** delete, **P** pause, **A** show answer.

**Spell & Sound:** two round types, taken in turn by every team. *Word endings*: a picture and the end of the word (🐭 → _ ICE); the team says the whole word. 83 words in families from -at, -og, -ing up to -ight, -ice, -oon and silent -mb, -tch, -dge, -tion, -ture. *Homophones*: a sentence with a gap and 2–3 spellings that sound the same (sun/son, there/their/they're, stationary/stationery); the team holds up fingers. 58 sentences. Keys: **G** they got it, **X** wrong, try again, **C** not sure? check, **H** first letter, **1–3** pick a word, **Enter** next.
