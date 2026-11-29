/* Mind Hold — short-term memory. Remember the cards, then pick them out of a bigger set. */
(function () {
  function colsFor(total, width) {
    if (width < 520) return total <= 3 ? total : total <= 6 ? 3 : 4;
    if (width < 820) return total <= 5 ? total : total <= 8 ? 4 : total <= 10 ? 5 : 6;
    return total <= 6 ? total : total <= 10 ? 5 : total <= 12 ? 6 : 8;
  }

  TenX.game({
    id: "mindHold",
    title: "Mind Hold",
    rounds: "8 rounds: 3, 4, 5, 6 and 8 cards.",
    howTo: [
      "Some picture cards appear. <b>Remember all of them!</b>",
      "The cards disappear.",
      "Now you see more cards. Tap only the ones you saw before.",
      "Each round gets more cards to remember."
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.cards, total = n * cfg.choicesPerCard;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();

        const chosen = ctx.pick(ctx.icons.all, total);
        const shown = chosen.slice(0, n);
        const options = ctx.shuffle(chosen);
        const W = ctx.stage.clientWidth;

        // 1) Show the cards
        ctx.stage.innerHTML = `<div class="mh-wrap"><div class="mh-note" id="mhNote">Remember these ${n} cards!</div><div class="mh-grid" id="grid"></div></div>`;
        const grid = ctx.stage.querySelector("#grid"), note = ctx.stage.querySelector("#mhNote");
        grid.style.setProperty("--cols", colsFor(n, W));
        grid.innerHTML = shown.map((p) => `<div class="mh-card pop">${ctx.icon(p)}</div>`).join("");
        ctx.setMsg("Remember the cards!");
        const showT = ctx.timer(R.show);
        await showT.done;
        ctx.clearTimer();

        // 2) Hide
        grid.innerHTML = "";
        note.textContent = "Think… 🤔";
        ctx.setMsg("");
        await ctx.sleep(900);

        // 3) Pick from the bigger set
        grid.style.setProperty("--cols", colsFor(total, W));
        grid.innerHTML = options.map((p, i) => `<button class="mh-card pop" data-i="${i}" aria-label="Picture card">${ctx.icon(p)}</button>`).join("");
        const btns = [...grid.children];
        note.innerHTML = `Found <b id="mhFound">0</b> / ${n}`;
        ctx.setMsg(`Tap the ${n} cards you saw!`);
        const ansT = ctx.timer(R.answer);
        let wrong = 0, picks = 0, found = 0;
        const taps = [];

        const timedOut = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".mh-card");
            if (!b || b.disabled) return;
            const name = options[+b.dataset.i];
            const ok = shown.includes(name);
            b.disabled = true; picks++;
            b.classList.add(ok ? "good" : "bad");
            b.insertAdjacentHTML("beforeend", `<span class="tick">${ok ? "✓" : "✗"}</span>`);
            taps.push({ picture: name, correct: ok });
            if (ok) { found++; ctx.sound.ok(); ctx.stage.querySelector("#mhFound").textContent = found; }
            else { wrong++; ctx.sound.bad(); }
            if (picks >= n) { grid.removeEventListener("click", onTap); res(false); }
          };
          grid.addEventListener("click", onTap);
          ansT.done.then(() => { grid.removeEventListener("click", onTap); res(true); });
        });
        ansT.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        if (timedOut) wrong += n - picks; // cards not picked in time count as wrong

        // Show the cards that were missed
        btns.forEach((b) => {
          b.disabled = true;
          if (shown.includes(options[+b.dataset.i]) && !b.classList.contains("good")) b.classList.add("missed");
        });

        const pct = TenX.fromWrongTable(cfg.wrongTable, n, wrong);
        results.push({ label: `Round ${ri + 1}`, detail: `${n} cards · ${wrong} wrong${timedOut ? " · time up" : ""}`, pct });
        raw.push({ cards: n, shown, options, taps, wrong, timedOut, timeUsed: Math.round(ansT.elapsed() * 10) / 10 });
        ctx.setMsg(timedOut ? "Time's up!" : wrong === 0 ? "Perfect! 🌟" : "");
        await ctx.sleep(1400);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${pct}%`, 1300);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
