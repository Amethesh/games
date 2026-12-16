/*
 * The 10X School — Brain Games scoring & timing settings.
 *
 * Everything a teacher/admin may want to tune lives here, so formulas can be
 * changed without touching game code. Raw round data is always saved with each
 * result, so scores can be recomputed later if these numbers change.
 *
 * "Wrong tables": index = number of wrong answers in the round, value = round score %.
 * e.g. for 4 items: 0 wrong → 100%, 1 wrong → 80%, 2 → 50%, 3 → 0%.
 */
window.TENX_CONFIG = {
  version: 9,  // bump whenever scoring rules change (saved with every result)

  // Public address of the games folder, used in links that teachers copy and share,
  // e.g. "https://www.the10xschool.com/brain-games/". Leave empty to use the address the page is opened from.
  siteUrl: "",

  // Where the progress dashboard loads everyone's results from once the website collects them:
  // a URL that returns a JSON array of result records (the same objects the games send). Empty = this device only.
  resultsUrl: "",

  // Whole Brain Score, worked out week by week (weeks start on Monday):
  //   Whole Brain Score = 65% FastMaths + 35% Brain Games
  //   - FastMaths score     = the week's FastMaths score: Accuracy + a Turbo bonus (see fastMathsTurboBonus)
  //   - Brain Games score   = average of the six brain areas (memory, working memory, focus,
  //                           observation, logic, speed), each = average of its games that week
  //   - game score for a week = the average (or "best" / "latest") of that week's tries
  //   - a part or area not played that week keeps its last score for up to `carryWeeks` weeks;
  //     if one part has no score at all yet, the Whole Brain Score uses the other part and is marked incomplete.
  wholeBrain: {
    fastMathsWeight: 65,
    brainGamesWeight: 35,
    // FastMaths score = Accuracy + share% × Turbo × ramp (never above 100, never below Accuracy).
    // The ramp phases the bonus in: 0 at rampFrom% Accuracy, full at rampTo% Accuracy and above.
    // So accuracy comes first; speed is rewarded once accuracy is solid, and rushing barely pays.
    fastMathsTurboBonus: { share: 20, rampFrom: 60, rampTo: 80 },
    weeklyGameScore: "average",
    carryWeeks: 4,
    areaWeights: { memory: 1, working: 1, focus: 1, observe: 1, logic: 1, speed: 1 }
  },

  categories: {
    fastMaths: { name: "FastMaths",          color: "#c2185b" },
    memory:   { name: "Visual Memory",      color: "#0e6ba8", short: "Visual" },
    working:  { name: "Short-term Memory",  color: "#e8702a", short: "Short-term" },
    focus:    { name: "Focus & Attention",  color: "#2e7d32", short: "Focus" },
    observe:  { name: "Observation",        color: "#9c27b0", short: "Observe" },
    logic:    { name: "Logic & Reasoning",  color: "#263238", short: "Logic" },
    speed:    { name: "Speed & Sequencing", color: "#0d9bd6", short: "Speed" }
  },

  // ---- Keeping it light: the weekly mission and gentle limits ----
  // One FastMaths game + one game from each Brain Games area (that has games) each week is all a child needs.
  weeklyMission: { fastMaths: 1, oneGamePerArea: true, revisionTest: false /* true once revision tests are on the website */ },
  wellbeing: {
    dailyNudgeMinutes: 20,   // after this many minutes of play in a day, a friendly "time to rest" message (not a block)
    weeklyHighMinutes: 90,   // dashboard flags weeks above this ("a lot")
    weeklyLowMinutes: 20     // … and below this ("little practice")
  },
  // Final exam readiness (shown on the dashboard; the teacher still enables the exam).
  // Confirmed by the school for the pilot. Revision tests and the model exam join the checklist
  // once they are on the website: all 10 lesson revisions and both level revisions passed (best ≥ 70%),
  // model exam taken.
  eligibility: {
    missionWeeksRequired: 8, missionWindowWeeks: 12,   // weekly mission done in at least 8 of the last 12 (non-paused) weeks
    wbsAverageWeeks: 4, wbsMin: 60,                     // Whole Brain Score averaged over the last 4 non-paused weeks
    revisionPassPct: 70, lessonRevisions: 10, levelRevisions: 2, modelExam: "taken"
  },

  // Final exams (exam.html; questions in js/data/exams-*.js, made by tools/build_exams.py).
  // No time limit: the form's time is shown as a guide and the time taken is recorded.
  // The first submitted attempt per child and level is the official score; later attempts are practice.
  // The child sees how many were right in each section, never the correct answers; the teacher sees everything.
  exams: {
    firstAttemptOfficial: true,
    teacherPin: ""        // optional PIN for the teacher's review on a shared device ("" = none)
  },

  // Tenex videos (js/videos.js): links come from the Videos sheet of data/vedic-maths-questions.xlsx.
  // bunnyTokenUrl: only for Bunny Stream with token authentication on: the website address that gives a
  // logged-in student a short-lived token, e.g. "https://the10xschool.com/tenex-video-token.php"
  // (code in tools/video-token/). Leave "" for Vimeo, YouTube, or Bunny without tokens.
  videos: {
    label: "Watch Tenex explain",
    bunnyTokenUrl: ""
  },

  // Level completion certificate (certificate.html), given for a Final exam score of at least `passPct`.
  // The QR code opens verifyUrl + the certificate number, where the website confirms the certificate.
  // Grades (confirmed by the school): [lowest %, grade], highest first. Below passPct: no certificate.
  certificate: {
    passPct: 70,
    grades: [[95, "A+"], [90, "A"], [85, "B+"], [80, "B"], [75, "C+"], [70, "C"]],
    // Brand: The 10X School or a licensed teaching partner (LTP). Each has its own logo (top right), "at …" line,
    // watermark, footer (website, phone) and, for a partner, the "Powered by The 10X School" note (poweredByImage: the
    // artwork from the school's blank certificate; poweredBy: the same as text if there is no image) and the seal
    // with the 10X head (seal). underline: false = the website isn't underlined. watermarkBox: [top, width] in pixels of
    // the 2000-wide certificate (default [312, 700]); the watermark is always centred over the seal.
    brands: {
      "10x": { name: "The 10X School", founder: "karthik", logo: "brand-10x.png", school: "The 10X School, Madurai, India", watermark: "watermark.png",
        website: "https://the10xschool.com", phone: "+91 97872 20578", poweredBy: "" },
      "beads-brain": { name: "Beads & Brain (LTP)", founder: "devisri", logo: "brand-beads-brain.png", school: "Beads & Brain LLC, USA", watermark: "brand-beads-brain-mark.png", watermarkBox: [405, 785],
        website: "https://the10xschool.com", phone: "+1 7044905731", underline: false,
        poweredBy: "Powered by The 10X School, India", poweredByImage: "powered-by-10x.jpg", seal: "seal-10x-head.jpg" }
    },
    // Who signs. The brand's founder (brands.*.founder) always signs on the left. A trainer chosen on the page signs
    // as well, on the right, and the date moves under the certificate number; when the founder is the trainer there
    // is one signature. brands: which brands they sign for. signature: a transparent PNG in assets/certificate/
    // ("" = no signature yet: the name and role are printed on their own).
    signers: [
      { id: "karthik", name: "Karthik Subramanian", role: "Founder & Mentor", signature: "sig-karthik.png", brands: ["10x"] },
      { id: "minu", name: "Minu", role: "Trainer", signature: "", brands: ["10x"] },
      { id: "devisri", name: "Devisri", role: "Founder & Mentor", signature: "sig-devisri.png", brands: ["beads-brain"] }
    ],
    verifyUrl: "https://the10xschool.com/verify/",
    showNumber: true,   // print the certificate number under the QR code
    programs: {
      m3: {
        name: "M³ Genius Program", short: "M3",
        // logo: level logo (assets/certificate/), drawn under the level name, which arches over it in
        // the colours given (top, bottom of the letters). cap: graduation cap in the logo's colours (made by tools/make_caps.py).
        levels: {
          Beginner: { logo: "logo-m3-beginner.png", colors: ["#3a86c8", "#123e6e"], cap: "cap-m3-beginner.png" },
          Mover: { logo: "logo-m3-mover.png", colors: ["#eaa83e", "#d0496f"], cap: "cap-m3-mover.png" },
          Explorer: { logo: "logo-m3-explorer.png", colors: ["#8d4bd0", "#1b2148"], cap: "cap-m3-explorer.png" },
          Builder: { logo: "logo-m3-builder.png", colors: ["#e58f3a", "#8a4b1c"], cap: "cap-m3-builder.png" },
          Master: { logo: "logo-m3-master.png", colors: ["#eaa21f", "#7a4a10"], cap: "cap-m3-master.png" },
          Challenger: { logo: "logo-m3-challenger.png", colors: ["#e0613a", "#8c2a1a"], cap: "cap-m3-challenger.png" },
          Prodigy: { logo: "logo-m3-prodigy.png", colors: ["#f0913f", "#5a2d12"], cap: "cap-m3-prodigy.png" },
          Grandmaster: { logo: "logo-m3-grandmaster.png", colors: ["#4da83f", "#1c5a1a"], cap: "cap-m3-grandmaster.png" },
          "Vedic Champ": { logo: "logo-m3-vedic-champ.png", colors: ["#d98a2c", "#6b3fa0"], cap: "cap-m3-vedic-champ.png" }
        }
      },
      // 10X Smart Maths (was Vedic Maths; the key stays "vedic" so the website's links and records keep working).
      // Smart techniques first, Vedic techniques in the later levels; a child can start at 7.
      vedic: {
        name: "10X Smart Maths", short: "SM",
        levels: {
          // logo + below: the letter logo with the level name under it, in that colour. weeks: course length.
          Fundamental: { logo: "logo-smart-fundamental.png", below: "#2d840e", cap: "cap-vedic-basics.png", weeks: 6 },
          Accelerator: { logo: "logo-vedic-advanced.png", below: "#024768", cap: "cap-vedic-advanced.png", weeks: 12 },
          Strategist: { logo: "logo-smart-strategist.png", below: "#0e8a8a", cap: "cap-smart-strategist.png", weeks: 12 },
          Master: { logo: "logo-vedic-master.png", below: "#7d0d71", cap: "cap-vedic-master.png", weeks: 12 },
          "Grand Master": { logo: "logo-vedic-grandmaster.png", below: "#bc470a", cap: "cap-vedic-grandmaster.png", weeks: 12 },
          // levels of the old Vedic Maths course (old: not in the level list), so certificates already given still open
          Basics: { logo: "logo-vedic-basics.png", below: "#2d840e", cap: "cap-vedic-basics.png", old: true },
          Advanced: { logo: "logo-vedic-advanced.png", below: "#024768", cap: "cap-vedic-advanced.png", old: true },
          Grandmaster: { logo: "logo-vedic-grandmaster.png", below: "#bc470a", cap: "cap-vedic-grandmaster.png", old: true }
        }
      }
    },
    defaultCap: "cap-steel.png"
  },

  // Every Brain Game at least once a month (rolling 4 weeks). On the hub, a game not played for `badgeDays` gets an
  // amber badge; after `everyDays` a red one, and it joins the "Games waiting for you" list. The weekly mission links
  // each area to the game that has waited longest, so the mission alone covers every game in 4 weeks.
  // The teacher dashboard lists, per child, the games not played in the last `everyDays` days.
  reminders: { badgeDays: 14, everyDays: 28 },

  games: {
    flipcard: {
      title: "FlipCard",
      category: "memory",
      measures: "Positional memory",
      cards: 20,                // 10 pairs
      seconds: 120,
      pointsPerMatch: 1,
      penaltyRepeatMiss: 0.5,   // a miss where a card you had ALREADY seen was opened again
      // Score % = real score ÷ scored pairs.
      // The last pair opens by itself once the second-last pair is found, and is not scored
      // (it can only match), so a 20-card board is scored out of 9 pairs.
      practice: { cards: 8, seconds: 60 }
    },

    hideSeek: {
      title: "Hide & Seek",
      category: "memory",
      measures: "Associative memory",
      // show = seconds objects stay out of the pots; answer = seconds to find all objects
      // 8 rounds: 3× 3 pots, 3× 4 pots, 2× 5 pots
      rounds: [
        { pots: 3, show: 3, answer: 10 },
        { pots: 3, show: 3, answer: 10 },
        { pots: 3, show: 3, answer: 10 },
        { pots: 4, show: 6, answer: 15 },
        { pots: 4, show: 6, answer: 15 },
        { pots: 4, show: 6, answer: 15 },
        { pots: 5, show: 9, answer: 20 },
        { pots: 5, show: 9, answer: 20 }
      ],
      blankSeconds: 2.5,
      practice: { pots: 3, show: 5, answer: 25 },
      wrongTable: {
        3: [100, 60, 0],
        4: [100, 80, 50, 0],
        5: [100, 90, 60, 30, 0]
      }
    },

    swapSpot: {
      title: "Swap & Spot",
      category: "memory",
      measures: "Visual tracking",
      // show = seconds to memorise the order; swaps = number of animated swaps; answer = seconds to tap
      // 8 rounds: 3× 3 pictures, 3× 4 pictures, 2× 5 pictures
      rounds: [
        { pics: 3, show: 3, swaps: 3, swapMs: 650, answer: 10 },
        { pics: 3, show: 3, swaps: 3, swapMs: 650, answer: 10 },
        { pics: 3, show: 3, swaps: 3, swapMs: 650, answer: 10 },
        { pics: 4, show: 5, swaps: 4, swapMs: 600, answer: 15 },
        { pics: 4, show: 5, swaps: 4, swapMs: 600, answer: 15 },
        { pics: 4, show: 5, swaps: 4, swapMs: 600, answer: 15 },
        { pics: 5, show: 7, swaps: 5, swapMs: 550, answer: 20 },
        { pics: 5, show: 7, swaps: 5, swapMs: 550, answer: 20 }
      ],
      practice: { pics: 3, show: 5, swaps: 2, swapMs: 800, answer: 25 },
      wrongTable: {
        3: [100, 60, 0],
        4: [100, 80, 50, 0],
        5: [100, 90, 60, 30, 0]
      }
    },

    mindHold: {
      title: "Mind Hold",
      category: "working",
      measures: "Short-term memory",
      // show = seconds the cards stay on screen; answer = seconds to pick them from the bigger set.
      // The child picks from twice as many cards (the ones shown + the same number of new ones).
      // 8 rounds: 2× 3 cards, 2× 4, 2× 5, 1× 6, 1× 8
      rounds: [
        { cards: 3, show: 4, answer: 10 },
        { cards: 3, show: 4, answer: 10 },
        { cards: 4, show: 6, answer: 12 },
        { cards: 4, show: 6, answer: 12 },
        { cards: 5, show: 8, answer: 15 },
        { cards: 5, show: 8, answer: 15 },
        { cards: 6, show: 9, answer: 18 },
        { cards: 8, show: 11, answer: 22 }
      ],
      choicesPerCard: 2,
      // Seconds of blank screen after the pictures hide, before the answer options appear.
      pauseSeconds: 3,
      practice: { cards: 3, show: 6, answer: 20 },
      wrongTable: {
        3: [100, 60, 0],
        4: [100, 70, 50, 0],
        5: [100, 80, 60, 40, 0],
        6: [100, 85, 70, 60, 50, 0],
        8: [100, 95, 90, 80, 70, 60, 50, 0]
      }
    },

    codeEcho: {
      title: "Code Echo",
      category: "working",
      measures: "Correct repetition",
      // A letter/number code is shown for `show` seconds, then the child picks the exact
      // code from look-alikes within `answer` seconds. 1 for correct, 0 for wrong.
      // 10 rounds: Easy 3 (3 characters), Medium 2 (4, 5), Hard 3 (6, 6, 7), Super hard 2 (8).
      // tricky = the code has at least 2 characters with a look-alike (B/8, S/5 …) and every wrong choice is only
      // a look-alike swap or two neighbours swapped. options = choices in that round (default `options` below).
      rounds: [
        { level: "easy", chars: 3, show: 2, answer: 4 },
        { level: "easy", chars: 3, show: 2, answer: 4 },
        { level: "easy", chars: 3, show: 2, answer: 4 },
        { level: "medium", chars: 4, show: 3, answer: 5 },
        { level: "medium", chars: 5, show: 3, answer: 6 },
        { level: "hard", chars: 6, show: 4, answer: 7, tricky: true },
        { level: "hard", chars: 6, show: 4, answer: 7, tricky: true },
        { level: "hard", chars: 7, show: 4, answer: 7, tricky: true },
        { level: "super", chars: 8, show: 5, answer: 8, tricky: true, options: 5 },
        { level: "super", chars: 8, show: 5, answer: 8, tricky: true, options: 5 }
      ],
      options: 4,
      // Seconds of blank screen after the pictures hide, before the answer options appear.
      pauseSeconds: 3,
      // Letters and numbers used. O/0, I/1 and Q are left out so a code is never ambiguous.
      alphabet: "ABCDEFGHJKLMNPRSTUVWXYZ23456789",
      practice: { chars: 3, show: 4, answer: 10 }
    },

    shapeSquad: {
      title: "Shape Squad",
      category: "working",
      measures: "Visual working memory",
      // A squad of shapes is shown, then the child picks the ONE column (of 3) with exactly that squad.
      // multi: false = all one colour (remember the shapes); true = every shape its own colour
      // (remember which shape is which colour). 1 for correct, 0 for wrong.
      rounds: [
        { shapes: 3, multi: false, show: 4, answer: 10 },
        { shapes: 3, multi: false, show: 4, answer: 10 },
        { shapes: 4, multi: false, show: 5, answer: 12 },
        { shapes: 4, multi: false, show: 5, answer: 12 },
        { shapes: 3, multi: true, show: 5, answer: 12 },
        { shapes: 3, multi: true, show: 5, answer: 12 },
        { shapes: 4, multi: true, show: 6, answer: 15 },
        { shapes: 4, multi: true, show: 6, answer: 15 }
      ],
      columns: 3,
      pauseSeconds: 3,
      practice: { shapes: 3, multi: false, show: 6, answer: 20 }
    },

    spotTarget: {
      title: "Spot the Target",
      category: "focus",
      measures: "Selective attention",
      // Find every target shape (e.g. blue triangles) among look-alikes before time runs out.
      // Round % = (correct taps − wrong taps) ÷ targets, never below 0.
      // tilt = how far shapes may turn (degrees; squares and diamonds always ≤ 10°).
      // lookalike = share of the other shapes that are look-alikes (same shape or same colour as the target).
      // double = two kinds of target at once (different shape and colour), half of each; some look-alikes mix the two.
      rounds: [
        { targets: 6, items: 24, seconds: 9, tilt: 15, lookalike: 0.9 },
        { targets: 8, items: 32, seconds: 12, tilt: 25, lookalike: 0.9 },
        { targets: 10, items: 40, seconds: 15, tilt: 35, lookalike: 0.9 },
        { targets: 12, items: 48, seconds: 18, tilt: 35, lookalike: 0.95 },
        { targets: 14, items: 60, seconds: 22, tilt: 45, lookalike: 1 },
        { targets: 16, items: 64, seconds: 26, tilt: 35, lookalike: 0.95, double: true },
        { targets: 18, items: 72, seconds: 30, tilt: 45, lookalike: 1, double: true }
      ],
      // Seconds of blank screen after the target is shown, before the shapes appear.
      pauseSeconds: 3,
      practice: { targets: 4, items: 16, seconds: 20, tilt: 15, lookalike: 0.9 }
    },

    catchMe: {
      title: "Catch Me",
      category: "focus",
      measures: "Visual attention",
      // Coloured shapes are shown, then the child picks them from a numbered strip of look-alikes
      // (same shape in another colour, or a similar shape in the same colour) and presses Done.
      // Round % = (right picks − wrong picks) ÷ shapes shown, never below 0.
      rounds: [
        { shapes: 3, options: 6, show: 4, answer: 12 },
        { shapes: 3, options: 6, show: 4, answer: 12 },
        { shapes: 3, options: 6, show: 4, answer: 12 },
        { shapes: 3, options: 6, show: 4, answer: 12 },
        { shapes: 4, options: 8, show: 5, answer: 15 },
        { shapes: 4, options: 8, show: 5, answer: 15 },
        { shapes: 4, options: 8, show: 5, answer: 15 },
        { shapes: 4, options: 8, show: 5, answer: 15 }
      ],
      pauseSeconds: 3,
      practice: { shapes: 3, options: 6, show: 6, answer: 25 }
    },

    followMe: {
      title: "Follow Me",
      category: "focus",
      measures: "Sustained attention",
      // Coloured balls are shown for `show` s, turn white, and all balls move for `move` s
      // (1 s longer at each harder level). `speed` = share of the box crossed per second.
      // Blue rounds: tap the balls that were blue. Colour rounds: say which ball was red, green (, blue).
      // Round % = right ÷ coloured balls. 10 rounds, 2 per level.
      rounds: [
        { level: "easy",    blue: 2, white: 2, show: 3, move: 4, speed: 0.30, answer: 8 },
        { level: "easy",    blue: 2, white: 2, show: 3, move: 4, speed: 0.30, answer: 8 },
        { level: "medium",  blue: 3, white: 3, show: 3, move: 5, speed: 0.33, answer: 10 },
        { level: "medium",  blue: 3, white: 3, show: 3, move: 5, speed: 0.33, answer: 10 },
        { level: "hard",    blue: 4, white: 4, show: 4, move: 6, speed: 0.35, answer: 12, grid: true },
        { level: "hard",    blue: 4, white: 4, show: 4, move: 6, speed: 0.35, answer: 12, grid: true },
        { level: "super",   colors: ["red", "green"], white: 2, show: 3, move: 7, speed: 0.35, answer: 10, grid: true },
        { level: "super",   colors: ["red", "green"], white: 2, show: 3, move: 7, speed: 0.35, answer: 10, grid: true },
        { level: "extreme", colors: ["red", "green", "blue"], white: 3, show: 4, move: 8, speed: 0.36, answer: 12, grid: true },
        { level: "extreme", colors: ["red", "green", "blue"], white: 3, show: 4, move: 8, speed: 0.36, answer: 12, grid: true }
      ],
      practice: { level: "easy", blue: 2, white: 2, show: 4, move: 4, speed: 0.28, answer: 15 }
    },

    fastMaths: {
      title: "FastMaths",
      category: "fastMaths",
      measures: "Calculation speed & accuracy",
      // The child (or the teacher's link) picks: course level, complexity, number of questions, seconds per question.
      // Questions come from data/fast-maths-questions.xlsx (see tools/build_fast_maths.py). 4 options each.
      //
      // Two scores, always shown together:
      //   Accuracy Score = % of questions right (0–100). 100% can be reached at any setting.
      //                    This is the game's score (teacher target, Whole Brain Score).
      //   Turbo Score ⚡  = Accuracy × challenge level, 0–100, where
      //                    challenge level = complexity weight × speed weight ÷ (2.0 × 2.0)
      //                    (25% at Super Easy / 25 s … 100% at Super Hard / 5 s).
      //                    Turbo is 0 when Accuracy is below turbo.minAccuracy, so fast guessing earns nothing.
      complexities: [
        { id: "superEasy", label: "Super Easy", weight: 1.0 },
        { id: "easy", label: "Easy", weight: 1.25 },
        { id: "medium", label: "Medium", weight: 1.5 },
        { id: "hard", label: "Hard", weight: 1.75 },
        { id: "superHard", label: "Super Hard", weight: 2.0 }
      ],
      speeds: [
        { seconds: 25, weight: 1.0 },
        { seconds: 20, weight: 1.1 },
        { seconds: 15, weight: 1.25 },
        { seconds: 10, weight: 1.5 },
        { seconds: 5, weight: 2.0 }
      ],
      questionCounts: [15, 20, 30],
      levels: [1, 2, 3, 4, 5, 6],
      defaults: { level: 1, complexity: "superEasy", questions: 15, seconds: 25 },
      turbo: {
        minAccuracy: 60,
        // [lowest Turbo for this level, name]
        levels: [[0, "Warming up"], [25, "Quick"], [50, "Super Quick"], [70, "Lightning ⚡"], [90, "Legend 🏆"]]
      },
      options: 4,
      // Wrong answers always end in the same digit as the right one (same remainder / denominator too).
      // In about this share of questions the 4th choice is "None of these" — and half of those times
      // the right answer is hidden, so "None of these" is correct.
      // Programmes. Both are lesson-based (the old M3 "pick a complexity" mode is used only if the M3 lesson bank is missing).
      // 10X Smart Maths (key "vedic"; the Vedic Maths question bank. Its old levels became Accelerator (Basics),
      // Strategist (Advanced), Master and Grand Master (Grandmaster). Fundamental children do not practise FastMaths yet):
      //   4 levels × 10 lessons; questions from the child's lesson and earlier lessons of that level
      //   (about half from the current lesson); complexities mixed in proportion to the bank, not chosen.
      //   Turbo = Weighted Accuracy × speed level, where Weighted Accuracy = weight of correct answers ÷
      //   weight of all questions in the quiz (complexity weights above), speed level = speed weight ÷ 2.
      //   Seconds per question apply to Medium; other complexities are scaled by timeScale.
      programs: {
        // M³ Genius (confirmed by the school): lesson-based like 10X Smart Maths. 9 levels; a child does at least
        // 6 levels to complete the course, starting by age (4½–7 Beginner, 7–9 Mover, 9+ Explorer).
        // Vedic Champ is an optional advanced level for any age.
        m3: {
          label: "M³ Genius Program",   // M cube: the 3 is a superscript
          levels: ["Beginner", "Mover", "Explorer", "Builder", "Master", "Challenger", "Prodigy", "Grandmaster", "Vedic Champ"],
          lessonsPerLevel: 10,
          currentLessonShare: 50,
          timeScale: { superEasy: 0.6, easy: 0.8, medium: 1, hard: 1.3, superHard: 1.6 },
          courseLevels: 6,
          entryByAge: [["4½–7 years", "Beginner"], ["7–9 years", "Mover"], ["9+ years", "Explorer"]],
          optionalLevels: ["Vedic Champ"]
        },
        vedic: {
          label: "10X Smart Maths",
          levels: ["Accelerator", "Strategist", "Master", "Grand Master"],
          // old level names in teacher links and saved choices from before the rename
          oldLevels: { Basics: "Accelerator", Advanced: "Strategist", Grandmaster: "Grand Master" },
          lessonsPerLevel: 10,
          currentLessonShare: 50,
          timeScale: { superEasy: 0.6, easy: 0.8, medium: 1, hard: 1.3, superHard: 1.6 }
        }
      },
      noneChance: 0.2,
      noneLabel: "None of these",
      practice: { questions: 3 }
    },

    patternBuilder: {
      title: "Pattern Builder",
      category: "logic",
      measures: "Pattern & spatial reasoning",
      // 12 puzzles, generated fresh every game. 1 point each → % correct. Types:
      //   mirror   – pick the mirror image of a grid (hard grids have arrows, which flip too)
      //   shapes   – what comes next in a shape pattern (turning, counting, colours; super hard = 3 rules)
      //   negative – pick the negative of a grid (dark ↔ light)
      //   turn     – pick the grid after a quarter turn clockwise (hard 4×4; super hard 5×5 with arrows)
      //   combo    – pick the mirror image of the negative
      // (Number patterns moved to their own game, Number Logic, in scoring config version 8.)
      // Standard: Easy 3, Medium 3, Hard 3, Super hard 3. Junior (about 4½–9) uses only easy/medium puzzles, no arrows, more time.
      rounds: [
        { type: "mirror", level: "easy", seconds: 15 },
        { type: "shapes", level: "easy", seconds: 15 },
        { type: "negative", level: "easy", seconds: 15 },
        { type: "mirror", level: "medium", seconds: 20 },
        { type: "shapes", level: "medium", seconds: 20 },
        { type: "negative", level: "medium", seconds: 20 },
        { type: "mirror", level: "hard", seconds: 25 },
        { type: "shapes", level: "hard", seconds: 25 },
        { type: "turn", level: "hard", seconds: 25 },
        { type: "turn", level: "super", seconds: 30 },
        { type: "shapes", level: "super", seconds: 30 },
        { type: "combo", level: "super", seconds: 30 }
      ],
      junior: [
        { type: "mirror", level: "easy", seconds: 30 },
        { type: "shapes", level: "easy", seconds: 30 },
        { type: "negative", level: "easy", seconds: 30 },
        { type: "mirror", level: "easy", seconds: 30 },
        { type: "shapes", level: "easy", seconds: 30 },
        { type: "negative", level: "easy", seconds: 30 },
        { type: "mirror", level: "medium", seconds: 35, arrows: false },
        { type: "shapes", level: "medium", seconds: 35 },
        { type: "negative", level: "medium", seconds: 35 },
        { type: "shapes", level: "medium", seconds: 35 }
      ],
      practice: [
        { type: "mirror", level: "easy", seconds: 40 },
        { type: "negative", level: "easy", seconds: 40 }
      ]
    },

    moreOrEqual: {
      title: "More or Equal",
      category: "observe",
      measures: "Quick comparison",
      // Two look-alike shapes in one colour, mixed on the left and right of a divider. Both sides always have the
      // same number of shapes in total. The child is NOT told which shape to count: they work out which shape is the most
      // common overall (always at least 2 more than the look-alike) and which side had more of it: Left, Right or Equal.
      // The shapes show for `show` seconds, then hide before the answer.
      // perSide = shapes on each side · diff = how many more main shapes the "more" side has · answer = seconds to answer.
      // pairs: easy = clearly different, medium = similar, hard = close, super = almost the same. 1 point per round.
      rounds: [
        { level: "easy", perSide: 4, diff: 2, show: 3, answer: 8 },
        { level: "easy", perSide: 4, diff: 2, show: 3, answer: 8 },
        { level: "easy", perSide: 4, diff: 2, show: 3, answer: 8 },
        { level: "medium", perSide: 5, diff: 1, show: 4, answer: 8 },
        { level: "medium", perSide: 5, diff: 1, show: 4, answer: 8 },
        { level: "hard", perSide: 6, diff: 1, show: 5, answer: 8 },
        { level: "hard", perSide: 6, diff: 1, show: 5, answer: 8 },
        { level: "hard", perSide: 6, diff: 1, show: 5, answer: 8 },
        { level: "super", perSide: 8, diff: 1, show: 6, answer: 10 },
        { level: "super", perSide: 8, diff: 1, show: 6, answer: 10 }
      ],
      equalShare: 0.3, // about 3 rounds in 10 are "Equal"
      practice: { level: "easy", perSide: 4, diff: 2, show: 4, answer: 10 }
    },

    numberLogic: {
      title: "Number Logic",
      category: "logic",
      measures: "Number reasoning",
      // Number patterns, generated fresh every game: pick what comes next, or the missing number (shown as ?), from 4 choices.
      // The wrong choices are near-misses (a likely mistake, or 1, 2 or 10 away). 1 point per round → % correct.
      //   easy   – add or take away 1–5, count in 2s / 5s / 10s
      //   medium – missing number, gaps that grow, doubling, halving, square numbers
      //   hard   – two rules taking turns, add the two before, two patterns mixed, ×2 ± 1, ×3, squares ± 1, missing number
      //   super  – gaps that double, cubes, primes, n × (n + 1), + then −, ×2 ×3 ×4, ×3 − 1, two mixed patterns with doubling
      // A puzzle type is not repeated in the same game. seconds = time to answer.
      rounds: [
        { level: "easy", seconds: 20 },
        { level: "easy", seconds: 20 },
        { level: "easy", seconds: 20 },
        { level: "medium", seconds: 25 },
        { level: "medium", seconds: 25 },
        { level: "hard", seconds: 35 },
        { level: "hard", seconds: 35 },
        { level: "hard", seconds: 35 },
        { level: "super", seconds: 45 },
        { level: "super", seconds: 45 }
      ],
      practice: { level: "easy", seconds: 40 }
    },

    alphanumeric: {
      title: "Alphanumeric",
      category: "speed",
      measures: "Sequence memory",
      // Cards with letters appear in scattered places for `show` seconds, then flip over (10X logo on the level's colour).
      // The child taps the cards in alphabetical order. A wrong tap ends the round and shows the right order.
      // Round % = cards tapped in the right order before the first mistake ÷ cards. Game score = average of the rounds.
      // letters: "start" = A, B, C … · "run" = in a row from the middle (K L M N) · "skip" = every other letter (D F H J)
      //          · "gaps" = uneven gaps (C D G K L P). `answer` = seconds to tap them all.
      rounds: [
        { level: "easy", cards: 4, letters: "start", show: 3, answer: 10 },
        { level: "easy", cards: 4, letters: "start", show: 3, answer: 10 },
        { level: "easy", cards: 4, letters: "start", show: 3, answer: 10 },
        { level: "medium", cards: 4, letters: "run", show: 3, answer: 10 },
        { level: "medium", cards: 4, letters: "run", show: 3, answer: 10 },
        { level: "hard", cards: 5, letters: "skip", show: 4, answer: 12 },
        { level: "hard", cards: 5, letters: "skip", show: 4, answer: 12 },
        { level: "hard", cards: 5, letters: "skip", show: 4, answer: 12 },
        { level: "super", cards: 6, letters: "gaps", show: 5, answer: 15 },
        { level: "super", cards: 6, letters: "gaps", show: 5, answer: 15 }
      ],
      practice: { level: "easy", cards: 3, letters: "start", show: 3, answer: 10 }
    },

    catchBalloons: {
      title: "Catch the Balloons",
      category: "speed",
      measures: "Quick ordering",
      // Water balloons with numbers or letters fall in groups. The child catches (taps) them in the order the note says:
      // asc = small → big / A → Z, desc = big → small / Z → A. The next to catch is the smallest (or biggest) still in the sky.
      // Right catch +1, wrong catch −1 (it keeps falling), missed 0. Round % = (right − wrong) ÷ balloons, never below 0.
      // Game score = average of the rounds. groups × size = balloons. kinds "alt" = number group, then letter group, …
      // order "switch" = changes every `switchEvery` groups. fall = seconds from the top of the sky to the ground.
      // numbers = range; lookalike = include easy-to-mix pairs (36 / 63 / 37). letterSpan = letters picked from a window this wide.
      rounds: [
        { level: "easy", groups: 5, size: 3, kinds: "alt", order: "asc", numbers: [1, 20], letterSpan: 10, fall: 12 },
        { level: "medium", groups: 5, size: 5, kinds: "alt", order: "desc", numbers: [1, 50], letterSpan: 14, fall: 10 },
        { level: "hard", groups: 8, size: 5, kinds: "alt", order: "switch", switchEvery: 2, numbers: [1, 99], lookalike: true, letterSpan: 9, fall: 9 }
      ],
      practice: { level: "easy", groups: 2, size: 3, kinds: "alt", order: "asc", numbers: [1, 10], letterSpan: 6, fall: 14 }
    },

    rapidOrder: {
      title: "Rapid Order",
      category: "speed",
      measures: "Visual search speed",
      // Tap the grid in order as fast as possible. The clock starts when the grid appears.
      // kinds: numbers (1, 2, 3 …), letters (A, B, C …), doubles (start number, keep doubling; trap numbers in the grid),
      //        shuffle (numbers that swap places after every correct tap).
      // Round score = speed % × accuracy, where speed % = target ÷ time (max 100%; each wrong tap adds wrongPenalty s)
      // and accuracy = correct taps ÷ all taps. Game score = average of the rounds. A round stops at target × limitFactor.
      rounds: [
        { kind: "numbers", n: 3, target: 6 },
        { kind: "letters", n: 3, target: 7 },
        { kind: "numbers", n: 4, target: 12 },
        { kind: "doubles", n: 3, target: 12 },
        { kind: "letters", n: 4, target: 14 },
        { kind: "doubles", n: 4, target: 25 },
        { kind: "shuffle", n: 5, target: 30 }
      ],
      // Junior (about 4½–9): no 5×5, doubles start at 1 or 2, about 50% more time
      junior: [
        { kind: "numbers", n: 3, target: 9 },
        { kind: "letters", n: 3, target: 10.5 },
        { kind: "numbers", n: 4, target: 18 },
        { kind: "doubles", n: 3, target: 18, starts: [1, 2] },
        { kind: "letters", n: 4, target: 21 }
      ],
      practice: [{ kind: "numbers", n: 3, target: 10 }],
      doubleStarts: [2, 3, 5, 6, 7],
      wrongPenalty: 1,
      limitFactor: 4
    },

    faceMatch: {
      title: "Face Match",
      category: "observe",
      measures: "Visual discrimination",
      // A face is shown for `show` seconds, then the child picks it from 3 look-alike faces.
      // easy = 2 features differ, medium = 1 feature, hard = 1 small detail. 1 for correct, 0 for wrong.
      rounds: [
        { level: "easy", show: 4, answer: 6 },
        { level: "easy", show: 4, answer: 6 },
        { level: "easy", show: 4, answer: 6 },
        { level: "medium", show: 4, answer: 6 },
        { level: "medium", show: 4, answer: 6 },
        { level: "medium", show: 4, answer: 6 },
        { level: "hard", show: 3, answer: 6 },
        { level: "hard", show: 3, answer: 6 }
      ],
      choices: 3,
      // Seconds of blank screen after the pictures hide, before the answer options appear.
      pauseSeconds: 3,
      practice: { level: "easy", show: 6, answer: 15 }
    },

    oddOneOut: {
      title: "Odd One Out",
      category: "logic",
      measures: "Logical observation",
      // 4 pictures, one does not belong. Questions come from a bank (js/games/odd-one-out.js);
      // questions used in the last `noRepeatPlays` games on this device are skipped.
      // 12 rounds: Easy 3 and Medium 3 (4 pictures), Hard 3 (5 pictures), Super hard 3 (6 pictures, with a decoy).
      rounds: [
        { level: "easy", answer: 8 },
        { level: "easy", answer: 8 },
        { level: "easy", answer: 8 },
        { level: "medium", answer: 8 },
        { level: "medium", answer: 8 },
        { level: "medium", answer: 8 },
        { level: "hard", answer: 9 },
        { level: "hard", answer: 9 },
        { level: "hard", answer: 9 },
        { level: "super", answer: 10 },
        { level: "super", answer: 10 },
        { level: "super", answer: 10 }
      ],
      noRepeatPlays: 5,
      practice: { level: "easy", answer: 20 }
    },

    spotDiff: {
      title: "Spot the Difference",
      category: "observe",
      measures: "Detail observation",
      // Two pictures, find the differences. Every picture is generated fresh, so no two games
      // show the same picture; the same scene theme is not reused within `noRepeatPlays` rounds where possible.
      // Round % = differences found ÷ differences. A wrong tap costs `wrongTapSeconds` of time.
      rounds: [
        { level: "easy", diffs: 6, objects: 11, seconds: 45 },
        { level: "medium", diffs: 8, objects: 14, seconds: 55 },
        { level: "hard", diffs: 10, objects: 17, seconds: 65 },
        { level: "super", diffs: 12, objects: 20, seconds: 75 }   // mostly small details and shades
      ],
      wrongTapSeconds: 3,
      noRepeatPlays: 5,
      practice: { level: "easy", diffs: 3, objects: 8, seconds: 90 }
    }
  }
};

/** FastMaths score used in the Whole Brain Score (shared by the game and the dashboard). */
window.TENX_FM_SCORE = function (accuracy, turbo) {
  const b = (window.TENX_CONFIG.wholeBrain || {}).fastMathsTurboBonus;
  if (!b || turbo == null || !b.share) return accuracy;
  const ramp = Math.max(0, Math.min(1, (accuracy - b.rampFrom) / Math.max(1, b.rampTo - b.rampFrom)));
  return Math.min(100, accuracy + (b.share / 100) * turbo * ramp);
};
