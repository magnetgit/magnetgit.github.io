/* 에어하키 3D 화면. 판 상태를 받아 그리기만 합니다(규칙 판단 없음).
   탁자·말렛·퍽·오락실은 전부 코드로 직접 만든 도형과 그림입니다.
   판 좌표 (x, y) → 3D (x, 높이, -y). 내 자리가 1번이면 탁자 전체를 반 바퀴 돌려 내 골대가 늘 아래(가까운 쪽)에 오게 합니다. */
(function(){
"use strict";
var K=window.HK,T=null,ren,scene,cam,cv,W=1,H=1,pad={top:90,bot:40},dirty=true;
var root,surf,railMat,puckM,mal=[],ring,fx=[],seat=0,tableK="classic",looks=["classic","classic"],ray,plane,lastDraw=0;
var COL=["#e8484a","#2f7de1"],DARK=["#9e2427","#1a4c99"];
var TABLES={
  classic:{top:"#f4f8fb",dot:"rgba(60,90,120,.22)",ln:"#d23c3c",ln2:"#2f6fd0",rail:"#2a3a52",rim:"#dfe7ee",bg:["#16223a","#0a0f1c"],neon:"#4fc3ff"},
  ice:{top:"#e3f3fb",dot:"rgba(80,140,180,.25)",ln:"#e05252",ln2:"#3c8bd6",rail:"#5f8fb3",rim:"#f4fbff",bg:["#1d3550","#0b1626"],neon:"#bfe8ff",frost:true},
  wood:{top:"#e9cf9f",dot:"rgba(110,70,30,.22)",ln:"#9b3a22",ln2:"#2f5a7a",rail:"#6b3f1f",rim:"#c9925a",bg:["#2b1a10","#120a05"],neon:"#ffb45c",grain:true},
  candy:{top:"#fff0f6",dot:"rgba(210,90,140,.2)",ln:"#ff5f9e",ln2:"#7a8cff",rail:"#e86aa4",rim:"#fff",bg:["#3a1838","#170816"],neon:"#ff9fd0"},
  neon:{top:"#10142a",dot:"rgba(120,200,255,.25)",ln:"#ff4fd8",ln2:"#3ef0ff",rail:"#191d3a",rim:"#3ef0ff",bg:["#0d0a26","#030210"],neon:"#ff4fd8",glow:true},
  space:{top:"#1a1f45",dot:"rgba(255,255,255,.22)",ln:"#ffd766",ln2:"#9fb7ff",rail:"#0d1030",rim:"#ffd766",bg:["#120f33","#04030f"],neon:"#ffd766",stars:true}
};
var MALLETS={
  classic:{rough:.38,metal:0},glass:{rough:.05,metal:0,op:.7},wood:{rough:.8,metal:0,tint:"#8a5a34"},
  neon:{rough:.3,metal:0,emis:.6},chrome:{rough:.18,metal:.85,tint:"#cfd6dd"},star:{rough:.3,metal:.1,tint:"#2b2f6b",starry:true},gold:{rough:.3,metal:.7,tint:"#e2b54a"}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
/* 탁자 윗면 그림: 공기 구멍, 가운데 줄·원, 골대 앞 반원 */
function topTex(k){
  var d=TABLES[k]||TABLES.classic,S=512,c=canvas(S,S*2),x=c.getContext("2d"),r=rng(11),i,j;
  x.fillStyle=d.top;x.fillRect(0,0,S,S*2);
  if(d.grain){for(i=0;i<140;i++){x.strokeStyle="rgba("+(r()<.5?"120,70,20":"255,230,190")+","+(.05+r()*.08)+")";x.lineWidth=1+r()*3;var gy=r()*S*2;x.beginPath();x.moveTo(0,gy);x.bezierCurveTo(S*.3,gy+r()*20-10,S*.7,gy+r()*20-10,S,gy);x.stroke();}}
  if(d.frost){for(i=0;i<90;i++){x.strokeStyle="rgba(255,255,255,"+(.15+r()*.25)+")";x.lineWidth=.6+r();x.beginPath();var fx0=r()*S,fy0=r()*S*2;x.moveTo(fx0,fy0);x.lineTo(fx0+r()*60-30,fy0+r()*60-30);x.stroke();}}
  if(d.stars){for(i=0;i<260;i++){x.fillStyle="rgba(255,255,255,"+(.25+r()*.6)+")";x.beginPath();x.arc(r()*S,r()*S*2,.6+r()*1.6,0,7);x.fill();}}
  x.fillStyle=d.dot;for(i=14;i<S;i+=24)for(j=14;j<S*2;j+=24){x.beginPath();x.arc(i,j,2.2,0,7);x.fill();}
  var lw=7;x.lineWidth=lw;
  if(d.glow){x.shadowColor=d.ln;x.shadowBlur=14;}
  x.strokeStyle=d.ln;x.beginPath();x.moveTo(0,S);x.lineTo(S,S);x.stroke();
  x.beginPath();x.arc(S/2,S,S*.16,0,7);x.stroke();
  x.strokeStyle=d.ln2;x.beginPath();x.moveTo(0,S*.5);x.lineTo(S,S*.5);x.stroke();x.beginPath();x.moveTo(0,S*1.5);x.lineTo(S,S*1.5);x.stroke();
  x.strokeStyle=d.ln;[0,S*2].forEach(function(y,q){x.beginPath();x.arc(S/2,y,S*.27,q?Math.PI:0,q?2*Math.PI:Math.PI);x.stroke();});
  x.fillStyle=d.ln;x.beginPath();x.arc(S/2,S,9,0,7);x.fill();
  x.shadowBlur=0;
  return tex(c);
}
function bgTex(k){
  var d=TABLES[k]||TABLES.classic,c=canvas(16,256),x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,d.bg[0]);g.addColorStop(1,d.bg[1]);x.fillStyle=g;x.fillRect(0,0,16,256);return tex(c);
}
function starTex(base){
  var c=canvas(128,128),x=c.getContext("2d"),r=rng(5),i;x.fillStyle=base;x.fillRect(0,0,128,128);
  for(i=0;i<60;i++){x.fillStyle="rgba(255,240,200,"+(.4+r()*.6)+")";x.beginPath();x.arc(r()*128,r()*128,.5+r()*1.4,0,7);x.fill();}
  return tex(c);
}
var topMat,bgMat,lineGlow=[],goalLight=[],room=[];
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(42,1,.05,60);
  scene.add(new T.HemisphereLight(0xdfe9ff,0x1a1420,1.1));
  var l=new T.DirectionalLight(0xffffff,1.7);l.position.set(-1.2,4,1.6);l.castShadow=true;l.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var sc=l.shadow.camera;sc.left=-1.4;sc.right=1.4;sc.top=1.6;sc.bottom=-1.6;sc.near=.5;sc.far=9;l.shadow.bias=-.0008;scene.add(l);
  bgMat=new T.MeshBasicMaterial({map:bgTex("classic"),side:T.BackSide,depthWrite:false});
  var sky=new T.Mesh(new T.SphereGeometry(30,24,12),bgMat);scene.add(sky);
  /* 오락실 바닥과 뒤쪽 불빛 줄 */
  var floor=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:0x171a26,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.8;floor.receiveShadow=true;scene.add(floor);
  for(var i=0;i<6;i++){
    var m=new T.Mesh(new T.BoxGeometry(2.4,.05,.05),new T.MeshBasicMaterial({color:[0xff4fd8,0x3ef0ff,0xffd766][i%3]}));
    var a=i/6*Math.PI*2;m.position.set(Math.cos(a)*7,1.6+(i%2)*.7,Math.sin(a)*7);m.lookAt(0,m.position.y,0);scene.add(m);room.push(m);
  }
  root=new T.Group();scene.add(root);
  var HW=K.HW,HL=K.HL,RW=.07,RH=.05;
  /* 탁자 다리·몸통 */
  var body=new T.Mesh(new T.BoxGeometry(HW*2+RW*2+.06,.7,HL*2+RW*2+.06),new T.MeshStandardMaterial({color:0x22283a,roughness:.6}));body.position.y=-.38;body.castShadow=true;body.receiveShadow=true;root.add(body);
  topMat=new T.MeshStandardMaterial({map:topTex("classic"),roughness:.35,metalness:0});
  surf=new T.Mesh(new T.PlaneGeometry(HW*2,HL*2),topMat);surf.rotation.x=-Math.PI/2;surf.receiveShadow=true;root.add(surf);
  railMat=new T.MeshStandardMaterial({color:0x2a3a52,roughness:.45});
  var rimMat=new T.MeshStandardMaterial({color:0xdfe7ee,roughness:.3});
  function box(w,h,d,x,y,z,mat){var b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(x,y,z);b.castShadow=true;b.receiveShadow=true;root.add(b);return b;}
  box(RW,RH,HL*2+RW*2,-HW-RW/2,RH/2,0,railMat);box(RW,RH,HL*2+RW*2,HW+RW/2,RH/2,0,railMat);
  var seg=HW-K.GOAL;
  [-1,1].forEach(function(s){
    box(seg,RH,RW,-HW+seg/2,RH/2,s*(HL+RW/2),railMat);box(seg,RH,RW,HW-seg/2,RH/2,s*(HL+RW/2),railMat);
    /* 골대 구멍(검은 틈)과 골 불빛 */
    var hole=new T.Mesh(new T.BoxGeometry(K.GOAL*2,.012,RW),new T.MeshBasicMaterial({color:0x05070c}));hole.position.set(0,.002,s*(HL+RW/2));root.add(hole);
    var gl=new T.Mesh(new T.BoxGeometry(K.GOAL*2+.02,.018,.02),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.0}));gl.position.set(0,RH+.01,s*(HL+RW));root.add(gl);goalLight.push(gl);
  });
  [box(.012,.012,HL*2+RW*2,-HW-RW-.002,RH,0,rimMat),box(.012,.012,HL*2+RW*2,HW+RW+.002,RH,0,rimMat)].forEach(function(b){lineGlow.push(b);});
  rimMat.userData.rim=1;lineGlow.mat=rimMat;
  /* 퍽 */
  var pg=new T.CylinderGeometry(K.PR,K.PR,.016,32);
  puckM=new T.Mesh(pg,new T.MeshStandardMaterial({color:0x1b1e26,roughness:.4}));puckM.position.y=.008;puckM.castShadow=true;root.add(puckM);
  var ptop=new T.Mesh(new T.CircleGeometry(K.PR*.62,28),new T.MeshBasicMaterial({color:0xffd766}));ptop.rotation.x=-Math.PI/2;ptop.position.y=.0085;puckM.add(ptop);
  for(i=0;i<2;i++) mal.push(makeMallet(i,"classic"));
  /* 칠 때 퍼지는 고리 */
  ring=new T.Mesh(new T.RingGeometry(.9,1,40),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.004;root.add(ring);
  ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,1,0),-.03);
  setTable("classic");
}
function malletMat(i,k){
  var d=MALLETS[k]||MALLETS.classic,c=new T.Color(d.tint||COL[i]);
  var m=new T.MeshStandardMaterial({color:c,roughness:d.rough,metalness:d.metal,transparent:!!d.op,opacity:d.op||1});
  if(d.emis){m.emissive=new T.Color(COL[i]);m.emissiveIntensity=d.emis;}
  if(d.starry){m.map=starTex(d.tint);m.color=new T.Color(0xffffff);}
  return m;
}
function makeMallet(i,k){
  var g=new T.Group(),m=malletMat(i,k),band=new T.MeshStandardMaterial({color:new T.Color(COL[i]),roughness:.4,emissive:new T.Color(COL[i]),emissiveIntensity:.25});
  var base=new T.Mesh(new T.CylinderGeometry(K.MR,K.MR*1.02,.028,40),m);base.position.y=.014;base.castShadow=true;g.add(base);
  var bandM=new T.Mesh(new T.TorusGeometry(K.MR*.98,.006,8,40),band);bandM.rotation.x=Math.PI/2;bandM.position.y=.028;g.add(bandM);
  var neck=new T.Mesh(new T.CylinderGeometry(K.MR*.32,K.MR*.5,.05,24),m);neck.position.y=.05;neck.castShadow=true;g.add(neck);
  var knob=new T.Mesh(new T.SphereGeometry(K.MR*.42,24,16),m);knob.position.y=.088;knob.castShadow=true;g.add(knob);
  g.userData={k:k,mats:[m,band],parts:[base,neck,knob]};
  root.add(g);return g;
}
function setMallet(i,k){
  if(!MALLETS[k])k="classic";var g=mal[i];if(!g||g.userData.k===k)return;
  var m=malletMat(i,k);g.userData.parts.forEach(function(p){p.material=m;});g.userData.mats[0].dispose();g.userData.mats[0]=m;g.userData.k=k;dirty=true;
}
function setTable(k){
  if(!TABLES[k])k="classic";tableK=k;var d=TABLES[k];
  if(topMat.map)topMat.map.dispose();topMat.map=topTex(k);topMat.roughness=d.glow||d.stars?.25:.35;topMat.needsUpdate=true;
  railMat.color.set(d.rail);lineGlow.mat.color.set(d.rim);
  if(bgMat.map)bgMat.map.dispose();bgMat.map=bgTex(k);bgMat.needsUpdate=true;
  room.forEach(function(m,i){m.material.color.set(i%2?d.neon:(TABLES[k].ln));});
  dirty=true;
}
/* 화면 맞추기: 탁자 전체가 위·아래 단추에 가리지 않게 카메라 거리를 찾고 화면 중심을 옮깁니다 */
var pts=[];
function fit(){
  cam.aspect=W/H;
  var portrait=W/H<0.85,pitch=(portrait?64:36)*Math.PI/180,HW=K.HW+.09,HL=K.HL+.09;
  if(!pts.length)[-1,1].forEach(function(a){[-1,1].forEach(function(b){[0,.1].forEach(function(y){pts.push(new T.Vector3(a*HW,y,b*HL));});});});
  var yLo=-1+2*pad.bot/H,yHi=1-2*pad.top/H,hh=(yHi-yLo)/2,cy=(yLo+yHi)/2,v=new T.Vector3(),lo=.8,hi=12,d,mnx,mxx,mny,mxy;
  function put(dd){cam.position.set(0,Math.sin(pitch)*dd,Math.cos(pitch)*dd);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mnx=mny=9;mxx=mxy=-9;pts.forEach(function(p){v.copy(p).project(cam);mnx=Math.min(mnx,v.x);mxx=Math.max(mxx,v.x);mny=Math.min(mny,v.y);mxy=Math.max(mxy,v.y);});}
  for(var i=0;i<30;i++){d=(lo+hi)/2;put(d);if(mxx-mnx<1.94&&mxy-mny<2*hh*.97)hi=d;else lo=d;}
  put(hi);
  var e=cam.projectionMatrix.elements;e[9]-=cy-(mny+mxy)/2;e[8]-=0-(mnx+mxx)/2;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
/* 화면의 점 → 판 좌표 */
var hitV;
function toTable(cx,cy){
  var r=cv.getBoundingClientRect(),v=new T.Vector2((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);
  ray.setFromCamera(v,cam);hitV=hitV||new T.Vector3();if(!ray.ray.intersectPlane(plane,hitV))return null;
  var x=hitV.x,z=hitV.z;if(seat===1){x=-x;z=-z;}
  return {x:x,y:-z};
}
var ptr=null;
function pdown(e){if(!HV.onPoint)return;ptr={id:e.pointerId,touch:e.pointerType!=="mouse"};try{cv.setPointerCapture(e.pointerId);}catch(_){}pmove(e);}
function pmove(e){if(!HV.onPoint)return;if(e.pointerType==="mouse"||(ptr&&ptr.id===e.pointerId)){var p=toTable(e.clientX,e.clientY);if(p){if(e.pointerType!=="mouse")p.y+=seat===1?-.11:.11;HV.onPoint(p.x,p.y,e.pointerType);}}}
function pup(e){if(ptr&&ptr.id===e.pointerId)ptr=null;}
function place(o,x,y,h){o.position.x=x;o.position.z=-y;if(h!=null)o.position.y=h;}
var S=null,last=0,ringT=0,ringC=null,goalT=[0,0],demoT=0,demo=true,demoP=null;
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(HV.tick){var ch=HV.tick(dt,now);if(ch)dirty=true;}
  if(demo){demoStep(dt,now);dirty=true;}
  if(S){
    place(puckM,S.p.x,S.p.y);puckM.visible=S.p.show!==false;
    for(var i=0;i<2;i++){place(mal[i],S.m[i].x,S.m[i].y);mal[i].visible=!!S.m[i].show||S.m[i].show==null;}
  }
  if(ringT>0){ringT=Math.max(0,ringT-dt*2.4);var k=1-ringT;ring.scale.setScalar(.02+k*.16);ring.material.opacity=ringT*.55;dirty=true;}
  for(i=0;i<2;i++)if(goalT[i]>0){goalT[i]=Math.max(0,goalT[i]-dt*.8);goalLight[i].material.opacity=Math.min(1,goalT[i])*.9;dirty=true;}
  var hidden=document.hidden;
  /* 쉬는 화면(첫 화면 등)에서는 초당 20장만 */
  if(dirty&&!hidden&&G3GPU.go(now)&&(!HV.idle||now-lastDraw>48)){dirty=false;lastDraw=now;ren.render(scene,cam);HV.frames++;}
}
/* 첫 화면에서 보여 주는 장면: 봇 둘이 천천히 침 */
function demoStep(dt,now){
  if(!demoP){demoP={p:K.puck(0),m:[K.mallet(0),K.mallet(1)],mem:[{},{}],sd:0,hold:0};}
  var D=demoP;dt=Math.min(dt,.033);
  for(var s=0;s<2;s++){var o=K.bot(1,s,D.p,D.m[s],D.mem[s],now);K.moveM(D.m[s],o.x,o.y,dt,s,o.v*.8);}
  var r=K.step(D.p,dt,D.m,[1,1]);
  var ns=K.side(D.p,D.sd);if(ns!==D.sd){D.sd=ns;D.hold=0;}else D.hold+=dt;
  if(r>=0||D.hold>6){D.p=K.puck(r>=0?1-r:1-D.sd);D.sd=K.side(D.p);D.hold=0;}
  S={p:D.p,m:D.m};
}
var HV=window.HV={
  TABLES:TABLES,MALLETS:MALLETS,COL:COL,frames:0,tick:null,onPoint:null,idle:true,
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
  setMallet:function(i,k){if(ren)setMallet(i,k);},
  demo:function(on){demo=!!on;if(on){HV.idle=true;HV.setSeat(0);}dirty=true;},
  show:function(st){S=st;dirty=true;},
  hit:function(x,y,c){if(!ren)return;place(ring,x,y,.004);ring.material.color.set(c||"#ffffff");ringT=1;},
  goal:function(at){if(!ren)return;goalT[at===0?1:0]=1.6;},  /* at: 골이 들어간 골대(0 = 0번 자리 골대) */
  kick:function(){dirty=true;},
  /* 판 좌표 → 화면 위치(CSS px). 설명서 그림을 찍을 때 씀 */
  screen:function(x,y,h){if(!ren)return null;var v=new T.Vector3(x,h||0,-y);root.localToWorld(v);v.project(cam);var r=cv.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};}
};
})();
