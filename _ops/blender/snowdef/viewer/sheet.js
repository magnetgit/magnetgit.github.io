// node sheet.js out.png "a=fox&w=ball" clip n [w h]
const {chromium}=require('playwright');const [out,qs,clip,n,w=380,h=520]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--mute-audio','--use-gl=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:+w,height:+h}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/test.html?'+qs);await p.waitForFunction(()=>window.__ready,{timeout:90000});const cl=await p.evaluate(()=>window.__clips);const dur=cl[clip];if(!dur){console.log('clips',Object.keys(cl));process.exit(1)}
const fs=require('fs'),dir='/tmp/v/fr_'+Date.now();fs.mkdirSync(dir);for(let i=0;i<+n;i++){await p.evaluate(([c,t])=>window.__set(c,t),[clip,dur*i/(n-1)]);await p.screenshot({path:`${dir}/${String(i).padStart(3,'0')}.png`})}
console.log(dir,dur,errs.join('|'));await b.close()})()
