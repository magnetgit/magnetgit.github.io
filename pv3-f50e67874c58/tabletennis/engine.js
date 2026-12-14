/* 탁구: 판 규칙(점수·서브 차례)과 공 물리, 치기 계산, 봇. 화면·연결은 모름(순수 계산). window.TT
   좌표(미터): x 옆(-0.76~0.76), y 위(탁구대 윗면 = 0), z 길이(-1.37~1.37). 0번 자리는 z<0 끝, 1번 자리는 z>0 끝.
   "내 쪽에서 본 좌표"(local)는 내가 z<0 에 서 있도록 돌린 것: 1번 자리는 x·z 부호를 뒤집습니다. */
(function(){
"use strict";
var HL=1.37,HW=0.7625,NH=0.1525,R=0.02,GR=9.8,FLOOR=-0.76,E=0.88,FR=0.97,H=1/480,REACH=0.3;
function sg(seat){return seat===1?-1:1;}
/* 공 한 개: 위치·속도·회전(sp: +1 윗돌림 ~ -1 아랫돌림) */
function ball(){return {x:0,y:0.3,z:-HL-0.2,vx:0,vy:0,vz:0,sp:0};}
function copy(b){return {x:b.x,y:b.y,z:b.z,vx:b.vx,vy:b.vy,vz:b.vz,sp:b.sp||0};}
function toLocal(b,seat){var s=sg(seat);return {x:b.x*s,y:b.y,z:b.z*s,vx:b.vx*s,vy:b.vy,vz:b.vz*s,sp:b.sp};}
function toWorld(b,seat){return toLocal(b,seat);}
function sideOf(z){return z<0?0:1;}
/* dt 초 움직임. 생기는 일: ev("bounce", 쪽) · ev("net") · ev("floor") · ev("cross") */
function step(b,dt,ev){
  var n=Math.max(1,Math.ceil(dt/H)),h=dt/n,i;
  for(i=0;i<n;i++){
    if(b.dead) return;
    var oz=b.z;
    b.vy-=GR*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;
    /* 네트: z=0 을 지날 때 네트 높이보다 낮으면 걸림 */
    if((oz<0)!==(b.z<0)){
      if(b.y<NH+R&&b.y>-0.02&&Math.abs(b.x)<HW+0.15){b.z=oz<0?-R:R;b.vz=-b.vz*0.15;b.vx*=0.4;b.vy*=0.5;if(ev)ev("net");}
      else if(ev)ev("cross");
    }
    if(b.y<R&&b.vy<0&&Math.abs(b.x)<=HW&&Math.abs(b.z)<=HL&&b.y>-0.03){
      b.y=R;var sp=b.sp||0,e=E*(1-0.1*Math.max(0,sp)),f=FR*(1+0.06*sp);
      b.vy=-b.vy*e;b.vx*=FR;b.vz*=f;b.sp=sp*0.7;
      if(ev)ev("bounce",sideOf(b.z));
    }
    if(b.y<FLOOR+R){b.dead=1;if(ev)ev("floor");return;}
    if(Math.abs(b.z)>6||Math.abs(b.x)>5){b.dead=1;if(ev)ev("floor");return;}
  }
}
/* ── 심판: 친 뒤 공이 어떻게 됐는지 보고 점수를 정함 ──
   rf = {k:"serve"|"rally", by: 친 자리, ob: 서브가 내 쪽에 먼저 튀었나, nb: 받는 쪽에 튄 수}
   돌려주는 값: null(계속) 또는 {w: 이긴 자리, why} */
function referee(rf,e,side){
  var by=rf.by,to=1-by;
  if(e==="bounce"){
    if(rf.k==="serve"&&!rf.ob){if(side===by){rf.ob=1;return null;}return {w:to,why:"fault"};}
    if(side===by) return {w:to,why:rf.nb?"double":"own"};
    rf.nb++;
    if(rf.nb>=2) return {w:by,why:"double"};
    return null;
  }
  if(e==="floor") return rf.nb>=1?{w:by,why:"miss"}:{w:to,why:"out"};
  return null;
}
/* 받는 쪽이 칠 수 있나: 내 쪽에 한 번 튄 뒤 */
function canHit(rf,seat){return rf&&rf.by!==seat&&rf.nb===1;}

/* ── 치기: 라켓을 휘두른 속도와 공이 라켓 가운데에서 벗어난 정도로 공의 길을 정함 (모두 내 쪽 좌표) ──
   sw = {x 옆으로 휘두른 속도, z 앞으로 휘두른 속도(m/s)}, off = 공 x - 라켓 x */
function shot(L,sw,off){
  var fwd=sw.z||0,p=Math.max(0,Math.min(1,fwd/4.2)),chop=fwd<-0.8;
  var aim=Math.max(-0.66,Math.min(0.66,(sw.x||0)*0.22+off*1.5)),dz=0.38+1.05*p+Math.abs(off)*0.55;
  if(chop){p=0.1;dz=0.55;}
  var vh=3.0+4.6*p+(L.y>0.32&&p>0.6?0.9:0),tx=aim,tz=dz,dx=tx-L.x,dzz=tz-L.z,d=Math.sqrt(dx*dx+dzz*dzz)||1,t=d/vh;
  var vy=(R-L.y+0.5*GR*t*t)/t;
  return {x:L.x,y:L.y,z:L.z,vx:dx/d*vh,vy:vy,vz:dzz/d*vh,sp:chop?-0.7:p*0.8,smash:L.y>0.3&&p>0.72};
}
/* 서브: 내 쪽에 한 번, 상대 쪽에 한 번 튀게. px 는 라켓 x, p 는 세기(0~1), aim 은 옆 방향(-1~1). 내 쪽 좌표의 공을 돌려줌.
   세기로 빠르기를 정하고, 위아래 속도는 실제로 날려 보며(같은 물리) 상대 쪽 목표 깊이에 떨어지게 맞춥니다 */
function serve(px,p,aim){
  p=Math.max(0,Math.min(1,p));px=Math.max(-HW+0.1,Math.min(HW-0.1,px));
  var z0=-HL-0.12,y0=0.26,tz=0.5+0.6*p,tx=Math.max(-0.6,Math.min(0.6,aim*0.6)),vh=2.3+2.6*p,dx=tx-px,dz=tz-z0,d=Math.hypot(dx,dz),sp=0.2*p;
  /* 날려 보기: 1 = 너무 멀리, -1 = 너무 짧게. ok = 내 쪽 한 번 + 상대 쪽 한 번 */
  var ok=false;
  function fly(vy){
    var b={x:px,y:y0,z:z0,vx:dx/d*vh,vy:vy,vz:dz/d*vh,sp:sp},own=0,res=0;ok=false;
    for(var t=0;t<2.5&&!res;t+=1/120) step(b,1/120,function(e,s){if(res)return;
      if(e==="bounce"){if(s===0&&!own)own=1;else if(s===1&&own){ok=true;res=b.z>tz?1:-1;}else res=s===1?1:-1;}
      else if(e==="net")res=-1;else if(e==="floor")res=!own&&b.z<-HL+0.05?-1:1;});
    return res||1;
  }
  var lo,hi,k,vy;
  for(k=0;k<10;k++){
    lo=-5;hi=1.2;
    for(var i=0;i<22;i++){var m=(lo+hi)/2;if(fly(m)>0)hi=m;else lo=m;}
    vy=(lo+hi)/2;fly(vy);if(!ok){vy=lo;fly(vy);}
    if(ok)break;
    vh*=0.88;                                     /* 맞출 수 없으면 조금 느리게 */
  }
  return {x:px,y:y0,z:z0,vx:dx/d*vh,vy:vy,vz:dz/d*vh,sp:sp};
}
/* 공이 내 쪽 깊이 pz 를 지날 때(내 쪽에 한 번 튄 뒤)의 자리 미리 보기. 없으면 null */
function predict(b,seat,pz){
  var c=copy(b),L,t=0,rf={n:0},prev=toLocal(c,seat).z;
  for(t=0;t<2.2;t+=1/120){
    step(c,1/120,function(e,s){if(e==="bounce")rf.n+=(s===seat?1:0);});
    if(c.dead) return null;
    L=toLocal(c,seat);
    if(rf.n>=1&&prev>pz&&L.z<=pz) return {x:L.x,y:L.y,t:t};
    if(rf.n>=2) return null;
    prev=L.z;
  }
  return null;
}
/* ── 봇 ── 받는 깊이·라켓 자리를 정하고, 칠 때 휘두를 값을 정함 */
var BV={1:1.6,2:2.6,3:3.8},BERR={1:.16,2:.08,3:.035};
function botAim(lv,rnd){
  var r=rnd||Math.random;
  var p=lv===1?.08+r()*.3:lv===2?.2+r()*.42:.32+r()*.5;
  return {sw:{x:(r()*2-1)*(lv===1?1.2:lv===2?2:2.7),z:p*4.2},err:(r()*2-1)*BERR[lv]};
}
/* 친 공이 상대 쪽에 바로 떨어지나(네트·밖 아님) */
function lands(S){
  var b=copy(S),res=0;
  for(var t=0;t<2&&!res;t+=1/120) step(b,1/120,function(e,s){if(res)return;if(e==="bounce")res=s===1?(b.z<=HL?1:-1):-1;else if(e==="net"||e==="floor")res=-1;});
  return res>0;
}
/* 아직 내 쪽에 튀지 않은 공이 그대로 가면 내 쪽 탁구대에 떨어지나(라켓을 탁구대 위로 내밀었을 때 받아치기 판단) */
function landsOn(b,seat){
  var c=copy(b),res=-1;
  for(var t=0;t<1.5&&res<0;t+=1/120) step(c,1/120,function(e,s){if(res>=0)return;if(e==="bounce")res=s;else if(e==="net"||e==="floor")res=9;});
  return res===seat;
}
/* 봇이 칠 공: 고른 휘두르기로 안 들어가면 조금씩 약하게 다시 생각함(어려울수록 잘 고름). 내 쪽 좌표 */
function botShot(lv,L,off,rnd){
  var r=rnd||Math.random,a=botAim(lv,r),tries=lv===1?1:lv===2?3:6,S=null;
  if(r()<(lv===1?.2:lv===2?.11:.07)){a.sw.z+=1.2+r()*1.5;tries=1;}   /* 가끔 하는 실수: 너무 세게 */
  for(var i=0;i<tries;i++){
    S=shot(L,a.sw,off+a.err);
    if(lands(S)) return S;
    a.sw.z*=0.72;a.sw.x*=0.8;
  }
  return S;
}
/* ── 판(점수) ── to: 11 또는 7, bo: 1판 또는 3판(2선승), du: 듀스 있음 */
function newMatch(players,o){
  o=o||{};var to=o.to===7?7:11,bo=o.bo===3?3:1;
  return {P:players.map(function(p,i){return {id:p.id,name:p.name,bot:p.bot||0};}),to:to,bo:bo,du:o.du!==false,mode:to+(bo===3?"x3":""),
    sc:[0,0],gs:[0,0],gn:1,pn:0,first:+(o.first||0)%2,srv:+(o.first||0)%2,over:false,win:-1,best:0,
    st:[{p:0,ace:0,sm:0,du:0,hit:0},{p:0,ace:0,sm:0,du:0,hit:0}],log:[]};
}
function server(g){
  var a=g.sc[0],b=g.sc[1],n=a+b,first=(g.first+(g.gn-1))%2;
  if(g.du&&a>=g.to-1&&b>=g.to-1){var k=(g.to-1)*2;return (first+Math.floor(k/2)+(n-k))%2;}
  return (first+Math.floor(n/(g.to===7?2:2)))%2;
}
/* 한 점. w 이긴 자리, r 이 랠리에서 친 수 */
function point(g,w,r,why){
  if(g.over) return null;
  var l=1-w,sv=g.srv,deuce=g.sc[0]>=g.to-1&&g.sc[1]>=g.to-1&&g.du;
  g.sc[w]++;g.st[w].p++;g.pn++;r=Math.max(0,Math.min(999,r|0));if(r>g.best)g.best=r;
  if(w===sv&&r<=1&&why!=="fault"&&why!=="out"&&why!=="own") g.st[w].ace++;
  g.log.push([w,r,why||""]);
  var res={w:w,game:false};
  var a=g.sc[w],b=g.sc[l];
  if(a>=g.to&&(!g.du||a-b>=2)){
    res.game=true;g.gs[w]++;if(deuce)g.st[w].du++;
    if(g.gs[w]>=Math.ceil(g.bo/2)){g.over=true;g.win=w;}
    else{g.gn++;g.sc=[0,0];}
  }
  if(!g.over) g.srv=server(g);
  return res;
}
function ranking(g){
  return g.P.map(function(p,i){var o=1-i;return {s:i,score:g.st[i].p,rank:g.over?(g.win===i?1:2):(g.gs[i]>g.gs[o]||(g.gs[i]===g.gs[o]&&g.sc[i]>=g.sc[o])?1:2)};}).sort(function(a,b){return a.rank-b.rank||b.score-a.score;});
}
function kmh(b){return Math.round(Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)*3.6);}
window.TT={HL:HL,HW:HW,NH:NH,R:R,GR:GR,FLOOR:FLOOR,REACH:REACH,sg:sg,ball:ball,copy:copy,toLocal:toLocal,toWorld:toWorld,step:step,referee:referee,canHit:canHit,
  shot:shot,serve:serve,predict:predict,landsOn:landsOn,botAim:botAim,botShot:botShot,lands:lands,BV:BV,newMatch:newMatch,server:server,point:point,ranking:ranking,kmh:kmh};
})();
