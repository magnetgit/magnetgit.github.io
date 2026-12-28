// 눈고개 수비대 설명서 그림 6장: 실제 게임을 ?debug 로 띄우고 규칙을 직접 진행시켜 장면을 만든 뒤 찍음
//   node how/cap.js snowdef m ./snowdef.js · node how/cap.js snowdef pc ./snowdef.js
const path=require('path');
module.exports=async(p,K,shot)=>{
 const m=K.m;
 await p.goto(p.url()+'&nodb&debug&notint');
 await p.waitForFunction(()=>window.SV&&SV.ready&&window.__sd&&window.G3LOAD&&!G3LOAD.busy(),null,{timeout:60000});
 await p.addScriptTag({path:path.join(__dirname,'ann.js')});
 await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf,#g3cBtn,#ban,#hint,#g3pvTag{visibility:hidden!important}'});
 const [W,H]=await p.evaluate(()=>[innerWidth,innerHeight]);
 const run=(n,dt)=>p.evaluate(([n,dt])=>{for(let i=0;i<n;i++)SV.draw(dt);},[n,dt]);
 const still=async()=>{await run(1,.01);await p.waitForTimeout(500);await run(1,.01);};
 const at=(x,z,h)=>p.evaluate(a=>{const r=SV.proj(a[0],a[2]||.2,a[1]);return [r.x,r.y];},[x,z,h]);
 const spot=i=>p.evaluate(i=>{const s=SD.SPOT[i],r=SV.proj(s.x,.3,s.z);return [r.x,r.y];},i);
 const box=q=>p.evaluate(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.x,r.y,r.width,r.height];},q);
 const circ=(c,r)=>({r:[(c[0]-r)/W,(c[1]-r)/H,2*r/W,2*r/H],round:r,pad:0});
 const act=a=>p.evaluate(a=>{__sd.act(a);__sd.paint();},a);
 await p.evaluate(()=>{SV.pauseDraw=true;const S=SD.newRun(5,{an:'fox',wp:'ball'});S.w=5;S.wt=30;S.money=1500;S.own=['ball','sling'];__sd.begin(S);});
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
 // 3) 타워를 눌러 조합하기: 재료 칸 하나를 채운 모습
 await p.evaluate(()=>{const S=__sd.S();__sd.ui.iopen=false;__sd.ui.open=null;const D=S.T.find(t=>t.k==='deer');S.rc=(S.rc||[]).concat(SU.combos(S,D).map(e=>e.r));__sd.ui.tw=D.id;__sd.paint();});await run(4,.1);await p.waitForTimeout(400);
 await p.evaluate(()=>{const e=document.querySelector('#info [data-ce^="low"].ok')||document.querySelector('#info [data-ce].ok');e.click();});await run(6,.1);await p.waitForTimeout(1500);await still();
 const k3=await box('#kx'),ol=await p.evaluate(()=>(SV.mark.ol||[]).map(o=>{const t=__sd.S().T.find(t=>t.id===o.id),q=SV.proj(t.x,.7,t.z);return [q.x,q.y];}));
 await shot(3,{dim:.42,holes:[{el:'#kx',pad:4},...ol.map(q=>circ(q,m?28:46))],labels:[[W/2,H*(m?.16:.16),m?'주황색 테두리 타워를 눌러\n재료 칸을 채워요':'주황색 테두리 타워를 눌러 재료 칸을 채워요','c']]},m?{touch:[ol[ol.length-1]]}:{});
 await p.evaluate(()=>{const x=document.querySelector('#kx [data-ka="x"]');x&&x.click();__sd.ui.tw=null;__sd.paint();});
 // 4) 방어
 await act({t:'go'});const hx=m?-5:-1,hz=m?-7:2.6;await p.evaluate(([x,z])=>{const S=__sd.S();for(let i=0;i<560;i++)SD.step(S);SD.take();S.h.x=S.h.tx=x;S.h.z=S.h.tz=z;},[hx,hz]);await run(16,.05);await p.waitForTimeout(500);await still();
 const h0=await at(hx,hz,1.2),h1=await at(8,-10,.1),w4=await box('#fHero'),b4=await box('#fBuy'),z4=await box('#bPause');
 await shot(4,Object.assign({dim:.45,holes:[circ(h0,m?26:44),circ(h1,m?24:36),{el:'#fHero',pad:4},{el:'#fBuy',pad:4},{el:'#bPause',pad:4}],arrows:[{pts:[h0,[(h0[0]+h1[0])/2+30,(h0[1]+h1[1])/2+30],h1]}],
  labels:[[W/2,H*(m?.3:.24),m?'누르는 곳으로 가요\n공격은 저절로 해요':'바닥을 누르면 그리로 가요\n공격은 저절로 해요','c'],...(m?[[z4[0]-50,z4[1]+z4[3]/2,'멈춤','b']]:[]),...(m?[]:[[w4[0]+w4[2]+80,w4[1]+w4[3]-24,'무기 바꾸기','b']]),m?[W*.36,b4[1]-24,'싸우면서 뽑고 사고 강화하기','b']:[b4[0]+b4[2]+120,b4[1]+b4[3]/2,'싸우면서 뽑고 사고 강화하기','b']]},m?{touch:[h1]}:{keys:[[480,H-34,'1'],[516,H-34,'~'],[552,H-34,'5']]}));
 // 5) 공격 준비
 await p.evaluate(()=>{const S=__sd.S();let i=0;while(S.ph==='def'&&i++<1e5){S.M.forEach(q=>q.hp=Math.min(q.hp,3));S.gate=400;SD.step(S);}SD.take();});for(let i=0;i<14;i++){await run(8,.05);await p.waitForTimeout(300);}
 const pa=await p.evaluate(()=>{const O=__sd.S().off,b=O.B.filter(b=>SD.BK[b.k].obj).slice(0,2).map(b=>b.id);__sd.act({t:'pin',g:0,p:[b[0],8,b[1]].filter(x=>x!=null)});__sd.ui.skn=null;__sd.paint();return O.pin[0].map(i=>{const n=typeof i==='number'?O.N[i]:O.B.find(b=>b.id===i),q=SV.proj(n.x,.6,n.z);return [q.x,q.y];});});await run(6,.05);await still();
 await shot(5,{dim:.45,holes:[...pa.map(c=>circ(c,m?18:28)),{el:'#plan .go',pad:4}],labels:[[W/2,m?H*.24:H*.2,m?'들를 곳을 차례로 눌러요\n사이 길은 저절로 이어져요':'들를 갈림길이나 건물을 차례로 눌러요\n사이 길은 저절로 이어져요','c']]});
 // 6) 공격
 await p.evaluate(()=>{const S=__sd.S();__sd.act({t:'goOff'});S.off.U.forEach(u=>u.hp=u.mh=9999);for(let i=0;i<460;i++)SD.step(S);SD.take();});await run(12,.05);await p.waitForTimeout(1500);
 const u=await p.evaluate(()=>{const U=__sd.S().off.U,x=U.reduce((a,b)=>a+b.x,0)/U.length,z=U.reduce((a,b)=>a+b.z,0)/U.length;__sd.act({t:'skill',i:0,x,z});return [x,z];});await run(5,.05);await still();
 const u1=await at(u[0],u[1],.4);
 await shot(6,Object.assign({dim:.45,holes:[circ(u1,m?48:84),{el:'#fSk',pad:4}],labels:[[W/2,m?H*.26:H*.22,m?'기술을 고르고 도울 곳을 눌러요\n온기와 남은 횟수를 나눠 써요':'기술을 고르고 도울 곳을 눌러요\n온기를 나눠 쓰고 쓸 수 있는 횟수가 있어요','c']]},m?{touch:[[u1[0]+30,u1[1]+4]]}:{}));
};
