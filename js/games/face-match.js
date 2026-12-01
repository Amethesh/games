/* Face Match — visual discrimination. Remember a face, then find it among look-alikes. */
(function () {
  const BODY = { yellow: ["#ffd54f", "#e0a800"], sky: ["#81d4fa", "#3b9fd1"], pink: ["#f8a5c2", "#d26a92"], green: ["#aed581", "#6f9d3d"], orange: ["#ffb74d", "#d9822b"], purple: ["#ce93d8", "#9b5aa8"] };
  const OPTS = {
    body: Object.keys(BODY),
    eye: ["round", "oval", "sleepy", "heart", "star"],
    pupil: ["center", "left", "right", "up", "down"],
    size: ["small", "big"],
    brow: ["none", "flat", "angry", "worried", "arched"],
    beak: ["pointy", "open", "round", "wide"],
    cheeks: [true, false],
    tuft: [1, 2, 3],
    lashes: [false, true]
  };
  // Which features may change at each level (easy = big, obvious changes; hard = small details).
  // The body colour never changes: every face in a round is the same colour as the one shown.
  const LEVEL = {
    easy: { feats: ["eye", "beak", "brow", "tuft"], changes: 2 },
    medium: { feats: ["brow", "beak", "eye", "tuft", "cheeks"], changes: 1 },
    hard: { feats: ["pupil", "size", "lashes", "tuft"], changes: 1 }
  };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];

  function randomFace() {
    return {
      body: rnd(OPTS.body), eye: rnd(["round", "round", "oval", "oval", "sleepy", "heart", "star"]), pupil: rnd(OPTS.pupil),
      size: rnd(OPTS.size), brow: rnd(OPTS.brow), beak: rnd(OPTS.beak), cheeks: rnd(OPTS.cheeks), tuft: rnd(OPTS.tuft), lashes: rnd(OPTS.lashes)
    };
  }
  const key = (f) => Object.keys(OPTS).map((k) => f[k]).join("|");

  function variant(base, level, avoid) {
    for (let t = 0; t < 100; t++) {
      const f = { ...base };
      const feats = ctxShuffle(LEVEL[level].feats).slice(0, LEVEL[level].changes);
      feats.forEach((k) => { f[k] = rnd(OPTS[k].filter((v) => v !== base[k])); });
      if (!avoid.has(key(f))) return f;
    }
    return null;
  }
  let ctxShuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);

  // ---------- drawing ----------
  function heart(cx, cy, s, fill) {
    return `<path transform="translate(${cx} ${cy}) scale(${s})" d="M0 5C-5 1-7-2-7-4.5a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1C7-2 5 1 0 5z" fill="${fill}"/>`;
  }
  function star(cx, cy, s, fill) {
    return `<path transform="translate(${cx} ${cy}) scale(${s})" d="M0-7l2 4.6 5 .6-3.7 3.4 1 5L0 4.2-4.3 6.6l1-5L-7-1.8l5-.6z" fill="${fill}" stroke="#8d6e00" stroke-width=".6"/>`;
  }
  function eye(cx, f, side) {
    const cy = 56, dark = "#263238";
    const ry = f.eye === "oval" ? 16 : 14, rx = f.eye === "oval" ? 11 : 14;
    const off = { center: [0, 0], left: [-4, 0], right: [4, 0], up: [0, -5], down: [0, 5] }[f.pupil];
    const pr = f.size === "big" ? 7.5 : 4.5;
    const px = cx + off[0], py = cy + off[1];
    let s = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="${dark}" stroke-width="2.4"/>`;
    if (f.eye === "heart") s += heart(px, py - 1, f.size === "big" ? 1.35 : 0.95, "#e53935");
    else if (f.eye === "star") s += star(px, py, f.size === "big" ? 1.25 : 0.85, "#ffc107");
    else s += `<circle cx="${px}" cy="${py}" r="${pr}" fill="${dark}"/><circle cx="${px + pr * 0.35}" cy="${py - pr * 0.4}" r="${pr * 0.35}" fill="#fff"/>`;
    if (f.eye === "sleepy") {
      s += `<path d="M${cx - rx - 1} ${cy} A${rx + 1} ${ry + 1} 0 0 1 ${cx + rx + 1} ${cy} Z" fill="${BODY[f.body][0]}" stroke="${dark}" stroke-width="2.4"/>`;
    }
    if (f.lashes) {
      const sx = side < 0 ? -1 : 1, ex = cx + sx * (rx - 2);
      s += `<path d="M${ex} ${cy - ry + 3} l${sx * 6} -6 M${ex - sx * 5} ${cy - ry} l${sx * 4} -7 M${ex - sx * 11} ${cy - ry - 1} l${sx * 1} -7" stroke="${dark}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    const by = cy - ry - 7;
    const d = side < 0 ? 1 : -1; // inner direction
    const brow = {
      none: "",
      flat: `M${cx - 11} ${by} L${cx + 11} ${by}`,
      angry: `M${cx - 11 * d} ${by - 5} L${cx + 11 * d} ${by + 3}`,
      worried: `M${cx - 11 * d} ${by + 3} L${cx + 11 * d} ${by - 5}`,
      arched: `M${cx - 12} ${by + 2} Q${cx} ${by - 9} ${cx + 12} ${by + 2}`
    }[f.brow];
    if (brow) s += `<path d="${brow}" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    return s;
  }
  function faceSvg(f) {
    const [c, cd] = BODY[f.body];
    const tufts = [[0], [-8, 8], [-12, 0, 12]][f.tuft - 1]
      .map((a) => `<path transform="rotate(${a * 2} 60 22)" d="M60 22 C54 12 56 4 62 2 C62 10 66 14 60 22Z" fill="${c}" stroke="${cd}" stroke-width="2"/>`).join("");
    const beak = {
      pointy: `<path d="M47 70 L73 70 L60 93 Z" fill="#ff9800" stroke="#e65100" stroke-width="2" stroke-linejoin="round"/>`,
      open: `<path d="M47 69 L73 69 L60 81 Z" fill="#ff9800" stroke="#e65100" stroke-width="2" stroke-linejoin="round"/><path d="M50 85 L70 85 L60 96 Z" fill="#ff9800" stroke="#e65100" stroke-width="2" stroke-linejoin="round"/><path d="M52 82 L68 82" stroke="#b71c1c" stroke-width="3" stroke-linecap="round"/>`,
      round: `<ellipse cx="60" cy="78" rx="10" ry="8" fill="#ff9800" stroke="#e65100" stroke-width="2"/>`,
      wide: `<path d="M40 72 Q60 64 80 72 Q60 90 40 72 Z" fill="#ff9800" stroke="#e65100" stroke-width="2"/>`
    }[f.beak];
    const cheeks = f.cheeks ? `<circle cx="31" cy="80" r="7" fill="#ff6f91" opacity=".55"/><circle cx="89" cy="80" r="7" fill="#ff6f91" opacity=".55"/>` : "";
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${tufts}
      <circle cx="60" cy="66" r="46" fill="${c}" stroke="${cd}" stroke-width="3"/>
      <ellipse cx="60" cy="84" rx="30" ry="22" fill="#fff" opacity=".35"/>
      ${cheeks}${eye(42, f, -1)}${eye(78, f, 1)}${beak}</svg>`;
  }

  TenX.game({
    id: "faceMatch",
    title: "Face Match",
    rounds: "5 rounds: 2 easy, 2 medium, 1 hard.",
    howTo: [
      "A funny bird face appears. <b>Look carefully</b> at its eyes, eyebrows, beak and feathers.",
      "The face disappears.",
      "Three faces appear that look almost the same. Tap the one you saw.",
      "In the hard round, only a tiny detail is different!"
    ],
    preview: (() => { const b = randomFace(), seen = new Set([key(b)]); const fs = [b]; for (let i = 0; i < 2; i++) { const v = variant(b, "easy", seen); if (v) { seen.add(key(v)); fs.push(v); } } return `<div style="display:flex;gap:10px;justify-content:center">${fs.map((f) => `<div style="width:84px">${faceSvg(f)}</div>`).join("")}</div>`; })(),
    async play(ctx) {
      ctxShuffle = ctx.shuffle;
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const target = randomFace();
        const seen = new Set([key(target)]);
        const faces = [target];
        while (faces.length < cfg.choices) {
          const v = variant(target, R.level, seen);
          if (!v) break;
          seen.add(key(v)); faces.push(v);
        }
        const order = ctx.shuffle(faces.map((f, i) => i)); // index 0 = the target

        // 1) Show
        ctx.stage.innerHTML = `<div class="fm-wrap"><div class="oo-level ${R.level}">${R.level}</div><div class="fm-note" id="fmNote">Remember this face!</div><div class="fm-target pop" id="fmTarget">${faceSvg(target)}</div><div class="fm-opts" id="fmOpts"></div></div>`;
        const note = ctx.stage.querySelector("#fmNote"), tgt = ctx.stage.querySelector("#fmTarget"), opts = ctx.stage.querySelector("#fmOpts");
        ctx.setMsg("Look carefully!");
        await ctx.timer(R.show).done;
        ctx.clearTimer();

        // 2) Hide
        tgt.innerHTML = ""; tgt.classList.add("gone");
        note.textContent = "Think… 🤔";
        await ctx.pause(cfg.pauseSeconds ?? 3);
        tgt.style.display = "none";
        note.textContent = "Which face was it?";

        // 3) Choose
        opts.innerHTML = order.map((fi, i) => `<button class="fm-opt pop" data-i="${i}" aria-label="Face ${"ABC"[i]}">${faceSvg(faces[fi])}<span class="fm-letter">${"ABCDE"[i]}</span></button>`).join("");
        ctx.setMsg("Tap the same face!");
        const t = ctx.timer(R.answer);
        const choice = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".fm-opt");
            if (!b) return;
            opts.removeEventListener("click", onTap); res(+b.dataset.i);
          };
          opts.addEventListener("click", onTap);
          t.done.then(() => { opts.removeEventListener("click", onTap); res(null); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        const correct = choice !== null && order[choice] === 0;
        [...opts.children].forEach((b, i) => {
          b.disabled = true;
          if (order[i] === 0) b.classList.add("good");
          else if (i === choice) b.classList.add("bad");
        });
        if (correct) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(correct ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        const pct = correct ? 100 : 0;
        results.push({ label: `Round ${ri + 1}`, detail: `${R.level} · ${correct ? "correct" : choice === null ? "time up" : "wrong"}`, pct });
        raw.push({ level: R.level, target, options: order.map((fi) => faces[fi]), chosen: choice, correct, timeUsed: Math.round(t.elapsed() * 10) / 10 });
        await ctx.sleep(1800);
      }

      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw };
    }
  });
})();
