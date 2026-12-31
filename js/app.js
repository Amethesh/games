/*
 * The 10X School — login check and saving, for every page that needs a login.
 *
 * A page loads js/config.js, js/vendor/supabase.js and this file, and marks its own scripts with
 * type="tenx/app". Those only run once we know who is logged in, so they can use straight away:
 *
 *   window.TENX_STUDENT   { id, name, program } for a student, null for teachers and admins
 *   TenXApp.me            { id, role, login_id, full_name, program, … }
 *   TenXApp.staff         true for teachers and admins
 *   TenXApp.bar(header)   fills the top bar (pages with data-menu get it by themselves; js/core.js calls it for the games)
 *   TenXApp.sb            the Supabase client          TenXApp.call("exams", {…})  an Edge Function
 *   localStorage "tenx.history"   this student's games from the database (what the games and the hub read)
 *
 * <script src="js/app.js" data-root="." data-need="staff" data-menu> : root = folder of the site,
 * need = "staff" keeps students out, menu = the page has a <header class="topbar"> to fill.
 *
 * This decides what is SHOWN. What a login can read or change is decided by the database (supabase/migrations).
 *
 * Finished games go into an outbox on the device first and are then sent, so a lost connection loses nothing.
 */
(function () {
  "use strict";
  const tag = document.currentScript, ROOT = tag.dataset.root || ".", NEED = tag.dataset.need || "", MENU = "menu" in tag.dataset;
  const B = window.TENX_BACKEND || {};
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };
  const App = window.TenXApp = { sb: null, me: null, staff: false, offline: false, root: ROOT, esc, store };
  /** The mascot. Poses = the files in assets/tenex/: idle, wave, think, cheer, oops, fly, point, clap, thumbs, flex, trophy, sleep. */
  App.tenex = (pose) => `<img class="tenex" src="${ROOT}/assets/tenex/${pose}.svg" width="480" height="520" alt="">`;

  // ---------- small screens before the page itself ----------
  function gate(html, pose = "oops") {
    let g = document.querySelector(".tenx-gate");
    if (!g) { g = document.createElement("div"); g.className = "tenx-gate"; g.setAttribute("role", "status"); document.body.appendChild(g); }
    g.innerHTML = `<div class="panel">${App.tenex(pose)}${html}</div>`;
    return g;
  }
  const here = () => location.pathname + location.search;
  const goTo = (page, extra = {}) => { location.replace(`${ROOT}/${page}?${new URLSearchParams({ next: here(), ...extra })}`); return new Promise(() => {}); };

  // ---------- results: database row ↔ the record the games make ----------
  /** Rows of results_feed / my_start → the records the hub, games and dashboard work with. */
  App.toRecord = (a, name) => ({
    type: "tenx:brain-game-result", id: a[0], studentId: a[1], player: name || "", gameId: a[2], gameTitle: a[3], category: a[4], scorePct: a[5],
    target: a[6], targetMet: a[7], turbo: a[8] == null ? null : { score: a[8] }, settings: a[9], enrolledProgram: a[10], durationSec: a[11], finishedAt: a[12], code: a[13]
  });
  const int = (v) => (typeof v === "number" && isFinite(v) ? Math.round(v) : null);
  function toRow(id, owner, r) {
    const { rounds, raw, summary, ringLabel, turbo, note, attempt, measures, settings } = r;
    const light = settings && JSON.stringify(settings).length <= 3500 ? settings : null;
    return {
      id, student_id: owner, game_id: r.gameId, game_title: r.gameTitle || r.gameId, category: r.category || null, score_pct: int(r.scorePct),
      target: int(r.target), turbo: turbo ? int(turbo.score) : null, settings: light, duration_sec: Math.max(0, Math.min(86400, int(r.durationSec) || 0)),
      code: r.code || null, config_version: int(r.configVersion), started_at: r.startedAt || null, finished_at: r.finishedAt,
      detail: { rounds, raw, summary, ringLabel, turbo, note, attempt, measures, ...(light ? {} : { settings }) }
    };
  }

  // ---------- the outbox ----------
  const OUT = "tenx.outbox", BAD = "tenx.outbox.refused";
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));
  const waiting = () => store.get(OUT, []).filter((x) => App.me && x.owner === App.me.id);
  const tell = () => document.dispatchEvent(new CustomEvent("tenx:saved", { detail: { waiting: waiting().length } }));
  let sending = null;
  /** Queues finished games of the logged-in student and sends them. */
  App.save = (records) => {
    if (App.staff || !App.me) return;
    const list = store.get(OUT, []);
    records.forEach((r) => list.push({ id: uuid(), owner: App.me.id, record: r }));
    store.set(OUT, list);
    return App.flush();
  };
  App.flush = () => sending || (sending = send().catch((e) => console.warn("Results not sent yet:", e && e.message)).finally(() => { sending = null; tell(); }));
  async function send() {
    const drop = (ids) => store.set(OUT, store.get(OUT, []).filter((x) => !ids.includes(x.id)));
    for (;;) {
      const batch = waiting().slice(0, 20);
      if (!batch.length) return;
      const put = (xs) => App.sb.from("game_results").upsert(xs.map((x) => toRow(x.id, x.owner, x.record)), { onConflict: "id", ignoreDuplicates: true });
      const { error } = await put(batch);
      if (!error) { drop(batch.map((x) => x.id)); continue; }
      const refused = (e) => /^2[23]/.test(e.code || "");   // the data itself is not acceptable; anything else is tried again later
      if (!refused(error)) throw error;
      for (const x of batch) {   // find the bad one, send the others
        const { error: e } = await put([x]);
        if (e && !refused(e)) throw e;
        if (e) { console.error("Result refused by the database:", e.message); store.set(BAD, [...store.get(BAD, []), { ...x, why: e.message }].slice(-20)); }
        drop([x.id]);
      }
    }
  }
  document.addEventListener("tenx:result", (e) => App.save([e.detail]));
  window.addEventListener("online", () => App.sb && App.flush());
  setInterval(() => { if (App.sb && navigator.onLine !== false && waiting().length) App.flush(); }, 30000);
  // On the score card: is it saved?
  document.addEventListener("tenx:result-shown", (e) => {
    const card = e.detail.el.querySelector(".result-card");
    if (!card || !App.me) return;
    const p = document.createElement("p");
    p.className = "save-note"; p.setAttribute("role", "status");
    card.appendChild(p);
    const show = () => {
      const n = App.staff ? -1 : waiting().length;
      p.textContent = n < 0 ? "Teacher view: this game is not saved." : n === 0 ? "✓ Saved. Your teacher can see it." : navigator.onLine === false || !sending ? "⏳ No connection. It is kept on this device and sent when you're back online." : "Saving…";
      p.classList.toggle("ok", n === 0);
    };
    show(); document.addEventListener("tenx:saved", show);
  });

  // ---------- one device, several children ----------
  const OWNER = "tenx.owner", PERSONAL = ["tenx.history", "tenx.player", "tenx.me", "tenx.exam.level", "tenx.exam.paper", "tenx.exam.filter"];
  function clearPersonal() { PERSONAL.forEach(store.del); store.del(OWNER); }
  function takeOver(me) {
    const owner = store.get(OWNER, null);
    if (!owner) {   // games played on this device before there were logins: the hub offers them to the child
      const old = store.get("tenx.history", []).filter((r) => r && r.type === "tenx:brain-game-result" && !r.studentId);
      if (old.length) store.set("tenx.before-login", [...store.get("tenx.before-login", []), ...old]);
    }
    if (owner !== me.id) clearPersonal();
    store.set(OWNER, me.id);
  }
  App.signOut = async () => {
    await Promise.race([App.flush(), new Promise((r) => setTimeout(r, 3000))]);
    const n = waiting().length;
    if (n && !confirm(`${n} game${n > 1 ? "s are" : " is"} not saved yet because there is no connection. ${n > 1 ? "They stay" : "It stays"} on this device until you log in here again. Log out anyway?`)) return;
    clearPersonal();
    try { await App.sb.auth.signOut({ scope: "local" }); } catch (e) { /* offline: the login is removed from this device anyway */ }
    location.href = `${ROOT}/login.html`;
  };

  /** Calls an Edge Function; throws an Error with a message that can be shown. */
  App.call = async (fn, body) => {
    const { data, error } = await App.sb.functions.invoke(fn, { body });
    if (!error) return data;
    let msg = "No connection to the school's server. Check the internet and try again.";
    if (error.context && typeof error.context.json === "function") {
      if (error.context.status === 401) return goTo("login.html");
      try { msg = (await error.context.json()).error || msg; } catch (e) { msg = "Something went wrong on the server. Please try again."; }
    }
    throw new Error(msg);
  };
  /** Result of a Supabase query, or an Error with a message that can be shown. */
  App.must = ({ data, error }) => { if (error) { console.error(error); throw new Error(error.message && !/fetch/i.test(error.message) ? error.message : "No connection to the school's server. Check the internet and try again."); } return data; };

  // ---------- the top bar: the same on every page ----------
  // Left: logo (home), Back when there is somewhere to go back to. Middle: tabs, or while playing the name of the game.
  // Right: sound and account. On a phone the tabs sit along the bottom. Back and "playing" are set with TenX.bar (js/core.js).
  const UI = window.TenXUI;
  App.bar = (bar) => {
    const list = App.staff
      ? [["index.html", "Games", "games"], ["dashboard.html", "Progress", "score"], ["people.html", "Students", "people"], ["exam.html?review=1", "Exams", "exam"], ["certificate.html", "Certificates", "cert"]]
      : [["index.html", "Home", "home"], ["dashboard.html", "My scores", "score"], ["exam.html", "My exams", "exam"]];
    const file = location.pathname.split("/").pop() || "index.html", page = /\/games\//.test(location.pathname) ? "index.html" : file;
    const me = App.me, muted = () => !!store.get("tenx.muted", false), title = bar.querySelector(".title");
    const el = document.createElement("div");
    el.innerHTML = `<div class="bar-l"><a class="brand" href="${ROOT}/index.html"><img class="logo-full" src="${ROOT}/assets/logo-line.png" alt="The 10X School, home"><img class="logo-mark" src="${ROOT}/assets/logo-mark.png" alt="The 10X School, home"></a>
        <button class="bar-btn" id="barBack" type="button" aria-label="Back" hidden>${UI("back")}<span>Back</span></button>
        <a class="bar-btn bar-home" href="${ROOT}/index.html" aria-label="Home" title="Home">${UI(App.staff ? "games" : "home")}</a></div>
      <nav class="tabs" aria-label="Main pages">${list.map(([href, name, icon]) => `<a href="${ROOT}/${href}"${href.split("?")[0] === page ? ' aria-current="page"' : ""}>${UI(icon)}<span>${name}</span></a>`).join("")}</nav>
      <div class="bar-r"><button class="bar-btn" id="muteBtn" type="button" aria-label="Sound"></button>
        <details class="who"><summary aria-label="Your account"><span class="who-dot">${esc((me.full_name.trim()[0] || "?").toUpperCase())}</span><span class="who-name">${esc(me.full_name)}</span></summary>
          <div class="who-menu"><b>${esc(me.full_name)}</b><small>${esc(me.login_id)}${App.staff ? ` · ${me.role === "admin" ? "Admin" : "Teacher"}` : ""}</small>
            <a href="${ROOT}/password.html">${UI("password")}Change password</a><button type="button">${UI("logout")}Log out</button></div></details></div>`;
    bar.replaceChildren(...el.children);
    if (title) bar.querySelector(".tabs").before(title);
    document.body.classList.add("has-tabs");
    const snd = bar.querySelector("#muteBtn"), show = () => { snd.innerHTML = UI(muted() ? "mute" : "sound"); snd.setAttribute("aria-pressed", String(!muted())); snd.title = muted() ? "Sound is off" : "Sound is on"; };
    snd.onclick = () => { store.set("tenx.muted", !muted()); if (window.TenX) { window.TenX.Sound.muted = muted(); if (muted()) window.TenX.Sound.hush(); else window.TenX.Sound.tap(); } show(); };
    show();
    const box = bar.querySelector(".who");
    box.querySelector("button").onclick = App.signOut;
    document.addEventListener("click", (e) => { if (!box.contains(e.target)) box.open = false; });
  };

  // ---------- run the page's own scripts, in order ----------
  async function runPage() {
    let loads = [];
    for (const s of [...document.querySelectorAll('script[type="tenx/app"]')]) {
      const n = document.createElement("script");
      const src = s.getAttribute("src");
      if (src) {
        n.src = src; n.async = false;   // download together, run in order
        loads.push(new Promise((ok, no) => { n.onload = ok; n.onerror = () => no(new Error("Could not load " + src)); }));
      } else { await Promise.all(loads); loads = []; n.textContent = s.textContent; }
      s.replaceWith(n);
    }
    await Promise.all(loads);
  }

  async function start() {
    if (!window.supabase || !B.url || !B.key) {
      gate(`<h2>The site is not connected yet</h2><p>The database address and key are missing in <code>js/config.js</code>. See “Setting up” in the README.</p>`);
      return;
    }
    const slow = setTimeout(() => gate(`<p>Loading…</p>`, "idle"), 700);
    const sb = App.sb = window.supabase.createClient(B.url, B.key, { auth: { storageKey: "tenx.auth", detectSessionInUrl: false } });
    const { data: { session }, error: sErr } = await sb.auth.getSession();
    const cached = store.get("tenx.me", null);
    const noNet = (e) => !!e && (e.name === "AuthRetryableFetchError" || /fetch|network|load failed/i.test(e.message || ""));
    let me = null;
    if (session) {
      const { data, error } = await sb.rpc("my_start");
      if (!error) {
        me = data.me;
        if (!me || !me.active) { await sb.auth.signOut({ scope: "local" }); clearPersonal(); return goTo("login.html", { why: "account" }); }
        takeOver(me);
        store.set("tenx.me", me);
        store.set("tenx.history", data.recent.map((a) => App.toRecord(a, me.full_name)).concat(store.get(OUT, []).filter((x) => x.owner === me.id).map((x) => ({ ...x.record, player: me.full_name }))));
      } else if (noNet(error) && cached && cached.id === session.user.id) { me = cached; App.offline = true; } else if (noNet(error)) {
        clearTimeout(slow);
        gate(`<h2>No connection</h2><p>We can't reach the school's server. Check the internet and try again.</p><button class="btn" onclick="location.reload()">Try again</button>`);
        return;
      } else if (/^(PGRST30|401|42501)/.test(error.code || "") || /jwt/i.test(error.message || "")) {
        await sb.auth.signOut({ scope: "local" });
        return goTo("login.html");
      } else throw new Error(error.message);
    } else if (noNet(sErr) && cached) { me = cached; App.offline = true; } else return goTo("login.html");

    App.me = me; App.staff = me.role !== "student";
    if (me.must_change_password && !App.offline) return goTo("password.html");
    if (NEED === "staff" && !App.staff) { location.replace(`${ROOT}/index.html`); return; }
    window.TENX_STUDENT = App.staff ? null : { id: me.id, name: me.full_name, program: me.program };
    if (!App.staff) store.set("tenx.player", me.full_name);
    sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT" && navigator.onLine !== false) location.href = `${ROOT}/login.html`; });   // e.g. logged out in another tab
    document.documentElement.dataset.role = App.staff ? "staff" : "student";
    document.documentElement.dataset.admin = me.role === "admin" ? "yes" : "no";
    if (MENU) App.bar(document.querySelector(".topbar"));
    await runPage();
    clearTimeout(slow);
    const g = document.querySelector(".tenx-gate"); if (g) g.remove();
    if (!App.staff) App.flush();
  }
  start().catch((e) => {
    console.error(e);
    gate(`<h2>Something went wrong</h2><p>The page could not be opened. Please try again in a moment.</p><button class="btn" onclick="location.reload()">Try again</button>`);
  });
})();
