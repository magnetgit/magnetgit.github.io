// 신화 하나가 방어를 얼마나 세게 하나: 봇이 남긴 판(bot.js --save)에서 재료를 빼고 신화를 세운 뒤,
// 같은 웨이브의 몹 체력을 몇 배까지 올려도 막는지 이분법으로 찾아 "몇 웨이브 앞선 힘인가"로 바꿈.
// 쓰기: node _ops/snowdef/myth.js <판.json,…> [falD,drgn,…]
const fs=require('fs'),path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
const F=process.argv[2].split(','),IDS=process.argv[3]?process.argv[3].split(','):Object.keys(SD.UN).filter(k=>SD.UN[k].g===5),H0=SD.HPC.h,UP=Math.log(Math.pow(SD.HPC.g,1/80));
// --x 1.6: 신화 피해를 그만큼 키워 시험(파일은 안 바뀜). --one: 재료를 쓴 직후만
const AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:+process.argv[i+1];};for(const k of IDS)SD.UN[k].s.d*=AG('--x',1);const MODE=process.argv.includes('--one')?[0]:[0,1];
const load=f=>SD.unpack(JSON.parse(fs.readFileSync(f)));
// 재료 빼기: 조합식의 등급·마릿수대로, 그 등급에서 가장 약한 것부터(없으면 바로 아래 등급)
function give(S,id,free){const rx=SD.RX.find(q=>q.r===id),u=SD.UN[id],use=[];
  for(const [n,g] of rx.m.slice().sort((a,b)=>b[1]-a[1]))for(let i=0;i<n;i++){let t=null;for(let h=g;h>=0&&!t;h--){const L=S.T.filter(t=>!SD.TK[t.k].dev&&!use.includes(t)&&SD.gOf(t)===h);if(u.big&&h===4)t=L.find(t=>t.sp===SD.MID);t=t||L.sort((a,b)=>SD.qOf(a)-SD.qOf(b))[0];}if(t)use.push(t);}
  if(!free)S.T=S.T.filter(t=>!use.includes(t));if(u.big)S.T=S.T.filter(t=>t.sp!==SD.MID);
  const rd=SD.roadOf(u.k,id),mid=S.T.reduce((a,t)=>[a[0]+t.x/S.T.length,a[1]+t.z/S.T.length],[0,0]);
  // 자리: 설 수 있는 칸 가운데 길이 사거리 안에 가장 많이 드는 곳
  const st=SD.stat(S,u.k,id),L=(u.big?[SD.SPOT[SD.MID]]:SD.SPOT).filter(q=>!SD.placeNo(S,u.k,u.big?SD.MID:q.i,null,id));if(!L.length)return null;
  const R=Math.max(3,st.R||4),val=q=>{let v=0;for(const l of SD.lanes(S.seed,S.w)){const r=SD.RT[l]||SD.RT[0];for(let s=0;s<r.L;s+=.6){const p=SD.pos(l,s);if(Math.hypot(p.x-q.x,p.z-q.z)<R)v++;}}return v-Math.hypot(q.x-mid[0],q.z-mid[1])*.01;};
  const b=L.map(q=>[val(q),q]).sort((a,b)=>b[0]-a[0])[0][1];
  S.T.push({id:'my',k:u.k,v:id,sp:u.big?SD.MID:b.i,x:b.x,z:b.z,paid:1,fr:0,cd:.3,f:0,hp:1,mh:1,tr:[],b:0,kp:0});return use.length;}
function hold(f,id,x,free){SD.HPC.h=H0*x;let S=load(f);if(id&&give(S,id,free)==null)return null;if(!SD.act(S,{t:'go'}))return null;for(let n=0;S.ph==='def'&&n<30*300;n++){SD.step(S);SD.take();}return S.ph!=='over';}
function most(f,id,free,ref){let a=ref?ref/3:.25,b=ref?ref*6:20;if(hold(f,id,a,free)===null)return NaN;for(let i=0;i<(ref?6:7);i++){const m=Math.sqrt(a*b);hold(f,id,m,free)?a=m:b=m;}return Math.sqrt(a*b);}
// 두 가지로 잼: 재료를 쓴 직후(자리가 빈 채), 그리고 재료 없이 그냥 얹었을 때(빈자리를 다시 채운 뒤에 가까움)
const wv=x=>(x>=0?'+':'')+x.toFixed(0);
for(const f of F){const c=most(f,null),o=[];for(const id of IDS)o.push(id+' '+MODE.map(k=>wv(Math.log(most(f,id,k,c)/c)/UP)).join('/'));console.log(path.basename(f),'그대로 '+c.toFixed(2)+'배까지 | 신화를 세우면 몇 웨이브 앞선 힘(재료 쓴 직후/얹기만):',o.join(' | '));}
