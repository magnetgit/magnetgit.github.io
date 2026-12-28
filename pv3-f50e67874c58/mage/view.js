/* 견습 냥법사의 할로윈 밤 · 3D 화면. 판 상태를 받아 그리기만 합니다(규칙 판단 없음).
   모든 모양(동물 견습생·호박 꼬마·박쥐·허수아비·유령·마녀·사탕·마법)은 three.js 도형을 코드로 짜 맞춘 것입니다.
   판 좌표 (x, y) → 3D (x, 높이, -y). 카메라는 내 견습생을 위에서 비스듬히 따라갑니다.
   적·사탕·마법은 종류마다 InstancedMesh 하나로 그려서, 수백 마리가 나와도 그리기 횟수가 늘지 않습니다.
   맞았을 때는 번쩍이지 않고 색이 잠깐 부드럽게 밝아질 뿐입니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,pad={top:90,bot:40},lastDraw=0,camX=0,camY=0,camInit=false;
var groundMat,groundTex,heroes=[],inst={},decor=null,pulses=[],puffs=[],shadowI=null,orbI=null,zoneI=null,moon,fog;
var SK=window.SV;
/* 견습생 3종: 고양이·부엉이·여우 */
var HEROES=[
  {k:"cat",n:"고양이 견습생 나비",short:"나비",col:"#f2a65a",robe:"#5b3f9e",hat:"#3a2770",trim:"#ffcf5a",w:"bolt"},
  {k:"owl",n:"부엉이 견습생 부엉",short:"부엉",col:"#a8825c",robe:"#2f6b5b",hat:"#1f4a40",trim:"#9fe3c8",w:"pulse"},
  {k:"fox",n:"여우 견습생 단풍",short:"단풍",col:"#e0713a",robe:"#8e2f3e",hat:"#5e1d29",trim:"#ffd2a1",w:"swarm"}
];
/* 겉모습(상점): 망토 색 */
var ROBES={
  classic:{n:"기본 망토"},
  night:{n:"한밤 남색",robe:"#24306e",hat:"#151c48",trim:"#c9d4ff"},
  pumpkin:{n:"호박 주황",robe:"#d9671e",hat:"#7a3410",trim:"#2b1a0e"},
  ghost:{n:"유령 하양",robe:"#e9e6f2",hat:"#bdb7d0",trim:"#8f7fd6"},
  candy:{n:"사탕 분홍",robe:"#ee7fb0",hat:"#b8467c",trim:"#fff2a8"},
  star:{n:"별빛 보라",robe:"#5a2a8a",hat:"#2e1450",trim:"#ffe27a",stars:true}
};
var COLS=["#ffcf5a","#7fe0c4","#ff9f7a","#b9a6ff"];   /* 자리 색(이름표) */
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c,rep){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:4;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function hash(i,j){var h=(i*374761393+j*668265263)>>>0;h=(h^(h>>>13))*1274126177>>>0;return (h^(h>>>16))>>>0;}

/* ── 여러 도형을 한 덩어리로(꼭짓점 색 포함) ── */
function merge(parts){
  var pos=[],nor=[],col=[];
  parts.forEach(function(p){
    var g=p.g.index?p.g.toNonIndexed():p.g.clone();
    if(p.m)g.applyMatrix4(p.m);
    var a=g.attributes.position.array,n=g.attributes.normal.array,c=new T.Color(p.c);
    for(var i=0;i<a.length;i+=3){pos.push(a[i],a[i+1],a[i+2]);nor.push(n[i],n[i+1],n[i+2]);col.push(c.r,c.g,c.b);}
    g.dispose();
  });
  var o=new T.BufferGeometry();
  o.setAttribute("position",new T.Float32BufferAttribute(pos,3));o.setAttribute("normal",new T.Float32BufferAttribute(nor,3));o.setAttribute("color",new T.Float32BufferAttribute(col,3));
  return o;
}
function M(x,y,z,rx,ry,rz,sx,sy,sz){var m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0));m.compose(new T.Vector3(x||0,y||0,z||0),q,new T.Vector3(sx||1,sy==null?(sx||1):sy,sz==null?(sx||1):sz));return m;}
function S(r,w,h){return new T.SphereGeometry(r,w||12,h||8);}
function C(rt,rb,h,s){return new T.CylinderGeometry(rt,rb,h,s||10);}
function B(x,y,z){return new T.BoxGeometry(x,y,z);}
function K(r,h,s){return new T.ConeGeometry(r,h,s||10);}

/* ── 적 모양 (앞 = +z, 카메라 쪽) ── */
function foeGeo(k){
  if(k==="a"){/* 호박 꼬마: 주황 호박 머리 + 작은 몸통 + 웃는 얼굴 */
    var P=[{g:S(.34,14,10),m:M(0,.46,0,0,0,0,1.15,.85,1.1),c:"#e9781d"}];
    for(var i=0;i<6;i++)P.push({g:S(.08,6,5),m:M(Math.cos(i/6*Math.PI*2)*.3,.46,Math.sin(i/6*Math.PI*2)*.3,0,0,0,.6,3.2,.6),c:"#c65a10"});
    P.push({g:C(.04,.06,.14,6),m:M(0,.78,0,.2),c:"#3f6b25"},{g:K(.22,.22,10),m:M(0,.12,0,Math.PI),c:"#2a1840"});
    P.push({g:K(.06,.08,3),m:M(-.12,.52,.31,Math.PI/2,0,0,1,1,.5),c:"#ffd76a"},{g:K(.06,.08,3),m:M(.12,.52,.31,Math.PI/2,0,0,1,1,.5),c:"#ffd76a"},{g:B(.22,.04,.04),m:M(0,.36,.33),c:"#ffd76a"});
    return merge(P);
  }
  if(k==="b"){/* 박쥐: 동그란 몸 + 날개 두 장 */
    return merge([{g:S(.17,10,8),m:M(0,.9,0),c:"#3a2a52"},{g:K(.05,.12,4),m:M(-.08,1.08,0),c:"#3a2a52"},{g:K(.05,.12,4),m:M(.08,1.08,0),c:"#3a2a52"},
      {g:B(.42,.03,.2),m:M(-.28,.92,0,0,0,.35),c:"#4a3668"},{g:B(.42,.03,.2),m:M(.28,.92,0,0,0,-.35),c:"#4a3668"},
      {g:S(.035,6,4),m:M(-.06,.94,.15),c:"#ffcf5a"},{g:S(.035,6,4),m:M(.06,.94,.15),c:"#ffcf5a"}]);
  }
  if(k==="c"){/* 허수아비: 막대 + 짚 몸 + 자루 머리 + 모자 */
    return merge([{g:C(.05,.05,.9,6),m:M(0,.45,0),c:"#6b4a2a"},{g:C(.28,.36,.7,8),m:M(0,.9,0),c:"#c9a24e"},{g:B(1.1,.12,.12),m:M(0,1.1,0),c:"#8a6a3a"},
      {g:S(.26,10,8),m:M(0,1.45,0),c:"#d8c08a"},{g:C(.3,.3,.04,12),m:M(0,1.66,0),c:"#3b2a1a"},{g:C(.16,.2,.26,10),m:M(0,1.8,0),c:"#3b2a1a"},
      {g:S(.04,6,4),m:M(-.09,1.48,.24),c:"#2a1a10"},{g:S(.04,6,4),m:M(.09,1.48,.24),c:"#2a1a10"},{g:B(.18,.03,.03),m:M(0,1.36,.25),c:"#2a1a10"}]);
  }
  if(k==="e"){/* 유령 대장: 둥근 머리 + 치마처럼 퍼지는 아래 */
    return merge([{g:S(.75,16,12),m:M(0,1.5,0),c:"#e8e4f6"},{g:C(.75,1,1.1,16),m:M(0,.75,0),c:"#ddd8ef"},
      {g:S(.12,8,6),m:M(-.25,1.6,.66,0,0,0,1,1.4,.6),c:"#2a2440"},{g:S(.12,8,6),m:M(.25,1.6,.66,0,0,0,1,1.4,.6),c:"#2a2440"},{g:S(.12,8,6),m:M(0,1.3,.7,0,0,0,1.3,1,.6),c:"#2a2440"}]);
  }
  /* 심술 마녀: 긴 치마, 고깔모자, 빗자루 */
  return merge([{g:K(.85,1.7,14),m:M(0,.85,0),c:"#2b1d45"},{g:S(.42,14,10),m:M(0,1.95,0),c:"#8fc46a"},{g:K(.12,.3,6),m:M(0,1.9,.42,Math.PI/2),c:"#7aae58"},
    {g:C(.85,.85,.06,18),m:M(0,2.25,0),c:"#1d1430"},{g:K(.45,1.1,14),m:M(0,2.8,-.05,-.18),c:"#1d1430"},{g:C(.46,.46,.12,14),m:M(0,2.32,0),c:"#ff8c2a"},
    {g:S(.07,6,4),m:M(-.15,2.02,.38),c:"#ffcf5a"},{g:S(.07,6,4),m:M(.15,2.02,.38),c:"#ffcf5a"},
    {g:C(.04,.04,2.4,6),m:M(.9,.9,0,0,0,.25),c:"#7a5230"},{g:K(.22,.5,8),m:M(1.18,-.15,0,0,0,.25+Math.PI),c:"#d6b25a"}]);
}
/* 마법·사탕 모양 */
function boltGeo(){return merge([{g:S(.16,10,8),m:M(0,0,0,0,0,0,1,1,1.9),c:"#ffb347"},{g:K(.12,.4,8),m:M(0,0,-.35,-Math.PI/2),c:"#ff7a2a"}]);}
function birdGeo(){/* 종이새: 접은 종이 세모 두 장 */
  var g=new T.BufferGeometry(),v=new Float32Array([0,0,.22, -.24,.05,-.12, 0,.02,-.08, 0,0,.22, 0,.02,-.08, .24,.05,-.12]);
  g.setAttribute("position",new T.BufferAttribute(v,3));g.computeVertexNormals();
  var c=[];for(var i=0;i<6;i++)c.push(1,.98,.92);g.setAttribute("color",new T.Float32BufferAttribute(c,3));return g;}
function candyGeo(){return merge([{g:S(.13,10,8),c:"#ffffff"},{g:K(.09,.12,6),m:M(-.17,0,0,0,0,Math.PI/2),c:"#ffffff"},{g:K(.09,.12,6),m:M(.17,0,0,0,0,-Math.PI/2),c:"#ffffff"}]);}
function starGeo(){return merge([{g:new T.OctahedronGeometry(.2,0),c:"#ffe27a"}]);}

/* ── 동물 견습생 하나 (Group). 몸 색 = 털, 망토·모자 = 겉모습 ── */
function heroMesh(kind,look,cat){
  if(cat!=null&&CATG[cat])return catMesh(cat,look);
  var d=HEROES[kind]||HEROES[0],L=ROBES[look]||ROBES.classic,robe=L.robe||d.robe,hat=L.hat||d.hat,trim=L.trim||d.trim;
  var P=[
    {g:K(.38,.7,14),m:M(0,.36,0),c:robe},                                  /* 망토 */
    {g:S(.31,16,12),m:M(0,.88,0),c:d.col},                                  /* 머리 */
    {g:C(.42,.42,.04,18),m:M(0,1.13,-.04),c:hat},{g:K(.24,.56,14),m:M(0,1.42,-.1,-.3),c:hat},{g:C(.3,.3,.06,16),m:M(0,1.16,0),c:trim},
    {g:S(.06,8,6),m:M(-.12,.92,.27),c:"#1b1420"},{g:S(.06,8,6),m:M(.12,.92,.27),c:"#1b1420"},
    {g:C(.025,.025,.9,6),m:M(.34,.5,.12,0,0,-.15),c:"#7a5230"},{g:S(.07,8,6),m:M(.4,.96,.12),c:trim}   /* 지팡이 */
  ];
  if(d.k==="cat")P.push({g:K(.1,.2,4),m:M(-.2,1.1,0,0,0,.3),c:d.col},{g:K(.1,.2,4),m:M(.2,1.1,0,0,0,-.3),c:d.col},{g:K(.04,.06,3),m:M(0,.84,.3,Math.PI/2),c:"#ff8fa3"},
    {g:C(.04,.03,.5,6),m:M(-.3,.3,-.25,.6,0,.5),c:d.col});
  else if(d.k==="owl")P.push({g:S(.12,10,8),m:M(-.12,.92,.22),c:"#f6e6c4"},{g:S(.12,10,8),m:M(.12,.92,.22),c:"#f6e6c4"},{g:K(.05,.12,4),m:M(0,.8,.3,Math.PI/2+.4),c:"#f0a830"},
    {g:K(.07,.18,4),m:M(-.22,1.12,0,0,0,.5),c:d.col},{g:K(.07,.18,4),m:M(.22,1.12,0,0,0,-.5),c:d.col},{g:S(.2,10,8),m:M(-.33,.5,0,0,0,0,.4,1,.8),c:d.col},{g:S(.2,10,8),m:M(.33,.5,0,0,0,0,.4,1,.8),c:d.col});
  else P.push({g:K(.11,.3,4),m:M(-.2,1.14,0,0,0,.25),c:d.col},{g:K(.11,.3,4),m:M(.2,1.14,0,0,0,-.25),c:d.col},{g:S(.12,10,8),m:M(0,.82,.24,0,0,0,1,.8,1),c:"#fbe6d0"},{g:S(.04,6,4),m:M(0,.84,.36),c:"#1b1420"},
    {g:S(.16,10,8),m:M(0,.3,-.4,.5,0,0,.8,.8,2.2),c:d.col},{g:S(.09,8,6),m:M(0,.12,-.72),c:"#fbe6d0"});
  var g=new T.Group(),mesh;
  var AN=null;
  if(GLB[d.k]){mesh=new T.Mesh(GLB[d.k].g,new T.MeshStandardMaterial({map:heroMap(d.k,look),roughness:.75}));mesh.userData.sharedGeo=true;AN=walkMat(mesh.material);}
  else mesh=new T.Mesh(merge(P),new T.MeshStandardMaterial({vertexColors:true,roughness:.7}));
  g.add(mesh);mesh.renderOrder=2;
  var sil=silMat(AN);var so=new T.Mesh(mesh.geometry,sil);so.userData.sharedGeo=true;so.userData.sil=true;so.renderOrder=1;g.add(so);
  /* 별빛 망토: 작은 별 몇 개를 망토에 박음(움직이지 않음) */
  if(L.stars){var r=rng(7);for(var i=0;i<7;i++){var a=r()*Math.PI*2,y=.12+r()*.45,rr=.38*(1-y/.7)+.02;var s=new T.Mesh(new T.OctahedronGeometry(.035,0),new T.MeshBasicMaterial({color:0xffe27a}));s.position.set(Math.cos(a)*rr,y,Math.sin(a)*rr);g.add(s);}}
  /* 쓰러졌을 때 보이는 고리 */
  var ring=new T.Mesh(new T.RingGeometry(.55,.68,28),new T.MeshBasicMaterial({color:0xffcf5a,transparent:true,opacity:.0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);
  g.userData={kind:kind,look:look,mesh:mesh,ring:ring,sil:sil,gen:heroGen,an:AN,ph:0,mv:0,ry:0,px:null,py:0};
  return g;
}
/* 가려진 고양이 실루엣: 앞에 무언가(물체·몹)가 있는 곳에만 고양이 윤곽을 은은한 색으로 더함.
   깊이가 "더 먼" 곳에만 그리고(GreaterDepth), 고양이 몸(renderOrder 2)보다 먼저 그려 자기 몸에는 안 겹침. 번쩍임 없이 늘 같은 세기 */
var SILC=["#ffd27a","#7ad0ff","#9dff9a","#ff9ad6"];
function silMat(U){var m=new T.MeshBasicMaterial({color:0x000000,blending:T.AdditiveBlending,depthWrite:false,depthFunc:T.GreaterDepth,fog:false});
  if(U)walkMat(m,U);return m;}
/* 걷기 움직임: 뼈대 없이 꼭짓점 셰이더로. 발(아래 15%)은 번갈아 앞뒤로 딛고 들리고, 몸은 좌우로 살짝 기울고,
   머리는 걸음에 맞춰 통통, 쉴 때는 숨쉬듯 아주 조금. 맞았을 때는 잠깐 납작해짐. 꼭짓점 몇천 개라 GPU 부담 없음 */
function walkMat(m,U0){
  var U=U0||{uPh:{value:0},uMv:{value:0},uBr:{value:0},uHit:{value:0}};
  m.onBeforeCompile=function(sh){Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nuniform float uPh,uMv,uBr,uHit;").replace("#include <begin_vertex>",[
      "#include <begin_vertex>",
      "float hN=clamp(position.y/1.7,0.,1.),sd=position.x>0.?1.:-1.;",
      "float ft=1.-smoothstep(.05,.17,hN),hd=smoothstep(.42,.6,hN);",
      "transformed.z+=ft*sd*sin(uPh)*.13*uMv;",
      "transformed.y+=ft*max(0.,sd*cos(uPh))*.07*uMv;",
      "transformed.x+=sin(uPh)*.05*uMv*position.y;",
      "transformed.y+=hd*(abs(cos(uPh))*.035*uMv+uBr*.012);",
      "transformed.z+=uMv*.06*hN*hN;",
      "transformed.y*=1.-uHit*.14;transformed.xz*=1.+uHit*.08;"].join("\n"));};
  m.customProgramCacheKey=function(){return "mgwalk";};
  return U;
}
/* 고양이 8종 모델(assets/mage/3d/cat0~7.glb): 털 그림 한 장 + 모자(본체·띠·금 버클)·단안경·앞머리 같은 색 부품.
   부품마다 재질은 따로지만 걷기 셰이더 값(U)은 하나를 같이 씀. 상점 망토 색: 털 그림의 망토는 heroMap 과 같은 방식으로, 모자 본체는 색을 그대로 바꿈 */
var CATG={};
function catMesh(cat,look){
  var C=CATG[cat],L=ROBES[look]||ROBES.classic,g=new T.Group(),U={uPh:{value:0},uMv:{value:0},uBr:{value:0},uHit:{value:0}},main=null;
  C.parts.forEach(function(q){
    var m;
    if(q.map){m=new T.MeshStandardMaterial({map:catMap(cat,look),roughness:.75});}
    else{m=new T.MeshStandardMaterial({color:q.col.clone(),roughness:q.rough,metalness:q.metal});
      if(q.name==="hat"&&L.hat)m.color.set(L.robe||L.hat);if(q.name==="band"&&L.hat)m.color.set(L.hat);}
    walkMat(m,U);var me=new T.Mesh(q.g,m);me.userData.sharedGeo=true;me.renderOrder=2;if(q.map&&!main)main=me;g.add(me);
  });
  var sil=silMat(U);C.parts.forEach(function(q){var o=new T.Mesh(q.g,sil);o.userData.sharedGeo=true;o.userData.sil=true;o.renderOrder=1;g.add(o);});
  if(!main)main=g.children[0];
  var ring=new T.Mesh(new T.RingGeometry(.55,.68,28),new T.MeshBasicMaterial({color:0xffcf5a,transparent:true,opacity:.0,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);
  g.userData={kind:"c"+cat,look:look,mesh:main,ring:ring,sil:sil,gen:heroGen,an:U,ph:0,mv:0,ry:0,px:null,py:0};
  return g;
}
function catMap(cat,look){
  var key="c"+cat+":"+look;if(robeTex[key])return robeTex[key];
  var C=CATG[cat];GLB["c"+cat]={map:C.map,img:C.img};
  var t=heroMapOf("c"+cat,look,"cat");return t;
}
function loadCats(gl){
  for(var i=0;i<8;i++)(function(i){
    if(!has("cat"+i)){FAIL["cat"+i]=1;return;}
    gl.load(AS+"3d/cat"+i+".glb"+AV,function(r){
      var parts=[],map=null,img=null;
      r.scene.updateMatrixWorld(true);
      r.scene.traverse(function(o){if(!o.isMesh)return;var gm=deq(o.geometry.clone());gm.applyMatrix4(o.matrixWorld);var mt=o.material||{};
        if(mt.map){map=mt.map;map.colorSpace=T.SRGBColorSpace;map.anisotropy=G3GPU.soft?1:4;img=map.image;}
        parts.push({g:gm,map:!!mt.map,name:(mt.name||"").toLowerCase(),col:mt.color?mt.color.clone():new T.Color(1,1,1),rough:mt.roughness!=null?mt.roughness:.7,metal:mt.metalness||0});});
      if(!parts.length)return;
      CATG[i]={parts:parts,map:map,img:img};heroGen++;LD.done++;
    },undefined,function(){FAIL["cat"+i]=1;LD.done++;});LD.total++;
  })(i);
}
function disposeGroup(g){g.traverse(function(o){if(o.geometry&&!o.userData.sharedGeo)o.geometry.dispose();if(o.material)o.material.dispose();});}

/* ── 모델·그림 파일(assets/mage, 이 노트북에서 만든 것: 출처.md). 받기 전이나 못 받으면 위의 코드 도형을 그대로 씁니다.
   모델은 꼭짓점 수천 개짜리 가벼운 GLB(그림 한 장 포함)이고, 적은 종류마다 InstancedMesh 하나라 그리기 횟수는 그대로입니다.
   ?noassets 를 붙이면 파일을 받지 않습니다. ── */
var AS="../assets/mage/",AV="?v=1221-dk",NOAS=/[?&]noassets/.test(location.search),GLB={},heroGen=0;
/* 새 모델이 오기 전에는 옛 임시 모양을 보여 주지 않습니다(잠깐 옛 모양이 보였다 바뀌지 않게).
   못 받았거나(FAIL) 20초 동안 아무것도 더 안 오면(late) 그때 임시 모양으로 */
var FAIL={},T_LOAD=0,WAIT=20000;
function late(){if(NOAS)return true;if(!T_LOAD)return false;var n=performance.now();if(LD.done!==LD.n0||!LD.at){LD.n0=LD.done;LD.at=n;}return n-Math.max(T_LOAD,LD.at)>WAIT||n-T_LOAD>60000;}   /* 느린 연결이라도 계속 오고 있으면 기다림(최대 60초) */
function mayFall(f){return !!FAIL[f]||late();}
var GLBN={lantern:"lantern",tree:"tree"};   /* 몹은 아래 FK(m_*.glb)로 따로 받음. 예전 cat·owl·fox.glb 는 받지 않음 */
/* 받는 도구는 three 와 같이 바로 받기 시작(모델 파일은 meshopt 로 압축: 받는 크기 절반쯤) */
var J3="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
var GLP=NOAS?null:Promise.all([import(J3+"loaders/GLTFLoader.js"),import(J3+"libs/meshopt_decoder.module.js"),
  fetch(AS+"3d/list.json"+AV).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;})]);
/* 3d/list.json: 저장소에 실제로 있는 모델 이름 목록. 여기 없는 파일은 받지 않고 바로 임시 모양으로(404 를 내지 않음). 새 모델을 넣으면 한 줄 더함 */
var HAVE=null;
function has(f){return !HAVE||HAVE[f];}
/* 받은 개수: MV.loaded() 가 true 면 다 받음(또는 못 받은 것은 임시 모양으로 넘어감) */
var LD={total:0,done:0},bgmSent=false;
function allLoaded(){return NOAS||(LD.total>0&&LD.done>=LD.total)||late();}
function bgmLate(){if(bgmSent)return;bgmSent=true;if(window.MAGE_BGM_FILE)window.MAGE_BGM_FILE();}
/* 압축(정수로 줄인) 꼭짓점 값을 보통 소수로 풀기: 모양을 옮기거나(applyMatrix4) 늘리기 전에 */
function deq(g){for(var n in g.attributes){var a=g.attributes[n];if(a.array instanceof Float32Array&&!a.isInterleavedBufferAttribute)continue;
  var c=a.itemSize,f=new Float32Array(a.count*c);for(var i=0;i<a.count;i++)for(var j=0;j<c;j++)f[i*c+j]=a.getComponent?a.getComponent(i,j):[a.getX(i),a.getY(i),a.getZ(i),a.getW(i)][j];
  g.setAttribute(n,new T.BufferAttribute(f,c));}return g;}
/* 견습생 망토 바꿔 입히기: 모델 그림에서 망토·모자 색(색상각 h ± w, 밝기 lmax 이하)만 골라 새 색으로 칠함 */
var ROBEHUE={cat:{h:278,w:26,lmax:.62},owl:{h:165,w:24,lmax:.55},fox:{h:352,w:16,lmax:.42}};
function loadAssets(){
  if(NOAS){bgmLate();return;}T_LOAD=performance.now();
  GLP.then(function(m){
    var gl=new m[0].GLTFLoader();gl.setMeshoptDecoder(m[1].MeshoptDecoder);
    if(m[2]&&m[2].length){HAVE={};m[2].forEach(function(n){HAVE[n]=1;});}
    loadCats(gl);                                  /* 받는 순서: 고양이 → 몹 → 맵 물체·건물·지형 */
    loadWorld(gl);
    Object.keys(GLBN).forEach(function(k){
      if(!has(GLBN[k])){FAIL[GLBN[k]]=1;return;}
      LD.total++;gl.load(AS+"3d/"+GLBN[k]+".glb"+AV,function(r){
        var mesh=null;r.scene.updateMatrixWorld(true);r.scene.traverse(function(o){if(o.isMesh&&!mesh)mesh=o;});if(!mesh){LD.done++;return;}
        var g=deq(mesh.geometry.clone());g.applyMatrix4(mesh.matrixWorld);
        var map=mesh.material&&mesh.material.map;if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=G3GPU.soft?1:4;}
        GLB[k]={g:g,map:map,img:map&&map.image};useGLB(k);LD.done++;
      },undefined,function(){FAIL[GLBN[k]]=1;LD.done++;});
    });
  },function(){T_LOAD=1;bgmLate();});
}
function glbMat(k,extra){var o={map:GLB[k].map,roughness:.75};for(var q in extra)o[q]=extra[q];return new T.MeshStandardMaterial(o);}
function useGLB(k){
  var G=GLB[k];
  if(inst[k]&&CAP[k]){                    /* 적: 같은 InstancedMesh 의 모양·재질만 바꿈(색 바꾸기 instanceColor 는 그대로) */
    var m=inst[k],g=G.g;if(k==="b"){g=g.clone();g.translate(0,.62,0);}
    m.geometry.dispose();m.geometry=g;m.material.dispose();m.material=glbMat(k,k==="e"?{transparent:true,opacity:.9}:{});
  }else if(decor&&decor[k]){              /* 바닥 장식 */
    var d=decor[k];d.geometry.dispose();d.geometry=G.g;d.material.dispose();
    d.material=glbMat(k,k==="lantern"?{emissive:new T.Color("#ff9a3a"),emissiveMap:G.map,emissiveIntensity:.55}:{roughness:.9});
  }else if(ROBEHUE[k]){heroGen++;}        /* 견습생: 다음 그리기 때 새 모양으로 */
}
var robeTex={};
function hexHsl(c){var x=new T.Color(c),o={};x.getHSL(o);return o;}
function heroMap(kind,look){return heroMapOf(kind,look,kind);}
function heroMapOf(kind,look,hk){
  var key=kind+":"+look;if(robeTex[key])return robeTex[key];
  var G=GLB[kind],L=ROBES[look]||ROBES.classic;
  if(!L.robe||!G.img){robeTex[key]=G.map;return G.map;}
  var img=G.img,w=img.width,h=img.height,c=canvas(w,h),x=c.getContext("2d");x.drawImage(img,0,0);
  var d=x.getImageData(0,0,w,h),p=d.data,R=ROBEHUE[hk],to=hexHsl(L.robe),base=hexHsl(HEROES.filter(function(q){return q.k===hk;})[0].robe),col=new T.Color(),hs={};
  for(var i=0;i<p.length;i+=4){
    col.setRGB(p[i]/255,p[i+1]/255,p[i+2]/255,T.LinearSRGBColorSpace);col.getHSL(hs,T.LinearSRGBColorSpace);   /* 그림 값 그대로(sRGB) 비교 */
    var dh=Math.abs(hs.h*360-R.h);if(dh>180)dh=360-dh;
    if(dh>R.w||hs.s<.22||hs.l>R.lmax||hs.l<.03)continue;
    col.setHSL(to.h,to.s,Math.min(.95,hs.l*to.l/Math.max(.08,base.l)),T.LinearSRGBColorSpace);
    p[i]=col.r*255;p[i+1]=col.g*255;p[i+2]=col.b*255;
  }
  x.putImageData(d,0,0);
  var t=new T.CanvasTexture(c);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:4;
  robeTex[key]=t;return t;
}

/* ── 바닥: 달빛 호박밭 (이어 붙는 그림) ── */
function groundTexture(){
  var S=512,c=canvas(S,S),x=c.getContext("2d"),r=rng(3),i;
  x.fillStyle="#2e4a33";x.fillRect(0,0,S,S);
  for(i=0;i<900;i++){x.fillStyle="rgba("+(r()<.5?"40,70,45":"22,40,30")+","+(.35+r()*.4)+")";var px=r()*S,py=r()*S;x.fillRect(px,py,2+r()*3,5+r()*7);}
  for(i=0;i<10;i++){x.fillStyle="rgba(60,44,34,"+(.25+r()*.25)+")";x.beginPath();x.ellipse(r()*S,r()*S,20+r()*40,10+r()*24,r()*3,0,7);x.fill();}
  for(i=0;i<40;i++){x.fillStyle="rgba(150,120,190,"+(.12+r()*.18)+")";x.beginPath();x.arc(r()*S,r()*S,1.5+r()*2,0,7);x.fill();}
  return tex(c,true);
}
/* 이어지는 장식: 16×16 칸마다 무덤돌·호박등·마른 나무·울타리·버섯을 같은 자리에 둡니다 */
var CH=16;
function decorGeos(){
  return {
    lantern:merge([{g:S(.42,14,10),m:M(0,.34,0,0,0,0,1.2,.85,1.1),c:"#e9781d"},{g:C(.05,.07,.18,6),m:M(0,.68,0),c:"#3f6b25"},
      {g:K(.09,.12,3),m:M(-.15,.42,.4,Math.PI/2,0,0,1,1,.5),c:"#ffe08a"},{g:K(.09,.12,3),m:M(.15,.42,.4,Math.PI/2,0,0,1,1,.5),c:"#ffe08a"},{g:B(.3,.06,.05),m:M(0,.24,.42),c:"#ffe08a"}]),
    stone:merge([{g:B(.7,.9,.22),m:M(0,.45,0),c:"#6f6a80"},{g:C(.35,.35,.22,12,1),m:M(0,.9,0,Math.PI/2),c:"#6f6a80"},{g:B(.08,.36,.03),m:M(0,.62,.12),c:"#4b4660"},{g:B(.28,.08,.03),m:M(0,.66,.12),c:"#4b4660"}]),
    tree:merge([{g:C(.12,.22,2,7),m:M(0,1,0),c:"#3a2c2a"},{g:C(.05,.09,1,5),m:M(.35,1.7,0,0,0,-.8),c:"#3a2c2a"},{g:C(.04,.08,.9,5),m:M(-.3,1.9,.1,.2,0,.9),c:"#3a2c2a"},{g:C(.03,.06,.6,5),m:M(0,2.2,-.2,-.5),c:"#3a2c2a"}]),
    fence:merge([{g:B(.08,.7,.08),m:M(-.6,.35,0),c:"#5a4636"},{g:B(.08,.8,.08),m:M(0,.4,0),c:"#5a4636"},{g:B(.08,.65,.08),m:M(.6,.33,0),c:"#5a4636"},{g:B(1.4,.08,.05),m:M(0,.5,.05,0,0,.05),c:"#6b5442"},{g:B(1.4,.08,.05),m:M(0,.25,.05,0,0,-.04),c:"#6b5442"}]),
    shroom:merge([{g:C(.05,.06,.22,6),m:M(0,.11,0),c:"#e8dcc8"},{g:S(.15,10,6,0),m:M(0,.22,0,0,0,0,1,.55,1),c:"#9b5bd4"},{g:C(.04,.05,.16,6),m:M(.18,.08,.08),c:"#e8dcc8"},{g:S(.1,8,6),m:M(.18,.16,.08,0,0,0,1,.55,1),c:"#7fd4b0"}])
  };
}
var DK=["lantern","stone","tree","fence","shroom"],DCAP=120;
function buildDecor(){
  var geos=decorGeos(),o={};
  DK.forEach(function(k){
    var m=new T.InstancedMesh(geos[k],new T.MeshStandardMaterial({vertexColors:true,roughness:.85,emissive:k==="lantern"?new T.Color("#ff8a2a"):new T.Color(0),emissiveIntensity:k==="lantern"?.35:0}),DCAP);
    m.count=0;m.frustumCulled=false;scene.add(m);o[k]=m;
  });
  o.key="";return o;
}
var dm=null;
function updDecor(cx,cy,mp){
  var ci=Math.floor(cx/CH),cj=Math.floor(cy/CH),key=mp+":"+ci+","+cj+":"+(GLB.lantern?1:0)+(GLB.tree?1:0)+(late()?1:0),DS=(DKM[mp]||DK).filter(function(k){return (k!=="lantern"&&k!=="tree")||GLB[k]||mayFall(k);});if(decor.key===key)return;decor.key=key;
  dm=dm||new T.Matrix4();var n={};DK.forEach(function(k){n[k]=0;});
  for(var i=ci-2;i<=ci+2;i++)for(var j=cj-2;j<=cj+2;j++){
    var h=hash(i,j),r=rng(h%233280),cnt=3+(h%4);
    for(var q=0;q<cnt;q++){
      var k=DS[Math.floor(r()*DS.length)],x=(i+r())*CH,y=(j+r())*CH;
      if(Math.abs(x)<3&&Math.abs(y)<3)continue;           /* 처음 자리는 비움 */
      if(n[k]>=DCAP)continue;
      if(SK&&SK.terrBusy&&SK.terrBusy(mp,x,y,.6))continue;      /* 지형지물 위 장식은 건너뜀 */
      var s=k==="tree"?.9+r()*.5:.8+r()*.4;
      dm.compose(new T.Vector3(x,0,-y),new T.Quaternion().setFromEuler(new T.Euler(0,k==="lantern"||k==="stone"?(r()-.5)*.8:r()*6.28,0)),new T.Vector3(s,s,s));
      decor[k].setMatrixAt(n[k]++,dm);
    }
  }
  DK.forEach(function(k){decor[k].count=n[k];decor[k].instanceMatrix.needsUpdate=true;});
}

/* ── 몹 20종 + 맵 물체·건물·가장자리 (assets/mage/3d/m_*, p_*, b_*.glb) ──
   game.js 는 MV.KINDS 가 있으면 진짜 몹 종류(e.k)를 그대로 넘겨 줍니다. 종류마다 InstancedMesh 하나.
   모델을 받기 전·못 받으면 비슷한 옛 코드 도형(FOLD)으로 그립니다. */
var FK=["a","b","c","d","x","h","p","g","gshy","j","j2","s","w","m","f","k","e","z1","z2","z3","z4"];
var FOLD={a:"a",j:"a",j2:"a",p:"a",k:"a",b:"b",f:"b",w:"b",h:"b",g:"b",gshy:"b",c:"c",d:"c",x:"c",m:"c",s:"c",e:"e",z1:"z",z2:"z",z3:"z",z4:"z"};
var FSRC={j2:"j",gshy:"g"};                                    /* 따로 모델이 없으면 이 모델을 씀 */
var FSC={j2:.6,w:.35};                                               /* 모델 크기 배율 */
var FCAP={a:240,b:240,j:160,j2:160,g:120,gshy:60,k:8,e:4,z1:2,z2:2,z3:2,z4:2};
var FLY={b:[.55,.15,6],f:[.5,.12,5],w:[.45,.1,4],g:[.25,.12,3],gshy:[.25,.1,2.5],h:[.35,.12,3],e:[.25,.15,2],z2:[.5,.2,1.5],z3:[.3,.2,1.4],z4:[.45,.2,1.5]};
var HOP={a:10,j:7,j2:9,p:8,d:9,x:7,m:5,s:12,c:3,k:2,z1:3};   /* 걷는 몹: 통통 튀는 빠르기 */
var FG={},FPOS={},fposT=0;
/* 맵 물체(engine PROPK·LANDK), 건물(PLACEK), 숨은 물건, 가장자리 */
var PK=["pumpkin","hay","lantern","scarecrowpost","tree","mushroom","cauldron","stump","tomb","deadtree","statue","crypt","pillar","well","bookpile","lanterntower","bigcauldron","belltower","clocktower"];
var LANDS={lanterntower:1,bigcauldron:1,belltower:1,clocktower:1};
var BK=["hut","barn","hollow","witchhut","crypthouse","chapel","classroom","greenhouse"];
var LK=["chest","page","pile","bell","broom","cookie","glass"];
var WM={},WI={},WF={},wallI=null,edgeOK=0,groundN=-1;
var TK=SK&&SK.TRK?Object.keys(SK.TRK):[];   /* 지형지물(engine TRK): t_<이름>.glb */
function normGeo(g){g.computeBoundingBox();var b=g.boundingBox;g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);g.computeBoundingBox();return g;}
function loadModel(gl,file,cb){
  if(!has(file)){FAIL[file]=1;return;}
  LD.total++;gl.load(AS+"3d/"+file+".glb"+AV,function(r){
    var mesh=null;r.scene.updateMatrixWorld(true);r.scene.traverse(function(o){if(o.isMesh&&!mesh)mesh=o;});if(!mesh){LD.done++;return;}
    var g=deq(mesh.geometry.clone());g.applyMatrix4(mesh.matrixWorld);normGeo(g);
    var map=mesh.material&&mesh.material.map;if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=G3GPU.soft?1:4;}
    cb({g:g,map:map});LD.done++;
  },undefined,function(){FAIL[file]=1;LD.done++;});
}
function useFoe(k,G){
  var m=inst[k];if(!m)return;var g=G.g;if(FSC[k]){g=g.clone();g.scale(FSC[k],FSC[k],FSC[k]);}
  m.geometry.dispose();m.geometry=g;m.material.dispose();
  m.material=new T.MeshStandardMaterial({map:G.map,roughness:.7,transparent:k==="g"||k==="gshy"||k==="e"||k==="z3",opacity:k==="g"||k==="gshy"?.85:k==="e"||k==="z3"?.92:1});
  m.userData.glb=true;
}
function loadWorld(gl){
  /* 몹: 제 모델(m_<종류>)이 목록에 없으면 예전 모델을 같은 묶음(FOLD)의 임시 모델로 */
  var OLDF={a:"pumpkin",b:"bat",c:"scarecrow",e:"ghost",z:"witch"},want={};
  FK.forEach(function(k){if(FSRC[k]&&!has("m_"+k))return;var f=has("m_"+k)?"m_"+k:OLDF[FOLD[k]];(want[f]=want[f]||[]).push(k);
    FK.forEach(function(q){if(FSRC[q]===k&&!has("m_"+q))want[f].push(q);});});
  Object.keys(want).forEach(function(f){loadModel(gl,f,function(G){want[f].forEach(function(k){if(f.indexOf("m_")===0)FG[k]=G;useFoe(k,G);});});
    if(FAIL[f])want[f].forEach(function(k){FAIL["m_"+k]=1;});});
  PK.forEach(function(k){loadModel(gl,(LANDS[k]?"b_":"p_")+k,function(G){WM[k]=G;mkW(k,G,LANDS[k]?2:90);});});
  BK.forEach(function(k){loadModel(gl,"b_"+k,function(G){WM[k]=G;mkW(k,G,6);});});
  LK.forEach(function(k){loadModel(gl,"b_"+k,function(G){WM[k]=G;mkW(k,G,6);});});
  TK.forEach(function(k){loadModel(gl,"t_"+k,function(G){var T0=SK.TRK&&SK.TRK[k];
    if(T0&&T0.sh==="b"){var b=G.g.boundingBox;if(b.max.z-b.min.z>b.max.x-b.min.x){G.g.rotateY(Math.PI/2);normGeo(G.g);}}   /* 긴 쪽을 x 로 */
    if(ELEV[k])G.hg=heightGrid(G.g);
    WM["t_"+k]=G;mkW("t_"+k,G,40);});});
  for(var i=0;i<4;i++)(function(i){loadModel(gl,"b_edge"+i,function(G){WM["edge"+i]=G;mkW("edge"+i,G,60);edgeOK++;});})(i);
}
/* ── 올라서는 지형(언덕·계단): 모델 윗면 높이를 16×16 칸으로 재 두고, 그 위의 고양이·몹·마법을 그 높이만큼 올려 그림(파묻히지 않게).
   풀잎 끝이 튀지 않게 칸마다 꼭짓점 높이의 70% 값을 씀 ── */
var ELEV={hill:1,stairs:1},HGN=16,ELP=null,ELM=-1;
function heightGrid(g){var b=g.boundingBox,P=g.attributes.position,C=[],i;for(i=0;i<HGN*HGN;i++)C.push([]);
  var sx=(b.max.x-b.min.x)||1,sz=(b.max.z-b.min.z)||1;
  for(i=0;i<P.count;i++){var gx=Math.min(HGN-1,Math.floor((P.getX(i)-b.min.x)/sx*HGN)),gz=Math.min(HGN-1,Math.floor((P.getZ(i)-b.min.z)/sz*HGN));C[gz*HGN+gx].push(P.getY(i));}
  var H=new Float32Array(HGN*HGN);for(i=0;i<C.length;i++){var a=C[i];if(!a.length)continue;a.sort(function(p,q){return p-q;});H[i]=a[Math.floor(a.length*.7)];}
  return {H:H,x0:b.min.x,z0:b.min.z,sx:sx,sz:sz};}
function hgAt(G,mx,mz){var q=G.hg,fx=(mx-q.x0)/q.sx*HGN-.5,fz=(mz-q.z0)/q.sz*HGN-.5;if(fx<-.5||fz<-.5||fx>HGN-.5||fz>HGN-.5)return 0;
  var x0=Math.max(0,Math.min(HGN-1,Math.floor(fx))),z0=Math.max(0,Math.min(HGN-1,Math.floor(fz))),x1=Math.min(HGN-1,x0+1),z1=Math.min(HGN-1,z0+1),tx=Math.max(0,Math.min(1,fx-x0)),tz=Math.max(0,Math.min(1,fz-z0)),H=q.H;
  return (H[z0*HGN+x0]*(1-tx)+H[z0*HGN+x1]*tx)*(1-tz)+(H[z1*HGN+x0]*(1-tx)+H[z1*HGN+x1]*tx)*tz;}
function elevAt(x,y){
  if(ELM!==DMAP){ELM=DMAP;ELP=SK.terrAll?SK.terrAll(DMAP).filter(function(p){return ELEV[p.k];}):[];}
  var best=0;for(var i=0;i<ELP.length;i++){var p=ELP[i],T0=SK.TRK[p.k],G=WM["t_"+p.k],m=WI["t_"+p.k];if(!G||!G.hg||!m)continue;var u=m.userData,s=p.s||1,
    ext=T0.sh==="c"?T0.r*s:Math.max(T0.l,T0.w)*s/2;var dx=x-p.x,dy=y-p.y;if(Math.abs(dx)>ext+.5||Math.abs(dy)>ext+.5)continue;
    var sc=T0.sh==="c"?2*T0.r*s/u.w:T0.l*s/u.wx,a=p.a||0,c=Math.cos(a),sn=Math.sin(a),lu=dx*c+dy*sn,lv=-dx*sn+dy*c;
    var h=hgAt(G,lu/sc,-lv/sc)*sc;if(h>best)best=h;}
  return best;}
/* 가려서 비켜 줄 때 키 큰 물체(높이 4.5 넘음)는 위쪽을 다 지우고 부딪히는 밑동만 옅게 남김.
   카메라 코앞에 온 부분은 거의 안 보이게(높은 탑 꼭대기가 화면을 덮지 않게): x 안쪽은 안 그림, y 밖은 그대로. placeCam 이 카메라 거리에 맞춤 */
var UNR={value:null};
/* 물체(바닥 x,y 에서 높이 top 까지, 반지름 ex)가 그 거리 안에 들어왔는지 */
function nearCam(x,y,top,ex){var c=cam.position,dx=x-c.x,dz=-y-c.z,dy=Math.max(0,c.y-top),q=UNR.value.y+ex;return dx*dx+dz*dz+dy*dy<q*q;}
function mkW(k,G,n){
  var m=new T.InstancedMesh(G.g,new T.MeshStandardMaterial({map:G.map,roughness:.85,
    emissive:k==="lantern"||k==="lanterntower"?new T.Color("#ff9a3a"):new T.Color(0),emissiveMap:k==="lantern"||k==="lanterntower"?G.map:null,emissiveIntensity:k==="lantern"||k==="lanterntower"?.5:0}),n);
  m.count=0;m.frustumCulled=false;scene.add(m);WI[k]=m;
  var b=G.g.boundingBox;m.userData={w:Math.max(b.max.x-b.min.x,b.max.z-b.min.z),wx:b.max.x-b.min.x,h:b.max.y-b.min.y,n:n};
  /* 고양이를 가리는 것만 옮겨 그리는 반투명 짝(물체마다 투명도 iA) */
  var fm=m.material.clone();fm.transparent=true;
  fm.onBeforeCompile=function(sh){sh.uniforms.uNr=UNR;sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute float iA;varying float vA;varying float vWY;").replace("#include <begin_vertex>","#include <begin_vertex>\nvA=iA;vWY=(instanceMatrix*vec4(position,1.)).y;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying float vA;varying float vWY;uniform vec2 uNr;").replace("#include <alphatest_fragment>","diffuseColor.a*=mix(vA+.6*(1.-smoothstep(.06,.3,vA)),vA,smoothstep(.8,1.9,vWY))*smoothstep(uNr.x,uNr.y,length(vViewPosition));if(diffuseColor.a<.004)discard;\n#include <alphatest_fragment>");};
  var f=new T.InstancedMesh(G.g,fm,12);f.geometry=G.g;f.count=0;f.frustumCulled=false;f.userData={n:12,a:new T.InstancedBufferAttribute(new Float32Array(12),1)};
  /* 같은 모양을 쓰므로 iA 는 짝 전용 모양 사본에(꼭짓점 배열은 같이 씀) */
  var fg=new T.BufferGeometry();for(var an in G.g.attributes)fg.setAttribute(an,G.g.attributes[an]);if(G.g.index)fg.setIndex(G.g.index);fg.boundingBox=G.g.boundingBox;
  fg.setAttribute("iA",f.userData.a);f.geometry=fg;f.renderOrder=3;scene.add(f);WF[k]=f;
}
function haveAll(list){for(var i=0;i<list.length;i++)if(!WI[list[i]])return false;return true;}
/* 다 받았거나, 아직 받는 중이면(못 받은 것 없음) 이쪽이 그림. 하나라도 못 받으면 spellfx 임시 모양으로 */
function mine(list,file){if(haveAll(list))return true;if(late())return false;for(var i=0;i<list.length;i++)if(FAIL[file(list[i])])return false;return true;}
/* 맵마다 바닥 그림 */
function setGround(n){
  if(n===groundN)return;groundN=n;
  if(NOAS){groundOn(groundTex0);return;}
  new T.TextureLoader().load(AS+"ground"+n+".webp"+AV,function(t){
    if(groundN!==n){t.dispose();return;}
    t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.anisotropy=G3GPU.soft?1:4;groundOn(t);
  },undefined,function(){if(groundN===n)groundOn(groundTex0);});
}
/* 바닥: 그림이 오기 전에는 맵 색 한 가지로 칠해 둠(코드로 그린 옛 바닥이 먼저 보이지 않게) */
var groundTex0=null,GCOL=["#24331f","#241b30","#2a3038","#34363c"];
function groundOn(t){if(groundTex!==t&&groundTex!==groundTex0&&groundTex)groundTex.dispose();t.repeat.copy(groundTex0.repeat);groundTex=t;groundMat.map=t;groundMat.color.set(0xffffff);groundMat.needsUpdate=true;}
var DKM=[["lantern","fence","shroom"],["shroom","tree"],["stone","tree","fence"],["stone","shroom"]];   /* 맵마다 작은 장식 */
var wc={};
function wput(k,x,h,y,ry,s){var m=WI[k];if(!m||wc[k]>=m.userData.n)return;tv.set(x,h,-y);te.set(0,ry||0,0);tq.setFromEuler(te);one.set(s,s,s);tm.compose(tv,tq,one);m.setMatrixAt(wc[k]++,tm);}
/* ── 큰 물체가 고양이를 가리면: 그 물체만 서서히 흐리게(투명도 .3, 화면을 넓게 덮는 키 큰 탑은 .13). 카메라는 고양이 남쪽(-y) 위 50° 에서 내려다봄.
   고양이 몸 가운데(.6)에서 카메라 쪽으로 가는 줄이 물체 바닥 모양 안·물체 높이 아래를 지나면 가린다고 봄 ── */
var OCH=[],FDA={},fdT=0,fdDt=0,TAN50=Math.tan(50*Math.PI/180),FADE_A=.3;
function occBy(x,y,top,fp){
  if(top<1.1)return false;var L=(top-.6)/TAN50,ex=fp.r!=null?fp.r:Math.max(fp.l,fp.w);
  for(var i=0;i<OCH.length;i++){var hx=OCH[i][0],hy=OCH[i][1];
    if(Math.abs(hx-x)>ex+.5||hy<y-ex-.4||hy-L>y+ex)continue;
    for(var q=0;q<=L+.01;q+=.3){var px=hx,py=hy-q,dx=px-x,dy=py-y;
      if(fp.r!=null){if(dx*dx+dy*dy<(fp.r+.3)*(fp.r+.3))return true;}
      else{var c=Math.cos(fp.a),s=Math.sin(fp.a),u=dx*c+dy*s,v=-dx*s+dy*c;if(Math.abs(u)<fp.l+.3&&Math.abs(v)<fp.w+.3)return true;}}}
  return false;}
var fc={};
function wputO(k,x,h,y,ry,s,fp){
  var m=WI[k],f=WF[k];if(!m)return;if(k.charAt(1)==="_"&&ELEV[k.slice(2)]){wput(k,x,h,y,ry,s);return;}var u=m.userData,key=k+"|"+(x*10|0)+"|"+(y*10|0);
  if(!fp)fp={r:u.w*s/2*.8};
  var occ=occBy(x,y,h+u.h*s,fp),a=FDA[key],nr=nearCam(x,y,h+u.h*s,u.w*s*.75);
  if(occ||nr||a!=null){a=a==null?1:a[0];a+=((occ?(u.h*s>4.5?0:FADE_A):1)-a)*Math.min(1,fdDt*3.5);
    if(!occ&&!nr&&a>.985){delete FDA[key];}else{FDA[key]=[a,fdT];
      if(f&&fc[k]<f.userData.n){var j=fc[k]++;tv.set(x,h,-y);te.set(0,ry||0,0);tq.setFromEuler(te);one.set(s,s,s);tm.compose(tv,tq,one);f.setMatrixAt(j,tm);f.userData.a.setX(j,a);return;}}}
  wput(k,x,h,y,ry,s);
}
function drawWorld(st,t){
  for(var k in WI)wc[k]=0;for(k in WF)fc[k]=0;
  fdDt=fdT?Math.min(.1,Math.max(0,t-fdT)):0;fdT=t;
  OCH=[];st.H.forEach(function(h){if(!h.gone)OCH.push([h.x,h.y]);});
  var my=st.H[meIdx]||st.H[0],nw=0;
  /* 맵 물체 */
  VW.drawsProps=mine(PK,function(k){return (LANDS[k]?"b_":"p_")+k;});
  if(VW.drawsProps)(st.P||[]).forEach(function(p){var u=WI[p.k]&&WI[p.k].userData;if(!u)return;
    var s=(p.s||1)*(LANDS[p.k]?p.r*2.6/u.w:1);wputO(p.k,p.x,elevAt(p.x,p.y),p.y,p.a||0,s);});
  /* 건물: 밖에서는 모델, 안에 들어가면 모델을 숨기고 낮은 둥근 벽만 */
  VW.drawsPlaces=mine(BK.concat(LK),function(k){return "b_"+k;});
  if(VW.drawsPlaces&&my)(st.PL||[]).forEach(function(p){
    if(Math.abs(p.x-my.x)>30||Math.abs(p.y-my.y)>26)return;
    var inside=Math.hypot(my.x-p.x,my.y-p.y)<p.r+.3,u=WI[p.k]?WI[p.k].userData:{w:1},ry=Math.atan2(Math.cos(p.door),-Math.sin(p.door));
    if(!inside&&WI[p.k])wputO(p.k,p.x,0,p.y,ry,p.r*2.3/u.w,{r:p.r*1.05});
    else for(var i=0;i<16;i++){var a=i/16*Math.PI*2,da=Math.atan2(Math.sin(a-p.door),Math.cos(a-p.door));if(Math.abs(da)<.6||nw>=200)continue;
      tv.set(p.x+Math.cos(a)*p.r,.35,-(p.y+Math.sin(a)*p.r));te.set(0,a+Math.PI/2,0);tq.setFromEuler(te);one.set(1.05,.7,.3);tm.compose(tv,tq,one);wallI.setMatrixAt(nw,tm);tc.set(WALLC[p.k]||"#888");wallI.setColorAt(nw++,tc);}
    if(!p.got&&inside){var lk=p.it==="relic"?(p.rel||"bell"):p.it,lu=WI[lk]&&WI[lk].userData;if(lu)wput(lk,p.x,.25+Math.sin(t*2+p.id)*.1,p.y,t*1.2,.75/Math.max(lu.h,lu.w*.8));}
  });
  wallI.count=nw;wallI.instanceMatrix.needsUpdate=true;if(wallI.instanceColor)wallI.instanceColor.needsUpdate=true;
  /* 지형지물: 크기 1 = engine TRK 의 r(둥근 것 지름 2r) 또는 l(긴 것 길이) */
  var TKl=TK.map(function(k){return "t_"+k;});VW.drawsTerrain=mine(TKl,function(k){return k;});
  if(VW.drawsTerrain)(st.TR||[]).forEach(function(p){var T0=SK.TRK[p.k],m=WI["t_"+p.k];if(!T0||!m)return;var u=m.userData,s=p.s||1;
    wputO("t_"+p.k,p.x,0,p.y,p.a||0,T0.sh==="c"?2*T0.r*s/u.w:T0.l*s/u.wx,T0.sh==="c"?{r:T0.r*s}:{l:T0.l*s/2,w:T0.w*s/2,a:p.a||0});});
  /* 맵 가장자리 */
  var ek="edge"+(st.map||0);VW.drawsEdge=mine(["edge0","edge1","edge2","edge3"],function(k){return "b_"+k;});
  if(VW.drawsEdge&&WI[ek]&&my&&SK.MAPHALF){var H=SK.MAPHALF,u=WI[ek].userData,L=3,s=L/u.w;
    for(var q=-12;q<=12;q++){var x=Math.round(my.x/L)*L+q*L,y=Math.round(my.y/L)*L+q*L;
      if(Math.abs(my.y-H)<24&&Math.abs(x)<=H)wput(ek,x,0,H+.3,0,s);
      if(Math.abs(my.y+H)<24&&Math.abs(x)<=H)wputO(ek,x,0,-H-.3,Math.PI,s,{l:L/2,w:.6,a:0});
      if(Math.abs(my.x-H)<26&&Math.abs(y)<=H)wput(ek,H+.3,0,y,-Math.PI/2,s);
      if(Math.abs(my.x+H)<26&&Math.abs(y)<=H)wput(ek,-H-.3,0,y,Math.PI/2,s);}}
  for(k in WI){WI[k].count=wc[k];WI[k].instanceMatrix.needsUpdate=true;}
  for(k in WF){var f=WF[k];f.count=fc[k];if(fc[k]){f.instanceMatrix.needsUpdate=true;f.userData.a.needsUpdate=true;}}
  for(k in FDA)if(FDA[k][1]!==fdT)delete FDA[k];   /* 이번에 안 그린 것(화면 밖)은 잊음 */
}
var WALLC={hut:"#8a6a44",barn:"#a0522d",hollow:"#5a3d2a",witchhut:"#5a4a6a",crypthouse:"#7a7f90",chapel:"#9a9488",classroom:"#a8907a",greenhouse:"#7fb0a0"};

/* ── 장면 ── */
var CAP={a:260,b:260,c:120,e:4,z:2};
function build(){
  scene=new T.Scene();
  scene.background=new T.Color("#141024");
  fog=new T.Fog("#1a1430",20,40);scene.fog=fog;
  cam=new T.PerspectiveCamera(40,1,.5,80);
  scene.add(new T.HemisphereLight(0xc9bcff,0x2a3a26,1.35));
  var l=new T.DirectionalLight(0xdcd6ff,1.25);l.position.set(-4,10,6);scene.add(l);
  /* 바닥 */
  groundTex=groundTex0=groundTexture();groundTex.repeat.set(10,10);
  groundMat=new T.MeshStandardMaterial({color:GCOL[0],roughness:1});
  var gr=new T.Mesh(new T.PlaneGeometry(80,80),groundMat);gr.rotation.x=-Math.PI/2;scene.add(gr);inst.ground=gr;
  /* 달(하늘 대신 바닥 저 멀리 은은한 빛) */
  decor=buildDecor();
  /* 둥근 그림자 */
  var sc=canvas(64,64),sx=sc.getContext("2d"),gg=sx.createRadialGradient(32,32,2,32,32,30);gg.addColorStop(0,"rgba(0,0,0,.5)");gg.addColorStop(1,"rgba(0,0,0,0)");sx.fillStyle=gg;sx.fillRect(0,0,64,64);
  shadowI=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tex(sc),transparent:true,depthWrite:false}),700);shadowI.frustumCulled=false;shadowI.position.y=.02;scene.add(shadowI);
  /* 적 */
  var og={};
  FK.forEach(function(k){
    var o=FOLD[k],n=FCAP[k]||100;og[o]=og[o]||foeGeo(o);
    var m=new T.InstancedMesh(og[o],new T.MeshStandardMaterial({vertexColors:true,roughness:.6,transparent:o==="e",opacity:o==="e"?.88:1}),n);
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);
    m.count=0;m.frustumCulled=false;scene.add(m);inst[k]=m;
  });
  /* 건물 안 낮은 벽 */
  wallI=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.9}),200);
  wallI.instanceColor=new T.InstancedBufferAttribute(new Float32Array(200*3).fill(1),3);wallI.count=0;wallI.frustumCulled=false;scene.add(wallI);
  /* 마법 */
  inst.bolt=new T.InstancedMesh(boltGeo(),new T.MeshBasicMaterial({vertexColors:true}),200);
  inst.swarm=new T.InstancedMesh(birdGeo(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),200);
  inst.candy=new T.InstancedMesh(candyGeo(),new T.MeshStandardMaterial({vertexColors:true,roughness:.35,emissive:new T.Color("#402040"),emissiveIntensity:.6}),340);
  inst.candy.instanceColor=new T.InstancedBufferAttribute(new Float32Array(340*3).fill(1),3);
  inst.orb=new T.InstancedMesh(starGeo(),new T.MeshBasicMaterial({vertexColors:true}),24);
  ["bolt","swarm","candy","orb"].forEach(function(k){inst[k].count=0;inst[k].frustumCulled=false;scene.add(inst[k]);});
  /* 얼음 발자국 */
  var zc=canvas(64,64),zx=zc.getContext("2d"),zg=zx.createRadialGradient(32,32,4,32,32,31);zg.addColorStop(0,"rgba(190,235,255,.75)");zg.addColorStop(.7,"rgba(120,200,255,.45)");zg.addColorStop(1,"rgba(120,200,255,0)");zx.fillStyle=zg;zx.fillRect(0,0,64,64);
  zoneI=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:tex(zc),transparent:true,depthWrite:false,color:0xffffff,blending:T.AdditiveBlending}),160);
  zoneI.instanceColor=new T.InstancedBufferAttribute(new Float32Array(160*3).fill(1),3);
  zoneI.count=0;zoneI.frustumCulled=false;zoneI.position.y=.03;scene.add(zoneI);
  /* 바람 고리(퍼지면서 옅어짐) · 쓰러질 때 연기 */
  for(var i=0;i<10;i++){var p=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({color:0xbff3e0,transparent:true,opacity:0,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.y=.06;p.visible=false;scene.add(p);pulses.push({m:p,t:0});}
  for(i=0;i<40;i++){var f=new T.Mesh(new T.CircleGeometry(.4,14),new T.MeshBasicMaterial({color:0xb9a6ff,transparent:true,opacity:0,depthWrite:false}));f.rotation.x=-Math.PI/2;f.position.y=.05;f.visible=false;scene.add(f);puffs.push({m:f,t:0});}
}
/* 카메라: 내 견습생을 화면 가운데(위·아래 단추를 뺀 가운데)에 두고 따라감 */
function fit(){
  cam.aspect=W/H;var portrait=W/H<.9;
  var span=portrait?12:17;                 /* 화면 너비에 보이는 땅 길이 */
  var dist=span/2/Math.tan(cam.fov*Math.PI/360)/Math.max(.55,cam.aspect);
  if(!portrait)dist=Math.min(dist,19);
  VW.dist=Math.max(10,Math.min(22,dist));
  cam.updateProjectionMatrix();
  var e=cam.projectionMatrix.elements,cy=((pad.bot-pad.top)/H);e[9]=-cy;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}
function placeCam(x,y){
  var pit=50*Math.PI/180,d=VW.dist;
  cam.position.set(x,Math.sin(pit)*d,-y+Math.cos(pit)*d);cam.lookAt(x,0,-y);UNR.value.set(d*.3,d*.62);
  inst.ground.position.set(x,0,-y);groundTex.offset.set(x/8,y/8);
  updDecor(x,y,ST?ST.map||0:0);
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H,1.75));ren.setSize(W,H,false);fit();}

/* ── 그리기 ── */
var tm,tq,tv,te,tc,one;
/* 다리 위 높이: 그 자리가 다리 위이거나, 다리 위 고양이 둘레(3.5) 안이면 다리 판 높이만큼 올림(맴도는 마법·장판이 다리 밑에 묻히지 않게) */
var HDK=[],DMAP=0;
function deckAt(x,y){var d=SK.deckH?SK.deckH(DMAP,x,y):0,e=elevAt(x,y);if(e>d)d=e;for(var i=0;i<HDK.length;i++){var q=HDK[i];if(q[2]>d&&Math.abs(q[0]-x)<3.5&&Math.abs(q[1]-y)<3.5)d=q[2];}return d;}
function setI(m,i,x,h,y,ry,s,sy){tv.set(x,h+deckAt(x,y),-y);te.set(0,ry||0,0);tq.setFromEuler(te);one.set(s||1,sy||s||1,s||1);tm.compose(tv,tq,one);m.setMatrixAt(i,tm);}
var ST=null,meIdx=0;
function draw(now,dt){
  var st=ST;if(!st)return;
  DMAP=st.map||0;HDK=[];if(SK.deckH)st.H.forEach(function(h){if(h.gone)return;var d=SK.deckH(DMAP,h.x,h.y);if(d>0)HDK.push([h.x,h.y,d]);});
  var t=now/1000,i,n;
  /* 카메라 */
  var my=st.H[meIdx]||st.H[0];
  if(my){if(!camInit){camX=my.x;camY=my.y;camInit=true;}var f=1-Math.exp(-dt*7);camX+=(my.x-camX)*f;camY+=(my.y-camY)*f;}
  placeCam(camX,camY);
  var ns=0;
  /* 견습생 */
  st.H.forEach(function(h,s){
    var g=heroes[s];
    if(h.cat!=null&&!CATG[h.cat]&&!mayFall("cat"+h.cat)){if(g)g.visible=false;return;}   /* 고양이 모델을 받는 중 */
    var hkey=h.cat!=null&&CATG[h.cat]?"c"+h.cat:typeof h.hk==="number"?"cat":h.hk;
    if(!g||g.userData.kind!==hkey||g.userData.look!==(h.look||"classic")||g.userData.gen!==heroGen){if(g){scene.remove(g);disposeGroup(g);}g=heroes[s]=heroMesh(typeof h.hk==="number"?"cat":h.hk,h.look||"classic",h.cat);scene.add(g);}
    g.visible=!h.gone;if(h.gone)return;
    var u0=g.userData,ang=Math.atan2(h.fx,-h.fy);   /* 앞(+z 모양)을 움직이는 쪽으로 */
    if(u0.an){                               /* 모델: 실제 움직인 거리만큼 걸음, 몸은 천천히 돌아섬 */
      var dd=u0.px==null?0:Math.hypot(h.x-u0.px,h.y-u0.py);u0.px=h.x;u0.py=h.y;
      var sp=dt>0?Math.min(1,dd/dt/4):0;u0.mv+=((h.down?0:sp>.08?1:0)-u0.mv)*Math.min(1,dt*10);
      u0.ph+=dd*5.2+(u0.mv<.05?0:0);u0.an.uPh.value=u0.ph;u0.an.uMv.value=u0.mv;u0.an.uBr.value=Math.sin(t*2.4+s);
      u0.an.uHit.value=Math.max(0,h.hurtT||0)/.35;
      var da=Math.atan2(Math.sin(ang-u0.ry),Math.cos(ang-u0.ry));u0.ry+=da*Math.min(1,dt*12);ang=u0.ry;
      g.position.set(h.x,h.down?0:Math.abs(Math.sin(u0.ph))*.04*u0.mv,-h.y);
    }else{var bob=h.down?0:Math.abs(Math.sin(t*9+s))*(h.mv?.08:.02);g.position.set(h.x,bob,-h.y);}
    g.rotation.set(h.down?-Math.PI/2*.9:(u0.an?-.38:0),ang,0);   /* 모델은 카메라 쪽으로 살짝 젖혀 모자 아래 얼굴이 보이게 */
    if(h.down)g.position.y=.3;
    g.position.y+=deckAt(h.x,h.y);   /* 다리 위면 다리 판 위로 */
    var u=g.userData;u.ring.material.opacity=h.down?.35+.25*Math.min(1,(h.rev||0)/3):0;
    /* 무적 시간: 깜빡이지 않고 반투명으로만 */
    g.traverse(function(o){if(o.isMesh&&o!==u.ring&&!o.userData.sil){o.material.transparent=h.inv>0;o.material.opacity=h.inv>0?.6:1;}});
    if(u.sil){tc.set(SILC[s%4]).multiplyScalar(h.down?.25:.45);u.sil.color.copy(tc);}
    if(ns<700)setI(shadowI,ns++,h.x,0,h.y,0,1.1);
  });
  for(i=st.H.length;i<heroes.length;i++)if(heroes[i])heroes[i].visible=false;
  /* 적 */
  /* 적: 움직이는 쪽을 보고, 나는 몹은 둥실, 걷는 몹은 통통 */
  var cnt={};FK.forEach(function(k){cnt[k]=0;});
  if(t-fposT>5){fposT=t;var live={};st.E.forEach(function(e){live[e.id]=1;});for(var q in FPOS)if(!live[q])delete FPOS[q];}
  st.E.forEach(function(e){
    var k0=e.k==="z"?"z2":e.k,k=k0==="g"&&e.shy?"gshy":k0,m=inst[k];if(!m||cnt[k]>=(FCAP[k]||100))return;
    var gl=m.userData.glb;if(!gl&&!mayFall("m_"+k))return;            /* 모델을 받는 중 */
    var j=cnt[k]++,F=SK.FOE[k0]||SK.FOE.a,ph=(e.id||0)*1.7,h=0,s=1,sy=1;
    var P=FPOS[e.id];if(!P)P=FPOS[e.id]={x:e.x,y:e.y,ry:0};
    var dx=e.x-P.x,dy=e.y-P.y;if(dx*dx+dy*dy>1e-5){var a=Math.atan2(dx,-dy),da=Math.atan2(Math.sin(a-P.ry),Math.cos(a-P.ry));P.ry+=da*Math.min(1,dt*8);}P.x=e.x;P.y=e.y;
    var fl=FLY[k],hp=HOP[k0],ry=gl?P.ry:0;
    if(fl)h=(gl?fl[0]:0)+Math.sin(t*fl[2]+ph)*fl[1];
    else if(hp){sy=1+Math.sin(t*hp+ph)*.06;s=1/Math.sqrt(sy);}
    if(k0==="b"||k0==="f")ry+=Math.sin(t*14+ph)*.2;
    if(!gl&&k0==="c")ry=Math.sin(t*3+ph)*.15;
    setI(m,j,e.x,h,e.y,ry,s,sy);
    var hk=e.hf>0?Math.min(1,e.hf/.18):0;
    if(e.frz)tc.setRGB(.75,.9,1.25);else tc.setRGB(1+hk*.5,1+hk*.35,1+hk*.35);m.setColorAt(j,tc);
    if(ns<700)setI(shadowI,ns++,e.x,0,e.y,0,F.r*2.2);
  });
  FK.forEach(function(k){inst[k].count=cnt[k];inst[k].instanceMatrix.needsUpdate=true;if(inst[k].instanceColor)inst[k].instanceColor.needsUpdate=true;});
  /* 맵 */
  setGround(st.map||0);drawWorld(st,t);
  /* 날아가는 마법 */
  var nb=0,nw=0;
  st.B.forEach(function(b){
    if(b.hide)return;                       /* spellfx.js 가 따로 그리는 마법 */
    var ang=Math.atan2(b.vx,-b.vy);
    var bs=b.s||1;if(b.c)tc.set(b.c);else tc.setRGB(1,1,1);   /* 마법마다 색(c)·크기(s)를 줄 수 있음 */
    if((b.v||b.k)==="swarm"){if(nw<200){tv.set(b.x,.7+Math.sin(t*12+b.x)*.08,-b.y);te.set(Math.sin(t*20+b.y)*.3,ang,0);tq.setFromEuler(te);one.set(1.3*bs,1.3*bs,1.3*bs);tm.compose(tv,tq,one);inst.swarm.setMatrixAt(nw,tm);inst.swarm.setColorAt(nw++,tc);}}
    else if(nb<200){setI(inst.bolt,nb,b.x,.6,b.y,ang,bs);inst.bolt.setColorAt(nb++,tc);}
  });
  inst.bolt.count=nb;inst.swarm.count=nw;inst.bolt.instanceMatrix.needsUpdate=inst.swarm.instanceMatrix.needsUpdate=true;
  if(inst.bolt.instanceColor)inst.bolt.instanceColor.needsUpdate=true;if(inst.swarm.instanceColor)inst.swarm.instanceColor.needsUpdate=true;
  /* 별 구슬(돌기) */
  var no=0;(st.O||[]).forEach(function(o){if(no<24){setI(inst.orb,no++,o[0],.6,o[1],t*3,1);}});
  inst.orb.count=no;inst.orb.instanceMatrix.needsUpdate=true;
  /* 얼음 발자국 */
  var nz=0;st.Z.forEach(function(z){if(nz>=160)return;var a=Math.min(1,z.life/(z.max||1)*1.6);setI(zoneI,nz,z.x,0,z.y,0,z.r*(.55+.45*a));if(z.c)tc.set(z.c).multiplyScalar(.6*a);else tc.setRGB(.38*a,.44*a,.55*a);zoneI.setColorAt(nz,tc);nz++;});
  zoneI.count=nz;zoneI.instanceMatrix.needsUpdate=true;zoneI.instanceColor.needsUpdate=true;
  /* 사탕 */
  var nc=0,CC=["#ff8fb8","#ffd25a","#8fe3ff","#b9a6ff","#9cf09c"];
  st.X.forEach(function(g,q){if(nc>=340)return;var big=g.v>=4;setI(inst.candy,nc,g.x,.3+Math.sin(t*3+q)*.06,g.y,t*1.5+q,big?1.5:1);tc.set(CC[(g.v>=30?3:big?1:g.c!=null?g.c%5:q%5)]);inst.candy.setColorAt(nc,tc);nc++;});
  inst.candy.count=nc;inst.candy.instanceMatrix.needsUpdate=true;inst.candy.instanceColor.needsUpdate=true;
  shadowI.count=ns;shadowI.instanceMatrix.needsUpdate=true;
  /* 효과 */
  pulses.forEach(function(p){if(p.t>0){p.t=Math.max(0,p.t-dt*2.2);var k=1-p.t;p.m.scale.setScalar(.2+k*p.r);p.m.material.opacity=p.t*.45;p.m.visible=p.t>0;}});
  puffs.forEach(function(p){if(p.t>0){p.t=Math.max(0,p.t-dt*1.8);p.m.scale.setScalar(.4+(1-p.t)*.9);p.m.material.opacity=p.t*.35;p.m.visible=p.t>0;}});
  /* 이름표·체력 막대 (화면 위 글씨) */
  if(VW.onLabels)VW.onLabels(st.H.map(function(h){if(h.gone)return null;tv.set(h.x,1.85,-h.y).project(cam);return {x:(tv.x+1)/2*W,y:(1-tv.y)/2*H};}));
  if(VW.onDraw)VW.onDraw(st,now,dt);      /* 다른 파일(spellfx.js 등)이 효과를 덧그리는 자리 */
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.05,(now-(last||now))/1000);last=now;
  if(VW.tick)VW.tick(dt,now);
  if(!bgmSent&&T_LOAD&&allLoaded())bgmLate();
  if(document.hidden||!G3GPU.go(now))return;
  if(VW.idle&&now-lastDraw<48)return;     /* 쉬는 화면은 초당 20장 */
  var ddt=Math.min(.1,(now-(lastDraw||now))/1000);lastDraw=now;
  draw(now,ddt);ren.render(scene,cam);VW.frames++;
}
var last=0;
var VW=window.MV={
  deckAt:function(x,y){return deckAt(x,y);},HEROES:HEROES,ROBES:ROBES,COLS:COLS,KINDS:FK,loaded:function(){return allLoaded();},progress:function(){return {done:LD.done,total:LD.total};},drawsProps:false,drawsPlaces:false,drawsEdge:false,drawsTerrain:false,frames:0,tick:null,idle:true,dist:16,onLabels:null,
  init:function(c){
    cv=c;
    return import("three").then(function(m){
      T=m;tm=new T.Matrix4();tq=new T.Quaternion();tv=new T.Vector3();te=new T.Euler();tc=new T.Color();one=new T.Vector3(1,1,1);UNR.value=new T.Vector2(5,11);
      ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;G3GPU.tune(ren,T);
      build();layout();window.addEventListener("resize",layout);requestAnimationFrame(frame);loadAssets();
    });
  },
  ready:function(){return !!ren;},
  scene:function(){return {T:T,scene:scene,cam:cam};},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  /* st: {H:[{x,y,fx,fy,hk,look,down,rev,inv,mv,gone}], E:[{id,k,x,y,hf}], B:[{k,x,y,vx,vy}], O:[[x,y]], Z:[{x,y,r,life,max}], X:[{x,y,v}]} */
  show:function(st,me){ST=st;if(me!==meIdx){meIdx=me|0;camInit=false;}},
  jump:function(){camInit=false;},
  pulse:function(x,y,r){var p=pulses.filter(function(q){return q.t<=0;})[0]||pulses[0];p.t=1;p.r=r;p.m.position.set(x,.06+deckAt(x,y),-y);p.m.visible=true;},
  puff:function(x,y,col){var p=puffs.filter(function(q){return q.t<=0;})[0];if(!p)return;p.t=1;p.m.material.color.set(col||"#b9a6ff");p.m.position.set(x,.05+deckAt(x,y),-y);p.m.visible=true;},
  /* 판 좌표 → 화면(CSS px) */
  screen:function(x,y,h){if(!ren)return null;var v=new T.Vector3(x,h||0,-y).project(cam);var r=cv.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};}
};
})();
