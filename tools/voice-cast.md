# Smart Maths voice cast (ElevenLabs)

Use these voices for every Tenex / Teju / Saira video so the characters always sound the same.
They are ElevenLabs Voice Library voices (child-character voices for animation). The voice IDs are
the ones to pass to text-to-speech.

| Character | Personality | ElevenLabs voice | Voice ID |
|---|---|---|---|
| Tenex | maths wizard, confident, cheerful, explains tricks | Adik M – Playful Cartoon Character | `pt0Iailp6NXMdRw1n3c5` |
| Teju | curious, bubbly, learns fast, asks lots of questions | Chutki – Cute Kids Cartoon Character | `Jr72SE8p9OcJmr8hyX0D` |
| Saira | scared of maths (not weak), gentle, best artist | Piku – Expressive Kid Character | `EeQEodFZVtBkjtgK3HBc` |
| Teacher | voice only | Same voice as the Smart Maths intro voiceover (Smart_Maths_Intro.mp3, made in the 10X School ElevenLabs account). Voice name and ID to be added | — |

Settings used for the approved test lines (16 Dec 2026): model `eleven_v4`, default voice settings,
Indian English text, numbers written out in words ("two hundred and thirty-four") so they are read naturally.

Test clips (ElevenLabs flow "10X kids voice tests") measured these median pitches:

- Tenex (Adik M): about 294 Hz
- Teju (Chutki): about 387 Hz
- Saira (Piku): about 277 Hz

For comparison, the intro's Flow voices measured about 304, 420 and 283 Hz.

Note: ElevenLabs Voice Design refuses prompts that describe a child's voice, so new character voices
have to come from the Voice Library (or a voice clone) rather than Voice Design.
