/* FlipCard — positional memory. Find all matching pairs before time runs out. */
TenX.game({
  id: "flipcard",
  title: "FlipCard",
  rounds: "20 cards (10 pairs) · 2 minutes.",
  howTo: [
    "All cards are face down. Tap a card to turn it over.",
    "Tap a second card. If the two pictures match, they stay open. ✅",
    "If they don't match, they turn back. Remember where each picture is!",
    "Opening a card you have <b>already seen</b> without making a pair loses ½ point.",
    "The last pair opens by itself. Your score is out of the other pairs."
  ],
  async play(ctx) {
    const cfg = ctx.cfg;
    const P = ctx.practice ? cfg.practice : cfg;
    const nCards = P.cards, seconds = P.seconds, pairs = nCards / 2;
    const scoredPairs = pairs - 1; // the last pair opens by itself and is not scored
    const pics = ctx.pick(ctx.icons.all, pairs);
    const deck = ctx.shuffle(pics.concat(pics));

    ctx.setRound(1, 1, `${pairs} pairs`);
    ctx.setMsg("Find the pairs!");

    const portrait = () => window.innerWidth < 640 || window.innerHeight > window.innerWidth * 1.1;
    const cols = nCards === 20 ? (portrait() ? 4 : 5) : 4;

    const stage = ctx.stage;
    stage.innerHTML = `<div class="fc-stats"><span class="pill" id="fcPairs">Pairs 0 / ${pairs}</span><span class="pill" id="fcTurns">Turns 0</span><span class="pill" id="fcScore">Score 0</span></div>`;
    const board = ctx.h("div", { class: "fc-board" });
    board.style.setProperty("--cols", cols);
    deck.forEach((name, i) => {
      const b = ctx.h("button", { class: "fc-card", "data-i": i, "aria-label": "Card " + (i + 1) },
        `<div class="in"><div class="face back">10X</div><div class="face front">${ctx.icon(name)}</div></div>`);
      board.appendChild(b);
    });
    stage.appendChild(board);
    const cards = [...board.children];

    let open = [], matched = 0, scoredMatches = 0, turns = 0, flips = 0, repeatMisses = 0, lock = false, finished = false;
    const seen = new Set();
    const real = () => scoredMatches * cfg.pointsPerMatch - repeatMisses * cfg.penaltyRepeatMiss;
    const updateStats = () => {
      stage.querySelector("#fcPairs").textContent = `Pairs ${matched} / ${pairs}`;
      stage.querySelector("#fcTurns").textContent = `Turns ${turns}`;
      stage.querySelector("#fcScore").textContent = `Score ${real()}`;
    };

    const timer = ctx.timer(seconds);

    const outcome = await new Promise((resolve) => {
      timer.done.then(() => { if (!finished) { finished = true; resolve("timeout"); } });
      board.addEventListener("click", async (e) => {
        const c = e.target.closest(".fc-card");
        if (!c || lock || finished || c.classList.contains("open") || c.classList.contains("matched")) return;
        c.classList.add("open"); flips++; ctx.sound.tap();
        open.push(+c.dataset.i);
        if (open.length < 2) return;
        turns++;
        const [a, b] = open; open = [];
        if (deck[a] === deck[b]) {
          matched++; scoredMatches++;
          cards[a].classList.add("matched"); cards[b].classList.add("matched");
          cards[a].classList.remove("open"); cards[b].classList.remove("open");
          ctx.sound.ok(); updateStats();
          if (matched === pairs - 1) {
            // Only one pair left: open it automatically (not scored) and finish.
            finished = true; lock = true; timer.stop();
            const rest = cards.filter((c) => !c.classList.contains("matched"));
            setTimeout(() => {
              rest.forEach((c) => c.classList.add("matched"));
              matched++; updateStats(); ctx.sound.ok();
              setTimeout(() => resolve("done"), 600 * ctx.FAST + 100);
            }, 500 * ctx.FAST + 100);
          }
        } else {
          if (seen.has(a) || seen.has(b)) repeatMisses++;
          seen.add(a); seen.add(b);
          lock = true; updateStats();
          setTimeout(() => ctx.sound.bad(), 200);
          setTimeout(() => { cards[a].classList.remove("open"); cards[b].classList.remove("open"); lock = false; }, 800 * ctx.FAST + 100);
        }
      });
    });
    timer.stop();
    const timeUsed = Math.min(seconds, Math.round(timer.elapsed()));
    await ctx.overlay(outcome === "done" ? `🎉<br>All pairs found!` : `⏰<br>Time's up!`, 1300);

    const pct = (Math.max(0, real()) / scoredPairs) * 100;

    return {
      scorePct: pct,
      rounds: [{
        label: "Board",
        detail: `${scoredMatches}/${scoredPairs} pairs · ${repeatMisses} repeat miss${repeatMisses === 1 ? "" : "es"} (−${repeatMisses * cfg.penaltyRepeatMiss}) · ${turns} turns · ${timeUsed}s`,
        pct
      }],
      raw: { pairs, scoredPairs, scoredMatches, turns, flips, repeatMisses, realScore: real(), timeUsed, finished: outcome === "done" }
    };
  }
});
