/* 볼링 물리: 공과 핀. 화면을 모릅니다(그리기는 view.js). cannon-es 0.20 을 씁니다.
   좌표(m): x 는 레인 가로(가운데 0, 오른쪽 +), y 는 위, z 는 레인 방향(파울 라인 0, 핀 쪽이 -).
   던지기 입력 in = {x:놓는 자리(-0.45~0.45), ang:방향(라디안, 오른쪽 +), spd:속도(m/s), spin:회전(-1~1, + 면 오른쪽으로 휨), w:공 무게 번호(1 가벼움 ~ 5 무거움)}
   공은 핀 앞까지는 식으로 굴리고(휘는 것 포함), 핀 가까이에서부터 물리로 넘깁니다 → 어느 기기에서나 같은 길로 굴러갑니다.
   핀이 쓰러지는 계산은 기기마다 아주 조금 다를 수 있으므로, 결과(서 있는 핀)는 던진 사람 기기의 값을 씁니다. */
(function(root){
"use strict";
var C=null;
var L={len:18.29,half:0.5334,gut:0.24,ballR:0.1085,pinH:0.381,pinM:1.5,rowD:0.264,gap:0.1524,
       hookFrom:-10.5,hand:-16.9,dt:1/120,maxT:7,
       pinRT:0.030,pinRB:0.036,belly:0.058,fPF:0.15,rPF:0.25,fBP:0.12,rBP:0.55,fPP:0.2,rPP:0.5,angD:0.03,linD:0.01};
/* 공 무게 다섯 가지. lb 이름, m 무게, sp 빠르기 배율, hk 휘는 힘, r 핀을 튕겨 내는 힘. 무거울수록 세게 밀지만 느리고 덜 휩니다.
   3번(12파운드)이 무게를 넣기 전의 공과 똑같습니다. m 은 게임에서 차이가 느껴지도록 실제 무게보다 벌려 둔 값입니다 */
var WT={1:{lb:8,m:3.5,sp:1.10,hk:1.70,r:.35},2:{lb:10,m:5,sp:1.05,hk:1.42,r:.45},3:{lb:12,m:6.8,sp:1,hk:1.15,r:.55},4:{lb:14,m:9.5,sp:.94,hk:.86,r:.70},5:{lb:16,m:13,sp:.88,hk:.60,r:.85}};
var SPOT=[]; (function(){var rows=[[0],[-1,1],[-2,0,2],[-3,-1,1,3]];for(var r=0;r<4;r++)for(var k=0;k<rows[r].length;k++)SPOT.push({x:rows[r][k]*L.gap,z:-L.len-r*L.rowD});})();
function load(){
  if(C) return Promise.resolve(C);
  return import("https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js").then(function(m){C=m;return m;});
}
function clampIn(i){
  function c(v,a,b){v=+v;return isFinite(v)?Math.max(a,Math.min(b,v)):0;}
  return {x:c(i.x,-0.45,0.45),ang:c(i.ang,-0.12,0.12),spd:c(i.spd,4,9.5)||7,spin:c(i.spin,-1,1),w:WT[i.w]?+i.w:3};
}
/* 식으로 굴리는 구간의 한 걸음. st={x,z,vx,vz,gutter} */
function roll(st,in_,dt){
  if(!st.gutter&&st.z<L.hookFrom) st.vx+=in_.spin*WT[in_.w].hk*dt;
  st.x+=st.vx*dt;st.z+=st.vz*dt;
  if(!st.gutter&&Math.abs(st.x)>L.half){st.gutter=true;st.vx=0;st.x=(st.x>0?1:-1)*(L.half+L.gut/2);}
}
/* 새 판(핀 세우기). up: 세울 핀 mask */
function make(up){
  var w=new C.World({gravity:new C.Vec3(0,-9.82,0)});
  w.solver.iterations=14;w.allowSleep=false;
  var mFloor=new C.Material("floor"),mPin=new C.Material("pin"),mBall=new C.Material("ball"),mWall=new C.Material("wall");
  function cm(a,b,f,r){var k=new C.ContactMaterial(a,b,{friction:f,restitution:r});w.addContactMaterial(k);return k;}
  cm(mPin,mFloor,L.fPF,L.rPF);cm(mBall,mFloor,0.05,0.1);var bp=cm(mBall,mPin,L.fBP,L.rBP);cm(mPin,mPin,L.fPP,L.rPP);cm(mPin,mWall,0.3,0.3);cm(mBall,mWall,0.2,0.1);
  var floor=new C.Body({mass:0,material:mFloor});floor.addShape(new C.Plane());floor.quaternion.setFromEuler(-Math.PI/2,0,0);w.addBody(floor);
  function wall(x,y,z,hx,hy,hz){var b=new C.Body({mass:0,material:mWall});b.addShape(new C.Box(new C.Vec3(hx,hy,hz)));b.position.set(x,y,z);w.addBody(b);}
  var zc=-L.len-0.6;
  wall(-(L.half+L.gut+0.05),0.4,zc,0.05,0.4,1.4);wall(L.half+L.gut+0.05,0.4,zc,0.05,0.4,1.4);wall(0,0.4,-L.len-1.55,1,0.4,0.05);
  var pins=[];
  for(var i=0;i<10;i++){
    if(!(up>>i&1)){pins.push(null);continue;}
    var b=new C.Body({mass:L.pinM,material:mPin,linearDamping:L.linD,angularDamping:L.angD});
    b.addShape(new C.Cylinder(L.pinRT,L.pinRB,L.pinH,12));
    b.addShape(new C.Sphere(L.belly),new C.Vec3(0,-0.075,0));     /* 배 부분 */
    b.position.set(SPOT[i].x,L.pinH/2+0.001,SPOT[i].z);w.addBody(b);pins.push(b);
  }
  return {w:w,pins:pins,ball:null,mBall:mBall,bp:bp,st:null,in_:null,t:0,phase:"idle",still:0,up0:up};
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
  s.w.step(L.dt);
  var moving=false,k;
  for(k=0;k<10;k++){var p=s.pins[k];if(p&&(p.velocity.lengthSquared()>0.0025||p.angularVelocity.lengthSquared()>0.04))moving=true;}
  if(s.ball&&s.ball.position.z>-L.len-1.3&&s.ball.velocity.lengthSquared()>0.01) moving=true;
  s.still=moving?0:s.still+L.dt;
  if(s.still>0.6||s.t>L.maxT) s.phase="done";
}
/* 서 있는 핀 mask */
function standing(s){
  var up=0,v=new C.Vec3();
  for(var k=0;k<10;k++){var p=s.pins[k];if(!p)continue;p.quaternion.vmult(new C.Vec3(0,1,0),v);
    if(v.y>0.86&&p.position.y<L.pinH/2+0.05&&p.position.y>L.pinH/2-0.05)up|=1<<k;}
  return up;
}
/* 화면 없이 끝까지 돌려 결과만 (봇·검사용) */
function run(input,up){
  var s=make(up);throwBall(s,input);var guard=0;
  while(s.phase!=="done"&&guard++<4000) step(s);
  return {up:standing(s),t:s.t,gutter:s.st.gutter};
}
/* 봇의 던지기. lv 1 쉬움 2 보통 3 어려움. up 을 보고 남은 핀 쪽을 겨눕니다 */
var BSIG={1:[0.17,0.020],2:[0.085,0.010],3:[0.028,0.003]};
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
  var s=make(up);throwBall(s,input);var guard=0,a=[],k,b,n=0;
  function snap(){b=s.ball.position;a.push(b.x,b.y,b.z);for(k=0;k<10;k++){b=s.pins[k];if(b)a.push(b.position.x,b.position.y,b.position.z,b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);else a.push(0,0,0,0,0,0,1);}}
  while(s.phase!=="done"&&guard++<4000){step(s);if(full&&s.ball&&n++%2===0)snap();}
  return {up:standing(s)&up,n:a.length/ST,data:full&&a.length?new Float32Array(a):null};
}
/* 결과 물어보기: 워커가 되면 워커에서, 안 되면 이 화면에서 조금씩 나눠 계산. → Promise({up, n, data}) */
var SRC=typeof document!=="undefined"&&document.currentScript?document.currentScript.src:"",wk=null,wait={},seq=0;
function worker(){
  if(wk!==null) return wk;
  wk=false;
  try{
    wk=new Worker(SRC);
    wk.onmessage=function(e){var f=wait[e.data.id];delete wait[e.data.id];if(f)f(e.data.r);};
    wk.onerror=function(){wk=false;for(var id in wait){var f=wait[id];delete wait[id];f(null);}};
  }catch(e){wk=false;}
  return wk;
}
function ask(input,up,full){
  return new Promise(function(ok){
    function slow(){
      if(full){ok(null);return;}                     /* 화면용은 view.js 가 스스로 굴려 보여 줌 */
      var s=make(up);throwBall(s,input);
      var iv=setInterval(function(){var t0=performance.now();while(s.phase!=="done"){step(s);if(performance.now()-t0>3)return;}clearInterval(iv);ok({up:standing(s)&up,n:0,data:null});},25);
    }
    var w=worker();if(!w){slow();return;}
    var id=++seq,done=false,tm=setTimeout(function(){if(!done){done=true;delete wait[id];slow();}},8000);
    wait[id]=function(r){if(done)return;done=true;clearTimeout(tm);if(r)ok(r);else slow();};
    w.postMessage({id:id,in:input,up:up,full:!!full});
  });
}
if(typeof importScripts==="function"&&typeof document==="undefined"){
  var ready=load();
  root.onmessage=function(e){var d=e.data;ready.then(function(){var r=record(d.in,d.up,d.full);root.postMessage({id:d.id,r:r},r.data?[r.data.buffer]:[]);},function(){root.postMessage({id:d.id,r:null});});};
}
root.BPHYS={L:L,WT:WT,ask:ask,warm:worker,ST:ST,SPOT:SPOT,load:load,make:make,throwBall:throwBall,step:step,standing:standing,run:run,botInput:botInput,clampIn:clampIn};
})(typeof window!=="undefined"?window:globalThis);
