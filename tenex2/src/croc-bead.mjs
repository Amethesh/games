// A · Bead-back croc: bold outline, 3/4 view, ten abacus beads for back scales.
import { arm, bead, origin as o, on, ten, confetti, bubble, sweat, wrap } from './rig.mjs';
const L = '#12343b', G = '#37b86c', D = '#1e9159', C = '#ffe7a3', C2 = '#f7cf7a';
const st = `stroke="${L}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const cols = [['#ff8a3a', '#e8622a'], ['#ffd048', '#f0ab22'], ['#ff6474', '#dd3f58']];
const bd = (i, x, y, r, s = .8) => bead(x, y, r, s, ...cols[i % 3], L, i, 6.5);
const hand = `<circle r="17" cy="4" fill="${G}" ${st}/><path d="M-9 17v-6M1 20v-6" ${st} stroke-width="5" fill="none"/><rect x="-12" y="-18" width="24" height="16" fill="${G}"/>`;
const A = { a: 44, b: 42, w: 25, fill: G, line: L, hand };
const foot = x => `<path d="M${x - 24} 468C${x - 30} 446 ${x - 16} 436 ${x} 436C${x + 24} 436 ${x + 42} 446 ${x + 40} 468Z" fill="${G}" ${st}/><path d="M${x + 13} 466v-8M${x + 26} 466v-7" ${st} stroke-width="5" fill="none"/>`;
const eye = (x, y, r) => `<g class="blink" ${o(x, y)}><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><g class="pup"><circle cx="${x + 5}" cy="${y + 3}" r="${r * .52}" fill="${L}"/><circle cx="${x + 10}" cy="${y - 4}" r="${r * .19}" fill="#fff"/><circle cx="${x - 1}" cy="${y + 10}" r="${r * .1}" fill="#fff"/></g></g>`;
const arcEye = (x, y, r) => `<path d="M${x - r * .55} ${y + 6}Q${x} ${y - r * .75} ${x + r * .55} ${y + 6}" fill="none" ${st} stroke-width="8"/>`;
const lens = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${L}" stroke-width="15"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#ff7a2f" stroke-width="6"/>`;
const abacus = on('special', `<g class="hold">
  <rect x="142" y="336" width="172" height="92" rx="14" fill="#fff6dc" ${st}/><path d="M142 366H314" ${st}/>
  ${[0, 1, 2, 3, 4].map(c => { const x = 168 + c * 30, k = cols[c % 3]; return `<path d="M${x} 340V424" stroke="#a9773f" stroke-width="4"/><g class="hv" style="--i:${c}">${bead(x, 349, 0, .43, ...k, L, 0, 4)}</g><g class="ea" style="--i:${c}">${bead(x, 398, 0, .43, ...k, L, 0, 4)}</g>${bead(x, 415, 0, .43, ...k, L, 0, 4)}`; }).join('')}
  <rect x="142" y="336" width="172" height="92" rx="14" fill="none" stroke="${L}" stroke-width="14"/><rect x="142" y="336" width="172" height="92" rx="14" fill="none" stroke="#c98a45" stroke-width="5"/></g>`);
const css = `
.tx.tx-croc-bead[data-pose=think]{--ru:-62deg;--rf:226deg}
.tx.tx-croc-bead[data-pose=wave]{--ru:-16deg;--rf:8deg;--ra:-4deg;--rfa:0deg;--lu:98deg;--la:5deg;--lf:62deg;--lfa:-56deg}
.tx.tx-croc-bead[data-pose=cheer]{--lu:112deg;--lf:22deg;--ru:-56deg;--rf:-24deg;--ra:-9deg}
.tx.tx-croc-bead[data-pose=special]{--lu:40deg;--lf:-46deg;--la:2deg;--ru:-40deg;--rf:30deg;--ra:-2deg;--t:1s;--px:-1px;--py:9px;--hd:4deg;--jaw:6deg}
.tx.tx-croc-bead .hold{animation:txCbHold 1s ease-in-out infinite}
@keyframes txCbHold{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.tx.tx-croc-bead .hv{animation:txCbHv 2s infinite;animation-delay:calc(var(--i)*.2s)}.tx.tx-croc-bead .ea{animation:txCbEa 2s infinite;animation-delay:calc(var(--i)*.2s + .3s)}
@keyframes txCbHv{0%,35%,100%{transform:translateY(0)}45%,85%{transform:translateY(5px)}}
@keyframes txCbEa{0%,30%,100%{transform:translateY(0)}40%,80%{transform:translateY(-15px)}}
.tx.tx-croc-bead .hold .bead{animation:none!important}
.tx.tx-croc-bead[data-pose=special] .bead{animation:txBead 2s infinite;animation-delay:calc(var(--i)*.16s)}`;
export default {
  key: 'croc-bead', name: 'Bead-back croc', special: 'Abacus',
  svg: pose => wrap('croc-bead', pose, `<clipPath id="cb-b"><path d="M168 270C140 330 126 398 148 438C168 462 276 462 294 438C312 398 300 330 272 270Z"/></clipPath><clipPath id="cb-h"><path d="M122 232C102 190 108 142 150 118C190 96 245 100 275 140C288 158 310 166 334 158C352 138 392 136 408 160C424 184 420 216 396 226C330 242 230 242 172 248C150 250 130 248 122 232Z"/></clipPath>`,
    `<ellipse class="shadow" cx="226" cy="471" rx="128" ry="13" fill="#12343b" fill-opacity=".16"/>${confetti(235, 250)}
<g class="root">
 <g class="tail" ${o(170, 425)}>${bd(9, 45, 356, -8, .58)}${bd(8, 45, 398, -24, .7)}${bd(7, 74, 438, -52, .78)}
  <path d="M176 452C112 470 52 446 46 384C43 350 56 326 72 330C88 334 80 356 88 378C98 404 128 404 164 372Z" fill="${G}" ${st}/><path d="M168 440C122 450 78 436 64 396" fill="none" stroke="${D}" stroke-width="9" stroke-linecap="round"/></g>
 ${bd(4, 151, 300, 12, .8)}${bd(5, 137, 343, 6, .82)}${bd(6, 132, 388, -2, .82)}
 <g class="legL" ${o(182, 430)}>${foot(180)}</g><g class="legR" ${o(262, 430)}>${foot(256)}</g>
 <path d="M168 270C140 330 126 398 148 438C168 462 276 462 294 438C312 398 300 330 272 270Z" fill="${G}" ${st}/>
 <g clip-path="url(#cb-b)"><path d="M150 270C126 340 116 400 148 446L170 446C146 400 150 330 178 270Z" fill="${D}"/><ellipse cx="256" cy="380" rx="62" ry="84" fill="${C}"/><path d="M196 352H320M192 382H320M196 412H320" stroke="${C2}" stroke-width="6"/></g>
 <path d="M168 270C140 330 126 398 148 438C168 462 276 462 294 438C312 398 300 330 272 270Z" fill="none" ${st}/>
 ${abacus}
 ${arm('L', 170, 322, A)}
 <g class="head" ${o(210, 280)}>
  ${bd(0, 158, 103, 62, .74)}${bd(1, 124, 130, 40, .8)}${bd(2, 107, 170, 14, .84)}${bd(3, 111, 214, -12, .84)}
  <g class="jaw" ${o(160, 236)}><path d="M150 200L396 200C412 236 398 262 362 270C300 284 222 296 172 280C142 270 138 236 150 200Z" fill="${C}" ${st}/><path d="M172 206L390 206C392 226 384 236 366 238C300 246 230 252 190 248Z" fill="#8f2438"/><path d="M236 247C246 220 330 212 356 239C318 245 276 249 236 247Z" fill="#ff7d86"/></g>
  <path d="M352 228l9 19 11-22ZM308 233l9 19 11-21ZM264 236l9 18 10-20Z" fill="#fff" stroke="${L}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M122 232C102 190 108 142 150 118C190 96 245 100 275 140C288 158 310 166 334 158C352 138 392 136 408 160C424 184 420 216 396 226C330 242 230 242 172 248C150 250 130 248 122 232Z" fill="${G}" ${st}/>
  <g clip-path="url(#cb-h)"><path d="M100 100L160 100C118 140 118 200 160 260L100 260Z" fill="${D}"/><path d="M330 172C350 152 380 150 396 166" fill="none" stroke="#7bdc97" stroke-width="8" stroke-linecap="round"/><ellipse cx="206" cy="216" rx="21" ry="12" fill="#ff9a8a" opacity=".75"/></g>
  <path d="M172 248C160 250 152 242 152 230" fill="none" ${st}/>
  <ellipse cx="370" cy="172" rx="6" ry="8" fill="${L}" transform="rotate(18 370 172)"/><ellipse cx="397" cy="178" rx="5" ry="7.500" fill="${L}" transform="rotate(18 397 178)"/>
  <path d="M300 192h.1M318 204h.1M296 212h.1" stroke="${D}" stroke-width="9" stroke-linecap="round"/>
  <path d="M154 126L122 150" ${st} stroke-width="9"/>
  <circle cx="266" cy="124" r="37" fill="#fff"/><circle cx="190" cy="120" r="42" fill="#fff"/>
  ${on('idle think oops special wave', eye(266, 124, 35) + eye(190, 120, 40))}${on('cheer', arcEye(266, 124, 36) + arcEye(190, 120, 40))}
  ${lens(266, 124, 37)}${lens(190, 120, 42)}
  ${on('think', `<path d="M164 58Q186 42 210 54M250 72Q268 62 288 74" fill="none" ${st} stroke-width="9"/>`)}
  ${on('oops', `<path d="M160 70Q184 50 206 54M252 66Q272 62 294 80" fill="none" ${st} stroke-width="9"/>`)}
  ${sweat(98, 100)}
 </g>
 ${arm('R', 270, 322, A)}
</g>${bubble(400, 78, ['#ff8a3a', '#ffc531', '#ff6474'], L)}`, css),
};
