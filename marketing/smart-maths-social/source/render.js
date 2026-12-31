// node render.js <reel> frames|check  : frames are split over 3 pages
const {chromium}=require('playwright'),fs=require('fs'),{execFileSync,spawn}=require('child_process');
const r=+process.argv[2],mode=process.argv[3],FPS=30,N=['times-11','squares-ending-in-5','odd-numbers'][r];
(async()=>{const b=await chromium.launch();const open=async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('file://'+__dirname+'/reel.html?r='+r);await p.evaluate(()=>Promise.all([document.fonts.load('800 50px Baloo'),document.fonts.load('800 50px Nun'),...[...document.images].map(i=>i.decode())]));return p};
const p=await open(),I=await p.evaluate(()=>info);
if(mode==='check'){const m=I.marks,ts=[.3,m.L[1]+3.6,m.L[2]+2.6,m.L[3]+1,m.L[3]+6,m.TC+1,m.TE+2].filter(t=>t<I.END);fs.mkdirSync('chk',{recursive:true});for(let i=0;i<ts.length;i++){await p.evaluate(t=>seek(t),ts[i]);await p.screenshot({path:`chk/${r}-${i}.jpg`,type:'jpeg'})}console.log(N,I.END.toFixed(1));return b.close()}
const dir='fr'+r;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);const n=Math.round(I.END*FPS),ps=[p,await open()];
await Promise.all(ps.map(async(q,w)=>{for(let i=w;i<n;i+=ps.length){await q.evaluate(t=>seek(t),i/FPS);await q.screenshot({path:`${dir}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93})}}));await b.close();
const a=[...I.vo.map(([f,t])=>[`vo/${f}.mp3`,t,1]),...I.sfx.map(([f,t,g])=>[`sfx/${f}.wav`,t,.32*g])];
const fc=a.map(([,t,g],i)=>`[${i+1}]aresample=48000,volume=${g},adelay=${Math.round(t*1000)}:all=1[a${i}]`).join(';')+';'+a.map((_,i)=>`[a${i}]`).join('')+`amix=${a.length}:normalize=0,apad,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[o]`;
execFileSync('ffmpeg',['-y','-v','error','-framerate',FPS,'-i',`${dir}/%05d.jpg`,...a.flatMap(x=>['-i',x[0]]),'-filter_complex',fc,'-map','0:v','-map','[o]','-t',I.END.toFixed(3),'-c:v','libx264','-preset','medium','-crf','19','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','192k','-ac','2','-movflags','+faststart',`out/reel-${r+1}-${N}.mp4`]);
fs.rmSync(dir,{recursive:true});console.log('done',N)})()
