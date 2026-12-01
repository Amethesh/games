/* Shape Squad — visual working memory. Remember a set of shapes (and their colours), then pick the column that has exactly that set. */
(function () {
  const S = window.TenXShapes;
  const keyOf = (set) => set.map((s) => s.shape + ":" + s.color).sort().join("|");

  function makeSet(n, multi, ctx) {
    const shapes = ctx.pick(S.names, n);
    const cols = multi ? ctx.pick(S.colors, n) : Array(n).fill(ctx.pick(S.colors, 1)[0]);
    return shapes.map((shape, i) => ({ shape, color: cols[i] }));
  }

  // One look-alike column: change ONE thing about the set.
  function distractor(set, multi, kind, ctx) {
    const d = set.map((s) => ({ ...s }));
    const i = Math.floor(Math.random() * d.length);
    const used = new Set(set.map((s) => s.shape));
    if (kind === "swap" && d.length > 1) {
      // Two shapes swap colours: same shapes, same colours, but the wrong shape has each colour.
      let j = (i + 1 + Math.floor(Math.random() * (d.length - 1))) % d.length;
      if (d[i].color === d[j].color) return null;
      [d[i].color, d[j].color] = [d[j].color, d[i].color];
    } else if (kind === "recolor") {
      d[i].color = ctx.pick(S.colors.filter((c) => c !== d[i].color), 1)[0];
    } else {
      // Replace one shape with a look-alike shape (same colour).
      const opts = (S.SIMILAR[d[i].shape] || []).filter((x) => !used.has(x));
      const pool = opts.length ? opts : S.names.filter((x) => !used.has(x));
      d[i].shape = ctx.pick(pool, 1)[0];
    }
    return d;
  }

  TenX.game({
    id: "shapeSquad",
    title: "Shape Squad",
    rounds: "8 rounds: 3 and 4 shapes, first in one colour, then in many colours.",
    howTo: [
      "A squad of shapes appears. <b>Remember every shape</b> and, when they are different colours, <b>which shape is which colour</b>.",
      "The shapes disappear.",
      "Three columns appear. Only <b>one</b> column has exactly the same squad (in any order). Tap it!",
      "Careful: the other columns change just one shape or one colour."
    ],
    preview: `<div style="display:flex;gap:10px;justify-content:center">${[["triangle", "blue"], ["heart", "red"], ["hexagon", "green"]].map(([s, c]) => `<div style="width:60px">${S.svg(s, c)}</div>`).join("")}</div>`,
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.shapes;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();

        const set = makeSet(n, R.multi, ctx);
        const columns = [set], keys = new Set([keyOf(set)]);
        const kinds = R.multi ? ctx.shuffle(["swap", ctx.pick(["shape", "recolor"], 1)[0]]) : ["shape", "shape"];
        for (let k = 0, tries = 0; columns.length < cfg.columns && tries < 200; tries++) {
          const d = distractor(set, R.multi, kinds[k % kinds.length], ctx);
          if (!d || keys.has(keyOf(d))) { if (tries % 10 === 9) k++; continue; }
          keys.add(keyOf(d)); columns.push(d); k++;
        }
        const order = ctx.shuffle(columns.map((c, i) => i)); // column index 0 = correct

        // 1) Show the squad
        ctx.stage.innerHTML = `<div class="sq-wrap"><div class="oo-level ${R.multi ? "medium" : "easy"}">${R.multi ? "many colours" : "one colour"}</div>
          <div class="sq-note" id="sqNote">Remember this squad!</div>
          <div class="sq-set pop" id="sqSet">${set.map((s) => `<div class="sq-shape">${S.svg(s.shape, s.color)}</div>`).join("")}</div>
          <div class="sq-cols" id="sqCols"></div></div>`;
        const note = ctx.stage.querySelector("#sqNote"), setEl = ctx.stage.querySelector("#sqSet"), colsEl = ctx.stage.querySelector("#sqCols");
        ctx.setMsg(R.multi ? "Shapes AND colours!" : "Remember the shapes!");
        await ctx.timer(R.show).done;
        ctx.clearTimer();

        // 2) Hide + pause
        setEl.innerHTML = ""; setEl.style.display = "none";
        note.textContent = "Think… 🤔";
        await ctx.pause(cfg.pauseSeconds ?? 3);

        // 3) Pick the column
        note.textContent = "Which column has the same squad?";
        colsEl.innerHTML = order.map((ci, i) => `<button class="sq-col pop" data-i="${i}" aria-label="Column ${"ABC"[i]}"><span class="sq-letter">${"ABCDE"[i]}</span>${ctx.shuffle(columns[ci]).map((s) => `<div class="sq-shape">${S.svg(s.shape, s.color)}</div>`).join("")}</button>`).join("");
        ctx.setMsg("Tap the matching column!");
        const t = ctx.timer(R.answer);
        const choice = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".sq-col");
            if (!b) return;
            colsEl.removeEventListener("click", onTap); res(+b.dataset.i);
          };
          colsEl.addEventListener("click", onTap);
          t.done.then(() => { colsEl.removeEventListener("click", onTap); res(null); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        const correct = choice !== null && order[choice] === 0;
        [...colsEl.children].forEach((b, i) => {
          b.disabled = true;
          if (order[i] === 0) b.classList.add("good");
          else if (i === choice) b.classList.add("bad");
          else b.classList.add("dim");
        });
        if (correct) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(correct ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        const pct = correct ? 100 : 0;
        results.push({ label: `Round ${ri + 1}`, detail: `${n} shapes · ${R.multi ? "many colours" : "one colour"} · ${correct ? "correct" : choice === null ? "time up" : "wrong"}`, pct });
        raw.push({ shapes: n, multi: !!R.multi, set, columns: order.map((ci) => columns[ci]), chosen: choice, correct, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(1800);
      }

      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw };
    }
  });
})();
