/*
 * The 10X School — Final exam and practice papers (exam.html).
 *
 * Papers:  for each level, the final exam (js/data/exams-m3.js) and the practice papers: revision tests 1 and 2
 *          and the model exam (js/data/practice-m3.js). Practice papers never count as the official result and
 *          show the correct answers at the end; the final exam never shows them.
 *
 * Child:   choose the level → answer at their own pace (no time limit, time taken is recorded) → review → submit
 *          → score and right answers per section (never the correct answers).
 * Teacher: exam.html?review=1 → every attempt on this device, each answer next to the correct one, marks for
 *          open answers, "mark right" overrides, official/practice, and the certificate.
 *
 * Progress is saved after every answer (localStorage "tenx.exam.drafts"), so closing the tab loses nothing.
 * Finished attempts: localStorage "tenx.exams". Each is also sent to a parent page (postMessage) and as a
 * "tenx:exam-result" DOM event, for the website to store and mark on its server.
 *
 * URL: ?level=Explorer  pre-selects the level · ?paper=Model (or Revision 1, Revision 2) a practice paper
 *      · ?name=Aarav  pre-fills the name · ?review=1  teacher's review
 */
(function () {
  "use strict";

  const C = window.TENX_CONFIG, EXC = C.exams || {}, CERT = C.certificate || {};
  const { Store, Sound, makeCode } = window.TenX;
  const BANK = (window.TENX_EXAMS || {}).m3;
  const PRAC = (window.TENX_EXAMS || {}).m3practice || { levels: {}, version: "" };
  const PAPER_ORDER = ["Revision 1", "Revision 2", "Model"];
  /** The question paper: the final exam (paper "") or a practice paper ("Revision 1", "Revision 2", "Model"). */
  const paperOf = (level, paper) => (paper ? (PRAC.levels[level] || {})[paper] : (BANK.levels || {})[level]) || null;
  const papersOf = (level) => [...Object.keys(PRAC.levels[level] || {}).sort((a, b) => PAPER_ORDER.indexOf(a) - PAPER_ORDER.indexOf(b)),
    ...((BANK.levels || {})[level] ? [""] : [])];
  const paperName = (paper) => paper ? (paper === "Model" ? "Model exam" : paper) : "Final exam";
  const params = new URLSearchParams(location.search);
  const STUDENT = window.TENX_STUDENT && window.TENX_STUDENT.name ? window.TENX_STUDENT : null;
  const app = document.getElementById("app");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DRAFTS = "tenx.exam.drafts", DONE = "tenx.exams";
  const PASS = CERT.passPct ?? 70;
  const PROGRAM_NAME = (CERT.programs && CERT.programs.m3 && CERT.programs.m3.name) || "M³ Genius Program";

  // ---------- answer key (scrambled by tools/build_exams.py) ----------
  const keyCache = {};
  function keyOf(q) {
    if (!q.k) return null;
    if (keyCache[q.id]) return keyCache[q.id];
    const bin = atob(q.k), salt = BANK.salt || PRAC.salt, bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ salt.charCodeAt(i % salt.length);
    return (keyCache[q.id] = JSON.parse(new TextDecoder().decode(bytes)));
  }

  // ---------- marking ----------
  /** "1,300 classes" → {v:1300}; "7 R 32" → {v:7, r:32}; "31/24" or "1 7/24" → {v:1.29…, frac:true};
   *  null when it isn't a number. */
  function parseNum(s) {
    const t0 = String(s ?? "").toLowerCase().replace(/[−–—]/g, "-").replace(/remainder|rem/g, "r")
      .replace(/^\s*(rs\.?|inr)/, "").replace(/[,$₹]/g, "").trim();
    const f = t0.match(/^(-?)\s*(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)(?:\s*[a-z.]+)*$/);
    if (f) {
      if (+f[4] === 0) return null;
      const v = (f[2] ? +f[2] : 0) + (+f[3]) / (+f[4]);
      return { v: f[1] ? -v : v, r: null, frac: true };
    }
    const t = t0.replace(/\s/g, "");
    const m = t.match(/^(-?\d*\.?\d+)(?:r(\d+))?[a-z.²]*$/);
    return m ? { v: parseFloat(m[1]), r: m[2] != null ? parseInt(m[2], 10) : null } : null;
  }
  const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  function numMatch(given, want) {
    const g = parseNum(given), w = parseNum(want);
    if (!g || !w || !near(g.v, w.v)) return false;
    if (w.frac && !g.frac) return false;       // a fraction answer must be written as a fraction (or mixed number)
    return (g.r || 0) === (w.r || 0);
  }
  const words = (s) => String(s ?? "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");
  function lev(a, b) {
    const d = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let prev = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
    }
    return d[b.length];
  }
  /** Words match allowing small spelling slips: 1 letter in 5+, 2 letters in 10+. */
  function wordMatch(given, want) {
    const g = words(given), w = words(want);
    if (!g || !w) return false;
    const tol = w.length >= 10 ? 2 : w.length >= 5 ? 1 : 0;
    return g === w || lev(g, w) <= tol;
  }
  /** "At least 2 parts of the name, any order": each word typed is checked against each part's spellings. */
  function partsMatch(given, key) {
    const typed = String(given).split(/[^A-Za-z\u00C0-\u024F]+/).filter(Boolean);
    const hit = key.parts.filter((alts) => typed.some((t) => alts.some((w) => wordMatch(t, w))));
    return hit.length >= key.need;
  }
  const answered = (q, a) => {
    if (a == null) return false;
    if (q.type === "grid") return q.letters.every((L) => a[L] != null);
    if (q.type === "upload") return a === "done";
    return String(a).trim() !== "";
  };
  /** Marks for one answer: { got, max, auto, ok } (auto: false = waiting for the teacher). */
  function markOne(q, a, attempt) {
    const max = q.marks, tm = attempt && attempt.teacherMarks && attempt.teacherMarks[q.id];
    const ov = attempt && attempt.overrides && attempt.overrides[q.id];
    if (q.type === "teacher" || q.type === "upload") {
      if (!max) return { got: 0, max: 0, auto: false, ok: null, unmarked: false };
      return tm != null ? { got: tm, max, auto: false, ok: tm >= max } : { got: 0, max, auto: false, ok: null, unmarked: true };
    }
    const key = keyOf(q);
    let got = 0;
    if (q.type === "grid") {
      const right = q.letters.filter((L) => a && Number(a[L]) === key.a[L]).length;
      got = Math.round((max * right / q.letters.length) * 100) / 100;
    } else if (answered(q, a)) {
      const all = [key.a, ...(key.ok || [])];
      const ok = q.type === "number" ? all.some((w) => numMatch(a, w))
        : q.type === "mcq" ? all.includes(a)
        : key.parts ? partsMatch(a, key) : all.some((w) => wordMatch(a, w));
      got = ok ? max : 0;
    }
    if (ov === true) got = max; else if (ov === false) got = 0;
    return { got, max, auto: true, ok: got >= max, part: got > 0 && got < max, override: ov != null };
  }
  function score(level, attempt) {
    const qs = paperOf(level, attempt.paper).questions;
    const res = {}, sections = {};
    let got = 0, max = 0, waiting = 0, waitingCount = 0;
    for (const q of qs) {
      const m = markOne(q, attempt.answers[q.id], attempt);
      res[q.id] = m; got += m.got; max += m.max;
      if (m.unmarked) { waiting += m.max; waitingCount++; }
      const s = sections[q.section] || (sections[q.section] = { section: q.section, right: 0, count: 0, got: 0, max: 0, waiting: 0 });
      if (m.max) { s.count++; s.got += m.got; s.max += m.max; if (m.unmarked) s.waiting++; else if (m.ok) s.right++; }
    }
    const pct = max ? Math.round((got / max) * 1000) / 10 : 0;
    return { res, got: Math.round(got * 100) / 100, max, pct, waiting, waitingCount, sections: Object.values(sections) };
  }
  const gradeFor = (pct) => ((CERT.grades || []).find(([min]) => pct >= min) || [null, null])[1];

  // ---------- storage ----------
  const who = (name) => (STUDENT && STUDENT.id ? "id:" + STUDENT.id : "name:" + String(name).trim().toLowerCase());
  const draftKey = (level, name, paper) => paper ? `m3|${level}|${paper}|${who(name)}` : `m3|${level}|${who(name)}`;
  const drafts = () => Store.get(DRAFTS, {});
  const attempts = () => Store.get(DONE, []);
  const saveAttempts = (list) => Store.set(DONE, list);
  const sameChild = (a, level, name, paper = "") => a.level === level && a.program === "m3" && (a.paper || "") === (paper || "") &&
    (STUDENT && STUDENT.id ? a.studentId === STUDENT.id : (a.player || "").trim().toLowerCase() === String(name).trim().toLowerCase());
  const officialOf = (level, name) => attempts().find((a) => sameChild(a, level, name) && a.official);

  const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
  const fmtMins = (sec) => { const m = Math.round(sec / 60); return m < 1 ? "under a minute" : m === 1 ? "1 minute" : m + " minutes"; };
  const fmtTime24 = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  if (!BANK) { app.innerHTML = `<section class="panel">The exam questions did not load.</section>`; return; }
  const LEVELS = [...Object.keys(BANK.levels || {}), ...Object.keys(PRAC.levels).filter((l) => !(BANK.levels || {})[l])];

  // =====================================================================
  // START
  // =====================================================================
  let player = ((STUDENT && STUDENT.name) || params.get("name") || Store.get("tenx.player", "") || "").trim().slice(0, 40);
  let level = LEVELS.includes(params.get("level")) ? params.get("level") : Store.get("tenx.exam.level", LEVELS[0]);
  if (!LEVELS.includes(level)) level = LEVELS[0];
  let paper = params.has("paper") ? params.get("paper") : params.get("level") ? "" : Store.get("tenx.exam.paper", "");
  if (!papersOf(level).includes(paper)) paper = papersOf(level).includes("") ? "" : papersOf(level)[0];

  function showStart() {
    stopClock();
    document.getElementById("subTitle").textContent = PROGRAM_NAME;
    app.innerHTML = `
      <div class="ex-start">
        <section class="panel">
          <span class="tag" id="exTag" style="background:var(--blue)">Final exam</span>
          <h2 class="ex-h2">${esc(PROGRAM_NAME)}</h2>
          <div class="field"><label for="exName">Your name</label>
            <input id="exName" maxlength="40" autocomplete="off" placeholder="Type your name" value="${esc(player)}" ${STUDENT ? "readonly" : ""}></div>
          <div class="field"><label>Your level</label>
            <div class="ex-levels" id="exLevels">${LEVELS.map((l) => `<button type="button" class="ex-level${l === level ? " on" : ""}" data-l="${esc(l)}">${esc(l)}</button>`).join("")}</div></div>
          <div class="field"><label>Paper</label><div class="ex-levels ex-papers" id="exPapers"></div></div>
          <div id="exInfo"></div>
          <div class="actions" id="exGo"></div>
        </section>
        <section class="panel ex-rules">
          <h3>How the exam works</h3>
          <ul>
            <li><b>No time limit.</b> Take your time. The clock only shows how long you've taken.</li>
            <li><b>One question at a time.</b> Use <b>Next</b> and <b>Back</b>, or tap a number to jump.</li>
            <li><b>Not sure?</b> Tap 🚩 to come back to it later.</li>
            <li><b>Your answers save by themselves.</b> If you close the page, you can carry on later.</li>
            <li>Before you hand in, you can check every answer.</li>
            <li><b>Memory questions:</b> remember the list from your workbook, using the technique from class.</li>
            <li><b>Revision tests and the model exam</b> are for practice: take them as often as you like, and see the right answers at the end.</li>
            <li>Your <b>first final exam</b> is your real score. You can take it again later for practice.</li>
          </ul>
        </section>
      </div>
      <p class="ex-teacher"><a href="?review=1">Teacher: review answers</a></p>`;
    const nameInp = $("#exName");
    nameInp.addEventListener("input", () => { player = nameInp.value.trim(); info(); });
    $$("#exLevels .ex-level").forEach((b) => b.addEventListener("click", () => {
      level = b.dataset.l; Store.set("tenx.exam.level", level); Sound.tap();
      $$("#exLevels .ex-level").forEach((x) => x.classList.toggle("on", x === b));
      if (!papersOf(level).includes(paper)) paper = papersOf(level).includes("") ? "" : papersOf(level)[0];
      paperButtons(); info();
    }));
    paperButtons(); info();
  }
  function paperButtons() {
    const box = $("#exPapers");
    box.innerHTML = papersOf(level).map((p) => `<button type="button" class="ex-level${p === paper ? " on" : ""}${p ? "" : " final"}" data-p="${esc(p)}">${p ? "📘 " : "📝 "}${esc(paperName(p))}</button>`).join("");
    $$("button", box).forEach((b) => b.addEventListener("click", () => {
      paper = b.dataset.p; Store.set("tenx.exam.paper", paper); Sound.tap(); paperButtons(); info();
    }));
    const tag = $("#exTag");
    tag.textContent = paper ? "Practice paper" : "Final exam";
    tag.style.background = paper ? "var(--ok)" : "var(--blue)";
  }

  function info() {
    const lv = paperOf(level, paper), qs = lv.questions;
    const marks = qs.reduce((s, q) => s + q.marks, 0);
    const d = player ? drafts()[draftKey(level, player, paper)] : null;
    const off = player && !paper ? officialOf(level, player) : null;
    const done = player && paper ? attempts().filter((a) => sameChild(a, level, player, paper)) : [];
    const best = done.length ? Math.max(...done.map((a) => a.scorePct)) : null;
    $("#exInfo").innerHTML = `
      <div class="ex-facts">
        <div><small>Questions</small><b>${qs.length}</b></div>
        <div><small>Marks</small><b>${marks}</b></div>
        <div><small>Suggested time</small><b>${lv.minutes} min</b></div>
      </div>
      <p class="ex-sections">${lv.sections.map((s) => `<span>${esc(s)}</span>`).join("")}</p>
      ${off ? `<p class="ex-note">You took this exam on <b>${fmtDate(off.finishedAt)}</b>. That is your real score, so this time is <b>practice</b>.</p>` : ""}
      ${paper ? `<p class="ex-note ok">Practice paper: it doesn't count as your exam result, and you'll see the right answers at the end.${done.length ? ` You've taken it <b>${done.length}</b> time${done.length > 1 ? "s" : ""} (best <b>${Math.round(best)}%</b>).` : ""}</p>` : ""}
      ${d ? `<p class="ex-note ok">You have ${paper ? "this paper" : "an exam"} in progress: <b>${Object.keys(d.answers).filter((id) => answered(qs.find((q) => q.id === id) || {}, d.answers[id])).length} of ${qs.length}</b> answered, ${fmtMins(d.activeSec)} so far.</p>` : ""}`;
    $("#exGo").innerHTML = d
      ? `<button class="btn ghost" id="exRestart">Start again</button><button class="btn green" id="exStart">Carry on ▶</button>`
      : `<button class="btn green" id="exStart">${paper ? "Start the practice paper" : "Start the exam"} ▶</button>`;
    $("#exStart").onclick = () => begin(false);
    if (d) $("#exRestart").onclick = () => confirmBox("Start again from question 1? Your answers so far will be cleared.", "Start again", () => begin(true));
  }

  function begin(fresh) {
    const inp = $("#exName");
    player = inp.value.trim();
    if (!player) { inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake"); inp.focus(); Sound.bad(); return; }
    Store.set("tenx.player", player); Store.set("tenx.exam.level", level); Store.set("tenx.exam.paper", paper);
    const all = drafts(), k = draftKey(level, player, paper);
    if (fresh || !all[k]) {
      all[k] = { program: "m3", level, ...(paper ? { paper } : {}), player, studentId: STUDENT ? STUDENT.id || null : null,
        version: paper ? PRAC.version : BANK.version,
        startedAt: new Date().toISOString(), activeSec: 0, current: 0, answers: {}, flags: [] };
      Store.set(DRAFTS, all);
    }
    Sound.tap();
    openExam(k);
  }

  // =====================================================================
  // EXAM
  // =====================================================================
  let D = null, DK = null, QS = [], clock = null, lastTick = 0, saveTimer = null;

  function saveDraft(now) {
    clearTimeout(saveTimer);
    const write = () => { const all = drafts(); all[DK] = D; Store.set(DRAFTS, all); const s = $("#exSaved"); if (s) { s.textContent = "Saved ✓"; s.classList.add("on"); } };
    if (now) write(); else { const s = $("#exSaved"); if (s) { s.textContent = "Saving…"; s.classList.remove("on"); } saveTimer = setTimeout(write, 350); }
  }
  function startClock() {
    stopClock(); lastTick = performance.now();
    clock = setInterval(() => {
      const now = performance.now(), dt = (now - lastTick) / 1000; lastTick = now;
      if (document.visibilityState !== "visible" || !D) return;
      D.activeSec += Math.min(dt, 5);
      const c = $("#exClock"); if (c) c.textContent = fmtTime(D.activeSec);
      if (Math.floor(D.activeSec) % 10 === 0) saveDraft(true);
    }, 1000);
  }
  function stopClock() { if (clock) clearInterval(clock); clock = null; }
  document.addEventListener("visibilitychange", () => { lastTick = performance.now(); if (D && document.visibilityState === "hidden") saveDraft(true); });

  // ---------- no copying the questions (every paper) ----------
  // The sums can't be selected, copied, dragged or long-pressed; anything copied anyway becomes a note.
  // The child's own answer boxes still work as usual.
  const NO_COPY = "Exam question – please work it out yourself 🙂";
  const inAnswer = (t) => !!(t && t.closest && t.closest("input, textarea"));
  const examOpen = () => !!(D && document.querySelector("#exQ"));
  ["copy", "cut"].forEach((ev) => document.addEventListener(ev, (e) => {
    if (!examOpen() || inAnswer(e.target)) return;
    e.preventDefault();
    try { e.clipboardData.setData("text/plain", NO_COPY); } catch (err) { /* ignore */ }
  }));
  ["contextmenu", "dragstart", "selectstart"].forEach((ev) => document.addEventListener(ev, (e) => {
    if (examOpen() && !inAnswer(e.target)) e.preventDefault();
  }));

  // ---------- leaving the exam (final exams only) ----------
  // Switching to another tab, app or window is recorded for the teacher: when, how long, and which question
  // was on screen. It never changes the marks. D.away is saved straight away, so closing the page while
  // away is recorded too (as "closed") when the exam is opened again.
  const watched = () => !!(D && !D.paper && document.querySelector("#exQ"));
  const isAway = () => document.visibilityState === "hidden" || !document.hasFocus();
  function goneAway() {
    if (!watched() || D.away) return;
    D.away = { at: new Date().toISOString(), q: QS[D.current] ? QS[D.current].no : null };
    saveDraft(true);
  }
  function cameBack(closed) {
    if (!D || !D.away) return;
    const sec = Math.round((Date.now() - Date.parse(D.away.at)) / 1000);
    const leave = { at: D.away.at, sec, q: D.away.q, ...(closed ? { closed: true } : {}) };
    delete D.away;
    if (sec >= 1 || closed) {
      (D.leaves = D.leaves || []).push(leave);
      awayMessage(closed);
    }
    saveDraft(true);
  }
  function awayMessage(closed) {
    const old = document.querySelector(".ex-away"); if (old) old.remove();
    const o = document.createElement("div");
    o.className = "rest-modal ex-away"; o.setAttribute("role", "alertdialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = `<div class="rest-card pop"><div class="ex-away-ico">👀</div>
      <p class="ex-confirm">${closed ? "You closed the exam and came back." : "You left the exam."} Your teacher can see this.</p>
      <p class="muted">Stay on this page until you hand in.</p>
      <div class="actions"><button class="btn green">OK, back to my exam</button></div></div>`;
    document.body.appendChild(o);
    o.querySelector("button").addEventListener("click", () => o.remove());
  }
  const checkAway = () => { if (!watched()) return; if (isAway()) goneAway(); else cameBack(false); };
  document.addEventListener("visibilitychange", checkAway);
  window.addEventListener("blur", checkAway);
  window.addEventListener("focus", checkAway);
  window.addEventListener("pagehide", () => { if (watched()) goneAway(); });
  /** "Left the exam 3 times (2 min 10 s) – on Q12, Q18, Q30" for the teacher. */
  function leavesText(att) {
    const L = att.leaves || [];
    if (!L.length) return "";
    const sec = L.reduce((t, x) => t + (x.closed ? 0 : x.sec), 0), closed = L.filter((x) => x.closed).length;
    const qs = [...new Set(L.map((x) => x.q).filter(Boolean))].map((n) => "Q" + n).join(", ");
    const away = L.length - closed;
    return [away ? `Left the exam ${away} time${away > 1 ? "s" : ""} (${fmtSecs(sec)})` : "",
      closed ? `closed it and came back ${closed} time${closed > 1 ? "s" : ""}` : ""].filter(Boolean).join(", ") + (qs ? ` – on ${qs}` : "");
  }
  const fmtSecs = (s) => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? " " + (s % 60) + " s" : ""}`;

  function openExam(k) {
    DK = k; D = drafts()[k];
    if (!paperOf(D.level, D.paper)) { const all = drafts(); delete all[k]; Store.set(DRAFTS, all); return showStart(); }
    QS = paperOf(D.level, D.paper).questions;
    D.current = Math.min(Math.max(0, D.current || 0), QS.length - 1);
    document.getElementById("subTitle").textContent = `${PROGRAM_NAME} · ${D.level}${D.paper ? " · " + paperName(D.paper) : ""}`;
    app.innerHTML = `
      <div class="ex-hud">
        <span class="pill" id="exWhere"></span>
        <span class="pill ex-clock" title="Time taken (no time limit)">⏱ <b id="exClock">${fmtTime(D.activeSec)}</b> <small>· about ${paperOf(D.level, D.paper).minutes} min</small></span>
        <span class="ex-saved on" id="exSaved">Saved ✓</span>
      </div>
      <div class="ex-main">
        <section class="panel ex-q" id="exQ"></section>
        <aside class="panel ex-nav" id="exNav"></aside>
      </div>`;
    startClock();
    showQ();
    if (D.away && !D.paper) cameBack(true);
  }

  function navHtml() {
    const lv = paperOf(D.level, D.paper);
    return lv.sections.map((s) => `<div class="ex-nav-sec"><small>${esc(s)}</small><div>${QS.map((q, i) => q.section !== s ? "" :
      `<button type="button" data-i="${i}" class="${answered(q, D.answers[q.id]) ? "done" : ""}${D.flags.includes(q.id) ? " flag" : ""}${i === D.current ? " cur" : ""}" aria-label="Question ${q.no}">${q.no}</button>`).join("")}</div></div>`).join("")
      + `<button class="btn ex-finish" id="exFinish">Finish &amp; check ✓</button>`;
  }
  function refreshNav() {
    const nav = $("#exNav");
    nav.innerHTML = navHtml();
    $$("button[data-i]", nav).forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
    $("#exFinish").onclick = showReview;
  }
  function go(i) { D.current = Math.max(0, Math.min(QS.length - 1, i)); saveDraft(); showQ(); }

  function setAnswer(q, v) {
    if (v == null || (typeof v === "string" && v.trim() === "")) delete D.answers[q.id]; else D.answers[q.id] = v;
    saveDraft();
    const b = $(`#exNav button[data-i="${D.current}"]`);
    if (b) b.classList.toggle("done", answered(q, D.answers[q.id]));
  }

  function showQ() {
    const q = QS[D.current], a = D.answers[q.id];
    $("#exWhere").textContent = `${q.section} · Question ${q.no} of ${QS.length}`;
    const box = $("#exQ");
    box.innerHTML = `
      <div class="ex-qhead"><span class="ex-num">${q.no}</span><span class="ex-sec">${esc(q.section)}</span>
        <span class="ex-marks">${q.marks ? q.marks + (q.marks === 1 ? " mark" : " marks") : "not marked"}</span></div>
      <div class="ex-body">${bodyHtml(q, a)}</div>
      <div class="ex-foot">
        <button type="button" class="ex-flag${D.flags.includes(q.id) ? " on" : ""}" id="exFlag">🚩 ${D.flags.includes(q.id) ? "Marked to check" : "Check later"}</button>
        <div class="ex-move">
          <button class="btn ghost" id="exPrev" ${D.current === 0 ? "disabled" : ""}>← Back</button>
          ${D.current === QS.length - 1 ? `<button class="btn green" id="exNext">Finish ✓</button>` : `<button class="btn" id="exNext">Next →</button>`}
        </div>
      </div>`;
    wire(q, box);
    $("#exPrev").onclick = () => { Sound.tap(); go(D.current - 1); };
    $("#exNext").onclick = () => { Sound.tap(); if (D.current === QS.length - 1) showReview(); else go(D.current + 1); };
    $("#exFlag").onclick = () => {
      const i = D.flags.indexOf(q.id); if (i >= 0) D.flags.splice(i, 1); else D.flags.push(q.id);
      saveDraft(); Sound.tap(); showQ();
    };
    refreshNav();
    const first = $("input:not([type=checkbox]), textarea", box);
    if (first && matchMedia("(pointer: fine)").matches) first.focus();
    box.scrollIntoView({ block: "nearest" });
  }

  function terms(text) {   // "3 + 6 − 4" → ["3", "+ 6", "− 4"]
    return text.split(/\s(?=[+−-]\s)/).map((t) => t.trim());
  }
  function bodyHtml(q, a) {
    const lead = q.lead ? `<p class="ex-lead">${esc(q.lead)}</p>` : "";
    if (q.type === "number") {
      const box = q.remainder
        ? `<div class="ex-rem"><label>Answer<input class="ex-in num" id="exA" inputmode="numeric" autocomplete="off" value="${esc(String(a || "").split(/\s*R\s*/)[0])}"></label>
           <label>Remainder<input class="ex-in num small" id="exR" inputmode="numeric" autocomplete="off" value="${esc(String(a || "").split(/\s*R\s*/)[1] || "")}"></label></div>
           <p class="ex-hint">Leave the remainder empty if there is none.</p>`
        : `<input class="ex-in num" id="exA" inputmode="decimal" autocomplete="off" placeholder="Answer" value="${esc(a || "")}">`;
      if (q.view === "column") {
        return `${lead}<div class="ex-sum"><div class="ex-col">${terms(q.text).map((t) => `<div>${esc(t)}</div>`).join("")}</div><div class="ex-col-line"></div>${box}</div>`;
      }
      if (q.view === "pictures") {
        return `${lead}<div class="ex-pics">${pegHtml(q.text)}</div><p class="ex-hint">Use the peg pictures you learnt in class.</p><div class="ex-ans">${box}</div>`;
      }
      if (q.view === "word") return `${lead}<p class="ex-word">${esc(q.text)}</p><div class="ex-ans">${box}</div>`;
      return `${lead}<div class="ex-expr">${esc(q.text)} <span>=</span></div><div class="ex-ans">${box}</div>`;
    }
    if (q.type === "mcq") {
      const pic = q.choices.some((c) => c.emoji || c.color || c.img);
      return `${lead}<p class="ex-text">${esc(q.text)}</p>
        ${q.clues ? `<div class="ex-clues">${q.clues.map((c) => `<div>${esc(c)}</div>`).join("")}</div>` : ""}
        ${q.image ? `<img class="ex-img" src="${esc(q.image)}" alt="">` : ""}
        <div class="ex-choices${pic ? " pic" : ""}${q.choices.length > 3 && !pic ? " two" : ""}" role="radiogroup">
        ${q.choices.map((c, i) => `<button type="button" role="radio" aria-checked="${a === c.label}" class="ex-choice${a === c.label ? " on" : ""}" data-v="${esc(c.label)}">
          ${c.img ? `<img class="ex-drawing" src="${esc(c.img)}" alt="">` : ""}${c.emoji ? `<span class="ex-emoji">${c.emoji}</span>` : ""}${c.color && !c.emoji ? `<span class="ex-swatch" style="background:${c.color}"></span>` : ""}
          <span class="ex-clabel">${q.choices.length > 2 && !pic ? `<i>${"ABCDEF"[i]}</i>` : ""}${esc(c.label)}</span></button>`).join("")}</div>`;
    }
    if (q.type === "grid") {
      const v = a || {};
      return `<p class="ex-text">${esc(q.text)}</p>
        <p class="ex-hint">Each row and each column has ${q.values.join(", ").replace(/, (\d+)$/, " and $1")} once. Tap a letter, then its number.</p>
        <div class="ex-grid" style="--n:${q.grid.length}">${q.grid.flat().map((c) => /[A-Z]/.test(c)
          ? `<button type="button" class="ex-cell letter${v[c] != null ? " set" : ""}" data-l="${c}"><small>${c}</small><b>${v[c] ?? ""}</b></button>`
          : `<div class="ex-cell"><b>${esc(c)}</b></div>`).join("")}</div>
        <div class="ex-pick" id="exPick">${q.values.map((n) => `<button type="button" class="btn ghost" data-n="${n}">${n}</button>`).join("")}<button type="button" class="btn ghost" data-n="">⌫</button></div>
        <p class="ex-hint" id="exPickHint">Tap a letter first.</p>`;
    }
    if (q.type === "short") return `<p class="ex-text">${esc(q.text)}</p>${q.image ? `<img class="ex-drawing q" src="${esc(q.image)}" alt="">` : ""}<input class="ex-in" id="exA" autocomplete="off" placeholder="Type your answer" value="${esc(a || "")}">`;
    if (q.type === "fill") {
      const [pre, post] = q.text.split(/_{3,}/);
      return `<p class="ex-text ex-fill">${esc(pre)}<input class="ex-in inline" id="exA" autocomplete="off" aria-label="Missing word" value="${esc(a || "")}">${esc(post || "")}</p>`;
    }
    if (q.type === "upload") {
      return `<p class="ex-text">${esc(q.text)}</p><p class="ex-hint">${esc(q.note || "")}</p>
        <label class="ex-check"><input type="checkbox" id="exDone" ${a === "done" ? "checked" : ""}> I have finished it</label>`;
    }
    return `<p class="ex-text">${esc(q.text)}</p><textarea class="ex-in area" id="exA" rows="4" placeholder="Write your answer">${esc(a || "")}</textarea>
      ${q.marks ? `<p class="ex-hint">Your teacher will mark this answer.</p>` : `<p class="ex-hint">This answer is not marked. Your teacher will read it.</p>`}`;
  }

  function wire(q, box) {
    const enterNext = (e) => { if (e.key === "Enter" && !e.shiftKey && e.target.tagName !== "TEXTAREA") { e.preventDefault(); $("#exNext").click(); } };
    if (q.type === "number" && q.remainder) {
      const A = $("#exA", box), R = $("#exR", box);
      const upd = () => { const x = A.value.trim(), r = R.value.trim(); setAnswer(q, x ? (r ? `${x} R ${r}` : x) : ""); };
      A.addEventListener("input", upd); R.addEventListener("input", upd);
      A.addEventListener("keydown", enterNext); R.addEventListener("keydown", enterNext);
    } else if (["number", "short", "fill", "teacher"].includes(q.type)) {
      const A = $("#exA", box);
      A.addEventListener("input", () => setAnswer(q, A.value));
      A.addEventListener("keydown", enterNext);
    } else if (q.type === "mcq") {
      $$(".ex-choice", box).forEach((b) => b.addEventListener("click", () => {
        Sound.tap(); setAnswer(q, b.dataset.v);
        $$(".ex-choice", box).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); });
      }));
    } else if (q.type === "upload") {
      $("#exDone", box).addEventListener("change", (e) => setAnswer(q, e.target.checked ? "done" : ""));
    } else if (q.type === "grid") {
      let cur = null;
      const cells = $$(".ex-cell.letter", box);
      const pickCell = (c) => { cur = c ? c.dataset.l : null; cells.forEach((x) => x.classList.toggle("cur", x === c)); $("#exPickHint", box).textContent = cur ? `Choose the number for ${cur}.` : "Tap a letter first."; };
      cells.forEach((c) => c.addEventListener("click", () => { Sound.tap(); pickCell(c); }));
      $$("#exPick button", box).forEach((b) => b.addEventListener("click", () => {
        if (!cur) { Sound.bad(); return; }
        const v = Object.assign({}, D.answers[q.id] || {});
        if (b.dataset.n === "") delete v[cur]; else v[cur] = +b.dataset.n;
        setAnswer(q, Object.keys(v).length ? v : null);
        const cell = cells.find((c) => c.dataset.l === cur);
        cell.querySelector("b").textContent = v[cur] ?? ""; cell.classList.toggle("set", v[cur] != null);
        Sound.tap();
        const next = cells.find((c) => (D.answers[q.id] || {})[c.dataset.l] == null);
        pickCell(next || null);
      }));
      pickCell(cells.find((c) => (D.answers[q.id] || {})[c.dataset.l] == null) || null);
    }
  }

  // ---------- review & submit ----------
  function showReview() {
    saveDraft(true);
    const todo = QS.filter((q) => !answered(q, D.answers[q.id])), flagged = QS.filter((q) => D.flags.includes(q.id));
    const chip = (q) => `<button type="button" data-i="${QS.indexOf(q)}">${q.no}</button>`;
    $("#exWhere").textContent = "Check your answers";
    $("#exQ").innerHTML = `
      <h2 class="ex-h2">Ready to hand in?</h2>
      <div class="ex-facts">
        <div><small>Answered</small><b>${QS.length - todo.length} / ${QS.length}</b></div>
        <div><small>Marked to check</small><b>${flagged.length}</b></div>
        <div><small>Time so far</small><b>${fmtTime(D.activeSec)}</b></div>
      </div>
      ${todo.length ? `<div class="ex-list"><h4>Not answered yet</h4><div class="ex-chips">${todo.map(chip).join("")}</div></div>` : `<p class="ex-note ok">Every question has an answer. 👏</p>`}
      ${flagged.length ? `<div class="ex-list"><h4>🚩 You wanted to check these</h4><div class="ex-chips flag">${flagged.map(chip).join("")}</div></div>` : ""}
      <p class="muted">Tap a number to go back to that question. When you hand in, you can't change your answers.</p>
      <div class="actions"><button class="btn ghost" id="exBack">← Back to the questions</button><button class="btn green" id="exSubmit">Hand in my exam ✓</button></div>`;
    $$(".ex-chips button", $("#exQ")).forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
    $("#exBack").onclick = () => go(todo.length ? QS.indexOf(todo[0]) : D.current);
    $("#exSubmit").onclick = () => todo.length
      ? confirmBox(`${todo.length} question${todo.length > 1 ? "s have" : " has"} no answer. Hand in anyway?`, "Hand in", submit)
      : submit();
    refreshNav();
    $$("#exNav button[data-i]").forEach((b) => b.classList.remove("cur"));
  }

  function submit() {
    stopClock();
    if (D.away) cameBack(false);
    const finishedAt = new Date();
    const list = attempts();
    const prior = list.filter((a) => sameChild(a, D.level, D.player, D.paper));
    const official = D.paper ? false : EXC.firstAttemptOfficial === false ? true : !prior.some((a) => a.official);
    const att = {
      type: "tenx:exam-result", schema: 1, configVersion: C.version,
      id: "ex-" + finishedAt.getTime().toString(36) + Math.random().toString(36).slice(2, 6),
      program: "m3", level: D.level, ...(D.paper ? { paper: D.paper } : {}), examVersion: D.paper ? PRAC.version : BANK.version,
      player: D.player, studentId: D.studentId || null,
      official, attempt: prior.length + 1,
      startedAt: D.startedAt, finishedAt: finishedAt.toISOString(), activeSec: Math.round(D.activeSec),
      answers: D.answers, flags: D.flags, teacherMarks: {}, overrides: {},
      ...(D.paper ? {} : { leaves: D.leaves || [] })
    };
    finalize(att);
    list.push(att); saveAttempts(list);
    const all = drafts(); delete all[DK]; Store.set(DRAFTS, all);
    report(att);
    D = null;
    showResult(att);
  }
  /** Recalculates the stored score fields of an attempt. */
  function finalize(att) {
    const s = score(att.level, att);
    Object.assign(att, { marks: s.got, maxMarks: s.max, scorePct: s.pct, waitingMarks: s.waiting, complete: s.waiting === 0,
      grade: s.waiting === 0 && s.pct >= PASS ? gradeFor(s.pct) : null,
      sections: s.sections.map((x) => ({ section: x.section, right: x.right, count: x.count, marks: x.got, max: x.max, waiting: x.waiting })) });
    // Fixed when handed in (score as the child saw it), so the child's screenshot still matches after teacher marking.
    if (!att.code) att.code = makeCode([att.level + (att.paper ? "|" + att.paper : ""), att.player.toLowerCase(), att.scorePct, att.finishedAt, "10x-exam"].join("|"));
    return s;
  }
  function report(att) {
    try { if (window.parent && window.parent !== window) window.parent.postMessage(att, "*"); } catch (e) { /* ignore */ }
    try { document.dispatchEvent(new CustomEvent("tenx:exam-result", { detail: att })); } catch (e) { /* ignore */ }
  }

  function showResult(att) {
    document.getElementById("subTitle").textContent = `${PROGRAM_NAME} · ${att.level}${att.paper ? " · " + paperName(att.paper) : ""}`;
    const col = att.scorePct >= 80 ? "var(--ok)" : att.scorePct >= PASS ? "var(--warn)" : "var(--bad)";
    const off = att.official || att.paper ? null : officialOf(att.level, att.player);
    app.innerHTML = `
      <div class="ex-result">
        <section class="panel ex-card">
          <div class="ex-badge ${att.official ? "off" : "prac"}">${att.official ? "Official result" : att.paper ? "Practice paper" : "Practice"}</div>
          <h2>${esc(att.player)}</h2>
          <p class="muted">${esc(PROGRAM_NAME)} · <b>${esc(att.level)}</b> ${att.paper ? esc(paperName(att.paper).toLowerCase()) : "final exam"}</p>
          <div class="ex-ring" style="--p:${att.scorePct};--c:${col}"><div><b>${Math.round(att.scorePct)}<small>%</small></b><span>${att.marks} / ${att.maxMarks} marks</span></div></div>
          ${att.waitingMarks ? `<p class="ex-note">Your teacher will mark <b>${att.waitingMarks}</b> more mark${att.waitingMarks > 1 ? "s" : ""} of written answers, so your score can still go up.</p>` : ""}
          ${att.official && att.complete ? (att.scorePct >= PASS
            ? `<p class="ex-note ok">🎓 Well done! Grade <b>${esc(att.grade || "")}</b>. Your teacher will send you your certificate.</p>`
            : `<p class="ex-note">You need ${PASS}% for the certificate. Keep practising, and your teacher will help you with the next step. 🌱</p>`) : ""}
          ${!att.official && off ? `<p class="ex-note">This was practice. Your real score is from ${fmtDate(off.finishedAt)}.</p>` : ""}
          <div class="ex-meta"><span>Time taken</span><b>${fmtMins(att.activeSec)}</b><span>Date</span><b>${fmtDate(att.finishedAt)}</b><span>Check code</span><b class="code">${att.code}</b></div>
        </section>
        <section class="panel">
          <h3 class="ex-h3">How you did in each part</h3>
          <table class="ex-table"><thead><tr><th>Part</th><th>Right</th><th>Marks</th></tr></thead><tbody>
            ${att.sections.filter((s) => s.max).map((s) => `<tr><td>${esc(s.section)}</td><td>${s.right} of ${s.count}${s.waiting ? ` <small class="muted">(${s.waiting} for the teacher)</small>` : ""}</td><td>${s.marks} / ${s.max}</td></tr>`).join("")}
          </tbody><tfoot><tr><td>Total</td><td></td><td>${att.marks} / ${att.maxMarks}</td></tr></tfoot></table>
          <p class="muted">📸 Take a screenshot of this page and send it to your teacher.</p>
          <div class="actions"><a class="btn ghost" href="index.html">All games</a><button class="btn" id="exAgain">Practise again ↻</button></div>
        </section>
        ${att.paper ? answersHtml(att) : ""}
      </div>`;
    $("#exAgain").onclick = () => { player = att.player; level = att.level; paper = att.paper || ""; showStart(); };
    if (att.official && att.complete && att.scorePct >= PASS) Sound.win(); else Sound.ok();
  }

  /** Practice papers: every question with the child's answer and the right answer. */
  function answersHtml(att) {
    const P = paperOf(att.level, att.paper), s = score(att.level, att);
    return `<section class="panel ex-answers"><h3 class="ex-h3">The right answers</h3>
      <p class="muted">Look at the ones you got wrong and try them again. ✍️ = your teacher checks it.</p>
      ${P.sections.map((sec) => `<h4 class="ex-ans-sec">${esc(sec)}</h4>${P.questions.filter((q) => q.section === sec).map((q) => {
        const m = s.res[q.id], a = att.answers[q.id];
        const state = !m.max ? "info" : m.unmarked ? "todo" : m.ok ? "ok" : "bad";
        return `<div class="ex-rv-q ${state}"><span class="ex-rv-no">${q.no}</span>
          <div class="ex-rv-txt"><div class="ex-rv-prompt">${promptHtml(q)}</div>
            <div class="ex-rv-ans"><span>You</span><b>${answerText(q, a)}</b><span>Answer</span><b>${keyText(q)}</b></div></div>
          <div class="ex-rv-mark">${m.unmarked ? "✍️" : m.ok ? "✓" : m.max ? "✗" : ""}</div></div>`;
      }).join("")}`).join("")}</section>`;
  }
  /** Peg sums: the arrow (1) and hanger (2) pegs are the school's pictures (⬆️ and [hanger] in the question text). */
  const PEG_IMG = { "⬆️": "assets/exams/peg-arrow.png", "⬆": "assets/exams/peg-arrow.png", "[hanger]": "assets/exams/peg-hanger.png" };
  const pegHtml = (text) => esc(text).replace(/⬆️|⬆|\[hanger\]/g, (m) => `<img class="ex-peg" src="${PEG_IMG[m]}" alt="${m === "[hanger]" ? "hanger" : "arrow"}">`);
  /** A question as it reads in the answer lists, with the peg pictures shown. */
  const promptHtml = (q) => q.view === "pictures" ? (q.lead ? esc(q.lead) + ": " : "") + pegHtml(q.text) : esc(promptText(q));
  const promptText = (q) => (q.lead ? q.lead + ": " : "") + q.text + (q.clues ? " " + q.clues.join(", ") : "") +
    (q.type === "grid" ? " (" + q.grid.map((r) => r.join(" ")).join(" / ") + ")" : "");

  // ---------- small modal ----------
  function confirmBox(text, yes, onYes) {
    const o = document.createElement("div");
    o.className = "rest-modal"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = `<div class="rest-card pop"><p class="ex-confirm">${esc(text)}</p><div class="actions"><button class="btn ghost" data-r="0">Cancel</button><button class="btn green" data-r="1">${esc(yes)}</button></div></div>`;
    document.body.appendChild(o);
    o.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b && e.target !== o) return; o.remove(); if (b && b.dataset.r === "1") onYes(); });
  }

  // =====================================================================
  // TEACHER REVIEW (?review=1)
  // =====================================================================
  function showReviewList() {
    document.getElementById("subTitle").textContent = "Teacher review";
    const list = attempts().slice().sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
    const progress = Object.values(drafts());
    const filter = (Store.get("tenx.exam.filter", "") || "").toLowerCase();
    const shown = list.filter((a) => !filter || a.player.toLowerCase().includes(filter));
    app.innerHTML = `
      <section class="panel">
        <div class="ex-rv-head"><h2 class="ex-h2">Exam results</h2>
          <input id="rvFilter" class="ex-in" placeholder="Find a child" value="${esc(filter)}"></div>
        <p class="muted">Final exams and practice papers taken on this device. Open one to see every answer next to the correct answer, mark the written answers, and make the certificate.</p>
        ${shown.length ? `<div class="ex-scroll"><table class="ex-table rv"><thead><tr><th>Child</th><th>Level</th><th>Date</th><th>Score</th><th>Grade</th><th></th></tr></thead><tbody>
          ${shown.map((a) => `<tr data-id="${a.id}"><td><b>${esc(a.player)}</b></td><td>${esc(a.level)}${a.paper ? ` <small class="muted">${esc(paperName(a.paper))}</small>` : ""}</td><td>${fmtDate(a.finishedAt)}</td>
            <td><b>${Math.round(a.scorePct)}%</b> <small class="muted">${a.marks}/${a.maxMarks}</small></td>
            <td>${a.grade ? esc(a.grade) : a.complete ? (a.scorePct >= PASS ? "–" : `<small class="muted">below ${PASS}%</small>`) : ""}</td>
            <td>${a.official ? `<span class="ex-badge off sm">Official</span>` : `<span class="ex-badge prac sm">${a.paper ? "Practice paper" : "Practice"}</span>`}${a.waitingMarks ? ` <span class="ex-badge todo sm">To mark</span>` : ""}${a.leaves && a.leaves.length ? ` <span class="ex-badge left sm" title="${esc(leavesText(a))}">👀 Left ${a.leaves.length}×</span>` : ""}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="ex-note">No exam results on this device yet.</p>`}
        ${progress.length ? `<h3 class="ex-h3">In progress</h3><p class="muted">${progress.map((d) => `${esc(d.player)} (${esc(d.level)}${d.paper ? " " + esc(paperName(d.paper)) : ""}, ${Object.keys(d.answers).length} answered)`).join(" · ")}</p>` : ""}
        <div class="actions"><a class="btn ghost" href="exam.html">← Exam page</a></div>
      </section>`;
    const f = $("#rvFilter");
    f.addEventListener("input", () => { Store.set("tenx.exam.filter", f.value); const pos = f.selectionStart; showReviewList(); const g = $("#rvFilter"); g.focus(); g.setSelectionRange(pos, pos); });
    $$("tr[data-id]").forEach((tr) => tr.addEventListener("click", () => showAttempt(tr.dataset.id)));
  }

  function answerText(q, a) {
    if (!answered(q, a)) return `<span class="muted">no answer</span>`;
    if (q.type === "grid") return q.letters.map((L) => `${L} ${a[L] ?? "–"}`).join(" · ");
    if (q.type === "upload") return "Finished (shown on paper)";
    return esc(a);
  }
  function keyText(q) {
    const k = keyOf(q);
    if (!k) return `<span class="muted">${q.type === "upload" ? "On paper" : "Teacher marks"}</span>`;
    if (q.type === "grid") return Object.entries(k.a).map(([L, v]) => `${L} ${v}`).join(" · ");
    if (k.parts) return esc(k.a) + ` <small class="muted">(${k.parts.length === 1 ? `any answer with “${esc(k.parts[0][0])}”`
      : `or any ${k.need} of ${k.parts.map((p) => esc(p[0])).join(", ")}, any order`})</small>`;
    return esc(k.a) + (k.ok && k.ok.length ? ` <small class="muted">(also: ${k.ok.map(esc).join(", ")})</small>` : "");
  }

  function showAttempt(id) {
    const list = attempts(), att = list.find((a) => a.id === id);
    if (!att) return showReviewList();
    const P = paperOf(att.level, att.paper);
    if (!P) { app.innerHTML = `<section class="panel"><p class="ex-note">This paper is no longer on the website.</p><button class="btn ghost" id="rvBack">← All results</button></section>`; $("#rvBack").onclick = showReviewList; return; }
    const s = finalize(att);
    const qs = P.questions;
    const versionNote = att.examVersion !== (att.paper ? PRAC.version : BANK.version) ? `<p class="ex-note">The questions have been updated since this exam was taken. Marks use the current answer key.</p>` : "";
    const certOk = att.official && att.complete && att.scorePct >= PASS;
    const certUrl = `certificate.html?${new URLSearchParams({ name: att.player, program: "m3", level: att.level, pct: String(att.scorePct), date: att.finishedAt.slice(0, 10) })}`;
    app.innerHTML = `
      <section class="panel">
        <div class="ex-rv-head"><div><h2 class="ex-h2">${esc(att.player)} · ${esc(att.level)}${att.paper ? " · " + esc(paperName(att.paper)) : ""}</h2>
          <p class="muted">${fmtDate(att.finishedAt)} · ${fmtMins(att.activeSec)} · attempt ${att.attempt} · check code <b class="code">${att.code}</b></p></div>
          <div class="ex-rv-score"><b>${Math.round(att.scorePct)}%</b><small>${att.marks} / ${att.maxMarks} marks</small>${att.grade ? `<span>Grade ${esc(att.grade)}</span>` : ""}</div></div>
        ${versionNote}
        ${att.leaves && att.leaves.length ? `<div class="ex-note ex-left"><b>👀 ${esc(leavesText(att))}</b>
          <ul>${att.leaves.map((x) => `<li>${fmtTime24(x.at)} · ${x.closed ? "closed the exam page and opened it again later" : "away " + fmtSecs(x.sec)}${x.q ? ` · on question ${x.q}` : ""}</li>`).join("")}</ul>
          <small class="muted">Switching to another tab, app or window during the exam. The marks are not changed.</small></div>`
          : !att.paper && att.leaves ? `<p class="ex-note ok">👍 Stayed on the exam page the whole time.</p>` : ""}
        ${att.waitingMarks ? `<p class="ex-note">${s.waitingCount} written answer${s.waitingCount > 1 ? "s" : ""} to mark (${att.waitingMarks} marks). The score is final once they are marked.</p>` : ""}
        <div class="actions ex-rv-actions">
          <button class="btn ghost" id="rvBack">← All results</button>
          ${att.paper ? `<span class="ex-badge prac">Practice paper: no certificate</span>` : `<button class="btn ghost" id="rvOfficial">${att.official ? "Count as practice" : "Make this the official result"}</button>
          ${certOk ? `<a class="btn green" href="${esc(certUrl)}" target="_blank" rel="noopener">🎓 Certificate</a>` : `<button class="btn green" disabled title="${att.official ? (att.complete ? `Below ${PASS}%` : "Mark the written answers first") : "Practice attempts don't get a certificate"}">🎓 Certificate</button>`}`}
        </div>
      </section>
      ${P.sections.map((sec) => `
        <section class="panel ex-rv-sec"><h3 class="ex-h3">${esc(sec)}</h3>
          ${qs.filter((q) => q.section === sec).map((q) => {
            const m = s.res[q.id], a = att.answers[q.id];
            const state = !m.max ? "info" : m.unmarked ? "todo" : m.ok ? "ok" : m.part ? "part" : "bad";
            return `<div class="ex-rv-q ${state}" data-q="${q.id}">
              <span class="ex-rv-no">${q.no}</span>
              <div class="ex-rv-txt"><div class="ex-rv-prompt">${promptHtml(q)}</div>
                <div class="ex-rv-ans"><span>Answer</span><b>${answerText(q, a)}</b><span>Correct</span><b>${keyText(q)}</b></div></div>
              <div class="ex-rv-mark">${m.auto
                ? `<b>${m.got} / ${m.max}</b><button type="button" class="ex-ovr" data-ov="${m.ok ? "0" : "1"}">${m.ok ? "Mark wrong" : "Mark right"}</button>${m.override ? `<button type="button" class="ex-ovr" data-ov="">Undo</button>` : ""}`
                : m.max ? `<label><input type="number" class="ex-in tm" min="0" max="${m.max}" step="0.5" value="${att.teacherMarks[q.id] ?? ""}" placeholder="–"> / ${m.max}</label>` : `<small class="muted">not marked</small>`}</div>
            </div>`;
          }).join("")}
        </section>`).join("")}`;
    const save = () => { const l = attempts(), i = l.findIndex((x) => x.id === att.id); finalize(att); l[i] = att; saveAttempts(l); };
    $("#rvBack").onclick = showReviewList;
    if ($("#rvOfficial")) $("#rvOfficial").onclick = () => {
      const l = attempts();
      const others = l.filter((x) => x.id !== att.id && x.level === att.level && !x.paper && (att.studentId ? x.studentId === att.studentId : x.player.toLowerCase() === att.player.toLowerCase()));
      att.official = !att.official;
      if (att.official) others.forEach((x) => { x.official = false; });
      l.forEach((x, i) => { if (x.id === att.id) l[i] = att; });
      saveAttempts(l); save(); showAttempt(att.id);
    };
    $$(".ex-rv-q").forEach((row) => {
      const qid = row.dataset.q;
      $$(".ex-ovr", row).forEach((b) => b.addEventListener("click", () => {
        if (b.dataset.ov === "") delete att.overrides[qid]; else att.overrides[qid] = b.dataset.ov === "1";
        save(); showAttempt(att.id);
      }));
      const tm = $(".tm", row);
      if (tm) tm.addEventListener("change", () => {
        const max = +tm.max, v = tm.value === "" ? null : Math.max(0, Math.min(max, +tm.value));
        if (v == null) delete att.teacherMarks[qid]; else att.teacherMarks[qid] = v;
        save(); showAttempt(att.id);
      });
    });
  }

  function teacherGate(then) {
    const pin = String(EXC.teacherPin || "");
    if (!pin || sessionStorage.getItem("tenx.exam.teacher") === "1") return then();
    app.innerHTML = `<section class="panel ex-pin"><h2 class="ex-h2">Teacher review</h2><div class="field"><label for="pin">Teacher PIN</label>
      <input id="pin" class="ex-in" type="password" inputmode="numeric" autocomplete="off"></div><button class="btn" id="pinGo">Open</button></section>`;
    const go = () => { if ($("#pin").value === pin) { try { sessionStorage.setItem("tenx.exam.teacher", "1"); } catch (e) { /* ignore */ } then(); } else { Sound.bad(); $("#pin").value = ""; } };
    $("#pinGo").onclick = go; $("#pin").addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  }

  // Test hook: marking functions (used by the automated checks).
  window.__exam = { parseNum, numMatch, wordMatch, keyOf, score, bank: BANK, practice: PRAC, paperOf };

  if (params.get("review")) teacherGate(showReviewList); else showStart();
})();
