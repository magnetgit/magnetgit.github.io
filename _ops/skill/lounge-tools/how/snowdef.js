// 눈고개 수비대 설명서 그림 6장: 실제 게임을 ?debug 로 띄우고 규칙을 직접 진행시켜 장면을 만든 뒤 찍음
//   node how/cap.js snowdef m ./snowdef.js · node how/cap.js snowdef pc ./snowdef.js
const path=require('path');
module.exports=async(p,K,shot)=>{
 const m=K.m;
 await p.goto(p.url()+'&nodb&debug&notint');
 await p.waitForFunction(()=>window.SV&&SV.ready&&window.__sd&&window.G3LOAD&&!G3LOAD.busy(),null,{timeout:60000});
 await p.addScriptTag({path:path.join(__dirname,'ann.js')});
 await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf,#g3cBtn,#ban,#g3pvTag{visibility:hidden!important}'});
 const [W,H]=await p.evaluate(()=>[innerWidth,innerHeight]);
 const run=(n,dt)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)SV.draw(dt);},[n,dt]);
 const still=async()=>{await run(1,.01);await p.waitForTimeout(500);await run(1,.01);};
 const at=(x,z,h)=>p.evaluate(a=>{const r=SV.proj(a[0],a[2]||.2,a[1]);return [r.x,r.y];},[x,z,h]);
 const spot=i=>p.evaluate(i=>{const s=SD.SPOT[i],r=SV.proj(s.x,.3,s.z);return [r.x,r.y];},i);
 const box=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x,r.y,r.width,r.height];},q);
 const circ=(c,r)=>({r:[(c[0]-r)/W,(c[1]-r)/H,2*r/W,2*r/H],round:r,pad:0});
 const act=a=>p.evaluate(a=>{__sd.act(a);__sd.paint();},a);
 await p.evaluate(()=>{SV.pauseDraw=true;const S=SD.newRun(5,{an:'fox',wp:'ball'});S.w=5;S.wt=30;S.money=1500;S.sh=75;S.own=['ball','sling'];__sd.begin(S);});
 const cell=(k,x,z)=>p.evaluate(a=>__sd.cell(a[0],a[1],a[2]),[k,x,z]);   /* 격자에서 가장 가까운 칸 */
 for(const [k,x,z] of [['peng',6.7,-4.7],['squ',-1.3,-7.3],['deer',9.3,-12.7],['wal',4,-10],['log',-4,-7.3]])await act({t:'place',k,sp:await cell(k,x,z)});
 for(let i=0;i<40;i++){await run(2,.05);await p.waitForTimeout(500);if(i>2&&await p.evaluate(()=>!G3LOAD.busy()))break;}await p.waitForTimeout(900);
 await run(8,.15);
 // 1) 타워 세우기
 const c14=await cell('beav',1.3,.7);await p.evaluate(i=>{__sd.ui.card='beav';__sd.ui.hov=i;__sd.paint();},c14);await run(4,.1);await p.waitForTimeout(500);if(m)await p.evaluate(()=>{const c=document.querySelector('.tc[data-k=beav]');c.scrollIntoView({inline:'center'});});
 await still();const s1=await spot(c14),c1=await box('.tc[data-k=beav]'),cc=[c1[0]+c1[2]/2,c1[1]+30];
 await shot(1,Object.assign({dim:.5,holes:[{el:'.tc[data-k=beav]',pad:4},circ(s1,m?26:40),{el:'#tray .go',pad:4}],arrows:[{pts:[cc,[(cc[0]+s1[0])/2-(m?30:60),(cc[1]+s1[1])/2],[s1[0],s1[1]+(m?18:26)]]}],
  labels:[[W/2,H*(m?.4:.3),m?'타워를 누르고 빛나는 칸을 눌러요\n끌어다 놓아도 돼요':'타워를 끌어다 빛나는 칸에 놓아요\n누르고 칸을 골라도 돼요','c'],...(m?[]:[[1080,H-150,'시간이 다 되면 저절로 시작해요','b']])]},m?{touch:[s1]}:{}));
 // 2) 적 정보
 await p.evaluate(()=>{__sd.ui.card=__sd.ui.hov=null;__sd.ui.iopen=true;__sd.ui.open='ram';__sd.paint();});await p.waitForTimeout(400);await still();
 const b2=await box('#intel');
 await shot(2,{dim:.5,holes:[{el:'#intel',pad:4},...(m?[{el:'#iBtn',pad:4}]:[])],labels:m?[[W/2,b2[1]+b2[3]+112,'몹을 누르면 잘 막는 타워가 나와요','c']]:[[b2[0]+b2[2]+240,H*.34,'어떤 몹이 몇 마리,\n어느 길로 오는지','c'],[b2[0]+b2[2]+240,H*.5,'몹을 누르면\n잘 막는 타워가 나와요','c']]});
 // 3) 강화
 await p.evaluate(()=>{__sd.ui.iopen=false;__sd.ui.open=null;__sd.paint();const S=__sd.S();__sd.act({t:'place',k:'squ',sp:__sd.cell('squ',-6.7,-15.3)});const L=S.T.filter(t=>t.k==='squ');__sd.merge({to:L[0].id,id:L[1].id});});await p.waitForTimeout(2500);await p.evaluate(()=>{const S=__sd.S(),L=S.T.filter(t=>t.k==='squ');__sd.merge({to:L[0].id,id:L[1].id});});await p.waitForTimeout(600);await still();
 await shot(3,{dim:.35,holes:[{el:'#mrg .vs',pad:4}],labels:[[W/2,m?H*.105:H-30,m?'둘 가운데 하나를 골라요':'같은 타워 둘을 겹치면 둘 가운데 하나를 골라 합쳐요','c']]});
 await p.click('#mrg [data-r=squ_a]');
 // 4) 방어
 await act({t:'go'});await p.evaluate(()=>{const S=__sd.S();for(let i=0;i<560;i++)SD.step(S);SD.take();S.h.x=S.h.tx=-1;S.h.z=S.h.tz=2.6;});await run(16,.05);await p.waitForTimeout(500);await still();
 const h0=await at(-1,2.6,1.2),h1=await at(8,-10,.1),w4=await box('#fHero'),b4=await box('#fBuy');
 await shot(4,Object.assign({dim:.45,holes:[circ(h0,m?26:44),circ(h1,m?24:36),{el:'#fHero',pad:4},{el:'#fBuy',pad:4}],arrows:[{pts:[h0,[(h0[0]+h1[0])/2+30,(h0[1]+h1[1])/2+30],h1]}],
  labels:[[W/2,H*(m?.3:.24),m?'바닥을 누르면 주인공이 가요\n공격은 저절로 해요':'바닥을 누르면 주인공이 그리로 가요\n공격은 저절로 해요','c'],...(m?[]:[[w4[0]+w4[2]+80,w4[1]+w4[3]-24,'무기 바꾸기','b']]),m?[W*.36,b4[1]-24,'싸우면서 뽑고 강화하기','b']:[b4[0]+b4[2]+120,b4[1]+b4[3]/2,'싸우면서 뽑고 강화하기','b']]},m?{touch:[h1]}:{keys:[[480,H-34,'1'],[516,H-34,'~'],[552,H-34,'5']]}));
 // 5) 공격 준비
 await p.evaluate(()=>{const S=__sd.S();let i=0;while(S.ph==='def'&&i++<1e5){S.M.forEach(q=>q.hp=Math.min(q.hp,3));S.gate=400;SD.step(S);}SD.take();});for(let i=0;i<14;i++){await run(8,.05);await p.waitForTimeout(300);}
 const pa=await p.evaluate(()=>{const O=__sd.S().off,b=O.B.filter(b=>SD.BK[b.k].obj).slice(0,2).map(b=>b.id);__sd.act({t:'pin',g:0,p:[b[0],8,b[1]].filter(x=>x!=null)});__sd.ui.skn=null;__sd.paint();return O.pin[0].map(i=>{const n=typeof i==='number'?O.N[i]:O.B.find(b=>b.id===i),q=SV.proj(n.x,.6,n.z);return [q.x,q.y];});});await run(6,.05);await still();
 await shot(5,{dim:.45,holes:[...pa.map(c=>circ(c,m?18:28)),{el:'#plan .go',pad:4}],labels:[[W/2,m?H*.24:H*.2,m?'들를 곳을 차례로 눌러요\n사이 길은 저절로 이어져요':'들를 갈림길이나 건물을 차례로 눌러요\n사이 길은 저절로 이어져요','c']]});
 // 6) 공격
 await p.evaluate(()=>{const S=__sd.S();__sd.act({t:'goOff'});S.off.U.forEach(u=>u.hp=u.mh=9999);for(let i=0;i<330;i++)SD.step(S);SD.take();});await run(12,.05);await p.waitForTimeout(1500);
 const u=await p.evaluate(()=>{const U=__sd.S().off.U,x=U.reduce((a,b)=>a+b.x,0)/U.length,z=U.reduce((a,b)=>a+b.z,0)/U.length;__sd.act({t:'skill',i:0,x,z});return [x,z];});await run(5,.05);await still();
 const u1=await at(u[0],u[1],.4);
 await shot(6,Object.assign({dim:.45,holes:[circ(u1,m?48:84),{el:'#fSk',pad:4}],labels:[[W/2,m?H*.26:H*.22,m?'기술을 고르고 도울 곳을 눌러요\n온기와 남은 횟수를 나눠 써요':'기술을 고르고 도울 곳을 눌러요\n온기를 나눠 쓰고 쓸 수 있는 횟수가 있어요','c']]},m?{touch:[u1]}:{}));
};
