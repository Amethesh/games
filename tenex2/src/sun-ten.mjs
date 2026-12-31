// C · Ten-ray sun: ten abacus beads threaded on a ring. No outline.
import { arm, bead, origin as o, on, ten, confetti, bubble, sweat, wrap } from './rig.mjs';
const K = '#5a2413', O = '#b93a2b';
const hand = `<circle r="19" cy="4" fill="#fff6dc"/><circle cx="13" cy="-2" r="8.500" fill="#fff6dc"/>`;
const A = { a: 52, b: 46, w: 21, fill: O, hand };
const cols = [['#ff9f2e', '#f47b1c'], ['#ff7a4a', '#e8552f']];
const eye = x => `<g class="blink" ${o(x, 240)}><g class="pup"><ellipse cx="${x}" cy="240" rx="16" ry="21" fill="${K}"/><circle cx="${x + 5}" cy="231" r="7" fill="#fff"/><circle cx="${x - 5}" cy="249" r="3.500" fill="#fff"/></g></g>`;
const arc = x => `<path d="M${x - 18} 246Q${x} 214 ${x + 18} 246" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round"/>`;
const leg = (s, x) => `<g class="leg${s}" ${o(x, 345)}><path d="M${x} 340V448" stroke="${O}" stroke-width="22"/><path d="M${x - 27} 469C${x - 29} 447 ${x - 14} 440 ${x} 440S${x + 29} 447 ${x + 27} 469Z" fill="#e8442f"/><path d="M${x - 27} 469C${x - 28} 460 ${x - 26} 460 ${x} 460S${x + 28} 460 ${x + 27} 469Z" fill="#fff6dc"/></g>`;
const rays = Array.from({ length: 10 }, (_, i) => { const t = i * 36, r = t * Math.PI / 180; return bead(+(240 + Math.sin(r) * 135).toFixed(1), +(250 - Math.cos(r) * 135).toFixed(1), t - 90, 1.22, ...cols[i % 2], '', i); }).join('');
const count = Array.from({ length: 10 }, (_, i) => `.tx.tx-sun-ten[data-pose=special] .ring g:nth-of-type(${i + 1})>.bead{animation-name:txStC${i}}@keyframes txStC${i}{0%,${4 + i * 5}%{transform:scale(.62);opacity:.35}${7 + i * 5}%{transform:scale(1.28);opacity:1}${11 + i * 5}%,92%{transform:scale(1);opacity:1}100%{transform:scale(.62);opacity:.35}}`).join('');
const css = `
.tx.tx-sun-ten[data-pose=think]{--ru:10deg;--rf:100deg}
.tx.tx-sun-ten[data-pose=cheer] .ring{animation:txSpin 3.3s linear infinite}
.tx.tx-sun-ten[data-pose=special]{--t:.8s;--lu:35deg;--lf:-148deg;--ru:-35deg;--rf:148deg;--la:3deg;--ra:-3deg}
.tx.tx-sun-ten[data-pose=special] .ring{animation:none}${count}`;
export default {
  key: 'sun-ten', name: 'Ten-ray sun', special: 'Count to 10',
  svg: pose => wrap('sun-ten', pose, `<radialGradient id="st-f" cx=".42" cy=".3" r=".8"><stop stop-color="#fff3a6"/><stop offset=".55" stop-color="#ffd84d"/><stop offset="1" stop-color="#ffbb2b"/></radialGradient>`,
    `<ellipse class="shadow" cx="240" cy="471" rx="96" ry="11" fill="${K}" fill-opacity=".15"/>${confetti(240, 240)}
<g class="root">
 <g class="ring"><circle cx="240" cy="250" r="135" fill="none" stroke="#c9562a" stroke-width="8"/>${rays}</g>
 ${leg('L', 208)}${leg('R', 272)}
 <circle cx="240" cy="250" r="108" fill="url(#st-f)"/><path d="M170 196A92 92 0 0 1 214 162" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" opacity=".75"/>
 <g class="head" ${o(240, 270)}>
  <ellipse cx="170" cy="272" rx="18" ry="12" fill="#ff8d5c" opacity=".7"/><ellipse cx="310" cy="272" rx="18" ry="12" fill="#ff8d5c" opacity=".7"/>
  ${on('idle wave think oops', eye(200) + eye(280))}${on('cheer special', arc(200) + arc(280))}
  ${on('idle', `<path d="M212 274Q240 304 268 274" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`)}
  ${on('wave cheer special', `<path d="M204 270Q240 280 276 270Q278 318 240 318T204 270Z" fill="#8c1f2c" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M217 303Q240 286 263 303Q254 315 240 315T217 303Z" fill="#ff7d80"/>`)}
  ${on('think', `<path d="M226 288Q242 292 256 280" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M180 206Q198 192 216 204M264 198Q284 186 300 202" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`)}
  ${on('oops', `<path d="M216 296Q240 274 264 296" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M178 214Q192 200 212 200M302 214Q288 200 268 200" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`)}
  ${sweat(318, 178)}
 </g>
 ${arm('L', 142, 290, A)}${arm('R', 338, 290, A)}
</g>${on('special', ten(240, 48, 1.15, '#ff6a3d', '#fff'))}${bubble(408, 66, ['#ffc531', '#ff9f2e', '#ff6a3d'], K)}`, css),
};
