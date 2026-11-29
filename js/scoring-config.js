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
  version: 1,

  categories: {
    memory:   { name: "Memory Games",       color: "#0e6ba8" },
    working:  { name: "Working Memory",     color: "#e8702a" },
    focus:    { name: "Focus & Attention",  color: "#2e7d32" },
    observe:  { name: "Observation",        color: "#9c27b0" },
    logic:    { name: "Logic",              color: "#263238" },
    speed:    { name: "Speed & Accuracy",   color: "#0d9bd6" }
  },

  games: {
    flipcard: {
      category: "memory",
      measures: "Positional memory",
      cards: 20,                // 10 pairs
      seconds: 120,
      pointsPerMatch: 1,
      penaltyRepeatMiss: 0.5,   // a miss where a card you had ALREADY seen was opened again
      // How "Real score / Total flips" is turned into %:
      //  "perTurn": real score ÷ turns taken (a turn = opening 2 cards). Unfinished pairs add 1 turn each.
      //  "perPair": real score ÷ number of pairs (100% possible even with first-look misses).
      formula: "perTurn",
      practice: { cards: 8, seconds: 60 }
    },

    hideSeek: {
      category: "memory",
      measures: "Associative memory",
      // show = seconds objects stay out of the pots; answer = seconds to find all objects
      rounds: [
        { pots: 3, show: 3, answer: 10 },
        { pots: 4, show: 6, answer: 15 },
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
      category: "memory",
      measures: "Visual tracking",
      // show = seconds to memorise the order; swaps = number of animated swaps; answer = seconds to tap
      rounds: [
        { pics: 3, show: 3, swaps: 3, swapMs: 650, answer: 10 },
        { pics: 4, show: 5, swaps: 4, swapMs: 600, answer: 15 },
        { pics: 5, show: 7, swaps: 5, swapMs: 550, answer: 20 }
      ],
      practice: { pics: 3, show: 5, swaps: 2, swapMs: 800, answer: 25 },
      wrongTable: {
        3: [100, 60, 0],
        4: [100, 80, 50, 0],
        5: [100, 90, 60, 30, 0]
      }
    }
  }
};
