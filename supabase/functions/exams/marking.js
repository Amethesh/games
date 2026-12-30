// Marks an exam paper. Runs only on the server (exams Edge Function), so the answer key never reaches a browser.
import finals from "./bank-finals.js";
import practice from "./bank-practice.js";

/** The question paper: the final exam (paper "") or a practice paper ("Revision 1", "Revision 2", "Model"). */
export const paperOf = (level, paper) => {
  const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : null);
  return paper ? own(own(practice.levels, level), paper) : own(finals.levels, level);
};
export const versionOf = (paper) => (paper ? practice.version : finals.version);
export const LEVELS = [...new Set([...Object.keys(finals.levels), ...Object.keys(practice.levels)])];
export const papersOf = (level) => [...["Revision 1", "Revision 2", "Model", ""]].filter((p) => paperOf(level, p));

// Same values as `certificate` and `exams` in js/scoring-config.js (checked by supabase/tests/marking.test.mjs).
export const PASS = 70;
export const GRADES = [[95, "A+"], [90, "A"], [85, "B+"], [80, "B"], [75, "C+"], [70, "C"]];
export const FIRST_ATTEMPT_OFFICIAL = true;
export const gradeFor = (pct) => (GRADES.find(([min]) => pct >= min) || [null, null])[1];

/** A question's answer key (scrambled by tools/build_exams.py). */
const keyCache = {};
export function keyOf(q) {
  if (!q.k) return null;
  if (keyCache[q.id]) return keyCache[q.id];
  const bin = atob(q.k), salt = finals.salt, bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ salt.charCodeAt(i % salt.length);
  return (keyCache[q.id] = JSON.parse(new TextDecoder().decode(bytes)));
}

/** "1,300 classes" → {v:1300}; "7 R 32" → {v:7, r:32}; "31/24" or "1 7/24" → {v:1.29…, frac:true};
 *  null when it isn't a number. */
export function parseNum(s) {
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
export function numMatch(given, want) {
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
export function wordMatch(given, want) {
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
export const answered = (q, a) => {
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
export function score(qs, attempt) {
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
