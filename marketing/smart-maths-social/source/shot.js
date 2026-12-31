const {chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1350}});
p.on('pageerror',e=>console.log(e.message));await p.goto('file://'+__dirname+'/posters.html');await p.evaluate(()=>document.fonts.ready);
const N=['times-11','squares-ending-in-5','odd-numbers','all-from-9','base-100','beat-tenex'];
for(let i=1;i<=6;i++)await p.locator('#p'+i).screenshot({path:`out/poster-${i}-${N[i-1]}.png`});await b.close()})()
