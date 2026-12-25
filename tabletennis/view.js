/* 탁구 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   체육관·탁구대 다리·라켓은 블렌더로 만들어 빛을 구워 넣은 모델(assets/tabletennis/room)을 씁니다. 모델을 못 받으면 코드로 만든 옛 장면 그대로(?noroom 으로 확인).
   탁구대 윗면·네트·공·점수판 숫자는 코드로 그립니다.
   판 좌표 (x, y, z) → 3D (x, y, -z). 내 자리가 1번이면 전체를 반 바퀴 돌려 내 쪽이 늘 가까이 오게 합니다. */
(function(){
"use strict";
var K=window.TT,T=null,ren,scene,cam,cv,W=1,H=1,pad={top:90,bot:60},dirty=true;
var zoneG=null,machG=null;
var root,topMat,lineMat,bodyMat,netMat,ballM,shadowM,pads=[],ring,seat=0,tableK="classic",ray,plane,lastDraw=0,wallMat,floorMat;
var COL=["#e8484a","#2f7de1"];
var A="../assets/tabletennis/",RV="?v=1224-aaa-live";
var oldEnv=[],oldTab=[],room=null,mir=null,RMAT=[],frameMats={},mirBody=null,padTpl=null,woodMat=null,scoreC=null,scoreTex=null,scoreS=[0,0,0,0],envT=null,themed=null,thAt=0,ballMat=null,floorY=0;
var GLOW={lamp:"#fff1d6",sky:"#d5e9ff",exit:"#4fdc86",led:"#ffa53a"};
var TABLES={
  classic:{sur:"#1c4396",mat:"#7c2a25",top:"#1f5fa8",ln:"#ffffff",body:"#1b2a3a",wall:["#2a3b55","#101826"],floor:"#8a5a3a"},
  green:{sur:"#1d6844",mat:"#6a2f2a",top:"#1e6b45",ln:"#ffffff",body:"#1d2b22",wall:["#30483a","#121c16"],floor:"#7a5636"},
  wood:{sur:"#7a4f2a",mat:"#34503c",top:"#b7834c",ln:"#fff7e6",body:"#4a2f1a",wall:["#4a3526","#1c120b"],floor:"#5a3a22",grain:true},
  sakura:{sur:"#c8608c",mat:"#6c3b55",top:"#e98fb0",ln:"#ffffff",body:"#6b3550",wall:["#5a3550","#21101c"],floor:"#9a6a5a"},
  night:{sur:"#16205a",mat:"#1b2146",tint:[.40,.46,.74],sky:"#22386e",lamp:"#93a8dc",top:"#141a3a",ln:"#7fe7ff",body:"#0c0f22",wall:["#141638","#04050f"],floor:"#22243a",glow:true},
  gold:{sur:"#2a2248",mat:"#4a1c28",tint:[1,.93,.80],top:"#1d2440",ln:"#ffd766",body:"#5a4210",wall:["#3a2c12","#120c04"],floor:"#5a4a2a",gold:true}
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
  var d=TABLES[k]||TABLES.classic,w=300,h=540,c=canvas(w*2,h*2),x=c.getContext("2d"),r=rng(9),i;x.scale(2,2);
  x.fillStyle=d.top;x.fillRect(0,0,w,h);
  if(d.grain)for(i=0;i<90;i++){x.strokeStyle="rgba("+(r()<.5?"90,50,20":"255,230,190")+","+(.06+r()*.08)+")";x.lineWidth=1+r()*2;var gy=r()*h;x.beginPath();x.moveTo(0,gy);x.bezierCurveTo(w*.3,gy+r()*12-6,w*.7,gy+r()*12-6,w,gy);x.stroke();}
  if(d.gold)for(i=0;i<120;i++){x.fillStyle="rgba(255,215,102,"+(.1+r()*.3)+")";x.beginPath();x.arc(r()*w,r()*h,.6+r()*1.2,0,7);x.fill();}
  var g=x.createRadialGradient(w/2,h/2,10,w/2,h/2,h*.7);g.addColorStop(0,"rgba(255,255,255,.08)");g.addColorStop(1,"rgba(0,0,0,.12)");x.fillStyle=g;x.fillRect(0,0,w,h);
  if(d.glow){x.shadowColor=d.ln;x.shadowBlur=10;}
  x.strokeStyle=d.ln;x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);x.lineWidth=2.5;x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.stroke();
  return tex(c);
}
/* 네트: 가는 그물코. 멀리서는 반쯤 비치는 천처럼 보임 */
function netTex(){
  var c=canvas(64,64),x=c.getContext("2d");x.clearRect(0,0,64,64);x.fillStyle="rgba(235,240,245,.16)";x.fillRect(0,0,64,64);
  x.strokeStyle="rgba(255,255,255,.95)";x.lineWidth=7;x.beginPath();x.moveTo(0,0);x.lineTo(64,0);x.moveTo(0,64);x.lineTo(64,64);x.moveTo(0,0);x.lineTo(0,64);x.moveTo(64,0);x.lineTo(64,64);x.stroke();
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set((K.HW*2+.305)/.019,K.NH/.019);return t;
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
  var wall0=new T.Mesh(new T.CylinderGeometry(16,16,14,32,1,true),wallMat);scene.add(wall0);oldEnv.push(wall0);
  floorMat=new T.MeshStandardMaterial({map:floorTex("classic"),roughness:.7});
  var floor=new T.Mesh(new T.PlaneGeometry(40,40),floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=K.FLOOR;floor.receiveShadow=true;scene.add(floor);oldEnv.push(floor);
  root=new T.Group();scene.add(root);
  /* 둘레 칸막이 */
  var bar=new T.MeshStandardMaterial({color:0x22355a,roughness:.6});
  [[-3.2,0,.02,7.6],[3.2,0,.02,7.6],[0,-4.6,6.4,.02],[0,4.6,6.4,.02]].forEach(function(a){var m=new T.Mesh(new T.BoxGeometry(a[2]||.04,.62,a[3]||.04),bar);m.position.set(a[0],K.FLOOR+.31,a[1]);root.add(m);oldTab.push(m);});
  var HW=K.HW,HL=K.HL;
  topMat=new T.MeshStandardMaterial({map:topTex("classic"),roughness:.5});
  var top=new T.Mesh(new T.BoxGeometry(HW*2,.025,HL*2),[null,null,topMat,null,null,null].map(function(m){return m||(bodyMat=bodyMat||new T.MeshStandardMaterial({color:0x1b2a3a,roughness:.6}));}));
  top.position.y=-.0125;top.castShadow=true;top.receiveShadow=true;root.add(top);root.userData.top=top;
  /* 다리 */
  var leg=new T.MeshStandardMaterial({color:0x2c2f36,roughness:.5,metalness:.4});
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(a){var m=new T.Mesh(new T.BoxGeometry(.05,.73,.05),leg);m.position.set(a[0]*(HW-.12),K.FLOOR+.365,a[1]*(HL-.25));m.castShadow=true;root.add(m);oldTab.push(m);});
  var under=new T.Mesh(new T.BoxGeometry(HW*1.6,.06,.05),leg);under.position.set(0,-.25,0);root.add(under);oldTab.push(under);
  /* 네트 */
  netMat=new T.MeshBasicMaterial({map:netTex(),color:0xe9edf2,transparent:true,depthWrite:false,side:T.DoubleSide});
  var net=new T.Mesh(new T.PlaneGeometry(HW*2+.3,K.NH),netMat);net.position.y=K.NH/2;root.add(net);
  var tape=new T.Mesh(new T.BoxGeometry(HW*2+.3,.015,.005),new T.MeshStandardMaterial({color:0xffffff,roughness:.8}));tape.position.y=K.NH-.0075;root.add(tape);
  [-1,1].forEach(function(s){var post=new T.Mesh(new T.CylinderGeometry(.012,.012,K.NH+.02,10),leg);post.position.set(s*(HW+.15),K.NH/2,0);root.add(post);oldTab.push(post);});
  lineMat=tape.material;
  /* 공과 그림자 */
  ballMat=new T.MeshStandardMaterial({color:0xfff6e8,roughness:.35,emissive:0x221a10});ballM=new T.Mesh(new T.SphereGeometry(K.R,24,16),ballMat);ballM.castShadow=true;root.add(ballM);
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
  var o={f:f,b:new T.MeshStandardMaterial({color:new T.Color(d.b),roughness:.8}),h:new T.MeshStandardMaterial({color:new T.Color(d.h),roughness:.6,metalness:d.metal?.4:0})};
  if(envT)[o.f,o.b,o.h].forEach(function(m){m.envMap=envT;m.envMapIntensity=d.metal?.9:.35;});
  return o;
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
/* 라켓을 블렌더 모델로 바꿈: 고무·스펀지·나무 판이 층으로 보이고 자루가 둥글게 넓어짐. 옆 테이프는 자리 색 */
function padModel(g,i){
  if(!padTpl||g.userData.model) return;var b=g.userData.blade,m=g.userData.m,p=g.userData.parts;
  while(b.children.length){var c=b.children[0];b.remove(c);c.geometry.dispose();}
  function add(n,mat){var q=new T.Mesh(padTpl[n],mat);q.castShadow=true;b.add(q);return q;}
  p.face=add("p_f",m.f);p.back=add("p_b",m.b);p.handle=add("p_h",m.h);add("p_wood",woodMat);add("p_tape",new T.MeshStandardMaterial({color:new T.Color(COL[i]),roughness:.55}));
  g.userData.model=true;
}
function setPaddle(i,k){
  if(!PADS[k])k="classic";var g=pads[i];if(!g||g.userData.k===k)return;
  var m=padMats(i,k),p=g.userData.parts;p.face.material=m.f;p.back.material=m.b;p.handle.material=m.h;p.handle.material.side=T.FrontSide;
  var o=g.userData.m;o.f.dispose();o.b.dispose();o.h.dispose();g.userData.m=m;g.userData.k=k;dirty=true;
}
function setTable(k){
  if(!TABLES[k])k="classic";tableK=k;var d=TABLES[k];
  if(topMat.map)topMat.map.dispose();topMat.map=topTex(k);topMat.needsUpdate=true;
  bodyMat.color.set(d.body);
  if(wallMat.map)wallMat.map.dispose();wallMat.map=wallTex(k);wallMat.needsUpdate=true;
  if(floorMat.map)floorMat.map.dispose();floorMat.map=floorTex(k);floorMat.needsUpdate=true;
  lineMat.color.set(d.glow?d.ln:"#ffffff");
  roomLook();
  dirty=true;
}
/* ── 체육관 모델 ── */
function loadRoom(){
  if(/[?&]noroom/.test(location.search)) return;
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader();dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);
    var tl=new T.TextureLoader(),LM={},names=["floor","mat","walls","ceil","props"],left=names.length+1,gltf=null,bad=false;
    function one(){if(--left===0&&gltf&&!bad){try{roomReady(gltf,LM);}catch(e){if(window.console)console.warn("room",e);}}}
    function fail(){bad=true;}
    names.forEach(function(n){tl.load(A+"room/lm_"+n+".webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.channel=1;LM[n]=t;one();},undefined,fail);});
    gl.load(A+"room/gym.glb"+RV,function(g){gltf=g;one();},undefined,fail);
  },function(){});
}
/* 비스듬히 볼수록 더 많이 비치는 바닥 */
function fres(m,a,b){
  m.transparent=true;
  m.onBeforeCompile=function(sh){
    sh.vertexShader="varying vec3 vWp;\n"+sh.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader="varying vec3 vWp;\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nvec3 vd=normalize(cameraPosition-vWp);diffuseColor.a*=mix("+a.toFixed(3)+","+b.toFixed(3)+",pow(1.-abs(vd.y),3.));");
  };
  m.customProgramCacheKey=function(){return "ttfl"+a+"_"+b;};m.needsUpdate=true;
}
function roomReady(g,LM){
  var KQ=2*Math.PI*1.15,cache={},by={},soft=G3GPU.soft;
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(function(o){if(!o.isMesh)return;var n=(o.parent&&o.parent!==g.scene?o.parent.name:o.name).replace(/_\d+$/,"");(by[n]=by[n]||[]).push(o);});
  function conv(m,lm,part){
    var id=m.name+"|"+part;if(cache[id]) return cache[id];var o;
    if(GLOW[m.name]){o=new T.MeshBasicMaterial({color:GLOW[m.name],fog:false});o.userData.glow=m.name;}
    else{o=new T.MeshBasicMaterial({map:m.map||null,color:m.color.clone(),lightMap:lm,lightMapIntensity:KQ,side:T.DoubleSide,fog:false});o.userData.base=o.color.clone();}
    o.name=m.name;RMAT.push(o);return cache[id]=o;
  }
  room=new T.Group();
  ["floor","lines","mat","walls","ceil","props","sky"].forEach(function(n){(by[n]||[]).forEach(function(o){
    o.material=conv(o.material,LM[n==="lines"?"floor":n],n);o.matrixAutoUpdate=false;o.matrix.copy(o.matrixWorld);room.add(o);
    if(n==="floor")o.renderOrder=-3;if(n==="mat")o.renderOrder=-2;if(n==="lines")o.renderOrder=-1;
  });});
  var fm=cache["floor|floor"],mm=cache["mat|mat"];if(mm)mm.userData.base.set("#ffffff");
  /* 마루의 선은 매트 밑으로 비쳐 보이지 않게 매트 자리만 잘라 냄 */
  ["pn","pr"].forEach(function(n){var m=cache[n+"|lines"];if(m){m.clippingPlanes=[new T.Plane(new T.Vector3(-1,0,0),-3.45),new T.Plane(new T.Vector3(1,0,0),-3.45),new T.Plane(new T.Vector3(0,0,-1),-4.95),new T.Plane(new T.Vector3(0,0,1),-4.95)];m.clipIntersection=true;}});ren.localClippingEnabled=true;
  /* 점수판: 게임이 점수를 그림 */
  (by.m_score||[]).forEach(function(o){scoreC=canvas(256,128);scoreTex=tex(scoreC);scoreTex.flipY=false;o.material=new T.MeshBasicMaterial({map:scoreTex,fog:false});o.matrixAutoUpdate=false;o.matrix.copy(o.matrixWorld);room.add(o);});
  /* 탁구대 틀·다리·네트 기둥: 빛은 굽지 않고 게임 빛을 받음 */
  var fr=new T.Group();
  (by.t_frame||[]).forEach(function(o){
    var n=o.material.name,m=frameMats[n]||(frameMats[n]=new T.MeshStandardMaterial({color:o.material.color.clone(),roughness:n==="t_steel"?.38:.6,metalness:soft?0:n==="t_steel"?.7:n==="t_body"?.25:0}));
    o.material=m;o.castShadow=true;o.receiveShadow=true;fr.add(o);
  });
  root.add(fr);oldTab.forEach(function(q){q.visible=false;});
  /* 라켓 */
  padTpl={};(by.p_pad||[]).forEach(function(o){padTpl[o.material.name]=o.geometry;});
  if(padTpl.p_f&&padTpl.p_b&&padTpl.p_h&&padTpl.p_wood&&padTpl.p_tape){woodMat=new T.MeshStandardMaterial({color:0xd8b98c,roughness:.55});pads.forEach(padModel);}else padTpl=null;
  scene.add(room);floorY=.009;
  if(!soft){
    /* 바닥에 비친 모습: 체육관과 탁구대를 위아래로 뒤집어 바닥 밑에 두고, 바닥을 살짝 비치게 함 */
    ren.localClippingEnabled=true;var cp=[new T.Plane(new T.Vector3(0,-1,0),K.FLOOR)],mc={};
    mir=new T.Group();mir.scale.y=-1;mir.position.y=2*K.FLOOR;
    ["walls","ceil","props","sky"].forEach(function(n){(by[n]||[]).forEach(function(o){
      var id=o.material.uuid,c=mc[id];if(!c){c=mc[id]=o.material.clone();c.clippingPlanes=cp;c.userData=o.material.userData;c.name=o.material.name;RMAT.push(c);}
      var q=new T.Mesh(o.geometry,c);q.matrixAutoUpdate=false;q.matrix.copy(o.matrix);mir.add(q);
    });});
    /* 탁구대 밑면은 그늘이라 어둡게만 비침 */
    mirBody=new T.MeshBasicMaterial({color:0x0b0e13,clippingPlanes:cp});var mst=new T.MeshBasicMaterial({color:0x1c1e22,clippingPlanes:cp}),mdk=new T.MeshBasicMaterial({color:0x050506,clippingPlanes:cp});
    (by.t_frame||[]).forEach(function(o){var n=o.material===frameMats.t_steel?mst:o.material===frameMats.t_body?mirBody:mdk;mir.add(new T.Mesh(o.geometry,n));});
    var t2=new T.Mesh(root.userData.top.geometry,mirBody);t2.position.copy(root.userData.top.position);mir.add(t2);
    scene.add(mir);
    if(fm){fm.opacity=.88;fres(fm,1.07,.60);}
    if(mm){mm.opacity=.965;fres(mm,1.03,.86);}
    /* 공·라켓·탁구대에 체육관이 은은히 비치게 */
    try{var pm=new T.PMREMGenerator(ren);mir.visible=false;root.visible=false;envT=pm.fromScene(scene,0,.1,40).texture;root.visible=true;mir.visible=true;pm.dispose();
      ballMat.envMap=envT;ballMat.envMapIntensity=.55;ballMat.needsUpdate=true;topMat.envMap=envT;topMat.envMapIntensity=.22;topMat.needsUpdate=true;
      for(var k in frameMats){frameMats[k].envMap=envT;frameMats[k].envMapIntensity=k==="t_steel"?1:.4;frameMats[k].needsUpdate=true;}
      woodMat&&(woodMat.envMap=envT,woodMat.envMapIntensity=.3);
      pads.forEach(function(p){var d=PADS[p.userData.k]||PADS.classic,m=p.userData.m;[m.f,m.b,m.h].forEach(function(q){q.envMap=envT;q.envMapIntensity=d.metal?.9:.35;q.needsUpdate=true;});});
    }catch(e){}
  }
  oldEnv.forEach(function(q){q.visible=false;});
  roomLook();drawScore();roomTick(1e12);dirty=true;TV.room=true;
}
/* 탁구대(상점)마다 칸막이·매트 색과 체육관 밝기를 맞춤 */
function roomLook(){
  if(!room) return;var d=TABLES[tableK]||TABLES.classic,t=d.tint||[1,1,1];
  RMAT.forEach(function(m){
    var g=m.userData.glow;
    if(g){m.color.set(g==="sky"&&d.sky?d.sky:g==="lamp"&&d.lamp?d.lamp:GLOW[g]);return;}
    if(m.name==="sur")m.color.set(d.sur);else if(m.name==="mat")m.color.set(d.mat);else m.color.copy(m.userData.base);
    m.color.r*=t[0];m.color.g*=t[1];m.color.b*=t[2];
  });
  if(frameMats.t_body){frameMats.t_body.color.set(d.body).multiplyScalar(1.5);if(mirBody)mirBody.color.set(d.body).multiplyScalar(.35);}
}
/* 상점 테마(하늘·바닥·소품을 바꾸는 층)를 쓰는 동안은 체육관을 치우고 옛 바닥 위에 탁구대만 둠 */
function roomTick(now){
  if(!room||now-thAt<400) return;thAt=now>1e11?0:now;
  var th=!!(window.G3TH3D&&G3TH3D.key&&G3TH3D.key());
  if(th===themed) return;themed=th;room.visible=!th;if(mir)mir.visible=!th;oldEnv.forEach(function(q){q.visible=th;});floorY=th?.002:.009;dirty=true;
  if(th&&G3TH3D.relayout)setTimeout(function(){try{G3TH3D.relayout();}catch(e){}},0);
}
function drawScore(){
  if(!scoreC) return;var x=scoreC.getContext("2d"),s=scoreS,v=seat===1?[1,0]:[0,1];
  x.fillStyle="#0b0c10";x.fillRect(0,0,256,128);
  v.forEach(function(p,i){
    var X=6+i*124;x.fillStyle=p?"#1d4f9c":"#a92a2d";x.beginPath();x.rect(X,8,120,112);x.fill();x.fillStyle="rgba(0,0,0,.22)";x.fillRect(X,63,120,2);
    x.fillStyle="#ffffff";x.font="bold 86px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(String(Math.min(99,s[p]|0)),X+60,66);
    x.fillStyle="#ffd766";for(var k=0;k<Math.min(3,s[2+p]|0);k++){x.beginPath();x.arc(X+14+k*14,108,4.5,0,7);x.fill();}
  });
  scoreTex.needsUpdate=true;dirty=true;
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
    var over=Math.abs(b.x)<=K.HW&&Math.abs(b.z)<=K.HL,gy=over?.001:K.FLOOR+(floorY||.002),ht=Math.max(0,b.y-gy);
    shadowM.visible=ballM.visible;place(shadowM,b.x,gy,b.z);shadowM.scale.setScalar(1+ht*1.5);shadowM.material.opacity=Math.max(.08,.4-ht*.35);
    for(var i=0;i<2;i++){var p=S.pd[i],g=pads[i];place(g,p.x,p.y,p.z);
      /* 내 쪽을 보는 방향(0번은 +z 를 봄) + 휘두르는 기울기 */
      g.rotation.set(0,(i===0?0:Math.PI),0);g.userData.blade.rotation.set(-(p.tilt||0)*.5,0,(p.side||0)*.35);}
  }
  if(ringT>0){ringT=Math.max(0,ringT-dt*3);ring.scale.setScalar(.03+(1-ringT)*.12);ring.material.opacity=ringT*.6;dirty=true;}
  roomTick(now);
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
      T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      build();layout();loadRoom();
      cv.addEventListener("pointerdown",pdown);cv.addEventListener("pointermove",pmove);cv.addEventListener("pointerup",pup);cv.addEventListener("pointercancel",pup);
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  setSeat:function(s){seat=s===1?1:0;if(root){root.rotation.y=seat?Math.PI:0;dirty=true;}drawScore();},
  /* 심판석 점수판: 자리별 점수와 이긴 게임 수 */
  score:function(a,b,ga,gb){var k=[a|0,b|0,ga|0,gb|0];if(k.join()===scoreS.join())return;scoreS=k;drawScore();},
  stat:function(){return {room:!!room,mir:!!mir,env:!!envT,themed:themed,cam:cam?[+cam.position.x.toFixed(2),+cam.position.y.toFixed(2),+cam.position.z.toFixed(2)]:null,calls:ren?ren.info.render.calls:0,tris:ren?ren.info.render.triangles:0};},
  setTable:function(k){if(ren&&k!==tableK)setTable(k);},
  setPaddle:function(i,k){if(ren)setPaddle(i,k);},
  demo:function(on){demo=!!on;if(on){TV.idle=true;TV.setSeat(0);demoS=null;}dirty=true;},
  show:function(st){S=st;dirty=true;},
  hit:function(x,y,z,c){if(!ren)return;place(ring,x,y,z);ring.rotation.set(0,0,0);ring.material.color.set(c||"#ffffff");ringT=1;},
  /* 연습·도전: 상대 쪽 탁구대 위의 과녁. list = [{r:[x0,x1,z0,z1], s:0 꺼짐·1 켜짐·2 맞음}] 또는 null */
  zones:function(list){
    if(!ren)return;if(!zoneG){zoneG=new T.Group();root.add(zoneG);}
    list=list||[];
    while(zoneG.children.length<list.length){var m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.x=-Math.PI/2;m.renderOrder=3;
      var e=new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1,1)),new T.LineBasicMaterial({transparent:true}));m.add(e);zoneG.add(m);}
    zoneG.children.forEach(function(m,i){var z=list[i];m.visible=!!z;if(!z)return;var r=z.r,c=z.s===2?0x7dffa0:0xffd23f;
      m.scale.set(Math.max(.01,r[1]-r[0]-.02),Math.max(.01,r[3]-r[2]-.02),1);place(m,(r[0]+r[1])/2,.004,(r[2]+r[3])/2);
      m.material.color.set(c);m.material.opacity=z.s===2?.5:z.s===1?.34:.08;m.children[0].material.color.set(c);m.children[0].material.opacity=z.s?.95:.3;});
    dirty=true;
  },
  /* 연습·도전: 상대 라켓 대신 공 기계를 세움 */
  machine:function(on){
    if(!ren)return;pads[1].visible=!on;
    if(on&&!machG){
      machG=new T.Group();var dk=new T.MeshStandardMaterial({color:0x2a3038,roughness:.55,metalness:.3}),or=new T.MeshStandardMaterial({color:0xf08a24,roughness:.5}),st=new T.MeshStandardMaterial({color:0x9aa3ad,roughness:.35,metalness:.7}),wh=new T.MeshStandardMaterial({color:0xf4f1e8,roughness:.6});
      function add(g,m,x,y,z){var q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=true;machG.add(q);return q;}
      add(new T.CylinderGeometry(.022,.022,.86,12),st,0,K.FLOOR+.43,0);
      [0,1,2].forEach(function(i){var a=i*2.094,q=add(new T.CylinderGeometry(.012,.012,.42,8),st,Math.sin(a)*.17,K.FLOOR+.06,Math.cos(a)*.17);q.rotation.set(Math.cos(a)*1.25,0,-Math.sin(a)*1.25);});
      add(new T.BoxGeometry(.3,.2,.26),dk,0,.2,0);add(new T.BoxGeometry(.31,.03,.27),or,0,.21,0);
      var nz=add(new T.CylinderGeometry(.034,.04,.16,16),st,0,.27,.16);nz.rotation.x=Math.PI/2-.25;
      var hp=add(new T.CylinderGeometry(.2,.09,.17,20,1,true),dk,0,.385,-.02);hp.material=dk.clone();hp.material.side=T.DoubleSide;
      for(var i=0;i<7;i++)add(new T.SphereGeometry(.02,10,8),i%3?wh:or,Math.sin(i*2.4)*.09,.41+(i%2)*.02,-.02+Math.cos(i*2.4)*.09);
      machG.position.set(0,0,-(K.HL+.34));root.add(machG);
    }
    if(machG)machG.visible=!!on;dirty=true;
  },
  /* 판 좌표 → 화면 위치(CSS px). 설명서 그림을 찍을 때 씀 */
  screen:function(x,y,z){if(!ren)return null;var v=new T.Vector3(x,y,-z);root.localToWorld(v);v.project(cam);var r=cv.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};}
};
})();
