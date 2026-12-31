/*
 * The 10X School — Brain Games shared shell.
 *
 * A game page only has to call TenX.game({...}) with its title, rules and a
 * play(ctx) function. This file provides everything around it:
 *   intro screen → (practice) → 3-2-1 → play → result card.
 *
 * URL parameters (set by the teacher when sharing a link):
 *   ?name=Aarav      pre-fills the player's name (one-file copy only: on the site it is the logged-in student)
 *   ?target=80       target score in %, shown on screen and on the result card
 *
 * Every finished (non-practice) game produces a result record which is
 *   1. added to this browser's history (localStorage; js/app.js fills it with the student's games from the database),
 *   2. sent to a parent page via window.postMessage (when embedded in an iframe),
 *   3. dispatched as a "tenx:result" DOM event, which js/app.js listens to and saves in the database.
 */
(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  // Test-only speed-up (?fast=0.1 runs all waits/timers 10× faster).
  const FAST = Math.min(1, Math.max(0.02, Number(params.get("fast")) || 1));

  // ---------- small helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  function h(tag, attrs, html) {
    const e = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === "class") e.className = attrs[k];
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    if (html != null) e.innerHTML = html;
    return e;
  }
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const pick = (arr, n) => shuffle(arr).slice(0, n);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Local calendar day (not UTC), so "today" starts at midnight where the child is.
  const dayOf = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const today = () => dayOf(new Date());

  const Store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode etc. */ } }
  };

  // ---------- sounds (generated, no files needed) ----------
  const Sound = {
    muted: Store.get("tenx.muted", false),
    ctx: null,
    _ac() {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type = "sine", vol = 0.15, when = 0) {
      if (this.muted) return;
      const ac = this._ac(); if (!ac) return;
      const t = ac.currentTime + when;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
    },
    ok() { this.tone(660, 0.12, "triangle"); this.tone(990, 0.18, "triangle", 0.15, 0.1); },
    bad() { this.tone(180, 0.25, "square", 0.08); },
    tap() { this.tone(520, 0.06, "sine", 0.08); },
    tick() { this.tone(880, 0.05, "sine", 0.06); },
    whoosh() { this.tone(300, 0.15, "sawtooth", 0.03); },
    win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.14, i * 0.12)); },
    /** Plays one of Tenex's lines (see SAYS). A new line, leaving the page or switching the sound off stops the last one. */
    async say(id, wait = 0) {
      this.hush();
      if (this.muted) return;
      const ac = this._ac(), my = this.line; if (!ac) return;
      try {
        const file = `voice/${id}.m4a`, data = await (await fetch((window.TENX_ASSETS && window.TENX_ASSETS[file]) || `${(window.TenXApp && window.TenXApp.root) || ".."}/assets/${file}`)).arrayBuffer();
        const buf = await ac.decodeAudioData(data);
        if (my !== this.line || this.muted) return;
        const src = this.voice = ac.createBufferSource(), g = ac.createGain();
        g.gain.value = 1.25; src.buffer = buf; src.connect(g).connect(ac.destination);
        src.onended = () => document.dispatchEvent(new CustomEvent("tenx:said"));
        src.start(ac.currentTime + Math.max(0, wait));
        document.dispatchEvent(new CustomEvent("tenx:says", { detail: id }));
      } catch (e) { /* no connection: the words are on the screen */ }
    },
    line: 0,
    hush() { this.line++; if (this.voice) { try { this.voice.stop(); } catch (e) { /* already over */ } this.voice = null; } }
  };

  // ---------- what Tenex says (recordings in assets/voice/, same names) ----------
  const SAYS = {
    super: ["Wow! That was superb!", "Amazing! You are a superstar!", "Look at that score! You shine as bright as the sun!"],
    great: ["Great job! You're really good at this!", "Well done! That was brilliant!", "Yes! A big clap for you!"],
    good: ["Good try! Every game makes your brain stronger.", "Nice effort! Let's go one more time!", "You're getting there! Keep going!"],
    keep: ["That's okay! Let's try again together.", "Good practice! Your brain is warming up.", "That was a tricky one! Take your time, and have another go."],
    best: ["New best score! You did it!", "That's your best score yet! Hooray!"],
    target: ["You reached your target! Fantastic!"],
    passed: ["Hooray! You passed! All that practice paid off!"],
    paper: ["You finished the whole paper! Well done!"],
    rest: ["Great work today! Now it's time to rest your brain. See you soon!"]
  };
  /** The next line of a kind (they take turns): its recording and its words. */
  function lineFor(kind) {
    const k = "tenx.said." + kind, n = Store.get(k, 0) % SAYS[kind].length;
    Store.set(k, n + 1);
    return { id: `${kind}-${n + 1}`, text: SAYS[kind][n] };
  }
  /** Tenex's words as a speech bubble; a tap says them again. */
  const bubble = (line) => `<button class="says" type="button" data-say="${line.id}" title="Hear it again">${window.TenXUI("sound")}<span>${line.text}</span></button>`;
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-say]"); if (b) Sound.say(b.dataset.say); });
  document.addEventListener("tenx:says", (e) => document.querySelectorAll("[data-say]").forEach((b) => b.classList.toggle("on", b.dataset.say === e.detail)));
  document.addEventListener("tenx:said", () => document.querySelectorAll(".says.on").forEach((b) => b.classList.remove("on")));

  // ---------- verification code ----------
  // A short checksum printed on the result card so teachers can spot edited screenshots.
  // (Light-weight only; on the site the result itself is saved in the database.)
  function makeCode(str) {
    let x = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "";
    for (let i = 0; i < 6; i++) { out += A[x % 32]; x = Math.floor(x / 32) ^ (i * 2654435761 >>> 0); x >>>= 0; }
    return out.slice(0, 3) + "-" + out.slice(3);
  }

  const UI = window.TenXUI;   // js/ui-icons.js

  // ---------- the top bar, from a game or an exam ----------
  /** back: what the Back button does (null = no Back button). playing: the tabs make room for the title, so nobody taps away by accident. */
  function topBar({ back = null, playing = false } = {}) {
    const b = $("#barBack");
    if (b) { b.hidden = !back; b.onclick = back; }
    document.body.classList.toggle("playing", playing);
    Sound.hush();
  }

  // ---------- easy choices: a slider for steps in an order, a switch for two to four options ----------
  /** options = [[value, label], …]; lo / hi = the words under the two ends. Read the changes with onChoice(). */
  function slider({ key, title, icon, options, value, lo, hi, note }) {
    const n = options.length, at = Math.max(0, options.findIndex(([v]) => String(v) === String(value)));
    if (n < 2) return choice({ key, title, icon, options, value, note });
    return `<div class="set"><div class="set-h">${UI(icon)}<label for="set-${key}">${title}</label><output for="set-${key}">${options[at][1]}</output></div>
      <div class="rail" style="--at:${at / (n - 1)}"><span class="rail-dots" aria-hidden="true">${options.map((o, k) => `<i class="${k <= at ? "on" : ""}"></i>`).join("")}</span>
        <input type="range" id="set-${key}" data-key="${key}" min="0" max="${n - 1}" step="1" value="${at}" aria-valuetext="${esc(options[at][1])}" data-options="${esc(JSON.stringify(options))}"></div>
      <div class="rail-ends" aria-hidden="true"><span>${lo || options[0][1]}</span><span>${hi || options[n - 1][1]}</span></div>${note ? `<div class="set-note">${note}</div>` : ""}</div>`;
  }
  /** options = [[value, label, small text, off], …] */
  function choice({ key, title, icon, options, value, note }) {
    return `<div class="set"><div class="set-h">${UI(icon)}<span>${title}</span></div>
      <div class="seg" role="group" aria-label="${esc(title)}">${options.map(([v, l, sub, off]) => `<button type="button" data-key="${key}" data-v="${esc(v)}" aria-pressed="${String(v) === String(value)}" ${off ? "disabled" : ""}>${l}${sub ? `<small>${sub}</small>` : ""}</button>`).join("")}</div>${note ? `<div class="set-note">${note}</div>` : ""}</div>`;
  }
  /** Settings the child cannot change (a teacher's link, or their own programme). */
  const fixed = (list) => (list.length ? `<div class="set-fixed">${list.map(([title, value]) => `<span>${UI("lock")}<small>${title}</small><b>${value}</b></span>`).join("")}</div>` : "");
  /** fn(key, value) after each choice; the slider under the finger keeps the focus when fn draws the settings again. */
  function onChoice(box, fn) {
    const read = (r) => JSON.parse(r.dataset.options)[+r.value];
    box.addEventListener("input", (e) => {
      const r = e.target; if (r.type !== "range") return;
      const [, label] = read(r), set = r.closest(".set");
      set.querySelector("output").innerHTML = label; r.setAttribute("aria-valuetext", label);
      set.querySelector(".rail").style.setProperty("--at", r.value / r.max);
      set.querySelectorAll(".rail-dots i").forEach((d, k) => d.classList.toggle("on", k <= +r.value));
      Sound.tap();
    });
    box.addEventListener("change", (e) => {
      const r = e.target; if (r.type !== "range") return;
      const id = r.id; fn(r.dataset.key, String(read(r)[0]));
      const again = document.getElementById(id); if (again && again !== r) again.focus({ preventScroll: true });
    });
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".seg button"); if (!b) return;
      const { key, v } = b.dataset; Sound.tap(); fn(key, v);
      const again = [...box.querySelectorAll(".seg button")].find((x) => x.dataset.key === key && x.dataset.v === v); if (again) again.focus({ preventScroll: true });
    });
  }
  /** A long list shows its first rows and a button for the rest. rows = array of HTML <li>. */
  function folded(rows, name, first = 3) {
    const more = rows.length > first;
    return `<ol class="hist${more ? " closed" : ""}" style="--first:${first}">${rows.map((r, k) => (k < first ? r : r.replace("<li", "<li data-more"))).join("")}</ol>
      ${more ? `<button class="btn ghost hist-more" type="button" aria-expanded="false" data-all="Show all ${rows.length} ${name}"><span>Show all ${rows.length} ${name}</span>${UI("down")}</button>` : ""}`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".hist-more"); if (!b) return;
    const list = b.previousElementSibling, open = list.classList.toggle("closed") === false;
    b.setAttribute("aria-expanded", String(open)); b.firstElementChild.textContent = open ? "Show less" : b.dataset.all;
    if (!open) list.closest(".panel").scrollIntoView({ block: "nearest" });
  });
  const fact = (icon, name, value) => `<div class="fact">${UI(icon)}<small>${name}</small><b>${value}</b></div>`;

  class Aborted extends Error {}

  // =====================================================================
  function game(def) {
    const root = def.root || "..";
    // Standalone copy (one HTML file with everything inside, e.g. FastMaths for a trial): no hub to go back to.
    const SOLO = !!window.TENX_STANDALONE;
    const asset = (f) => (window.TENX_ASSETS && window.TENX_ASSETS[f]) || `${root}/assets/${f}`;
    const cfg = (window.TENX_CONFIG.games[def.id]) || {};
    const catKey = cfg.category;
    const cat = window.TENX_CONFIG.categories[catKey] || { name: "" };
    const tenex = (pose) => `<img class="tenex" src="${asset(`tenex/${pose}.svg`)}" width="480" height="520" alt="">`;   // the mascot
    const targetParam = params.get("target");
    const target = targetParam != null && targetParam !== "" && !isNaN(+targetParam) ? Math.max(0, Math.min(100, Math.round(+targetParam))) : null;
    // The logged-in child (set by js/app.js): window.TENX_STUDENT = { id, name, program }
    const STUDENT = window.TENX_STUDENT && window.TENX_STUDENT.name ? window.TENX_STUDENT : null;
    let player = ((STUDENT && STUDENT.name) || params.get("name") || Store.get("tenx.player", "") || "").trim().slice(0, 40);
    let runId = 0;
    let setupApi = null, settings = null;

    document.title = `${def.title} · The 10X School Brain Games`;

    // ---- top bar ----
    const top = h("header", { class: "topbar" });
    const title = `<div class="title"><h1>${esc(def.title)}</h1>${cat.name === def.title ? "" : `<small>${esc(cat.name)}</small>`}</div>`;
    document.body.prepend(top);
    if (window.TenXApp) { top.innerHTML = title; window.TenXApp.bar(top); } else {
      top.innerHTML = `<div class="bar-l"><a class="brand" href="https://www.the10xschool.com" target="_blank" rel="noopener"><img src="${asset("brand/logo.svg")}" alt="The 10X School"></a>
        <button class="bar-btn" id="barBack" type="button" aria-label="Back" hidden>${UI("back")}<span>Back</span></button></div>${title}<div class="bar-r"><button class="bar-btn" id="muteBtn" type="button" aria-label="Sound"></button></div>`;
      const snd = $("#muteBtn"), show = () => { snd.innerHTML = UI(Sound.muted ? "mute" : "sound"); };
      snd.onclick = () => { Sound.muted = !Sound.muted; Store.set("tenx.muted", Sound.muted); show(); if (Sound.muted) Sound.hush(); else Sound.tap(); };
      show();
    }
    const HOME = `${root}/index.html${target != null || params.get("name") ? "?" + params.toString() : ""}`;   // keeps ?name=&target= for the home page
    const goHome = SOLO ? null : () => { location.href = HOME; };
    top.querySelectorAll('a[href$="index.html"]').forEach((a) => { a.href = HOME; });

    const app = $("#app");

    // ---- history helpers ----
    function history() { return Store.get("tenx.history", []); }
    function myToday() {
      const p = player.toLowerCase();
      return history().filter((r) => r.gameId === def.id && (r.player || "").toLowerCase() === p && r.finishedAt && dayOf(r.finishedAt) === today());
    }

    /** Minutes this child has played today (all games), from saved results. */
    function minutesToday() {
      const p = player.toLowerCase();
      return history().filter((r) => (r.player || "").toLowerCase() === p && r.finishedAt && dayOf(r.finishedAt) === today())
        .reduce((a, r) => a + (r.durationSec || 0), 0) / 60;
    }
    const WELL = window.TENX_CONFIG.wellbeing || {};
    /** Friendly "time to rest" message, once a day, after dailyNudgeMinutes of play. Never blocks. */
    function restNudge(then) {
      const key = `tenx.nudged.${today()}.${player.toLowerCase()}`;
      const mins = Math.round(minutesToday());
      if (!WELL.dailyNudgeMinutes || mins < WELL.dailyNudgeMinutes || Store.get(key, false)) return then();
      Store.set(key, true);
      const o = h("div", { class: "rest-modal", role: "dialog", "aria-modal": "true" });
      const line = lineFor("rest");
      o.innerHTML = `<div class="rest-card pop">${tenex("sleep")}<h2>Great work today, ${esc(player)}!</h2>
        <p>You've practised <b>${mins} minutes</b> today. Your brain grows while you rest, so this is a great time to stop.</p>
        <p class="muted">Your weekly mission only needs a few minutes a day.</p>
        <div class="actions"><button class="btn green" id="restNow">Rest now 🌙</button><button class="btn ghost" id="oneMore">One more game</button></div></div>`;
      document.body.appendChild(o);
      Sound.say(line.id);
      o.querySelector("#restNow").onclick = () => { Sound.hush(); if (SOLO) o.remove(); else location.href = `${root}/index.html`; };
      o.querySelector("#oneMore").onclick = () => { Sound.hush(); o.remove(); then(); };
    }

    // ================= INTRO =================
    function showIntro() {
      runId++;
      const mine = myToday();
      const best = mine.length ? Math.max(...mine.map((r) => r.scorePct)) : null;
      app.innerHTML = "";
      const wrap = h("div", { class: "wrap" });
      const grid = h("div", { class: "intro" });
      topBar({ back: goHome });
      const how = `<h3>How to play</h3><ol class="howto">${def.howTo.map((x) => `<li>${x}</li>`).join("")}</ol>${def.preview ? `<div style="margin-top:12px">${def.preview}</div>` : ""}`;
      const main = h("section", { class: "panel" }, `
        <div class="scene band"><div><span class="tag">${esc(cfg.measures || cat.name)}</span><h2>${esc(def.title)}</h2></div><picture><source media="(max-width: 820px)" srcset="${asset("tenex/wave.svg")}">${tenex("point")}</picture></div>
        ${def.setup ? `<div id="setupBox" class="setup-box"></div>` : how}`);
      const side = h("div", { class: "side" });
      side.innerHTML = `<section class="panel go">
          <div class="field"${STUDENT ? " hidden" : ""}><label for="pname">Your name</label>
            <input id="pname" maxlength="40" autocomplete="off" placeholder="Type your name" value="${esc(player)}" ${STUDENT ? "readonly" : ""}></div>
          ${target != null ? `<div class="target-chip">${UI("target")}${esc(def.targetLabel || "Teacher's target")} <b>${target}%</b></div>` : ""}
          <div class="actions">
            <button class="btn green" id="startBtn">${UI("play")}Play</button>
            <button class="btn ghost" id="practiceBtn">Try it first</button>
          </div>
          <p class="small">${def.rounds && !def.setup ? esc(def.rounds) + " " : ""}“Try it first” is practice and has no score.</p>
          <div class="facts">${fact("tries", "Tries today", `<span id="stTries">${mine.length}</span>`)}${fact("trophy", "Best today", `<span id="stBest">${best == null ? "–" : best + "%"}</span>`)}</div>
        </section>
        ${def.setup ? `<section class="panel">${how}</section>` : ""}`;
      grid.append(main, side);
      wrap.appendChild(grid);
      app.appendChild(wrap);

      // Optional game settings (e.g. level / speed). def.setup(box, params) returns { get() }.
      if (def.setup) setupApi = def.setup($("#setupBox"), params);
      const inp = $("#pname");
      const refresh = () => {
        player = inp.value.trim();
        const m = myToday(); const b = m.length ? Math.max(...m.map((r) => r.scorePct)) : null;
        $("#stTries").textContent = m.length; $("#stBest").textContent = b == null ? "–" : b + "%";
      };
      inp.addEventListener("input", refresh);
      const go = (practice) => {
        player = inp.value.trim();
        if (!practice && !player) { inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake"); inp.focus(); Sound.bad(); return; }
        if (player) Store.set("tenx.player", player);
        if (setupApi) settings = setupApi.get();
        Sound.tap();
        if (practice) run(practice); else restNudge(() => run(practice));
      };
      $("#practiceBtn").addEventListener("click", () => go(true));
      $("#startBtn").addEventListener("click", () => go(false));
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(false); });
    }

    // ================= PLAY =================
    async function run(practice) {
      const my = ++runId;
      topBar({ back: showIntro, playing: true });
      app.innerHTML = "";
      scrollTo(0, 0);
      const wrap = h("div", { class: "wrap" });
      wrap.innerHTML = `
        <div class="hud">
          <span class="pill" id="hudRound">Round 1</span>
          ${practice ? `<span class="pill practice">Practice</span>` : ""}
          <span class="msg" id="hudMsg"></span>
          <span class="pill" id="hudTime">${UI("clock")}–</span>
          ${target != null && !practice ? `<span class="pill">${UI("target")}${target}%</span>` : ""}
        </div>
        <div class="timebar" id="timebar"><i></i></div>
        <div class="stage" id="stage"></div>`;
      app.appendChild(wrap);
      const stage = $("#stage");
      const bar = $("#timebar"), barFill = bar.firstElementChild;
      let activeTimer = null;

      const alive = () => my === runId;
      const ctx = {
        stage, practice, cfg, settings, sound: Sound, shuffle, pick, h, esc, FAST,
        icon: window.TenXIcons.icon, icons: window.TenXIcons,
        alive,
        sleep(ms) {
          return new Promise((res, rej) => setTimeout(() => (alive() ? res() : rej(new Aborted())), ms * FAST));
        },
        /** Blank pause (e.g. between hiding and showing the answer options) with a small 3-2-1 in the HUD. */
        async pause(seconds, label) {
          for (let s = Math.round(seconds); s > 0; s--) { ctx.setMsg(`${label || "Get ready…"} ${s}`); await ctx.sleep(1000); }
          ctx.setMsg("");
        },
        setRound(i, n, label) { $("#hudRound").textContent = label || `Round ${i} / ${n}`; },
        setMsg(t) { const m = $("#hudMsg"); m.textContent = t || ""; m.classList.remove("pop"); void m.offsetWidth; if (t) m.classList.add("pop"); },
        /** Starts the time bar. Returns { done: Promise<"timeout">, stop(), elapsed() (real seconds) }. */
        timer(seconds) {
          if (activeTimer) activeTimer.stop();
          let total = seconds * 1000 * FAST;
          const t0 = performance.now();
          let stopped = false, raf, resolve;
          const done = new Promise((r) => (resolve = r));
          bar.classList.remove("low");
          let lastSec = null;
          const step = () => {
            if (stopped) return;
            if (!alive()) { stopped = true; return; }
            const el = performance.now() - t0, left = Math.max(0, total - el);
            barFill.style.transform = `scaleX(${left / total})`;
            bar.classList.toggle("low", left / total < 0.25);
            const s = Math.ceil(left / 1000 / FAST);
            if (s !== lastSec) { lastSec = s; $("#hudTime").innerHTML = `${UI("clock")}${s}s`; if (left / total < 0.25 && s > 0) Sound.tick(); }
            if (left <= 0) { stopped = true; resolve("timeout"); return; }
            raf = requestAnimationFrame(step);
          };
          raf = requestAnimationFrame(step);
          const t = {
            done,
            stop() { stopped = true; cancelAnimationFrame(raf); },
            /** Adds (or with a negative number removes) seconds from the time left. */
            add(sec) { total = Math.max(0, total + sec * 1000 * FAST); },
            elapsed() { return (performance.now() - t0) / 1000 / FAST; }
          };
          activeTimer = t;
          return t;
        },
        clearTimer() { if (activeTimer) activeTimer.stop(); barFill.style.transform = "scaleX(1)"; bar.classList.remove("low"); $("#hudTime").innerHTML = `${UI("clock")}–`; },
        /** Full-stage overlay message for `ms` milliseconds (or until removed if ms is 0). */
        async overlay(html, ms) {
          const o = h("div", { class: "overlay" }, `<div class="pop">${html}</div>`);
          stage.appendChild(o);
          if (ms) { try { await ctx.sleep(ms); } finally { o.remove(); } }
          return o;
        },
        Aborted
      };

      try {
        // 3-2-1
        for (const n of ["3", "2", "1"]) { Sound.tick(); await ctx.overlay(`<div class="big">${n}</div>`, 650); }
        const startedAt = new Date();
        const out = await def.play(ctx);
        ctx.clearTimer();
        if (!alive()) return;
        if (practice) return practiceDone();
        finish(out, startedAt);
      } catch (e) {
        if (!(e instanceof Aborted)) { console.error(e); throw e; }
      }
    }

    function practiceDone() {
      const stage = $("#stage");
      const o = h("div", { class: "overlay" });
      o.innerHTML = `<div class="pop"><div style="width:170px;margin:0 auto">${tenex("thumbs")}</div>Practice done!<br><span class="muted" style="font-size:1.1rem;font-weight:600">Ready for the real game?</span>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:16px;flex-wrap:wrap">
          <button class="btn ghost" id="pAgain">Try again</button><button class="btn green" id="pStart">Play</button></div></div>`;
      stage.appendChild(o);
      $("#pAgain").onclick = () => run(true);
      $("#pStart").onclick = () => { if (!player) return showIntro(); run(false); };
    }

    // ================= RESULT =================
    function finish(out, startedAt) {
      const finishedAt = new Date();
      const scorePct = Math.max(0, Math.min(100, Math.round(out.scorePct)));
      const prev = myToday();
      const attempt = prev.length + 1;
      const bestToday = Math.max(scorePct, ...prev.map((r) => r.scorePct));
      const record = {
        type: "tenx:brain-game-result",
        schema: 1,
        configVersion: window.TENX_CONFIG.version,
        gameId: def.id,
        gameTitle: def.title,
        studentId: STUDENT ? STUDENT.id || null : null,
        enrolledProgram: STUDENT ? STUDENT.program || null : null,
        category: catKey,
        measures: cfg.measures || "",
        player,
        target,
        scorePct,
        targetMet: target == null ? null : scorePct >= target,
        rounds: out.rounds || [],
        raw: out.raw || null,
        settings: out.settings || settings || null,
        summary: out.summary || null,
        ringLabel: out.ringLabel || null,
        turbo: out.turbo || null,
        note: out.note || null,
        attempt,
        bestToday,
        startedAt: startedAt.toISOString(),
        finishedAt: finishedAt.toISOString(),
        durationSec: Math.round((finishedAt - startedAt) / 1000)
      };
      record.code = makeCode([record.gameId, record.player.toLowerCase(), record.scorePct, record.finishedAt, "10x"].join("|"));

      const hist = history(); hist.push(record); Store.set("tenx.history", hist.slice(-300));
      report(record);
      showResult(record);
    }

    function report(record) {
      try { if (window.parent && window.parent !== window) window.parent.postMessage(record, "*"); } catch (e) { /* ignore */ }
      try { document.dispatchEvent(new CustomEvent("tenx:result", { detail: record })); } catch (e) { /* ignore */ }
      (window.TenX.reporters || []).forEach((fn) => { try { fn(record); } catch (e) { console.error(e); } });
    }

    function showResult(r) {
      runId++;
      topBar({ back: showIntro });
      scrollTo(0, 0);
      app.innerHTML = "";
      const wrap = h("div", { class: "wrap" });
      const C = 2 * Math.PI * 80;
      const color = r.scorePct >= 70 ? "var(--leaf)" : "var(--sun)";   // never red: a low score is a start, not a mistake
      const verdict = r.target == null
        ? ""
        : r.targetMet
          ? `<span class="verdict met">${esc(def.targetLabel ? def.targetLabel.replace(/^./, (c) => c.toUpperCase()) : "Target")} ${r.target}% reached!</span>`
          : `<span class="verdict not">${esc(def.targetLabel || "Target")} ${r.target}% · ${r.target - r.scorePct}% to go 💪</span>`;
      const earlier = history().filter((x) => x.gameId === r.gameId && x.finishedAt !== r.finishedAt && (x.player || "").toLowerCase() === r.player.toLowerCase());
      const best = earlier.length > 0 && earlier.every((x) => x.scorePct < r.scorePct);   // better than every game before
      const level = r.scorePct >= 90 ? "super" : r.scorePct >= 70 ? "great" : r.scorePct >= 40 ? "good" : "keep";
      const line = lineFor(r.targetMet ? "target" : best ? "best" : level);
      const pose = best ? "trophy" : r.targetMet ? "cheer" : { super: "cheer", great: "clap", good: "thumbs", keep: "flex" }[level];
      const stars = r.scorePct >= 90 ? 3 : r.scorePct >= 70 ? 2 : r.scorePct >= 40 ? 1 : 0;
      const fin = new Date(r.finishedAt);
      const when = fin.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) + ", " + fin.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
      const sum = Object.fromEntries(r.summary || []);
      const yesNo = r.rounds.length > 0 && r.rounds.every((x) => x.pct === 0 || x.pct === 100);   // questions are right or wrong; rounds have a score
      const good = (x) => (x.pct >= 80 ? "good" : x.pct >= 40 ? "mid" : "low");
      const meta = `<div class="meta">
              ${(r.summary || []).map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join("")}
              <span>${r.turbo ? "Accuracy target" : "Target"}</span><b>${r.target == null ? "–" : r.target + "%"}</b>
              <span>Try today</span><b>#${r.attempt}</b>
              <span>Best today</span><b>${r.bestToday}%</b>
              <span>Time taken</span><b>${r.durationSec}s</b>
              <span>Date</span><b>${esc(when)}</b>
              <span>Check code</span><b class="code">${r.code}</b>
            </div>`;
      wrap.innerHTML = `
        <div class="result">
          <section class="panel result-card" id="resultCard">
            ${window.TenXApp ? "" : `<div class="brandline"><img src="${asset("brand/logo.svg")}" alt="The 10X School"></div>`}
            <h2>${esc(def.title)}</h2>
            <div class="result-who">${esc(r.player)}</div>
            <div class="stars" role="img" aria-label="${stars} of 3 stars">${[1, 2, 3].map((n) => `<svg viewBox="0 0 24 24" class="${n <= stars ? "on" : ""}" style="--i:${n}"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7L12 17.7 5.7 21.1l1.3-7L1.8 9.2l7.1-.9z"/></svg>`).join("")}</div>
            <div class="score-row">${tenex(pose)}<div class="ring">
              <svg viewBox="0 0 190 190"><circle cx="95" cy="95" r="80" fill="none" stroke="var(--bg-1)" stroke-width="16"/>
              <circle id="ringArc" cx="95" cy="95" r="80" fill="none" stroke="${color}" stroke-width="16" stroke-linecap="round"
                stroke-dasharray="${C}" stroke-dashoffset="${C}" style="transition:stroke-dashoffset 1.1s ease"/></svg>
              <div class="val"><span><span id="ringNum">0</span><small>%</small></span>${r.ringLabel ? `<em class="ring-label">${esc(r.ringLabel)}</em>` : ""}</div>
            </div></div>
            ${bubble(line)}
            ${r.turbo ? `<div class="turbo-badge"><span class="tb-k">${UI("turbo")}Turbo</span><b>${r.turbo.score}</b><span class="tb-l">${esc(r.turbo.level)}</span></div>` : ""}
            ${verdict}
            ${r.turbo && r.turbo.target != null ? (r.turbo.targetMet ? `<span class="verdict met">⚡ Turbo target ${r.turbo.target} reached!</span>` : `<span class="verdict not">⚡ Turbo target ${r.turbo.target} · ${r.turbo.target - r.turbo.score} to go</span>`) : ""}
${window.TenXApp ? "" : meta}
          </section>
          <section class="panel next">
            <div class="actions">
              <button class="btn green" id="rAgain">${UI("again")}Play again</button>
              ${SOLO ? "" : `<button class="btn ghost" id="rHome">${UI("home")}All games</button>`}
            </div>
            <div class="facts">${sum.Correct ? fact("tick", "Right answers", esc(sum.Correct)) : ""}${fact("trophy", "Best today", r.bestToday + "%")}${sum["Average time"] ? fact("clock", "Each question", esc(sum["Average time"])) : fact("clock", "Time taken", r.durationSec + " s")}${fact("tries", "Try today", r.attempt)}</div>
            ${r.rounds.length > 1 ? `<h3>${yesNo ? "Question by question" : "Round by round"}</h3><ul class="strip" aria-hidden="true">${r.rounds.map((x, k) => `<li class="${good(x)}" title="${esc(x.label)}: ${Math.round(x.pct)}%">${k + 1}</li>`).join("")}</ul>` : ""}
            ${r.note ? `<p class="muted">${esc(r.note)}</p>` : ""}
            ${WELL.dailyNudgeMinutes && minutesToday() >= WELL.dailyNudgeMinutes ? `<p class="rest-note">You've practised ${Math.round(minutesToday())} minutes today. Brilliant! Time to rest your brain.</p>` : ""}
            ${window.TenXApp ? "" : `<p class="muted">Playing at home? Take a screenshot of the score card and send it to your teacher.</p>`}
          </section>
          <section class="panel all">
            <h3>${yesNo ? "Your answers" : "Your rounds"}</h3>
            ${folded(r.rounds.map((x) => `<li class="${good(x)}"><i>${esc(x.label)}</i><span>${esc(x.detail || "")}</span><b>${yesNo ? UI(x.pct >= 100 ? "tick" : "cancel") + `<span class="sr">${x.pct >= 100 ? "right" : "wrong"}</span>` : Math.round(x.pct) + "%"}</b></li>`), yesNo ? "answers" : "rounds")}
            ${window.TenXApp ? `<details class="fine"><summary>More about this game</summary>${meta}</details>` : ""}
          </section>
        </div>`;
      app.appendChild(wrap);
      try { document.dispatchEvent(new CustomEvent("tenx:result-shown", { detail: { record: r, el: wrap } })); } catch (e) { /* ignore */ }
      $("#rAgain").onclick = () => { Sound.tap(); run(false); };
      if (!SOLO) $("#rHome").onclick = goHome;

      requestAnimationFrame(() => requestAnimationFrame(() => {
        $("#ringArc").style.strokeDashoffset = C * (1 - r.scorePct / 100);
      }));
      const t0 = performance.now();
      const num = $("#ringNum");
      const anim = (t) => { const k = Math.min(1, (t - t0) / 1100); num.textContent = Math.round(r.scorePct * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(anim); };
      requestAnimationFrame(anim);

      if (r.targetMet || (r.turbo && r.turbo.targetMet) || (r.target == null && r.scorePct >= 90) || best) { Sound.win(); confetti(); } else Sound.ok();
      Sound.say(line.id, 0.6);
    }

    function confetti() {
      const box = h("div", { class: "confetti" });
      const colors = ["#2fbf7f", "#ffd23c", "#ff8a3d", "#0b7f4c", "#5bb9e4"];
      for (let i = 0; i < 90; i++) {
        const c = h("i");
        c.style.left = Math.random() * 100 + "vw";
        c.style.background = colors[i % colors.length];
        c.style.animationDuration = 1.8 + Math.random() * 1.8 + "s";
        c.style.animationDelay = Math.random() * 0.6 + "s";
        box.appendChild(c);
      }
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 4500);
    }


    showIntro();
  }

  /** Converts a number of wrong answers into a round % using a "wrong table" from the config. */
  function fromWrongTable(table, items, wrong) {
    const row = table[items];
    if (!row) return Math.max(0, 100 * (1 - wrong / Math.max(1, items - 1)));
    return row[Math.min(wrong, row.length - 1)];
  }

  /**
   * Remembers which questions/pictures were used in the last `plays` games on this device,
   * so a game can avoid repeating them. recentlyUsed(key, plays) → Set of ids;
   * rememberUsed(key, ids, plays) stores this game's ids.
   */
  function recentlyUsed(key, plays) {
    const hist = Store.get("tenx.used." + key, []);
    return new Set(hist.slice(-plays).flat());
  }
  function rememberUsed(key, ids, plays) {
    const hist = Store.get("tenx.used." + key, []);
    hist.push(ids);
    Store.set("tenx.used." + key, hist.slice(-Math.max(plays, 1)));
  }

  /** Address of the games folder: TENX_CONFIG.siteUrl when set (the public website), otherwise this copy. */
  function siteBase(root) {
    const site = (window.TENX_CONFIG.siteUrl || "").trim();
    if (site) return site.replace(/\/?$/, "/");
    try { return new URL((root || ".") + "/", location.href).href; } catch (e) { return location.href.replace(/[^/]*$/, ""); }
  }
  /** True when running inside a frame (e.g. the private preview) and no public siteUrl is set. */
  function isPreview() {
    if ((window.TENX_CONFIG.siteUrl || "").trim()) return false;
    try { return window.top !== window.self; } catch (e) { return true; }
  }
  /** Copies text. If the browser blocks it, selects the text in `input` so it can be copied by hand. */
  async function copyText(text, input) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* blocked */ }
    try { if (input) { input.focus(); input.select(); } if (document.execCommand("copy")) return true; } catch (e) { /* blocked */ }
    if (input) { input.focus(); input.select(); }
    return false;
  }

  window.TenX = { game, bar: topBar, slider, choice, fixed, onChoice, folded, fact, lineFor, bubble, reporters: [], fromWrongTable, makeCode, Store, Sound, shuffle, pick, recentlyUsed, rememberUsed, siteBase, isPreview, copyText };
})();
