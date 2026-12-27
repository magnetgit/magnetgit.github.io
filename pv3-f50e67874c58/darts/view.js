/* 다트 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   모델·그림은 전부 코드로 직접 만든 도형입니다. 단위: 장면은 m, 바깥과 주고받는 좌표는 mm.
   장소: 밤의 선술집. 과녁이 걸린 기둥 벽은 블렌더 모델(빛을 구움), 뒤쪽 술집은 같은 장면을 그린 그림(assets/darts/room2).
   못 받으면 코드로 만든 옛 벽 그대로. 꾸미기(과녁·다트)는 SKIN 을 바꿔 끼웁니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,ray,plane,v3;
var FACE=0.013, RB=0.235, FOV=30, YAW=8*Math.PI/180, PITCH=6*Math.PI/180;
var pad={top:120,bot:120};
var shown=new Map(), shownOwner=null, clearAt=0, pendOwner=null, pendDarts=null;
var anims=[];
var aim={on:false,active:false,x:0,y:0,t0:0,touch:false,cb:null,ring:null,range:null,dot:null};
var WOB=13;
var NOFX=false,MODE="gauge";
/* 조준·게이지 숫자. 과녁 mm 와 초로만 정해서 휴대폰과 PC 가 똑같습니다(화면 크기·손가락 빠르기와 무관).
   a0→a1: 누른 순간과 오래 누른 뒤의 흔들림 폭(mm), tau: 줄어드는 빠르기(초)
   w: 바늘 빠르기(rad/초), dead: 한가운데로 쳐 주는 폭, err: 바늘이 끝일 때 어긋남(mm), fan: 위아래에서 옆으로 벌어지는 각도(rad) */
var TH={a0:48,a1:22,tau:0.8,w:4.6,dead:0.05,err:150,fan:1.2};
var gltf=null,env=null,A="../assets/darts/",dartTpl=null,fxTex={},RV="?v=3";
var room=null,key=null,camB=null,wireM=null,uDet={value:null},body=null,oldL=[],view="play",homeK=0,calm=false;
try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
function soft(){return !!(window.G3GPU&&G3GPU.soft);}
/* 과녁마다 철사 색 */
var WIRE={classic:"#c4c9d2",vintage:"#b98f4e",wood:"#b9a27c",ice:"#d5ecff",night:"#d8d2a8",neon:"#54e6f2",gold:"#f0c050",aurora:"#7cf0c0"};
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
/* 철사: 고리 여섯 줄과 칸막이 스무 줄을 실제로 도드라진 쇠줄로 만듦 */
function buildWires(){
  var R=window.DARTS.R,g=new T.Group(),i,q=new T.Object3D();wireM=new T.MeshStandardMaterial({color:WIRE.classic,metalness:.9,roughness:.28});
  [R.bull,R.outer,R.t0,R.t1,R.d0,R.d1].forEach(function(r,k){var m=new T.Mesh(new T.TorusGeometry(r/1000,k<2?0.00075:0.00058,6,k<2?48:120),wireM);m.position.z=FACE+0.0002;m.castShadow=false;g.add(m);});
  var im=new T.InstancedMesh(new T.CylinderGeometry(0.00055,0.00055,1,6),wireM,20),r0=R.outer/1000,r1=R.d1/1000+0.0016;
  for(i=0;i<20;i++){var a=(i*18+9)*Math.PI/180,m=(r0+r1)/2;q.position.set(Math.sin(a)*m,Math.cos(a)*m,FACE+0.0003);q.rotation.set(0,0,-a);q.scale.set(1,r1-r0,1);q.updateMatrix();im.setMatrixAt(i,q.matrix);}
  im.frustumCulled=false;g.add(im);
  var band=new T.Mesh(new T.TorusGeometry(0.2243,0.0013,8,120),new T.MeshStandardMaterial({color:"#8d9098",metalness:.9,roughness:.35}));band.position.z=FACE-0.0008;g.add(band);
  scene.add(g);
}
/* 섬유 결: 과녁 그림 위에 사이잘 다발의 오돌토돌한 면을 덧입힘(모든 과녁 공통) */
function sisal(m){
  m.onBeforeCompile=function(sh){
    sh.uniforms.tDet=uDet;
    sh.vertexShader="varying vec2 vBp;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvBp=position.xy;");
    sh.fragmentShader="varying vec2 vBp;uniform sampler2D tDet;\n"+sh.fragmentShader
      .replace("#include <map_fragment>","#include <map_fragment>\nfloat bR=length(vBp);float bK=1.-smoothstep(.1700,.1712,bR);vec3 bD=texture2D(tDet,vBp*25.).rgb;diffuseColor.rgb*=mix(1.,.62+.62*bD.b,bK*.85);")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4((bD.rg-.5)*bK*1.1,0.,0.)).xyz);")
      .replace("#include <aomap_fragment>","reflectedLight.directSpecular*=.3;reflectedLight.indirectSpecular*=.3;\n#include <aomap_fragment>");
  };
  m.needsUpdate=true;
}
/* 꽂혔다 뽑힌 자국. 사람(과녁)마다 따로 기억하고 판을 나가면 지움 */
var marks={},markM=null,markN=0,MK=90;
function mkMarks(){
  var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(31,33,2,32,32,24);
  g.addColorStop(0,"rgba(8,6,4,.95)");g.addColorStop(.30,"rgba(14,10,7,.85)");g.addColorStop(.46,"rgba(120,98,66,.75)");g.addColorStop(.62,"rgba(190,164,118,.35)");g.addColorStop(1,"rgba(190,164,118,0)");
  x.fillStyle=g;x.fillRect(0,0,64,64);
  markM=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,opacity:.8}),MK);markM.count=0;markM.frustumCulled=false;markM.renderOrder=1;markM.position.z=FACE-0.0002;scene.add(markM);
}
function pidOf(owner){return String(owner).split(":")[0];}
function addMark(owner,d){var r=Math.sqrt(d.x*d.x+d.y*d.y);if(r>170||String(owner).indexOf("look")===0)return;var a=marks[pidOf(owner)]=marks[pidOf(owner)]||[];a.push([d.x,d.y]);if(a.length>MK)a.shift();}
function paintMarks(owner){
  if(!markM)mkMarks();var a=marks[pidOf(owner)]||[],q=new T.Object3D();
  a.forEach(function(p,i){var h=Math.abs(Math.sin(p[0]*12.9+p[1]*78.2)),s=0.0040+h*0.0016;q.position.set(p[0]/1000,p[1]/1000,0);q.rotation.z=h*6;q.scale.set(s,s*(1.05+h*.25),1);q.updateMatrix();markM.setMatrixAt(i,q.matrix);});
  markM.count=a.length;markM.instanceMatrix.needsUpdate=true;
}
/* 블렌더 술집: post.glb(기둥 벽)+lm_post(구운 빛), back(뒤쪽 술집 그림), env(쇠에 비치는 술집) */
function loadRoom(gl){
  if(/[?&]noroom/.test(location.search)) return;
  var tl=new T.TextureLoader(),X={},left=4;
  function ok(k,v){X[k]=v;if(--left===0)roomReady(X);}
  function t(k,f){tl.load(A+"room2/"+k+".webp"+RV,function(q){q.colorSpace=T.SRGBColorSpace;if(f)f(q);ok(k,q);},undefined,function(){left=-99;});}
  t("lm_post",function(q){q.flipY=false;q.channel=1;});t("back",function(q){q.anisotropy=4;});t("env",function(q){q.mapping=T.EquirectangularReflectionMapping;});
  gl.load(A+"room2/post.glb"+RV,function(g){ok("g",g);},undefined,function(){left=-99;});
}
function roomReady(X){
  var cache={},flat={lampin:"#fff0d2",chalk:null};
  try{var pm=new T.PMREMGenerator(ren);scene.environment=pm.fromEquirectangular(X.env).texture;pm.dispose();}catch(e){}
  X.g.scene.traverse(function(o){
    if(!o.isMesh) return;var m=o.material,c=cache[m.name];
    if(!c){
      if(flat[m.name]) c=new T.MeshBasicMaterial({color:flat[m.name]});
      else if(m.name==="brass"||m.name==="brassm") c=new T.MeshStandardMaterial({color:m.name==="brass"?"#d8a44e":"#a87c3c",metalness:1,roughness:.3,envMapIntensity:3.2});
      else c=new T.MeshBasicMaterial({map:m.map||null,color:m.color,lightMap:X.lm_post,lightMapIntensity:2*Math.PI});
      if(m.map)m.map.anisotropy=4;c.name=m.name;cache[m.name]=c;
    }
    o.material=c;o.matrixAutoUpdate=false;o.updateMatrix();
  });
  room=new T.Group();room.add(X.g.scene);
  var bk=new T.Mesh(new T.PlaneGeometry(8.4,4.2),new T.MeshBasicMaterial({map:X.back}));bk.position.z=-3;room.add(bk);
  scene.add(room);env.visible=false;scene.background.set("#0b0605");
  /* 빛: 과녁을 비추는 등 하나(다트 그림자), 옆에서 살짝 받치는 빛 하나, 나머지는 술집이 비친 빛 */
  oldL[0].intensity=.50;oldL[0].color.set("#fff4e8");oldL[1].intensity=.60;oldL[1].position.set(1.2,.2,1.4);oldL[1].color.set("#ffd9b0");oldL[2].intensity=.35;
  key=new T.SpotLight(0xfff0dc,7.0,0,.30,.65,1.6);key.position.set(-.34,.86,1.35);key.target.position.set(0,-.02,0);scene.add(key);scene.add(key.target);
  if(!soft()){
    ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.near=.6;key.shadow.camera.far=2.4;key.shadow.bias=-.0006;key.shadow.radius=3;
    var sm=new T.ShadowMaterial({opacity:.5}),a=new T.Mesh(new T.RingGeometry(.2285,.3235,72),sm);a.position.z=.0068;a.receiveShadow=true;room.add(a);
    var b=new T.Mesh(new T.RingGeometry(.3255,.52,72),sm);b.position.z=-.0442;b.receiveShadow=true;room.add(b);
  }
  shown.forEach(shade);DV.assets.room=true;layout();dirty=true;
}
function shade(m){m.traverse(function(o){if(o.isMesh){o.castShadow=true;if(o.material.metalness>.9)o.material.metalness=.94;if(o.material.envMapIntensity!=null)o.material.envMapIntensity=o.material.name==="tint"?.7:o.material.name==="shaft"?1.6:2.4;}});}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#100c0a");
  cam=new T.PerspectiveCamera(FOV,1,0.05,20);
  camB=new T.PerspectiveCamera(FOV,1,0.05,20);
  var am=new T.AmbientLight(0xfff0e0,0.95);scene.add(am);
  var dl=new T.DirectionalLight(0xfff6ea,0.75);dl.position.set(-0.6,1.0,1.6);scene.add(dl);
  var lamp=new T.PointLight(0xffd29a,0.9,3,1.4);lamp.position.set(0,0.5,0.5);scene.add(lamp);oldL=[am,dl,lamp];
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
  body=new T.Mesh(new T.LatheGeometry([[0.2235,FACE-0.0012],[0.2250,FACE-0.0022],[0.2255,FACE-0.0045],[0.2255,-0.045]].map(function(p){return new T.Vector2(p[0],p[1]);}),96).rotateX(Math.PI/2),std({color:"#17161a",roughness:.55,metalness:.3,side:T.DoubleSide}));scene.add(body);
  DV._face=new T.Mesh(new T.CircleGeometry(0.2255,72),std({map:boardTexture(),roughness:.95}));DV._face.position.z=FACE-0.0006;scene.add(DV._face);DV._face.receiveShadow=true;
  buildWires();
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
  tl.load(A+"board/classic.webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;DV._face.material.map=t;DV._face.material.needsUpdate=true;DV.assets.board=true;dirty=true;});
  ["hit","bull"].forEach(function(k){tl.load(A+"fx/"+k+".webp",function(t){t.colorSpace=T.SRGBColorSpace;fxTex[k]=t;});});
  tl.load(A+"board/sisal.webp"+RV,function(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;uDet.value=t;
    tl.load(A+"board/board_n.webp"+RV,function(n){n.anisotropy=4;var m=DV._face.material;m.normalMap=n;m.normalScale.set(1.1,1.1);m.roughness=.92;m.envMapIntensity=.55;sisal(m);dirty=true;});});
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader();dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);gltf=gl;
    gl.load(A+"dart/classic.glb"+RV,function(g){dartTpl=g.scene;DV.assets.dart=true;},undefined,function(){});
    loadRoom(gl);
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
    c.traverse(function(o){if(o.isMesh){o.userData.shared=true;if(o.material&&o.material.name==="tint"){o.material=o.material.clone();o.material.transparent=false;o.material.depthWrite=true;o.material.color.set(color);o.material.side=T.DoubleSide;o.material.alphaTest=0.5;o.material.roughness=.5;}}});if(room)shade(c);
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
function project(x,y){v3.set(x/1000,y/1000,FACE).project(camB);return {x:(v3.x+1)/2*W,y:(1-v3.y)/2*H};}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);
  var avail=Math.max(120,H-pad.top-pad.bot),S=Math.min(W*0.97,avail)*((W>=700&&H>=600)?0.8:1),tan=Math.tan(FOV*Math.PI/360);
  var d=2*RB*H/(2*tan*S)*1.02,yc=pad.top+avail/2;
  camB.aspect=W/H;camB.clearViewOffset();
  camB.position.set(d*Math.sin(YAW)*Math.cos(PITCH),-d*Math.sin(PITCH),d*Math.cos(YAW)*Math.cos(PITCH));camB.lookAt(0,0,0);
  camB.updateProjectionMatrix();camB.updateMatrixWorld();
  /* 과녁 가운데가 위아래 띠 사이 한가운데(yc)에 오도록 화면을 밉니다 */
  offY=H/2-yc;
  camB.setViewOffset(W,H,0,offY,W,H);camB.updateProjectionMatrix();
  if(Math.abs(project(0,0).y-yc)>2){offY=-offY;camB.setViewOffset(W,H,0,offY,W,H);camB.updateProjectionMatrix();}
  camApply(performance.now(),0);
  dirty=true;
}
/* ── 카메라 ── 겨눔·좌표 계산은 늘 camB(제자리)로 하고, 보이는 cam 만 움직입니다.
   내가 던진 다트가 꽂힐 때 그 자리로 부드럽게 다가갔다가 돌아옴(누르면 바로 돌아옴). 첫 화면에서는 술집을 천천히 둘러봄 */
var offY=0,foc={k:0,x:0,y:0,t:-1e9},cP=null,cA=null,cT=null;
var FOC={from:90,to:1250,d:.82};                        /* ms, 다가간 거리 m */
function camApply(now,dt){
  if(!cP){cP=new T.Vector3();cA=new T.Vector3();cT=new T.Vector3();}
  var t=now-foc.t,busy=aim.active||!!aim.lock,want=!calm&&view==="play"&&!busy&&t>FOC.from&&t<FOC.to?1:0,o=foc.k,h=homeK;
  if(rp){want=1;busy=false;foc.x=rp.cx;foc.y=rp.cy;}
  foc.k+=(want-foc.k)*(1-Math.exp(-dt*(busy?20:want?9:6.5)));if(Math.abs(want-foc.k)<.002)foc.k=want;
  var hw=view==="home"&&room?1:0;homeK+=(hw-homeK)*(1-Math.exp(-dt*3.2));if(Math.abs(hw-homeK)<.002)homeK=hw;
  var k=foc.k*foc.k*(3-2*foc.k),g=homeK*homeK*(3-2*homeK);
  cP.copy(camB.position);cA.set(0,0,0);
  if(k>0){var sg=foc.x>0?-1:1;cT.set(foc.x*.92+sg*(rp?.36:.30),foc.y*.92+.10,rp?.98:FOC.d);cP.lerp(cT,k);cT.set(foc.x*.95,foc.y*.95-.012,.05);cA.lerp(cT,k);}
  if(g>0){var s=calm?0:now/1000;cT.set(.30+.34*Math.sin(s*.11),-.03+.04*Math.sin(s*.083),2.40);cP.lerp(cT,g);cT.set(.04*Math.sin(s*.11),-.04,-.4);cA.lerp(cT,g);}
  cam.aspect=W/H;/* 가로로 긴 화면에서는 술집 배경 그림 밖(검은 띠)이 보이지 않게 덜 넓게 봄 */
  var hf=Math.min(FOV+(W<H?16:8),2*Math.atan(.54*H/W)*180/Math.PI);cam.fov=FOV+(hf-FOV)*g;cam.position.copy(cP);cam.lookAt(cA);cam.setViewOffset(W,H,0,offY*(1-g),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  if(foc.k!==o||homeK!==h||(homeK>0&&!calm)||k>0)dirty=true;
}
/* 화면 점 → 과녁 좌표(mm) */
function toBoard(cx,cy){
  var r=cv.getBoundingClientRect();
  ray.setFromCamera({x:((cx-r.left)/W)*2-1,y:-((cy-r.top)/H)*2+1},camB);
  var p=ray.ray.intersectPlane(plane,v3);
  return p?{x:p.x*1000,y:p.y*1000}:{x:9999,y:9999};
}
function wob(t,a){
  return {x:a*(0.62*Math.sin(t*5.3)+0.38*Math.sin(t*8.9+1.3)), y:a*(0.62*Math.sin(t*4.1+0.7)+0.38*Math.sin(t*9.7))};
}
function amp(now){return MODE==="hold"?WOB:TH.a1+(TH.a0-TH.a1)*Math.exp(-(now-aim.t0)/1000/TH.tau);}
function aimPoint(now){var w=wob((now-aim.t0)/1000+(aim.ph||0),amp(now));return {x:aim.x+w.x,y:aim.y+w.y};}
function setAimFrom(e){
  var p=toBoard(e.clientX,e.clientY-(aim.touch?64:0)),r=Math.sqrt(p.x*p.x+p.y*p.y);
  if(MODE!=="hold"&&r>260){p.x*=260/r;p.y*=260/r;}
  aim.x=p.x;aim.y=p.y;
}
/* 조작(휴대폰·PC 똑같음): ① 누른 채 겨눔(누르고 있을수록 흔들림이 줄어듦) → 떼면 겨눈 곳이 정해짐
   ② 힘 게이지의 바늘이 가운데 올 때 화면을 한 번 더 누르면 던짐. 약하면 아래쪽, 세면 위쪽으로 어긋납니다.
   hold(검사용, 시험 방에서만 ?aim=hold): 누른 채 겨누고 떼면 바로 던지는 옛 방식 */
/* 누른 시각은 화면이 그려진 때가 아니라 실제 입력 시각으로 봅니다(기기 빠르기 차이를 줄임) */
function evT(e){var n=performance.now(),t=e.timeStamp;return t>n-100&&t<=n?t:n;}
function needle(now){return -Math.cos((now-aim.gt)/1000*TH.w);}
function gauge(on,k){if(DV.onGauge)DV.onGauge(on,k);}
function cancelAim(){aim.active=false;if(aim.lock){aim.lock=null;gauge(false,0);}dirty=true;}
function fire(x,y){if(aim.cb)aim.cb(Math.round(x*10)/10,Math.round(y*10)/10);}
function onDown(e){
  if(!aim.on||aim.active) return;
  if(e.pointerType==="mouse"&&e.button) return;
  e.preventDefault();
  var now=evT(e);
  if(aim.lock){
    if(now-aim.gt<220) return;                 /* 떼자마자 두 번 눌린 것은 무시 */
    var k=needle(now),q=Math.abs(k)<=TH.dead?0:(k>0?1:-1)*(Math.abs(k)-TH.dead)/(1-TH.dead),l=aim.lock;
    var d=(Math.random()*2-1)*TH.fan;
    cancelAim();DV.last={k:q};fire(l.x+Math.sin(d)*q*TH.err,l.y+Math.cos(d)*q*TH.err);
    return;
  }
  aim.touch=e.pointerType==="touch";aim.active=true;aim.pid=e.pointerId;aim.t0=now;aim.ph=MODE==="hold"?0:Math.random()*60;
  setAimFrom(e);
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  dirty=true;if(DV.onAim)DV.onAim();
}
function onMove(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  setAimFrom(e);dirty=true;
}
function onUp(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  setAimFrom(e);var now=evT(e),p=aimPoint(now);aim.active=false;dirty=true;
  if(MODE==="hold"){fire(p.x,p.y);return;}
  if(now-aim.t0<120) return;                   /* 톡 건드린 것은 조준으로 안 침 */
  aim.lock=p;aim.gt=now;gauge(true,-1);if(DV.onAim)DV.onAim();
}
function onCancel(e){if(aim.active&&e.pointerId===aim.pid){aim.active=false;dirty=true;}}

function zOf(x,y){var r=Math.sqrt(x*x+y*y);if(room)return Math.abs(x)>365&&r>326?0.028:r>326?-0.045:r>227?0.006:FACE;return r>330?-0.05:r>226?-0.018:FACE;}
function place(m,d){m.position.set(d.x/1000,d.y/1000,zOf(d.x,d.y));m.rotation.set(d.rx,d.ry,0);}
/* 느린 다시 보기: 방금 꽂힌 다트들을 뽑아, 가까이서 천천히 한 발씩 다시 던집니다(판에는 영향 없음) */
var rp=null;
function rpStart(list,cb){
  if(calm||!ren||rp||view!=="play") return false;
  var i,m,sx=0,sy=0;
  for(i=0;i<list.length;i++) if(!shown.get(list[i].key)) return false;
  for(i=0;i<list.length;i++){m=shown.get(list[i].key);scene.remove(m);shown.delete(list[i].key);sx+=list[i].x;sy+=list[i].y;}
  vibs.length=0;cancelAim();
  rp={list:list,i:0,next:performance.now()+650,cb:cb,cx:sx/list.length/1000,cy:sy/list.length/1000};dirty=true;return true;
}
function rpStep(now){
  if(rp.i<rp.list.length){if(now>=rp.next){addDart(rp.list[rp.i++],true,1250);rp.next=now+(rp.i<rp.list.length?1650:2300);}}
  else if(now>=rp.next) rpEnd();
  dirty=true;
}
function rpEnd(){
  if(!rp) return;var r=rp;rp=null;
  for(var i=0;i<anims.length;i++){place(anims[i].m,anims[i].d);}anims.length=0;
  for(i=r.i;i<r.list.length;i++) addDart(r.list[i],false);
  if(pendOwner!==null) clearAt=performance.now()+900;
  dirty=true;if(r.cb) r.cb();
}
function addDart(d,animate,dur){
  if(d.x==null||shown.has(d.key)) return;
  var m=dartMesh(d.color),h=Math.abs(Math.round(d.x*7+d.y*13));
  d=Object.assign({rx:0.3+(h%12)/100,ry:((h%25)-12)/100},d);
  m.userData.d=d;scene.add(m);shown.set(d.key,m);
  if(animate){
    var a={m:m,d:d,t0:performance.now(),dur:dur||300,sx:camB.position.x*0.75+d.x/1000*0.25,sy:camB.position.y-0.08,sz:camB.position.z-0.3};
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
  if(t>=1){place(a.m,d);burst(a.m,d);addAura(a.m);var rr=Math.sqrt(d.x*d.x+d.y*d.y);if(rr<=170){if(rr<=15.9)flash("bull",d);if(!calm)dust(d);}if(!calm)vibs.push({m:a.m,d:d,t0:performance.now()});if(DV.onLand)DV.onLand(d);return true;}
  return false;
}
/* 꽂힌 순간: 다트가 부르르 떨다 멎고, 섬유 가루가 조금 떨어짐(빛나지 않음) */
var vibs=[],dusts=[],dustT=null;
function dust(d){
  if(!dustT){var c=canvas(32,32),x=c.getContext("2d"),g=x.createRadialGradient(16,16,0,16,16,15);g.addColorStop(0,"rgba(226,206,164,1)");g.addColorStop(1,"rgba(226,206,164,0)");x.fillStyle=g;x.fillRect(0,0,32,32);dustT=tex(c);}
  for(var i=0;i<9;i++){var sp=new T.Sprite(new T.SpriteMaterial({map:dustT,transparent:true,depthWrite:false,opacity:0})),a=Math.random()*6.283,v=.03+Math.random()*.10;sp.position.set(d.x/1000,d.y/1000,FACE+.004);scene.add(sp);
    dusts.push({sp:sp,t0:performance.now(),life:420+Math.random()*380,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7+.03,vz:.05+Math.random()*.12,s:.0016+Math.random()*.0030});}
}
function stepHit(now,dt){
  for(var i=vibs.length-1;i>=0;i--){var v=vibs[i],t=(now-v.t0)/1000;if(t>.55){v.m.rotation.set(v.d.rx,v.d.ry,0);vibs.splice(i,1);continue;}
    var e=Math.exp(-t*9)*.075;v.m.rotation.set(v.d.rx+e*Math.sin(t*92),v.d.ry+e*.45*Math.sin(t*77+1),0);}
  for(i=dusts.length-1;i>=0;i--){var p=dusts[i],u=(now-p.t0)/p.life;if(u>=1){scene.remove(p.sp);p.sp.material.dispose();dusts.splice(i,1);continue;}
    p.vy-=.55*dt;p.sp.position.x+=p.vx*dt;p.sp.position.y+=p.vy*dt;p.sp.position.z+=p.vz*dt;p.sp.scale.set(p.s*(1+u),p.s*(1+u),1);p.sp.material.opacity=.75*Math.min(1,u*8)*(1-u);}
  dirty=true;
}
function clearAll(){vibs.length=0;shown.forEach(function(m){if(m.userData.d&&shownOwner!==null)addMark(shownOwner,m.userData.d);scene.remove(m);m.traverse(function(o){if(o.userData.shared){if(o.material&&o.material.name==="tint")o.material.dispose();return;}if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});});shown.clear();anims.length=0;auras.forEach(function(a){a.sp.material.dispose();});auras.length=0;parts.forEach(function(p){scene.remove(p.sp);p.sp.material.dispose();});parts.length=0;dirty=true;}
function applySync(owner,darts){
  if(owner!==shownOwner){clearAll();shownOwner=owner;paintMarks(owner);}
  for(var i=0;i<darts.length;i++) addDart(darts[i],true);
}
var fLast=0;
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.06,(now-fLast)/1000)||0;fLast=now;
  if(vibs.length||dusts.length)stepHit(now,dt);
  if(pendOwner!==null&&now>=clearAt){var o=pendOwner,d=pendDarts;pendOwner=null;pendDarts=null;applySync(o,d);}
  if(rp)rpStep(now);
  if(anims.length){for(var i=anims.length-1;i>=0;i--)if(stepAnim(anims[i],now))anims.splice(i,1);dirty=true;}
  if(fxs.length){stepFx(now);dirty=true;}
  if(bfx&&bfx.visible){bfx.material.uniforms.t.value=(now-bfx.userData.t0)/1000;dirty=true;}
  if(parts.length||auras.length||zaps.length){stepParts(now);dirty=true;}else fxLast=0;
  var rg=aim.on&&aim.active,on=rg||!!(aim.on&&aim.lock);
  if(on){
    var p=rg?aimPoint(now):aim.lock;
    aim.ring.position.set(p.x/1000,p.y/1000,FACE+0.003);aim.dot.position.copy(aim.ring.position);
    if(rg){aim.range.position.set(aim.x/1000,aim.y/1000,FACE+0.002);aim.range.scale.setScalar(amp(now));dirty=true;}
    else gauge(true,needle(now));
  }
  if(aim.ring.visible!==on||aim.range.visible!==rg){aim.ring.visible=aim.dot.visible=on;aim.range.visible=rg;dirty=true;}
  camApply(now,dt);
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);DV.frames++;}
}
var DV={
  frames:0,onLand:null,onAim:null,_face:null,assets:{},
  init:function(canvasEl){
    cv=canvasEl;
    return import("three").then(function(m){
      T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);
      ren.outputColorSpace=T.SRGBColorSpace;
      ray=new T.Raycaster();plane=new T.Plane(new T.Vector3(0,0,1),-FACE);v3=new T.Vector3();
      var qs=new URLSearchParams(location.search),w=+qs.get("wob");if(w>0)WOB=w;
      if(qs.get("aim")==="hold"&&(qs.has("nodb")||qs.has("hubns")))MODE="hold";NOFX=qs.has("nofx");
      build();layout();if(!new URLSearchParams(location.search).has("noassets"))loadAssets();
      cv.addEventListener("pointerdown",onDown);cv.addEventListener("pointermove",onMove);
      cv.addEventListener("pointerup",onUp);cv.addEventListener("pointercancel",onCancel);
      window.addEventListener("resize",layout);
      requestAnimationFrame(frame);
    });
  },
  setPad:function(top,bot){pad.top=top;pad.bot=bot;if(ren)layout();},
  /* 내 차례에만 조준 켜기. cb(x,y) 는 놓는 순간 한 번 */
  setAim:function(on,color,cb){aim.on=!!on;aim.cb=cb||null;if(!on)cancelAim();if(color&&aim.ring){aim.ring.material.color.set(color);}dirty=true;},
  /* 지금 보여 줄 차례(owner)와 그 차례의 다트 [{key,x,y,color}]. 새 차례가 비어 있으면 앞 차례 다트를 잠깐 더 보여 줍니다 */
  sync:function(owner,darts){
    if(!ren) return;
    if(rp){pendOwner=owner;pendDarts=darts;clearAt=Infinity;return;}
    if(owner===shownOwner||darts.length){pendOwner=null;applySync(owner,darts);return;}
    if(pendOwner!==owner){pendOwner=owner;clearAt=performance.now()+1300;}
    pendDarts=darts;
  },
  /* 내가 던진 다트는 방장 답을 기다리지 않고 바로 날립니다 */
  addOwn:function(owner,d){if(!ren)return;pendOwner=null;if(owner!==shownOwner){clearAll();shownOwner=owner;paintMarks(owner);}addDart(d,true);foc.t=performance.now();foc.x=d.x/1000;foc.y=d.y/1000;},
  replay:function(list,cb){return rpStart(list,cb);},replaying:function(){return !!rp;},skipReplay:rpEnd,
  reset:function(){if(!ren)return;rp=null;pendOwner=null;shownOwner=null;clearAll();foc.t=-1e9;cancelAim();},
  /* 새 판: 꽂힌 자국 지우기 */
  fresh:function(){marks={};if(markM)markM.count=0;dirty=true;},
  /* 지금 화면: home·room 은 술집 둘러보기, 나머지는 과녁 앞 */
  setView:function(id){view=id==="home"||id==="room"?"home":id;dirty=true;},
  /* 꾸미기 파일 바꿔 끼우기 (둘러보기·장착). 끝나면 cb() */
  setBoard:function(k,cb){new T.TextureLoader().load(A+"board/"+k+".webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;var o=DV._face.material.map;DV._face.material.map=t;DV._face.material.needsUpdate=true;if(o)o.dispose();DV.assets.boardKey=k;if(wireM)wireM.color.set(WIRE[k]||WIRE.classic);setBoardFx(k);dirty=true;if(cb)cb();});},
  setDart:function(k,cb){if(!gltf)return;gltf.load(A+"dart/"+k+".glb"+RV,function(g){dartTpl=g.scene;DV.assets.dartKey=k;if(cb)cb();},undefined,function(){});},
  mode:function(){return MODE;},th:TH,cancelAim:cancelAim,locked:function(){return aim.lock||null;},onGauge:null,last:null,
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
