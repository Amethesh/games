/* Catch the Balloons — speed & accuracy: water balloons with numbers or letters fall in small groups.
   Tap them in the order the note says (small → big / A → Z, or big → small / Z → A). The next one to catch is always
   the smallest (or biggest) still in the sky. Right catch +1, wrong catch −1 (it wobbles and keeps falling), missed 0.
   Yellow warning zone and red danger zone above the ground. */
(function () {
  const cfg = window.TENX_CONFIG.games.catchBalloons;
  const LEVEL = { easy: "Easy", medium: "Medium", hard: "Hard", super: "Super hard" };
  const COLORS = ["#e5484d", "#1e88e5", "#2fa84f", "#8e24aa", "#fb8c00", "#d81b60", "#00897b", "#3949ab"];
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---------- what falls ----------
  function numbers(n, [lo, hi], lookalike) {
    const s = new Set();
    if (lookalike) {
      // pairs that are easy to mix up: 36 / 63 / 37
      for (let t = 0; t < 200 && s.size < n; t++) {
        const a = 12 + rnd(87), d1 = Math.floor(a / 10), d2 = a % 10;
        if (!d2 || d1 === d2) continue;
        for (const c of shuffle([a, d2 * 10 + d1, a + (rnd(2) ? 1 : -1)])) if (s.size < n && c >= lo && c <= hi) s.add(c);
      }
    }
    while (s.size < n) s.add(lo + rnd(hi - lo + 1));
    return [...s];
  }
  function letters(n, span) {
    const start = rnd(26 - span + 1), win = ABC.slice(start, start + span).split("");
    return shuffle(win).slice(0, n);
  }
  /** The groups of a round: [{ kind: "num"|"abc", order: "asc"|"desc", items: [...] }] */
  function makeGroups(R) {
    const out = [];
    for (let g = 0; g < R.groups; g++) {
      const kind = R.kinds === "numbers" ? "num" : R.kinds === "letters" ? "abc" : g % 2 ? "abc" : "num";
      const order = R.order === "switch" ? (Math.floor(g / (R.switchEvery || 2)) % 2 ? "desc" : "asc") : R.order;
      const items = kind === "num" ? numbers(R.size, R.numbers, R.lookalike) : letters(R.size, R.letterSpan);
      out.push({ kind, order, items });
    }
    return out;
  }
  const cmp = (kind) => (kind === "num" ? (a, b) => a - b : (a, b) => a.localeCompare(b));
  function noteHtml(G) {
    const up = G.order === "asc";
    const big = G.kind === "num" ? (up ? "Small → Big" : "Big → Small") : up ? "A → Z" : "Z → A";
    const small = G.kind === "num" ? (up ? "Catch the smallest number first" : "Catch the biggest number first") : up ? "Catch the letter that comes first in ABC" : "Catch the letter nearest Z first";
    return `<span class="cb-arrow">${up ? "⬆" : "⬇"}</span> ${big}<small>${small}</small>`;
  }

  // ---------- drawing ----------
  function balloonSvg(label, color) {
    const fs = String(label).length > 1 ? 26 : 30;
    return `<svg viewBox="-8 -8 86 126" aria-hidden="true">
      <ellipse class="ring" cx="35" cy="37" rx="37" ry="42"/>
      <path d="M35 0C15 0 2 16 2 36c0 22 17 38 33 40c16-2 33-18 33-40C68 16 55 0 35 0z" fill="${color}"/>
      <path d="M4 44c10-6 18 4 31 0s20-6 31 0c-3 16-16 30-31 32C20 74 7 60 4 44z" fill="#fff" opacity=".22"/>
      <ellipse cx="22" cy="18" rx="7" ry="11" fill="#fff" opacity=".45" transform="rotate(25 22 18)"/>
      <path d="M31 76l4 6 4-6z" fill="${color}"/><path d="M35 82c-6 10 6 16 0 28" stroke="#55607a" stroke-width="1.6" fill="none"/>
      <text x="35" y="${36 + fs * 0.36}" text-anchor="middle" font-size="${fs}" font-weight="800" fill="#fff" stroke="rgba(0,0,0,.28)" stroke-width="1" paint-order="stroke">${label}</text></svg>`;
  }
  const drops = (n = 8) => `<svg viewBox="-50 -50 100 100">${Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, x = Math.cos(a) * 34, y = Math.sin(a) * 30;
    return `<path d="M${x} ${y - 7}c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#4fc3f7"/>`;
  }).join("")}</svg>`;

  TenX.game({
    id: "catchBalloons",
    title: "Catch the Balloons",
    rounds: "3 rounds: easy (15 balloons), medium (25) and hard (40).",
    howTo: [
      "Water balloons fall from the sky in small groups. Each has a <b>number</b> or a <b>letter</b>.",
      "Read the note: <b>⬆ Small → Big</b> (A → Z) or <b>⬇ Big → Small</b> (Z → A). Tap the balloons in that order.",
      "The next one to catch is always the smallest (or biggest) <b>still in the sky</b>.",
      "Balloons glow <b style=\"color:#c98a00\">yellow</b> in the warning zone and flash <b style=\"color:#e5484d\">red</b> in the danger zone, then splash!",
      "Right catch <b>+1</b>. Wrong catch <b>−1</b> (it keeps falling). A missed balloon costs nothing."
    ],
    preview: `<div class="cb-preview">${[[7, 1], [3, 0], [12, 2]].map(([n, c]) => `<span>${balloonSvg(n, COLORS[c])}</span>`).join("")}</div>`,
    async play(ctx) {
      const rounds = ctx.practice ? [cfg.practice] : cfg.rounds;
      const results = [], raw = [];
      const hudTime = document.getElementById("hudTime");

      for (let ri = 0; ri < rounds.length; ri++) {
        const R = rounds[ri];
        ctx.setRound(ri + 1, rounds.length, ctx.practice ? "Practice" : null);
        ctx.clearTimer();
        const groups = makeGroups(R);
        const total = groups.reduce((s, g) => s + g.items.length, 0);
        const T = { right: 0, wrong: 0, missed: 0 };
        let left = total;

        ctx.stage.innerHTML = `<div class="cb-wrap lv-${R.level}">
          <div class="cb-top"><span class="oo-level ${R.level}">${LEVEL[R.level]}</span><div class="cb-note" id="cbNote">${noteHtml(groups[0])}</div><span class="cb-score" id="cbScore">✔ 0 &nbsp;✖ 0</span></div>
          <div class="cb-caught" id="cbCaught">&nbsp;</div>
          <div class="cb-sky" id="cbSky">
            <i class="cb-cloud" style="width:18%;height:34px;top:14%;left:6%"></i><i class="cb-cloud" style="width:13%;height:26px;top:24%;left:70%"></i><i class="cb-cloud" style="width:10%;height:20px;top:8%;left:45%;opacity:.6"></i>
            <div class="cb-zone warn" id="cbWarn"><span>WARNING</span></div><div class="cb-zone danger" id="cbDanger"><span>DANGER</span></div><div class="cb-ground" id="cbGround"></div>
          </div></div>`;
        const sky = ctx.stage.querySelector("#cbSky"), noteEl = ctx.stage.querySelector("#cbNote");
        const scoreEl = ctx.stage.querySelector("#cbScore"), caughtEl = ctx.stage.querySelector("#cbCaught");
        // size the sky to the screen so nothing scrolls during play
        const top = sky.getBoundingClientRect().top + window.scrollY;
        const H = Math.round(Math.max(340, Math.min(620, window.innerHeight - (top - window.scrollY) - 14)));
        sky.style.height = H + "px";
        const W = sky.clientWidth;
        const bw = Math.round(Math.max(54, Math.min(76, W / 7))), bh = Math.round(bw * 126 / 86), body = bw * 0.9;
        const groundH = 40, groundY = H - groundH;
        const dangerTop = groundY - Math.round(H * 0.15), warnTop = dangerTop - Math.round(H * 0.17);
        Object.assign(ctx.stage.querySelector("#cbWarn").style, { top: warnTop + "px", height: dangerTop - warnTop + "px" });
        Object.assign(ctx.stage.querySelector("#cbDanger").style, { top: dangerTop + "px", height: groundY - dangerTop + "px" });
        const lanes = Math.max(3, Math.floor((W - 12) / (bw + 6))), laneW = (W - 12) / lanes;
        const updScore = () => { scoreEl.innerHTML = `✔ ${T.right} &nbsp;✖ ${T.wrong}`; hudTime.textContent = `🎈 ${left}`; };
        updScore();

        const tag = (x, y, text, cls) => {
          const e = document.createElement("div");
          e.className = "cb-tag " + cls; e.textContent = text; e.style.left = x + "px"; e.style.top = y + "px";
          sky.appendChild(e); setTimeout(() => e.remove(), 900);
        };
        const fx = (x, y, cls) => {
          const e = document.createElement("div");
          e.className = cls; e.innerHTML = drops(); e.style.left = x + "px"; e.style.top = y + "px";
          sky.appendChild(e); setTimeout(() => e.remove(), 700);
        };

        await ctx.overlay(`<div class="cb-intro"><div>${LEVEL[R.level]} · ${total} balloons</div><div class="cb-note big">${noteHtml(groups[0])}</div></div>`, ctx.practice ? 2200 : 2000);

        for (let gi = 0; gi < groups.length; gi++) {
          const G = groups[gi], prev = groups[gi - 1];
          noteEl.innerHTML = noteHtml(G);
          if (prev && (prev.order !== G.order || prev.kind !== G.kind)) { noteEl.classList.remove("flash"); void noteEl.offsetWidth; noteEl.classList.add("flash"); }
          if (prev && prev.order !== G.order) await ctx.overlay(`<div class="cb-intro"><div>Order changes!</div><div class="cb-note big">${noteHtml(G)}</div></div>`, 1500);
          else await ctx.sleep(gi ? 700 : 200);
          caughtEl.innerHTML = "&nbsp;";
          const caughtList = [];

          // place the group: own lanes, staggered heights in the top third, slightly different speeds
          const laneIdx = shuffle([...Array(lanes).keys()]).slice(0, G.items.length);
          const n = G.items.length, colors = shuffle(COLORS);
          const starts = shuffle(Array.from({ length: n }, (_, i) => -bh * 0.85 + (i * (H * 0.3 + bh * 0.6)) / Math.max(1, n - 1)));
          const speed = (groundY + bh) / R.fall;
          const B = G.items.map((v, i) => {
            const el = document.createElement("div");
            el.className = "cb-b"; el.style.width = bw + "px"; el.style.height = bh + "px";
            el.dataset.v = v; el.innerHTML = balloonSvg(v, colors[i % colors.length]);
            sky.appendChild(el);
            const x0 = 6 + laneW * laneIdx[i] + (laneW - bw) * (0.2 + Math.random() * 0.6);
            return { v, el, x0, x: x0, y: starts[i], vy: speed * (0.9 + Math.random() * 0.2), ph: Math.random() * 6, done: false, cool: 0, zone: "" };
          });
          const order = cmp(G.kind);
          const target = () => { const r = B.filter((b) => !b.done).sort((a, b) => order(a.v, b.v)); return G.order === "asc" ? r[0] : r[r.length - 1]; };
          window.__catchBalloons.live = { balloons: B, target, kind: G.kind, order: G.order, round: ri, group: gi };

          await new Promise((resolve, reject) => {
            let t = 0, last = performance.now(), raf;
            const finish = () => { cancelAnimationFrame(raf); sky.removeEventListener("pointerdown", onTap); };
            const settle = (b) => { b.done = true; left--; updScore(); if (B.every((x) => x.done)) { finish(); setTimeout(resolve, 350 * ctx.FAST); } };
            const onTap = (e) => {
              const el = e.target.closest(".cb-b"); if (!el) return;
              const b = B.find((x) => x.el === el); if (!b || b.done || b.cool > t) return;
              e.preventDefault();
              if (b === target()) {
                T.right++; caughtList.push(`<b>${b.v}</b>`); caughtEl.innerHTML = "Caught: " + caughtList.join("");
                ctx.sound.ok(); b.el.remove(); fx(b.x + bw / 2, b.y + body / 2, "cb-pop"); tag(b.x + bw / 2, b.y, "+1", "ok");
                settle(b);
              } else {
                T.wrong++; b.cool = t + 0.5; updScore(); ctx.sound.bad();
                b.el.classList.remove("wob"); void b.el.offsetWidth; b.el.classList.add("wob");
                tag(b.x + bw / 2, b.y, "−1", "bad");
                ctx.setMsg(`Not yet! ${G.order === "asc" ? (G.kind === "num" ? "Smallest" : "First in ABC") : G.kind === "num" ? "Biggest" : "Nearest Z"} first.`);
              }
            };
            sky.addEventListener("pointerdown", onTap);
            const step = (now) => {
              if (!ctx.alive()) { finish(); B.forEach((b) => b.el.remove()); return reject(new ctx.Aborted()); }
              const dt = Math.min(0.1, (now - last) / 1000) / ctx.FAST; last = now; t += dt;
              for (const b of B) {
                if (b.done) continue;
                b.y += b.vy * dt; b.x = b.x0 + Math.sin(t * 1.4 + b.ph) * 4;
                b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
                const bottom = b.y + body;
                const zone = bottom >= dangerTop ? "danger" : bottom >= warnTop ? "warn" : "";
                if (zone !== b.zone) { b.el.classList.toggle("warn", zone === "warn"); b.el.classList.toggle("danger", zone === "danger"); if (zone === "danger") ctx.sound.tick(); b.zone = zone; }
                if (bottom >= groundY + 4) {
                  T.missed++; b.el.remove(); fx(b.x + bw / 2, groundY + 6, "cb-puddle");
                  settle(b); if (B.every((x) => x.done)) return;
                }
              }
              raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
          });
          ctx.setMsg("");
        }

        const pct = Math.max(0, T.right - T.wrong) / total * 100;
        results.push({ label: `Round ${ri + 1}`, detail: `${LEVEL[R.level]} · caught ${T.right} / ${total} · wrong ${T.wrong} · missed ${T.missed}`, pct });
        raw.push({ level: R.level, balloons: total, right: T.right, wrong: T.wrong, missed: T.missed });
        hudTime.textContent = "⏱ –";
        await ctx.overlay(`<div class="cb-intro"><div>${T.right === total && !T.wrong ? "Perfect! 🌟" : "Round done!"}</div><div class="cb-sum">✔ ${T.right} caught · ✖ ${T.wrong} wrong · 💧 ${T.missed} missed</div></div>`, 2000);
      }
      const score = results.reduce((s, r) => s + r.pct, 0) / results.length;
      const sum = (k) => raw.reduce((s, r) => s + r[k], 0);
      return {
        scorePct: score, rounds: results, raw,
        summary: [["Caught", `${sum("right")} / ${sum("balloons")}`], ["Wrong catches", sum("wrong")], ["Missed", sum("missed")]]
      };
    }
  });

  // for tests
  window.__catchBalloons = { makeGroups, numbers, letters, live: null };
})();
