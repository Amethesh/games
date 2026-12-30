/* Level completion certificate (certificate.html).
 *
 * Teachers choose the student, fill in the form and press "Give & print". The database then stores the certificate
 * and gives it its number (issue_certificate), e.g. M3-BEG-2611-K3F9: programme-level-YYMM-code. The QR code opens
 * verifyUrl + number, where anyone can check it (verify.html). Printing again keeps the number.
 *
 *   certificate.html?student=<id>&name=…&program=m3&level=Beginner&pct=92&date=2026-11-26   fills in the form (exam review)
 *   certificate.html?cert=M3-BEG-2611-K3F9    shows a certificate already given (its student, or their teacher)
 *
 * The partner (brand) picks the logo, footer and founder's signature; the trainer (signer) adds a second signature
 * (see certificate.brands and certificate.signers in js/scoring-config.js). The last choice is remembered.
 */
(async function () {
  const CFG = window.TENX_CONFIG || {};
  const C = CFG.certificate;
  const FM_PROGRAMS = ((CFG.games || {}).fastMaths || {}).programs || {};
  const $ = (id) => document.getElementById(id);
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const App = window.TenXApp, sb = App.sb;
  let params = new URLSearchParams(location.search);
  const view = params.has("cert");   // a certificate already given: no form
  if (!view && !App.staff) { location.replace("index.html"); return; }
  if (view) document.body.classList.add("view-only");

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  // The certificate's own level list (old levels only when a link asks for one); FastMaths' list if it has none.
  const levelsOf = (p, sel) => {
    const lv = (C.programs[p] || {}).levels || {};
    const own = Object.keys(lv).filter((l) => !lv[l].old || l === sel);
    return own.length ? own : (FM_PROGRAMS[p] || {}).levels || [];
  };

  function gradeFor(pct) {
    if (pct == null || isNaN(pct)) return null;
    for (const [min, g] of C.grades) if (pct >= min) return g;
    return null;
  }
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function showDate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return "";
    return `${+m[3]}-${MONTHS[+m[2] - 1]}-${m[1].slice(2)}`;
  }
  function levelCode(level) {
    const w = String(level).trim().split(/\s+/);
    return (w.length > 1 ? w.map((x) => x[0]).join("") + w[w.length - 1].slice(1, 3) : w[0].slice(0, 3)).toUpperCase().slice(0, 3);
  }
  /** Programme and level as they start the number: "M3-BEG". The database adds the month and the code. */
  const prefixOf = (s) => `${(C.programs[s.program] || {}).short || s.program.toUpperCase()}-${levelCode(s.level)}`;

  function qrSvg(text) {
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const n = qr.getModuleCount(), q = 1;
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + q} ${r + q}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" shape-rendering="crispEdges" role="img" aria-label="QR code: ${esc(text)}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#4d3b12"/></svg>`;
  }

  // ---------- form ----------
  const f = { name: $("fName"), program: $("fProgram"), level: $("fLevel"), pct: $("fPct"), grade: $("fGrade"), date: $("fDate"), no: $("fNo"), student: $("fStudent"),
    brand: $("fBrand"), signer: $("fSigner") };
  // Brands (The 10X School and licensed teaching partners) and who signs. Older settings had one school + signer.
  const BRANDS = C.brands || { "10x": { name: "The 10X School", school: C.school, logo: "", watermark: "watermark.png" } };
  const SIGNERS = C.signers || (C.signer ? [{ id: "main", ...C.signer, brands: Object.keys(BRANDS) }] : []);
  const remember = (k, v) => { try { localStorage.setItem("tenx.cert." + k, v); } catch (e) { /* ignore */ } };
  const recall = (k) => { try { return localStorage.getItem("tenx.cert." + k); } catch (e) { return null; } };
  f.brand.innerHTML = Object.keys(BRANDS).map((k) => `<option value="${k}">${esc(BRANDS[k].name)}</option>`).join("");
  const founderOf = (brand) => SIGNERS.find((x) => x.id === (BRANDS[brand] || {}).founder) || SIGNERS.find((x) => !x.brands || x.brands.includes(brand)) || {};
  // Trainers of the chosen brand; "" = no separate trainer (the founder signs alone).
  function fillSigners(sel) {
    const founder = founderOf(f.brand.value);
    const list = SIGNERS.filter((x) => (!x.brands || x.brands.includes(f.brand.value)) && x.id !== founder.id);
    f.signer.innerHTML = `<option value="">${founder.name ? esc(founder.name) + " only (founder)" : "None"}</option>` +
      list.map((x) => `<option value="${esc(x.id)}" title="${esc(x.role || "")}">${esc(x.name)}</option>`).join("");
    f.signer.value = sel && list.some((x) => x.id === sel) ? sel : "";
  }
  if (view) {
    const { data: c } = await sb.from("certificates").select("*").eq("no", params.get("cert")).maybeSingle();
    if (!c) { document.querySelector(".ct").innerHTML = `<section class="panel"><h2>Certificate not found</h2><p>Check the number, or ask your teacher.</p></section>`; return; }
    params = new URLSearchParams({ name: c.name, program: c.program, level: c.level, grade: c.grade, date: c.issued_on, no: c.no, brand: c.brand, signer: c.signer });
  }
  const brandIn = params.get("brand") || (!view && recall("brand"));
  if (brandIn && BRANDS[brandIn]) f.brand.value = brandIn;
  fillSigners(params.get("signer") || (!view && recall("signer")));
  f.program.innerHTML = Object.keys(C.programs).map((k) => `<option value="${k}">${esc(C.programs[k].name)}</option>`).join("");
  function fillLevels(sel) {
    const lv = levelsOf(f.program.value, sel);
    f.level.innerHTML = lv.map((l) => `<option>${esc(l)}</option>`).join("");
    if (sel && lv.includes(sel)) f.level.value = sel;
  }
  f.name.value = params.get("name") || "";
  if (params.get("program") && C.programs[params.get("program")]) f.program.value = params.get("program");
  fillLevels(params.get("level"));
  f.pct.value = params.get("pct") || "";
  f.date.value = params.get("date") || today();
  f.no.value = params.get("no") || "";
  const gradeParam = params.get("grade");
  if (!view) await fillStudents();
  async function fillStudents() {
    let list = [];
    for (let i = 0; ; i += 1000) {
      const { data } = await sb.from("profiles").select("id, full_name, login_id, program, level").eq("role", "student").order("full_name").order("id").range(i, i + 999);
      list = list.concat(data || []); if (!data || data.length < 1000) break;
    }
    f.student.innerHTML = `<option value="">Someone without a login</option>` + list.map((s) => `<option value="${s.id}">${esc(s.full_name)} (${esc(s.login_id)})</option>`).join("");
    f.student.value = list.some((s) => s.id === params.get("student")) ? params.get("student") : "";
    f.student.addEventListener("change", () => {
      const s = list.find((x) => x.id === f.student.value);
      if (s) { f.name.value = s.full_name; if (C.programs[s.program]) { f.program.value = s.program; fillLevels(s.level); } }
      changed();
    });
  }

  function state() {
    const pct = f.pct.value === "" ? null : +f.pct.value;
    const grade = pct != null ? gradeFor(pct) : (gradeParam || null);
    return { name: f.name.value.trim(), program: f.program.value, level: f.level.value, pct, grade, date: f.date.value, no: f.no.value.trim(),
      brand: f.brand.value, signer: f.signer.value };
  }

  // ---------- drawing ----------
  const cert = $("cert"), frame = $("frame");
  function scale() { cert.style.transform = `scale(${frame.clientWidth / 2000})`; }
  function fit(el, maxW, size, min) {
    const span = el.firstElementChild;
    if (!span) return;
    el.style.fontSize = size + "px";
    while (span.offsetWidth > maxW && size > min) { size -= 3; el.style.fontSize = size + "px"; }
  }

  // Level badge. logo + colors: the level name arches over the logo (M3). logo + below: the name sits
  // under the logo in that colour (10X Smart Maths). badge: one finished image. Nothing: the name in a frame.
  function badgeHtml(lv, level) {
    const A = "assets/certificate/", name = esc(level || "");
    if (lv.logo && lv.below) {
      return `<div class="b-below"><img src="${A + lv.logo}" alt=""><span style="color:${lv.below}">${name}</span></div>`;
    }
    if (lv.logo) {
      const [c1, c2] = lv.colors || ["#3a86c8", "#0d3f86"];
      return `<svg class="b-arch" viewBox="0 0 340 250" role="img" aria-label="${name}">
        <defs><linearGradient id="bGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
          <path id="bArc" d="M 14,146 A 172,172 0 0 1 276,146"/></defs>
        <image href="${A + lv.logo}" x="45" y="88" width="200" height="162" preserveAspectRatio="xMidYMax meet"/>
        <text id="bText" font-size="58"><textPath href="#bArc" startOffset="50%" text-anchor="middle">${name}</textPath></text>
      </svg>`;
    }
    if (lv.badge) return `<img src="${A + lv.badge}" alt="${name}">`;
    return `<div class="lvl">${name}</div>`;
  }
  // Long level names (Grandmaster, Vedic Champ) shrink to fit the arch.
  function fitArch() {
    const below = document.querySelector(".b-below span");
    if (below) {   // a name under a letter logo stays clear of the text beside the badge
      let size = 50; below.style.fontSize = size + "px";
      while (below.offsetWidth > 280 && size > 30) { size -= 2; below.style.fontSize = size + "px"; }
    }
    const t = document.getElementById("bText"), arc = document.getElementById("bArc");
    if (!t || !arc || !t.getComputedTextLength) return;
    const room = arc.getTotalLength() - 30;   // glyphs fan out past the ends of an arch
    let size = 58;
    t.setAttribute("font-size", size);
    while (t.getComputedTextLength() > room && size > 34) { size -= 2; t.setAttribute("font-size", size); }
  }

  function draw() {
    const s = state();
    f.grade.textContent = s.grade || (s.pct != null ? "Below " + C.passPct + "%" : "–");

    const prog = C.programs[s.program] || { name: s.program, levels: {} };
    const lv = (prog.levels || {})[s.level] || {};
    $("cName").innerHTML = `<span>${esc(s.name || "Child's Name")}</span>`;
    $("cBadge").innerHTML = badgeHtml(lv, s.level);
    fitArch();
    $("cCap").src = "assets/certificate/" + (lv.cap || C.defaultCap);
    const progHtml = esc(prog.name).replace("³", "<sup>3</sup>");
    $("cLine").innerHTML = `<span>Level of <b>${progHtml}</b> with <b>${esc(s.grade || "–")} Grade</b> at</span>`;
    const br = BRANDS[s.brand] || {}, sg = founderOf(s.brand), tr = SIGNERS.find((x) => x.id === s.signer && x.id !== sg.id);
    $("cSchool").innerHTML = `<span>${esc(br.school || C.school || "")}</span>`;
    const img = (el, file) => { el.hidden = !file; if (file) el.src = "assets/certificate/" + file; };
    img($("cLogo"), br.logo); img($("cWm"), br.watermark);
    const [wmTop, wmWidth] = br.watermarkBox || [312, 700];
    Object.assign($("cWm").style, { top: wmTop + "px", width: wmWidth + "px" }); img($("cSig"), sg.signature); img($("cSeal"), br.seal);
    img($("cPoweredImg"), br.poweredByImage);
    $("cSigner").textContent = sg.name || "";
    $("cRole").textContent = sg.role || "";
    cert.classList.toggle("two", !!tr);
    img($("cSig2"), tr && tr.signature);
    $("cSigner2").textContent = tr ? tr.name : "";
    $("cRole2").textContent = tr ? tr.role || "" : "";
    $("cPowered").textContent = br.poweredByImage ? "" : br.poweredBy || "";
    $("cPoweredImg").alt = br.poweredBy || "";
    $("cContact").innerHTML = [br.website ? (br.underline === false ? esc(br.website) : `<u>${esc(br.website)}</u>`) : "", br.phone ? esc(br.phone) : ""].filter(Boolean).join("<i>|</i>");
    $("cDate").textContent = (tr ? "Date: " : "") + showDate(s.date);
    const url = C.verifyUrl + encodeURIComponent(s.no || "sample");
    $("cQr").innerHTML = qrSvg(url);
    $("cNo").textContent = C.showNumber && s.no ? "No. " + s.no : "";

    const fail = s.pct != null && !s.grade;
    $("cFail").hidden = !fail;
    cert.classList.toggle("fail", fail);
    $("cFail").textContent = fail ? `Final exam score ${s.pct}%. A certificate needs at least ${C.passPct}%: keep practising and try again!` : "";
    const note = $("note");
    note.className = "ct-note" + (fail || !s.name || !s.grade ? " warn" : "");
    note.textContent = !s.name ? "Type the child's name." : fail ? `Below the ${C.passPct}% pass mark: no certificate.` : !s.grade ? "Type the Final exam score to work out the grade." :
      s.no ? `Certificate ${s.no} is saved. Its QR code opens ${url}` : "Give & print saves the certificate and puts its own number and QR code on it.";
    $("bPrint").disabled = !s.name || !s.grade;

    fit($("cName"), 1380, 112, 64);
    fit($("cLine"), 1000, 46, 34);
    window.__certificate = { ...s, url, fail };
  }

  /** Any change makes it a different certificate: it gets its own number when it is given. */
  function changed() { f.no.value = ""; draw(); }
  f.program.addEventListener("change", () => { fillLevels(); changed(); });
  f.brand.addEventListener("change", () => { remember("brand", f.brand.value); fillSigners(); remember("signer", f.signer.value); changed(); });
  f.signer.addEventListener("change", () => { remember("signer", f.signer.value); changed(); });
  ["name", "level", "pct", "date"].forEach((k) => f[k].addEventListener("input", changed));
  $("bPrint").addEventListener("click", async () => {
    const s = state();
    $("bPrint").disabled = true;
    const { data: no, error } = await sb.rpc("issue_certificate", { p_student: f.student.value || null, p_name: s.name, p_program: s.program, p_level: s.level, p_pct: s.pct,
      p_grade: s.grade, p_date: s.date, p_prefix: prefixOf(s), p_brand: s.brand, p_signer: s.signer });
    $("bPrint").disabled = false;
    if (error) { $("note").className = "ct-note warn"; $("note").textContent = `Not saved, so not printed: ${error.message}`; return; }
    f.no.value = no; draw(); given();
    window.print();
  });
  $("bView").addEventListener("click", () => window.print());

  // ---------- certificates already given ----------
  async function given() {
    const { data } = await sb.from("certificates").select("no, name, program, level, grade, issued_on, revoked_at").order("created_at", { ascending: false }).limit(50);
    $("given").hidden = !(data && data.length);
    if (!data) return;
    $("givenList").innerHTML = data.map((c) => `<tr><td><a href="certificate.html?cert=${encodeURIComponent(c.no)}" target="_blank">${esc(c.no)}</a></td><td>${esc(c.name)}</td><td>${esc((C.programs[c.program] || {}).name || c.program)} · ${esc(c.level)}</td><td>${esc(c.grade)}</td><td>${showDate(c.issued_on)}</td>
      <td>${c.revoked_at ? "Withdrawn" : `<button type="button" class="linkbtn" data-no="${esc(c.no)}">Withdraw</button>`}</td></tr>`).join("");
    $("givenList").querySelectorAll("button").forEach((b) => { b.onclick = async () => {
      if (!confirm(`Withdraw certificate ${b.dataset.no}? Anyone who scans its QR code will see that it is no longer valid.`)) return;
      const { data: done, error } = await sb.from("certificates").update({ revoked_at: new Date().toISOString() }).eq("no", b.dataset.no).select("no");
      if (error || !done.length) alert("Only an admin, or the teacher who gave it, can withdraw this certificate.");
      given();
    }; });
  }
  if (!view) given();
  $("form").addEventListener("submit", (e) => e.preventDefault());
  window.addEventListener("resize", scale);
  scale(); draw();
  document.fonts.ready.then(() => { draw(); document.body.dataset.ready = "1"; });
})();
