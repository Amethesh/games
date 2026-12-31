/* The 10X School — weekly progress dashboard.
 *
 * Teachers and admins see their students (class overview and one student); a student sees their own page.
 * Results come from the database (results_feed in supabase/migrations), a few weeks at a time, and this file
 * works out a Whole Brain Score per student per week (rules in js/scoring-config.js → wholeBrain).
 */
(function () {
  const C = window.TENX_CONFIG, WB = C.wholeBrain || {};
  const CATS = C.categories;
  const CAT_KEYS = Object.keys(CATS);
  const FM = "fastMaths";
  const BRAIN = CAT_KEYS.filter((c) => c !== FM);           // the six brain-game areas
  const AREA_W = WB.areaWeights || {};
  const W_FM = WB.fastMathsWeight ?? 65, W_BG = WB.brainGamesWeight ?? 35;
  const CARRY = WB.carryWeeks ?? 4;
  const MODE = WB.weeklyGameScore || "average";
  const TREND_WEEKS = 12;
  const TURBO_LEVELS = ((C.games.fastMaths || {}).turbo || {}).levels || [[0, ""]];
  const turboLevel = (t) => TURBO_LEVELS.filter(([min]) => t >= min).pop()[1];
  const turboOf = (r) => (r.turbo && typeof r.turbo.score === "number" ? r.turbo.score : null);
  const ALIAS = { quickMaths: FM };                           // results saved before the rename
  const gidOf = (r) => ALIAS[r.gameId] || r.gameId;
  const catOf = (r) => (C.games[gidOf(r)] || {}).category || r.category;
  /** A try's score for the Whole Brain Score: FastMaths = Accuracy + phased-in Turbo bonus (wholeBrain.fastMathsTurboBonus). */
  const tryScore = (r) => (gidOf(r) === FM && window.TENX_FM_SCORE ? window.TENX_FM_SCORE(r.scorePct, turboOf(r)) : r.scorePct);
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const App = window.TenXApp, STAFF = App.staff, ME = App.me, sb = App.sb;
  const round = (x) => (x == null ? null : Math.round(x));
  const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);

  // ---------- weeks (Monday start, local time) ----------
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function weekOf(date) {
    const d = new Date(date); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return ymd(d);
  }
  const parseWk = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
  const addWeeks = (k, n) => { const d = parseWk(k); d.setDate(d.getDate() + 7 * n); return ymd(d); };
  const wkLabel = (k) => parseWk(k).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const wkRange = (k) => { const a = parseWk(k), b = parseWk(addWeeks(k, 1)); b.setDate(b.getDate() - 1); return `${a.toLocaleDateString(undefined, { day: "numeric", month: "short" })} – ${b.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`; };

  // ---------- monthly reminders: Brain Games not played in the last `everyDays` days ----------
  const REM = Object.assign({ badgeDays: 14, everyDays: 28 }, C.reminders || {});
  const BRAIN_GAMES = Object.entries(C.games).filter(([, g]) => g.category && g.category !== FM).map(([id, g]) => ({ id, cat: g.category, title: g.title || id }));
  /** Games the student has not played in the `everyDays` days up to the end of week `wk` (or now). */
  function waitingGames(s, wk) {
    const end = Math.min(Date.now(), parseWk(addWeeks(wk, 1)).getTime()), from = end - REM.everyDays * 86400000;
    const last = {};
    s.records.forEach((r) => { const t = new Date(r.finishedAt).getTime(); if (t <= end && !(last[gidOf(r)] >= t)) last[gidOf(r)] = t; });
    return BRAIN_GAMES.filter((g) => !(last[g.id] >= from)).map((g) => ({ ...g, last: last[g.id] || null, days: last[g.id] ? Math.floor((end - last[g.id]) / 86400000) : null }))
      .sort((a, b) => (a.last || 0) - (b.last || 0));
  }

  // ---------- data ----------
  const CLASS_WEEKS = CARRY + 2;                     // the chosen week, the one before, and the weeks a score can carry over
  const STUDENT_WEEKS = TREND_WEEKS + CARRY;
  let sampleOn = false, roster = [], teachers = [], pauseRows = [], firstWeek = weekOf(new Date()), loading = 0, problem = "", finals = [];
  const results = new Map();                         // id → record
  const have = new Map();                            // "" (everyone) or a student's id → Set of weeks already loaded
  const examsOf = new Map();                         // student id → { attempts, open }
  const nameOf = () => new Map(roster.map((p) => [p.id, p.full_name]));
  /** The students on screen: an admin can look at one teacher's class. */
  const inClass = () => roster.filter((p) => !state.teacher || (state.teacher === "none" ? !p.teacher_id : p.teacher_id === state.teacher));

  function allRecords() {
    if (sampleOn) return sampleRecords();
    const ids = new Set(inClass().map((p) => p.id));
    return [...results.values()].filter((r) => ids.has(r.studentId)).map(renamed);
  }

  /** Loads the results of the weeks from `n - 1` before `wk` up to `wk` that are not here yet. */
  async function loadWeeks(student, wk, n) {
    const got = (k) => (have.get("") || new Set()).has(k) || (have.get(student) || new Set()).has(k);
    const need = Array.from({ length: n }, (_, i) => addWeeks(wk, i - n + 1)).filter((k) => !got(k));
    if (!need.length) return false;
    const data = App.must(await sb.rpc("results_feed", { p_from: parseWk(need[0]).toISOString(), p_to: parseWk(addWeeks(need[need.length - 1], 1)).toISOString(), p_student: student || null }));
    const names = nameOf();
    data.forEach((a) => { if (!results.has(a[0])) results.set(a[0], App.toRecord(a, names.get(a[1]) || "Student")); });
    if (!have.has(student)) have.set(student, new Set());
    need.forEach((k) => have.get(student).add(k));
    return true;
  }
  /** The answers of a student's FastMaths games in the 4 weeks up to `wk` (for the techniques table). */
  async function loadAnswers(student, wk) {
    const from = parseWk(addWeeks(wk, -3)).toISOString(), to = parseWk(addWeeks(wk, 1)).toISOString();
    const todo = [...results.values()].filter((r) => r.studentId === student && gidOf(r) === FM && r.raw === undefined && new Date(r.finishedAt) >= new Date(from) && new Date(r.finishedAt) < new Date(to));
    if (!todo.length) return false;
    const rows = App.must(await sb.from("game_results").select("id, raw:detail->raw").in("game_id", [FM, "quickMaths"]).eq("student_id", student)
      .gte("finished_at", from).lt("finished_at", to).order("finished_at", { ascending: false }).limit(300));
    todo.forEach((r) => { r.raw = null; });
    rows.forEach((x) => { const r = results.get(x.id); if (r) r.raw = Array.isArray(x.raw) ? x.raw : null; });
    return true;
  }
  async function loadExams(student) {
    if (examsOf.has(student)) return false;
    const [a, o] = await Promise.all([
      sb.from("exam_attempts").select("id, level, paper, score_pct, grade, official, waiting_marks, leaves, finished_at").eq("student_id", student).eq("status", "handed_in").order("finished_at", { ascending: false }).limit(20),
      sb.from("exam_access").select("level").eq("student_id", student)]);
    examsOf.set(student, { attempts: App.must(a), open: App.must(o).map((x) => x.level) });
    if (STAFF && !finals.length) finals = Object.entries((await App.call("exams", { action: "overview" })).papers).filter(([, ps]) => ps[""]).map(([l]) => l);
    return true;
  }
  /** Loads whatever the current view needs, then draws it again. */
  async function need() {
    if (sampleOn) return;
    const id = state.student.replace(/^id:/, ""), wk = state.week;
    loading++; problem = ""; drawSource();
    try {
      const parts = await Promise.all(id ? [loadWeeks(id, wk, STUDENT_WEEKS), loadExams(id)] : [loadWeeks("", wk, CLASS_WEEKS)]);
      if (id) parts.push(await loadAnswers(id, wk));
      loading--;
      if (parts.some(Boolean)) refresh(); else drawSource();
    } catch (e) { loading--; problem = e.message; drawSource(); }
  }
  /** All rows of a query (the API gives at most 1000 at a time). */
  async function everyRow(query) {
    const out = [];
    for (let i = 0; ; i += 1000) { const page = App.must(await query().range(i, i + 999)); out.push(...page); if (page.length < 1000) return out; }
  }
  const loadPauses = async () => { pauseRows = await everyRow(() => sb.from("pause_weeks").select("id, week_start, teacher_id, student_id").order("week_start").order("id")); };
  async function begin() {
    loading++; drawSource();
    const [people, first] = await Promise.all([
      everyRow(() => sb.from("profiles").select("id, role, full_name, login_id, program, teacher_id, active").order("full_name").order("id")),
      sb.from("game_results").select("finished_at").order("finished_at").limit(1), loadPauses()]);
    roster = people.filter((p) => p.role === "student" && (p.active || !STAFF));
    teachers = people.filter((p) => p.role !== "student");
    const f = App.must(first)[0];
    if (f) firstWeek = weekOf(f.finished_at);
    if (addWeeks(firstWeek, 104) < weekOf(new Date())) firstWeek = addWeeks(weekOf(new Date()), -104);
    loading--;
  }

  /** Results saved before the renames show the new names: 10X Smart Maths levels, M³ (the saved copy is not changed). */
  function renamed(r) {
    const st = r.settings, old = (((C.games.fastMaths || {}).programs || {}).vedic || {}).oldLevels || {};
    if (st && st.program === "m3" && Array.isArray(r.summary))   // "M3 Genius" saved before the M³ spelling
      return { ...r, summary: r.summary.map((row) => (Array.isArray(row) && typeof row[1] === "string" ? [row[0], row[1].replace(/\bM3 Genius/g, "M³ Genius"), ...row.slice(2)] : row)) };
    if (!st || st.program !== "vedic") return r;
    const lvl = old[st.level] || st.level;
    const swap = (t) => typeof t !== "string" ? t : t.replace(/^Vedic Maths\b/, "10X Smart Maths").replace(" · " + st.level + " · ", " · " + lvl + " · ");
    return { ...r, settings: { ...st, level: lvl },
      summary: Array.isArray(r.summary) ? r.summary.map((row) => (Array.isArray(row) ? [row[0], swap(row[1]), ...row.slice(2)] : row)) : r.summary };
  }

  // ---------- pause weeks (exams, holidays): not counted against a child ----------
  /** Which class "the class" is: a teacher's own, the teacher an admin has chosen, or (admin) the whole school = null. */
  const classTeacher = () => (ME.role === "teacher" ? ME.id : state.teacher && state.teacher !== "none" ? state.teacher : null);
  const pauseOf = (key, wk) => {
    if (sampleOn) return [];
    const inWeek = pauseRows.filter((p) => p.week_start === wk), school = inWeek.filter((p) => !p.teacher_id && !p.student_id);
    if (key === "*") return [...school, ...inWeek.filter((p) => p.teacher_id && p.teacher_id === classTeacher())];
    const id = key.replace(/^id:/, ""), s = roster.find((p) => p.id === id) || {};
    return [...school, ...inWeek.filter((p) => p.student_id === id || (p.teacher_id && (p.teacher_id === s.teacher_id || !STAFF)))];
  };
  const isPaused = (key, wk) => pauseOf(key, wk).length > 0;
  /** The pause set exactly here (for this child, or this class), which this button can undo. */
  const ownPause = (key, wk) => pauseOf(key, wk).find((p) => (key === "*" ? !p.student_id && p.teacher_id === classTeacher() : !!p.student_id));
  const pauseButton = (id, key, wk, text) => {
    const own = ownPause(key, wk), other = !own && isPaused(key, wk);
    return `<button class="btn ghost small" id="${id}" type="button"${other ? " disabled" : ""}>${own ? "▶ Undo pause week" : other ? "⏸️ Pause week for the " + (pauseOf(key, wk).some((p) => p.teacher_id) ? "class" : "whole school") : text}</button>`;
  };
  async function togglePause(key, wk) {
    if (sampleOn) return alert("Pause weeks can't be set on sample data.");
    const own = ownPause(key, wk);
    try {
      App.must(own ? await sb.from("pause_weeks").delete().eq("id", own.id)
        : await sb.from("pause_weeks").insert({ week_start: wk, ...(key === "*" ? { teacher_id: classTeacher() } : { student_id: key.replace(/^id:/, "") }) }));
      await loadPauses();
    } catch (e) { alert(e.message); }
    refresh();
  }
  const WELL = C.wellbeing || {}, ELIG = C.eligibility || {}, MISSION = C.weeklyMission || {};
  // Brain Games areas that have at least one game (only those are part of the weekly mission)
  const AVAIL = BRAIN.filter((c) => Object.values(C.games).some((g) => g.category === c));

  // ---------- programmes (M³ Genius / 10X Smart Maths) ----------
  const PROGS = (C.games.fastMaths || {}).programs || {};
  const progLabel = (p) => (PROGS[p] || {}).label || (p === "vedic" ? "10X Smart Maths" : p === "m3" ? "M³ Genius Program" : "–");
  const isCheck = (r) => !!(r.settings && r.settings.proficiencyCheck);
  /** The child's own programme when this result was saved: from the login, else the FastMaths quiz programme. */
  const ownProg = (r) => r.enrolledProgram || (gidOf(r) === FM && !isCheck(r) ? (r.settings && r.settings.program) || "m3" : null);

  /** Builds per-student weekly rows. */
  function model(records) {
    const students = new Map();
    if (!sampleOn) inClass().forEach((p) => students.set("id:" + p.id, { key: "id:" + p.id, id: p.id, name: p.full_name, loginId: p.login_id, own: p.program, records: [] }));
    for (const r of records) {
      const key = r.studentId ? "id:" + r.studentId : "n:" + r.player.toLowerCase();   // sample students have no ID
      if (!students.has(key)) students.set(key, { key, name: r.player, records: [] });
      students.get(key).records.push(r);
    }
    const last = weekOf(new Date());
    const first = sampleOn ? records.map((r) => weekOf(r.finishedAt)).reduce((a, b) => (a < b ? a : b), last) : firstWeek;
    const weeks = [];
    for (let k = first; k <= last; k = addWeeks(k, 1)) weeks.push(k);

    for (const s of students.values()) {
      s.records.sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
      const byWeek = new Map();
      for (const r of s.records) { const k = weekOf(r.finishedAt); if (!byWeek.has(k)) byWeek.set(k, []); byWeek.get(k).push(r); }
      const lastFresh = {}; // cat → { ai, v }  (ai counts only non-paused weeks, so a pause does not use up the carry)
      s.weeks = new Map();
      let ai = 0, curProg = null;
      weeks.forEach((wk) => {
        const paused = isPaused(s.key, wk);
        if (!paused) ai++;
        const recs = byWeek.get(wk) || [];
        const games = new Map();
        const checks = [];
        const ownThisWeek = recs.map(ownProg).filter(Boolean);
        const weekProg = ownThisWeek.length ? ownThisWeek[ownThisWeek.length - 1] : null;
        if (weekProg) curProg = weekProg;
        for (const r of recs) {
          if (isCheck(r)) { checks.push(r); continue; } // proficiency checks never count in the Whole Brain Score
          const gid = gidOf(r);
          if (!games.has(gid)) games.set(gid, { id: gid, title: gid === FM ? "FastMaths" : r.gameTitle || gid, cat: catOf(r), tries: [] });
          games.get(gid).tries.push(r);
        }
        for (const g of games.values()) {
          const sc = g.tries.map(tryScore);
          g.score = MODE === "best" ? Math.max(...sc) : MODE === "latest" ? sc[sc.length - 1] : mean(sc);
          g.best = Math.max(...sc);
          const withT = g.tries.filter((r) => r.target != null);
          g.target = withT.length ? withT[withT.length - 1].target : null;
          g.targetMet = withT.length ? withT.some((r) => r.targetMet) : null;
          const tb = g.tries.map(turboOf).filter((x) => x != null);
          g.turbo = tb.length ? Math.max(...tb) : null;
        }
        const cats = {};
        for (const c of CAT_KEYS) {
          const gs = [...games.values()].filter((g) => g.cat === c);
          if (gs.length) { const v = mean(gs.map((g) => g.score)); cats[c] = { v, carried: false }; lastFresh[c] = { ai, v, prog: c === FM ? weekProg : null }; }
          else if (lastFresh[c] && ai - lastFresh[c].ai <= CARRY && !(c === FM && lastFresh[c].prog && curProg && lastFresh[c].prog !== curProg)) cats[c] = { v: lastFresh[c].v, carried: true };
        }
        // Whole Brain Score = 65% FastMaths + 35% Brain Games (average of the six areas)
        let bn = 0, bd = 0;
        for (const c of BRAIN) if (cats[c]) { const w = AREA_W[c] ?? 1; bn += w * cats[c].v; bd += w; }
        const brainV = bd ? bn / bd : null;
        const brain = brainV == null ? null : { v: brainV, carried: BRAIN.filter((c) => cats[c]).every((c) => cats[c].carried) };
        const fm = cats[FM] || null;
        const wbs = fm && brain ? (W_FM * fm.v + W_BG * brain.v) / (W_FM + W_BG) : fm ? fm.v : brain ? brain.v : null;
        const targets = recs.filter((r) => r.target != null);
        const tbs = recs.map(turboOf).filter((x) => x != null);
        s.weeks.set(wk, {
          wk, games, cats, plays: recs.length,
          wbs, fm, brain,
          incomplete: wbs != null && (!fm || !brain),
          coverage: BRAIN.filter((c) => cats[c]).length,
          targetsSet: targets.length, targetsMet: targets.filter((r) => r.targetMet).length,
          turbo: tbs.length ? Math.max(...tbs) : null,
          paused, checks,
          program: (() => { const own = recs.map(ownProg).filter(Boolean); return own.length ? own[own.length - 1] : null; })(),
          minutes: recs.reduce((a, r) => a + (r.durationSec || 0), 0) / 60,
          mission: (() => {
            const items = [];
            if (MISSION.fastMaths) items.push(games.has(FM));
            if (MISSION.oneGamePerArea) AVAIL.forEach((c) => items.push(!!(cats[c] && !cats[c].carried)));
            const done = items.filter(Boolean).length;
            return { done, total: items.length, complete: items.length > 0 && done === items.length };
          })()
        });
      });
    }
    for (const s of students.values()) {
      // current programme + programme changes over time
      const own = s.records.map((r) => ({ p: ownProg(r), at: r.finishedAt })).filter((x) => x.p);
      s.program = s.own || (own.length ? own[own.length - 1].p : null);
      s.switches = [];
      own.forEach((x, i) => { if (i && x.p !== own[i - 1].p) s.switches.push({ from: own[i - 1].p, to: x.p, at: x.at }); });
    }
    const list = [...students.values()].sort((a, b) => a.name.localeCompare(b.name));
    const usedCats = BRAIN;
    const hasTurbo = records.some((r) => turboOf(r) != null);
    const hasChecks = records.some(isCheck);
    return { students: list, weeks, usedCats, hasTurbo, hasChecks };
  }

  /** Final exam readiness at week wk (only the parts the games can measure; revision tests come with the website). */
  function readiness(s, wk, weeks) {
    const active = weeks.filter((k) => k <= wk && !s.weeks.get(k).paused);
    const win = active.slice(-(ELIG.missionWindowWeeks || 12));
    const missionWeeks = win.filter((k) => s.weeks.get(k).mission.complete).length;
    const last = active.slice(-(ELIG.wbsAverageWeeks || 4)).map((k) => s.weeks.get(k).wbs).filter((v) => v != null);
    const wbsAvg = last.length ? mean(last) : null;
    const habitOk = missionWeeks >= (ELIG.missionWeeksRequired || 8);
    const wbsOk = wbsAvg != null && last.length >= (ELIG.wbsAverageWeeks || 4) && wbsAvg >= (ELIG.wbsMin || 60);
    return { missionWeeks, window: win.length, wbsAvg, wbsWeeks: last.length, habitOk, wbsOk, ready: habitOk && wbsOk };
  }

  // ---------- sample data (clearly labelled, never saved) ----------
  let sampleCache = null;
  function sampleRecords() {
    if (sampleCache) return sampleCache;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const games = Object.entries(C.games).filter(([, g]) => g.category).map(([id, g]) => ({ id, cat: g.category, title: g.title || id }));
    const titles = { flipcard: "FlipCard", hideSeek: "Hide & Seek", swapSpot: "Swap & Spot", spotDiff: "Spot the Difference", oddOneOut: "Odd One Out" };
    const out = [];
    const now = new Date();
    ["Sample Student A", "Sample Student B", "Sample Student C", "Sample Student D", "Sample Student E", "Sample Student F"].forEach((name, si) => {
      const base = 38 + si * 7, slope = 1.2 + rnd() * 2.2;
      for (let w = 9; w >= 0; w--) {
        if (rnd() < 0.12 && w > 0) continue; // missed a week
        const plays = 3 + Math.floor(rnd() * 5);
        for (let p = 0; p < plays; p++) {
          const others = games.filter((x) => x.id !== FM);
          const g = rnd() < 0.35 ? games.find((x) => x.id === FM) : others[Math.floor(rnd() * others.length)];
          const d = new Date(now); d.setDate(d.getDate() - w * 7 - Math.floor(rnd() * 6)); d.setHours(16 + Math.floor(rnd() * 4), Math.floor(rnd() * 60));
          if (d > now) d.setTime(now.getTime() - 3600e3);
          const catBias = { fastMaths: -3, memory: 6, working: -4, focus: 3, observe: 8, logic: -6, speed: -2 }[g.cat] || 0;
          const score = Math.max(5, Math.min(100, Math.round(base + catBias + slope * (9 - w) + (rnd() - 0.5) * 22)));
          const target = rnd() < 0.6 ? 50 + 10 * Math.floor(rnd() * 4) : null;
          const rec = { durationSec: 120 + Math.floor(rnd() * 300), type: "tenx:brain-game-result", sample: true, gameId: g.id, gameTitle: titles[g.id] || g.title, category: g.cat, player: name, scorePct: score, target, targetMet: target == null ? null : score >= target, finishedAt: d.toISOString(), code: "SAMPLE" };
          if (g.id === "fastMaths") { const ch = 0.25 + Math.min(0.75, (9 - w) * 0.05 + rnd() * 0.25); const t = score < 60 ? 0 : Math.round(score * ch); rec.turbo = { score: t, level: turboLevel(t) }; }
          out.push(rec);
        }
      }
    });
    return (sampleCache = out);
  }

  // ---------- state ----------
  /** Students shown under the Programme filter. */
  const visible = () => (M ? M.students.filter((s) => !state.program || s.program === state.program) : []);
  const state = { week: null, student: "", teacher: "" };
  let M = null;

  function refresh() {
    M = model(allRecords());
    const wSel = $("#fWeek"), sSel = $("#fStudent");
    const weeks = M.weeks.slice().reverse();
    if (!state.week || !M.weeks.includes(state.week)) state.week = weeks[0];
    wSel.innerHTML = weeks.map((k, i) => `<option value="${k}" ${k === state.week ? "selected" : ""}>${i === 0 ? "This week · " : ""}${esc(wkRange(k))}</option>`).join("");
    if (state.student && !M.students.some((s) => s.key === state.student)) state.student = "";
    $("#fTeacher").innerHTML = `<option value="">All teachers</option>${teachers.map((x) => `<option value="${x.id}">${esc(x.full_name)}</option>`).join("")}<option value="none">No teacher yet</option>`;
    $("#fTeacher").value = state.teacher;
    const pSel = $("#fProgram");
    if (pSel) pSel.value = state.program || "";
    sSel.innerHTML = `<option value="">All students (${visible().length})</option>` + visible().map((s) => `<option value="${esc(s.key)}" ${s.key === state.student ? "selected" : ""}>${esc(s.name)}${s.loginId ? ` (${esc(s.loginId)})` : ""}</option>`).join("");
    drawSource();
    render();
  }

  function drawSource() {
    $("#source").innerHTML = sampleOn ? `<b class="db-badge">SAMPLE DATA</b> Made-up students so you can see how the dashboard works. Nothing here is real.`
      : problem ? `<span class="db-status bad">⚠ ${esc(problem)}</span> <button class="linkbtn" id="bRetry" type="button">Try again</button>`
        : loading ? "Loading results…" : "";
    const again = $("#bRetry"); if (again) again.onclick = () => (roster.length ? need() : open());
    $("#bSample").textContent = sampleOn ? "Hide sample data" : "Show sample data";
  }

  // ---------- rendering helpers ----------
  const RAMP = [[0, "#eef8f2", "#123d30"], [40, "#cdebdb", "#123d30"], [55, "#9fdabb", "#123d30"], [70, "#63c494", "#123d30"], [85, "#0b7f4c", "#ffffff"]];
  function cellStyle(v) {
    let r = RAMP[0];
    for (const x of RAMP) if (v >= x[0]) r = x;
    return `background:${r[1]};color:${r[2]}`;
  }
  function deltaHtml(cur, prev, unit = "") {
    if (cur == null || prev == null) return `<span class="db-delta none">–</span>`;
    const d = Math.round(cur) - Math.round(prev);
    if (d === 0) return `<span class="db-delta flat">±0${unit}</span>`;
    return `<span class="db-delta ${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d)}${unit}</span>`;
  }
  const scoreCell = (x) => x == null ? `<td class="num empty">–</td>`
    : `<td class="num"><span class="db-cell${x.carried ? " carried" : ""}" style="${cellStyle(x.v)}" ${x.carried ? 'title="Not played this week: last score carried"' : ""}>${round(x.v)}${x.carried ? "<i>↺</i>" : ""}</span></td>`;

  function minutesHtml(m) {
    if (m == null) return "–";
    const v = Math.round(m);
    const hi = WELL.weeklyHighMinutes && v > WELL.weeklyHighMinutes, lo = WELL.weeklyLowMinutes != null && v < WELL.weeklyLowMinutes;
    return `${v}${hi ? ` <span class="db-flag hi" title="More than ${WELL.weeklyHighMinutes} minutes this week">⚠ a lot</span>` : lo ? ` <span class="db-flag lo" title="Less than ${WELL.weeklyLowMinutes} minutes this week">little</span>` : ""}`;
  }
  const missionHtml = (m) => (m.complete ? `<span class="db-status good">✓ ${m.done}/${m.total}</span>` : `${m.done}/${m.total}`);

  // ---------- class view ----------
  function renderClass() {
    const wk = state.week, prev = addWeeks(wk, -1);
    const rows = visible().map((s) => ({ s, w: s.weeks.get(wk), p: s.weeks.get(prev), waiting: waitingGames(s, wk) }));
    if (!rows.length) {
      $("#view").innerHTML = `<section class="panel db-empty">${loading ? "<h2>Loading…</h2>" : `<h2>No students here yet</h2><p>Add your students on the <a href="people.html">Students</a> page. Their results appear here as soon as they play.</p><p>Want to see how it will look? Press <b>Show sample data</b>.</p>`}</section>`;
      return;
    }
    const active = rows.filter((r) => r.w && r.w.plays);
    const plays = rows.reduce((a, r) => a + (r.w ? r.w.plays : 0), 0);
    const wbsNow = mean(rows.filter((r) => r.w && r.w.wbs != null).map((r) => r.w.wbs));
    const wbsPrev = mean(rows.filter((r) => r.p && r.p.wbs != null).map((r) => r.p.wbs));
    const tSet = rows.reduce((a, r) => a + (r.w ? r.w.targetsSet : 0), 0), tMet = rows.reduce((a, r) => a + (r.w ? r.w.targetsMet : 0), 0);
    const sortKey = state.sort || "name";
    const val = (r, k) => k === "name" ? r.s.name.toLowerCase() : k === "wbs" ? (r.w && r.w.wbs != null ? r.w.wbs : -1) : k === "games" ? (r.w ? r.w.plays : 0) : k === "waiting" ? r.waiting.length : k === "mins" ? (r.w ? r.w.minutes : 0) : k === "mission" ? (r.w ? r.w.mission.done : 0) : k === "turbo" ? (r.w && r.w.turbo != null ? r.w.turbo : -1) : k === "fm" ? (r.w && r.w.fm ? r.w.fm.v : -1) : k === "bg" ? (r.w && r.w.brain ? r.w.brain.v : -1) : (r.w && r.w.cats[k] ? r.w.cats[k].v : -1);
    rows.sort((a, b) => { const x = val(a, sortKey), y = val(b, sortKey); return sortKey === "name" ? (x < y ? -1 : 1) : y - x; });
    const th = (k, label) => `<th class="${k === "name" ? "" : "num"}"><button class="sortbtn${sortKey === k ? " on" : ""}" data-sort="${k}">${label}</button></th>`;
    const lastPlayed = (s) => { const r = s.records.filter((x) => weekOf(x.finishedAt) <= wk).pop(); return r ? new Date(r.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "–"; };

    $("#view").innerHTML = `
      <h2 class="db-h">Class overview <small>${esc(wkRange(wk))}${isPaused("*", wk) ? " · ⏸️ pause week" : ""}</small></h2>
      <div class="db-actions">${pauseButton("bPauseAll", "*", wk, `⏸️ Make this a pause week for ${classTeacher() ? "the class" : "the whole school"}`)}
        <span class="db-kpi-sub">For school exams or holidays: pause weeks don't count against anyone's average or carried scores.</span></div>
      <div class="db-kpis">
        <div class="db-kpi"><small>Average Whole Brain Score</small><b>${wbsNow == null ? "–" : round(wbsNow)}</b>${deltaHtml(wbsNow, wbsPrev)}<span class="db-kpi-sub">vs last week · ${W_FM}% FastMaths + ${W_BG}% Brain Games</span></div>
        <div class="db-kpi"><small>Students who played</small><b>${active.length}<span class="db-of"> / ${rows.length}</span></b></div>
        <div class="db-kpi"><small>Games played</small><b>${plays}</b></div>
        <div class="db-kpi"><small>Teacher targets reached</small><b>${tSet ? `${tMet}<span class="db-of"> / ${tSet}</span>` : "–"}</b></div>
      </div>
      <section class="panel db-card">
        <div class="db-card-h"><h3>Students this week</h3><span class="db-legend">${RAMP.map((r, i) => `<i style="background:${r[1]}"></i>${i === 0 ? "0" : r[0]}`).join("")}<span class="db-legend-note">↺ = not played this week, last score carried · * = FastMaths or Brain Games missing</span></span></div>
        <div class="db-tablewrap"><table class="db-table">
          <thead><tr>${th("name", "Student")}${th("wbs", "Whole Brain")}<th class="num">vs last week</th>${th("fm", `FastMaths <small>${W_FM}%</small>`)}${th("bg", `Brain Games <small>${W_BG}%</small>`)}${M.usedCats.map((c) => th(c, `<span title="${esc(CATS[c].name)}">${esc(CATS[c].short || CATS[c].name)}</span>`)).join("")}${M.hasTurbo ? th("turbo", "Best Turbo ⚡") : ""}${M.hasChecks ? `<th class="num">Proficiency check</th>` : ""}${th("mission", "Mission")}${th("mins", "Minutes")}${th("games", "Games")}${th("waiting", `Not played <small>${Math.round(REM.everyDays / 7)} wks</small>`)}<th>Last played</th></tr></thead>
          <tbody>${rows.map((r) => `<tr>
            <td><button class="linkbtn strong" data-student="${esc(r.s.key)}">${esc(r.s.name)}</button>${r.s.program ? `<small class="db-prog">${esc(progLabel(r.s.program))}</small>` : ""}</td>
            ${r.w && r.w.wbs != null ? `<td class="num"><b class="db-wbs" ${r.w.incomplete ? `title="${r.w.fm ? "No Brain Games yet" : "No FastMaths yet"}"` : ""}>${round(r.w.wbs)}${r.w.incomplete ? "*" : ""}</b></td>` : `<td class="num empty">–</td>`}
            <td class="num">${deltaHtml(r.w && r.w.wbs, r.p && r.p.wbs)}</td>
            ${scoreCell(r.w && r.w.fm)}${scoreCell(r.w && r.w.brain)}
            ${M.usedCats.map((c) => scoreCell(r.w && r.w.cats[c])).join("")}
            ${M.hasTurbo ? `<td class="num">${r.w && r.w.turbo != null ? `<span class="db-turbo">⚡${r.w.turbo}</span>` : "–"}</td>` : ""}
            ${M.hasChecks ? `<td class="num">${r.w && r.w.checks.length ? (() => { const b = r.w.checks.reduce((a, x) => (x.scorePct > a.scorePct ? x : a)); return `${esc(progLabel(b.settings.program))}: <b>${b.scorePct}%</b>${turboOf(b) != null ? ` <span class="db-turbo">⚡${turboOf(b)}</span>` : ""}`; })() : "–"}</td>` : ""}
            <td class="num">${r.w ? missionHtml(r.w.mission) : "–"}</td>
            <td class="num">${r.w ? minutesHtml(r.w.minutes) : "–"}</td>
            <td class="num">${r.w ? r.w.plays : 0}</td>
            <td class="num">${(() => { const n = r.waiting.length; return `<span class="db-status ${n === 0 ? "good" : n > BRAIN_GAMES.length / 3 ? "bad" : "warn"}" title="${esc(r.waiting.map((g) => g.title).join(", "))}">${n === 0 ? "✓ all" : n}</span>`; })()}</td>
            <td>${lastPlayed(r.s)}${r.w && r.w.paused ? ` <span class="db-pause">⏸️ paused</span>` : ""}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>`;
    $("#view").querySelectorAll("[data-student]").forEach((b) => (b.onclick = () => { openStudent(b.dataset.student); window.scrollTo(0, 0); }));
    $("#view").querySelectorAll("[data-sort]").forEach((b) => (b.onclick = () => { state.sort = b.dataset.sort; render(); }));
    $("#bPauseAll").onclick = () => togglePause("*", wk);
  }

  // ---------- student view ----------
  function lineChart(points, opts = {}) {
    // points: [{label, v|null, sub}] ; single series, 0–100
    const W = opts.w || 760, H = opts.h || 240, P = { l: 34, r: 16, t: 14, b: 28 };
    const iw = W - P.l - P.r, ih = H - P.t - P.b, n = points.length;
    const x = (i) => P.l + (n === 1 ? iw / 2 : (i * iw) / (n - 1)), y = (v) => P.t + ih - (v / 100) * ih;
    let path = "", area = "", seg = [];
    const segs = [];
    points.forEach((p, i) => { if (p.v == null) { if (seg.length) segs.push(seg); seg = []; } else seg.push([x(i), y(p.v)]); });
    if (seg.length) segs.push(seg);
    for (const sgm of segs) {
      path += "M" + sgm.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L");
      if (sgm.length > 1) area += `M${sgm[0][0].toFixed(1)} ${y(0)}L` + sgm.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L") + `L${sgm[sgm.length - 1][0].toFixed(1)} ${y(0)}Z`;
    }
    const grid = [0, 25, 50, 75, 100].map((g) => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(g)}" y2="${y(g)}" class="${g === 0 ? "base" : "grid"}"/><text x="${P.l - 8}" y="${y(g) + 4}" class="tick" text-anchor="end">${g}</text>`).join("");
    const step = Math.max(1, Math.ceil(n / Math.max(3, Math.floor(iw / 90))));
    const xl = points.map((p, i) => (i % step === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < step) ? `<text x="${x(i)}" y="${H - 8}" class="tick" text-anchor="middle">${esc(p.label)}</text>` : "").join("");
    const dots = points.map((p, i) => p.v == null ? "" : `<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === n - 1 ? 5 : 4}" class="dot${i === n - 1 ? " last" : ""}"/>`).join("");
    const lastI = points.map((p) => p.v != null).lastIndexOf(true);
    const endLabel = lastI >= 0 ? `<text x="${Math.min(x(lastI) + 8, W - P.r - 4)}" y="${y(points[lastI].v) - 10}" class="endlabel" text-anchor="${lastI === n - 1 ? "end" : "start"}">${round(points[lastI].v)}</text>` : "";
    return `<svg class="db-line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.aria || "Weekly trend")}" data-n="${n}" data-pl="${P.l}" data-iw="${iw}" data-w="${W}">
      ${grid}<path d="${area}" class="area"/><path d="${path}" class="line"/>${dots}${endLabel}${xl}
      <line class="cross" x1="0" x2="0" y1="${P.t}" y2="${P.t + ih}" style="display:none"/>
      <rect class="hit" x="${P.l}" y="${P.t}" width="${iw}" height="${ih}" fill="transparent" tabindex="0"/></svg>`;
  }
  function sparkline(vals) {
    const W = 120, H = 34, n = vals.length;
    const x = (i) => 3 + (n === 1 ? (W - 6) / 2 : (i * (W - 6)) / (n - 1)), y = (v) => 3 + (H - 6) * (1 - v / 100);
    let d = "", pen = false;
    vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); pen = true; });
    const li = vals.map((v) => v != null).lastIndexOf(true);
    return `<svg class="db-spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}"/>${li >= 0 ? `<circle cx="${x(li)}" cy="${y(vals[li])}" r="3"/>` : ""}</svg>`;
  }

  /** Exams of one student, and (for staff) opening the final exam. */
  function examsHtml(s) {
    const X = examsOf.get(s.id);
    if (!X) return "";
    const list = X.attempts.slice(0, 5).map((a) => `${esc(a.level)}${a.paper ? " " + esc(a.paper === "Model" ? "model" : a.paper.toLowerCase()) : " final"} <b>${Math.round(a.score_pct)}%</b>${a.grade ? " (" + esc(a.grade) + ")" : ""}${a.official || a.paper ? "" : " practice"}${+a.waiting_marks ? " · to mark" : ""}${STAFF && a.leaves && a.leaves.length ? " · left the exam " + a.leaves.length + "×" : ""}`);
    const open = X.open.map((l) => `<span class="db-open">🔓 ${esc(l)} final exam is open${STAFF ? ` <button class="linkbtn" type="button" data-close="${esc(l)}">Close</button>` : ` <a href="exam.html?level=${encodeURIComponent(l)}">Start</a>`}</span>`).join(" ");
    return `${list.length ? `<p class="db-kpi-sub">Exams: ${list.join(" · ")}</p>` : ""}${open ? `<p>${open}</p>` : ""}
      ${STAFF && finals.length ? `<p class="db-actions"><select id="xLevel" aria-label="Level">${finals.filter((l) => !X.open.includes(l)).map((l) => `<option>${esc(l)}</option>`).join("")}</select>
        <button class="btn small" id="bOpenExam" type="button">🔓 Open the final exam</button><span class="db-kpi-sub">It closes by itself when ${esc(s.name)} hands it in.</span></p>` : ""}`;
  }
  async function examAccess(s, level, on) {
    try {
      App.must(on ? await sb.from("exam_access").insert({ student_id: s.id, level }) : await sb.from("exam_access").delete().eq("student_id", s.id).eq("level", level));
      examsOf.delete(s.id); await loadExams(s.id);
    } catch (e) { alert(e.message); }
    render();
  }

  const UI = window.TenXUI;
  const areaIcon = (c) => `<span class="cat-ico" data-tint="${CATS[c].tint}">${UI(c)}</span>`;
  /** What a child sees first: the whole score, then one card per part, which opens that part's games. The full report is folded below. */
  function kidHtml(s, w) {
    const X = examsOf.get(s.id), left = w.mission.total - w.mission.done;
    const parts = [[FM, "FastMaths", w.fm], ...BRAIN.map((c) => [c, CATS[c].name, w.cats[c]])];
    const top = parts.filter(([, , x]) => x).sort((a, b) => b[2].v - a[2].v)[0];
    const card = ([c, name, x]) => {
      const done = x && !x.carried, v = x ? round(x.v) : null;
      return `<a class="kid-card${c === FM ? " wide" : ""}" href="${c === FM ? "games/fast-maths.html" : `index.html#${c}`}">
        ${areaIcon(c)}<h3>${esc(name)}</h3><b class="kid-v">${v == null ? "–" : v}</b>
        <span class="kid-bar"><i style="width:${v == null ? 0 : Math.max(4, v)}%"></i></span>
        <span class="kid-say${done ? " done" : ""}">${done ? `${UI("tick")}Played this week` : `${UI("play")}${x ? "Play this week" : "Play your first game"}`}</span>
        ${top && top[0] === c && parts.filter((p) => p[2]).length > 1 ? `<em>${UI("star")}Your best</em>` : ""}</a>`;
    };
    return `<section class="scene kid">
        <div class="kid-words"><h2>My scores</h2>
          <p>${w.wbs == null ? "Play FastMaths and one brain game to get your score." : left > 0 ? `${w.mission.done} of ${w.mission.total} parts played this week. Every game helps your score!` : "Every part played this week. Well done!"}</p>
          <div class="kid-actions"><a class="btn green" href="index.html">${UI("play")}Play a game</a>${X ? X.open.map((l) => `<a class="btn" href="exam.html?level=${encodeURIComponent(l)}">${UI("exam")}Start my ${esc(l)} final exam</a>`).join("") : ""}</div></div>
        <div class="kid-ring" style="--p:${w.wbs == null ? 0 : round(w.wbs)}"><div><b>${w.wbs == null ? "–" : round(w.wbs)}</b><span>Whole Brain Score</span></div></div>
        ${TenXApp.tenex(left > 0 ? "wave" : "trophy")}
      </section>
      <div class="kid-cards">${parts.map(card).join("")}</div>
      <details class="kid-report" ${state.report ? "open" : ""}><summary>${UI("score")}<span><b>Full report for parents</b><small>Week by week, exams, techniques and every game</small></span>${UI("down")}</summary>`;
  }

  function renderStudent() {
    const s = M.students.find((x) => x.key === state.student);
    if (!s) { state.student = ""; return renderClass(); }
    const wk = state.week, prev = addWeeks(wk, -1);
    const w = s.weeks.get(wk), p = s.weeks.get(prev);
    const trendWeeks = M.weeks.filter((k) => k <= wk).slice(-TREND_WEEKS);
    const pts = trendWeeks.map((k) => { const x = s.weeks.get(k); return { label: wkLabel(k), v: x.wbs, wk: k, cov: x.coverage, plays: x.plays, fm: x.fm ? x.fm.v : null, bg: x.brain ? x.brain.v : null }; });
    const games = [...w.games.values()].sort((a, b) => b.score - a.score);
    const recent = s.records.filter((r) => weekOf(r.finishedAt) <= wk).slice(-15).reverse();
    const best = games[0];

    $("#view").innerHTML = `${STAFF ? "" : kidHtml(s, w)}
      ${STAFF ? `<div class="db-back"><button class="linkbtn" id="bBack">← All students</button></div>` : ""}
      <h2 class="db-h">${esc(s.name)} <small>${esc(wkRange(wk))}${s.program ? ` · Programme: ${esc(progLabel(s.program))}` : ""}</small></h2>
      ${s.switches.length ? `<p class="db-switch">🔀 ${s.switches.map((x) => `Changed from ${esc(progLabel(x.from))} to <b>${esc(progLabel(x.to))}</b> on ${new Date(x.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`).join(" · ")}. FastMaths scores after the change use the new programme.</p>` : ""}
      <div class="db-kpis">
        <div class="db-kpi hero"><small>${UI("ready")}Whole Brain Score</small><b>${w.wbs == null ? "–" : round(w.wbs)}</b>${deltaHtml(w.wbs, p && p.wbs)}<span class="db-kpi-sub">vs last week · ${W_FM}% FastMaths + ${W_BG}% Brain Games${w.incomplete ? ` · ⚠ ${w.fm ? "no Brain Games yet" : "no FastMaths yet"}` : ""}</span></div>
        <div class="db-kpi"><small>${UI("games")}Games played</small><b>${w.plays}</b>${deltaHtml(w.plays, p ? p.plays : null)}<span class="db-kpi-sub">vs last week</span></div>
        <div class="db-kpi"><small>${UI("calendar")}Weekly mission</small><b>${w.mission.done}<span class="db-of"> / ${w.mission.total}</span></b>${w.mission.complete ? `<span class="db-status good">✓ complete</span>` : ""}<span class="db-kpi-sub">Practice: ${minutesHtml(w.minutes)} min${w.paused ? " · ⏸️ pause week" : ""}</span></div>
        <div class="db-kpi"><small>${UI("target")}Teacher targets reached</small><b>${w.targetsSet ? `${w.targetsMet}<span class="db-of"> / ${w.targetsSet}</span>` : "–"}</b></div>
        ${M.hasTurbo ? `<div class="db-kpi turbo"><small>${UI("turbo")}Best Turbo (FastMaths)</small><b>${w.turbo == null ? "–" : w.turbo}</b>${w.turbo == null ? "" : deltaHtml(w.turbo, p ? p.turbo : null)}<span class="db-kpi-sub">${w.turbo == null ? "No FastMaths this week" : esc(turboLevel(w.turbo))}</span></div>` : ""}
        <div class="db-kpi"><small>${UI("trophy")}Best game this week</small><b class="db-kpi-text">${best ? esc(best.title) : "–"}</b>${best ? `<span class="db-kpi-sub">${round(best.score)}%</span>` : ""}</div>
      </div>

      ${(() => {
        const R = readiness(s, wk, M.weeks);
        const row = (ok, text, sub) => `<li class="${ok ? "ok" : ""}"><span class="db-chk">${ok ? "✓" : ""}</span><div><b>${text}</b><small>${sub}</small></div></li>`;
        return `<section class="panel db-card db-ready">
          <div class="db-card-h"><h3>Final exam readiness</h3><span class="db-status ${R.ready ? "good" : "warn"}">${R.ready ? "✓ Ready so far" : "○ Not yet"}</span></div>
          <ul class="db-checks">
            ${row(R.habitOk, `Weekly mission done in ${R.missionWeeks} of the last ${R.window} week${R.window === 1 ? "" : "s"}`, `Needs ${ELIG.missionWeeksRequired} of ${ELIG.missionWindowWeeks}. Pause weeks don't count.`)}
            ${row(R.wbsOk, `Whole Brain Score average ${R.wbsAvg == null ? "–" : round(R.wbsAvg)}${R.wbsWeeks < ELIG.wbsAverageWeeks ? ` (only ${R.wbsWeeks} week${R.wbsWeeks === 1 ? "" : "s"} so far)` : ""}`, `Needs ${ELIG.wbsMin} or more over the last ${ELIG.wbsAverageWeeks} weeks.`)}
            <li class="later"><span class="db-chk"></span><div><b>Level revisions (2) and model exam</b><small>Practice papers on the Exams page (results below).</small></div></li>
          </ul>
          <p class="db-kpi-sub">The teacher always decides and can enable the final exam for any child.</p>
          ${examsHtml(s)}
          ${STAFF ? `<div class="db-actions"><a class="btn ghost small" href="exam.html?review=1&student=${encodeURIComponent(s.loginId || "")}">📝 Exam results</a>${pauseButton("bPause", s.key, wk, `⏸️ Make this a pause week for ${esc(s.name)}`)}</div>` : ""}
        </section>`;
      })()}

      <section class="panel db-card">
        <div class="db-card-h"><h3>Whole Brain Score, week by week</h3><span class="db-kpi-sub">last ${trendWeeks.length} week${trendWeeks.length === 1 ? "" : "s"}</span></div>
        <div class="db-chart" id="trend"></div>
        <details class="db-tableview"><summary>Show as a table</summary>
          <table class="db-table compact"><thead><tr><th>Week</th><th class="num">Whole Brain Score</th><th class="num">FastMaths</th><th class="num">Brain Games</th><th class="num">Games</th></tr></thead>
          <tbody>${pts.slice().reverse().map((q) => `<tr><td>${esc(wkRange(q.wk))}</td><td class="num">${q.v == null ? "–" : round(q.v)}</td><td class="num">${q.fm == null ? "–" : round(q.fm)}</td><td class="num">${q.bg == null ? "–" : round(q.bg)}</td><td class="num">${q.plays}</td></tr>`).join("")}</tbody></table>
        </details>
      </section>

      <h3 class="db-h3">The two parts of the Whole Brain Score</h3>
      <div class="db-parts">${[["fm", "FastMaths", W_FM, "Abacus & Smart Maths practice"], ["brain", "Brain Games", W_BG, `average of the ${BRAIN.length} brain areas below`]].map(([k, name, wt, sub]) => {
        const x = w[k], px = p && p[k];
        const series = trendWeeks.map((wk2) => { const v = s.weeks.get(wk2)[k]; return v ? v.v : null; });
        return `<div class="db-area db-part">
          <div class="db-area-h">${k === "fm" ? areaIcon(FM) : `<span class="cat-ico" data-tint="mint">${UI("working")}</span>`}${name}<span class="db-weight">${wt}%</span></div>
          <div class="db-area-v"><b>${x ? round(x.v) : "–"}</b>${x ? deltaHtml(x.v, px && px.v) : ""}</div>
          <div class="db-kpi-sub">${!x ? "Not played yet" : x.carried ? "↺ not played this week" : sub}</div>
          ${sparkline(series)}</div>`;
      }).join("")}</div>

      ${(() => {
        // Techniques: FastMaths answers (own programme) over the last 4 weeks up to this week
        const from = addWeeks(wk, -3);
        const t = {};
        s.records.filter((r) => gidOf(r) === FM && !isCheck(r) && weekOf(r.finishedAt) >= from && weekOf(r.finishedAt) <= wk)
          .forEach((r) => (r.raw || []).forEach((q) => { if (!q.technique) return; const x = (t[q.technique] = t[q.technique] || { n: 0, ok: 0 }); x.n++; if (q.correct) x.ok++; }));
        const list = Object.entries(t).map(([k, v]) => ({ k, n: v.n, pct: Math.round((v.ok / v.n) * 100) })).sort((a, b) => a.pct - b.pct || b.n - a.n);
        const checks = s.records.filter((r) => isCheck(r) && weekOf(r.finishedAt) <= wk).slice(-8).reverse();
        return (list.length ? `<section class="panel db-card"><div class="db-card-h"><h3>FastMaths techniques</h3><span class="db-kpi-sub">last 4 weeks · weakest first</span></div>
          <div class="db-tablewrap"><table class="db-table compact"><thead><tr><th>Technique</th><th class="num">Questions</th><th class="num">Right</th><th></th></tr></thead>
          <tbody>${list.map((x) => `<tr><td>${esc(x.k)}${x.pct < 85 && window.TenexVideos ? window.TenexVideos.button(x.k, { short: true }) : ""}</td><td class="num">${x.n}</td><td class="num"><b>${x.pct}%</b></td><td>${x.pct < 60 ? `<span class="db-status warn">○ practise more</span>` : x.pct >= 85 ? `<span class="db-status good">✓ strong</span>` : ""}</td></tr>`).join("")}</tbody></table></div></section>` : "")
          + (checks.length ? `<section class="panel db-card"><div class="db-card-h"><h3>Proficiency checks</h3><span class="db-kpi-sub">quizzes from another programme · not counted in the Whole Brain Score</span></div>
          <div class="db-tablewrap"><table class="db-table compact"><thead><tr><th>When</th><th>Quiz</th><th class="num">Accuracy</th><th class="num">Turbo</th></tr></thead>
          <tbody>${checks.map((r) => `<tr><td>${new Date(r.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</td><td>${esc(progLabel(r.settings.program))} · ${esc(String(r.settings.level))}${r.settings.lesson ? ` · Lesson ${r.settings.lesson}` : ""}</td><td class="num"><b>${r.scorePct}%</b></td><td class="num">${turboOf(r) != null ? `⚡${turboOf(r)}` : "–"}</td></tr>`).join("")}</tbody></table></div></section>` : "");
      })()}

      <h3 class="db-h3">Brain areas this week</h3>
      <div class="db-areas">${M.usedCats.map((c) => {
        const x = w.cats[c], px = p && p.cats[c];
        const series = trendWeeks.map((k) => { const v = s.weeks.get(k).cats[c]; return v ? v.v : null; });
        return `<div class="db-area">
          <div class="db-area-h">${areaIcon(c)}${esc(CATS[c].name)}</div>
          <div class="db-area-v"><b>${x ? round(x.v) : "–"}</b>${x ? deltaHtml(x.v, px && px.v) : ""}</div>
          <div class="db-kpi-sub">${!x ? "Not played yet" : x.carried ? "↺ not played this week" : "played this week"}</div>
          ${sparkline(series)}</div>`;
      }).join("")}</div>

      <section class="panel db-card">
        <div class="db-card-h"><h3>Games this week</h3></div>
        ${games.length ? `<div class="db-tablewrap"><table class="db-table">
          <thead><tr><th>Game</th><th>Area</th><th class="num">Tries</th><th class="num">Week score</th><th class="num">Best</th>${games.some((g) => g.turbo != null) ? `<th class="num">Turbo ⚡</th>` : ""}<th class="num">vs last week</th><th>Target</th></tr></thead>
          <tbody>${games.map((g) => { const pg = p && p.games.get(g.id); return `<tr>
            <td><b>${esc(g.title)}</b></td><td>${esc((CATS[g.cat] || {}).name || g.cat || "")}</td>
            <td class="num">${g.tries.length}</td><td class="num"><b>${round(g.score)}%</b></td><td class="num">${round(g.best)}%</td>
            ${games.some((x) => x.turbo != null) ? `<td class="num">${g.turbo != null ? `<span class="db-turbo">⚡${g.turbo}</span>` : "–"}</td>` : ""}
            <td class="num">${deltaHtml(g.score, pg ? pg.score : null)}</td>
            <td>${g.target == null ? "–" : g.targetMet ? `<span class="db-status good">✓ ${g.target}% reached</span>` : `<span class="db-status warn">○ ${g.target}% not yet</span>`}</td></tr>`; }).join("")}</tbody>
        </table></div>` : `<p class="muted">No games played this week.</p>`}
      </section>

      ${(() => {
        const wait = waitingGames(s, wk), weeks = Math.round(REM.everyDays / 7);
        return `<section class="panel db-card">
        <div class="db-card-h"><h3>Every game once a month</h3><span class="db-status ${wait.length ? "warn" : "good"}">${wait.length ? `${BRAIN_GAMES.length - wait.length} of ${BRAIN_GAMES.length} played in the last ${weeks} weeks` : `✓ all ${BRAIN_GAMES.length} games played in the last ${weeks} weeks`}</span></div>
        ${wait.length ? `<p class="muted">Not played in the last ${weeks} weeks. Encourage a try: a game skipped for a long time may feel too hard, too easy or boring.</p>
        <div class="db-waitlist">${wait.map((g) => `<span class="db-wait"><b>${esc(g.title)}</b> <small>${g.last ? `last played ${new Date(g.last).toLocaleDateString(undefined, { day: "numeric", month: "short" })} (${g.days} days)` : `not in the last ${STUDENT_WEEKS} weeks`}</small></span>`).join("")}</div>` : ""}
      </section>`;
      })()}

      <section class="panel db-card">
        <div class="db-card-h"><h3>Recent games</h3></div>
        ${recent.length ? `<div class="db-tablewrap"><table class="db-table compact">
          <thead><tr><th>When</th><th>Game</th><th class="num">Score</th><th>Target</th><th>Check code</th></tr></thead>
          <tbody>${recent.map((r) => `<tr><td>${new Date(r.finishedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
            <td>${esc(r.gameTitle)}${isCheck(r) ? ` <span class="db-pause">(${esc(progLabel(r.settings.program))} check)</span>` : gidOf(r) === FM && r.settings && r.settings.program === "vedic" ? ` <span class="db-pause">(Smart Maths)</span>` : ""}</td><td class="num"><b>${r.scorePct}%</b>${turboOf(r) != null ? ` <span class="db-turbo">⚡${turboOf(r)}</span>` : ""}</td>
            <td>${r.target == null ? "–" : r.targetMet ? `<span class="db-status good">✓ ${r.target}%</span>` : `<span class="db-status warn">○ ${r.target}%</span>`}</td>
            <td class="mono">${esc(r.code || "")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">No games yet.</p>`}
      </section>${STAFF ? "" : "</details>"}`;
    if (STAFF) {
      $("#bBack").onclick = () => openStudent("");
      $("#bPause").onclick = () => togglePause(s.key, wk);
      if ($("#bOpenExam")) $("#bOpenExam").onclick = () => $("#xLevel").value && examAccess(s, $("#xLevel").value, true);
      document.querySelectorAll("[data-close]").forEach((b) => { b.onclick = () => examAccess(s, b.dataset.close, false); });
    }
    // draw the chart at its real width so the axis text stays readable on phones
    const box = $("#trend"), draw = () => {
    box.innerHTML = lineChart(pts, { w: Math.max(280, Math.round(box.clientWidth)), h: box.clientWidth < 500 ? 200 : 240, aria: `Whole Brain Score for ${s.name}, weekly` });
    bindLineHover($("#trend svg"), pts);
    };
    draw();
    const report = $(".kid-report");
    if (report) report.ontoggle = () => { state.report = report.open; if (report.open) draw(); };
  }

  function bindLineHover(svg, pts) {
    if (!svg) return;
    const tip = $("#tip"), cross = svg.querySelector(".cross"), hit = svg.querySelector(".hit");
    const n = pts.length, pl = +svg.dataset.pl, iw = +svg.dataset.iw, W = +svg.dataset.w;
    const show = (i) => {
      const p = pts[i], vx = pl + (n === 1 ? iw / 2 : (i * iw) / (n - 1));
      cross.setAttribute("x1", vx); cross.setAttribute("x2", vx); cross.style.display = "";
      tip.innerHTML = `<b>${p.v == null ? "–" : round(p.v)}</b><span>Whole Brain Score</span><small>Week of ${esc(p.label)} · FastMaths ${p.fm == null ? "–" : round(p.fm)} · Brain Games ${p.bg == null ? "–" : round(p.bg)} · ${p.plays} game${p.plays === 1 ? "" : "s"}</small>`;
      tip.hidden = false;
      const r = svg.getBoundingClientRect(), sx = r.left + (vx / W) * r.width;
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, sx - tw / 2)) + "px";
      tip.style.top = (r.top + window.scrollY - tip.offsetHeight - 6) + "px";
    };
    const idxAt = (clientX) => { const r = svg.getBoundingClientRect(); const vx = ((clientX - r.left) / r.width) * W; return Math.max(0, Math.min(n - 1, Math.round(((vx - pl) / iw) * (n - 1)))); };
    let cur = n - 1;
    hit.addEventListener("pointermove", (e) => { cur = idxAt(e.clientX); show(cur); });
    hit.addEventListener("pointerleave", () => { tip.hidden = true; cross.style.display = "none"; });
    hit.addEventListener("focus", () => show(cur));
    hit.addEventListener("blur", () => { tip.hidden = true; cross.style.display = "none"; });
    hit.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { cur = Math.max(0, cur - 1); show(cur); } if (e.key === "ArrowRight") { cur = Math.min(n - 1, cur + 1); show(cur); } });
  }

  function render() {
    $("#view").classList.add("fade");
    if (state.student) renderStudent(); else renderClass();
    requestAnimationFrame(() => $("#view").classList.remove("fade"));
  }

  // ---------- controls ----------
  function openStudent(key) { state.student = key; $("#fStudent").value = key; render(); need(); }
  $("#fWeek").onchange = (e) => { state.week = e.target.value; render(); need(); };
  $("#fStudent").onchange = (e) => openStudent(e.target.value);
  $("#fProgram").onchange = (e) => { state.program = e.target.value; state.student = ""; refresh(); need(); };
  $("#fTeacher").onchange = (e) => { state.teacher = e.target.value; state.student = ""; refresh(); need(); };
  $("#bPrint").onclick = () => window.print();
  $("#bSample").onclick = () => { sampleOn = !sampleOn; state.week = null; state.student = ""; refresh(); need(); };

  let rz = null, lastW = innerWidth;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40 && state.student) { lastW = innerWidth; render(); } }, 200); });

  async function open() {
    try { await begin(); } catch (e) { loading = 0; problem = e.message; }
    const want = new URLSearchParams(location.search).get("student"), p = roster.find((x) => x.login_id === want);
    state.student = STAFF ? (p ? "id:" + p.id : "") : "id:" + ME.id;   // a student only has their own page
    refresh();
    if (!problem) await need();
  }
  open();
})();
