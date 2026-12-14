/* 골프공 움직임. 직접 만든 계산(날기·튀기·구르기·나무·물·홀컵). 같은 입력이면 같은 결과. node 에서도 돕니다.
   입력 in = {c:채 번호, a:방향(0 = -z, 오른쪽 +), p:세기 0~1, k:맞은 자리 -1~1(0이 정확)} */
(function(root){
"use strict";
var K=root.GCOURSE||(typeof require!=="undefined"?require("./course.js"):null);
/* v 처음 빠르기(m/s), l 뜨는 각도(도), s 뒤로 도는 힘, r 퍼터 거리(m) */
var CLUBS=[
 {n:"드라이버",v:66.5,l:13,s:.85},{n:"우드",v:59,l:15,s:.9},{n:"롱 아이언",v:52,l:18,s:1},{n:"아이언",v:45,l:23,s:1.05},
 {n:"숏 아이언",v:37.5,l:31,s:1.1},{n:"웨지",v:30.5,l:41,s:1.2},{n:"샌드 웨지",v:23.5,l:52,s:1.3},{n:"칩샷",v:12.6,l:34,s:.9},
 {n:"퍼터 30m",r:30},{n:"퍼터 15m",r:15},{n:"퍼터 7m",r:7},{n:"퍼터 3m",r:3}
];
var PUTT=8,DT=1/120,CUP=.12,G=9.8;
/* 표면별: 구를 때 느려짐, 튀는 정도, 옆으로 남는 빠르기 */
var DEC=[4.6,2.9,1.5,.95,13,9,2.9,4.6],RES=[.2,.34,.3,.26,0,0,.34,.2],KEEP=[.48,.6,.52,.45,.12,0,.6,.48];
/* 날씨(판마다 하나, 바람 [x,z,날씨] 의 세 번째 칸). 실제 골프처럼:
   비 = 젖은 공·무거운 공기로 덜 날고(drag), 떨어지면 덜 튀고(res) 덜 미끄러지며(keep), 젖은 땅·그린이 느림(dec)
   맑고 건조 = 단단한 땅이라 잘 튀고 잘 구르며 그린이 빠름. 강풍 = 공 움직임은 그대로, 바람만 셈(바람 세기는 판을 만들 때 정함) */
var WX=[
 {k:"clear",n:"맑음",drag:1,res:1,keep:1,dec:1},
 {k:"dry",n:"맑고 건조",drag:1,res:1.15,keep:1.12,dec:.8},
 {k:"rain",n:"비",drag:1.12,res:.6,keep:.62,dec:1.4},
 {k:"windy",n:"강풍",drag:1,res:1,keep:1,dec:1}
];
function wxOf(w){return WX[w&&w[2]|0]||WX[0];}
/* 겨울 코스: 언 땅이라 크게 튀고(res) 덜 붙잡히고(keep) 멀리 구름(dec). 날씨 효과에 곱해짐 */
var ICE={res:1.35,keep:1.15,dec:.7};
function groundOf(C,w){var x=wxOf(w);if(!(C&&C.th==="winter"))return x;return {k:x.k,n:x.n,drag:x.drag,res:x.res*ICE.res,keep:x.keep*ICE.keep,dec:x.dec*ICE.dec};}
function lieMul(sf,c){return c>=PUTT?1:sf===K.ROUGH?.86:sf===K.SAND?(c===6||c===7?.85:.6):sf===K.FRINGE?.97:1;}
function clampIn(i){
  function n(v,a,b,d){v=+v;return isFinite(v)?Math.round(Math.max(a,Math.min(b,v))*1e5)/1e5:d;}
  i=i||{};return {c:Math.round(n(i.c,0,CLUBS.length-1,0)),a:n(i.a,-7,7,0),p:n(i.p,.02,1,.5),k:n(i.k,-1,1,0)};
}
/* 공 하나 시작. wind=[x,z] m/s */
function start(C,from,in_,wind){
  var c=CLUBS[in_.c],sf=C.surf(from.x,from.z),y=C.h(from.x,from.z),s={C:C,from:{x:from.x,z:from.z},x:from.x,y:y,z:from.z,vx:0,vy:0,vz:0,t:0,air:false,done:false,res:null,wx:wind?wind[0]:0,wz:wind?wind[1]:0,wt:groundOf(C,wind),safe:{x:from.x,z:from.z},tree:-1,pole:false,ev:[],spin:0,side:0,a:0,land:null,putt:in_.c>=PUTT};
  if(s.putt){
    var a=in_.a+in_.k*.022,v=Math.sqrt(2*DEC[K.GREEN]*c.r*in_.p);s.a=a;s.vx=Math.sin(a)*v;s.vz=-Math.cos(a)*v;
  }else{
    var m=lieMul(sf,in_.c),v2=c.v*Math.pow(in_.p*m,.6)*(1-.04*Math.abs(in_.k)),l=c.l*Math.PI/180,a2=in_.a+in_.k*.055;
    s.a=a2;s.vx=Math.sin(a2)*Math.cos(l)*v2;s.vz=-Math.cos(a2)*Math.cos(l)*v2;s.vy=Math.sin(l)*v2;s.air=true;s.spin=c.s*(sf===K.ROUGH?.8:1);s.side=in_.k*.5;
    s.y+=.05;
  }
  return s;
}
function fin(s,st){
  s.done=true;var o={st:st,x:s.x,z:s.z};
  if(st==="hole"){o.x=s.C.pin.x;o.z=s.C.pin.z;}
  else if(st==="ob"){var q0=s.hit?s.safe:s.from;o.x=q0.x;o.z=q0.z;}
  else if(st==="water"){
    /* 마지막으로 지나온 땅에서 친 쪽으로 2m 물러선 곳 */
    var dx=s.from.x-s.safe.x,dz=s.from.z-s.safe.z,d=Math.hypot(dx,dz)||1,q=Math.min(2,d);o.x=s.safe.x+dx/d*q;o.z=s.safe.z+dz/d*q;
    if(s.C.surf(o.x,o.z)===K.WATER){o.x=s.from.x;o.z=s.from.z;}
  }
  o.x=Math.round(o.x*1000)/1000;o.z=Math.round(o.z*1000)/1000;s.res=o;
}
function step(s){
  if(s.done) return;
  var C=s.C;s.t+=DT;
  if(s.t>40){fin(s,"ok");return;}
  if(C.out(s.x,s.z)){fin(s,"ob");return;}
  var h,sf;
  if(s.inCup){cupStep(s);return;}
  if(s.air){
    var rx=s.vx-s.wx,ry=s.vy,rz=s.vz-s.wz,v=Math.sqrt(rx*rx+ry*ry+rz*rz)||1e-6,hv=Math.hypot(rx,rz)||1e-6;
    var dec=Math.exp(-s.t/6),lf=.0024*s.spin*dec*v,sd=.0024*s.side*dec*v,ux=rx/hv,uz=rz/hv,sy=ry/v,cy=hv/v;
    var cd=.0041*s.wt.drag;s.vx+=(-cd*v*rx-lf*v*sy*ux-sd*v*uz)*DT;s.vz+=(-cd*v*rz-lf*v*sy*uz+sd*v*ux)*DT;s.vy+=(-G-cd*v*ry+lf*v*cy)*DT;
    s.x+=s.vx*DT;s.y+=s.vy*DT;s.z+=s.vz*DT;
    h=C.h(s.x,s.z);
    if(!s.quick&&h>.4&&!C.out(s.x,s.z)&&C.surf(s.x,s.z)!==K.SAND){s.safe.x=s.x;s.safe.z=s.z;}
    /* 나무: 잎에 걸리면 크게 느려지고 조금 꺾입니다 */
    if(s.y-h<13){
      var tr=C.near(s.x,s.z);
      if(tr)for(var i=0;i<tr.length;i++){
        var t=tr[i],dx=s.x-t.x,dz=s.z-t.z,d2=dx*dx+dz*dz;
        if(d2<7.3*t.s*t.s&&s.tree!==t.id){
          var cyy=t.y+5*t.s,dy=s.y-cyy,R=2.5*t.s,hitC=d2+dy*dy*.55<R*R,hitT=d2<.16&&s.y<t.y+3*t.s;
          if(hitC||hitT){s.tree=t.id;var w=((t.id*37)%11-5)*.12,nx=s.vx*Math.cos(w)-s.vz*Math.sin(w),nz=s.vx*Math.sin(w)+s.vz*Math.cos(w),f=hitT?-.25:.38;s.vx=nx*f;s.vz=nz*f;s.vy*=.4;s.spin=s.side=0;s.ev.push("tree");break;}
        }
      }
    }
    /* 깃대 */
    if(!s.pole&&s.y-h<2.2&&Math.hypot(s.x-C.pin.x,s.z-C.pin.z)<.22){s.pole=true;s.vx*=.22;s.vz*=.22;s.vy*=.4;s.ev.push("pole");}
    if(s.y<=h&&s.vy<C0(C,s)){
      if(Math.hypot(s.x-C.pin.x,s.z-C.pin.z)<(s.cup||CUP)*.85){s.air=false;s.inCup=true;s.dep=0;s.cv=Math.max(0,-s.vy);s.vx*=.5;s.vz*=.5;s.vy=0;if(!s.land)s.land={x:s.x,z:s.z};return;}   /* 바로 구멍으로 */
      sf=C.surf(s.x,s.z);
      if(!s.land)s.land={x:s.x,z:s.z};
      if(sf===K.OB){fin(s,"ob");return;}
      if(sf===K.WATER||h<0){if(s.y<=0){s.ev.push("splash");s.y=0;fin(s,"water");}return;}
      s.y=h;
      var gr=C.grad(s.x,s.z),nl=Math.sqrt(gr[0]*gr[0]+1+gr[1]*gr[1]),n0=-gr[0]/nl,n1=1/nl,n2=-gr[1]/nl,vn=s.vx*n0+s.vy*n1+s.vz*n2;
      var tx=s.vx-vn*n0,ty=s.vy-vn*n1,tz=s.vz-vn*n2,kp=KEEP[sf]-(sf===K.GREEN||sf===K.FRINGE||sf===K.FAIR?.35*Math.max(0,s.spin-.85):0);
      kp=Math.min(.95,kp*s.wt.keep);var up=-vn*RES[sf]*s.wt.res;s.spin*=.4;s.side=0;
      s.ev.push(sf===K.SAND?"sand":"bounce");
      s.vx=tx*kp+n0*up;s.vy=ty*kp+n1*up;s.vz=tz*kp+n2*up;
      if(up<.9){s.air=false;s.vy=0;}
    }
    return;
  }
  /* 구르기 */
  sf=C.surf(s.x,s.z);
  if(sf===K.OB){fin(s,"ob");return;}
  if(sf===K.WATER){s.ev.push("splash");fin(s,"water");return;}
  if(sf!==K.SAND){s.safe.x=s.x;s.safe.z=s.z;}
  var g=C.grad(s.x,s.z),sx=-7*g[0],sz=-7*g[1],sl=Math.hypot(sx,sz),sp=Math.hypot(s.vx,s.vz),mu=DEC[sf]*s.wt.dec;
  if(sl>mu*.9){sx*=mu*.9/sl;sz*=mu*.9/sl;}
  if(sp<=mu*DT*1.2){s.vx=s.vz=0;fin(s,"ok");return;}
  s.vx+=(sx-mu*s.vx/sp)*DT;s.vz+=(sz-mu*s.vz/sp)*DT;
  var ox=s.x,oz=s.z;s.x+=s.vx*DT;s.z+=s.vz*DT;s.y=C.h(s.x,s.z);
  if(Math.hypot(s.x-C.pin.x,s.z-C.pin.z)<(s.cup||CUP)){s.inCup=true;s.dep=0;s.cv=0;}
}
/* 구멍 위: 받쳐 주는 땅이 없어 떨어집니다. 건너편에 닿기 전에 공 반쯤 빠지면 벽에 갇혀 바닥까지, 덜 빠졌으면 테두리를 넘어 나갑니다 */
function cupStep(s){
  var C=s.C,R=s.cup||CUP,rb=R*.3,fl=R*1.1,dx,dz,d,vr;
  s.cv+=G*DT;s.dep+=s.cv*DT;s.x+=s.vx*DT;s.z+=s.vz*DT;
  dx=s.x-C.pin.x;dz=s.z-C.pin.z;d=Math.hypot(dx,dz);
  if(s.dep>=fl){s.dep=fl;s.cv=s.cv>.6?-s.cv*.3:0;s.vx*=.97;s.vz*=.97;}
  if(!s.sunk&&s.dep>rb){s.sunk=s.t;s.ev.push("hole");}
  if(s.sunk){
    if(d>R-rb){dx/=d;dz/=d;vr=s.vx*dx+s.vz*dz;if(vr>0){s.vx-=dx*vr*1.4;s.vz-=dz*vr*1.4;}s.x=C.pin.x+dx*(R-rb);s.z=C.pin.z+dz*(R-rb);}
    s.y=C.h(C.pin.x,C.pin.z)-s.dep;
    if(s.t-s.sunk>.7)fin(s,"hole");
    return;
  }
  s.y=C.h(s.x,s.z)-s.dep;
  if(d>=R){var f=Math.max(0,Math.min(1,s.dep/rb));s.vx*=1-.4*f;s.vz*=1-.4*f;s.inCup=false;s.y=C.h(s.x,s.z);if(f>.15&&!s.lip){s.lip=true;s.ev.push("lip");}}
}
function C0(C,s){var g=C.grad(s.x,s.z);return s.vx*g[0]+s.vz*g[1]+.01;}   /* 땅 쪽으로 움직일 때만 부딪힘 */
function run(C,from,in_,wind){var s=start(C,from,in_,wind);while(!s.done)step(s);return s;}
/* ── 공 날리기 모드: 멈춰 있는 남의 공(rest=[{pi,x,z}])에 부딪치면 그 공이 날아갑니다. 공과 홀컵이 큽니다 ── */
var BALLR=.28,BCUP=.2;
function startBump(C,from,in_,wind,rest){
  var s=start(C,from,in_,wind);s.cup=BCUP;
  /* rest 한 칸: {pi,x,z} 멈춘 공 / {…,in,fx,fz,t} 지금 날아가는 공(친 입력과 지난 시간) / {…,at} 조금 뒤에 x,z 에 멈출 공 */
  var g=s.grp={bodies:[s],rest:[],mov:[],late:[],done:false,t:0},my=s.putt?1:1.5;
  rest.forEach(function(r){
    if(r.in){
      var m=start(C,{x:r.fx,z:r.fz},r.in,wind),n=Math.min(4800,Math.round((r.t||0)/DT));m.cup=BCUP;while(n-->0&&!m.done)step(m);
      if(m.done)g.rest.push({pi:r.pi,x:r.x,z:r.z});else g.mov.push({pi:r.pi,m:m,x:r.x,z:r.z,acc:0,k:(m.putt?1:1.5)/my});
    }else if(r.at>0)g.late.push({pi:r.pi,x:r.x,z:r.z,at:r.at*my});
    else g.rest.push({pi:r.pi,x:r.x,z:r.z});
  });
  return s;
}
function knock(b,r,g){
  var C=b.C,dx=r.x-b.x,dz=r.z-b.z,d=Math.hypot(dx,dz);
  if(d<1e-4){dx=b.vx;dz=b.vz;d=Math.hypot(dx,dz)||1;}
  var m=r.m,mx=m?m.vx:0,mz=m?m.vz:0,nx=dx/d,nz=dz/d,vn=(b.vx-mx)*nx+(b.vz-mz)*nz;
  if(vn<.05) return false;
  var sp=Math.max(1.8,Math.min(24,vn*1.5)),t=start(C,r,{c:PUTT,a:0,p:.1,k:0},[b.wx,b.wz]);
  t.hit=true;t.cup=BCUP;t.pi=r.pi;t.putt=false;t.vx=mx+nx*sp;t.vz=mz+nz*sp;t.a=Math.atan2(t.vx,-t.vz);
  if(m&&m.air){t.air=true;t.y=m.y;t.vy=m.vy+Math.min(4,sp*.2);}
  else if(sp>3){t.air=true;t.y+=.05;t.vy=Math.min(8,sp*.32);}
  b.vx-=nx*vn*.9;b.vz-=nz*vn*.9;if(b.air)b.vy=Math.abs(b.vy)*.2;
  b.ev.push("clack");g.bodies.push(t);return true;
}
function stepBump(s){
  var g=s.grp,i,j,live=false;if(g.done) return;
  g.t+=DT;
  for(j=g.late.length-1;j>=0;j--)if(g.t>=g.late[j].at)g.rest.push(g.late.splice(j,1)[0]);
  for(j=g.mov.length-1;j>=0;j--){
    var q=g.mov[j];q.acc+=q.k;while(q.acc>=1&&!q.m.done){q.acc--;step(q.m);}
    if(q.m.done){g.mov.splice(j,1);if(q.m.res.st==="ok")g.rest.push({pi:q.pi,x:q.x,z:q.z});}
  }
  for(i=0;i<g.bodies.length;i++){
    var b=g.bodies[i];if(b.done)continue;
    step(b);if(b.done)continue;live=true;
    for(j=g.rest.length-1;j>=0;j--){var r=g.rest[j];if(Math.hypot(b.x-r.x,b.z-r.z)<BALLR&&Math.abs(b.y-b.C.h(r.x,r.z))<.45&&knock(b,r,g))g.rest.splice(j,1);}
    /* 움직이는 남의 공. 티에서 막 친 공끼리는 안 부딪침 */
    for(j=g.mov.length-1;j>=0;j--){var w=g.mov[j].m;if(Math.hypot(b.x-w.x,b.z-w.z)<BALLR&&Math.abs(b.y-w.y)<.45&&Math.hypot(w.x,w.z)>4&&knock(b,{pi:g.mov[j].pi,x:w.x,z:w.z,m:w},g))g.mov.splice(j,1);}
  }
  if(!live){
    g.done=true;
    s.hits=g.bodies.slice(1).map(function(t){return {pi:t.pi,st:t.res.st,x:t.res.x,z:t.res.z};});
  }
}
function runBump(C,from,in_,wind,rest){var s=startBump(C,from,in_,wind,rest);while(!s.grp.done)stepBump(s);return s;}
/* 세기 100% 로 쳤을 때 평지 거리(멈춘 곳까지, 대략). 채 고르기에 씁니다 */
var DIST=[208,186,166,146,118,87,53,18];
function maxDist(c,sf){return c>=PUTT?CLUBS[c].r:DIST[c]*lieMul(sf,c);}
function suggest(C,p){
  var d=Math.hypot(p.x-C.pin.x,p.z-C.pin.z),sf=C.surf(p.x,p.z),i;
  if(sf===K.GREEN||(sf===K.FRINGE&&d<12)){for(i=CLUBS.length-1;i>PUTT;i--)if(CLUBS[i].r>=d*1.25+.4)return i;return PUTT;}
  if(sf===K.SAND&&d<maxDist(6,sf))return 6;
  for(i=7;i>0;i--)if(maxDist(i,sf)>=d*.98)return i;
  return 0;
}
function allowed(C,p,near){var sf=C.surf(p.x,p.z),a=[],i;for(i=0;i<CLUBS.length;i++){if(sf===K.GREEN?i>=PUTT:(i<PUTT||sf===K.FRINGE||near))if(i||sf!==K.SAND)a.push(i);}return a;}
/* 어디를 노릴지: 홀이 멀면 길을 따라 칠 수 있는 만큼 앞 */
function target(C,p){
  var d=Math.hypot(p.x-C.pin.x,p.z-C.pin.z),mx=maxDist(0,C.surf(p.x,p.z));
  if(d<=mx*1.02||!C.d.path.length) return C.pin;
  var best=null,P=C.d.path,i,j;
  for(i=1;i<P.length;i++)for(j=0;j<=12;j++){var x=P[i-1][0]+(P[i][0]-P[i-1][0])*j/12,z=P[i-1][1]+(P[i][1]-P[i-1][1])*j/12,q=Math.hypot(x-p.x,z-p.z);if(z<p.z&&q<=mx*.97&&(!best||z<best.z))best={x:x,z:z};}
  return best||C.pin;
}
/* 거리 d 를 굴려 닿을 만한 퍼터(땅이 거칠면 더 센 것) */
function putterFor(C,p,d){var k=DEC[K.GREEN]/DEC[C.surf(p.x,p.z)],i;for(i=CLUBS.length-1;i>PUTT;i--)if(CLUBS[i].r*k>=d*1.5)return i;return PUTT;}
function angTo(p,t){return Math.atan2(t.x-p.x,-(t.z-p.z));}
/* ── 봇: 조금씩 나눠 생각합니다. think 를 여러 번 부르면 b.in 이 정해집니다 ── */
function gauss(r){return Math.sqrt(-2*Math.log(r()+1e-9))*Math.cos(6.2832*r());}
function botStart(C,p,wind,lv){return {C:C,p:{x:p.x,z:p.z},w:wind,lv:lv,n:0,best:null,in:null,t:target(C,p),c:suggest(C,p),d:0};}
function think(b,r){
  if(b.in) return true;
  var C=b.C,putt=b.c>=PUTT,N=putt?34:30,i=b.n++;
  if(i<N){
    var q=b.best,c=b.c,in_,d=Math.hypot(b.t.x-b.p.x,b.t.z-b.p.z),a0=angTo(b.p,b.t);
    if(!q||i<N*.55){
      if(putt)in_={c:c,a:a0+(i%3-1)*.02+(r()-.5)*.12,p:Math.min(1,(d*(1.02+r()*.35)+.25)/CLUBS[c].r),k:0};
      else{if(c<7&&i%4===3)c++;else if(c>0&&i%4===2&&C.surf(b.p.x,b.p.z)!==K.SAND)c--;in_={c:c,a:a0+(r()-.5)*.3,p:Math.max(.2,Math.min(1,Math.pow(d/maxDist(c,C.surf(b.p.x,b.p.z)),1)*(.78+r()*.4))),k:0};}
    }else in_={c:q.in.c,a:q.in.a+gauss(r)*(putt?.012:.03),p:Math.max(.03,Math.min(1,q.in.p*(1+gauss(r)*.06))),k:0};
    in_=clampIn(in_);
    var s=run(C,b.p,in_,b.w),o=s.res,m=Math.hypot(o.x-C.pin.x,o.z-C.pin.z),sf=C.surf(o.x,o.z),cost=o.st==="hole"?-5:m+(o.st==="water"?70:o.st==="ob"?110:0)+(sf===K.SAND?18:sf===K.ROUGH?8:0)-(sf===K.GREEN?6:0);
    if(o.st!=="hole"&&putt&&m<.05)cost+=.1;
    if(!b.best||cost<b.best.cost)b.best={cost:cost,in:in_};
    return false;
  }
  var L=b.lv,ea=(putt?[0,.045,.018,.007]:[0,.075,.032,.013])[L],ep=(putt?[0,.17,.08,.03]:[0,.11,.05,.02])[L];
  var f=b.best.in;b.in=clampIn({c:f.c,a:f.a+gauss(r)*ea,p:f.p*(1+gauss(r)*ep),k:0});
  return true;
}
var API={WX:WX,wxOf:wxOf,ICE:ICE,CLUBS:CLUBS,PUTT:PUTT,DT:DT,DIST:DIST,clampIn:clampIn,start:start,step:step,run:run,maxDist:maxDist,suggest:suggest,allowed:allowed,putterFor:putterFor,target:target,angTo:angTo,startBump:startBump,stepBump:stepBump,runBump:runBump,BALLR:BALLR,BCUP:BCUP,botStart:botStart,think:think,lieMul:lieMul};
if(typeof module!=="undefined"&&module.exports)module.exports=API;
root.GPHYS=API;
})(typeof window!=="undefined"?window:globalThis);
