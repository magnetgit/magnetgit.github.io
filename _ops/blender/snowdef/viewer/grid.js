const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--mute-audio','--use-gl=swiftshader','--enable-unsafe-swiftshader']});const fs=require('fs');fs.mkdirSync('/tmp/v/grid',{recursive:true});
for(const a of ['fox','bear','rabbit','panda','leopard','husky'])for(const w of ['ball','sling','shovel','blaster','staff']){const p=await b.newPage({viewport:{width:300,height:380}});await p.goto(`http://localhost:8765/test.html?a=${a}&w=${w}&d=4.6&ang=40`);await p.waitForFunction(()=>window.__ready,{timeout:90000});
const r=await p.evaluate(w=>{const j=window.__clips;return j['atk_'+w]},w);const rel={ball:.8,sling:.9,shovel:.95,blaster:.38,staff:.56}[w];await p.evaluate(([c,t])=>window.__set(c,t),['atk_'+w,Math.min(rel,r-.01)]);await p.screenshot({path:`/tmp/v/grid/${a}_${w}.png`});await p.close()}
await b.close()})()
