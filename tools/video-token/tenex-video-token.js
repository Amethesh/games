/**
 * Tenex videos: the same token service as tenex-video-token.php, for a Node.js website (Express).
 *
 *   const { tenexVideoToken } = require("./tenex-video-token");
 *   app.get("/tenex-video-token", tenexVideoToken({
 *     libraryId: process.env.BUNNY_LIBRARY_ID,
 *     tokenKey: process.env.BUNNY_TOKEN_KEY,                 // SECRET: server only
 *     isLoggedIn: (req) => !!(req.session && req.session.studentId),   // your login check
 *     allowedOrigins: ["https://the10xschool.com"]           // only if the app is on another address
 *   }));
 *
 * Bunny's rule: token = SHA256_HEX(token_security_key + video_id + expires)
 */
const crypto = require("crypto");

const VIDEO_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeToken(tokenKey, videoId, expires) {
  return crypto.createHash("sha256").update(String(tokenKey) + String(videoId) + String(expires)).digest("hex");
}

function tenexVideoToken({ libraryId, tokenKey, isLoggedIn, allowedOrigins = [], lifetimeSec = 2 * 60 * 60 }) {
  return async function (req, res) {
    const origin = req.headers.origin || "";
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    const fail = (code, error) => { res.statusCode = code; res.end(JSON.stringify({ error })); };
    if (req.method === "OPTIONS") { res.statusCode = 204; return res.end(); }
    if (!libraryId || !tokenKey) return fail(500, "not set up");
    if (!(await isLoggedIn(req))) return fail(401, "login");
    const q = new URL(req.url, "http://x").searchParams;
    if (q.get("library") !== String(libraryId)) return fail(403, "library");
    const video = q.get("video") || "";
    if (!VIDEO_ID.test(video)) return fail(400, "video");
    const expires = Math.floor(Date.now() / 1000) + lifetimeSec;
    res.end(JSON.stringify({ token: makeToken(tokenKey, video, expires), expires }));
  };
}

module.exports = { tenexVideoToken, makeToken };
