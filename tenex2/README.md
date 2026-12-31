# Tenex mascot ideas

Open `index.html` to compare the four designs.

- `svg/<mascot>-<pose>.svg`: self-contained animated files. Use with `<img src="...">`; no JavaScript needed.
- Mascots: `croc-bead`, `croc-hoodie`, `sun-ten`, `sun-hero`
- Poses: `idle`, `wave`, `think`, `cheer`, `oops`, `special`
- To switch poses smoothly, put the SVG inline in the page and set `data-pose` on it.
- Edit the drawings in `src/`, then run `node src/build.mjs`.

Hero sun colours: open `colours.html`. Palettes are in `src/colours.mjs`; files are `svg/colours/sun-hero-<colour>-<pose>.svg`.

Refined emerald hero sun: open `refined.html`. Files are `svg/refined/sun-hero-soft-<pose>.svg` (no outlines) and `sun-hero-soft-edge-<pose>.svg` (thin edges); the drawing is `src/sun-hero-soft.mjs`.
