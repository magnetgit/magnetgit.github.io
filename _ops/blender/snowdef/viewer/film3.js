// film3.js <모델 이름> <거리> <높이> : 몹 동작을 이어서 찍음 (서기 -> 걷기 -> 공격 -> 피격 -> 공격 -> 쓰러짐), 각도 두 개 나란히
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,name,d='4',ty='.5']=process.argv;const out=`/tmp/v/f3_${name}`;fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
const b=await chromium.launch({args:['--mute-audio','--use-gl=swiftshader','--enable-unsafe-swiftshader']});const pages=[];
for(const ang of [25,100]){const p=await b.newPage({viewport:{width:480,height:480}});await p.goto(`http://localhost:8765/test.html?a=${name}&dir=models/&json=0&d=${d}&ty=${ty}&ang=${ang}`);await p.waitForFunction(()=>window.__ready,{timeout:90000});pages.push(p)}
const D=await pages[0].evaluate(()=>window.__clips);const seq=[['idle',0,1.2],['move',0,D.move*3],['idle',0,.4],['attack',0,D.attack],['idle',0,.5],['hit',0,D.hit],['idle',0,.3],['attack',0,D.attack],['hit',0,D.hit],['down',0,D.down],['down',D.down-.001,.6]];
let i=0;for(const [c,t0,len] of seq){const n=Math.round(len*30);for(let k=0;k<n;k++){let t=t0+(t0?0:k/30);if(c==='move'||c==='idle')t=t%D[c];for(let j=0;j<2;j++){await pages[j].evaluate(([c,t])=>window.__set(c,t),[c,t]);await pages[j].screenshot({path:`${out}/${j}_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:88})}i++}}
await b.close();console.log(out,i)})()
