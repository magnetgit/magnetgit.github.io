// node film2.js outdir '[["rabbit","sling",0,"hero_before/"],...]'  각 칸을 같은 시간축으로 찍음
const {chromium}=require('playwright');const fs=require('fs');const [out,spec]=process.argv.slice(2);const P=JSON.parse(spec);
(async()=>{const b=await chromium.launch({args:['--mute-audio','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all(P.map(async([a,w,ang,jd],i)=>{const p=await b.newPage({viewport:{width:320,height:440}});await p.goto(`http://localhost:8765/test.html?a=${a}&w=${w}&d=4.9&ang=${ang}&jd=${jd}`);await p.waitForFunction(()=>window.__ready,{timeout:90000});
const cl=await p.evaluate(()=>window.__clips),L=cl['atk_'+w],dir=`${out}/${i}`;fs.mkdirSync(dir,{recursive:true});const N=96;
for(let f=0;f<N;f++){const t=f/30;let c,u;if(t<.6){c='idle_'+w;u=t}else if(t<.6+L){c='atk_'+w;u=t-.6}else{c='idle_'+w;u=t-.6-L}
await p.evaluate(([c,u])=>window.__set(c,u),[c,u]);await p.screenshot({path:`${dir}/${String(f).padStart(3,'0')}.jpg`,type:'jpeg',quality:92})}
await p.close()}));await b.close()})()
