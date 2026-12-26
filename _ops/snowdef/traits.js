// 특성 카드 세기 재기: 같은 배치, 같은 몹에서 카드만 바꿔 몇 웨이브까지 막는지를 견줌(판 여럿의 평균).
//   node _ops/snowdef/traits.js [타워|all] [--combo] [--seeds 6]
// 카드 없음(-)을 기준으로 한 장씩, --combo 면 갈래마다 석 장 조합까지 재서 센 것부터 보여 줌
const path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
const AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];},K=process.argv[2]||'all',NS=+AG('--seeds',5),CB=process.argv.includes('--combo');
const BASE=[['peng',6],['peng',14],['squ',4],['squ',11],['beav',5],['beav',16],['wal',24],['wal',31]],MORE={road:[29,34,22],pad:[7,13,1]};
function one(k,v,tr,seed,w){
  const S=SD.newRun(seed);S.w=w;S.money=1e6;S.ldg=3;for(const q of SD.TL)SD.up(S,q).l=3;const u=SD.up(S,k);u.v=v;u.tr=tr.slice();
  S.w=9;for(const [q,sp] of BASE)SD.act(S,{t:'place',k:q,sp});for(const sp of MORE[SD.TK[k].road?'road':'pad'])if(!SD.act(S,{t:'place',k,sp}))throw k+sp;
  S.w=w;const tot=SD.waveOf(seed,w).Q.reduce((a,q)=>a+SD.MK[q.k].c,0);SD.act(S,{t:'go'});let n=0;while(S.ph==='def'&&n++<12000){SD.step(S);SD.take();}if(n>=12000)throw 'stuck '+k+tr;
  if(S.ph!=='over')return 1;return -S.Q.concat(S.M).reduce((a,m)=>a+SD.MK[m.k].c*(m.mh?m.hp/m.mh:1),0)/tot;}
function val(k,v,tr){let s=0;for(let i=0;i<NS;i++){let w=9;for(;w<31;w++){const q=one(k,v,tr,4000+i*53,w);if(q<1){s+=w+q;break;}}if(w===31)s+=31;}return s/NS;}   /* 못 막은 웨이브는 잡은 만큼 더함 */
for(const k of K==='all'?SD.TL:[K])for(const v of ['a','b']){
  const P=Object.keys(SD.TR[k]).filter(t=>!SD.TR[k][t].v||SD.TR[k][t].v===v),b=val(k,v,[]),o=P.map(t=>[SD.TR[k][t].n,val(k,v,[t])-b,t]).sort((a,b)=>b[1]-a[1]);
  console.log(k+v,'기준',b.toFixed(1),o.map(q=>q[0]+(q[1]>=0?' +':' ')+q[1].toFixed(1)).join(' · '));
  if(CB){const c=[];for(let i=0;i<P.length;i++)for(let j=0;j<i;j++)for(let l=0;l<j;l++)c.push([P[i],P[j],P[l]]);const r=c.map(q=>[q,val(k,v,q)-b]).sort((a,b)=>b[1]-a[1]);console.log('   센 조합',r.slice(0,3).map(q=>q[0].map(t=>SD.TR[k][t].n).join('+')+' +'+q[1].toFixed(1)).join(' / '),'| 가운데',r[r.length>>1][1].toFixed(1),'약한',r[r.length-1][1].toFixed(1));}
}
