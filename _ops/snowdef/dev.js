// 도로 장치 하나의 값어치: 같은 타워 무리에 장치 하나(또는 같은 값의 타워)를 더했을 때 막은 비율과 남은 체력. node _ops/snowdef/dev.js [판 수] [웨이브,…]   DEV="roll.d=30,roll.u.d=40,net.hold=4" 로 수치 바꿔 보기, ONLY=roll,net
const path=require('path'),SD=require(path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js')),N=+process.argv[2]||16,WS=(process.argv[3]||'4,8,12,16').split(',').map(Number);
(process.env.DEV||'').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('='),p=k.split('.'),f=p.pop();let o=SD.TK[p[0]];if(p[1])o=o[p[1]];o[f]=+v;});
const CASE=[['없음'],['다람쥐',{k:'squ'}],['펭귄',{k:'peng'}]];SD.DL.forEach(k=>{CASE.push([SD.TK[k].n,{k}]);CASE.push([SD.TK[k].u.n,{k,u:1}]);});
const on=process.env.ONLY&&process.env.ONLY.split(',');
function score(s,W,R,air,gnd){let v=0;const rs={};W.sum.forEach(x=>{const f=SD.MK[x.k].fly;if(f?!air:!gnd)return;const r=x.r+(f?3:0);rs[r]=(rs[r]||0)+x.n*SD.MK[x.k].c;});for(const r in rs)SD.RT[r].p.forEach(p=>{if(Math.hypot(p[0]-s.x,p[1]-s.z)<R)v+=rs[r];});return v*(1+(s.z+30)/90);}
/* 수치 h: 웨이브마다 기본 무리가 반쯤 막는 세기로 몹 체력을 맞춘 뒤 견줌 */
function game(seed,w,add,hx){const S=SD.newRun(seed,{an:'fox',wp:'ball'});S.w=w;const lv=Math.min(3,Math.floor(w/4));SD.TL.forEach(k=>{S.up[k]={l:lv,v:lv>2?'a':'',tr:[],rr:[]};});S.money=99999;
  const W=SD.waveOf(S.seed,w),put=(k)=>{const t=SD.TK[k];let b=-1,bs=-1;SD.SPOT.forEach(s=>{if(!!s.road!==!!t.road||S.T.some(q=>q.sp===s.i))return;const s_=SD.stat(S,k),v=score(s,W,t.dev&&k!=='aa'?3:s_.R,s_.air,k==='aa'?0:1);if(v>b){b=v;bs=s.i;}});if(bs<0||!SD.act(S,{t:'place',k,sp:bs}))return null;return S.T[S.T.length-1];};
  ['squ','peng','beav','squ','peng','deer','beav','racc'].slice(0,3+(w>>1)).forEach(k=>SD.isOpen(S,k)&&put(k));
  if(add){const m=SD.OPEN[add.k];const t=put(add.k);if(t&&add.u){SD.act(S,{t:'dup',id:t.id});}}
  SD.act(S,{t:'go'});S.hm*=hx;let n=0;while(S.ph==='def'&&n++<30*300){if(n%12===0){const L=S.M.filter(m=>m.hp>0);if(L.length){const m=L.reduce((a,b)=>SD.RT[b.r].L-b.s<SD.RT[a.r].L-a.s?b:a);SD.act(S,{t:'hero',x:m.x,z:m.z+5});}}SD.step(S);}SD.take();
  return S.ph==='plan'?[1,(S.last.gate/SD.GATEHP+S.last.base/SD.BASEHP)/2]:[0,0];}
for(const w of WS){let hx=1;for(let k=0,st=.6;k<7;k++,st*=.65){let a=0;for(let i=0;i<N;i++)a+=game(900+i*31,w,null,hx)[1];a/=N;hx*=a>.5?1+st:1/(1+st);}
  console.log(w+'웨이브 (몹 체력 ×'+hx.toFixed(2)+')');for(const [n,a] of CASE){if(on&&a&&!on.includes(a.k)||a&&!SD.isOpen({w},a.k))continue;let x=0,y=0;for(let i=0;i<N;i++){const r=game(900+i*31,w,a,hx);x+=r[0];y+=r[1];}console.log('  '+n.padEnd(8),(a?SD.TK[a.k].cost+(a.u?SD.TK[a.k].uc:0):0)+'골드','막음',(x/N).toFixed(2),'남은 체력',(y/N).toFixed(2));}}
