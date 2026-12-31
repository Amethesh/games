// D · Hero sun: bold outline, flame mane, mask and cape.
import { arm, origin as o, on, confetti, bubble, sweat, wrap } from './rig.mjs';
/** Hero sun moves, shared with the soft redraw. */
export const css = `
.tx.tx-sun-hero[data-pose=idle]{--lu:52deg;--lf:-122deg;--la:3deg;--ru:-52deg;--rf:122deg;--ra:-3deg}
.tx.tx-sun-hero[data-pose=wave]{--lu:52deg;--lf:-122deg;--la:2deg}
.tx.tx-sun-hero[data-pose=think]{--ru:5deg;--rf:120deg;--lu:52deg;--lf:-122deg}
.tx.tx-sun-hero[data-pose=special]{--t:.6s;--ru:-134deg;--rf:-3deg;--ra:-3deg;--lu:40deg;--lf:-96deg;--la:3deg}
.tx.tx-sun-hero[data-pose=special] .root{transform-origin:240px 270px;animation:txShFly 1.8s ease-in-out infinite}
@keyframes txShFly{0%,100%{transform:translate(4px,-14px) rotate(48deg) scale(.88)}50%{transform:translate(14px,-34px) rotate(43deg) scale(.88)}}
.tx.tx-sun-hero[data-pose=special] .shadow{animation:txShS 1.8s ease-in-out infinite}
@keyframes txShS{0%,100%{transform:scale(.8);opacity:.9}50%{transform:scale(.62);opacity:.55}}
.tx.tx-sun-hero[data-pose=special] .cape{animation:txShC .45s ease-in-out infinite}
@keyframes txShC{0%,100%{transform:scale(.9,1.12) skewX(-5deg)}50%{transform:scale(.96,1.2) skewX(6deg)}}
.tx.tx-sun-hero[data-pose=special] .legL{transform:rotate(9deg)}.tx.tx-sun-hero[data-pose=special] .legR{transform:rotate(-7deg)}
.tx.tx-sun-hero .dash{stroke-dasharray:80 100;animation:txShD .7s linear infinite;animation-delay:calc(var(--i)*-.19s)}
@keyframes txShD{from{stroke-dashoffset:180}to{stroke-dashoffset:0}}`;
const original = { L: '#2a1650', Y: '#ffd23c', YS: '#fbab25', YH: '#fff6bd', V: '#6a45e6', V2: '#4c2cc0', T: '#1fc3c0', F1: ['#f2433f', '#ff8a2c'], F2: ['#ff6b2c', '#ffa52e'] };
/** L outline, Y/YS/YH face + shade + shine, V/V2 cape and mask + folds, T gloves and boots, F1/F2 flames. */
export const make = ({ L, Y, YS, YH, V, V2, T, F1, F2 }) => {
const st = `stroke="${L}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"`;
const hand = `<circle r="19" cy="5" fill="${T}" ${st}/><path d="M12 -3q13 -4 12 7" fill="${T}" ${st} stroke-width="6"/><rect x="-19" y="-17" width="38" height="13" rx="6.500" fill="#fff" ${st} stroke-width="6"/>`;
const A = { a: 48, b: 44, w: 21, fill: Y, line: L, hand };
const flames = Array.from({ length: 10 }, (_, i) => {
  const s = i === 0 ? 1.5 : [1, 1.12][i % 2], c = i % 2 ? F2 : F1;
  return `<g transform="translate(240 262) rotate(${i * 36}) translate(0 -88) scale(${s})"><g class="flame" style="--i:${i}"><path d="M-33 12C-40 -18 -14 -30 -10 -62C16 -54 40 -26 33 12Z" fill="${c[0]}" stroke="${L}" stroke-width="${7 / s}" stroke-linejoin="round"/><path d="M-13 12C-14 -10 0 -18 2 -36C18 -24 24 -6 20 12Z" fill="${c[1]}"/></g></g>`;
});
const eye = x => `<g class="blink" ${o(x, 246)}><ellipse cx="${x}" cy="246" rx="23" ry="26" fill="#fff"/><g class="pup"><ellipse cx="${x + (x < 240 ? 4 : -4)}" cy="249" rx="13" ry="16" fill="${L}"/><circle cx="${x + (x < 240 ? 9 : 1)}" cy="242" r="5.500" fill="#fff"/></g></g>`;
const arc = x => `<path d="M${x - 17} 253Q${x} 224 ${x + 17} 253" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`;
const brow = (a, b) => `<path d="${a}${b}" fill="none" ${st} stroke-width="10"/>`;
const leg = (s, x) => `<g class="leg${s}" ${o(x, 350)}><path d="M${x} 345V440" stroke="${L}" stroke-width="35"/><path d="M${x} 345V440" stroke="${Y}" stroke-width="21"/><path d="M${x - 24} 468C${x - 27} 446 ${x - 20} 428 ${x} 428S${x + 27} 446 ${x + 24} 468Z" fill="${T}" ${st}/><path d="M${x - 19} 430H${x + 19}" stroke="${L}" stroke-width="19" stroke-linecap="round"/><path d="M${x - 19} 430H${x + 19}" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>`;
return {
  key: 'sun-hero', name: 'Hero sun', special: 'Fly',
  svg: pose => wrap('sun-hero', pose, `<clipPath id="sh-c"><circle cx="240" cy="262" r="100"/></clipPath>`,
    `<ellipse class="shadow" cx="240" cy="471" rx="112" ry="12" fill="${L}" fill-opacity=".17"/>${confetti(240, 240)}
${on('special', [[60, 300], [40, 390], [100, 430], [190, 440]].map(([x, y], i) => `<path class="dash" style="--i:${i}" d="M${x + 60} ${y - 60}L${x - 60} ${y + 60}" stroke="${i % 2 ? '#ffb52e' : T}" stroke-width="8" stroke-linecap="round" fill="none"/>`).join(''))}
<g class="root">
 <g class="cape" ${o(240, 300)}><path d="M170 300C138 350 112 400 96 440Q118 456 140 440Q166 462 192 444Q216 464 240 446Q264 464 288 444Q314 462 340 440Q362 456 384 440C368 400 342 350 310 300Z" fill="${V}" ${st}/><path d="M160 344C148 380 142 410 140 438M206 360C198 390 192 420 192 442M274 360C282 390 288 420 288 442M320 344C332 380 338 410 340 438" fill="none" stroke="${V2}" stroke-width="8" stroke-linecap="round"/></g>
 ${flames.slice(1).join('')}${flames[0]}
 ${leg('L', 206)}${leg('R', 274)}
 <circle cx="240" cy="262" r="100" fill="${Y}" ${st}/>
 <g clip-path="url(#sh-c)"><path d="M120 262A120 120 0 0 0 360 262A128 104 0 0 1 120 262Z" fill="${YS}"/><path d="M168 212A86 86 0 0 1 206 180" fill="none" stroke="${YH}" stroke-width="10" stroke-linecap="round"/></g>
 <g class="head" ${o(240, 270)}>
  <g clip-path="url(#sh-c)"><path d="M130 222C180 204 216 214 240 226C264 214 300 204 350 222V262C320 292 262 286 240 262C218 286 160 292 130 262Z" fill="${V}" ${st}/></g>
  ${on('idle wave think oops special', eye(200) + eye(280))}${on('cheer', arc(200) + arc(280))}
  ${on('idle special', brow('M172 210L216 220', 'M308 210L264 220'))}${on('wave cheer', brow('M174 206Q196 190 216 204', 'M306 206Q284 190 264 204'))}
  ${on('think', brow('M172 212L216 218', 'M308 190Q286 178 264 196'))}${on('oops', brow('M170 214Q186 196 214 194', 'M310 214Q294 196 266 194'))}
  <ellipse cx="166" cy="296" rx="13" ry="9" fill="#ff7b4a" opacity=".75"/><ellipse cx="314" cy="296" rx="13" ry="9" fill="#ff7b4a" opacity=".75"/>
  ${on('idle', `<path d="M210 302Q246 326 276 294" fill="none" ${st}/><path d="M250 311l12 -5 1 12q-5 5 -9 1Z" fill="#fff" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>`)}
  ${on('wave cheer special', `<path d="M202 294Q240 304 278 294Q278 342 240 342T202 294Z" fill="#9c1f3f" ${st}/><path d="M212 300Q240 306 268 300L266 309Q240 315 214 309Z" fill="#fff"/><path d="M220 330Q240 314 260 330Q250 338 240 338T220 330Z" fill="#ff7d88"/>`)}
  ${on('think', `<path d="M222 310Q242 314 258 302" fill="none" ${st}/>`)}${on('oops', `<path d="M214 318Q226 302 240 312T266 314" fill="none" ${st}/>`)}
  ${sweat(322, 176)}
 </g>
 ${arm('L', 158, 318, A)}${arm('R', 322, 318, A)}
</g>${bubble(410, 74, [Y, F2[0], V], L)}`, css),
};
};
export default make(original);
