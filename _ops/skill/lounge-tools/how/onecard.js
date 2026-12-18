module.exports=async(p,K,shot,raw,rects)=>{
 const m=K.m;
 let ok=false;
 for(let attempt=0;attempt<6&&!ok;attempt++){
  if(attempt){await p.reload();await p.waitForTimeout(2500);await p.addScriptTag({path:require('path').join(__dirname,'ann.js')});await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf{visibility:hidden!important}'});}
  await p.click('#bSolo');await p.waitForTimeout(700);await p.click('#modal button.pri');
  for(let i=0;i<60;i++){await p.waitForTimeout(500);if(await p.evaluate(()=>!document.getElementById('bPlay').hidden||!document.getElementById('bDraw').hidden))break;}
  await p.waitForTimeout(1200);
  ok=await p.evaluate(()=>{const d=OV.dbg().disc;const t=d[d.length-1];if(!t)return false;const at=document.getElementById('cen').textContent;if(/공격/.test(at))return false;
    return OV.handCards().some(c=>c[0]===t[0]||c.slice(1)===t.slice(1));});
 }
 if(!ok){console.log('no playable');return;}
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 const info=await p.evaluate(()=>{const d=OV.dbg().disc;const t=d[d.length-1];const hc=OV.handCards();return {t,hand:hc.map(c=>[c,OV.cardRect(c),c[0]===t[0]||c.slice(1)===t.slice(1)]),disc:OV.discAt(),deck:OV.deckAt(),ht:OV.handTop()};});
 const pl=info.hand.filter(h=>h[2]);const c0=pl[0][1];
 const hx0=Math.min(...info.hand.map(h=>h[1].x)),hx1=Math.max(...info.hand.map(h=>h[1].x+h[1].w)),hy0=Math.min(...info.hand.map(h=>h[1].y));
 const DS=info.disc,dr=m?48:80;
 const r=await rects(['#bSort','#bDraw','#fTurn']);
 // page1
 await shot(1,Object.assign({holes:[{r:[(DS[0]-dr)/K.W,(DS[1]-dr)/K.Hh,2*dr/K.W,2*dr/K.Hh],circle:true,pad:0}].concat(pl.map(h=>({r:[h[1].x/K.W,h[1].y/K.Hh,h[1].w/K.W,h[1].h/K.Hh],pad:3,round:10}))),
   labels:[[DS[0],DS[1]-dr-10,m?'맨 위 카드와 무늬나 숫자가\n같은 카드를 낼 수 있어요':'맨 위 카드와 무늬나 숫자가 같은 카드를 낼 수 있어요','b'],
     [K.W/2,hy0-14,m?'낼 수 있는 카드는 밝게 위로 올라와요\n하나를 톡 누르세요':'낼 수 있는 카드는 밝게 위로 올라와요. 하나를 클릭하세요','b']]},ic(c0.x+c0.w/2,c0.y+c0.h*0.55,'클릭')));
 // page3 (before selecting): draw/sort/opponents
 const seats=await p.evaluate(()=>[0,1,2,3,4,5,6,7].map(i=>OV.seatAt(i)).filter(Boolean));
 await shot(3,{holes:[{el:'#bDraw',pad:5},{el:'#bSort',pad:5}],
   labels:[[r[1][1]+r[1][3],r[1][2]+r[1][4]+12,m?'낼 카드가 없으면 한 장 가져오기\n(공격을 받으면 [n장 먹기])':'낼 카드가 없으면 한 장 가져오기 (공격을 받으면 [n장 먹기])','tr'],
     [r[0][1],r[0][2]-14,'카드 정렬 (무늬순·숫자순)','bl']]});
 // select a card
 await p.mouse.click(c0.x+c0.w/2,c0.y+c0.h*0.45);await p.waitForTimeout(700);
 const vis=await p.evaluate(()=>!document.getElementById('bPlay').hidden);console.log('bPlay',vis);
 const c1=await p.evaluate(c=>OV.cardRect(c),pl[0][0]);
 const rp=(await rects(['#bPlay']))[0];
 await shot(2,Object.assign({holes:[{el:'#bPlay',pad:5},{r:[c1.x/K.W,c1.y/K.Hh,c1.w/K.W,c1.h/K.Hh],pad:3,round:10}],
   labels:[[m?K.W/2:rp[1]+rp[3]/2,rp[2]-14,m?'고른 카드를 한 번 더 톡 하거나\n[내기]를 누르면 내요':'고른 카드를 한 번 더 클릭하거나 [내기]를 누르면 내요','b']],
   keys:m?[]:[[rp[1]+rp[3]+70,rp[2]+rp[4]/2,'Enter']]},ic(rp[1]+rp[3]/2+16,rp[2]+rp[4]/2+6,'클릭')));
};
