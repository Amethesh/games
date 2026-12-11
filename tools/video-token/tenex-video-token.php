<?php
/**
 * Tenex videos: gives a LOGGED-IN student a short-lived Bunny Stream token, so the videos play only
 * for registered students. Put this file on the school website (same site as the student login) and
 * set `videos.bunnyTokenUrl` in js/scoring-config.js to its address.
 *
 * The app calls:  tenex-video-token.php?library=<library id>&video=<video id>
 * and gets back:  {"token":"…","expires":1767225600}
 *
 * Bunny's rule (Stream → library → Security → "Embed view token authentication"):
 *   token = SHA256_HEX(token_security_key + video_id + expires)
 * The key is SECRET: keep it on the server only (never in the app, never in GitHub).
 */

// ---- 1. Settings (better: set these as environment variables on the server) ----
$LIBRARY_ID = getenv('BUNNY_LIBRARY_ID') ?: '';        // e.g. "123456" (Stream → your library → API)
$TOKEN_KEY  = getenv('BUNNY_TOKEN_KEY') ?: '';         // the library's token authentication key
$LIFETIME   = 2 * 60 * 60;                             // token valid for 2 hours (enough to load and re-watch)
// Websites allowed to ask (only needed when the app is on a different address than this file):
$ALLOWED_ORIGINS = ['https://the10xschool.com', 'https://www.the10xschool.com'];

// ---- 2. Is a registered student logged in? Fill in ONE of these for your website. ----
function tenex_student_logged_in(): bool {
    // WordPress (this file in the WordPress folder):
    //   require_once __DIR__ . '/wp-load.php';
    //   return is_user_logged_in();
    //
    // Your own PHP login that stores the student in the session:
    //   session_start();
    //   return !empty($_SESSION['student_id']);
    return false;   // safe default: nobody gets a token until this is filled in
}

// ---- 3. The answer (no changes needed below) ----
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && in_array($origin, $ALLOWED_ORIGINS, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Access-Control-Allow-Credentials: true');
    header('Vary: Origin');
}
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') { http_response_code(204); exit; }

function tenex_fail(int $code, string $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

if ($LIBRARY_ID === '' || $TOKEN_KEY === '') tenex_fail(500, 'not set up');
if (!tenex_student_logged_in()) tenex_fail(401, 'login');

$library = $_GET['library'] ?? '';
$video   = $_GET['video'] ?? '';
if ($library !== $LIBRARY_ID) tenex_fail(403, 'library');
if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $video)) tenex_fail(400, 'video');

$expires = time() + $LIFETIME;
$token = hash('sha256', $TOKEN_KEY . $video . $expires);
echo json_encode(['token' => $token, 'expires' => $expires]);
