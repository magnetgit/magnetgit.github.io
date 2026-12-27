// 100웨이브 최종 보스(손 → 몸) 난이도 재기. 봇이 100웨이브 앞에서 남긴 판(bot.js --save 100)을 이어 그 웨이브만 치름.
// 쓰기: node _ops/snowdef/gloom.js <판.json,…> [--n 되풀이] [--gl body=.2,army=.6] [--ban ott,peng] [--old(지금의 설인 왕으로)] [-v]
if(!process.argv.includes('--old'))process.env.SDGL='1';
const fs=require('fs'),path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
const AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];},N=+AG('--n',1),V=process.argv.includes('-v'),BAN=AG('--ban','').split(',').filter(Boolean),OLD=process.argv.includes('--old');
AG('--gl','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.GL[k]=+v;});
const walk=S=>{const h=S.M.find(m=>m.k==='ghand'&&m.hp>0),L=S.M.filter(m=>m.hp>0&&!m.fly).sort((a,b)=>(SD.RT[a.r].L-a.s)-(SD.RT[b.r].L-b.s));const t=h||L[0];if(t)SD.act(S,{t:'hero',x:t.x+2.5,z:t.z+1.5});};
const hsk=S=>{if(SD.hsNo(S))return;const L=S.M.filter(m=>m.hp>0);if(!L.length)return;const r=SD.HS[S.h.wp].r*SD.C;let b=null,bv=0;for(const q of L){const v=L.filter(m=>Math.hypot(m.x-q.x,m.z-q.z)<r).reduce((s,m)=>s+Math.min(m.hp,60*S.hm),0);if(v>bv){bv=v;b=q;}}if(bv>110*S.hm)SD.act(S,{t:'hskill',x:b.x,z:b.z});};
let won=0,all=0;const A={t1:[],br:0,to:0,t:[],gate:[],numb:0,mx:0,bt:[]};
for(const f of AG('',process.argv[2]).split(','))for(let r=0;r<N;r++){
  const S=SD.unpack(JSON.parse(fs.readFileSync(f)));if(!S||S.w!==100){console.log('건너뜀',f);continue;}
  if(BAN.length)S.T=S.T.filter(t=>!BAN.includes(t.k));S.seed+=r*101;S.r=(S.r+r*7919)|0;if(!SD.act(S,{t:'go'})){console.log('시작 못 함',f);continue;}
  let n=0,t1=0,br=0,ns=0,mx=0,ev={},bt=0,in2=0;
  while(S.ph==='def'&&n<30*900){if(n%12===0)walk(S);if(n%15===0)hsk(S);SD.step(S);n++;{const g=S.M.find(m=>m.k==='gloom');if(g){if(!g.p2)A.p1=(A.p1||0)+1;else if(!g.kn&&!(g.tf>0))A.p2=(A.p2||0)+1;if(g.p2)in2=1;}}mx=Math.max(mx,S.M.length);if(S.gl&&!t1&&S.gl.ph>1){t1=n/30;br=S.gl.br||0;}for(const e of SD.take()){if(e.e==='numb')ns++;if(e.e==='bland'||e.e==='bopen')ev[e.k+(e.why||'')]=(ev[e.k+(e.why||'')]||0)+1;}
    for(const m of S.M)if(!isFinite(m.x)||!isFinite(m.hp))throw Error('NaN '+JSON.stringify(m));if(n%600===0&&!SD.unpack(SD.pack(S)))throw Error('저장');}
  const ok=S.ph!=='over'&&S.ph!=='def';all++;if(!ok&&in2)A.l2=(A.l2||0)+1;won+=ok;A.t.push(n/30);A.t1.push(t1);A.br+=br;A.to+=br<2;A.numb+=ns;A.mx=Math.max(A.mx,mx);if(ok)A.gate.push(S.last.gate);
  if(V)console.log(path.basename(f),ok?'이김':'짐 '+(S.gl?'단계 '+S.gl.ph:''),'1단계 '+t1.toFixed(0)+'초 꺾은 손 '+br,'모두 '+(n/30).toFixed(0)+'초','성문 '+Math.round(ok?S.last.gate:S.gate)+' 산장 '+Math.round(ok?S.last.base:S.base),'몹 '+mx,JSON.stringify(ev),S.bh?JSON.stringify(S.bh,(k,v)=>typeof v==='number'?Math.round(v):v):'');}
const av=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:0;
console.log((OLD?'설인 왕':'최종 보스')+' 이김 '+won+'/'+all,'1단계 '+av(A.t1).toFixed(0)+'초','두 손을 다 못 꺾음 '+A.to,'모두 '+av(A.t).toFixed(0)+'초(길게 '+Math.max(...A.t).toFixed(0)+')','남은 성문 '+av(A.gate).toFixed(0),'멈춤 '+(A.numb/all).toFixed(1),'몹 최대 '+A.mx);
if(!OLD)console.log('1페이즈 '+(A.p1/30/all).toFixed(0)+'초','2페이즈 '+((A.p2||0)/30/all).toFixed(0)+'초','2페이즈에서 진 판 '+(A.l2||0));
