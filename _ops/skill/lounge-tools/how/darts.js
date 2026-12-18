module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(600);if(await p.isVisible('#bStart'))await p.click('#bStart');
 await p.waitForTimeout(3500);
 const C=m?[195,347,178]:[638,414,212];  // board center x,y,r
 const st=[C[0],C[1]+40],en=[C[0],C[1]-C[2]*0.48];
 await p.mouse.move(st[0],st[1]);await p.mouse.down();await p.mouse.move(en[0],en[1],{steps:10});await p.waitForTimeout(1000);
 const hole={r:[(C[0]-C[2])/K.W,(C[1]-C[2])/K.Hh,2*C[2]/K.W,2*C[2]/K.Hh],circle:true,pad:2};
 await shot(1,{holes:[hole],arrows:[{pts:[[en[0],C[1]+C[2]*0.62],[en[0],en[1]+78]]}],
   touch:m?[[en[0],en[1]+40]]:[],cursor:m?[]:[[en[0]+4,en[1]+6,'꾹']],
   labels:[[C[0],C[1]+C[2]+(m?44:40),m?'과녁을 누른 채 움직여 겨누기\n오래 누르고 있을수록 덜 흔들려요':'마우스 왼쪽 버튼을 누른 채 움직여 겨누기\n오래 누르고 있을수록 덜 흔들려요','c']]});
 await p.mouse.up();await p.waitForTimeout(350);
 const g=(await rects(['#fGauge']))[0];
 await shot(2,{holes:[{el:'#fGauge',pad:6},{r:[(en[0]-16)/K.W,(en[1]-16)/K.Hh,32/K.W,32/K.Hh],circle:true,pad:4}],
   touch:m?[[C[0]+C[2]*0.55,C[1]+C[2]*0.25]]:[],cursor:m?[]:[[C[0]+C[2]*0.55,C[1]+C[2]*0.25,'클릭']],
   labels:[[g[1]+g[3]/2,g[2]-14,m?'바늘이 가운데(초록)에 오면\n화면을 한 번 더 톡!':'바늘이 가운데(초록)에 오면\n한 번 더 클릭!','b'],[en[0],en[1]-28,'손을 떼면 여기로 고정','b']]});
 // throw: click when needle near center -> just click
 for(let i=0;i<400;i++){const k=await p.evaluate(()=>{const n=document.getElementById('gNeedle').getBoundingClientRect(),b=document.getElementById('gBar').getBoundingClientRect();return Math.abs(n.x+n.width/2-(b.x+b.width/2))/b.width;});if(k<0.03)break;await p.waitForTimeout(8);}
 await p.mouse.click(C[0]+C[2]*0.55,C[1]+C[2]*0.25);await p.waitForTimeout(1800);
 const r=await rects(['#hChips','#fDarts','#fTimer','#bSheet']);
 const L=m?[[r[0][1]+8,r[0][2]+r[0][4]+12,'내 점수 · 몇 번째 차례','tl'],[r[1][1]+r[1][3]/2,r[1][2]-16,'이번 차례 다트 3발 점수\n아래 노란 줄은 남은 시간(30초)','b'],[r[3][1]+r[3][3]/2,r[3][2]+r[3][4]+100,'모두의 점수표','t']]
           :[[r[0][1]+8,r[0][2]+r[0][4]+12,'내 점수 · 몇 번째 차례','tl'],[r[1][1]+r[1][3]/2,r[1][2]-16,'이번 차례 다트 3발 점수\n아래 노란 줄은 남은 시간(30초)','b'],[r[3][1]+r[3][3]/2-40,r[3][2]+r[3][4]+60,'모두의 점수표','t']];
 await shot(3,{holes:[{el:'#hChips',pad:4},{el:'#fDarts',pad:5},{el:'#fTimer',pad:6},{el:'#bSheet',pad:4}],
   labels:L,arrows:[{pts:[[r[3][1]+r[3][3]/2-(m?0:40),r[3][2]+r[3][4]+(m?98:58)],[r[3][1]+r[3][3]/2,r[3][2]+r[3][4]+16]],w:5}]});
};
