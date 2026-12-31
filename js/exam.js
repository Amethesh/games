/*
 * The 10X School — Final exam and practice papers (exam.html).
 *
 * Papers:  for each level, the final exam and the practice papers (revision tests 1 and 2, model exam). Practice
 *          papers never count as the official result and show the correct answers at the end; the final never does.
 *
 * Child:   choose the level → answer at their own pace (no time limit, time taken is recorded) → review → submit
 *          → score and right answers per section. The final exam only starts once a teacher has opened it
 *          (Weekly progress → the child → Open the final exam), and closes again when it is handed in.
 * Teacher: every attempt of their students, each answer next to the correct one, marks for open answers,
 *          "mark right" overrides, official/practice, and the certificate.
 *
 * The questions come from the exams Edge Function (supabase/functions/exams), which also marks the papers: the
 * answer key is never sent for a final exam. While a child works, the answers are saved on the device at once and
 * in the database a moment later, so they can carry on after closing the page, also on another device.
 *
 * URL: ?level=Explorer  pre-selects the level · ?paper=Model (or Revision 1, Revision 2) a practice paper
 *      · ?student=S1001  (teachers) only this student's results
 */
(function () {
  "use strict";

  const C = window.TENX_CONFIG, CERT = C.certificate || {};
  const { Store, Sound } = window.TenX, TenX = window.TenX, UI = window.TenXUI;
  const App = window.TenXApp, sb = App.sb;
  // From the server: every paper's facts, what is open for this child, what they have in progress and have done.
  let PAPERS = {}, OPEN = [], DRAFTS = [], DONE = [];
  const infoOf = (level, paper) => (PAPERS[level] || {})[paper] || null;
  const papersOf = (level) => Object.keys(PAPERS[level] || {});
  const paperName = (paper) => paper ? (paper === "Model" ? "Model exam" : paper) : "Final exam";
  const params = new URLSearchParams(location.search);
  const app = document.getElementById("app");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COPY = "tenx.exam.copy";   // the paper in progress, as last typed on this device
  const PASS = CERT.passPct ?? 70;
  const PROGRAM_NAME = (CERT.programs && CERT.programs.m3 && CERT.programs.m3.name) || "M³ Genius Program";

  const answered = (q, a) => {
    if (a == null) return false;
    if (q.type === "grid") return q.letters.every((L) => a[L] != null);
    if (q.type === "upload") return a === "done";
    return String(a).trim() !== "";
  };
  /** An attempt as the server sends it → the names used here. */
  const toAtt = (a) => ({ id: a.id, studentId: a.student_id, player: a.player, level: a.level, paper: a.paper, examVersion: a.exam_version, official: a.official,
    attempt: a.attempt, finishedAt: a.finished_at, activeSec: a.active_sec, answers: a.answers || {}, teacherMarks: a.teacher_marks || {}, leaves: a.leaves || [],
    marks: +a.marks, maxMarks: +a.max_marks, scorePct: +a.score_pct, waitingMarks: +a.waiting_marks, complete: +a.waiting_marks === 0, grade: a.grade, sections: a.sections || [], code: a.code });
  const officialOf = (level) => DONE.find((a) => a.level === level && a.official);
  async function overview() {
    const o = await App.call("exams", { action: "overview" });
    PAPERS = o.papers; OPEN = o.open || []; DRAFTS = o.drafts || []; DONE = (o.done || []).map(toAtt);
  }
  /** Shows what went wrong, with a way to try again. */
  function trouble(e, again) {
    app.innerHTML = `<section class="panel"><p class="ex-note">${esc(e.message)}</p><div class="actions"><a class="btn ghost" href="index.html">All games</a><button class="btn" id="exRetry">Try again</button></div></section>`;
    $("#exRetry").onclick = again;
  }

  const fmtTime = (sec) => { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); };
  const fmtMins = (sec) => { const m = Math.round(sec / 60); return m < 1 ? "under a minute" : m === 1 ? "1 minute" : m + " minutes"; };
  const fmtTime24 = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  // =====================================================================
  // START
  // =====================================================================
  const player = App.me.full_name;
  let level = "", paper = "";
  function firstChoice() {
    const LEVELS = Object.keys(PAPERS);
    level = [params.get("level"), Store.get("tenx.exam.level", ""), App.me.level].find((l) => LEVELS.includes(l)) || LEVELS[0];
    paper = params.has("paper") ? params.get("paper") : params.get("level") ? "" : Store.get("tenx.exam.paper", "Revision 1");
    if (!papersOf(level).includes(paper)) paper = papersOf(level)[0];
  }

  /** The title in the top bar (seen while a paper is open; read aloud by screen readers on the other screens). */
  function heading(title, small) {
    document.querySelector(".topbar .title h1").textContent = title;
    document.getElementById("subTitle").textContent = small;
  }

  function showStart() {
    stopClock(); TenX.bar();
    heading("Exams", PROGRAM_NAME);
    app.innerHTML = `
      <div class="intro">
        <section class="panel">
          <div class="scene band"><div><span class="tag" id="exTag">Final exam</span><h2 class="ex-h2">${esc(PROGRAM_NAME)}</h2></div>${TenXApp.tenex("think")}</div>
          <div id="exLevels">${TenX.milestones({ key: "level", title: "Your level", icon: "level", options: Object.keys(PAPERS).map((l) => [l, esc(l)]), value: level })}</div>
          <div class="set"><div class="set-h">${UI("exam")}<span>Which paper</span></div><div class="ex-papers" id="exPapers"></div></div>
        </section>
        <div class="side">
          <section class="panel go"><div class="actions" id="exGo"></div><div id="exInfo"></div></section>
          <section class="panel ex-rules">
            <h3>How the exam works</h3>
            <ul>
              <li>${UI("clock")}<span><b>No time limit.</b> The clock only shows how long you've taken.</span></li>
              <li>${UI("tick")}<span><b>Your answers save by themselves.</b> If you close the page, you can carry on later.</span></li>
              <li>${UI("target")}<span><b>Not sure?</b> Tap “Check later” and come back to it before you hand in.</span></li>
              <li>${UI("again")}<span><b>Revision and model papers are practice.</b> Take them as often as you like, and see the right answers at the end.</span></li>
              <li>${UI("ready")}<span><b>The final exam</b> opens when your teacher says you are ready. Your <b>first</b> one is your real score.</span></li>
              <li>${UI("working")}<span><b>Memory questions:</b> remember the list from your workbook, using the technique from class.</span></li>
            </ul>
          </section>
        </div>
      </div>
      ${DONE.length ? `<section class="panel ex-mine"><h3 class="ex-h3">Papers you have done</h3><div class="ex-chips">${DONE.slice(0, 12).map((a) => `<button type="button" data-id="${a.id}">${esc(a.level)} · ${esc(paperName(a.paper))} · <b>${Math.round(a.scorePct)}%</b></button>`).join("")}</div></section>` : ""}`;
    $$(".ex-mine button").forEach((b) => b.addEventListener("click", () => openDone(b.dataset.id)));
    TenX.onChoice($("#exLevels"), (key, v) => {
      level = v; Store.set("tenx.exam.level", level);
      if (!papersOf(level).includes(paper)) paper = papersOf(level)[0];
      paperButtons(); info();
    });
    paperButtons(); info();
  }
  function paperButtons() {
    const box = $("#exPapers");
    box.innerHTML = papersOf(level).map((p) => {
      const done = DONE.filter((a) => a.level === level && a.paper === p), best = done.length ? Math.round(Math.max(...done.map((a) => a.scorePct))) : null;
      const say = !p && !OPEN.includes(level) && !done.length ? "Not open yet" : best != null ? `${p ? "Best" : "Your score"} ${best}%` : p ? "Practice" : "Ready for you";
      return `<button type="button" class="ex-paper" aria-pressed="${p === paper}" data-p="${esc(p)}">${UI(!p ? (say === "Not open yet" ? "lock" : "ready") : p === "Model" ? "exam" : "again")}<b>${esc(paperName(p))}</b><small>${say}</small></button>`;
    }).join("");
    $$("button", box).forEach((b) => b.addEventListener("click", () => {
      paper = b.dataset.p; Store.set("tenx.exam.paper", paper); Sound.tap(); paperButtons(); info();
    }));
    const tag = $("#exTag");
    tag.textContent = paper ? "Practice paper" : "Final exam";
  }

  function info() {
    const lv = infoOf(level, paper);
    const d = DRAFTS.find((x) => x.level === level && x.paper === paper) || null;
    const off = paper ? null : officialOf(level), open = !!paper || OPEN.includes(level);
    const done = paper ? DONE.filter((a) => a.level === level && a.paper === paper) : [];
    const best = done.length ? Math.max(...done.map((a) => a.scorePct)) : null;
    $("#exInfo").innerHTML = `
      <div class="facts">${TenX.fact("list", "Questions", lv.questions)}${TenX.fact("star", "Marks", lv.marks)}${TenX.fact("clock", "About", `${lv.minutes} min`)}</div>
      <p class="ex-sections">${lv.sections.map((s) => `<span>${esc(s)}</span>`).join("")}</p>
      ${off ? `<p class="ex-note">You took this exam on <b>${fmtDate(off.finishedAt)}</b>. That is your real score${open ? ", so this time is <b>practice</b>" : ""}.</p>` : ""}
      ${open ? "" : `<p class="ex-note">Your teacher opens the final exam when you are ready. Until then, practise with the revision tests and the model exam.</p>`}
      ${paper ? `<p class="ex-note ok">Practice paper: it doesn't count as your exam result, and you'll see the right answers at the end.${done.length ? ` You've taken it <b>${done.length}</b> time${done.length > 1 ? "s" : ""} (best <b>${Math.round(best)}%</b>).` : ""}</p>` : ""}
      ${d ? `<p class="ex-note ok">You have ${paper ? "this paper" : "an exam"} in progress: <b>${d.answered} of ${lv.questions}</b> answered, ${fmtMins(d.active_sec)} so far.</p>` : ""}`;
    $("#exGo").innerHTML = !open ? `<button class="btn green" disabled>${UI("lock")}Not open yet</button>` : d
      ? `<button class="btn green" id="exStart">${UI("play")}Carry on</button><button class="btn ghost" id="exRestart">Start again</button>`
      : `<button class="btn green" id="exStart">${UI("play")}${paper ? "Start this paper" : "Start the exam"}</button>`;
    if (!open) return;
    $("#exStart").onclick = () => begin(false);
    if (d) $("#exRestart").onclick = () => confirmBox("Start again from question 1? Your answers so far will be cleared.", "Start again", () => begin(true));
  }

  async function begin(fresh) {
    Store.set("tenx.exam.level", level); Store.set("tenx.exam.paper", paper);
    Sound.tap();
    $$("#exGo button").forEach((b) => { b.disabled = true; });
    try {
      openExam(await App.call("exams", { action: "start", level, paper, fresh }), fresh);
    } catch (e) { info(); $("#exInfo").insertAdjacentHTML("beforeend", `<p class="ex-note">${esc(e.message)}</p>`); }
  }
  async function openDone(id) {
    try { const r = await App.call("exams", { action: "view", attempt_id: id }); showResult(toAtt(r.attempt), r); } catch (e) { trouble(e, () => location.reload()); }
  }

  // =====================================================================
  // EXAM
  // =====================================================================
  let D = null, P = null, QS = [], clock = null, lastTick = 0, saveTimer = null, sendTimer = null, lastSent = 0, dirty = false;

  const savedText = (text, on) => { const s = $("#exSaved"); if (s) { s.textContent = text; s.classList.toggle("on", !!on); } };
  /** Keeps the paper on this device at once, and sends it to the database after a short pause in typing. */
  function saveDraft(now) {
    clearTimeout(saveTimer);
    const write = () => { D.savedAt = Date.now(); dirty = true; Store.set(COPY, D); clearTimeout(sendTimer); sendTimer = setTimeout(sendDraft, now === "send" ? 0 : Date.now() - lastSent > 10000 ? 300 : 2500); };
    if (now) write(); else { savedText("Saving…"); saveTimer = setTimeout(write, 350); }
  }
  async function sendDraft() {
    if (!D || !dirty) return;
    const d = D; dirty = false; lastSent = Date.now();
    const { answers, flags, current, leaves, away, savedAt } = d;
    const { error } = await sb.from("exam_attempts").update({ draft: { answers, flags, current, leaves, ...(away ? { away } : {}), savedAt }, active_sec: Math.min(604800, Math.round(d.activeSec)) }).eq("id", d.id);
    if (D !== d) return;
    if (error) { dirty = true; savedText("Saved on this device"); clearTimeout(sendTimer); sendTimer = setTimeout(sendDraft, 10000); } else if (!dirty) savedText("Saved ✓", true);
  }
  function startClock() {
    stopClock(); lastTick = performance.now();
    clock = setInterval(() => {
      const now = performance.now(), dt = (now - lastTick) / 1000; lastTick = now;
      if (document.visibilityState !== "visible" || !D) return;
      D.activeSec += Math.min(dt, 5);
      const c = $("#exClock"); if (c) c.textContent = fmtTime(D.activeSec);
      if (Math.floor(D.activeSec) % 20 === 0) saveDraft(true);
    }, 1000);
  }
  function stopClock() { if (clock) clearInterval(clock); clock = null; }
  document.addEventListener("visibilitychange", () => { lastTick = performance.now(); if (D && document.visibilityState === "hidden") saveDraft("send"); });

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
    saveDraft("send");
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
    o.innerHTML = `<div class="rest-card pop"><div class="ex-away-ico">${TenXApp.tenex("oops")}</div>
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

  function openExam({ attempt: a, paper: questions }, fresh) {
    const mine = Store.get(COPY, null), theirs = a.draft || {};
    // the newer of the two copies: this device's (typed while the connection was down) or the database's
    const from = !fresh && mine && mine.id === a.id && (mine.savedAt || 0) > (theirs.savedAt || 0) ? mine : { ...theirs, activeSec: a.active_sec };
    D = { answers: {}, flags: [], leaves: [], ...from, id: a.id, level: a.level, paper: a.paper, activeSec: from.activeSec || 0 };
    P = questions; QS = P.questions;
    D.current = Math.min(Math.max(0, D.current || 0), QS.length - 1);
    heading(paperName(D.paper), D.level);
    app.innerHTML = `
      <div class="ex-hud">
        <span class="pill" id="exWhere"></span>
        <span class="pill ex-clock" title="Time taken (no time limit)">${UI("clock")}<b id="exClock">${fmtTime(D.activeSec)}</b> <small>· about ${P.minutes} min</small></span>
        <span class="ex-saved on" id="exSaved">Saved ✓</span>
      </div>
      <div class="ex-main">
        <section class="panel ex-q" id="exQ"></section>
        <aside class="panel ex-nav" id="exNav"></aside>
      </div>`;
    TenX.bar({ back: () => leave("exam.html"), playing: true });
    startClock();
    showQ();
    if (D.away && !D.paper) cameBack(true);
  }

  /** Back or Home during a paper: ask first. The paper carries on from the same place later. */
  function leave(to) {
    confirmBox(`Stop for now? Your answers are saved, and you can carry on later.${D.paper ? "" : " Your teacher can see that you left the exam."}`, "Stop for now", async () => {
      saveDraft("send");
      await Promise.race([sendDraft(), new Promise((r) => setTimeout(r, 2500))]);
      location.href = to;
    });
  }
  document.querySelector(".topbar").addEventListener("click", (e) => { const a = e.target.closest("a"); if (a && examOpen()) { e.preventDefault(); leave(a.href); } });

  function navHtml() {
    return P.sections.map((s) => `<div class="ex-nav-sec"><small>${esc(s)}</small><div>${QS.map((q, i) => q.section !== s ? "" :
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
        <button type="button" class="ex-flag${D.flags.includes(q.id) ? " on" : ""}" id="exFlag">${UI("target")}${D.flags.includes(q.id) ? "Marked to check" : "Check later"}</button>
        <div class="ex-move">
          <button class="btn ghost" id="exPrev" ${D.current === 0 ? "disabled" : ""}>Previous</button>
          ${D.current === QS.length - 1 ? `<button class="btn green" id="exNext">Finish ✓</button>` : `<button class="btn" id="exNext">Next</button>`}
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
      ${flagged.length ? `<div class="ex-list"><h4>You wanted to check these</h4><div class="ex-chips flag">${flagged.map(chip).join("")}</div></div>` : ""}
      <p class="muted">Tap a number to go back to that question. When you hand in, you can't change your answers.</p>
      <div class="actions"><button class="btn ghost" id="exBack">Back to the questions</button><button class="btn green" id="exSubmit">Hand in my exam ✓</button></div>`;
    $$(".ex-chips button", $("#exQ")).forEach((b) => b.addEventListener("click", () => go(+b.dataset.i)));
    $("#exBack").onclick = () => go(todo.length ? QS.indexOf(todo[0]) : D.current);
    $("#exSubmit").onclick = () => todo.length
      ? confirmBox(`${todo.length} question${todo.length > 1 ? "s have" : " has"} no answer. Hand in anyway?`, "Hand in", submit)
      : submit();
    refreshNav();
    $$("#exNav button[data-i]").forEach((b) => b.classList.remove("cur"));
  }

  async function submit() {
    stopClock(); clearTimeout(saveTimer); clearTimeout(sendTimer);
    if (D.away) cameBack(false);
    clearTimeout(sendTimer);
    const btn = $("#exSubmit"); if (btn) { btn.disabled = true; btn.textContent = "Handing in…"; }
    D.savedAt = Date.now(); Store.set(COPY, D);
    const whole = QS.every((q) => answered(q, D.answers[q.id]));   // every question has an answer
    try {
      const r = await App.call("exams", { action: "submit", attempt_id: D.id, draft: D });
      D = null; App.store.del(COPY);
      showResult(toAtt(r.attempt), r, { whole });
      overview().catch(() => {});
    } catch (e) {
      startClock();
      if (btn) { btn.disabled = false; btn.textContent = "Hand in my exam ✓"; }
      const old = $("#exFail"); if (old) old.remove();
      $("#exQ").insertAdjacentHTML("beforeend", `<p class="ex-note" id="exFail" role="alert">Not handed in yet: ${esc(e.message)} Your answers are safe on this device.</p>`);
    }
  }

  /** `more`: for practice papers the questions, the right answers (keys) and the marks per question (res). */
  /** fresh = { whole } when just handed in (whole: nothing left out): Tenex says something. */
  function showResult(att, more, fresh) {
    const papers = async () => { level = att.level; paper = att.paper || ""; try { await overview(); showStart(); } catch (e) { trouble(e, () => location.reload()); } };
    TenX.bar({ back: papers }); scrollTo(0, 0);
    heading(paperName(att.paper), att.level);
    const col = att.scorePct >= PASS ? "var(--leaf)" : "var(--sun)";
    const off = att.official || att.paper ? null : officialOf(att.level);
    const passed = att.scorePct >= PASS, official = att.official && att.complete && passed,
      kind = !fresh ? "" : official ? "passed" : fresh.whole ? "paper" : att.official ? "" : passed ? "great" : "keep",
      line = kind ? TenX.lineFor(kind) : null;
    app.innerHTML = `
      <div class="ex-result">
        <section class="panel ex-card">
          <div class="ex-badge ${att.official ? "off" : "prac"}">${att.official ? "Official result" : att.paper ? "Practice paper" : "Practice"}</div>
          <h2>${esc(att.player)}</h2>
          <p class="muted">${esc(PROGRAM_NAME)} · <b>${esc(att.level)}</b> ${att.paper ? esc(paperName(att.paper).toLowerCase()) : "final exam"}</p>
          <div class="score-row">${TenXApp.tenex(passed ? (official ? "trophy" : "clap") : "thumbs")}<div class="ex-ring" style="--p:${att.scorePct};--c:${col}"><div><b>${Math.round(att.scorePct)}<small>%</small></b><span>${att.marks} / ${att.maxMarks} marks</span></div></div></div>
          ${line ? TenX.bubble(line) : ""}
          ${att.waitingMarks ? `<p class="ex-note">Your teacher will mark <b>${att.waitingMarks}</b> more mark${att.waitingMarks > 1 ? "s" : ""} of written answers, so your score can still go up.</p>` : ""}
          ${att.official && att.complete ? (att.scorePct >= PASS
            ? `<p class="ex-note ok">🎓 Well done! Grade <b>${esc(att.grade || "")}</b>. Your teacher will send you your certificate.</p>`
            : `<p class="ex-note">You need ${PASS}% for the certificate. Keep practising, and your teacher will help you with the next step. 🌱</p>`) : ""}
          ${!att.official && off ? `<p class="ex-note">This was practice. Your real score is from ${fmtDate(off.finishedAt)}.</p>` : ""}
          <div class="ex-meta"><span>Time taken</span><b>${fmtMins(att.activeSec)}</b><span>Date</span><b>${fmtDate(att.finishedAt)}</b><span>Check code</span><b class="code">${att.code}</b></div>
        </section>
        <section class="panel next">
          <div class="actions"><button class="btn green" id="exAgain">${UI("exam")}All papers</button><a class="btn ghost" href="index.html">${UI("home")}All games</a></div>
          <h3>How you did in each part</h3>
          <ul class="parts">${att.sections.filter((x) => x.max).map((x) => `<li><span>${esc(x.section)}</span><b>${x.marks} / ${x.max}</b><i style="--v:${Math.round((x.marks / x.max) * 100)}%"></i>${x.waiting ? `<small>${x.waiting} for your teacher to mark</small>` : ""}</li>`).join("")}</ul>
          <p class="save-note ok">✓ Saved. Your teacher can see it.</p>
        </section>
        ${more && more.keys ? answersHtml(att, more) : ""}
      </div>`;
    $("#exAgain").onclick = papers;
    if (att.official && att.complete && att.scorePct >= PASS) Sound.win(); else Sound.ok();
    if (line) Sound.say(line.id, 0.6);
  }

  /** Practice papers: every question with the child's answer and the right answer. */
  function answersHtml(att, { paper: P, keys, res }) {
    const rows = P.questions.map((q) => {
      const m = res[q.id], a = att.answers[q.id];
      const state = !m.max ? "info" : m.unmarked ? "todo" : m.ok ? "ok" : "bad";
      return `<li class="ex-rv-q ${state}"><span class="ex-rv-no">${q.no}</span>
          <div class="ex-rv-txt"><div class="ex-rv-prompt">${promptHtml(q)}</div>
            <div class="ex-rv-ans"><span>You</span><b>${answerText(q, a)}</b><span>Answer</span><b>${keyText(q, keys[q.id])}</b></div></div>
          <div class="ex-rv-mark">${m.unmarked ? "✍️" : m.ok ? UI("tick") : m.max ? UI("cancel") : ""}</div></li>`;
    });
    return `<section class="panel ex-answers"><h3 class="ex-h3">The right answers</h3>
      <p class="muted">Look at the ones you got wrong and try them again.${P.questions.some((q) => res[q.id].unmarked) ? " ✍️ = your teacher checks it." : ""}</p>
      ${TenX.folded(rows, "answers")}</section>`;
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
  const PAGE = 50;
  const RV = { name: "", todo: false, page: 0, student: null };
  async function showReviewList() {
    heading("Exams", "Teacher review");
    let q = sb.from("exam_attempts").select("id, student_id, player, level, paper, exam_version, official, attempt, finished_at, active_sec, leaves, marks, max_marks, score_pct, waiting_marks, grade, code", { count: "exact" })
      .eq("status", "handed_in").order("finished_at", { ascending: false }).range(RV.page * PAGE, RV.page * PAGE + PAGE - 1);
    if (RV.student) q = q.eq("student_id", RV.student.id);
    if (RV.name.trim()) q = q.ilike("player", `%${RV.name.trim().replace(/[%_\\]/g, "\\$&")}%`);
    if (RV.todo) q = q.gt("waiting_marks", 0);
    let working = sb.from("exam_attempts").select("player, level, paper").eq("status", "in_progress").order("started_at", { ascending: false }).limit(30);
    if (RV.student) working = working.eq("student_id", RV.student.id);
    const mine = (showReviewList.n = (showReviewList.n || 0) + 1);
    let shown, total, progress;
    try { const [a, b] = await Promise.all([q, working]); shown = App.must(a).map(toAtt); total = a.count || 0; progress = App.must(b); } catch (e) { return trouble(e, showReviewList); }
    if (mine !== showReviewList.n) return;   // a newer search is on its way
    app.innerHTML = `
      <section class="panel">
        <div class="ex-rv-head"><h2 class="ex-h2">Exam results${RV.student ? ` · ${esc(RV.student.full_name)}` : ""}</h2>
          ${RV.student ? `<button class="btn ghost small" id="rvAll">Show all children</button>` : `<input id="rvFilter" class="ex-in" placeholder="Find a child" value="${esc(RV.name)}">`}</div>
        <p class="muted">Open one to see every answer next to the correct answer, mark the written answers, and make the certificate. To open a final exam for a child, go to <a href="dashboard.html">Weekly progress</a> and choose the child.</p>
        <label class="ex-todo"><input type="checkbox" id="rvTodo" ${RV.todo ? "checked" : ""}> Only papers with answers to mark</label>
        ${shown.length ? `<div class="ex-scroll"><table class="ex-table rv"><thead><tr><th>Child</th><th>Level</th><th>Date</th><th>Score</th><th>Grade</th><th></th></tr></thead><tbody>
          ${shown.map((a) => `<tr data-id="${a.id}" tabindex="0"><td><b>${esc(a.player)}</b></td><td>${esc(a.level)}${a.paper ? ` <small class="muted">${esc(paperName(a.paper))}</small>` : ""}</td><td>${fmtDate(a.finishedAt)}</td>
            <td><b>${Math.round(a.scorePct)}%</b> <small class="muted">${a.marks}/${a.maxMarks}</small></td>
            <td>${a.grade ? esc(a.grade) : a.complete ? (a.scorePct >= PASS ? "–" : `<small class="muted">below ${PASS}%</small>`) : ""}</td>
            <td>${a.official ? `<span class="ex-badge off sm">Official</span>` : `<span class="ex-badge prac sm">${a.paper ? "Practice paper" : "Practice"}</span>`}${a.waitingMarks ? ` <span class="ex-badge todo sm">To mark</span>` : ""}${a.leaves.length ? ` <span class="ex-badge left sm" title="${esc(leavesText(a))}">👀 Left ${a.leaves.length}×</span>` : ""}</td></tr>`).join("")}
          </tbody></table></div>` : `<p class="ex-note">${RV.name || RV.todo ? "Nothing found." : "No exam results yet."}</p>`}
        ${total > PAGE ? `<div class="actions"><button class="btn ghost" id="rvPrev" ${RV.page ? "" : "disabled"}>← Newer</button><span class="muted">${RV.page * PAGE + 1}–${Math.min(total, (RV.page + 1) * PAGE)} of ${total}</span><button class="btn ghost" id="rvNext" ${(RV.page + 1) * PAGE < total ? "" : "disabled"}>Older →</button></div>` : ""}
        ${progress.length ? `<h3 class="ex-h3">In progress</h3><p class="muted">${progress.map((d) => `${esc(d.player)} (${esc(d.level)} ${esc(paperName(d.paper).toLowerCase())})`).join(" · ")}</p>` : ""}
      </section>`;
    const f = $("#rvFilter");
    if (f) f.addEventListener("input", () => { clearTimeout(f.t); f.t = setTimeout(async () => { const pos = f.selectionStart; RV.name = f.value; RV.page = 0; await showReviewList(); const g = $("#rvFilter"); if (g) { g.focus(); g.setSelectionRange(pos, pos); } }, 350); });
    if ($("#rvAll")) $("#rvAll").onclick = () => { RV.student = null; RV.page = 0; showReviewList(); };
    $("#rvTodo").onchange = (e) => { RV.todo = e.target.checked; RV.page = 0; showReviewList(); };
    if ($("#rvPrev")) { $("#rvPrev").onclick = () => { RV.page--; showReviewList(); }; $("#rvNext").onclick = () => { RV.page++; showReviewList(); }; }
    $$("tr[data-id]").forEach((tr) => { tr.addEventListener("click", () => openAttempt(tr.dataset.id)); tr.addEventListener("keydown", (e) => { if (e.key === "Enter") openAttempt(tr.dataset.id); }); });
  }
  async function openAttempt(id) {
    try { showAttempt(await App.call("exams", { action: "view", attempt_id: id })); window.scrollTo(0, 0); } catch (e) { trouble(e, () => openAttempt(id)); }
  }

  function answerText(q, a) {
    if (!answered(q, a)) return `<span class="muted">no answer</span>`;
    if (q.type === "grid") return q.letters.map((L) => `${L} ${a[L] ?? "–"}`).join(" · ");
    if (q.type === "upload") return "Finished (shown on paper)";
    return esc(a);
  }
  function keyText(q, k) {
    if (!k) return `<span class="muted">${q.type === "upload" ? "On paper" : "Teacher marks"}</span>`;
    if (q.type === "grid") return Object.entries(k.a).map(([L, v]) => `${L} ${v}`).join(" · ");
    if (k.parts) return esc(k.a) + ` <small class="muted">(${k.parts.length === 1 ? `any answer with “${esc(k.parts[0][0])}”`
      : `or any ${k.need} of ${k.parts.map((p) => esc(p[0])).join(", ")}, any order`})</small>`;
    return esc(k.a) + (k.ok && k.ok.length ? ` <small class="muted">(also: ${k.ok.map(esc).join(", ")})</small>` : "");
  }

  function showAttempt(r) {
    const att = toAtt(r.attempt), P = r.paper;
    if (!P) { app.innerHTML = `<section class="panel"><p class="ex-note">This paper is no longer on the website.</p><button class="btn ghost" id="rvBack">← All results</button></section>`; $("#rvBack").onclick = showReviewList; return; }
    const { keys, res } = r, qs = P.questions;
    const versionNote = att.examVersion !== r.current_version ? `<p class="ex-note">The questions have been updated since this exam was taken. Marks use the current answer key.</p>` : "";
    const certOk = att.official && att.complete && att.scorePct >= PASS;
    const certUrl = `certificate.html?${new URLSearchParams({ student: att.studentId, name: att.player, program: "m3", level: att.level, pct: String(att.scorePct), date: att.finishedAt.slice(0, 10) })}`;
    app.innerHTML = `
      <section class="panel">
        <div class="ex-rv-head"><div><h2 class="ex-h2">${esc(att.player)} · ${esc(att.level)}${att.paper ? " · " + esc(paperName(att.paper)) : ""}</h2>
          <p class="muted">${fmtDate(att.finishedAt)} · ${fmtMins(att.activeSec)} · attempt ${att.attempt} · check code <b class="code">${att.code}</b></p></div>
          <div class="ex-rv-score"><b>${Math.round(att.scorePct)}%</b><small>${att.marks} / ${att.maxMarks} marks</small>${att.grade ? `<span>Grade ${esc(att.grade)}</span>` : ""}</div></div>
        ${versionNote}
        ${att.leaves && att.leaves.length ? `<div class="ex-note ex-left"><b>👀 ${esc(leavesText(att))}</b>
          <ul>${att.leaves.map((x) => `<li>${fmtTime24(x.at)} · ${x.closed ? "closed the exam page and opened it again later" : "away " + fmtSecs(x.sec)}${x.q ? ` · on question ${x.q}` : ""}</li>`).join("")}</ul>
          <small class="muted">Switching to another tab, app or window during the exam. The marks are not changed.</small></div>`
          : !att.paper ? `<p class="ex-note ok">👍 Stayed on the exam page the whole time.</p>` : ""}
        ${att.waitingMarks ? `<p class="ex-note">${r.waitingCount} written answer${r.waitingCount > 1 ? "s" : ""} to mark (${att.waitingMarks} marks). The score is final once they are marked.</p>` : ""}
        <div class="actions ex-rv-actions">
          <button class="btn ghost" id="rvBack">← All results</button>
          ${att.paper ? `<span class="ex-badge prac">Practice paper: no certificate</span>` : `<button class="btn ghost" id="rvOfficial">${att.official ? "Count as practice" : "Make this the official result"}</button>
          ${certOk ? `<a class="btn green" href="${esc(certUrl)}" target="_blank" rel="noopener">🎓 Certificate</a>` : `<button class="btn green" disabled title="${att.official ? (att.complete ? `Below ${PASS}%` : "Mark the written answers first") : "Practice attempts don't get a certificate"}">🎓 Certificate</button>`}`}
        </div>
      </section>
      ${P.sections.map((sec) => `
        <section class="panel ex-rv-sec"><h3 class="ex-h3">${esc(sec)}</h3>
          ${qs.filter((q) => q.section === sec).map((q) => {
            const m = res[q.id], a = att.answers[q.id];
            const state = !m.max ? "info" : m.unmarked ? "todo" : m.ok ? "ok" : m.part ? "part" : "bad";
            return `<div class="ex-rv-q ${state}" data-q="${q.id}">
              <span class="ex-rv-no">${q.no}</span>
              <div class="ex-rv-txt"><div class="ex-rv-prompt">${promptHtml(q)}</div>
                <div class="ex-rv-ans"><span>Answer</span><b>${answerText(q, a)}</b><span>Correct</span><b>${keyText(q, keys[q.id])}</b></div></div>
              <div class="ex-rv-mark">${m.auto
                ? `<b>${m.got} / ${m.max}</b><button type="button" class="ex-ovr" data-ov="${m.ok ? "0" : "1"}">${m.ok ? "Mark wrong" : "Mark right"}</button>${m.override ? `<button type="button" class="ex-ovr" data-ov="">Undo</button>` : ""}`
                : m.max ? `<label><input type="number" class="ex-in tm" min="0" max="${m.max}" step="0.5" value="${att.teacherMarks[q.id] ?? ""}" placeholder="–"> / ${m.max}</label>` : `<small class="muted">not marked</small>`}</div>
            </div>`;
          }).join("")}
        </section>`).join("")}`;
    const mark = async (change) => {
      try { const y = window.scrollY; showAttempt(await App.call("exams", { action: "mark", attempt_id: att.id, ...change })); window.scrollTo(0, y); } catch (e) { alert(e.message); }
    };
    $("#rvBack").onclick = showReviewList;
    if ($("#rvOfficial")) $("#rvOfficial").onclick = () => mark({ official: !att.official });
    $$(".ex-rv-q").forEach((row) => {
      const question = row.dataset.q;
      $$(".ex-ovr", row).forEach((b) => b.addEventListener("click", () => mark({ question, override: b.dataset.ov === "" ? null : b.dataset.ov === "1" })));
      const tm = $(".tm", row);
      if (tm) tm.addEventListener("change", () => mark({ question, mark: tm.value === "" ? null : +tm.value }));
    });
  }

  async function openPage() {
    app.innerHTML = `<section class="panel"><p class="muted">Loading…</p></section>`;
    try {
      if (App.staff) {
        const id = params.get("student");
        if (id) RV.student = App.must(await sb.from("profiles").select("id, full_name").eq("login_id", id).maybeSingle());
        return showReviewList();
      }
      await overview(); firstChoice(); showStart();
    } catch (e) { trouble(e, openPage); }
  }
  openPage();
})();
