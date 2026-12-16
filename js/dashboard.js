/* The 10X School — weekly progress dashboard.
 *
 * Reads result records (the objects every game sends: type "tenx:brain-game-result") from:
 *   1. this device (localStorage "tenx.history"),
 *   2. result files imported here (e.g. exported from a child's device, or from the website),
 *   3. TENX_CONFIG.resultsUrl — once the website collects everyone's results in one place.
 * and works out a Whole Brain Score per student per week (rules in js/scoring-config.js → wholeBrain).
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
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };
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
  const valid = (r) => r && r.type === "tenx:brain-game-result" && typeof r.scorePct === "number" && r.finishedAt && !isNaN(new Date(r.finishedAt)) && (r.player || r.studentId);
  const recKey = (r) => [r.studentId || "", (r.player || "").toLowerCase(), r.gameId, r.finishedAt, r.code].join("|");
  let sampleOn = false, remote = [], remoteState = "";

  function allRecords() {
    if (sampleOn) return sampleRecords();
    const seen = new Set(), out = [];
    for (const r of [...store.get("tenx.history", []), ...store.get("tenx.dashboard.imported", []), ...remote]) {
      if (!valid(r)) continue;
      const k = recKey(r);
      if (seen.has(k)) continue;
      seen.add(k); out.push(renamed(r));
    }
    return out;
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
  const PAUSE_KEY = "tenx.dashboard.pauses";
  const pauses = () => store.get(PAUSE_KEY, {});
  const isPaused = (key, wk) => { const p = pauses(); return (p["*"] || []).includes(wk) || (p[key] || []).includes(wk); };
  const togglePause = (key, wk) => {
    const p = pauses(), list = new Set(p[key] || []);
    list.has(wk) ? list.delete(wk) : list.add(wk);
    p[key] = [...list]; store.set(PAUSE_KEY, p);
  };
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
    // A result without a student ID joins the logged-in student with the same name (e.g. played before logging in).
    const idByName = {};
    records.forEach((r) => { if (r.studentId && r.player) idByName[r.player.trim().toLowerCase()] = r.studentId; });
    for (const r of records) {
      const nm = (r.player || "").trim().toLowerCase();
      const sid = r.studentId || idByName[nm];
      const key = sid ? "id:" + sid : "n:" + nm;
      if (!students.has(key)) students.set(key, { key, name: r.player.trim() || r.studentId, records: [] });
      students.get(key).records.push(r);
    }
    const allWeeks = records.map((r) => weekOf(r.finishedAt));
    const thisWeek = weekOf(new Date());
    let first = allWeeks.length ? allWeeks.reduce((a, b) => (a < b ? a : b)) : thisWeek;
    let last = allWeeks.length ? allWeeks.reduce((a, b) => (a > b ? a : b)) : thisWeek;
    if (last < thisWeek) last = thisWeek;
    const weeks = [];
    for (let k = first; k <= last; k = addWeeks(k, 1)) weeks.push(k);

    for (const s of students.values()) {
      s.records.sort((a, b) => (a.finishedAt < b.finishedAt ? -1 : 1));
      s.name = s.records[s.records.length - 1].player.trim() || s.name;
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
      s.program = own.length ? own[own.length - 1].p : null;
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
  const state = { week: null, student: "" };
  let M = null;

  function refresh() {
    M = model(allRecords());
    const wSel = $("#fWeek"), sSel = $("#fStudent");
    const weeks = M.weeks.slice().reverse();
    if (!state.week || !M.weeks.includes(state.week)) state.week = weeks[0];
    wSel.innerHTML = weeks.map((k, i) => `<option value="${k}" ${k === state.week ? "selected" : ""}>${i === 0 ? "This week · " : ""}${esc(wkRange(k))}</option>`).join("");
    if (state.student && !M.students.some((s) => s.key === state.student)) state.student = "";
    const pSel = $("#fProgram");
    if (pSel) pSel.value = state.program || "";
    sSel.innerHTML = `<option value="">All students (${visible().length})</option>` + visible().map((s) => `<option value="${esc(s.key)}" ${s.key === state.student ? "selected" : ""}>${esc(s.name)}</option>`).join("");
    drawSource();
    render();
  }

  function drawSource() {
    const n = allRecords().length;
    const imported = store.get("tenx.dashboard.imported", []).length;
    let html;
    if (sampleOn) html = `<b class="db-badge">SAMPLE DATA</b> Made-up students so you can see how the dashboard works. Nothing here is real.`;
    else {
      const local = store.get("tenx.history", []).length;
      const parts = [];
      if (C.resultsUrl) parts.push(`${remote.length} from your website${remoteState ? " (" + remoteState + ")" : ""}`);
      parts.push(`${local} played on this device`);
      if (imported) parts.push(`${imported} imported`);
      html = `ℹ️ ${n} game result${n === 1 ? "" : "s"}: ${parts.join(", ")}. ${C.resultsUrl ? "" : "Until the website collects everyone's results, import the files children export from their own devices (home page → Export results file)."}`;
      if (imported) html += ` <button class="linkbtn" id="bClear" type="button">Remove imported results</button>`;
    }
    $("#source").innerHTML = html;
    const clr = $("#bClear");
    if (clr) clr.onclick = () => { if (confirm("Remove all imported results from this dashboard? (Results played on this device stay.)")) { store.set("tenx.dashboard.imported", []); refresh(); } };
    $("#bSample").textContent = sampleOn ? "Hide sample data" : "Show sample data";
  }

  // ---------- rendering helpers ----------
  const RAMP = [[0, "#eef5fe", "#1d2742"], [40, "#cce3fd", "#1d2742"], [55, "#9dc8f7", "#1d2742"], [70, "#6aabf1", "#1d2742"], [85, "#2370cd", "#ffffff"]];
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
      $("#view").innerHTML = `<section class="panel db-empty"><h2>No results yet</h2><p>Results appear here after children play the games on this device, or when you import their result files.</p><p>Want to see how it will look? Press <b>Show sample data</b>.</p></section>`;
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
      <h2 class="db-h">Class overview <small>${esc(wkRange(wk))}${isPaused("*", wk) ? " · ⏸️ pause week for the whole class" : ""}</small></h2>
      <div class="db-actions"><button class="btn ghost small" id="bPauseAll" type="button">${isPaused("*", wk) ? "▶ Undo pause for the class" : "⏸️ Make this a pause week for the class"}</button>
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
    $("#view").querySelectorAll("[data-student]").forEach((b) => (b.onclick = () => { state.student = b.dataset.student; $("#fStudent").value = state.student; render(); window.scrollTo(0, 0); }));
    $("#view").querySelectorAll("[data-sort]").forEach((b) => (b.onclick = () => { state.sort = b.dataset.sort; render(); }));
    $("#bPauseAll").onclick = () => { if (sampleOn) return alert("Pause weeks can't be set on sample data."); togglePause("*", wk); refresh(); };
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

    $("#view").innerHTML = `
      <div class="db-back"><button class="linkbtn" id="bBack">← All students</button></div>
      <h2 class="db-h">${esc(s.name)} <small>${esc(wkRange(wk))}${s.program ? ` · Programme: ${esc(progLabel(s.program))}` : ""}</small></h2>
      ${s.switches.length ? `<p class="db-switch">🔀 ${s.switches.map((x) => `Changed from ${esc(progLabel(x.from))} to <b>${esc(progLabel(x.to))}</b> on ${new Date(x.at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}`).join(" · ")}. FastMaths scores after the change use the new programme.</p>` : ""}
      <div class="db-kpis">
        <div class="db-kpi hero"><small>Whole Brain Score</small><b>${w.wbs == null ? "–" : round(w.wbs)}</b>${deltaHtml(w.wbs, p && p.wbs)}<span class="db-kpi-sub">vs last week · ${W_FM}% FastMaths + ${W_BG}% Brain Games${w.incomplete ? ` · ⚠ ${w.fm ? "no Brain Games yet" : "no FastMaths yet"}` : ""}</span></div>
        <div class="db-kpi"><small>Games played</small><b>${w.plays}</b>${deltaHtml(w.plays, p ? p.plays : null)}<span class="db-kpi-sub">vs last week</span></div>
        <div class="db-kpi"><small>Weekly mission</small><b>${w.mission.done}<span class="db-of"> / ${w.mission.total}</span></b>${w.mission.complete ? `<span class="db-status good">✓ complete</span>` : ""}<span class="db-kpi-sub">Practice: ${minutesHtml(w.minutes)} min${w.paused ? " · ⏸️ pause week" : ""}</span></div>
        <div class="db-kpi"><small>Teacher targets reached</small><b>${w.targetsSet ? `${w.targetsMet}<span class="db-of"> / ${w.targetsSet}</span>` : "–"}</b></div>
        ${M.hasTurbo ? `<div class="db-kpi turbo"><small>Best Turbo ⚡ (FastMaths)</small><b>${w.turbo == null ? "–" : w.turbo}</b>${w.turbo == null ? "" : deltaHtml(w.turbo, p ? p.turbo : null)}<span class="db-kpi-sub">${w.turbo == null ? "No FastMaths this week" : esc(turboLevel(w.turbo))}</span></div>` : ""}
        <div class="db-kpi"><small>Best game this week</small><b class="db-kpi-text">${best ? esc(best.title) : "–"}</b>${best ? `<span class="db-kpi-sub">${round(best.score)}%</span>` : ""}</div>
      </div>

      ${(() => {
        const R = readiness(s, wk, M.weeks);
        const row = (ok, text, sub) => `<li class="${ok ? "ok" : ""}"><span class="db-chk">${ok ? "✓" : ""}</span><div><b>${text}</b><small>${sub}</small></div></li>`;
        return `<section class="panel db-card db-ready">
          <div class="db-card-h"><h3>Final exam readiness</h3><span class="db-status ${R.ready ? "good" : "warn"}">${R.ready ? "✓ Ready so far" : "○ Not yet"}</span></div>
          <ul class="db-checks">
            ${row(R.habitOk, `Weekly mission done in ${R.missionWeeks} of the last ${R.window} week${R.window === 1 ? "" : "s"}`, `Needs ${ELIG.missionWeeksRequired} of ${ELIG.missionWindowWeeks}. Pause weeks don't count.`)}
            ${row(R.wbsOk, `Whole Brain Score average ${R.wbsAvg == null ? "–" : round(R.wbsAvg)}${R.wbsWeeks < ELIG.wbsAverageWeeks ? ` (only ${R.wbsWeeks} week${R.wbsWeeks === 1 ? "" : "s"} so far)` : ""}`, `Needs ${ELIG.wbsMin} or more over the last ${ELIG.wbsAverageWeeks} weeks.`)}
            <li class="later"><span class="db-chk"></span><div><b>Level revisions (2) and model exam</b><small>Practice papers on the Exams page (results below). Lesson revisions (10) come with the website.</small></div></li>
          </ul>
          <p class="db-kpi-sub">The teacher always decides and can enable the final exam for any child.</p>
          ${(() => {   // final exams taken on this device (exam.html)
            const ex = store.get("tenx.exams", []).filter((a) => (a.player || "").trim().toLowerCase() === String(s.name).trim().toLowerCase())
              .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
            return ex.length ? `<p class="db-kpi-sub"><b>Exams:</b> ${ex.slice(0, 4).map((a) => `${esc(a.level)}${a.paper ? " " + esc(a.paper === "Model" ? "model" : a.paper.toLowerCase()) : ""} ${Math.round(a.scorePct)}%${a.grade ? " (" + esc(a.grade) + ")" : ""}${a.official || a.paper ? "" : " practice"}${a.waitingMarks ? " · to mark" : ""}${a.leaves && a.leaves.length ? " · left the exam " + a.leaves.length + "×" : ""}, ${new Date(a.finishedAt).toLocaleDateString(undefined, { day: "numeric", month: "short" })}`).join(" · ")}</p>` : "";
          })()}
          <div class="db-actions"><a class="btn ghost small" href="exam.html?review=1">📝 Exam results</a><button class="btn ghost small" id="bPause" type="button">${isPaused(s.key, wk) ? "▶ Undo pause week" : "⏸️ Make this a pause week for " + esc(s.name)}</button></div>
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
      <div class="db-parts">${[["fm", "FastMaths", W_FM, CATS[FM].color, "Abacus & Smart Maths practice"], ["brain", "Brain Games", W_BG, "#1fa39a", `average of the ${BRAIN.length} brain areas below`]].map(([k, name, wt, col, sub]) => {
        const x = w[k], px = p && p[k];
        const series = trendWeeks.map((wk2) => { const v = s.weeks.get(wk2)[k]; return v ? v.v : null; });
        return `<div class="db-area db-part">
          <div class="db-area-h"><i style="background:${col}"></i>${name}<span class="db-weight">${wt}%</span></div>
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
          <div class="db-area-h"><i style="background:${CATS[c].color}"></i>${esc(CATS[c].name)}</div>
          <div class="db-area-v"><b>${x ? round(x.v) : "–"}</b>${x ? deltaHtml(x.v, px && px.v) : ""}</div>
          <div class="db-kpi-sub">${!x ? "Not played yet" : x.carried ? "↺ not played this week" : "played this week"}</div>
          ${sparkline(series)}</div>`;
      }).join("")}</div>

      <section class="panel db-card">
        <div class="db-card-h"><h3>Games this week</h3></div>
        ${games.length ? `<div class="db-tablewrap"><table class="db-table">
          <thead><tr><th>Game</th><th>Area</th><th class="num">Tries</th><th class="num">Week score</th><th class="num">Best</th>${games.some((g) => g.turbo != null) ? `<th class="num">Turbo ⚡</th>` : ""}<th class="num">vs last week</th><th>Target</th></tr></thead>
          <tbody>${games.map((g) => { const pg = p && p.games.get(g.id); return `<tr>
            <td><b>${esc(g.title)}</b></td><td><span class="db-catdot" style="background:${(CATS[g.cat] || {}).color || "#999"}"></span>${esc((CATS[g.cat] || {}).name || g.cat || "")}</td>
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
        <div class="db-waitlist">${wait.map((g) => `<span class="db-wait"><span class="db-catdot" style="background:${(CATS[g.cat] || {}).color || "#999"}"></span><b>${esc(g.title)}</b> <small>${g.last ? `last played ${new Date(g.last).toLocaleDateString(undefined, { day: "numeric", month: "short" })} (${g.days} days)` : "never played"}</small></span>`).join("")}</div>` : ""}
      </section>`;
      })()}

      <section class="panel db-card">
        <div class="db-card-h"><h3>Recent games</h3><span class="db-kpi-sub">check codes match the result cards children send</span></div>
        ${recent.length ? `<div class="db-tablewrap"><table class="db-table compact">
          <thead><tr><th>When</th><th>Game</th><th class="num">Score</th><th>Target</th><th>Check code</th></tr></thead>
          <tbody>${recent.map((r) => `<tr><td>${new Date(r.finishedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
            <td>${esc(r.gameTitle)}${isCheck(r) ? ` <span class="db-pause">(${esc(progLabel(r.settings.program))} check)</span>` : gidOf(r) === FM && r.settings && r.settings.program === "vedic" ? ` <span class="db-pause">(Smart Maths)</span>` : ""}</td><td class="num"><b>${r.scorePct}%</b>${turboOf(r) != null ? ` <span class="db-turbo">⚡${turboOf(r)}</span>` : ""}</td>
            <td>${r.target == null ? "–" : r.targetMet ? `<span class="db-status good">✓ ${r.target}%</span>` : `<span class="db-status warn">○ ${r.target}%</span>`}</td>
            <td class="mono">${esc(r.code || "")}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">No games yet.</p>`}
      </section>`;
    $("#bBack").onclick = () => { state.student = ""; $("#fStudent").value = ""; render(); };
    $("#bPause").onclick = () => { if (sampleOn) return alert("Pause weeks can't be set on sample data."); togglePause(s.key, wk); refresh(); };
    // draw the chart at its real width so the axis text stays readable on phones
    const box = $("#trend");
    box.innerHTML = lineChart(pts, { w: Math.max(280, Math.round(box.clientWidth)), h: box.clientWidth < 500 ? 200 : 240, aria: `Whole Brain Score for ${s.name}, weekly` });
    bindLineHover($("#trend svg"), pts);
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
  $("#fWeek").onchange = (e) => { state.week = e.target.value; render(); };
  $("#fStudent").onchange = (e) => { state.student = e.target.value; render(); };
  $("#fProgram").onchange = (e) => { state.program = e.target.value; state.student = ""; refresh(); };
  $("#bPrint").onclick = () => window.print();
  $("#bSample").onclick = () => { sampleOn = !sampleOn; state.week = null; state.student = ""; refresh(); };
  $("#bImport").onclick = () => $("#fileIn").click();
  $("#fileIn").onchange = async (e) => {
    const files = [...e.target.files]; e.target.value = "";
    const have = store.get("tenx.dashboard.imported", []);
    const keys = new Set(have.map(recKey));
    let added = 0, skipped = 0;
    for (const f of files) {
      try {
        const data = JSON.parse(await f.text());
        const list = Array.isArray(data) ? data : Array.isArray(data.results) ? data.results : [data];
        for (const r of list) { if (!valid(r) || r.sample) { skipped++; continue; } const k = recKey(r); if (keys.has(k)) continue; keys.add(k); have.push(r); added++; }
      } catch (err) { skipped++; }
    }
    store.set("tenx.dashboard.imported", have);
    sampleOn = false;
    refresh();
    alert(`${added} new result${added === 1 ? "" : "s"} imported.${skipped ? ` ${skipped} item${skipped === 1 ? "" : "s"} could not be read.` : ""}`);
  };

  // Results from the website (when TENX_CONFIG.resultsUrl is set)
  async function loadRemote() {
    if (!C.resultsUrl) return;
    remoteState = "loading…"; drawSource();
    try {
      const res = await fetch(C.resultsUrl, { credentials: "include" });
      const data = await res.json();
      remote = Array.isArray(data) ? data : data.results || [];
      remoteState = "";
    } catch (e) { remoteState = "could not load"; }
    refresh();
  }

  let rz = null, lastW = innerWidth;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(innerWidth - lastW) > 40 && state.student) { lastW = innerWidth; render(); } }, 200); });

  refresh();
  loadRemote();
})();
