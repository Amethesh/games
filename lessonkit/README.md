# Lesson video kit (10X Smart Maths)

Code for building the Smart Maths lesson videos: slides, captions, caption-band faces,
Flow clip overlays, lip-sync fitting of the clip voices, the music bed, mixing and rendering.

**No media lives here.** Clips, voices, faces, renders and student data stay out of GitHub.
Lesson videos are for registered students only.

## Setup (fresh container)

```bash
bash lessonkit/setup.sh
```

Installs the Python packages and downloads the speech models and the voice-cleaning model
into `/home/user/work/models` (override with `LESSONKIT_MODELS`).

## What is where

| File | What it does |
|---|---|
| `kit/style.py` | House style measured from the approved Lesson 29 video: fonts, colours, header, question pill, panels, caption band, recap, story card, clip overlay, end card |
| `kit/captions.py` | Spoken text → caption text (digits in sums, fractions, ×, ÷, Indian commas) and caption chunking |
| `kit/timeline.py` | Scenes, voice lines, word-timed cues, captions, frame rendering through ffmpeg |
| `kit/audio.py` | Tweak A3, clip-voice cleaning, music bed, slide swish, mixing to −16 LUFS |
| `kit/asr.py` | Word timings: ElevenLabs word list, or the recogniser aligned to the script |
| `kit/clipfit.py` | Lip-sync fit of a clip voice onto a Flow clip |
| `kit/faces.py` | Caption-band faces from a lesson's own clips |
| `lessons/l31/` | Lesson 31 (multiplying and dividing fractions): script lines, cues, slides |

## Standing rules built in

- Tweak A3 on all three kids' voices: pitch and formants down 1.5 semitones, timing unchanged.
- Clip voices play at speed 1.0 and are split only at pauses; slow the shot instead (not below 0.62×);
  every word lag ≤ 0.1 s; never cut a clip before the voice ends.
- No music under a clip speaker. Saira's clip voice gets the full cleaning chain; others adeclick only.
- 1080p, 24 fps, −16 LUFS. Slide content stays above the caption band (y < 900).
- Generating voices costs credits: one take per line, never retried, only after the user approves.

Fonts: Baloo 2 and Nunito, from Google Fonts, under the SIL Open Font License.
