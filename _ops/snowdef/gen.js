// 40, 60, 80웨이브 장군 셋의 난이도 재기. 봇이 그 웨이브 앞에서 남긴 판(bot.js --save 40,60,80)을 이어 그 웨이브만 치름.
// 쓰기: node _ops/snowdef/gen.js <판.json,…> [--n 되풀이] [--set moth.sh=.2,…] [--ban ott,peng] [--nowall] [--noair] [--old(지금의 설인 왕으로)] [-v]
const AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];},HAS=k=>process.argv.includes(k),OLD=HAS('--old');if(!OLD)process.env.SDGN='1';
const fs=require('fs'),path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
if(OLD)Object.keys(SD.GNOK||{}).forEach(k=>delete SD.GNOK[k]);
const N=+AG('--n',1),V=HAS('-v'),BAN=AG('--ban','').split(',').filter(Boolean);AG('--set','').split(',').filter(Boolean).forEach(q=>{const [a,v]=q.split('='),[k,f]=a.split('.');SD.GNP[k][f]=+v;});
const walk=S=>{const L=S.M.filter(m=>m.hp>0&&!m.fly).sort((a,b)=>(SD.RT[a.r].L-a.s)-(SD.RT[b.r].L-b.s)),t=S.M.find(m=>m.cs&&m.hp>0&&!m.fly)||L[0];if(t)SD.act(S,{t:'hero',x:t.x+2.5,z:t.z+1.5});};
const hsk=S=>{if(SD.hsNo(S))return;const L=S.M.filter(m=>m.hp>0);if(!L.length)return;const r=SD.HS[S.h.wp].r*SD.C;let b=null,bv=0;for(const q of L){const v=L.filter(m=>Math.hypot(m.x-q.x,m.z-q.z)<r).reduce((s,m)=>s+Math.min(m.hp,60*S.hm),0);if(v>bv){bv=v;b=q;}}if(bv>110*S.hm)SD.act(S,{t:'hskill',x:b.x,z:b.z});};
const A={};
for(const f of process.argv[2].split(','))for(let r=0;r<N;r++){
  const S=SD.unpack(JSON.parse(fs.readFileSync(f)));if(!S||!SD.GN[S.w])continue;const a=A[S.w]=A[S.w]||{n:0,won:0,t:[],gate:[],ev:{},mx:0,bt:[]};
  if(BAN.length)S.T=S.T.filter(t=>!BAN.includes(t.k));if(HAS('--nowall'))S.T=S.T.filter(t=>!(SD.TK[t.k].dev&&(t.k==='log'||SD.TK[t.k].wl)));if(HAS('--noair'))S.T=S.T.filter(t=>!(SD.UN[t.v]&&/^a/.test(SD.UN[t.v].c)));
  S.seed+=r*101;S.r=(S.r+r*7919)|0;if(!SD.act(S,{t:'go'})){console.log('시작 못 함',f);continue;}
  let n=0,ev={},mx=0,b0=0,b1=0;const B=OLD?'bking':SD.GN[S.w];
  while(S.ph==='def'&&n<30*900){if(n%12===0)walk(S);if(n%15===0)hsk(S);SD.step(S);n++;mx=Math.max(mx,S.M.length);const b=S.M.find(m=>m.k===B&&m.hp>0);if(b){b0=b0||n/30;b1=n/30;}
    for(const e of SD.take())if(/^(bland|bopen|grave|wakeup|cradle|kcut|krise)$/.test(e.e)||e.e==='bcast'){const k=e.e+(e.k?' '+e.k:'')+(e.why||'')+(e.off?' 치움':'');ev[k]=(ev[k]||0)+1;}
    for(const m of S.M)if(!isFinite(m.x)||!isFinite(m.hp))throw Error('NaN '+JSON.stringify(m));if(n%600===0&&!SD.unpack(SD.pack(S)))throw Error('저장');}
  const ok=S.ph!=='over'&&S.ph!=='def';a.n++;a.won+=ok;a.t.push(n/30);a.bt.push(b1-b0);a.mx=Math.max(a.mx,mx);if(ok)a.gate.push(S.last.gate);for(const k in ev)a.ev[k]=(a.ev[k]||0)+ev[k];
  if(V)console.log(path.basename(f),ok?'이김':'짐','장군 '+(b1-b0).toFixed(0)+'초','모두 '+(n/30).toFixed(0)+'초','성문 '+Math.round(ok?S.last.gate:S.gate),'몹 '+mx,JSON.stringify(ev),S.bh?JSON.stringify(S.bh,(k,v)=>typeof v==='number'?Math.round(v):v):'');}
const av=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:0;
for(const w in A){const a=A[w];console.log(w+(OLD?' 설인 왕':' '+SD.GN[w]),'이김 '+a.won+'/'+a.n,'장군 '+av(a.bt).toFixed(0)+'초','모두 '+av(a.t).toFixed(0)+'초(길게 '+Math.max(...a.t).toFixed(0)+')','남은 성문 '+av(a.gate).toFixed(0),'몹 최대 '+a.mx,Object.keys(a.ev).map(k=>k+' '+(a.ev[k]/a.n).toFixed(1)).join(', '));}
