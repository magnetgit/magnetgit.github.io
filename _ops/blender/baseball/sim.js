// 봇끼리 돌려 멈춤·점수 균형 확인: node _ops/blender/baseball/sim.js
require(process.argv[2]||__dirname+'/../../../pv3-f50e67874c58/baseball/engine.js');const K=globalThis.BB;
function game(la,lb,sd,o){let r=K.rnd(sd),g=K.newGame([{id:'a',name:'a',bot:la},{id:'b',name:'b',bot:lb}],{inn:o.inn||3,spd:2}),T=0,k=0,c=o.c;
 while(!g.over&&k++<4000){const lv=s=>g.P[s].bot,sd2=K.seedOf(sd,g.n,1);
  if(g.ph==='pitch'){let a=K.botOrder(g,lv(K.batSeat(g)),'bat',r);if(a){if(a.t==='subb'){if(K.subB(g,a.k))c.PH=(c.PH||0)+1;}else K.orders(g,a);}
   K.setDef(g,o.df!=null?o.df:K.botDef(g,lv(K.pitSeat(g))));a=K.botOrder(g,lv(K.pitSeat(g)),'pit',r);if(a&&a.t==='ibb'){K.walkIt(g);continue;}if(a&&a.t==='subp'){if(K.subP(g,a.k))c.PC=(c.PC||0)+1;a=null;}
   if(a&&a.t==='pick'&&K.pickIt(g,a.b,K.seedOf(sd,g.n,5))){}else{if(!K.throwIt(g,K.botPitch(g,lv(K.pitSeat(g)),r),sd2))throw 'throw';}}
  else if(g.ph==='fly'){const sw=K.botSwing(g,lv(K.batSeat(g)),r);if(sw&&o.man)sw.m=1;K.swingIt(g,sw,K.seedOf(sd,g.n,2));}
  else if(g.ph==='steal'){K.csIt(g,K.botCatch(lv(K.pitSeat(g)),r));c[g.play.cs.out?'CS':'SB']=(c[g.play.cs.out?'CS':'SB']||0)+1;}
  else if(g.ph==='run'){let t=0;for(let i=0;i<Math.floor(r()*7);i++){t+=r()*1.6;K.runCmd(g,[t,[0,1,2,3,9][Math.floor(r()*5)],r()<.7?1:-1]);}K.runDone(g);if(o.chk)o.chk(g);}
  else if(g.ph==='show'){const p=g.play;let nm=p.r+(p.k?'K':'')+(p.bt?'bt':'')+(p.x?'x':'')+(p.sb?'sb':'')+(p.er?'er':'')+(p.bk?'bk':'')+(p.r==='PK'&&p.outs?'O':'')+(p.ib?'ib':'')+(p.wp?'wp':'')+(p.nk?(p.nk.out?'nkO':'nkS'):'')+(p.iff?'if':'');c[nm]=(c[nm]||0)+1;T+=p.dur+3;if(p.fl&&p.rv)c._T=Math.max(c._T||0,p.dur);
   if(!(p.outs>=0&&p.outs<=3)||g.outs>3||!isFinite(p.dur)||p.runs<0)throw JSON.stringify(p);
   /* 보존: 주자+타자 = 남은 주자+아웃+점수 */ if(p.on1){const a=p.on0.filter(x=>x).length+1,b=g.on.filter(x=>x).length+p.outs+p.runs;if(a!==b&&g.outs<3)throw 'cons '+JSON.stringify(p)+g.on;if(new Set(g.on.filter(x=>x)).size!==g.on.filter(x=>x).length)throw 'dup';}
   {const b=g.on.filter(x=>x).length;if(new Set(g.on.filter(x=>x)).size!==b)throw 'dup '+JSON.stringify(p);if(!p.on1&&g.outs<3&&p.r!=='HR'){const a=p.on0.filter(x=>x).length+(p.end?1:0);if(a!==b+p.outs+p.runs)throw 'cons2 '+JSON.stringify(p)+g.on;}}
   K.next(g);}}
 if(!g.over)throw 'stuck';return {g,T};}
module.exports=game;
if(require.main===module)for(const [la,lb,inn,man] of [[1,1,3],[2,2,3],[3,3,3],[1,3,3],[2,2,5],[2,2,3,1]]){const c={},N=250;let s=[0,0],w=[0,0,0],T=0,pc=0;const t0=Date.now();for(let i=0;i<N;i++){const r=game(la,lb,i*7717+la*31+lb,{c,inn,man});s[0]+=r.g.sc[0];s[1]+=r.g.sc[1];w[r.g.win<0?2:r.g.win]++;T+=r.T;pc+=r.g.st[0].pc+r.g.st[1].pc;}
 const o={};Object.keys(c).sort().forEach(k=>o[k]=k==='_T'?c[k]:+(c[k]/N).toFixed(2));console.log(la,lb,inn+'회',man?'수동(무작위 지시)':'','점수',(s[0]/N).toFixed(2),(s[1]/N).toFixed(2),'승',w.join('/'),'투구',Math.round(pc/N),'초',Math.round(T/N),(Date.now()-t0)+'ms',JSON.stringify(o));}
