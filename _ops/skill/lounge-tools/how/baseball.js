// 한방 야구 설명서 그림: 실제 게임(봇전)을 띄우고 시계를 손으로 돌려 장면마다 찍음
module.exports=async(p,K,shot)=>{
 const m=K.m;await p.waitForFunction(()=>window.BV&&BV.ready(),null,{timeout:90000});
 await p.evaluate(()=>{window.TT=1;BB.botPitch=()=>({k:'fast',x:.07,y:.76,q:0,lv:1});BV.clock=()=>TT;window.adv=s=>{const e=TT+s;while(TT<e-1e-6){const d=Math.min(1/30,e-TT);TT+=d;BV.tick(d,TT);BV.step_(d);}BV.draw(1e-4);};});
 const start=async f=>{await p.evaluate(()=>document.getElementById('bSolo').click());await p.waitForTimeout(150);await p.evaluate(f=>{document.querySelector('#sF [data-fst="'+f+'"]').click();document.getElementById('mSolo').click();},f);await p.waitForTimeout(200);await p.evaluate(()=>{adv(.1);document.getElementById('toast').style.display='none';});};
 const xy=(x,y)=>p.evaluate(a=>{const s=BV.screen(a[0],a[1],0);return [s.x,s.y];},[x,y]);
 const box=async(a,b,pad)=>{const p0=await xy(a[0],a[1]),p1=await xy(b[0],b[1]),x=Math.min(p0[0],p1[0])-pad,y=Math.min(p0[1],p1[1])-pad;return {r:[x/K.W,y/K.Hh,(Math.abs(p0[0]-p1[0])+pad*2)/K.W,(Math.abs(p0[1]-p1[1])+pad*2)/K.Hh],round:14};};
 // 1) 구종과 자리
 await start(0);await p.evaluate(()=>{__g3.aim.x=.12;__g3.aim.y=.62;adv(1);});
 let z=await box([-.24,.46],[.24,1.12],m?14:18),a=await xy(.12,.62);
 await shot(1,{dim:.45,holes:[z,{el:'#kinds',pad:6}],labels:[[m?195:640,(m?a[1]-108:a[1]+70),m?'화면을 끌어 과녁을 옮겨요':'마우스로 과녁을 옮겨요','t'],[m?195:640,m?446:640,m?'구종을 골라요':'구종을 골라요 (숫자 1~5)','c']],...(m?{touch:[[a[0]-60,a[1]+34]],arrows:[{pts:[[a[0]-52,a[1]+28],[a[0]-8,a[1]+4]]}]}:{cursor:[[a[0],a[1],'']]})});
 // 2) 막대
 await p.evaluate(()=>{adv(.4);__g3.main();adv(.40);});
 const t=await p.evaluate(()=>{const r=document.getElementById('bThrow').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
 await shot(2,{dim:.5,holes:[{el:'#gz',pad:12},{el:'#bThrow',pad:6,round:60}],labels:[[m?195:640,m?270:470,m?'한 번 누르면 막대가 움직이고\n초록 가운데에서 한 번 더!':'한 번 누르면 막대가 움직이고, 초록 가운데에서 한 번 더!','c']],...(m?{touch:[[t[0]+22,t[1]+34]]}:{cursor:[[t[0]+20,t[1]+20,'']],keys:[[640,560,'Space']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 3) 투수 운영: 지친 투수와 1루 주자
 const mid=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,r.width,r.height];},s);
 await start(0);await p.evaluate(()=>{const g=__g3.state().g;g.on=[1,0,0];g.sta[0][0]=5;g.n+=60;BB.botOrder=()=>null;adv(.5);});
 let st=await mid('#hVs .stm'),o1=await mid('[data-o=pk0]'),o2=await mid('[data-o=sub]');
 await shot(3,{dim:.5,holes:[{el:'#hVs .pp',pad:6,round:16},{el:'#ops',pad:7}],labels:[[m?195:Math.max(215,st[0]-40),m?st[1]+52:(await mid('#tip'))[1]+58,'체력이 줄면 공이 느려지고 몰려요','t'],[m?195:o1[0]-20,o1[1]-(m?96:92),m?'견제로 주자를 묶고\n지친 투수는 바꿔요':'견제로 주자를 묶고, 지친 투수는 바꿔요','c']],...(m?{touch:[[o2[0]+14,o2[1]+26]]}:{cursor:[[o2[0]+20,o2[1]+14,'']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 4) 볼 배합과 수비 위치: 직구 다음, 병살 수비
 await start(0);await p.evaluate(()=>{const g=__g3.state().g;g.on=[1,0,0];g.seq=['fast'];g.n+=60;BB.botOrder=()=>null;adv(.5);__g3.ops('df');__g3.ops('df');adv(1.2);});
 let kb=await mid('#kinds'),o3=await mid('[data-o=df]');
 await shot(4,{dim:.5,holes:[{el:'#kinds',pad:12},{el:'[data-o=df]',pad:5},{el:'[data-o=ibb]',pad:5},{el:'#tip',pad:5}],labels:[[m?195:640,o3[1]-(m?92:84),m?'읽힘·기습을 보고 공을 고르고\n수비 위치를 정해요':'읽힘·기습을 보고 공을 고르고, 수비 위치를 정해요','c'],[m?195:290,(await mid('#tip'))[1]+(m?56:58),m?'상황에 맞는 야구 상식':'지금 상황에 맞는 야구 상식을 알려 줘요','t']],...(m?{touch:[[o3[0]+14,o3[1]+26]]}:{cursor:[[o3[0]+20,o3[1]+14,'']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 5) 공 따라가기: 공이 절반쯤 왔을 때
 await start(1);await p.evaluate(()=>{let i=0;while(i++<120&&__g3.state().g.ph==='pitch')adv(.05);const L=BV.live();adv(L.arr-TT-.24);const q=L.pit;__g3.cur.x=q.x-.2;__g3.cur.y=Math.max(.3,q.y-.12);BV.draw(1e-4);});
 const q=await p.evaluate(()=>{const L=BV.live().pit;return [L.x,L.y,__g3.cur.x,__g3.cur.y];});a=await xy(q[0],q[1]);let c=await xy(q[2],q[3]);z=await box([Math.min(q[0],q[2])-.3,Math.min(q[1],q[3])-.12],[Math.max(q[0],q[2])+.3,Math.max(q[1],q[3])+.14],6);
 await shot(5,{dim:.45,holes:[z],arrows:[{pts:[[c[0],c[1]],[a[0],a[1]]]}],labels:[[a[0]+(m?-20:60),a[1]-(m?70:90),'흰 동그라미 = 공이 올 곳','c'],[m?195:a[0]+250,m?c[1]+70:a[1]+10,m?'화면을 끌어 배트 고리를 맞춰요':'마우스로 배트 고리를 맞춰요','t']],...(m?{touch:[[Math.max(60,c[0]-60),c[1]+40]]}:{cursor:[[c[0],c[1],'']]})});
 // 6) 때 맞추기: 공이 닿기 직전
 await p.evaluate(()=>{const L=BV.live();__g3.cur.x=L.pit.x;__g3.cur.y=L.pit.y-.03;adv(L.arr-TT-.07);});
 z=await box([q[0]-.32,q[1]-.16],[q[0]+.32,q[1]+.14],6);const b=await p.evaluate(()=>{const r=document.getElementById('bSwing').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
 await shot(6,{dim:.45,holes:[z,{el:'#bSwing',pad:6,round:60},{el:'#bPow',pad:4,round:60}],labels:[[m?195:640,a[1]+(m?-90:-110),m?'동그라미가 다 줄면 스윙!':'동그라미가 다 줄어들 때 클릭!','c'],[m?180:b[0]-190,b[1]-(m?92:90),m?'강한 스윙: 멀리, 대신 어려워요':'오른쪽 클릭 = 강한 스윙 (멀리, 대신 어려워요)','c']],...(m?{touch:[[b[0]+22,b[1]+34]]}:{cursor:[[a[0],a[1],'']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 7) 공격 작전
 await start(1);await p.evaluate(()=>{const g=__g3.state().g;g.on=[1,0,0];g.up[1]=2;g.n+=60;BB.botOrder=()=>null;BB.botDef=()=>0;adv(.1);__g3.rt().wait=99;adv(.4);__g3.ops('lead');__g3.ops('st0');adv(.6);});
 o1=await mid('[data-o=st0]');const os=await mid('#ops');
 await shot(7,{dim:.45,holes:[{el:'#ops',pad:8}],labels:[[m?195:os[0]+60,os[1]-os[3]/2-(m?64:56),m?'공이 오기 전에 작전을 골라요':'공이 오기 전에 도루·리드·번트·대타를 골라요','c']],...(m?{touch:[[o1[0]+14,o1[1]+24]]}:{cursor:[[o1[0]+16,o1[1]+12,'']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 8) 수동 주루: 깊은 안타에 주자 둘
 await start(1);await p.evaluate(()=>{const g=__g3.state().g;g.on=[1,0,0];g.n+=60;adv(.1);
  const pv=(sd,q)=>{const c=q;return [c,BB.preview(c,{dt:.012,x:c.pit.x,y:c.pit.y-.02,pw:1,m:1},sd)];};
  const q0=JSON.parse(JSON.stringify(g));BB.throwIt(q0,{k:'fast',x:.07,y:.76,q:0,lv:1},7);let sd=1;for(;sd<1500;sd++){const r=pv(sd,q0)[1];if(r&&r.live===1&&!r.fl.fly&&r.fl.f===8&&r.fl.t>3.4)break;}
  BB.seedOf=(a,n,k)=>k===2?sd:7;__g3.act({t:'pitch',k:'fast',x:.07,y:.76,q:0,lv:1});adv(.1);let i=0;while(i++<200&&TT<BV.live().arr-.1)adv(1/30);const P=BV.live().pit;__g3.cur.x=P.x;__g3.cur.y=P.y-.02;__g3.act({t:'swing',sw:{dt:.012,x:P.x,y:P.y-.02,pw:1,m:1}});adv(2.6);__g3.runner(1);adv(1.1);});
 const gg=await mid('#bGo'),mm=await mid('#mini');
 await shot(8,{dim:.4,holes:[{el:'#mini',pad:5,round:18},{el:'#bGo',pad:6,round:60},{el:'#bBack',pad:5,round:60}],labels:[[m?195:gg[0]-190,gg[1]-(m?gg[3]/2+190:104),m?'갈 수 있으면 진루, 위험하면 귀루':'갈 수 있으면 진루(↑), 위험하면 귀루(↓)','c'],[m?120:mm[0]+105,mm[1]+(m?-108:118),m?'주자를 누르면 따로 지시':'주자를 누르면 그 주자만 지시해요','t']],...(m?{touch:[[gg[0]+22,gg[1]+34]]}:{cursor:[[gg[0]+18,gg[1]+18,'']]})});
};
