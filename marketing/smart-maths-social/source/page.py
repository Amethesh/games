import json,html
P=json.load(open('posts.json'));e=html.escape
items=''.join(f'''<article><div class=m>{f'<video controls playsinline preload=metadata poster="{x["f"]}-cover.jpg" src="{x["f"]}.mp4"></video>' if x["k"]=="v" else f'<img loading=lazy alt="{e(x["t"])}" src="{x["f"]}.jpg">'}</div><div class=x><p class=d>{x["d"]}</p><h2>{e(x["t"])}</h2><pre id=c{i}>{e(x["c"])}</pre><button type=button data-c=c{i}>Copy caption</button><p class=a>Answer to post later: <b>{e(x["a"])}</b></p></div></article>''' for i,x in enumerate(P))
open('page/index.html','w').write('''<!DOCTYPE html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>10X Smart Maths social kit</title>
<meta name="claude:search" content="Social media posting kit for 10X Smart Maths: three vertical reels and six feed posters with Tenex and Teju, in a suggested posting order. Each has a ready caption with a copy button and the answer to post later.">
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@700;800&family=Nunito:wght@400;700;800&display=swap" rel=stylesheet>
<style>:root{color-scheme:light dark;--bg:light-dark(#fff,#0c1533);--ink:light-dark(#14204a,#eef2ff);--box:light-dark(#fff4cf,#1b2752)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Nunito,sans-serif;overflow-x:clip}
header{background:#0b45b5;color:#fff;padding:36px 16px 32px}header>*,main{max-width:1000px;margin:0 auto}h1{font:800 clamp(34px,6vw,52px)/1.05 "Baloo 2",sans-serif}header p{margin-top:8px;font-size:17px}header>*{padding:0}@media(min-width:1032px){header>*{padding:0 16px}}
main{padding:12px 16px 48px}article{display:grid;grid-template-columns:minmax(0,380px) minmax(0,1fr);gap:32px;padding:32px 0;border-bottom:2px solid light-dark(#dfe5f5,#26335f)}article:last-child{border:0}
.m img,.m video{display:block;width:100%;border-radius:16px;background:#0b45b5;box-shadow:0 0 0 1px light-dark(#dfe5f5,#26335f)}.m video{aspect-ratio:9/16;max-width:320px;margin:auto}
.d{margin:0;font-weight:800;color:light-dark(#0b45b5,#ffc61a)}h2{font:800 30px/1.1 "Baloo 2",sans-serif;margin:0 0 12px}
pre{margin:0 0 14px;padding:16px 18px;background:var(--box);border-radius:14px;font:inherit;white-space:pre-wrap;overflow-wrap:anywhere}
button{min-height:46px;padding:4px 22px 0;border:0;border-radius:12px;background:#0b45b5;color:#fff;font:700 18px "Baloo 2",sans-serif;cursor:pointer}button:hover{background:#08358c}button:focus-visible{outline:3px solid #ffc61a;outline-offset:2px}.a{margin:14px 0 0}
@media(max-width:700px){article{grid-template-columns:minmax(0,1fr);gap:18px}}</style></head><body>
<header><h1>10X Smart Maths social kit</h1><p>3 reels and 6 posters, in the order to post them. One every two days covers about two and a half weeks.</p></header><main>'''+items+'''</main>
<script>document.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;const p=document.getElementById(b.dataset.c);try{await navigator.clipboard.writeText(p.textContent);b.textContent='Copied'}catch(_){getSelection().selectAllChildren(p);b.textContent='Selected: now copy'}setTimeout(()=>b.textContent='Copy caption',1800)})</script></body></html>''')
open('out/captions.md','w').write('# 10X Smart Maths: captions in posting order\n\n'+'\n\n'.join(f'## {x["d"]}. {x["t"]}\nFile: `{x["f"]}.{"mp4" if x["k"]=="v" else "png"}`\n\n{x["c"]}\n\n**Answer to post later:** {x["a"]}' for x in P)+'\n')
