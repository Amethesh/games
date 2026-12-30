// The website in a real browser against a local Supabase: node supabase/tests/pages.test.mjs
// First: npx supabase start, and "npm start" in another window (http://localhost:3000). Needs Playwright.
// SHOTS=/some/folder also saves a picture of every page.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { firstAdmin, root } from "./helpers.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");

const SITE = process.env.SITE || "http://localhost:3000", SHOTS = process.env.SHOTS;
const browser = await chromium.launch();
let checks = 0;
const ok = (v, what) => { assert.ok(v, what); checks++; };
const errors = [];
/** A new, separate browser (its own login). */
async function person(who, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 }, ...options });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => errors.push(`${who} ${p.url()}: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !p.mayFail) errors.push(`${who} ${p.url()}: ${m.text()}`); });
  p.ready = () => p.waitForFunction(() => window.TenXApp && TenXApp.me && !document.querySelector('script[type="tenx/app"]') && !document.querySelector(".tenx-gate"));
  p.open = async (path) => { await p.goto(`${SITE}/${path}`); await p.ready(); };
  p.login = async (id, pw) => { await p.fill("#loginId", id); await p.fill("#password", pw); await p.click("#go"); };
  p.shot = async (name) => { if (SHOTS) { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); } };
  return p;
}
const step = async (name, work) => { const t = Date.now(); await work(); console.log(`ok  ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); };
const row = async (table, match) => (await root.from(table).select("*").match(match)).data;

const boss = await firstAdmin();
const admin = await person("admin"), kid = await person("student"), logins = {};
const tag = Date.now().toString(36);   // so the test can be repeated on the same database

await step("nothing opens without a login, and the login goes back to the page asked for", async () => {
  await kid.goto(`${SITE}/games/fast-maths.html?name=Old&level=Beginner&target=70`);
  await kid.waitForURL(/login\.html\?next=/);
  await kid.shot("login");
  await kid.login("S9999", "wrong-one");
  kid.mayFail = true;
  await kid.waitForSelector("#msg:not([hidden])");
  ok(/not right/.test(await kid.textContent("#msg")), "wrong password is explained");
  await admin.goto(`${SITE}/people.html`);
  await admin.waitForURL(/login\.html/);
  await admin.login(boss.id, boss.password);
  await admin.waitForURL(/people\.html/); await admin.ready();
  kid.mayFail = false; errors.length = 0;
});

await step("admin adds a teacher, a student and a class", async () => {
  await admin.click('[data-tab="staff"]'); await admin.click("#bAdd");
  await admin.fill("[name=full_name]", `Tara Teacher ${tag}`);
  await admin.click("dialog .btn.green"); await admin.waitForSelector(".pp-slip");
  const slip = async (p, n = 0) => p.locator(".pp-slip").nth(n).locator("b").allTextContents();
  logins.teacher = await slip(admin);
  ok(/^T\d{4}$/.test(logins.teacher[0]), "teacher ID"); await admin.shot("slip");
  await admin.click("[data-close]"); await admin.click('[data-tab="student"]');
  await admin.click("#bAdd"); await admin.shot("add-student");
  await admin.fill("[name=full_name]", `Riya <b>Sharma</b> ${tag}`);
  await admin.selectOption("[name=level]", "Beginner");
  await admin.selectOption("dialog [name=teacher_id]", { label: `Tara Teacher ${tag}` });
  await admin.fill("[name=notes]", "Shy at first");
  await admin.click("dialog .btn.green"); await admin.waitForSelector(".pp-slip");
  logins.kid = await slip(admin); ok(/^S\d{4}$/.test(logins.kid[0]), "student ID");
  await admin.click("[data-close]");
  await admin.click("#bMany");
  await admin.fill("[name=list]", `Name, Date of birth, Parent, Phone, Email\nAnu ${tag}, 15/08/2016, Meera, 98765 43210\nBala ${tag}\t2015-02-03\nBad date ${tag}, 45/99/2016`);
  ok(/Add 3 students/.test(await admin.textContent("#mGo")), "heading row left out"); await admin.shot("add-many");
  await admin.click("#mGo"); await admin.waitForSelector(".pp-slip");
  ok(await admin.locator(".pp-slip .bad").count() === 1, "only the bad line is refused"); await admin.shot("slips");
  await admin.click("[data-close]");
  await admin.fill("#q", tag); await admin.waitForFunction(() => document.querySelectorAll(".pp-table tbody tr").length === 3);
  const [anu] = await row("profiles", { full_name: `Anu ${tag}` });
  ok(anu.dob === "2016-08-15" && anu.parent_name === "Meera" && anu.program === "m3", "details of the pasted list are saved");
  await admin.shot("people");
});

await step("admin edits, gives a new password, switches off and on", async () => {
  admin.on("dialog", (d) => d.accept());
  await admin.click(`.pp-link:has-text("Riya")`); await admin.waitForSelector("[name=notes]");
  ok(await admin.inputValue("[name=notes]") === "Shy at first", "notes shown to staff"); await admin.shot("edit");
  await admin.fill("[name=parent_name]", "Meera"); await admin.click("dialog .btn.green");
  await admin.waitForFunction(() => !document.querySelector("dialog").open);
  const [r] = await row("profiles", { login_id: logins.kid[0] });
  ok(r.parent_name === "Meera" && r.notes === "Shy at first" && r.full_name === `Riya <b>Sharma</b> ${tag}`, "edit keeps the rest");
  logins.kidId = r.id;
  await admin.click(`.pp-link:has-text("Riya")`); await admin.click("#ePw"); await admin.waitForSelector(".pp-slip");
  logins.kid = await admin.locator(".pp-slip b").allTextContents(); await admin.click("[data-close]");
  await admin.click(`.pp-link:has-text("Bala")`); await admin.click("#eOff");
  await admin.waitForFunction(() => document.querySelectorAll(".pp-table tbody tr").length === 2);
  await admin.check("#fOff"); await admin.waitForSelector("tr.off");
  await admin.click(`.pp-link:has-text("Bala")`); await admin.click("#eOff"); await admin.waitForSelector(".pp-empty");
  await admin.uncheck("#fOff"); await admin.waitForFunction(() => document.querySelectorAll(".pp-table tbody tr").length === 3);
  ok(true, "switched off and on");
});

await step("student logs in, chooses a password, and lands on the game from the old link", async () => {
  await kid.login(...logins.kid);
  await kid.waitForURL(/password\.html/); await kid.waitForFunction(() => !document.getElementById("go").disabled);
  ok((await kid.textContent("#title")).includes(`Riya <b>Sharma</b>`), "name is text, not HTML");
  ok(!(await kid.isVisible("#current")), "the first password is not asked for again"); await kid.shot("first-password");
  await kid.fill("#password", "rainbow7"); await kid.fill("#again", "rainbow7"); await kid.click("#go");
  await kid.waitForURL(/fast-maths\.html\?.*target=70/); await kid.ready();
  ok((await kid.inputValue("#pname")).startsWith("Riya"), "the login's name, not the link's"); await kid.shot("game-start");
});

/** Plays one FastMaths quiz to the end; every answer is the first choice. */
async function playMaths() {
  await kid.waitForSelector("#startBtn"); await kid.click("#startBtn");
  await kid.waitForFunction(() => {
    if (document.querySelector("#resultCard")) return true;
    const b = document.querySelector("#qmOpts .qm-opt:not([disabled])"); if (b) b.click();
    return false;
  }, null, { timeout: 45000, polling: 120 });
}
await step("a finished game is saved in the database", async () => {
  await kid.open("games/fast-maths.html?level=Beginner&questions=5&seconds=5");
  await playMaths();
  await kid.waitForSelector(".save-note.ok"); await kid.shot("game-result");
  const got = await row("game_results", { student_id: logins.kidId });
  ok(got.length === 1 && got[0].game_id === "fastMaths", "one FastMaths result in the database");
});

await step("without a connection a game is kept, and sent later", async () => {
  await kid.open("games/fast-maths.html?level=Beginner&questions=5&seconds=5");
  kid.mayFail = true;
  await kid.route(/54321/, (r) => r.abort());
  await playMaths();
  await kid.waitForFunction(() => /No connection|kept on this device/.test((document.querySelector(".save-note") || {}).textContent || ""));
  ok((await row("game_results", { student_id: logins.kidId })).length === 1, "not sent yet");
  await kid.unroute(/54321/); await kid.evaluate(() => TenXApp.flush());
  await kid.waitForSelector(".save-note.ok"); kid.mayFail = false;
  ok((await row("game_results", { student_id: logins.kidId })).length === 2, "sent when back online");
});

await step("student's own hub, progress and no staff pages", async () => {
  await kid.open("index.html"); await kid.shot("hub-student");
  ok(await kid.locator('a[href^="people.html"]:visible').count() === 0, "no staff links");
  await kid.open("dashboard.html"); await kid.waitForTimeout(600); await kid.shot("dashboard-student");
  ok(!(await kid.textContent("body")).includes(`Anu ${tag}`), "no other children");
  await kid.goto(`${SITE}/people.html`); await kid.waitForURL(/index\.html/);
  await kid.goto(`${SITE}/certificate.html`); await kid.waitForURL(/index\.html/);
  ok(true, "staff pages send a student home");
});

const teacher = await person("teacher");
await step("teacher sees only their own student, and opens the final exam", async () => {
  await teacher.goto(`${SITE}/people.html`); await teacher.waitForURL(/login/);
  await teacher.login(...logins.teacher);
  await teacher.waitForURL(/password\.html/); await teacher.waitForFunction(() => !document.getElementById("go").disabled);
  await teacher.fill("#password", "teach-well-1"); await teacher.fill("#again", "teach-well-1"); await teacher.click("#go");
  await teacher.waitForURL(/people\.html/); await teacher.ready(); await teacher.waitForSelector(".pp-table");
  ok(await teacher.locator(".pp-table tbody tr").count() === 1, "only their own"); await teacher.shot("people-teacher");
  ok(!(await teacher.isVisible('[data-tab="staff"]')), "no staff list");
  await teacher.open("index.html"); await teacher.shot("hub-teacher");
  await teacher.open(`dashboard.html?student=${logins.kid[0]}`); await teacher.waitForTimeout(800); await teacher.shot("dashboard-teacher");
  const open = teacher.locator('button:has-text("Open")').first();
  ok(await open.count() === 1, "a button to open the final exam"); await open.click();
  await teacher.waitForTimeout(800);
  ok((await row("exam_access", { student_id: logins.kidId })).length >= 1, "final exam opened"); await teacher.shot("dashboard-exam-open");
});

await step("student takes the final exam: saved while typing, carried on after closing", async () => {
  await kid.open("exam.html?level=Beginner&paper="); await kid.waitForSelector("#exStart"); await kid.shot("exam-start");
  await kid.click("#exStart"); await kid.waitForSelector("#exQ .ex-body");
  const fill = async () => {
    const a = kid.locator("#exQ #exA"), c = kid.locator("#exQ .ex-choice");
    if (await a.count()) await a.fill("7"); else if (await c.count()) await c.first().click();
  };
  await fill(); await kid.click("#exNext"); await fill(); await kid.shot("exam-question");
  await kid.waitForFunction(() => /Saved ✓/.test(document.querySelector("#exSaved").textContent));
  const [a] = await row("exam_attempts", { student_id: logins.kidId });
  ok(Object.keys(a.draft.answers).length === 2, "two answers in the database");
  await kid.evaluate(() => localStorage.removeItem("tenx.exam.copy"));
  await kid.open("exam.html"); await kid.waitForSelector("#exRestart"); await kid.click("#exStart"); await kid.waitForSelector("#exQ .ex-body");
  ok(await kid.locator("#exNav .done").count() === 2, "answers are back");
  const away = kid.locator(".ex-away button"); if (await away.count()) await away.click();
  await kid.click("#exFinish"); await kid.click("#exSubmit"); await kid.click('.rest-modal [data-r="1"]');
  await kid.waitForSelector(".ex-badge.off"); await kid.shot("exam-result");
  ok(!(await kid.textContent("body")).includes("The right answers"), "final exam never shows the answers");
  await kid.click("#exAgain"); await kid.waitForSelector("#exPapers"); await kid.click('#exPapers [data-p="Revision 1"]'); await kid.click("#exStart");
  await kid.waitForSelector("#exQ .ex-body"); await fill();
  await kid.click("#exFinish"); await kid.click("#exSubmit"); await kid.click('.rest-modal [data-r="1"]'); await kid.waitForSelector(".ex-answers");
  await kid.shot("practice-result"); ok(true, "practice paper shows the right answers");
});

let certNo = "";
await step("teacher reviews the exam and marks it", async () => {
  await teacher.open("exam.html?review=1"); await teacher.waitForSelector("tr[data-id]"); await teacher.shot("review-list");
  await teacher.locator("tr[data-id]", { hasText: "Official" }).click(); await teacher.waitForSelector(".ex-rv-q"); await teacher.shot("review-one");
  const before = (await row("exam_attempts", { student_id: logins.kidId, official: true }))[0];
  await teacher.locator(".ex-rv-q.bad button").first().click(); await teacher.waitForTimeout(900);
  const after = (await row("exam_attempts", { student_id: logins.kidId, official: true }))[0];
  ok(after.marks > before.marks, "marking an answer right adds its mark");
});

await step("certificate: number from the database, public check, withdrawn", async () => {
  await teacher.addInitScript(() => { window.print = () => { window.printed = true; }; });
  await teacher.open(`certificate.html?student=${logins.kidId}&name=Riya%20Sharma&program=m3&level=Beginner&pct=92&date=2026-12-01`);
  await teacher.waitForFunction(() => document.body.dataset.ready === "1"); await teacher.shot("certificate-form");
  await teacher.click("#bPrint"); await teacher.waitForFunction(() => window.printed);
  certNo = await teacher.inputValue("#fNo");
  ok(/^M3-BEG-2612-[A-Z0-9]{4,}$/.test(certNo), `number ${certNo}`); await teacher.shot("certificate-given");
  await teacher.evaluate(() => { window.printed = false; }); await teacher.click("#bPrint"); await teacher.waitForFunction(() => window.printed);
  ok((await teacher.inputValue("#fNo")) === certNo && (await row("certificates", { student_id: logins.kidId })).length === 1, "printing again keeps the number");
  await kid.open("index.html"); ok(await kid.locator(`a[href*="${certNo}"]`).count() === 1, "on the student's hub");
  await kid.open(`certificate.html?cert=${certNo}`); await kid.waitForFunction(() => document.body.dataset.ready === "1"); await kid.shot("certificate-student");
  ok(!(await kid.isVisible("#form")), "the student only sees it");
  const stranger = await person("visitor");
  await stranger.goto(`${SITE}/verify.html?no=${certNo.toLowerCase()}`); await stranger.waitForSelector("#cert:not([hidden])");
  ok(/Riya Sharma[\s\S]*Beginner/.test(await stranger.textContent("#cert")), "anyone can check it"); await stranger.shot("verify");
  await stranger.goto(`${SITE}/verify.html?no=M3-BEG-2612-NOPE`); await stranger.waitForFunction(() => /no certificate/.test(document.getElementById("msg").textContent));
  teacher.on("dialog", (d) => d.accept());
  await teacher.click(`[data-no="${certNo}"]`); await teacher.waitForFunction(() => /Withdrawn/.test(document.getElementById("givenList").textContent));
  await stranger.goto(`${SITE}/verify.html?no=${certNo}`); await stranger.waitForFunction(() => /withdrawn/.test(document.getElementById("msg").textContent));
  ok(true, "withdrawn is shown");
});

await step("every game opens", async () => {
  await kid.open("index.html");
  const links = [...new Set(await kid.$$eval('a[href*="games/"]', (as) => as.map((a) => a.getAttribute("href").split("?")[0])))];
  ok(links.length >= 15, `${links.length} games on the hub`);
  for (const l of links) { await kid.open(l); await kid.waitForSelector("#startBtn"); }
});

await step("phone size, and logging out", async () => {
  await kid.setViewportSize({ width: 390, height: 800 }); await admin.setViewportSize({ width: 390, height: 800 });
  for (const [p, pages] of [[kid, ["index.html", "exam.html", "dashboard.html"]], [admin, ["index.html", "people.html", "dashboard.html", "certificate.html", "exam.html?review=1"]]]) {
    for (const x of pages) {
      await p.open(x); await p.waitForTimeout(500); await p.shot(`phone-${p === kid ? "student" : "admin"}-${x.replace(/\W+/g, "-")}`);
      const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      ok(wide <= 1, `${x} fits a phone (${wide}px too wide)`);
    }
  }
  await kid.open("index.html"); await kid.click(".who summary"); await kid.shot("phone-menu"); await kid.click(".who-menu button"); await kid.waitForURL(/login\.html/);
  ok(await kid.evaluate(() => !localStorage.getItem("tenx.history") && !localStorage.getItem("tenx.auth")), "nothing personal left on the device");
  await kid.goto(`${SITE}/index.html`); await kid.waitForURL(/login\.html/);
});

await browser.close();
assert.deepEqual(errors, [], "errors in the browser console");
console.log(`PASS ${checks} checks`);
