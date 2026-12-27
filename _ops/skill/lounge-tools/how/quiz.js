// 퀴즈쇼 설명서 그림: 실제 게임(사람들이 선 무대)을 띄워 장면마다 찍음. 실제 GPU 로 찍어야 색이 맞음
module.exports=async(p,K,shot)=>{
 const m=K.m,W=K.W,H=K.Hh;
 const rc=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height];},s);
 const hole=(r,g=4)=>({r:[(r[0]-g)/W,(r[1]-g)/H,(r[2]+g*2)/W,(r[3]+g*2)/H],round:12});
 const ic=(x,y,t)=>m?{touch:[[x,y]]}:{cursor:[[x,y,t]]};
 // 문제 한 장면으로 가기: 문제 번호(문제 글), 살아 있는 사람, 점수
 const go=async(text,i,md)=>{await p.evaluate(([text,i,md])=>{const G=__g3.state(),g=G.g,k=QZB.findIndex(b=>b[2]===text);g.md=md;g.i=i;g.qs[i]=k;g.pm[i]=QZ.PERM?QZ.PERM.findIndex(x=>x[1]===0):0;g.st="pre";g.t=Date.now();g.dl=Date.now()+600;
   g.P.forEach((q,j)=>{q.c=[6,6,5,6,4,3,5,2][j];q.k=-1;q.ms=0;q.bk=-1;q.ba=0;if(md==="surv"&&(j===5||j===7)){q.out=j===5?3:2;}});},[text,i,md]);
  await p.waitForFunction(i=>{const g=__g3.state().g;return g.i===i&&g.st==="ask";},i,{timeout:9000});};
 await p.click('#bSolo');await p.click('#sN [data-v="7"]');await p.click('#mSolo');await p.waitForTimeout(600);
 await go("태양계 행성 가운데 가장 큰 행성은?",6,"full");await p.waitForTimeout(2600);
 let q=await rc('#qcard'),o=await rc('#opts'),c=await rc('#crowd'),b=await p.evaluate(()=>{const r=document.querySelectorAll('#opts>*')[1].getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
 await shot(1,Object.assign({dim:.45,holes:[hole(q),hole(o)],labels:[[m?195:o[0]+o[2]/2,m?H-90:o[1]+o[3]+120,m?'시간 안에 하나를 톡!\n한 번 고르면 못 바꿔요':'시간 안에 보기 하나를 클릭해요\n한 번 고르면 못 바꿔요','c']],keys:m?[]:[[o[0]+o[2]*.27,o[1]+o[3]+200,'A B C D'],[o[0]+o[2]*.73,o[1]+o[3]+200,'1 2 3 4']]},ic(b[0]+b[2]*.62,b[1]+b[3]*.6,'클릭')));
 await p.evaluate(()=>{const g=__g3.state().g;g.P.forEach((q,j)=>{if(j){q.bk=[0,1,1,2,1,3,1,1][j];q.ba=Date.now()+100*j;}});});
 await p.evaluate(()=>__g3.pick(1));await p.waitForFunction('__g3.state().g.st==="rev"',null,{timeout:16000});await p.waitForTimeout(2300);
 o=await rc('#opts');c=await rc('#crowd');const f=await rc('#qInfo');
 await shot(2,{dim:.45,holes:[hole([o[0],o[1],o[2],f[1]+f[3]-o[1]]),hole(c,0)],labels:[[m?195:o[0]+o[2]/2,m?c[1]+c[3]+44:f[1]+f[3]+90,m?'맞힌 사람은 기뻐하고\n틀린 사람은 아쉬워해요':'보기마다 몇 명이 골랐는지 보여요\n맞힌 사람은 기뻐하고 틀린 사람은 아쉬워해요','c']]});
 await go("태양계에서 태양에 가장 가까운 행성은?",7,"surv");await p.waitForTimeout(2600);
 c=await rc('#crowd');const s=await rc('#seats'),r=await rc('#bRank').catch(()=>null);
 await shot(3,{dim:.45,holes:[hole([Math.min(c[0],s[0]),c[1],Math.max(c[2],s[2]),s[1]+s[3]-c[1]],2)].concat(r?[hole(r)]:[]),labels:[[m?195:Math.min(c[0],s[0])-30,m?c[1]-84:c[1]+c[3]*.86,m?'사람마다 모습이 달라요\n노란 세모가 나예요\n탈락하면 자리가 어두워져요':'사람마다 모습이 달라요\n노란 세모가 나예요\n탈락하면 자리가 어두워져요',m?'c':'r']]});
};
