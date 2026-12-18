module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(600);if(await p.isVisible('#bStart'))await p.click('#bStart');
 for(let i=0;i<40;i++){await p.waitForTimeout(500);if(await p.evaluate(()=>GV.state().on))break;}
 await p.waitForTimeout(800);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 const B=m?[195,503]:[640,596];
 const y1=m?420:470;
 // page1 direction
 await shot(1,Object.assign({dim:.45,holes:[],
   arrows:[{pts:[[B[0]-(m?130:260),y1],[B[0],y1-(m?30:40)],[B[0]+(m?130:260),y1]],both:true}],
   labels:[[B[0],y1-(m?90:110),m?'화면을 옆으로 끌어서\n치는 방향을 정해요':'마우스를 누른 채 옆으로 끌어\n치는 방향을 정해요 (키보드 ← →)','b']]},ic(B[0]+(m?130:260),y1,'끌기')));
 // page2 pull
 const sx=B[0]+(m?95:200),sy=m?370:430;
 await p.mouse.move(sx,sy);await p.mouse.down();await p.mouse.move(sx,sy+(m?12:12),{steps:2});await p.mouse.move(sx,sy+(m?140:180),{steps:10});await p.waitForTimeout(300);
 const gr=await rects(['#gauge']);console.log(gr);
 await shot(2,Object.assign({holes:[{el:'#gauge',pad:8}],
   arrows:[{pts:[[sx,sy-10],[sx,sy+(m?110:150)]]}],
   labels:[[m?12:sx-60,m?sy+60:sy+80,m?'누른 채 아래로\n당겼다가 놓으면 쳐요':'누른 채 아래로 당겼다가\n떼면 쳐요',m?'l':'r'],
     [gr[0][1]+4,gr[0][2]+gr[0][4]+14,'당긴 길이 = 세기\n놓을 때 바늘이 가운데면 똑바로','tl']]},ic(sx,sy+(m?140:180),'꾹')));
 await p.mouse.move(sx,sy,{steps:6});await p.mouse.up();await p.waitForTimeout(300);
 // page3: clubs / wind / map
 const r=await rects(['#clubs','#wind','#map','#hChips']);
 await shot(3,{holes:[{el:'#clubs',pad:6},{el:'#wind',pad:4},{el:'#map',pad:4},{el:'#hChips',pad:4}],
   labels:[[r[0][1]+r[0][3]/2,r[0][2]-14,m?'◀ ▶ 채(클럽) 바꾸기':'◀ ▶ 또는 키보드 ↑ ↓ 로 채 바꾸기','b'],
     [r[1][1]+(m?4:4),r[1][2]+r[1][4]+14,'바람 방향·세기\n공이 놓인 땅','tl'],
     [r[2][1]+r[2][3],r[2][2]+r[2][4]+14,'코스 지도','tr'],
     [r[3][1]+(m?178:250),r[3][2]+r[3][4]/2,'타수 (E = 기준 타수)','l']]});
};
