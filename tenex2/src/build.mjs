// node src/build.mjs → svg/*.svg (self-contained, animated) and index.html
import { mkdirSync, writeFileSync } from 'node:fs';
import { POSES } from './rig.mjs';
import a from './croc-bead.mjs'; import b from './croc-hoodie.mjs'; import c from './sun-ten.mjs'; import d from './sun-hero.mjs';
import { make } from './sun-hero.mjs'; import { colours } from './colours.mjs';
import { soft, thin } from './sun-hero-soft.mjs';
import { page, colourPage } from './page.mjs';
const root = new URL('..', import.meta.url), all = [a, b, c, d];
mkdirSync(new URL('svg/', root), { recursive: true });
for (const m of all) for (const p of POSES) writeFileSync(new URL(`svg/${m.key}-${p}.svg`, root), m.svg(p));
writeFileSync(new URL('index.html', root), page(all, POSES));
mkdirSync(new URL('svg/colours/', root), { recursive: true });
for (const c of colours) { c.svg = make(c.p).svg; for (const p of POSES) writeFileSync(new URL(`svg/colours/sun-hero-${c.key}-${p}.svg`, root), c.svg(p)); }
writeFileSync(new URL('colours.html', root), colourPage(colours, POSES));
mkdirSync(new URL('svg/refined/', root), { recursive: true });
for (const m of [soft, thin]) for (const p of POSES) writeFileSync(new URL(`svg/refined/${m.key}-${p}.svg`, root), m.svg(p));
const now = colours.find(c => c.key === 'emerald');
writeFileSync(new URL('refined.html', root), colourPage([
  { ...soft, bg: '#dff5e6', files: `svg/refined/${soft.key}` },
  { ...thin, bg: '#dff5e6', files: `svg/refined/${thin.key}` },
  { ...now, p: null, name: 'Before', note: 'The emerald version you picked, for comparison.', files: 'svg/colours/sun-hero-emerald' },
], POSES, 'Emerald hero sun, refined'));
console.log(`${all.length * POSES.length} SVGs + index.html`);
