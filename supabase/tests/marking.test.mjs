// The marking rules (no database needed):  npm run test:marking
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as M from "../functions/exams/marking.js";

// The server's pass mark and grades must be the ones the pages use.
const ctx = { window: {} };
vm.runInNewContext(readFileSync(new URL("../../js/scoring-config.js", import.meta.url), "utf8"), ctx);
const C = ctx.window.TENX_CONFIG;
assert.equal(M.PASS, C.certificate.passPct);
assert.equal(JSON.stringify(M.GRADES), JSON.stringify(C.certificate.grades));
assert.equal(M.FIRST_ATTEMPT_OFFICIAL, C.exams.firstAttemptOfficial);

let papers = 0, questions = 0;
for (const level of M.LEVELS) for (const paper of M.papersOf(level)) {
  const qs = M.paperOf(level, paper).questions;
  papers++; questions += qs.length;
  const right = {}, byHand = {};
  for (const q of qs) {
    const k = M.keyOf(q);
    if (q.type === "teacher" || q.type === "upload") byHand[q.id] = q.marks;
    else { assert.ok(k, `${q.id} has no answer key`); right[q.id] = k.a; }
  }
  const full = M.score(qs, { answers: right, teacherMarks: byHand });
  assert.equal(full.pct, 100, `${level} ${paper || "final"}: the answer key itself scores ${full.pct}%`);
  assert.equal(full.waiting, 0);
  assert.equal(M.score(qs, { answers: {} }).got, 0);
}
assert.ok(M.numMatch("1,300 classes", "1300") && M.numMatch("7 r 32", "7 R 32") && !M.numMatch("7", "7 R 32"));
assert.ok(M.numMatch("1 7/24", "31/24") && !M.numMatch("1.2916666666", "31/24"));
assert.ok(M.wordMatch("Bharathi", "Bharati") && !M.wordMatch("cat", "car"));
assert.equal(M.paperOf("constructor", ""), null);
console.log(`marking ok: ${papers} papers, ${questions} questions`);
