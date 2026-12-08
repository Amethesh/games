/* More or Equal — quick comparison. Two look-alike shapes in one colour are mixed on both sides of a line.
 * Both sides have the same number of shapes; which side has MORE of the main shape: Left, Right or Equal? */
(function () {
  const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard" };
  const COLORS = ["#8e24aa", "#e91e63", "#1e63c8", "#2e9d4b", "#f57c00", "#00897b"];
  // Shapes drawn in a 40×40 box. `c` = fill colour. Original drawings.
  const D = {
    circle: (c) => `<circle cx="20" cy="20" r="16" fill="${c}"/>`,
    oval: (c) => `<ellipse cx="20" cy="20" rx="17" ry="12" fill="${c}"/>`,
    triangle: (c) => `<path d="M20 4L37 35H3Z" fill="${c}"/>`,
    square: (c) => `<rect x="5" y="5" width="30" height="30" rx="3" fill="${c}"/>`,
    heart: (c) => `<path d="M20 36C8 27 3 20 3 13.5a8.3 8.3 0 0 1 17-3 8.3 8.3 0 0 1 17 3C37 20 32 27 20 36z" fill="${c}"/>`,
    star: (c) => `<path d="M20 2l5.3 11.3 12.2 1.5-9 8.4 2.4 12.1L20 29.3 9.1 35.3l2.4-12.1-9-8.4 12.2-1.5z" fill="${c}"/>`,
    star6: (c) => `<path d="M20 2l4.6 8.6 9.9-.3-5.2 8.4 5.2 8.4-9.9-.3L20 35.4l-4.6-8.6-9.9.3 5.2-8.4-5.2-8.4 9.9.3z" fill="${c}"/>`,
    diamond: (c) => `<path d="M20 3L36 20 20 37 4 20Z" fill="${c}"/>`,
    hourglass: (c) => `<path d="M6 4H34L21.5 20 34 36H6L18.5 20Z" fill="${c}"/>`,
    hexagon: (c) => `<path d="M11 4H29L38 20 29 36H11L2 20Z" fill="${c}"/>`,
    octagon: (c) => `<path d="M13.4 3.5H26.6L36.5 13.4V26.6L26.6 36.5H13.4L3.5 26.6V13.4Z" fill="${c}"/>`,
    pentagon: (c) => `<path d="M20 3L37 16 30.5 36H9.5L3 16Z" fill="${c}"/>`,
    cross: (c) => `<path d="M14 3h12v11h11v12H26v11H14V26H3V14h11z" fill="${c}"/>`,
    bullet: (c) => `<path d="M4 7H21a13 13 0 0 1 0 26H4Z" fill="${c}"/>`,
    roundbox: (c) => `<rect x="4" y="7" width="32" height="26" rx="9" fill="${c}"/>`,
    cylinder: (c) => `<path d="M8 10v20a12 5 0 0 0 24 0V10" fill="${c}"/><ellipse cx="20" cy="10" rx="12" ry="5" fill="${c}"/><ellipse cx="20" cy="10" rx="12" ry="5" fill="#fff" opacity=".28"/>`,
    cylinderSide: (c) => `<path d="M10 8h20a5 12 0 0 1 0 24H10" fill="${c}"/><ellipse cx="10" cy="20" rx="5" ry="12" fill="${c}"/><ellipse cx="10" cy="20" rx="5" ry="12" fill="#fff" opacity=".28"/>`,
    trapezoid: (c) => `<path d="M10 7H30L37 33H3Z" fill="${c}"/>`,
    kite: (c) => `<path d="M20 2L34 15 20 38 6 15Z" fill="${c}"/>`
  };
  // [shape to count, look-alike] for each level: from clearly different to almost the same.
  const PAIRS = {
    easy: [["circle", "triangle"], ["square", "star"], ["heart", "circle"], ["triangle", "square"], ["star", "circle"]],
    medium: [["hourglass", "diamond"], ["circle", "hexagon"], ["star", "cross"], ["square", "diamond"], ["triangle", "kite"]],
    hard: [["bullet", "roundbox"], ["cylinder", "cylinderSide"], ["pentagon", "hexagon"], ["triangle", "trapezoid"], ["diamond", "kite"]],
    super: [["star", "star6"], ["hexagon", "octagon"], ["circle", "oval"], ["roundbox", "bullet"], ["octagon", "circle"]]
  };
  const svg = (shape, color) => `<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="rgba(0,0,0,.18)" stroke-width="1.1" stroke-linejoin="round">${D[shape](color)}</g></svg>`;
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const ANS = { left: "Left", right: "Right", equal: "Equal" };

  /** Main-shape counts for each side. Both sides have `T` shapes. The child is not told which shape to count, so the
   *  main shape must clearly be the most common one overall: at least 2 more main shapes than look-alikes in total.
   *  Easy rounds may have a side with no look-alike; harder rounds always have look-alikes on both sides. */
  function makeCounts(T, diff, answer, easy) {
    const max = easy ? T : T - 1;
    if (answer === "equal") { const m = rint(Math.ceil(T / 2 + 1), T - 1); return { L: m, R: m }; }
    const lo = rint(Math.ceil((T + 2 - diff) / 2), max - diff), hi = lo + diff;
    return answer === "left" ? { L: hi, R: lo } : { L: lo, R: hi };
  }

  /** Scattered positions in a grid of square cells (cols × rows), with a little jitter inside each cell. */
  function layout(n, cols, rows) {
    const cells = [...Array(cols * rows).keys()].sort(() => Math.random() - 0.5).slice(0, n);
    return cells.map((k) => ({ x: ((k % cols) + 0.5 + (Math.random() - 0.5) * 0.22) / cols * 100, y: (Math.floor(k / cols) + 0.5 + (Math.random() - 0.5) * 0.22) / rows * 100 }));
  }

  TenX.game({
    id: "moreOrEqual",
    title: "More or Equal",
    rounds: "10 rounds: easy, medium, hard and super hard. The shapes look more and more alike.",
    howTo: [
      "Shapes appear on the <b>left</b> and the <b>right</b> of the line. Both sides have the same number of shapes.",
      "There are two shapes that look alike. Work out which shape you see <b>most</b>.",
      "The shapes hide after a few seconds.",
      "Which side had <b>more</b> of that shape? Tap <b>← Left</b>, <b>= Equal</b> or <b>Right →</b>. (On a keyboard: ← = →)"
    ],
    preview: `<div class="me-preview">${svg("hourglass", "#1e63c8")}${svg("diamond", "#1e63c8")}${svg("hourglass", "#1e63c8")}<span></span>${svg("hourglass", "#1e63c8")}${svg("diamond", "#1e63c8")}${svg("diamond", "#1e63c8")}</div>`,
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];
      // answers: about equalShare "Equal", the rest Left/Right half and half, in random order
      const nEq = ctx.practice ? 0 : Math.round(rounds.length * (cfg.equalShare ?? 0.3));
      const rest = rounds.length - nEq;
      const answers = ctx.practice ? [ctx.pick(["left", "right"], 1)[0]]
        : ctx.shuffle([...Array(nEq).fill("equal"), ...Array(Math.ceil(rest / 2)).fill("left"), ...Array(Math.floor(rest / 2)).fill("right")]);
      const usedPairs = new Set();

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], T = R.perSide;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const pool = PAIRS[R.level].filter((p) => !usedPairs.has(p.join()));
        const [main, alike] = ctx.pick(pool.length ? pool : PAIRS[R.level], 1)[0];
        usedPairs.add(main + "," + alike);
        const color = ctx.pick(COLORS, 1)[0];
        const answer = answers[ri];
        const counts = makeCounts(T, R.diff, answer, R.level === "easy");
        const cols = 3, rows = Math.ceil((T * 1.25) / cols);
        const side = (m) => ctx.shuffle([...Array(m).fill(main), ...Array(T - m).fill(alike)]);
        const sides = { L: side(counts.L), R: side(counts.R) };
        const pos = { L: layout(T, cols, rows), R: layout(T, cols, rows) };
        const panel = (k) => `<div class="me-panel" id="me${k}" style="--cols:${cols};--rows:${rows}">${sides[k].map((s, i) =>
          `<span class="me-shape${s === main ? " main" : ""}" style="left:${pos[k][i].x.toFixed(1)}%;top:${pos[k][i].y.toFixed(1)}%">${svg(s, color)}</span>`).join("")}<b class="me-count"></b></div>`;

        ctx.stage.innerHTML = `<div class="me-wrap">
            <div class="me-top"><span class="oo-level ${R.level}">${LEVEL[R.level]}</span><span class="me-ask" id="meAsk">Look carefully!</span></div>
            <div class="me-field" id="meField">${panel("L")}<div class="me-line"></div>${panel("R")}</div>
            <div class="me-btns" id="meBtns" hidden>
              <button class="btn me-btn" data-a="left">← Left</button><button class="btn me-btn" data-a="equal">= Equal</button><button class="btn me-btn" data-a="right">Right →</button>
            </div></div>`;
        const field = ctx.stage.querySelector("#meField"), btns = ctx.stage.querySelector("#meBtns"), ask = ctx.stage.querySelector("#meAsk");
        ctx.setMsg("Look! 👀");

        // 1) show
        await ctx.timer(R.show).done;
        ctx.clearTimer();
        if (!ctx.alive()) throw new ctx.Aborted();
        // 2) hide and ask
        field.classList.add("hide");
        ask.textContent = "Which side had more of the shape you saw most?";
        btns.hidden = false;
        ctx.setMsg("Left, Equal or Right?");
        const t = ctx.timer(R.answer);
        const choice = await new Promise((res) => {
          const done = (a) => { btns.removeEventListener("click", onTap); removeEventListener("keydown", onKey); res(a); };
          const onTap = (e) => { const b = e.target.closest(".me-btn"); if (b) done(b.dataset.a); };
          const onKey = (e) => { const a = { ArrowLeft: "left", ArrowRight: "right", "=": "equal", ArrowDown: "equal", ArrowUp: "equal" }[e.key]; if (a) { e.preventDefault(); done(a); } };
          btns.addEventListener("click", onTap); addEventListener("keydown", onKey);
          t.done.then(() => done(null));
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        // 3) show again with the counted shapes marked
        const correct = choice === answer;
        field.classList.remove("hide"); field.classList.add("reveal");
        ctx.stage.querySelector("#meL .me-count").textContent = counts.L;
        ctx.stage.querySelector("#meR .me-count").textContent = counts.R;
        btns.querySelectorAll(".me-btn").forEach((b) => {
          b.disabled = true;
          if (b.dataset.a === answer) b.classList.add("good"); else if (b.dataset.a === choice) b.classList.add("bad");
        });
        ask.innerHTML = `<span class="me-line1">Most common: <span class="me-ref">${svg(main, color)}</span></span><span class="me-line2">${answer === "equal" ? `Equal: ${counts.L} and ${counts.R}` : `${ANS[answer]} had more: ${counts.L} and ${counts.R}`}</span>`;
        if (correct) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(correct ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        results.push({ label: `Round ${ri + 1}`, detail: `${LEVEL[R.level]} · left ${counts.L}, right ${counts.R} · ${choice ? (correct ? "correct" : `chose ${ANS[choice]}`) : "time up"}`, pct: correct ? 100 : 0 });
        raw.push({ level: R.level, main, lookalike: alike, perSide: T, left: counts.L, right: counts.R, answer, chosen: choice, correct, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(correct ? 1700 : 2600);
      }

      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw, summary: [["Correct", `${right} / ${results.length}`]] };
    }
  });

  window.__moreOrEqual = { makeCounts, PAIRS, svg };
})();
