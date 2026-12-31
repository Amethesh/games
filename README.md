# The 10X School · Brain Games

Short, child-friendly brain-training games (ages 5–15) that feed into the **Whole Brain Score** alongside FastMath.

Students, teachers and admins **log in with an ID** (S1001, T1001 …). Every game, exam and certificate is stored in **Supabase** (database, logins and two small server functions). The pages are plain HTML/CSS/JavaScript without a framework.

**First time? Start with [Setting up](#setting-up).**

| Who | Can do |
|---|---|
| **Student** | play, see their own progress, take practice papers, take a final exam once the teacher opens it, open their certificates |
| **Teacher** | the same for *their own* students: add and edit them, new passwords, progress, open and mark exams, certificates |
| **Admin** | everything, for every student, and adds teachers and admins |

| Page | For |
|---|---|
| `index.html` | the hub: games for students, tools for staff |
| `people.html` | **Students**: find, add one or a whole class, edit, new password, switch off |
| `dashboard.html` | weekly progress, pause weeks, opening the final exam |
| `exam.html` | exams and practice papers; `?review=1` = results and marking |
| `certificate.html` | giving certificates |
| `verify.html` | anyone can check a certificate number (no login) |

## Setting up

Do these once, in this order. It uses the same Supabase project as the old website; it only **adds** tables (`profiles`, `game_results`, `pause_weeks`, `exam_access`, `exam_attempts`, `certificates`) and leaves the old ones alone.

1. **Back up first.** Supabase → Database → Backups.
2. **Make the tables.** Supabase → SQL Editor: paste `supabase/migrations/20261230060000_student_platform.sql` and run it once.
3. **Put the two functions online** (accounts, and exam marking). On a computer with Node:
   ```bash
   npm install
   ```
   ```bash
   npx supabase login
   ```
   ```bash
   npx supabase functions deploy accounts exams --project-ref vnwacjzpzyblrvastejt
   ```
   They need no extra keys: Supabase gives them what they need. Do **not** run `supabase config push`: it would overwrite the settings the old website uses.
4. **Connect the pages.** Supabase → Project Settings → API keys: copy the **publishable** key (`sb_publishable_…`, or the older `anon` key) into `key` in `js/config.js`. Never the secret / `service_role` key.
5. **Bring over the old logins.** Run `supabase/import_old_accounts.sql` in the SQL Editor. Admins, teachers and students keep their old ID and password. It can be run again later and only adds who is missing; it ends with a list of anyone it could not bring over.
6. **Allow a whole classroom to log in.** Supabase → Authentication → Rate Limits: raise *sign ups and sign ins* (30 per 5 minutes per internet address is too few for a class sharing one Wi-Fi), e.g. to 300.
7. **Publish.** In Vercel, import this repository; `vercel.json` has the settings. On another host: run `python3 tools/build_site.py` and upload the folder **`dist/`**, never the whole repository, because `data/` and `supabase/` contain the exam answers.
8. **Try it.** Log in as an admin → **Students** → add a test student → log in as that student in a private window. If a *new* student cannot log in while old ones can, the old project's `custom_access_token_hook` (Authentication → Hooks) is refusing people who are not in the old tables; it has to let them through.

The QR codes on certificates open `verifyUrl` in `js/scoring-config.js` (`https://the10xschool.com/verify/…`). They work once this site is on that address, or once that address forwards `/verify/<number>` to `verify.html?no=<number>` here.

### Accounts

- **The school makes the accounts.** The ID and a first password are made automatically; staff copy or print the slip and hand it over. At the first login the student chooses their own password.
- **Forgot the password:** Students → the name → **New password**. **Left the school:** **Switch off this login** (results are kept).
- **Messy old IDs:** **Give a new ID** changes an old ID to a clean one (S1001 …). The password stays. The old ID stops working on the old website too.
- A teacher sees only students whose **Teacher** is set to them.

### How it works

- `js/app.js` runs first on every page: it checks the login, then starts the page's own scripts (`type="tenx/app"`). Finished games go into an outbox on the device and are then sent, so a lost connection loses nothing.
- **The database decides who may read or change what** (row level security in the migration), not the pages.
- `supabase/functions/accounts` makes and changes logins. `supabase/functions/exams` hands out the questions, marks the papers and keeps the answers away from the browser.
- Game scores are worked out in the browser and then saved, so a clever child could send a made-up score. Final exams are marked on the server.

### Trying changes on your own computer

Needs Docker, Node and Python. This uses a separate, empty database; the real one is never touched.

```bash
npm install
```
```bash
npx supabase start
```
```bash
npm run local:admin
```
```bash
npm start
```

Then open http://localhost:3000 and log in as `ADMIN` with password `admin-1234` (this login exists only on your computer). Tests (the first needs nothing running, the last also needs Playwright):

```bash
npm run test:marking
```
```bash
npm run test:api
```
```bash
npm run test:pages
```

After changing a function's code or the migration: `npx supabase stop --no-backup`, then `npx supabase start` (this empties the local database).

## Games status

| Category | Game | Status |
|---|---|---|
| FastMaths (65% of the Whole Brain Score) | FastMaths (was Quick Maths) | ✅ Built |
| Visual Memory | FlipCard | ✅ Pilot |
| Visual Memory | Hide & Seek | ✅ Pilot |
| Visual Memory | Swap & Spot | ✅ Pilot |
| Short-term Memory | Mind Hold | ✅ Built |
| Short-term Memory | Code Echo (was Number Echo) | ✅ Built |
| Short-term Memory | Shape Squad | ✅ Built |
| Focus & Attention | Spot the Target (replaces Select Me) | ✅ Built |
| Focus & Attention | Catch Me, Follow Me | ✅ Built |
| Observation | Face Match, Spot the Difference, More or Equal | ✅ Built |
| Logic & Reasoning | Odd One Out, Pattern Builder, Number Logic | ✅ Built |
| Speed & Sequencing | Rapid Order, Alphanumeric, Catch the Balloons | ✅ Built |

Area names changed in scoring config version 9 (2026-12-08): Memory Games → **Visual Memory** (all three games are about remembering *where* things are), Working Memory → **Short-term Memory** (see briefly, pick exactly what you saw), Logic → **Logic & Reasoning**, Speed & Accuracy → **Speed & Sequencing** (all three games put things in order, fast). Odd One Out moved from Observation to Logic & Reasoning and More or Equal the other way. The dashboard groups past results by each game's current area.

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
- **3-second pause:** In Mind Hold, Code Echo, Shape Squad, Catch Me, Face Match and Spot the Target, the screen stays blank for 3 seconds (with a small "Get ready… 3, 2, 1") after the pictures hide and before the answer options appear. Change it with `pauseSeconds` in `js/scoring-config.js`.
- **Mind Hold:** 8 rounds (2× 3, 2× 4, 2× 5, 1× 6, 1× 8 cards). The child picks the cards they saw from twice as many cards. Each wrong pick, or card not picked in time, counts as wrong, and the round is scored from the brief's wrong table.
- **Code Echo:** 10 rounds: Easy 3 (3 characters, look 2 s), Medium 2 (4 and 5 characters, 3 s), Hard 3 (6, 6 and 7 characters, 4 s), Super hard 2 (8 characters, 5 s, **5 choices**). In hard and super-hard rounds the code always has at least 2 characters with a look-alike, and every wrong choice is a look-alike swap (B/8, S/5 …) or two neighbours swapped. 1 for correct, 0 for wrong; `% = correct ÷ 10` (scoring config version 9; before that, 8 rounds).
- **Shape Squad:** 8 rounds (2× 3 shapes and 2× 4 shapes in one colour, then 2× 3 and 2× 4 shapes in many colours). The child picks the one column of 3 with exactly the squad shown. The other columns change one shape for a look-alike, or (in colour rounds) swap two colours or change one colour. 1 for correct, 0 for wrong.
- **Catch Me:** 8 rounds (4× 3 shapes from a strip of 6, then 4× 4 shapes from a strip of 8). Look-alikes are the same shape in another colour, or a similar shape in the same colour. The child picks, then presses Done. Round `% = (right − wrong) ÷ shapes shown`, never below 0.
- **Follow Me:** 10 rounds, 2 per level. Easy: 2 blue + 2 white balls. Medium: 3 + 3. Hard: 4 + 4 (with a coloured grid background). Super hard: 1 red, 1 green + 2 white. Extremely difficult: 1 red, 1 green, 1 blue + 3 white. Balls move for 4, 5, 6, 7 and 8 seconds (1 second longer each level). In colour rounds the child is asked which ball was red, then green (then blue). Round `% = right ÷ coloured balls`.
- **Spot the Target:** 7 rounds, each harder: 6 targets among 24 shapes in 9 s; 8 / 32 in 12 s; 10 / 40 in 15 s; 12 / 48 in 18 s (almost all look-alikes); 14 / 60 in 22 s (only look-alikes, shapes turned more); then two **double-target** rounds, where the child looks for two kinds at once (e.g. yellow squares *and* green triangles; some look-alikes mix the two): 16 / 64 in 26 s and 18 / 72 in 30 s. Round `% = (correct taps − wrong taps) ÷ targets`, never below 0. The game score is the average of the 7 rounds. The board picks its columns to fit the screen, so nobody scrolls during a round. The target is shown only before the board (then the 3-second pause); it is not shown again while searching, so the child must remember it. (Scoring config version 9; version 7–8 had 5 rounds with more time, earlier versions 2 rounds.)
- **Face Match:** 8 rounds (3 easy, 3 medium, 2 hard; 5 rounds before scoring config version 9). An original bird face is shown, then the child picks it from 3 look-alikes. 1 for correct, 0 for wrong. All faces in a round are the same colour as the one shown, so the child has to look at the eyes, eyebrows, beak and feathers.
- **Odd One Out** (Logic & Reasoning since version 9): 12 rounds: Easy 3 and Medium 3 with 4 pictures (8 s), Hard 3 with **5 pictures** (9 s; times tables, square numbers, primes, vowels, animal groups), Super hard 3 with **6 pictures** (10 s) and a decoy: one picture looks odd but still follows the rule (e.g. the penguin is still a bird, 2 is still a prime). Bank of 70 questions (18 / 18 / 18 / 16); questions used in the last 5 games on the device are skipped. 1 for correct, 0 for wrong.
- **Pattern Builder** (Logic & Reasoning): 12 puzzles, generated fresh every game, 1 point each → % correct. Mirror image of a grid (hard grids have arrows, which also turn round in the mirror), what comes next with shapes (turning, counting dots, repeating colours; harder rounds combine two rules, super hard three), negative image (dark ↔ light), **quarter turn** (pick the grid turned clockwise; hard 4×4, super hard 5×5 with arrows) and "mirror image of the negative". Standard: Easy 3 (15 s), Medium 3 (20 s), Hard 3 (25 s), Super hard 3 (30 s). Wrong choices are near-misses (one rule broken, one square changed, flipped or turned the wrong way). A **Junior** version (about 4½–9 years) uses only easy and medium puzzles, no arrows and more time; a teacher link can set it with `version=junior` (or `standard`). A one-line explanation follows each answer. Number patterns moved to Number Logic in version 8; version 9 added the quarter turns and super hard rounds and cut the time.
- **Number Logic** (Logic): number patterns, generated fresh every game: pick what comes next, or the missing number (shown as ?), from 4 choices. 10 rounds: Easy ×3 (add or take away 1–5, count in 2s/5s/10s; 20 s), Medium ×2 (missing number, gaps that grow, doubling, halving, square numbers; 25 s), Hard ×3 (two rules taking turns, add the two before, two patterns mixed, ×2 ± 1, ×3, squares ± 1, missing number in growing gaps; 35 s), Super hard ×2 (gaps that double, cubes, primes, n × (n + 1), + then −, ×2 ×3 ×4 ×5, ×3 − 1, a doubling pattern mixed with another; 45 s). A puzzle type is not repeated in one game. One wrong choice is always the likely mistake (e.g. adding the last gap again); the others are 1, 2, 3, 5 or 10 away, spread so the right answer can't be guessed from its place. After answering, the ? fills in and a one-line rule is shown. 1 point per round. Settings in `numberLogic` in `js/scoring-config.js`.
- **More or Equal** (Observation since version 9): two look-alike shapes in one colour are mixed on both sides of a line; both sides have the same number of shapes. The child is not told which shape to count: they work out which shape is the most common overall (always at least 2 more than the look-alike in total), then which side had more of it. The shapes show, then hide, and the child answers: ← Left, = Equal or Right → (keyboard arrows and = work too). Afterwards the shapes come back with the look-alikes faded and the counts shown. 10 rounds: Easy ×3 (4 per side, differ by 2, clearly different pairs such as circle/triangle, 3 s), Medium ×2 (5 per side, differ by 1, similar pairs such as hourglass/diamond, 4 s), Hard ×3 (6 per side, close pairs such as D-shape/rounded box, upright/lying cylinder, 5 s), Super hard ×2 (8 per side, almost the same: 5-/6-point star, hexagon/octagon, 6 s). About 3 rounds in 10 are Equal. 1 point per round. Settings in `moreOrEqual` in `js/scoring-config.js`.
- **Rapid Order** (Speed & Sequencing): tap a grid in order as fast as possible. Standard has 7 rounds: 3×3 numbers (target 6 s), 3×3 letters (7 s), 4×4 numbers (12 s), 3×3 **doubles** (12 s), 4×4 letters (14 s), 4×4 doubles (25 s) and a 5×5 **shuffle** finale (30 s), where the numbers still to find swap places after every correct tap. Doubles: start at 2, 3, 5, 6 or 7 and keep doubling; the grid also holds trap numbers (×3 numbers, a neighbouring doubling chain, sums of two chain numbers), and the Next box shows only "Last 12 × 2 = ?". A wrong tap adds 1 s and lowers accuracy. Round score = min(100, target ÷ time × 100) × accuracy; if time runs out (4 × target) the speed part is scaled by the share found. Junior (about 4½–9) has 5 rounds with 1.5× the time and doubling from 1 or 2; a teacher link can set `version=junior`. Personal bests are kept per child, version and round type. Times and targets are in `rapidOrder` in `js/scoring-config.js`.
- **Alphanumeric** (Speed & Sequencing): letter cards appear in scattered places, then flip over (10X logo on the level's colour: green easy, orange medium, red hard, purple super hard). The child taps them in ABC order. 10 rounds: Easy ×3 (A B C D, 3 s), Medium ×2 (4 letters in a row from the middle, e.g. K L M N, 3 s), Hard ×3 (5 letters skipping one, e.g. D F H J L, 4 s), Super hard ×2 (6 letters with uneven gaps, e.g. C D G K L P, 5 s). A wrong tap ends the round and every card shows its place in the order. Round % = cards in the right order before the first mistake ÷ cards; game score = average of the 10 rounds. Settings in `alphanumeric` in `js/scoring-config.js`.
- **Catch the Balloons** (Speed & Sequencing): water balloons with numbers or letters fall from the sky in groups; number groups and letter groups take turns. The note says ⬆ Small → Big (A → Z) or ⬇ Big → Small (Z → A); the next balloon to catch is always the smallest (or biggest) still in the sky. Balloons glow yellow in the warning zone and flash red in the danger zone, then splash on the grass. Right catch +1, wrong catch −1 (the balloon wobbles and keeps falling), missed 0. Round % = (right − wrong) ÷ balloons, never below 0; game score = average of the 3 rounds. Easy: 15 balloons in 5 groups of 3, numbers 1–20, small → big, 12 s from top to ground. Medium: 25 in 5 groups of 5, numbers 1–50, big → small, 10 s. Hard: 40 in 8 groups of 5, numbers 1–99 with look-alikes (36 / 63 / 37) and letters close together, the order switches every 2 groups (with an "Order changes!" message), 9 s. The sky is sized to the screen so nothing scrolls. At most about 3½ minutes (less when balloons are caught quickly). Settings in `catchBalloons` in `js/scoring-config.js`.
- **Spot the Difference:** 4 rounds (6, 8, 10 and 12 differences; 45, 55, 65 and 75 seconds; before version 9: 3 rounds, 60/75/90 s). The super-hard round has 20 objects and mostly small details and shade changes on small objects. Pictures are generated fresh every round from 6 scene themes, so they never repeat. Round `% = found ÷ differences`; a wrong tap costs 3 seconds. **Every difference is checked before the round starts:** both pictures are drawn off-screen and compared pixel by pixel. A round is made again if any counted difference changes too little to be seen (fewer than 20 square units changing clearly) or if anything changed that is not counted. Each tap circle is then fitted to what really changed (e.g. a kite's tail). Colour changes must be clearly different colours, and only objects that look different when turned round can be flipped.

- **FastMaths:** the child (or the teacher's link) picks the course level (1–6), complexity (Super Easy … Super Hard), 15 / 20 / 30 questions and 25 / 20 / 15 / 10 / 5 seconds per question. Each sum is shown on one line with 4 answer choices (keys 1–4 work on a laptop).
  - **Two scores, always shown together:**
    - **Accuracy** = % of questions right (0–100). 100% can be reached at any setting. This is the game's score for the teacher's target and the Whole Brain Score.
    - **Turbo ⚡** = Accuracy × challenge level, 0–100. Challenge level = complexity weight (1, 1.25, 1.5, 1.75, 2) × speed weight (25 s 1, 20 s 1.1, 15 s 1.25, 10 s 1.5, 5 s 2) ÷ 4, so it runs from 25% (Super Easy, 25 s) to 100% (Super Hard, 5 s). Turbo is 0 below 60% Accuracy, so fast guessing earns nothing.
    - Turbo levels: 0 Warming up · 25 Quick · 50 Super Quick · 70 Lightning ⚡ · 90 Legend 🏆 (`turbo` in the config).
    - Example: 12 / 15 right at Hard, 10 s → Accuracy 80%, Turbo 53 (Super Quick).
  - A teacher link can set an Accuracy target (`target=`) and a Turbo target (`turbo=`).
  - The result card also shows the settings, right answers, points and average answer time.
  - The wrong choices always end in the same digit as the right answer (same remainder for divisions, same denominator for fractions), so a child cannot pick the answer from the last digit alone. In about 1 question in 5 the last choice is "None of these", and half of those times it is the right answer (`noneChance` in the config).

### Two programmes: M³ Genius and 10X Smart Maths (both lesson-based)

FastMaths starts with **Your programme**, then **level → lesson → number of questions → seconds**. Complexities are mixed from the question bank, not chosen.

- **M³ Genius Program**: Beginner, Mover, Explorer, Builder, Master, Challenger, Prodigy, Grandmaster, Vedic Champ. A child completes the course with at least 6 levels, starting by age (4½–7 Beginner, 7–9 Mover, 9+ Explorer); Vedic Champ is an optional advanced level for any age. Levels without questions show as "soon".
- **10X Smart Maths** (was Vedic Maths; the programme key stays `vedic`, so website links and saved results keep working): five levels, **Fundamental** (6 weeks), **Accelerator**, **Strategist**, **Master** and **Grand Master** (12 weeks each). Smart techniques come first and Vedic techniques in the later levels, so a child can start at 7 (the old course was for 9+). **FastMaths** uses the Vedic Maths question bank under the new level names: Basics → **Accelerator**, Advanced → **Strategist**, Master → **Master**, Grandmaster → **Grand Master** (same questions, same question ids). Fundamental children do not practise FastMaths yet. Teacher links and saved choices with the old names still work, and the dashboard shows results saved before the rename under the new names (`oldLevels` in the config; the saved results themselves are not changed).
- Each level has 10 lessons. Questions come from the child's lesson (about half) and earlier lessons of the level (revision), spread over complexities in proportion to the question file. A teacher link can choose "this lesson only" (`only=1`).
- Seconds per question apply to Medium questions; others are scaled (Super Easy 0.6×, Easy 0.8×, Hard 1.3×, Super Hard 1.6×).
- **Turbo = weighted accuracy × speed level.** Weighted accuracy = weight of the correct answers ÷ weight of all questions in that quiz (Super Easy 1 … Super Hard 2), so it is fair whatever mix comes up; speed level = 50% at 25 s … 100% at 5 s. Turbo is 0 below 60% accuracy.
- Answers: fractions in simplest form with mixed and improper together (`1 2/3 = 5/3`); remainders as `98 R 2`; imperfect square roots as working and simplified form (`56 36/112 = 56 9/28`); decimals exactly as written; "Check with Beejank" questions have two choices.
- **A logged-in child's own programme** comes from their account (Students page) and is locked. A teacher link with `program=vedic` or `program=m3` sets the quiz programme; when it differs from the child's own programme the quiz is a **proficiency check**: shown on the result card and dashboard, **not** counted in the Whole Brain Score.
- Teacher links, e.g. `games/fast-maths.html?program=m3&level=Explorer&lesson=4&only=1&questions=20&seconds=10&target=70&turbo=50`. The hub link builder and the start-screen share box both offer these options.

### M³ Genius questions

`data/m3-genius-questions.xlsx`, one sheet per level, columns Question · Lesson · Technique · Complexity · Correct Answer. After a change run `python3 tools/build_fast_maths_m3.py`. It recalculates every answer (method hints such as "Dot method:" are removed from what the child sees) and **stops with a list of rows** if an answer disagrees. It writes `js/data/fast-maths-m3-bank.js` and `data/m3-genius-answers.xlsx` (what the child sees). The older complexity-based file and tool (`data/fast-maths-questions.xlsx`, `tools/build_fast_maths.py`) are kept only as a fallback.

### 10X Smart Maths questions (the Vedic Maths bank)

`data/vedic-maths-questions.xlsx`, one sheet per level (Accelerator, Strategist, Master, Grand Master; the old sheet names still work), columns Question · Lesson · Technique · Complexity · Correct Answer. After a change run:

```
python3 tools/build_fast_maths_vedic.py
```

**Tenex videos.** The **Videos** sheet in the same workbook lists every technique once per level (75 now: Accelerator 22, Strategist 31, Master 22; Grand Master once its questions are in), with a code (`VB-07` = Accelerator technique 7; codes keep the letters of the old level names, VB = Basics/Accelerator, VA = Advanced/Strategist, VM = Master, VG = Grandmaster/Grand Master, because codes never change), the Tenex age for the level (8 / 10 / 12 / 15), the lessons it is used in and how many questions the bank has. Paste each video's link in the yellow **Video link** column (the same link twice is fine when two levels share a video). After adding questions or a level run `python3 tools/make_video_sheet.py`: new techniques get the next free code, and links, titles and notes already typed in are kept. Codes never change, so teachers can use them in homework. **M³ Genius shares the same videos**: its Vedic lessons (Explorer + Builder ≈ Accelerator, Master + Challenger ≈ Strategist) use the same technique names, so the script reads `data/m3-genius-questions.xlsx` and fills in the **Also shown in M³ Genius** column (e.g. "Builder L2–10; Master L1, 3, 6"). A technique taught at two Smart Maths levels is shown in M³ Genius with the video of the first level that teaches it. The script lists any M³ Genius technique whose name matches no Smart Maths row, so names can be kept the same in both workbooks. **In the app** (`js/videos.js`, links in `js/data/tenex-videos.js`, made by the same script): FastMaths shows a **▶ Watch Tenex explain** button for each technique of the chosen lesson that has a video (M³ Genius and Smart Maths), and after a quiz one for every technique the child got wrong; the parent dashboard adds one next to weaker techniques. A technique without a link shows no button. Vimeo, YouTube and Bunny Stream links play in a pop-up. **Only registered students:** see `tools/video-token/README.md` (Vimeo or Bunny locked to the website, or Bunny with a token from the website's login, `videos.bunnyTokenUrl` in `js/scoring-config.js`).

It recalculates every answer and **stops with a list of rows** if any answer in the file disagrees, so a typing slip never reaches a child. It writes `js/data/fast-maths-vedic-bank.js` and `data/vedic-maths-answers.xlsx` (what the child sees: question, right answer and the wrong choices). Format the Correct Answer column as Text so Excel does not turn fractions like 7/9 into dates.

### FastMaths questions

The questions live in `data/fast-maths-questions.xlsx` (one sheet per level; column A = question, column B = complexity). After changing it, run:

```
python3 tools/build_fast_maths.py
```

This rebuilds `js/data/fast-maths-bank.js` (questions, answers and look-alike wrong answers) and writes `data/fast-maths-answers.xlsx`, which lists every calculated answer and flags repeated questions. Method hints such as "Dot method:" or "10 Base:" are removed, so the child has to choose the technique. Division on its own is answered as quotient and remainder (`98 R 2`), fractions in simplest form, "Complement of N" to the next power of ten, and "Beejank" as the single-digit digit sum.

A teacher link can fix the settings: `games/fast-maths.html?level=3&complexity=hard&questions=20&seconds=10&target=60&turbo=50`. Teachers can make one from the hub's link builder, or from the "Teachers: share a link with these settings" box on the FastMaths start screen.

Students who open a link log in first and then land on that game. **Links only work once the games are on a public website.** Set `siteUrl` in `js/scoring-config.js` to that address (e.g. `https://www.the10xschool.com/brain-games/`) so every copied link points there.

## Weekly progress dashboard

`dashboard.html` (linked from the hub) shows a **Whole Brain Score per student, week by week** (weeks start on Monday).

- **Class overview:** for the chosen week, the class average Whole Brain Score (with change from last week), how many students played, games played and teacher targets reached, plus a sortable table of every student's Whole Brain Score and area scores.
- **One student:** this week's Whole Brain Score with the change from last week, the best FastMaths Turbo of the week, a 12-week trend chart, a tile per brain area (score, change, 12-week sparkline), the games played this week (tries, week score, best, target) and the recent games with their check codes. "Print report" gives a clean page for parents.
- **How the weekly score is worked out** (`wholeBrain` in `js/scoring-config.js`):
  - game score for the week = average of that week's tries (`weeklyGameScore` can be `"best"` or `"latest"` instead)
  - area score = average of the games played in that area that week; an area not played that week keeps its last score for up to 4 weeks (shown with ↺)
  - **Whole Brain Score = 65% FastMaths + 35% Brain Games** (`fastMathsWeight`, `brainGamesWeight`). Brain Games = average of the six brain areas (`areaWeights`, all 1).
  - **FastMaths score = Accuracy + 20% × Turbo × ramp**, never above 100 and never below Accuracy (`fastMathsTurboBonus`). The ramp phases the bonus in: nothing at 60% Accuracy, full from 80%. So accuracy comes first, speed is rewarded once accuracy is solid, and rushing at fast settings barely pays. Examples: 60% at Super Easy/20 s → 60; 75% at Medium/10 s → 81; 65% rushing at Super Hard/5 s → 68; 90% at Hard/10 s → 100. The FastMaths result card shows the value as "Counts in Whole Brain Score as".
  - If a child has no FastMaths (or no Brain Games) score yet, the Whole Brain Score uses the part that exists and is marked with `*`.
  - Results saved under the old name (`quickMaths`) are counted as FastMaths.
- **Where results come from:** the database. Teachers see their own students, admins everyone (with a teacher filter), a student only their own page. "Show sample data" shows made-up students so the layout can be seen before there are real results.
- **Pause weeks** (school exams, holidays) are set for the whole school by an admin, or for a class or one student by their teacher.
- **Opening the final exam:** choose the student → *Final exam readiness* → **Open the final exam**. It closes by itself when the student hands it in.

## Final exams and practice papers

`exam.html` (hub: **📝 Exams & practice**) has the M³ Genius final exam for Beginner, Mover, Explorer, Builder, Master and Challenger, and the **practice papers** for each level: **Revision 1**, **Revision 2** and the **Model exam**, all from the Google Forms. Share a link with the level and paper filled in, e.g. `exam.html?level=Explorer` (final) or `exam.html?level=Explorer&paper=Model`.

- **The final exam is locked** until the teacher opens it for that student and level.

- **Practice papers** never count as the exam result and get no certificate. They can be taken as often as the child likes, and the result page shows **every question with the right answer** (the final exam never does).
- **For the child:** choose the level and the paper, then answer one question at a time with Back / Next, or tap a question number to jump. 🚩 marks a question to check later. Before handing in, a check screen lists unanswered and flagged questions.
- **No time limit.** The form's time (40 min to 1 hour) is shown as a guide; the time taken is recorded (only while the page is open).
- **No copying the questions** (every paper): the sums can't be selected, copied, dragged or long-pressed, and right-click is off on the question card; anything copied anyway pastes as "Exam question – please work it out yourself 🙂". The answer boxes work as usual. This stops copy-and-paste into a search, not a child typing the sum into a calculator or using a second device.
- **Leaving the exam** (final exams only): switching to another tab, app or window is recorded with the time, how long and which question was on screen, and the child sees "You left the exam. Your teacher can see this." when they come back. Closing the page and opening the exam again later is recorded as "closed". The teacher sees it on the result ("Left the exam 2 times (1 min 5 s) – on Q12, Q18", with each time listed), as a 👀 badge in the results list and on the dashboard. It never changes the marks. Short switches under 1 second are not counted. Saved in the result as `leaves: [{at, sec, q, closed?}]`.
- **Saves itself** after every answer, on the device and in the database. Closing the page loses nothing: the start screen offers **Carry on** (or Start again), on another device too.
- **First attempt is official** (`exams.firstAttemptOfficial`). Later attempts are marked Practice. The teacher can make any attempt the official one.
- **The child sees** the score, marks, and how many were right in each part, **never the correct answers**. A check code (like the games) is fixed when the exam is handed in.
- **Answer types:** numbers (spaces, commas, $ / ₹ and units like "grams" are ignored; divisions have Answer + Remainder boxes, e.g. 7 R 32, except dividing by 25, 50 or 125, which is answered as a decimal; fractions are written as a fraction or a mixed number, e.g. 31/24 or 1 7/24; square roots as the number), multiple choice, pictures (colour squares, the maze, emoji drawings), true / false (Beejank: May be correct / Wrong), the number grids (tap a letter, then its number; 1 mark per letter), fill in the blank and short answers (small spelling slips accepted, plus the extra answers in "Also accept"; "any 2 of: Bharati / Bharathi, Krishna, Tirthaji / Tirtha" in "Also accept" means at least 2 of those parts in any order, each with its own spellings, and "any 1 of: Sharing" means any answer with that word), and written answers for the teacher.
- **Memory questions** have no study screen: the child recalls the workbook lists with the technique from class. Peg questions show the peg pictures: 1 arrow and 2 hanger are the school's own pictures (written `⬆️` and `[hanger]` in the workbook, because there is no hanger emoji and 🪝 is a hook), then 3 🦋, 4 ⛵, 5 🐟, 6 🤡, 7 🏁, 8 🕷️, 9 🍦, 10 🍽️.
- **Teacher review** (`exam.html?review=1`, or **📝 Exam results** on the hub and the dashboard): every paper of the teacher's students, or everyone's for an admin; each answer next to the correct one (red = wrong); marks for written answers; **Mark right / Mark wrong** for anything the app marked unfairly; **🎓 Certificate** opens the certificate already filled in, once the attempt is official, fully marked and at least 70%. The dashboard's Final exam readiness card lists each child's exams.
- **Questions and answers** come from `data/m3-final-exams-DRAFT.xlsx` (finals) and `data/m3-practice-papers-DRAFT.xlsx` (practice papers). After a change, run `python3 tools/build_exams.py` (it writes `bank-finals.js` and `bank-practice.js` in `supabase/functions/exams/` and prints the marks per paper), then put the function online again: `npx supabase functions deploy exams --project-ref vnwacjzpzyblrvastejt`. The practice workbook and the Challenger sheet of the finals workbook are made from the Google Forms export by `python3 tools/forms_to_workbook.py`: sums are worked out by `tools/mathexpr.py`, word problems are in its `OVERRIDES` list with the working, yellow rows need checking, and grey rows wait for a picture (left out of the app until the picture is added). Running it again replaces the practice workbook and the Challenger sheet, so make lasting changes in `OVERRIDES`. **Marks** (column I) are copied from the Google Forms (finals 50 / 50 / 50 / 60 / 60 / 60; the school added sums to the Beginner, Mover and Explorer finals on 9 Dec 2026 so they are 50 each, and 2 Vedic Maths sums to the Master final (Q39–40) on 10 Dec 2026 so it is 60; their Google Forms need the same sums): empty = 1 mark (grids: 1 per letter); the Master mind map is 5 marks, worked out from the form total because the export can't read upload marks. The export itself is kept in `data/google-forms-answer-keys-2026-12-09.xlsx` (24 forms: the final, model and revision tests for Beginner to Challenger). To copy the answer keys, marks and pictures straight out of the Google Forms, use the Apps Script in `tools/google-forms/` (step-by-step guide in its README).
- **Pictures:** the maze is the original; the Beginner object choices use the workbook's Memory Boost drawings (`assets/exams/m3-beginner-*.png`), all in one dark colour so the colour questions don't give the answer away. Peg sums use the school's peg key (1 arrow and 2 hanger are the school's pictures, `assets/exams/peg-*.png`; 3 🦋, 4 ⛵, 5 🐟, 6 🤡, 7 🏁, 8 🕷️, 9 🍦, 10 🍽️). The Explorer revision 2 and model "Memory Maths" sums are the forms' own, typed in from the pictures the school sent (9 Dec 2026).
- **Series sums that stop on an odd one out** (Challenger final 38 and 39, e.g. "34 + 36 … + 83"): the school's method is to add up to the next number in the series (84) and take away 1, so 1533 and 9580.
- **Not in the offline app yet:** photo upload (the Master mind map is shown on paper and marked by the teacher), and 10X Smart Maths exams (add a workbook in the same layout).

## Level certificate

`certificate.html` (linked from the hub) makes the **certificate of completion** for a level, in the school's design (A4 landscape): the child's name, the level badge and graduation cap, "Level of M³ Genius Program / 10X Smart Maths with … Grade at The 10X School, Madurai, India", the date, the founder's signature and a **QR code**.

- **Teachers:** choose the student (or open it from a marked exam, already filled in), check the level, Final exam score and date, then **Give & print**. The certificate is stored, the student finds it on their hub, and the list below the form shows every certificate given, with **Withdraw**. The grade is worked out from the score. Below the pass mark (70%) there is no certificate, only a "keep practising" note.
- **Settings** (`certificate` in `js/scoring-config.js`): pass mark, grade table (confirmed by the school: A+ 95, A 90, B+ 85, B 80, C+ 75, C 70; below 70 no certificate), brands and signers (below), `verifyUrl`, and per level the badge and cap artwork. **M³ Genius**: all 9 level logos are in (`logo-m3-*.png`); the level name arches over the logo in the level's colours (`colors`), shrinking to fit long names like Grandmaster. **10X Smart Maths**: a striped letter logo per level with the level name under it in the letter's colour (`below`): F (Fundamental) and S (Strategist) are drawn by `tools/make_letter_logos.py` in the style of the school's letters; A (Accelerator), M (Master) and G (Grand Master) are the school's Vedic letters. The old Vedic levels (Basics, Advanced, Grandmaster) stay in the settings with `old: true`, so certificates already given still open, but are not offered. Levels without any artwork show the level name in a frame. **Graduation caps** are coloured per level: M³ Genius caps in the main colour of the level's logo with a second logo colour for the band and tassel; Smart Maths caps in the letter's colour with a lighter shade for the band and tassel. To change a colour, edit `tools/make_caps.py` and run `python3 tools/make_caps.py` (it repaints `cap-steel.png`).
- **Partner (LTP) and trainer:** the admin picks the **Partner** (The 10X School or a licensed teaching partner such as Beads & Brain) and, if a trainer taught the child, the **Trainer**. A partner's certificate has its own logo (top right), "at …" line (e.g. Beads & Brain LLC, USA), watermark and footer (website, phone), plus "Powered by The 10X School, India" and the seal with the 10X head. The partner's **founder always signs** on the left (Karthik Subramanian for The 10X School, Devisri for Beads & Brain). A chosen trainer **signs as well**, on the right, and the date then moves under the certificate number; "<founder> only" (or the founder as trainer) gives one signature. Only the chosen partner's trainers are listed. The choice is remembered on that computer and is part of the link (`brand=10x&signer=minu`; `signer=` empty = founder only), so the website can send it too. Add partners in `certificate.brands` (with `founder`) and trainers in `certificate.signers` (name, role, signature file, which partners they sign for); a trainer without a signature file gets their name and role only. Signatures: a transparent PNG in `assets/certificate/` (e.g. `sig-karthik.png`), about 400 × 200 px.
- **Certificate number and QR code:** the QR code opens `verifyUrl` + the certificate number (e.g. `https://the10xschool.com/verify/M3-BEG-2611-K3F9`). Numbers are programme-level-YYMM-code; the 4-letter code avoids 0/O and 1/I/L so it can be read out. The database gives each certificate its number when it is given, and printing the same one again keeps it. `verify.html` shows the name, programme, level, grade and date, or that it was withdrawn or does not exist.
- **Artwork** is in `assets/certificate/`: the background, swirls, logo, signature and seal were cut from the school's sample certificates; badges and caps likewise. Replace any file with a clean export from the original design to sharpen it (same size and position). Fonts: Cinzel Decorative (name) and Noto Serif (text), SIL Open Font License. QR codes: qrcode-generator by Kazuhiko Arase (MIT), `js/vendor/qrcode.js`. The background (`background-plain.jpg`) has no logo, signature or footer text; these are separate layers, cut from the original artwork and the school's blank Beads & Brain certificate by `tools/make_certificate_layers.py`; the 10X logo, and the sizes and places of the logo, signature and signer lines, follow the school's blank 10X certificate. Partner certificates also get the seal with the 10X head (`seal-10x-head.jpg`) and the "Powered by The 10X School, India" artwork (`powered-by-10x.jpg`) from that blank.

## New student applications

New students apply on the school website: **https://www.the10xschool.com/application**. Applications are saved in the website's Supabase database, and admins see them under **Admin → Applications**. That code is in the website repository (`Amethesh/10xSchool`), not here.

`register.html` here only forwards to that form, so links shared earlier still work. The hub links to it as **🧾 New student application**. The Google Form is no longer used.

## Keeping it light for children

- **Weekly mission** (hub): one FastMaths game plus one game from each Brain Games area that has games. That is all a child needs each week (about 45 minutes). The yellow button on the home page opens the game in the next area that the child has not played for the longest, so the mission alone brings up every game at least once in 4 weeks. Extra play is just for fun. Settings: `weeklyMission`.
- **Every game once a month** (`reminders`): a rolling 4-week check, because a game a child skips may be one they find too hard, too easy or boring. On the home page a game picture says **New** until the game is played, and how many weeks ago it was played after 2 weeks. The dashboard shows a **Not played (4 wks)** count per child in the class table (hover for the names) and an **Every game once a month** card on each child's page. A fortnight was too short: one game per area each week is 12 Brain Games in 2 weeks, fewer than the 18 games. Messages outside the app (phone, email) need the website (see the developer section).
- **Gentle daily limit:** after 20 minutes of play in a day (`wellbeing.dailyNudgeMinutes`), the next game start shows a friendly "time to rest" message once that day. "One more game" still works; it never blocks.
- **Pause weeks** (dashboard): a teacher marks a week as a pause for one child or their whole class, an admin also for the whole school (school exams, holidays). Pause weeks don't count in averages, the mission habit, or the 4-week carry of area scores.
- **Practice minutes** (dashboard): minutes per week per child, flagged above 90 ("a lot") or below 20 ("little").
- **Final exam readiness** (dashboard, per child; rules confirmed for the pilot): weekly mission done in at least 8 of the last 12 non-paused weeks, and a Whole Brain Score average of at least 60 over the last 4 non-paused weeks (`eligibility`). Once on the website, also: all 10 lesson revisions and both level revisions passed (best score ≥ 70%) and the model exam taken. The teacher always decides and can enable the final for any child (override recorded with name, date and reason). Review the Whole Brain Score threshold after 4–6 weeks of pilot data.

## Updates reach every browser (version numbers)

Every script and stylesheet link in the pages carries a version number, e.g. `js/core.js?v=3fa1c09e`
(the start of the file's SHA-1). When a file changes, its number changes, so browsers load the new file
instead of an old copy from their cache; unchanged files stay cached. **After changing any `.js` or `.css`
file, run `python3 tools/stamp_version.py` before pushing** (`--check` only lists pages that need it).
`tools/build_site.py` refreshes the numbers in `dist/` as well.

## The look

- **Tenex**, the sun in the green cape, is the school's mascot. The site has twelve poses in `assets/tenex/` (`idle`, `wave`, `think`, `cheer`, `oops`, `fly`, `point`, `clap`, `thumbs`, `flex`, `trophy`, `sleep`), small self-moving SVG files; the originals and other versions are in `tenex2/`. The last six are drawn in `tenex2/src/more.mjs`; `node tenex2/src/site.mjs` writes them again. In a script: `TenXApp.tenex("wave")`. Tenex greets on the home page, the game start page, the score card, login and exams, but never appears while a child is playing or answering, and never looks sad about a low score.
- **Home** (`index.html`, `css/hub.css`): a greeting with seven small suns, one for each part of the week (FastMaths and the six brain areas). A sun lights up when that part is done. The yellow button always opens the one game to play next. Below it, every game is a picture with its name, grouped by brain area. The pictures are drawn in `js/game-art.js`.
- **Tabs** (`js/app.js`): Home, My scores, My exams for students; Games, Progress, Students, Exams, Certificates for staff. Along the bottom on phones; hidden while playing or in an exam.
- **On the score card** Tenex reacts to the result: trophy for a new best score, cheer for 90% or a reached target, clap from 70%, thumbs up from 40%, and flex ("let's try again") below that. A passed official exam gets the trophy, and the rest screen shows him asleep.
- **Tenex speaks** after a game, after an exam and on the rest screen. The 18 recordings are in `assets/voice/` (full-quality MP3s in `tenex2/voice/`), and the words are in the `SAYS` list in `js/core.js`; the same words show in a bubble under him, and a tap plays them again. The sound button in the top bar switches him off too. To add a line, record it on ElevenLabs with voice `Jr72SE8p9OcJmr8hyX0D`, save it as the next number (`great-4.m4a`) and add its words as the next item in `SAYS`.
- **The logo** of the site is in `assets/brand/`: `logo.svg` (top bar), `logo-tagline.svg` (login pages) and `mark.svg` (browser tab). Half a head, half of Tenex's sun. The **certificate keeps the school's original logo** (`assets/certificate/`).
- **One top bar** for every page, made by `TenXApp.bar` in `js/app.js`: logo, Back, tabs, sound, account. A game or exam sets the Back button with `TenX.bar({ back, playing })`; while playing, the tabs give way to the name of the game, and Back in an exam asks first.
- **Icons** of buttons, tabs and cards come from Hugeicons (free set, MIT licence) in `js/ui-icons.js`: `TenXUI("home")`.
- **Choices** are sliders and switches (`TenX.slider`, `TenX.choice`, `TenX.onChoice` in `js/core.js`), and the start button is always in sight. Long lists (answers after a game or paper) come last and are folded (`TenX.folded`).
- **Few colours**, all taken from Tenex and set at the top of `css/main.css`: green for things to press, yellow for the one main button, and four soft tints behind the game pictures (`tint` in `js/scoring-config.js`). Only the pieces inside a game use more colours, where the colour is part of the game.
- **Yellow buttons** only start or save something. Anything with a darker bottom edge can be pressed.
- **My scores**: a child sees the Whole Brain Score and one card per part of the week, with its icon, score and "Played this week" or "Play this week" (the card opens those games); everything else is under "Full report for parents".

## Fonts

Titles, buttons and numbers use **Baloo 2** and everything to read uses **Nunito**, the same two fonts as the lesson videos, bundled in `assets/fonts/` (SIL Open Font License) so the site looks the same on every device. Code Echo keeps Atkinson Hyperlegible for its letter-and-number tiles, because that font is designed so look-alike characters (B/8, S/5, Z/2) are easy to tell apart.

## What is saved for a game

One row in `game_results` per finished game: the student, game, score, target, time, settings and check code, and in `detail` every round and answer, so scores can be worked out again if the scoring rules change. A game page announces the result as a `tenx:result` event; `js/app.js` saves it.

## One-file copy of FastMaths (for trials)

`standalone/fastmaths.html` is FastMaths in a single file: scripts, both question banks, styles, fonts and logo are all inside, and it needs no internet. Send it to students, open it in any browser, or put it on any web host as one file. It has **no login and saves nothing to the database**: results stay in each student's browser; students send a screenshot of the score card (it has a check code). Teacher links made from its share box point to the same file with the settings locked. Rebuild after changing the game or the banks:

```
python3 tools/build_standalone.py
```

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
