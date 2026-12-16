# Tenex videos: locking them to registered students

The app shows a **▶ Watch Tenex explain** button for each 10X Smart Maths technique that has a link in the
**Videos** sheet of `data/vedic-maths-questions.xlsx` (run `python3 tools/make_video_sheet.py` after
pasting links). It plays Vimeo, YouTube and Bunny Stream links in a pop-up player.

There are three levels of protection. Pick one.

| | What stops a stranger | Website work |
|---|---|---|
| **A. Vimeo Core**, domain-level privacy | The video plays only on your website's address; a copied link shows "private" | None: in Vimeo, set *Hide from Vimeo* and add your website under *Where can this be embedded* |
| **B. Bunny Stream**, allowed domains | Same as A | None: in Bunny (Stream → library → Security) add your website to *Allowed domains* and switch on *Block direct URL file access* |
| **C. Bunny Stream**, token authentication | The video plays only for a **logged-in student**, with a link that expires after 2 hours | One small file on the website (this folder) |

A and B depend on the website login hiding the page that holds the app. C also checks the login for
every video, so even someone who sees the page source can't play the videos.

## Setting up C (Bunny Stream with tokens)

1. **Bunny:** Stream → your library → **Security** → switch on **Embed view token authentication**.
   Copy the **library ID** (a number) and the **token authentication key** (keep this secret).
2. **Website:** put `tenex-video-token.php` on the same website as the student login
   (Node.js websites: use `tenex-video-token.js` instead; usage is at the top of that file).
   - Set `BUNNY_LIBRARY_ID` and `BUNNY_TOKEN_KEY` as environment variables on the server
     (or type them into the file, but then never put that copy in GitHub).
   - Fill in `tenex_student_logged_in()` with your login check: the WordPress and plain-PHP versions
     are in the file. Until then it says "not logged in" to everyone, which is the safe default.
   - If the brain games are on a different address than this file, list that address in `$ALLOWED_ORIGINS`.
3. **App:** in `js/scoring-config.js` set
   `videos: { bunnyTokenUrl: "https://<your website>/tenex-video-token.php" }`.
4. **Links in the Videos sheet:** paste the video's Bunny embed link, e.g.
   `https://iframe.mediadelivery.net/embed/123456/0c1a8f2e-3b4d-4c5e-9f60-7182a3b4c5d6`
   (Bunny → the video → *Embed*; the `play/` link works too).

How it works: the app asks `tenex-video-token.php?library=…&video=…` (with the student's login cookie).
The file checks the login, then answers `{"token": …, "expires": …}` where
`token = SHA256_HEX(token key + video ID + expires)`, Bunny's own rule. The key itself never leaves
the server. A student who is not logged in sees "Please log in to the school website to watch the
Tenex videos."

Tested: logged out → 401; logged in → a token that matches Bunny's rule; another library → 403;
a bad video ID → 400; only the listed websites may ask (CORS).
