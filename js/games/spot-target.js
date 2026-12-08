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

  /** Picks the number of columns that gives the biggest squares while the whole board fits on the screen,
   *  so nobody has to scroll during a timed round (phones, tablets turned either way, small laptops). */
  function fitGrid(grid, items) {
    const wrap = grid.parentElement, cs = getComputedStyle(wrap);
    const W = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 6;
    const H = innerHeight - (grid.getBoundingClientRect().top + scrollY) - 22;
    let best = { c: 6, e: 0 };
    for (let c = 4; c <= 14; c++) {
      const rows = Math.ceil(items / c);
      const e = Math.min(92, (W - gap * (c - 1)) / c, (H - gap * (rows - 1)) / rows);
      if (e > best.e) best = { c, e };
    }
    const e = Math.max(best.e, 40); // never smaller than 40 px: still easy to tap
    grid.style.setProperty("--cols", best.c);
    grid.style.maxWidth = `${Math.floor(best.c * e + gap * (best.c - 1))}px`;
  }

  TenX.game({
    id: "spotTarget",
    title: "Spot the Target",
    rounds: "7 rounds: from 6 targets in 9 seconds up to two kinds of target at once among 72 shapes.",
    howTo: [
      "You will be shown what to look for, for example <b>blue triangles</b>. Remember it: it is not shown again!",
      "Lots of shapes appear. Some look very similar!",
      "Tap <b>every</b> target as fast as you can.",
      "In the last two rounds you look for <b>two</b> kinds of target at once!",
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
        // One target kind, or two at once in "double" rounds (different shape and different colour).
        const tShape = rnd(shapeNames), tColor = rnd(colorNames);
        const T = [{ shape: tShape, color: tColor }];
        if (R.double) T.push({ shape: rnd(shapeNames.filter((x) => x !== tShape)), color: rnd(colorNames.filter((x) => x !== tColor)) });
        const isTarget = (s, c) => T.some((t) => t.shape === s && t.color === c);
        const label = T.map((t) => `${t.color} ${SHAPES[t.shape].plural}`).join(" and ");

        // Build the board: targets + look-alikes (same shape or same colour as a target) + a few others.
        // In double rounds some look-alikes mix the two targets (shape of one, colour of the other).
        const items = [];
        for (let i = 0; i < R.targets; i++) items.push({ ...T[i % T.length], target: true });
        while (items.length < R.items) {
          const r = Math.random(), la = R.lookalike ?? 0.9, base = rnd(T);
          let s = base.shape, c = base.color;
          if (T.length > 1 && r < 0.3) { s = T[0].shape; c = T[1].color; if (Math.random() < 0.5) { s = T[1].shape; c = T[0].color; } }
          else if (r < la / 2) c = rnd(colorNames.filter((x) => x !== base.color));     // same shape, other colour
          else if (r < la) s = rnd(shapeNames.filter((x) => x !== base.shape));         // same colour, other shape
          else { s = rnd(shapeNames); c = rnd(colorNames); }
          if (isTarget(s, c)) continue;
          items.push({ shape: s, color: c, target: false });
        }
        const board = ctx.shuffle(items);

        // Show what to find
        ctx.stage.innerHTML = "";
        await ctx.overlay(T.length > 1
          ? `<div>Find <b>both</b>:</div><div class="st-two">${T.map((t) => `<div><div style="width:96px;margin:0 auto">${shapeSvg(t.shape, t.color)}</div><div style="text-transform:capitalize;font-size:1.1rem">${t.color} ${SHAPES[t.shape].plural}</div></div>`).join(`<div class="st-and">and</div>`)}</div>`
          : `<div>Find all the</div><div style="margin:10px auto;width:110px">${shapeSvg(tShape, tColor)}</div><div style="text-transform:capitalize">${label}!</div>`, T.length > 1 ? 3200 : 2200);
        await ctx.pause(cfg.pauseSeconds ?? 3);

        ctx.stage.innerHTML = `<div class="st-wrap">
            <div class="st-banner">Targets found <span class="st-count"><b id="stFound">0</b> / ${R.targets}</span></div>
            <div class="st-grid" id="stGrid"></div></div>`;
        const grid = ctx.stage.querySelector("#stGrid");
        grid.innerHTML = board.map((it, i) => {
          // Squares and diamonds only tilt a little, so a square never turns into a "diamond".
          const maxRot = it.shape === "square" || it.shape === "diamond" ? 10 : R.tilt ?? 35;
          const rot = (Math.random() * 2 - 1) * maxRot;
          const sc = 0.72 + Math.random() * 0.24;
          const dx = (Math.random() * 2 - 1) * 8, dy = (Math.random() * 2 - 1) * 8;
          return `<button class="st-item" data-i="${i}" aria-label="${it.color} ${it.shape}"><span style="transform:translate(${dx}%,${dy}%) rotate(${rot}deg) scale(${sc})">${shapeSvg(it.shape, it.color)}</span></button>`;
        }).join("");
        const btns = [...grid.children];
        const refit = () => fitGrid(grid, R.items);
        refit(); addEventListener("resize", refit);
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
        removeEventListener("resize", refit);
        if (!ctx.alive()) throw new ctx.Aborted();
        btns.forEach((b) => {
          if (board[+b.dataset.i].target && !b.classList.contains("good")) b.classList.add("missed");
          b.disabled = true;
        });

        const pct = Math.max(0, ((found - wrong) / R.targets) * 100);
        results.push({ label: `Round ${ri + 1}`, detail: `${T.length > 1 ? "Two targets · " : ""}${found}/${R.targets} found · ${wrong} wrong tap${wrong === 1 ? "" : "s"}${timedOut ? "" : ` · ${Math.round(t.elapsed())}s`}`, pct });
        raw.push({ target: T[0], targets2: T.length > 1 ? T[1] : null, double: T.length > 1, items: R.items, targets: R.targets, found, wrong, timedOut, timeUsed: Math.round(t.elapsed() * 10) / 10, taps });
        ctx.setMsg(timedOut ? "Time's up!" : "All found! 🌟");
        await ctx.sleep(1500);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${Math.round(pct)}%`, 1300);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
