# Rebuilding the 10X Smart Maths posters and reels

Needs Node with Playwright (Chromium) and ffmpeg. From this folder:

    mkdir -p out page
    node shot.js                 # posters -> out/*.png
    node render.js 0 frames      # reel 1 -> out/ (1 and 2 for the other reels)
    python3 page.py              # captions -> out/captions.md, posting page -> page/index.html

Text and timing live in `posters.html` and `reel.html`; captions in `posts.json`.
Voices: `tools/voice-cast.md` (Tenex, Teju), ElevenLabs flow "10X Smart Maths reels voiceover".
