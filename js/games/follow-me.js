/* Follow Me — sustained attention / multiple-object tracking.
   Some balls are coloured; they turn white and everything moves. Keep your eyes on them! */
(function () {
  const COL = { blue: "#1e88e5", red: "#e53935", green: "#43a047" };
  const LEVEL_NAME = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard", extreme: "Extremely difficult" };

  function ballBg(color) {
    if (!color) return "radial-gradient(circle at 35% 30%, #ffffff 0 30%, #eef1f6 60%, #c9d1dc 100%)";
    const c = COL[color];
    return `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${c} 45%, white) 0 18%, ${c} 55%, color-mix(in srgb, ${c} 75%, black) 100%)`;
  }

  TenX.game({
    id: "followMe",
    title: "Follow Me",
    rounds: "10 rounds: easy, medium, hard, super hard and extremely difficult (2 of each).",
    howTo: [
      "Some balls are <b>blue</b>, the others are white.",
      "The blue balls turn white and <b>all the balls move</b>. Keep your eyes on the ones that were blue!",
      "When they stop, tap the balls that were blue.",
      "In the last rounds, follow a <b>red</b>, a <b>green</b> (and a <b>blue</b>) ball at the same time. You will be asked which one was which colour!"
    ],
    preview: `<div style="display:flex;gap:12px;justify-content:center">${["blue", null, "blue", null, "red", "green"].map((c) => `<span style="width:38px;height:38px;border-radius:50%;display:inline-block;background:${ballBg(c)};box-shadow:0 2px 4px rgba(0,0,0,.25)"></span>`).join("")}</div>`,
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const colourRound = Array.isArray(R.colors);
        const targets = colourRound ? R.colors.slice() : Array(R.blue).fill("blue");
        const total = targets.length + R.white;

        ctx.stage.innerHTML = `<div class="fw-wrap"><div class="fw-top"><span class="oo-level ${R.level}">${LEVEL_NAME[R.level] || R.level}</span><span class="fw-note" id="fwNote"></span></div>
          <div class="fw-box${R.grid ? " grid" : ""}" id="fwBox"></div></div>`;
        const box = ctx.stage.querySelector("#fwBox"), note = ctx.stage.querySelector("#fwNote");
        const W = box.clientWidth, H = box.clientHeight;
        const r = Math.max(19, Math.min(34, Math.min(W, H) * 0.065));

        // Place balls without overlapping.
        const balls = [];
        for (let i = 0, tries = 0; balls.length < total && tries < 5000; tries++) {
          const x = r + 4 + Math.random() * (W - 2 * r - 8), y = r + 4 + Math.random() * (H - 2 * r - 8);
          if (balls.every((b) => Math.hypot(b.x - x, b.y - y) > 2.6 * r)) {
            const a = Math.random() * Math.PI * 2;
            balls.push({ x, y, a, color: balls.length < targets.length ? targets[balls.length] : null });
          }
        }
        const order = ctx.shuffle(balls); // DOM order does not give away the targets
        order.forEach((b, i) => {
          b.el = ctx.h("button", { class: "fw-ball", "data-i": i, "aria-label": "Ball", disabled: "" }, "");
          b.el.style.width = b.el.style.height = `${2 * r}px`;
          b.el.style.background = ballBg(b.color);
          box.appendChild(b.el);
        });
        const draw = () => order.forEach((b) => (b.el.style.transform = `translate(${b.x - r}px, ${b.y - r}px)`));
        draw();

        // 1) Show the coloured balls
        if (colourRound) {
          note.innerHTML = `Remember ${targets.map((c) => `<b style="color:${COL[c]}">${c}</b>`).join(", ").replace(/, ([^,]*)$/, " and $1")}!`;
          ctx.setMsg("Which ball is which colour?");
        } else {
          note.innerHTML = `Remember the <b style="color:${COL.blue}">${targets.length} blue</b> balls!`;
          ctx.setMsg("Watch the blue balls!");
        }
        await ctx.timer(R.show).done;
        ctx.clearTimer();

        // 2) Turn white
        order.forEach((b) => (b.el.style.background = ballBg(null)));
        box.classList.add("flash");
        note.textContent = "Keep your eyes on them! 👀";
        ctx.setMsg("Follow them!");
        await ctx.sleep(700);
        box.classList.remove("flash");

        // 3) Move
        const speed = R.speed * Math.min(W, H); // px per second
        order.forEach((b) => { b.vx = Math.cos(b.a) * speed; b.vy = Math.sin(b.a) * speed; });
        await new Promise((res, rej) => {
          const dur = R.move * 1000 * ctx.FAST;
          const t0 = performance.now();
          let last = t0;
          const step = (now) => {
            if (!ctx.alive()) return rej(new ctx.Aborted());
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            for (const b of order) {
              // gentle random turning so paths are not straight lines
              const turn = (Math.random() - 0.5) * 1.6 * dt;
              const c = Math.cos(turn), s = Math.sin(turn);
              [b.vx, b.vy] = [b.vx * c - b.vy * s, b.vx * s + b.vy * c];
              b.x += b.vx * dt; b.y += b.vy * dt;
              if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); } else if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); }
              if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); } else if (b.y > H - r) { b.y = H - r; b.vy = -Math.abs(b.vy); }
            }
            // balls bounce off each other (equal mass)
            for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) {
              const p = order[i], q = order[j];
              const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01;
              if (d < 2 * r) {
                const nx = dx / d, ny = dy / d, push = (2 * r - d) / 2;
                p.x -= nx * push; p.y -= ny * push; q.x += nx * push; q.y += ny * push;
                const vp = p.vx * nx + p.vy * ny, vq = q.vx * nx + q.vy * ny;
                if (vp - vq > 0) { p.vx += (vq - vp) * nx; p.vy += (vq - vp) * ny; q.vx += (vp - vq) * nx; q.vy += (vp - vq) * ny; }
              }
            }
            draw();
            if (now - t0 >= dur) return res();
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });

        // 4) Answer
        order.forEach((b) => b.el.removeAttribute("disabled"));
        const t = ctx.timer(R.answer);
        let right = 0;
        const taps = [];
        let timedOut = false;

        if (!colourRound) {
          note.innerHTML = `Tap the balls that were <b style="color:${COL.blue}">blue</b> · found <b id="fwFound">0</b> / ${targets.length}`;
          ctx.setMsg(`Tap the ${targets.length} blue balls!`);
          let picks = 0;
          timedOut = await new Promise((res) => {
            const onTap = (e) => {
              const el = e.target.closest(".fw-ball");
              if (!el || el.disabled) return;
              const b = order[+el.dataset.i];
              el.disabled = true; picks++;
              const ok = b.color === "blue";
              el.classList.add(ok ? "good" : "bad");
              if (ok) { el.style.background = ballBg("blue"); right++; ctx.sound.ok(); ctx.stage.querySelector("#fwFound").textContent = right; }
              else ctx.sound.bad();
              taps.push({ wasColor: b.color, correct: ok });
              if (picks >= targets.length) { box.removeEventListener("click", onTap); res(false); }
            };
            box.addEventListener("click", onTap);
            t.done.then(() => { box.removeEventListener("click", onTap); res(true); });
          });
        } else {
          // Ask for each colour in turn.
          for (const want of targets) {
            note.innerHTML = `Which ball was <b style="color:${COL[want]}">${want.toUpperCase()}</b>?`;
            ctx.setMsg(`Tap the ${want} ball!`);
            const tapped = await new Promise((res) => {
              const onTap = (e) => {
                const el = e.target.closest(".fw-ball");
                if (!el || el.disabled) return;
                box.removeEventListener("click", onTap); res(order[+el.dataset.i]);
              };
              box.addEventListener("click", onTap);
              t.done.then(() => { box.removeEventListener("click", onTap); res(null); });
            });
            if (!ctx.alive()) throw new ctx.Aborted();
            const truth = order.find((b) => b.color === want);
            if (tapped === null) { timedOut = true; truth.el.style.background = ballBg(want); truth.el.classList.add("missed"); truth.el.disabled = true; continue; }
            const ok = tapped === truth;
            taps.push({ asked: want, wasColor: tapped.color, correct: ok });
            if (ok) { right++; ctx.sound.ok(); tapped.el.classList.add("good"); }
            else {
              ctx.sound.bad();
              tapped.el.classList.add("bad");
              setTimeout(() => tapped.el.classList.remove("bad"), 700);
              truth.el.classList.add("missed");
            }
            truth.el.style.background = ballBg(want);
            truth.el.disabled = true;
          }
        }
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        // Reveal everything
        order.forEach((b) => {
          b.el.disabled = true;
          if (b.color) { b.el.style.background = ballBg(b.color); if (!b.el.classList.contains("good")) b.el.classList.add("missed"); }
        });
        const n = targets.length;
        const pct = Math.round((right / n) * 100);
        ctx.setMsg(pct === 100 ? "Perfect! 🌟" : timedOut ? "Time's up!" : `${right} of ${n} right`);
        results.push({ label: `Round ${ri + 1}`, detail: `${LEVEL_NAME[R.level] || R.level} · ${right} / ${n}${timedOut ? " · time up" : ""}`, pct });
        raw.push({ level: R.level, targets, white: R.white, moveSeconds: R.move, taps, right, timedOut, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(1600);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${pct}%`, 1100);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });
})();
