/* Swap & Spot — visual tracking. Remember the order, watch the cards swap, tap them back in order. */
(function () {
  const BG = ["#ffe0b2", "#c8e6c9", "#bbdefb", "#f8bbd0", "#d1c4e9", "#fff9c4", "#b2ebf2"];

  TenX.game({
    id: "swapSpot",
    title: "Swap & Spot",
    rounds: "8 rounds: 3 pictures, then 4, then 5.",
    howTo: [
      "Pictures appear with numbers <b>1, 2, 3…</b> Remember their order.",
      "The numbers disappear and the pictures swap places. <b>Follow them with your eyes!</b>",
      "Tap the pictures in the same order you saw them: first 1, then 2, then 3…",
      "Each round gets a little harder."
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.pics;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const pics = ctx.pick(ctx.icons.fun, n);
        const bgs = ctx.pick(BG, n);

        const stage = ctx.stage;
        stage.innerHTML = `<div class="ss-area" id="area"></div>`;
        const area = stage.querySelector("#area");
        // pos[cardIndex] = slot index. Card i is the i-th in the order to remember.
        let pos = [...Array(n).keys()];
        const cards = pics.map((p, i) => {
          const b = ctx.h("button", { class: "ss-card", "data-i": i, disabled: "", "aria-label": "Picture" },
            `${ctx.icon(p)}<span class="badge">${i + 1}</span>`);
          b.style.background = bgs[i];
          area.appendChild(b);
          return b;
        });

        const layout = (animate) => {
          const W = area.clientWidth, H = area.clientHeight, gap = 18;
          let cols = n, rowsN = 1;
          let size = Math.min(170, (W - gap * (n + 1)) / n);
          if (size < 96 && n > 3) { cols = Math.ceil(n / 2); rowsN = 2; size = Math.min(150, (W - gap * (cols + 1)) / cols, (H - 60 - gap * 3) / 2); }
          const slots = [];
          for (let s = 0; s < n; s++) {
            const r = rowsN === 1 ? 0 : Math.floor(s / cols);
            const inRow = rowsN === 1 ? n : (r === 0 ? cols : n - cols);
            const c = rowsN === 1 ? s : s - r * cols;
            const rowW = inRow * size + (inRow - 1) * gap;
            const x = (W - rowW) / 2 + c * (size + gap);
            const totalH = rowsN * size + (rowsN - 1) * (gap + 24);
            const y = (H - totalH) / 2 + r * (size + gap + 24) + 10;
            slots.push({ x, y });
          }
          cards.forEach((c, i) => {
            if (!animate) c.style.transitionDuration = "0ms";
            c.style.width = c.style.height = size + "px";
            c.style.left = slots[pos[i]].x + "px";
            c.style.top = slots[pos[i]].y + "px";
          });
          if (!animate) { void area.offsetWidth; cards.forEach((c) => (c.style.transitionDuration = "")); }
        };
        layout(false);
        const onResize = () => layout(false);
        window.addEventListener("resize", onResize);

        try {
          // 1) Memorise
          ctx.setMsg("Remember the order!");
          cards.forEach((c) => c.classList.add("pop"));
          const showT = ctx.timer(R.show);
          await showT.done;
          ctx.clearTimer();

          // 2) Swap
          cards.forEach((c) => c.querySelector(".badge").classList.add("hide"));
          ctx.setMsg("Watch them swap! 👀");
          await ctx.sleep(700);
          const swapMs = R.swapMs * ctx.FAST;
          let last = null;
          const doSwap = async () => {
            let a, b;
            do { a = Math.floor(Math.random() * n); b = Math.floor(Math.random() * n); }
            while (a === b || (last && ((last[0] === a && last[1] === b) || (last[0] === b && last[1] === a))));
            last = [a, b];
            cards[a].style.transitionDuration = cards[b].style.transitionDuration = swapMs + "ms";
            cards[a].classList.add("moving"); cards[b].classList.add("moving");
            [pos[a], pos[b]] = [pos[b], pos[a]];
            layout(true);
            ctx.sound.whoosh();
            await ctx.sleep(R.swapMs + 120);
            cards[a].classList.remove("moving"); cards[b].classList.remove("moving");
            cards[a].style.transitionDuration = cards[b].style.transitionDuration = "";
          };
          for (let s = 0; s < R.swaps; s++) await doSwap();
          // Never end where we started.
          let guard = 0;
          while (pos.every((p, i) => p === i) && guard++ < 5) await doSwap();
          await ctx.sleep(250);

          // 3) Tap in order
          ctx.setMsg("Tap them in order: 1, 2, 3…");
          cards.forEach((c) => c.removeAttribute("disabled"));
          const ansT = ctx.timer(R.answer);
          let timedOut = false;
          ansT.done.then(() => { timedOut = true; });
          let wrong = 0, expected = 0;
          const taps = [];

          while (expected < n) {
            const left = cards.filter((c) => !c.disabled);
            let tapped;
            if (left.length === 1) { await ctx.sleep(400); tapped = expected; }
            else {
              tapped = await new Promise((res) => {
                const onTap = (e) => {
                  const b = e.target.closest(".ss-card");
                  if (!b || b.disabled) return;
                  area.removeEventListener("click", onTap); res(+b.dataset.i);
                };
                area.addEventListener("click", onTap);
                ansT.done.then(() => { area.removeEventListener("click", onTap); res(null); });
              });
            }
            if (!ctx.alive()) throw new ctx.Aborted();
            if (tapped === null) break;

            const correct = tapped === expected;
            const card = cards[expected], badge = card.querySelector(".badge");
            badge.classList.remove("hide"); badge.classList.add(correct ? "good" : "miss");
            card.classList.add(correct ? "done" : "missed");
            card.disabled = true;
            taps.push({ expected: expected + 1, tapped: tapped + 1, correct });
            if (correct) ctx.sound.ok();
            else {
              wrong++; ctx.sound.bad();
              const t = cards[tapped]; t.classList.remove("shake"); void t.offsetWidth; t.classList.add("shake");
            }
            expected++;
            if (!correct) await ctx.sleep(600);
            if (timedOut) break;
          }
          ansT.stop();
          const unanswered = n - expected;
          if (unanswered > 0 && timedOut) {
            wrong = Math.min(n - 1, wrong + Math.max(0, unanswered - 1));
            for (let i = expected; i < n; i++) {
              const b = cards[i].querySelector(".badge");
              b.classList.remove("hide"); b.classList.add(unanswered === 1 ? "good" : "miss");
            }
          }
          cards.forEach((c) => (c.disabled = true));

          const pct = TenX.fromWrongTable(cfg.wrongTable, n, wrong);
          results.push({ label: `Round ${ri + 1}`, detail: `${n} pictures · ${wrong} wrong${timedOut ? " · time up" : ""}`, pct });
          raw.push({ pics: n, wrong, timedOut, taps, timeUsed: Math.round(ansT.elapsed() * 10) / 10 });
          ctx.setMsg(timedOut ? "Time's up!" : wrong === 0 ? "Perfect! 🌟" : "");
          await ctx.sleep(1200);
          await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${pct}%`, 1300);
        } finally {
          window.removeEventListener("resize", onResize);
        }
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
