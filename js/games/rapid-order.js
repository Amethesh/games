/* Rapid Order — speed & accuracy: tap the grid in order (numbers, letters, doubling chains, shuffling numbers). */
(function () {
  const cfg = window.TENX_CONFIG.games.rapidOrder;
  const SAVE = "tenx.ro.version", BEST = "tenx.ro.best";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NAME = { numbers: "numbers", letters: "letters", doubles: "doubles", shuffle: "shuffle" };
  const round1 = (x) => Math.round(x * 10) / 10;

  /** The sequence to tap and the extra (trap) labels for a round. */
  function makeRound(R) {
    const cells = R.n * R.n;
    if (R.kind === "letters") return { order: Array.from({ length: cells }, (_, i) => String.fromCharCode(65 + i)), traps: [] };
    if (R.kind === "numbers" || R.kind === "shuffle") return { order: Array.from({ length: cells }, (_, i) => String(i + 1)), traps: [] };
    // doubles: a chain of cells/2 (3×3: 6, 4×4: 8) plus trap numbers that look plausible
    const len = R.n === 3 ? 6 : 8;
    const starts = R.starts || cfg.doubleStarts;
    for (let t = 0; t < 100; t++) {
      const s = starts[Math.floor(Math.random() * starts.length)];
      const chain = Array.from({ length: len }, (_, i) => s * 2 ** i);
      const inChain = new Set(chain), max = chain[len - 1];
      const pool = new Set();
      for (let k = 0; k < len; k++) {
        pool.add(3 * s * 2 ** k);                 // ×3 family (9, 18, 36 …)
        pool.add((s + 1) * 2 ** k);               // a neighbouring doubling chain
        if (k > 0) pool.add(chain[k] + chain[k - 1]); // "added instead of doubled"
      }
      const traps = [...pool].filter((x) => !inChain.has(x) && x > s && x <= max * 1.2).sort(() => Math.random() - 0.5).slice(0, cells - len);
      if (traps.length === cells - len) return { order: chain.map(String), traps: traps.map(String), start: s };
    }
  }

  function setup(box, params) {
    const fromUrl = ["junior", "standard"].includes(params.get("version")) ? params.get("version") : null;
    let v = fromUrl || TenX.Store.get(SAVE, "standard");
    const draw = () => {
      box.innerHTML = `<div class="qm-setup"><div class="qm-set"><div class="qm-set-t">Version</div>${fromUrl
        ? `<div class="qm-locked">🔒 ${v === "junior" ? "Junior" : "Standard"} <small>set by your teacher</small></div>`
        : `<div class="qm-seg"><button type="button" data-v="junior" class="${v === "junior" ? "on" : ""}">Junior <small>about 4½–9 years</small></button><button type="button" data-v="standard" class="${v === "standard" ? "on" : ""}">Standard <small>9+ years</small></button></div>`}
        <div class="qm-note">${v === "junior" ? "5 rounds: 3×3 and 4×4 grids, doubling from 1 or 2, more time." : "7 rounds: up to 5×5, two doubling rounds and a shuffle finale."}</div></div></div>`;
      box.querySelectorAll(".qm-seg button").forEach((b) => b.addEventListener("click", () => { v = b.dataset.v; TenX.Sound.tap(); draw(); }));
    };
    draw();
    return { get() { if (!fromUrl) TenX.Store.set(SAVE, v); return { version: v }; } };
  }

  TenX.game({
    id: "rapidOrder",
    title: "Rapid Order",
    rounds: "7 rounds: numbers, letters, doubling chains and a shuffle finale.",
    howTo: [
      "A grid appears. Tap the numbers (or letters) <b>in order</b>, as fast as you can. The clock starts straight away!",
      "The box at the top shows what to find next. Tapped squares turn pale green.",
      "<b>Doubles:</b> start at the number given and keep doubling (3 → 6 → 12 …). Watch out for trap numbers!",
      "A wrong tap adds 1 second and lowers your accuracy, so be quick <b>and</b> careful. Beat your personal best!"
    ],
    setup,
    async play(ctx) {
      const version = (ctx.settings && ctx.settings.version) || "standard";
      const rounds = ctx.practice ? cfg.practice : version === "junior" ? cfg.junior : cfg.rounds;
      const results = [], raw = [];
      const player = (document.getElementById("pname") || {}).value || TenX.Store.get("tenx.player", "") || "";
      const bests = TenX.Store.get(BEST, {});

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const { order, traps, start } = makeRound(R);
        const labels = ctx.shuffle(order.concat(traps));
        const total = order.length;
        const isD = R.kind === "doubles", isS = R.kind === "shuffle";
        const title = isD ? `Start at ${start} and keep doubling!` : R.kind === "letters" ? `Tap ${order[0]} to ${order[total - 1]} in order!` : isS ? `Tap 1 to ${total}. The numbers move after every tap!` : `Tap 1 to ${total} in order!`;
        const W = Math.min(ctx.stage.clientWidth - 24, R.n === 5 ? 440 : R.n === 4 ? 400 : 330);

        // short "get ready" card showing the task, then the grid appears and the clock starts
        await ctx.overlay(`<div style="font-size:1.1rem;color:var(--ink-soft)">Round ${ri + 1}: ${R.n}×${R.n} ${NAME[R.kind]}</div><div style="margin-top:6px">${esc(title)}</div>`, 1500);

        ctx.stage.innerHTML = `<div class="ro-wrap">
          <div class="ro-title">${esc(title)}</div>
          <div class="ro-hud"><span class="ro-pill" id="roTime">⏱ 0.0 s</span><span class="ro-pill" id="roWrong">Wrong taps: 0</span>
            <span class="ro-next" id="roNext"></span></div>
          <div class="ro-board n${R.n}" id="roBoard" style="--n:${R.n};width:${W}px">${labels.map((l, i) => `<button class="ro-cell" data-i="${i}">${esc(l)}</button>`).join("")}</div>
        </div>`;
        const board = ctx.stage.querySelector("#roBoard"), cellsEl = [...board.children];
        const nextEl = ctx.stage.querySelector("#roNext"), timeEl = ctx.stage.querySelector("#roTime"), wrongEl = ctx.stage.querySelector("#roWrong");
        let step = 0, wrong = 0, correct = 0;
        const showNext = () => {
          nextEl.innerHTML = isD
            ? (step === 0 ? `Start <b>${start}</b>` : `Last <b>${esc(order[step - 1])}</b> × 2 = ?`)
            : `Next <b>${esc(order[step])}</b>`;
        };
        showNext();
        ctx.setMsg("Go!");
        const limit = R.target * (cfg.limitFactor || 4);
        const t = ctx.timer(limit);
        const t0 = performance.now();
        let raf;
        const tick = () => { timeEl.textContent = `⏱ ${((performance.now() - t0) / 1000 / ctx.FAST + wrong * cfg.wrongPenalty).toFixed(1)} s`; raf = requestAnimationFrame(tick); };
        tick();
        const finished = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".ro-cell");
            if (!b || b.disabled) return;
            if (b.textContent === order[step]) {
              correct++; step++;
              b.classList.add("done"); b.disabled = true;
              ctx.sound.tick && ctx.sound.tick();
              if (step >= total) { board.removeEventListener("click", onTap); return res(true); }
              if (isS) {
                // the numbers still to find swap places
                const open = cellsEl.filter((c) => !c.disabled);
                const vals = ctx.shuffle(open.map((c) => c.textContent));
                open.forEach((c, k) => (c.textContent = vals[k]));
              }
              showNext();
            } else {
              wrong++;
              wrongEl.textContent = `Wrong taps: ${wrong}`;
              ctx.sound.bad();
              b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad");
              setTimeout(() => b.classList.remove("bad"), 600);
            }
          };
          board.addEventListener("click", onTap);
          t.done.then(() => { board.removeEventListener("click", onTap); res(false); });
        });
        cancelAnimationFrame(raf);
        t.stop();
        cellsEl.forEach((c) => (c.disabled = true)); // round over: trap numbers can't be tapped either
        if (!ctx.alive()) throw new ctx.Aborted();
        const secs = (performance.now() - t0) / 1000 / ctx.FAST + wrong * cfg.wrongPenalty;
        const time = finished ? secs : limit;
        const speed = Math.min(100, (R.target / time) * 100) * (finished ? 1 : step / total);
        const accuracy = correct + wrong ? correct / (correct + wrong) : 0;
        const pct = Math.round(speed * accuracy);
        const bk = `${(player || "").toLowerCase()}|${version}|${R.kind}${R.n}`;
        const prevBest = bests[bk];
        const isBest = finished && !ctx.practice && (prevBest == null || time < prevBest);
        if (isBest) { bests[bk] = round1(time); TenX.Store.set(BEST, bests); }
        timeEl.textContent = `⏱ ${round1(time)} s`;
        if (finished) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(finished ? "Done! 🌟" : "Time's up!");
        results.push({ label: `Round ${ri + 1}`, detail: `${R.n}×${R.n} ${NAME[R.kind]} · ${finished ? round1(time) + " s" : "time up"} · ${wrong} wrong`, pct });
        raw.push({ kind: R.kind, n: R.n, target: R.target, finished, seconds: round1(time), found: step, total, correct, wrong, speed: Math.round(speed), accuracy: Math.round(accuracy * 100), score: pct, personalBest: isBest });
        await ctx.overlay(`<div class="ro-sum">
            <div class="ro-sum-t">${finished ? "Round done!" : "Time's up!"}</div>
            <div class="ro-sum-time">${finished ? round1(time) + " s" : `${step} / ${total}`}</div>
            ${isBest ? `<div class="ro-best">🏆 New personal best!${prevBest != null ? ` (was ${prevBest} s)` : ""}</div>` : prevBest != null && finished ? `<div class="ro-prev">Personal best: ${prevBest} s</div>` : ""}
            <div class="ro-rows"><span>Speed</span><b>${Math.round(speed)}%</b><span>Correct taps</span><b>${correct} / ${correct + wrong}</b><span>Round score</span><b>${pct}%</b></div>
          </div>`, 2400);
      }
      const scorePct = results.reduce((a, r) => a + r.pct, 0) / results.length;
      return {
        scorePct, rounds: results, raw, settings: { version },
        summary: [["Version", version === "junior" ? "Junior" : "Standard"], ["Wrong taps", String(raw.reduce((a, r) => a + r.wrong, 0))]],
        note: "Round score = speed × accuracy. Speed compares your time with the target for that grid; a wrong tap adds 1 second."
      };
    }
  });

  window.__rapidOrder = { makeRound };
})();
