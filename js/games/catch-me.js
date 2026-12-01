/* Catch Me — visual attention. Remember a few coloured shapes, then catch them in a strip of look-alikes. */
(function () {
  const S = window.TenXShapes;

  // Look-alikes: the same shape in another colour, or a similar shape in the same colour.
  function lookAlikes(originals, count, ctx) {
    const out = [], taken = new Set(originals.map((o) => o.shape + ":" + o.color));
    const bases = ctx.shuffle(originals);
    for (let i = 0, tries = 0; out.length < count && tries < 400; tries++, i++) {
      const b = bases[i % bases.length];
      const kind = (i + Math.floor(Math.random() * 2)) % 2 === 0 ? "color" : "shape";
      let c;
      if (kind === "color") c = { shape: b.shape, color: ctx.pick(S.colors.filter((x) => x !== b.color), 1)[0] };
      else {
        const sim = S.SIMILAR[b.shape] || S.names;
        c = { shape: ctx.pick(sim, 1)[0], color: b.color };
      }
      if (tries > 200) c = { shape: ctx.pick(S.names, 1)[0], color: ctx.pick(S.colors, 1)[0] };
      const k = c.shape + ":" + c.color;
      if (taken.has(k)) continue;
      taken.add(k); out.push({ ...c, kind });
    }
    return out;
  }

  TenX.game({
    id: "catchMe",
    title: "Catch Me",
    rounds: "8 rounds: 3 shapes, then 4 shapes.",
    howTo: [
      "A few coloured shapes appear. <b>Remember each shape and its colour.</b>",
      "They hide.",
      "A numbered row of shapes appears. Some are the same shape in a different colour, some are a similar shape in the same colour!",
      "Tap every shape you saw, then press <b>Done</b>. Wrong picks take points away."
    ],
    preview: `<div style="display:flex;gap:10px;justify-content:center">${[["star", "orange"], ["kite", "purple"], ["circle", "green"]].map(([s, c]) => `<div style="width:58px">${S.svg(s, c)}</div>`).join("")}</div>`,
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], n = R.shapes, total = R.options;
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();

        const shapes = ctx.pick(S.names, n), colors = ctx.pick(S.colors, n);
        const originals = shapes.map((shape, i) => ({ shape, color: colors[i] }));
        const strip = ctx.shuffle([...originals.map((o) => ({ ...o, orig: true })), ...lookAlikes(originals, total - n, ctx)]);

        // 1) Show
        ctx.stage.innerHTML = `<div class="cm-wrap"><div class="sq-note" id="cmNote">Catch these ${n} shapes!</div>
          <div class="sq-set pop" id="cmSet">${originals.map((s) => `<div class="sq-shape">${S.svg(s.shape, s.color)}</div>`).join("")}</div>
          <div class="cm-strip" id="cmStrip" style="--n:${total};--half:${Math.ceil(total / 2)}"></div>
          <div class="cm-foot" id="cmFoot"></div></div>`;
        const note = ctx.stage.querySelector("#cmNote"), setEl = ctx.stage.querySelector("#cmSet");
        const stripEl = ctx.stage.querySelector("#cmStrip"), foot = ctx.stage.querySelector("#cmFoot");
        ctx.setMsg("Shape AND colour!");
        await ctx.timer(R.show).done;
        ctx.clearTimer();

        // 2) Hide + pause
        setEl.innerHTML = ""; setEl.style.display = "none";
        note.textContent = "Think… 🤔";
        await ctx.pause(cfg.pauseSeconds ?? 3);

        // 3) Pick
        note.innerHTML = `Tap the <b>${n}</b> shapes you saw<br><small class="muted">picked <b id="cmPicked">0</b> / ${n}</small>`;
        stripEl.innerHTML = strip.map((s, i) => `<button class="cm-item pop" data-i="${i}" aria-label="${i + 1}: ${S.label(s)}">${S.svg(s.shape, s.color)}<span class="cm-num">${i + 1}</span></button>`).join("");
        foot.innerHTML = `<button class="btn green" id="cmDone" disabled>Done ✓</button>`;
        const done = foot.querySelector("#cmDone"), btns = [...stripEl.children];
        ctx.setMsg(`Pick ${n}, then press Done`);
        const sel = new Set();
        const t = ctx.timer(R.answer);
        const timedOut = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".cm-item");
            if (!b) return;
            const i = +b.dataset.i;
            if (sel.has(i)) { sel.delete(i); b.classList.remove("sel"); }
            else if (sel.size < n) { sel.add(i); b.classList.add("sel"); ctx.sound.tick && ctx.sound.tick(); }
            else { ctx.setMsg(`You picked ${n} already. Tap one to un-pick it.`); return; }
            ctx.stage.querySelector("#cmPicked").textContent = sel.size;
            done.disabled = sel.size === 0;
          };
          const finish = (to) => { stripEl.removeEventListener("click", onTap); res(to); };
          stripEl.addEventListener("click", onTap);
          done.addEventListener("click", () => finish(false), { once: true });
          t.done.then(() => finish(true));
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        done.disabled = true;

        let right = 0, wrong = 0;
        btns.forEach((b, i) => {
          b.disabled = true;
          const s = strip[i];
          if (sel.has(i)) {
            if (s.orig) { right++; b.classList.add("good"); } else { wrong++; b.classList.add("bad"); }
            b.insertAdjacentHTML("beforeend", `<span class="tick">${s.orig ? "✓" : "✗"}</span>`);
          } else if (s.orig) b.classList.add("missed");
        });
        const pct = Math.round(Math.max(0, right - wrong) / n * 100);
        if (pct === 100) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(pct === 100 ? "All caught! 🌟" : timedOut ? "Time's up!" : `${right} of ${n} caught`);
        results.push({ label: `Round ${ri + 1}`, detail: `${n} shapes · ${right} right · ${wrong} wrong${timedOut ? " · time up" : ""}`, pct });
        raw.push({ shapes: n, originals, strip: strip.map((s) => ({ shape: s.shape, color: s.color, orig: !!s.orig })), picked: [...sel].sort((a, b) => a - b).map((i) => i + 1), right, wrong, timedOut, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(1800);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${pct}%`, 1200);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
