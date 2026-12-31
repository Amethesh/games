// B · Hoodie croc: no outline, front view, bookworm.
import { arm, origin as o, on, confetti, bubble, sweat, wrap } from './rig.mjs';
const G = '#4fd08a', D = '#2fae6e', DD = '#17784c', M = '#a5edbd', K = '#143d3a', V = '#5a55e0', V2 = '#4640c0', Y = '#ffcf3f';
const hand = `<circle r="17" cy="6" fill="${G}"/><circle cx="13" cy="0" r="7.500" fill="${G}"/><path d="M-15 -11H15" stroke="#7d79f2" stroke-width="11" stroke-linecap="round"/>`;
const A = { a: 48, b: 46, w: 32, fill: V2, hand };
const eye = x => `<g class="blink" ${o(x, 132)}><ellipse cx="${x}" cy="132" rx="31" ry="33" fill="#fff"/><g class="pup"><ellipse cx="${x + (x < 240 ? 4 : -4)}" cy="135" rx="19" ry="21" fill="${K}"/><circle cx="${x + (x < 240 ? 11 : 3)}" cy="126" r="7.500" fill="#fff"/><circle cx="${x + (x < 240 ? -3 : -11)}" cy="145" r="3.500" fill="#fff"/></g></g>`;
const arc = x => `<path d="M${x - 22} 142Q${x} 108 ${x + 22} 142" fill="none" stroke="${K}" stroke-width="10" stroke-linecap="round"/>`;
const tooth = (x, y) => `<path d="M${x - 9} ${y}Q${x} ${y - 3} ${x + 9} ${y}L${x + 2} ${y + 15}Q${x} ${y + 18} ${x - 2} ${y + 15}Z" fill="#fff"/>`;
const smile = `<path d="M138 268C174 300 306 300 342 268" fill="none" stroke="${DD}" stroke-width="8" stroke-linecap="round"/>${[[164, 281], [190, 288], [290, 288], [316, 281]].map(t => tooth(...t)).join('')}`;
const open = `<path d="M150 254C190 270 290 270 330 254C332 300 290 322 240 322S148 300 150 254Z" fill="#8a2140"/><path d="M186 304C196 284 284 284 294 304C282 317 262 322 240 322S198 317 186 304Z" fill="#ff7f8f"/>${[[174, 261], [200, 265], [280, 265], [306, 261]].map(t => tooth(...t)).join('')}`;
const book = on('special', `<g class="book"><path d="M240 356C216 340 180 338 146 346V424C180 416 216 418 240 434C264 418 300 416 334 424V346C300 338 264 340 240 356Z" fill="#ff8a3a"/><path d="M240 348C218 334 188 332 156 339V413C188 406 218 409 240 423C262 409 292 406 324 413V339C292 332 262 334 240 348Z" fill="#fff8e6"/><path class="page" d="M240 348C262 334 292 332 324 339V413C292 406 262 409 240 423Z" fill="#ffeec4"/><path d="M240 348V423" stroke="#e9cf98" stroke-width="4"/></g>`);
const css = `
.tx.tx-croc-hoodie[data-pose=think]{--ru:-58deg;--rf:198deg}
.tx.tx-croc-hoodie[data-pose=wave]{--ru:-104deg;--rf:-58deg;--rfa:50deg}
.tx.tx-croc-hoodie[data-pose=cheer]{--lu:112deg;--lf:24deg;--ru:-112deg;--rf:-24deg}
.tx.tx-croc-hoodie[data-pose=special]{--t:3.6s;--lu:62deg;--lf:-82deg;--la:1deg;--ru:-62deg;--rf:82deg;--ra:-1deg;--py:9px}
.tx.tx-croc-hoodie[data-pose=special] .pup{animation:txChRead 1.8s ease-in-out infinite}
@keyframes txChRead{0%,100%{transform:translate(-7px,9px)}80%{transform:translate(7px,9px)}}
.tx.tx-croc-hoodie .page{transform-origin:240px 385px;animation:txChPage 3.6s ease-in-out infinite}
@keyframes txChPage{0%,60%{transform:scaleX(1)}78%{transform:scaleX(0) skewY(-8deg)}92%,99%{transform:scaleX(-1);opacity:1}100%{transform:scaleX(-1);opacity:0}}`;
export default {
  key: 'croc-hoodie', name: 'Hoodie croc', special: 'Read',
  svg: pose => wrap('croc-hoodie', pose, `<linearGradient id="ch-g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#66de9a"/><stop offset="1" stop-color="#3fc27d"/></linearGradient><linearGradient id="ch-m" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#c6f6cf"/><stop offset="1" stop-color="#8fe3ae"/></linearGradient><linearGradient id="ch-v" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6f6af0"/><stop offset="1" stop-color="${V}"/></linearGradient>`,
    `<ellipse class="shadow" cx="245" cy="471" rx="118" ry="12" fill="#143d3a" fill-opacity=".14"/>${confetti(240, 250)}
<g class="root">
 <g class="tail" ${o(290, 430)}><path d="M270 452C340 470 412 440 416 372C417 350 398 344 392 364C382 398 340 402 286 392Z" fill="${D}"/><path d="M412 398l20 0-12 20ZM394 430l19 8-19 12ZM362 449l12 17-23-3ZM418 366l17-9-3 21Z" fill="${Y}" stroke="${Y}" stroke-width="6" stroke-linejoin="round"/></g>
 <g class="legL" ${o(206, 424)}><path d="M206 416V448" stroke="${D}" stroke-width="42"/><path d="M168 469C164 446 184 438 204 438S236 448 232 469Z" fill="${G}"/></g>
 <g class="legR" ${o(274, 424)}><path d="M274 416V448" stroke="${D}" stroke-width="42"/><path d="M312 469C316 446 296 438 276 438S244 448 248 469Z" fill="${G}"/></g>
 <path d="M180 290C158 330 152 390 158 424C160 436 170 440 184 440H296C310 440 320 436 322 424C328 390 322 330 300 290Z" fill="url(#ch-v)"/>
 <path d="M157 418C158 436 168 441 184 441H296C312 441 322 436 323 418C280 428 200 428 157 418Z" fill="${V2}"/>
 <path d="M222 358L258 396M258 358L222 396" stroke="${Y}" stroke-width="13" stroke-linecap="round"/>
 <path d="M152 300C160 344 210 348 240 348S320 344 328 300Z" fill="${V2}"/>
 ${book}
 ${arm('L', 178, 340, A)}
 <g class="head" ${o(240, 310)}>
  <g transform="translate(240 312) scale(.93) translate(-240 -312)">
  <path d="M134 150l-26-5q-7 0-5 7l15 25ZM122 190l-27 0q-7 1-3 8l20 20ZM346 150l26-5q7 0 5 7l-15 25ZM358 190l27 0q7 1 3 8l-20 20Z" fill="${Y}" stroke="${Y}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M212 112L222 82Q225 75 230 81L240 94L250 72Q254 65 259 72L270 112Z" fill="${Y}"/>
  <path d="M142 172C132 128 152 88 192 88C216 88 226 100 240 100S264 88 288 88C328 88 348 128 338 172C346 192 366 212 366 246C366 286 330 304 240 304S114 286 114 246C114 212 134 192 142 172Z" fill="url(#ch-g)"/>
  <path d="M178 214C178 188 226 184 240 204C254 184 302 188 302 214C340 218 360 240 358 270C356 312 306 328 240 328S124 312 122 270C120 240 140 218 178 214Z" fill="url(#ch-m)"/>
  <path d="M228 146h24M224 164h32M228 182h24" stroke="${D}" stroke-width="7" stroke-linecap="round" opacity=".55"/>
  <ellipse cx="208" cy="210" rx="9" ry="6.500" fill="${DD}" transform="rotate(-14 208 210)"/><ellipse cx="272" cy="210" rx="9" ry="6.500" fill="${DD}" transform="rotate(14 272 210)"/>
  <ellipse cx="152" cy="246" rx="18" ry="12" fill="#ff9d9d" opacity=".7"/><ellipse cx="328" cy="246" rx="18" ry="12" fill="#ff9d9d" opacity=".7"/>
  ${on('idle special', smile)}${on('wave cheer', open)}
  ${on('think', `<path d="M196 272C216 282 250 280 268 262" fill="none" stroke="${DD}" stroke-width="8" stroke-linecap="round"/>${tooth(214, 277)}`)}
  ${on('oops', `<path d="M186 284Q212 262 240 276T294 280" fill="none" stroke="${DD}" stroke-width="8" stroke-linecap="round"/>`)}
  ${on('idle wave think oops special', eye(192) + eye(288))}${on('cheer', arc(192) + arc(288))}
  ${on('think', `<path d="M168 84Q190 66 212 80M268 88Q290 80 312 92" fill="none" stroke="${DD}" stroke-width="9" stroke-linecap="round"/>`)}
  ${on('oops', `<path d="M164 98Q180 80 206 78M316 98Q300 80 274 78" fill="none" stroke="${DD}" stroke-width="9" stroke-linecap="round"/>`)}
  ${sweat(118, 120)}
 </g></g>
 ${arm('R', 302, 340, A)}
</g>${bubble(398, 70, [Y, '#ff8a3a', V], K)}`, css),
};
