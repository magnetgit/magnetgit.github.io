module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(600);if(await p.isVisible('#bStart'))await p.click('#bStart');
 for(let i=0;i<60;i++){await p.waitForTimeout(500);if(await p.evaluate(()=>!document.getElementById('ctl').classList.contains('off')&&PV.state().on&&!PV.busy()))break;}
 await p.waitForTimeout(800);
 const st=await p.evaluate(()=>PV.state());
 // cue ball position: if hand use ox/oy; else ask balls
 const cb=await p.evaluate(()=>{const s=PV.state();return PV.screen(s.ox||0,s.oy||0);});
 console.log('state',JSON.stringify({hand:st.hand,ox:st.ox,oy:st.oy,mode:st.mode}),cb);
 await raw('turn');
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 const T=m?[200,300]:[900,300];
 // page 1: aim — drag around / tap
 const r=await rects(['#pw','#ctl','#bView','#bL','#bSpin','#bR','#hChips','#fTimer']);
 const tbl=m?{r:[24/390,98/664,284/390,460/664]}:{r:[0.012,0.145,0.955,0.70]};
 await shot(1,Object.assign({holes:[Object.assign({pad:0,round:16},tbl)],
   arrows:[{pts:m?[[90,250],[200,170],[290,250]]:[[640,200],[900,120],[1130,260]],w:7}],
   labels:[[m?195:640,m?540:610,m?'당구대를 끌어서 큐를 돌리거나\n겨눌 곳을 톡 눌러요':'당구대를 마우스로 끌어 큐를 돌리거나\n겨눌 곳을 클릭해요','c']]},ic(m?90:640,m?250:200,'끌기')));
 // page 2: pull bar
 const pw=r[0];
 await p.mouse.move(pw[1]+pw[3]/2,pw[2]+20);await p.mouse.down();await p.mouse.move(pw[1]+pw[3]/2,pw[2]+pw[4]*0.6,{steps:8});await p.waitForTimeout(300);
 await shot(2,Object.assign({holes:[{el:'#pw',pad:6}],
   arrows:[{pts:[[pw[1]-(m?26:40),pw[2]+30],[pw[1]-(m?26:40),pw[2]+pw[4]*0.62]]}],
   labels:[[pw[1]-(m?44:70),pw[2]+pw[4]*0.35,m?'막대를 아래로\n당겼다 놓으면 쳐요\n\n많이 당길수록\n세게 쳐요':'오른쪽 막대를 마우스로\n아래로 당겼다 놓으면 쳐요\n많이 당길수록 세게 쳐요','r']]},ic(pw[1]+pw[3]/2,pw[2]+pw[4]*0.6,'')));
 // cancel pull: move back up and release at top
 await p.mouse.move(pw[1]+pw[3]/2,pw[2]+5,{steps:6});await p.mouse.up();await p.waitForTimeout(400);
 const ok=await p.evaluate(()=>PV.state().on);console.log('still aiming',ok);
 // page 3: buttons
 const b=r.slice(2,6);
 await shot(3,{holes:[{el:'#bView',pad:4},{el:'#bL',pad:4},{el:'#bR',pad:4},{el:'#bSpin',pad:4,circle:true},{el:'#hChips',pad:4}].concat(m?[]:[]),
   labels:[[b[0][1]+b[0][3]/2-(m?10:0),b[0][2]-(m?70:60),'큐 시점 ↔\n위에서 보기','b'],
     [b[2][1]+b[2][3]/2,b[2][2]-(m?150:150),'흰 공의 칠 곳\n(밀기·끌기·회전)','b'],
     [b[3][1]+b[3][3]/2+(m?10:40),b[3][2]-(m?70:60),m?'◀ ▶ 조금씩\n돌리기':'◀ ▶ 조금씩 돌리기\n(키보드 ← →, Shift)','b'],
     [r[6][1]+r[6][3]/2,r[6][2]+r[6][4]+14,'내 공(민무늬/줄무늬)과 차례','t']],
   arrows:[{pts:[[b[2][1]+b[2][3]/2,b[2][2]-(m?100:96)],[b[2][1]+b[2][3]/2,b[2][2]-12]],w:5}]});
};
