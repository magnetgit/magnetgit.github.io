// 털뭉치 보더즈 하는 법 그림 여섯 장. 진행을 멈춘 채(__bdPause) 상태를 정해 주고 BD.step 으로 몇 걸음 움직여 장면을 만듦
module.exports=async(p,K,shot,raw)=>{
 const m=K.m;
 await p.addStyleTag({content:'#bSnow,#tSnow,#g3gpuNote,#g3chat,#g3cFloat,#g3cBtn,#g3perf,#toast{visibility:hidden!important}'});
 await p.evaluate(()=>{window.HW={
  R:()=>__g3.my().R,
  wait:n=>new Promise(r=>{let k=0;(function f(){if(++k>=n)r();else requestAnimationFrame(f);})();}),
  run:(n,I)=>new Promise(r=>{let k=0;(function f(){if(typeof I==='function')I(HW.R(),k);else BD.step(HW.R(),I||{});if(++k>=n)r();else requestAnimationFrame(f);})();}),
  go:(map,ch,n)=>new Promise(r=>{try{__g3.leave();}catch(e){}window.__bdPause=0;__g3.solo(n==null?3:n,2,0,map,ch);const t=setInterval(()=>{const y=__g3.my();if(y&&y.R&&y.R.go){clearInterval(t);r();}},50);}),
  set:o=>{const R=HW.R();Object.assign(R,{md:'gnd',rail:null,sp:0,fl:0,fv:0,sv:0,h:0,vu:0,vy:0,gr:0,gt:0,cr:0,inv:0,off:0,slow:0,bon:0,bal:0,bv:0,sw:0,cb:0,pend:0,mult:0,list:[]},o);if(o.y==null)R.y=BD.surf(R.M,R.s,R.u,1e9)+(o.up||0);R.pg=R.s-5;}};});
 const ev=(f,a)=>p.evaluate(f,a);
 const key=(x,y,t)=>m?[]:[[x,y,t]];
 if(process.env.INFO){for(const q of ['pine','town','glacier']){await ev(q=>HW.go(q,'fox',0),q);console.log(q,await ev(()=>{const M=HW.R().M;return JSON.stringify({len:M.len,rail:M.rail.map(r=>[r.k,Math.round(r.s0),Math.round(r.s1),+r.U[0].toFixed(1)]),kick:M.kick.map(k=>[Math.round(k.s),Math.round(k.e),k.u,k.w,k.h])});}));}return;}
 const box=s=>ev(s=>{const e=document.querySelector(s);if(!e||!e.offsetParent&&getComputedStyle(e).position!=='fixed')return null;const r=e.getBoundingClientRect();return r.width?[r.left,r.top,r.width,r.height]:null;},s),mid=b=>[b[0]+b[2]/2,b[1]+b[3]/2];
 const W=K.W,H=K.Hh;
 // ① 달리기와 점프
 await ev(()=>HW.go('pine','fox',3));await ev(async()=>{__bdPause=1;HW.set({s:150,u:1,vs:22});await HW.run(70,{st:.55,up:.4});await HW.run(26,{st:.75,jmp:1});});
 if(m){const a=mid(await box('#stk')),j=mid(await box('#tJmp'));await shot(1,{holes:[{el:'#stk',circle:true,pad:4},{el:'#tJmp',circle:true,pad:4},{r:[.22,.40,.56,.30]}],arrows:[{pts:[[a[0]-30,a[1]],[a[0]+36,a[1]]],both:true,w:5}],touch:[[j[0]+8,j[1]+10]],labels:[[14,a[1]-78,'막대로 방향','bl'],[W-12,j[1]-104,'꾹 눌렀다 떼면\n높이 뛰어요','br']]});}
 else await shot(1,{holes:[{r:[.36,.38,.30,.44]}],keys:[[W*.25,H*.62,'← →'],[W*.76,H*.50,'↑'],[W*.76,H*.60,'↓'],[W*.51,H*.945,'스페이스']],labels:[[W*.25,H*.54,'방향','b'],[W*.79,H*.50,'웅크려 빠르게','l'],[W*.79,H*.60,'속도 줄이기','l'],[W*.51,H*.90,'꾹 눌렀다 떼면 높이 뛰어요','b']]});
 // ② 공중 기술
 await ev(async()=>{HW.set({s:560,u:0,vs:24,md:'air',up:5,vy:7,air:.5,ah:5});await HW.run(24,{st:.5});await HW.run(24,{gr:5});});
 if(m){const a=mid(await box('#stk')),g=await box('#tGr');await shot(2,{holes:[{el:'#stk',circle:true,pad:4},{el:'#tGr',pad:6},{r:[.22,.34,.56,.32]}],arrows:[{pts:[[a[0]-30,a[1]],[a[0]+36,a[1]]],both:true,w:5},{pts:[[a[0],a[1]-30],[a[0],a[1]+36]],both:true,w:5}],labels:[[12,a[1]-74,'좌우 회전\n위아래 공중제비','bl'],[W-12,g[1]-16,'그랩 여섯 가지','br']]});}
 else await shot(2,{holes:[{r:[.33,.25,.36,.56]}],keys:[[W*.18,H*.42,'← →'],[W*.18,H*.60,'↑ ↓'],[W*.83,H*.42,'Q W E'],[W*.83,H*.485,'A S D'],[W*.83,H*.68,'Tab']],labels:[[W*.18,H*.37,'회전','b'],[W*.18,H*.55,'공중제비','b'],[W*.83,H*.37,'그랩 (보드 잡기)','b'],[W*.83,H*.63,'기술 배치표','b']]});
 // ③ 착지와 감점: 실제 진행으로 회전 + 그랩을 하고 착지한 직후
 await ev(async()=>{HW.set({s:662,u:0,vs:21,md:'air',up:5,vy:6,air:.5,ah:3,sp:6.28});const T=__g3.tch;__bdPause=0;T.gr=5;await new Promise(r=>setTimeout(r,650));T.gr=0;for(let k=0;k<200;k++){await HW.wait(1);const R=HW.R();if(R.md==='gnd'&&R.list.length)break;}await new Promise(r=>setTimeout(r,420));__bdPause=1;await HW.wait(20);});
 await shot(3,{holes:[{r:m?[.24,.42,.54,.27]:[.36,.36,.28,.42]},{el:'#cb',pad:8}],labels:m?[[W/2,H*.40,'착지 뒤 1.5초를 버티면\n모은 기술이 점수가 돼요','b'],[W/2,H*.86,'그랩을 놓고 앞을 보며 착지!\n넘어지면 감점','c']]:[[W/2,H*.32,'착지 뒤 1.5초를 버티면 모은 기술이 점수가 돼요','b'],[W/2,H*.88,'그랩을 놓고 앞을 보며 착지해요. 넘어지면 감점','c']]});
 // ④ 레일과 줄
 await ev(async()=>{document.querySelector('#cb').style.visibility='hidden';const M=HW.R().M,r=M.rail.find(r=>r.k==='wire'),q=r.Q[r.Q.length-1]*.42,o=BD.railPos(r,q);HW.set({s:o.s,u:o.u,y:o.y,md:'rail',rail:r,q:q,rv:16,rt:1,rp:0,wf:0,wft:0,wa:0,sn:0,rs0:0,bal:.1});const T=__g3.tch;__bdPause=0;for(let k=0;k<70;k++){const R=HW.R();if(R.md==='rail')T.st=Math.max(-1,Math.min(1,-(R.bal-.28)*3-R.bv*1.5));await HW.wait(1);}__bdPause=1;T.st=0;await HW.wait(10);});
 {const a=m?mid(await box('#stk')):0,bl=await box('#bal');await shot(4,{holes:[{r:m?[.18,.38,.64,.30]:[.33,.30,.34,.50]},{el:'#bal',pad:10}].concat(m?[{el:'#stk',circle:true,pad:4}]:[]),arrows:m?[{pts:[[a[0]-30,a[1]],[a[0]+36,a[1]]],both:true,w:5}]:[],keys:key(W*.18,H*.60,'← →'),labels:m?[[W/2,H*.36,'줄·레일 위로 뛰어올라 닿으면 타요','b'],[W/2,bl[1]-20,'기울면 막대를 반대쪽으로','b']]:[[W*.18,H*.54,'기울면 반대쪽으로 균형','b'],[W*.83,H*.50,'줄·레일 위로 뛰어올라\n닿으면 타요','c']]});}
 // ⑤ 부스터와 특기
 await ev(async()=>{HW.set({s:190,u:1,vs:26,bo:98});const T=__g3.tch;__bdPause=0;T.bst=1;await new Promise(r=>setTimeout(r,900));__bdPause=1;T.bst=0;HW.R().bo=82;await HW.wait(8);});
 if(m){const b=mid(await box('#tBst')),s=mid(await box('#tSp')),g=await box('#bst');await shot(5,{holes:[{el:'#bst',pad:8},{el:'#tBst',circle:true,pad:4},{el:'#tSp',circle:true,pad:4},{r:[.2,.40,.56,.24]}],touch:[[b[0]+6,b[1]+10]],labels:[[W-12,g[1]-16,'60 넘게 모이면 특기 준비','br'],[b[0]-36,b[1]+6,'가속','r'],[s[0]-36,s[1]-4,'높이 떴을 때\n특기','r']]});}
 else{const g=await box('#bst');await shot(5,{holes:[{el:'#bst',pad:10},{r:[.34,.36,.32,.48]}],keys:[[W*.20,H*.52,'Shift'],[W*.20,H*.70,'F']],labels:[[W*.20,H*.47,'부스터로 가속','b'],[W*.20,H*.65,'높이 떴을 때 특기','b'],[g[0]+g[2],g[1]-64,'기술을 쓰면 차요\n60 넘게 모이면 특기 준비','br']]});}
 // ⑥ 길을 잃었을 때
 await ev(async()=>{const M=HW.R().M,O=[];for(const k in M)if(Array.isArray(M[k]))M[k].forEach(o=>{if(o&&typeof o.s==='number'&&typeof o.u==='number')O.push(o);else if(Array.isArray(o)&&o.length>2&&typeof o[1]==='number')O.push({s:o[1],u:o[2]});});
  let B=[-1];for(let s=120;s<900;s+=4)for(const g of [1,-1]){const u=g*(M.W[s]+9);let d=99;for(const o of O)for(const b of [0,4,8,12])d=Math.min(d,Math.hypot(o.s-(s+6-b),o.u-u*(1-b*.005)));if(d>B[0])B=[d,s,u];}window.HW.B=B;
  HW.set({s:B[1],u:B[2],vs:7});await HW.run(24,{});await HW.wait(30);});console.log('빈 자리',JSON.stringify(await ev(()=>HW.B)));
 const t=await box('#tRst'),c=mid(t);
 await shot(6,Object.assign({holes:[{el:'#tRst',pad:8},{r:[m?.2:.34,m?.38:.32,m?.6:.32,m?.32:.46]}],keys:m?[]:[[c[0]+t[2]/2+60,c[1],'R']],labels:[[c[0],t[1]-22,'누르면 바른 길로 돌아가요','b']]},m?{touch:[[c[0]+20,c[1]+8]]}:{cursor:[[c[0]+14,c[1],'클릭']]}));
 // ⑦ 조합 기술: 높이 뜬 채 C(조합A) + 방향으로 시작한 기술의 한가운데 (CM: 1~4 = C+↑←→↓, 5~8 = V+↑←→↓)
 await ev(()=>HW.go('pine','fox',3));
 await ev(async([cm,ct])=>{document.querySelector('#cb').style.visibility='';__bdPause=1;HW.set({s:668,u:0,vs:20,md:'air',up:6,vy:7,air:.5,ah:5});await HW.run(12,{});
  const n=(cm-1)%4,I={cm:cm>4?2:1,st:n===1?-1:n===2?1:0,up:n===0?1:n===3?-1:0};let k=0;while(!HW.R().cm&&k++<30)await HW.run(1,I);while(HW.R().cm&&HW.R().ct<ct)await HW.run(1,I);await HW.wait(3);},[+(process.env.CM||7),+(process.env.CT||.45)]);
 console.log('조합',JSON.stringify(await ev(()=>{const R=HW.R();return [R.cm,+R.ct.toFixed(2),R.md];})));
 if(m){const a=mid(await box('#stk')).map(v=>v-14),c1=await box('#tCm'),c2=await box('#tCm2'),y=Math.min(c1[1],c2[1]);await shot(7,{holes:[{el:'#stk',circle:true,pad:4},{el:'#tCm',circle:true,pad:4},{el:'#tCm2',circle:true,pad:4},{r:[.18,.32,.64,.32]}],arrows:[{pts:[[a[0]-26,a[1]],[a[0]+30,a[1]]],both:true,w:5},{pts:[[a[0],a[1]-26],[a[0],a[1]+30]],both:true,w:5}],labels:[[W/2,H*.29,'공중에서 조합A·B + 막대 방향','b'],[W/2,H*.735,'긴 기술일수록 점수가 커요\n끝나기 전에 착지하면 넘어져요','c']]});}
 else await shot(7,{holes:[{r:[.32,.22,.36,.56]}],keys:[[W*.17,H*.46,'C V'],[W*.83,H*.44,'↑'],[W*.83,H*.52,'← ↓ →']],labels:[[W*.17,H*.40,'누른 채','b'],[W*.83,H*.38,'방향키','b'],[W/2,H*.17,'공중에서 C·V + 방향키로 조합 기술','c'],[W/2,H*.87,'긴 기술일수록 점수가 커요. 끝나기 전에 착지하면 넘어져요','c']]});
};
