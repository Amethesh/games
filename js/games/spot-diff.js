/* Spot the Difference — detail observation. Two pictures; tap every difference on either one.
 * Pictures are generated fresh every round (6 scene themes, ~40 objects), so they never repeat. */
(function () {
  // ---------- colours ----------
  const PAL = ["#e53935", "#1e88e5", "#43a047", "#fdd835", "#8e24aa", "#fb8c00", "#ec407a", "#00acc1"];
  function shade(hex, amt) { // amt > 0 lighter, < 0 darker
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt));
    r = f(r); g = f(g); b = f(b);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const cdist = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const light = (hex) => { const [r, g, b] = rgb(hex); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const FAR = 90, SHADE_MIN = 70; // a changed colour must be at least this far away (RGB distance), so it can be seen
  /** A new colour that is clearly different: from the object's own colours if one is far enough, otherwise from the main palette. */
  const farColor = (c, pal) => { const own = pal.filter((x) => cdist(x, c) >= FAR); return rnd(own.length ? own : PAL.filter((x) => cdist(x, c) >= FAR)); };
  /** Lighter or darker version of a colour: darker for light colours, lighter for dark ones, never too close. */
  const farShade = (c) => { for (let a = 0.3; a <= 0.75; a += 0.05) { const n = shade(c, light(c) > 0.6 ? -a : a); if (cdist(n, c) >= SHADE_MIN) return n; } return null; };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const between = (a, b) => a + Math.random() * (b - a);

  // ---------- objects: each drawn around (0,0) in a ~40×40 box ----------
  // r = tap radius; pal = colours it can have; flip = looks different when mirrored; draw(c, d) where d = small detail on/off
  const O = {
    sun: { r: 22, pal: ["#fdd835", "#ff7043", "#e53935"], draw: (c, d) => `<g stroke="#ffa000" stroke-width="3" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<line x1="0" y1="-15" x2="0" y2="-21" transform="rotate(${a})"/>`).join("")}</g><circle r="12" fill="${c}"/>${d ? `<circle cx="-4" cy="-2" r="1.6" fill="#5d4037"/><circle cx="4" cy="-2" r="1.6" fill="#5d4037"/><path d="M-4 3q4 4 8 0" stroke="#5d4037" stroke-width="1.6" fill="none"/>` : ""}` },
    cloud: { r: 22, pal: ["#ffffff", "#b0bec5"], draw: (c, d) => `<g fill="${c}" stroke="#b0bec5" stroke-width="1"><circle cx="-10" cy="3" r="9"/><circle cx="2" cy="-3" r="12"/><circle cx="13" cy="4" r="8"/>${d ? `<circle cx="-18" cy="6" r="5"/>` : ""}</g>` },
    bird: { r: 14, pal: ["#37474f", "#5d4037", "#1a237e"], no: ["color", "shade", "detail"], draw: (c, d) => `<path d="M-13 0q6-8 13 0q6-8 13 0" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>${d ? `<circle cx="0" cy="1" r="2" fill="${c}"/>` : ""}` },
    balloon: { r: 18, pal: PAL, draw: (c, d) => `<path d="M0 14q-3 8 2 16" stroke="#78909c" stroke-width="1.4" fill="none"/><ellipse cy="0" rx="10" ry="13" fill="${c}"/><path d="M-2 13h4l-2 3z" fill="${c}"/>${d ? `<ellipse cx="-4" cy="-5" rx="2.5" ry="4" fill="#fff" opacity=".7"/>` : ""}` },
    kite: { r: 20, pal: PAL, draw: (c, d) => `<path d="M0-16L12 0 0 16-12 0z" fill="${c}" stroke="#fff" stroke-width="1.5"/><path d="M0 16q-6 8 2 14q6 6 0 12" stroke="#5d4037" stroke-width="1.3" fill="none"/>${d ? `<path d="M-3 24l6-2M-2 32l6 1" stroke="#e53935" stroke-width="3"/>` : ""}` },
    tree: { r: 24, pal: ["#43a047", "#2e7d32", "#7cb342", "#fb8c00"], draw: (c, d) => `<rect x="-4" y="6" width="8" height="18" fill="#795548"/><circle cy="-6" r="17" fill="${c}"/>${d ? `<circle cx="-7" cy="-9" r="2.8" fill="#e53935"/><circle cx="6" cy="-4" r="2.8" fill="#e53935"/><circle cx="1" cy="-15" r="2.8" fill="#e53935"/>` : ""}` },
    house: { r: 24, pal: ["#fff3e0", "#ffe082", "#b3e5fc", "#f8bbd0"], flip: true, draw: (c, d) => `${d ? `<rect x="7" y="-24" width="6" height="12" fill="#6d4c41"/>` : ""}<path d="M-20-4L0-20 20-4z" fill="#c62828"/><rect x="-16" y="-4" width="32" height="24" fill="${c}" stroke="#8d6e63" stroke-width="1"/><rect x="-11" y="4" width="8" height="16" fill="#6d4c41"/><rect x="3" y="2" width="9" height="8" fill="#81d4fa" stroke="#fff" stroke-width="1"/>` },
    flower: { r: 16, pal: ["#ec407a", "#ab47bc", "#ff7043", "#fdd835", "#42a5f5"], draw: (c, d) => `<path d="M0 4v16" stroke="#43a047" stroke-width="2.5"/>${d ? `<path d="M0 13q9-9 14-1q-8 6-14 1z" fill="#1b5e20"/>` : ""}<g fill="${c}">${[0, 72, 144, 216, 288].map((a) => `<circle cx="0" cy="-6" r="4.6" transform="rotate(${a})"/>`).join("")}</g><circle r="3.6" fill="#ffd54f"/>` },
    bench: { r: 20, pal: ["#8d6e63", "#1e88e5", "#43a047", "#e53935"], draw: (c, d) => `<rect x="-18" y="-10" width="36" height="5" rx="1.5" fill="${c}"/>${d ? `<rect x="-18" y="-3" width="36" height="5" rx="1.5" fill="${c}"/>` : ""}<rect x="-18" y="4" width="36" height="5" rx="1.5" fill="${c}"/><path d="M-14 9v8M14 9v8" stroke="#455a64" stroke-width="3"/>` },
    ball: { r: 13, pal: PAL, draw: (c, d) => `<circle r="11" fill="${c}"/><path d="M-11 0h22" stroke="#fff" stroke-width="3"/>${d ? `<path d="M0-7l1.8 3.7 4 .5-3 2.8.8 4L0 2 -3.6 4l.8-4-3-2.8 4-.5z" fill="#fff" transform="translate(0 1) scale(1.05)"/>` : ""}` },
    mushroom: { r: 16, pal: ["#e53935", "#fb8c00", "#8e24aa"], draw: (c, d) => `<rect x="-5" y="0" width="10" height="13" rx="3" fill="#fff3e0" stroke="#d7ccc8"/><path d="M-15 2a15 13 0 0 1 30 0z" fill="${c}"/>${d ? `<circle cx="-6" cy="-5" r="2.4" fill="#fff"/><circle cx="4" cy="-8" r="2.4" fill="#fff"/><circle cx="8" cy="-2" r="2" fill="#fff"/>` : ""}` },
    umbrella: { r: 22, pal: PAL, draw: (c, d) => `<path d="M0-4v28" stroke="#5d4037" stroke-width="2.5"/><path d="M-20-2a20 18 0 0 1 40 0z" fill="${c}"/>${d ? `<path d="M-7-2a7 17 0 0 1 14 0z" fill="#fff" opacity=".85"/>` : ""}` },
    palm: { r: 24, pal: ["#43a047", "#2e7d32", "#7cb342"], flip: true, draw: (c, d) => `<path d="M2 24q-6-18 2-34" stroke="#8d6e63" stroke-width="6" fill="none"/><g fill="${c}"><path d="M4-10q-14-8-24 2q12-4 24-2z"/><path d="M4-10q14-8 24 2q-12-4-24-2z"/><path d="M4-10q-6-14-18-14q10 4 18 14z"/><path d="M4-10q6-14 18-14q-10 4-18 14z"/></g>${d ? `<circle cx="0" cy="-7" r="3" fill="#5d4037"/><circle cx="7" cy="-6" r="3" fill="#5d4037"/>` : ""}` },
    boat: { r: 22, pal: ["#e53935", "#1e88e5", "#fdd835", "#8e24aa"], flip: true, draw: (c, d) => `<path d="M-20 6h40l-7 10h-26z" fill="${c}"/><path d="M0 4V-20" stroke="#5d4037" stroke-width="2"/><path d="M2-18L16 2H2z" fill="#fff" stroke="#cfd8dc"/>${d ? `<path d="M0-20l-9 3 9 3z" fill="#e53935"/>` : ""}` },
    crab: { r: 18, pal: ["#e53935", "#fb8c00", "#ec407a"], draw: (c, d) => `<g stroke="${c}" stroke-width="2.5" stroke-linecap="round"><path d="M-10 4l-6 6M10 4l6 6M-8 7l-4 8M8 7l4 8"/><path d="M-10-4l-6-8M10-4l6-8"/></g><circle cx="-17" cy="-13" r="4.5" fill="${c}"/><circle cx="17" cy="-13" r="4.5" fill="${c}"/><ellipse rx="12" ry="8" fill="${c}"/><circle cx="-4" cy="-3" r="2" fill="#fff"/><circle cx="4" cy="-3" r="2" fill="#fff"/>${d ? `<path d="M-6 2q6 5 12 0" stroke="#5d4037" stroke-width="2.4" fill="none" stroke-linecap="round"/>` : ""}` },
    shell: { r: 14, pal: ["#f8bbd0", "#ffe0b2", "#e1bee7", "#b2ebf2"], draw: (c, d) => `<path d="M0 10L-13-4a13 13 0 0 1 26 0z" fill="${c}" stroke="#bcaaa4" stroke-width="1.2"/>${d ? `<path d="M0 10L-8-10M0 10V-13M0 10L8-10" stroke="#bcaaa4" stroke-width="1.2"/>` : ""}` },
    bucket: { r: 16, pal: PAL, draw: (c, d) => `<path d="M-11-8a11 9 0 0 1 22 0" stroke="#546e7a" stroke-width="1.8" fill="none"/><path d="M-11-8h22l-3 20h-16z" fill="${c}"/>${d ? `<path d="M10-14l8-10" stroke="#795548" stroke-width="2.5"/><path d="M16-26l5 4-4 3z" fill="#9e9e9e"/>` : ""}` },
    starfish: { r: 14, pal: ["#ff7043", "#ffb300", "#ec407a", "#8e24aa"], draw: (c, d) => `<path d="M0-13l3.5 8 8.5.8-6.4 5.6 1.9 8.4L0 5.4-7.5 9.8l1.9-8.4-6.4-5.6 8.5-.8z" fill="${c}" stroke-linejoin="round"/>${d ? `<g fill="#fff" opacity=".85"><circle cx="0" cy="-5" r="1.3"/><circle cx="-4" cy="1" r="1.3"/><circle cx="4" cy="1" r="1.3"/></g>` : ""}` },
    castle: { r: 20, pal: ["#ffe082", "#a1887f"], draw: (c, d) => `<path d="M-16 14V-2h5v-4h4v4h4v-4h4v4h4v-4h4v4h5v16z" fill="${c}" stroke="#c8a165"/><rect x="-4" y="5" width="8" height="9" rx="4" fill="#8d6e63"/>${d ? `<path d="M0-6v-12" stroke="#5d4037" stroke-width="1.5"/><path d="M0-18l8 3-8 3z" fill="#e53935"/>` : ""}` },
    building: { r: 26, pal: ["#90a4ae", "#a1887f", "#7986cb", "#4db6ac", "#ffb74d"], draw: (c, d) => `<rect x="-14" y="-30" width="28" height="56" fill="${c}"/>${[-22, -12, -2, 8].map((y) => `<rect x="-9" y="${y}" width="6" height="6" fill="#fff59d"/><rect x="3" y="${y}" width="6" height="6" fill="#fff59d"/>`).join("")}${d ? `<path d="M0-30v-12" stroke="#455a64" stroke-width="2"/><circle cx="0" cy="-42" r="2" fill="#e53935"/>` : ""}` },
    car: { r: 22, pal: PAL, flip: true, draw: (c, d) => `<path d="M-20 4v-8q0-3 3-3h6l6-8h14l7 8h4q3 0 3 3v8z" fill="${c}"/><path d="M-6-14h7v7h-12zM4-14h6l6 7H4z" fill="#b3e5fc"/><circle cx="-11" cy="5" r="5" fill="#263238"/><circle cx="11" cy="5" r="5" fill="#263238"/>${d ? `<circle cx="19" cy="-2" r="2.4" fill="#fff59d"/>` : ""}` },
    light: { r: 18, pal: ["#37474f", "#263238", "#455a64"], no: ["color"], draw: (c, d) => `<rect x="-2" y="10" width="4" height="18" fill="#607d8b"/><rect x="-8" y="-24" width="16" height="36" rx="4" fill="${c}"/><circle cy="-15" r="4.2" fill="${d ? "#e53935" : "#5d4037"}"/><circle cy="-4" r="4.2" fill="#ffb300"/><circle cy="7" r="4.2" fill="${d ? "#33691e" : "#66bb6a"}"/>` },
    lamppost: { r: 18, pal: ["#455a64", "#263238", "#2e7d32"], flip: true, draw: (c, d) => `<path d="M0 28V-16q0-6 8-6" stroke="${c}" stroke-width="3" fill="none"/><path d="M4-22h10l-2 6h-6z" fill="${c}"/>${d ? `<circle cx="9" cy="-12" r="6" fill="#fff59d" opacity=".8"/>` : ""}` },
    window: { r: 24, pal: ["#ffffff", "#8d6e63", "#1e88e5", "#43a047"], draw: (c, d) => `<rect x="-18" y="-16" width="36" height="32" fill="#b3e5fc" stroke="${c}" stroke-width="4"/><path d="M0-16v32M-18 0h36" stroke="${c}" stroke-width="3"/>${d ? `<path d="M-22-18h10q-2 16 0 36h-10z" fill="#ef9a9a"/>` : ""}` },
    clock: { r: 16, pal: ["#e53935", "#1e88e5", "#43a047", "#8e24aa"], draw: (c, d) => `<circle r="13" fill="#fff" stroke="${c}" stroke-width="3"/><path d="M0 0V-8M0 0${d ? "L-6 4" : "L7 0"}" stroke="#263238" stroke-width="2" stroke-linecap="round"/><circle r="1.5" fill="#263238"/>` },
    frame: { r: 20, pal: ["#8d6e63", "#ffb300", "#5c6bc0"], draw: (c, d) => `<rect x="-18" y="-13" width="36" height="26" fill="#e3f2fd" stroke="${c}" stroke-width="4"/><path d="M-16 11L-5-3 3 6 8 0 16 11z" fill="#66bb6a"/>${d ? `<circle cx="9" cy="-6" r="3.5" fill="#ffd54f"/>` : ""}` },
    lamp: { r: 20, pal: PAL, draw: (c, d) => `<path d="M0-6V20" stroke="#546e7a" stroke-width="2.5"/><ellipse cy="21" rx="9" ry="3" fill="#546e7a"/><path d="M-11-6h22l-6-14h-10z" fill="${c}"/>${d ? `<path d="M7-6v8" stroke="#546e7a" stroke-width="1.2"/><circle cx="7" cy="3" r="1.6" fill="#546e7a"/>` : ""}` },
    table: { r: 22, pal: ["#6d4c41", "#ffb74d", "#1e88e5"], draw: (c, d) => `<rect x="-20" y="-4" width="40" height="5" rx="1.5" fill="${c}"/><path d="M-16 1v18M16 1v18" stroke="${c}" stroke-width="3.5"/>${d ? `<path d="M-6-4v-9h9v9z" fill="#fff" stroke="#90a4ae"/><path d="M3-11q5 1 0 5" stroke="#90a4ae" fill="none"/>` : ""}` },
    plant: { r: 18, pal: ["#e64a19", "#1e88e5", "#8d6e63", "#fdd835"], draw: (c, d) => `<g fill="#43a047"><path d="M0 0q-12-6-10-18q8 6 10 18z"/><path d="M0 0q12-6 10-18q-8 6-10 18z"/><path d="M0 0q-2-12 0-22q3 10 0 22z"/></g>${d ? `<circle cx="0" cy="-22" r="3.5" fill="#ec407a"/>` : ""}<path d="M-9 0h18l-3 14h-12z" fill="${c}"/>` },
    books: { r: 18, pal: PAL, draw: (c, d) => `<rect x="-14" y="6" width="28" height="7" fill="#1e88e5"/><rect x="-12" y="-1" width="24" height="7" fill="#43a047"/><rect x="-15" y="-8" width="27" height="7" fill="${c}"/>${d ? `<rect x="-10" y="-15" width="20" height="7" fill="#fdd835"/>` : ""}` },
    fish: { r: 16, pal: ["#ff7043", "#fdd835", "#42a5f5", "#ab47bc", "#ec407a"], flip: true, draw: (c, d) => `<path d="M10 0l10-8v16z" fill="${c}"/><ellipse rx="13" ry="8" fill="${c}"/><circle cx="-6" cy="-2" r="2" fill="#263238"/>${d ? `<path d="M-1-7v14M5-6v12" stroke="#fff" stroke-width="2" opacity=".8"/>` : ""}` },
    seaweed: { r: 18, pal: ["#43a047", "#2e7d32", "#9ccc65"], flip: true, draw: (c, d) => `<path d="M-4 20q-8-10 0-20t0-20" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>${d ? `<path d="M5 20q-6-8 0-16t2-14" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>` : ""}` },
    coral: { r: 18, pal: ["#ff7043", "#ec407a", "#ab47bc", "#ffb300"], flip: true, draw: (c, d) => `<path d="M0 18V-2M0 6l-9-10M-9-4v-10M0 2l8-8M8-6v-8" stroke="${c}" stroke-width="4.5" fill="none" stroke-linecap="round"/>${d ? `<path d="M0-2l-4-12" stroke="${c}" stroke-width="4" stroke-linecap="round"/>` : ""}` },
    bubbles: { r: 14, pal: ["#e1f5fe", "#b3e5fc"], no: ["color", "shade"], draw: (c, d) => `<g fill="none" stroke="${c}" stroke-width="2"><circle cx="-4" cy="8" r="5"/><circle cx="4" cy="-2" r="4"/><circle cx="-2" cy="-10" r="3"/>${d ? `<circle cx="8" cy="10" r="3"/>` : ""}</g>` },
    octopus: { r: 18, pal: ["#ab47bc", "#ec407a", "#ff7043"], draw: (c, d) => `<g stroke="${c}" stroke-width="3.5" fill="none" stroke-linecap="round"><path d="M-9 4q-4 8-10 10M-4 6q-2 8-4 12M4 6q2 8 4 12M9 4q4 8 10 10"/></g><path d="M-12 6a12 14 0 1 1 24 0z" fill="${c}"/><circle cx="-4" cy="-3" r="2" fill="#fff"/><circle cx="4" cy="-3" r="2" fill="#fff"/>${d ? `<circle cx="-6" cy="-10" r="1.6" fill="#fff" opacity=".7"/><circle cx="5" cy="-11" r="1.6" fill="#fff" opacity=".7"/>` : ""}` },
    jelly: { r: 16, pal: ["#f48fb1", "#ce93d8", "#80deea"], draw: (c, d) => `<path d="M-6 2q-2 8 0 14M0 2q2 8 0 16M6 2q2 8 0 14" stroke="${c}" stroke-width="2" fill="none"/><path d="M-12 3a12 12 0 0 1 24 0z" fill="${c}" opacity=".9"/>${d ? `<circle cx="-4" cy="-3" r="1.6" fill="#263238"/><circle cx="4" cy="-3" r="1.6" fill="#263238"/>` : ""}` },
    planet: { r: 20, pal: ["#ff8a65", "#ba68c8", "#4fc3f7", "#aed581"], draw: (c, d) => `<circle r="13" fill="${c}"/><path d="M-9-4q9 4 18 0" stroke="#fff" stroke-width="2" opacity=".4" fill="none"/>${d ? `<ellipse rx="21" ry="5" fill="none" stroke="#fff59d" stroke-width="2.5" transform="rotate(-18)"/>` : ""}` },
    star: { r: 12, pal: ["#ffee58", "#ffffff", "#ffcc80"], draw: (c, d) => `<path d="M0-11l3 7 7.5.6-5.7 5 1.7 7.4L0 5-6.5 9l1.7-7.4-5.7-5L-3-4z" fill="${c}"/>${d ? `<circle cx="10" cy="-10" r="2.8" fill="${c}"/>` : ""}` },
    moon: { r: 16, pal: ["#fff9c4", "#ffb74d"], flip: true, draw: (c, d) => `<path d="M3-14a14 14 0 1 0 0 28a7 14 0 0 1 0-28z" fill="${c}"/>${d ? `<circle cx="-7" cy="-4" r="2" fill="#9e9e9e"/><circle cx="-7" cy="5" r="1.6" fill="#9e9e9e"/>` : ""}` },
    rocket: { r: 22, pal: ["#e53935", "#1e88e5", "#8e24aa", "#43a047"], draw: (c, d) => `${d ? `<path d="M-5 16l5 10 5-10z" fill="#ff9800"/>` : ""}<path d="M0-22q10 10 8 34h-16q-2-24 8-34z" fill="#eceff1"/><path d="M0-22q5 5 7 12h-14q2-7 7-12z" fill="${c}"/><circle cy="0" r="4" fill="#4fc3f7" stroke="${c}" stroke-width="1.5"/><path d="M-8 6l-6 10h6zM8 6l6 10h-6z" fill="${c}"/>` },
    ufo: { r: 22, pal: ["#80cbc4", "#b39ddb", "#ffcc80"], flip: false, draw: (c, d) => `<path d="M-9-2a9 9 0 0 1 18 0z" fill="#b3e5fc"/><ellipse rx="22" ry="7" fill="${c}"/>${d ? `<circle cx="-12" cy="1" r="2.2" fill="#e53935"/><circle cx="0" cy="3" r="2.2" fill="#e53935"/><circle cx="12" cy="1" r="2.2" fill="#e53935"/>` : ""}` },
    comet: { r: 18, pal: ["#fff59d", "#80deea", "#ffcc80"], flip: true, draw: (c, d) => `<path d="M6-6L-22 8M4 0l-24 14M8-2l-26 6" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/><circle cx="8" cy="-4" r="6" fill="${c}"/>${d ? `<path d="M9 2L-14 20" stroke="${c}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>` : ""}` }
  };

  // ---------- themes ----------
  const THEMES = {
    park: {
      bg: `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bbdefb"/><stop offset="1" stop-color="#e3f2fd"/></linearGradient></defs><rect width="400" height="300" fill="url(#sky)"/><path d="M0 150q100-40 200 0t200 0v150H0z" fill="#a5d6a7"/><rect y="170" width="400" height="130" fill="#81c784"/>`,
      regions: { sky: [25, 22, 375, 110], ground: [25, 185, 375, 278] },
      objects: [["sun", "sky", 1], ["cloud", "sky", 2], ["bird", "sky", 2], ["balloon", "sky", 1], ["kite", "sky", 1], ["tree", "ground", 3], ["house", "ground", 1], ["flower", "ground", 3], ["bench", "ground", 1], ["ball", "ground", 1], ["mushroom", "ground", 2]]
    },
    beach: {
      bg: `<rect width="400" height="300" fill="#b3e5fc"/><rect y="105" width="400" height="70" fill="#4fc3f7"/><path d="M0 115q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#e1f5fe" stroke-width="2" fill="none"/><path d="M0 175q200-22 400 0v125H0z" fill="#ffe0b2"/>`,
      regions: { sky: [25, 20, 375, 80], sea: [30, 130, 370, 150], sand: [25, 200, 375, 280] },
      objects: [["sun", "sky", 1], ["cloud", "sky", 2], ["bird", "sky", 2], ["kite", "sky", 1], ["boat", "sea", 2], ["umbrella", "sand", 2], ["palm", "sand", 1], ["crab", "sand", 2], ["shell", "sand", 2], ["bucket", "sand", 1], ["starfish", "sand", 2], ["castle", "sand", 1], ["ball", "sand", 1]]
    },
    city: {
      bg: `<rect width="400" height="300" fill="#e1f5fe"/><rect y="200" width="400" height="20" fill="#cfd8dc"/><rect y="220" width="400" height="80" fill="#78909c"/><path d="M0 262h400" stroke="#fff" stroke-width="3" stroke-dasharray="20 16"/>`,
      regions: { sky: [25, 20, 375, 70], back: [25, 150, 375, 172], road: [30, 245, 370, 280] },
      objects: [["sun", "sky", 1], ["cloud", "sky", 2], ["bird", "sky", 2], ["balloon", "sky", 1], ["building", "back", 4], ["tree", "back", 1], ["lamppost", "back", 1], ["light", "back", 1], ["car", "road", 3]]
    },
    room: {
      bg: `<rect width="400" height="300" fill="#fff8e1"/><path d="M0 0h400v190H0z" fill="#ffecb3"/><rect y="190" width="400" height="110" fill="#bcaaa4"/><path d="M0 190h400" stroke="#8d6e63" stroke-width="3"/>`,
      regions: { wall: [30, 35, 370, 150], floor: [30, 215, 370, 275] },
      objects: [["window", "wall", 1], ["clock", "wall", 1], ["frame", "wall", 2], ["books", "wall", 1], ["lamp", "floor", 1], ["table", "floor", 1], ["plant", "floor", 2], ["ball", "floor", 1], ["books", "floor", 1], ["bucket", "floor", 1]]
    },
    sea: {
      bg: `<defs><linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fc3f7"/><stop offset="1" stop-color="#0277bd"/></linearGradient></defs><rect width="400" height="300" fill="url(#deep)"/><path d="M0 250q100-20 200 0t200 0v50H0z" fill="#ffe0b2"/>`,
      regions: { water: [25, 25, 375, 185], bottom: [25, 240, 375, 282] },
      objects: [["fish", "water", 4], ["jelly", "water", 1], ["bubbles", "water", 2], ["octopus", "water", 1], ["seaweed", "bottom", 2], ["coral", "bottom", 2], ["starfish", "bottom", 1], ["shell", "bottom", 1], ["crab", "bottom", 1]]
    },
    space: {
      bg: `<defs><linearGradient id="sp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1a237e"/><stop offset="1" stop-color="#311b92"/></linearGradient></defs><rect width="400" height="300" fill="url(#sp)"/><g fill="#fff" opacity=".55"><circle cx="40" cy="30" r="1"/><circle cx="120" cy="80" r="1"/><circle cx="210" cy="40" r="1"/><circle cx="300" cy="100" r="1"/><circle cx="360" cy="20" r="1"/><circle cx="80" cy="200" r="1"/><circle cx="180" cy="260" r="1"/><circle cx="270" cy="220" r="1"/><circle cx="350" cy="270" r="1"/><circle cx="30" cy="280" r="1"/></g>`,
      regions: { any: [25, 25, 375, 275] },
      objects: [["planet", "any", 3], ["star", "any", 4], ["moon", "any", 1], ["rocket", "any", 2], ["ufo", "any", 1], ["comet", "any", 1]]
    }
  };

  // ---------- scene generation ----------
  function buildScene(theme, count) {
    const T = THEMES[theme];
    const bag = [];
    T.objects.forEach(([type, region, w]) => { for (let i = 0; i < w; i++) bag.push({ type, region }); });
    const items = [], perType = {};
    let tries = 0;
    while (items.length < count && tries++ < 900) {
      const { type, region } = rnd(bag);
      if ((perType[type] || 0) >= 3) continue;
      const [x0, y0, x1, y1] = T.regions[region];
      const s = between(1.0, 1.3);
      const r = O[type].r * s;
      const x = between(x0, x1), y = between(y0, y1);
      if (items.some((o) => Math.hypot(o.x - x, o.y - y) < (o.r + r) * 0.95)) continue;
      perType[type] = (perType[type] || 0) + 1;
      items.push({ id: items.length, type, region, x, y, s, r, c: rnd(O[type].pal), d: Math.random() < 0.5, f: O[type].flip && Math.random() < 0.5, show: true });
    }
    return items;
  }

  /** Copies the scene and applies `n` differences. Returns { right, diffs }. */
  function makeDiffs(theme, left, n, level) {
    const right = left.map((o) => ({ ...o }));
    const weights = {
      easy: { missing: 4, color: 4, extra: 1, size: 1 },
      medium: { missing: 3, color: 3, detail: 3, flip: 1, size: 1 },
      hard: { detail: 5, shade: 3, missing: 2, flip: 2 },
      super: { detail: 5, shade: 4, flip: 2, missing: 1 }
    }[level];
    const kinds = []; for (const k in weights) for (let i = 0; i < weights[k]; i++) kinds.push(k);
    const diffs = [];
    // Hard and super hard rounds favour small objects; easy rounds favour big ones.
    const order = left.slice().sort((a, b) => (level === "hard" || level === "super" ? a.r - b.r : b.r - a.r) + (Math.random() - 0.5) * 18);
    const used = new Set();
    for (const o of order) {
      if (diffs.length >= n) break;
      if (used.has(o.id)) continue;
      const no = O[o.type].no || [];
      const opts = kinds.filter((k) => (k !== "flip" || O[o.type].flip) && k !== "extra" && !no.includes(k) && (k !== "shade" || farShade(o.c)));
      if (!opts.length) continue;
      let kind = rnd(opts);
      const ro = right[o.id];
      if (kind === "missing") ro.show = false;
      else if (kind === "color") ro.c = farColor(o.c, O[o.type].pal);
      else if (kind === "shade") ro.c = farShade(o.c);
      else if (kind === "detail") ro.d = !o.d;
      else if (kind === "flip") ro.f = !o.f;
      else if (kind === "size") ro.s = o.s * 1.4;
      used.add(o.id);
      diffs.push({ id: o.id, kind, x: o.x, y: o.y, r: Math.max(16, o.r * (kind === "size" ? 1.4 : 1)), side: "both" });
    }
    // Easy rounds: turn one difference into an "extra object" that only appears on the right.
    if (level === "easy" && Math.random() < 0.6) {
      const T = THEMES[theme];
      for (let t = 0; t < 200; t++) {
        const [type, region] = rnd(T.objects);
        const [x0, y0, x1, y1] = T.regions[region];
        const s = between(0.9, 1.1), r = O[type].r * s, x = between(x0, x1), y = between(y0, y1);
        if (left.some((o) => Math.hypot(o.x - x, o.y - y) < (o.r + r) * 0.95)) continue;
        const extra = { id: left.length, type, region, x, y, s, r, c: rnd(O[type].pal), d: false, f: false, show: true, extraOnly: true };
        right.push(extra);
        diffs.pop();
        const removed = order.find((o) => !diffs.some((d) => d.id === o.id) && used.has(o.id));
        if (removed) Object.assign(right[removed.id], left[removed.id]); // undo that object's change
        diffs.push({ id: extra.id, kind: "extra", x, y, r: Math.max(16, r) });
        break;
      }
    }
    return { right, diffs };
  }

  const bodySvg = (items) => items.filter((o) => o.show).map((o) =>
    `<g transform="translate(${o.x.toFixed(1)} ${o.y.toFixed(1)}) scale(${(o.f ? -o.s : o.s).toFixed(3)} ${o.s.toFixed(3)})">${O[o.type].draw(o.c, o.d)}</g>`).join("");
  function sceneSvg(theme, items) {
    return `<svg viewBox="0 0 400 300" class="sd-pic" preserveAspectRatio="xMidYMid meet">${THEMES[theme].bg}${bodySvg(items)}<g class="marks"></g></svg>`;
  }

  // ---------- check: every counted difference must really be visible ----------
  // Both pictures are drawn off-screen and compared pixel by pixel. A round is rejected (and made again) if a
  // difference changes too few pixels to be seen, or if something changed that is not a counted difference.
  // The tap circle of each difference is then fitted to what really changed (e.g. a kite's tail).
  const K = 2, MIN_PX = 80, MIN_DIST = 60; // 2× resolution; ≥ 20 square units must change clearly (RGB distance ≥ 60)
  async function pixels(theme, items) {
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${400 * K}" height="${300 * K}" viewBox="0 0 400 300">${THEMES[theme].bg}${bodySvg(items)}</svg>`);
    await img.decode();
    const c = document.createElement("canvas"); c.width = 400 * K; c.height = 300 * K;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    return g.getImageData(0, 0, c.width, c.height).data;
  }
  /** Returns the differences with fitted tap circles, or null if the round is not fair. If this browser cannot check, returns them unchanged. */
  async function verify(theme, left, right, diffs) {
    let A, B;
    try { [A, B] = await Promise.all([pixels(theme, left), pixels(theme, right)]); } catch (e) { return diffs; }
    const W = 400 * K, H = 300 * K, M2 = MIN_DIST * MIN_DIST;
    const box = diffs.map((d) => ({ n: 0, x0: d.x - d.r, y0: d.y - d.r, x1: d.x + d.r, y1: d.y + d.r }));
    let stray = 0;
    for (let p = 0, i = 0; p < W * H; p++, i += 4) {
      const a = A[i] - B[i], b = A[i + 1] - B[i + 1], c = A[i + 2] - B[i + 2];
      if (a * a + b * b + c * c < M2) continue;
      const x = (p % W) / K, y = Math.floor(p / W) / K;
      let best = -1, bd = 40; // belongs to the nearest difference within 40 units of its circle
      for (let k = 0; k < diffs.length; k++) { const q = Math.hypot(x - diffs[k].x, y - diffs[k].y) - diffs[k].r; if (q < bd) { bd = q; best = k; } }
      if (best < 0) { stray++; continue; }
      const bx = box[best]; bx.n++;
      if (x < bx.x0) bx.x0 = x; if (x > bx.x1) bx.x1 = x; if (y < bx.y0) bx.y0 = y; if (y > bx.y1) bx.y1 = y;
    }
    if (stray > MIN_PX / 2 || box.some((bx) => bx.n < MIN_PX)) return null;
    return diffs.map((d, k) => { const bx = box[k]; return { ...d, x: (bx.x0 + bx.x1) / 2, y: (bx.y0 + bx.y1) / 2, r: Math.max(16, Math.max(bx.x1 - bx.x0, bx.y1 - bx.y0) / 2 + 2), px: bx.n }; });
  }

  // Pick themes not used recently on this device.
  function pickThemes(n, plays) {
    const recent = TenX.Store.get("tenx.sd.themes", []);
    const names = Object.keys(THEMES);
    const fresh = TenX.shuffle(names.filter((t) => !recent.includes(t)));
    const stale = names.filter((t) => recent.includes(t)).sort((a, b) => recent.lastIndexOf(a) - recent.lastIndexOf(b));
    return fresh.concat(stale).slice(0, n);
  }
  function rememberThemes(list, plays) {
    const recent = TenX.Store.get("tenx.sd.themes", []).concat(list);
    TenX.Store.set("tenx.sd.themes", recent.slice(-Object.keys(THEMES).length + 1));
  }

  TenX.game({
    id: "spotDiff",
    title: "Spot the Difference",
    rounds: "4 rounds: 6, 8, 10 and 12 differences. New pictures every game.",
    howTo: [
      "Two pictures look the same, but they are <b>not</b>!",
      "Find what is different: something missing, a new colour, a turned object or a tiny detail.",
      "Tap the difference on <b>either</b> picture. A green circle shows you found it.",
      "Careful: a wrong tap takes 3 seconds off your time."
    ],
    async play(ctx) {
      const cfg = ctx.cfg;
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];
      const themes = pickThemes(rounds.length, cfg.noRepeatPlays);
      if (!ctx.practice) rememberThemes(themes, cfg.noRepeatPlays);

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri], theme = themes[ri % themes.length];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        let left, made, checked = null;
        for (let t = 0; t < 30 && !checked; t++) {
          left = buildScene(theme, R.objects);
          made = makeDiffs(theme, left, R.diffs, R.level);
          if (made.diffs.length === R.diffs || t > 20) checked = await verify(theme, left, made.right, made.diffs);
        }
        if (!ctx.alive()) throw new ctx.Aborted();
        const right = made.right, diffs = checked || made.diffs;
        window.__spotDiff.current = diffs; // read by automated tests only

        ctx.stage.innerHTML = `<div class="sd-wrap">
            <div class="sd-bar"><span class="oo-level ${R.level}">${R.level === "super" ? "super hard" : R.level}</span><span class="sd-count">Found <b id="sdFound">0</b> / ${diffs.length}</span></div>
            <div class="sd-pics" id="sdPics"><div class="sd-frame">${sceneSvg(theme, left)}</div><div class="sd-frame">${sceneSvg(theme, right)}</div></div></div>`;
        const svgs = [...ctx.stage.querySelectorAll(".sd-pic")];
        ctx.setMsg("Tap the differences!");
        const t = ctx.timer(R.seconds);
        const found = new Set();
        let wrong = 0;
        const taps = [];

        const mark = (d, cls) => svgs.forEach((s) => s.querySelector(".marks").insertAdjacentHTML("beforeend",
          `<circle cx="${d.x}" cy="${d.y}" r="${d.r + 4}" class="${cls}"/>`));

        const timedOut = await new Promise((res) => {
          const onTap = (e) => {
            const svg = e.target.closest(".sd-pic");
            if (!svg) return;
            const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
            const p = pt.matrixTransform(svg.getScreenCTM().inverse());
            // nearest difference within reach (a little forgiving for small fingers)
            let best = null, bd = Infinity;
            diffs.forEach((d, i) => { const dist = Math.hypot(d.x - p.x, d.y - p.y); if (dist < d.r + 10 && dist < bd) { bd = dist; best = i; } });
            if (best !== null && found.has(best)) return; // already found: no penalty
            if (best !== null) {
              found.add(best); mark(diffs[best], "found"); ctx.sound.ok();
              taps.push({ x: Math.round(p.x), y: Math.round(p.y), hit: diffs[best].kind });
              ctx.stage.querySelector("#sdFound").textContent = found.size;
              if (found.size === diffs.length) { ctx.stage.removeEventListener("click", onTap); res(false); }
            } else {
              wrong++; ctx.sound.bad(); t.add(-cfg.wrongTapSeconds);
              taps.push({ x: Math.round(p.x), y: Math.round(p.y), hit: null });
              const m = svg.querySelector(".marks");
              m.insertAdjacentHTML("beforeend", `<g class="miss" transform="translate(${p.x} ${p.y})"><path d="M-8-8L8 8M8-8L-8 8"/></g>`);
              const g = m.lastElementChild; setTimeout(() => g.remove(), 700);
            }
          };
          ctx.stage.addEventListener("click", onTap);
          t.done.then(() => { ctx.stage.removeEventListener("click", onTap); res(true); });
        });
        t.stop();
        if (!ctx.alive()) throw new ctx.Aborted();
        diffs.forEach((d, i) => { if (!found.has(i)) mark(d, "missed"); });

        const pct = (found.size / diffs.length) * 100;
        results.push({ label: `Round ${ri + 1}`, detail: `${R.level === "super" ? "super hard" : R.level} · ${found.size}/${diffs.length} found · ${wrong} wrong tap${wrong === 1 ? "" : "s"}`, pct });
        raw.push({ theme, level: R.level, diffs: diffs.map((d) => d.kind), found: found.size, wrong, timedOut, timeUsed: Math.round(t.elapsed()) });
        ctx.setMsg(timedOut ? "Time's up! Orange circles show what you missed." : "All found! 🌟");
        await ctx.sleep(timedOut ? 3500 : 1800);
        await ctx.overlay(`${pct === 100 ? "🌟" : pct >= 50 ? "👍" : "💪"}<br>Round ${ri + 1}: ${Math.round(pct)}%`, 1300);
      }

      const scorePct = results.reduce((s, r) => s + r.pct, 0) / results.length;
      return { scorePct, rounds: results, raw };
    }
  });

  // exposed for testing
  window.__spotDiff = { buildScene, makeDiffs, verify, THEMES, O };
})();
