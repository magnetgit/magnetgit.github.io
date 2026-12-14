/* 탁구 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   탁구대·네트·라켓·체육관은 전부 코드로 직접 만든 도형과 그림입니다.
   판 좌표 (x, y, z) → 3D (x, y, -z). 내 자리가 1번이면 전체를 반 바퀴 돌려 내 쪽이 늘 가까이 오게 합니다. */
(function(){
"use strict";
var K=window.TT,T=null,ren,scene,cam,cv,W=1,H=1,pad={top:90,bot:60},dirty=true;
var root,topMat,lineMat,bodyMat,netMat,ballM,shadowM,pads=[],ring,seat=0,tableK="classic",ray,plane,lastDraw=0,wallMat,floorMat;
var COL=["#e8484a","#2f7de1"];
var TABLES={
  classic:{top:"#1f5fa8",ln:"#ffffff",body:"#1b2a3a",wall:["#2a3b55","#101826"],floor:"#8a5a3a"},
  green:{top:"#1e6b45",ln:"#ffffff",body:"#1d2b22",wall:["#30483a","#121c16"],floor:"#7a5636"},
  wood:{top:"#b7834c",ln:"#fff7e6",body:"#4a2f1a",wall:["#4a3526","#1c120b"],floor:"#5a3a22",grain:true},
  sakura:{top:"#e98fb0",ln:"#ffffff",body:"#6b3550",wall:["#5a3550","#21101c"],floor:"#9a6a5a"},
  night:{top:"#141a3a",ln:"#7fe7ff",body:"#0c0f22",wall:["#141638","#04050f"],floor:"#22243a",glow:true},
  gold:{top:"#1d2440",ln:"#ffd766",body:"#5a4210",wall:["#3a2c12","#120c04"],floor:"#5a4a2a",gold:true}
};
var PADS={
  classic:{f:"#d8282d",b:"#1a1a1a",h:"#c9925a"},blue:{f:"#2f6fd0",b:"#1a1a1a",h:"#d9b07a"},lime:{f:"#7ccf3a",b:"#1d3a12",h:"#e7c48a"},
  carbon:{f:"#2a2d33",b:"#111",h:"#3a3f48",metal:.5},candy:{f:"#ff7fbf",b:"#7a8cff",h:"#fff0f6"},star:{f:"#2b2f6b",b:"#111536",h:"#ffd766",starry:true},gold:{f:"#e2b54a",b:"#6b4a10",h:"#fff0b5",metal:.75}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
/* 탁구대 윗면: 가장자리 흰 줄과 가운데 줄 */
function topTex(k){
  var d=TABLES[k]||TABLES.classic,w=300,h=540,c=canvas(w,h),x=c.getContext("2d"),r=rng(9),i;
  x.fillStyle=d.top;x.fillRect(0,0,w,h);
  if(d.grain)for(i=0;i<90;i++){x.strokeStyle="rgba("+(r()<.5?"90,50,20":"255,230,190")+","+(.06+r()*.08)+")";x.lineWidth=1+r()*2;var gy=r()*h;x.beginPath();x.moveTo(0,gy);x.bezierCurveTo(w*.3,gy+r()*12-6,w*.7,gy+r()*12-6,w,gy);x.stroke();}
  if(d.gold)for(i=0;i<120;i++){x.fillStyle="rgba(255,215,102,"+(.1+r()*.3)+")";x.beginPath();x.arc(r()*w,r()*h,.6+r()*1.2,0,7);x.fill();}
  var g=x.createRadialGradient(w/2,h/2,10,w/2,h/2,h*.7);g.addColorStop(0,"rgba(255,255,255,.08)");g.addColorStop(1,"rgba(0,0,0,.12)");x.fillStyle=g;x.fillRect(0,0,w,h);
  if(d.glow){x.shadowColor=d.ln;x.shadowBlur=10;}
  x.strokeStyle=d.ln;x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);x.lineWidth=2.5;x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.stroke();
  return tex(c);
}
function wallTex(k){
  var d=TABLES[k]||TABLES.classic,c=canvas(16,256),x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,d.wall[0]);g.addColorStop(1,d.wall[1]);x.fillStyle=g;x.fillRect(0,0,16,256);return tex(c);
}
function floorTex(k){
  var d=TABLES[k]||TABLES.classic,c=canvas(256,256),x=c.getContext("2d"),r=rng(4),i;x.fillStyle=d.floor;x.fillRect(0,0,256,256);
  for(i=0;i<8;i++){x.fillStyle="rgba(0,0,0,"+(.04+r()*.06)+")";x.fillRect(0,i*32,256,31);x.fillStyle="rgba(0,0,0,.25)";x.fillRect(0,i*32+31,256,1);}
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,10);return t;
}
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(42,1,.05,80);
  scene.add(new T.HemisphereLight(0xfff4e6,0x2a2030,1.0));
  var l=new T.DirectionalLight(0xffffff,1.9);l.position.set(.8,5,1.2);l.castShadow=true;l.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var sc=l.shadow.camera;sc.left=-2;sc.right=2;sc.top=2.6;sc.bottom=-2.6;sc.near=1;sc.far=9;l.shadow.bias=-.0006;scene.add(l);
  wallMat=new T.MeshBasicMaterial({map:wallTex("classic"),side:T.BackSide,depthWrite:false});
  scene.add(new T.Mesh(new T.CylinderGeometry(16,16,14,32,1,true),wallMat));
  floorMat=new T.MeshStandardMaterial({map:floorTex("classic"),roughness:.7});
  var floor=new T.Mesh(new T.PlaneGeometry(40,40),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=K.FLOOR;floor.receiveShadow=true;scene.add(floor);
  root=new T.Group();scene.add(root);
  /* 둘레 칸막이 */
  var bar=new T.MeshStandardMaterial({color:0x22355a,roughness:.6});
  [[-3.2,0,.02,7.6],[3.2,0,.02,7.6],[0,-4.6,6.4,.02],[0,4.6,6.4,.02]].forEach(function(a){var m=new T.Mesh(new T.BoxGeometry(a[2]||.04,.62,a[3]||.04),bar);m.position.set(a[0],K.FLOOR+.31,a[1]);root.add(m);});
  var HW=K.HW,HL=K.HL;
  topMat=new T.MeshStandardMaterial({map:topTex("classic"),roughness:.55});
  var top=new T.Mesh(new T.BoxGeometry(HW*2,.03,HL*2),[null,null,topMat,null,null,null].map(function(m){return m||(bodyMat=bodyMat||new T.MeshStandardMaterial({color:0x1b2a3a,roughness:.6}));}));
  top.position.y=-.015;top.castShadow=true;top.receiveShadow=true;root.add(top);
  /* 다리 */
  var leg=new T.MeshStandardMaterial({color:0x2c2f36,roughness:.5,metalness:.4});
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(a){var m=new T.Mesh(new T.BoxGeometry(.05,.73,.05),leg);m.position.set(a[0]*(HW-.12),K.FLOOR+.365,a[1]*(HL-.25));m.castShadow=true;root.add(m);});
  var under=new T.Mesh(new T.BoxGeometry(HW*1.6,.06,.05),leg);under.position.set(0,-.25,0);root.add(under);
  /* 네트 */
  netMat=new T.MeshStandardMaterial({color:0xf2f2f2,transparent:true,opacity:.55,roughness:.9,side:T.DoubleSide});
  var net=new T.Mesh(new T.PlaneGeometry(HW*2+.3,K.NH),netMat);net.position.y=K.NH/2;root.add(net);
  var tape=new T.Mesh(new T.BoxGeometry(HW*2+.3,.014,.008),new T.MeshStandardMaterial({color:0xffffff}));tape.position.y=K.NH;root.add(tape);
  [-1,1].forEach(function(s){var post=new T.Mesh(new T.CylinderGeometry(.012,.012,K.NH+.02,10),leg);post.position.set(s*(HW+.15),K.NH/2,0);root.add(post);});
  lineMat=tape.material;
  /* 공과 그림자 */
  ballM=new T.Mesh(new T.SphereGeometry(K.R,20,14),new T.MeshStandardMaterial({color:0xfff6e8,roughness:.35,emissive:0x221a10}));ballM.castShadow=true;root.add(ballM);
  shadowM=new T.Mesh(new T.CircleGeometry(K.R*1.6,20),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));shadowM.rotation.x=-Math.PI/2;root.add(shadowM);
  for(var i=0;i<2;i++) pads.push(makePad(i,"classic"));
  ring=new T.Mesh(new T.RingGeometry(.9,1,32),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));root.add(ring);
  ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,1,0),0);
  setTable("classic");
}
function starTex(base){
  var c=canvas(64,64),x=c.getContext("2d"),r=rng(5),i;x.fillStyle=base;x.fillRect(0,0,64,64);
  for(i=0;i<30;i++){x.fillStyle="rgba(255,240,200,"+(.4+r()*.6)+")";x.beginPath();x.arc(r()*64,r()*64,.5+r()*1.1,0,7);x.fill();}
  return tex(c);
}
function padMats(i,k){
  var d=PADS[k]||PADS.classic;
  var f=new T.MeshStandardMaterial({color:new T.Color(d.f),roughness:d.metal?.3:.75,metalness:d.metal||0});
  if(d.starry){f.map=starTex(d.f);f.color=new T.Color(0xffffff);}
  return {f:f,b:new T.MeshStandardMaterial({color:new T.Color(d.b),roughness:.8}),h:new T.MeshStandardMaterial({color:new T.Color(d.h),roughness:.6,metalness:d.metal?.4:0})};
}
function makePad(i,k){
  var g=new T.Group(),m=padMats(i,k),blade=new T.Group();
  var face=new T.Mesh(new T.CylinderGeometry(.078,.078,.006,32),m.f);face.rotation.x=Math.PI/2;face.position.z=.004;face.castShadow=true;blade.add(face);
  var back=new T.Mesh(new T.CylinderGeometry(.078,.078,.006,32),m.b);back.rotation.x=Math.PI/2;back.position.z=-.004;blade.add(back);
  var rim=new T.Mesh(new T.TorusGeometry(.079,.004,6,32),new T.MeshBasicMaterial({color:new T.Color(COL[i])}));blade.add(rim);
  var handle=new T.Mesh(new T.BoxGeometry(.028,.1,.022),m.h);handle.position.y=-.12;handle.castShadow=true;blade.add(handle);
  blade.scale.setScalar(1.5);                     /* 화면에서 잘 보이게 조금 크게 */
  g.add(blade);g.userData={k:k,m:m,parts:{face:face,back:back,handle:handle},blade:blade};
  root.add(g);return g;
}
function setPaddle(i,k){
  if(!PADS[k])k="classic";var g=pads[i];if(!g||g.userData.k===k)return;
  var m=padMats(i,k),p=g.userData.parts;p.face.material=m.f;p.back.material=m.b;p.handle.material=m.h;
  var o=g.userData.m;o.f.dispose();o.b.dispose();o.h.dispose();g.userData.m=m;g.userData.k=k;dirty=true;
}
function setTable(k){
  if(!TABLES[k])k="classic";tableK=k;var d=TABLES[k];
  if(topMat.map)topMat.map.dispose();topMat.map=topTex(k);topMat.needsUpdate=true;
  bodyMat.color.set(d.body);
  if(wallMat.map)wallMat.map.dispose();wallMat.map=wallTex(k);wallMat.needsUpdate=true;
  if(floorMat.map)floorMat.map.dispose();floorMat.map=floorTex(k);floorMat.needsUpdate=true;
  lineMat.color.set(d.glow?d.ln:"#ffffff");
  dirty=true;
}
/* 화면 맞추기: 탁구대 전체와 내 뒤쪽 칠 자리가 보이게 */
var pts=[];
function fit(){
  cam.aspect=W/H;
  var portrait=W/H<0.85,pitch=(portrait?38:27)*Math.PI/180,HW=K.HW+.1;
  pts.length=0;
  [-1,1].forEach(function(a){pts.push(new T.Vector3(a*HW,0,-(K.HL+.1)));pts.push(new T.Vector3(a*.3,.42,-(K.HL+.45)));pts.push(new T.Vector3(a*HW,0,K.HL+.75));pts.push(new T.Vector3(a*HW*.8,.45,K.HL+.45));});
  var yLo=-1+2*pad.bot/H,yHi=1-2*pad.top/H,hh=(yHi-yLo)/2,cy=(yLo+yHi)/2,v=new T.Vector3(),lo=.8,hi=14,d,mnx,mxx,mny,mxy,tz=-.25;
  function put(dd){cam.position.set(0,Math.sin(pitch)*dd+.15,Math.cos(pitch)*dd+tz);cam.lookAt(0,.15,tz);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mnx=mny=9;mxx=mxy=-9;pts.forEach(function(p){v.copy(p).project(cam);mnx=Math.min(mnx,v.x);mxx=Math.max(mxx,v.x);mny=Math.min(mny,v.y);mxy=Math.max(mxy,v.y);});}
  for(var i=0;i<30;i++){d=(lo+hi)/2;put(d);if(mxx-mnx<1.9&&mxy-mny<2*hh*.96)hi=d;else lo=d;}
  put(hi);
  var e=cam.projectionMatrix.elements;e[9]-=cy-(mny+mxy)/2;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
var hv;
function toTable(cx,cy){
  var r=cv.getBoundingClientRect(),v=new T.Vector2((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);
  ray.setFromCamera(v,cam);hv=hv||new T.Vector3();if(!ray.ray.intersectPlane(plane,hv))return null;
  var x=hv.x,z=hv.z;if(seat===1){x=-x;z=-z;}
  return {x:x,z:-z};
}
var ptr=null;
function pdown(e){if(!TV.onPoint)return;ptr={id:e.pointerId};try{cv.setPointerCapture(e.pointerId);}catch(_){}pmove(e,"down");}
function pmove(e,k){if(!TV.onPoint)return;if(e.pointerType==="mouse"||(ptr&&ptr.id===e.pointerId)){var p=toTable(e.clientX,e.clientY);if(p)TV.onPoint(p.x,p.z,e.pointerType,k==="down"?"down":"move");}}
function pup(e){if(ptr&&ptr.id===e.pointerId){ptr=null;if(TV.onPoint)TV.onPoint(null,null,e.pointerType,"up");}}
function place(o,x,y,z){o.position.set(x,y,-z);}
var S=null,last=0,ringT=0,demo=true,demoS=null;
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(TV.tick){if(TV.tick(dt,now))dirty=true;}
  if(demo){demoStep(dt,now);dirty=true;}
  if(S){
    var b=S.b;ballM.visible=b.show!==false;place(ballM,b.x,b.y,b.z);
    var over=Math.abs(b.x)<=K.HW&&Math.abs(b.z)<=K.HL,gy=over?.001:K.FLOOR+.002,ht=Math.max(0,b.y-gy);
    shadowM.visible=ballM.visible;place(shadowM,b.x,gy,b.z);shadowM.scale.setScalar(1+ht*1.5);shadowM.material.opacity=Math.max(.08,.4-ht*.35);
    for(var i=0;i<2;i++){var p=S.pd[i],g=pads[i];place(g,p.x,p.y,p.z);
      /* 내 쪽을 보는 방향(0번은 +z 를 봄) + 휘두르는 기울기 */
      g.rotation.set(0,(i===0?0:Math.PI),0);g.userData.blade.rotation.set(-(p.tilt||0)*.5,0,(p.side||0)*.35);}
  }
  if(ringT>0){ringT=Math.max(0,ringT-dt*3);ring.scale.setScalar(.03+(1-ringT)*.12);ring.material.opacity=ringT*.6;dirty=true;}
  if(dirty&&!document.hidden&&G3GPU.go(now)&&(!TV.idle||now-lastDraw>48)){dirty=false;lastDraw=now;ren.render(scene,cam);TV.frames++;}
}
/* 첫 화면 장면: 공이 탁구대 위를 오감 */
function demoStep(dt,now){
  if(!demoS){demoS={b:null,by:1,pd:[{x:0,y:.15,z:-K.HL-.3},{x:0,y:.15,z:K.HL+.3}]};}
  var D=demoS;
  if(!D.b||D.b.dead){var L=K.serve(0,.4,Math.sin(now*.001)*.6);D.by=0;D.b=K.toWorld(L,0);D.n=0;}
  K.step(D.b,Math.min(dt,.033));
  var to=1-D.by,Lb=K.toLocal(D.b,to);
  D.pd[to].x+=(Lb.x*K.sg(to)-D.pd[to].x)*.08;D.pd[to].y=Math.max(.05,Math.min(.5,D.b.y));
  if(Lb.z<-K.HL-.3&&Lb.vz<0&&D.b.y>-.2&&D.n<14){var S0=K.shot(Lb,{x:Math.sin(now*.0013)*2,z:1.2},0);D.b=K.toWorld(S0,to);D.by=to;D.n++;}
  S={b:D.b,pd:D.pd};
}
var TV=window.TV={
  TABLES:TABLES,PADS:PADS,COL:COL,frames:0,tick:null,onPoint:null,idle:true,
  init:function(c){
    cv=c;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      build();layout();
      cv.addEventListener("pointerdown",pdown);cv.addEventListener("pointermove",pmove);cv.addEventListener("pointerup",pup);cv.addEventListener("pointercancel",pup);
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  setSeat:function(s){seat=s===1?1:0;if(root){root.rotation.y=seat?Math.PI:0;dirty=true;}},
  setTable:function(k){if(ren&&k!==tableK)setTable(k);},
  setPaddle:function(i,k){if(ren)setPaddle(i,k);},
  demo:function(on){demo=!!on;if(on){TV.idle=true;TV.setSeat(0);demoS=null;}dirty=true;},
  show:function(st){S=st;dirty=true;},
  hit:function(x,y,z,c){if(!ren)return;place(ring,x,y,z);ring.rotation.set(0,0,0);ring.material.color.set(c||"#ffffff");ringT=1;},
  /* 판 좌표 → 화면 위치(CSS px). 설명서 그림을 찍을 때 씀 */
  screen:function(x,y,z){if(!ren)return null;var v=new T.Vector3(x,y,-z);root.localToWorld(v);v.project(cam);var r=cv.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};}
};
})();
