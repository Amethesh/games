/* verify.html: anyone can check a certificate number (the QR code opens this page with ?no=…). No login. */
(function () {
  "use strict";
  const B = window.TENX_BACKEND || {}, C = window.TENX_CONFIG.certificate, $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const say = (text, ok) => { $("msg").textContent = text; $("msg").hidden = !text; $("msg").classList.toggle("ok", !!ok); };
  async function check(no) {
    $("cert").hidden = true;
    if (!B.key) return say("The site is not connected to its database yet.");
    say("Checking…", true);
    const sb = window.supabase.createClient(B.url, B.key, { auth: { persistSession: false } });
    const { data, error } = await sb.rpc("verify_certificate", { p_no: no });
    if (error) return say("Could not check just now. Please try again in a moment.");
    const c = data[0];
    if (!c) return say("We have no certificate with this number. Check it for typing mistakes.");
    if (c.withdrawn) return say("This certificate has been withdrawn by the school.");
    say("✓ This is a real certificate from the school.", true);
    $("tenex").src = "assets/tenex/cheer.svg";
    const brand = (C.brands || {})[c.brand] || {};
    $("cert").innerHTML = [["Name", c.name], ["Programme", (C.programs[c.program] || {}).name || c.program], ["Level", c.level], ["Grade", c.grade],
      ["Date", new Date(c.issued_on + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })], ["School", brand.school || brand.name || ""], ["Number", c.no]]
      .filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join("");
    $("cert").hidden = false;
  }
  const no = (new URLSearchParams(location.search).get("no") || "").trim();
  if (no) { $("no").value = no; check(no); }
})();
