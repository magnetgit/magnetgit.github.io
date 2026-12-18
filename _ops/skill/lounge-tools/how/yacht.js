module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');
 for(let i=0;i<40;i++){await p.waitForTimeout(500);if(await p.evaluate(()=>{const b=document.getElementById('bRoll');return !document.getElementById('play').hidden&&!b.disabled&&!b.hidden&&YV.state().roll&&!YV.busy();}))break;}
 await p.waitForTimeout(800);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 let r=await rects(['#bRoll','#card','#hChips','#bSheet','#fTurn']);const rb=r[0];
 await shot(1,Object.assign({holes:[{el:'#bRoll',pad:6}],
   labels:[[rb[1]+rb[3]/2,rb[2]-16,m?'흔들기를 누르면\n주사위가 컵에 들어가 흔들려요\n(나무 컵을 눌러도 돼요)':'흔들기 클릭 (나무 컵을 눌러도 돼요)\n컵에 주사위가 들어가 흔들려요','b']],
   keys:m?[]:[[rb[1]+rb[3]+90,rb[2]+rb[4]/2,'Space']]},ic(rb[1]+rb[3]/2+20,rb[2]+rb[4]/2+6,'클릭')));
 await p.click('#bRoll');for(let i=0;i<30;i++){await p.waitForTimeout(300);if(await p.evaluate(()=>YV.state().mode==='shake'))break;}await p.waitForTimeout(500);
 r=await rects(['#bRoll','#bCancel']);
 await shot(2,Object.assign({holes:[{el:'#bRoll',pad:6},{el:'#bCancel',pad:6}],
   labels:[[r[0][1],r[0][2]-16,'던지기: 컵을 기울여 쏟아요\n(한 차례에 3번까지)','bl'],[r[1][1]+r[1][3],r[1][2]-(m?100:90),'취소: 굴린 횟수를\n쓰지 않아요','br']],
   keys:m?[]:[[r[0][1]-70,r[0][2]+r[0][4]/2,'Space'],[r[1][1]+r[1][3]+60,r[1][2]+r[1][4]/2,'Esc']]},ic(r[0][1]+r[0][3]/2+20,r[0][2]+r[0][4]/2+6,'클릭')));
 console.log('before',await p.evaluate(()=>[YV.state().mode,document.getElementById('bRoll').textContent,!!document.getElementById('annO')]));
 await p.click('#bRoll');await p.waitForTimeout(500);
 console.log('after',await p.evaluate(()=>[YV.state().mode,document.getElementById('bRoll').textContent]));
 for(let i=0;i<120;i++){await p.waitForTimeout(400);if(await p.evaluate(()=>YV.state().pick&&!YV.busy()&&YV.state().mode==='idle'))break;}
 await p.waitForTimeout(700);
 const D=await p.evaluate(()=>[0,1,2,3,4].map(i=>YV.dieAt(i)));
 // hold die 0 and 1 by clicking
 let bi=0;D.forEach((q,i)=>{if(q[0]-q[1]<D[bi][0]-D[bi][1])bi=i;});
 await p.keyboard.press(String(bi+1));await p.waitForTimeout(1200);
 const D2=await p.evaluate(()=>[0,1,2,3,4].map(i=>YV.dieAt(i)));
 r=await rects(['#bRoll','#card']);
 await shot(3,Object.assign({holes:D2.map(q=>({r:[(q[0]-26)/K.W,(q[1]-26)/K.Hh,52/K.W,52/K.Hh],circle:true,pad:0}))
   .concat([{el:'#bRoll',pad:6}]),
   labels:[[K.W/2,Math.min(...D2.map(q=>q[1]))-60,m?'남길 주사위를 톡 → 아래 칸에 고정\n다시 누르면 풀려요':'남길 주사위를 클릭하거나 숫자 1~5 키\n→ 아래 칸에 고정, 다시 누르면 풀려요','b'],
     [r[0][1]+r[0][3]/2,r[0][2]-12,m?'다시 흔들기:\n고정 안 한 것만 굴려요':'다시 흔들기: 고정 안 한 것만 다시 굴려요','b']]},ic(D2[bi][0]+8,D2[bi][1]+10,'클릭')));
 r=await rects(['#card','#hChips','#bSheet']);
 await shot(4,{holes:[{el:'#card',pad:4},{el:'#hChips',pad:4},{el:'#bSheet',pad:4}],
   labels:[[r[0][1]+r[0][3]/2,r[0][2]-14,m?'노란 칸 = 지금 적을 수 있는 점수\n가장 밝은 칸이 추천, 한 칸을 톡':'노란 칸 = 지금 적을 수 있는 점수\n가장 밝은 칸이 추천, 한 칸을 클릭','b'],
     [r[1][1]+r[1][3]/2,r[1][2]+r[1][4]+12,'다른 사람 판 (누르면 크게)','t']]});
};
