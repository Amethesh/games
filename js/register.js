/* Student Application Form (register.html).
 *
 * Each registration is sent to the school's existing Google Form, so answers keep arriving in the same
 * Google Form responses (and linked Google Sheet, and any email alerts) as before. Nothing is kept
 * on this device once it is sent.
 *
 * If the Google Form is changed (question added, option renamed), update FORM below. To list the
 * question ids of a Google Form, run:  python3 tools/read_google_form.py <form link>
 * The option texts must match the Google Form exactly, or Google rejects the answer.
 */
(function () {
  "use strict";

  const FORM = {
    action: "https://docs.google.com/forms/d/e/1FAIpQLSenR-uZldf8c2P_KCo49LLZZWM4ewTgb7pNbPWpQ6pASG5X4A/formResponse",
    // The Google Form collects the responder's email (form setting), sent as "emailAddress".
    entries: {
      name: "entry.973954036",
      dob: "entry.2026750594", // date question: sent as _year, _month, _day
      for: "entry.2051808965",
      hobbies: "entry.622744781",
      course: "entry.2087372539",
      parents: "entry.1240828988",
      address: "entry.934409730",
      phone: "entry.93272845"
    },
    registeringFor: [
      "Senior KG student", "1st grade student", "2nd grade student", "3rd grade student", "4th grade student",
      "5th grade student", "6th grade student", "7th grade student", "8th grade student", "9th grade student",
      "10th grade student", "11th grade student", "Parent", "Teacher"
    ],
    courses: [
      "M³ Genius Program - Group Class", "M³ Genius Program - 1 to 1 Class",
      "Vedic Mathematics - Group Class", "Vedic Mathematics - 1 to 1 Class",
      "M³ Genius Program - Teacher Training", "Vedic Mathematics - Teacher Training", "Phonics"
    ],
    thanks: "Thank you for showing interest in our courses. Our team will contact you soon for completing the further process."
  };

  const $ = (id) => document.getElementById(id);
  const form = $("form"), err = $("err"), send = $("bSend");

  // Options
  for (const o of FORM.registeringFor) $("fFor").add(new Option(o, o));
  $("courses").innerHTML = FORM.courses.map((c, i) =>
    `<label class="rg-choice"><input type="radio" name="course" value="${c}" id="c${i}" required><span>${c}</span></label>`).join("");

  const today = new Date();
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  $("fDob").max = iso(today);

  // Optional: a shared link can choose the course, e.g. register.html?course=3 (number in the list, 1–7).
  const pre = parseInt(new URLSearchParams(location.search).get("course"), 10);
  if (pre >= 1 && pre <= FORM.courses.length) $("c" + (pre - 1)).checked = true;

  const clean = (s) => s.replace(/\s+/g, " ").trim();

  function check() {
    const v = {
      email: clean($("fEmail").value),
      name: clean($("fName").value),
      dob: $("fDob").value,
      for: $("fFor").value,
      hobbies: clean($("fHobbies").value),
      course: (form.querySelector('input[name="course"]:checked') || {}).value || "",
      parents: clean($("fParents").value),
      // The Google question is a one-line answer, so lines are joined with commas.
      address: $("fAddress").value.split(/\n+/).map(clean).filter(Boolean).join(", ").replace(/,\s*,/g, ",").replace(/,,+/g, ","),
      phone: clean($("fPhone").value)
    };
    const bad = [];
    const need = (ok, el, msg) => { el.classList.toggle("invalid", !ok); if (!ok) bad.push([el, msg]); };
    need(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email), $("fEmail"), "a valid email address");
    need(v.name.length >= 2, $("fName"), "the student's name");
    need(!!v.dob && v.dob >= "1940-01-01" && v.dob <= iso(today), $("fDob"), "the date of birth");
    need(!!v.for, $("fFor"), "who you are registering for");
    need(!!v.hobbies, $("fHobbies"), "hobbies & interests");
    need(!!v.course, $("fCourse"), "the course");
    need(v.parents.length >= 2, $("fParents"), "the parents' names");
    need(v.address.length >= 5, $("fAddress"), "the address");
    need((v.phone.match(/\d/g) || []).length >= 8, $("fPhone"), "a contact number");
    return { v, bad };
  }

  function showError(msg) { err.textContent = msg; err.hidden = !msg; }

  form.addEventListener("input", (e) => {
    const t = e.target.closest(".invalid") || (e.target.name === "course" && $("fCourse"));
    if (t) t.classList.remove("invalid");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { v, bad } = check();
    if (bad.length) {
      showError("Please fill in " + bad.map((b) => b[1]).join(", ") + ".");
      (bad[0][0].querySelector ? bad[0][0].querySelector("input") || bad[0][0] : bad[0][0]).focus();
      return;
    }
    showError("");
    const E = FORM.entries, body = new URLSearchParams();
    const [y, m, d] = v.dob.split("-");
    body.append("emailAddress", v.email);
    body.append(E.name, v.name);
    body.append(E.dob + "_year", y); body.append(E.dob + "_month", String(+m)); body.append(E.dob + "_day", String(+d));
    body.append(E.for, v.for);
    body.append(E.hobbies, v.hobbies);
    body.append(E.course, v.course);
    body.append(E.parents, v.parents);
    body.append(E.address, v.address);
    body.append(E.phone, v.phone);
    body.append("fvv", "1"); body.append("pageHistory", "0");

    send.disabled = true; send.textContent = "Sending…";
    try {
      // Google does not allow reading the reply from another site, so a reply of any kind counts as sent.
      await fetch(FORM.action, { method: "POST", mode: "no-cors", body });
      $("doneMsg").textContent = FORM.thanks;
      $("doneWho").textContent = `${v.name} · ${v.course}`;
      form.hidden = true; $("done").hidden = false; $("done").focus();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (x) {
      showError("Could not send the form. Please check your internet connection and press Submit again.");
    } finally {
      send.disabled = false; send.textContent = "Submit";
    }
  });

  $("bClear").addEventListener("click", () => { showError(""); form.querySelectorAll(".invalid").forEach((el) => el.classList.remove("invalid")); });
  $("bAgain").addEventListener("click", () => {
    form.reset(); form.hidden = false; $("done").hidden = true; $("fName").focus();
  });
})();
