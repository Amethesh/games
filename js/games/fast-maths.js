/* FastMaths — calculation speed & accuracy, for two lesson-based programmes:
 *   M³ Genius Program (Abacus & Vedic Maths): Beginner … Vedic Champ × 10 lessons (js/data/fast-maths-m3-bank.js)
 *   10X Smart Maths (key "vedic"): Accelerator, Strategist, Master, Grand Master × 10 lessons (js/data/fast-maths-vedic-bank.js)
 * The child picks level, lesson, number of questions and seconds; complexities are mixed from the bank.
 * A logged-in child's own programme comes from window.TENX_STUDENT (set by the website); a teacher's link can set
 * the quiz programme with ?program=vedic|m3 (a quiz from the other programme is a proficiency check).
 * The old M3 "pick a complexity" mode (js/data/fast-maths-bank.js) is used only if the M3 lesson bank is missing. */
(function () {
  const cfg = window.TENX_CONFIG.games.fastMaths;
  const PROG = cfg.programs || { m3: { label: "M³ Genius Program" } };
  const BANK = (window.TENX_FM_BANK || { levels: {} }).levels;
  // Lesson-based banks per programme. M3 falls back to the old "pick a complexity" bank only if its lesson bank is missing.
  const LBANK = { vedic: (window.TENX_FM_VEDIC || { levels: {} }).levels, m3: (window.TENX_FM_M3 || { levels: null }).levels };
  const isLessonProg = (p) => !!LBANK[p];
  const PC = (p) => PROG[p] || {};
  const levelsOf = (p) => PC(p).levels || [];
  const CX = Object.fromEntries(cfg.complexities.map((c) => [c.id, c]));
  const SP = Object.fromEntries(cfg.speeds.map((s) => [s.seconds, s]));
  const maxCW = Math.max(...cfg.complexities.map((c) => c.weight)), maxSW = Math.max(...cfg.speeds.map((s) => s.weight));
  const maxCS = maxCW * maxSW;
  const SAVE = "tenx.qm.settings", SAVE_P = "tenx.fm.program";
  const SAVE_L = (p) => `tenx.fm.${p}`;  // lesson-mode choices per programme
  const STUDENT = window.TENX_STUDENT || null;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /** M3: challenge level 0.25 … 1.0 for a complexity + speed (Super Easy / 25 s … Super Hard / 5 s) */
  const challenge = (cx, sec) => (CX[cx].weight * SP[sec].weight) / maxCS;
  /** Vedic: speed level 0.5 … 1.0 (25 s … 5 s) */
  const speedLevel = (sec) => SP[sec].weight / maxSW;
  const TURBO = cfg.turbo || { minAccuracy: 60, levels: [[0, "Warming up"]] };
  const turboLevel = (t) => TURBO.levels.filter(([min]) => t >= min).pop()[1];
  const round1 = (x) => Math.round(x * 10) / 10;
  // "4/7" → a small stacked fraction (division questions use ÷, so "/" only ever means a fraction)
  const show = (t) => esc(t).replace(/(\d+)\/(\d+)/g, '<span class="fr"><sup>$1</sup><sub>$2</sub></span>');

  function parseCx(v) {
    if (!v) return null;
    const k = String(v).toLowerCase().replace(/[^a-z]/g, "");
    return cfg.complexities.find((c) => c.id.toLowerCase() === k)?.id || null;
  }
  const parseLevel = (p, v) => {
    if (v == null || v === "") return null;
    const L = levelsOf(p), old = PC(p).oldLevels || {};
    if (/^\d+$/.test(v)) return L[+v - 1] || null;
    const name = Object.keys(old).find((k) => k.toLowerCase() === String(v).toLowerCase());
    if (name) return old[name];
    return L.find((l) => l.toLowerCase() === String(v).toLowerCase()) || null;
  };
  const available = (p, lvl) => ((LBANK[p] || {})[lvl] || []).length > 0;

  /** Questions for a lesson = this lesson + earlier lessons of the level (unless "this lesson only"). */
  function lessonPool(p, lvl, lesson, only) {
    const items = (LBANK[p] || {})[lvl] || [];
    const cur = items.filter((it) => it[1] === lesson);
    const prev = only ? [] : items.filter((it) => it[1] < lesson);
    const seen = new Set();
    const uniq = (list) => list.filter((it) => (seen.has(it[4]) ? false : (seen.add(it[4]), true)));
    return { cur: uniq(cur), prev: uniq(prev) };
  }

  /** "Watch Tenex explain" buttons for the techniques of this lesson (js/videos.js; nothing when no video has a link yet). */
  function lessonVideos(p, lvl, lesson) {
    if (!window.TenexVideos || !window.TenexVideos.count) return "";
    const techs = [...new Set(((LBANK[p] || {})[lvl] || []).filter((it) => it[1] === lesson && it[3]).map((it) => it[3]))];
    const html = window.TenexVideos.forTechniques(techs, { program: p, level: lvl });
    return html ? `<div class="qm-set qm-videos"><div class="qm-set-t">📺 Tenex explains this lesson's tricks</div><div>${html}</div></div>` : "";
  }

  function setup(box, params) {
    const saved = TenX.Store.get(SAVE, {});
    const urlProg = ["m3", "vedic"].includes(params.get("program")) ? params.get("program") : null;
    const ownProg = STUDENT && ["m3", "vedic"].includes(STUDENT.program) ? STUDENT.program : null;
    const program = urlProg || ownProg || TenX.Store.get(SAVE_P, "m3");
    const progLocked = !!(urlProg || ownProg);
    const lessonsOf = (p) => PC(p).lessonsPerLevel || 10;

    // URL settings (a teacher's link) lock the matching choices.
    const urlLesson = +params.get("lesson");
    const fromUrl = {
      lvl: isLessonProg(program) ? parseLevel(program, params.get("level")) : null,
      lesson: urlLesson >= 1 && urlLesson <= lessonsOf(program) ? urlLesson : null,
      level: !isLessonProg(program) && cfg.levels.includes(+params.get("level")) ? +params.get("level") : null,
      complexity: !isLessonProg(program) ? parseCx(params.get("complexity")) : null,
      questions: cfg.questionCounts.includes(+params.get("questions")) ? +params.get("questions") : null,
      seconds: SP[+params.get("seconds")] ? +params.get("seconds") : null
    };
    const locked = Object.keys(fromUrl).filter((k) => fromUrl[k] != null);
    const only = params.get("only") === "1";
    // Per-programme choices (remembered separately for each programme on this device).
    const L = {};
    ["m3", "vedic"].forEach((p) => {
      const sv = TenX.Store.get(SAVE_L(p), {});
      if ((PC(p).oldLevels || {})[sv.lvl]) sv.lvl = PC(p).oldLevels[sv.lvl];   // saved before the level rename
      const firstAvail = levelsOf(p).find((l) => available(p, l)) || levelsOf(p)[0];
      const mine = p === program;
      L[p] = {
        lvl: (mine && fromUrl.lvl) || (levelsOf(p).includes(sv.lvl) && available(p, sv.lvl) ? sv.lvl : firstAvail),
        lesson: (mine && fromUrl.lesson) || (sv.lesson >= 1 && sv.lesson <= lessonsOf(p) ? sv.lesson : 1),
        questions: (mine && fromUrl.questions) || (cfg.questionCounts.includes(sv.questions) ? sv.questions : cfg.defaults.questions),
        seconds: (mine && fromUrl.seconds) || (SP[sv.seconds] ? sv.seconds : cfg.defaults.seconds)
      };
    });
    const st = {
      program,
      // old M3 "pick a complexity" mode (only when the M3 lesson bank is missing)
      level: fromUrl.level ?? (cfg.levels.includes(saved.level) ? saved.level : cfg.defaults.level),
      complexity: fromUrl.complexity ?? (CX[saved.complexity] ? saved.complexity : cfg.defaults.complexity),
      questions: fromUrl.questions ?? (cfg.questionCounts.includes(saved.questions) ? saved.questions : cfg.defaults.questions),
      seconds: fromUrl.seconds ?? (SP[saved.seconds] ? saved.seconds : cfg.defaults.seconds)
    };
    const lesson = () => isLessonProg(st.program);
    const cur = () => L[st.program];
    const val = (k) => (k === "program" ? st.program : lesson() && ["lvl", "lesson", "questions", "seconds"].includes(k) ? cur()[k] : st[k]);
    const setVal = (k, v) => { if (k === "program") st.program = v; else if (lesson() && k in cur()) cur()[k] = v; else st[k] = v; };
    const tp = params.get("turbo");
    const turboTarget = tp != null && tp !== "" && !isNaN(+tp) ? Math.max(0, Math.min(100, Math.round(+tp))) : null;
    const share = { open: false, target: params.get("target") || "", turbo: turboTarget ?? "", only };

    const linkFor = () => {
      const c = cur();
      const p = new URLSearchParams(lesson()
        ? { program: st.program, level: c.lvl, lesson: c.lesson, questions: c.questions, seconds: c.seconds }
        : { program: "m3", level: st.level, complexity: st.complexity, questions: st.questions, seconds: st.seconds });
      if (lesson() && share.only) p.set("only", "1");
      const t = String(share.target).trim();
      if (t !== "" && !isNaN(+t)) p.set("target", Math.max(0, Math.min(100, Math.round(+t))));
      const tt = String(share.turbo).trim();
      if (tt !== "" && !isNaN(+tt)) p.set("turbo", Math.max(0, Math.min(100, Math.round(+tt))));
      // a standalone copy shares its own address; otherwise the games folder on the website
      if (window.TENX_STANDALONE && !(window.TENX_CONFIG.siteUrl || "").trim()) return location.href.replace(/[?#].*$/, "") + "?" + p.toString();
      return TenX.siteBase("..") + "games/fast-maths.html?" + p.toString();
    };

    const group = (key, title, opts, note) => {
      const isLocked = (key === "program" && progLocked) || (key !== "program" && st.program === program && locked.includes(key));
      if (isLocked) {
        const o = opts.find(([v]) => String(v) === String(val(key)));
        const why = key === "program" && ownProg && !urlProg ? "your programme" : "set by your teacher";
        return `<div class="qm-set"><div class="qm-set-t">${title}</div><div class="qm-locked">🔒 ${o ? o[1] : val(key)} <small>${why}</small></div>${note ? `<div class="qm-note">${note}</div>` : ""}</div>`;
      }
      return `<div class="qm-set"><div class="qm-set-t">${title}</div><div class="qm-seg" data-key="${key}">${opts.map(([v, l, sub, off]) =>
        `<button type="button" data-v="${esc(v)}" class="${String(v) === String(val(key)) ? "on" : ""}" ${off ? "disabled" : ""}>${l}${sub ? `<small>${sub}</small>` : ""}</button>`).join("")}</div>${note ? `<div class="qm-note">${note}</div>` : ""}</div>`;
    };
    const poolSize = () => { const c = cur(); const q = lessonPool(st.program, c.lvl, c.lesson, share.only); return q.cur.length + q.prev.length; };

    const draw = () => {
      let body;
      if (lesson()) {
        const c = cur(), P = PC(st.program), size = poolSize();
        if (c.questions > size) c.questions = cfg.questionCounts.filter((n) => n <= size).pop() || cfg.questionCounts[0];
        const ts = P.timeScale || {};
        const secs = (k) => Math.max(2, Math.round(c.seconds * (ts[k] ?? 1)));
        const ages = (P.entryByAge || []).map(([a, l]) => `${a}: <b>${esc(l)}</b>`).join(" · ");
        const levelNote = ages ? `Starting level by age: ${ages}.${(P.optionalLevels || []).length ? ` ${esc(P.optionalLevels.join(", "))} is an optional advanced level.` : ""}` : "";
        const sl = Math.round(100 * speedLevel(c.seconds));
        body = `
          ${group("lvl", "Your level", levelsOf(st.program).map((l) => [l, esc(l), available(st.program, l) ? "" : "soon", !available(st.program, l)]), levelNote && `<span class="for-staff">${levelNote}</span>`)}
          ${group("lesson", "Your lesson", Array.from({ length: lessonsOf(st.program) }, (_, i) => [i + 1, `${i + 1}`]),
            share.only ? "Only this lesson's questions." : c.lesson > 1 ? `Questions from lesson ${c.lesson}, with revision from lessons 1–${c.lesson - 1}.` : "")}
          ${lessonVideos(st.program, c.lvl, c.lesson)}
          ${group("questions", "How many questions", cfg.questionCounts.map((n) => [n, `${n}`, "", n > size]))}
          ${group("seconds", "Time for each question", cfg.speeds.map((x) => [x.seconds, `${x.seconds} s`, `×${x.weight}`]),
            `Medium questions get ${c.seconds} s; easier ones less (Super Easy ${secs("superEasy")} s), harder ones more (Super Hard ${secs("superHard")} s).`)}
          <div class="qm-pts">🎯 <b>Accuracy</b> can reach 100% at any speed. ⚡ <b>Turbo</b> at ${c.seconds} s can reach <b>${sl}</b> (${esc(turboLevel(sl))}). Harder questions right and faster = higher Turbo!</div>`;
      } else {
        const best = Math.round(100 * challenge(st.complexity, st.seconds));
        body = `
          ${group("level", "Level you are learning", cfg.levels.map((l) => [l, `Level ${l}`]))}
          ${group("complexity", "How hard", cfg.complexities.map((c) => [c.id, c.label, `×${c.weight}`]))}
          ${group("questions", "How many questions", cfg.questionCounts.map((n) => [n, `${n}`]))}
          ${group("seconds", "Time for each question", cfg.speeds.map((x) => [x.seconds, `${x.seconds} s`, `×${x.weight}`]))}
          <div class="qm-pts">🎯 <b>Accuracy</b> can reach 100% at any setting. ⚡ <b>Turbo</b> at these settings can reach <b>${best}</b> (${esc(turboLevel(best))}). Harder and faster = higher Turbo!</div>`;
      }
      box.innerHTML = `<div class="qm-setup">
        ${group("program", "Your programme", [["m3", PC("m3").label || "M³ Genius Program"], ["vedic", PC("vedic").label || "10X Smart Maths"]])}
        ${body}
        ${turboTarget != null ? `<div class="qm-locked">⚡ Turbo target <b>${turboTarget}</b> <small>set by your teacher</small></div>` : ""}
        ${locked.length || urlProg ? "" : `<details class="qm-share for-staff" ${share.open ? "open" : ""}><summary>👩‍🏫 Teachers: share a link with these settings</summary>
          <div class="qm-share-row"><input id="qmTarget" type="number" min="0" max="100" placeholder="Accuracy target %" value="${esc(share.target)}"><input id="qmTurbo" type="number" min="0" max="100" placeholder="Turbo target" value="${esc(share.turbo)}"><button type="button" class="btn" id="qmCopy">Copy link</button></div>
          ${lesson() ? `<label class="qm-only"><input type="checkbox" id="qmOnly" ${share.only ? "checked" : ""}> Only this lesson's questions (no revision)</label>` : ""}
          <input id="qmLink" readonly aria-label="Link with these settings" value="${esc(linkFor())}">
          <small class="muted" id="qmCopyNote">${TenX.isPreview() ? "This is the private preview: a link copied here opens only for you. Once the games are on your website, the same button gives links that work for every student." : "Students who open this link get exactly these settings, locked."}</small>
        </details>`}
      </div>`;
      const det = box.querySelector(".qm-share");
      if (det) {
        det.addEventListener("toggle", () => (share.open = det.open));
        const link = box.querySelector("#qmLink");
        box.querySelector("#qmTarget").addEventListener("input", (e) => { share.target = e.target.value; link.value = linkFor(); });
        box.querySelector("#qmTurbo").addEventListener("input", (e) => { share.turbo = e.target.value; link.value = linkFor(); });
        const on = box.querySelector("#qmOnly");
        if (on) on.addEventListener("change", () => { share.only = on.checked; draw(); });
        box.querySelector("#qmCopy").addEventListener("click", async (e) => {
          const ok = await TenX.copyText(link.value, link);
          e.target.textContent = ok ? "Copied ✓" : "Press Ctrl+C";
          setTimeout(() => (e.target.textContent = "Copy link"), 2200);
        });
      }
      box.querySelectorAll(".qm-seg button").forEach((b) => b.addEventListener("click", () => {
        const key = b.parentElement.dataset.key;
        setVal(key, ["complexity", "program", "lvl"].includes(key) ? b.dataset.v : +b.dataset.v);
        if (key === "program") TenX.Store.set(SAVE_P, st.program);
        TenX.Sound.tap();
        draw();
      }));
    };
    draw();
    return {
      get() {
        if (lesson()) TenX.Store.set(SAVE_L(st.program), { ...cur() });
        else TenX.Store.set(SAVE, { level: st.level, complexity: st.complexity, questions: st.questions, seconds: st.seconds });
        if (!progLocked) TenX.Store.set(SAVE_P, st.program);
        const c = cur();
        return lesson()
          ? { program: st.program, lessonMode: true, lvl: c.lvl, lesson: c.lesson, questions: c.questions, seconds: c.seconds, only: share.only, locked, turboTarget, ownProgram: ownProg }
          : { program: "m3", lessonMode: false, level: st.level, complexity: st.complexity, questions: st.questions, seconds: st.seconds, locked, turboTarget, ownProgram: ownProg };
      }
    };
  }

  // Shrinks the question until it fits on one line.
  function fit(el) {
    el.style.fontSize = "";
    let size = parseFloat(getComputedStyle(el).fontSize);
    while (el.scrollWidth > el.clientWidth && size > 16) { size -= 2; el.style.fontSize = size + "px"; }
  }

  /** Picks k items spread over complexities in proportion to the pool, preferring ones not used recently. */
  function spread(list, k, used, shuffle) {
    if (k <= 0) return [];
    const groups = {};
    list.forEach((it) => (groups[it[2]] = groups[it[2]] || []).push(it));
    const keys = Object.keys(groups);
    const exact = keys.map((c) => ({ c, q: (k * groups[c].length) / list.length }));
    exact.forEach((e) => (e.n = Math.floor(e.q)));
    let left = k - exact.reduce((a, e) => a + e.n, 0);
    exact.slice().sort((a, b) => (b.q - b.n) - (a.q - a.n)).forEach((e) => { if (left > 0) { e.n++; left--; } });
    const fresh = (arr) => shuffle(arr.filter((it) => !used.has(it[0]))).concat(shuffle(arr.filter((it) => used.has(it[0]))));
    const out = [], rest = [];
    exact.forEach((e) => { const g = fresh(groups[e.c]); out.push(...g.slice(0, e.n)); rest.push(...g.slice(e.n)); });
    return out.concat(fresh(rest).slice(0, k - out.length));
  }

  TenX.game({
    id: "fastMaths",
    title: "FastMaths",
    targetLabel: "Accuracy target",
    rounds: "15, 20 or 30 questions.",
    howTo: [
      "Choose your <b>programme</b> and <b>level</b> (10X Smart Maths: also your <b>lesson</b>), <b>how many questions</b> and <b>how many seconds</b> for each one.",
      "A sum appears. Work it out in your head. Use the quickest method you know!",
      "Tap the right answer from the choices (on a keyboard you can press <b>1</b>–<b>4</b>).",
      "You get two scores: <b>Accuracy</b> (how many you got right) and <b>Turbo ⚡</b> (rewards harder sums and more speed)."
    ],
    setup,
    async play(ctx) {
      const S = ctx.settings || { ...cfg.defaults, program: "m3" };
      const lessonMode = !!S.lessonMode && isLessonProg(S.program);
      const P = PC(S.program);
      let n = ctx.practice ? cfg.practice.questions : S.questions;
      const sec = S.seconds;
      let qs;
      if (lessonMode) {
        const { cur, prev } = lessonPool(S.program, S.lvl, S.lesson, S.only);
        n = Math.min(n, cur.length + prev.length);
        const key = `fm.${S.program}.${S.lvl}.${S.lesson}`;
        const used = TenX.recentlyUsed(key, Math.max(1, Math.floor((cur.length + prev.length) / Math.max(1, n))));
        let nCur = prev.length ? Math.round((n * (P.currentLessonShare ?? 50)) / 100) : n;
        nCur = Math.min(nCur, cur.length);
        const nPrev = Math.min(n - nCur, prev.length);
        nCur = Math.min(cur.length, n - nPrev);
        qs = ctx.shuffle([...spread(cur, nCur, used, ctx.shuffle), ...spread(prev, nPrev, used, ctx.shuffle)]);
        if (!ctx.practice) TenX.rememberUsed(key, qs.map((q) => q[0]), 6);
        // normalise to [id, question, answer, wrongs, complexity, technique, isVerify]
        qs = qs.map((it) => [it[0], it[4], it[5], it[6], it[2], it[3], it[7] === "v"]);
      } else {
        const pool = (BANK[S.level] || {})[S.complexity] || [];
        if (pool.length < n) {
          ctx.stage.innerHTML = `<div class="qm-wrap"><p class="qm-q">Not enough questions for this level yet.</p></div>`;
          await ctx.sleep(3000);
          return { scorePct: 0, rounds: [], raw: null };
        }
        const key = `qm.${S.level}.${S.complexity}`;
        const used = TenX.recentlyUsed(key, Math.max(1, Math.floor(pool.length / n)));
        qs = ctx.shuffle(pool.filter((q) => !used.has(q[0]))).concat(ctx.shuffle(pool.filter((q) => used.has(q[0])))).slice(0, n);
        if (!ctx.practice) TenX.rememberUsed(key, qs.map((q) => q[0]), 6);
        qs = qs.map((it) => [it[0], it[1], it[2], it[3], S.complexity, "", false]);
      }
      if (!qs.length) {
        ctx.stage.innerHTML = `<div class="qm-wrap"><p class="qm-q">No questions for this lesson yet.</p></div>`;
        await ctx.sleep(3000);
        return { scorePct: 0, rounds: [], raw: null };
      }

      const results = [], raw = [];
      let right = 0, timeSum = 0, answered = 0, wAll = 0, wRight = 0;
      for (let i = 0; i < n; i++) {
        const [id, question, answer, wrongPool, qcx, technique, isVerify] = qs[i];
        ctx.setRound(i + 1, n, `${ctx.practice ? "Practice · " : ""}Question ${i + 1} / ${n}`);
        // Wrong answers end in the same digit as the right one. Sometimes the last choice is "None of these",
        // and half of those times the right answer is not shown, so "None of these" is right.
        const NONE = cfg.noneLabel || "None of these";
        const useNone = !isVerify && Math.random() < (cfg.noneChance || 0);
        const noneRight = useNone && Math.random() < 0.5;
        const wrongs = ctx.shuffle(wrongPool.slice(0, 5));
        const numbers = isVerify ? ["May be correct", "Wrong"]
          : noneRight ? wrongs.slice(0, 3) : ctx.shuffle([answer, ...wrongs.slice(0, useNone ? 2 : 3)]);
        const opts = useNone ? [...numbers, NONE] : numbers;
        const correctOpt = noneRight ? NONE : answer;
        const qSec = lessonMode ? Math.max(2, Math.round(sec * ((P.timeScale || {})[qcx] ?? 1))) : sec;

        ctx.stage.innerHTML = `<div class="qm-wrap">
          <div class="qm-q" id="qmQ"><span data-q="${esc(question)}">${show(question)}</span><span class="qm-eq">${isVerify ? " ?" : " = ?"}</span></div>
          <div class="qm-opts${opts.length === 2 ? " two" : ""}" id="qmOpts">${opts.map((o, k) => `<button class="qm-opt pop" data-k="${k}"><kbd>${k + 1}</kbd><span data-v="${esc(o)}">${o === NONE ? `<em class="qm-none">${esc(o)}</em>` : show(o)}</span></button>`).join("")}</div>
        </div>`;
        const qEl = ctx.stage.querySelector("#qmQ"), optsEl = ctx.stage.querySelector("#qmOpts");
        fit(qEl);
        ctx.setMsg("");
        const t = ctx.timer(qSec);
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
        const used_s = Math.min(qSec, t.elapsed());
        const ok = choice !== null && opts[choice] === correctOpt;
        const w = (CX[qcx] || { weight: 1 }).weight;
        wAll += w;
        if (ok) { right++; wRight += w; }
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
        raw.push({ id, question, answer, complexity: qcx, technique: technique || undefined, noneRight, chosen: choice === null ? null : opts[choice], options: opts, correct: ok, seconds: round1(used_s), timeLimit: qSec });
        await ctx.sleep(ok ? 550 : 1300);
      }

      const accPct = Math.round((right / n) * 100);
      const tTarget = S.turboTarget ?? null;
      let turbo, turboNote, settingsText, factorPct;
      if (lessonMode) {
        const wAcc = wAll ? wRight / wAll : 0, sl = speedLevel(sec);
        turbo = accPct < TURBO.minAccuracy ? 0 : Math.round(wAcc * sl * 100);
        factorPct = Math.round(sl * 100);
        turboNote = `Turbo ${turbo} = weighted accuracy ${Math.round(wAcc * 100)}% (harder sums count more) × speed level ${factorPct}% (${sec} s).`;
        settingsText = `${P.label || S.program} · ${S.lvl} · Lesson ${S.lesson}${S.only ? " only" : ""} · ${sec} s`;
      } else {
        const ch = challenge(S.complexity, sec);
        turbo = accPct < TURBO.minAccuracy ? 0 : Math.round(accPct * ch);
        factorPct = Math.round(ch * 100);
        turboNote = `Turbo ${turbo} = Accuracy ${accPct}% × challenge level ${factorPct}% (${CX[S.complexity].label}, ${sec} seconds).`;
        settingsText = `${PROG.m3?.label || "M³ Genius"} · Level ${S.level} · ${CX[S.complexity].label} · ${sec} s`;
      }
      // A quiz from another programme than the child's own (e.g. a Smart Maths check for an M3 child) is a proficiency check.
      const isCheck = !!(S.ownProgram && S.ownProgram !== S.program);
      return {
        scorePct: accPct,
        ringLabel: "Accuracy",
        turbo: { score: turbo, level: turboLevel(turbo), challenge: factorPct, target: tTarget, targetMet: tTarget == null ? null : turbo >= tTarget },
        rounds: results,
        raw,
        settings: lessonMode
          ? { program: S.program, level: S.lvl, lesson: S.lesson, only: !!S.only, questions: n, seconds: sec, locked: S.locked || [], turboTarget: tTarget, proficiencyCheck: isCheck }
          : { program: "m3", level: S.level, complexity: S.complexity, questions: n, seconds: sec, locked: S.locked || [], turboTarget: tTarget, proficiencyCheck: isCheck },
        summary: [
          ["Settings", settingsText],
          ...(isCheck ? [["Quiz type", `${(PROG[S.program] || {}).label || S.program} proficiency check`]] : []),
          ["Correct", `${right} / ${n}`],
          ...(isCheck ? [] : [["Counts in Whole Brain Score as", String(Math.round(window.TENX_FM_SCORE ? window.TENX_FM_SCORE(accPct, turbo) : accPct))]]),
          ["Average time", answered ? `${round1(timeSum / answered)} s` : "–"]
        ],
        note: accPct < TURBO.minAccuracy ? `Turbo starts when Accuracy is ${TURBO.minAccuracy}% or more. Accuracy first, then speed!` : turboNote
      };
    }
  });
})();
