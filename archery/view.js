/* 바람 양궁: 3D 장면(window.AV). 규칙은 engine.js(AR), 방·화면 연결은 game.js.
   - 양궁장(마루 정자·잔디 사로·과녁대·나무·관리동)은 Blender 로 만들어 빛을 구운 모델(assets/archery/range). 못 받으면 단순한 장면으로 그대로 놀 수 있음(?norange 로 시험).
   - 깃발·바람자루는 바람 값에 맞춰 여기서 흔듦(번쩍임 없음). 활·화살은 모델에서 떼어 꾸미기 색을 입힘.
   - 좌표: x 오른쪽, y 위, 쏘는 사람은 z=1 근처에서 -z 를 봄. 과녁 앞면 z=-50, 가운데 높이 1.3m. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=2,H=2,ok=false,GP=window.G3GPU||{soft:false,ratio:function(){return Math.min(window.devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(){},go:function(){return true;}};
var A=/[?&]noassets/.test(location.search)?null:"../assets/archery/",RV="?v=1225-ar1",ARV="?v=1228-ub4-live",BV="?v=1228-bow1-live";
/* 그래픽 설정: ar-gfx = auto(기본)·hi·mid·lo. 상은 섬세한 궁수 모형, 중·하는 가벼운 모형(_lo). 하는 화면도 덜 촘촘하게 그림.
   자동은 그래픽 가속이 꺼졌으면 하, 손가락으로 쓰는 기기(휴대폰·태블릿)는 중, 그 밖은 상. 시험은 ?gfx=lo */
var QSET=(function(){var q=/[?&]gfx=(\w+)/.exec(location.search);try{q=q?q[1]:localStorage.getItem("ar-gfx");}catch(e){q=null;}return q==="hi"||q==="mid"||q==="lo"?q:"auto";})(),
  DEVM=(function(){try{return matchMedia("(pointer:coarse)").matches||Math.min(screen.width,screen.height)<700;}catch(e){return false;}})(),
  QUAL=QSET!=="auto"?QSET:GP.soft?"lo":DEVM?"mid":"hi",QLO=QUAL==="hi"?"":"_lo",QPR=QUAL==="hi"?2:QUAL==="mid"?1.5:1,QAN=GP.soft||QUAL==="lo"?1:4;
var LN=8,SP=2.5,TZ=-50,TY=1.3,RR=.61,EYE=1.62,CZ=-1.2;
function LX(i){return (i-3.5)*SP;}
var FACES={classic:{n:"기본 과녁",c:["#f4f1e8","#f4f1e8","#23262b","#23262b","#3f8fd8","#3f8fd8","#e0473c","#e0473c","#f6cf3f","#f6cf3f"],l:"#1a1c20"},
  pastel:{n:"파스텔",c:["#fbf6ee","#fbf6ee","#b9b4c9","#b9b4c9","#a9d3ee","#a9d3ee","#f5b3b0","#f5b3b0","#fbe7a0","#fbe7a0"],l:"#7a7590"},
  forest:{n:"숲속",c:["#eef2dc","#eef2dc","#5b6b3a","#5b6b3a","#8fb35a","#8fb35a","#d98a3d","#d98a3d","#f3d86a","#f3d86a"],l:"#33401f"},
  sea:{n:"바닷가",c:["#f2fbfb","#f2fbfb","#1f4e6b","#1f4e6b","#3aa7c4","#3aa7c4","#f08a6b","#f08a6b","#ffe9a8","#ffe9a8"],l:"#123247"},
  night:{n:"밤하늘",c:["#2a2f55","#2a2f55","#1b1e3a","#1b1e3a","#4a58b0","#4a58b0","#a45ad0","#a45ad0","#ffd98a","#ffd98a"],l:"#c9cff5"},
  gold:{n:"황금",c:["#fff8e0","#fff8e0","#5a4420","#5a4420","#c99a3a","#c99a3a","#e8bf55","#e8bf55","#fff0b0","#fff0b0"],l:"#3a2a10"}};
var BOWS={classic:{n:"기본 활",r:"#c8402f",l:"#f2efe6"},forest:{n:"숲속",r:"#3f7a48",l:"#d9c59a"},sea:{n:"바닷가",r:"#2f7fc0",l:"#f4f7fa"},sunset:{n:"노을",r:"#e8843a",l:"#2a2a30"},night:{n:"밤하늘",r:"#5a4bb0",l:"#1c1c26"},gold:{n:"황금",r:"#e3b53e",l:"#fff6dc",m:1}};
var ARROWS={classic:{n:"기본 화살",v:"#f4c63f",s:"#2a2a30"},mint:{n:"박하",v:"#5fd6b0",s:"#e9efe9"},rose:{n:"장미",v:"#f07a9a",s:"#3a2a30"},sky:{n:"하늘",v:"#6db8f2",s:"#f2f4f8"},flame:{n:"불꽃",v:"#f2683a",s:"#2a1a14"},gold:{n:"황금",v:"#ffe08a",s:"#c99a3a"}};
var SEATC=["#e8604c","#f0b429","#2fa58e","#6a6fd8","#d46fb0","#4fb3d9","#9bc53d","#c98a4b"];

var S={mode:"demo",cb:null,lane:3,zoomK:0,zoom:0,pt:0,pb:0,look:{bow:"classic",arrow:"classic",face:"classic"},wind:{sp:1.5,th:.6},lookTab:null};
var lanes=[],flights=[],puffs=[],dyn={},mats={},rangeOK=false,assetCb=[],assetsDone=false,dirty=true,tNow=0;
var bowG=null,bowHolder=null,strLine=null,nockArrow=null,ret=null,flagU=null,simple=null,arrowGeo=null,arrowMats={},faceTex={},sky=null,dispBow=null,dispArrow=null;

function col(c){return new T.Color(c);}
function faceCanvas(k){
  var F=FACES[k]||FACES.classic,c=document.createElement("canvas");c.width=c.height=512;var g=c.getContext("2d"),i,r;
  g.clearRect(0,0,512,512);
  for(i=0;i<10;i++){r=256*(10-i)/10;g.beginPath();g.arc(256,256,r,0,6.2832);g.fillStyle=F.c[i];g.fill();g.lineWidth=i===2?2.2:1.6;g.strokeStyle=i===2||i===3?(k==="night"?F.l:"#e9e6dc"):F.l;g.globalAlpha=.75;g.stroke();g.globalAlpha=1;}
  g.beginPath();g.arc(256,256,12.8,0,6.2832);g.lineWidth=1.4;g.strokeStyle=F.l;g.globalAlpha=.7;g.stroke();g.globalAlpha=1;
  g.fillStyle=F.l;g.fillRect(253,255.3,6,1.4);g.fillRect(255.3,253,1.4,6);
  return c;
}
function faceOf(k){if(!FACES[k])k="classic";if(!faceTex[k]){var t=new T.CanvasTexture(faceCanvas(k));t.colorSpace=T.SRGBColorSpace;t.anisotropy=GP.soft?1:8;faceTex[k]=t;}return faceTex[k];}
function arrowMat(k){
  if(!ARROWS[k])k="classic";if(arrowMats[k])return arrowMats[k];var a=ARROWS[k];
  return arrowMats[k]={shaft:new T.MeshStandardMaterial({color:a.s,roughness:.4}),vane:new T.MeshStandardMaterial({color:a.v,roughness:.6,side:T.DoubleSide,emissive:col(a.v),emissiveIntensity:.25}),nock:new T.MeshStandardMaterial({color:a.v,roughness:.5,emissive:col(a.v),emissiveIntensity:.3}),point:new T.MeshStandardMaterial({color:"#aab0b8",roughness:.3,metalness:.5}),c:a.v};
}
/* 화살 하나(촉이 원점, 깃이 +z). 모델이 오기 전에는 막대 */
function mkArrow(k){
  var m=arrowMat(k),g=new T.Group();g.userData.k=k;
  if(arrowGeo){arrowGeo.forEach(function(p){g.add(new T.Mesh(p.g,m[p.m]||m.shaft));});}
  else{var s=new T.Mesh(simple.shaft,m.shaft);s.rotation.x=Math.PI/2;s.position.z=.38;g.add(s);var v=new T.Mesh(simple.vane,m.vane);v.position.z=.7;g.add(v);}
  return g;
}
function reskin(g,k){if(g.userData.k===k)return;var keep=g.scale.clone(),p=g.position.clone(),q=g.quaternion.clone(),par=g.parent,n=mkArrow(k);n.scale.copy(keep);n.position.copy(p);n.quaternion.copy(q);n.visible=g.visible;n.userData=Object.assign({},g.userData,{k:k});if(par){par.remove(g);par.add(n);}return n;}

/* ── 깃발·바람자루: 바람 방향으로 눕고 세기만큼 펴짐 ── */
var FLAG_VS="uniform vec3 uBase;uniform vec2 uDir;uniform float uSp;uniform float uT;uniform vec3 uSize;attribute vec2 aUV;varying float vS;varying vec2 vU;\n"+
"void main(){float u=aUV.x;float h=clamp(uSp/4.5,.10,1.);vec3 ax=normalize(vec3(uDir.x*h,-(1.-h)*1.05,uDir.y*h));vec3 sd=normalize(vec3(-uDir.y,0.,uDir.x));\n"+
"float wv=sin(u*8.5-uT*(2.4+uSp*.9)+uBase.z*.37)*uSize.z*u*(.35+h);float wy=cos(u*6.-uT*(2.+uSp*.7)+uBase.x)*uSize.z*.45*u*h;\n"+
"vec3 p;if(uSize.y<0.){float r=mix(-uSize.y,-uSize.y*.42,u);float a=aUV.y*6.2832;vec3 n2=normalize(cross(ax,sd));p=uBase+ax*(u*uSize.x)+(sd*cos(a)+n2*sin(a))*r+sd*wv+vec3(0.,wy,0.);vS=.72+.28*sin(a+1.);}\n"+
"else{vec3 up=normalize(cross(sd,ax));p=uBase+ax*(u*uSize.x)+up*((aUV.y-.5)*uSize.y*(1.-u*.92))+sd*wv+vec3(0.,wy,0.);vS=.86+.9*cos(u*8.5-uT*(2.4+uSp*.9)+uBase.z*.37)*uSize.z*(.35+h);}\n"+
"vU=aUV;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}";
var FLAG_FS="uniform vec3 uCol;uniform vec3 uCol2;uniform float uStripe;varying float vS;varying vec2 vU;\nvoid main(){vec3 c=uStripe>0.&&mod(floor(vU.x*uStripe),2.)>.5?uCol2:uCol;gl_FragColor=vec4(c*clamp(vS,.55,1.12),1.);\n#include <colorspace_fragment>\n}";
var flagGeo=null,flags=[];
function mkFlag(x,y,z,len,wid,c,c2,stripe,amp){
  if(!flagGeo){var nu=14,nv=8,pos=[],uv=[],idx=[],i,j;for(i=0;i<=nu;i++)for(j=0;j<=nv;j++){pos.push(0,0,0);uv.push(i/nu,j/nv);}
    for(i=0;i<nu;i++)for(j=0;j<nv;j++){var a=i*(nv+1)+j,b=a+nv+1;idx.push(a,b,a+1,b,b+1,a+1);}
    flagGeo=new T.BufferGeometry();flagGeo.setAttribute("position",new T.Float32BufferAttribute(pos,3));flagGeo.setAttribute("aUV",new T.Float32BufferAttribute(uv,2));flagGeo.setIndex(idx);}
  var m=new T.ShaderMaterial({vertexShader:FLAG_VS,fragmentShader:FLAG_FS,side:T.DoubleSide,uniforms:{uBase:{value:new T.Vector3(x,y,z)},uDir:flagU.dir,uSp:flagU.sp,uT:flagU.t,uSize:{value:new T.Vector3(len,wid,amp||.05)},uCol:{value:col(c)},uCol2:{value:col(c2||c)},uStripe:{value:stripe||0}}});
  var f=new T.Mesh(flagGeo,m);f.frustumCulled=false;scene.add(f);flags.push(f);return f;
}

/* ── 장면 ── */
function build(){
  scene=new T.Scene();scene.background=col("#9db6d6");scene.fog=new T.Fog("#e6c9ae",70,520);
  cam=new T.PerspectiveCamera(50,1,.08,900);scene.add(cam);
  scene.add(new T.HemisphereLight("#cfe0ff","#5a6a40",1.25));var dl=new T.DirectionalLight("#ffd9a8",2.2);dl.position.set(-6,5,8);scene.add(dl);
  flagU={dir:{value:new T.Vector2(1,0)},sp:{value:1.5},t:{value:0}};
  simple={shaft:new T.CylinderGeometry(.005,.005,.76,6),vane:new T.BoxGeometry(.045,.045,.09),g:new T.Group()};
  /* 모델이 없을 때의 단순한 장면(받으면 숨김) */
  var gm=new T.Mesh(new T.PlaneGeometry(92,96),new T.MeshBasicMaterial({color:"#55803a"}));gm.rotation.x=-Math.PI/2;gm.position.set(0,0,-34);simple.g.add(gm);
  var bm=new T.MeshBasicMaterial({color:"#c9a95c"}),bg=new T.CylinderGeometry(.66,.66,.22,32,1,true),br=new T.RingGeometry(RR-.006,.66,48);   /* 앞면은 과녁지와 겹치지 않게 테두리만 */
  for(var i=0;i<LN;i++){var b=new T.Mesh(bg,bm);b.rotation.x=Math.PI/2;b.position.set(LX(i),TY,TZ-.11);simple.g.add(b);var bf=new T.Mesh(br,bm);bf.position.set(LX(i),TY,TZ);simple.g.add(bf);}
  scene.add(simple.g);
  /* 먼 땅(모델 잔디 밖) */
  var far=new T.Mesh(new T.CircleGeometry(700,40),new T.MeshBasicMaterial({color:"#4e6f3a"}));far.rotation.x=-Math.PI/2;far.position.y=-.05;scene.add(far);
  /* 과녁지 8장(꾸미기는 내 화면에만) */
  var fg=new T.CircleGeometry(RR,56);
  for(i=0;i<LN;i++){
    var fm=new T.Mesh(fg,new T.MeshBasicMaterial({map:faceOf("classic"),color:"#fff1dc",transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));fm.position.set(LX(i),TY,TZ+.008);/* 뒤판과 겹쳐 그려지던 검은 쐐기를 막음 */scene.add(fm);
    lanes.push({i:i,face:fm,arrows:[],known:0,base:0,look:"classic",c:SEATC[i],on:false,flag:null,g:new T.Group()});scene.add(lanes[i].g);
    lanes[i].flag=mkFlag(LX(i)+.02,2.62,TZ-.56,.62,.30,"#d8d4c8",null,0,.045);
  }
  /* 옆 깃대의 깃발, 바람자루 */
  [[-13.6,5.15,-14,"#e2543f"],[-13.6,5.15,-28,"#f4be46"],[-13.6,5.15,-42,"#4696c8"],[13.6,5.15,-14,"#5aaa6e"],[13.6,5.15,-42,"#e2543f"]].forEach(function(f){mkFlag(f[0]+.03,f[1]-.45,f[2],1.5,.9,f[3],null,0,.11);});
  [[-11.3,4.25,-26],[11.3,4.25,-38]].forEach(function(f){mkFlag(f[0],f[1],f[2],1.5,-.22,"#e8543a","#f6f2ea",5,.05);});
  /* 조준점: 과녁 면 위의 고리(깊이 무시) */
  ret=new T.Group();
  var rm=function(c,o){return new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:o,fog:false});};
  [[.086,.112,"#10151c",.55],[.092,.106,"#5ff0ff",1],[0,.011,"#10151c",.7],[0,.007,"#5ff0ff",1]].forEach(function(r,k){var m=new T.Mesh(r[0]?new T.RingGeometry(r[0],r[1],40):new T.CircleGeometry(r[1],16),rm(r[2],r[3]));m.renderOrder=20+k;ret.add(m);});
  for(i=0;i<4;i++){var tk=new T.Mesh(new T.PlaneGeometry(.05,.008),rm("#5ff0ff",1));tk.renderOrder=24;tk.position.set(Math.cos(i*Math.PI/2)*.135,Math.sin(i*Math.PI/2)*.135,0);tk.rotation.z=i*Math.PI/2;ret.add(tk);}
  ret.visible=false;scene.add(ret);
  /* 손에 든 활(카메라에 붙음) */
  bowHolder=new T.Group();cam.add(bowHolder);
  strLine=new T.Line(new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute([0,.86,.16,0,0,.16,0,-.86,.16],3)),new T.LineBasicMaterial({color:"#f3efe2"}));
  /* 하늘 */
  sky=new T.Mesh(new T.SphereGeometry(800,40,14,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color:"#9db6d6",side:T.BackSide,fog:false,depthWrite:false}));sky.renderOrder=-10;sky.position.y=-6;scene.add(sky);
}
function loadRange(){
  if(!A||/[?&]norange/.test(location.search)){finishAssets();return;}
  G3LOAD.end(finishAssets);
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  new T.TextureLoader().load(A+"range/sky.webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;sky.material.map=t;sky.material.color.set("#ffffff");sky.material.needsUpdate=true;sky.rotation.y=SKYROT;scene.background.set("#c9b9b0");dirty=true;});
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader();dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);
    var tl=new T.TextureLoader(),LM={},names=["ground","field","pav","butts","trees","club"],left=names.length+2,gltf=null,bad=false;
    function one(){if(--left===0&&gltf&&!bad)rangeReady(gltf,LM);}
    function fail(){if(!bad){bad=true;finishAssets();}}
    names.forEach(function(n){tl.load(A+"range/lm_"+n+".webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.channel=1;LM[n]=t;one();},undefined,fail);});
    /* 활 모형: 내 활과 상점 활은 섬세한 판(그래픽 하는 가벼운 판), 옆 사람 활은 그래픽 상에서만 섬세한 판 */
    var bl=1+(QUAL==="mid"?1:0);function bone(){if(--bl===0)one();}
    function bload(f,ks){gl.load(A+"bow/"+f+".glb"+BV,function(g){try{var b=readBow(g);ks.forEach(function(k){BOWM[k]=b;});}catch(e){if(window.console)console.warn("bow",e);}bone();},undefined,bone);}
    if(QUAL==="mid"){bload("bow",["me"]);bload("bow_lo",["far"]);}else bload(QUAL==="lo"?"bow_lo":"bow",["me","far"]);
    gl.load(A+"range/range.glb"+RV,function(g){gltf=g;one();},undefined,fail);
  },function(){finishAssets();});
}
var SKYROT=2.2,GLOW={lamp:"#ffe2b0",win:"#ffcf8a",lantern:"#ffd9a0"},K=2*Math.PI*1.12;
function rangeReady(g,LM){
  var cache={},parts={m_bow:[],m_arrow:[]};
  function conv(m,lm){
    var id=m.name+"|"+(lm?lm.uuid:"");if(cache[id])return cache[id];var o;
    if(GLOW[m.name])o=new T.MeshBasicMaterial({color:GLOW[m.name],fog:false});
    else if(!lm)o=new T.MeshBasicMaterial({color:m.name==="hill"?"#5f7f74":"#7f9a94"});
    else{o=new T.MeshBasicMaterial({map:m.map||null,color:m.color,lightMap:lm,lightMapIntensity:K,side:T.DoubleSide});if(o.map)o.map.anisotropy=GP.soft?1:4;}
    o.name=m.name;return cache[id]=o;
  }
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(function(o){
    if(!o.isMesh)return;
    var n=o.parent&&o.parent!==g.scene?o.parent.name:o.name,root=n.replace(/_\d+$/,"");
    if(parts[root]){parts[root].push({g:o.geometry,m:o.material.name});return;}
    if(root==="butts"&&o.material.name==="straw")try{o.geometry=openFront(o);}catch(e){if(window.console)console.warn("butts",e);}
    o.material=conv(o.material,LM[root]);o.matrixAutoUpdate=false;o.updateMatrix();
  });
  ["m_bow","m_arrow"].forEach(function(n){var o=g.scene.getObjectByName(n);if(o&&o.parent)o.parent.remove(o);});
  scene.add(g.scene);simple.g.visible=false;rangeOK=true;
  /* 화살: 모델 조각으로 바꾸고 이미 꽂힌 것도 다시 만듦 */
  arrowGeo=parts.m_arrow.length?parts.m_arrow:null;
  lanes.forEach(function(L){L.arrows=L.arrows.map(function(a){if(!a)return a;var k=a.userData.k;a.userData.k="";return reskin(a,k)||a;});});
  /* 활 */
  if(parts.m_bow.length||BOWM.me){
    bowG=mkBow(parts.m_bow,S.look.bow,1);bowHolder.add(bowG);
    nockArrow=mkArrow(S.look.arrow);bowG.add(nockArrow);
    dispBow=mkBow(parts.m_bow,S.look.bow,1);dispBow.visible=false;scene.add(dispBow);
    dispArrow=mkArrow(S.look.arrow);dispArrow.visible=false;scene.add(dispArrow);
  }
  try{extras(g.scene,LM);}catch(e){if(window.console)console.warn('extras',e);}
  dirty=true;finishAssets();
}
/* 과녁 짚단의 앞면: 과녁지 바로 8mm 뒤에 있어 깊이 값이 거친 기기에서는 과녁지를 뚫고 검은 줄로 보였음.
   과녁지에 가려지는 안쪽은 지우고 테두리 고리만 남김(안쪽 가장자리는 3cm 뒤로) */
function openFront(o){
  var g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),at=g.attributes,n=at.position.count,out={},k,i,j,cut=0,RI=RR-.006,v=new T.Vector3(),inv=o.matrixWorld.clone().invert(),w=[];
  for(k in at)out[k]=[];
  for(i=0;i<n;i++){v.fromBufferAttribute(at.position,i).applyMatrix4(o.matrixWorld);w.push([v.x,v.y,v.z]);}
  function put(a,b,t){   /* a 에서 b 로 t 만큼 간 점, t<1 이면 뒤로 물림 */
    for(var k in at){var A=at[k],s=A.itemSize,q=[];for(var c=0;c<s;c++)q.push(A.getComponent(a,c)*(1-t)+A.getComponent(b,c)*t);
      if(k==="position"&&t<1){v.set(q[0],q[1],q[2]).applyMatrix4(o.matrixWorld);v.z-=.03;v.applyMatrix4(inv);q=[v.x,v.y,v.z];}
      Array.prototype.push.apply(out[k],q);}
  }
  for(i=0;i<n;i+=3){
    var front=true,ctr=-1;
    for(j=0;j<3;j++){var p=w[i+j],lx=LX(Math.max(0,Math.min(LN-1,Math.round(p[0]/SP+3.5))));if(Math.abs(p[2]-TZ)>.004)front=false;if(Math.hypot(p[0]-lx,p[1]-TY)<.02)ctr=j;}
    if(!front||ctr<0){for(j=0;j<3;j++)put(i+j,i+j,1);continue;}
    var C=i+ctr,a=i+(ctr+1)%3,b=i+(ctr+2)%3,t=RI/Math.hypot(w[a][0]-w[C][0],w[a][1]-w[C][1]);cut++;
    put(C,a,t);put(C,a,1);put(C,b,1);put(C,a,t);put(C,b,1);put(C,b,t);
  }
  if(!cut)return o.geometry;
  var r=new T.BufferGeometry();for(k in out)r.setAttribute(k,new T.Float32BufferAttribute(out[k],at[k].itemSize));
  r.userData.cut=cut;return r;
}
var bowParts=null;
/* ── 활: assets/archery/bow/bow.glb = 고정 조각(body)과 휘는 날개(limbs, 모프 둘). 재질 이름으로 나뉨:
   bowr 손잡이 틀(꾸미기 색)·bowl 날개 겉면(꾸미기 색)·carbon·grip 고무·dark·steel·rubber·accent.
   시위는 여기서 그림: 쉬는 때 z=.16, d 만큼 당기면 z=.16+.44d. 날개 휨과 시위가 날개에 닿는 점은 limbs 의 표(tab: d .05 간격, u·닿는 점 y,z·끝 y,z)에서 읽음 ── */
var BOWM={me:null,far:null},BWM=null,BNY=.016,BRY=.024,BRZ=-.04;
function readBow(g){
  var o={body:[],limbs:[],tab:null};
  g.scene.traverse(function(n){if(n.userData&&n.userData.tab)o.tab=n.userData.tab;if(!n.isMesh)return;(n.morphTargetInfluences&&n.morphTargetInfluences.length?o.limbs:o.body).push({g:n.geometry,m:n.material.name});});
  if(!o.tab||!o.limbs.length||!o.body.length)throw new Error("bow parts");
  return o;
}
function bowTex(w,h,f,sx,sy){var c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(sx,sy);t.anisotropy=QAN;return t;}
function bowMats(){
  if(BWM)return BWM;
  var env=null,lo=QUAL==="lo";
  if(!lo)try{   /* 금속에 비칠 부드러운 해 질 녘 하늘(아주 흐리게) */
    var es=new T.Scene(),dg=new T.SphereGeometry(10,24,16),ca=[],p=dg.attributes.position,c0=new T.Color("#3d4a35"),c1=new T.Color("#f2c9a0"),c2=new T.Color("#93abd4"),cc=new T.Color(),i,y;
    for(i=0;i<p.count;i++){y=p.getY(i)/10;if(y<0)cc.copy(c1).lerp(c0,Math.min(1,-y*4));else cc.copy(c1).lerp(c2,Math.min(1,y*2.2));ca.push(cc.r,cc.g,cc.b);}
    dg.setAttribute("color",new T.Float32BufferAttribute(ca,3));es.add(new T.Mesh(dg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
    var sun=new T.Mesh(new T.SphereGeometry(1.7,16,12),new T.MeshBasicMaterial({color:new T.Color(5,4,2.8)}));sun.position.set(-5,4,6.5);es.add(sun);
    var pg=new T.PMREMGenerator(ren);env=pg.fromScene(es,.035).texture;pg.dispose();
  }catch(e){env=null;}
  var cw=lo?null:bowTex(64,64,function(g){for(var a=0;a<8;a++)for(var b=0;b<8;b++){var up=((a+b)%4)<2,x=a*8,y=b*8,q=up?g.createLinearGradient(x,y,x+8,y):g.createLinearGradient(x,y,x,y+8);q.addColorStop(0,up?"#34373d":"#1d1f23");q.addColorStop(.5,up?"#4a4e56":"#2a2c31");q.addColorStop(1,up?"#34373d":"#1d1f23");g.fillStyle=q;g.fillRect(x,y,8,8);}},90,90);
  if(cw)cw.colorSpace=T.SRGBColorSpace;
  var gb=lo?null:bowTex(64,64,function(g){g.fillStyle="#808080";g.fillRect(0,0,64,64);for(var a=0;a<8;a++)for(var b=0;b<8;b++){g.fillStyle="#d8d8d8";g.beginPath();g.arc(a*8+(b%2?6:2),b*8+4,2.3,0,6.3);g.fill();}},4,2);
  var M=function(o){o.envMap=env;var m=new T.MeshStandardMaterial(o);return m;},k=env?1:0;
  BWM={env:env,
    carbon:M({color:cw?"#ffffff":"#2b2e33",map:cw,roughness:.36,metalness:.1,envMapIntensity:.9}),
    grip:M({color:"#26221f",roughness:.88,bumpMap:gb,bumpScale:gb?1.2:0,envMapIntensity:.5}),
    dark:M({color:"#24272d",roughness:.42,metalness:k*.5}),
    steel:M({color:"#c3c8cf",roughness:.3,metalness:k*.85}),
    rubber:M({color:"#191a1c",roughness:.92,envMapIntensity:.4}),
    accent:M({color:"#e0432f",roughness:.45}),
    line:new T.LineBasicMaterial({color:"#e9e4d4"}),
    str:M({vertexColors:true,roughness:.7,envMapIntensity:.6})};
  return BWM;
}
/* 시위: 점 여덟(끝·닿는 점·감은 실 시작·화살 거는 자리…) 둘레로 가는 관 */
var SN=8,LSN=10,SK=6;
function mkStr(det){
  var g=new T.BufferGeometry(),n=det?SN*SK*2:LSN,i,j;
  g.setAttribute("position",new T.Float32BufferAttribute(new Float32Array(n*3),3));
  if(det){
    /* 구간마다 고리 둘을 따로 두어 색 경계가 번지지 않게 */
    var no=[],co=[],ix=[],c1=new T.Color("#efe9d8"),c2=new T.Color("#23252b");
    for(i=0;i<SN*2;i++)for(j=0;j<SK;j++){var a=j/SK*6.2832;no.push(Math.cos(a),0,Math.sin(a));var sg=i>>1,cc=sg>=2&&sg<=4?c2:c1;co.push(cc.r,cc.g,cc.b);}
    for(i=0;i<SN-1;i++)for(j=0;j<SK;j++){var A0=i*2*SK+j,A1=i*2*SK+(j+1)%SK,B0=A0+SK,B1=A1+SK;ix.push(A0,A1,B0,A1,B1,B0);}
    g.setAttribute("normal",new T.Float32BufferAttribute(no,3));g.setAttribute("color",new T.Float32BufferAttribute(co,3));g.setIndex(ix);
  }
  var o=det?new T.Mesh(g,bowMats().str):new T.Line(g,bowMats().line);o.frustumCulled=false;return o;
}
function mkBow(parts,k,det){
  bowParts=parts;var src=BOWM[det?"me":"far"]||BOWM.me,B=BOWS[k]||BOWS.classic,g=new T.Group();
  if(!src){
    var m0={bowr:new T.MeshStandardMaterial({color:B.r,roughness:B.m?.25:.4,metalness:B.m?.7:.15}),bowl:new T.MeshStandardMaterial({color:B.l,roughness:.35,metalness:B.m?.3:0}),grip:new T.MeshStandardMaterial({color:"#2a221c",roughness:.85}),dark:new T.MeshStandardMaterial({color:"#22252b",roughness:.5})};
    parts.forEach(function(p){g.add(new T.Mesh(p.g,m0[p.m]||m0.dark));});
    var s=strLine.clone();s.geometry=strLine.geometry.clone();g.add(s);g.userData={mm:m0,str:s,k:k};return g;
  }
  var W=bowMats(),mm={bowr:new T.MeshStandardMaterial({color:B.r,envMap:W.env}),bowl:new T.MeshStandardMaterial({color:B.l,envMap:W.env,roughness:.3}),env:W.env?1:0},limbs=[];
  src.body.concat(src.limbs).forEach(function(p,i){var o=new T.Mesh(p.g,mm[p.m]||W[p.m]||W.dark);g.add(o);if(i>=src.body.length){o.updateMorphTargets();limbs.push(o);}});
  var st=mkStr(det);g.add(st);g.userData={mm:mm,str:st,k:null,limbs:limbs,tab:src.tab,det:!!det,d:-1};
  bowSkin(g,k);setString(g,0);return g;
}
function bowSkin(g,k){
  if(!g||g.userData.k===k)return;var B=BOWS[k]||BOWS.classic,m=g.userData.mm;m.bowr.color.set(B.r);m.bowl.color.set(B.l);g.userData.k=k;
  if(g.userData.limbs){m.bowr.metalness=m.env*(B.m?.85:.45);m.bowr.roughness=B.m?.3:.36;m.bowl.metalness=m.env*(B.m?.35:0);}
  else{m.bowr.metalness=B.m?.7:.15;m.bowr.roughness=B.m?.25:.4;m.bowl.metalness=B.m?.3:0;}
}
function setString(g,d){
  if(!g)return;var u=g.userData,a=u.str.geometry.attributes.position,i,j;
  if(!u.limbs){a.setZ(1,.16+Math.min(1.2,d)*.44);a.needsUpdate=true;return;}
  d=Math.max(0,Math.min(1.5,d));if(Math.abs(u.d-d)<2e-4)return;u.d=d;
  var q=d/.05,n=Math.min(31,Math.floor(q)),f=q-n,tb=u.tab,t=function(c){return tb[n*5+c]*(1-f)+tb[n*5+5+c]*f;},b=t(0),z=.16+.44*d;
  u.limbs.forEach(function(o){o.morphTargetInfluences[0]=4*b*(1-b);o.morphTargetInfluences[1]=b*(2*b-1);});
  var cy=t(1),cz=t(2),ty=t(3),tz=t(4),dy=cy-BNY,dz=cz-z,l=Math.sqrt(dy*dy+dz*dz),h=.085/l,dy2=-cy-BNY,l2=Math.sqrt(dy2*dy2+dz*dz),h2=.085/l2;
  var P=[[ty,tz],[cy,cz],[BNY+dy*h,z+dz*h],[BNY+.001,z],[BNY-.001,z],[BNY+dy2*h2,z+dz*h2],[-cy,cz],[-ty,tz]];
  if(!u.det){
    /* 옆 사람의 활: 다 당기면 아래쪽 시위가 가슴에 닿아 앞으로 밀림(몸을 뚫지 않게). 가슴 두 곳만 x 로 밀고 줄 위의 자리는 그대로 */
    var ch=u.body?Math.max(0,Math.min(1,(d-.88)/.3)):0,q0=P[4],q1=P[6];ch=ch*ch*(3-2*ch);
    for(i=0;i<5;i++)a.setXYZ(i,0,P[i][0],P[i][1]);
    [[-.058,.093],[-.175,.142]].forEach(function(c,k){var e=(c[0]-q0[0])/(q1[0]-q0[0]);a.setXYZ(5+k,c[1]*ch,c[0],q0[1]+(q1[1]-q0[1])*e);});
    a.setXYZ(7,0,q1[0],q1[1]);a.setXYZ(8,0,(q1[0]+P[7][0])/2,(q1[1]+P[7][1])/2);a.setXYZ(9,0,P[7][0],P[7][1]);
  }
  else for(i=0;i<SN-1;i++)for(var s=0;s<2;s++)for(j=0;j<SK;j++){var w=j/SK*6.2832,rr=i>=2&&i<=4?.0021:.0014,Q=P[i+s];a.setXYZ((i*2+s)*SK+j,Math.cos(w)*rr,Q[0],Q[1]+Math.sin(w)*rr);}
  a.needsUpdate=true;
}
/* 화살을 시위에 걸고 받침 위에 얹음: 뒤 끝은 시위, 앞은 활의 받침(0,BRY,BRZ)을 지나게 */
function seatArrow(g,a,d){
  if(!g.userData.limbs){a.position.set(.012,.02,.16+Math.min(1.2,d)*.44-.74);return;}
  var z=.16+.44*d,dy=BRY-BNY,L=.76*1.12-.008,an=Math.atan2(dy,z-BRZ);a.scale.z=1.12;a.rotation.set(an,0,0);a.position.set(0,BNY+Math.sin(an)*L,z-Math.cos(an)*L);
}

/* ── 살아 있는 장면: 바람에 눕는 풀잎, 떠다니는 나뭇잎, 사로의 궁수 ── */
var grassU=null,motes=null,archers=[];
function avgColor(tex){
  try{var c=document.createElement("canvas");c.width=c.height=8;var g=c.getContext("2d");g.drawImage(tex.image,0,0,8,8);var d=g.getImageData(0,0,8,8).data,r=0,gg=0,b=0,i;for(i=0;i<d.length;i+=4){r+=d[i];gg+=d[i+1];b+=d[i+2];}
    return new T.Color().setRGB(r/64/255,gg/64/255,b/64/255,T.SRGBColorSpace);}catch(e){return new T.Color("#4f7a38");}
}
function extras(root,LM){
  if(GP.soft||/[?&]nofx/.test(location.search))return;
  var gm=null;root.traverse(function(o){if(o.isMesh&&o.material&&o.material.name==="grass"&&!gm)gm=o.material;});
  var base=gm&&gm.map&&gm.map.image?avgColor(gm.map):new T.Color("#4f7a38");
  /* 풀잎: 쏘는 자리 앞 잔디에만, 멀수록 성기게. 땅의 빛 지도를 그대로 읽어 그늘이 맞음 */
  var N=Math.min(W,H)<700?5200:9500,off=new Float32Array(N*2),par=new Float32Array(N*3),r=window.AR.rng(4242),i;
  for(i=0;i<N;i++){var u=r(),z=-1.35-Math.pow(u,1.7)*17.5;off[i*2]=(r()-.5)*24;off[i*2+1]=z;par[i*3]=.07+r()*.11+(r()<.06?.1:0);par[i*3+1]=r()*6.283;par[i*3+2]=.82+r()*.36;}
  var bg=new T.InstancedBufferGeometry();bg.setAttribute("position",new T.Float32BufferAttribute([-.011,0,0,.011,0,0,-.008,.5,0,.008,.5,0,0,1,0],3));bg.setIndex([0,1,2,1,3,2,2,3,4]);
  bg.setAttribute("aOff",new T.InstancedBufferAttribute(off,2));bg.setAttribute("aPar",new T.InstancedBufferAttribute(par,3));bg.instanceCount=N;
  grassU={uLm:{value:LM.ground},uK:{value:K/Math.PI},uC0:{value:base.clone().multiplyScalar(.72)},uC1:{value:base.clone().multiplyScalar(1.38)},uDir:flagU.dir,uSp:flagU.sp,uT:flagU.t};
  var gmat=new T.ShaderMaterial({uniforms:grassU,side:T.DoubleSide,
    vertexShader:"attribute vec2 aOff;attribute vec3 aPar;uniform vec2 uDir;uniform float uSp;uniform float uT;varying float vH;varying vec2 vL;varying float vT;\nvoid main(){float h=position.y;float c=cos(aPar.y),s=sin(aPar.y);float sw=sin(uT*(1.6+uSp*.25)+aOff.x*1.7+aOff.y*.9)*.5+.5;vec2 b=uDir*(.02+uSp*.022*(.55+.45*sw))*h*h*aPar.x*9.;\nvec3 p=vec3(aOff.x+c*position.x+b.x,h*aPar.x*(1.-.05*uSp*h),aOff.y+s*position.x+b.y);vH=h;vT=aPar.z;vL=vec2((p.x+46.)/92.,1.-(14.-aOff.y)/96.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader:"uniform sampler2D uLm;uniform float uK;uniform vec3 uC0;uniform vec3 uC1;varying float vH;varying vec2 vL;varying float vT;\nvoid main(){vec3 lm=texture2D(uLm,vL).rgb*uK;gl_FragColor=vec4(mix(uC0,uC1,vH)*vT*lm,1.);\n#include <colorspace_fragment>\n}"});
  var gr=new T.Mesh(bg,gmat);gr.frustumCulled=false;gr.name="fx_grass";scene.add(gr);
  /* 바람에 실려 가는 나뭇잎 */
  var M=46,mp=new Float32Array(M*3),mc=new Float32Array(M*3),cs=["#e8b84a","#d98a3d","#9cbf5a","#f0d27a"],cc=new T.Color();
  for(i=0;i<M;i++){mp[i*3]=(r()-.5)*30;mp[i*3+1]=.3+r()*4.5;mp[i*3+2]=-2-r()*40;cc.set(cs[i%4]);mc[i*3]=cc.r;mc[i*3+1]=cc.g;mc[i*3+2]=cc.b;}
  var mg=new T.BufferGeometry();mg.setAttribute("position",new T.BufferAttribute(mp,3));mg.setAttribute("color",new T.BufferAttribute(mc,3));
  motes=new T.Points(mg,new T.PointsMaterial({size:.07,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.85,depthWrite:false}));motes.frustumCulled=false;motes.userData.ph=Array.from({length:M},function(){return r()*6.283;});scene.add(motes);
  /* 궁수 */
  for(i=0;i<LN;i++)archers.push(mkArcher(i));
  loadArcherModel();
}
function stepMotes(dt){
  if(!motes)return;var a=motes.geometry.attributes.position,p=a.array,ph=motes.userData.ph,w=S.wind,vx=Math.cos(w.th)*w.sp*.55,vz=-Math.sin(w.th)*w.sp*.55,t=flagU.t.value,cx=LX(camLane),i;
  for(i=0;i<a.count;i++){p[i*3]+=(vx+Math.sin(t*1.3+ph[i])*.35)*dt;p[i*3+1]+=(Math.sin(t*.9+ph[i]*2.)*.28-.1)*dt;p[i*3+2]+=(vz+Math.cos(t*1.1+ph[i])*.3)*dt;
    if(p[i*3]>cx+15)p[i*3]-=30;else if(p[i*3]<cx-15)p[i*3]+=30;if(p[i*3+2]>-1)p[i*3+2]-=42;else if(p[i*3+2]<-43)p[i*3+2]+=42;if(p[i*3+1]<.15)p[i*3+1]=4.6;}
  a.needsUpdate=true;dirty=true;
}
/* 궁수: 관절 점을 자세마다 정해 두고 그 사이를 부드럽게 오감. 왼손에 활, 오른손으로 당김. 몸은 과녁 쪽(-z)을 왼어깨로 향함 */
var ARX=-.34,ARZ=-1.5,capG=null,UY=null;
var POSE={idle:{lh:[.13,.98,-.36],rh:[.16,.93,.16],tilt:.55,d:0,lean:0},
  nock:{lh:[.1,1.18,-.5],rh:[.12,1.14,-.3],tilt:.35,d:0,lean:.02},
  aim:{lh:[.02,1.45,-.8],rh:[.07,1.47,.03],tilt:0,d:1,lean:-.03},
  loose:{lh:[.02,1.44,-.82],rh:[.08,1.5,.3],tilt:-.1,d:0,lean:-.02}};
function mkArcher(i){
  if(!capG){capG=new T.CapsuleGeometry(1,1,4,10);UY=new T.Vector3(0,1,0);}
  var g=new T.Group(),c=SEATC[i],M=function(col,rough){return new T.MeshStandardMaterial({color:col,roughness:rough||.8});};
  var skin=M(["#e8c4a0","#c99a72","#f0d3b5","#a8774f"][i%4],.7),shirt=M(c,.75),pants=M("#3a4152",.85),shoe=M("#2a2622",.8),cap=shirt,hair=M(["#2a2220","#4a3424","#1c1a1a","#6a4a2a"][i%4],.9),dark=M("#2a2a30",.6);
  function part(m,r){var o=new T.Mesh(capG,m);o.userData.r=r;g.add(o);return o;}
  var A={g:g,i:i,shirt:shirt,t:9,st:"idle",next:1.5+i*.37,cur:{lh:new T.Vector3(),rh:new T.Vector3(),tilt:.55,d:0,lean:0},from:null,to:"idle",k:1,on:false,done:false,
    legL:part(pants,.075),legR:part(pants,.075),shinL:part(pants,.062),shinR:part(pants,.062),torso:part(shirt,.155),
    uaL:part(shirt,.052),faL:part(skin,.042),uaR:part(shirt,.052),faR:part(skin,.042)};
  A.cur.lh.fromArray(POSE.idle.lh);A.cur.rh.fromArray(POSE.idle.rh);
  var head=new T.Mesh(new T.SphereGeometry(.115,16,12),skin);head.position.set(0,1.62,-.02);g.add(head);A.head=head;
  var cp=new T.Mesh(new T.SphereGeometry(.122,16,8,0,6.283,0,1.45),cap);cp.position.set(0,1.635,-.02);g.add(cp);var hr0=new T.Mesh(new T.SphereGeometry(.119,14,10,0,6.283,.9,1.25),hair);hr0.position.set(0,1.625,0);g.add(hr0);A.hair=hr0;var br=new T.Mesh(new T.CylinderGeometry(.1,.1,.012,14,1,false,0,3.1416),shirt);br.position.set(0,1.655,-.1);br.rotation.y=Math.PI/2;g.add(br);A.cap=[cp,br];
  var neck=new T.Mesh(new T.CylinderGeometry(.045,.05,.09,8),skin);neck.position.set(0,1.5,0);g.add(neck);
  [[-.0,-.14],[0,.14]].forEach(function(f,k){var s=new T.Mesh(new T.BoxGeometry(.1,.07,.24),shoe);s.position.set(.03,.035,k?.24:-.24);g.add(s);});
  var hl=new T.Mesh(new T.SphereGeometry(.05,10,8),skin),hr=new T.Mesh(new T.SphereGeometry(.05,10,8),skin);g.add(hl);g.add(hr);A.hl=hl;A.hr=hr;
  /* 허리 화살통 */
  var q=new T.Mesh(new T.CylinderGeometry(.05,.04,.42,10),dark);q.position.set(-.16,.86,.14);q.rotation.set(.35,0,.12);g.add(q);
  for(var k=0;k<3;k++){var v=new T.Mesh(new T.BoxGeometry(.012,.09,.03),new T.MeshStandardMaterial({color:ARROWS.classic.v,roughness:.6}));v.position.set(-.17+k*.02,1.1,.07+k*.012);v.rotation.x=.35;g.add(v);}
  if(bowParts||BOWM.far){A.bow=mkBow(bowParts,"classic");g.add(A.bow);A.arrow=mkArrow("classic");A.bow.add(A.arrow);}
  g.position.set(LX(i)+ARX,0,ARZ);g.visible=false;scene.add(g);
  poseArcher(A);return A;
}
function seg(m,a,b){var dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001,r=m.userData.r;m.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);v2.set(dx/l,dy/l,dz/l);m.quaternion.setFromUnitVectors(UY,v2);m.scale.set(r,Math.max(.01,l/2-r*.2),r);}
var q1=null,q2=null,q3=null,q4=null;
function ik(a,c,l1,l2,px,py,pz,out){
  var dx=c.x-a.x,dy=c.y-a.y,dz=c.z-a.z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||.001,dd=Math.min(d,l1+l2-.002);dx/=d;dy/=d;dz/=d;
  var al=(l1*l1-l2*l2+dd*dd)/(2*dd),h=Math.sqrt(Math.max(0,l1*l1-al*al)),dot=px*dx+py*dy+pz*dz;px-=dx*dot;py-=dy*dot;pz-=dz*dot;var pl=Math.sqrt(px*px+py*py+pz*pz)||1;
  out.set(a.x+dx*al+px/pl*h,a.y+dy*al+py/pl*h,a.z+dz*al+pz/pl*h);return out;
}
function poseArcher(A){
  if(A.mix)return;
  if(!q1){q1=new T.Vector3();q2=new T.Vector3();q3=new T.Vector3();q4=new T.Vector3();}
  var c=A.cur,ln=c.lean;
  seg(A.legL,q1.set(0,.93,-.09),q2.set(.02,.5,-.2));seg(A.shinL,q2,q3.set(.03,.07,-.24));
  seg(A.legR,q1.set(0,.93,.09),q2.set(.02,.5,.2));seg(A.shinR,q2,q3.set(.03,.07,.24));
  seg(A.torso,q1.set(0,.98,0),q2.set(ln*.5,1.36,ln));A.torso.scale.x*=.72;
  var sL=q1.set(ln*.5,1.42,-.19+ln),e=ik(sL,c.lh,.29,.28,.25,-1,0,q3);seg(A.uaL,sL,e);seg(A.faL,e,c.lh);A.hl.position.copy(c.lh);
  var sR=q1.set(ln*.5,1.42,.19+ln);e=ik(sR,c.rh,.29,.28,.2,.35,1,q3);seg(A.uaR,sR,e);seg(A.faR,e,c.rh);A.hr.position.copy(c.rh);
  A.head.position.set(ln*.4,1.62,-.02+ln);A.cap[0].position.set(ln*.4,1.635,-.02+ln);A.cap[1].position.set(ln*.4,1.655,-.1+ln);A.hair.position.set(ln*.4,1.625,ln);
  if(A.bow){A.bow.position.copy(c.lh);A.bow.rotation.set(-c.tilt*.5,0,-c.tilt);setString(A.bow,c.d);A.arrow.visible=A.st==="aim"||A.st==="nock";seatArrow(A.bow,A.arrow,c.d);}
}
function goPose(A,name,dur){A.from={lh:A.cur.lh.clone(),rh:A.cur.rh.clone(),tilt:A.cur.tilt,d:A.cur.d,lean:A.cur.lean};A.to=name;A.k=0;A.dur=dur;A.st=name;}
function stepArchers(dt){
  if(!archers.length)return;var own=S.mode==="play"&&S.own?S.lane:-1,t=flagU.t.value,
    near=S.mode==="play"&&!S.lookTab&&S.zoomK>.5;   /* 과녁을 확대해 볼 때는 카메라가 궁수 자리까지 다가가므로, 활이 과녁을 가리지 않게 숨김(동작은 계속 흐름) */
  for(var i=0;i<archers.length;i++){var A=archers[i],L=lanes[i],show=S.lookTab?S.lookTab==="char"&&i===S.lane:L.on&&i!==own;
    var vis=show&&!near;if(A.g.visible!==vis){A.g.visible=vis;dirty=true;}
    if(!show)continue;
    if(A.mix){stepModel(A,L,dt);continue;}
    A.t+=dt;
    if(A.st==="loose"&&A.k>=1&&A.t>.38)goPose(A,"idle",.7);
    else if(A.st==="idle"&&A.k>=1&&!L.done&&A.t>A.next)goPose(A,"nock",.55);
    else if(A.st==="nock"&&A.k>=1&&A.t>A.next+.75)goPose(A,"aim",.8);
    if(A.k<1){A.k=Math.min(1,A.k+dt/A.dur);var e=A.k*A.k*(3-2*A.k),P=POSE[A.to],F=A.from,c=A.cur;
      c.lh.set(F.lh.x+(P.lh[0]-F.lh.x)*e,F.lh.y+(P.lh[1]-F.lh.y)*e,F.lh.z+(P.lh[2]-F.lh.z)*e);c.rh.set(F.rh.x+(P.rh[0]-F.rh.x)*e,F.rh.y+(P.rh[1]-F.rh.y)*e,F.rh.z+(P.rh[2]-F.rh.z)*e);
      c.tilt=F.tilt+(P.tilt-F.tilt)*e;c.lean=F.lean+(P.lean-F.lean)*e;c.d=A.to==="loose"?0:F.d+(P.d-F.d)*e;poseArcher(A);dirty=true;}
    else if(A.st==="aim"){var c2=A.cur,P2=POSE.aim;c2.lh.set(P2.lh[0]+Math.sin(t*1.7+i)*.004,P2.lh[1]+Math.sin(t*2.3+i*2)*.006,P2.lh[2]);poseArcher(A);dirty=true;}
  }
}
function archerShot(L){var A=archers[L.i];if(!A)return;if(A.mix){A.t=0;A.next=1.5+Math.random()*1.4;playA(A,"loose",A.st==="aim"?0:.08);return;}A.cur.lh.fromArray(POSE.aim.lh);A.cur.rh.fromArray(POSE.aim.rh);A.cur.d=1;A.cur.tilt=0;goPose(A,"loose",.16);A.t=0;A.next=1.5+Math.random()*1.4;}
/* ── 궁수 모형(양궁 선수): 뼈대가 든 모형과 다섯 동작(서기·메기기·당기기·조준·놓기). 못 불러오면 위의 막대 궁수가 그대로 남는다 ── */
var ARCLIP={idle:1,nock:0,draw:0,aim:1,loose:0},av1=null,av2=null,ARG=[null,null],SUm=null;
/* 궁수 캐릭터 바꾸기: 0 남자, 1 여자. 모형이 아직 안 왔으면 오는 대로 바뀜 */
function setChar(a,ch){ch=ch?1:0;if(!a||(a.ch|0)===ch&&a.chOk===ch)return;a.ch=ch;if(ARG[ch]&&SUm){try{upArcher(a,ARG[ch],SUm);}catch(e){}dirty=true;}}
function loadArcherModel(){
  if(!A||/[?&]noarcher/.test(location.search))return;
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"utils/SkeletonUtils.js")]).then(function(m){
    SUm=m[1];archers.forEach(function(a){if(a.ch==null)a.ch=a.i%2;});
    ["archer","archer_f"].forEach(function(f,k){new m[0].GLTFLoader().load(A+"archer/"+f+QLO+".glb"+ARV,function(g){ARG[k]=g;try{archers.forEach(function(a){if((a.ch|0)===k)upArcher(a,g,SUm);});dirty=true;}catch(e){if(window.console)console.warn("archer",e);}},undefined,function(){});});
  },function(){});
}
function upArcher(a,g,SU){
  var col=a.tintC||(a.tintC=new T.Color().copy(a.shirt.color)),o=SU.clone(g.scene),U={value:col},prop=null,sock=null;
  o.traverse(function(n){
    if(n.name==="prop")prop=n;else if(n.name==="sock")sock=n;else if(n.name==="head")n.scale.setScalar(1.1);
    if(n.isMesh){n.frustumCulled=false;var mt=n.material=n.material.clone();mt.roughness=.82;mt.metalness=0;if(mt.map)mt.map.anisotropy=QAN;
      if(n.geometry.attributes._jm){mt.onBeforeCompile=function(sh){sh.uniforms.uTint=U;
        sh.vertexShader="attribute float _jm;varying float vJm;varying vec3 vRp;varying vec3 vRn;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvJm=_jm;vRp=position;vRn=normal;");
        sh.fragmentShader="uniform vec3 uTint;varying float vJm;varying vec3 vRp;varying vec3 vRn;\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nfloat jk=clamp(diffuseColor.r-diffuseColor.b,0.,1.)*smoothstep(.55,.95,vJm)*smoothstep(.58,.46,diffuseColor.b/max(diffuseColor.r,.001));diffuseColor.rgb=max(diffuseColor.rgb-jk*vec3(1.105,.347,.105),0.)+uTint*min(.85,jk);diffuseColor.rgb*=1.12;").replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.3;").replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nif(vColor.a<.99)roughnessFactor=vColor.a;\n#endif");if(QUAL!=="lo")sh.fragmentShader=sh.fragmentShader.replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n#ifdef USE_COLOR_ALPHA\nif(vColor.a>.87&&vColor.a<.99){vec3 wa=abs(normalize(vRn));vec2 wu=(wa.x>wa.y&&wa.x>wa.z?vRp.yz:(wa.y>wa.z?vRp.xz:vRp.xy))*1050.;float wf=clamp(1.6-max(fwidth(wu.x),fwidth(wu.y))*.9,0.,1.);if(wf>0.){float wh=sin(wu.x)*sin(wu.y)+.5*sin((wu.x+wu.y)*.5);vec3 wpx=dFdx(-vViewPosition),wpy=dFdy(-vViewPosition);vec3 w1=cross(wpy,normal),w2=cross(normal,wpx);float wd=dot(wpx,w1);normal=normalize(abs(wd)*normal-sign(wd)*(dFdx(wh)*w1+dFdy(wh)*w2)*.00022*wf);}}\n#endif");};
        mt.customProgramCacheKey=function(){return "arjm7"+QUAL;};}}
  });
  if(!prop||!sock)return;
  var mix=new T.AnimationMixer(o),act={};g.animations.forEach(function(c){var x=mix.clipAction(c);if(!ARCLIP[c.name]){x.setLoop(T.LoopOnce,1);x.clampWhenFinished=true;}act[c.name]=x;});
  if(!act.idle||!act.nock||!act.draw||!act.aim||!act.loose)return;
  while(a.g.children.length)a.g.remove(a.g.children[0]);
  o.rotation.y=Math.PI/2;a.g.add(o);if(a.bow){a.bow.position.set(0,0,0);a.bow.rotation.set(0,0,0);prop.add(a.bow);a.bow.userData.body=1;}
  a.shirt={color:{set:function(c){col.set(c);}}};a.chOk=a.ch|0;a.sock=sock;a.act=act;a.now=null;a.mix=mix;a.k=1;a.st="";playA(a,"idle",0);mix.update(a.i*.37);strA(a);
}
function playA(a,name,fade){
  var x=a.act[name],p=a.now;if(p===x&&ARCLIP[name])return;
  x.reset();x.enabled=true;x.setEffectiveWeight(1);x.setEffectiveTimeScale(1);
  if(p&&p!==x){if(fade>0){x.crossFadeFrom(p,fade,false);}else p.stop();}
  x.play();a.now=x;a.st=name;a.ts=0;
}
function strA(a){
  if(!a.bow)return;if(!av1){av1=new T.Vector3();}
  var held=a.st==="draw"||a.st==="aim"||(a.st==="nock"&&a.ts>.48),d=0;
  if(held){a.g.updateMatrixWorld(true);av1.setFromMatrixPosition(a.sock.matrixWorld);a.bow.worldToLocal(av1);d=Math.max(0,Math.min(1.45,(av1.z-.16)/.44));}   /* 팔이 긴 선수는 시위를 조금 더 당김 */
  setString(a.bow,d);a.arrow.visible=a.st==="draw"||a.st==="aim"||(a.st==="nock"&&a.ts>.3);seatArrow(a.bow,a.arrow,d);
}
function stepModel(a,L,dt){
  a.t+=dt;a.ts+=dt;
  if(a.st==="loose"){if(a.ts>1.2)playA(a,"idle",.2);}
  else if(a.st==="idle"){if(!L.done&&a.t>a.next)playA(a,"nock",.14);}
  else if(a.st==="nock"){if(a.ts>.75)playA(a,"draw",.06);}
  else if(a.st==="draw"){if(a.ts>.78)playA(a,"aim",.12);}
  a.mix.update(dt);strA(a);dirty=true;
}
/* 첫 화면: 연습하는 궁수 몇 명 */
var demoNext=2,demoN=[0,0,0,0,0,0,0,0],DEMOL=[3,4,1];
function stepDemo(dt){
  if(S.mode!=="demo"||S.lookTab||!archers.length)return;
  DEMOL.forEach(function(i){var L=lanes[i];if(!L.on){L.on=true;L.c=SEATC[i];L.flag.material.uniforms.uCol.value.set(SEATC[i]);archers[i].shirt.color.set(SEATC[i]);}});
  demoNext-=dt;if(demoNext>0)return;demoNext=1.6+Math.random()*2.2;
  var i=DEMOL[Math.floor(Math.random()*DEMOL.length)],L=lanes[i],A=archers[i];if(A.st!=="aim"||A.k<1)return;
  var a=Math.random()*6.283,r=Math.pow(Math.random(),.8)*.36;if(demoN[i]%3===0&&demoN[i]){L.arrows.forEach(function(x){if(x)L.g.remove(x);});L.arrows=[];}
  fly(L,demoN[i]++%3,{x:Math.cos(a)*r,y:Math.sin(a)*r},false);
}
function finishAssets(){if(assetsDone)return;assetsDone=true;assetCb.forEach(function(f){try{f();}catch(e){}});assetCb=[];}

/* ── 화살 날리기·꽂기 ── */
function stuckPose(a,L,h,idx){
  var r=AR_rng(L.i*131+idx*17+7),tx=(r()-.5)*.16,ty=(r()-.5)*.16-.05;
  if(h.out){a.position.set(LX(L.i)+h.x,Math.max(.03,TY+h.y),h.z);a.rotation.set(-.12+ty,tx,0);}
  else{a.position.set(LX(L.i)+h.x,TY+h.y,TZ+.02);a.rotation.set(ty,tx,0);}
  a.scale.set(2.2,2.2,1);
}
function AR_rng(s){return window.AR.rng(s);}
/* 맞은 자리: 과녁대(반지름 .66) 밖이면 뒤 통나무 벽·둑까지 날아감 */
function landing(h){var d=Math.sqrt(h.x*h.x+h.y*h.y);if(d<=.655)return {x:h.x,y:h.y};var k=55.3/50;return {x:h.x*k,y:(h.y+TY-EYE)*k+EYE-TY-.25,z:-55.3,out:1};}
function clearOld(L,idx){
  var base=Math.floor(idx/3)*3;if(base===L.base)return;L.base=base;
  L.arrows.forEach(function(a,i){if(a&&i<base){L.g.remove(a);L.arrows[i]=null;}});
}
function place(L,idx,sh){
  if(sh[2]<0||L.arrows[idx])return;clearOld(L,idx);if(idx<L.base)return;
  var a=mkArrow(L.look);stuckPose(a,L,landing({x:sh[0]/1000,y:sh[1]/1000}),idx);L.g.add(a);L.arrows[idx]=a;
}
function fly(L,idx,hit,mine){
  clearOld(L,idx);
  var a=mkArrow(L.look),e=landing(hit),x0=LX(L.i)+(mine?.0:ARX+.03),end=new T.Vector3(LX(L.i)+e.x,Math.max(.03,TY+e.y),e.out?e.z:TZ+.02);
  a.scale.set(1.6,1.6,1);L.g.add(a);
  var f={L:L,idx:idx,a:a,t:0,dur:mine?(e.out?1.5:1.38):(e.out?1.02:.92),p0:new T.Vector3(x0,EYE-.12,CZ-1.0),p1:end,e:e,mine:mine,arc:1.15};flights.push(f);
  if(mine&&CHASE){CH.f=f;CH.on=1;CH.hold=.72;CH.pos.set(x0+.2,EYE+.05,CZ+.6);CH.tgt.copy(end);}
  if(mine)bowKick=1;
  if(!mine)archerShot(L);
  if(AV.onEvent&&S.mode==="play")AV.onEvent("release",L.i,mine);
}
var v1=null,v2=null;
function stepFlights(dt){
  for(var i=flights.length-1;i>=0;i--){
    var f=flights[i];f.t+=dt/f.dur;var t=Math.min(1,f.t),a=f.a;
    v1.lerpVectors(f.p0,f.p1,t);v1.y+=f.arc*4*t*(1-t);
    var t2=Math.min(1,t+.02);v2.lerpVectors(f.p0,f.p1,t2);v2.y+=f.arc*4*t2*(1-t2);
    a.position.copy(v1);if(t<1){v2.sub(v1).normalize();a.quaternion.setFromUnitVectors(ZN,v2);}
    var sc=1.6+.6*t;a.scale.set(sc,sc,1);
    if(CH.f===f){var cz=Math.max(v1.z+2.9,TZ+(W<H?6.2:4.3)),kk=Math.min(1,dt*10);CH.pos.x+=(v1.x+.42-CH.pos.x)*kk;CH.pos.y+=(Math.max(1.25,v1.y+.22)-CH.pos.y)*kk;CH.pos.z+=(cz-CH.pos.z)*kk;CH.tgt.lerpVectors(v1,f.p1,.55+.45*t);}
    if(f.t>=1){
      flights.splice(i,1);if(CH.f===f)CH.f=null;
      if(f.L.arrows[f.idx]){f.L.g.remove(a);}else{stuckPose(a,f.L,f.e,f.idx);a.userData.wob=.32;a.userData.rx=a.rotation.x;f.L.arrows[f.idx]=a;wobs.push(a);}
      if(!f.e.out){var sc0=window.AR.score(f.e.x,f.e.y);puff(f.p1,sc0.s>=10?"#ffe08a":arrowMat(f.L.look).c,sc0.X?2.1:sc0.s>=10?1.5:1);chips(f.p1,0);}else chips(f.p1,1);
      if(AV.onEvent&&S.mode==="play")AV.onEvent(f.e.out?"miss":"hit",f.L.i,f.mine,f.idx);
    }
    dirty=true;
  }
  for(i=wobs.length-1;i>=0;i--){var w=wobs[i];w.userData.wob-=dt;var k=Math.max(0,w.userData.wob);w.rotation.x=w.userData.rx+Math.sin(k*46)*.05*k/.32;if(k<=0)wobs.splice(i,1);dirty=true;}
  for(i=puffs.length-1;i>=0;i--){var p=puffs[i];p.t+=dt/(.55*Math.sqrt(p.k));var s=(1+p.t*2.4)*p.k;p.m.scale.set(s,s,1);p.m.material.opacity=.7*(1-p.t);if(p.t>=1){scene.remove(p.m);p.m.material.dispose();puffs.splice(i,1);}dirty=true;}
}
var wobs=[],ZN=null,puffGeo=null,bursts=[],bowKick=0;
var CHASE=!/[?&]nochase/.test(location.search),CH={on:0,w:0,hold:0,f:null,pos:null,tgt:null};
function puff(p,c,k){
  if(!puffGeo)puffGeo=new T.RingGeometry(.035,.05,24);
  var m=new T.Mesh(puffGeo,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.7,depthTest:false,fog:false}));m.position.set(p.x,p.y,TZ+.03);m.renderOrder=15;scene.add(m);puffs.push({m:m,t:0,k:k||1});
}
/* 맞은 자리에서 튀는 짚 부스러기(빗나가면 흙·풀). 작고 금방 가라앉음 */
function chips(p,grass){
  if(GP.soft)return;
  var n=grass?10:16,pos=new Float32Array(n*3),vel=[],i;
  for(i=0;i<n;i++){pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z+.03;var a=Math.random()*6.283,r=.4+Math.random()*1.3;vel.push(Math.cos(a)*r,Math.sin(a)*r*.8+.9,.6+Math.random()*1.6);}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));
  var m=new T.Points(g,new T.PointsMaterial({color:grass?"#6f8a45":"#e2c784",size:grass?.05:.042,sizeAttenuation:true,transparent:true,opacity:.95,depthWrite:false}));m.frustumCulled=false;scene.add(m);bursts.push({m:m,v:vel,t:0});
}
function stepBursts(dt){
  for(var i=bursts.length-1;i>=0;i--){var b=bursts[i],a=b.m.geometry.attributes.position,n=a.count,k;b.t+=dt;
    for(k=0;k<n;k++){b.v[k*3+1]-=5.5*dt;a.array[k*3]+=b.v[k*3]*dt;a.array[k*3+1]=Math.max(.02,a.array[k*3+1]+b.v[k*3+1]*dt);a.array[k*3+2]+=b.v[k*3+2]*dt;b.v[k*3+2]*=1-2.5*dt;}
    a.needsUpdate=true;b.m.material.opacity=Math.max(0,.95*(1-b.t/.8));dirty=true;
    if(b.t>=.8){scene.remove(b.m);b.m.geometry.dispose();b.m.material.dispose();bursts.splice(i,1);}}
}

/* ── 카메라 ── */
function freeMin(){return Math.max(120,Math.min(W,H-S.pt-S.pb));}
function zoomFov(){
  /* 과녁 지름(1.22m)이 빈 화면 짧은 쪽의 48% 가 되게 */
  var span=1.22/.48*(H/freeMin());return 2*Math.atan(span/2/(CZ-TZ))*180/Math.PI;
}
function wideFov(){return W<H?64:50;}
var camLane=3.5,demoT=0,vig=null;
function camera(dt){
  var z=S.zoomK,target=S.zoom;z+=(target-z)*Math.min(1,dt*(target>z?7:5));if(Math.abs(target-z)<.002)z=target;if(z!==S.zoomK){S.zoomK=z;dirty=true;}
  var lane=S.lane;camLane+=(lane-camLane)*Math.min(1,dt*6);if(Math.abs(lane-camLane)<.002)camLane=lane;else dirty=true;
  var lx=LX(camLane),e=z*z*(3-2*z);
  if(S.lookTab==="char"){
    var ax=lx+ARX;cam.fov=W<H?40:43;cam.position.set(ax+(W<H?3.3:3.8),1.2,ARZ-.9);cam.lookAt(ax,W<H?.75:.9,ARZ-.25);dirty=true;
  }else if(S.lookTab&&S.lookTab!=="face"){
    cam.fov=W<H?56:34;cam.position.set(lx-(W<H?.95:1.25),1.55,W<H?-1.15:-.75);cam.lookAt(lx+.1,W<H?1.3:1.42,-2.6);
  }else if(S.mode==="demo"&&!S.lookTab){
    demoT+=dt;var a=Math.sin(demoT*.11)*.5;cam.fov=wideFov();cam.position.set(Math.sin(demoT*.07)*1.3,EYE+.2,CZ+2.5);cam.lookAt(a*4,1.3,TZ);dirty=true;
  }else{
    var zf=S.lookTab==="face"?1:e;
    var bk=S.own||S.lookTab?0:1-zf;   /* 관전: 넓게 볼 때는 궁수 뒤에서 */
    cam.fov=wideFov()*Math.pow(zoomFov()/wideFov(),zf);cam.position.set(lx+bk*.8,EYE+bk*.22,CZ+bk*2.3);cam.lookAt(lx,TY+.12+(1-zf)*.1,TZ);
  }
  /* 내 화살을 따라가는 카메라: 날아가는 동안 뒤따르다가 과녁 앞에서 멈춰 꽂히는 것을 봄 */
  if(CH.on){
    if(!CH.f){CH.hold-=dt;if(CH.hold<=0)CH.on=0;}
    CH.w=Math.min(1,CH.w+dt*(CH.on?5.5:0));
  }else if(CH.w>0)CH.w=Math.max(0,CH.w-dt*2.6);
  if(CH.w>0&&S.mode==="play"&&!S.lookTab){
    var cw=CH.w*CH.w*(3-2*CH.w);cam.fov+=((W<H?56:40)-cam.fov)*cw;cam.position.lerp(CH.pos,cw);
    v2.set(lx,TY+.12,TZ).lerp(CH.tgt,cw);cam.lookAt(v2);dirty=true;
  }
  var off=Math.round((S.pb-S.pt)/2);if(off)cam.setViewOffset(W,H,0,off,W,H);else cam.clearViewOffset();
  cam.near=S.mode==="play"&&!S.lookTab&&S.zoomK>.6?.5:.08;   /* 확대할 때는 가까운 것이 없으므로 깊이 값을 먼 과녁 쪽에 더 촘촘히 씀 */
  cam.updateProjectionMatrix();
}
function frame(now){
  requestAnimationFrame(frame);if(!ok)return;
  var dt=Math.min(.05,(now-tNow)/1000||0);tNow=now;
  if(document.hidden)return;
  var st=S.cb?S.cb(dt,now):null;
  if(st){
    if(st.lane!=null)S.lane=st.lane;S.zoom=st.zoom?1:0;S.own=!!st.own;
    if(st.wind){S.wind=st.wind;}
    var aim=st.aim;ret.visible=!!aim&&S.zoomK>.5&&CH.w<.05;
    if(aim){ret.position.set(LX(S.lane)+aim.x,TY+aim.y,TZ+.035);var rs=1+.25*(1-(st.draw||0));ret.scale.set(rs,rs,1);}
    if(bowG){
      var d=st.draw||0,k=S.zoomK,show=st.armed!==false&&S.mode==="play";
      bowHolder.visible=k<.6&&show&&!S.lookTab;
      bowHolder.position.set(-.26+.12*d-k*.5,-.2+.06*d,-.9);bowHolder.rotation.set(0,.75-.55*d,-.1+.08*d);
      setString(bowG,d);nockArrow.visible=!!st.nock;seatArrow(bowG,nockArrow,d);
    }
  }else{ret.visible=false;if(bowHolder)bowHolder.visible=false;}
  /* 바람: 깃발이 천천히 따라옴 */
  var w=S.wind,dx=Math.cos(w.th),dz=-Math.sin(w.th),u=flagU.dir.value;u.x+=(dx-u.x)*Math.min(1,dt*2.5);u.y+=(dz-u.y)*Math.min(1,dt*2.5);
  flagU.sp.value+=(w.sp-flagU.sp.value)*Math.min(1,dt*2.5);flagU.t.value+=dt;
  stepDemo(dt);stepArchers(dt);stepMotes(dt);stepFlights(dt);stepBursts(dt);camera(dt);if(vig){var vo=(S.mode==='play'?S.zoomK*(1-CH.w):0).toFixed(2);if(vig._o!==vo){vig._o=vo;vig.style.opacity=vo;}}
  if(dispBow&&dispBow.visible){dispBow.rotation.y=.9+Math.sin(now/2600)*.5;}
  if(GP.go(now)){ren.render(scene,cam);AV.frames++;dirty=false;}
}
function layout(){
  W=Math.max(2,window.innerWidth);H=Math.max(2,window.innerHeight);
  ren.setPixelRatio(GP.ratio(W,H,QPR));ren.setSize(W,H,false);cam.aspect=W/H;dirty=true;
}
function lookApply(){
  var k=S.look;lanes.forEach(function(L){L.face.material.map=faceOf(k.face);});
  bowSkin(bowG,k.bow);bowSkin(dispBow,k.bow);
  if(nockArrow&&nockArrow.userData.k!==k.arrow){var n=reskin(nockArrow,k.arrow);if(n)nockArrow=n;}
  if(dispArrow&&dispArrow.userData.k!==k.arrow){var d=reskin(dispArrow,k.arrow);if(d)dispArrow=d;}
  dirty=true;
}

var AV=window.AV={frames:0,gfx:QSET,qual:QUAL,FACES:FACES,BOWS:BOWS,ARROWS:ARROWS,SEATC:SEATC,LANE_ORDER:[3,4,2,5,1,6,0,7],
  ready:function(){return ok;},
  whenAssets:function(f){if(assetsDone)f();else assetCb.push(f);},
  init:function(c){
    cv=c;
    return import("three").then(function(m){
      T=m;G3LOAD.three(T);v1=new T.Vector3();v2=new T.Vector3();ZN=new T.Vector3(0,0,-1);CH.pos=new T.Vector3();CH.tgt=new T.Vector3();vig=document.getElementById('vig');
      ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));GP.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      build();layout();ok=true;loadRange();
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  /* 첫 화면 뒤 배경 */
  demo:function(){S.mode="demo";S.cb=null;S.zoom=0;S.lookTab=null;if(dispBow){dispBow.visible=false;dispArrow.visible=false;}AV.reset();dirty=true;},
  /* 게임 중: cb(dt) → {lane, zoom, aim:{x,y}|null, draw, armed, nock, wind:{sp,th}} */
  play:function(cb){S.mode="play";S.cb=cb;S.lookTab=null;if(dispBow){dispBow.visible=false;dispArrow.visible=false;}},
  setPad:function(t,b){if(S.pt!==t||S.pb!==b){S.pt=t;S.pb=b;dirty=true;}},
  reset:function(){lanes.forEach(function(L){L.arrows.forEach(function(a){if(a)L.g.remove(a);});L.arrows=[];L.known=0;L.base=0;L.on=false;L.done=false;L.flag.material.uniforms.uCol.value.set("#d8d4c8");});flights.forEach(function(f){f.L.g.remove(f.a);});flights=[];wobs=[];CH.on=0;CH.w=0;CH.f=null;},
  /* 사로 상태 맞추기. list[lane]={shots:[[xmm,ymm,s]],look:"화살 꾸미기",c:"#색"} 또는 null. instant 면 날아가는 모습 없이 바로 꽂음 */
  sync:function(list,instant){
    for(var i=0;i<LN;i++){var L=lanes[i],d=list[i];if(!L)continue;   /* 장면이 다 서기 전에 불리면 건너뜀 */
      if(!d){L.done=false;if(L.on){L.on=false;L.flag.material.uniforms.uCol.value.set("#d8d4c8");}continue;}
      if(!L.on||L.c!==d.c){L.on=true;L.c=d.c;L.flag.material.uniforms.uCol.value.set(d.c);if(archers[i])archers[i].shirt.color.set(d.c);}
      if(archers[i]&&d.ch!=null)setChar(archers[i],d.ch);
      L.done=!!d.done;
      if(d.look&&d.look!==L.look){L.look=ARROWS[d.look]?d.look:"classic";L.arrows=L.arrows.map(function(a){return a?(reskin(a,L.look)||a):a;});}
      var n=d.shots.length;
      if(n<L.known){L.arrows.forEach(function(a){if(a)L.g.remove(a);});L.arrows=[];L.known=0;L.base=0;}
      for(var k=L.known;k<n;k++){var sh=d.shots[k];
        if(sh[2]<0)continue;
        if(instant||k<n-1||flights.some(function(f){return f.L===L&&f.idx===k;}))place(L,k,sh);
        else fly(L,k,{x:sh[0]/1000,y:sh[1]/1000},false);
      }
      L.known=n;
    }
    dirty=true;
  },
  /* 내 화살: 방장 답을 기다리지 않고 바로 날림 */
  shoot:function(lane,idx,hit){var L=lanes[lane];if(!L)return;if(L.known<=idx){L.known=idx+1;}fly(L,idx,hit,true);},
  busy:function(){return flights.length>0;},
  setLook:function(o){S.look={bow:BOWS[o.bow]?o.bow:"classic",arrow:ARROWS[o.arrow]?o.arrow:"classic",face:FACES[o.face]?o.face:"classic"};if(ok)lookApply();},
  myArrowLook:function(){return S.look.arrow;},
  /* 상점 화면: tab = bow | arrow | face */
  lookChar:function(ch){var a=archers[S.lane];if(a){setChar(a,ch);a.shirt.color.set(SEATC[0]);}},
  lookView:function(tab){
    S.lookTab=tab||null;S.mode="demo";S.cb=null;S.zoom=0;
    if(dispBow){var lx=LX(S.lane),on=tab==="bow"||tab==="arrow";dispBow.visible=on;dispArrow.visible=on;
      dispBow.position.set(lx+.1,1.45,-2.6);setString(dispBow,0);dispArrow.position.set(lx+.52,1.05,-2.45);dispArrow.rotation.set(Math.PI/2-.25,0,.3);dispArrow.scale.set(1.5,1.5,1.5);}
    dirty=true;
  },
  /* 과녁 면의 점(m)이 화면 어디인지(px) */
  project:function(lane,x,y){if(!ok)return null;v1.set(LX(lane)+x,TY+y,TZ).project(cam);return {x:(v1.x+1)/2*W,y:(1-v1.y)/2*H};},
  /* 지금 화면에서 과녁 면 1m 가 몇 px 인지 */
  pxPerM:function(){var f=cam.fov*Math.PI/180;return H/(2*Math.tan(f/2)*(CZ-TZ));},
  /* 끌어서 조준할 때 1m 가 몇 px 인지(다 당겼을 때 기준, 조금 둔하게) */
  aimScale:function(){var f=zoomFov()*Math.PI/180;return 1.15*H/(2*Math.tan(f/2)*(CZ-TZ));},
  info:function(){return {range:rangeOK,flights:flights.length,zoom:S.zoomK,calls:ren?ren.info.render.calls:0,tris:ren?ren.info.render.triangles:0,geo:ren?ren.info.memory.geometries:0,tex:ren?ren.info.memory.textures:0};},
  onEvent:null
};
})();
