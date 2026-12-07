/* 다트 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   모델·그림은 전부 코드로 직접 만든 도형입니다. 단위: 장면은 m, 바깥과 주고받는 좌표는 mm.
   장소: 따뜻한 조명의 선술집 벽. 꾸미기(과녁·다트)는 SKIN 을 바꿔 끼웁니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,ray,plane,v3;
var FACE=0.013, RB=0.235, FOV=30, YAW=8*Math.PI/180, PITCH=6*Math.PI/180;
var pad={top:120,bot:120};
var shown=new Map(), shownOwner=null, clearAt=0, pendOwner=null, pendDarts=null;
var anims=[];
var aim={on:false,active:false,x:0,y:0,t0:0,touch:false,cb:null,ring:null,range:null,dot:null};
var WOB=13;
var NOFX=false,MODE="flick",FL={v0:1.8,ky:90,kx:150};  /* v0: 알맞은 빠르기(1초에 화면 높이의 몇 배), ky·kx: 어긋남 크기(mm) */
var gltf=null,env=null,A="../assets/darts/",dartTpl=null,fxTex={};
var SKIN={board:{dark:"#1c1a17",light:"#ead9b4",a:"#c5342c",b:"#1f7d49",wire:"#c9ccd1",num:"#f3efe6",rim:"#15130f"},
          dart:{barrel:"#b8923f",tip:"#cfd3d8"}};

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c,rep){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1]);}return t;}
function speckle(x,w,h,n,a){x.globalAlpha=a;for(var i=0;i<n;i++){x.fillStyle=i%2?"#000":"#fff";x.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);}x.globalAlpha=1;}

function boardTexture(){
  var S=1024,c=canvas(S,S),x=c.getContext("2d"),k=S/451,C=S/2,B=SKIN.board;
  var SEG=window.DARTS.SEG,R=window.DARTS.R;
  x.fillStyle=B.rim;x.beginPath();x.arc(C,C,225.5*k,0,7);x.fill();
  function wedge(i,r0,r1,col){
    var a0=(-90+i*18-9)*Math.PI/180,a1=a0+18*Math.PI/180;
    x.beginPath();x.arc(C,C,r1*k,a0,a1);x.arc(C,C,r0*k,a1,a0,true);x.closePath();x.fillStyle=col;x.fill();
  }
  for(var i=0;i<20;i++){
    var ev=i%2===0, s=ev?B.dark:B.light, m=ev?B.a:B.b;
    wedge(i,R.d0,R.d1,m);wedge(i,R.t1,R.d0,s);wedge(i,R.t0,R.t1,m);wedge(i,R.outer,R.t0,s);
  }
  x.fillStyle=B.b;x.beginPath();x.arc(C,C,R.outer*k,0,7);x.fill();
  x.fillStyle=B.a;x.beginPath();x.arc(C,C,R.bull*k,0,7);x.fill();
  x.save();x.beginPath();x.arc(C,C,170*k,0,7);x.clip();speckle(x,S,S,9000,0.05);x.restore();
  x.strokeStyle=B.wire;x.lineWidth=1.6;
  [R.bull,R.outer,R.t0,R.t1,R.d0,R.d1].forEach(function(r){x.beginPath();x.arc(C,C,r*k,0,7);x.stroke();});
  for(var j=0;j<20;j++){var b=(-90+j*18-9)*Math.PI/180;x.beginPath();x.moveTo(C+Math.cos(b)*R.outer*k,C+Math.sin(b)*R.outer*k);x.lineTo(C+Math.cos(b)*R.d1*k,C+Math.sin(b)*R.d1*k);x.stroke();}
  x.fillStyle=B.num;x.font="700 "+Math.round(34*k)+"px system-ui,'Malgun Gothic',sans-serif";x.textAlign="center";x.textBaseline="middle";
  for(var q=0;q<20;q++){var an=q*18*Math.PI/180;x.save();x.translate(C+Math.sin(an)*197*k,C-Math.cos(an)*197*k);x.rotate(an);x.fillText(String(SEG[q]),0,0);x.restore();}
  return tex(c);
}
function plasterTexture(){
  var c=canvas(256,256),x=c.getContext("2d");x.fillStyle="#2c4a40";x.fillRect(0,0,256,256);speckle(x,256,256,2600,0.045);
  return tex(c,[7,5]);
}
function woodTexture(panel){
  var c=canvas(256,256),x=c.getContext("2d");x.fillStyle="#4b2f1d";x.fillRect(0,0,256,256);
  x.globalAlpha=0.16;for(var i=0;i<90;i++){x.fillStyle=i%2?"#1d0f07":"#8a5a36";x.fillRect(Math.random()*256,0,1+Math.random()*2,256);}x.globalAlpha=1;
  if(panel){x.strokeStyle="rgba(0,0,0,.45)";x.lineWidth=5;x.strokeRect(22,26,212,204);x.strokeStyle="rgba(255,220,170,.10)";x.lineWidth=2;x.strokeRect(27,31,202,194);x.fillStyle="rgba(0,0,0,.5)";x.fillRect(0,0,3,256);}
  return tex(c,panel?[14,1]:null);
}
function glowTexture(inner,outer){
  var c=canvas(128,128),x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,inner);g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c);
}
function chalkTexture(seed){
  var c=canvas(256,512),x=c.getContext("2d");x.fillStyle="#1d2523";x.fillRect(0,0,256,512);speckle(x,256,512,1500,0.05);
  x.strokeStyle="rgba(240,240,230,.75)";x.lineCap="round";x.lineWidth=3;
  x.beginPath();x.moveTo(128,30);x.lineTo(128,480);x.moveTo(24,70);x.lineTo(232,70);x.stroke();
  var r=seed;function rnd(){r=(r*9301+49297)%233280;return r/233280;}
  x.lineWidth=2.5;
  for(var col=0;col<2;col++)for(var row=0;row<9;row++){
    var bx=34+col*112,by=96+row*42,n=1+Math.floor(rnd()*5);
    x.beginPath();for(var i=0;i<Math.min(n,4);i++){x.moveTo(bx+i*13,by);x.lineTo(bx+i*13+rnd()*3,by+24);}
    if(n===5){x.moveTo(bx-6,by+20);x.lineTo(bx+48,by+4);}
    x.stroke();
  }
  return tex(c);
}
function pictureTexture(kind){
  var c=canvas(256,320),x=c.getContext("2d");x.fillStyle=kind?"#d9c9a3":"#c9d6cf";x.fillRect(0,0,256,320);
  if(kind){ /* 겹친 동그라미: 과녁을 닮은 추상 그림 */
    [[128,170,92,"#7b2d26"],[128,170,64,"#d9c9a3"],[128,170,40,"#2f5d4a"],[128,170,14,"#7b2d26"]].forEach(function(a){x.fillStyle=a[3];x.beginPath();x.arc(a[0],a[1],a[2],0,7);x.fill();});
  }else{ /* 다트 날개 세 개 */
    x.fillStyle="#2f5d4a";for(var i=0;i<3;i++){x.save();x.translate(70+i*58,180);x.rotate(-0.3+i*0.3);x.beginPath();x.moveTo(0,-90);x.lineTo(26,-30);x.lineTo(26,40);x.lineTo(0,70);x.lineTo(-26,40);x.lineTo(-26,-30);x.closePath();x.fill();x.restore();}
  }
  speckle(x,256,320,900,0.05);return tex(c);
}
function neonTexture(){
  var c=canvas(512,256),x=c.getContext("2d");x.clearRect(0,0,512,256);
  x.font="700 150px system-ui,'Malgun Gothic',sans-serif";x.textAlign="center";x.textBaseline="middle";
  x.shadowColor="#ff5a7a";x.shadowBlur=38;x.strokeStyle="#ff8aa0";x.lineWidth=7;x.strokeText("다트",256,128);
  x.shadowBlur=12;x.strokeStyle="#fff1f3";x.lineWidth=2.5;x.strokeText("다트",256,128);
  return tex(c);
}
function box(w,h,d,mat,x,y,z,parent){var m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);(parent||scene).add(m);return m;}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#100c0a");
  cam=new T.PerspectiveCamera(FOV,1,0.05,20);
  scene.add(new T.AmbientLight(0xfff0e0,0.95));
  var dl=new T.DirectionalLight(0xfff6ea,0.75);dl.position.set(-0.6,1.0,1.6);scene.add(dl);
  var lamp=new T.PointLight(0xffd29a,0.9,3,1.4);lamp.position.set(0,0.5,0.5);scene.add(lamp);
  var std=function(o){return new T.MeshStandardMaterial(o);};
  /* 임시 선술집(코드로 만든 것). pub.glb 를 받으면 이 묶음을 숨깁니다 */
  var root=scene;env=new T.Group();root.add(env);scene=env;
  /* 벽: 위는 칠한 벽, 아래는 나무 판 */
  var wall=new T.Mesh(new T.PlaneGeometry(7,5),std({map:plasterTexture(),roughness:1}));wall.position.set(0,0.6,-0.06);scene.add(wall);
  var wain=new T.Mesh(new T.PlaneGeometry(7,1.6),std({map:woodTexture(true),roughness:.8}));wain.position.set(0,-1.4,-0.055);scene.add(wain);
  box(7,0.05,0.03,std({color:"#6b4526",roughness:.6}),0,-0.6,-0.045);
  var pool=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({map:glowTexture("rgba(255,196,120,.34)","rgba(255,196,120,0)"),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));pool.position.set(0,0.12,-0.05);scene.add(pool);
  /* 과녁 장: 뒤판 + 테두리 + 열린 문 두 짝(안쪽은 분필 점수판) */
  var wood=std({map:woodTexture(false),roughness:.7}),woodL=std({color:"#7a5230",roughness:.6});
  box(0.64,0.64,0.03,wood,0,0,-0.035);
  box(0.68,0.03,0.07,woodL,0,0.335,-0.02);box(0.68,0.03,0.07,woodL,0,-0.335,-0.02);
  box(0.03,0.64,0.07,woodL,-0.335,0,-0.02);box(0.03,0.64,0.07,woodL,0.335,0,-0.02);
  [1,-1].forEach(function(s,i){
    var piv=new T.Group();piv.position.set(s*0.34,0,0.012);piv.rotation.y=-s*62*Math.PI/180;scene.add(piv);
    box(0.31,0.64,0.018,wood,s*0.155,0,0,piv);
    var ch=new T.Mesh(new T.PlaneGeometry(0.26,0.58),std({map:chalkTexture(i?77:31),roughness:1}));ch.position.set(s*0.155,0,0.0095);piv.add(ch);
  });
  scene=root;
  /* 과녁 */
  var body=new T.Mesh(new T.CylinderGeometry(0.2255,0.2255,0.024,72).rotateX(Math.PI/2),std({color:"#0f0e0c",roughness:.9}));scene.add(body);
  DV._face=new T.Mesh(new T.CircleGeometry(0.2255,72),std({map:boardTexture(),roughness:.95}));DV._face.position.z=FACE-0.0006;scene.add(DV._face);
  scene=env;
  /* 과녁 위 놋쇠 등 */
  var brass=std({color:"#b08a45",metalness:.8,roughness:.35});
  var tube=new T.Mesh(new T.CylinderGeometry(0.014,0.014,0.4,14).rotateZ(Math.PI/2),brass);tube.position.set(0,0.43,0.17);scene.add(tube);
  [-0.12,0.12].forEach(function(x){var a=new T.Mesh(new T.CylinderGeometry(0.004,0.004,0.2,8).rotateX(Math.PI/2),brass);a.position.set(x,0.43,0.07);scene.add(a);});
  var strip=new T.Mesh(new T.PlaneGeometry(0.36,0.012),new T.MeshBasicMaterial({color:"#fff0cf"}));strip.rotation.x=Math.PI/2;strip.position.set(0,0.4155,0.17);scene.add(strip);
  /* 벽등, 액자, 네온, 선반 (넓은 화면에서 보입니다) */
  var halo=glowTexture("rgba(255,214,150,.9)","rgba(255,214,150,0)");
  [-1,1].forEach(function(s){
    box(0.05,0.1,0.05,brass,s*0.98,0.36,-0.03);
    var bulb=new T.Mesh(new T.SphereGeometry(0.04,14,10),new T.MeshBasicMaterial({color:"#ffe3b0"}));bulb.position.set(s*0.98,0.45,0.0);scene.add(bulb);
    var sp=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));sp.scale.set(0.7,0.7,1);sp.position.copy(bulb.position);scene.add(sp);
    box(0.34,0.42,0.025,woodL,s*0.98,-0.12,-0.045);
    var pic=new T.Mesh(new T.PlaneGeometry(0.28,0.36),std({map:pictureTexture(s>0?1:0),roughness:1}));pic.position.set(s*0.98,-0.12,-0.031);scene.add(pic);
  });
  var neon=new T.Mesh(new T.PlaneGeometry(0.62,0.31),new T.MeshBasicMaterial({map:neonTexture(),transparent:true,blending:T.AdditiveBlending,depthWrite:false}));neon.position.set(-1.62,0.42,-0.05);scene.add(neon);
  box(0.9,0.03,0.16,woodL,1.75,0.1,0.02);box(0.9,0.03,0.16,woodL,1.75,-0.28,0.02);
  var cols=["#2e6b4f","#7a3b2a","#c9a44a","#274a6b","#6b2e55","#3f6b2e","#8a5a2a"];
  for(var i=0;i<7;i++)for(var r=0;r<2;r++){
    var hgt=0.16+((i*7+r*3)%5)*0.022,bm=std({color:cols[(i+r*3)%7],roughness:.25,metalness:.1});
    var bt=new T.Mesh(new T.CylinderGeometry(0.026,0.03,hgt,12),bm);bt.position.set(1.38+i*0.125,(r?-0.265:0.115)+hgt/2,0.02);scene.add(bt);
    var nk=new T.Mesh(new T.CylinderGeometry(0.009,0.012,0.06,8),bm);nk.position.set(bt.position.x,bt.position.y+hgt/2+0.03,0.02);scene.add(nk);
  }
  scene=root;
  /* 조준 표시 */
  var mk=function(r0,r1,op){var m=new T.Mesh(new T.RingGeometry(r0,r1,40),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:op,depthTest:false}));m.renderOrder=5;m.visible=false;scene.add(m);return m;};
  aim.ring=mk(0.0075,0.0095,0.95);aim.dot=mk(0,0.0018,1);aim.range=mk(0.0001,0.001,0.16);
}
/* 니트로5에서 만든 그림·모델 끼우기. 하나라도 못 받으면 그 부분만 임시 모양 그대로 둡니다 */
function loadAssets(){
  var tl=new T.TextureLoader();
  tl.load(A+"board/classic.webp",function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;DV._face.material.map=t;DV._face.material.needsUpdate=true;DV.assets.board=true;dirty=true;});
  ["hit","bull"].forEach(function(k){tl.load(A+"fx/"+k+".webp",function(t){t.colorSpace=T.SRGBColorSpace;fxTex[k]=t;});});
  import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js").then(function(m){
    var gl=new m.GLTFLoader();gltf=gl;
    gl.load(A+"dart/classic.glb",function(g){dartTpl=g.scene;DV.assets.dart=true;},undefined,function(){});
    gl.load(A+"room/pub.glb",function(g){
      var b=new T.Box3().setFromObject(g.scene);DV.assets.roomBox=[b.min.x,b.min.y,b.min.z,b.max.x,b.max.y,b.max.z].map(function(v){return Math.round(v*1000)/1000;});
      g.scene.position.z=-0.012-Math.min(0,b.max.z>0.5?0:0);scene.add(g.scene);env.visible=false;DV.assets.room=true;dirty=true;
    },undefined,function(){});
  },function(){});
}
function flash(kind,d){
  var t=fxTex[kind];if(!t)return;
  var sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,blending:T.AdditiveBlending}));
  sp.position.set(d.x/1000,d.y/1000,FACE+0.004);sp.renderOrder=6;scene.add(sp);
  fxs.push({sp:sp,t0:performance.now(),dur:kind==="bull"?600:300,s0:kind==="bull"?0.4:0.6,s1:kind==="bull"?1.4:1.2,size:kind==="bull"?0.16:0.07,hold:kind==="bull"?0.17:0});
}
var fxs=[];
function stepFx(now){
  for(var i=fxs.length-1;i>=0;i--){var f=fxs[i],t=(now-f.t0)/f.dur;
    if(t>=1){scene.remove(f.sp);f.sp.material.dispose();fxs.splice(i,1);continue;}
    var s=f.size*(f.s0+(f.s1-f.s0)*t);f.sp.scale.set(s,s,1);f.sp.material.opacity=t<f.hold?1:1-(t-f.hold)/(1-f.hold);}
}
/* ── 다트 효과: 날아가는 궤적 + 꽂힌 뒤 일렁임. 전부 코드로 만든 빛 알갱이입니다 ──
   up: 알갱이가 떠오르는(+)·가라앉는(-) 빠르기 m/s, jit: 흩어짐, life: 남는 시간 ms, size: 크기 m,
   tail: 날아갈 때 한 장면에 뿌리는 수, rate: 꽂힌 뒤 1초에 뿌리는 수, zap: 번개 줄기, star: 별 모양 */
var FXDEF={
  ember:{col:["#ff7a1a","#ffc24a","#ff3d00"],up:0.13,jit:0.03,life:650,size:0.020,tail:5,rate:10,aura:0.068,flick:3},
  bolt:{col:["#9fd4ff","#ffffff","#5aa0ff"],up:0,jit:0.09,life:260,size:0.014,tail:4,rate:6,aura:0.060,flick:5,zap:true},
  crystal:{col:["#bfeaff","#ffffff","#7fd0ff"],up:-0.05,jit:0.02,life:900,size:0.013,tail:5,rate:7,aura:0.064,flick:1.2,star:true},
  gold_star:{col:["#ffd65a","#fff3b0","#ffb02e"],up:0.015,jit:0.03,life:800,size:0.020,tail:4,rate:6,aura:0.064,flick:1.8,star:true},
  comet:{col:["#8fb8ff","#ffffff","#c59bff"],up:0.02,jit:0.012,life:1100,size:0.024,tail:5,rate:8,aura:0.080,flick:0.8}
};
var parts=[],auras=[],zaps=[],glowTex=null,starTex=null,fxLast=0;
function mkTex(star){
  var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(star?0.12:0.25,"rgba(255,255,255,"+(star?0.5:0.55)+")");g.addColorStop(1,"rgba(255,255,255,0)");
  x.fillStyle=g;x.fillRect(0,0,64,64);
  if(star){x.globalCompositeOperation="lighter";x.strokeStyle="rgba(255,255,255,.95)";x.lineWidth=2.4;x.lineCap="round";
    x.beginPath();x.moveTo(32,3);x.lineTo(32,61);x.moveTo(3,32);x.lineTo(61,32);x.stroke();
    x.lineWidth=1.2;x.beginPath();x.moveTo(17,17);x.lineTo(47,47);x.moveTo(47,17);x.lineTo(17,47);x.stroke();}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function fxSprite(def,op){
  if(!glowTex){glowTex=mkTex(false);starTex=mkTex(true);}
  var sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:def.col[(Math.random()*def.col.length)|0],transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));
  sp.userData.shared=true;sp.renderOrder=7;return sp;
}
function puff(def,x,y,z,spd,big,al){
  if(parts.length>260) return;
  var sp=fxSprite(def,1),a=Math.random()*6.283,r=(spd||def.jit)*(0.3+Math.random());
  sp.position.set(x,y,z);scene.add(sp);
  parts.push({sp:sp,t0:performance.now(),life:def.life*(0.6+Math.random()*0.8),vx:Math.cos(a)*r,vy:Math.sin(a)*r+def.up,vz:(Math.random()-0.3)*0.03,s:def.size*(big||1)*(0.6+Math.random()*0.8),tw:0,al:(al||1)*0.7});  /* 깜빡임 없음 */
}
function zap(def,x,y,z){
  var pts=[],n=5,a=Math.random()*6.283,len=0.03+Math.random()*0.05,px=x,py=y;
  for(var i=0;i<=n;i++){pts.push(new T.Vector3(px,py,z));px+=Math.cos(a)*len/n+(Math.random()-0.5)*0.016;py+=Math.sin(a)*len/n+(Math.random()-0.5)*0.016;}
  var l=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:def.col[(Math.random()*2)|0],transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false}));
  l.renderOrder=8;scene.add(l);zaps.push({l:l,t0:performance.now(),life:90+Math.random()*90});
}
/* 꽂힌 다트에 일렁이는 빛을 답니다 */
function addAura(m){
  return; /* 사용자 요청(12-07): 꽂힌 뒤 효과는 아예 없앰. 아래는 남겨 둔 옛 코드 */
  var def=FXDEF[m.userData.fx];if(!def||m.userData.aura) return;
  var sp=fxSprite({col:[def.col[0]],star:false},0.6);sp.position.set(0,0,0.035);m.add(sp);
  m.userData.aura=true;auras.push({m:m,sp:sp,def:def,acc:0,ph:Math.random()*6});
}
function burst(m,d){return; /* 사용자 요청(12-07): 꽂히는 순간 튀는 빛도 없앰 */var def=FXDEF[m.userData.fx];if(!def)return;for(var i=0;i<16;i++)puff(def,d.x/1000,d.y/1000,FACE+0.012,0.16,1.2);if(def.zap)for(i=0;i<4;i++)zap(def,d.x/1000,d.y/1000,FACE+0.01);}
function stepParts(now){
  var dt=Math.min(0.05,(now-(fxLast||now))/1000);fxLast=now;
  for(var i=parts.length-1;i>=0;i--){var p=parts[i],t=(now-p.t0)/p.life;
    if(t>=1){scene.remove(p.sp);p.sp.material.dispose();parts.splice(i,1);continue;}
    p.sp.position.x+=p.vx*dt;p.sp.position.y+=p.vy*dt;p.sp.position.z+=p.vz*dt;p.vx*=0.94;p.vy=p.vy*0.97;
    var s=p.s*(1-0.55*t);p.sp.scale.set(s,s,1);p.sp.material.opacity=p.al*Math.min(1,t*5)*(1-t)*(p.tw?0.55+0.45*Math.sin(now/1000*p.tw+i):1);}
  for(i=zaps.length-1;i>=0;i--){var z=zaps[i],u=(now-z.t0)/z.life;
    if(u>=1){scene.remove(z.l);z.l.geometry.dispose();z.l.material.dispose();zaps.splice(i,1);continue;}
    z.l.material.opacity=1-u;}
  for(i=0;i<auras.length;i++){var a=auras[i],d=a.def,k=now/1000;
    var w=1; /* 꽂힌 뒤에는 깜빡이지 않습니다(사용자 요청). 빛은 일정하게 */
    var sc=d.aura*w/a.m.scale.x;a.sp.scale.set(sc,sc,1);a.sp.material.opacity=0.4;
    a.acc+=d.rate*dt;
    while(a.acc>=1){a.acc-=1;v3.set((Math.random()-0.5)*0.004,(Math.random()-0.5)*0.004,0.008+Math.random()*0.085);a.m.localToWorld(v3);puff(d,v3.x,v3.y,v3.z,0,1,0.6);parts.length&&(parts[parts.length-1].tw=0);}}
}
/* ── 과녁 효과: 과녁 위에 얇은 빛 막을 한 장 덧씌워 컨셉마다 다르게 움직입니다(셰이더) ── */
var BFX={neon:1,ice:2,night:3,gold:4,aurora:5,vintage:6},bfx=null;
function mkBoardFx(){
  var fs=[
  "uniform float t;uniform int mode;varying vec2 p;",
  "float h21(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}",
  "float ring(float r,float c,float w){float d=(r-c)/w;return exp(-d*d);}",
  /* 반짝이: 칸마다 하나씩, 제각각 깜빡임 */
  "float spark(vec2 q,float n,float dens,float sp){vec2 g=floor(q*n),f=fract(q*n)-.5;float h=h21(g);if(h<1.-dens)return 0.;",
  " vec2 o=(vec2(h21(g+1.7),h21(g+9.3))-.5)*.6;float d=length(f-o);float tw=.5+.5*sin(t*sp*(1.+h*3.)+h*50.);",
  " float c=smoothstep(.16,0.,d)+.6*smoothstep(.45,0.,abs(f.x-o.x)*8.+abs(f.y-o.y))+.6*smoothstep(.45,0.,abs(f.y-o.y)*8.+abs(f.x-o.x));return c*tw*tw;}",
  "void main(){float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x);vec3 c=vec3(0.);",
  " if(mode==1){",                                   /* 네온: 고리를 따라 빛이 돌고, 가운데에서 물결이 퍼짐 */
  "  float o=ring(r,.736,.03),i=ring(r,.457,.03),b=ring(r,0.,.09),e=ring(r,.99,.02);",
  "  c+=vec3(.1,1.,.95)*o*(.35+.65*pow(.5+.5*sin(a*2.-t*2.2),3.));",
  "  c+=vec3(1.,.2,.8)*i*(.35+.65*pow(.5+.5*sin(a*2.+t*2.8),3.));",
  "  c+=vec3(1.,.3,.7)*b*(.6+.4*sin(t*4.))+vec3(.1,.9,1.)*e*(.5+.5*sin(t*1.5));",
  "  c+=vec3(.2,.6,1.)*.22*pow(.5+.5*sin(r*26.-t*3.2),8.)*(1.-r);",
  " }else if(mode==2){",                             /* 얼음: 서리 반짝임 + 차가운 빛이 비스듬히 훑고 지나감 */
  "  c+=vec3(.8,.95,1.)*spark(p,9.,.45,1.6)*1.1+vec3(.7,.9,1.)*spark(p+3.,17.,.3,2.4)*.7;",
  "  float sw=p.x*.7+p.y*.7-mod(t*.45,3.6)+1.8;c+=vec3(.6,.85,1.)*.5*exp(-sw*sw*30.);",
  "  c+=vec3(.5,.8,1.)*.16*ring(r,.99,.06)*(.6+.4*sin(t*1.3+a*3.));",
  " }else if(mode==3){",                             /* 밤하늘: 별이 깜빡이고 별똥별이 지나감 */
  "  c+=vec3(1.,.97,.85)*spark(p,11.,.4,1.2)+vec3(.75,.85,1.)*spark(p+5.,23.,.35,2.)*.7;",
  "  float k=floor(t/3.4),u=fract(t/3.4)*2.6;vec2 s0=vec2(h21(vec2(k,1.))*1.6-.8,.95),dir=normalize(vec2(-.6-h21(vec2(k,2.))*.5,-1.));",
  "  vec2 q=p-(s0+dir*u*1.3);float al=dot(q,dir),pe=abs(dot(q,vec2(-dir.y,dir.x)));",
  "  c+=vec3(.9,.95,1.)*smoothstep(.012,0.,pe)*smoothstep(-.45,0.,al)*step(al,0.)*step(u,1.6)*1.5;",
  " }else if(mode==4){",                             /* 금박: 금빛 윤기가 돌고 반짝이가 튐 */
  "  float sh=pow(max(0.,cos(a-t*.7)),24.)+pow(max(0.,cos(a-t*.7+3.1416)),24.);c+=vec3(1.,.85,.4)*sh*.55*smoothstep(.05,.4,r);",
  "  float sw=p.x*.8-p.y*.6-mod(t*.6,4.2)+2.1;c+=vec3(1.,.92,.6)*.6*exp(-sw*sw*40.);",
  "  c+=vec3(1.,.9,.5)*spark(p,8.,.3,2.2)*.9+vec3(1.,.8,.3)*.25*ring(r,.99,.03)*(.6+.4*sin(t*2.));",
  " }else if(mode==5){",                             /* 오로라: 빛의 띠가 물결치며 흐름 */
  "  for(int n=0;n<3;n++){float fn=float(n);float y=p.y-(.5-fn*.45)-.16*sin(p.x*2.6+t*(.5+fn*.17)+fn*2.)-.07*sin(p.x*6.1-t*.8+fn);",
  "   float band=exp(-y*y*26.)*(.55+.45*sin(p.x*9.+t*1.3+fn*3.));float curt=.6+.4*sin(p.x*30.+t*2.+fn);",
  "   c+=mix(vec3(.15,1.,.55),vec3(.6,.3,1.),.5+.5*sin(t*.4+fn*2.1+p.x*1.5))*band*curt*.6;}",
  "  c+=vec3(.9,1.,.95)*spark(p+2.,19.,.25,1.5)*.5;",
  " }else if(mode==6){",                             /* 옛날 선술집: 촛불처럼 따뜻한 빛이 흔들림 */
  "  float fl=.5+.25*sin(t*7.3)+.15*sin(t*13.1+1.)+.1*sin(t*23.7);vec2 q=p-vec2(-.35,.45);c+=vec3(1.,.6,.25)*.2*fl*exp(-dot(q,q)*1.6);",
  " }",
  " gl_FragColor=vec4(c,1.);}"].join("\n");
  var m=new T.ShaderMaterial({uniforms:{t:{value:0},mode:{value:0}},vertexShader:"varying vec2 p;void main(){p=position.xy/0.2255;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:fs,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  bfx=new T.Mesh(new T.CircleGeometry(0.2255,72),m);bfx.position.z=FACE+0.0004;bfx.visible=false;bfx.userData.t0=performance.now();scene.add(bfx);
}
function setBoardFx(k){if(!bfx)mkBoardFx();var md=NOFX?0:(BFX[k]||0);bfx.material.uniforms.mode.value=md;bfx.visible=md>0;dirty=true;}
function dartMesh(color){
  if(dartTpl){
    var w=new T.Group(),c=dartTpl.clone(true);
    c.traverse(function(o){if(o.isMesh){o.userData.shared=true;if(o.material&&o.material.name==="tint"){o.material=o.material.clone();o.material.color.set(color);o.material.side=T.DoubleSide;o.material.alphaTest=0.5;}}});
    c.position.z=-0.006;w.add(c);w.scale.setScalar(1.6);w.userData.fx=DV.assets.dartKey||"";return w;
  }
  var g=new T.Group(),steel=new T.MeshStandardMaterial({color:SKIN.dart.tip,metalness:.9,roughness:.25}),
      brass=new T.MeshStandardMaterial({color:SKIN.dart.barrel,metalness:.8,roughness:.35}),
      col=new T.MeshStandardMaterial({color:color,roughness:.6,side:T.DoubleSide});
  function cyl(rt,rb,len,z,mat,seg){var m=new T.Mesh(new T.CylinderGeometry(rt,rb,len,seg||10).rotateX(Math.PI/2),mat);m.position.z=z+len/2;g.add(m);}
  cyl(0.0011,0.0002,0.032,-0.006,steel);
  cyl(0.0034,0.0030,0.014,0.026,brass,12);cyl(0.0027,0.0034,0.004,0.040,steel,12);cyl(0.0034,0.0034,0.018,0.044,brass,12);cyl(0.0020,0.0034,0.010,0.062,brass,12);
  cyl(0.0015,0.0017,0.040,0.072,col,8);
  var v=new Float32Array([0,0,0.100, 0.018,0,0.114, 0.018,0,0.138, 0,0,0.146]);
  for(var i=0;i<4;i++){var ge=new T.BufferGeometry();ge.setAttribute("position",new T.BufferAttribute(v,3));ge.setIndex([0,1,2,0,2,3]);ge.computeVertexNormals();var f=new T.Mesh(ge,col);f.rotation.z=i*Math.PI/2+Math.PI/4;g.add(f);}
  g.scale.setScalar(1.6);return g;
}
function project(x,y){v3.set(x/1000,y/1000,FACE).project(cam);return {x:(v3.x+1)/2*W,y:(1-v3.y)/2*H};}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));ren.setSize(W,H,false);
  var avail=Math.max(120,H-pad.top-pad.bot),S=Math.min(W*0.97,avail)*((W>=700&&H>=600)?0.8:1),tan=Math.tan(FOV*Math.PI/360);
  var d=2*RB*H/(2*tan*S)*1.02,yc=pad.top+avail/2;
  cam.aspect=W/H;cam.clearViewOffset();
  cam.position.set(d*Math.sin(YAW)*Math.cos(PITCH),-d*Math.sin(PITCH),d*Math.cos(YAW)*Math.cos(PITCH));cam.lookAt(0,0,0);
  cam.updateProjectionMatrix();cam.updateMatrixWorld();
  /* 과녁 가운데가 위아래 띠 사이 한가운데(yc)에 오도록 화면을 밉니다 */
  var s=H/2-yc;
  cam.setViewOffset(W,H,0,s,W,H);cam.updateProjectionMatrix();
  if(Math.abs(project(0,0).y-yc)>2){cam.setViewOffset(W,H,0,-s,W,H);cam.updateProjectionMatrix();}
  dirty=true;
}
/* 화면 점 → 과녁 좌표(mm) */
function toBoard(cx,cy){
  var r=cv.getBoundingClientRect();
  ray.setFromCamera({x:((cx-r.left)/W)*2-1,y:-((cy-r.top)/H)*2+1},cam);
  var p=ray.ray.intersectPlane(plane,v3);
  return p?{x:p.x*1000,y:p.y*1000}:{x:9999,y:9999};
}
function wob(t){
  return {x:WOB*(0.62*Math.sin(t*5.3)+0.38*Math.sin(t*8.9+1.3)), y:WOB*(0.62*Math.sin(t*4.1+0.7)+0.38*Math.sin(t*9.7))};
}
function aimPoint(){var w=wob((performance.now()-aim.t0)/1000);return {x:aim.x+w.x,y:aim.y+w.y};}
function setAimFrom(e){var p=toBoard(e.clientX,e.clientY-(aim.touch?64:0));aim.x=p.x;aim.y=p.y;}
/* 조작 두 가지. flick(기본): 먼저 눌러서 노릴 곳을 찍고, 그다음 위로 튕겨서 던집니다.
   튕기는 빠르기 = 높낮이(알맞으면 찍은 곳, 약하면 아래, 세면 위), 튕기는 방향 = 좌우.
   hold(검사용 ?aim=hold): 누른 채 겨누고 떼면 던지는 옛 방식 */
function clampN(v,a,b){return v<a?a:v>b?b:v;}
function setMark(cx,cy,off){var p=toBoard(cx,cy-(off?64:0));var r=Math.sqrt(p.x*p.x+p.y*p.y);if(r>260){p.x*=260/r;p.y*=260/r;}aim.x=p.x;aim.y=p.y;aim.set=true;}
function onDown(e){
  if(!aim.on||aim.active) return;
  aim.touch=e.pointerType==="touch";aim.active=true;aim.pid=e.pointerId;aim.t0=performance.now();
  if(MODE==="hold") setAimFrom(e);
  else{
    aim.fresh=!aim.set;aim.g0={x:e.clientX,y:e.clientY};aim.sm=[{t:aim.t0,x:e.clientX,y:e.clientY}];
    if(aim.fresh){setMark(e.clientX,e.clientY,false);if(DV.onAim)DV.onAim();}
  }
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();dirty=true;if(MODE==="hold"&&DV.onAim)DV.onAim();
}
function onMove(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  if(MODE==="hold"){setAimFrom(e);dirty=true;return;}
  var now=performance.now();aim.sm.push({t:now,x:e.clientX,y:e.clientY});
  while(aim.sm.length>2&&now-aim.sm[0].t>140)aim.sm.shift();
  if(aim.fresh){var far=Math.abs(e.clientX-aim.g0.x)+Math.abs(e.clientY-aim.g0.y)>10;if(far){setMark(e.clientX,e.clientY,aim.touch);dirty=true;}}
}
function onUp(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  if(MODE==="hold"){
    setAimFrom(e);var p=aimPoint();aim.active=false;dirty=true;
    if(aim.cb) aim.cb(Math.round(p.x*10)/10,Math.round(p.y*10)/10);
    return;
  }
  aim.active=false;dirty=true;
  if(aim.fresh) return;                     /* 처음 누른 것은 노릴 곳 찍기 */
  var now=performance.now();aim.sm.push({t:now,x:e.clientX,y:e.clientY});
  while(aim.sm.length>2&&now-aim.sm[0].t>140)aim.sm.shift();
  var a=aim.sm[0],b=aim.sm[aim.sm.length-1],dt=Math.max(8,b.t-a.t),up=a.y-b.y,dx=b.x-a.x;
  var rise=aim.g0.y-e.clientY,move=Math.abs(e.clientX-aim.g0.x)+Math.abs(rise);
  if(rise>=Math.max(32,H*0.045)&&up>0&&up/dt>=0.22){
    var pw=(up/dt)/H*1000/FL.v0,side=dx/Math.max(1,up);
    var x=aim.x+clampN(side*FL.kx,-220,220),y=aim.y+clampN((pw-1)*FL.ky,-240,240);
    DV.last={pw:pw,side:side};
    if(aim.cb) aim.cb(Math.round(x*10)/10,Math.round(y*10)/10);
    return;
  }
  /* 튕긴 게 아니면 노릴 곳을 옮깁니다 */
  setMark(e.clientX,e.clientY,aim.touch&&move>10);if(DV.onAim)DV.onAim();
}
function onCancel(e){if(aim.active&&e.pointerId===aim.pid){aim.active=false;dirty=true;}}

function zOf(x,y){var r=Math.sqrt(x*x+y*y);return r>330?-0.05:r>226?-0.018:FACE;}
function place(m,d){m.position.set(d.x/1000,d.y/1000,zOf(d.x,d.y));m.rotation.set(d.rx,d.ry,0);}
function addDart(d,animate){
  if(d.x==null||shown.has(d.key)) return;
  var m=dartMesh(d.color),h=Math.abs(Math.round(d.x*7+d.y*13));
  d=Object.assign({rx:0.3+(h%12)/100,ry:((h%25)-12)/100},d);
  scene.add(m);shown.set(d.key,m);
  if(animate){
    var a={m:m,d:d,t0:performance.now(),dur:300,sx:cam.position.x*0.75+d.x/1000*0.25,sy:cam.position.y-0.08,sz:cam.position.z-0.3};
    a.ry0=Math.atan2(a.sx-d.x/1000,a.sz);anims.push(a);stepAnim(a,a.t0);
  }else{place(m,d);addAura(m);}
  dirty=true;
}
function stepAnim(a,now){
  var t=Math.min(1,(now-a.t0)/a.dur),e=t*t*(3-2*t),d=a.d;
  a.m.position.set(a.sx+(d.x/1000-a.sx)*e,a.sy+(d.y/1000-a.sy)*e+0.035*Math.sin(Math.PI*t),a.sz+(zOf(d.x,d.y)-a.sz)*t);
  a.m.rotation.set(-0.22+(d.rx+0.22)*e,a.ry0+(d.ry-a.ry0)*e,0);
  var fd=FXDEF[a.m.userData.fx];
  /* 카메라 바로 앞에서는 알갱이가 화면을 덮으므로, 과녁에 가까워진 뒤부터 뿌립니다 */
  if(fd&&t>0.45){var q=a.m.position,o=a.lp||q.clone();for(var k=0;k<fd.tail;k++){var f=Math.random();puff(fd,o.x+(q.x-o.x)*f,o.y+(q.y-o.y)*f,o.z+(q.z-o.z)*f+0.03,0.01,0.5+0.9*t);}a.lp=q.clone();}
  if(t>=1){place(a.m,d);burst(a.m,d);addAura(a.m);var rr=Math.sqrt(d.x*d.x+d.y*d.y);if(rr<=170)flash(rr<=15.9?"bull":"hit",d);if(DV.onLand)DV.onLand(d);return true;}
  return false;
}
function clearAll(){shown.forEach(function(m){scene.remove(m);m.traverse(function(o){if(o.userData.shared){if(o.material&&o.material.name==="tint")o.material.dispose();return;}if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});});shown.clear();anims.length=0;auras.forEach(function(a){a.sp.material.dispose();});auras.length=0;parts.forEach(function(p){scene.remove(p.sp);p.sp.material.dispose();});parts.length=0;dirty=true;}
function applySync(owner,darts){
  if(owner!==shownOwner){clearAll();shownOwner=owner;}
  for(var i=0;i<darts.length;i++) addDart(darts[i],true);
}
function frame(now){
  requestAnimationFrame(frame);
  if(pendOwner!==null&&now>=clearAt){var o=pendOwner,d=pendDarts;pendOwner=null;pendDarts=null;applySync(o,d);}
  if(anims.length){for(var i=anims.length-1;i>=0;i--)if(stepAnim(anims[i],now))anims.splice(i,1);dirty=true;}
  if(fxs.length){stepFx(now);dirty=true;}
  if(bfx&&bfx.visible){bfx.material.uniforms.t.value=(now-bfx.userData.t0)/1000;dirty=true;}
  if(parts.length||auras.length||zaps.length){stepParts(now);dirty=true;}else fxLast=0;
  var on=aim.on&&(MODE==="hold"?aim.active:aim.set),rg=on&&MODE==="hold";
  if(on){
    var p=MODE==="hold"?aimPoint():{x:aim.x,y:aim.y};
    aim.ring.position.set(p.x/1000,p.y/1000,FACE+0.003);aim.dot.position.copy(aim.ring.position);
    if(rg){aim.range.position.set(aim.x/1000,aim.y/1000,FACE+0.002);aim.range.scale.setScalar(WOB);}
    if(MODE==="hold")dirty=true;
  }
  if(aim.ring.visible!==on||aim.range.visible!==rg){aim.ring.visible=aim.dot.visible=on;aim.range.visible=rg;dirty=true;}
  if(dirty){dirty=false;ren.render(scene,cam);DV.frames++;}
}
var DV={
  frames:0,onLand:null,onAim:null,_face:null,assets:{},
  init:function(canvasEl){
    cv=canvasEl;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
      ren.outputColorSpace=T.SRGBColorSpace;
      ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,0,1),-FACE);v3=new T.Vector3();
      var qs=new URLSearchParams(location.search),w=+qs.get("wob");if(w>0)WOB=w;
      if(qs.get("aim")==="hold")MODE="hold";NOFX=qs.has("nofx");
      var fq=(qs.get("flick")||"").split(",").map(Number);if(fq[0]>0)FL.v0=fq[0];if(fq[1]>0)FL.ky=fq[1];if(fq[2]>0)FL.kx=fq[2];
      build();layout();if(!new URLSearchParams(location.search).has("noassets"))loadAssets();
      cv.addEventListener("pointerdown",onDown);cv.addEventListener("pointermove",onMove);
      cv.addEventListener("pointerup",onUp);cv.addEventListener("pointercancel",onCancel);
      window.addEventListener("resize",layout);
      requestAnimationFrame(frame);
    });
  },
  setPad:function(top,bot){pad.top=top;pad.bot=bot;if(ren)layout();},
  /* 내 차례에만 조준 켜기. cb(x,y) 는 놓는 순간 한 번 */
  setAim:function(on,color,cb){aim.on=!!on;aim.cb=cb||null;if(!on)aim.active=false;if(color&&aim.ring){aim.ring.material.color.set(color);}dirty=true;},
  /* 지금 보여 줄 차례(owner)와 그 차례의 다트 [{key,x,y,color}]. 새 차례가 비어 있으면 앞 차례 다트를 잠깐 더 보여 줍니다 */
  sync:function(owner,darts){
    if(!ren) return;
    if(owner===shownOwner||darts.length){pendOwner=null;applySync(owner,darts);return;}
    if(pendOwner!==owner){pendOwner=owner;clearAt=performance.now()+1300;}
    pendDarts=darts;
  },
  /* 내가 던진 다트는 방장 답을 기다리지 않고 바로 날립니다 */
  addOwn:function(owner,d){if(!ren)return;pendOwner=null;if(owner!==shownOwner){clearAll();shownOwner=owner;}addDart(d,true);},
  reset:function(){if(!ren)return;pendOwner=null;clearAll();shownOwner=null;aim.set=false;},
  /* 꾸미기 파일 바꿔 끼우기 (둘러보기·장착). 끝나면 cb() */
  setBoard:function(k,cb){new T.TextureLoader().load(A+"board/"+k+".webp",function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;var o=DV._face.material.map;DV._face.material.map=t;DV._face.material.needsUpdate=true;if(o)o.dispose();DV.assets.boardKey=k;setBoardFx(k);dirty=true;if(cb)cb();});},
  setDart:function(k,cb){if(!gltf)return;gltf.load(A+"dart/"+k+".glb",function(g){dartTpl=g.scene;DV.assets.dartKey=k;if(cb)cb();},undefined,function(){});},
  mode:function(){return MODE;},flick:function(){return FL;},marked:function(){return aim.set?{x:aim.x,y:aim.y}:null;},last:null,
  aiming:function(){return aim.active;},
  /* 꾸미기 바꿔 끼우기: {board:{...}, dart:{...}} 중 준 것만 */
  setSkin:function(s){
    if(s&&s.board)Object.assign(SKIN.board,s.board);if(s&&s.dart)Object.assign(SKIN.dart,s.dart);
    if(ren&&DV._face){DV._face.material.map.dispose();DV._face.material.map=boardTexture();DV._face.material.needsUpdate=true;dirty=true;}
  },
  /* 검사용: 과녁 좌표(mm) → 화면 점 */
  toScreen:function(x,y){var r=cv.getBoundingClientRect(),p=project(x,y);return {x:r.left+p.x,y:r.top+p.y};},
  wobble:function(){return WOB;}
};
DV._fx=function(){var ws=new T.Vector3(),wp=new T.Vector3();return {parts:parts.length,big:parts.map(function(p){return +p.sp.scale.x.toFixed(3);}).sort().slice(-3),near:parts.map(function(p){return +p.sp.position.z.toFixed(2);}).sort().slice(-3),auras:auras.map(function(a){a.sp.getWorldScale(ws);a.sp.getWorldPosition(wp);return [+ws.x.toFixed(3),+wp.z.toFixed(3),+a.sp.material.opacity.toFixed(2)];}),cam:[+cam.position.z.toFixed(2)]};};
window.DV=DV;
})();
