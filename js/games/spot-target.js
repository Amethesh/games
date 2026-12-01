/* Spot the Target — selective attention. Tap every target shape, ignore the look-alikes. */
(function () {
  const SHAPES = {
    circle: { plural: "circles", svg: `<circle cx="20" cy="20" r="16"/>` },
    square: { plural: "squares", svg: `<rect x="5" y="5" width="30" height="30" rx="5"/>` },
    triangle: { plural: "triangles", svg: `<path d="M20 4L37 34H3Z" stroke-linejoin="round"/>` },
    star: { plural: "stars", svg: `<path d="M20 3l5 11 12 1.5-9 8 2.5 12L20 29.5 9.5 35.5 12 23.5l-9-8L15 14z"/>` },
    heart: { plural: "hearts", svg: `<path d="M20 35C8 26 3 19 3 13a8 8 0 0 1 17-3 8 8 0 0 1 17 3c0 6-5 13-17 22z"/>` },
    diamond: { plural: "diamonds", svg: `<path d="M20 3L36 20 20 37 4 20Z"/>` }
  };
  const COLORS = { red: "#e53935", blue: "#1e88e5", green: "#43a047", yellow: "#fbc02d", purple: "#8e24aa", orange: "#fb8c00" };

  const shapeSvg = (shape, color, cls) =>
    `<svg viewBox="0 0 40 40" class="${cls || ""}" aria-hidden="true"><g fill="${COLORS[color]}" stroke="rgba(0,0,0,.12)" stroke-width="1.2">${SHAPES[shape].svg}</g></svg>`;

  function colsFor(items, width) {
    if (width < 520) return items <= 16 ? 4 : items <= 24 ? 4 : 5;
    if (width < 820) return items <= 16 ? 4 : 6;
    return items <= 16 ? 8 : items <= 24 ? 8 : 10;
  }

  TenX.game({
    id: "spotTarget",
    title: "Spot the Target",
    rounds: "2 rounds: find 6 targets in 10 seconds, then 10 targets in 20 seconds.",
    howTo: [
      "You will be told what to look for, for example <b>blue triangles</b>.",
      "Lots of shapes appear. Some look very similar!",
      "Tap <b>every</b> target as fast as you can.",
      "Careful: tapping a wrong shape takes a point away."
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];
      const shapeNames = Object.keys(SHAPES), colorNames = Object.keys(COLORS);
      const rnd = (a) => a[Math.floor(Math.random() * a.length)];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const tShape = rnd(shapeNames), tColor = rnd(colorNames);
        const label = `${tColor} ${SHAPES[tShape].plural}`;

        // Build the board: targets + look-alikes (same shape or same colour) + a few others.
        const items = [];
        for (let i = 0; i < R.targets; i++) items.push({ shape: tShape, color: tColor, target: true });
        while (items.length < R.items) {
          const r = Math.random();
          let s = tShape, c = tColor;
          if (r < 0.45) c = rnd(colorNames.filter((x) => x !== tColor));
          else if (r < 0.9) s = rnd(shapeNames.filter((x) => x !== tShape));
          else { s = rnd(shapeNames); c = rnd(colorNames); }
          if (s === tShape && c === tColor) continue;
          items.push({ shape: s, color: c, target: false });
        }
        const board = ctx.shuffle(items);

        // Show what to find
        ctx.stage.innerHTML = "";
        await ctx.overlay(`<div>Find all the</div><div style="margin:10px auto;width:110px">${shapeSvg(tShape, tColor)}</div><div style="text-transform:capitalize">${label}!</div>`, 2200);
        await ctx.pause(cfg.pauseSeconds ?? 3);

        const tilt = ri > 0 || ctx.practice ? 0 : 1; // round 1: gentle; later rounds: more rotation
        ctx.stage.innerHTML = `<div class="st-wrap">
            <div class="st-banner">Find all the ${shapeSvg(tShape, tColor, "st-mini")} <b style="text-transform:capitalize">${label}</b>
              <span class="st-count"><b id="stFound">0</b> / ${R.targets}</span></div>
            <div class="st-grid" id="stGrid" style="--cols:${colsFor(R.items, ctx.stage.clientWidth)}"></div></div>`;
        const grid = ctx.stage.querySelector("#stGrid");
        grid.innerHTML = board.map((it, i) => {
          // Squares and diamonds only tilt a little, so a square never turns into a "diamond".
          const maxRot = it.shape === "square" || it.shape === "diamond" ? 10 : tilt ? 15 : 35;
          const rot = (Math.random() * 2 - 1) * maxRot;
          const sc = 0.72 + Math.random() * 0.24;
          const dx = (Math.random() * 2 - 1) * 8, dy = (Math.random() * 2 - 1) * 8;
          return `<button class="st-item" data-i="${i}" aria-label="${it.color} ${it.shape}"><span style="transform:translate(${dx}%,${dy}%) rotate(${rot}deg) scale(${sc})">${shapeSvg(it.shape, it.color)}</span></button>`;
        }).join("");
        const btns = [...grid.children];
        ctx.setMsg("Tap every target!");

        let found = 0, wrong = 0;
        const taps = [];
        const t = ctx.timer(R.seconds);
        const timedOut = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".st-item");
            if (!b || b.disabled) return;
            const it = board[+b.dataset.i];
            b.disabled = true;
            taps.push({ shape: it.shape, color: it.color, correct: it.target, at: Math.round(t.elapsed() * 10) / 10 });
            if (it.target) {
              found++; b.classList.add("good"); ctx.sound.ok();
              ctx.stage.querySelector("#stFound").textContent = found;
              if (found === R.targets) { grid.removeEventListener("click", onTap); res(false); }
            } else {
              wrong++; b.classList.add("bad", "shake"); ctx.sound.bad();
            }
          };
          grid.addEventListener("click", onTap);
          t.done.then(() => { grid.removeEventListener("click", onTap); res(true); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        btns.forEach((b) => {
          if (board[+b.dataset.i].target && !b.classList.contains("good")) b.classList.add("missed");
          b.disabled = true;
        });

        const pct = Math.max(0, ((found - wrong) / R.targets) * 100);
        results.push({ label: `Round ${ri + 1}`, detail: `${found}/${R.targets} found · ${wrong} wrong tap${wrong === 1 ? "" : "s"}${timedOut ? "" : ` · ${Math.round(t.elapsed())}s`}`, pct });
        raw.push({ target: { shape: tShape, color: tColor }, items: R.items, targets: R.targets, found, wrong, timedOut, timeUsed: Math.round(t.elapsed() * 10) / 10, taps });
        ctx.setMsg(timedOut ? "Time's up!" : "All found! 🌟");
        await ctx.sleep(1500);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${Math.round(pct)}%`, 1300);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
