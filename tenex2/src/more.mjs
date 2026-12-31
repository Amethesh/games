// Six more poses for the soft hero sun: point, clap, thumbs, flex, trophy, sleep.
const S = { L: [158, 318], R: [322, 318] }, A = 48, B = 51, deg = r => r * 180 / Math.PI;
/** Shoulder and elbow angles that put a hand's centre on (x, y), elbow pointing outwards. */
const reach = (side, x, y, out = 1) => {
  const dx = x - S[side][0], dy = y - S[side][1], r = Math.min(Math.hypot(dx, dy), A + B - .5), dir = Math.atan2(-dx, dy);
  const k = side === 'L' ? out : -out, u = dir + k * Math.acos((A * A + r * r - B * B) / (2 * A * r)), f = -k * (Math.PI - Math.acos((A * A + B * B - r * r) / (2 * A * B)));
  return [deg(u), deg(f)];
};
const n = v => `${v.toFixed(1)}deg`;
/** Both arms moving between two places. */
const move = (side, from, to = from) => { const s = side.toLowerCase(), a = reach(side, ...from), b = reach(side, ...to); return `--${s}u:${n(a[0])};--${s}f:${n(a[1])};--${s}a:${n(b[0] - a[0])};--${s}fa:${n(b[1] - a[1])};`; };
const hip = '--lu:52deg;--lf:-122deg;--la:2deg;';
const rule = (pose, vars, rest = '') => `\n.tx.tx-sun-hero[data-pose=${pose}]{${vars}}${rest.replaceAll('&', `.tx.tx-sun-hero[data-pose=${pose}]`)}`;
const star = (x, y, r, c, i) => `<g transform="translate(${x} ${y})"><path class="twk" style="--i:${i}" d="M0 ${-r}Q${r * .16} ${-r * .16} ${r} 0Q${r * .16} ${r * .16} 0 ${r}Q${-r * .16} ${r * .16} ${-r} 0Q${-r * .16} ${-r * .16} 0 ${-r}Z" fill="${c}"/></g>`;
const twinkle = '\n.tx .twk{animation:txTwk 1.8s ease-in-out infinite;animation-delay:calc(var(--i)*-.45s)}@keyframes txTwk{0%,100%{transform:scale(.25) rotate(-20deg);opacity:0}50%{transform:scale(1) rotate(10deg);opacity:1}}';

/** Extra artwork and moves of one pose; {} for the first six poses. */
export function moreArt(pose, { cuff, line, GD }) {
  const fold = '#93bfab', glove = 'url(#sf-w2)';
  /** The hand that tells the story is a little bigger and a little darker, so it shows on a white page too. */
  const big = (art, k = 1.3) => `<g transform="scale(${k})">${art}</g>`, w2 = '<linearGradient id="sf-w2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef7f2"/><stop offset="1" stop-color="#b9dbcb"/></linearGradient>';
  /** A hand that stays upright on the page while the forearm (at the angle `abs`) turns. */
  const upright = (abs, art) => `<g transform="rotate(${abs.toFixed(1)})">${art}</g>${cuff}`;
  if (pose === 'point') {
    const finger = `<rect x="-8" y="8" width="17" height="42" rx="8.500" fill="${glove}"/><circle r="19.500" cy="7" fill="${glove}"/><path d="M-9 14H-13M-8 21H-11" stroke="${fold}" stroke-width="4" stroke-linecap="round"/><rect x="7" y="-6" width="14" height="24" rx="7" fill="#d9ece2" transform="rotate(-28 14 6)"/>`;
    return { defs: w2, handR: big(finger, 1.2) + cuff, css: rule('point', `--t:1.1s;${hip}--ru:-84deg;--ra:-6deg;--rf:14deg;--rfa:-22deg;--hd:3deg;--hda:3deg;--px:7px;--py:1px`, '\n& .root{animation:txLean 1.1s ease-in-out infinite}@keyframes txLean{0%,100%{transform:translateX(-52px)}50%{transform:translateX(-44px) skewX(-3deg)}}& .shadow{transform:translateX(-50px)}') };
  }
  if (pose === 'clap') {
    const clapHand = big(`<rect x="-14" y="-10" width="30" height="40" rx="14" fill="${glove}"/><path d="M-4 14V25M5 14V25" stroke="${fold}" stroke-width="3" stroke-linecap="round"/>`, 1.15) + cuff;
    const spark = [-52, 0, 52].map((a, i) => `<path d="M0 30V${i === 1 ? 48 : 44}" transform="rotate(${a})" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`).join('');
    return {
      defs: w2, handL: clapHand, handR: clapHand,
      over: `<g transform="translate(240 384)"><g class="spark">${spark}</g></g>`,
      css: rule('clap', `--t:.44s;${move('L', [217, 382], [178, 396])}${move('R', [263, 382], [302, 396])}--hd:-3deg;--hda:6deg`, '\n& .head{animation-duration:.88s}& .root{animation:txBob .44s ease-in-out infinite}@keyframes txBob{0%,100%{transform:translateY(0) scale(1.012,.985)}50%{transform:translateY(-7px) scale(.995,1.01)}}& .spark{animation:txSpark .44s ease-out infinite}@keyframes txSpark{0%{transform:scale(.7);opacity:1}45%{transform:scale(1.12);opacity:0}96%{transform:scale(.5);opacity:0}100%{transform:scale(.7);opacity:1}}'),
    };
  }
  if (pose === 'thumbs') {
    const at = [388, 296], [u, f] = reach('R', ...at);
    const fist = `<path d="M-15 -4C-14 -14 -5 -20 -4 -32C-3 -44 15 -44 15 -30C15 -20 12 -12 12 -4Z" fill="#e3f1ea"/><rect x="-21" y="-14" width="42" height="38" rx="16" fill="${glove}"/><path d="M-19 -2H-5M-20 7H-6M-18 16H-6" stroke="${fold}" stroke-width="4" stroke-linecap="round"/>`;
    return { defs: w2, handR: upright(u + f, `<g class="pop">${big(fist)}</g>`), top: star(446, 222, 17, '#ffc531', 0) + star(418, 366, 11, '#35cf88', 2),
      css: rule('thumbs', `--t:1.6s;${hip}--ru:${n(u)};--rf:${n(f)};--ra:-3deg;--rfa:-3deg;--hd:4deg;--hda:3deg`, `\n& .pop{transform-origin:0 5px;animation:txPop 1.6s cubic-bezier(.3,1.5,.5,1) infinite}@keyframes txPop{0%,62%,100%{transform:scale(1.05)}12%{transform:scale(.88) rotate(6deg)}28%{transform:scale(1.32) rotate(-5deg)}}${twinkle}`) };
  }
  if (pose === 'flex') {
    const fist = big(`<rect x="-19" y="-13" width="38" height="36" rx="16" fill="${glove}"/><path d="M-9 13V20M0 14V21M9 13V20" stroke="${fold}" stroke-width="3.500" stroke-linecap="round"/>`, 1.25) + cuff;
    const muscle = (x, d) => `<g class="muscle" style="transform-origin:${x + 4 * d}px 350px"><path d="M${x + 5 * d} 322C${x + 26 * d} 318 ${x + 42 * d} 332 ${x + 41 * d} 352C${x + 40 * d} 372 ${x + 24 * d} 384 ${x + 5 * d} 380Z" fill="#ffd44c" stroke="#f3a321" stroke-width="2.500"/><path d="M${x + 24 * d} 332Q${x + 34 * d} 339 ${x + 33 * d} 352" stroke="#fff6c4" stroke-width="6" stroke-linecap="round" fill="none"/></g>`;
    return { defs: w2, long: [64, 52], handL: fist, handR: fist, extraL: muscle(158, -1), extraR: muscle(322, 1),
      css: rule('flex', '--t:1.3s;--lu:88deg;--la:5deg;--lf:70deg;--lfa:24deg;--ru:-88deg;--ra:-5deg;--rf:-70deg;--rfa:-24deg;--hd:-2deg;--hda:4deg', '\n& .muscle{animation:txMus 1.3s ease-in-out infinite}@keyframes txMus{0%,100%{transform:scale(.72,.9)}50%{transform:scale(1.12,1.04)}}& .root{animation:txPuff 1.3s ease-in-out infinite}@keyframes txPuff{0%,100%{transform:scale(1.015,.975)}50%{transform:scale(1.03,1.012)}}') };
  }
  if (pose === 'trophy') {
    const [u, f] = reach('R', 394, 268);
    const cup = `<path d="M-33 -112C-62 -114 -60 -66 -25 -64M33 -112C62 -114 60 -66 25 -64" fill="none" stroke="#f5a81c" stroke-width="9" stroke-linecap="round"/>
      <rect x="-7" y="-50" width="14" height="66" fill="#f5a81c"/><path d="M-36 -126H36C38 -82 26 -46 0 -46S-38 -82 -36 -126Z" fill="url(#sf-cup)"/><rect x="-42" y="-134" width="84" height="15" rx="7.500" fill="#ffe88a"/><path d="M-24 -110Q-25 -84 -14 -68" stroke="#fff6c4" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M4 -108L9.900 -96.100L23 -94.200L13.500 -84.900L15.800 -71.800L4 -78L-7.800 -71.800L-5.500 -84.900L-15 -94.200L-1.900 -96.100Z" fill="#12a866" stroke="#12a866" stroke-width="4" stroke-linejoin="round"/>`;
    const base = '<path d="M-24 16H24L30 34H-30Z" fill="#0f9a5c"/><rect x="-37" y="30" width="74" height="15" rx="7" fill="#35cf88"/>';
    const grip = `<rect x="-20" y="-16" width="38" height="34" rx="15" fill="${glove}"/><path d="M-14 -6H-1M-15 2H-1M-14 10H-1" stroke="${fold}" stroke-width="3.500" stroke-linecap="round"/>`;
    return { handR: cuff + `<g transform="rotate(${(u + f).toFixed(1)})">${cup}${base}${big(grip, 1.25)}</g>`, defs: w2 + '<linearGradient id="sf-cup" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdf5a"/><stop offset="1" stop-color="#f7a51c"/></linearGradient>',
      top: star(330, 88, 18, '#ffc531', 0) + star(462, 118, 15, '#35cf88', 1) + star(446, 246, 12, '#ffc531', 2) + star(300, 52, 10, '#ff8a3d', 3),
      css: rule('trophy', `--t:1.2s;${hip}--ru:${n(u + 5)};--ra:-10deg;--rf:${n(f - 5)};--rfa:10deg;--hd:-3deg;--hda:6deg`, `\n& .root{animation:txHop 1.2s ease-in-out infinite}@keyframes txHop{0%,100%{transform:translateY(0) scale(1.02,.975)}45%{transform:translateY(-16px) scale(.99,1.015)}}& .shadow{animation:txHopS 1.2s ease-in-out infinite}@keyframes txHopS{0%,100%{transform:scale(1)}45%{transform:scale(.88)}}${twinkle}`) };
  }
  if (pose === 'sleep') {
    const z = (x, y, s, i) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="zed" style="--i:${i}" d="M-14 -16H14L-14 16H14" fill="none" stroke="#12a866" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    return { defs: '<linearGradient id="sf-cl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef8fd"/><stop offset="1" stop-color="#b9dcf0"/></linearGradient>',
      front: '<path class="cloud" d="M92 474C52 474 40 424 82 412C84 380 128 368 150 390C172 360 226 362 240 390C262 364 312 364 328 392C352 372 396 384 396 414C440 424 428 474 388 474Z" fill="url(#sf-cl)"/>',
      top: z(368, 150, .8, 0) + z(404, 104, 1.05, 1) + z(436, 48, 1.35, 2),
      css: rule('sleep', `--t:4s;${move('L', [205, 390])}${move('R', [275, 390])}--hd:7deg;--hda:3deg`, '\n& .root{animation:txSnooze 4s ease-in-out infinite}@keyframes txSnooze{0%,100%{transform:translateY(4px) scale(1.01,.985)}50%{transform:translateY(-3px) scale(1,1.012)}}& .flame{animation-duration:4s}& .cape{animation-duration:5s}& .snore{transform-origin:240px 316px;animation:txSnore 4s ease-in-out infinite}@keyframes txSnore{0%,100%{transform:scale(.7,.55)}50%{transform:scale(1.1,1.15)}}& .zed{animation:txZed 4s ease-in-out infinite;animation-delay:calc(var(--i)*.55s)}@keyframes txZed{0%{transform:translate(-10px,14px) scale(.5);opacity:0}35%,70%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(8px,-16px) scale(1.05);opacity:0}}') };
  }
  return {};
}
