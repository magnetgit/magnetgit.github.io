// 눈고개 수비대 난이도 시험: 봇이 여러 판을 끝까지 돌린다. node _ops/snowdef/bot.js [판 수] [0 서툼 | 1 보통 | 2 보통+장치] [시작 번호] [--wp 무기] [--still]
// 주인공은 가장 앞선 몹 옆으로 옮겨 다니며 싸움(--still: 처음 자리에 서 있음). --wp all: 다섯 무기를 차례로 견줌, --wp mix: 다섯 무기를 다 가지고 상황에 맞게 바꿔 듦, --solo: 타워 한 대와 주인공만
const path=require('path'),SD=require(process.env.EN||path.join(__dirname,'../../pv3-f50e67874c58/snowdef/engine.js'));
/* 전투 중 옮기기: 둘레가 빈 타워를, 성문에 가장 다가온 무리가 곧 지날 빈자리로 */
// --ch snow|fast|few|trap|hero|rich: 도전 판(20웨이브)으로 돌림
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
/* --buy glaive@2,sling@4: 맨손(눈구슬)으로 시작해 그 웨이브부터 돈이 되는 대로 무기를 삼. --prc 1.5: 무기 값을 그만큼 곱함. --wp mix 와 함께 써서 산 것끼리 바꿔 듦 */
const BUY=AG('--buy','').split(',').filter(Boolean).map(q=>q.split('@')),BUYN={};for(const k in SD.WP)if(SD.WP[k].c)SD.WP[k].c=Math.round(SD.WP[k].c*+AG('--prc',1));
process.on('exit',()=>BUY.length&&console.log('무기 산 웨이브',Object.keys(BUYN).map(k=>k+' '+(BUYN[k].reduce((a,b)=>a+b,0)/BUYN[k].length).toFixed(1)+' ('+BUYN[k].length+')').join(', ')));
const TRT=AG('--tr','').split(',').filter(Boolean);
AG('--gr','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.GR[k]=+v;});AG('--hpc','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.HPC[k]=+v;});AG('--mg','').split(',').filter(Boolean).forEach(q=>{const [k,v]=q.split('=');SD.MGD[k]=+v;});   /* 세기 바꿔 보기 */
/* --cap 20,25,30,35: 땅마다 봇이 이만큼 차면 합치기 시작(게임에는 한도가 없음). --cap 999: 돈이 남을 때만 합침 */
const CAPB=AG('--cap','20,25,30,35').split(',').map(Number),capB=S=>Math.min(SD.capU(S)||999,CAPB[Math.min(CAPB.length-1,SD.landNo(S.w))]);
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
/* 지옥: 우리 유닛이 용암 칸에 있으면 수비대장이 먼저 식힘(--nocool 끔) */
function walk(S){const v=S.lv;if(v&&(v.st===1||v.st===2)&&!process.argv.includes('--nocool')&&S.T.some(t=>!SD.TK[t.k].dev&&v.c.includes(t.sp))){SD.act(S,{t:'cool',on:1});return;}swap(S);const W=SD.WP[S.h.wp],L=S.M.filter(m=>m.hp>0&&(W.air||!(m.fly&&!(m.gr>0))));if(!L.length)return;const pr=m=>SD.RT[m.r].L-m.s,R=W.r*2*.7;const m=L.reduce((a,b)=>pr(b)<pr(a)?b:a);
  const dx=S.h.x-m.x,dz=S.h.z-m.z,d=Math.hypot(dx,dz)||1;if(d<=R)return;SD.act(S,{t:'hero',x:m.x+dx/d*R,z:m.z+dz/d*R});}
const MK2={},GDC={},FST={};SD.KC1=k=>({deer:'near',wal:'grd',ott:'pull',alp:'sup',racc:'sup'}[k]||'far');
const MKN={n:{},gold:0};process.on('exit',()=>process.argv.includes('--mk')&&console.log('한 번에 조합',JSON.stringify(MKN)));
const TRN={},CBT={n:0,w:0},MM={},TW={};
/* 공격 때 2초 넘게 아무도 때리지 않는 시간을 모은 것(웨이브별 평균 초), 막판까지 간 횟수와 이긴 횟수 */
const QT={},offHp=S=>S.off?S.off.B.concat(S.off.G).reduce((a,b)=>a+Math.max(0,b.hp),0):0;
/* --cal: 공격 때마다 부대를 무작위로 덜어 여러 번 싸워 보고 전투력 비와 이긴 비율을 모음 */
const CAL=process.argv.includes('--cal'),CL=[];
function offBot(S){if(LV>0&&Math.round(S.t*30)%15===0){const O=S.off,L=O.U.filter(u=>u.hp>0);if(L.length){const near=O.B.filter(b=>b.hp>0).map(b=>({b,d:Math.min(...L.map(u=>Math.hypot(u.x-b.x,u.z-b.z)))})).sort((a,b)=>a.d-b.d)[0];if(near&&near.d<9){const f=L.sort((a,b)=>Math.hypot(a.x-near.b.x,a.z-near.b.z)-Math.hypot(b.x-near.b.x,b.z-near.b.z))[0];const use=(k,x,z)=>SD.act(S,{t:'skill',i:SD.SK.findIndex(q=>q.k===k),x,z});if(L.some(u=>u.hp<u.mh*.6))use('guard',f.x,f.z);use('crack',near.b.x,near.b.z);if(['spire','cata','bolt','bell'].includes(near.b.k))use('sleep',near.b.x,near.b.z);use('rage',f.x,f.z+1.5);}}}}
function calib(S0){const w=S0.w;for(let i=0;i<6;i++){const S=SD.unpack(SD.pack(S0)),keep=.12+.88*Math.random();S.off.U=S.off.U.filter(()=>Math.random()<keep);if(!S.off.U.length)continue;const p=SD.power(S,S.off.U),f=SD.foePower(S.seed,S.w);SD.act(S,{t:'goOff'});let n=0;while(S.ph==='off'&&n++<30*400){offBot(S);SD.step(S);}SD.take();CL.push([w,p,f,S.ph==='over'?0:1]);}}
/* --from 판.json,…: --save 로 남긴 판에서 이어 함. --myth n: n 웨이브에 신화 하나를 조합식의 재료와 값을 치르고 세움, --myx 1.6: 신화 피해를 그만큼 키워 봄(신화를 만든 판의 난이도 재기) */
const FROM=(q=>q&&q.split(','))(AG('--from','')),MYW=+AG('--myth',0);for(const k in SD.UN)if(SD.UN[k].g>=5&&SD.UN[k].s.d)SD.UN[k].s.d*=+AG('--myx',1);let RI=0,MYI=+AG('--mi',0);
function mythIn(S){const IDS=Object.keys(SD.UN).filter(k=>SD.UN[k].g===5),id=IDS[MYI++%IDS.length],u=SD.UN[id],rx=SD.RX.find(q=>q.r===id),use=[],B=()=>S.T.filter(t=>!SD.TK[t.k].dev&&!use.includes(t));
  if(!B().some(t=>SD.gOf(t)===4)){MYI--;return 0;}   /* 전설이 아직 없으면 다음 웨이브에 다시 */
  rx.m.slice().sort((a,b)=>b[1]-a[1]).forEach(([n,g])=>{for(let i=0;i<n;i++){let t=null;for(let h=g;h>=0&&!t;h--)t=(u.big&&h===4&&B().find(q=>q.sp===SD.MID))||B().filter(q=>SD.gOf(q)===h).sort((a,b)=>SD.qOf(a)-SD.qOf(b))[0];if(t)use.push(t);}});
  if(u.big){const m=B().find(t=>t.sp===SD.MID);if(m)use.push(m);}
  S.T=S.T.filter(t=>!use.includes(t));S.money=Math.max(0,S.money-(SD.plan(S,id).fee||0));
  const R=SD.stat(S,u.k,id).R||4,L=(u.big?[SD.SPOT[SD.MID]]:SD.SPOT).filter(q=>!SD.placeNo(S,u.k,u.big?SD.MID:q.i,null,id)),val=q=>{let v=0;for(const l of SD.lanes(S.seed,S.w))for(let s=0;s<SD.RT[l].L;s+=.6){const p=SD.pos(l,s);if(Math.hypot(p.x-q.x,p.z-q.z)<R)v++;}return v;};
  if(!L.length)throw new Error('신화 자리 없음 '+id);const b=L.map(q=>[val(q),q]).sort((a,b)=>b[0]-a[0])[0][1];
  S.T.push({id:'t9'+S.w+'000',k:u.k,v:id,sp:u.big?SD.MID:b.i,x:b.x,z:b.z,paid:1,fr:0,cd:.3,f:0,hp:1,mh:1,tr:[],b:0,kp:0});console.log('신화 w'+S.w,id,'재료',use.length);return 1;}
/* --osave 폴더: 공격 직전의 판을 모두 남김. --offonly: --from 으로 받은 그 판들의 공격만 치름. --oh/--od: 상대 건물 체력과 피해 배수(웨이브 100 에서의 값, 20 아래는 1, 사이는 고르게 커짐) */
const OSV=AG('--osave',''),OFO=process.argv.includes('--offonly'),OH=+AG('--oh',1),OD=+AG('--od',1),ALV=[0,0,0];
function oscale(S){if(process.argv.includes('--cx')){const m=Math.pow(.8,Math.max(0,S.w-20)/80);S.off.dm*=SD.campX(S.w);S.off.B.forEach(b=>{b.hp*=m;b.mh*=m;});}const f=Math.max(0,Math.min(1,(S.w-20)/80)),h=Math.pow(OH,f)*+AG('--oh0',1),d=Math.pow(OD,f)*+AG('--od0',1);S.off.B.forEach(b=>{b.hp*=h;b.mh*=h;});S.off.dm*=d;}
function run(seed){
  const S=FROM?SD.unpack(JSON.parse(require('fs').readFileSync(FROM[RI++]))):SD.newRun(seed,{an:'fox',wp:MIX?'ball':WPK,own:BUY.length?['ball']:Object.keys(SD.WP)},AG('--ch',''));let n=0,log=[];
  if(OFO)oscale(S);
  while(S.ph!=='over'&&S.w<+AG('--upto',30)+1&&(!OFO||S.ph==='plan'||S.ph==='off')){
    if(S.ph==='place'){
      if(MYW&&S.w>=MYW&&!S._my)S._my=mythIn(S);const W=SD.waveOf(S.seed,S.w),w=pick(S,W),need=Math.min(12,3+S.w*.75);let have={},guard=0;
      (MM[S.w]=MM[S.w]||[]).push(S.money);
      for(const [k,w0] of BUY)if(S.own.indexOf(k)<0){if(S.w>=+w0&&SD.act(S,{t:'arm',k}))(BUYN[k]=BUYN[k]||[]).push(S.w);else break;}
      /* 놓은 타워는 남으므로 웨이브마다 하는 일: 장치 고치기 → 자리 옮기기 → 공용 강화·카드 → 새 타워와 합치기.
         --mrg never 합치지 않음 | cap 마릿수가 차면(기본) | asap 둘이 되면 바로. --nosup 공용 강화를 안 함 */
      const DRW=!process.argv.includes('--nodraw'),MRG=AG('--mrg','cap'),AL=+AG('--alp',-1);if(AL>=0)delete w.alp;
      S.T.forEach(t=>{have[t.k]=(have[t.k]||0)+(t.v?1.6:1);if(SD.fixCost(t)>0&&S.money>SD.fixCost(t)+60)SD.act(S,{t:'fix',id:t.id});});
      const spot=(k,not,v0)=>{const me=not&&S.T.find(t=>t.id===not),v_=me?me.v:v0,st=SD.stat(S,k,v_||''),ar=st.air||k==='ott',rd=SD.roadOf(k,v_);let bs=-1,b=-1,cur=0;SD.SPOT.forEach(s=>{if(rd===2?!s.road:!!s.road!==(rd===1))return;const own=not&&S.T.some(t=>t.id===not&&t.sp===s.i);if(!own&&SD.placeNo(S,k,s.i,not,v_))return;const v=score(s,W,Math.max(st.R,3),ar)*(LV===0?.3+Math.random():1);if(own)cur=v;if(v>b){b=v;bs=s.i;}});return {sp:bs,v:b,cur};};
      if(LV>0)S.T.slice().forEach(t=>{if(SD.TK[t.k].dev||t.k==='alp'||t.sp<0)return;const q=spot(t.k,t.id);if(q.sp>=0&&q.sp!==t.sp&&q.v>q.cur*1.25)SD.act(S,{t:'move',id:t.id,sp:q.sp});});
      const units=()=>S.T.reduce((a,t)=>a+(SD.TK[t.k].dev?0:t.paid/90),0);
      const buyUp=()=>{if(process.argv.includes('--nosup'))return;for(const k of ['a','s','r']){const c=SD.SUP[k].c[S.sup[k]];if(c&&S.money>=c&&(c<=4.5*units()*(k==='r'?1.6:1)*(LV===0?.5:1)||S.money>c+900))SD.act(S,{t:'sup',k});}};
      /* 합치기: 전용 조합식이 되면 먼저(--norx 안 씀), 자리가 차면 숫자가 가장 작은 짝부터 더하기. 지원은 여섯에 하나, 방어는 여덟에 하나까지 */
      const RXU=LV>0&&!process.argv.includes('--norx'),beasts=()=>S.T.filter(t=>!SD.TK[t.k].dev),hv2=c=>beasts().filter(t=>SD.clsOf(t)[0]===c).length;
      /* 하늘을 쏘는 몫이 적으면 하늘까지 쏘는 결과를 고름 */
      const airP=()=>{let a=0,b=1;beasts().forEach(t=>{const s=SD.stat(S,t.k,t.v,t.b,t.tr),p=s.iv?s.d/s.iv*(1+(s.ao||0)*.6):0;b+=p;if(s.air)a+=p;});return a/b;};
      const like=q=>{const [K_,V_]=q.r.split('_'),sa=SD.stat(S,K_,V_);return like0(q)*(LV>0&&airP()<.45?(sa.air&&sa.d>5?2.2:.7):1);};
      const like0=q=>{const [k,v]=q.r.split('_'),u=SD.UN[v];if(q.up)return .9;const c=u?u.c:SD.KC1(k);const n=Math.max(8,SD.heads(S));return ({air:1.2,far:1.1,near:.9,grd:hv2('grd')*8>n?.1:.8,pull:hv2('pull')*7>n?.1:.7,sup:hv2('sup')*7>n?.1:.9,asup:hv2('asup')*9>n?.1:.9}[c]||1)*(LV===0?1:.8+Math.random()*.4)*(u||k!=='alp'?1:.3);};
      const settle=id=>{const t=S.T.find(t=>t.id===id);if(!t||t.sp<0||LV===0)return;const q=spot(t.k,id);if(q.sp>=0&&q.sp!==t.sp&&q.v>q.cur*1.15)SD.act(S,{t:'move',id,sp:q.sp});};
      const craft=()=>{if(!RXU)return false;const L=SD.RX.map(q=>SD.plan(S,q.r)).filter(q=>q.ok).sort((a,b)=>SD.UN[b.r].g-SD.UN[a.r].g||SD.UN[b.r].p-SD.UN[a.r].p);for(const q of L){const u=SD.UN[q.r],lost=q.use.reduce((a,x)=>a+(SD.UN[x.t.v]?SD.UN[x.t.v].p:x.t.v?2.4:1),0);if(u.g<5&&u.p<lost*.8||(u.c==='sup'||u.c==='asup')&&hv2(u.c)>4&&u.g<5||LV>0&&u.g<5&&!u.s.air&&u.s.d>0&&airP()<.35)continue;if(SD.act(S,{t:'craft',r:q.r})){MK2[SD.UN[q.r].g]=(MK2[SD.UN[q.r].g]||0)+1;const t=S.T.find(t=>t.v===q.r);if(t)settle(t.id);return true;}}return false;};
      /* --mk: "한 번에 조합하기"(make.js)를 쓰는 사람. 드는 돈에 견줘 가장 세지는 것을 골라, 한두 웨이브 안에 모을 수 있으면 돈을 아껴 만듦. --mkw n: n 웨이브부터. MKN 만든 수와 든 돈 */
      const MKU=process.argv.includes('--mk')&&S.w>=+AG('--mkw',4),PW=(v,k)=>{const u=SD.UN[v];return u?/sup/.test(u.c)?[0,0,4,10,22,90,200][u.g]:u.p*(u.c==='grd'?.6:1):v?2.4:1;};
      const mkGo=()=>{if(!MKU)return 0;let b=null,bv=0;const air=airP(),inc=600+100*S.w;for(const q of SD.RX.map(q=>q.r).concat(Object.keys(SD.UN).filter(v=>SD.UN[v].g===2))){const x=SD.mk.plan(S,q);if(!x||x.why&&x.why!=='gold'||x.gold>S.money+inc*1.5)continue;const u=SD.UN[q],lost=x.use.reduce((a,z)=>a+(SD.TK[z.t.k].dev?0:PW(z.t.v)*(1+(z.t.b||0)*.4)),0);
          const v=(PW(q)-lost)*like0({r:u.key})/(x.gold+60)*(air<.45?(u.s.air?1.6:.7):1);if(v>bv){bv=v;b=x;}}
        if(!b)return 0;if(!b.ok)return 2;const u=SD.UN[b.r],C=SD.cellsOf(S,b),st=SD.stat(S,u.k,b.r);let bs=null,sv=-1;for(const i of C){const v=i===SD.MID?1:score(SD.SPOT[i],W,Math.max(st.R,3),st.air);if(v>sv){sv=v;bs=i;}}
        if(!SD.act(S,{t:'make',r:b.r,sp:bs}))return 0;MKN.n[u.g]=(MKN.n[u.g]||0)+1;MKN.gold+=b.gold;MK2[u.g]=(MK2[u.g]||0)+1;return 1;};
      const room=()=>{if(MRG==='never')return false;const B=beasts().sort((a,b)=>SD.qOf(a)-SD.qOf(b)||(a.b||0)-(b.b||0)).slice(0,14);let best=null,bv=-1;for(const t of B)for(const a of B){if(a===t)continue;for(const q of SD.sums(S,t,a)){if(q.fee>S.money||q.up&&SD.gOf(t)<4&&LV>0&&Math.random()<.7)continue;const v=like(q)/(1+q.fee/400)/(SD.qOf(t)+SD.qOf(a))*(q.up?.5:1);if(v>bv){bv=v;best={t:'merge',id:a.id,to:t.id,r:q.r,up:q.up};}}}
        if(!best){const L=S.T.concat().filter(t=>SD.gOf(t)>=4);for(const t of L)for(const a of beasts()){if(a===t||SD.gOf(a)<3||SD.gOf(a)>=4)continue;const q=SD.sums(S,t,a)[0];if(q){best={t:'merge',id:a.id,to:t.id,r:q.r,up:q.up};break;}}}
        if(best&&SD.act(S,best)){settle(best.to);return true;}return false;};
      /* 신화를 노림(수준 2, 또는 --myth): 재료가 다 모인 식이 있으면 값이 찰 때까지 다른 데 덜 씀 */
      const saving=()=>LV>0&&S.w>=45&&SD.RX.some(q=>{if(SD.UN[q.r].g<5)return false;const p=SD.plan(S,q.r);return !p.taken&&p.n===0;});
      const card=()=>{for(let t;t=SD.pend(S);){const c=SD.cards(S,t);SD.act(S,{t:'trait',id:t.id,c:TRT&&c.c.find(q=>TRT.includes(q))||c.c[Math.floor(Math.random()*c.c.length)]});}};
      /* 함정: 이번 돈의 일부로 사고(--trap 0.18), 같은 것 둘은 합치고, 조합식이 되면 만듦. --notrap 안 삼 */
      if(LV>0&&S.w>1&&!process.argv.includes('--notrap')){let bud=S.money*+AG('--trap',LV===2?.2:.15);const hv=()=>S.T.filter(t=>SD.TK[t.k].dev),D=SD.DL.filter(k=>SD.isOpen(S,k)),fly=W.sum.some(x=>SD.MK[x.k].fly),cap=SD.capD(S.w);let g=0;
        while(g++<14){const C_=SD.TRX.map(q=>SD.plan(S,q.r)).filter(q=>q.ok).sort((a,b)=>SD.TK[b.r].g-SD.TK[a.r].g)[0];if(C_&&(S.w<8?C_.fee<bud:true)){bud-=C_.fee;SD.act(S,{t:'craft',r:C_.r});continue;}
          const H=hv(),up=H.find(t=>!t.u&&SD.TK[t.k].cost&&SD.TK[t.k].cost<=bud&&(S.w>3));if(up&&(H.length>=Math.min(cap,2+S.w/3)||Math.random()<.3)){bud-=SD.TK[up.k].cost;SD.act(S,{t:'dup',id:up.id});continue;}
          if(H.length>=cap||H.length>=2+S.w/3)break;const k=fly&&SD.isOpen(S,'aa')&&!H.some(t=>/^(aa|skynet|flak)$/.test(t.k))?'aa':D[Math.floor(Math.random()*D.length)];if(SD.TK[k].cost>bud)break;const q=spot(k);if(q.sp<0||!SD.act(S,{t:'place',k,sp:q.sp}))break;bud-=SD.TK[k].cost;}}
      if(SOLO){if(!S.T.length)SD.act(S,{t:'place',k:'squ',sp:spot('squ').sp});}
      else{const sv=saving(),keep=()=>sv?S.money*.0+(S.earn||0)*0:0;while(guard++<160){if(LV>0&&guard%2===0&&!sv)buyUp();card();const mg_=mkGo();if(mg_===1)continue;if(mg_===2)break;if(!MKU&&craft())continue;
        if(LV>0&&S.w>=22){const B=beasts(),g3=B.filter(t=>SD.gOf(t)===3),lo=B.filter(t=>SD.gOf(t)<4).sort((a,b)=>SD.qOf(a)-SD.qOf(b));if(S.money>=2800&&g3.length>3){const t=g3[Math.floor(Math.random()*g3.length)],x=lo.find(q=>q!==t),q=x&&SD.sums(S,t,x).filter(q=>!q.up).sort((a,b)=>like(b)-like(a))[0];if(q&&SD.act(S,{t:'merge',id:x.id,to:t.id,r:q.r})){settle(t.id);continue;}}
          /* 전설 값을 모으는 중: 한도가 차고 고대가 넉넉하면 새로 뽑지 않음 */
          if(g3.length>=B.length*.35&&SD.heads(S)>=capB(S)-1&&S.money<2800&&B.filter(t=>SD.gOf(t)>=4).length<12)break;}
        if(sv&&guard>6)break;
        if(LV>0&&S.w>8&&S.money>1500&&room())continue;
        if(!S.hd){if(S.money<SD.DRAW)break;if(SD.heads(S)>=capB(S)&&!room())break;const g=LV>0&&S.money>(S.w<15?700:400)&&S.w>5?1:0;let bk=null,bv=0;if(LV>0&&!g&&guard%3===1&&S.w<12)for(const k in w){if(SD.TK[k].cost>S.money)continue;const v=w[k]/(1+(have[k]||0)*1.1);if(v>bv){bv=v;bk=k;}}
          if(bk){const q=spot(bk);if(q.sp<0||!SD.act(S,{t:'place',k:bk,sp:q.sp}))w[bk]=0;else have[bk]=(have[bk]||0)+1;continue;}
          if(!SD.act(S,{t:'draw',h:g})&&!SD.act(S,{t:'draw'}))break;}
        const k=S.hd.k;if(SD.heads(S)>=capB(S)&&!room())break;
        const q=spot(k,null,S.hd.v);if(q.sp>=0&&SD.act(S,{t:'place',k,sp:q.sp,hand:1})){have[k]=(have[k]||0)+1;continue;}break;}
        if(LV>0&&!sv)for(let i=0;i<5;i++)buyUp();card();}
      {const G=GDC[S.w]=GDC[S.w]||{n:0,g:[0,0,0,0,0,0,0]};G.n++;beasts().forEach(t=>G.g[SD.gOf(t)]++);beasts().forEach(t=>FST[SD.gOf(t)]=FST[SD.gOf(t)]||{});beasts().forEach(t=>{const f=FST[SD.gOf(t)];if(!f[seed])f[seed]=S.w;});}
      const Q=TW[S.w]=TW[S.w]||{n:0,b:0,v:0,d:0,m:0};Q.n++;Q.m+=S.money;S.T.forEach(t=>{if(SD.TK[t.k].dev)TRN[t.k+(t.u?'+':'')]=(TRN[t.k+(t.u?'+':'')]||0)+1;SD.TK[t.k].dev?Q.d++:t.v?Q.v++:Q.b++;});
      /* 신화 힘 재기(myth.js)에 쓸 판을 남김: --save 60,75,90 --out <폴더> */
      if(AG('--save','').split(',').includes(''+S.w))require('fs').writeFileSync(path.join(AG('--out','.'),'st_'+seed+'_'+S.w+'.json'),JSON.stringify(SD.pack(S)));
      if(!SD.act(S,{t:'go'})){S.ph='over';S.why='돈 없음';break;}
      const c={};S.T.forEach(t=>c[t.k]=(c[t.k]||0)+1);log.push('w'+S.w+' '+JSON.stringify(c)+' $'+S.money);
    }else if(S.ph==='def'){if(!STILL&&n%12===0)walk(S);if(HSK&&n%15===0)hsk(S);if(SHF&&n%30===0)shiftB(S);const w1=S.w;for(const m of S.M)if(m.hp>0&&!m.b)(WP[w1]=WP[w1]||{})[m.id]=Math.min(1,m.s/SD.RT[m.r].L);SD.step(S);if(BS)bossLog(S);n++;if(S.ph!=='def'){const pv=Object.values(WP[w1]||{}).sort((a,b)=>b-a);delete WP[w1];const q=WW[w1]=WW[w1]||{n:0,d:0,l:0};q.n++;q.t=(q.t||0)+n/30;q.a=(q.a||0)+pv.reduce((a,b)=>a+b,0)/pv.length;q.x=(q.x||0)+(pv[0]||0);if(S.ph!=='over')q.l+=S.last.gate+S.last.base,q.d++;}if(n>30*400){console.log('디펜스가 끝나지 않음',seed,S.w,S.M.length);process.exit(1);}if(S.ph!=='def'){S._c=0;log.push('  def '+S.t.toFixed(0)+'s '+(S.ph!=='over'?'gate '+S.last.gate.toFixed(0)+' base '+S.last.base.toFixed(0)+' +'+S.last.earn:'패배'));n=0;}}
    else if(S.ph==='plan'){if(OSV&&S._os!==S.w){S._os=S.w;require('fs').writeFileSync(path.join(OSV,'of_'+seed+'_'+S.w+'.json'),JSON.stringify(SD.pack(S)));}if(CAL&&!S._c){calib(S);S._c=1;}if(LV>0)S.off.U.length&&0;if(LV>0&&!process.argv.includes('--straight')){const O=S.off,ob=O.B.filter(b=>SD.BK[b.k].obj).map(b=>b.id);for(let n=ob.length;n>0;n--){const p=ob.slice(0,n);if(SD.route(O,p).length<=14&&[0,1].every(g=>SD.act(S,{t:'pin',g,p})))break;}}if(LV>0&&S.w>=SD.LOONW&&LOON>0)for(let i=0;i<LOON;i++)if(S.money>SD.TK.loon.cost+(LOON>5?0:700))SD.act(S,{t:'loon',g:0});SD.act(S,{t:'goOff'});if(S.ph!=='off')throw 'goOff';}
    else if(S.ph==='off'){
      if(LV>0&&Math.round(S.t*30)%15===0){const O=S.off,L=O.U.filter(u=>u.hp>0);if(L.length){const near=O.B.filter(b=>b.hp>0).map(b=>({b,d:Math.min(...L.map(u=>Math.hypot(u.x-b.x,u.z-b.z)))})).sort((a,b)=>a.d-b.d)[0];
        if(near&&near.d<9){const f=L.sort((a,b)=>Math.hypot(a.x-near.b.x,a.z-near.b.z)-Math.hypot(b.x-near.b.x,b.z-near.b.z))[0];const use=(k,x,z)=>{if(ONLY!=null&&ONLY!==k)return;const i=SD.SK.findIndex(q=>q.k===k);if(SD.act(S,{t:'skill',i,x,z}))SKN[k]=(SKN[k]||0)+1;};
          if(ONLY!=='none'){if(L.some(u=>u.hp<u.mh*.6))use('guard',f.x,f.z);use('crack',near.b.x,near.b.z);if(['spire','cata','bolt','bell'].includes(near.b.k))use('sleep',near.b.x,near.b.z);use('rage',f.x,f.z+1.5);}}}}
      const q0=offHp(S);const w0=S.w,al=S.off.U.filter(u=>u.hp>0).length,lf=S.off.left;ALV[0]=al;ALV[1]=S.off.U.length;ALV[2]=S.off.U.reduce((a,u)=>a+Math.max(0,u.hp),0)/S.off.U.reduce((a,u)=>a+u.mh,0);const hd=S.h.dn,LU=S.off.U.filter(u=>u.k==='loon');SD.step(S);{const Q=QT[w0]=QT[w0]||{n:0,t:0,q:0,m:0,c:0,ot:0};if(S.off&&S.ph==='off'){Q.t+=1/30;Q.c=offHp(S)<q0?0:Q.c+1/30;if(Q.c>=2)Q.q+=Q.c<2.03?2:1/30;Q.m=Math.max(Q.m,Q.c);if(S.off.ot)Q.o=1;}else{Q.n++;Q.c=0;if(Q.o){Q.ot++;Q.o=0;if(S.ph!=='over')Q.ow=(Q.ow||0)+1;}}}if(!hd&&S.h.dn&&S.ph!=='place')HD++;if(S.ph!=='off'){HN++;if(LU.length){LN+=LU.length;LD+=LU.filter(u=>u.hp<=0).length;}}if(S.ph!=='off')OFFS.push([w0,200-lf,S.ph==='over'?0:1,ALV[0]/Math.max(1,ALV[1]),SD.power(S)/SD.foePower(S.seed,w0),ALV[2]]);if(S.ph!=='off')log.push('  off '+(200-lf).toFixed(0)+'s 남은 '+al+(S.ph==='over'?' 패배 건물 '+S.off.B.filter(b=>b.hp>0).map(b=>b.k):' +'+S.last.earn));
      if(Math.random()<.002){const j=SD.pack(S),k=SD.unpack(j);if(!k)throw 'pack';}
    }
    const e=SD.take();
    for(const m of S.M.concat(S.T,S.off?S.off.U:[]))if(!isFinite(m.x)||!isFinite(m.hp)||!isFinite(m.z))throw new Error('NaN '+JSON.stringify(m));
  }
  if(VERB)console.log(log.join('\n'));
  if(process.argv.includes('--stat'))console.log('기록',JSON.stringify({w:SD.cleared(S),k:S.st.kill,b:S.st.built,bo:S.st.boss||0,bl:S.st.bld||0,cl:S.st.cl||0,t:Math.round(S.play),v:new Set(S.vs.map(q=>q.split('_')[0])).size}));   /* 서버 기록 조건 맞추기용 */
  if(process.argv.includes('--why')&&S.ph==='over'){const c={};S.T.filter(t=>!SD.TK[t.k].dev).forEach(t=>{const q=SD.keyOf(t);c[q]=(c[q]||0)+1;});console.log('짐 w'+S.w,'산장을 때린 몹',JSON.stringify(S.bh||{},(k,v)=>typeof v==='number'?Math.round(v):v),JSON.stringify(c).replace(/"/g,''),'강화',S.sup.a,S.sup.s,S.sup.r,'돈',S.money);}
  CBT.n++;CBT.w+=S.w;for(const k in S.st.cb||{})CBT[k]=(CBT[k]||0)+S.st.cb[k];
  return {w:SD.cleared(S),why:S.why,play:S.play};
}
const ONLY=AG('--sk',null);
for(const w of MIX?['mix']:WPN==='all'?Object.keys(SD.WP):[WPN]){WPK=w;const r=[],why={};for(let i=0;i<N;i++){const q=run(S0+i*37);r.push(q.w);if(FROM)console.log('이어 한 판',path.basename(FROM[i]),'깬 웨이브',q.w,q.why||'');why[q.why]=(why[q.why]||0)+1;if(VERB)console.log('=> ',q);}
r.sort((a,b)=>a-b);console.log(w,'수준',LV,'깬 웨이브: 최소',r[0],'가운데',r[r.length>>1],'최대',r[r.length-1],JSON.stringify(why),r.join(' '));}

console.log('연계(판 '+CBT.n+', 웨이브 '+CBT.w+')',Object.keys(SD.CB||{}).map(k=>SD.CB[k].n+' '+((CBT[k]||0)/Math.max(1,CBT.w)).toFixed(1)).join(', '),'(웨이브마다)');
const av=(L,f)=>(L.reduce((a,b)=>a+f(b),0)/Math.max(1,L.length));console.log('공격',OFFS.length,'이긴 비율',av(OFFS,q=>q[2]).toFixed(2),'평균 시간',av(OFFS,q=>q[1]).toFixed(0),'가장 긴',Math.max(...OFFS.map(q=>q[1])).toFixed(0),'기술',JSON.stringify(SKN),'주인공이 쓰러진 공격',HD+'/'+HN,'열기구',LN,'떨어짐',LD);
if(process.argv.includes('--quiet'))console.log(Object.keys(QT).map(w=>{const q=QT[w];return 'w'+w+' 공격 '+(q.t/q.n).toFixed(0)+'초, 안 때림 '+(q.q/q.n).toFixed(0)+'초(길게 '+q.m.toFixed(0)+')'+(q.ot?', 막판 '+q.ot+'번 가운데 이김 '+(q.ow||0):'')+' /'+q.n;}).join('\n'));
if(process.argv.includes('--gr73')){console.log('등급 수',Object.keys(GDC).filter(w=>w%10===0||w==5).map(w=>'w'+w+' '+GDC[w].g.map(x=>(x/GDC[w].n).toFixed(1)).join('/')+' ('+GDC[w].n+')').join('  '));console.log('처음 얻은 웨이브',Object.keys(FST).map(g=>{const L=Object.values(FST[g]).sort((a,b)=>a-b);return SD.GD[g].n+' '+L[L.length>>1]+' ('+L.length+'판)';}).join(', '));}
if(process.argv.includes('--eco'))console.log(Object.keys(TW).map(w=>{const q=TW[w];return 'w'+w+' 들고 시작 '+Math.round(MM[w].reduce((a,b)=>a+b,0)/MM[w].length)+' 남김 '+Math.round(q.m/q.n)+' 기본 '+(q.b/q.n).toFixed(1)+' 상위 '+(q.v/q.n).toFixed(1)+' 장치 '+(q.d/q.n).toFixed(1);}).join('\n'));
if(process.argv.includes('--ww'))console.log(Object.keys(WW).map(w=>'w'+w+' 막음 '+WW[w].d+'/'+WW[w].n+' 남은 체력 '+Math.round(WW[w].l/Math.max(1,WW[w].d))+' '+Math.round(WW[w].t/WW[w].n)+'초 다가옴 평균 '+Math.round(WW[w].a/WW[w].n*100)+' 가장 '+Math.round(WW[w].x/WW[w].n*100)+'%').join('  '),' 공격 '+[2,4,6,8,9].map(w=>{const o=OFFS.filter(q=>q[0]===w);return 'w'+w+' '+o.filter(q=>q[2]).length+'/'+o.length+' '+Math.round(av(o,q=>q[1]))+'초';}).join('  '));
if(CAL)require('fs').writeFileSync(AG('--calout','/tmp/w/cal_'+S0+'.json'),JSON.stringify(CL));
if(OFO||process.argv.includes('--offw')){const G={};OFFS.forEach(q=>{const k=Math.ceil(q[0]/20)*20,g=G[k]=G[k]||[0,0,0,0,0,0,[]];g[0]++;g[1]+=q[2];g[2]+=q[1];g[3]+=q[3];g[4]+=q[5];g[6].push(q[4]);if(q[2]&&q[3]<.5)g[5]++;});console.log(Object.keys(G).map(k=>{const g=G[k],n=g[0];return 'w'+(k-19)+'~'+k+' 이김 '+g[1]+'/'+n+' '+(g[2]/n).toFixed(0)+'초 남은 유닛 '+Math.round(g[3]/n*100)+'% 남은 체력 '+Math.round(g[4]/n*100)+'% 절반 넘게 잃고 이김 '+g[5]+' 전투력 비 '+g[6].sort((a,b)=>a-b)[n>>1].toFixed(2);}).join('\n'));if(AG('--json',''))require('fs').writeFileSync(AG('--json',''),JSON.stringify(OFFS));}
