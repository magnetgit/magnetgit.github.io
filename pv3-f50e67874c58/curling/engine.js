/* 컬링 규칙과 물리. 화면·시간·통신을 모릅니다.
   길이 단위는 m. x 는 옆(가운데 0, 오른쪽 +), y 는 던지는 쪽 호그 선(0)에서 멀리 갈수록 +.
   물리는 고정 걸음(1/60초)으로, 더하기·빼기·곱하기·나누기·제곱근만 써서 어느 기기에서나 똑같이 나옵니다.
   한 번 던지기 = {u 겨눈 방향(옆으로 / 앞으로), v 처음 빠르기(m/s), c 회전 +1 오른쪽으로 휨, -1 왼쪽}.
   스위핑은 걸음 번호에 켜고 끈 기록 [[걸음,1/0],...] 로 넣습니다. 끝나는 조건은 finish() 한 곳에만 있습니다. */
(function(root){
"use strict";
var C={W:2.375,R:0.145,HOG:21.95,TEE:28.35,BACK:30.18,HOUSE:1.83,RINGS:[1.83,1.22,0.61,0.15],
  DT:1/60,F:0.165,SWF:0.88,K:0.028,V0:0.25,SWC:0.55,E:0.9,MAXK:60*60,GUARD:26.52,
  VMIN:1.2,VMAX:5.2,UMAX:0.09};
function r4(x){return Math.round(x*1e4)/1e4;}
function q(x,s){return Math.round(x*s)/s;}
/* 받은 입력을 정해진 범위·자릿수로 맞춤 */
function clampIn(a){
  a=a||{};var u=+a.u,v=+a.v;if(!isFinite(u))u=0;if(!isFinite(v))v=C.VMIN;
  u=Math.max(-C.UMAX,Math.min(C.UMAX,u));v=Math.max(C.VMIN,Math.min(C.VMAX,v));
  return {u:q(u,20000),v:q(v,1000),c:a.c<0?-1:1};
}
/* ───── 물리 ───── */
function simStart(bef,inp,team,o){
  var s=[],i,b;
  for(i=0;i<bef.length;i++){b=bef[i];s.push({x:b[0],y:b[1],t:b[2],o:b[3]|0,vx:0,vy:0,c:0,m:false,out:false});}
  var n=Math.sqrt(1+inp.u*inp.u);
  s.push({x:0,y:0,t:team,o:o|0,vx:inp.v*inp.u/n,vy:inp.v/n,c:inp.c,m:true,out:false});
  return {s:s,i:s.length-1,k:0,hit:false,done:false,ev:[],sw:0};
}
/* 한 걸음. sw 가 참이면 던진 돌을 쓸고 있음 */
function simStep(st,sw){
  var S=st.s,n=S.length,i,j,a,b,sp,ns,f,al,dt=C.DT,any=false;
  for(i=0;i<n;i++){a=S[i];if(!a.m)continue;
    sp=Math.sqrt(a.vx*a.vx+a.vy*a.vy);
    var swp=sw&&i===st.i;
    f=C.F*(swp?C.SWF:1);ns=sp-f*dt;
    if(ns<=0||sp<1e-9){a.vx=0;a.vy=0;a.m=false;continue;}
    a.vx=a.vx*ns/sp;a.vy=a.vy*ns/sp;
    if(a.c!==0){al=C.K*a.c/(ns+C.V0)*(swp?C.SWC:1);a.vx+=al*a.vy/ns*dt;a.vy-=al*a.vx/ns*dt;}
    a.x+=a.vx*dt;a.y+=a.vy*dt;any=true;
  }
  if(sw&&S[st.i].m) st.sw++;
  var D2=4*C.R*C.R;
  for(i=0;i<n;i++){a=S[i];if(a.out)continue;
    for(j=i+1;j<n;j++){b=S[j];if(b.out||(!a.m&&!b.m))continue;
      var dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=D2)continue;
      var d=Math.sqrt(d2);if(d<1e-9){dx=0;dy=1;d=1;}
      var nx=dx/d,ny=dy/d,vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
      var o=(2*C.R-(d2<1e-18?0:d))/2;a.x-=nx*o;a.y-=ny*o;b.x+=nx*o;b.y+=ny*o;
      if(vn>0){var jj=(1+C.E)/2*vn;a.vx-=jj*nx;a.vy-=jj*ny;b.vx+=jj*nx;b.vy+=jj*ny;a.m=b.m=true;a.c=a.c/2;b.c=b.c/2;
        if(i===st.i||j===st.i)st.hit=true;st.ev.push([st.k,"hit",r4(vn)]);}
    }
  }
  for(i=0;i<n;i++){a=S[i];if(a.out)continue;
    if(a.x+C.R>=C.W||a.x-C.R<=-C.W||a.y-C.R>C.BACK||a.y<-2){a.out=true;a.m=false;a.vx=a.vy=0;st.ev.push([st.k,"out",i===st.i?1:0]);}
  }
  st.k++;
  var mv=false;for(i=0;i<n;i++)if(S[i].m){mv=true;break;}
  if(!mv||st.k>=C.MAXK){st.done=true;for(i=0;i<n;i++){S[i].m=false;S[i].vx=S[i].vy=0;}}
  return any;
}
/* 걸음 k 에서 쓸고 있는지(기록은 걸음 순서) */
function swAt(log,k){var on=0;for(var i=0;i<log.length;i++){if(log[i][0]>k)break;on=log[i][1];}return !!on;}
/* 끝까지 돌림. 남은 돌 [x,y,편,던진 사람], 던진 돌이 호그 선을 못 넘고 아무것도 못 맞혔으면 빠짐 */
function simEnd(st){
  var S=st.s,t=S[st.i],short=false;
  if(!t.out&&!st.hit&&t.y-C.R<C.HOG){t.out=true;short=true;}
  var b=[],gone=[],goneI=[];
  S.forEach(function(a,i){if(a.out){if(i!==st.i){gone.push(a.t);goneI.push(i);}}else b.push([r4(a.x),r4(a.y),a.t,a.o]);});
  return {b:b,k:st.k,hit:st.hit,short:short,tout:t.out,gone:gone,goneI:goneI,ev:st.ev,sw:st.sw,rest:t.out?null:[r4(t.x),r4(t.y)]};
}
function run(bef,inp,team,log,o){
  var st=simStart(bef,inp,team,o);log=log||[];
  while(!st.done) simStep(st,swAt(log,st.k));
  return simEnd(st);
}
/* 혼자 굴린 돌이 멈추는 곳(봇이 겨눌 때). y 를 넘는 순간의 x 도 알려 줌 */
function solo(inp,atY){
  var st=simStart([],inp,0),a=st.s[0],xa=null,py=0,px=0;
  while(!st.done){py=a.y;px=a.x;simStep(st,false);if(atY!=null&&xa===null&&a.y>=atY&&py<atY)xa=px+(a.x-px)*(atY-py)/((a.y-py)||1);}
  return {x:a.x,y:a.y,out:a.out,xa:xa,k:st.k};
}
/* ───── 점수 ───── */
function dist(s){var dx=s[0],dy=s[1]-C.TEE;return Math.sqrt(dx*dx+dy*dy);}
function inHouse(s){return dist(s)<=C.HOUSE+C.R;}
/* 엔드 점수: {t 점수 낸 편(없으면 -1), p 점수} */
function endScore(b){
  var h=b.filter(inHouse).map(function(s){return {d:dist(s),t:s[2]};}).sort(function(a,c){return a.d-c.d;});
  if(!h.length) return {t:-1,p:0};
  var t=h[0].t,p=0;for(var i=0;i<h.length;i++){if(h[i].t!==t)break;p++;}
  return {t:t,p:p};
}
/* ───── 가드 보호(방 선택지) ─────
   엔드의 처음 g.fg 개 돌을 던지는 동안에는, 하우스 앞(호그 선과 티 선 사이, 하우스 밖)에 서 있던 상대 돌을 판 밖으로 쳐 낼 수 없음.
   쳐 내면 던진 돌만 빼고 판을 던지기 전으로 되돌림. 밀어서 자리만 옮기는 것은 괜찮음. */
function inGuard(s){return s[1]<C.TEE&&s[1]>C.HOG&&dist(s)>C.HOUSE+C.R;}
function fgOn(g){return !!g.fg&&g.k<g.fg;}
function fgHit(g,bef,res,t){
  if(!fgOn(g)||!res.goneI) return false;
  for(var i=0;i<res.goneI.length;i++){var b=bef[res.goneI[i]];if(b&&b[2]!==t&&inGuard(b))return true;}
  return false;
}
/* ───── 판 ───── */
/* players [{id,name,bot,team}], o {ends 2|4|6, stones 4|6} */
function newGame(players,o,rnd){
  o=o||{};
  var g={ends:[2,4,6].indexOf(o.ends)>=0?o.ends:4,st:o.stones===6?6:4,fg:o.fg?(o.stones===6?4:3):0,
    P:players.map(function(p){return {id:p.id,name:p.name,bot:p.bot||0,team:p.team?1:0,out:false,thr:0,inh:0,btn:0,tko:0,dbl:0,swp:0,best:0};}),
    T:[{m:[],pts:0},{m:[],pts:0}],end:1,extra:0,k:0,b:[],hist:[],n:0,over:false,win:-1,why:"",last:null,ev:0,skip:null};
  g.P.forEach(function(p,i){g.T[p.team].m.push(i);});
  g.ham=Math.floor(rnd()*2)%2;       /* 마지막 돌(해머)을 가진 편 */
  return g;
}
/* 이번에 던지는 편과 사람 */
function teamNow(g){return g.k%2===0?1-g.ham:g.ham;}
function who(g){
  if(g.over) return -1;
  var t=teamNow(g),m=g.T[t].m,j=Math.floor(g.k/2),i=Math.floor(j*m.length/g.st)%m.length,k=0;
  while(g.P[m[i]].out&&k++<m.length) i=(i+1)%m.length;
  return m[i];
}
function teamLeft(g,t){return g.T[t].m.some(function(i){return !g.P[i].out;});}
function finish(g,win,why){g.over=true;g.win=win;g.why=why;}
/* 던진 결과를 판에 넣음. res 는 run() 의 결과 */
function apply(g,inp,log,res,pi,timeout){
  var p=g.P[pi],t=p.team,bef=g.b,fg=fgHit(g,bef,res,t);
  if(fg) res={b:bef.map(function(s){return s.slice();}),k:res.k,hit:res.hit,short:false,tout:true,gone:[],goneI:[],ev:res.ev,sw:res.sw,rest:null};
  g.last={n:g.n+1,pi:pi,t:t,bef:bef,in:inp,log:log,k:res.k,short:res.short,tout:res.tout,gone:res.gone,rest:res.rest,timeout:!!timeout,end:0,fg:fg};
  g.b=res.b;g.n++;g.ev++;p.thr++;g.skip=timeout?{n:g.n,pi:pi}:null;
  var opp=res.gone.filter(function(x){return x!==t;}).length;
  if(opp>0)p.tko++;if(opp>1)p.dbl++;
  if(res.rest&&inHouse([res.rest[0],res.rest[1]])){p.inh++;if(dist([res.rest[0],res.rest[1]])<=C.RINGS[3]+C.R)p.btn++;}
  g.k++;
  if(g.k>=2*g.st) endOver(g);
  return true;
}
function endOver(g){
  var sc=endScore(g.b),row=[0,0],h0=g.ham;
  if(sc.t>=0){row[sc.t]=sc.p;g.T[sc.t].pts+=sc.p;g.ham=1-sc.t;g.T[sc.t].m.forEach(function(i){g.P[i].best=Math.max(g.P[i].best,sc.p);});}
  g.hist.push({s:row,ham:g.ham,stole:sc.t>=0&&sc.t!==h0});
  g.last.end={t:sc.t,p:sc.p,b:g.b.map(function(s){return s.slice();})};
  g.b=[];g.k=0;g.end++;
  var a=g.T[0].pts,b=g.T[1].pts,total=g.ends+g.extra;
  if(g.end>total){
    if(a!==b) finish(g,a>b?0:1,"모든 엔드가 끝나 점수가 높은 편이 이김");
    else if(!g.extra){g.extra=1;}
    else finish(g,-1,"연장 엔드까지 같은 점수 · 무승부");
  }
}
/* 사람이 판에서 나감. 같은 편이 대신 던지고, 편에 아무도 없으면 상대 편이 이김 */
function drop(g,pi){
  var p=g.P[pi];if(!p||p.out||g.over) return false;
  p.out=true;
  if(!teamLeft(g,p.team)) finish(g,1-p.team,"상대 편이 모두 나감");
  return true;
}
/* 순위: [{t,rank}] (무승부면 둘 다 1) */
function ranking(g){
  var a=g.T[0].pts,b=g.T[1].pts,w=g.over?g.win:(a===b?-1:a>b?0:1);
  if(w<0) return [{t:0,rank:1},{t:1,rank:1}];
  return [{t:w,rank:1},{t:1-w,rank:2}];
}
/* ───── 봇 ─────
   후보: 버튼·빈 곳에 붙이기(드로우), 가드, 상대 돌 쳐 내기(테이크아웃). 혼자 굴린 결과로 겨누고, 지금 판에 넣어 굴려 보고 고름. */
var LV={1:{nv:0.035,nu:0.012,tries:1},2:{nv:0.016,nu:0.005,tries:2},3:{nv:0.006,nu:0.002,tries:3}};
function aimDraw(tx,ty,c){
  var v=Math.sqrt(2*C.F*ty),u=tx/ty,i,r;
  for(i=0;i<7;i++){r=solo({u:u,v:v,c:c});if(r.out&&r.y<1)break;
    var ey=ty-r.y,ex=tx-r.x;if(Math.abs(ey)<0.02&&Math.abs(ex)<0.02)break;
    v=v*Math.sqrt(Math.max(0.3,ty/Math.max(0.5,r.y)));u+=ex/ty;}
  return clampIn({u:u,v:v,c:c});
}
function aimHit(tx,ty,v,c){
  var u=tx/ty,i,r;
  for(i=0;i<6;i++){r=solo({u:u,v:v,c:c},ty);if(r.xa===null)break;var ex=tx-r.xa;if(Math.abs(ex)<0.005)break;u+=ex/ty;}
  return clampIn({u:u,v:v,c:c});
}
/* 판의 값(t 편 쪽에서): 지금 점수 + 하우스 안 돌의 가까움 */
function value(b,t,g){
  var sc=endScore(b),v=sc.t<0?0:(sc.t===t?sc.p:-sc.p)*1.0,i,d;
  for(i=0;i<b.length;i++){d=dist(b[i]);
    if(d<=C.HOUSE+C.R)v+=(b[i][2]===t?0.25:-0.25)*(1-d/(C.HOUSE+C.R));
    else if(b[i][1]<C.GUARD&&Math.abs(b[i][0])<1.2&&g&&g.k<g.st)v+=b[i][2]===t?(t!==g.ham?0.12:0.04):0;
  }
  if(g&&t===g.ham&&sc.t===t&&sc.p===1&&g.k>=2*g.st-2)v-=0.2;     /* 해머로 1점만 내는 것보다는 많이 */
  return v;
}
function plans(g){
  var t=teamNow(g),b=g.b,out=[],i,s;
  [1,-1].forEach(function(c){
    out.push({w:"draw",in:aimDraw(0,C.TEE,c)});
    out.push({w:"draw",in:aimDraw(c*-0.45,C.TEE+0.3,c)});
    out.push({w:"draw",in:aimDraw(c*0.45,C.TEE-0.4,c)});
    out.push({w:"guard",in:aimDraw(c*-0.2,C.TEE-4.3,c)});
  });
  var opp=b.filter(function(s){return s[2]!==t&&s[1]>C.HOG;}).sort(function(a,c){return dist(a)-dist(c);}).slice(0,3);
  opp.forEach(function(s){[1,-1].forEach(function(c){
    out.push({w:"take",in:aimHit(s[0],s[1],3.9,c)});
    out.push({w:"take",in:aimHit(s[0],s[1],3.1,c)});
  });});
  /* 내 돌 뒤에 붙이기 */
  b.filter(function(s){return s[2]===t&&inHouse(s);}).slice(0,1).forEach(function(s){out.push({w:"draw",in:aimDraw(s[0],s[1]+0.4,s[0]>0?-1:1)});});
  return out;
}
function noisy(inp,lv,rnd){var L=LV[lv]||LV[2];return clampIn({u:inp.u+(rnd()*2-1)*L.nu,v:inp.v*(1+(rnd()*2-1)*L.nv),c:inp.c});}
function botPlan(g,lv,rnd){
  var t=teamNow(g),L=LV[lv]||LV[2],best=null,bv=-1e9;
  plans(g).forEach(function(pl){
    var sum=0,n=L.tries;
    for(var i=0;i<n;i++){var r=run(g.b,i?noisy(pl.in,lv,rnd):pl.in,t,[]);sum+=value(fgHit(g,g.b,r,t)?g.b:r.b,t,g);}
    var v=sum/n+(rnd()-0.5)*(lv===1?0.5:lv===2?0.15:0.03);
    if(v>bv){bv=v;best=pl;}
  });
  return noisy(best.in,lv,rnd);
}
var API={C:C,clampIn:clampIn,simStart:simStart,simStep:simStep,simEnd:simEnd,swAt:swAt,run:run,solo:solo,dist:dist,inHouse:inHouse,endScore:endScore,
  newGame:newGame,teamNow:teamNow,who:who,apply:apply,drop:drop,ranking:ranking,finish:finish,teamLeft:teamLeft,botPlan:botPlan,aimDraw:aimDraw,fgOn:fgOn,fgHit:fgHit,inGuard:inGuard};
API.left=function(g,t){var first=1-g.ham,thrown=t===first?Math.ceil(g.k/2):Math.floor(g.k/2);return g.st-thrown;};
root.CURL=API;
if(typeof module!=="undefined") module.exports=API;
})(typeof window!=="undefined"?window:globalThis);
