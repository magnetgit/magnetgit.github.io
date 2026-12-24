/* 볼링 물리: 공과 핀. 화면을 모릅니다(그리기는 view.js). cannon-es 0.20 을 씁니다.
   좌표(m): x 는 레인 가로(가운데 0, 오른쪽 +), y 는 위, z 는 레인 방향(파울 라인 0, 핀 쪽이 -).
   던지기 입력 in = {x:놓는 자리(-0.45~0.45), ang:방향(라디안, 오른쪽 +), spd:속도(m/s), spin:회전(-1~1, + 면 오른쪽으로 휨), w:공 무게 번호(1 가벼움 ~ 5 무거움)}
   공은 핀 앞까지는 식으로 굴리고(휘는 것 포함), 핀 가까이에서부터 물리로 넘깁니다 → 어느 기기에서나 같은 길로 굴러갑니다.
   핀이 쓰러지는 계산은 기기마다 아주 조금 다를 수 있으므로, 결과(서 있는 핀)는 던진 사람 기기의 값을 씁니다. */
(function(root){
"use strict";
var C=null;
var L={len:18.29,half:0.5334,gut:0.24,ballR:0.1085,pinH:0.381,pinM:1.5,rowD:0.264,gap:0.1524,
       hookFrom:-10.5,hand:-16.9,dt:1/120,maxT:6.2,
       edge:-19.36,back:-20.2,pitY:-0.32,gutY:-0.07,          /* 레인 끝, 뒤 완충막, 핀 피트 깊이, 도랑 깊이 */
       cg:0.147,base:0.0285,iT:0.0145,iL:0.0016,fPF:0.25,rPF:0.28,fBP:0.10,rBP:0.55,fPP:0.10,rPP:0.62,angD:0.05,linD:0.01};
/* 공 무게 다섯 가지. lb 이름, m 무게, sp 빠르기 배율, hk 휘는 힘, r 핀을 튕겨 내는 힘. 무거울수록 세게 밀지만 느리고 덜 휩니다.
   3번(12파운드)이 무게를 넣기 전의 공과 똑같습니다. m 은 게임에서 차이가 느껴지도록 실제 무게보다 벌려 둔 값입니다 */
var WT={1:{lb:8,m:3.5,sp:1.10,hk:1.70,r:.35},2:{lb:10,m:5,sp:1.05,hk:1.42,r:.45},3:{lb:12,m:6.8,sp:1,hk:1.15,r:.55},4:{lb:14,m:9.5,sp:.94,hk:.86,r:.70},5:{lb:16,m:13,sp:.88,hk:.60,r:.85}};
var SPOT=[]; (function(){var rows=[[0],[-1,1],[-2,0,2],[-3,-1,1,3]];for(var r=0;r<4;r++)for(var k=0;k<rows[r].length;k++)SPOT.push({x:rows[r][k]*L.gap,z:-L.len-r*L.rowD});})();
function load(){
  if(C) return Promise.resolve(C);
  return import("https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js").then(function(m){C=m;return m;});
}
/* 레인 기름 길이: 1 짧음(일찍, 많이 휨) 2 보통 3 긺(늦게, 조금 휨). [휘기 시작하는 z, 다 걸리기까지의 거리] */
var OIL={1:[-5.8,4.6],2:[-8.2,4.6],3:[-10.4,4.2]};
function clampIn(i){
  function c(v,a,b){v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):0;}
  return {x:c(i.x,-0.45,0.45),ang:c(i.ang,-0.12,0.12),spd:c(i.spd,4,9.5)||7,spin:c(i.spin,-1,1),w:WT[i.w]?+i.w:3,oil:OIL[i.oil]?+i.oil:2};
}
/* 식으로 굴리는 구간의 한 걸음. st={x,z,vx,vz,gutter} */
function roll(st,in_,dt){
  /* 레인 앞쪽은 기름이 발라져 있어 공이 미끄러지고, 기름이 옅어지는 8~13m 사이에서 차츰 바닥을 물며 휩니다(끝에서 꺾이는 훅).
     핀 앞에 닿는 자리와 각도는 예전(10.5m 부터 한 번에 휨)과 같게 맞춘 값입니다 */
  var o=OIL[in_.oil]||OIL[2];
  if(!st.gutter&&st.z<o[0]){var u=Math.min(1,(o[0]-st.z)/o[1]);st.vx+=in_.spin*WT[in_.w].hk*.984*u*u*(3-2*u)*dt;}
  st.x+=st.vx*dt;st.z+=st.vz*dt;
  if(!st.gutter&&Math.abs(st.x)>L.half){st.gutter=true;st.vx=0;st.x=(st.x>0?1:-1)*(L.half+L.gut/2);}
}
/* 핀 한 자루: 실제 핀 윤곽을 따라 공 여섯 개를 쌓고 [바닥에서 높이, 반지름], 바닥에만 납작한 받침을 댑니다.
   무게 중심은 실제 핀처럼 가운데보다 낮은 14.7cm. 둥근 모양끼리 부딪혀서 튀고 구르는 모습이 자연스럽고 계산도 가볍습니다 */
var PIN=[[.048,.043],[.114,.0605],[.165,.052],[.215,.036],[.262,.0255],[.342,.034]];
/* 부딪힐 상대 나누기: 1 공과 핀, 2 레인 바닥, 4 도랑 바닥, 8 핀 피트(레인 끝 아래 빈 칸) 바닥, 16 벽 */
var G_ALL=31;
function make(up){
  var w=new C.World({gravity:new C.Vec3(0,-9.82,0)});
  w.solver.iterations=10;w.allowSleep=false;
  var mFloor=new C.Material("floor"),mPin=new C.Material("pin"),mBall=new C.Material("ball"),mWall=new C.Material("wall"),mPit=new C.Material("pit");
  function cm(a,b,f,r){var k=new C.ContactMaterial(a,b,{friction:f,restitution:r});w.addContactMaterial(k);return k;}
  cm(mPin,mFloor,L.fPF,L.rPF);cm(mBall,mFloor,0.05,0.1);var bp=cm(mBall,mPin,L.fBP,L.rBP);cm(mPin,mPin,L.fPP,L.rPP);cm(mPin,mWall,0.25,0.45);cm(mBall,mWall,0.2,0.1);
  cm(mPin,mPit,0.7,0.12);cm(mBall,mPit,0.6,0.03);                 /* 뒤쪽 완충막과 피트 바닥: 푹신해서 거의 안 튐 */
  function fix(shape,mat,g,x,y,z,flat){var b=new C.Body({mass:0,material:mat,collisionFilterGroup:g,collisionFilterMask:1});shape.collisionFilterGroup=g;b.addShape(shape);b.position.set(x,y,z);if(flat)b.quaternion.setFromEuler(-Math.PI/2,0,0);w.addBody(b);}
  function wall(mat,x,y,z,hx,hy,hz){fix(new C.Box(new C.Vec3(hx,hy,hz)),mat,16,x,y,z);}
  fix(new C.Plane(),mFloor,2,0,0,0,true);fix(new C.Plane(),mFloor,4,0,L.gutY,0,true);fix(new C.Plane(),mPit,8,0,L.pitY,0,true);
  wall(mWall,-(L.half+L.gut+0.05),0.4,-L.len-.6,0.05,0.9,1.4);wall(mWall,L.half+L.gut+0.05,0.4,-L.len-.6,0.05,0.9,1.4);
  wall(mPit,0,0.4,L.back-.05,1,0.9,0.05);
  /* 레인 턱: 떨어진 핀이 레인 밑으로 파고들지 않게 막는 옆면(윗면은 레인보다 조금 낮음) */
  wall(mWall,0,-.215,L.edge+.05,1,.2,.05);
  wall(mWall,-(L.half-.05),-.215,-L.len,.05,.2,1.1);wall(mWall,L.half-.05,-.215,-L.len,.05,.2,1.1);
  var pins=[],k;
  for(var i=0;i<10;i++){
    if(!(up>>i&1)){pins.push(null);continue;}
    var b=new C.Body({mass:L.pinM,material:mPin,linearDamping:L.linD,angularDamping:L.angD,collisionFilterGroup:1,collisionFilterMask:G_ALL});
    for(k=0;k<PIN.length;k++) b.addShape(new C.Sphere(PIN[k][1]),new C.Vec3(0,PIN[k][0]-L.cg,0));
    var base=new C.Cylinder(L.base,L.base,.02,10);base.collisionFilterMask=2;b.addShape(base,new C.Vec3(0,.01-L.cg,0));   /* 받침은 바닥에만 닿음 */
    b.position.set(SPOT[i].x,L.cg+0.0005,SPOT[i].z);
    /* 도는 성질(관성)도 실제 핀에 맞춤: 눕기는 어렵고 제자리에서 돌기는 쉬움 */
    b.inertia.set(L.iT,L.iL,L.iT);b.invInertia.set(1/L.iT,1/L.iL,1/L.iT);b.updateInertiaWorld(true);
    w.addBody(b);pins.push(b);
  }
  return {w:w,pins:pins,ball:null,mBall:mBall,bp:bp,st:null,in_:null,t:0,phase:"idle",still:0,up0:up};
}
/* 레인 밖에는 바닥이 없습니다: 옆은 도랑, 뒤는 핀 피트로 떨어짐. 핀을 이루는 공 하나하나를 따로 보므로,
   턱에 걸친 핀은 걸친 쪽만 레인이 받쳐 주고 나머지는 아래로 기웁니다(핀이 레인에 파묻히지 않게) */
function ledge(b){
  var q=b.quaternion,p=b.position,sh=b.shapes,in_=p.z>L.edge&&Math.abs(p.x)<L.half,k,s,o,x,y,z,tx,ty,tz,m;
  for(k=0;k<sh.length;k++){
    s=sh[k];
    if(!s.radius||s.vertices){s.collisionFilterMask=in_?2:0;continue;}        /* 납작 받침 */
    o=b.shapeOffsets[k];
    tx=2*(q.y*o.z-q.z*o.y);ty=2*(q.z*o.x-q.x*o.z);tz=2*(q.x*o.y-q.y*o.x);
    x=p.x+o.x+q.w*tx+q.y*tz-q.z*ty;y=p.y+o.y+q.w*ty+q.z*tx-q.x*tz;z=p.z+o.z+q.w*tz+q.x*ty-q.y*tx;
    m=z<L.edge?25:Math.abs(x)>L.half?29:31;
    if(m===31&&s.out&&y<s.radius*.75){                                         /* 아래에서 레인 속으로 파고들려 함 → 턱이 막아 밀어냄 */
      m=s.out;if(m===29)b.velocity.x+=(x>0?1:-1)*.12;else b.velocity.z-=.12;
    }else s.out=m===31?0:m;
    s.collisionFilterMask=m;
  }
}
/* 핀의 화면용 자리(핀 키의 한가운데) */
function pose(b,o){
  var q=b.quaternion,p=b.position,h=L.pinH/2-L.cg;
  o.x=p.x+h*2*(q.x*q.y-q.w*q.z);o.y=p.y+h*(1-2*(q.x*q.x+q.z*q.z));o.z=p.z+h*2*(q.y*q.z+q.w*q.x);
  return o;
}
function throwBall(s,input){
  var i=clampIn(input);s.in_=i;s.t=0;s.phase="roll";s.still=0;
  var v=i.spd*WT[i.w].sp;s.bp.restitution=WT[i.w].r;
  s.st={x:i.x,z:0,vx:v*Math.sin(i.ang),vz:-v*Math.cos(i.ang),gutter:false};
}
/* 한 걸음(L.dt). 끝나면 phase 가 "done" */
function step(s){
  if(s.phase==="idle"||s.phase==="done") return;
  s.t+=L.dt;
  if(s.phase==="roll"){
    roll(s.st,s.in_,L.dt);
    if(s.st.z<=L.hand){
      if(s.st.gutter){s.phase="gutter";return;}
      var b=new C.Body({mass:WT[s.in_.w].m,material:s.mBall,linearDamping:0.01,angularDamping:0.05});
      b.addShape(new C.Sphere(L.ballR));b.position.set(s.st.x,L.ballR,s.st.z);
      b.velocity.set(s.st.vx,0,s.st.vz);b.angularVelocity.set(s.st.vz/L.ballR,0,-s.st.vx/L.ballR);
      s.w.addBody(b);s.ball=b;s.phase="hit";
    }
    return;
  }
  if(s.phase==="gutter"){roll(s.st,s.in_,L.dt);if(s.st.z<-L.len-1.6)s.phase="done";return;}
  var moving=false,k,p;
  for(k=0;k<2;k++){                                                  /* 빠른 핀끼리 뚫고 지나가지 않게 반 걸음씩 두 번 */
    for(var m=0;m<10;m++) if(p=s.pins[m]){
      ledge(p);
      /* 누운 핀은 나무 바닥에 쓸려 금방 멈춤 */
      if(tilt(p)<.5&&p.position.y<.1){p.angularDamping=.75;p.linearDamping=.45;}else{p.angularDamping=L.angD;p.linearDamping=L.linD;}
    }
    var bv=s.ball.velocity;ledge(s.ball);
    if(s.ball.position.z>L.edge){
      if(bv.y>.12) bv.y=.12;                                         /* 무거운 공은 핀을 밟고 튀어 오르지 않음 */
      if(bv.z>-1.6) bv.z-=5*L.dt/2;                                  /* 핀에 막혀 느려져도 끝까지 굴러가 피트로 떨어짐 */
    }
    s.w.step(L.dt/2);
  }
  for(k=0;k<10;k++){
    p=s.pins[k];if(!p||p.position.z<L.edge) continue;                /* 피트에 떨어진 핀은 기다리지 않음 */
    var v=p.velocity.lengthSquared(),a=p.angularVelocity.lengthSquared();
    if(tilt(p)<.5?v>.12:(v>0.0025||a>0.12)) moving=true;            /* 누운 핀은 천천히 구르는 것쯤은 기다리지 않음 */
  }
  if(s.ball&&s.ball.position.z>L.edge&&s.ball.velocity.lengthSquared()>0.04) moving=true;
  s.still=moving?0:s.still+L.dt;
  if(s.still>0.45||s.t>L.maxT) s.phase="done";
}
/* 얼마나 곧게 서 있나: 1 똑바로, 0 누움 */
function tilt(p){var q=p.quaternion;return 1-2*(q.x*q.x+q.z*q.z);}
/* 서 있는 핀 mask */
function standing(s){
  var up=0;
  for(var k=0;k<10;k++){var p=s.pins[k];if(p&&tilt(p)>0.86&&p.position.z>L.edge&&Math.abs(p.position.y-L.cg)<.04)up|=1<<k;}
  return up;
}
/* 화면 없이 끝까지 돌려 결과만 (봇·검사용) */
function run(input,up){
  var s=make(up);throwBall(s,input);var guard=0;
  while(s.phase!=="done"&&guard++<4000) step(s);
  return {up:standing(s),t:s.t,gutter:s.st.gutter};
}
/* 봇의 던지기. lv 1 쉬움 2 보통 3 어려움. up 을 보고 남은 핀 쪽을 겨눕니다 */
var BSIG={1:[0.19,0.022],2:[0.095,0.011],3:[0.052,0.005]};
/* 봇이 쓰는 공 무게 [첫 공, 남은 핀] */
var BW={1:[3,2],2:[4,2],3:[5,3]};
function botInput(up,lv,rnd){
  function g(){var u=Math.max(1e-9,rnd()),v=rnd();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  var tx=0.05,n=0,sx=0;
  if(up!==1023){for(var k=0;k<10;k++)if(up>>k&1){sx+=SPOT[k].x;n++;}tx=n?sx/n:0;}
  var s=BSIG[lv]||BSIG[2];
  return clampIn({x:tx+g()*s[0],ang:g()*s[1],spd:7.2+g()*0.4,spin:0,w:(BW[lv]||BW[2])[up===1023?0:1]});
}
/* 핀이 쓰러지는 움직임을 통째로 계산해 담기. 워커(화면과 따로 도는 곳)에서 부릅니다.
   data: 1/60초마다 [공 x,y,z, 핀마다 x,y,z + 회전 4] (없는 핀은 0) */
var ST=73;
function record(input,up,full){
  var s=make(up);throwBall(s,input);var guard=0,a=[],k,b,n=0,po={x:0,y:0,z:0};
  function snap(){b=s.ball.position;a.push(b.x,b.y,b.z);for(k=0;k<10;k++){b=s.pins[k];if(b){pose(b,po);a.push(po.x,po.y,po.z,b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);}else a.push(0,0,0,0,0,0,1);}}
  while(s.phase!=="done"&&guard++<4000){step(s);if(full&&s.ball&&n++%2===0)snap();}
  return {up:standing(s)&up,n:a.length/ST,data:full&&a.length?new Float32Array(a):null};
}
/* 결과 물어보기: 워커가 되면 워커에서, 안 되면 이 화면에서 조금씩 나눠 계산. → Promise({up, n, data}) */
var SRC=typeof document!=="undefined"&&document.currentScript?document.currentScript.src:"",wks=[null,null],wait={},seq=0;
/* 워커 두 개: 0 = 내가 보는 레인(급함), 1 = 옆 레인 구경용(내 공 계산을 기다리게 하지 않음) */
function worker(k){
  k=k|0;if(wks[k]!==null) return wks[k];
  wks[k]=false;
  try{
    var w=new Worker(SRC);
    w.onmessage=function(e){var f=wait[e.data.id];delete wait[e.data.id];if(f)f(e.data.r);};
    w.onerror=function(){wks[k]=false;for(var id in wait){var f=wait[id];delete wait[id];f(null);}};
    wks[k]=w;
  }catch(e){wks[k]=false;}
  return wks[k];
}
function ask(input,up,full,side){
  return new Promise(function(ok){
    function slow(){
      if(full){ok(null);return;}                     /* 화면용은 view.js 가 스스로 굴려 보여 줌 */
      var s=make(up);throwBall(s,input);
      var iv=setInterval(function(){var t0=performance.now();while(s.phase!=="done"){step(s);if(performance.now()-t0>3)return;}clearInterval(iv);ok({up:standing(s)&up,n:0,data:null});},25);
    }
    var w=worker(side?1:0);if(!w){if(side){ok(null);return;}slow();return;}
    var id=++seq,done=false,tm=setTimeout(function(){if(!done){done=true;delete wait[id];if(side)ok(null);else slow();}},8000);
    wait[id]=function(r){if(done)return;done=true;clearTimeout(tm);if(r)ok(r);else slow();};
    w.postMessage({id:id,in:input,up:up,full:!!full});
  });
}
if(typeof importScripts==="function"&&typeof document==="undefined"){
  var ready=load();
  root.onmessage=function(e){var d=e.data;ready.then(function(){var r=record(d.in,d.up,d.full);root.postMessage({id:d.id,r:r},r.data?[r.data.buffer]:[]);},function(){root.postMessage({id:d.id,r:null});});};
}
/* 굴러가는 길만(핀 앞까지): 옆 레인 구경용 */
function path(input){var i=clampIn(input),v=i.spd*WT[i.w].sp;return {in_:i,st:{x:i.x,z:0,vx:v*Math.sin(i.ang),vz:-v*Math.cos(i.ang),gutter:false}};}
root.BPHYS={L:L,WT:WT,roll:roll,path:path,pose:pose,ask:ask,warm:worker,ST:ST,SPOT:SPOT,load:load,make:make,throwBall:throwBall,step:step,standing:standing,run:run,botInput:botInput,clampIn:clampIn,OIL:OIL};
})(typeof window!=="undefined"?window:globalThis);
