// Accounts, results, exams and certificates against a local Supabase:  npx supabase start && npm run test:api
// Above all: what each person must NOT be able to do.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import * as M from "../functions/exams/marking.js";
import { anon, firstAdmin, login, root, URL_ } from "./helpers.mjs";

let n = 0;
const ok = (cond, what) => { n++; assert.ok(cond, what); };
const denied = (r, what) => ok(r.error || (Array.isArray(r.data) && r.data.length === 0), what + " must be refused");

// ---------- accounts ----------
const { client: admin } = await firstAdmin();
let r = await admin.call("accounts", { action: "create", people: [{ role: "teacher", full_name: "Teacher A" }, { role: "teacher", full_name: "Teacher B" }] });
const [ta, tb] = r.people;
ok(ta.ok && tb.ok && /^T\d+$/.test(ta.login_id), "admin adds teachers");
const A = await login(ta.login_id, ta.password), B = await login(tb.login_id, tb.password);
r = await A.call("accounts", { action: "create", people: [{ full_name: "Riya Sharma", program: "m3", notes: "secret note" }, { full_name: "Aarav", program: "vedic" },
  { full_name: "" }, { full_name: "Bad date", dob: "2015-02-30" }, { full_name: "Sneaky", role: "admin" }, { full_name: "Not mine", teacher_id: tb.id }] });
const [riya, aarav, noName, badDate, sneaky, notMine] = r.people;
ok(riya.ok && aarav.ok && /^S\d+$/.test(riya.login_id), "teacher adds students");
ok(!noName.ok && !badDate.ok && !sneaky.ok, "bad rows are refused one by one");
ok(notMine.ok, "row with someone else's teacher is added");
ok((await A.from("profiles").select("teacher_id").eq("id", notMine.id).single()).data.teacher_id === A.me, "… but to the teacher's own class");
r = await B.call("accounts", { action: "create", people: [{ full_name: "Kabir" }] });
const kabir = r.people[0];
const many = await admin.call("accounts", { action: "create", people: Array.from({ length: 40 }, (_, i) => ({ full_name: "Bulk " + i, program: "m3", teacher_id: ta.id })) });
ok(new Set(many.people.map((p) => p.login_id)).size === 40 && many.people.every((p) => p.ok), "40 at once get 40 different IDs");
ok((await admin.call("accounts", { action: "create", people: Array(51).fill({ full_name: "x" }) })).status === 400, "more than 50 at once is refused");

let R = await login(riya.login_id, riya.password); const V = await login(aarav.login_id, aarav.password);
ok((await R.call("accounts", { action: "create", people: [{ full_name: "x" }] })).status === 403, "students can't add accounts");
ok((await R.call("accounts", { action: "reset_password", id: aarav.id })).status === 403, "students can't reset passwords");
ok((await R.call("accounts", { action: "update", id: riya.id, fields: { program: "vedic" } })).status === 403, "students can't edit themselves");
ok((await B.call("accounts", { action: "reset_password", id: riya.id })).status === 403, "teachers can't touch another class");
ok((await A.call("accounts", { action: "reset_password", id: tb.id })).status === 403, "teachers can't touch teachers");
ok((await A.call("accounts", { action: "constructor" })).status === 400, "unknown action");
ok((await fetch(URL_ + "/functions/v1/accounts", { method: "POST", body: "{}" })).status === 401, "no login, no function");

// ---------- who sees whom ----------
const names = async (c) => (await c.from("profiles").select("full_name")).data.map((x) => x.full_name);
assert.deepEqual(await names(R), ["Riya Sharma"]); n++;
ok(!(await names(A)).includes("Kabir") && (await names(A)).includes("Riya Sharma"), "teacher sees own class only");
ok((await names(admin)).includes("Kabir"), "admin sees everyone");
denied(await anon().from("profiles").select("full_name"), "reading people without a login");
denied(await A.from("profiles").select("notes"), "reading the notes column directly");
ok((await R.rpc("student_notes", { p_student: riya.id })).data === null, "a child can't read staff notes");
ok((await A.rpc("student_notes", { p_student: riya.id })).data === "secret note", "their teacher can");
ok((await B.rpc("student_notes", { p_student: riya.id })).data === null, "another teacher can't");
denied(await R.from("profiles").update({ role: "admin" }).eq("id", riya.id).select("id"), "making yourself admin");
denied(await R.from("profiles").insert({ id: randomUUID(), role: "admin", login_id: "X99", full_name: "x" }), "inserting a profile");
denied(await R.rpc("next_login_id", { p_role: "student" }), "using up login IDs");
// someone who signs up by themselves (or an old-website login not brought over yet) gets nothing
{ const email = `stranger${Date.now()}@example.com`; await root.auth.admin.createUser({ email, password: "stranger1", email_confirm: true });
  const c = anon(); await c.auth.signInWithPassword({ email, password: "stranger1" });
  denied(await c.from("profiles").select("id"), "stranger reading people");
  ok((await c.rpc("my_start")).data.me === null, "a stranger is nobody");
  denied(await c.from("game_results").insert({ id: randomUUID(), student_id: (await c.auth.getUser()).data.user.id, game_id: "x", game_title: "x", score_pct: 1, finished_at: new Date().toISOString() }), "stranger saving a game"); }

// ---------- results ----------
const game = (sid, o = {}) => ({ id: randomUUID(), student_id: sid, game_id: "flipcard", game_title: "FlipCard", category: "memory", score_pct: 80, target: 70, target_met: false,
  duration_sec: 60, finished_at: new Date().toISOString(), detail: { rounds: [] }, ...o });
const g1 = game(riya.id, { enrolled_program: "vedic", finished_at: new Date(Date.now() + 9e8).toISOString() });
ok(!(await R.from("game_results").insert(g1)).error, "a child saves a game");
ok(!(await R.from("game_results").upsert(g1, { onConflict: "id", ignoreDuplicates: true })).error, "sending it twice is fine");
r = (await R.from("game_results").select("*")).data;
ok(r.length === 1 && r[0].enrolled_program === "m3" && r[0].target_met === true && new Date(r[0].finished_at) <= new Date(Date.now() + 1000), "saved once; programme, target and clock are set by the server");
denied(await R.from("game_results").insert(game(aarav.id)), "saving a game for someone else");
denied(await A.from("game_results").insert(game(riya.id)), "a teacher adding a game");
denied(await R.from("game_results").update({ score_pct: 100 }).eq("id", g1.id).select("id"), "changing a score");
denied(await R.from("game_results").delete().eq("id", g1.id).select("id"), "deleting a score");
denied(await R.from("game_results").insert(game(riya.id, { score_pct: 101 })), "101%");
denied(await R.from("game_results").insert(game(riya.id, { detail: { x: "y".repeat(210000) } })), "a huge result");
const feed = async (c) => (await c.rpc("results_feed", { p_from: "2000-01-01", p_to: "2100-01-01" })).data;
ok((await feed(R)).length === 1 && (await feed(V)).length === 0 && (await feed(A)).length === 1 && (await feed(B)).length === 0, "the feed follows the same rules");
ok((await anon().rpc("results_feed", { p_from: "2000-01-01", p_to: "2100-01-01" })).error, "feed without a login");
r = (await R.rpc("my_start")).data;
ok(r.me.login_id === riya.login_id && r.recent.length === 1 && !("notes" in r.me), "my_start");

// ---------- pause weeks ----------
const mon = "2026-12-28";
ok(!(await A.from("pause_weeks").insert({ week_start: mon, teacher_id: A.me })).error, "teacher pauses own class");
ok(!(await A.from("pause_weeks").insert({ week_start: mon, student_id: riya.id })).error, "teacher pauses one child");
denied(await A.from("pause_weeks").insert({ week_start: mon }), "teacher pausing the whole school");
denied(await A.from("pause_weeks").insert({ week_start: mon, teacher_id: B.me }), "teacher pausing another class");
denied(await A.from("pause_weeks").insert({ week_start: "2026-12-29", teacher_id: A.me }), "a week that starts on Tuesday");
denied(await R.from("pause_weeks").insert({ week_start: mon, student_id: riya.id }), "a child pausing");
ok((await R.from("pause_weeks").select("*")).data.length === 2 && (await V.from("pause_weeks").select("*")).data.length === 1, "children see the pauses that apply to them");

// ---------- exams ----------
const secret = (x) => JSON.stringify(x);
r = await R.call("exams", { action: "start", level: "Beginner", paper: "" });
ok(r.status === 403, "a final is closed until the teacher opens it");
denied(await R.from("exam_access").insert({ student_id: riya.id, level: "Beginner" }), "a child opening the final");
denied(await B.from("exam_access").insert({ student_id: riya.id, level: "Beginner" }), "another teacher opening it");
ok(!(await A.from("exam_access").insert({ student_id: riya.id, level: "Beginner" })).error, "their teacher opens it");
const [s1, s2] = await Promise.all([1, 2].map(() => R.call("exams", { action: "start", level: "Beginner", paper: "" })));
ok(s1.status === 200 && s1.attempt.id === s2.attempt.id, "two tabs share one paper");
ok(s1.paper.questions.length > 10 && !s1.paper.questions.some((q) => "k" in q), "questions come without the key");
const id = s1.attempt.id;
ok(!(await R.from("exam_attempts").update({ draft: { answers: { BEG01: "7" } }, active_sec: 5 }).eq("id", id).select("id").single()).error, "autosave");
denied(await R.from("exam_attempts").update({ score_pct: 100 }).eq("id", id).select("id"), "writing your own score");
denied(await R.from("exam_attempts").update({ official: true }).eq("id", id).select("id"), "writing official");
denied(await V.from("exam_attempts").update({ draft: {} }).eq("id", id).select("id"), "changing someone else's paper");
ok((await V.call("exams", { action: "submit", attempt_id: id, draft: {} })).status === 403, "handing in someone else's paper");
const qs = M.paperOf("Beginner", "").questions, answers = {};
qs.forEach((q, i) => { const k = M.keyOf(q); if (k) answers[q.id] = i % 10 === 0 ? "wrong" : q.type === "grid" ? k.a : k.a; });
r = await R.call("exams", { action: "submit", attempt_id: id, draft: { answers, activeSec: 1e9, leaves: [{ at: new Date().toISOString(), sec: 5, q: 3 }], flags: ["nope"] } });
const want = M.score(qs, { answers });
ok(r.status === 200 && r.attempt.score_pct === want.pct && r.attempt.official && r.attempt.active_sec < 1000, "marked on the server");
ok(!r.keys && !r.res && !r.paper, "the child never gets the key or which answers were wrong");
ok((await R.call("exams", { action: "submit", attempt_id: id, draft: { answers: {} } })).attempt.score_pct === want.pct, "handing in twice changes nothing");
denied(await R.from("exam_attempts").update({ draft: {} }).eq("id", id).select("id"), "changing a paper after handing in");
ok((await R.call("exams", { action: "start", level: "Beginner", paper: "" })).status === 403, "the final closes again afterwards");
ok(!("keys" in await R.call("exams", { action: "view", attempt_id: id })), "viewing it later doesn't show the key either");
ok((await B.call("exams", { action: "view", attempt_id: id })).status === 403, "another teacher can't open it");
ok((await R.call("exams", { action: "mark", attempt_id: id, question: qs[0].id, override: true })).status === 403, "a child can't mark");
r = await A.call("exams", { action: "view", attempt_id: id });
ok(r.keys && r.res && r.attempt.leaves.length === 1, "the teacher sees the answers, the key and the leaves");
const before = r.attempt.marks, wrong = qs.find((q) => answers[q.id] === "wrong");
r = await A.call("exams", { action: "mark", attempt_id: id, question: wrong.id, override: true });
ok(r.attempt.marks === before + wrong.marks, "mark right");
r = await A.call("exams", { action: "mark", attempt_id: id, question: wrong.id, override: null });
ok(r.attempt.marks === before, "undo");
await A.from("exam_access").insert({ student_id: riya.id, level: "Beginner" });
const again = await R.call("exams", { action: "start", level: "Beginner", paper: "" });
r = await R.call("exams", { action: "submit", attempt_id: again.attempt.id, draft: { answers: {} } });
ok(!r.attempt.official && r.attempt.attempt === 2, "the second try is practice");
r = await A.call("exams", { action: "mark", attempt_id: again.attempt.id, official: true });
ok(r.attempt.official && (await A.from("exam_attempts").select("id").eq("student_id", riya.id).eq("official", true)).data.length === 1, "one official result at a time");
r = await V.call("exams", { action: "start", level: "Beginner", paper: "Model" });
ok(r.status === 200, "practice papers are always open");
r = await V.call("exams", { action: "submit", attempt_id: r.attempt.id, draft: { answers: {} } });
ok(r.keys && r.res && !r.attempt.official, "and show the right answers afterwards");
r = await V.call("exams", { action: "overview" });
ok(r.done.length === 1 && !secret(r).includes('"k"'), "overview");
ok((await V.call("exams", { action: "start", level: "__proto__", paper: "" })).status === 404, "odd level names");

// ---------- certificates ----------
const cert = (o = {}) => ({ p_student: riya.id, p_name: "Riya Sharma", p_program: "m3", p_level: "Beginner", p_pct: 92, p_grade: "A", p_date: "2026-12-30", p_prefix: "M3-BEG", p_brand: "10x", p_signer: "", ...o });
r = await A.rpc("issue_certificate", cert());
ok(/^M3-BEG-2612-[2-9A-HJKMNP-Z]{4}$/.test(r.data), "certificate number " + r.data);
ok((await A.rpc("issue_certificate", cert())).data === r.data, "printing again keeps the number");
denied(await R.rpc("issue_certificate", cert()), "a child making a certificate");
denied(await B.rpc("issue_certificate", cert()), "a certificate for another class");
denied(await anon().rpc("issue_certificate", cert()), "a certificate without a login");
let v = (await anon().rpc("verify_certificate", { p_no: r.data.toLowerCase() })).data;
ok(v.length === 1 && v[0].name === "Riya Sharma" && !v[0].withdrawn && !("score_pct" in v[0]) && !("student_id" in v[0]), "anyone can check a number, without the private parts");
denied(await anon().from("certificates").select("no"), "listing certificates");
ok((await R.from("certificates").select("no")).data.length === 1, "the child sees their certificate");
denied(await A.from("certificates").update({ grade: "A+" }).eq("no", r.data).select("no"), "changing a grade");
await A.from("certificates").update({ revoked_at: new Date().toISOString() }).eq("no", r.data);
ok((await anon().rpc("verify_certificate", { p_no: r.data })).data[0].withdrawn, "a withdrawn certificate says so");

// ---------- passwords and switching off ----------
ok((await R.call("accounts", { action: "change_password", password: "abc" })).status === 400, "too short");
ok((await R.call("accounts", { action: "change_password", password: "rainbow9" })).ok, "first login: choose a password");
ok((await R.call("accounts", { action: "change_password", password: "rainbow10" })).status === 401, "a new password ends every open login");
R = await login(riya.login_id, "rainbow9");
ok((await R.rpc("my_start")).data.me.must_change_password === false, "no second forced change");
ok((await R.call("accounts", { action: "change_password", password: "rainbow10" })).status === 400, "later the current password is needed");
ok((await R.call("accounts", { action: "change_password", password: "rainbow10", current: "rainbow9" })).ok, "and then it works");
await assert.rejects(login(riya.login_id, riya.password)); n++;
R = await login(riya.login_id, "rainbow10");
r = await A.call("accounts", { action: "new_id", id: riya.id });
ok(r.ok && r.old_id === riya.login_id && await login(r.login_id, "rainbow10"), "a new ID keeps the password");
ok((await A.call("accounts", { action: "set_active", id: riya.id, active: false })).ok, "switch off");
ok((await R.from("game_results").select("id")).data.length === 0, "an open session loses access at once");
denied(await R.from("game_results").insert(game(riya.id)), "saving after being switched off");
await assert.rejects(login(r.login_id, "rainbow10")); n++;
await A.call("accounts", { action: "set_active", id: riya.id, active: true });
ok(await login(r.login_id, "rainbow10"), "switch on again");
ok((await admin.call("accounts", { action: "set_active", id: admin.me, active: false })).status === 400, "admins can't lock themselves out");
console.log(`api ok: ${n} checks`);
process.exit(0);
