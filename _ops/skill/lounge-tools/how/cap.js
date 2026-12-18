// usage: node cap.js <game> <kind> <script.js>   script exports async (p,K,shot)=>{}
const H=require('./h.js');const fs=require('fs');const path=require('path');const ANN=path.join(__dirname,'ann.js');
const g=process.argv[2],kind=process.argv[3],sc=require(process.argv[4]);
(async()=>{const b=await H.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})});
const ctx=await H.ctx(b,kind);const p=await H.open(ctx,g);
await p.addScriptTag({path:ANN});
await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf{visibility:hidden!important}'});
const out=path.join(process.env.OUT||path.join(__dirname,'..','shots','how'),g);fs.mkdirSync(out,{recursive:true});
const shot=async(n,spec)=>{if(spec&&!spec.fs)spec.fs=kind==='m'?21:25;if(spec)await p.evaluate(s=>ANN(s),spec);await p.waitForTimeout(150);await p.screenshot({path:`${out}/${kind==='m'?'m':'pc'}-${n}.png`});await p.evaluate(()=>{var o=document.getElementById('annO');if(o)o.remove();});};
const raw=async(n)=>p.screenshot({path:`${out}/raw-${kind}-${n}.png`,scale:'css'});
const rects=async(sel)=>p.evaluate(s=>s.map(x=>{const e=document.querySelector(x);if(!e)return null;const r=e.getBoundingClientRect();return [x,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)];}),sel);
try{await sc(p,{kind,W:kind==='m'?390:1280,Hh:kind==='m'?664:800,m:kind==='m'},shot,raw,rects);}catch(e){console.log('ERR',e.message);await raw('err');}
console.log(p.errs.slice(0,3));await b.close();})();
