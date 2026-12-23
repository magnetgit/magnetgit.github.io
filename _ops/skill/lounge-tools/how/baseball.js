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
 await shot(1,{dim:.45,holes:[z,{el:'#kinds',pad:6}],labels:[[m?195:640,(m?a[1]+62:a[1]+70),m?'화면을 끌어 과녁을 옮겨요':'마우스로 과녁을 옮겨요','t'],[m?195:640,m?446:640,m?'구종을 골라요':'구종을 골라요 (숫자 1~5)','c']],...(m?{touch:[[a[0]-60,a[1]+34]],arrows:[{pts:[[a[0]-52,a[1]+28],[a[0]-8,a[1]+4]]}]}:{cursor:[[a[0],a[1],'']]})});
 // 2) 막대
 await p.evaluate(()=>{adv(.4);__g3.main();adv(.40);});
 const t=await p.evaluate(()=>{const r=document.getElementById('bThrow').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
 await shot(2,{dim:.5,holes:[{el:'#gz',pad:12},{el:'#bThrow',pad:6,round:60}],labels:[[m?195:640,m?270:470,m?'한 번 누르면 막대가 움직이고\n초록 가운데에서 한 번 더!':'한 번 누르면 막대가 움직이고, 초록 가운데에서 한 번 더!','c']],...(m?{touch:[[t[0]+22,t[1]+34]]}:{cursor:[[t[0]+20,t[1]+20,'']],keys:[[640,560,'Space']]})});
 await p.evaluate(()=>{window.confirm=()=>true;document.getElementById('bQuit').click();});await p.waitForTimeout(300);
 // 3) 공 따라가기: 공이 절반쯤 왔을 때
 await start(1);await p.evaluate(()=>{let i=0;while(i++<120&&__g3.state().g.ph==='pitch')adv(.05);const L=BV.live();adv(L.arr-TT-.24);const q=L.pit;__g3.cur.x=q.x-.2;__g3.cur.y=Math.max(.3,q.y-.12);BV.draw(1e-4);});
 const q=await p.evaluate(()=>{const L=BV.live().pit;return [L.x,L.y,__g3.cur.x,__g3.cur.y];});a=await xy(q[0],q[1]);let c=await xy(q[2],q[3]);z=await box([Math.min(q[0],q[2])-.3,Math.min(q[1],q[3])-.12],[Math.max(q[0],q[2])+.3,Math.max(q[1],q[3])+.14],6);
 await shot(3,{dim:.45,holes:[z],arrows:[{pts:[[c[0],c[1]],[a[0],a[1]]]}],labels:[[a[0]+(m?-20:60),a[1]-(m?70:90),'흰 동그라미 = 공이 올 곳','c'],[m?195:a[0]+250,m?c[1]+70:a[1]+10,m?'화면을 끌어 배트 고리를 맞춰요':'마우스로 배트 고리를 맞춰요','t']],...(m?{touch:[[Math.max(60,c[0]-60),c[1]+40]]}:{cursor:[[c[0],c[1],'']]})});
 // 4) 때 맞추기: 공이 닿기 직전
 await p.evaluate(()=>{const L=BV.live();__g3.cur.x=L.pit.x;__g3.cur.y=L.pit.y-.03;adv(L.arr-TT-.07);});
 z=await box([q[0]-.32,q[1]-.16],[q[0]+.32,q[1]+.14],6);const b=await p.evaluate(()=>{const r=document.getElementById('bSwing').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];});
 await shot(4,{dim:.45,holes:[z,{el:'#bSwing',pad:6,round:60},{el:'#bPow',pad:4,round:60}],labels:[[m?195:640,a[1]+(m?-90:-110),m?'동그라미가 다 줄면 스윙!':'동그라미가 다 줄어들 때 클릭!','c'],[m?180:b[0]-190,b[1]-(m?92:90),m?'강한 스윙: 멀리, 대신 어려워요':'오른쪽 클릭 = 강한 스윙 (멀리, 대신 어려워요)','c']],...(m?{touch:[[b[0]+22,b[1]+34]]}:{cursor:[[a[0],a[1],'']]})});
};
