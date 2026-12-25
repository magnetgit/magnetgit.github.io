// 눈고개 수비대 난이도 시험: 봇이 여러 판을 끝까지 돌린다. node _ops/snowdef/bot.js [판 수] [0 서툼 | 1 보통 | 2 보통+장치] [시작 번호]
const path=require('path'),SD=require(path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
const N=+process.argv[2]||20,LV=process.argv[3]==null?1:+process.argv[3],S0=+process.argv[4]||1000,VERB=process.argv.includes('-v');
function pick(S,W){ // 이번 웨이브 몹에 맞춰 살 타워 순서
  const c={};W.sum.forEach(s=>c[s.k]=(c[s.k]||0)+s.n*SD.MK[s.k].c);const w={peng:20,squ:22,beav:20,deer:8,racc:10,wal:10,ott:0,alp:5};
  const f=(k,q)=>(c[k]||0)*q/100;w.squ+=f('imp',30)+f('hare',10);w.beav+=f('imp',25)+f('hare',40);w.deer+=f('golem',40)+f('gnome',30)+f('yeti',30);w.peng+=f('owl',35)+f('spirit',30)+f('yeti',15);w.ott+=f('owl',15);w.racc+=f('hare',15)+f('ram',15);w.wal+=f('ram',25)+f('imp',8);w.squ+=f('owl',20);
  if(LV===0){Object.keys(w).forEach(k=>w[k]=1);}
  return w;
}
function score(s,W,R){let v=0;const rs={};W.sum.forEach(x=>rs[x.r]=(rs[x.r]||0)+x.n*SD.MK[x.k].c);for(const r in rs)SD.RT[r].p.forEach(p=>{if(Math.hypot(p[0]-s.x,p[1]-s.z)<R)v+=rs[r];});return v*(1+(s.z+30)/90);}
function run(seed){
  const S=SD.newRun(seed);let n=0,log=[];
  while(S.ph!=='over'&&S.w<31){
    if(S.ph==='place'){
      const W=SD.waveOf(S.seed,S.w),w=pick(S,W),need=Math.min(12,3+S.w*.75);let have={},guard=0;
      const buyUp=()=>{const ks=Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,4);for(const k of ks){const u=SD.up(S,k);if(u.l<3&&S.money>SD.UPC[u.l]+need*120)SD.act(S,{t:'up',k});else if(u.l===3&&!u.v&&S.money>SD.VARC+need*120)SD.act(S,{t:'var',k,v:Math.random()<.5?'a':'b'});}};
      if(LV>0)for(let i=0;i<6;i++)buyUp();
      while(guard++<30){let bk=null,bv=0;for(const k in w){if(SD.TK[k].cost>S.money)continue;const v=w[k]/(1+(have[k]||0)*1.4)*(LV===0?Math.random():1);if(v>bv){bv=v;bk=k;}}if(!bk)break;
        const R=SD.stat(S,bk).R;let bs=-1,b=-1;SD.SPOT.forEach(s=>{if(!!s.road!==!!SD.TK[bk].road||S.T.some(t=>t.sp===s.i))return;const v=score(s,W,Math.max(R,3))*(LV===0?.3+Math.random():1);if(v>b){b=v;bs=s.i;}});
        if(bs<0){w[bk]=0;continue;}if(!SD.act(S,{t:'place',k:bk,sp:bs})){w[bk]=0;continue;}have[bk]=(have[bk]||0)+1;if(LV>0&&S.T.length>=need&&S.money<400&&S.w<6)break;}
      if(LV===2&&S.w>3)for(const k of ['flame','log','flame','log'].slice(0,S.w>9?4:2)){let b=0,bs=-1;SD.SPOT.forEach(s=>{if(!s.road||S.T.some(t=>t.sp===s.i))return;const v=score(s,W,4);if(v>b){b=v;bs=s.i;}});if(bs>=0){while(S.money<SD.TK[k].cost&&S.T.length>4)SD.act(S,{t:'sell',id:S.T.filter(t=>!SD.TK[t.k].dev).pop().id});SD.act(S,{t:'place',k,sp:bs});}}
      if(!SD.act(S,{t:'go'})){S.ph='over';S.why='돈 없음';break;}
      const c={};S.T.forEach(t=>c[t.k]=(c[t.k]||0)+1);log.push('w'+S.w+' '+JSON.stringify(c)+' $'+S.money);
    }else if(S.ph==='def'){SD.step(S);n++;if(n>30*400){console.log('디펜스가 끝나지 않음',seed,S.w,S.M.length);process.exit(1);}if(S.ph!=='def'){log.push('  def '+S.t.toFixed(0)+'s '+(S.ph==='plan'?'gate '+S.last.gate.toFixed(0)+' base '+S.last.base.toFixed(0)+' +'+S.last.earn:'패배'));n=0;}}
    else if(S.ph==='plan'){if(LV>0)S.off.U.length&&0;SD.act(S,{t:'goOff'});S._t0=S.off.left;}
    else if(S.ph==='off'){
      if(LV>0&&Math.round(S.t*30)%15===0){const O=S.off,L=O.U.filter(u=>u.hp>0);if(L.length){const near=O.B.filter(b=>b.hp>0).map(b=>({b,d:Math.min(...L.map(u=>Math.hypot(u.x-b.x,u.z-b.z)))})).sort((a,b)=>a.d-b.d)[0];
        if(near&&near.d<9){const f=L.sort((a,b)=>Math.hypot(a.x-near.b.x,a.z-near.b.z)-Math.hypot(b.x-near.b.x,b.z-near.b.z))[0];if(L.some(u=>u.hp<u.mh*.6))SD.act(S,{t:'skill',i:0,x:f.x,z:f.z});SD.act(S,{t:'skill',i:1,x:f.x,z:f.z+1.5});SD.act(S,{t:'skill',i:2,x:near.b.x,z:near.b.z});if(['spire','cata','bolt'].includes(near.b.k))SD.act(S,{t:'skill',i:3,x:near.b.x,z:near.b.z});}}}
      const w0=S.w,al=S.off.U.filter(u=>u.hp>0).length,lf=S.off.left;SD.step(S);if(S.ph!=='off')log.push('  off '+(200-lf).toFixed(0)+'s 남은 '+al+(S.ph==='over'?' 패배 건물 '+S.off.B.filter(b=>b.hp>0).map(b=>b.k):' +'+S.last.earn));
      if(Math.random()<.002){const j=SD.pack(S),k=SD.unpack(j);if(!k)throw 'pack';}
    }
    const e=SD.take();
    for(const m of S.M.concat(S.T,S.off?S.off.U:[]))if(!isFinite(m.x)||!isFinite(m.hp)||!isFinite(m.z))throw new Error('NaN '+JSON.stringify(m));
  }
  if(VERB)console.log(log.join('\n'));
  return {w:SD.cleared(S),why:S.why,play:S.play};
}
const r=[],why={};for(let i=0;i<N;i++){const q=run(S0+i*37);r.push(q.w);why[q.why]=(why[q.why]||0)+1;if(VERB)console.log('=> ',q);}
r.sort((a,b)=>a-b);console.log('수준',LV,'깬 웨이브: 최소',r[0],'가운데',r[r.length>>1],'최대',r[r.length-1],JSON.stringify(why),r.join(' '));
