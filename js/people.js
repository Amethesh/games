/* The 10X School — students and staff (people.html): find, add, edit, new passwords, switch off.
 * Reading goes straight to the database (row security shows a teacher only their own students);
 * every change goes through the accounts Edge Function, which checks again who may do it. */
(function () {
  "use strict";
  const App = window.TenXApp, sb = App.sb, me = App.me, esc = App.esc, ADMIN = me.role === "admin";
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PROGS = window.TENX_CONFIG.games.fastMaths.programs, dlg = $("#dlg");
  const COLS = "id, role, login_id, full_name, program, level, teacher_id, dob, parent_name, contact_email, contact_phone, active, must_change_password";
  const PAGE = 50, st = { tab: "student", page: 0 };
  let staff = [], rows = [], turn = 0;
  const call = (action, body = {}) => App.call("accounts", { action, ...body });
  const nameOf = (id) => (staff.find((t) => t.id === id) || {}).full_name || "";

  // ---------- the list ----------
  async function load() {
    const mine = ++turn, q = $("#q").value.trim().replace(/[%_\\,()"]/g, " ").trim();
    let query = sb.from("profiles").select(COLS, { count: "exact" }).eq("active", !$("#fOff").checked).order("full_name").order("id")
      .range(st.page * PAGE, st.page * PAGE + PAGE - 1);
    query = st.tab === "student" ? query.eq("role", "student") : query.neq("role", "student");
    if (q) query = query.or(`full_name.ilike."%${q}%",login_id.ilike."%${q}%"`);
    if (st.tab === "student") {
      if ($("#fProgram").value) query = query.eq("program", $("#fProgram").value);
      const t = $("#fTeacher").value;
      if (ADMIN && t) query = t === "none" ? query.is("teacher_id", null) : query.eq("teacher_id", t);
    }
    let total;
    try { const r = await query; if (mine !== turn) return; rows = App.must(r); total = r.count || 0; } catch (e) {
      $("#list").innerHTML = `<p class="form-msg">${esc(e.message)}</p>`; return;
    }
    const student = st.tab === "student", filtered = q || $("#fOff").checked || (student && ($("#fProgram").value || (ADMIN && $("#fTeacher").value)));
    $("#list").innerHTML = !rows.length
      ? `<div class="pp-empty"><h2>${filtered ? "Nobody found" : "No students yet"}</h2><p class="muted">${filtered ? "Try another name, or change the filters." : "Add your first student, or paste a whole class with “Add many”."}</p></div>`
      : `<div class="pp-scroll"><table class="pp-table"><thead><tr><th>ID</th><th>Name</th>${student ? `<th>Programme</th><th>Level</th>${ADMIN ? "<th>Teacher</th>" : ""}` : "<th>Role</th>"}<th></th></tr></thead><tbody>
        ${rows.map((p) => `<tr class="${p.active ? "" : "off"}"><td class="id">${esc(p.login_id)}</td><td><button class="pp-link" data-id="${p.id}">${esc(p.full_name)}</button></td>
          ${student ? `<td>${esc((PROGS[p.program] || {}).label || "–")}</td><td>${esc(p.level || "–")}</td>${ADMIN ? `<td>${esc(nameOf(p.teacher_id) || "–")}</td>` : ""}` : `<td>${p.role === "admin" ? "Admin" : "Teacher"}</td>`}
          <td>${!p.active ? `<span class="pp-pill off">Switched off</span>` : p.must_change_password ? `<span class="pp-pill">Has not logged in yet</span>` : student ? `<a href="dashboard.html?student=${encodeURIComponent(p.login_id)}">Progress</a>` : ""}</td></tr>`).join("")}</tbody></table></div>
        ${total > PAGE ? `<div class="pp-pages"><button class="btn ghost" id="pPrev" ${st.page ? "" : "disabled"}>←</button>${st.page * PAGE + 1}–${Math.min(total, (st.page + 1) * PAGE)} of ${total}<button class="btn ghost" id="pNext" ${(st.page + 1) * PAGE < total ? "" : "disabled"}>→</button></div>` : `<p class="muted">${total} ${total === 1 ? "person" : "people"}</p>`}`;
    $$("[data-id]").forEach((b) => { b.onclick = () => edit(rows.find((p) => p.id === b.dataset.id)); });
    if ($("#pPrev")) { $("#pPrev").onclick = () => { st.page--; load(); }; $("#pNext").onclick = () => { st.page++; load(); }; }
  }
  const again = () => { st.page = 0; load(); };

  async function loadStaff() {
    if (ADMIN) staff = App.must(await sb.from("profiles").select("id, full_name").neq("role", "student").eq("active", true).order("full_name").limit(1000));
    const keep = $("#fTeacher").value;
    $("#fTeacher").innerHTML = `<option value="">All teachers</option>${staff.map((t) => `<option value="${t.id}">${esc(t.full_name)}</option>`).join("")}<option value="none">No teacher yet</option>`;
    $("#fTeacher").value = keep;
  }
  function tab(name) {
    st.tab = name;
    $$("[data-tab]").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === name));
    $("#bAdd").textContent = name === "student" ? "Add student" : "Add teacher";
    $("#bMany").hidden = $("#fProgram").hidden = name !== "student";
    $("#fTeacher").hidden = name !== "student";
    again();
  }

  // ---------- dialogs ----------
  const msg = (text) => { const m = $("#dMsg"); m.textContent = text; m.hidden = !text; if (text) m.scrollIntoView({ block: "nearest" }); };
  function open(html) { dlg.innerHTML = html; $$("[data-close]", dlg).forEach((b) => { b.onclick = () => dlg.close(); }); if (!dlg.open) dlg.showModal(); }
  /** Runs `work` with the buttons off; shows what went wrong in the dialog. */
  async function busy(work) {
    const bs = $$("button", dlg); bs.forEach((b) => { b.disabled = true; }); msg("");
    try { await work(); } catch (e) { msg(e.message); }
    bs.forEach((b) => { b.disabled = false; });
  }
  const progOptions = (v) => `<option value="">–</option>${Object.entries(PROGS).map(([k, p]) => `<option value="${k}" ${k === v ? "selected" : ""}>${esc(p.label)}</option>`).join("")}`;
  const levelOptions = (prog, v) => { const l = ((PROGS[prog] || {}).levels || []).slice(); if (v && !l.includes(v)) l.push(v); return `<option value="">–</option>${l.map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`).join("")}`; };
  const teacherOptions = (v) => `<option value="">No teacher yet</option>${staff.map((t) => `<option value="${t.id}" ${t.id === v ? "selected" : ""}>${esc(t.full_name)}</option>`).join("")}`;
  const field = (name, label, value = "", attrs = "", cls = "") => `<label class="${cls}">${label}<input name="${name}" value="${esc(value || "")}" autocomplete="off" ${attrs}></label>`;
  function studentFields(p = {}) {
    return `${field("full_name", "Name", p.full_name, 'maxlength="80" required', "wide")}
      <label>Programme<select name="program">${progOptions(p.program)}</select></label>
      <label>Level<select name="level">${levelOptions(p.program, p.level)}</select></label>
      ${ADMIN ? `<label>Teacher<select name="teacher_id">${teacherOptions(p.teacher_id)}</select></label>` : ""}
      ${field("dob", "Date of birth", p.dob, 'type="date"')}
      ${field("parent_name", "Parent's name", p.parent_name, 'maxlength="80"')}
      ${field("contact_phone", "Phone", p.contact_phone, 'type="tel" maxlength="30"')}
      ${field("contact_email", "Email", p.contact_email, 'type="email" maxlength="120"')}
      <label class="wide">Notes (only staff can see these)<textarea name="notes" maxlength="1000">${esc(p.notes || "")}</textarea></label>`;
  }
  const staffFields = (p = {}) => `${field("full_name", "Name", p.full_name, 'maxlength="80" required', "wide")}
      ${field("contact_phone", "Phone", p.contact_phone, 'type="tel" maxlength="30"')}${field("contact_email", "Email", p.contact_email, 'type="email" maxlength="120"')}`;
  function wireLevels() {
    const p = $("[name=program]", dlg);
    if (p) p.onchange = () => { $("[name=level]", dlg).innerHTML = levelOptions(p.value, ""); };
  }
  const values = () => Object.fromEntries(new FormData($("form", dlg)));

  /** The new logins, to copy or print. The passwords are shown only here, once. */
  function slips(people, title) {
    const good = people.filter((p) => p.ok !== false), bad = people.length - good.length, site = new URL("login.html", location.href).href;
    open(`<h2>${esc(title)}</h2><p class="sub">Copy or print ${good.length === 1 ? "this login" : "these logins"} now: the password can't be shown again. ${good.length === 1 ? "It is" : "They are"} only for the first login; after that everyone chooses their own.</p>
      ${bad ? `<p class="form-msg">${bad} could not be added. See the reason below, correct ${bad === 1 ? "it" : "them"} and add again.</p>` : ""}
      <div class="pp-slips">${people.map((p) => `<div class="pp-slip"><span><strong>${esc(p.full_name || "(no name)")}</strong></span>${p.ok === false ? `<span class="bad">${esc(p.error)}</span>`
        : `<span><small>ID</small> <b>${esc(p.login_id)}</b></span><span><small>Password</small> <b>${esc(p.password)}</b></span><small class="site">Log in at ${esc(site)}</small>`}</div>`).join("")}</div>
      <div class="actions"><button class="btn ghost" id="sPrint" type="button">Print</button><button class="btn ghost" id="sCopy" type="button">Copy</button><button class="btn green" data-close type="button">Done</button></div>`);
    if (!good.length) $("#sPrint").hidden = $("#sCopy").hidden = true;
    $("#sPrint").onclick = () => window.print();
    $("#sCopy").onclick = async (e) => {
      const text = good.map((p) => `${p.full_name}\t${p.login_id}\t${p.password}`).join("\n");
      try { await navigator.clipboard.writeText(text); e.target.textContent = "Copied ✓"; } catch (err) { prompt("Copy this:", text); }
    };
  }

  function add() {
    const student = st.tab === "student";
    open(`<form method="dialog"><h2>Add ${student ? "a student" : "a teacher"}</h2><p class="sub">The ID and first password are made for you.</p><p class="form-msg" id="dMsg" role="alert" hidden></p>
      <div class="pp-grid">${student ? studentFields({ teacher_id: me.id, program: "m3" }) : `${staffFields()}<label>Role<select name="role"><option value="teacher">Teacher: sees their own students</option><option value="admin">Admin: sees and changes everything</option></select></label>`}</div>
      <div class="actions"><button class="btn ghost" data-close type="button">Cancel</button><button class="btn green">Add</button></div></form>`);
    wireLevels();
    $("form", dlg).onsubmit = (e) => { e.preventDefault(); const v = values(); busy(async () => {
      const [p] = (await call("create", { people: [{ role: "student", ...v }] })).people;
      if (!p.ok) throw new Error(p.error);
      slips([p], `${p.full_name} can log in now`); if (!student) await loadStaff(); load();
    }); };
  }

  async function edit(p) {
    const student = p.role === "student", self = p.id === me.id;
    if (student) p.notes = (await sb.rpc("student_notes", { p_student: p.id })).data || "";
    open(`<form method="dialog"><h2>${esc(p.full_name)}</h2><p class="sub">ID <b>${esc(p.login_id)}</b>${p.active ? "" : " · switched off"}</p><p class="form-msg" id="dMsg" role="alert" hidden></p>
      <div class="pp-grid">${student ? studentFields(p) : staffFields(p)}</div>
      <div class="actions"><button class="btn ghost" data-close type="button">Cancel</button><button class="btn green">Save</button></div>
      ${self ? "" : `<div class="pp-more"><button class="pp-link" id="ePw" type="button">New password</button><button class="pp-link" id="eId" type="button">Give a new ID</button>
        <button class="pp-link ${p.active ? "danger" : ""}" id="eOff" type="button">${p.active ? "Switch off this login" : "Switch on again"}</button></div>`}</form>`);
    wireLevels();
    $("form", dlg).onsubmit = (e) => { e.preventDefault(); const fields = values(); busy(async () => { await call("update", { id: p.id, fields }); dlg.close(); if (!student) await loadStaff(); load(); }); };
    if (self) return;
    $("#ePw").onclick = () => confirm(`Make a new password for ${p.full_name}? The old one stops working.`) && busy(async () => { slips([await call("reset_password", { id: p.id })], `New password for ${p.full_name}`); load(); });
    $("#eId").onclick = () => confirm(`Give ${p.full_name} a new, short ID instead of ${p.login_id}? They keep their password, but ${p.login_id} stops working, on the old website too.`)
      && busy(async () => { const r = await call("new_id", { id: p.id }); await load(); dlg.close(); alert(`${p.full_name} now logs in with ${r.login_id}.`); });
    $("#eOff").onclick = () => (!p.active || confirm(`Switch off ${p.full_name}'s login? They can't log in any more, but their results are kept.`))
      && busy(async () => { await call("set_active", { id: p.id, active: !p.active }); dlg.close(); if (!student) await loadStaff(); load(); });
  }

  // ---------- a whole class at once ----------
  /** "15/08/2016" or "15-8-2016" (day first) or "2016-08-15" → "2016-08-15". Anything else is passed on, and refused with the reason. */
  function isoDate(s) {
    const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
    return m && +m[2] <= 12 ? `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}` : s;
  }
  function parse(text) {
    return text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((line) => {
      const c = (line.includes("\t") ? line.split("\t") : line.split(",")).map((x) => x.trim().replace(/^"(.*)"$/, "$1"));
      return { full_name: c[0], dob: isoDate(c[1] || ""), parent_name: c[2] || "", contact_phone: c[3] || "", contact_email: c[4] || "" };
    }).filter((p, i) => !(i === 0 && /^(student'?s? ?)?(full )?name$/i.test(p.full_name)));   // a heading row
  }
  function addMany() {
    open(`<form method="dialog"><h2>Add many students</h2><p class="sub">Paste from Excel or Google Sheets, one student per line: <b>name</b>, date of birth, parent's name, phone, email. Only the name is needed.</p><p class="form-msg" id="dMsg" role="alert" hidden></p>
      <div class="pp-grid"><label class="wide">Students<textarea name="list" rows="9" placeholder="Riya Sharma, 15/08/2016, Meera Sharma, 98765 43210"></textarea></label>
        <label>Programme<select name="program">${progOptions("m3")}</select></label><label>Level<select name="level">${levelOptions("m3", "")}</select></label>
        ${ADMIN ? `<label>Teacher<select name="teacher_id">${teacherOptions(me.id)}</select></label>` : ""}</div>
      <div class="actions"><button class="btn ghost" data-close type="button">Cancel</button><button class="btn green" id="mGo" disabled>Add</button></div></form>`);
    wireLevels();
    const list = $("[name=list]", dlg), go = $("#mGo");
    list.oninput = () => { const n = parse(list.value).length; go.disabled = !n; go.textContent = n ? `Add ${n} student${n === 1 ? "" : "s"}` : "Add"; };
    $("form", dlg).onsubmit = (e) => { e.preventDefault(); const { list: text, ...same } = values(), people = parse(text); busy(async () => {
      const done = [];
      try {
        for (let i = 0; i < people.length; i += 50) {
          go.textContent = `Adding ${i + 1}–${Math.min(people.length, i + 50)} of ${people.length}…`;
          done.push(...(await call("create", { people: people.slice(i, i + 50).map((p) => ({ ...p, ...same })) })).people);
        }
      } catch (err) {   // the logins already made must still be shown: their passwords can't be seen again
        if (!done.length) { go.textContent = "Try again"; throw err; }
        people.slice(done.length).forEach((p) => done.push({ ok: false, full_name: p.full_name, error: err.message }));
      }
      slips(done, `${done.filter((p) => p.ok).length} students added`); load();
    }); };
  }

  // ---------- start ----------
  $("#fProgram").innerHTML += Object.entries(PROGS).map(([k, p]) => `<option value="${k}">${esc(p.label)}</option>`).join("");
  let wait = null;
  $("#q").oninput = () => { clearTimeout(wait); wait = setTimeout(again, 300); };
  ["#fTeacher", "#fProgram", "#fOff"].forEach((s) => { $(s).onchange = again; });
  $$("[data-tab]").forEach((b) => { b.onclick = () => tab(b.dataset.tab); });
  $("#bAdd").onclick = add; $("#bMany").onclick = addMany;
  loadStaff().catch((e) => console.error(e)).finally(() => tab("student"));
})();
