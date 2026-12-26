// 눈고개 수비대 난이도 시험: 봇이 여러 판을 끝까지 돌린다. node _ops/snowdef/bot.js [판 수] [0 서툼 | 1 보통 | 2 보통+장치] [시작 번호] [--wp 무기] [--still]
// 주인공은 가장 앞선 몹 옆으로 옮겨 다니며 싸움(--still: 처음 자리에 서 있음). --wp all: 다섯 무기를 차례로 견줌, --wp mix: 다섯 무기를 다 가지고 상황에 맞게 바꿔 듦, --solo: 타워 한 대와 주인공만
const path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
const N=+process.argv[2]||20,LV=process.argv[3]==null?1:+process.argv[3],S0=+process.argv[4]||1000,VERB=process.argv.includes('-v'),AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];},WPN=AG('--wp','ball'),STILL=process.argv.includes('--still'),MIX=WPN==='mix',SOLO=process.argv.includes('--solo');let HD=0,HN=0,LN=0,LD=0;
/* 무기 바꿔 들기: 나는 몹이 앞서면 새총, 뭉쳐 오면 블래스터, 성문 앞에 붙으면 글레이브, 나머지는 눈구슬 */
function swap(S){if(!MIX)return;const L=(S.ph==='def'?S.M:S.off.G.concat(S.off.B)).filter(m=>m.hp>0);let k='ball';if(S.ph==='def'){const fl=L.filter(m=>m.fly&&!(m.gr>0)).length,A=L.filter(m=>!m.fly);let c=0;A.forEach(a=>{const n=A.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<2.2).length;if(n>c)c=n;});if(fl&&fl*3>=A.length)k='sling';else if(c>=4)k='glaive';else if(c>=3)k='blaster';}SD.act(S,{t:'wp',k});}
const LOON=+AG('--loon',2);   /* --loon n: 열기구를 n 대까지 부름(0: 안 부름) */
const TRT=AG('--tr','').split(',').filter(Boolean);
let WPK='ball';const SKN={},OFFS=[];
AG('--set','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('='),[w,f]=k.split('.');SD.WP[w][f]=+v;});   /* 수치 바꿔 보기: --set glaive.r=2.2,glaive.d=16 */
function pick(S,W){ // 이번 웨이브 몹에 맞춰 살 타워 순서
  const c={};W.sum.forEach(s=>c[s.k]=(c[s.k]||0)+s.n*SD.MK[s.k].c);const w={peng:20,squ:22,beav:20,deer:8,racc:10,wal:10,ott:0,alp:5};
  const f=(k,q)=>(c[k]||0)*q/100;w.squ+=f('imp',30)+f('hare',10);w.beav+=f('imp',25)+f('hare',40);w.deer+=f('golem',40)+f('gnome',30)+f('yeti',30);w.peng+=f('owl',35)+f('spirit',30)+f('yeti',15);w.ott+=f('owl',15);w.racc+=f('hare',15)+f('ram',15);w.wal+=f('ram',25)+f('imp',8);w.squ+=f('owl',20);
  if(!SD.WP[S.h.wp].air&&c.owl){w.peng+=f('owl',45);w.squ+=f('owl',35);w.ott+=f('owl',10);}   /* 주인공이 나는 몹을 못 때리면 타워로 메움(시작 전에 몹이 보이므로) */
  Object.keys(w).forEach(k=>{if(SD.isOpen&&!SD.isOpen(S,k))delete w[k];});
  if(LV===0){Object.keys(w).forEach(k=>w[k]=1);}
  return w;
}
function score(s,W,R,air){let v=0;const rs={};W.sum.forEach(x=>{const f=SD.MK[x.k].fly;if(f&&!air)return;const r=x.r+(f?3:0);rs[r]=(rs[r]||0)+x.n*SD.MK[x.k].c;});for(const r in rs)SD.RT[r].p.forEach(p=>{if(Math.hypot(p[0]-s.x,p[1]-s.z)<R)v+=rs[r];});return v*(1+(s.z+30)/90);}
/* 주인공 옮기기: 0.4초마다 때릴 수 있는 몹 가운데 가장 앞선 것을 골라, 사거리의 70% 안으로 들어감(사람이 길을 눌러 옮기는 만큼만) */
function walk(S){swap(S);const W=SD.WP[S.h.wp],L=S.M.filter(m=>m.hp>0&&(W.air||!(m.fly&&!(m.gr>0))));if(!L.length)return;const pr=m=>SD.RT[m.r].L-m.s,R=W.r*2*.7;const m=L.reduce((a,b)=>pr(b)<pr(a)?b:a);
  const dx=S.h.x-m.x,dz=S.h.z-m.z,d=Math.hypot(dx,dz)||1;if(d<=R)return;SD.act(S,{t:'hero',x:m.x+dx/d*R,z:m.z+dz/d*R});}
const CBT={n:0,w:0};
/* 공격 때 2초 넘게 아무도 때리지 않는 시간을 모은 것(웨이브별 평균 초), 막판까지 간 횟수와 이긴 횟수 */
const QT={},offHp=S=>S.off?S.off.B.concat(S.off.G).reduce((a,b)=>a+Math.max(0,b.hp),0):0;
function run(seed){
  const S=SD.newRun(seed,{an:'fox',wp:MIX?'ball':WPK,own:Object.keys(SD.WP)});let n=0,log=[];
  while(S.ph!=='over'&&S.w<31){
    if(S.ph==='place'){
      const W=SD.waveOf(S.seed,S.w),w=pick(S,W),need=Math.min(12,3+S.w*.75);let have={},guard=0;
      const card=()=>{if(!SD.cards)return;for(const k in w){const c=SD.cards(S,k);if(c)SD.act(S,{t:'trait',k,c:TRT&&c.c.find(q=>TRT.includes(q))||c.c[Math.floor(Math.random()*c.c.length)]});}if(LV>0&&S.w>4&&S.ldg<3&&S.money>SD.LDG[S.ldg]+need*110)SD.act(S,{t:'lodge'});};
      const buyUp=()=>{const ks=Object.keys(w).sort((a,b)=>w[b]-w[a]).slice(0,4);for(const k of ks){const u=SD.up(S,k);if((u.l<3||SD.cards&&u.v&&u.l<5)&&S.money>SD.UPC[u.l]+need*120)SD.act(S,{t:'up',k});else if(u.l===3&&!u.v&&S.money>SD.VARC+need*120)SD.act(S,{t:'var',k,v:Math.random()<.5?'a':'b'});}};
      if(LV>0)for(let i=0;i<6;i++){buyUp();card();}
      const AL=+AG('--alp',-1);if(AL>=0)delete w.alp;   /* --alp n: 응원 타워를 n 마리까지, 공격 타워가 가장 많이 드는 자리에 */
      const cheer=()=>{if(!(AL>0)||SD.isOpen&&!SD.isOpen(S,'alp'))return;for(let i=0;i<AL;i++){const R=SD.stat(S,'alp').R,T=S.T.filter(t=>t.k!=='alp'&&!SD.TK[t.k].road);let b=3,bs=-1;SD.SPOT.forEach(q=>{if(q.road||S.T.some(t=>t.sp===q.i))return;const v=T.filter(t=>Math.hypot(t.x-q.x,t.z-q.z)<=R&&!S.T.some(o=>o.k==='alp'&&Math.hypot(o.x-t.x,o.z-t.z)<=R)).length;if(v>b){b=v;bs=q.i;}});if(bs<0)return;if(S.money<150&&S.T.length>4)SD.act(S,{t:'sell',id:S.T[S.T.length-1].id});if(S.money<150&&S.T.length>4)SD.act(S,{t:'sell',id:S.T[S.T.length-1].id});SD.act(S,{t:'place',k:'alp',sp:bs});}
        const u=SD.up(S,'alp');while(u.l<3&&S.money>400&&SD.act(S,{t:'up',k:'alp'}));if(u.l===3&&!u.v&&S.money>500)SD.act(S,{t:'var',k:'alp',v:'a'});};
      if(SOLO){if(!S.T.length){let b=0,bs=0;SD.SPOT.forEach(s=>{if(s.road)return;const v=score(s,W,3,1);if(v>b){b=v;bs=s.i;}});SD.act(S,{t:'place',k:'squ',sp:bs});}}
      else while(guard++<30){let bk=null,bv=0;for(const k in w){if(SD.TK[k].cost>S.money||SD.capOf&&SD.cnt(S,k)>=SD.capOf(S,k))continue;const v=w[k]/(1+(have[k]||0)*1.4)*(LV===0?Math.random():1);if(v>bv){bv=v;bk=k;}}if(!bk)break;
        const R=SD.stat(S,bk).R;let bs=-1,b=-1;SD.SPOT.forEach(s=>{if(!!s.road!==!!SD.TK[bk].road||S.T.some(t=>t.sp===s.i))return;const v=score(s,W,Math.max(R,3),SD.stat(S,bk).air||bk==='ott')*(LV===0?.3+Math.random():1);if(v>b){b=v;bs=s.i;}});
        if(bs<0){w[bk]=0;continue;}if(!SD.act(S,{t:'place',k:bk,sp:bs})){w[bk]=0;continue;}have[bk]=(have[bk]||0)+1;if(LV>0&&S.T.length>=need&&S.money<400&&S.w<6)break;}
      cheer();
      /* 수준 2: 열린 장치를 돌아가며 2~4개 놓고, 남는 돈으로 강화. 부엉이가 오면 요격 터렛부터 */
      if(LV===2&&S.w>3){const D=SD.DL.filter(k=>k!=='aa'&&SD.isOpen(S,k)),nD=S.w>9?4:2,L=[];for(let i=0;i<nD;i++)L.push(D[(S.w+i)%D.length]);if(W.sum.some(x=>SD.MK[x.k].fly))L[0]='aa';
        for(const k of L){let b=0,bs=-1;SD.SPOT.forEach(s=>{if(!s.road||S.T.some(t=>t.sp===s.i))return;const v=score(s,W,4,k==='aa');if(v>b){b=v;bs=s.i;}});if(bs>=0){while(S.money<SD.TK[k].cost&&S.T.length>4)SD.act(S,{t:'sell',id:S.T.filter(t=>!SD.TK[t.k].dev).pop().id});SD.act(S,{t:'place',k,sp:bs});}}
        S.T.forEach(t=>SD.TK[t.k].dev&&SD.act(S,{t:'dup',id:t.id}));}
      if(!SD.act(S,{t:'go'})){S.ph='over';S.why='돈 없음';break;}
      const c={};S.T.forEach(t=>c[t.k]=(c[t.k]||0)+1);log.push('w'+S.w+' '+JSON.stringify(c)+' $'+S.money);
    }else if(S.ph==='def'){if(!STILL&&n%12===0)walk(S);SD.step(S);n++;if(n>30*400){console.log('디펜스가 끝나지 않음',seed,S.w,S.M.length);process.exit(1);}if(S.ph!=='def'){log.push('  def '+S.t.toFixed(0)+'s '+(S.ph==='plan'?'gate '+S.last.gate.toFixed(0)+' base '+S.last.base.toFixed(0)+' +'+S.last.earn:'패배'));n=0;}}
    else if(S.ph==='plan'){if(LV>0)S.off.U.length&&0;if(LV>0&&!process.argv.includes('--straight')){const O=S.off,ob=O.B.filter(b=>SD.BK[b.k].obj).map(b=>b.id);for(let n=ob.length;n>0;n--){const p=ob.slice(0,n);if(SD.route(O,p).length<=14&&[0,1].every(g=>SD.act(S,{t:'pin',g,p})))break;}}if(LV>0&&S.w>=SD.LOONW&&LOON>0)for(let i=0;i<LOON;i++)if(S.money>SD.TK.loon.cost+(LOON>5?0:700))SD.act(S,{t:'loon',g:0});SD.act(S,{t:'goOff'});if(S.ph!=='off')throw 'goOff';}
    else if(S.ph==='off'){
      if(LV>0&&Math.round(S.t*30)%15===0){const O=S.off,L=O.U.filter(u=>u.hp>0);if(L.length){const near=O.B.filter(b=>b.hp>0).map(b=>({b,d:Math.min(...L.map(u=>Math.hypot(u.x-b.x,u.z-b.z)))})).sort((a,b)=>a.d-b.d)[0];
        if(near&&near.d<9){const f=L.sort((a,b)=>Math.hypot(a.x-near.b.x,a.z-near.b.z)-Math.hypot(b.x-near.b.x,b.z-near.b.z))[0];const use=(k,x,z)=>{if(ONLY!=null&&ONLY!==k)return;const i=SD.SK.findIndex(q=>q.k===k);if(SD.act(S,{t:'skill',i,x,z}))SKN[k]=(SKN[k]||0)+1;};
          if(ONLY!=='none'){if(L.some(u=>u.hp<u.mh*.6))use('guard',f.x,f.z);use('crack',near.b.x,near.b.z);if(['spire','cata','bolt','bell'].includes(near.b.k))use('sleep',near.b.x,near.b.z);use('rage',f.x,f.z+1.5);}}}}
      const q0=offHp(S);const w0=S.w,al=S.off.U.filter(u=>u.hp>0).length,lf=S.off.left;const hd=S.h.dn,LU=S.off.U.filter(u=>u.k==='loon');SD.step(S);{const Q=QT[w0]=QT[w0]||{n:0,t:0,q:0,m:0,c:0,ot:0};if(S.off&&S.ph==='off'){Q.t+=1/30;Q.c=offHp(S)<q0?0:Q.c+1/30;if(Q.c>=2)Q.q+=Q.c<2.03?2:1/30;Q.m=Math.max(Q.m,Q.c);if(S.off.ot)Q.o=1;}else{Q.n++;Q.c=0;if(Q.o){Q.ot++;Q.o=0;if(S.ph!=='over')Q.ow=(Q.ow||0)+1;}}}if(!hd&&S.h.dn&&S.ph!=='place')HD++;if(S.ph!=='off'){HN++;if(LU.length){LN+=LU.length;LD+=LU.filter(u=>u.hp<=0).length;}}if(S.ph!=='off')OFFS.push([w0,200-lf,S.ph==='over'?0:1]);if(S.ph!=='off')log.push('  off '+(200-lf).toFixed(0)+'s 남은 '+al+(S.ph==='over'?' 패배 건물 '+S.off.B.filter(b=>b.hp>0).map(b=>b.k):' +'+S.last.earn));
      if(Math.random()<.002){const j=SD.pack(S),k=SD.unpack(j);if(!k)throw 'pack';}
    }
    const e=SD.take();
    for(const m of S.M.concat(S.T,S.off?S.off.U:[]))if(!isFinite(m.x)||!isFinite(m.hp)||!isFinite(m.z))throw new Error('NaN '+JSON.stringify(m));
  }
  if(VERB)console.log(log.join('\n'));
  CBT.n++;CBT.w+=S.w;for(const k in S.st.cb||{})CBT[k]=(CBT[k]||0)+S.st.cb[k];
  return {w:SD.cleared(S),why:S.why,play:S.play};
}
const ONLY=AG('--sk',null);
for(const w of MIX?['mix']:WPN==='all'?Object.keys(SD.WP):[WPN]){WPK=w;const r=[],why={};for(let i=0;i<N;i++){const q=run(S0+i*37);r.push(q.w);why[q.why]=(why[q.why]||0)+1;if(VERB)console.log('=> ',q);}
r.sort((a,b)=>a-b);console.log(w,'수준',LV,'깬 웨이브: 최소',r[0],'가운데',r[r.length>>1],'최대',r[r.length-1],JSON.stringify(why),r.join(' '));}

console.log('연계(판 '+CBT.n+', 웨이브 '+CBT.w+')',Object.keys(SD.CB||{}).map(k=>SD.CB[k].n+' '+((CBT[k]||0)/Math.max(1,CBT.w)).toFixed(1)).join(', '),'(웨이브마다)');
const av=(L,f)=>(L.reduce((a,b)=>a+f(b),0)/Math.max(1,L.length));console.log('공격',OFFS.length,'이긴 비율',av(OFFS,q=>q[2]).toFixed(2),'평균 시간',av(OFFS,q=>q[1]).toFixed(0),'가장 긴',Math.max(...OFFS.map(q=>q[1])).toFixed(0),'기술',JSON.stringify(SKN),'주인공이 쓰러진 공격',HD+'/'+HN,'열기구',LN,'떨어짐',LD);
if(process.argv.includes('--quiet'))console.log(Object.keys(QT).map(w=>{const q=QT[w];return 'w'+w+' 공격 '+(q.t/q.n).toFixed(0)+'초, 안 때림 '+(q.q/q.n).toFixed(0)+'초(길게 '+q.m.toFixed(0)+')'+(q.ot?', 막판 '+q.ot+'번 가운데 이김 '+(q.ow||0):'')+' /'+q.n;}).join('\n'));
