/* Tenex videos: a "Watch Tenex explain" button for a 10X Smart Maths technique, and the pop-up player.
 *
 * Links come from js/data/tenex-videos.js (made from the Videos sheet by tools/make_video_sheet.py).
 * One video per technique serves both programmes: 10X Smart Maths looks for the child's own level first,
 * M³ Genius (and anywhere the level is unknown) uses the first Smart Maths level that teaches the technique.
 *
 * Works with Vimeo, YouTube and Bunny Stream links. For Bunny Stream with token authentication
 * switched on, set `videos.bunnyTokenUrl` in js/scoring-config.js to the website's token address
 * (see tools/video-token/README.md): the app asks it for a short-lived token for each video.
 *
 * Use:  TenexVideos.button(technique, { program, level })  -> HTML ("" when there is no video)
 *       TenexVideos.forTechniques([...], { program, level })   -> HTML of buttons, one per technique with a video
 * Any element with data-tenex-video="<code>" opens that video when clicked. */
(function () {
  const DATA = (window.TENX_VIDEOS && window.TENX_VIDEOS.videos) || [];
  const CFG = (window.TENX_CONFIG && window.TENX_CONFIG.videos) || {};
  const LABEL = CFG.label || "Watch Tenex explain";
  const LEVELS = ["Accelerator", "Strategist", "Master", "Grand Master"];
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const byCode = Object.fromEntries(DATA.map((v) => [v.code, v]));

  /** The video for a technique, or null. */
  function find(technique, opts = {}) {
    const t = norm(technique);
    if (!t) return null;
    const all = DATA.filter((v) => norm(v.technique) === t)
      .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
    if (!all.length) return null;
    if (opts.program === "vedic" && opts.level) {
      const own = all.find((v) => norm(v.level) === norm(opts.level));
      if (own) return own;
    }
    return all[0];
  }

  function button(technique, opts = {}) {
    const v = find(technique, opts);
    if (!v) return "";
    return `<button type="button" class="tx-vid-btn" data-tenex-video="${esc(v.code)}" title="${esc(v.title || technique)}">`
      + `<span class="tx-vid-play" aria-hidden="true">▶</span><span>${opts.short ? esc(LABEL) : `${esc(LABEL)}: <b>${esc(technique)}</b>`}</span></button>`;
  }

  function forTechniques(list, opts = {}) {
    const seen = new Set();
    return list.map((t) => {
      const v = find(t, opts);
      if (!v || seen.has(v.code)) return "";
      seen.add(v.code);
      return button(t, opts);
    }).join("");
  }

  /* ---- links -> embeddable player address ---- */
  function parse(link) {
    let u;
    try { u = new URL(link); } catch (e) { return null; }
    const host = u.hostname.replace(/^www\./, "");
    const parts = u.pathname.split("/").filter(Boolean);
    if (host === "vimeo.com" && /^\d+$/.test(parts[0] || "")) {
      // https://vimeo.com/123456789  or unlisted https://vimeo.com/123456789/abcdef1234
      const h = parts[1] && /^[0-9a-f]+$/i.test(parts[1]) ? parts[1] : u.searchParams.get("h");
      return { kind: "vimeo", src: `https://player.vimeo.com/video/${parts[0]}?${h ? `h=${h}&` : ""}autoplay=1&dnt=1` };
    }
    if (host === "player.vimeo.com" && parts[0] === "video") {
      u.searchParams.set("autoplay", "1");
      return { kind: "vimeo", src: u.toString() };
    }
    let yt = null;
    if (host === "youtu.be") yt = parts[0];
    else if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) yt = u.searchParams.get("v") || (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : null);
    if (yt) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}?rel=0&modestbranding=1&autoplay=1&playsinline=1` };
    if (/(^|\.)mediadelivery\.net$/.test(host) && ["embed", "play"].includes(parts[0]) && parts[1] && parts[2]) {
      return { kind: "bunny", library: parts[1], video: parts[2] };
    }
    return { kind: "link", src: link };
  }

  /** Bunny Stream: ask the website for a token when token authentication is on. */
  async function bunnySrc(p) {
    const base = `https://iframe.mediadelivery.net/embed/${encodeURIComponent(p.library)}/${encodeURIComponent(p.video)}`;
    const opts = "autoplay=true&preload=true&responsive=true";
    if (!CFG.bunnyTokenUrl) return `${base}?${opts}`;
    const url = new URL(CFG.bunnyTokenUrl, location.href);
    url.searchParams.set("library", p.library);
    url.searchParams.set("video", p.video);
    const res = await fetch(url.toString(), { credentials: "include", headers: { Accept: "application/json" } });
    if (res.status === 401 || res.status === 403) throw new Error("login");
    if (!res.ok) throw new Error("token");
    const j = await res.json();
    if (!j.token || !j.expires) throw new Error("token");
    return `${base}?token=${encodeURIComponent(j.token)}&expires=${encodeURIComponent(j.expires)}&${opts}`;
  }

  /* ---- the pop-up player ---- */
  let box = null, lastFocus = null;
  function close() {
    if (!box) return;
    box.remove(); box = null;
    document.removeEventListener("keydown", onKey);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) { if (e.key === "Escape") close(); }

  async function open(code) {
    const v = byCode[code];
    if (!v) return;
    close();
    lastFocus = document.activeElement;
    box = document.createElement("div");
    box.className = "tx-vid";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", v.title || v.technique);
    box.innerHTML = `<div class="tx-vid-card">
        <div class="tx-vid-h"><div><b>${esc(v.title || v.technique)}</b><small>${esc(v.level)} · ${esc(v.code)}</small></div>
          <button type="button" class="tx-vid-x" aria-label="Close">✕</button></div>
        <div class="tx-vid-frame"><div class="tx-vid-msg">Loading the video…</div></div>
      </div>`;
    document.body.appendChild(box);
    box.addEventListener("click", (e) => { if (e.target === box || e.target.closest(".tx-vid-x")) close(); });
    document.addEventListener("keydown", onKey);
    box.querySelector(".tx-vid-x").focus();
    const frame = box.querySelector(".tx-vid-frame");
    const me = box;
    const p = parse(v.link);
    try {
      if (!p) throw new Error("link");
      if (p.kind === "link") {
        frame.innerHTML = `<div class="tx-vid-msg"><a href="${esc(p.src)}" target="_blank" rel="noopener">Open the video ↗</a></div>`;
        return;
      }
      const src = p.kind === "bunny" ? await bunnySrc(p) : p.src;
      if (box !== me) return;   // closed while waiting
      frame.innerHTML = `<iframe src="${esc(src)}" title="${esc(v.title || v.technique)}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    } catch (err) {
      if (box !== me) return;
      frame.innerHTML = `<div class="tx-vid-msg">${err.message === "login"
        ? "Please log in to the school website to watch the Tenex videos."
        : "Sorry, the video could not be loaded. Please check your internet and try again."}</div>`;
    }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-tenex-video]");
    if (!b) return;
    e.preventDefault();
    open(b.getAttribute("data-tenex-video"));
  });

  /* Results of a FastMaths quiz: videos for the techniques the child got wrong. */
  document.addEventListener("tenx:result-shown", (e) => {
    const { record, el } = e.detail || {};
    if (!record || !el || !Array.isArray(record.raw)) return;
    const st = record.settings || {};
    const wrong = [...new Set(record.raw.filter((q) => q && q.technique && !q.correct).map((q) => q.technique))];
    const html = forTechniques(wrong, { program: st.program, level: st.level });
    if (!html) return;
    const at = el.querySelector(".result > section:last-child .actions");
    if (!at) return;
    const div = document.createElement("div");
    div.className = "tx-vid-list";
    div.innerHTML = `<p class="tx-vid-t">📺 Stuck on a sum? Tenex explains the trick:</p>${html}`;
    at.parentNode.insertBefore(div, at);
  });

  /* Styles live here so every page that loads this file gets them. */
  const css = `
  .tx-vid-btn{display:inline-flex;align-items:center;gap:8px;margin:4px 6px 4px 0;padding:7px 12px 7px 8px;border:1.5px solid #0b7f4c33;border-radius:999px;background:#eaf7f0;color:#075f38;font:inherit;font-size:.92rem;cursor:pointer;text-align:left;line-height:1.25}
  .tx-vid-btn:hover,.tx-vid-btn:focus-visible{background:#d3f2e1;border-color:#0b7f4c88}
  .tx-vid-play{display:inline-grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;background:#0b7f4c;color:#fff;font-size:.7rem;padding-left:2px}
  .tx-vid-list{margin:14px 0 0}.tx-vid-t{margin:0 0 6px;font-weight:600;color:#075f38}
  .tx-vid{position:fixed;inset:0;z-index:2147483000;background:rgba(12,43,34,.72);display:grid;place-items:center;padding:16px}
  .tx-vid-card{width:min(960px,100%);background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)}
  .tx-vid-h{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px 10px 16px}
  .tx-vid-h b{display:block;color:#0b7f4c}.tx-vid-h small{color:#4a6a5e;font-size:.82rem}
  .tx-vid-x{flex:none;width:38px;height:38px;border:0;border-radius:50%;background:#eaf7f0;font-size:1.05rem;cursor:pointer}
  .tx-vid-frame{position:relative;aspect-ratio:16/9;background:#0c2b22}
  .tx-vid-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
  .tx-vid-msg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#fff}
  .tx-vid-msg a{color:#ffd23c}`;
  const st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  window.TenexVideos = { find, button, forTechniques, open, close, parse, count: DATA.length };
})();
