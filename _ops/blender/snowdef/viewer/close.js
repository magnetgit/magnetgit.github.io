const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--mute-audio','--use-gl=swiftshader','--enable-unsafe-swiftshader']});let i=0;
for(const [a,w,ang] of [['fox','sling',20],['fox','sling',200],['rabbit','staff',20],['rabbit','staff',110],['bear','shovel',20],['husky','ball',20],['panda','blaster',20],['leopard','shovel',290]]){const p=await b.newPage({viewport:{width:400,height:400}});await p.goto(`http://localhost:8765/test.html?a=${a}&w=${w}&d=1.3&ang=${ang}&look=hanR`);await p.waitForFunction(()=>window.__ready,{timeout:90000});await p.evaluate(w=>window.__set('idle_'+w,0),w);await p.screenshot({path:`/tmp/v/cl_${i++}.png`});await p.close()}
await b.close()})()
