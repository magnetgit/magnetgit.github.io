module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(600);if(await p.isVisible('#bStart'))await p.click('#bStart');
 await p.waitForTimeout(5000);
 const B=m?[195,538]:[640,644];
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 // page1: drag sideways
 await shot(1,Object.assign({holes:[{r:[(B[0]-34)/K.W,(B[1]-34)/K.Hh,68/K.W,68/K.Hh],circle:true,pad:4}],
   arrows:[{pts:[[B[0]-(m?120:170),B[1]+(m?40:30)],[B[0]+(m?120:170),B[1]+(m?40:30)]],both:true}],
   labels:[[B[0],B[1]-(m?150:120),m?'공을 옆으로 끌어서\n서는 자리를 잡아요':'마우스를 누른 채 옆으로 끌어서\n서는 자리를 잡아요','b']]},ic(B[0]+8,B[1]+6,'끌기')));
 // page2: flick up / hook
 const top=m?[195,300]:[640,330];
 await shot(2,Object.assign({dim:.5,holes:[{r:[(B[0]-34)/K.W,(B[1]-34)/K.Hh,68/K.W,68/K.Hh],circle:true,pad:4}],
   arrows:[{pts:[[B[0],B[1]-44],[top[0],top[1]]]},{pts:[[B[0]-(m?30:40),B[1]-40],[B[0]-(m?150:260),(B[1]+top[1])/2],[top[0]+(m?20:30),top[1]-10]],dash:true,col:'#7fe0ff'}],
   labels:[[top[0]-(m?20:120),top[1]-14,m?'위로 휙 튕기면 굴러가요\n빠를수록 세게, 비스듬히 = 그 방향':'누른 채 위로 휙 올리고 떼면 굴러가요\n빠를수록 세게, 비스듬히 = 그 방향','b'],
     [m?K.W-6:B[0]+120,(B[1]+top[1])/2+(m?40:20),'활처럼 휘게 끌면 커브공\n불룩한 쪽으로 나갔다가\n휘어 들어와요',m?'r':'l']]},ic(B[0]+8,B[1]+6,'')));
 // page3: panels
 const r=await rects(['#pW','#hFrames','#pinMon','#hChips','#fTimer']);
 const L=[[r[0][1]+r[0][3]+12,r[0][2]+r[0][4]/2,'던질 공 고르기\n(대기실에서 2개 고름)','l'],
   [r[1][1]+r[1][3]/2,r[1][2]+r[1][4]+12,'10프레임 점수판','t'],
   [r[2][1]+r[2][3]+12,r[2][2]+r[2][4]/2+30,'남은 핀','l'],
   [r[4][1]+r[4][3]/2,r[4][2]-10,'남은 시간 (40초)','b']];
 await shot(3,{holes:[{el:'#pW',pad:6},{el:'#hFrames',pad:4},{el:'#pinMon',pad:4},{el:'#hChips',pad:4},{el:'#fTimer',pad:6}],labels:L});
};
