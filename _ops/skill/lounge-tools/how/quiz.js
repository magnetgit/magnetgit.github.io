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
 if(!await p.evaluate(()=>!!window.__g3)){await p.goto(p.url()+'&debug');await p.waitForFunction('window.__g3');await p.waitForTimeout(1500);await p.addScriptTag({path:require('path').join(__dirname,'ann.js')});await p.addStyleTag({content:'#g3gpuNote,#g3chat,#g3cFloat,#g3perf{visibility:hidden!important}'});}
 await p.click('#bSolo');await p.click('#sN [data-v="7"]');await p.click('#mSolo');await p.waitForTimeout(600);
 await go("태양계 행성 가운데 가장 큰 행성은?",6,"full");await p.waitForTimeout(2600);
 let q=await rc('#qcard'),o=await rc('#opts'),c=await rc('#crowd'),b=await p.evaluate(()=>{const r=document.querySelectorAll('#opts>*')[1].getBoundingClientRect();return [r.x,r.y,r.width,r.height];});
 await shot(1,Object.assign({dim:.45,holes:[hole(q),hole(o)],labels:[[m?195:o[0]+o[2]/2,m?H-90:o[1]+o[3]+120,m?'시간 안에 하나를 톡!\n한 번 고르면 못 바꿔요':'시간 안에 보기 하나를 클릭해요\n한 번 고르면 못 바꿔요','c']],keys:m?[]:[[o[0]+o[2]*.27,o[1]+o[3]+200,'A B C D'],[o[0]+o[2]*.73,o[1]+o[3]+200,'1 2 3 4']]},ic(b[0]+b[2]*.62,b[1]+b[3]*.6,'클릭')));
 await p.evaluate(()=>{const g=__g3.state().g;g.P.forEach((q,j)=>{if(j){q.bk=[0,1,1,2,1,3,1,1][j];q.ba=Date.now()+100*j;}});});
 await p.evaluate(()=>__g3.pick(1));await p.waitForFunction('__g3.state().g.st==="rev"',null,{timeout:16000});await p.waitForTimeout(2300);
 o=await rc('#opts');c=await rc('#crowd');const f=await rc('#qInfo');
 await shot(2,{dim:.45,holes:[hole([o[0],o[1],o[2],f[1]+f[3]-o[1]]),hole(c,0)],labels:[[m?195:o[0]+o[2]/2,m?c[1]+c[3]+44:f[1]+f[3]+90,m?'단상에 각자 고른 답이 나와요\n맞힌 사람은 기뻐해요':'단상마다 각자 고른 답이 나와요\n맞힌 사람은 기뻐하고 틀린 사람은 아쉬워해요','c']]});
 await go("태양계에서 태양에 가장 가까운 행성은?",7,"surv");await p.waitForTimeout(2600);
 c=await rc('#crowd');const r=await rc('#bRank').catch(()=>null);
 const T='사람 밑에 이름과 맞힌 수가 보여요\n노란 세모가 나예요\n탈락하면 어두워져요';
 await shot(3,{dim:.45,holes:[hole(c,2)].concat(r?[hole(r)]:[]),labels:[[m?195:c[0]-30,m?c[1]-84:c[1]+c[3]*.86,T,m?'c':'r']]});
 // 버저 모드 석 장: 새 판을 버저 모드로 다시 엶
 p.once('dialog',d=>d.accept());await p.click('#bQuit');await p.waitForSelector('#bSolo',{state:'visible'});await p.waitForTimeout(500);
 await p.click('#bSolo');await p.click('#sMd [data-v=buzz]');await p.click('#sN [data-v="7"]');await p.click('#mSolo');await p.waitForTimeout(600);
 // 봇은 안 누르게 하고 문제를 정해 둠
 const bz=async(text,i)=>{await p.evaluate(([text,i])=>{const g=__g3.state().g;g.i=i;g.qs[i]=QZB.findIndex(b=>b[2]===text);g.st="pre";g.t=Date.now();g.dl=Date.now()+300;g.q=[];g.cur=null;g.hn=0;g.hz=0;g.el=0;g.sb=0;g.lim=60000;
   g.P.forEach((q,j)=>{q.pt=[280,200,160,260,100,80,240,20][j];q.n=0;q.bq=-1;});},[text,i]);
  await p.waitForFunction(i=>{const g=__g3.state().g;return g.i===i&&g.st==="read";},i,{timeout:9000});await p.evaluate(()=>__g3.state().g.P.forEach(q=>{q.bq=q.bot?9e5:-1;}));};
 const bst=s=>p.waitForFunction(s=>__g3.state().g.st===s,s,{timeout:20000,polling:20});
 const up=c=>m?[c[0],c[1]-36,c[2],c[3]+36]:c;   /* 말풍선까지 밝게 */
 const T1="태양계 행성 가운데 가장 큰 행성은?";
 await bz(T1,6);await p.waitForFunction(()=>document.querySelector('#qText').firstChild.textContent.length>=11,null,{polling:20});q=await rc('#qcard');b=await rc('#bzBtn');c=await rc('#crowd');
 await shot(4,Object.assign({dim:.45,holes:[hole(q),hole(b)],labels:[[m?195:b[0]+b[2]/2,m?c[1]+c[3]*.5:b[1]+b[3]+110,'다 안 나왔어도 알면 바로!\n먼저 누른 사람부터 답해요','c']],keys:m?[]:[[b[0]+b[2]+90,b[1]+b[3]/2,'스페이스']]},ic(b[0]+b[2]*.7,b[1]+b[3]*.6,'클릭')));
 await p.locator('#bzBtn').dispatchEvent('pointerdown',{button:0});await bst('ans');await p.waitForTimeout(300);await p.fill('#bzIn','목성');await p.waitForTimeout(500);
 const fm=await rc('#bzForm');c=await rc('#crowd');
 await shot(5,Object.assign({dim:.45,holes:[hole(fm),hole(up(c),0)],labels:[[m?195:fm[0]+fm[2]/2,m?c[1]+c[3]+36:fm[1]+fm[3]+110,'12초 안에 글자로 써요\n띄어쓰기까지 똑같아야 맞아요','c']],keys:m?[]:[[fm[0]+fm[2]/2,fm[1]+fm[3]+190,'엔터']]},m?ic(fm[0]+fm[2]-34,fm[1]+fm[3]*.55):{}));
 await p.fill('#bzIn','토성');await p.press('#bzIn','Enter');await bst('wr');await p.evaluate(()=>{const g=__g3.state().g;g.hn=2;g.dl+=9000;});await p.waitForTimeout(1200);
 const t1=await rc('#bzTry'),h1=await rc('#bzHint');c=await rc('#crowd');
 await shot(6,{dim:.45,holes:[hole([t1[0],t1[1],t1[2],h1[1]+h1[3]-t1[1]]),hole(up(c),0)],labels:[[m?195:t1[0]+t1[2]/2,m?h1[1]+h1[3]+56:h1[1]+h1[3]+90,'틀릴 때마다 힌트가 하나씩!\n힌트가 나오면 점수가 줄어요','c']]});
};
