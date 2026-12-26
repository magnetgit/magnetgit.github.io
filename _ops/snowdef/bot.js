// 눈고개 수비대 난이도 시험: 봇이 여러 판을 끝까지 돌린다. node _ops/snowdef/bot.js [판 수] [0 서툼 | 1 보통 | 2 보통+장치] [시작 번호] [--wp 무기] [--still]
// 주인공은 가장 앞선 몹 옆으로 옮겨 다니며 싸움(--still: 처음 자리에 서 있음). --wp all: 다섯 무기를 차례로 견줌, --wp mix: 다섯 무기를 다 가지고 상황에 맞게 바꿔 듦, --solo: 타워 한 대와 주인공만
const path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
/* 전투 중 옮기기: 둘레가 빈 타워를, 성문에 가장 다가온 무리가 곧 지날 빈자리로 */
// --nohsk: 방어 때 주인공 기술을 안 씀
const HSK=!process.argv.includes('--nohsk'),HSU={n:0};
function hsk(S){if(!SD.hsNo||SD.hsNo(S))return;const H=SD.HS[S.h.wp],L=S.M.filter(m=>m.hp>0);if(!L.length)return;const v=q=>L.filter(m=>Math.hypot(m.x-q.x,m.z-q.z)<H.r*SD.C).reduce((s,m)=>s+Math.min(m.hp,60*S.hm)+(m.cs?300*S.hm:0),0);let b=null,bv=0;for(const q of L){const s=v(q);if(s>bv){bv=s;b=q;}}
  if(bv>(LV===0?20:110)*S.hm*(S.hw>85?.4:1)&&SD.act(S,{t:'hskill',x:b.x,z:b.z}))HSU.n++;}
const SHF=process.argv.includes('--shift');
function shiftB(S){const G=S.M.filter(m=>m.hp>0);if(!G.length)return;for(const t of S.T){if(SD.shiftNo(S,t)||/^(wal|alp|ott)$/.test(t.k))continue;const s=SD.sOf(S,t);if(G.some(m=>Math.hypot(m.x-t.x,m.z-t.z)<s.R+2))continue;
  const L=G.slice().sort((a,b)=>b.s-a.s)[0],Q=SD.pos(L.r,L.s+7);let b=null,bd=s.R*.8;SD.SPOT.forEach(q=>{if(q.road||SD.placeNo(S,t.k,q.i,t.id))return;const d=Math.hypot(q.x-Q.x,q.z-Q.z);if(d<bd){bd=d;b=q;}});if(b){SD.act(S,{t:'shift',id:t.id,sp:b.i});return;}}}
/* --boss: 보스마다 만난 수, 지킨 수, 버틴 시간, 특별 공격과 막아 낸 수, 멈춘 타워 수. --upto n: n 웨이브까지만 */
const BS=process.argv.includes('--boss'),BT={};let BC=null;
function bossLog(S){const b=SD.bossOf(S.seed,S.w),e=SD.take();if(!b)return;const o=BT[b.k]=BT[b.k]||{met:0,won:0,sec:0,gate:0};if(BC!==S.seed+':'+S.w){BC=S.seed+':'+S.w;o.met++;}if(S.M.some(m=>m.k===b.k&&m.hp>0))o.sec+=SD.DT;if(S.ph!=='over'){o.won++;o.gate+=S.last.gate;}
  e.forEach(x=>{let k=x.e==='bcast'?'예고 '+x.k:x.e==='bopen'?'약점 '+x.why:x.e==='numb'?'멈춤 '+x.k:x.e==='drag'?'느려짐':x.e==='bland'?'성공 '+x.k:'';if(k)o[k]=(o[k]||0)+1;});}
if(BS)process.on('exit',()=>Object.keys(BT).forEach(k=>{const o=BT[k];o.sec=+(o.sec/o.met).toFixed(1);o.gate=Math.round(o.gate/Math.max(1,o.won));console.log('보스',k,JSON.stringify(o).replace(/"/g,''));}));
// --ban k: k 타워를 안 쓰는 봇, --ww: 웨이브마다 남은 성문·산장 체력, 걸린 시간, 몹이 길을 얼마나 왔나과 막은 비율
// --spx 2:2.4,4:1.5: 새 타워 웨이브의 몹 배수를 바꿔 보기
(i=>i<0||process.argv[i+1].split(',').forEach(q=>{const [w,x]=q.split(':');SD.SPOTW[w].x=+x;}))(process.argv.indexOf('--spx'));
const BAN=(i=>i<0?'':process.argv[i+1])(process.argv.indexOf('--ban')),WW={},WP={};
const N=+process.argv[2]||20,LV=process.argv[3]==null?1:+process.argv[3],S0=+process.argv[4]||1000,VERB=process.argv.includes('-v'),AG=(k,d)=>{const i=process.argv.indexOf(k);return i<0?d:process.argv[i+1];},WPN=AG('--wp','ball'),STILL=process.argv.includes('--still'),MIX=WPN==='mix',SOLO=process.argv.includes('--solo');let HD=0,HN=0,LN=0,LD=0;
/* 무기 바꿔 들기: 나는 몹이 앞서면 새총, 뭉쳐 오면 블래스터, 성문 앞에 붙으면 글레이브, 나머지는 눈구슬 */
function swap(S){if(!MIX)return;const L=(S.ph==='def'?S.M:S.off.G.concat(S.off.B)).filter(m=>m.hp>0);let k='ball';if(S.ph==='def'){const fl=L.filter(m=>m.fly&&!(m.gr>0)).length,A=L.filter(m=>!m.fly);let c=0;A.forEach(a=>{const n=A.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<2.2).length;if(n>c)c=n;});if(fl&&fl*3>=A.length)k='sling';else if(c>=4)k='glaive';else if(c>=3)k='blaster';}SD.act(S,{t:'wp',k});}
const LOON=+AG('--loon',2);   /* --loon n: 열기구를 n 대까지 부름(0: 안 부름) */
const TRT=AG('--tr','').split(',').filter(Boolean);
AG('--gr','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.GR[k]=+v;});AG('--mg','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.MGD[k]=+v;});   /* 세기 바꿔 보기 */
let WPK='ball';const SKN={},OFFS=[];
AG('--set','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('='),[w,f]=k.split('.');SD.WP[w][f]=+v;});   /* 수치 바꿔 보기: --set glaive.r=2.2,glaive.d=16 */
function pick(S,W){ // 이번 웨이브 몹에 맞춰 살 타워 순서
  const c={};W.sum.forEach(s=>c[s.k]=(c[s.k]||0)+s.n*SD.MK[s.k].c);const w={peng:20,squ:22,beav:20,deer:8,racc:10,wal:10,ott:0,alp:5};
  const f=(k,q)=>(c[k]||0)*q/100;w.squ+=f('imp',30)+f('hare',10);w.beav+=f('imp',25)+f('hare',40);w.deer+=f('golem',40)+f('gnome',30)+f('yeti',30);w.peng+=f('owl',35)+f('spirit',30)+f('yeti',15);w.ott+=f('owl',15);w.racc+=f('hare',15)+f('ram',15);w.wal+=f('ram',25)+f('imp',8);w.squ+=f('owl',20);
  if(!SD.WP[S.h.wp].air&&c.owl){w.peng+=f('owl',45);w.squ+=f('owl',35);w.ott+=f('owl',10);}   /* 주인공이 나는 몹을 못 때리면 타워로 메움(시작 전에 몹이 보이므로) */
  Object.keys(w).forEach(k=>{if(SD.isOpen&&!SD.isOpen(S,k))delete w[k];});
  if(BAN)delete w[BAN];
  if(LV===0){Object.keys(w).forEach(k=>w[k]=1);}
  return w;
}
function score(s,W,R,air){let v=0;const rs={};W.sum.forEach(x=>{const f=SD.MK[x.k].fly;if(f&&!air)return;const r=x.r+(f?SD.NR:0);rs[r]=(rs[r]||0)+x.n*SD.MK[x.k].c;});for(const r in rs)SD.RT[r].p.forEach(p=>{if(Math.hypot(p[0]-s.x,p[1]-s.z)<R)v+=rs[r];});return v*(1+(s.z+30)/90);}
/* 주인공 옮기기: 0.4초마다 때릴 수 있는 몹 가운데 가장 앞선 것을 골라, 사거리의 70% 안으로 들어감(사람이 길을 눌러 옮기는 만큼만) */
function walk(S){swap(S);const W=SD.WP[S.h.wp],L=S.M.filter(m=>m.hp>0&&(W.air||!(m.fly&&!(m.gr>0))));if(!L.length)return;const pr=m=>SD.RT[m.r].L-m.s,R=W.r*2*.7;const m=L.reduce((a,b)=>pr(b)<pr(a)?b:a);
  const dx=S.h.x-m.x,dz=S.h.z-m.z,d=Math.hypot(dx,dz)||1;if(d<=R)return;SD.act(S,{t:'hero',x:m.x+dx/d*R,z:m.z+dz/d*R});}
const CBT={n:0,w:0},MM={},TW={};
/* 공격 때 2초 넘게 아무도 때리지 않는 시간을 모은 것(웨이브별 평균 초), 막판까지 간 횟수와 이긴 횟수 */
const QT={},offHp=S=>S.off?S.off.B.concat(S.off.G).reduce((a,b)=>a+Math.max(0,b.hp),0):0;
/* --cal: 공격 때마다 부대를 무작위로 덜어 여러 번 싸워 보고 전투력 비와 이긴 비율을 모음 */
const CAL=process.argv.includes('--cal'),CL=[];
function offBot(S){if(LV>0&&Math.round(S.t*30)%15===0){const O=S.off,L=O.U.filter(u=>u.hp>0);if(L.length){const near=O.B.filter(b=>b.hp>0).map(b=>({b,d:Math.min(...L.map(u=>Math.hypot(u.x-b.x,u.z-b.z)))})).sort((a,b)=>a.d-b.d)[0];if(near&&near.d<9){const f=L.sort((a,b)=>Math.hypot(a.x-near.b.x,a.z-near.b.z)-Math.hypot(b.x-near.b.x,b.z-near.b.z))[0];const use=(k,x,z)=>SD.act(S,{t:'skill',i:SD.SK.findIndex(q=>q.k===k),x,z});if(L.some(u=>u.hp<u.mh*.6))use('guard',f.x,f.z);use('crack',near.b.x,near.b.z);if(['spire','cata','bolt','bell'].includes(near.b.k))use('sleep',near.b.x,near.b.z);use('rage',f.x,f.z+1.5);}}}}
function calib(S0){const w=S0.w;for(let i=0;i<6;i++){const S=SD.unpack(SD.pack(S0)),keep=.12+.88*Math.random();S.off.U=S.off.U.filter(()=>Math.random()<keep);if(!S.off.U.length)continue;const p=SD.power(S,S.off.U),f=SD.foePower(S.seed,S.w);SD.act(S,{t:'goOff'});let n=0;while(S.ph==='off'&&n++<30*400){offBot(S);SD.step(S);}SD.take();CL.push([w,p,f,S.ph==='over'?0:1]);}}
function run(seed){
  const S=SD.newRun(seed,{an:'fox',wp:MIX?'ball':WPK,own:Object.keys(SD.WP)});let n=0,log=[];
  while(S.ph!=='over'&&S.w<+AG('--upto',30)+1){
    if(S.ph==='place'){
      const W=SD.waveOf(S.seed,S.w),w=pick(S,W),need=Math.min(12,3+S.w*.75);let have={},guard=0;
      (MM[S.w]=MM[S.w]||[]).push(S.money);
      /* 놓은 타워는 남으므로 웨이브마다 하는 일: 장치 고치기 → 자리 옮기기 → 공용 강화·카드 → 새 타워와 합치기.
         --mrg never 합치지 않음 | cap 마릿수가 차면(기본) | asap 둘이 되면 바로. --nosup 공용 강화를 안 함 */
      const DRW=!process.argv.includes('--nodraw'),MRG=AG('--mrg','cap'),AL=+AG('--alp',-1);if(AL>=0)delete w.alp;
      S.T.forEach(t=>{have[t.k]=(have[t.k]||0)+(t.v?1.6:1);if(SD.fixCost(t)>0&&S.money>SD.fixCost(t)+60)SD.act(S,{t:'fix',id:t.id});});
      const kk=k=>SD.stat(S,k),spot=(k,not)=>{const st=kk(k),ar=st.air||k==='ott';let bs=-1,b=-1,cur=0;SD.SPOT.forEach(s=>{if(k==='wal'?!s.road:!!s.road!==(SD.TK[k].road===1))return;const own=not&&S.T.some(t=>t.id===not&&t.sp===s.i);if(!own&&SD.placeNo(S,k,s.i,not))return;const v=score(s,W,Math.max(st.R,3),ar)*(LV===0?.3+Math.random():1);if(own)cur=v;if(v>b){b=v;bs=s.i;}});return {sp:bs,v:b,cur};};
      if(LV>0)S.T.slice().forEach(t=>{if(SD.TK[t.k].dev||t.k==='alp')return;const q=spot(t.k,t.id);if(q.sp>=0&&q.sp!==t.sp&&q.v>q.cur*1.25)SD.act(S,{t:'move',id:t.id,sp:q.sp});});
      const units=()=>S.T.reduce((a,t)=>a+(SD.TK[t.k].dev?0:t.paid/90),0);
      const buyUp=()=>{if(process.argv.includes('--nosup'))return;for(const k of ['a','s','r']){const c=SD.SUP[k].c[S.sup[k]];if(c&&S.money>=c&&(c<=4.5*units()*(k==='r'?1.6:1)*(LV===0?.5:1)||S.money>c+900))SD.act(S,{t:'sup',k});}};
      const vr=k=>{const c=S.T.filter(t=>t.k===k);const a=c.filter(t=>t.v==='a').length,b=c.filter(t=>t.v==='b').length;const lo=v=>c.some(t=>t.v===v&&(t.b||0)<3);if(LV>0&&SD.heads(S)>=SD.capU(S.w)-3&&lo('a')!==lo('b'))return lo('a')?'a':'b';return AG('--v','')||(k==='wal'||k==='alp'?'a':a<b?'a':b<a?'b':Math.random()<.5?'a':'b');};
      const merge=k=>{const L=S.T.filter(t=>t.k===k&&!t.v);return L.length>1&&SD.act(S,{t:'merge',id:L[1].id,to:L[0].id,r:k+'_'+vr(k)});};
      /* 자리가 차면: 같은 기본 둘 → 같은 상위 둘(힘 보태기). 힘을 덜 보탠 것부터 */
      const room=()=>{if(MRG==='never')return false;for(const k of Object.keys(w).concat('alp'))if(merge(k))return true;const U=S.T.filter(t=>t.v).sort((a,b)=>(a.b||0)-(b.b||0));for(const a of U)for(const b of U)if(a!==b&&SD.keyOf(a)===SD.keyOf(b)&&(b.b||0)+(a.b||0)<3&&SD.act(S,{t:'merge',id:a.id,to:b.id,r:SD.keyOf(b)}))return true;
        /* 짝이 하나도 없고 돈이 많이 남으면 힘을 덜 보탠 것 하나를 팔아 자리를 냄 */
        if(LV>0&&S.money>500){const t=U.find(t=>!t.b&&U.filter(q=>q.k===t.k).length>1)||U.find(t=>!t.b);if(t)return SD.act(S,{t:'sell',id:t.id});}return false;};
      const card=()=>{for(let t;t=SD.pend(S);){const c=SD.cards(S,t);SD.act(S,{t:'trait',id:t.id,c:TRT&&c.c.find(q=>TRT.includes(q))||c.c[Math.floor(Math.random()*c.c.length)]});}};
      if(LV===2&&S.w>1){const D=SD.DL.filter(k=>k!=='aa'&&SD.isOpen(S,k)),nD=S.w>9?5:S.w>4?3:1,hv=S.T.filter(t=>SD.TK[t.k].dev);const L=[];for(let i=hv.length;i<nD;i++)L.push(D[(S.w+i)%D.length]);if(W.sum.some(x=>SD.MK[x.k].fly)&&!hv.some(t=>t.k==='aa')&&SD.isOpen(S,'aa'))L.unshift('aa');
        for(const k of L){if(S.money<SD.TK[k].cost)continue;const q=spot(k);if(q.sp>=0)SD.act(S,{t:'place',k,sp:q.sp});}
        S.T.forEach(t=>SD.TK[t.k].dev&&S.money>300&&SD.act(S,{t:'dup',id:t.id}));}
      if(SOLO){if(!S.T.length)SD.act(S,{t:'place',k:'squ',sp:spot('squ').sp});}
      else{while(guard++<90){if(LV>0&&guard%2===0)buyUp();card();
        if(!S.hd){if(S.money<SD.DRAW)break;let bk=null,bv=0;if(LV>0&&(!DRW||guard%3===1))for(const k in w){if(SD.TK[k].cost>S.money)continue;const v=w[k]/(1+(have[k]||0)*1.1);if(v>bv){bv=v;bk=k;}}
          if(bk){if(SD.heads(S)>=SD.capU(S.w)&&!room())break;const q=spot(bk);if(q.sp<0||!SD.act(S,{t:'place',k:bk,sp:q.sp}))w[bk]=0;else{have[bk]=(have[bk]||0)+1;if(MRG==='asap')merge(bk);}continue;}
          if(!SD.act(S,{t:'draw'}))break;}
        if(S.hd.k===BAN){S.money+=S.hd.paid;S.hd=null;continue;}
        const k=S.hd.k;if(SD.heads(S)>=SD.capU(S.w)){const t=S.T.find(t=>t.k===k&&!t.v);if(MRG!=='never'&&t&&SD.act(S,{t:'merge',to:t.id,hand:1,r:k+'_'+vr(k)})){have[k]=(have[k]||0)+.6;continue;}if(!room())break;}
        const q=spot(k);if(q.sp>=0&&SD.act(S,{t:'place',k,sp:q.sp,hand:1})){have[k]=(have[k]||0)+1;if(MRG==='asap')merge(k);continue;}break;}
        if(LV>0)for(let i=0;i<5;i++)buyUp();card();}
      const Q=TW[S.w]=TW[S.w]||{n:0,b:0,v:0,d:0,m:0};Q.n++;Q.m+=S.money;S.T.forEach(t=>{SD.TK[t.k].dev?Q.d++:t.v?Q.v++:Q.b++;});
      if(!SD.act(S,{t:'go'})){S.ph='over';S.why='돈 없음';break;}
      const c={};S.T.forEach(t=>c[t.k]=(c[t.k]||0)+1);log.push('w'+S.w+' '+JSON.stringify(c)+' $'+S.money);
    }else if(S.ph==='def'){if(!STILL&&n%12===0)walk(S);if(HSK&&n%15===0)hsk(S);if(SHF&&n%30===0)shiftB(S);const w1=S.w;for(const m of S.M)if(m.hp>0&&!m.b)(WP[w1]=WP[w1]||{})[m.id]=Math.min(1,m.s/SD.RT[m.r].L);SD.step(S);if(BS)bossLog(S);n++;if(S.ph!=='def'){const pv=Object.values(WP[w1]||{}).sort((a,b)=>b-a);delete WP[w1];const q=WW[w1]=WW[w1]||{n:0,d:0,l:0};q.n++;q.t=(q.t||0)+n/30;q.a=(q.a||0)+pv.reduce((a,b)=>a+b,0)/pv.length;q.x=(q.x||0)+(pv[0]||0);if(S.ph!=='over')q.l+=S.last.gate+S.last.base,q.d++;}if(n>30*400){console.log('디펜스가 끝나지 않음',seed,S.w,S.M.length);process.exit(1);}if(S.ph!=='def'){S._c=0;log.push('  def '+S.t.toFixed(0)+'s '+(S.ph!=='over'?'gate '+S.last.gate.toFixed(0)+' base '+S.last.base.toFixed(0)+' +'+S.last.earn:'패배'));n=0;}}
    else if(S.ph==='plan'){if(CAL&&!S._c){calib(S);S._c=1;}if(LV>0)S.off.U.length&&0;if(LV>0&&!process.argv.includes('--straight')){const O=S.off,ob=O.B.filter(b=>SD.BK[b.k].obj).map(b=>b.id);for(let n=ob.length;n>0;n--){const p=ob.slice(0,n);if(SD.route(O,p).length<=14&&[0,1].every(g=>SD.act(S,{t:'pin',g,p})))break;}}if(LV>0&&S.w>=SD.LOONW&&LOON>0)for(let i=0;i<LOON;i++)if(S.money>SD.TK.loon.cost+(LOON>5?0:700))SD.act(S,{t:'loon',g:0});SD.act(S,{t:'goOff'});if(S.ph!=='off')throw 'goOff';}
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
  if(process.argv.includes('--stat'))console.log('기록',JSON.stringify({w:SD.cleared(S),k:S.st.kill,b:S.st.built,bo:S.st.boss||0,bl:S.st.bld||0,cl:S.st.cl||0,t:Math.round(S.play),v:new Set(S.vs.map(q=>q.split('_')[0])).size}));   /* 서버 기록 조건 맞추기용 */
  CBT.n++;CBT.w+=S.w;for(const k in S.st.cb||{})CBT[k]=(CBT[k]||0)+S.st.cb[k];
  return {w:SD.cleared(S),why:S.why,play:S.play};
}
const ONLY=AG('--sk',null);
for(const w of MIX?['mix']:WPN==='all'?Object.keys(SD.WP):[WPN]){WPK=w;const r=[],why={};for(let i=0;i<N;i++){const q=run(S0+i*37);r.push(q.w);why[q.why]=(why[q.why]||0)+1;if(VERB)console.log('=> ',q);}
r.sort((a,b)=>a-b);console.log(w,'수준',LV,'깬 웨이브: 최소',r[0],'가운데',r[r.length>>1],'최대',r[r.length-1],JSON.stringify(why),r.join(' '));}

console.log('연계(판 '+CBT.n+', 웨이브 '+CBT.w+')',Object.keys(SD.CB||{}).map(k=>SD.CB[k].n+' '+((CBT[k]||0)/Math.max(1,CBT.w)).toFixed(1)).join(', '),'(웨이브마다)');
const av=(L,f)=>(L.reduce((a,b)=>a+f(b),0)/Math.max(1,L.length));console.log('공격',OFFS.length,'이긴 비율',av(OFFS,q=>q[2]).toFixed(2),'평균 시간',av(OFFS,q=>q[1]).toFixed(0),'가장 긴',Math.max(...OFFS.map(q=>q[1])).toFixed(0),'기술',JSON.stringify(SKN),'주인공이 쓰러진 공격',HD+'/'+HN,'열기구',LN,'떨어짐',LD);
if(process.argv.includes('--quiet'))console.log(Object.keys(QT).map(w=>{const q=QT[w];return 'w'+w+' 공격 '+(q.t/q.n).toFixed(0)+'초, 안 때림 '+(q.q/q.n).toFixed(0)+'초(길게 '+q.m.toFixed(0)+')'+(q.ot?', 막판 '+q.ot+'번 가운데 이김 '+(q.ow||0):'')+' /'+q.n;}).join('\n'));
if(process.argv.includes('--eco'))console.log(Object.keys(TW).map(w=>{const q=TW[w];return 'w'+w+' 들고 시작 '+Math.round(MM[w].reduce((a,b)=>a+b,0)/MM[w].length)+' 남김 '+Math.round(q.m/q.n)+' 기본 '+(q.b/q.n).toFixed(1)+' 상위 '+(q.v/q.n).toFixed(1)+' 장치 '+(q.d/q.n).toFixed(1);}).join('\n'));
if(process.argv.includes('--ww'))console.log(Object.keys(WW).map(w=>'w'+w+' 막음 '+WW[w].d+'/'+WW[w].n+' 남은 체력 '+Math.round(WW[w].l/Math.max(1,WW[w].d))+' '+Math.round(WW[w].t/WW[w].n)+'초 다가옴 평균 '+Math.round(WW[w].a/WW[w].n*100)+' 가장 '+Math.round(WW[w].x/WW[w].n*100)+'%').join('  '),' 공격 '+[2,4,6,8,9].map(w=>{const o=OFFS.filter(q=>q[0]===w);return 'w'+w+' '+o.filter(q=>q[2]).length+'/'+o.length+' '+Math.round(av(o,q=>q[1]))+'초';}).join('  '));
if(CAL)require('fs').writeFileSync('/tmp/w/cal_'+S0+'.json',JSON.stringify(CL));
