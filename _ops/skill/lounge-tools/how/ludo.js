const LANE=K=>K.m?[{r:[180/390,300/664,30/390,108/664],pad:4,round:6}]:[{r:[608/1280,396/800,62/1280,208/800],pad:4,round:8}];
const LANEL=K=>K.m?[[195,250,'내 색 도착 칸 (여기만 안전)\n상대 말이 있는 칸에 멈추면 잡아요','b']]:[[1270,230,'내 색 도착 칸 (여기만 안전)\n상대 말이 있는 칸에 멈추면 잡아요','r']];
module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(600);if(await p.isVisible('#bStart'))await p.click('#bStart');
 for(let i=0;i<60;i++){await p.waitForTimeout(500);if(await p.evaluate(()=>LV.state().canRoll&&document.getElementById('bRoll').style.visibility==='visible'))break;}
 await p.waitForTimeout(600);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 const d=await p.evaluate(()=>LV.dieAt());const r=await rects(['#bRoll','#hChips','#fTimer']);
 const rb=r[0];
 await shot(1,Object.assign({holes:[{el:'#bRoll',pad:6},{r:[(d[0]-48)/K.W,(d[1]-48)/K.Hh,96/K.W,96/K.Hh],circle:true,pad:4}],
   labels:[[rb[1]+rb[3]/2,m?d[1]-56:rb[2]-50,m?'주사위 굴리기\n(판 위 주사위를 눌러도 돼요)':'주사위 굴리기 클릭\n(판 위 주사위를 눌러도 돼요)','b']],
   keys:m?[]:[[rb[1]+rb[3]+110,rb[2]+rb[4]/2,'Space']]},ic(rb[1]+rb[3]/2+30,rb[2]+rb[4]/2+6,'클릭')));
 if(!m) await p.evaluate(()=>{const e=document.createElement('div');}) ;
 await p.evaluate(()=>{crypto.getRandomValues=function(a){a[0]=5;return a;};});
 for(let t=0;t<3;t++){
  for(let i=0;i<30;i++){await p.waitForTimeout(400);if(await p.evaluate(()=>LV.state().canRoll&&document.getElementById('bRoll').style.visibility==='visible'))break;}
  await p.click('#bRoll');
  let got=false;for(let i=0;i<20;i++){await p.waitForTimeout(400);if(await p.evaluate(()=>!!LV.state().pick)){got=true;break;}}
  if(got)break;}
 await p.waitForTimeout(900);
 const st=await p.evaluate(()=>{const s=LV.state();const me=s.pick?null:null;return {pick:s.pick};});
 const seat=await p.evaluate(()=>{const s=LV.state();for(let i=0;i<4;i++){try{const a=LV.at(i,0);}catch(e){}}return null;});
 // find which seat is mine: tokens positions of pick list for each seat; try seat 0..3 and choose the one LV.pick refers to
 const pts=await p.evaluate(()=>{const s=LV.state();const out=[];for(let q=0;q<4;q++){try{out.push(s.pick.map(k=>LV.at(q,k)));}catch(e){out.push(null);}}return out;});
 console.log(JSON.stringify(st),JSON.stringify(pts).slice(0,300));
 await raw('pick');
 const P=pts[0];

 await shot(2,Object.assign({holes:P.map(q=>({r:[(q[0]-24)/K.W,(q[1]-30)/K.Hh,48/K.W,52/K.Hh],circle:true,pad:2})).concat([{el:'#fTurn',pad:6}]),
   labels:[[K.W/2,m?150:120,m?'움직일 수 있는 말에 테두리가 생겨요\n옮길 말을 톡 누르세요':'움직일 수 있는 말에 테두리가 생겨요\n옮길 말을 클릭하세요','t'],
     [K.W-(m?8:10),m?360:660,'6이 나오면\n집에서 말을 꺼내고\n한 번 더 굴려요','r']]},ic(P[1][0]+6,P[1][1]+8,'클릭')));
 const r2=await rects(['#hChips','#fTimer']);
 await shot(3,{holes:[{el:'#hChips',pad:4},{el:'#fTimer',pad:6}].concat(LANE(K)),
   arrows:K.m?[]:[{pts:[[1080,280],[684,470]],w:6}],labels:[[r2[0][1]+(m?250:r2[0][3]+16),r2[0][2]+r2[0][4]/2,'도착한 말 수','l'],[r2[1][1]+r2[1][3]/2,r2[1][2]-12,'남은 시간 (20초, 지나면 저절로 둬요)','b']].concat(LANEL(K))});
};
