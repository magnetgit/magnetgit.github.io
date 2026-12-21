// 눈썰매 배달 설명서 그림: 실제 게임을 띄워 봇처럼 달리다가 장면마다 멈추고 찍음
module.exports=async(p,K,shot)=>{
 const m=K.m;
 await p.evaluate(()=>__g3.solo(0,2));await p.waitForTimeout(1500);
 const runUntil=async(cond,ms=40000)=>{await p.evaluate(c=>{window.__hlPause=0;window.__cond=new Function('R','return '+c);clearInterval(window.__bi);
   window.__bi=setInterval(()=>{const mm=__g3.my();if(!mm)return;const R=mm.R;if(R.hp<3)R.hp=3;if(R.ch){if(!__cond(R))__g3.pick(0);else{window.__hlPause=1;clearInterval(window.__bi);}return;}
     if(__cond(R)){window.__hlPause=1;clearInterval(window.__bi);return;}__g3.hold(RN.bot(R,3,Math.random));},8);},cond);
   await p.waitForFunction(()=>window.__hlPause===1,null,{timeout:ms});await p.waitForTimeout(900);};
 const scr=(x,y)=>p.evaluate(a=>HV.scr(a[0],a[1]),[x,y]);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 // 1) 내리막에서 꾹
 await runUntil('R.gnd&&R.c.dy(R.x)<-.3&&R.x>60',60000);
 await p.evaluate(()=>__g3.hold(true));await p.waitForTimeout(200);
 let pe=await p.evaluate(()=>{const R=__g3.my().R;return [R.x,R.y];});let ps=await scr(pe[0],pe[1]);
 const tx=m?195:900,ty=m?520:600;
 await shot(1,Object.assign({dim:.38,holes:[{r:[(ps[0]-(m?70:110))/K.W,(ps[1]-(m?70:100))/K.Hh,(m?140:220)/K.W,(m?110:150)/K.Hh],round:40}],
   arrows:[{pts:[[ps[0]+(m?10:20),ps[1]+(m?40:50)],[ps[0]+(m?60:120),ps[1]+(m?110:150)]]}],
   labels:[[m?195:640,m?250:240,m?'화면을 꾹 누르고 있으면\n몸을 웅크려 아래로 세게!\n내리막에서 누르고, 오르막에서 떼요':'누르고 있으면 몸을 웅크려 아래로 세게 끌려가요\n내리막에서 누르고, 오르막에서 떼요','c']],
   keys:m?[]:[[tx+150,ty,'Space']]},ic(tx,ty,'꾹')));
 await p.evaluate(()=>__g3.hold(false));
 // 2) 공중
 await runUntil('!R.gnd&&R.y-R.c.y(R.x)>2.2&&R.vy>0');
 pe=await p.evaluate(()=>{const R=__g3.my().R;return [R.x,R.y,R.c.y(R.x)];});ps=await scr(pe[0],pe[1]);const gs=await scr(pe[0],pe[2]);
 await shot(2,{dim:.35,holes:[{r:[(ps[0]-(m?60:90))/K.W,(ps[1]-(m?60:80))/K.Hh,(m?120:180)/K.W,(gs[1]-ps[1]+(m?90:110))/K.Hh],round:40}],
   arrows:[{pts:[[ps[0]+(m?30:50),ps[1]-(m?20:30)],[ps[0]+(m?110:220),ps[1]-(m?60:80)],[ps[0]+(m?170:380),ps[1]+(m?40:60)]],dash:1}],
   labels:[[m?195:640,m?240:220,m?'빠르게 오르막 끝에 닿으면 날아올라요\n내리막과 나란하게 내려앉으면\n‘사뿐 착지’로 더 빨라져요':'빠르게 오르막 끝에 닿으면 날아올라요\n내리막 비탈과 나란하게 내려앉으면 ‘사뿐 착지’로 더 빨라져요','c']]});
 // 3) 장애물과 생선
 await runUntil('(function(){var O=R.c.obs;for(var i=R.oi;i<O.length;i++){var d=O[i].x-R.x;if(d>'+(m?3.5:6)+'&&d<'+(m?7.5:14)+')return true;if(d>13)break;}return false;})()',120000);
 const ob=await p.evaluate(()=>{const R=__g3.my().R,O=R.c.obs;let o=null;for(let i=R.oi;i<O.length;i++){if(O[i].x>R.x+5){o=O[i];break;}}
   const S=R.c.seeds;let f=null;for(const q of S){if(q.x>R.x+2&&!q.gme){f=q;break;}}return {o:[o.x,R.c.y(o.x)],f:f?[f.x,R.c.y(f.x)+f.dy]:null,hp:R.hp};});
 const os=await scr(ob.o[0],ob.o[1]+.5);const fs=ob.f?await scr(ob.f[0],ob.f[1]):null;
 const hs=await p.evaluate(()=>{const e=document.querySelector('#hMe .hearts');const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
 const holes=[{r:[(os[0]-(m?34:44))/K.W,(os[1]-(m?40:54))/K.Hh,(m?68:88)/K.W,(m?70:96)/K.Hh],round:20},{el:'#hMe .hearts',pad:6}];
 const labels=[[Math.max(m?120:200,Math.min(K.W-(m?125:200),os[0])),os[1]+(m?50:66),m?'장애물에 부딪히면\n체력 −1, 날아서 넘어요':'장애물에 부딪히면 체력 −1\n날아서 넘어가요','t'],[hs[0]+hs[2]/2,hs[1]+hs[3]+16,'체력','t']];
 if(fs&&Math.abs(fs[0]-os[0])>70&&fs[0]<K.W-30){holes.push({r:[(fs[0]-26)/K.W,(fs[1]-20)/K.Hh,52/K.W,40/K.Hh],round:16});labels.push([fs[0],fs[1]-30,'별사탕 = 점수','b']);}
 await shot(3,{dim:.5,holes,labels});
 // 4) 강화 고르기
 await runUntil('!!R.ch',90000);await p.waitForTimeout(400);
 await shot(4,{dim:.25,holes:[{el:'#pick .pkBox',pad:4}],labels:[[m?195:640,m?150:120,'400m 마다 우체통을 지나면\n강화 세 개 중 하나를 골라요','c']]});
 // 5) 타임어택: 남은 시간과 하늘(해가 지고 밤이 오면 끝)
 await p.evaluate(()=>{__g3.pick(0);window.__hlPause=0;__g3.leave();});await p.waitForTimeout(1500);
 await p.evaluate(()=>__g3.solo(0,2,1));await p.waitForTimeout(1500);
 await runUntil('R.ta&&R.tl<60*8&&R.gnd',180000);await p.waitForTimeout(1500);
 await shot(5,{dim:.45,holes:[{el:'#hMe .tl',pad:6},{r:[0,.12,1,.3],round:10}],
   labels:[[m?195:640,m?260:300,m?'타임어택: 별사탕을 먹어야만\n시간이 늘어요. 해가 지고\n밤이 되면 끝!':'타임어택: 장애물 없이 별사탕을 먹어야만 시간이 늘어요\n남은 시간이 줄면 해가 지고, 밤이 되면 끝!','c']]});
};
