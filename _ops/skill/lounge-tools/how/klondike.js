// 클론다이크 설명서 그림: 실제 게임(혼자 하기)을 띄워 풀이를 따라 두다가 장면마다 멈추고 찍음
module.exports=async(p,K,shot)=>{
 const m=K.m;
 await p.click('#bSolo');await p.waitForTimeout(300);await p.click('#sN [data-v="0"]');await p.click('#sDr [data-v="1"]');await p.click('#mSolo');
 await p.waitForFunction(()=>window.__g3&&__g3.my()&&__g3.my().s,null,{timeout:20000});await p.waitForTimeout(800);
 const log=await p.evaluate(()=>__g3.solve(3));const ms=log.match(/.../g);let i=0;
 const mv=async(n)=>{for(let k=0;k<n&&i<ms.length;k++,i++){const x=ms[i];await p.evaluate(x=>__g3.move(x[0],x[1],x[0]==='s'?0:parseInt(x[2],36)),x);}await p.waitForTimeout(500);};
 const st=()=>p.evaluate(()=>{const s=__g3.my().s;return {t:s.t,d:s.d,w:s.w,f:s.f,k:s.k.length};});
 const rc=(sel)=>p.evaluate(s=>{const e=document.querySelector(s);const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height];},sel);
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 // 1) 줄 → 줄로 옮기는 수가 나올 때까지 풀이를 따라 둠
 while(i<ms.length){const x=ms[i];if(i>12&&/[0-6]/.test(x[0])&&/[0-6]/.test(x[1]))break;await mv(1);}
 let s=await st();const x=ms[i],F=+x[0],T=+x[1],n=parseInt(x[2],36);
 const b=s.t[F][s.t[F].length-n],tg=s.t[T][s.t[T].length-1];
 const rb=await rc(`#board .cd[data-c="${b}"]`),rt=await rc(`#board .cd[data-c="${tg}"]`);
 const sx=rb[0]+rb[2]/2,sy=rb[1]+Math.min(rb[3]*.35,30),tx=rt[0]+rt[2]/2,ty=rt[1]+rt[3]*.6;
 await shot(1,Object.assign({dim:.5,holes:[{r:[rb[0]/K.W,rb[1]/K.Hh,rb[2]/K.W,(rb[3]+(n-1)*rb[3]*.3)/K.Hh],round:8},{r:[rt[0]/K.W,rt[1]/K.Hh,rt[2]/K.W,rt[3]/K.Hh],round:8}],
   arrows:[{pts:[[sx,sy],[(sx+tx)/2,Math.min(sy,ty)-(m?60:90)],[tx,ty-8]]}],
   labels:[[m?195:640,m?470:560,m?'카드를 톡 누르면\n갈 곳으로 저절로 가요\n끌어서 놓아도 돼요':'카드를 클릭하면 갈 곳으로 저절로 가요\n원하는 곳이 있으면 끌어서 놓아요','c']]},ic(sx,sy+10,'클릭')));
 await mv(1);
 // 2) 줄 쌓기: 앞면이 가장 긴 줄
 await mv(Math.floor(ms.length*.25));s=await st();
 let best=0,bl=-1;for(let c=0;c<7;c++){const L=s.t[c].length-s.d[c];if(L>bl){bl=L;best=c;}}
 const top=s.t[best][s.d[best]],last=s.t[best][s.t[best].length-1];
 const r1=await rc(`#board .cd[data-c="${top}"]`),r2=await rc(`#board .cd[data-c="${last}"]`);
 const holes=[{r:[r1[0]/K.W,r1[1]/K.Hh,r1[2]/K.W,(r2[1]+r2[3]-r1[1])/K.Hh],round:8}];
 const lx=r1[0]+r1[2]/2>K.W/2?r1[0]-(m?10:20):r1[0]+r1[2]+(m?10:20),al=r1[0]+r1[2]/2>K.W/2?'r':'l';
 const lab=[[m?195:r1[0]+r1[2]/2,m?Math.min(K.Hh-150,r2[1]+r2[3]+50):r2[1]+r2[3]+24,m?'빨강·검정을 번갈아\n숫자를 하나씩 작게 쌓아요\n빈 줄에는 K 만 놓아요':'빨강·검정을 번갈아, 숫자를 하나씩 작게 쌓아요\n앞면 묶음은 통째로 옮기고, 빈 줄에는 K 만 놓아요\n뒷면 카드는 맨 위에 오면 저절로 뒤집혀요',m?'c':'t']];
 if(s.d.some(d=>d>0)){let dc=s.d.findIndex(d=>d>0);const rr=await rc(`#board .cd[data-c="${s.t[dc][0]}"]`);holes.push({r:[rr[0]/K.W,rr[1]/K.Hh,rr[2]/K.W,rr[3]*.6/K.Hh],round:8});}
 await shot(2,{dim:.5,holes,labels:lab});
 // 3) 더미 넘기기 · 올리기: 버린 더미에 카드가 있고 올린 칸에 몇 장 있을 때
 while(i<ms.length){s=await st();if(s.w.length&&s.k>=2&&s.f.reduce((a,b)=>a+b,0)>=3)break;await mv(1);}
 const rs=await rc('#stk'),rw=await rc(`#board .cd[data-c="${s.w[s.w.length-1]}"]`),rf0=await rc('#board .slot.fnd[data-to="a"]'),rf3=await rc('#board .slot.fnd[data-to="d"]');
 await shot(3,Object.assign({dim:.5,holes:[{r:[rs[0]/K.W,rs[1]/K.Hh,(rw[0]+rw[2]-rs[0])/K.W,rs[3]/K.Hh],round:10},{r:[rf0[0]/K.W,rf0[1]/K.Hh,(rf3[0]+rf3[2]-rf0[0])/K.W,rf0[3]/K.Hh],round:10}],
   arrows:[{pts:[[rs[0]+rs[2]*.5,rs[1]+rs[3]+12],[rs[0]+rs[2]+12,rs[1]+rs[3]+(m?50:70)],[rw[0]+rw[2]*.5,rw[1]+rw[3]+12]]}],
   labels:[[rs[0]+(m?4:0),rs[1]+rs[3]+(m?70:150),m?'더미를 누르면\n카드를 넘겨요':'더미를 누르면 카드를 넘겨요\n다 넘기면 다시 처음부터','l'],
     [m?Math.min(K.W-115,rf0[0]+(rf3[0]+rf3[2]-rf0[0])/2):rf0[0]+(rf3[0]+rf3[2]-rf0[0])/2,rf0[1]+rf0[3]+(m?150:30),m?'무늬별로 A부터 K까지\n차례로 올려요':'위쪽 네 칸에 무늬별로 A부터 K까지 올리면 끝!','t']]},ic(rs[0]+rs[2]/2,rs[1]+rs[3]/2,'클릭')));
};
