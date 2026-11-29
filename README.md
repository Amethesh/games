# The 10X School · Brain Games

Short, child-friendly brain-training games (ages 5–15) that feed into the **Whole Brain Score** alongside FastMath.

Plain HTML/CSS/JavaScript: no build step and no server code. You can upload the folder to any web host, or open `index.html` from a local web server.

## Games status

| Category | Game | Status |
|---|---|---|
| Memory | FlipCard | ✅ Pilot |
| Memory | Hide & Seek | ✅ Pilot |
| Memory | Swap & Spot | ✅ Pilot |
| Working Memory | Mind Hold, Code Echo, Shape Squad | Planned |
| Focus & Attention | Catch Me, Follow Me, Spot the Target | Planned |
| Observation | Face Match, Odd One Out, Spot the Difference | Planned |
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
