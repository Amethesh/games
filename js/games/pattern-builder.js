/* Pattern Builder — logic: mirror images, what comes next (numbers & shapes), negative images.
   Every puzzle is generated fresh. Four choices; the wrong ones are near-misses (one rule broken, one square changed). */
(function () {
  const cfg = window.TENX_CONFIG.games.patternBuilder;
  const COL = { R: "#e5484d", B: "#1e88e5", G: "#2fa84f", Y: "#fbc02d", P: "#8e24aa", K: "#1d2742" };
  const rnd = (n) => Math.floor(Math.random() * n);
  const pickOne = (a) => a[rnd(a.length)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const SAVE = "tenx.pb.version";

  // ---------- grids: arrays of strings; '.' empty, R/B/G/Y/P colour, K dark, > < ^ v arrows ----------
  const flipH = (g) => g.map((r) => [...r].reverse().map((c) => ({ ">": "<", "<": ">" }[c] || c)).join(""));
  const flipV = (g) => g.slice().reverse().map((r) => [...r].map((c) => ({ "^": "v", v: "^" }[c] || c)).join(""));
  const rot180 = (g) => flipV(flipH(g));
  const invert = (g) => g.map((r) => [...r].map((c) => (c === "K" ? "." : c === "." ? "K" : c)).join(""));
  const setCell = (g, r, c, v) => g.map((row, i) => (i === r ? row.slice(0, c) + v + row.slice(c + 1) : row));
  const key = (g) => g.join("/");

  function randomGrid(n, kinds, fill) {
    for (let t = 0; t < 200; t++) {
      const g = Array.from({ length: n }, () => Array.from({ length: n }, () => (Math.random() < fill ? pickOne(kinds) : ".")).join(""));
      // must look different when mirrored either way and when turned, so every wrong answer is really wrong
      const ks = new Set([key(g), key(flipH(g)), key(flipV(g)), key(rot180(g))]);
      if (ks.size === 4) return g;
    }
    return null;
  }
  /** The same grid with one square changed (a near-miss). */
  function oneOff(g, kinds) {
    const n = g.length, r = rnd(n), c = rnd(g[0].length), cur = g[r][c];
    const choices = cur === "." ? kinds : [".", ...kinds.filter((k) => k !== cur)];
    return setCell(g, r, c, pickOne(choices));
  }
  function gridSvg(g, size) {
    const n = g.length, m = g[0].length, cell = size / Math.max(n, m), w = cell * m, h = cell * n;
    let s = `<svg viewBox="-2 -2 ${w + 4} ${h + 4}" width="${w + 4}" height="${h + 4}" aria-hidden="true">`;
    for (let r = 0; r < n; r++) for (let c = 0; c < m; c++) {
      const ch = g[r][c], x = c * cell, y = r * cell;
      s += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${COL[ch] || "#fff"}" stroke="#c5cde0" stroke-width="1.5"/>`;
      if (/[<>^v]/.test(ch)) {
        const rot = { ">": 0, v: 90, "<": 180, "^": 270 }[ch], k = cell * 0.32;
        s += `<path transform="translate(${x + cell / 2} ${y + cell / 2}) rotate(${rot})" d="M${-k} ${-k * 0.45} H${k * 0.15} V${-k} L${k} 0 L${k * 0.15} ${k} V${k * 0.45} H${-k} Z" fill="#1d2742"/>`;
      }
    }
    return { s, w, h };
  }
  const gridHtml = (g, size, mirror) => {
    const { s, w, h } = gridSvg(g, size);
    const line = mirror === "v" ? `<line class="pb-mirror" x1="${w + 2}" y1="-2" x2="${w + 2}" y2="${h + 2}"/>` : mirror === "h" ? `<line class="pb-mirror" x1="-2" y1="${h + 2}" x2="${w + 2}" y2="${h + 2}"/>` : "";
    return s + line + "</svg>";
  };
  /** 4 distinct options: answer + near-misses (skips any that equal another). */
  function gridOptions(answer, candidates) {
    const seen = new Set([key(answer)]), wrong = [];
    for (const c of candidates) if (c && !seen.has(key(c)) && wrong.length < 3) { seen.add(key(c)); wrong.push(c); }
    return wrong.length === 3 ? { answer, wrong } : null;
  }

  // ---------- puzzle makers ----------
  function makeMirror(level, arrows = true) {
    const n = level === "easy" ? 3 : level === "medium" ? 4 : 5;
    const kinds = ["R", "B", "G", "Y", "K"].concat(level !== "easy" && arrows ? [">", "^", ">", "v"] : []);
    for (let t = 0; t < 50; t++) {
      const g = randomGrid(n, kinds, level === "easy" ? 0.55 : 0.6);
      if (!g) continue;
      if (level !== "easy" && arrows && !/[<>^v]/.test(g.join(""))) continue;
      const axis = Math.random() < 0.5 ? "v" : "h";
      const ans = axis === "v" ? flipH(g) : flipV(g);
      const other = axis === "v" ? flipV(g) : flipH(g);
      const o = gridOptions(ans, [g, other, rot180(g), oneOff(ans, kinds), oneOff(ans, kinds)]);
      if (!o) continue;
      return {
        title: "Which is the mirror image?",
        ask: axis === "v" ? "The red dashed line on the right is the mirror." : "The red dashed line at the bottom is the mirror.",
        q: { grid: g, mirror: axis }, ...o,
        why: axis === "v"
          ? `Left and right swap sides${/[<>]/.test(g.join("")) ? ", and → / ← arrows turn round" : ""}.`
          : `Top and bottom swap places${/[\^v]/.test(g.join("")) ? ", and ↑ / ↓ arrows turn round" : ""}.`
      };
    }
  }
  function makeNegative(level) {
    const n = level === "easy" ? 3 : level === "medium" ? 4 : 5;
    for (let t = 0; t < 50; t++) {
      const g = randomGrid(n, ["K"], 0.45);
      if (!g) continue;
      const ans = invert(g);
      const o = gridOptions(ans, [g, flipH(ans), oneOff(ans, ["K"]), flipV(ans), oneOff(oneOff(ans, ["K"]), ["K"])]);
      if (!o) continue;
      return { title: "Which is the negative?", ask: "Dark squares become light, light squares become dark.", q: { grid: g }, ...o, why: "Every dark square turns light and every light square turns dark. Nothing moves." };
    }
  }
  function makeCombo() {
    for (let t = 0; t < 50; t++) {
      const g = randomGrid(4, ["K"], 0.45);
      if (!g) continue;
      const axis = Math.random() < 0.5 ? "v" : "h";
      const flip = axis === "v" ? flipH : flipV;
      const ans = flip(invert(g));
      const o = gridOptions(ans, [invert(g), flip(g), oneOff(ans, ["K"]), (axis === "v" ? flipV : flipH)(invert(g))]);
      if (!o) continue;
      return {
        title: "Mirror image of the negative?", ask: "Two steps: first make the negative, then mirror it in the red line.", q: { grid: g, mirror: axis }, ...o,
        why: "Swap dark and light, then flip it in the mirror. The wrong answers do only one of the two steps."
      };
    }
  }

  // number patterns: [sequence shown, answer, rule text, likely-mistake answer]
  function makeNumbers(level) {
    const gen = {
      easy: [
        () => { const a = 2 + rnd(15), d = 2 + rnd(8); const s = [0, 1, 2, 3].map((i) => a + i * d); return [s, a + 4 * d, `Add ${d} each time.`, a + 4 * d + d]; },
        () => { const d = 2 + rnd(6), a = 4 * d + 10 + rnd(20); const s = [0, 1, 2, 3].map((i) => a - i * d); return [s, a - 4 * d, `Take away ${d} each time.`, a - 3 * d]; }
      ],
      medium: [
        () => { const a = 1 + rnd(6), g = 2 + rnd(3), st = 1 + rnd(2); const s = [a]; let gap = g; for (let i = 0; i < 4; i++) { s.push(s[s.length - 1] + gap); gap += st; } const ans = s.pop(); return [s, ans, `The gaps grow by ${st} each time.`, s[3] + (gap - st - st)]; },
        () => { const a = 1 + rnd(4), m = pickOne([2, 3]); const s = [a, a * m, a * m * m, a * m ** 3]; return [s, a * m ** 4, `Multiply by ${m} each time.`, a * m ** 3 + (a * m ** 3 - a * m * m)]; },
        () => { const k = 1 + rnd(4); const s = [k, k + 1, k + 2, k + 3].map((x) => x * x); return [s, (k + 4) ** 2, "Square numbers: each number times itself.", s[3] + (s[3] - s[2])]; }
      ],
      hard: [
        () => { const a = 1 + rnd(5), add = 1 + rnd(3); const s = [a]; for (let i = 0; i < 4; i++) s.push(i % 2 === 0 ? s[s.length - 1] * 2 : s[s.length - 1] + add); const ans = s.pop(); return [s, ans, `Two rules take turns: ×2, then +${add}.`, s[3] * 2]; },
        () => { const a = 1 + rnd(4), b = a + 1 + rnd(3); const s = [a, b]; while (s.length < 5) s.push(s[s.length - 1] + s[s.length - 2]); const ans = s.pop(); return [s, ans, "Add the two numbers before.", s[3] + (s[3] - s[2])]; },
        () => { const k = 1 + rnd(3); const s = [k, k + 1, k + 2, k + 3].map((x) => x * x + 1); return [s, (k + 4) ** 2 + 1, "Square numbers plus 1.", (k + 4) ** 2]; }
      ]
    }[level];
    for (let t = 0; t < 30; t++) {
      const [seq, ans, rule, mistake] = pickOne(gen)();
      if (ans <= 0 || seq.some((x) => x <= 0)) continue;
      const cands = [mistake, ans + 1, ans - 1, ans + 2, ans - 2, ans + 10].filter((x) => x > 0 && x !== ans);
      const wrong = [...new Set(cands)].slice(0, 3);
      if (wrong.length < 3) continue;
      return { title: "What comes next?", ask: "Find the rule.", q: { seq }, answer: ans, wrong, why: `${rule} So the next number is ${ans}.` };
    }
  }

  // shape patterns: tiles {shape, rot, dots, color}
  const SHAPES = { arrow: "M-16 -6 H4 V-15 L18 0 L4 15 V6 H-16 Z", tri: "M0 -17 L16 12 L-16 12 Z", flag: "M-12 -16 V16 M-12 -16 L14 -8 L-12 0", key: "M-15 -6 H8 L15 0 L8 6 H-15 Z" };
  const COLS = ["#1e88e5", "#e5484d", "#2fa84f", "#fbc02d", "#8e24aa"];
  const tileKey = (t) => [t.shape, ((t.rot % 360) + 360) % 360, t.dots, t.color].join("|");
  function tileSvg(t, size = 54) {
    const pos = [[34, 34], [34, 10], [10, 34], [10, 10], [22, 34], [34, 22], [22, 10], [10, 22], [22, 22]];
    let s = `<svg viewBox="0 0 88 44" width="${size * 2}" height="${size}" aria-hidden="true"><g transform="translate(22 22) rotate(${t.rot})">`;
    s += t.shape === "flag" ? `<path d="${SHAPES.flag}" fill="${t.color}" stroke="${t.color}" stroke-width="3" stroke-linejoin="round"/>` : `<path d="${SHAPES[t.shape]}" fill="${t.color}"/>`;
    s += `</g><g transform="translate(44 0)">`;
    for (let i = 0; i < t.dots; i++) s += `<circle cx="${pos[i][0]}" cy="${pos[i][1]}" r="4.2" fill="#8e24aa"/>`;
    return s + "</g></svg>";
  }
  function makeShapes(level) {
    for (let t = 0; t < 50; t++) {
      const shape = pickOne(["arrow", "tri", "flag", "key"]);
      const rules = level === "easy" ? [pickOne(["turn", "dots", "colour"])] : level === "medium" ? pickOne([["turn", "dots"], ["turn", "colour"], ["dots", "colour"]]) : pickOne([["turn2", "dots2"], ["turn45", "colour3"], ["turn", "dots", "colour"]]);
      const turn = rules.includes("turn2") ? 180 : rules.includes("turn45") ? 45 : rules.includes("turn") ? 90 : 0;
      const dstep = rules.includes("dots2") ? 2 : rules.includes("dots") ? 1 : 0;
      const ccyc = rules.includes("colour3") ? 3 : rules.includes("colour") ? 2 : 0;
      if (turn === 180 && (shape === "tri")) continue;
      const startDots = dstep ? 1 : 2 + rnd(2), c0 = rnd(COLS.length), r0 = pickOne([0, 90, 180, 270]);
      const at = (i) => ({ shape, rot: r0 + turn * i, dots: Math.min(9, startDots + dstep * i), color: ccyc ? COLS[(c0 + (i % ccyc)) % COLS.length] : COLS[c0] });
      const seq = [0, 1, 2, 3].map(at), ans = at(4);
      if (ans.dots > 9) continue;
      // near-misses: break one rule at a time, or repeat the last tile
      const cands = [];
      if (turn) cands.push({ ...ans, rot: ans.rot - turn }, { ...ans, rot: ans.rot + turn });
      else cands.push({ ...ans, rot: ans.rot + 90 });
      if (dstep) cands.push({ ...ans, dots: ans.dots - dstep }, { ...ans, dots: Math.min(9, ans.dots + 1) });
      else cands.push({ ...ans, dots: ans.dots + 1 });
      if (ccyc) cands.push({ ...ans, color: seq[3].color });
      else cands.push({ ...ans, color: COLS[(c0 + 1) % COLS.length] });
      cands.push(seq[3]);
      const seen = new Set([tileKey(ans)]), wrong = [];
      for (const c of rnd(2) ? cands : cands.reverse()) if (!seen.has(tileKey(c)) && wrong.length < 3) { seen.add(tileKey(c)); wrong.push(c); }
      if (wrong.length < 3) continue;
      const words = [];
      if (turn) words.push(`the shape turns ${turn === 45 ? "an eighth" : turn === 90 ? "a quarter" : "a half"} turn each step`);
      if (dstep) words.push(`${dstep === 1 ? "one more dot" : "two more dots"} each time`);
      if (ccyc) words.push(`the colours repeat every ${ccyc}`);
      return { title: "What comes next?", ask: rules.length > 1 ? "Look for more than one rule!" : "Find the rule.", q: { tiles: seq }, answer: ans, wrong, why: words.join(", and ").replace(/^./, (c) => c.toUpperCase()) + "." };
    }
  }

  function makePuzzle(R) {
    if (R.type === "mirror") return { kind: "grid", ...makeMirror(R.level, R.arrows !== false) };
    if (R.type === "negative") return { kind: "grid", ...makeNegative(R.level) };
    if (R.type === "combo") return { kind: "grid", ...makeCombo() };
    if (R.type === "numbers") return { kind: "num", ...makeNumbers(R.level) };
    return { kind: "tile", ...makeShapes(R.level) };
  }

  // ---------- version choice (Junior / Standard) ----------
  function setup(box, params) {
    const fromUrl = ["junior", "standard"].includes(params.get("version")) ? params.get("version") : null;
    let v = fromUrl || TenX.Store.get(SAVE, "standard");
    const draw = () => {
      box.innerHTML = `<div class="qm-setup"><div class="qm-set"><div class="qm-set-t">Version</div>${fromUrl
        ? `<div class="qm-locked">🔒 ${v === "junior" ? "Junior" : "Standard"} <small>set by your teacher</small></div>`
        : `<div class="qm-seg" data-key="v"><button type="button" data-v="junior" class="${v === "junior" ? "on" : ""}">Junior <small>about 4½–9 years</small></button><button type="button" data-v="standard" class="${v === "standard" ? "on" : ""}">Standard <small>9+ years</small></button></div>`}
        <div class="qm-note">${v === "junior" ? "Easy and medium puzzles, no arrows, more time." : "Easy to hard puzzles, including arrows and a two-step puzzle at the end."}</div></div></div>`;
      box.querySelectorAll(".qm-seg button").forEach((b) => b.addEventListener("click", () => { v = b.dataset.v; TenX.Sound.tap(); draw(); }));
    };
    draw();
    return { get() { if (!fromUrl) TenX.Store.set(SAVE, v); return { version: v }; } };
  }

  TenX.game({
    id: "patternBuilder",
    title: "Pattern Builder",
    rounds: "10 puzzles: mirror images, what comes next, and negative images.",
    howTo: [
      "<b>Mirror image:</b> imagine the grid folded over the red line. Arrows turn round too!",
      "<b>What comes next:</b> find the rule in the numbers or shapes. Sometimes there are two rules at once.",
      "<b>Negative:</b> dark squares become light, light squares become dark.",
      "Tap the right answer from 4 choices (keys <b>1</b>–<b>4</b> on a keyboard). Each puzzle is new every time!"
    ],
    preview: `<div style="display:flex;gap:14px;justify-content:center;align-items:center">${gridHtml(["RB.", "G..", "YY."], 70, "v")}<span style="font-size:1.6rem">→</span>${gridHtml(flipH(["RB.", "G..", "YY."]), 70)}</div>`,
    setup,
    async play(ctx) {
      const version = (ctx.settings && ctx.settings.version) || "standard";
      const rounds = ctx.practice ? cfg.practice : version === "junior" ? cfg.junior : cfg.rounds;
      const results = [], raw = [];
      const typeName = { mirror: "Mirror", numbers: "Numbers", shapes: "Shapes", negative: "Negative", combo: "Mirror of negative" };
      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const P = makePuzzle(R);
        const opts = ctx.shuffle([{ v: P.answer, ok: true }, ...P.wrong.map((w) => ({ v: w, ok: false }))]);
        const narrow = ctx.stage.clientWidth < 560;
        const qSize = narrow ? 120 : 150, oSize = narrow ? 86 : 104;
        const render = (v, size, mirror) => (P.kind === "grid" ? gridHtml(v, size, mirror) : P.kind === "num" ? `<span class="pb-num">${v}</span>` : tileSvg(v, narrow ? 32 : 42));
        const question = P.kind === "grid" ? gridHtml(P.q.grid, qSize, P.q.mirror)
          : P.kind === "num" ? `<div class="pb-seq">${P.q.seq.map((x) => `<span class="pb-box">${x}</span>`).join("")}<span class="pb-box pb-qm">?</span></div>`
          : `<div class="pb-seq">${P.q.tiles.map((t) => `<span class="pb-box pb-tile">${tileSvg(t, narrow ? 24 : 40)}</span>`).join("")}<span class="pb-box pb-tile pb-qm">?</span></div>`;
        ctx.stage.innerHTML = `<div class="pb-wrap">
          <div class="pb-head"><span class="oo-level ${R.level}">${R.level}</span><b>${esc(P.title)}</b></div>
          <div class="pb-ask">${esc(P.ask)}</div>
          <div class="pb-q">${question}</div>
          <div class="pb-opts" id="pbOpts">${opts.map((o, k) => `<button class="pb-opt pop" data-k="${k}"><kbd>${k + 1}</kbd>${render(o.v, oSize)}</button>`).join("")}</div>
          <div class="pb-why" id="pbWhy"></div></div>`;
        const optsEl = ctx.stage.querySelector("#pbOpts");
        ctx.setMsg("");
        const t = ctx.timer(R.seconds);
        const choice = await new Promise((res) => {
          const done = (k) => { optsEl.removeEventListener("click", onTap); document.removeEventListener("keydown", onKey); res(k); };
          const onTap = (e) => { const b = e.target.closest(".pb-opt"); if (b) done(+b.dataset.k); };
          const onKey = (e) => { const k = "1234".indexOf(e.key); if (k >= 0 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); done(k); } };
          optsEl.addEventListener("click", onTap);
          document.addEventListener("keydown", onKey);
          t.done.then(() => done(null));
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        const ok = choice !== null && opts[choice].ok;
        [...optsEl.children].forEach((b, k) => { b.disabled = true; b.classList.add(opts[k].ok ? "good" : k === choice ? "bad" : "dim"); });
        ctx.stage.querySelector("#pbWhy").innerHTML = `${ok ? "✅" : choice === null ? "⏰" : "❌"} ${esc(P.why)}`;
        if (ok) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(ok ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        results.push({ label: `Round ${ri + 1}`, detail: `${typeName[R.type]} · ${R.level} · ${ok ? "correct" : choice === null ? "time up" : "wrong"}`, pct: ok ? 100 : 0 });
        raw.push({ type: R.type, level: R.level, correct: ok, timeUsed: Math.round(t.elapsed() * 10) / 10, answer: P.answer, chosen: choice === null ? null : opts[choice].v });
        await ctx.sleep(ok ? 1600 : 2600);
      }
      const right = results.filter((r) => r.pct === 100).length;
      return {
        scorePct: (right / results.length) * 100, rounds: results, raw,
        settings: { version },
        summary: [["Version", version === "junior" ? "Junior" : "Standard"], ["Correct", `${right} / ${results.length}`]]
      };
    }
  });

  // for tests
  window.__patternBuilder = { makeMirror, makeNegative, makeCombo, makeNumbers, makeShapes, flipH, flipV, invert, key };
})();
