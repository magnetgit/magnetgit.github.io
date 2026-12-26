// 눈고개 수비대: 같은 부대로 공격만 되풀이해 열기구 한 대의 값어치를 잰다. node _ops/snowdef/loon.js [판 수]  (LOON=값 바꿔 보기: LOON=hp=300,d=30)
const SD=require('../../pv3-f50e67874c58/snowdef/engine.js'),N=+process.argv[2]||12;
(process.env.LOON||'').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.TK.loon[k]=+v;});
const SQ=['peng','peng','squ','squ','beav','wal','deer','racc','alp','ott'];
function one(w,seed,nl,extra){const S=SD.newRun(seed,{an:'fox',wp:'ball'});S.w=w;S.money=99999;const l=w<13?2:3;SQ.forEach(k=>S.up[k]={l,v:l>2?'a':'',tr:[],rr:[]});const G=SD.SPOT.filter(q=>!q.road),R=SD.SPOT.filter(q=>q.road);S.ldg=3;let i=0;
  SQ.concat(extra||[]).forEach(k=>SD.act(S,{t:'place',k,sp:(k==='wal'?R[0]:G[i++]).i}));SD.act(S,{t:'go'});S.Q=[];S.M=[];SD.step(S);if(S.ph!=='plan')throw S.ph;for(let j=0;j<nl;j++)SD.act(S,{t:'loon',g:0});
  SD.act(S,{t:'goOff'});let n=0,al=0,ld=0,t=0;while(S.ph==='off'&&n++<7000){al=S.off.U.filter(u=>u.hp>0&&u.k!=='loon').length;ld=S.off.U.filter(u=>u.hp<=0&&u.k==='loon').length;t=200-S.off.left;SD.step(S);SD.take();}return [S.ph!=='over',t,al,ld];}
const WS=(process.env.W||'10,13,16,20').split(',').map(Number),ON=process.env.ONLY;
for(const w of WS)for(const [n,nl,x] of [['없음',0],['열기구 1',1],['열기구 2',2],['비버 1',0,['beav']],['펭귄 2',0,['peng','peng']]].filter(q=>!ON||q[1])){let W=0,T=0,A=0,D=0;for(let i=0;i<N;i++){const r=one(w,900+i*7,nl,x);W+=r[0];T+=r[1];A+=r[2];D+=r[3];}console.log(w+'웨이브',n.padEnd(6),'이김',(W/N).toFixed(2),'시간',(T/N).toFixed(0),'남은 부대',(A/N).toFixed(1),'떨어진 열기구',(D/N).toFixed(1));}
