const H=require('./h.js');const fs=require('fs');const path=require('path');const ANN=path.join(__dirname,'ann.js');
const g=process.argv[2],kind=process.argv[3],sc=require(process.argv[4]);
(async()=>{const b=await H.chromium.launch({args:['--mute-audio']});
const ctx=await H.ctx(b,kind);const p=await H.open(ctx,g,'&nodb&debug');
await p.addScriptTag({path:ANN});
await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf,#g3cBtn{visibility:hidden!important}'});
const out='/tmp/shots/how';fs.mkdirSync(out,{recursive:true});
const shot=async(n,spec)=>{if(spec&&!spec.fs)spec.fs=kind==='m'?20:24;if(spec)await p.evaluate(s=>ANN(s),spec);await p.waitForTimeout(150);await p.screenshot({path:`${out}/${kind==='m'?'m':'pc'}-${n}.png`});await p.evaluate(()=>{var o=document.getElementById('annO');if(o)o.remove();});};
try{await sc(p,{kind,W:kind==='m'?390:1280,Hh:kind==='m'?664:800,m:kind==='m'},shot);}catch(e){console.log('ERR',e.message);await p.screenshot({path:out+'/err-'+kind+'.png'});}
console.log(p.errs.slice(0,3));await b.close();})();
