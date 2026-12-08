/* Number Logic — logic: find the rule in a number pattern and pick what comes next (or the missing number).
   10 rounds from easy to super hard; every puzzle is generated fresh. Four choices; the wrong ones are near-misses. */
(function () {
  const cfg = window.TENX_CONFIG.games.numberLogic;
  const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard" };
  const rnd = (n) => Math.floor(Math.random() * n);
  const pickOne = (a) => a[rnd(a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
  const TWO = "Two patterns are mixed together!", TURNS = "Two rules take turns!";

  // Each maker returns { seq, ans, rule, miss, ask? }. seq holds the numbers shown; a null marks the missing number.
  // With no null, the answer is the next number. miss = the answers a child gets by a likely mistake.
  function missingIn(s, pos) { const ans = s[pos]; const seq = s.slice(); seq[pos] = null; return { seq, ans }; }
  const run = (a, n, f) => { const s = [a]; while (s.length < n) s.push(f(s[s.length - 1], s.length)); return s; };

  const GEN = {
    easy: {
      add() { const a = 1 + rnd(20), d = 1 + rnd(5); const s = run(a, 5, (x) => x + d); return { seq: s.slice(0, 4), ans: s[4], rule: `Add ${d} each time.`, miss: [s[4] + d, s[3] + 1] }; },
      take() { const d = 1 + rnd(5), a = 4 * d + 5 + rnd(20); const s = run(a, 5, (x) => x - d); return { seq: s.slice(0, 4), ans: s[4], rule: `Take away ${d} each time.`, miss: [s[4] - d, s[3] - 1] }; },
      skip() { const m = pickOne([2, 5, 10]), k = 1 + rnd(6); const s = [0, 1, 2, 3, 4].map((i) => (k + i) * m); return { seq: s.slice(0, 4), ans: s[4], rule: `Count in ${m}s.`, miss: [s[4] + m, s[3] + 1] }; }
    },
    medium: {
      gap() { const d = 3 + rnd(8), a = 1 + rnd(15); const s = run(a, 5, (x) => x + d); const pos = 1 + rnd(3); return { ...missingIn(s, pos), rule: `Add ${d} each time.`, miss: [s[pos] + 1, s[pos] - 1], ask: "Which number is missing?" }; },
      grow() { const a = 1 + rnd(6), g = 1 + rnd(3); const s = run(a, 5, (x, i) => x + g + i - 1); return { seq: s.slice(0, 4), ans: s[4], rule: `The gaps grow by 1: +${g}, +${g + 1}, +${g + 2}, +${g + 3}.`, miss: [s[3] + g + 2] }; },
      double() { const a = 1 + rnd(5); const s = run(a, 5, (x) => x * 2); return { seq: s.slice(0, 4), ans: s[4], rule: "Double the number each time (× 2).", miss: [s[3] + (s[3] - s[2])] }; },
      halve() { const a = 1 + rnd(6); const s = [16, 8, 4, 2, 1].map((m) => m * a); return { seq: s.slice(0, 4), ans: s[4], rule: "Halve the number each time (÷ 2).", miss: [s[3] - (s[2] - s[3]) || s[3] - 1, s[3] - 1] }; },
      squares() { const k = 1 + rnd(4); const s = [0, 1, 2, 3, 4].map((i) => (k + i) ** 2); return { seq: s.slice(0, 4), ans: s[4], rule: `Square numbers: ${k} × ${k}, ${k + 1} × ${k + 1}, … so ${k + 4} × ${k + 4}.`, miss: [s[3] + (s[3] - s[2])] }; }
    },
    hard: {
      turns() { const a = 1 + rnd(5), add = 1 + rnd(3); const s = run(a, 5, (x, i) => (i % 2 ? x * 2 : x + add)); return { seq: s.slice(0, 4), ans: s[4], rule: `Two rules take turns: × 2, then + ${add}.`, miss: [s[3] * 2], ask: TURNS }; },
      fib() { const a = 1 + rnd(4), b = a + 1 + rnd(3); const s = [a, b]; while (s.length < 6) s.push(s[s.length - 1] + s[s.length - 2]); return { seq: s.slice(0, 5), ans: s[5], rule: "Add the two numbers before.", miss: [s[4] + (s[4] - s[3])] }; },
      mixed() {
        const a = 1 + rnd(5), p = 2 + rnd(3), b = 20 + rnd(10), q = 1 + rnd(3);
        const A = (i) => a + i * p, B = (i) => b - i * q;
        return { seq: [A(0), B(0), A(1), B(1), A(2), B(2)], ans: A(3), rule: `Every other number goes up by ${p} (${A(0)}, ${A(1)}, ${A(2)}, …); the others go down by ${q}.`, miss: [B(3), A(2) + q], ask: TWO };
      },
      twoPlus() { const a = 1 + rnd(4), k = pickOne([1, -1]); const s = run(a + (k < 0 ? 1 : 0), 5, (x) => x * 2 + k); return { seq: s.slice(0, 4), ans: s[4], rule: `Double, then ${k > 0 ? "add 1" : "take away 1"}.`, miss: [s[3] * 2, s[3] * 2 - k] }; },
      triple() { const a = 1 + rnd(3); const s = run(a, 5, (x) => x * 3); return { seq: s.slice(0, 4), ans: s[4], rule: "Multiply by 3 each time.", miss: [s[3] * 2, s[3] + (s[3] - s[2])] }; },
      sqPlus() { const k = 1 + rnd(3), c = pickOne([1, 2, -1]); const s = [0, 1, 2, 3, 4].map((i) => (k + i) ** 2 + c); return { seq: s.slice(0, 4), ans: s[4], rule: `Square numbers ${c > 0 ? "plus" : "minus"} ${Math.abs(c)}.`, miss: [(k + 4) ** 2, s[3] + (s[3] - s[2])] }; },
      growGap() { const a = 2 + rnd(8), g = 2 + rnd(3); const s = run(a, 6, (x, i) => x + g + 2 * (i - 1)); const pos = 2 + rnd(2); return { ...missingIn(s, pos), rule: `The gaps grow by 2: +${g}, +${g + 2}, +${g + 4}, …`, miss: [s[pos - 1] + (s[pos - 1] - s[pos - 2]), s[pos] + 2], ask: "Which number is missing?" }; }
    },
    super: {
      gapDouble() { const a = 1 + rnd(9), g = 1 + rnd(2); const s = run(a, 6, (x, i) => x + g * 2 ** (i - 1)); return { seq: s.slice(0, 5), ans: s[5], rule: `The gaps double: +${g}, +${2 * g}, +${4 * g}, +${8 * g}, +${16 * g}.`, miss: [s[4] + 8 * g, s[4] + 9 * g] }; },
      cubes() { const k = 1 + rnd(2); const s = [0, 1, 2, 3, 4].map((i) => (k + i) ** 3); return { seq: s.slice(0, 4), ans: s[4], rule: `Cube numbers: ${k + 4} × ${k + 4} × ${k + 4} = ${s[4]}.`, miss: [s[3] + (s[3] - s[2]), (k + 4) ** 2] }; },
      primes() { const i = rnd(4); const s = PRIMES.slice(i, i + 7); const fake = [s[5] + 2, s[5] + 4].filter((x) => !PRIMES.includes(x)); return { seq: s.slice(0, 6), ans: s[6], rule: "Prime numbers: each can only be divided by 1 and itself.", miss: fake }; },
      oblong() { const k = 1 + rnd(3); const s = [0, 1, 2, 3, 4, 5].map((i) => (k + i) * (k + i + 1)); return { seq: s.slice(0, 5), ans: s[5], rule: `Multiply two numbers next to each other: ${k + 5} × ${k + 6} = ${s[5]}. The gaps grow by 2.`, miss: [s[4] + (s[4] - s[3])] }; },
      upDown() { const a = 6 + rnd(5), b = 2 + rnd(a - 4), t0 = 3 + rnd(10); const s = run(t0, 7, (x, i) => (i % 2 ? x + a : x - b)); return { seq: s.slice(0, 6), ans: s[6], rule: `Two rules take turns: + ${a}, then − ${b}.`, miss: [s[5] + a, s[5] - a], ask: TURNS }; },
      factor() { const a = 1 + rnd(2); const s = run(a, 5, (x, i) => x * (i + 1)); return { seq: s.slice(0, 4), ans: s[4], rule: "Multiply by 2, then 3, then 4, then 5.", miss: [s[3] * 4, s[3] * 2] }; },
      triMinus() { const a = 2 + rnd(3); const s = run(a, 5, (x) => x * 3 - 1); return { seq: s.slice(0, 4), ans: s[4], rule: "Multiply by 3, then take away 1.", miss: [s[3] * 3, s[3] * 3 + 1] }; },
      holeTwoPlus() { const a = 1 + rnd(4); const s = run(a, 5, (x) => x * 2 + 1); const pos = 2; return { ...missingIn(s, pos), rule: "Double, then add 1.", miss: [s[1] * 2, s[1] * 2 + 2], ask: "Which number is missing?" }; },
      mixedDouble() {
        const a = 1 + rnd(3), b = 3 + rnd(8), q = 2 + rnd(4);
        const A = (i) => a * 2 ** i, B = (i) => b + i * q;
        return { seq: [A(0), B(0), A(1), B(1), A(2), B(2)], ans: A(3), rule: `Every other number doubles (${A(0)}, ${A(1)}, ${A(2)}, …); the others go up by ${q}.`, miss: [B(3), A(2) + (A(2) - A(1))], ask: TWO };
      }
    }
  };

  // 3 wrong choices: the likely mistake first, then near numbers. The right answer is equally likely to be the
  // smallest, 2nd, 3rd or largest choice, so it can't be guessed from its place.
  function pickWrong(ans, miss) {
    const ok = (x) => Number.isInteger(x) && x > 0 && x !== ans;
    const pool = [...new Set([...miss, ...shuffle([1, 2, 3, 5, 10]).flatMap((d) => shuffle([ans + d, ans - d]))])].filter(ok);
    if (pool.length < 3) return null;
    // below = how many wrong choices are smaller than the answer. Always keep a likely mistake: one that fits, or else
    // the first one (then the spread moves one step).
    let below = pickOne([0, 0, 0, 1, 2, 2, 3, 3]); // weighted: mistakes are more often too big, which pulls the spread up
    const fits = (x) => (x < ans ? below > 0 : below < 3);
    const keep = miss.filter(ok).find(fits) ?? pool[0];
    if (!fits(keep)) below = keep < ans ? 1 : 2;
    const out = [keep];
    for (const x of pool) {
      if (x === keep) continue;
      if (out.length === 3) break;
      const nb = out.filter((y) => y < ans).length, na = out.length - nb;
      if (x < ans ? nb < below : na < 3 - below) out.push(x);
    }
    for (const x of pool) if (out.length < 3 && !out.includes(x)) out.push(x);
    return out;
  }

  // one puzzle with 4 choices. avoid = puzzle types used already this game.
  function makePuzzle(level, avoid = new Set()) {
    const names = Object.keys(GEN[level]);
    for (let t = 0; t < 60; t++) {
      const free = names.filter((n) => !avoid.has(n));
      const name = pickOne(free.length ? free : names);
      const p = GEN[level][name]();
      if (!p.seq.includes(null)) p.seq.push(null);
      if (p.ans <= 0 || p.seq.some((x) => x !== null && x <= 0)) continue;
      const wrong = pickWrong(p.ans, p.miss);
      if (!wrong) continue;
      const hole = p.seq.indexOf(null) < p.seq.length - 1;
      return {
        type: name, seq: p.seq, answer: p.ans, wrong,
        title: hole ? "Which number is missing?" : "What comes next?",
        ask: p.ask && p.ask !== "Which number is missing?" ? p.ask : hole ? "Find the rule, then fill the gap." : "Find the rule.",
        why: `${p.rule} So the ${hole ? "missing" : "next"} number is ${p.ans}.`
      };
    }
  }

  TenX.game({
    id: "numberLogic",
    title: "Number Logic",
    rounds: "10 number puzzles: easy, medium, hard and super hard.",
    howTo: [
      "Look at the numbers and find the <b>rule</b>: adding, taking away, doubling, squares…",
      "Tap the number that comes next, or the <b>missing</b> number where you see <b>?</b>",
      "Harder rounds can have two rules taking turns, or two patterns mixed together.",
      "Tap one of 4 answers (keys <b>1</b>–<b>4</b> on a keyboard). Each puzzle is new every time!"
    ],
    preview: `<div class="pb-seq" style="justify-content:center">${[3, 6, 9, 12].map((x) => `<span class="pb-box">${x}</span>`).join("")}<span class="pb-box pb-qm">?</span></div>`,
    async play(ctx) {
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [], used = new Set();
      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const P = makePuzzle(R.level, used);
        used.add(P.type);
        const opts = ctx.shuffle([{ v: P.answer, ok: true }, ...P.wrong.map((w) => ({ v: w, ok: false }))]);
        const seqHtml = P.seq.map((x) => (x === null ? `<span class="pb-box pb-qm" id="nlHole">?</span>` : `<span class="pb-box">${x}</span>`)).join("");
        ctx.stage.innerHTML = `<div class="pb-wrap" id="nlBoard">
          <div class="pb-head"><span class="oo-level ${R.level}">${LEVEL[R.level]}</span><b>${esc(P.title)}</b></div>
          <div class="pb-ask">${esc(P.ask)}</div>
          <div class="pb-q"><div class="pb-seq">${seqHtml}</div></div>
          <div class="pb-opts" id="nlOpts">${opts.map((o, k) => `<button class="pb-opt pop" data-k="${k}"><kbd>${k + 1}</kbd><span class="pb-num">${o.v}</span></button>`).join("")}</div>
          <div class="pb-why" id="nlWhy"></div></div>`;
        window.__last = { answer: P.answer, opts: opts.map((o) => o.v), type: P.type };
        const optsEl = ctx.stage.querySelector("#nlOpts");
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
        const hole = ctx.stage.querySelector("#nlHole");
        hole.textContent = P.answer; hole.classList.add(ok ? "nl-good" : "nl-show");
        ctx.stage.querySelector("#nlWhy").innerHTML = `${ok ? "✅" : choice === null ? "⏰" : "❌"} ${esc(P.why)}`;
        if (ok) ctx.sound.ok(); else ctx.sound.bad();
        ctx.setMsg(ok ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        results.push({ label: `Round ${ri + 1}`, detail: `${LEVEL[R.level]} · ${P.seq.map((x) => (x === null ? "?" : x)).join(", ")} → ${P.answer} · ${ok ? "correct" : choice === null ? "time up" : `chose ${opts[choice].v}`}`, pct: ok ? 100 : 0 });
        raw.push({ level: R.level, type: P.type, correct: ok, timeUsed: Math.round(t.elapsed() * 10) / 10, answer: P.answer, chosen: choice === null ? null : opts[choice].v });
        await ctx.sleep(ok ? 1800 : 3000);
      }
      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw, summary: [["Correct", `${right} / ${results.length}`]] };
    }
  });

  // for tests
  window.__numberLogic = { makePuzzle, GEN };
})();
