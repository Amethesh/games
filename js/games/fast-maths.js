/* FastMaths — calculation speed & accuracy. Questions from the teachers' bank (js/data/fast-maths-bank.js). */
(function () {
  const cfg = window.TENX_CONFIG.games.fastMaths;
  const BANK = (window.TENX_FM_BANK || { levels: {} }).levels;
  const CX = Object.fromEntries(cfg.complexities.map((c) => [c.id, c]));
  const SP = Object.fromEntries(cfg.speeds.map((s) => [s.seconds, s]));
  const maxCS = Math.max(...cfg.complexities.map((c) => c.weight)) * Math.max(...cfg.speeds.map((s) => s.weight));
  const SAVE = "tenx.qm.settings";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /** challenge level 0.25 … 1.0 for a complexity + speed (Super Easy / 25 s … Super Hard / 5 s) */
  const challenge = (cx, sec) => (CX[cx].weight * SP[sec].weight) / maxCS;
  const TURBO = cfg.turbo || { minAccuracy: 60, levels: [[0, "Warming up"]] };
  /** Turbo Score 0–100 = accuracy × challenge level; 0 below the minimum accuracy. */
  const turboScore = (accPct, cx, sec) => (accPct < TURBO.minAccuracy ? 0 : Math.round(accPct * challenge(cx, sec)));
  const turboLevel = (t) => TURBO.levels.filter(([min]) => t >= min).pop()[1];
  const round1 = (x) => Math.round(x * 10) / 10;
  // "4/7" → a small stacked fraction (division questions use ÷, so "/" only ever means a fraction)
  const show = (t) => esc(t).replace(/(\d+)\/(\d+)/g, '<span class="fr"><sup>$1</sup><sub>$2</sub></span>');

  // Accepts "superEasy", "super-easy", "Super Easy", "super_easy".
  function parseCx(v) {
    if (!v) return null;
    const k = String(v).toLowerCase().replace(/[^a-z]/g, "");
    return cfg.complexities.find((c) => c.id.toLowerCase() === k)?.id || null;
  }

  function setup(box, params) {
    const saved = TenX.Store.get(SAVE, {});
    const fromUrl = {
      level: cfg.levels.includes(+params.get("level")) ? +params.get("level") : null,
      complexity: parseCx(params.get("complexity")),
      questions: cfg.questionCounts.includes(+params.get("questions")) ? +params.get("questions") : null,
      seconds: SP[+params.get("seconds")] ? +params.get("seconds") : null
    };
    const pick = (k, ok) => fromUrl[k] ?? (ok(saved[k]) ? saved[k] : cfg.defaults[k]);
    const st = {
      level: pick("level", (v) => cfg.levels.includes(v)),
      complexity: pick("complexity", (v) => !!CX[v]),
      questions: pick("questions", (v) => cfg.questionCounts.includes(v)),
      seconds: pick("seconds", (v) => !!SP[v])
    };
    const locked = Object.keys(fromUrl).filter((k) => fromUrl[k] != null);
    const tp = params.get("turbo");
    const turboTarget = tp != null && tp !== "" && !isNaN(+tp) ? Math.max(0, Math.min(100, Math.round(+tp))) : null;
    const share = { open: false, target: params.get("target") || "", turbo: turboTarget ?? "" };
    const linkFor = () => {
      const p = new URLSearchParams({ level: st.level, complexity: st.complexity, questions: st.questions, seconds: st.seconds });
      const t = String(share.target).trim();
      if (t !== "" && !isNaN(+t)) p.set("target", Math.max(0, Math.min(100, Math.round(+t))));
      const tt = String(share.turbo).trim();
      if (tt !== "" && !isNaN(+tt)) p.set("turbo", Math.max(0, Math.min(100, Math.round(+tt))));
      return TenX.siteBase("..") + "games/fast-maths.html?" + p.toString();
    };

    const group = (key, title, opts) => {
      if (locked.includes(key)) {
        const o = opts.find(([v]) => String(v) === String(st[key]));
        return `<div class="qm-set"><div class="qm-set-t">${title}</div><div class="qm-locked">🔒 ${o ? o[1] : st[key]} <small>set by your teacher</small></div></div>`;
      }
      return `<div class="qm-set"><div class="qm-set-t">${title}</div><div class="qm-seg" data-key="${key}">${opts.map(([v, l, sub]) =>
        `<button type="button" data-v="${v}" class="${String(v) === String(st[key]) ? "on" : ""}">${l}${sub ? `<small>${sub}</small>` : ""}</button>`).join("")}</div></div>`;
    };
    const draw = () => {
      const best = turboScore(100, st.complexity, st.seconds);
      box.innerHTML = `<div class="qm-setup">
        ${group("level", "Level you are learning", cfg.levels.map((l) => [l, `Level ${l}`]))}
        ${group("complexity", "How hard", cfg.complexities.map((c) => [c.id, c.label, `×${c.weight}`]))}
        ${group("questions", "Number of questions", cfg.questionCounts.map((n) => [n, `${n}`]))}
        ${group("seconds", "Seconds for each question", cfg.speeds.map((s) => [s.seconds, `${s.seconds} s`, `×${s.weight}`]))}
        <div class="qm-pts">🎯 <b>Accuracy</b> can reach 100% at any setting. ⚡ <b>Turbo</b> at these settings can reach <b>${best}</b> (${esc(turboLevel(best))}). Harder and faster = higher Turbo!</div>
        ${turboTarget != null ? `<div class="qm-locked">⚡ Turbo target <b>${turboTarget}</b> <small>set by your teacher</small></div>` : ""}
        ${locked.length ? "" : `<details class="qm-share" ${share.open ? "open" : ""}><summary>👩‍🏫 Teachers: share a link with these settings</summary>
          <div class="qm-share-row"><input id="qmTarget" type="number" min="0" max="100" placeholder="Accuracy target %" value="${esc(share.target)}"><input id="qmTurbo" type="number" min="0" max="100" placeholder="Turbo target" value="${esc(share.turbo)}"><button type="button" class="btn" id="qmCopy">Copy link</button></div>
          <input id="qmLink" readonly aria-label="Link with these settings" value="${esc(linkFor())}">
          <small class="muted" id="qmCopyNote">${TenX.isPreview() ? "This is the private preview: a link copied here opens only for you. Once the games are on your website, the same button gives links that work for every student." : "Students who open this link get exactly these settings, locked."}</small>
        </details>`}
      </div>`;
      const det = box.querySelector(".qm-share");
      if (det) {
        det.addEventListener("toggle", () => (share.open = det.open));
        const tIn = box.querySelector("#qmTarget"), link = box.querySelector("#qmLink");
        tIn.addEventListener("input", () => { share.target = tIn.value; link.value = linkFor(); });
        const tuIn = box.querySelector("#qmTurbo");
        tuIn.addEventListener("input", () => { share.turbo = tuIn.value; link.value = linkFor(); });
        box.querySelector("#qmCopy").addEventListener("click", async (e) => {
          const ok = await TenX.copyText(link.value, link);
          e.target.textContent = ok ? "Copied ✓" : "Press Ctrl+C";
          setTimeout(() => (e.target.textContent = "Copy link"), 2200);
        });
      }
      box.querySelectorAll(".qm-seg button").forEach((b) => b.addEventListener("click", () => {
        const key = b.parentElement.dataset.key;
        st[key] = key === "complexity" ? b.dataset.v : +b.dataset.v;
        TenX.Sound.tap();
        draw();
      }));
    };
    draw();
    return {
      get() {
        TenX.Store.set(SAVE, { level: st.level, complexity: st.complexity, questions: st.questions, seconds: st.seconds });
        return { ...st, locked, turboTarget };
      }
    };
  }

  // Shrinks the question until it fits on one line.
  function fit(el) {
    el.style.fontSize = "";
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && size > 16) { size -= 2; el.style.fontSize = size + "px"; }
  }

  TenX.game({
    id: "fastMaths",
    title: "FastMaths",
    targetLabel: "Accuracy target",
    rounds: "15, 20 or 30 questions.",
    howTo: [
      "Choose your <b>level</b>, <b>how hard</b>, <b>how many questions</b> and <b>how many seconds</b> for each one.",
      "A sum appears. Work it out in your head. Use the quickest method you know!",
      "Tap the right answer from the 4 choices (on a keyboard you can press <b>1</b>–<b>4</b>).",
      "You get two scores: <b>Accuracy</b> (how many you got right) and <b>Turbo ⚡</b> (Accuracy × how hard and fast you chose). Harder and faster = higher Turbo!"
    ],
    setup,
    async play(ctx) {
      const S = ctx.settings || { ...cfg.defaults };
      const pool = ((BANK[S.level] || {})[S.complexity] || []);
      const n = ctx.practice ? cfg.practice.questions : S.questions;
      const cx = CX[S.complexity], sec = S.seconds;
      if (pool.length < n) {
        ctx.stage.innerHTML = `<div class="qm-wrap"><p class="qm-q">Not enough questions for this level yet.</p></div>`;
        await ctx.sleep(3000);
        return { scorePct: 0, rounds: [], raw: null };
      }

      // Pick questions, avoiding the ones used in this child's recent games on this device.
      const key = `qm.${S.level}.${S.complexity}`;
      const plays = Math.max(1, Math.floor(pool.length / n));
      const used = TenX.recentlyUsed(key, plays);
      const qs = ctx.shuffle(pool.filter((q) => !used.has(q[0]))).concat(ctx.shuffle(pool.filter((q) => used.has(q[0])))).slice(0, n);
      if (!ctx.practice) TenX.rememberUsed(key, qs.map((q) => q[0]), 6);

      const results = [], raw = [];
      let right = 0, timeSum = 0, answered = 0;
      for (let i = 0; i < n; i++) {
        const [id, question, answer, wrongPool] = qs[i];
        ctx.setRound(i + 1, n, `${ctx.practice ? "Practice · " : ""}Question ${i + 1} / ${n}`);
        // Wrong answers end in the same digit as the right one. Sometimes the last choice is "None of these",
        // and half of those times the right answer is not shown, so "None of these" is right.
        const NONE = cfg.noneLabel || "None of these";
        const useNone = Math.random() < (cfg.noneChance || 0);
        const noneRight = useNone && Math.random() < 0.5;
        const wrongs = ctx.shuffle(wrongPool.slice(0, 5));
        const numbers = noneRight ? wrongs.slice(0, 3) : ctx.shuffle([answer, ...wrongs.slice(0, useNone ? 2 : 3)]);
        const opts = useNone ? [...numbers, NONE] : numbers;
        const correctOpt = noneRight ? NONE : answer;

        ctx.stage.innerHTML = `<div class="qm-wrap">
          <div class="qm-q" id="qmQ"><span data-q="${esc(question)}">${show(question)}</span><span class="qm-eq"> = ?</span></div>
          <div class="qm-opts" id="qmOpts">${opts.map((o, k) => `<button class="qm-opt pop" data-k="${k}"><kbd>${k + 1}</kbd><span data-v="${esc(o)}">${o === NONE ? `<em class="qm-none">${esc(o)}</em>` : show(o)}</span></button>`).join("")}</div>
        </div>`;
        const qEl = ctx.stage.querySelector("#qmQ"), optsEl = ctx.stage.querySelector("#qmOpts");
        fit(qEl);
        ctx.setMsg("");
        const t = ctx.timer(sec);
        const choice = await new Promise((res) => {
          const done = (k) => { optsEl.removeEventListener("click", onTap); document.removeEventListener("keydown", onKey); res(k); };
          const onTap = (e) => { const b = e.target.closest(".qm-opt"); if (b) done(+b.dataset.k); };
          const onKey = (e) => {
            const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
            if (k >= 0 && k < opts.length && !e.metaKey && !e.ctrlKey) { e.preventDefault(); done(k); }
          };
          optsEl.addEventListener("click", onTap);
          document.addEventListener("keydown", onKey);
          t.done.then(() => done(null));
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        const used_s = Math.min(sec, t.elapsed());
        const ok = choice !== null && opts[choice] === correctOpt;
        if (ok) right++;
        if (choice !== null) { answered++; timeSum += used_s; }
        [...optsEl.children].forEach((b, k) => {
          b.disabled = true;
          if (opts[k] === correctOpt) b.classList.add("good");
          else if (k === choice) b.classList.add("bad");
          else b.classList.add("dim");
        });
        if (ok) ctx.sound.ok(); else ctx.sound.bad();
        const was = noneRight ? `${NONE} — it is ${answer}` : answer;
        ctx.setMsg(ok ? (noneRight ? `Correct! It is ${answer} 🌟` : "Correct! 🌟") : choice === null ? `Time's up! It was ${was}` : `It was ${was}`);
        results.push({ label: `Q${i + 1}`, detail: `${question} = ${answer} · ${ok ? "✓" : choice === null ? "time up" : "chose " + opts[choice]} · ${round1(used_s)} s`, pct: ok ? 100 : 0 });
        raw.push({ id, question, answer, noneRight, chosen: choice === null ? null : opts[choice], options: opts, correct: ok, seconds: round1(used_s) });
        await ctx.sleep(ok ? 550 : 1300);
      }

      const accPct = Math.round((right / n) * 100);
      const ch = challenge(S.complexity, sec);
      const turbo = turboScore(accPct, S.complexity, sec);
      const tTarget = S.turboTarget ?? null;
      return {
        scorePct: accPct,
        ringLabel: "Accuracy",
        turbo: { score: turbo, level: turboLevel(turbo), challenge: Math.round(ch * 100), target: tTarget, targetMet: tTarget == null ? null : turbo >= tTarget },
        rounds: results,
        raw,
        settings: { level: S.level, complexity: S.complexity, questions: n, seconds: sec, locked: S.locked || [], turboTarget: tTarget },
        summary: [
          ["Settings", `Level ${S.level} · ${cx.label} · ${sec} s`],
          ["Correct", `${right} / ${n}`],
          ["Counts in Whole Brain Score as", String(Math.round(window.TENX_FM_SCORE ? window.TENX_FM_SCORE(accPct, turbo) : accPct))],
          ["Average time", answered ? `${round1(timeSum / answered)} s` : "–"]
        ],
        note: accPct < TURBO.minAccuracy
          ? `Turbo starts when Accuracy is ${TURBO.minAccuracy}% or more. Accuracy first, then speed!`
          : `Turbo ${turbo} = Accuracy ${accPct}% × challenge level ${Math.round(ch * 100)}% (${cx.label}, ${sec} seconds).`
      };
    }
  });
})();
