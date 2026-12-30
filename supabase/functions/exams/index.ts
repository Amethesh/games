// Exams: hands out the questions, marks the papers, and lets teachers review them.
//   overview  the list of papers; for a student also what is open, in progress and done
//   start     begin or carry on with a paper (students)      submit  hand it in: marked here (students)
//   view      a finished paper (its child, or their teacher) mark    teacher's marks and changes (staff)
// While a child works, the page saves the answers straight into exam_attempts.draft (row security allows
// only that column of their own open paper).
import { admin, fail, type Me, must, serve } from "../_shared/api.ts";
import { FIRST_ATTEMPT_OFFICIAL, gradeFor, keyOf, LEVELS, paperOf, papersOf, PASS, score, versionOf } from "./marking.js";

// deno-lint-ignore no-explicit-any
type Any = any;
const PROGRAM = "m3";
// everything except the draft and the answers
const LIGHT = "id, student_id, player, program, level, paper, exam_version, status, official, attempt, started_at, finished_at, active_sec, " +
  "leaves, marks, max_marks, score_pct, waiting_marks, grade, sections, code";

const PAPERS = Object.fromEntries(LEVELS.map((l: string) => [l, Object.fromEntries(papersOf(l).map((p: string) => {
  const x = paperOf(l, p);
  return [p, { questions: x.questions.length, marks: x.questions.reduce((s: number, q: Any) => s + q.marks, 0), minutes: x.minutes, sections: x.sections }];
}))]));

/** The paper as a child may see it: no answer key. */
function publicPaper(level: string, paper: string) {
  const x = paperOf(level, paper);
  // deno-lint-ignore no-unused-vars
  return { minutes: x.minutes, sections: x.sections, questions: x.questions.map(({ k, ...q }: Any) => q) };
}
const keysOf = (level: string, paper: string) =>
  Object.fromEntries(paperOf(level, paper).questions.map((q: Any) => [q.id, keyOf(q)]));

/** Same short check code as the games (js/core.js makeCode). */
function makeCode(str: string) {
  let x = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) { out += A[x % 32]; x = Math.floor(x / 32) ^ (i * 2654435761 >>> 0); x >>>= 0; }
  return out.slice(0, 3) + "-" + out.slice(3);
}

/** The score columns for an attempt, worked out from its answers and the teacher's marks. */
function marked(att: Any) {
  const s = score(paperOf(att.level, att.paper).questions,
    { answers: att.answers || {}, teacherMarks: att.teacher_marks || {}, overrides: att.overrides || {} });
  return {
    res: s.res, waitingCount: s.waitingCount,
    cols: {
      marks: s.got, max_marks: s.max, score_pct: s.pct, waiting_marks: s.waiting,
      grade: s.waiting === 0 && s.pct >= PASS ? gradeFor(s.pct) : null,
      sections: s.sections.map((x: Any) => ({ section: x.section, right: x.right, count: x.count, marks: x.got, max: x.max, waiting: x.waiting })),
    },
  };
}

async function attemptById(id: unknown): Promise<Any> {
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) fail(400, "Which exam?");
  return must(await admin.from("exam_attempts").select("*").eq("id", id).maybeSingle()) || fail(404, "This exam was not found.");
}
async function isMyStudent(me: Me, studentId: string) {
  if (me.role === "admin") return true;
  if (me.role !== "teacher") return false;
  const s = must(await admin.from("profiles").select("teacher_id").eq("id", studentId).maybeSingle()) as Any;
  return !!s && s.teacher_id === me.id;
}
const isOpen = async (me: Me, level: string) =>
  !!must(await admin.from("exam_access").select("level").eq("student_id", me.id).eq("program", PROGRAM).eq("level", level).maybeSingle());

const isObj = (x: unknown): x is Record<string, Any> => !!x && typeof x === "object" && !Array.isArray(x);
/** Only the expected parts of a draft, in the expected shape. */
function cleanDraft(d: Any, level: string, paper: string) {
  const ids = new Set(paperOf(level, paper).questions.map((q: Any) => q.id));
  const answers: Record<string, Any> = {};
  if (isObj(d?.answers)) {
    for (const [id, a] of Object.entries(d.answers)) {
      if (!ids.has(id)) continue;
      if (typeof a === "string" || typeof a === "number") answers[id] = String(a).slice(0, 4000);
      else if (isObj(a)) answers[id] = Object.fromEntries(Object.entries(a).slice(0, 60).map(([k, v]) => [k.slice(0, 4), String(v).slice(0, 20)]));
    }
  }
  const flags = Array.isArray(d?.flags) ? d.flags.filter((x: Any) => ids.has(x)) : [];
  const leaves = Array.isArray(d?.leaves)
    ? d.leaves.slice(0, 500).filter(isObj).map((x: Any) => ({ at: String(x.at).slice(0, 30), sec: Math.max(0, Math.round(+x.sec) || 0),
      q: x.q == null ? null : +x.q || null, ...(x.closed ? { closed: true } : {}) }))
    : [];
  return { answers, flags, leaves, active_sec: Math.max(0, Math.round(+d?.activeSec) || 0) };
}

/** What a finished paper looks like to the child (never the key of a final exam) or to staff (everything). */
function finished(att: Any, staff: boolean) {
  // deno-lint-ignore no-unused-vars
  const { draft, answers, teacher_marks, overrides, marked_by, flags, ...light } = att;
  if (!staff && !att.paper) return { attempt: light };
  if (!paperOf(att.level, att.paper)) return { attempt: light, missing: true };
  const { res, waitingCount } = marked(att);
  return {
    attempt: { ...light, answers, ...(staff ? { teacher_marks, overrides } : {}) },
    paper: publicPaper(att.level, att.paper), keys: keysOf(att.level, att.paper), res, waitingCount,
    current_version: versionOf(att.paper),
  };
}

serve({
  async overview(me) {
    if (me.role !== "student") return { papers: PAPERS };
    const [open, list] = await Promise.all([
      admin.from("exam_access").select("level").eq("student_id", me.id).eq("program", PROGRAM),
      admin.from("exam_attempts").select(LIGHT + ", draft").eq("student_id", me.id).order("started_at", { ascending: false }).limit(200),
    ]);
    const all = must(list) as Any[];
    return {
      papers: PAPERS,
      open: (must(open) as Any[]).map((x) => x.level),
      drafts: all.filter((a) => a.status === "in_progress").map((a) => ({ id: a.id, level: a.level, paper: a.paper, active_sec: a.active_sec,
        answered: Object.keys(a.draft?.answers || {}).length })),
      // deno-lint-ignore no-unused-vars
      done: all.filter((a) => a.status === "handed_in").map(({ draft, ...a }) => a),
    };
  },

  async start(me, b) {
    if (me.role !== "student") fail(403, "Log in as a student to take a paper.");
    const level = String(b.level || ""), paper = String(b.paper || "");
    if (!paperOf(level, paper)) fail(404, "This paper is not available.");
    if (!paper && !(await isOpen(me, level))) fail(403, "Your teacher opens the final exam when you are ready.");
    const mine = () => admin.from("exam_attempts").select("*").eq("student_id", me.id).eq("program", PROGRAM).eq("level", level).eq("paper", paper);
    let att = must(await mine().eq("status", "in_progress").maybeSingle()) as Any;
    if (att && b.fresh) {   // start again: the answers go, but the record of leaving a final exam stays
      const draft = { answers: {}, flags: [], current: 0, leaves: att.draft?.leaves || [] };
      att = must(await admin.from("exam_attempts").update({ draft, active_sec: 0, exam_version: versionOf(paper) })
        .eq("id", att.id).eq("status", "in_progress").select("*").single());
    }
    if (!att) {
      const before = await admin.from("exam_attempts").select("id", { count: "exact", head: true }).eq("student_id", me.id)
        .eq("program", PROGRAM).eq("level", level).eq("paper", paper);
      if (before.error) throw before.error;
      const ins = await admin.from("exam_attempts").insert({ student_id: me.id, player: me.full_name, program: PROGRAM, level, paper,
        exam_version: versionOf(paper), attempt: (before.count || 0) + 1, draft: { answers: {}, flags: [], current: 0, leaves: [] } }).select("*").single();
      // opened twice at the same moment (two tabs): both carry on with the same paper
      att = ins.error?.code === "23505" ? must(await mine().eq("status", "in_progress").single()) : must(ins);
    }
    return { attempt: att, paper: publicPaper(level, paper) };
  },

  async submit(me, b) {
    const att = await attemptById(b.attempt_id);
    if (att.student_id !== me.id || me.role !== "student") fail(403, "This is not your exam.");
    if (att.status !== "in_progress") return finished(att, false);   // sent twice: already marked
    if (!paperOf(att.level, att.paper)) fail(404, "This paper is no longer available.");
    const d = cleanDraft(b.draft, att.level, att.paper), now = new Date();
    const wall = Math.round((+now - Date.parse(att.started_at)) / 1000);
    att.answers = d.answers;
    const { cols } = marked(att);
    const row: Any = { ...cols, status: "handed_in", finished_at: now.toISOString(), answers: d.answers, flags: d.flags, leaves: att.paper ? null : d.leaves,
      active_sec: Math.min(d.active_sec, Math.max(wall, 0)), draft: {}, exam_version: versionOf(att.paper),
      code: makeCode([att.level + (att.paper ? "|" + att.paper : ""), att.player.toLowerCase(), cols.score_pct, now.toISOString(), "10x-exam"].join("|")) };
    if (!att.paper) {
      const off = must(await admin.from("exam_attempts").select("id").eq("student_id", me.id).eq("program", att.program).eq("level", att.level).eq("official", true).limit(1)) as Any[];
      row.official = FIRST_ATTEMPT_OFFICIAL ? !off.length : true;
      if (row.official && off.length) must(await admin.from("exam_attempts").update({ official: false }).in("id", off.map((x) => x.id)));
    }
    const saved = must(await admin.from("exam_attempts").update(row).eq("id", att.id).eq("status", "in_progress").select("*").maybeSingle()) as Any;
    if (!saved) return finished(await attemptById(att.id), false);
    // handed in: the final closes again until the teacher opens it for another try
    if (!att.paper) must(await admin.from("exam_access").delete().eq("student_id", me.id).eq("program", att.program).eq("level", att.level));
    return finished(saved, false);
  },

  async view(me, b) {
    const att = await attemptById(b.attempt_id);
    if (att.status !== "handed_in") fail(400, "This paper has not been handed in yet.");
    if (me.role === "student" ? att.student_id !== me.id : !(await isMyStudent(me, att.student_id))) fail(403, "This is not one of your students.");
    return finished(att, me.role !== "student");
  },

  /** { attempt_id, question, mark: number|null }  { attempt_id, question, override: true|false|null }  { attempt_id, official: bool } */
  async mark(me, b) {
    const att = await attemptById(b.attempt_id);
    if (!(await isMyStudent(me, att.student_id))) fail(403, "This is not one of your students.");
    if (att.status !== "handed_in") fail(400, "This paper has not been handed in yet.");
    const P = paperOf(att.level, att.paper) || fail(404, "This paper is no longer available.");
    if (b.question != null) {
      const q = P.questions.find((x: Any) => x.id === b.question) || fail(400, "Unknown question.");
      const byTeacher = q.type === "teacher" || q.type === "upload";
      if ("mark" in b && byTeacher) {
        if (b.mark == null || b.mark === "") delete att.teacher_marks[q.id];
        else if (!isFinite(+b.mark)) fail(400, "Type a number.");
        else att.teacher_marks[q.id] = Math.max(0, Math.min(q.marks, +b.mark));
      }
      if ("override" in b && !byTeacher) {
        if (typeof b.override === "boolean") att.overrides[q.id] = b.override; else delete att.overrides[q.id];
      }
    }
    if (typeof b.official === "boolean" && !att.paper) {
      if (b.official) {
        must(await admin.from("exam_attempts").update({ official: false }).eq("student_id", att.student_id).eq("program", att.program)
          .eq("level", att.level).eq("official", true).neq("id", att.id));
      }
      att.official = b.official;
    }
    const { cols } = marked(att);
    const saved = must(await admin.from("exam_attempts").update({ ...cols, teacher_marks: att.teacher_marks, overrides: att.overrides,
      official: att.official, marked_by: me.id }).eq("id", att.id).select("*").single());
    return finished(saved, true);
  },
});
