// Shared rig: limbs, props and the animation CSS every mascot uses.
export const W = 480, H = 520, GROUND = 470;
export const POSES = ['idle', 'wave', 'think', 'cheer', 'oops', 'special'];
/** Poses only the soft hero sun has (src/more.mjs). */
export const MORE = ['point', 'clap', 'thumbs', 'flex', 'trophy', 'sleep'];
const o = (x, y) => `style="transform-origin:${x}px ${y}px"`;
export const origin = o;
/** Artwork shown only in the listed poses. */
export const on = (poses, art) => `<g class="v ${poses.split(' ').map(p => 'on-' + p).join(' ')}">${art}</g>`;

/** Two-part arm hanging straight down from (x,y); the elbow joint stays seamless at any angle. */
export function arm(side, x, y, { a = 44, b = 40, w = 28, fill, fore = fill, line, lw = 7, hand, extra = '' }) {
  const e = y + a, h = e + b;
  const seg = (y1, y2, c, sw) => `<path d="M${x} ${y1}V${y2}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
  return `<g class="arm${side}" ${o(x, y)}>
    ${line ? seg(y, e, line, w + lw * 2) : ''}
    <g class="fore${side}" ${o(x, e)}>${line ? seg(e, h, line, w + lw * 2) : ''}${seg(e, h, fore, w)}<g transform="translate(${x} ${h})${side === 'R' ? ' scale(-1 1)' : ''}">${hand}</g></g>
    ${seg(y, e, fill, w)}${extra}</g>`;
}
/** Soroban bead seen from the side: the shape that ties every version of Tenex to the abacus. */
export function bead(x, y, rot, s, light, dark, line, i, lw = 6) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g class="bead" style="--i:${i}">
    <path d="M-9 -20H9Q13 -20 15.500 -16.500L25 -3Q27 0 25 3L15.500 16.500Q13 20 9 20H-9Q-13 20 -15.500 16.500L-25 3Q-27 0 -25 -3L-15.500 -16.500Q-13 -20 -9 -20Z" fill="${light}" ${line ? `stroke="${line}" stroke-width="${lw / s}" stroke-linejoin="round"` : ''}/>
    <path d="M-25.500 1H25.500L15.500 16.500Q13 20 9 20H-9Q-13 20 -15.500 16.500Z" fill="${dark}"/></g></g>`;
}
export const ten = (x, y, s, c, line) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="ten">${[[line, 22], [c, 11]].map(([k, w]) => `<path d="M-30 -14L-18 -24V24M16 -24C2 -24 0 -12 0 0S2 24 16 24S32 12 32 0S30 -24 16 -24Z" fill="none" stroke="${k}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g></g>`;
export function confetti(cx, cy) {
  const c = ['#ff7a2f', '#ffc531', '#ef4b6a', '#4aa8ff', '#6c5ce7', '#2fc27a'];
  return on('cheer', Array.from({ length: 14 }, (_, i) => {
    const t = -Math.PI * (i + .5) / 14, r = 196 + (i % 3) * 18;
    return `<g transform="translate(${cx} ${cy})"><g class="bit" style="--dx:${Math.round(Math.cos(t) * r)}px;--dy:${Math.round(Math.sin(t) * r * .95)}px;--i:${i % 4}"><g transform="rotate(${i * 47}) scale(1.75)">${i % 2 ? `<rect x="-8" y="-5" width="16" height="10" rx="3" fill="${c[i % 6]}"/>` : `<circle r="7" fill="${c[i % 6]}"/>`}</g></g></g>`;
  }).join(''));
}
export const bubble = (x, y, c, line, flip = 1) => on('think', `<g class="bubble" ${o(x, y)}><circle cx="${x - 46 * flip}" cy="${y + 54}" r="6" fill="#fff" stroke="${line}" stroke-width="5"/><circle cx="${x - 32 * flip}" cy="${y + 37}" r="10" fill="#fff" stroke="${line}" stroke-width="5"/><rect x="${x - 52}" y="${y - 32}" width="104" height="58" rx="29" fill="#fff" stroke="${line}" stroke-width="5"/>${[-25, 0, 25].map((d, i) => `<circle class="dot" style="--i:${i}" cx="${x + d}" cy="${y - 3}" r="8" fill="${c[i]}"/>`).join('')}</g>`);
export const sweat = (x, y) => on('oops', `<path class="sweat" d="M${x} ${y}c12 18 16 24 16 32a16 16 0 0 1-32 0c0-8 4-14 16-32Z" fill="#6ec6ff" stroke="#2b7fc4" stroke-width="4"/>`);

export const CSS = `
.tx{overflow:visible;--t:2.8s;--lu:16deg;--lf:-8deg;--ru:-16deg;--rf:8deg;--la:5deg;--lfa:0deg;--ra:-5deg;--rfa:0deg;--hd:0deg;--hda:1.5deg;--jaw:0deg;--jawa:0deg;--px:0px;--py:0px;transition:--lu .35s,--lf .35s,--ru .35s,--rf .35s,--hd .35s,--jaw .25s,--px .25s,--py .25s}
.tx .v{display:none}
${[...POSES, ...MORE].map(p => `.tx[data-pose=${p}] .on-${p}`).join(',')}{display:inline}
.tx .armL{animation:txLu var(--t) ease-in-out infinite}.tx .foreL{animation:txLf var(--t) ease-in-out infinite}
.tx .armR{animation:txRu var(--t) ease-in-out infinite}.tx .foreR{animation:txRf var(--t) ease-in-out infinite}
.tx .head{animation:txHd var(--t) ease-in-out infinite}.tx .jaw{animation:txJaw var(--t) ease-in-out infinite}
.tx .pup{transform:translate(var(--px),var(--py));transition:transform .25s}
.tx .root{transform-origin:240px 470px;animation:txBreathe var(--t) ease-in-out infinite}
.tx .shadow{transform-origin:240px 470px}
.tx .blink{animation:txBlink 4.2s infinite}
.tx .tail{animation:txTail var(--t) ease-in-out infinite}
.tx .bead{animation:txBead 5s ease-in-out infinite;animation-delay:calc(var(--i)*.13s)}
.tx .ring{animation:txRing 6s ease-in-out infinite;transform-origin:240px 250px}
.tx .flame{animation:txFlame 1.6s ease-in-out infinite;animation-delay:calc(var(--i)*-.31s)}
.tx .cape{animation:txCape 2.4s ease-in-out infinite}
@keyframes txLu{0%,100%{transform:rotate(var(--lu))}50%{transform:rotate(calc(var(--lu) + var(--la)))}}
@keyframes txLf{0%,100%{transform:rotate(var(--lf))}50%{transform:rotate(calc(var(--lf) + var(--lfa)))}}
@keyframes txRu{0%,100%{transform:rotate(var(--ru))}50%{transform:rotate(calc(var(--ru) + var(--ra)))}}
@keyframes txRf{0%,100%{transform:rotate(var(--rf))}50%{transform:rotate(calc(var(--rf) + var(--rfa)))}}
@keyframes txHd{0%,100%{transform:rotate(var(--hd))}50%{transform:rotate(calc(var(--hd) + var(--hda)))}}
@keyframes txJaw{0%,100%{transform:rotate(var(--jaw))}50%{transform:rotate(calc(var(--jaw) + var(--jawa)))}}
@keyframes txBreathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,.982)}}
@keyframes txBlink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.08)}}
@keyframes txTail{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(5deg)}}
@keyframes txBead{0%,12%,100%{transform:scale(1)}6%{transform:scale(1.16)}}
@keyframes txRing{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes txFlame{0%,100%{transform:scale(1,1) rotate(-2deg)}50%{transform:scale(.97,1.1) rotate(4deg)}}
@keyframes txCape{0%,100%{transform:skewX(-3deg)}50%{transform:skewX(5deg)}}
.tx[data-pose=wave]{--t:.7s;--ru:-128deg;--ra:-6deg;--rf:-38deg;--rfa:52deg;--hd:-4deg;--hda:3deg;--jaw:11deg}
.tx[data-pose=wave] .tail{animation-duration:1.4s}
.tx[data-pose=think]{--t:3.2s;--ru:-42deg;--rf:192deg;--ra:0deg;--rfa:8deg;--lu:28deg;--lf:-70deg;--hd:-5deg;--hda:4deg;--px:5px;--py:-8px}
.tx .bubble{animation:txFloat 2.4s ease-in-out infinite}.tx .dot{animation:txDot 1.2s ease-in-out infinite;animation-delay:calc(var(--i)*.18s)}
@keyframes txFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes txDot{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-9px)}}
.tx[data-pose=cheer]{--t:.55s;--lu:142deg;--lf:12deg;--la:14deg;--ru:-142deg;--rf:-12deg;--ra:-14deg;--jaw:17deg;--jawa:4deg;--hd:-5deg;--hda:7deg}
.tx[data-pose=cheer] .root{animation:txJump 1.1s infinite}.tx[data-pose=cheer] .shadow{animation:txShadow 1.1s infinite}
.tx[data-pose=cheer] .legL{animation:txKickL 1.1s infinite}.tx[data-pose=cheer] .legR{animation:txKickR 1.1s infinite}
.tx .bit{animation:txBit 1.65s cubic-bezier(.15,.7,.4,1) infinite;animation-delay:calc(var(--i)*.07s)}
@keyframes txJump{0%,100%{transform:translateY(0) scale(1.07,.9);animation-timing-function:cubic-bezier(.2,.7,.4,1)}14%{transform:translateY(-12px) scale(.96,1.06);animation-timing-function:cubic-bezier(.2,.6,.4,1)}48%{transform:translateY(-58px) scale(1,1);animation-timing-function:cubic-bezier(.6,0,.8,.4)}86%{transform:translateY(0) scale(.98,1.03)}}
@keyframes txShadow{0%,14%,86%,100%{transform:scale(1);opacity:1}48%{transform:scale(.68);opacity:.6}}
@keyframes txKickL{0%,12%,88%,100%{transform:rotate(0)}48%{transform:rotate(24deg)}}
@keyframes txKickR{0%,12%,88%,100%{transform:rotate(0)}48%{transform:rotate(-24deg)}}
@keyframes txBit{0%{transform:translate(0,0) scale(.2);opacity:0}12%{opacity:1}65%{transform:translate(var(--dx),var(--dy)) rotate(200deg) scale(1);opacity:1}100%{transform:translate(calc(var(--dx)*1.08),calc(var(--dy) + 90px)) rotate(380deg) scale(.8);opacity:0}}
.tx[data-pose=oops]{--t:3s;--lu:6deg;--lf:-4deg;--la:3deg;--ru:-6deg;--rf:4deg;--ra:-3deg;--hd:6deg;--hda:3deg;--py:6px}
.tx[data-pose=oops] .root{animation:txSag 3s ease-in-out infinite}
.tx .sweat{animation:txSweat 1.8s ease-in infinite}
@keyframes txSag{0%,100%{transform:scale(1.02,.96)}50%{transform:scale(1.035,.935)}}
@keyframes txSweat{0%{transform:translateY(-8px);opacity:0}20%{opacity:1}75%{opacity:1}100%{transform:translateY(38px);opacity:0}}
.tx .ten{animation:txTen 4s infinite}
@keyframes txTen{0%,54%{transform:scale(0)}60%{transform:scale(1.25) rotate(-6deg)}65%,92%{transform:scale(1)}100%{transform:scale(0)}}
.tx[data-pose=special] .bead{animation:txCount 4s infinite;animation-delay:0s}
@keyframes txSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.tx *{animation-play-state:paused!important}}
`;
export const PROPS = ['lu', 'lf', 'ru', 'rf', 'hd', 'jaw'].map(p => `@property --${p}{syntax:'\\3c angle>';inherits:true;initial-value:0deg}`).concat(['px', 'py'].map(p => `@property --${p}{syntax:'\\3c length>';inherits:true;initial-value:0px}`)).join('');
/** The last value wins when a shared stroke style is overridden on one shape. */
const dedupe = svg => svg.replace(/<[a-z][^>]*>/gi, tag => {
  const last = {};
  for (const m of tag.matchAll(/\s([\w-]+)="[^"]*"/g)) last[m[1]] = m.index;
  return tag.replace(/\s([\w-]+)="[^"]*"/g, (all, name, i) => last[name] === i ? all : '');
});
export const wrap = (key, pose, defs, art, css) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" class="tx tx-${key}" data-pose="${pose}" role="img" aria-label="Tenex mascot"><defs>${defs}</defs><style>${PROPS}${CSS}${css}</style>${dedupe(art)}</svg>`;
