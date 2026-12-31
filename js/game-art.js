/*
 * The picture of each game on the home page: it shows what you do in the game.
 * Drawn on a 120×90 grid in Tenex's colours only (see the top of css/main.css); the soft background comes from css/hub.css.
 */
(function () {
  const E = "#0b7f4c", G = "#2fbf7f", Y = "#ffc93c", O = "#ff8a3d", S = "#5bb9e4", K = "#123d30", L = "#b9e3cc";
  const box = (x, y, w, h, fill = "#fff", r = 10, more = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const line = (d, c = K, w = 4, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const text = (x, y, t, size = 24, c = K) => `<text x="${x}" y="${y + size * .34}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${c}">${t}</text>`;
  const tilt = (deg, x, y, art) => `<g transform="rotate(${deg} ${x} ${y})">${art}</g>`;
  const star = (x, y, r, c) => `<path fill="${c}" stroke="${c}" stroke-width="${r * .3}" stroke-linejoin="round" d="M${Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? r * .5 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join("L")}Z"/>`;
  const tri = (x, y, r, c) => `<path fill="${c}" stroke="${c}" stroke-width="${r * .4}" stroke-linejoin="round" d="M${x} ${y - r * .8}L${x + r * .85} ${y + r * .7}H${x - r * .85}Z"/>`;
  const sq = (x, y, r, c) => box(x - r, y - r, r * 2, r * 2, c, r * .4);
  const eyes = (x, y, d = 5, r = 2.2) => dot(x - d, y, r, K) + dot(x + d, y, r, K);
  /** A little Tenex sun: the "picture" in the memory games. */
  const sun = (x, y, r) => Array.from({ length: 8 }, (_, i) => { const a = Math.PI * i / 4; return dot((x + Math.cos(a) * r * .95).toFixed(1), (y + Math.sin(a) * r * .95).toFixed(1), (r * .42).toFixed(1), i % 2 ? O : "#ffa63d"); }).join("") + dot(x, y, r, Y) + eyes(x, y - r * .1, r * .36, r * .14) + line(`M${x - r * .3} ${y + r * .3}Q${x} ${y + r * .62} ${x + r * .3} ${y + r * .3}`, K, r * .15);
  const cardBack = (x, y, w, h) => box(x, y, w, h, E, 10) + box(x + 6, y + 6, w - 12, h - 12, "none", 6, `stroke="${G}" stroke-width="3"`);
  const pot = (x, y, c) => `<path d="M${x - 14} ${y}H${x + 14}L${x + 10} ${y + 27}Q${x + 9} ${y + 31} ${x + 5} ${y + 31}H${x - 5}Q${x - 9} ${y + 31} ${x - 10} ${y + 27}Z" fill="${c}"/>` + box(x - 17, y - 5, 34, 10, c, 5) + box(x - 17, y - 5, 34, 10, "#fff", 5, 'opacity=".28"');
  const balloon = (x, y, c, t) => line(`M${x} ${y + 18}q4 8 0 16`, L, 2.5) + `<ellipse cx="${x}" cy="${y}" rx="16" ry="19" fill="${c}"/><path d="M${x - 5} ${y + 22}h10l-5 -6z" fill="${c}"/>` + text(x, y, t, 18, c === Y ? K : "#fff");
  const bird = (x, y, brow) => dot(x, y, 20, S) + `<path d="M${x - 7} ${y - 18}Q${x} ${y - 32} ${x + 7} ${y - 18}Z" fill="${S}"/>` + dot(x - 8, y - 3, 6.5, "#fff") + dot(x + 8, y - 3, 6.5, "#fff") + eyes(x, y - 3, 8, 3) + `<path d="M${x - 6} ${y + 5}H${x + 6}L${x} ${y + 14}Z" fill="${O}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>` + (brow ? line(`M${x - 13} ${y - 14}l9 3M${x + 13} ${y - 14}l-9 3`, K, 3) : line(`M${x - 13} ${y - 12}l9 -3M${x + 13} ${y - 12}l-9 -3`, K, 3));
  const scene = (x, moon) => `<g transform="translate(${x} 18)">${box(0, 0, 46, 54, "#fff", 9)}${box(4, 4, 38, 46, "#bfe6f6", 6)}<path d="M4 38Q16 26 26 34T42 32V44Q42 50 36 50H10Q4 50 4 44Z" fill="${G}"/>${dot(32, 15, 6, Y)}${moon ? dot(13, 16, 4, "#fff") + dot(18, 14, 5, "#fff") : ""}${tri(14, 33, 6, moon ? E : O)}</g>`;

  const ART = {
    fastMaths: tilt(-8, 24, 46, box(6, 26, 36, 40) + text(24, 46, 7, 28)) + text(53, 45, "+", 28, E) + tilt(6, 82, 44, box(64, 24, 36, 40, E) + text(82, 44, 8, 28, "#fff")) + star(108, 20, 7, O),
    flipcard: cardBack(8, 22, 32, 46) + tilt(-5, 60, 45, box(43, 21, 34, 48) + sun(60, 45, 10)) + tilt(7, 97, 45, box(80, 21, 34, 48) + sun(97, 45, 10)),
    hideSeek: sun(60, 30, 13) + pot(23, 44, S) + pot(60, 44, E) + pot(97, 44, O),
    swapSpot: box(16, 32, 36, 40) + box(68, 32, 36, 40) + star(34, 52, 11, Y) + sq(86, 52, 10, S) + line("M34 24Q60 4 84 21M84 21l-3 -10M84 21l-10 1", E, 4.5),
    mindHold: `<path d="M34 62a17 17 0 0 1 -3 -33a22 22 0 0 1 40 -9a18 18 0 0 1 21 23a13 13 0 0 1 -6 19Z" fill="#fff"/>` + dot(31, 72, 6, "#fff") + dot(21, 81, 3.5, "#fff") + star(43, 42, 8, Y) + dot(63, 42, 8.5, G) + tri(83, 43, 9, O),
    codeEcho: ["7", "B", "3", "K"].map((c, i) => box(5 + i * 28, 27, 25, 36, i === 1 ? E : "#fff", 8) + text(17.5 + i * 28, 45, c, 21, i === 1 ? "#fff" : K)).join(""),
    shapeSquad: tri(25, 48, 19, O) + eyes(25, 50) + dot(61, 47, 18, G) + eyes(61, 45) + sq(98, 47, 15.5, S) + eyes(98, 45) + [25, 61, 98].map((x, i) => line(`M${x - 4} ${[57, 52, 52][i]}q4 4 8 0`, K, 2.6)).join(""),
    catchMe: [0, 1, 2].map((i) => box(7 + i * 36, 27, 32, 38, "#fff", 10, i === 1 ? "" : `stroke="${E}" stroke-width="4"`)).join("") + star(23, 46, 10, Y) + dot(59, 46, 10, L) + tri(95, 47, 10, O) + [38, 110].map((x) => dot(x, 28, 8, E) + line(`M${x - 3.5} 28l2.500 3 5 -6`, "#fff", 2.6)).join(""),
    followMe: line("M20 62Q30 16 56 40T94 36", E, 3.5, 'stroke-dasharray="1 8"') + dot(20, 64, 10, S) + dot(98, 34, 13, S) + dot(48, 68, 11, "#fff") + dot(78, 64, 11, "#fff") + dot(40, 22, 11, "#fff"),
    spotTarget: [[20, 24], [46, 22], [22, 50], [22, 74], [48, 72], [100, 22], [102, 48]].map(([x, y], i) => (i % 2 ? sq : dot)(x, y, 7, i % 2 ? "#fff" : L)).join("") + line("M85 64l15 15", E, 9) + dot(68, 46, 24, E) + dot(68, 46, 18, "#fff") + star(68, 46, 11, O),
    faceMatch: bird(33, 48, false) + bird(87, 48, true),
    oddOneOut: dot(19, 45, 12, G) + dot(46, 45, 12, G) + sq(74, 45, 12, O) + dot(101, 45, 12, G),
    spotDiff: scene(10, true) + scene(64, false),
    moreOrEqual: box(8, 17, 46, 56) + box(66, 17, 46, 56) + [[21, 30], [41, 30], [31, 45], [21, 60], [41, 60]].map(([x, y]) => dot(x, y, 7, G)).join("") + [[79, 32], [99, 32], [89, 56]].map(([x, y]) => dot(x, y, 7, G)).join(""),
    patternBuilder: dot(17, 46, 11, S) + sq(43, 46, 10, Y) + dot(69, 46, 11, S) + box(86, 29, 30, 34, "#fff", 9, `stroke="${E}" stroke-width="3.500" stroke-dasharray="6 5"`) + text(101, 46, "?", 22, E),
    numberLogic: [2, 4, 6].map((n, i) => box(4 + i * 28, 29, 25, 34, "#fff", 8) + text(16.5 + i * 28, 46, n, 21)).join("") + box(88, 29, 27, 34, E, 8) + text(101.5, 46, "?", 21, "#fff"),
    rapidOrder: [4, 1, 6, 3, 5, 2].map((n, i) => { const x = 18 + (i % 3) * 30, y = 14 + (i > 2 ? 32 : 0), on = n < 3; return box(x, y, 26, 28, on ? E : "#fff", 8) + text(x + 13, y + 14, n, 18, on ? "#fff" : K); }).join(""),
    alphanumeric: tilt(-8, 28, 48, box(12, 26, 32, 42) + text(28, 47, "A", 25, E)) + box(45, 21, 32, 42) + text(61, 42, "B", 25, E) + tilt(8, 94, 48, box(78, 26, 32, 42) + text(94, 47, "C", 25, E)),
    catchBalloons: balloon(26, 40, S, 3) + balloon(61, 30, O, 7) + balloon(96, 42, G, 9)
  };
  window.TenXArt = (id) => `<svg class="art" viewBox="0 0 120 90" aria-hidden="true">${ART[id] || ""}</svg>`;
  /** The small sun that lights up when a part of the week is done. */
  window.TenXSun = (lit) => `<svg class="sun${lit ? " lit" : ""}" viewBox="0 0 40 40" aria-hidden="true"><g class="rays">${Array.from({ length: 10 }, (_, i) => `<circle cx="20" cy="6.500" r="4.800" transform="rotate(${i * 36} 20 20)"/>`).join("")}</g><circle class="disc" cx="20" cy="20" r="11.500"/>${lit ? '<g fill="#123d30"><circle cx="16" cy="18.500" r="1.700"/><circle cx="24" cy="18.500" r="1.700"/></g><path d="M15.500 22.500q4.500 4.500 9 0" fill="none" stroke="#123d30" stroke-width="1.900" stroke-linecap="round"/>' : ""}</svg>`;
})();
