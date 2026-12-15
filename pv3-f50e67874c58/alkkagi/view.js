/* 알까기 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음). 알의 움직임은 engine.js 의 물리를 그대로 한 걸음씩 돌려 보여 줍니다.
   물리 (x,y) → 3D (x, 높이, -y). 판 무늬·알 무늬는 모두 코드로 그립니다(그림 파일 없음).
   조작: 내 알을 누르고 뒤로 당겼다 놓으면 당긴 반대쪽으로 튕겨 나갑니다(새총처럼). 많이 당길수록 셉니다. */
(function(){
"use strict";
var T=null,A=window.AK,R=A.R,HB=A.HB,LN=A.LN,SP=A.SP,HT=R*.42,ren,scene,cam,cv,W=1,H=1,dirty=true,lastT=0;
var pad={top:90,bot:110},side=0,camPos=null,camAt=null,wantPos=null,wantAt=null,off={x:0,y:0},wantOff={x:0,y:0},mode="play";
var stones=[],rings=[],boardTop,boardSide,legsM,arrow,pull,pick,sim=null,fall=[],N=8,cur=null;
var aim={on:false,b:null,side:0},pt={on:false},look={board:"classic"},skins=["classic","classic"];

/* ── 꾸미기 값 ── */
var BOARDS={
  classic:{wood:"#d8a85c",dark:"#b98a40",line:"#2b1a0c",side:"#a8752f",grain:.16},
  walnut:{wood:"#7d5637",dark:"#5f3f27",line:"#ecdcbc",side:"#553521",grain:.2},
  maple:{wood:"#ecc394",dark:"#d4a674",line:"#3a2414",side:"#c48f5c",grain:.12},
  bamboo:{wood:"#d9c47c",dark:"#b8a058",line:"#2d2a10",side:"#9b8a40",grain:.1,strip:true},
  slate:{wood:"#40464c",dark:"#33393e",line:"#dfe4e8",side:"#2b3034",grain:.06},
  night:{wood:"#1e2547",dark:"#161c38",line:"#a9b8ff",side:"#121733",grain:.05,star:true},
  gold:{wood:"#d6a94b",dark:"#b98d32",line:"#4b2f06",side:"#9c7520",grain:.14,metal:.45}
};
/* 알: b 흑돌 색, w 백돌 색. 흑은 늘 어둡게, 백은 늘 밝게(누가 누구인지 헷갈리지 않게) */
var STONES={
  classic:{b:"#141416",w:"#f3f0e7"},
  jade:{b:"#0e2b22",w:"#ddf1e4",rough:.22},
  candy:{b:"#3b1838",w:"#ffe4ef",rough:.3},
  ember:{b:"#2b0e07",w:"#fff0dc",fx:["lava","#ff5a14","#ff9a3a",.5]},
  ocean:{b:"#0b1c36",w:"#e4f0ff",rough:.18},
  moon:{b:"#1a1b30",w:"#eeeeff",fx:["nebula","#7a5cff","#3a8aff",.45]},
  crystal:{b:"#1d2733",w:"#f2fbff",rough:.06,metal:.12},
  gold:{b:"#2a2008",w:"#fff4d2",metal:.45,fx:["sheen","#ffd98a","#fff0c8",.4]}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function std(o){return new T.MeshStandardMaterial(o);}
function bas(o){return new T.MeshBasicMaterial(o);}
/* 바둑판 윗면: 나뭇결 + 19줄 + 화점 */
function boardTex(k){
  var d=BOARDS[k]||BOARDS.classic,S=1024,c=canvas(S,S),x=c.getContext("2d"),r=rng(k.length*31+7),i;
  x.fillStyle=d.wood;x.fillRect(0,0,S,S);
  if(d.strip){for(i=0;i<S;i+=64){x.fillStyle=i/64%2?"rgba(0,0,0,.05)":"rgba(255,255,255,.05)";x.fillRect(i,0,64,S);x.fillStyle="rgba(0,0,0,.12)";x.fillRect(i,0,2,S);}}
  x.globalAlpha=d.grain;x.strokeStyle=d.dark;
  for(i=0;i<70;i++){x.lineWidth=1+r()*3;x.beginPath();var y0=r()*S;x.moveTo(0,y0);for(var u=0;u<=S;u+=64)x.lineTo(u,y0+Math.sin(u/140+i)*8*r());x.stroke();}
  x.globalAlpha=1;
  if(d.star){for(i=0;i<160;i++){x.fillStyle="rgba(220,230,255,"+(.15+r()*.4)+")";x.beginPath();x.arc(r()*S,r()*S,.6+r()*1.4,0,7);x.fill();}}
  var px=function(v){return (v+HB)/(2*HB)*S;};
  x.strokeStyle=d.line;x.lineWidth=2.2;x.globalAlpha=.9;
  for(i=0;i<19;i++){var v=px(-LN+i*SP);x.beginPath();x.moveTo(px(-LN),v);x.lineTo(px(LN),v);x.stroke();x.beginPath();x.moveTo(v,px(-LN));x.lineTo(v,px(LN));x.stroke();}
  x.lineWidth=4;x.strokeRect(px(-LN),px(-LN),px(LN)-px(-LN),px(LN)-px(-LN));
  x.fillStyle=d.line;[3,9,15].forEach(function(a){[3,9,15].forEach(function(b){x.beginPath();x.arc(px(-LN+a*SP),px(-LN+b*SP),6,0,7);x.fill();});});
  x.globalAlpha=1;
  var g=x.createRadialGradient(S/2,S/2,S*.2,S/2,S/2,S*.75);g.addColorStop(0,"rgba(255,255,255,.07)");g.addColorStop(1,"rgba(0,0,0,.16)");x.fillStyle=g;x.fillRect(0,0,S,S);
  return tex(c);
}
function sideTex(k){
  var d=BOARDS[k]||BOARDS.classic,c=canvas(256,64),x=c.getContext("2d"),r=rng(5);x.fillStyle=d.side;x.fillRect(0,0,256,64);
  x.globalAlpha=.25;x.strokeStyle=d.dark;for(var i=0;i<14;i++){x.lineWidth=1+r()*2;x.beginPath();var y=r()*64;x.moveTo(0,y);x.lineTo(256,y+r()*6-3);x.stroke();}
  return tex(c);
}
function floorTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(21);x.fillStyle="#2d3a2a";x.fillRect(0,0,512,512);
  /* 다다미 같은 짚 무늬 */
  for(var i=0;i<1600;i++){x.fillStyle=i%2?"rgba(255,240,200,.05)":"rgba(0,0,0,.08)";x.fillRect(r()*512,r()*512,1,6+r()*10);}
  x.strokeStyle="rgba(0,0,0,.35)";x.lineWidth=6;x.strokeRect(3,3,506,506);
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t;
}
function blobTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,"rgba(0,0,0,.55)");g.addColorStop(.6,"rgba(0,0,0,.25)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#16120e");scene.fog=new T.Fog("#16120e",6,13);
  cam=new T.PerspectiveCamera(40,1,.05,30);camPos=new T.Vector3(0,3,2);camAt=new T.Vector3();wantPos=camPos.clone();wantAt=camAt.clone();
  scene.add(new T.HemisphereLight(0xfff1dc,0x3a2a1c,1.15));
  var l=new T.DirectionalLight(0xfff2da,1.6);l.position.set(-.8,3,1.2);scene.add(l);
  var l2=new T.PointLight(0xffe0b0,1.6,7,1.5);l2.position.set(.4,2,-.3);scene.add(l2);
  var fl=new T.Mesh(new T.PlaneGeometry(14,14),std({map:floorTex(),roughness:.95}));fl.rotation.x=-Math.PI/2;fl.position.y=-.42;scene.add(fl);
  /* 판: 윗면·옆면 재질이 다른 상자 */
  boardTop=std({roughness:.55});boardSide=std({roughness:.6});
  var bx=new T.Mesh(new T.BoxGeometry(HB*2,.2,HB*2),[boardSide,boardSide,boardTop,boardSide,boardSide,boardSide]);bx.position.y=-.1;scene.add(bx);
  legsM=std({roughness:.6});
  [-1,1].forEach(function(a){[-1,1].forEach(function(b){var g=new T.Mesh(new T.CylinderGeometry(.11,.08,.22,16),legsM);g.position.set(a*(HB-.22),-.31,b*(HB-.22));scene.add(g);});});
  /* 알 20개 */
  var geo=new T.SphereGeometry(R,36,18),bt=blobTex();
  for(var i=0;i<20;i++){
    var m=new T.Mesh(geo,std({roughness:.3,metalness:.02}));m.scale.y=.42;m.visible=false;scene.add(m);stones.push(m);if(window.G3BALLFX)G3BALLFX.hook(T,m.material);
    var s=new T.Mesh(new T.PlaneGeometry(R*3.2,R*3.2),bas({map:bt,transparent:true,depthWrite:false}));s.rotation.x=-Math.PI/2;s.visible=false;scene.add(s);m.userData.sh=s;
    var rg=new T.Mesh(new T.RingGeometry(R*1.18,R*1.36,32),bas({color:"#ffe27a",transparent:true,opacity:.6,depthWrite:false,depthTest:false}));rg.rotation.x=-Math.PI/2;rg.visible=false;rg.renderOrder=4;scene.add(rg);rings.push(rg);
  }
  /* 겨누기: 나갈 쪽 화살(노랑), 당기는 줄(흰색), 고른 알 고리 */
  function bar(c,o,w){var m=new T.Mesh(new T.PlaneGeometry(1,w),bas({color:c,transparent:true,opacity:o,depthTest:false}));m.rotation.x=-Math.PI/2;m.renderOrder=6;var g=new T.Group();g.add(m);g.visible=false;scene.add(g);g.userData.m=m;return g;}
  arrow=bar("#ffd24d",.92,.014);pull=bar("#ffffff",.5,.008);
  var tip=new T.Mesh(new T.CircleGeometry(.03,3),bas({color:"#ffd24d",transparent:true,opacity:.95,depthTest:false}));tip.rotation.x=-Math.PI/2;tip.rotation.z=-Math.PI/2;tip.renderOrder=6;arrow.add(tip);arrow.userData.tip=tip;
  pick=new T.Mesh(new T.RingGeometry(R*1.25,R*1.55,32),bas({color:"#ffffff",transparent:true,opacity:.9,depthTest:false}));pick.rotation.x=-Math.PI/2;pick.visible=false;pick.renderOrder=5;scene.add(pick);
  paintBoard();paintStones();
}
function paintBoard(){
  var d=BOARDS[look.board]||BOARDS.classic;
  if(boardTop.map)boardTop.map.dispose();boardTop.map=boardTex(look.board);boardTop.metalness=d.metal||0;boardTop.roughness=d.metal?.35:.55;boardTop.needsUpdate=true;
  if(boardSide.map)boardSide.map.dispose();boardSide.map=sideTex(look.board);boardSide.metalness=d.metal?d.metal*.6:0;boardSide.needsUpdate=true;
  legsM.color.set(d.side);dirty=true;
}
/* 알 k 의 꾸미기: 그 편(흑 0, 백 1) 사람의 알 */
function paintStones(){
  for(var k=0;k<20;k++){
    var sd=k<N?0:1,d=STONES[skins[sd]]||STONES.classic,m=stones[k].material;
    m.color.set(sd?d.w:d.b);m.roughness=d.rough!=null?d.rough:sd?.38:.3;m.metalness=d.metal||.02;m.needsUpdate=true;
    if(window.G3BALLFX){var f=d.fx;if(f)G3BALLFX.set(m,f[0],f[1],f[2],f[3]);else G3BALLFX.set(m);}
  }
  dirty=true;
}
function put(k,x,y,h){var m=stones[k],s=m.userData.sh;m.visible=true;m.position.set(x,HT+(h||0),-y);s.visible=!h;s.position.set(x+.006,.0015+k*.00001,-y+.006);dirty=true;}
function hide(k){stones[k].visible=stones[k].userData.sh.visible=false;rings[k].visible=false;dirty=true;}
function setStones(b){for(var k=0;k<20;k++){if(k<b.length&&b[k])put(k,b[k][0],b[k][1]);else hide(k);}fall=[];paintRings();}
function paintRings(){
  for(var k=0;k<20;k++){var on=aim.on&&!sim&&aim.b&&aim.b[k]&&(k<N?0:1)===aim.side;rings[k].visible=!!on;if(on)rings[k].position.set(aim.b[k][0],.003,-aim.b[k][1]);}
  dirty=true;
}
/* ── 카메라: 내 쪽(흑은 아래, 백은 위)에서 비스듬히 내려다봄 ── */
function portrait(){return W<H-pad.top-pad.bot;}
function fitBoard(){
  var por=portrait(),tilt=mode==="show"?.62:por?.26:.4,sg=side?-1:1,dir=new T.Vector3(0,Math.cos(tilt),sg*Math.sin(tilt));
  var aw=(W-12)/W*2,ah=(H-pad.top-pad.bot-10)/H*2,lo=.6,hi=16,k,box=null,v=new T.Vector3(),e=HB+.02;
  var c=new T.PerspectiveCamera(cam.fov,W/H,.05,30);c.updateProjectionMatrix();
  for(k=0;k<26;k++){
    var d=(lo+hi)/2;c.position.copy(dir).multiplyScalar(d);c.lookAt(0,0,0);c.updateMatrixWorld();
    var x0=9,x1=-9,y0=9,y1=-9;
    [-1,1].forEach(function(a){[-1,1].forEach(function(b){v.set(a*e,0,b*e).project(c);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);});});
    if(x1-x0<=aw&&y1-y0<=ah){hi=d;box=[x0,x1,y0,y1];}else lo=d;
  }
  if(mode==="show")hi*=.86;
  return {pos:dir.multiplyScalar(hi),box:box||[-1,1,-1,1]};
}
function aimCam(snap){
  if(!ren) return;
  var f=fitBoard(),b=f.box;wantPos.copy(f.pos);wantAt.set(0,0,0);
  wantOff={x:(b[0]+b[1])/2*W/2,y:(pad.bot-pad.top)/2-(b[2]+b[3])/2*H/2};
  if(mode==="show")wantOff.y=(pad.bot-pad.top)/2;
  if(snap){camPos.copy(wantPos);camAt.copy(wantAt);off.x=wantOff.x;off.y=wantOff.y;}
  dirty=true;
}
function moveCam(dt){
  var k=1-Math.exp(-dt*5);
  if(camPos.distanceTo(wantPos)+camAt.distanceTo(wantAt)+(Math.abs(off.x-wantOff.x)+Math.abs(off.y-wantOff.y))/400>.002){camPos.lerp(wantPos,k);camAt.lerp(wantAt,k);off.x+=(wantOff.x-off.x)*k;off.y+=(wantOff.y-off.y)*k;dirty=true;}
}
function applyCam(){cam.position.copy(camPos);cam.lookAt(camAt);cam.setViewOffset(W,H,off.x,off.y,W,H);cam.updateMatrixWorld();}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();aimCam(true);
}
/* ── 겨누기: 누른 알에서 손가락 쪽이 당긴 쪽, 그 반대가 나갈 쪽 ── */
var ray_=null;
function world(e){
  var r=cv.getBoundingClientRect(),n=new T.Vector2((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);
  applyCam();ray_=ray_||new T.Raycaster();ray_.setFromCamera(n,cam);
  var o=ray_.ray.origin,d=ray_.ray.direction;if(d.y>-.02)return null;var t=(HT-o.y)/d.y;return [o.x+d.x*t,-(o.z+d.z*t)];
}
function screenOf(x,y){applyCam();var v=new T.Vector3(x,HT,-y).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function full(){return Math.max(110,Math.min(W,H)*.36);}   /* 이만큼(화면 px) 당기면 가장 셈 */
/* 당기는 쪽으로 화면 끝까지 남은 길이. 알이 화면 가장자리 가까이 있으면 그만큼 짧게 당겨도 가장 세게 */
function room(sx,sy,ux,uy){var t=1e9;
  if(ux>1e-3)t=Math.min(t,(W-sx)/ux);else if(ux<-1e-3)t=Math.min(t,sx/-ux);
  if(uy>1e-3)t=Math.min(t,(H-sy)/uy);else if(uy<-1e-3)t=Math.min(t,sy/-uy);
  return t;}
function fullAt(sx,sy,ux,uy){return Math.max(60,Math.min(full(),room(sx,sy,ux,uy)-20));}
function down(e){
  if(!aim.on||sim||pt.on) return;
  var w=world(e),r=cv.getBoundingClientRect(),best=-1,bd=1e9,lim=e.pointerType==="mouse"?26:40,k;
  for(k=0;k<aim.b.length;k++){
    if(!aim.b[k]||(k<N?0:1)!==aim.side)continue;
    var s=screenOf(aim.b[k][0],aim.b[k][1]),d=Math.hypot(s[0]-(e.clientX-r.left),s[1]-(e.clientY-r.top));
    if(d<bd){bd=d;best=k;}
  }
  /* 알 크기만큼(화면에서) + 손가락 여유 안이면 그 알 */
  if(best<0) return;
  var s0=screenOf(aim.b[best][0],aim.b[best][1]),s1=screenOf(aim.b[best][0]+R,aim.b[best][1]);
  if(bd>Math.max(lim,Math.abs(s1[0]-s0[0])*1.6)) return;
  pt={on:true,id:e.pointerId,k:best,sx:s0[0],sy:s0[1],p:0,dx:0,dy:0,w:w};
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  pick.visible=true;pick.position.set(aim.b[best][0],.004,-aim.b[best][1]);
  if(PV.onPick)PV.onPick(best);
  e.preventDefault();dirty=true;
}
function move(e){
  if(!pt.on||e.pointerId!==pt.id) return;
  var r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,dist=Math.hypot(mx-pt.sx,my-pt.sy);
  var w=world(e),c=aim.b[pt.k];if(!w||!c) return;
  var vx=c[0]-w[0],vy=c[1]-w[1],l=Math.hypot(vx,vy);
  if(l<1e-4||dist<8){pt.p=0;paintAim();return;}
  pt.dx=vx/l;pt.dy=vy/l;pt.p=Math.min(1,Math.max(0,(dist-8)/(fullAt(pt.sx,pt.sy,(mx-pt.sx)/dist,(my-pt.sy)/dist)-8)));paintAim();
  if(PV.onPower)PV.onPower(pt.p);
}
function up(e){
  if(!pt.on||e.pointerId!==pt.id) return;
  var q=pt.p>.03?{i:pt.k,dx:pt.dx,dy:pt.dy,p:pt.p}:null;pt={on:false};pick.visible=false;paintAim();
  if(PV.onPower)PV.onPower(0);
  if(q&&PV.onShoot)PV.onShoot(q);
}
function cancel(){if(!pt.on)return;pt={on:false};pick.visible=false;paintAim();if(PV.onPower)PV.onPower(0);}
function showBar(g,x,y,dx,dy,len){var m=g.userData.m;g.visible=len>.004;m.scale.x=Math.max(.001,len);m.position.x=len/2;g.position.set(x,.006,-y);g.rotation.y=Math.atan2(dy,dx);if(g.userData.tip)g.userData.tip.position.x=len;}
function paintAim(){
  if(!pt.on||!aim.on||sim||pt.p<=0){arrow.visible=pull.visible=false;dirty=true;return;}
  var c=aim.b[pt.k],len=.12+pt.p*.85;
  showBar(arrow,c[0]+pt.dx*R*1.2,c[1]+pt.dy*R*1.2,pt.dx,pt.dy,len);
  showBar(pull,c[0]-pt.dx*R,c[1]-pt.dy*R,-pt.dx,-pt.dy,.05+pt.p*.42);
  arrow.userData.m.material.color.set(pt.p>.8?"#ff7b54":pt.p>.45?"#ffb347":"#ffd24d");
  dirty=true;
}
/* ── 움직임 보이기 ── */
function ev(n,v){if(PV.onEvent)PV.onEvent(n,v);}
function stepSim(now,dt){
  var s=sim.s,i;
  if(sim.pre>0){sim.pre-=dt;var c=sim.bef[sim.q.i],k=Math.max(0,sim.pre/sim.pre0);if(c)put(sim.q.i,c[0]-sim.q.dx*R*.5*(1-k)*sim.q.p,c[1]-sim.q.dy*R*.5*(1-k)*sim.q.p);if(sim.pre<=0)ev("flick",sim.q.p);return;}
  sim.acc+=Math.min(.05,dt);
  while(sim.acc>=A.DT&&!s.done){sim.acc-=A.DT;A.step(s);}
  for(i=0;i<s.n;i++)if(s.on[i])put(i,s.x[i],s.y[i]);
  while(s.fell.length>sim.nf){var f=s.fell[sim.nf++];fall.push({k:f[0],x:f[1],y:f[2],vx:f[3],vy:f[4],t:0});ev("fall",1);}
  if(s.hits.length){var mx=0;s.hits.forEach(function(h){if(h>mx)mx=h;});s.hits.length=0;if(mx>.05)ev("hit",Math.min(1,mx/3));}
  if(s.done&&!fall.length){if(!sim.end)sim.end=now;if(now-sim.end>220){var cb=sim.cb,res=A.result(s);sim=null;paintRings();if(cb)cb(res);}}
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.1,(now-lastT)/1000)||0,i;lastT=now;
  if(sim){stepSim(now,dt);dirty=true;}
  /* 떨어지는 알: 판 끝을 넘어 계속 미끄러지다가 아래로 */
  for(i=fall.length-1;i>=0;i--){var f=fall[i];f.t+=dt;var sl=Math.max(.25,1-f.t*1.5);f.x+=f.vx*dt*sl;f.y+=f.vy*dt*sl;var h=-f.t*f.t*5.5;put(f.k,f.x,f.y,h);stones[f.k].rotation.z=f.t*2*(f.vx>0?-1:1);if(f.t>.7){hide(f.k);stones[f.k].rotation.z=0;fall.splice(i,1);}}
  moveCam(dt);
  if(window.G3BALLFX&&G3BALLFX.tick(now,stones.some(function(b){return b.visible;})))dirty=true;
  if(dirty&&G3GPU.go(now)){dirty=false;if(window.G3BALLFX)G3BALLFX.time(now);applyCam();ren.render(scene,cam);PV.frames++;}
}
var PV={
  frames:0,onEvent:null,onShoot:null,onPick:null,onPower:null,BOARDS:BOARDS,STONES:STONES,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      build();layout();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",cancel);
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad={top:t,bot:b};if(ren)aimCam(false);},
  setSide:function(s){s=s?1:0;if(s===side)return;side=s;if(ren)aimCam(false);},
  setMode:function(m){mode=m==="show"?"show":"play";if(ren)aimCam(false);},
  /* n: 한 편 알 수(꾸미기가 흑·백 어느 쪽인지 가르는 데 씀) */
  setStones:function(b,n){if(n&&n!==N){N=n;if(ren)paintStones();}if(ren&&!sim)setStones(b);},
  aimOn:function(o){aim.on=true;aim.b=o.b;aim.side=o.side?1:0;if(o.n&&o.n!==N){N=o.n;paintStones();}pt={on:false};if(ren){paintRings();paintAim();}},
  aimOff:function(){if(!aim.on)return;aim.on=false;cancel();if(ren){paintRings();paintAim();}},
  busy:function(){return !!sim;},
  play:function(bef,q,n,cb,pre){
    if(!ren){cb(A.run(bef,q));return;}
    if(n&&n!==N){N=n;paintStones();}
    aim.on=false;cancel();setStones(bef);paintRings();
    sim={s:A.make(bef,q),q:q,bef:bef,acc:0,pre:pre||0,pre0:pre||1,cb:cb,nf:0};dirty=true;
  },
  stop:function(){sim=null;fall=[];if(ren){cancel();paintRings();}},
  setLook:function(k){k=BOARDS[k]?k:"classic";if(k===look.board)return;look.board=k;if(ren)paintBoard();},
  /* 흑·백 알의 꾸미기 [흑 사람의 것, 백 사람의 것] */
  setSkins:function(a){var n=[STONES[a&&a[0]]?a[0]:"classic",STONES[a&&a[1]]?a[1]:"classic"];if(n[0]===skins[0]&&n[1]===skins[1])return;skins=n;if(ren)paintStones();},
  state:function(){return {on:aim.on,busy:!!sim,side:side,mode:mode,drag:pt.on?{k:pt.k,p:pt.p}:null,board:look.board,skins:skins.slice()};},
  /* 검사용: 판 자리 → 화면 자리 */
  screen:function(x,y){return screenOf(x,y);}
};
window.PV=PV;
})();
