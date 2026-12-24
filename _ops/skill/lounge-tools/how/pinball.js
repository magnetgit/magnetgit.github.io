// 도깨비 야시장 핀볼 설명서 그림: 실제 게임을 띄워(?debug) 봇 손으로 치다가 장면마다 멈추고 찍음.
// 구운 빛 장면이라 그래픽 카드로 찍는다: 주소 끝에 &debug 를 붙여 여는 capgpu 방식(_handoff/pinball.md 참고)
module.exports=async(p,K,shot)=>{
 const m=K.m;
 const WH=await p.evaluate(()=>[innerWidth,innerHeight]);const W=WH[0],H=WH[1];
 const scr=(x,y,h)=>p.evaluate(a=>PV.scr(a[0],a[1],a[2]),[x,y,h||.02]);
 const hole=async(x0,y0,x1,y1,pad,round)=>{const a=await scr(x0,y0),b=await scr(x1,y1);const l=Math.min(a[0],b[0])-pad,t=Math.min(a[1],b[1])-pad,r=Math.max(a[0],b[0])+pad,bt=Math.max(a[1],b[1])+pad;
   return {r:[l/W,t/H,(r-l)/W,(bt-t)/H],round:round==null?18:round,pad:0};};
 const until=async(cond,ms=90000)=>{await p.evaluate(c=>{window.__pbPause=0;window.__pbAuto=3;const f=new Function('R','G','return '+c);clearInterval(window.__bi);
   window.__bi=setInterval(()=>{const mm=__g3.my();if(!mm)return;if(mm.R.dead){__g3.leave();return;}if(f(mm.R,__g3.state())){window.__pbPause=1;clearInterval(window.__bi);}},8);},cond);
   await p.waitForFunction(()=>window.__pbPause===1,null,{timeout:ms});await p.waitForTimeout(700);};
 await p.evaluate(()=>__g3.solo(2,2));await p.waitForTimeout(6000);
 // 1) 공 쏘기: 꾹 눌러 세기를 모으는 중
 await p.keyboard.down('Space');await p.waitForTimeout(520);await p.evaluate(()=>{window.__pbPause=1;});await p.waitForTimeout(500);
 const pl=await hole(.222,.0,.256,.30,m?8:12);
 const lp=await scr(.239,.30);
 await shot(1,Object.assign({dim:.45,holes:[pl,{el:'#foot',pad:4}],
   arrows:[{pts:[[lp[0],lp[1]+(m?40:60)],[lp[0],lp[1]-(m?70:110)]]}],
   labels:[[W/2,m?H*.30:H*.26,m?'화면 아무 곳이나 꾹 눌렀다 떼면\n공이 나가요\n오래 누를수록 세게!':'꾹 눌렀다 떼면 공이 나가요\n오래 누를수록 세게!','c'],[W/2,H-(m?64:70),'세기 막대','b']],
   keys:m?[]:[[W/2,H*.37,'Space']]},m?{touch:[[W*.5,H*.62]]}:{}));
 await p.keyboard.up('Space');
 // 2) 플리퍼
 await until('R.balls.length===1&&R.balls[0].st===0&&R.balls[0].y<.30&&R.balls[0].y>.2&&R.balls[0].vy<-.2&&Math.abs(R.balls[0].x+.02)<.1&&R.f>600');
 const fl=await hole(-.135,.085,-.03,.155,m?10:14,30),fr=await hole(-.012,.085,.093,.155,m?10:14,30);
 const a1=await scr(-.119,.13),a2=await scr(.077,.13);
 await shot(2,Object.assign({dim:.42,holes:[fl,fr],
   labels:[[W*.25,m?H*.86:H*.86,m?'왼쪽 절반\n= 왼쪽 플리퍼':'왼쪽 플리퍼','c'],[W*.75,m?H*.86:H*.86,m?'오른쪽 절반\n= 오른쪽 플리퍼':'오른쪽 플리퍼','c'],
     [W/2,m?H*.33:H*.30,m?'떨어지는 공을 플리퍼로 쳐 올려요\n누르고 있으면 받쳐 둘 수 있어요':'떨어지는 공을 플리퍼로 쳐 올려요\n누르고 있으면 공을 받쳐 둘 수 있어요','c']],
   keys:m?[]:[[W*.25,H*.76,'Z'],[W*.75,H*.76,'/']]},m?{touch:[[W*.22,H*.72],[W*.78,H*.72]]}:{}));
 // 3) 간판 · 항아리 · 구름다리
 await until('R.balls.length&&R.balls[0].st===0&&R.balls[0].y>.3&&R.balls[0].y<.55&&R.f>120*14');
 const t1=await hole(-.262,.385,-.236,.505,m?5:8),t2=await hole(.194,.385,.220,.505,m?5:8),po=await hole(-.262,.566,-.190,.636,m?4:6,40),ra=await hole(.098,.545,.160,.665,m?4:6);
 const c1=await scr(-.248,.445),c2=await scr(.206,.445),c3=await scr(-.226,.6),c4=await scr(.129,.6);
 await shot(3,{dim:.5,holes:[t1,t2,po,ra],
   labels:[[Math.max(m?66:0,c1[0]-(m?0:20)),c1[1]+(m?64:86),'간판 6개','t'],[c2[0]+(m?-6:10),c2[1]+(m?64:86),m?'간판':'간판 6개','t'],
     [Math.max(m?60:0,c3[0]),c3[1]-(m?40:58),'항아리','b'],[c4[0]+(m?26:40),c4[1]-(m?52:76),'구름다리','b'],
     [W/2,m?H*.91:H*.86,m?'간판 6개를 다 맞히면 야시장 개장!\n항아리에 넣으면 도깨비불 멀티볼\n멀티볼 중 구름다리 = 대박':'간판 6개를 다 맞히면 야시장 개장! 항아리에 넣으면 도깨비불 멀티볼\n멀티볼 중에는 구름다리를 탈 때마다 대박','c']]});
 // 4) 잔치(모두의 점수 2배)와 다른 사람 공
 await until('G&&G.g&&G.g.pg>=40&&R.balls.length&&R.balls[0].st===0&&R.balls[0].y>.3',240000);
 await shot(4,{dim:.5,holes:[{el:'#hPty',pad:6},{el:'#hChips',pad:6}],
   labels:[[W/2,m?H*.42:H*.40,m?'모두가 친 것이 잔치 막대에 모여요\n가득 차면 25초 동안\n모두의 점수가 2배!':'모두가 친 것이 잔치 막대에 모여요\n가득 차면 25초 동안 모두의 점수가 2배!','c'],
     [W/2,m?H*.66:H*.62,m?'다른 사람의 공은\n반투명하게 비쳐 보여요':'다른 사람의 공은 반투명하게 비쳐 보여요\n판이 시작된 뒤에도 난입할 수 있어요','c']]});
};
