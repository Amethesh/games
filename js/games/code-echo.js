/* Code Echo — correct repetition. Remember a letter/number code and pick the exact match. */
(function () {
  // Characters that are easy to mix up: used to build tricky wrong answers.
  const LOOKALIKE = {
    B: "8", 8: "B", S: "5", 5: "S", Z: "2", 2: "Z", G: "6", 6: "G", E: "F", F: "E", P: "R", R: "P",
    M: "N", N: "M", U: "V", V: "U", C: "G", K: "X", X: "K", 7: "T", T: "7", 3: "8", 9: "6", D: "B", H: "N", W: "M"
  };

  const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard" };
  const tricky = (c, alphabet) => LOOKALIKE[c] && alphabet.includes(LOOKALIKE[c]);

  /** A random code. `minTricky` = at least this many characters that have a look-alike (B/8, S/5 …). */
  function makeCode(len, alphabet, minTricky = 0) {
    for (;;) {
      let s = "";
      while (s.length < len) {
        const c = alphabet[Math.floor(Math.random() * alphabet.length)];
        if (s[s.length - 1] !== c) s += c; // no double letters
      }
      if ([...s].filter((c) => tricky(c, alphabet)).length >= minTricky) return s;
    }
  }

  /** Builds `count - 1` different look-alike codes for `code`. hard = only swapped neighbours and look-alike characters. */
  function distractors(code, count, alphabet, hard) {
    const out = new Set();
    const rnd = (n) => Math.floor(Math.random() * n);
    let guard = 0;
    while (out.size < count - 1 && guard++ < 200) {
      const a = code.split("");
      const kind = hard && guard < 150 ? rnd(2) : rnd(3);
      if (kind === 0 && a.length > 1) {           // swap two neighbours
        const i = rnd(a.length - 1);
        if (a[i] === a[i + 1]) continue;
        [a[i], a[i + 1]] = [a[i + 1], a[i]];
      } else if (kind === 1) {                    // a look-alike character
        const idx = a.map((c, i) => (LOOKALIKE[c] && alphabet.includes(LOOKALIKE[c]) ? i : -1)).filter((i) => i >= 0);
        if (!idx.length) continue;
        const i = idx[rnd(idx.length)];
        a[i] = LOOKALIKE[a[i]];
      } else {                                    // any other character
        const i = rnd(a.length);
        let c; do { c = alphabet[rnd(alphabet.length)]; } while (c === a[i]);
        a[i] = c;
      }
      const s = a.join("");
      if (s !== code) out.add(s);
    }
    return [...out];
  }

  const tiles = (s) => s.split("").map((c) => `<span class="ce-ch">${c}</span>`).join("");

  window.__codeEcho = { makeCode, distractors, LOOKALIKE };

  TenX.game({
    id: "codeEcho",
    title: "Code Echo",
    rounds: "10 rounds: easy, medium, hard and super hard, codes of 3 to 8 characters.",
    howTo: [
      "A secret code of letters and numbers appears, like <b>7B3K</b>. Remember it!",
      "The code disappears.",
      "Four codes appear that look almost the same (five in super hard rounds). Tap the <b>exact</b> one you saw.",
      "Watch out for look-alikes such as B and 8, or S and 5, and for two characters that swapped places!"
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const code = makeCode(R.chars, cfg.alphabet, R.tricky ? 2 : 0);
        const options = ctx.shuffle([code, ...distractors(code, R.options || cfg.options, cfg.alphabet, R.tricky)]);

        // 1) Show the code
        ctx.stage.innerHTML = `<div class="ce-wrap">${R.level ? `<span class="oo-level ${R.level}">${LEVEL[R.level]}</span>` : ""}<div class="ce-note" id="ceNote">Remember this code!</div><div class="ce-code pop" id="ceCode" style="--len:${R.chars}">${tiles(code)}</div><div class="ce-opts" id="ceOpts"></div></div>`;
        const note = ctx.stage.querySelector("#ceNote"), box = ctx.stage.querySelector("#ceCode"), opts = ctx.stage.querySelector("#ceOpts");
        ctx.setMsg("Remember the code!");
        const showT = ctx.timer(R.show);
        await showT.done;
        ctx.clearTimer();

        // 2) Hide
        box.innerHTML = tiles("?".repeat(R.chars));
        box.classList.add("hidden-code");
        note.textContent = "Think… 🤔";
        await ctx.pause(cfg.pauseSeconds ?? 3);
        note.textContent = "Which one was it?";

        // 3) Choose
        opts.innerHTML = options.map((o, i) => `<button class="ce-opt pop" data-i="${i}" style="--len:${R.chars}">${tiles(o)}</button>`).join("");
        ctx.setMsg("Tap the exact code!");
        const ansT = ctx.timer(R.answer);
        const choice = await new Promise((res) => {
          const onTap = (e) => {
            const b = e.target.closest(".ce-opt");
            if (!b) return;
            opts.removeEventListener("click", onTap); res(+b.dataset.i);
          };
          opts.addEventListener("click", onTap);
          ansT.done.then(() => { opts.removeEventListener("click", onTap); res(null); });
        });
        ansT.stop();
        if (!ctx.alive()) throw new ctx.Aborted();

        const correct = choice !== null && options[choice] === code;
        const btns = [...opts.children];
        btns.forEach((b, i) => {
          b.disabled = true;
          if (options[i] === code) b.classList.add("good");
          else if (i === choice) b.classList.add("bad");
        });
        box.innerHTML = tiles(code); box.classList.remove("hidden-code");
        if (correct) ctx.sound.ok(); else ctx.sound.bad();

        const pct = correct ? 100 : 0;
        results.push({ label: `Round ${ri + 1}`, detail: `${R.level ? LEVEL[R.level] + " · " : ""}${R.chars} characters · ${correct ? "correct" : choice === null ? "time up" : "wrong"}`, pct });
        raw.push({ level: R.level, chars: R.chars, code, options, chosen: choice === null ? null : options[choice], correct, timeUsed: Math.round(ansT.elapsed() * 10) / 10 });
        ctx.setMsg(correct ? "Correct! 🌟" : choice === null ? "Time's up!" : "Not quite!");
        await ctx.sleep(1400);
      }

      const right = results.filter((r) => r.pct === 100).length;
      return { scorePct: (right / results.length) * 100, rounds: results, raw };
    }
  });
})();
