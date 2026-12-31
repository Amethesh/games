/* login.html and password.html. */
(function () {
  "use strict";
  const B = window.TENX_BACKEND || {}, $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search), form = $("form"), msg = $("msg"), go = $("go");
  const say = (text, ok) => { msg.textContent = text; msg.hidden = !text; msg.classList.toggle("ok", !!ok); if (text) $("tenex").src = "assets/tenex/oops.svg"; };
  /** Where to go afterwards: only pages of this site. */
  function next() {
    const home = new URL("index.html", location.href);
    try { const u = new URL(params.get("next") || home, location.href); return u.origin === location.origin && !/\/(login|password)\.html$/.test(u.pathname) ? u.href : home.href; } catch (e) { return home.href; }
  }
  if (!window.supabase || !B.url || !B.key) { say("The site is not connected to its database yet (js/config.js)."); go.disabled = true; return; }
  const sb = window.supabase.createClient(B.url, B.key, { auth: { storageKey: "tenx.auth", detectSessionInUrl: false } });
  const email = (id) => `${id.toLowerCase()}@${B.loginDomain}`;
  function explain(e) {
    if (e.name === "AuthRetryableFetchError" || /fetch/i.test(e.message || "")) return "No connection. Check the internet and try again.";
    if (e.status === 429) return "Too many tries from here. Wait a few minutes and try again.";
    if (e.code === "user_banned") return "This account is switched off. Please ask your teacher.";
    if (e.code === "invalid_credentials") return "That ID or password is not right. Check both and try again.";
    return "Could not log in. Please try again, or ask your teacher.";
  }
  const busy = (on) => { go.disabled = on; go.setAttribute("aria-busy", on); };
  const show = $("show");
  show.addEventListener("change", () => form.querySelectorAll("input[data-pw]").forEach((i) => { i.type = show.checked ? "text" : "password"; }));

  // ---------- login.html ----------
  if (form.dataset.page === "login") {
    if (params.get("why") === "account") say("This account is not active on this site yet. Please ask your teacher.");
    else sb.auth.getSession().then(({ data }) => { if (data.session) location.replace(next()); });
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const id = $("loginId").value.replace(/\s/g, "").replace(new RegExp(`@${B.loginDomain.replace(".", "\\.")}$`, "i"), "");
      if (!id || !$("password").value) return say("Type your ID and your password.");
      say(""); busy(true);
      const { error } = await sb.auth.signInWithPassword({ email: email(id), password: $("password").value });
      if (error) { busy(false); say(explain(error)); $("password").select(); return; }
      location.replace(next());
    });
    return;
  }

  // ---------- password.html ----------
  let me = null;
  (async () => {
    const { data: { session } } = await sb.auth.getSession();
    const { data } = session ? await sb.rpc("my_start", { p_limit: 1 }) : {};
    me = data && data.me;
    if (!me) return location.replace("login.html");
    const first = me.must_change_password, min = me.role === "student" ? 6 : 8;
    $("title").textContent = first ? `Welcome, ${me.full_name}!` : "Change your password";
    $("sub").textContent = first ? "Choose your own password. You will use it from now on." : `For ${me.full_name} (${me.login_id})`;
    $("curBox").hidden = first; $("current").required = !first;
    $("hint").textContent = `At least ${min} letters or numbers. Pick something you can remember and others can't guess.`;
    if (first) $("back").textContent = "Log out"; else $("back").href = next();
    $("back").addEventListener("click", async (e) => { if (!first) return; e.preventDefault(); await sb.auth.signOut({ scope: "local" }); location.href = "login.html"; });
    busy(false);
  })();
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (!me) return;
    const pw = $("password").value;
    if (pw !== $("again").value) return say("The two new passwords are not the same.");
    say(""); busy(true);
    const { error } = await sb.functions.invoke("accounts", { body: { action: "change_password", password: pw, current: $("current").value || undefined } });
    if (error) {
      let m = "No connection. Check the internet and try again.";
      try { m = (await error.context.json()).error || m; } catch (e) { /* network */ }
      busy(false); return say(m);
    }
    // a new password ends all logins, this one too: log in again with it
    const { error: e2 } = await sb.auth.signInWithPassword({ email: email(me.login_id), password: pw });
    location.replace(e2 ? "login.html" : next());
  });
})();
