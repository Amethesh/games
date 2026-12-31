const info = {
  'croc-bead': ['A', '#dff3d6', 'The ten scales down the back are abacus beads. Round glasses, big snout, sticker outline.'],
  'croc-hoodie': ['B', '#e4e2ff', 'Faces you straight on, so the expressions read at small sizes. The X on the hoodie is from the name.'],
  'sun-ten': ['C', '#d6ecff', 'Exactly ten rays, each one an abacus bead threaded on a ring. They can count.'],
  'sun-hero': ['D', '#d9f3f1', 'A mental-maths superhero with a flame mane, mask and cape. The loudest of the four.'],
};
const label = (m, p) => ({ idle: 'Idle', wave: 'Hello', think: 'Thinking', cheer: 'Correct!', oops: 'Try again', special: m.special })[p];
export const page = (all, poses) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tenex mascot ideas</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#1c2333;font:500 16px/1.5 ui-rounded,"SF Pro Rounded","Nunito",system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:40px 24px 72px}h1{font-size:40px;line-height:1.1;margin:0 0 8px;font-weight:800;letter-spacing:-.02em}h2{font-size:26px;line-height:1.2;margin:0;font-weight:800}p{margin:6px 0 0;color:#4b5468;max-width:60ch}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,480px),1fr));gap:40px 28px;margin-top:32px}
.stage{background:var(--bg);border-radius:28px;display:grid;place-items:center;padding:16px;overflow:hidden}.stage svg{width:min(100%,400px);display:block}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 16px}button{font:inherit;font-weight:700;border:2px solid #d5d9e3;background:#fff;color:inherit;border-radius:999px;padding:7px 15px;cursor:pointer;min-height:44px}button:hover{border-color:#1c2333}button[aria-pressed=true]{background:#1c2333;border-color:#1c2333;color:#fff}button:focus-visible{outline:3px solid #5a8cff;outline-offset:2px}
.sheets{margin-top:64px}.sheet{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;background:var(--bg);border-radius:24px;padding:16px;margin-top:16px}figure{margin:0;text-align:center;font-size:14px;font-weight:700}figure img{width:100%;display:block}
.sizes{display:flex;align-items:end;gap:14px;margin-top:4px}
@media(max-width:700px){.sheet{grid-template-columns:repeat(3,1fr)}h1{font-size:32px}main{padding:24px 16px 48px}}
</style><main><h1>Four ideas for Tenex</h1><p>Two crocodiles and two suns. Press the buttons to see each one act.</p>
<div class="grid">${all.map(m => { const [l, bg, t] = info[m.key]; return `<section style="--bg:${bg}"><div class="stage">${m.svg('idle')}</div><div class="btns" role="group" aria-label="${m.name} animations">${poses.map(p => `<button data-p="${p}" aria-pressed="${p === 'idle'}">${label(m, p)}</button>`).join('')}</div><h2>${l}. ${m.name}</h2><p>${t}</p><div class="sizes">${[96, 56, 32].map(s => `<img src="svg/${m.key}-idle.svg" width="${s}" alt="${m.name} at ${s} pixels">`).join('')}</div></section>`; }).join('')}</div>
<div class="sheets"><h2>All the moves</h2>${all.map(m => `<div class="sheet" style="--bg:${info[m.key][1]}">${poses.map(p => `<figure><img src="svg/${m.key}-${p}.svg" alt="${m.name}, ${label(m, p)}"><figcaption>${label(m, p)}</figcaption></figure>`).join('')}</div>`).join('')}</div></main>
<script>document.querySelectorAll('section').forEach(s=>s.querySelectorAll('button').forEach(b=>b.onclick=()=>{s.querySelector('.stage svg').dataset.pose=b.dataset.p;s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}))</script></html>`;

export const colourPage = (all, poses, title = 'Hero sun colours') => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tenex: ${title}</title>
<style>*{box-sizing:border-box}body{margin:0;background:#fff;color:#1c2333;font:500 16px/1.5 ui-rounded,"SF Pro Rounded","Nunito",system-ui,sans-serif}
main{max-width:1240px;margin:auto;padding:32px 24px 64px}h1{font-size:36px;line-height:1.1;margin:0;font-weight:800;letter-spacing:-.02em}h2{font-size:21px;line-height:1.2;margin:12px 0 0;font-weight:800}p{margin:4px 0 0;color:#4b5468}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:28px 20px}.stage{border-radius:24px;padding:12px;display:grid;place-items:center;overflow:hidden}.stage svg{width:min(100%,330px);display:block}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 24px}button{font:inherit;font-weight:700;border:2px solid #d5d9e3;background:#fff;color:inherit;border-radius:999px;padding:7px 15px;cursor:pointer;min-height:44px}button:hover{border-color:#1c2333}button[aria-pressed=true]{background:#1c2333;border-color:#1c2333;color:#fff}button:focus-visible{outline:3px solid #5a8cff;outline-offset:2px}
.sizes{display:flex;align-items:end;gap:14px;margin-top:8px}.sw{display:flex;gap:6px;margin-top:10px}.sw i{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1px #0002}</style>
<main><h1>${title}</h1><div class="btns" role="group" aria-label="Move">${poses.map(p => `<button data-p="${p}" aria-pressed="${p === 'idle'}">${label({ special: 'Fly' }, p)}</button>`).join('')}</div>
<div class="grid">${all.map((c, i) => `<section><div class="stage" style="background:${c.bg}">${c.svg('idle')}</div><h2>${i + 1}. ${c.name}</h2><p>${c.note}</p>${c.p ? `<div class="sw">${[c.p.Y, c.p.V, c.p.T, c.p.F1[0], c.p.L].map(x => `<i style="background:${x}" title="${x}"></i>`).join('')}</div>` : ''}${c.files ? `<div class="sizes">${[96, 56, 32].map(s => `<img src="${c.files}-idle.svg" width="${s}" alt="${c.name} at ${s} pixels">`).join('')}</div>` : ''}</section>`).join('')}</div></main>
<script>const bs=document.querySelectorAll('button');bs.forEach(b=>b.onclick=()=>{document.querySelectorAll('.stage svg').forEach(s=>s.dataset.pose=b.dataset.p);bs.forEach(x=>x.setAttribute('aria-pressed',x===b))})</script></html>`;
