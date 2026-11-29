/* Hide & Seek — associative memory. Remember which object hides in which coloured pot. */
(function () {
  const POTS = [
    { name: "red", base: "#e53935", dark: "#a91d1d", light: "#ff7a73" },
    { name: "green", base: "#7cb342", dark: "#4b7a1f", light: "#aedd78" },
    { name: "yellow", base: "#fdd835", dark: "#c9a500", light: "#fff176" },
    { name: "white", base: "#eeeee2", dark: "#b8b8a8", light: "#ffffff" },
    { name: "blue", base: "#1e88e5", dark: "#0d47a1", light: "#6ab7ff" }
  ];

  function potSvg(c) {
    const ridges = [22, 32, 42, 50, 58, 68, 78].map((x) => {
      const xb = 50 + (x - 50) * 0.72;
      return `<path d="M${x} 22 L${xb} 80" stroke="${c.dark}" stroke-opacity=".28" stroke-width="2.2"/>`;
    }).join("");
    return `<svg class="pot" viewBox="0 0 100 88" aria-hidden="true">
      <path d="M7 18 Q50 30 93 18 L80 80 Q50 90 20 80 Z" fill="${c.base}"/>
      ${ridges}
      <path d="M14 26 L24 78" stroke="${c.light}" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="50" cy="17" rx="44" ry="9" fill="${c.light}"/>
      <ellipse cx="50" cy="17" rx="37" ry="5.5" fill="${c.dark}"/>
    </svg>`;
  }

  /** A shuffle where (if possible) no pot stays in the same place. */
  function derange(n, shuffle) {
    const ids = [...Array(n).keys()];
    for (let t = 0; t < 50; t++) { const p = shuffle(ids); if (p.every((v, i) => v !== i)) return p; }
    return shuffle(ids);
  }

  TenX.game({
    id: "hideSeek",
    title: "Hide & Seek",
    rounds: "8 rounds: 3 pots, then 4 pots, then 5 pots.",
    howTo: [
      "A picture pops out of every coloured pot. <b>Remember which picture is in which pot.</b>",
      "The pictures hide, the screen goes blank, and the pots change places.",
      "A picture appears on the side. Tap the pot it is hiding in.",
      "Be quick, each round has a time limit!"
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.pots;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const colors = ctx.pick(POTS, n);
        const objects = ctx.pick(ctx.icons.school, n);
        let slot = [...Array(n).keys()]; // slot[potIndex] = position 0..n-1

        const stage = ctx.stage;
        stage.innerHTML = `<div class="hs-scene">
            <div class="hs-ask"><div class="askbox empty" id="askBox"></div><div id="askTxt">Get ready…</div></div>
            <div class="hs-row noanim" id="row" style="--n:${n}"></div></div>`;
        const row = stage.querySelector("#row");
        const askBox = stage.querySelector("#askBox"), askTxt = stage.querySelector("#askTxt");
        const pots = colors.map((c, i) => {
          const b = ctx.h("button", { class: "hs-pot", "data-i": i, "aria-label": c.name + " pot", disabled: "" },
            `<div class="obj">${ctx.icon(objects[i])}</div>${potSvg(c)}`);
          row.appendChild(b);
          return b;
        });
        const place = () => pots.forEach((p, i) => (p.style.left = ((slot[i] + 0.5) / n) * 100 + "%"));
        place();

        // 1) Show
        ctx.setMsg("Remember what is in each pot!");
        await ctx.sleep(500);
        for (const p of pots) { p.querySelector(".obj").classList.add("out"); ctx.sound.whoosh(); await ctx.sleep(140); }
        askTxt.textContent = "Remember!";
        const showT = ctx.timer(R.show);
        await showT.done;

        // 2) Hide, blank screen, pots move
        pots.forEach((p) => p.querySelector(".obj").classList.remove("out"));
        ctx.setMsg("Hiding…");
        ctx.clearTimer();
        await ctx.sleep(700);
        row.classList.add("blank");
        askTxt.textContent = "Wait for it…";
        await ctx.sleep(cfg.blankSeconds * 1000);
        slot = derange(n, ctx.shuffle);
        place();
        row.classList.remove("blank");
        await ctx.sleep(450);

        // 3) Ask each object
        ctx.setMsg("Where is it hiding? Tap the pot!");
        const order = ctx.shuffle([...Array(n).keys()]); // pot indices in the order we ask
        let wrong = 0;
        const answers = [];
        const remaining = new Set(order);
        pots.forEach((p) => p.removeAttribute("disabled"));
        const ansT = ctx.timer(R.answer);
        let timedOut = false;
        ansT.done.then(() => { timedOut = true; });

        for (let k = 0; k < order.length; k++) {
          const target = order[k];
          askBox.classList.remove("empty", "pop"); void askBox.offsetWidth;
          askBox.innerHTML = ctx.icon(objects[target]); askBox.classList.add("pop");
          askTxt.textContent = "Where is this?";

          let tapped;
          if (remaining.size === 1) {
            await ctx.sleep(500); tapped = target; // only one pot left: it must be this one
          } else {
            tapped = await new Promise((res) => {
              const onTap = (e) => {
                const b = e.target.closest(".hs-pot");
                if (!b || b.disabled) return;
                row.removeEventListener("click", onTap); res(+b.dataset.i);
              };
              row.addEventListener("click", onTap);
              ansT.done.then(() => { row.removeEventListener("click", onTap); res(null); });
            });
          }
          if (!ctx.alive()) throw new ctx.Aborted();
          if (tapped === null) break; // time over

          const correct = tapped === target;
          const obj = pots[target].querySelector(".obj");
          obj.classList.add("out", correct ? "good" : "miss");
          pots[target].disabled = true;
          remaining.delete(target);
          answers.push({ object: objects[target], pot: colors[target].name, tapped: colors[tapped].name, correct });
          if (correct) ctx.sound.ok();
          else {
            wrong++; ctx.sound.bad();
            const tp = pots[tapped]; tp.classList.remove("shake"); void tp.offsetWidth; tp.classList.add("shake");
          }
          await ctx.sleep(correct ? 450 : 900);
          if (timedOut) break;
        }
        ansT.stop();
        // Anything not answered in time counts as wrong. The very last pot is always
        // a "free" answer (only one pot left), so it is never counted.
        if (remaining.size > 0 && timedOut) {
          wrong = Math.min(n - 1, wrong + Math.max(0, remaining.size - 1));
          const cls = remaining.size === 1 ? "good" : "miss";
          remaining.forEach((i) => pots[i].querySelector(".obj").classList.add("out", cls));
        }
        pots.forEach((p) => (p.disabled = true));
        askBox.innerHTML = ""; askBox.classList.add("empty");

        const pct = TenX.fromWrongTable(cfg.wrongTable, n, wrong);
        results.push({ label: `Round ${ri + 1}`, detail: `${n} pots · ${wrong} wrong${timedOut ? " · time up" : ""}`, pct });
        raw.push({ pots: n, wrong, timedOut, answers, timeUsed: Math.round(ansT.elapsed() * 10) / 10 });
        askTxt.textContent = timedOut ? "Time's up!" : wrong === 0 ? "Perfect!" : "";
        ctx.setMsg("");
        await ctx.sleep(1100);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${pct}%`, 1300);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
