// node src/site.mjs → the six newer poses as files: svg/refined/ and the site's own copies in ../assets/tenex/
import { writeFileSync } from 'node:fs';
import { MORE } from './rig.mjs';
import { soft } from './sun-hero-soft.mjs';
for (const p of MORE) for (const f of [`../svg/refined/${soft.key}-${p}.svg`, `../../assets/tenex/${p}.svg`]) writeFileSync(new URL(f, import.meta.url), soft.svg(p));
console.log(MORE.join(', '));
