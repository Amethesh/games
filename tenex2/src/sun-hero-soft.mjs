// Emerald hero sun, refined: rounded shapes, smooth gradients, no dark outline.
import { arm, origin as o, on, confetti, bubble, sweat, wrap } from './rig.mjs';
import { css } from './sun-hero.mjs';
import { moreArt } from './more.mjs';
const INK = '#123d30', LIP = '#7a2c14', G = '#12a866', GD = '#0a7a4a';
const make = edge => {
  const st = (c, w = 4.5) => edge ? `stroke="${c}" stroke-width="${w}" stroke-linejoin="round"` : '';
  const line = (d, c, w, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const hand = `<circle cx="13" cy="-1" r="9" fill="url(#sf-w)" ${st('#8fb9a6')}/><circle r="20" cy="7" fill="url(#sf-w)" ${st('#8fb9a6')}/><circle cx="12" cy="0" r="7.500" fill="#fff"/>${line('M4 9Q12 11 16 6', '#b9d6c9', 4)}<rect x="-18" y="-19" width="36" height="14" rx="7" fill="url(#sf-g)" ${st(GD)}/>`;
  const cuff = `<rect x="-18" y="-19" width="36" height="14" rx="7" fill="url(#sf-g)" ${st(GD)}/>`;
  const armOf = (side, X) => { const s = side === 'L' ? 158 : 322; return arm(side, s, 318, { a: X.long ? X.long[0] : 48, b: X.long ? X.long[1] : 44, w: 23, fill: 'url(#sf-arm)', line: edge ? '#d9820f' : '#f3a321', lw: edge ? 4 : 2, hand: X['hand' + side] || hand, extra: X['extra' + side] || '' }); };
  const flame = i => {
    const s = i === 0 ? 1.42 : i === 4 || i === 6 ? .74 : [1, 1.13][i % 2];
    return `<g transform="translate(240 262) rotate(${i * 36}) translate(0 -86) scale(${s})"><g class="flame" style="--i:${i}"><path d="M-35 16C-43 -12 -21 -26 -17 -50C-15 -63 -4 -66 6 -57C28 -38 42 -14 35 16Z" fill="url(#sf-f${i % 2})" ${st('#c93a1e', 4.5 / s)}/><path d="M-17 16C-20 -6 -7 -14 -4 -29C-2 -37 5 -38 10 -31C21 -17 26 -2 21 16Z" fill="url(#sf-fi)"/></g></g>`;
  };
  const eye = x => { const d = x < 240 ? 1 : -1; return `<g class="blink" ${o(x, 246)}><ellipse cx="${x}" cy="246" rx="25" ry="28" fill="url(#sf-e)"/><g class="pup"><ellipse cx="${x + 4 * d}" cy="249" rx="15.500" ry="18.500" fill="url(#sf-p)"/><circle cx="${x + 4 * d + 5}" cy="241" r="6.500" fill="#fff"/><circle cx="${x + 4 * d - 5}" cy="257" r="3" fill="#fff" opacity=".85"/></g></g>`; };
  const arc = x => line(`M${x - 17} 254Q${x} 226 ${x + 17} 254`, '#fff', 9.500);
  const brow = (...d) => d.map(p => line(p, GD, 10)).join('');
  const leg = (s, x) => `<g class="leg${s}" ${o(x, 350)}>${edge ? `<path d="M${x} 345V440" stroke="#d9820f" stroke-width="31"/>` : ''}<path d="M${x} 345V440" stroke="url(#sf-leg)" stroke-width="23"/><path d="M${x - 27} 459C${x - 29} 440 ${x - 18} 428 ${x} 428S${x + 29} 440 ${x + 27} 459Q${x + 26} 470 ${x + 15} 470H${x - 15}Q${x - 26} 470 ${x - 27} 459Z" fill="url(#sf-w)" ${st('#8fb9a6')}/><rect x="${x - 28}" y="460" width="56" height="12" rx="6" fill="url(#sf-g)" ${st(GD)}/><rect x="${x - 19}" y="420" width="38" height="14" rx="7" fill="url(#sf-g)" ${st(GD)}/></g>`;
  const cape = 'M172 296C146 342 118 388 103 424C95 446 113 458 131 447C148 437 160 457 179 453C198 449 206 440 222 450C234 457 246 457 258 450C274 440 282 449 301 453C320 457 332 437 349 447C367 458 385 446 377 424C362 388 334 342 308 296Z';
  const mask = 'M126 236C150 200 206 210 240 230C274 210 330 200 354 236L352 262C330 292 264 290 246 268Q240 260 234 268C216 290 150 292 128 262Z';
  const grad = (id, stops, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="sf-${id}" ${a}>${stops.map(([p, c]) => `<stop offset="${p}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rad = (id, a, stops) => `<radialGradient id="sf-${id}" ${a}>${stops.map(([p, c, q = 1]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${q}"/>`).join('')}</radialGradient>`;
  const defs = grad('f0', [[0, '#f0403a'], [.55, '#ff6f2e'], [1, '#ff9a2e']]) + grad('f1', [[0, '#ff6a2b'], [.6, '#ff932c'], [1, '#ffb437']]) + grad('fi', [[0, '#ff9b34'], [1, '#ffd24a']])
    + grad('g', [[0, '#35cf88'], [1, '#0f9a5c']]) + grad('m', [[0, '#3bd58f'], [.5, '#17b06c'], [1, '#0c8c54']]) + grad('c', [[0, '#0a7a4a'], [.35, '#109a5d'], [1, '#2ec986']])
    + grad('w', [[0, '#ffffff'], [.5, '#f6fbf8'], [1, '#cbe3d8']]) + grad('e', [[0, '#e3f3ec'], [.35, '#ffffff'], [1, '#ffffff']]) + grad('p', [[0, '#0c2f25'], [1, '#1d6a51']]) + grad('mo', [[0, '#7d1630'], [1, '#b32a42']])
    + grad('arm', [[0, '#ffc531'], [1, '#ffe06a']], 'gradientUnits="userSpaceOnUse" x1="0" y1="310" x2="0" y2="400"') + grad('leg', [[0, '#f6a01f'], [.5, '#ffcb3a'], [1, '#ffd955']], 'gradientUnits="userSpaceOnUse" x1="0" y1="350" x2="0" y2="435"')
    + rad('y', 'cx=".4" cy=".28" r=".78"', [[0, '#fff08a'], [.45, '#ffd840'], [.8, '#ffbd2c'], [1, '#fba126']]) + rad('b', '', [[0, '#ff6d4a', .75], [1, '#ff6d4a', 0]]) + rad('s', '', [[0, INK, .3], [.6, INK, .15], [1, INK, 0]])
    + `<clipPath id="sf-k"><circle cx="240" cy="262" r="102"/></clipPath><clipPath id="sf-cc"><path d="${cape}"/></clipPath>`;
  const dots = bubble(410, 74, ['#ffb51f', '#ff6b2c', G], '#8fd9b5');
  const think = edge ? dots : dots.replace(/fill="#fff" stroke="[^"]*" stroke-width="5"/g, 'fill="#c9f0dc"');
  return pose => { const X = moreArt(pose, { cuff, line, GD, LIP }); return wrap('sun-hero', pose, defs + (X.defs || ''), `<ellipse class="shadow" cx="240" cy="472" rx="124" ry="15" fill="url(#sf-s)"/>${confetti(240, 240).replaceAll('#6c5ce7', '#12a866')}
${on('special', [[60, 300], [40, 390], [100, 430], [190, 440]].map(([x, y], i) => `<path class="dash" style="--i:${i}" d="M${x + 60} ${y - 60}L${x - 60} ${y + 60}" stroke="${i % 2 ? '#ffb52e' : '#35cf88'}" stroke-width="9" stroke-linecap="round" fill="none"/>`).join(''))}
${X.behind || ''}<g class="root">
 <g class="cape" ${o(240, 300)}><path d="${cape}" fill="url(#sf-c)" ${st(GD)}/><g clip-path="url(#sf-cc)">${line('M160 330C142 376 136 410 131 450M206 340C194 384 184 420 179 456M274 340C286 384 296 420 301 456M320 330C338 376 344 410 349 450', GD, 13, 'opacity=".32"')}</g></g>
 ${[2, 4, 6, 8, 1, 3, 5, 7, 9, 0].map(flame).join('')}
 ${pose === 'sleep' ? '' : leg('L', 206) + leg('R', 274)}
 <circle cx="240" cy="262" r="102" fill="url(#sf-y)" ${st('#e08a14')}/>
 <g clip-path="url(#sf-k)"><path d="M126 290A118 112 0 0 0 354 290A124 96 0 0 1 126 290Z" fill="#f58f1e" opacity=".22"/>${line('M172 206A88 88 0 0 1 204 180', '#fffbe0', 12, 'opacity=".9"')}<circle cx="222" cy="172" r="6" fill="#fffbe0" opacity=".9"/></g>
 <g class="head" ${o(240, 270)}>
  <g clip-path="url(#sf-k)"><path d="${mask}" transform="translate(0 7)" fill="#d97a12" opacity=".3"/><path d="${mask}" fill="url(#sf-m)" ${st(GD)}/>${line('M146 228C164 214 188 214 206 219', '#8ff0c0', 6, 'opacity=".55"')}</g>
  ${on('idle wave think oops special point flex', eye(200) + eye(280))}${on('cheer clap trophy', arc(200) + arc(280))}${on('thumbs', eye(200) + arc(280))}${on('sleep', line('M183 244Q200 262 217 244M263 244Q280 262 297 244', '#fff', 8.500))}
  ${on('idle special point sleep', brow('M174 206Q195 199 216 210', 'M306 206Q285 199 264 210'))}${on('flex', brow('M172 201Q194 199 215 217', 'M308 201Q286 199 265 217'))}${on('wave cheer clap thumbs trophy', brow('M174 204Q195 187 216 202', 'M306 204Q285 187 264 202'))}
  ${on('think', brow('M173 209Q196 208 215 217', 'M307 190Q286 178 265 195'))}${on('oops', brow('M171 212Q187 195 214 193', 'M309 212Q293 195 266 193'))}
  <circle cx="168" cy="300" r="20" fill="url(#sf-b)"/><circle cx="312" cy="300" r="20" fill="url(#sf-b)"/>
  ${on('idle flex', `<path d="M250 317Q251 328 257 328T263 311Z" fill="#fff"/>${line('M212 304Q244 330 274 300', LIP, 8)}`)}
  ${on('sleep', `<g class="snore"><ellipse cx="240" cy="316" rx="11" ry="13" fill="url(#sf-mo)"/></g>`)}
  ${on('wave cheer special point clap thumbs trophy', `<path d="M205 299Q203 293 210 294Q240 301 270 294Q277 293 275 299C274 328 262 344 240 344S206 328 205 299Z" fill="url(#sf-mo)"/><path d="M213 299Q240 305 267 299Q267 312 258 312H222Q213 312 213 299Z" fill="#fff"/><path d="M220 333Q240 317 260 333Q251 340 240 340T220 333Z" fill="#ff7d88"/>`)}
  ${on('think', line('M222 312Q242 316 258 304', LIP, 8))}${on('oops', line('M214 320Q226 304 240 313T266 316', LIP, 8))}
  ${edge ? sweat(322, 176) : sweat(322, 176).replace(/ stroke="[^"]*" stroke-width="4"/, '')}
 </g>
 ${X.front || ''}${armOf('L', X)}${armOf('R', X)}${X.over || ''}
</g>${X.top || ''}${think}`, css + (X.css || '')); };
};
export const soft = { key: 'sun-hero-soft', name: 'Soft, no outlines', note: 'Rounded shapes and smooth gradients. Colour alone separates the parts.', svg: make(false) };
export const thin = { key: 'sun-hero-soft-edge', name: 'Soft, thin edges', note: 'The same drawing with a thin edge in each part’s own colour.', svg: make(true) };
