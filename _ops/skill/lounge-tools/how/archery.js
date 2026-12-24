// 바람 양궁 설명서 그림: 실제 게임을 봇 3명과 띄워 장면마다 멈추고 찍음(window.__arPause = 시간 멈춤)
module.exports=async(p,K,shot)=>{
 const m=K.m,cx=K.W/2,cy=K.Hh*.6;
 await p.evaluate(()=>__g3.solo(3,2,6,2));
 await p.waitForFunction(()=>__g3.my()&&__g3.my().st==='ready',null,{timeout:30000});await p.waitForTimeout(700);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 // 2) 바람 읽기(당기기 전, 넓은 화면)
 await p.evaluate(()=>{window.__arPause=1;});await p.waitForTimeout(300);
 await shot(2,{dim:.45,holes:[{el:'#wind',pad:6},{r:m?[.06,.5,.88,.13]:[.25,.37,.5,.17],round:16}],
   labels:[[cx,m?K.Hh*.2:K.Hh*.2,m?'바람 화살표 = 부는 쪽과 세기\n(위가 과녁 쪽)':'바람 화살표 = 바람이 부는 쪽과 세기 (위가 과녁 쪽)','t'],
     [cx,K.Hh*(m?.65:.56),m?'깃발과 바람 자루도\n같은 바람을 보여 줘요\n화살은 그쪽으로 밀려요':'깃발과 바람 자루도 같은 바람을 보여 줘요\n화살은 그쪽으로 밀리니까 반대쪽으로 비켜 겨눠요','t']]});
 // 1) 누르고 끌고 떼기
 await p.evaluate(()=>{window.__arPause=0;__g3.draw(.1,-.04);});await p.waitForTimeout(900);await p.evaluate(()=>{window.__arPause=1;});
 const tx=m?cx+40:cx+170,ty=m?K.Hh*.84:K.Hh*.74;
 await shot(1,Object.assign({dim:.3,holes:[{r:m?[.18,.4,.64,.4]:[.35,.33,.3,.55],round:999}],
   arrows:[{pts:[[tx-(m?90:130),ty],[tx+(m?90:130),ty]],both:true},{pts:[[tx,ty-(m?70:90)],[tx,ty+(m?50:60)]],both:true}],
   labels:[[cx,m?K.Hh*.14:K.Hh*.13,m?'누르고 있으면 활을 당겨\n과녁이 크게 보여요':'누르고 있으면 활을 당겨 과녁이 크게 보여요','t'],
     [m?cx-70:cx,m?K.Hh*.9:K.Hh*.9,m?'누른 채 끌어서 조준\n손을 떼면 발사':'누른 채 끌어서 조준 고리를 옮기고 → 떼면 발사','b']],
   keys:m?[]:[[cx-330,ty,'Space'],[cx-250,ty,'← ↑ ↓ →']]},ic(tx,ty,'끌기')));
 // 3) 손떨림과 시간
 await p.evaluate(()=>{const y=__g3.my();y.drawAt=Date.now()-9500;y.t0=Date.now()-13000;window.__arPause=0;});await p.waitForTimeout(450);await p.evaluate(()=>{window.__arPause=1;});
 await shot(3,{dim:.4,holes:[{el:'#fTimer',pad:8},{r:m?[.28,.47,.44,.26]:[.4,.43,.2,.34],round:999}],
   arrows:[{pts:[[cx-(m?50:70),cy-(m?40:50)],[cx,cy-(m?75:100)],[cx+(m?50:70),cy-(m?40:50)]],dash:1,both:true}],
   labels:[[cx,m?K.Hh*.2:K.Hh*.17,m?'오래 당기면 손이 점점 떨려요\n바람이 잦아든 때 놓아요':'오래 당기고 있으면 손이 점점 떨려요 · 바람이 잦아든 때를 골라 놓아요','t'],
     [cx,K.Hh*(m?.8:.86),m?'화살 하나에 20초\n막대가 다 줄면 0점':'화살 하나에 20초 · 막대가 다 줄면 그 화살은 0점','b']]});
 // 4) 함께 쏘기: 한 발 쏜 뒤 이름표·점수 칸
 await p.evaluate(()=>{window.__arPause=0;const y=__g3.my();y.st='ready';y.t0=Date.now();__g3.shoot(.03,.02,1);});
 await p.waitForFunction(()=>__g3.my().st==='ready'&&__g3.my().n>=1,null,{timeout:20000});await p.waitForTimeout(5200);await p.evaluate(()=>{window.__arPause=1;});
 await shot(4,{dim:.5,holes:[{el:'#hChips',pad:6},{el:'#hMe',pad:6}],
   labels:[[cx,K.Hh*(m?.42:.36),m?'모두 같은 바람을 동시에 쏴요\n이름표를 누르면\n그 사람 과녁을 구경해요':'모두 같은 바람을 자기 사로에서 동시에 쏴요\n이름표를 누르면 그 사람 과녁을 구경해요','t'],
     [cx,K.Hh*(m?.7:.66),m?'쏘는 중인 방에도 들어가\n첫 화살부터 쏠 수 있어요':'쏘는 중인 방에도 들어가 첫 화살부터 같은 바람으로 쏠 수 있어요','c']]});
};
