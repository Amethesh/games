/* Alphanumeric — sequence memory. Letter cards appear in scattered places, then flip over.
 * Tap the cards in alphabetical order. Harder rounds start in the middle of the alphabet and skip letters. */
(function () {
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard" };
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); // a..b inclusive
  const logo = () => (window.TENX_ASSETS && window.TENX_ASSETS["brand/mark.svg"]) || "../assets/brand/mark.svg";

  /** The letters for a round, in alphabetical order. */
  function makeLetters(kind, n) {
    if (kind === "start") return ABC.slice(0, n).split("");
    if (kind === "run") { const s = rint(1, 26 - n); return ABC.slice(s, s + n).split(""); }   // in a row, not from A
    if (kind === "skip") { const s = rint(1, 25 - 2 * (n - 1)); return Array.from({ length: n }, (_, i) => ABC[s + 2 * i]); }
    // gaps: n letters from a window of about 2n+3, not all in a row and not evenly spaced
    for (;;) {
      const w = 2 * n + 3, s = rint(0, 26 - w);
      const idx = [...Array(w).keys()].sort(() => Math.random() - 0.5).slice(0, n).sort((a, b) => a - b);
      const steps = idx.slice(1).map((v, i) => v - idx[i]);
      // at most a third of the neighbours in a row (so D E is fine, D E F G is not), and gaps of different sizes
      if (new Set(steps).size > 1 && steps.filter((x) => x === 1).length <= Math.floor((n - 1) / 3)) return idx.map((i) => ABC[s + i]);
    }
  }

  TenX.game({
    id: "alphanumeric",
    title: "Alphanumeric",
    rounds: "10 rounds: easy, medium, hard and super hard, from A B C D to letters with gaps.",
    howTo: [
      "Letter cards appear in different places. <b>Remember each letter and where it is!</b>",
      "After a few seconds the cards turn over.",
      "Tap the cards in <b>ABC order</b>: the letter that comes first in the alphabet, then the next, and so on.",
      "Harder rounds start in the middle of the alphabet (K L M N) and skip letters (D F H J). One wrong tap ends the round."
    ],
    preview: `<div class="an-preview">${["C", "A", "D", "B"].map((l, i) => `<span class="${i === 1 ? "back" : ""}">${i === 1 ? `<img src="${logo()}" alt="">` : l}</span>`).join("")}</div>`,
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.cards;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const letters = makeLetters(R.letters, n);
        // scattered places on a hidden grid (3×3 for up to 5 cards, 4×3 for 6)
        const cols = n > 5 ? 4 : 3, rows = 3;
        const slots = ctx.shuffle([...Array(cols * rows).keys()]).slice(0, n);
        const placed = ctx.shuffle(letters.slice()); // which letter goes in which chosen slot
        const at = new Map(slots.map((s, i) => [s, placed[i]]));

        ctx.stage.innerHTML = `<div class="an-wrap lv-${R.level}">
            <div class="an-top"><span class="oo-level ${R.level}">${LEVEL[R.level]}</span><span class="an-note" id="anNote">Remember the letters and where they are!</span></div>
            <div class="an-board" id="anBoard" style="--cols:${cols};--rows:${rows}">${[...Array(cols * rows).keys()].map((s) => at.has(s)
              ? `<button class="an-card up" data-l="${at.get(s)}" aria-label="Card" disabled><span class="in"><span class="face front">${at.get(s)}</span><span class="face back"><img src="${logo()}" alt=""></span></span><b class="an-badge"></b></button>`
              : `<span class="an-empty"></span>`).join("")}</div></div>`;
        const board = ctx.stage.querySelector("#anBoard"), note = ctx.stage.querySelector("#anNote");
        const cards = [...board.querySelectorAll(".an-card")];
        ctx.setMsg("Remember! 👀");

        // 1) show the letters
        await ctx.timer(R.show).done;
        ctx.clearTimer();
        if (!ctx.alive()) throw new ctx.Aborted();
        // 2) flip them over
        cards.forEach((c) => c.classList.remove("up"));
        ctx.sound.tap();
        await ctx.sleep(450);
        note.textContent = "Tap the cards in ABC order!";
        ctx.setMsg("Tap in ABC order!");
        cards.forEach((c) => (c.disabled = false));

        // 3) tap in order
        let step = 0, wrongCard = null;
        const t = ctx.timer(R.answer);
        const outcome = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".an-card");
            if (!b || b.disabled) return;
            b.disabled = true;
            b.classList.add("up");
            if (b.dataset.l === letters[step]) {
              step++;
              b.classList.add("good");
              b.querySelector(".an-badge").textContent = step;
              ctx.sound.ok();
              if (step === n) { board.removeEventListener("click", onTap); res("done"); }
            } else {
              wrongCard = b;
              b.classList.add("bad");
              ctx.sound.bad();
              board.removeEventListener("click", onTap); res("wrong");
            }
          };
          board.addEventListener("click", onTap);
          t.done.then(() => { board.removeEventListener("click", onTap); res("time"); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        // 4) show the right order on every card
        cards.forEach((c) => {
          c.disabled = true;
          const k = letters.indexOf(c.dataset.l) + 1;
          c.querySelector(".an-badge").textContent = k;
          if (!c.classList.contains("up")) c.classList.add("up", "missed");
        });
        const pct = (step / n) * 100;
        note.innerHTML = outcome === "done" ? "All in order! 🌟" : `The order was <b>${letters.join(" → ")}</b>`;
        ctx.setMsg(outcome === "done" ? "Perfect! 🌟" : outcome === "time" ? "Time's up!" : "Oops! Not that one.");
        results.push({ label: `Round ${ri + 1}`, detail: `${LEVEL[R.level]} · ${letters.join(" ")} · ${step}/${n} in order${outcome === "time" ? " · time up" : ""}`, pct });
        raw.push({ level: R.level, letters, layout: slots.map((s, i) => [s, placed[i]]), inOrder: step, cards: n, outcome, wrongLetter: wrongCard ? wrongCard.dataset.l : null, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(outcome === "done" ? 1500 : 2600);
      }

      const scorePct = results.reduce((a, r) => a + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw, note: "Round score = cards tapped in the right order before the first mistake ÷ cards." };
    }
  });

  window.__alphanumeric = { makeLetters };
})();
