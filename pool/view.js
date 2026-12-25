/* 포켓볼 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음). 공의 움직임은 phys.js.
   무늬는 ../assets/pool 의 그림을 쓰고, 못 받으면 코드로 만든 무늬로 대신합니다(?noassets 로 확인). 물리 (x,y) → 3D (x, 높이, -y) */
(function(){
"use strict";
var T=null,P=window.PPHYS,R=P.R,R0=P.R,kind="pool",tables={},ren,scene,cam,cv,W=1,H=1,dirty=true,lastT=0;
var pad={top:90,bot:110,side:64},mode="top",camPos=null,camAt=null,wantPos=null,wantAt=null;
var balls=[],q=[],tex_=[],cue,curve,tMats={},guide={},rings=[],fxOn=false,fxT=0,bed;
var sim=null,fall=[],potFx=null,potT=0;
var aim={on:false,hand:0,b:null,dx:1,dy:0,p:0,legal:[],bad:[],ox:0,oy:0,ci:0,a:0,sb:0,e:0};
var look={ball:"classic",cue:"classic",table:"classic"},shot={ball:"classic",cue:"classic"};
var COL=["#f4f1e6","#f0c02c","#2456b8","#d2312c","#5c3a92","#ee7b22","#1f8a4c","#8c2230","#1d1d20"];

/* ── 꾸미기: 색과 무늬를 정하는 값 ── */
var BALLS={
  classic:{},
  marble:{vein:"rgba(60,50,40,.22)",white:"#efe9dd"},
  candy:{white:"#fff3f7",cols:["","#ffc94d","#5ab0ff","#ff5d78","#b07bff","#ff9a4d","#4fd08a","#e0559a","#4a3550"],trail:"#ff9ac0"},
  jade:{white:"#e6f3ea",cols:["","#d8c34a","#2f7fa0","#c25b4a","#6a5aa0","#d08a3a","#2f9a6a","#8a4a5a","#16302a"],vein:"rgba(255,255,255,.2)",trail:"#7fe0b0"},
  ember:{white:"#fff0dc",cols:["","#ffb52e","#a8552a","#e0301e","#7a2440","#ff7a1f","#8a7a2a","#6a1414","#150a08"],trail:"#ff7a2e",fx:["lava","#ff5a14","#ff9a3a",.55]},
  night:{white:"#dfe6ff",cols:["","#ffe27a","#3f6bff","#ff5f8f","#9a6bff","#ffa25f","#4fd6b8","#b05fd6","#0d1030"],trail:"#8fa8ff",fx:["nebula","#7a5cff","#3a8aff",.55]},
  gold:{white:"#fff3c4",band:"#b88a1e",trail:"#ffd668",metal:.35,fx:["sheen","#ffd98a","#fff0c8",.4]}
};
var CUES=window.PCUE.SKINS;          /* 큐 모양과 오라는 cue.js */
var TABLES={
  classic:{cloth:"#1f7a52",wood:"#5a331c",mark:"#e8dcc0"},
  blue:{cloth:"#2a62a8",wood:"#3a2a22",mark:"#e6eef8"},
  wine:{cloth:"#8a2a40",wood:"#2c1a16",mark:"#f0d8b0"},
  night:{cloth:"#2c2f6b",wood:"#15162c",mark:"#b8c4ff"},
  gold:{cloth:"#1c5a48",wood:"#b88a2e",mark:"#fff2c0",metal:.55}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
/* 그림 파일: 한 번 받은 것은 계속 씁니다. 다 받으면 cb(무늬) */
var AB="../assets/pool/",got={},NOA=/[?&]noassets/.test(location.search);
function pic(n,cb,rep){
  if(NOA) return;
  var g=got[n];
  if(!g){g=got[n]={t:null,w:[]};new T.TextureLoader().load(AB+n+".webp",function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);}t.userData={keep:true};g.t=t;g.w.forEach(function(f){f(t);});g.w=[];dirty=true;},undefined,function(){got[n]=null;});}
  if(g.t) cb(g.t); else g.w.push(cb);
}
function setMap(m,t){if(m.map===t)return;if(m.map&&!(m.map.userData&&m.map.userData.keep))m.map.dispose();m.map=t;m.needsUpdate=true;dirty=true;}
function has(n){return !!(got[n]&&got[n].t);}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function std(o){return new T.MeshStandardMaterial(o);}
function bas(o){return new T.MeshBasicMaterial(o);}
function ballColor(d,i){return (d.cols&&d.cols[i>8?i-8:i])||COL[i>8?i-8:i];}
function ballTex(i,k){
  var d=BALLS[k]||BALLS.classic,c=canvas(256,128),x=c.getContext("2d"),w=d.white||COL[0],r=rng(i*7+3);
  x.fillStyle=i===0||i>8?w:ballColor(d,i);x.fillRect(0,0,256,128);
  if(i>8){x.fillStyle=ballColor(d,i);x.fillRect(0,36,256,56);}
  if(d.band&&i){x.fillStyle=d.band;x.fillRect(0,i>8?33:14,256,3);x.fillRect(0,i>8?92:111,256,3);}
  if(d.vein){x.strokeStyle=d.vein;for(var v=0;v<9;v++){x.lineWidth=.6+r()*1.6;x.beginPath();var a=r()*256,b=r()*128;x.moveTo(a,b);x.bezierCurveTo(a+r()*70,b+r()*50-25,a+r()*110-30,b+r()*70-35,a+r()*140-30,b+r()*90-45);x.stroke();}}
  if(i===0){x.fillStyle="#d2312c";[[64,64],[192,64],[128,4],[0,64],[128,64],[256,64],[128,124]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],3.4,0,7);x.fill();});return tex(c);}
  [64,192].forEach(function(u){x.fillStyle="#fffdf5";x.beginPath();x.arc(u,64,20,0,7);x.fill();x.fillStyle="#14141a";x.font="800 25px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(String(i),u,66);
    if(i===6||i===9)x.fillRect(u-7,76,14,2.4);});
  return tex(c);
}
/* 3구·4구 공: 0 흰 공, 1 노란 공, 2·3 빨간 공. 도는 것이 보이게 작은 점을 찍음 */
var CARC=["#f4f1e6","#f2c21b","#d2232a","#d2232a"],CARD=["#d2312c","#b0261c","#fff6ea","#fff6ea"];
function caromTex(i){
  var c=canvas(256,128),x=c.getContext("2d");x.fillStyle=CARC[i];x.fillRect(0,0,256,128);
  var g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,"rgba(255,255,255,.08)");g.addColorStop(1,"rgba(0,0,0,.08)");x.fillStyle=g;x.fillRect(0,0,256,128);
  x.fillStyle=CARD[i];[[64,64],[192,64],[128,6],[0,64],[128,64],[256,64],[128,122]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],3.2,0,7);x.fill();});
  return tex(c);
}
function blobTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,4,32,32,32);g.addColorStop(0,"rgba(0,0,0,.62)");g.addColorStop(.55,"rgba(0,0,0,.3)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
function clothTex(k){
  var d=TABLES[k]||TABLES.classic,c=canvas(1024,512),x=c.getContext("2d"),r=rng(9),i;
  x.fillStyle=d.cloth;x.fillRect(0,0,1024,512);
  for(i=0;i<5200;i++){x.fillStyle=i%2?"rgba(255,255,255,.025)":"rgba(0,0,0,.04)";x.fillRect(r()*1024,r()*512,2,1);}
  var g=x.createRadialGradient(512,256,80,512,256,640);g.addColorStop(0,"rgba(255,255,255,.13)");g.addColorStop(1,"rgba(0,0,0,.28)");x.fillStyle=g;x.fillRect(0,0,1024,512);
  x.strokeStyle=d.mark;x.globalAlpha=.35;x.lineWidth=2;x.beginPath();x.moveTo(256,0);x.lineTo(256,512);x.stroke();x.globalAlpha=.6;x.fillStyle=d.mark;x.beginPath();x.arc(768,256,4,0,7);x.fill();
  return tex(c);
}
function floorTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(21);x.fillStyle="#2b1d17";x.fillRect(0,0,512,512);
  for(var i=0;i<8;i++)for(var j=0;j<3;j++){var s=26+r()*16|0;x.fillStyle="rgb("+(s+22)+","+(s+8)+","+s+")";x.fillRect((j*190+i%2*95)%570-60,i*64+1,188,62);}
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);return t;
}
/* ── 당구장 모델(블렌더로 만들고 빛을 구워 넣은 것, assets/pool/room). 못 받으면 코드로 만든 옛 당구대 그대로(?noroom 으로 확인).
   방·당구대는 빛 계산 없이 구운 밝기만 씁니다. 공은 당구장이 비친 그림(envMap)으로 밝히고, 옆 공이 비치는 것과 그림자는 식으로 구합니다.
   그래픽 가속이 꺼진 기기(G3GPU.soft)에서는 비치는 효과를 끕니다. 상점 테마를 입힌 사람은 방 대신 테마 배경이 보입니다. */
var RV="?v=1224a";                                                  /* 당구장 자료를 바꾸면 올림 */
var lamps0=[],floor0=null,shOff=.004,hall=null,tab3={},tabWait={},envT=null,envKey="",GLTF=null,hallBase="",weave=null,cueSh=null,themed=null,thAt=0,cueKey="";
var LAMPX=[-.68,0,.68],LAMPY=.86,PIx=Math.PI,GT=.3,GR=1.75;       /* GT 당구대 밝기, GR 방 밝기 */
var GLOW={lampglow:["#fff3dc",1],shelfglow:["#ffcf90",1],sconceglow:["#ffe0b0",1],spotglow:["#fff0d8",1],city:["#ffffff",.8]};
var UB={pbS:{value:[]},pbC:{value:[]},pbR:{value:R},cA:{value:null},cB:{value:null}};
function lmap(n){return new Promise(function(ok,no){new T.TextureLoader().load(AB+"room/lm_"+n+".webp"+RV,function(t){t.flipY=false;t.channel=1;if(G3GPU.soft)t.minFilter=T.LinearMipmapNearestFilter;else t.colorSpace=T.SRGBColorSpace;ok(t);},undefined,no);});}
function glb(n){return new Promise(function(ok,no){GLTF.load(AB+"room/"+n+".glb"+RV,function(g){ok(g.scene);},undefined,no);});}
function loadHall(){
  if(NOA||/[?&]noroom/.test(location.search)) return;
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var d=new m[1].DRACOLoader();d.setDecoderPath(base+"libs/draco/gltf/");GLTF=new m[0].GLTFLoader();GLTF.setDRACOLoader(d);
    hallTable();
    return Promise.all([glb("hall"),lmap("room"),lmap("floor"),lmap("ceil")]).then(function(r){hallReady(r[0],{room:r[1],floor:r[2],ceil:r[3]});});
  }).catch(function(e){if(window.console)console.warn("hall",e);});
}
function rootName(o,top){while(o.parent&&o.parent!==top)o=o.parent;return o.name.replace(/[._]\d+$/,"");}
/* 구운 재질: 무늬 × 빛 지도 */
function baked(m,lm,k){
  var q=new T.MeshBasicMaterial({map:m.map||null,color:m.color.clone(),lightMap:lm,lightMapIntensity:k*PIx,fog:false});
  if(G3GPU.soft){                                                  /* 가속이 없으면 그림 읽는 값이 비싸므로 싸게 읽음(밝기 풀기를 제곱으로) */
    if(q.map)q.map.minFilter=T.LinearMipmapNearestFilter;
    q.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );","vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );lightMapTexel.rgb*=lightMapTexel.rgb;");};
    q.customProgramCacheKey=function(){return "g3baked";};
  }
  return q;
}
/* 장면 조명은 받지 않음(테마 배경을 밝히는 조명이 켜져 있어도 그대로) */
var NOL="#include <lights_fragment_begin>\nirradiance=vec3(0.);reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);";
/* 윤기 있는 재질: 밝기는 빛 지도, 윤기만 비친 그림에서 */
function noIbl(m){m.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_begin>",NOL);s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_maps>",T.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );",""));
  s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_end>","#ifdef USE_ENVMAP\nradiance*=smoothstep(-.05,.3,inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix).y);\n#endif\n#include <lights_fragment_end>");};m.customProgramCacheKey=function(){return "g3noibl";};return m;}
function hallReady(g,LM){
  var c={},soft=G3GPU.soft;hall=g;hall.userData.part={};
  g.traverse(function(o){
    if(!o.isMesh) return;
    var n=rootName(o,g),m=o.material,id=n+"|"+m.name;(hall.userData.part[n]=hall.userData.part[n]||[]).push(o);
    if(!c[id]){
      var gl=GLOW[m.name],vc=!!o.geometry.attributes.color,q;
      if(gl){q=new T.MeshBasicMaterial({map:m.map||null,color:new T.Color(gl[0]).multiplyScalar(gl[1]),fog:false,side:T.DoubleSide});q.userData.glow=1;}
      else if(vc){
        var shiny=!soft&&/brass|steel|glass|stone/.test(m.name);
        q=shiny?new T.MeshStandardMaterial({color:m.color.clone(),metalness:/brass|steel/.test(m.name)?1:0,roughness:/glass/.test(m.name)?.12:.3,vertexColors:true,fog:false}):new T.MeshBasicMaterial({map:m.map||null,color:m.color.clone(),vertexColors:true,fog:false,side:/leaf|green|cream/.test(m.name)?T.DoubleSide:T.FrontSide});
        q.color.multiplyScalar(shiny?1.6:n==="lamp"?2*GT*3:2*GR);q.userData.env=shiny;
      }else q=baked(m,LM[n],2*GR);
      c[id]=q;
    }
    o.material=c[id];o.matrixAutoUpdate=false;o.updateMatrix();
  });
  hall.userData.mats=Object.keys(c).map(function(k){return c[k];});
  scene.add(hall);dirty=true;hallOn();
}
/* 지금 당구대(포켓·캐롬) 모델을 받아 옛 모양과 바꿈 */
function hallTable(){
  var k=kind;if(!GLTF||tab3[k]||tabWait[k]) return;tabWait[k]=1;
  Promise.all([glb(k),lmap(k+"_bed"),lmap(k+"_wood"),lmap(k+"_cush"),lmap(k+"_body"),weave||new Promise(function(ok,no){new T.TextureLoader().load(AB+"room/weave.webp"+RV,function(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;weave=t;ok(t);},undefined,no);})]).then(function(r){
    var g=r[0],LM={bed:r[1],wood:r[2],cush:r[3],body:r[4]},c={},soft=G3GPU.soft,L=5*GT,X={g:g,m:[]};
    g.traverse(function(o){
      if(!o.isMesh) return;
      var n=rootName(o,g).replace("T_"+k+"_",""),mn=o.material.name,id=n+"|"+mn,lm=LM[n];
      if(mn==="t_wood"&&!o.geometry.userData.sw){var u=o.geometry.attributes.uv,i,a;for(i=0;i<u.count;i++){a=u.getX(i);u.setXY(i,u.getY(i),a);}o.geometry.userData.sw=1;}
      if(!c[id]){
        var q,src=null;
        if(mn==="t_cloth"||mn==="t_rail"){q=baked(o.material,lm,L);if(!soft)cloth(q,mn==="t_cloth"?[P.HX*2/.05,P.HY*2/.05]:[5,5]);src=mn==="t_cloth"?"cloth":"rail";}
        else if((mn==="t_wood"||mn==="t_brass"||mn==="t_mark"||(mn==="t_pock"))&&!soft){
          q=noIbl(new T.MeshStandardMaterial({color:o.material.color.clone(),lightMap:lm,lightMapIntensity:L*PIx,metalness:mn==="t_brass"?.75:0,roughness:mn==="t_wood"?.24:mn==="t_pock"?.5:.22,fog:false}));q.envMapIntensity=mn==="t_wood"?.26:1;q.userData.env=true;if(mn==="t_brass")q.color.multiplyScalar(1.5);src=mn==="t_wood"?"wood":mn==="t_mark"?"mark":null;
        }else if(o.geometry.attributes.color&&!lm){q=new T.MeshBasicMaterial({color:o.material.color.clone().multiplyScalar(2*GT*(mn==="t_net"?6:4)),vertexColors:true,fog:false});}
        else{q=baked(o.material,lm,L);src=mn==="t_wood"?"wood":mn==="t_mark"?"mark":null;}
        q.side=T.DoubleSide;if(src)X.m.push([q,src]);c[id]=q;
      }
      o.material=c[id];o.matrixAutoUpdate=false;o.updateMatrix();
    });
    if(soft)g.traverse(function(o){if(o.isMesh&&/_net/.test(rootName(o,g)))o.visible=false;});
    X.all=Object.keys(c).map(function(i){return c[i];});tab3[k]=X;
    tables[k].children.forEach(function(q){q.visible=false;});tables[k].add(g);dirty=true;hallOn();
  }).catch(function(e){tabWait[k]=0;if(window.console)console.warn("table",e);});
}
/* 가까이 보면 천의 결이 보이게 */
function cloth(m,rep){
  var u={wv:{value:weave},wr:{value:new T.Vector2(rep[0],rep[1])}};
  m.onBeforeCompile=function(s){s.uniforms.wv=u.wv;s.uniforms.wr=u.wr;
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 wvU;").replace("#include <begin_vertex>","#include <begin_vertex>\nwvU=uv;");
    s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 wvU;uniform sampler2D wv;uniform vec2 wr;").replace("#include <map_fragment>","#include <map_fragment>\nfloat wk=texture2D(wv,wvU*wr).r*2.;diffuseColor.rgb*=mix(1.,wk,.6);");};
  m.customProgramCacheKey=function(){return "g3cloth";};m.defines={USE_UV:""};return m;
}
/* 천·나무 색은 옛 재질(tMats)에 칠해진 것을 그대로 따라감 */
function hallSync(){
  var X=tab3[kind];if(!X) return;
  X.m.forEach(function(p){var m=p[0],s=tMats[p[1]];if(m.map!==(s.map||null)){m.map=s.map||null;m.needsUpdate=true;}m.color.copy(s.color);if(p[1]==="wood"){var gd=look.table==="gold";if(gd)m.color.multiplyScalar(1.7);if(m.isMeshStandardMaterial){m.metalness=s.metalness;m.envMapIntensity=gd?.8:.26-.2*T.MathUtils.smoothstep(cam.position.y,.7,1.6);}}});
}
function hallOn(){
  if(!hall||!tab3[kind]) return;
  hallSync();
  if(!G3GPU.soft){envMake();if(!cueSh)glossInit();lamps0.forEach(function(l){l.visible=false;});}
  themed=null;dirty=true;
}
/* 공 높이에서 본 당구장을 비친 그림으로. 당구대 천 색이 바뀌면 다시 만듦 */
function envMake(){
  var X=tab3[kind];if(!hall||!X) return;
  var vis=scene.children.map(function(o){return o.visible;}),bg=scene.background,pt=hall.userData.part,keep=[],gl=hall.userData.mats.filter(function(m){return m.userData.glow;}),k;
  scene.children.forEach(function(o){o.visible=o===hall||o===tables[kind];});for(k in pt)pt[k].forEach(function(o){keep.push([o,o.visible]);o.visible=true;});
  gl.forEach(function(m){m.userData.c=m.color.clone();m.color.multiplyScalar(m.map?1:m.color.g>.88&&m.color.r===1&&m.color.b>.6?13:5);});
  scene.background=null;scene.position.y=-.13;scene.updateMatrixWorld(true);
  var pm=new T.PMREMGenerator(ren),old=envT;
  try{envT=pm.fromScene(scene,0,.03,30);}catch(e){envT=old;}
  pm.dispose();if(old&&old!==envT)old.dispose();
  scene.position.y=0;scene.updateMatrixWorld(true);scene.background=bg;gl.forEach(function(m){m.color.copy(m.userData.c);});scene.children.forEach(function(o,i){o.visible=vis[i];});keep.forEach(function(a){a[0].visible=a[1];});
  if(!envT) return;
  var t=envT.texture;hall.userData.mats.concat(X.all).forEach(function(m){if(m.userData.env){m.envMap=t;m.needsUpdate=true;}});
  balls.forEach(function(b){b.material.envMap=t;b.material.needsUpdate=true;});cue.traverse(function(o){if(o.isMesh&&o.material.isMeshStandardMaterial){cuePatch(o.material);o.material.envMap=t;o.material.needsUpdate=true;}});
  envKey=kind+look.table+(tMats.cloth.map?tMats.cloth.map.uuid:"");
}
var LAMPGL="const float LY="+LAMPY.toFixed(3)+";const float LR=.17;";
/* 공 재질: 등이 공마다 제자리에 비치고, 옆 공이 비치고, 바닥 쪽은 어두워짐 */
function ballPatch(m){
  var prev=m.onBeforeCompile;m.userData.pb=1;
  m.onBeforeCompile=function(s,r){
    if(prev)prev.call(m,s,r);s.uniforms.pbS=UB.pbS;s.uniforms.pbC=UB.pbC;s.uniforms.pbR=UB.pbR;
    s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 pbW;varying vec3 pbO;").replace("#include <project_vertex>","#include <project_vertex>\npbW=(modelMatrix*vec4(transformed,1.)).xyz;pbO=modelMatrix[3].xyz;");
    s.fragmentShader=s.fragmentShader.replace("#include <lights_physical_pars_fragment>","#include <lights_physical_pars_fragment>\nvarying vec3 pbW;varying vec3 pbO;uniform vec4 pbS[16];uniform vec3 pbC[16];uniform float pbR;"+LAMPGL).replace("#include <lights_fragment_begin>",NOL).replace("#include <lights_fragment_maps>",[
    "#if defined(USE_ENVMAP)&&defined(ENVMAP_TYPE_CUBE_UV)",
    "vec3 pN=inverseTransformDirection(geometryNormal,viewMatrix),pV=inverseTransformDirection(geometryViewDir,viewMatrix),pR=reflect(-pV,pN);",
    "float ao=mix(1.,mix(.3,1.,smoothstep(0.,1.3,pbW.y/pbR)),smoothstep(.35,-.5,pN.y));vec3 bl=vec3(0.);",
    /* 등은 가까이 있으므로 공 자리에 따라 비치는 방향을 고침 */
    "vec3 pD=pR;float shd=1.;if(pR.y>.001){vec3 h=pbW+pR*((LY-pbW.y)/pR.y);h.y-=.13;pD=normalize(h);}else if(pR.y<-.001){vec2 h=pbW.xz-pR.xz*(pbW.y/pR.y);shd=mix(.25,1.,smoothstep(.3,2.1,length(h-pbO.xz)/pbR));}",
    "vec3 rad=textureCubeUV(envMap,pD,material.roughness).rgb*envMapIntensity*shd*1.7;float bt=1e9;",
    "for(int i=0;i<16;i++){if(pbS[i].w<.5)continue;vec3 d=pbS[i].xyz-pbW;float l2=dot(d,d);if(l2<pbR*pbR*1.21&&dot(pbS[i].xyz-pbO,pbS[i].xyz-pbO)<pbR*pbR*.1)continue;if(l2>pbR*pbR*220.)continue;",
    " float o=max(0.,dot(pN,d)/sqrt(l2))*min(1.,pbR*pbR/l2);ao*=1.-o*.9;bl+=pbC[i]*o*.3;",
    " float b=dot(d,pR),q=b*b-l2+pbR*pbR;if(b>0.&&q>0.){float t=b-sqrt(q);if(t<bt){bt=t;vec3 n=(pbW+pR*t-pbS[i].xyz)/pbR;rad=pbC[i]*(.12+.88*pow(max(0.,n.y*.5+.5),1.6))+pow(max(0.,dot(normalize(vec3(-pbW.x*.2,LY,-pbW.z)),reflect(pR,n))),90.)*1.6;}}}",
    "iblIrradiance+=(getIBLIrradiance(geometryNormal)*ao+PI*bl);radiance+=rad;",
    "#endif"].join("\n"));
  };
  m.customProgramCacheKey=function(){return "g3bfx-pool";};m.roughness=.07;m.envMapIntensity=1;m.needsUpdate=true;
}
/* 큐: 세웠을 때 천의 초록빛에 물들지 않게 */
function cuePatch(m){
  if(m.userData.cp) return;var prev=m.onBeforeCompile,pk=m.customProgramCacheKey;m.userData.cp=1;
  m.onBeforeCompile=function(s,r){if(prev)prev.call(m,s,r);
    s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_maps>",T.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );","vec3 cI=getIBLIrradiance(geometryNormal);iblIrradiance+=mix(cI,vec3(1.,.93,.84)*dot(cI,vec3(.4,.35,.25)),.9);"))
      .replace("#include <lights_fragment_end>","#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)\nradiance*=smoothstep(-.05,.3,inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix).y);\n#endif\n#include <lights_fragment_end>");};
  m.customProgramCacheKey=function(){return "g3cue"+(pk?pk.call(m):"");};
}
/* 등 세 개에 가린 부드러운 그림자 */
var SHV="varying vec3 w;varying vec3 o;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;o=modelMatrix[3].xyz;gl_Position=projectionMatrix*viewMatrix*p;}";
function glossInit(){
  balls.forEach(function(b,i){
    if(!b.material.userData.pb)ballPatch(b.material);UB.pbS.value.push(new T.Vector4());UB.pbC.value.push(new T.Color());
  });
  var sm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pbR:UB.pbR},vertexShader:SHV,fragmentShader:"varying vec3 w;varying vec3 o;uniform float pbR;"+LAMPGL+
    "void main(){vec3 c=vec3(o.x,pbR,o.z)-vec3(w.x,0.,w.z);float s=0.,k=0.;for(int i=0;i<3;i++){vec3 L=vec3(float(i-1)*.68,LY,0.)-vec3(w.x,0.,w.z);float d=length(L);L/=d;float g=L.y*L.y/(d*d);k+=g;float t=dot(c,L);float e=length(c-L*t),p=max(LR*t/d,.0015);s+=step(0.,t)*g*(1.-smoothstep(pbR-p,pbR+p,e));}"+
    "float d2=dot(c.xz,c.xz)/(pbR*pbR);float a=1.-(1.-.7*s/k)*(1.-.85*pow(1.+d2,-1.5));a*=1.-smoothstep(12.,20.,d2);gl_FragColor=vec4(0.,.004,.002,a);}"});
  var sg=new T.PlaneGeometry(R0*9,R0*9);shOff=0;balls.forEach(function(b){var s=b.userData.sh;s.material=sm;s.geometry=sg;s.position.x=b.position.x;s.position.z=b.position.z;});
  UB.cA.value=new T.Vector3();UB.cB.value=new T.Vector3();
  cueSh=new T.Mesh(new T.PlaneGeometry(1.5,.7),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cA:UB.cA,cB:UB.cB,hx:{value:new T.Vector2()}},vertexShader:SHV,fragmentShader:"varying vec3 w;varying vec3 o;uniform vec3 cA;uniform vec3 cB;uniform vec2 hx;"+LAMPGL+
    "void main(){if(abs(w.x)>hx.x||abs(w.z)>hx.y)discard;vec3 q=vec3(w.x,0.,w.z),u=cB-cA;float ul=length(u);u/=ul;float s=0.,k=0.;for(int i=0;i<3;i++){vec3 L=vec3(float(i-1)*.68,LY,0.)-q;float d=length(L);L/=d;float g=L.y*L.y/(d*d);k+=g;vec3 n=cross(u,L);float nl=length(n);n/=max(nl,1e-4);vec3 r=cA-q;float e=abs(dot(r,n));vec3 m=cross(L,n);float t=-dot(r,m)/dot(u,m);vec3 h=cA+u*t-q;float z=dot(h,L);float rr=mix(.006,.014,clamp(t/ul,0.,1.)),p=max(LR*z/d,.002);"+
    "float f=smoothstep(-p,p,t)*(1.-smoothstep(ul-p,ul+p,t))*step(0.,z);s+=g*f*min(1.,rr/p*1.2)*(1.-smoothstep(0.,rr+p,e));}gl_FragColor=vec4(0.,.004,.002,.75*s/k);}"}));
  cueSh.rotation.order="YXZ";cueSh.visible=false;cueSh.renderOrder=0;scene.add(cueSh);
}
var VT=null;
/* 위에서 볼 때 화면 네 귀가 모두 가구 없는 바닥(가로 ±2.55, 세로 ±3.1) 안이면 방·가구는 안 보이므로 그리지 않음 */
function onlyFloor(){
  if(cam.position.y<1.2) return false;
  VT=VT||new T.Vector3();for(var i=0;i<4;i++){VT.set(i&1?1:-1,i&2?1:-1,.5).unproject(cam).sub(cam.position);if(VT.y>-.05)return false;var k=(-.8-cam.position.y)/VT.y;if(Math.abs(cam.position.x+VT.x*k)>2.55||Math.abs(cam.position.z+VT.z*k)>3.1)return false;}
  return true;
}
function hallTick(now){
  if(!hall) return;
  if(now-thAt>400||themed===null){                                /* 상점 테마를 입혔는지 */
    thAt=now;var th=!!(window.G3TH3D&&G3TH3D.key&&G3TH3D.key());
    if(th!==themed){themed=th;hall.visible=!th;floor0.visible=th||!hall;if(!G3GPU.soft)lamps0.forEach(function(l){l.visible=th;});scene.fog=th?new T.Fog("#120d12",8,16):null;if(th&&G3TH3D.relayout)setTimeout(function(){try{G3TH3D.relayout();}catch(e){}},0);}
  }
  hallSync();
  var pt=hall.userData.part,y=cam.position.y,lo=y<.8,ce=y<2.2;
  ["lamp","lampg"].forEach(function(n){(pt[n]||[]).forEach(function(o){o.visible=lo;});});(pt.ceil||[]).forEach(function(o){o.visible=ce;});
  var far=!themed&&!onlyFloor();["room","props","glow"].forEach(function(n){(pt[n]||[]).forEach(function(o){o.visible=far;});});hall.userData.far=far;
  if(!cueSh) return;
  if(envKey&&envKey!==kind+look.table+(tMats.cloth.map?tMats.cloth.map.uuid:""))envMake();
  UB.pbR.value=R;
  balls.forEach(function(b,i){UB.pbS.value[i].set(b.position.x,b.position.y,b.position.z,b.visible&&b.position.y>0?1:0);var c=UB.pbC.value[i];if(b.userData.ck!==kind+look.ball){b.userData.ck=kind+look.ball;b.userData.c=new T.Color(PV.color(i)||"#fff");if(kind==="pool"&&i>8)b.userData.c.lerp(new T.Color("#f4f1e6"),.4);if(kind==="pool"&&!i)b.userData.c.set("#f4f1e6");}c.copy(b.userData.c);});
  cueSh.visible=cue.visible;
  if(cue.visible){var cu=shot.cue+cue.children.length+themed;VT=VT||new T.Vector3();cue.updateMatrixWorld();UB.cA.value.copy(cue.position);VT.set(-1.4,0,0).applyMatrix4(cue.matrixWorld);UB.cB.value.copy(VT);cueSh.material.uniforms.hx.value.set(P.HX+.004,P.HY+.004);
    cueSh.rotation.set(-Math.PI/2,cue.rotation.y,0);cueSh.position.set((UB.cA.value.x*1+VT.x)/2,.0018,(UB.cA.value.z+VT.z)/2);
    if(cu!==cueKey){cueKey=cu;cue.traverse(function(o){if(!o.isMesh||!o.material.isMeshStandardMaterial)return;o.material.envMapIntensity=themed?.3:1;if(!o.material.envMap&&envT){cuePatch(o.material);o.material.envMap=envT.texture;o.material.needsUpdate=true;}});}}
}
function build(){
  var i,HX=P.HX,HY=P.HY;
  scene=new T.Scene();scene.background=new T.Color("#120d12");scene.fog=new T.Fog("#120d12",8,16);
  cam=new T.PerspectiveCamera(38,1,.05,30);
  var hl=new T.HemisphereLight(0xfff2dd,0x35241c,1.1);scene.add(hl);
  var l=new T.DirectionalLight(0xfff0d6,1.7);l.position.set(-.4,3,.8);scene.add(l);
  var l2=new T.PointLight(0xffe2b0,2.2,6,1.5);l2.position.set(0,1.6,0);scene.add(l2);lamps0=[hl,l,l2];
  var fl=new T.Mesh(new T.PlaneGeometry(16,16),std({map:floorTex(),roughness:.9}));fl.rotation.x=-Math.PI/2;fl.position.y=-.8;scene.add(fl);floor0=fl;
  /* 바닥 천 */
  tMats.cloth=std({roughness:.95});tMats.rail=std({roughness:.9});tMats.wood=std({roughness:.4});tMats.mark=bas({color:"#e8dcc0"});
  P.use("carom");tables.carom=caromTable();P.use("pool");
  var tg=tables.pool=new T.Group();scene.add(tg);var scene_=scene;scene=tg;
  bed=new T.Mesh(new T.PlaneGeometry(HX*2+.12,HY*2+.12),tMats.cloth);bed.rotation.x=-Math.PI/2;scene.add(bed);
  var dark=bas({color:"#050405"}),under=new T.Mesh(new T.PlaneGeometry(HX*2+.3,HY*2+.3),dark);under.rotation.x=-Math.PI/2;under.position.y=-.06;scene.add(under);
  P.POCK.forEach(function(p){var m=new T.Mesh(new T.CircleGeometry(p[0]?.064:.055,32),dark);m.rotation.x=-Math.PI/2;m.position.set(p[0],.0015,-p[1]);scene.add(m);});
  /* 쿠션: 안쪽 선과 구멍 입구를 따라 (물리의 NOSE 와 같은 자리) */
  P.NOSE.forEach(function(n){
    var sh=new T.Shape();n.forEach(function(p,k){if(k)sh.lineTo(p[0],p[1]);else sh.moveTo(p[0],p[1]);});sh.closePath();
    var m=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.036,bevelEnabled:false}),tMats.rail);m.rotation.x=-Math.PI/2;scene.add(m);
  });
  /* 나무 틀: 구멍 자리를 파낸 모양 */
  var ox=HX+.15,oy=HY+.15,ix=HX+.05,iy=HY+.05,rr=.06,fr=new T.Shape();
  fr.moveTo(-ox+rr,-oy);fr.lineTo(ox-rr,-oy);fr.absarc(ox-rr,-oy+rr,rr,-Math.PI/2,0,false);fr.lineTo(ox,oy-rr);fr.absarc(ox-rr,oy-rr,rr,0,Math.PI/2,false);fr.lineTo(-ox+rr,oy);fr.absarc(-ox+rr,oy-rr,rr,Math.PI/2,Math.PI,false);fr.lineTo(-ox,-oy+rr);fr.absarc(-ox+rr,-oy+rr,rr,Math.PI,Math.PI*1.5,false);
  var h=new T.Path(),cr=.064,sr=.055,cx=HX+.035,cy=HY+.035,sy=HY+.047,a=Math.asin(.015/cr),b=Math.asin(.003/sr);
  h.moveTo(-sr*Math.cos(b),-iy);h.absarc(0,-sy,sr,Math.PI+b,-b,false);
  h.absarc(cx,-cy,cr,Math.PI+a,Math.PI*2.5-a,false);h.absarc(cx,cy,cr,-Math.PI/2+a,Math.PI-a,false);
  h.absarc(0,sy,sr,b,Math.PI-b,false);
  h.absarc(-cx,cy,cr,a,Math.PI*1.5-a,false);h.absarc(-cx,-cy,cr,Math.PI/2+a,Math.PI*2-a,false);h.closePath();
  fr.holes.push(h);
  var f=new T.Mesh(new T.ExtrudeGeometry(fr,{depth:.12,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:20}),tMats.wood);f.rotation.x=-Math.PI/2;f.position.y=-.078;scene.add(f);
  for(i=-3;i<=3;i++)if(i)[-1,1].forEach(function(s){dm(i*HX/4,s*(HY+.1));});
  [-1,0,1].forEach(function(k){[-1,1].forEach(function(s){dm(s*(HX+.1),k*HY/2);});});
  function dm(x,y){var m=new T.Mesh(new T.CircleGeometry(.0085,12),tMats.mark);m.rotation.x=-Math.PI/2;m.position.set(x,.0492,-y);scene.add(m);}
  [-1,1].forEach(function(u){[-1,1].forEach(function(s){var g=new T.Mesh(new T.CylinderGeometry(.07,.05,.7,16),tMats.wood);g.position.set(u*(HX-.12),-.45,s*(HY-.1));scene.add(g);});});
  var sk=new T.Mesh(new T.BoxGeometry(HX*2+.16,.16,HY*2+.16),tMats.wood);sk.position.y=-.15;scene.add(sk);
  scene=scene_;
  /* 공 */
  var geo=new T.SphereGeometry(R,32,20),bt=blobTex();
  for(i=0;i<16;i++){
    var m=new T.Mesh(geo,std({roughness:.14,metalness:.02}));m.visible=false;scene.add(m);balls.push(m);if(window.G3BALLFX)G3BALLFX.hook(T,m.material);   /* 특별한 공은 겉면이 천천히 움직임(g3kit/ballfx.js) */
    m.quaternion.setFromEuler(new T.Euler(-.9+(i%3)*.35,i*1.3,(i%4)*.2));
    var s=new T.Mesh(new T.PlaneGeometry(R*3,R*3),bas({map:bt,transparent:true,depthWrite:false}));s.rotation.x=-Math.PI/2;s.visible=false;scene.add(s);m.userData.sh=s;
    var rg=new T.Mesh(new T.RingGeometry(R*1.12,R*1.3,28),bas({color:"#fff",transparent:true,opacity:.55,depthWrite:false}));rg.rotation.x=-Math.PI/2;rg.visible=false;scene.add(rg);rings.push(rg);
  }
  /* 큐 */
  cue=new T.Group();window.PCUE.init(T,cue,pic);cue.visible=false;scene.add(cue);
  /* 조준선: 얇은 판 */
  function bar(c,o){var m=new T.Mesh(new T.PlaneGeometry(1,.0055),bas({color:c,transparent:true,opacity:o,depthTest:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=5;var g=new T.Group();g.add(m);scene.add(g);g.userData.m=m;return g;}
  curve=new T.Line(new T.BufferGeometry().setAttribute("position",new T.BufferAttribute(new Float32Array(3*400),3)),new T.LineBasicMaterial({color:"#ffffff",transparent:true,opacity:.9,depthTest:false}));curve.visible=false;curve.renderOrder=6;curve.frustumCulled=false;scene.add(curve);
  path=new T.Line(new T.BufferGeometry().setAttribute("position",new T.BufferAttribute(new Float32Array(3*600),3)),new T.LineBasicMaterial({color:"#8fe6ff",transparent:true,opacity:.95,depthTest:false}));path.visible=false;path.renderOrder=6;path.frustumCulled=false;scene.add(path);
  for(i=0;i<6;i++){var pd=new T.Mesh(new T.RingGeometry(.011,.02,20),new T.MeshBasicMaterial({color:"#8fe6ff",transparent:true,opacity:.95,depthTest:false,side:T.DoubleSide}));pd.rotation.x=-Math.PI/2;pd.visible=false;pd.renderOrder=6;scene.add(pd);dots.push(pd);}
  guide.a=bar("#fff",.85);guide.o=bar("#ffe27a",.95);guide.c=bar("#fff",.45);
  guide.g=new T.Mesh(new T.RingGeometry(R*.88,R,32),bas({color:"#fff",transparent:true,opacity:.9,depthTest:false}));guide.g.rotation.x=-Math.PI/2;guide.g.visible=false;guide.g.renderOrder=5;scene.add(guide.g);
  guide.k=new T.Mesh(new T.PlaneGeometry(P.HX/2,P.HY*2),bas({color:"#fff",transparent:true,opacity:.09,depthWrite:false}));guide.k.rotation.x=-Math.PI/2;guide.k.position.set(-P.HX*.75,.003,0);guide.k.visible=false;scene.add(guide.k);
  guide.h=new T.Mesh(new T.RingGeometry(R*1.5,R*1.75,32),bas({color:"#ffe27a",transparent:true,opacity:.9,depthWrite:false}));guide.h.rotation.x=-Math.PI/2;guide.h.visible=false;scene.add(guide.h);
  /* 당점 시점 표시: 칠 수 있는 테두리(빗나가지 않는 한계)와 당점 점. 공 크기(R)에 맞춰 paintSpin 이 놓음 */
  var rp=[];for(i=0;i<=48;i++)rp.push(new T.Vector3());
  guide.sr=new T.LineLoop(new T.BufferGeometry().setFromPoints(rp),new T.LineBasicMaterial({color:"#ffe27a",transparent:true,opacity:.85}));guide.sr.visible=false;guide.sr.renderOrder=7;scene.add(guide.sr);
  guide.sx=new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:"#ffffff",transparent:true,opacity:.45}));guide.sx.visible=false;scene.add(guide.sx);
  guide.sd=new T.Mesh(new T.SphereGeometry(1,16,12),bas({color:"#e8262a"}));guide.sd.visible=false;guide.sd.renderOrder=8;scene.add(guide.sd);
  /* 흰 공이 지나간 자리의 효과 (trail.js) */
  window.PTRAIL.init(T,scene,R);
  /* 공이 들어갈 때 구멍에서 은은하게 퍼지는 고리(번쩍이지 않게) */
  potFx=new T.Mesh(new T.PlaneGeometry(1,1),bas({transparent:true,opacity:0,depthWrite:false}));potFx.rotation.x=-Math.PI/2;potFx.visible=false;scene.add(potFx);pic("fx/pot",function(t){setMap(potFx.material,t);});
  camPos=new T.Vector3(0,3,1);camAt=new T.Vector3();wantPos=camPos.clone();wantAt=new T.Vector3();
  paintBalls();paintTable();paintCue();
}
/* 3구·4구 당구대: 구멍 없는 네모, 쿠션은 곧은 막대, 틀에 포인트(점) 7·3 개 */
function caromTable(){
  var g=new T.Group(),HX=P.HX,HY=P.HY,dark=bas({color:"#050405"});g.visible=false;scene.add(g);
  var b=new T.Mesh(new T.PlaneGeometry(HX*2+.1,HY*2+.1),tMats.cloth);b.rotation.x=-Math.PI/2;g.add(b);
  var u=new T.Mesh(new T.PlaneGeometry(HX*2+.3,HY*2+.3),dark);u.rotation.x=-Math.PI/2;u.position.y=-.06;g.add(u);
  var cw=.05,ch=.044;
  [-1,1].forEach(function(s){
    var m=new T.Mesh(new T.BoxGeometry(HX*2+cw*2,ch,cw),tMats.rail);m.position.set(0,ch/2,-s*(HY+cw/2));g.add(m);
    var n=new T.Mesh(new T.BoxGeometry(cw,ch,HY*2),tMats.rail);n.position.set(s*(HX+cw/2),ch/2,0);g.add(n);
  });
  var ox=HX+.17,oy=HY+.17,ix=HX+.045,iy=HY+.045,rr=.06,fr=new T.Shape();
  fr.moveTo(-ox+rr,-oy);fr.lineTo(ox-rr,-oy);fr.absarc(ox-rr,-oy+rr,rr,-Math.PI/2,0,false);fr.lineTo(ox,oy-rr);fr.absarc(ox-rr,oy-rr,rr,0,Math.PI/2,false);fr.lineTo(-ox+rr,oy);fr.absarc(-ox+rr,oy-rr,rr,Math.PI/2,Math.PI,false);fr.lineTo(-ox,-oy+rr);fr.absarc(-ox+rr,-oy+rr,rr,Math.PI,Math.PI*1.5,false);
  var h=new T.Path();h.moveTo(-ix,-iy);h.lineTo(-ix,iy);h.lineTo(ix,iy);h.lineTo(ix,-iy);h.closePath();fr.holes.push(h);
  var f=new T.Mesh(new T.ExtrudeGeometry(fr,{depth:.12,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:12}),tMats.wood);f.rotation.x=-Math.PI/2;f.position.y=-.072;g.add(f);
  function dm(x,y){var m=new T.Mesh(new T.CircleGeometry(.0085,12),tMats.mark);m.rotation.x=-Math.PI/2;m.position.set(x,.0552,-y);g.add(m);}
  for(var i=-3;i<=3;i++)[-1,1].forEach(function(s){dm(i*HX/4,s*(HY+.11));});
  [-1,0,1].forEach(function(k){[-1,1].forEach(function(s){dm(s*(HX+.11),k*HY/2);});});
  [-1,1].forEach(function(a){[-1,1].forEach(function(s){var l=new T.Mesh(new T.CylinderGeometry(.07,.05,.7,16),tMats.wood);l.position.set(a*(HX-.12),-.45,s*(HY-.1));g.add(l);});});
  var sk=new T.Mesh(new T.BoxGeometry(HX*2+.2,.16,HY*2+.2),tMats.wood);sk.position.y=-.15;g.add(sk);
  return g;
}
/* 당구대 바꾸기: "pool" / "carom" */
function setTable(k){
  k=k==="carom"?"carom":"pool";if(k===kind&&P.kind===k)return;kind=k;P.use(k);R=P.R;
  tables.pool.visible=k==="pool";tables.carom.visible=k==="carom";
  var sc=R/R0;balls.forEach(function(b,i){b.scale.setScalar(sc);b.userData.sh.scale.setScalar(sc);rings[i].scale.setScalar(sc);});guide.g.scale.setScalar(sc);
  paintBalls();aimCam(true);dirty=true;hallTable();
}
function paintBalls(){
  var d=BALLS[look.ball];
  var k=look.ball;
  var bx=d.fx||[];
  if(kind==="carom"){balls.forEach(function(b,i){var m=b.material;m.metalness=.02;if(window.G3BALLFX)G3BALLFX.set(m);if(i<4)setMap(m,caromTex(i));});dirty=true;return;}
  balls.forEach(function(b,i){var m=b.material,n="ball/"+k+"/"+i;m.metalness=d.metal?.15:.02;if(window.G3BALLFX)G3BALLFX.set(m,bx[0],bx[1],bx[2],bx[3]);if(!has(n))setMap(m,ballTex(i,k));pic(n,function(t){if(look.ball===k&&kind==="pool")setMap(m,t);});});
  dirty=true;
}
function paintTable(){
  var d=TABLES[look.table],m=tMats.cloth,k=look.table;if(!has("cloth/"+k))setMap(m,clothTex(k));pic("cloth/"+k,function(t){if(look.table===k)setMap(m,t);});
  tMats.rail.color.set(d.cloth).multiplyScalar(.8);tMats.wood.color.set(d.wood);tMats.wood.metalness=d.metal||0;tMats.mark.color.set(d.mark);dirty=true;
  setMap(tMats.wood,null);pic("wood/"+k,function(t){if(look.table===k){setMap(tMats.wood,t);tMats.wood.color.setScalar(k==="gold"?1:1.7);tMats.wood.metalness=k==="gold"?.2:0;}},2);
}
function paintCue(){window.PCUE.set(shot.cue);dirty=true;}
function put(i,x,y,h){var m=balls[i],s=m.userData.sh;m.visible=s.visible=true;m.position.set(x,R+(h||0),-y);s.position.set(x+shOff,.002+i*.00001,-y+shOff);if(h)s.visible=false;dirty=true;}
function hide(i){balls[i].visible=balls[i].userData.sh.visible=false;dirty=true;}
function setBalls(b){for(var i=0;i<16;i++){if(b[i])put(i,b[i][0],b[i][1]);else hide(i);}fall=[];}
/* ── 카메라 ── */
function portrait(){return W-pad.side<H-pad.top-pad.bot;}
function fitTop(){
  /* 당구대 바깥 네 모서리가 쓸 수 있는 네모 안에 들어오는 거리 */
  var ax=P.HX+.17,ay=P.HY+.17,por=portrait(),tilt=por?.3:.42,dir=por?new T.Vector3(-Math.sin(tilt),Math.cos(tilt),0):new T.Vector3(0,Math.cos(tilt),Math.sin(tilt));
  var aw=(W-pad.side-10)/W*2,ah=(H-pad.top-pad.bot-8)/H*2,lo=.6,hi=14,k,box=null,v=new T.Vector3();
  var c=new T.PerspectiveCamera(cam.fov,W/H,.05,30);c.updateProjectionMatrix();
  for(k=0;k<26;k++){
    var d=(lo+hi)/2;c.position.copy(dir).multiplyScalar(d);c.lookAt(0,0,0);c.updateMatrixWorld();
    var x0=9,x1=-9,y0=9,y1=-9;
    [-1,1].forEach(function(a){[-1,1].forEach(function(b){v.set(a*ax,.04,b*ay).project(c);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);});});
    if(x1-x0<=aw&&y1-y0<=ah){hi=d;box=[x0,x1,y0,y1];}else lo=d;
  }
  return {pos:dir.multiplyScalar(hi),at:new T.Vector3(),box:box||[-1,1,-1,1]};
}
var off={x:0,y:0},wantOff={x:0,y:0};
/* ── 느린 다시 보기 ── 승부가 난 순간(T초) 앞뒤만 가까이서 천천히. o.pot 들어간 공 번호, o.objs 맞혀야 할 두 공(두 번째 공에 닿은 순간) */
var rpCam=null;
function replay(bef,q,ci,o,cb){
  var s=P.make(bef,q,ci),seen={},n=0,i,T=-1,t0,tr=o.pot!=null?o.pot:ci,x=0,y=0,vx=0,vy=0,ex,ey;
  while(!s.done&&T<0){
    x=s.x[tr];y=s.y[tr];if(s.vx[tr]*s.vx[tr]+s.vy[tr]*s.vy[tr]>1e-4){vx=s.vx[tr];vy=s.vy[tr];}
    P.step(s);
    if(o.pot!=null){if(s.pots.indexOf(o.pot)>=0)T=s.t;}
    else for(;n<s.seq.length;n++){var e=s.seq[n];if(e>=0&&o.objs.indexOf(e)>=0&&!seen[e]){seen[e]=1;if(Object.keys(seen).length>1)T=s.t;}}
  }
  if(T<0) return false;
  ex=x;ey=y;if(o.pot!=null&&s.fell)s.fell.forEach(function(f){if(f[0]===o.pot){ex=P.POCK[f[1]][0];ey=P.POCK[f[1]][1];}});
  /* 카메라: 가는 공의 뒤쪽 위, 조금 비켜서 */
  var l=Math.hypot(vx,vy)||1,ux=vx/l,uy=vy/l,c=.88,k=.47,d=W<H?1.15:.85,sd=(ex*uy-ey*ux)>0?-1:1,dx=ux*c-uy*k*sd,dy=uy*c+ux*k*sd;
  rpCam={p:new T3(ex-dx*d,W<H?.62:.44,-(ey-dy*d)),a:new T3(ex-ux*.1,.03,-(ey-uy*.1))};
  t0=Math.max(0,T-2.2);s=P.make(bef,q,ci);while(s.t<t0&&!s.done)P.step(s);s.hits.length=0;if(s.fell)s.fell.length=0;
  aim.on=false;pt={on:false};fall=[];window.PTRAIL.start();for(i=0;i<16;i++){if(s.on[i])put(i,s.x[i],s.y[i]);else hide(i);}
  sim={s:s,in:q,acc:0,pre:t0?0:.6,pre0:.6,c:bef[ci].slice(),cb:cb,rp:{T:T}};if(t0)cue.visible=false;
  paintAim();if(t0)cue.visible=false;aimCam();dirty=true;return true;
}
function T3(x,y,z){return new T.Vector3(x,y,z);}
function rpRate(t){var T=sim.rp.T,a=Math.max(0,Math.min(1,(t-T+.7)/.3)),b=Math.max(0,Math.min(1,(t-T-.12)/.25));return 1-.78*a+.33*b;}
function rpEnd(){var cb=sim&&sim.cb;sim=null;fall=[];rpCam=null;cue.visible=false;window.PTRAIL.clear();aimCam();dirty=true;if(cb)cb();}
function aimCam(snap){
  if(!ren) return;
  var c=aim.on&&cuePos();
  if(rpCam){wantPos.copy(rpCam.p);wantAt.copy(rpCam.a);wantOff={x:0,y:(pad.bot-pad.top)/2};}
  else if(mode==="spin"&&c){
    /* 당점 시점: 수구 바로 뒤, 조금 왼쪽 위에서 공의 뒷면(칠 면)과 세운 큐가 함께 보이게 */
    var k=R/.028575,dd=(W<H?.46:.36)*k,sx=aim.dy,sy=-aim.dx;
    wantPos.set(c[0]-aim.dx*dd-sx*.1*k,R+.15*k,-(c[1]-aim.dy*dd-sy*.1*k));wantAt.set(c[0],R+.01*k,-c[1]);
    wantOff={x:pad.side/2,y:(pad.bot-pad.top)/2};
  }else if(mode==="cue"&&c){
    var d=W<H?1.15:.8;wantPos.set(c[0]-aim.dx*d,W<H?.62:.45,-(c[1]-aim.dy*d));wantAt.set(c[0]+aim.dx*.45,.05,-(c[1]+aim.dy*.45));
    wantOff={x:pad.side/2,y:(pad.bot-pad.top)/2};
  }else if(mode==="showcue"&&c){                     /* 꾸미기 화면의 큐 칸: 손잡이가 크게 보이게 */
    if(W<H){wantPos.set(c[0]-2.05,.75,-c[1]+.62);wantAt.set(c[0]-1.27,.08,-c[1]);}else{wantPos.set(c[0]-1.45,.6,-c[1]+1.12);wantAt.set(c[0]-.95,.06,-c[1]);}
    wantOff={x:0,y:(pad.bot-pad.top)/2};
  }else if(mode==="show"&&c){                        /* 꾸미기 화면: 큐와 공이 함께 보이게 비스듬히 */
    if(W<H){wantPos.set(c[0]-1.25,1.05,-c[1]+.8);wantAt.set(c[0]-.02,0,-c[1]);}else{wantPos.set(c[0]-.75,.75,-c[1]+1.0);wantAt.set(c[0]-.1,0,-c[1]);}wantOff={x:0,y:(pad.bot-pad.top)/2};
  }else{
    var f=fitTop(),b=f.box;wantPos.copy(f.pos);wantAt.copy(f.at);
    /* 쓸 수 있는 네모(오른쪽 막대, 위아래 띠 뺀 곳)의 가운데로 */
    wantOff={x:pad.side/2+(b[0]+b[1])/2*W/2,y:(pad.bot-pad.top)/2-(b[2]+b[3])/2*H/2};
  }
  if(snap){camPos.copy(wantPos);camAt.copy(wantAt);off.x=wantOff.x;off.y=wantOff.y;}
  dirty=true;
}
function moveCam(dt){
  var k=1-Math.exp(-dt*((mode==="cue"||mode==="spin")&&aim.on?14:6));
  if(camPos.distanceTo(wantPos)+camAt.distanceTo(wantAt)+(Math.abs(off.x-wantOff.x)+Math.abs(off.y-wantOff.y))/400>.002){camPos.lerp(wantPos,k);camAt.lerp(wantAt,k);off.x+=(wantOff.x-off.x)*k;off.y+=(wantOff.y-off.y)*k;dirty=true;}
}
function applyCam(){
  cam.position.copy(camPos);cam.lookAt(camAt);
  cam.setViewOffset(W,H,off.x,off.y,W,H);cam.updateMatrixWorld();
}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();aimCam(true);
}
/* ── 조준 ── */
function cuePos(){return aim.hand?[aim.ox,aim.oy]:aim.b&&aim.b[aim.ci];}
function showBar(g,x,y,dx,dy,len){var m=g.userData.m;m.visible=len>.005;m.scale.x=len;m.position.x=len/2;g.position.set(x,R,-y);g.rotation.y=Math.atan2(dy,dx);}
function paintAim(){
  if(!ren) return;
  var on=aim.on&&!sim,c=on&&cuePos(),i;
  [guide.a,guide.o,guide.c].forEach(function(g){g.userData.m.visible=false;});guide.g.visible=false;curve.visible=false;path.visible=false;dots.forEach(function(d){d.visible=false;});guide.sr.visible=guide.sd.visible=guide.sx.visible=false;guide.k.visible=on&&aim.hand===2;guide.h.visible=on&&!!aim.hand;
  for(i=0;i<16;i++)rings[i].visible=false;
  if(!sim)cue.visible=!!on;
  dirty=true;
  if(!c) return;
  if(aim.hand){put(0,c[0],c[1]);guide.h.position.set(c[0],.0035,-c[1]);}
  aim.legal.forEach(function(k){var b=aim.b[k];if(b&&rings[k]){rings[k].visible=true;rings[k].position.set(b[0],.0028,-b[1]);}});
  var r=P.ray(aim.b,c[0],c[1],aim.dx,aim.dy,-1,aim.ci),ex=null;
  if(aim.e>.01){
    /* 큐를 세웠으면 휘어 가는 길을 미리 보여 줌(처음 닿는 곳까지, 지금 당긴 세기 · 안 당겼으면 중간 세기) */
    var bb=aim.b.map(function(b){return b?b.slice():null;});bb[aim.ci]=c.slice();
    var pv=P.preview(bb,P.clampIn({dx:aim.dx,dy:aim.dy,p:aim.p>.04?aim.p:.5,a:aim.a,b:aim.sb,e:aim.e}),aim.ci,1.8),L=pv.pts.length,e=pv.pts[L-1];
    showCurve(pv.pts);guide.a.userData.m.visible=false;
    r={x:e[0],y:e[1],bi:pv.hit==null?-2:pv.hit};
    if(r.bi>=0){var ob=aim.b[r.bi],q=Math.hypot(ob[0]-e[0],ob[1]-e[1])||1;r.nx=(ob[0]-e[0])/q;r.ny=(ob[1]-e[1])/q;var p=pv.pts[Math.max(0,L-3)],m=Math.hypot(e[0]-p[0],e[1]-p[1])||1;ex=[(e[0]-p[0])/m,(e[1]-p[1])/m];}
  }else{
    curve.visible=false;
    showBar(guide.a,c[0]+aim.dx*R,c[1]+aim.dy*R,aim.dx,aim.dy,Math.max(0,r.d-R*2));
  }
  guide.g.visible=r.bi!==-2;guide.g.position.set(r.x,R,-r.y);
  var bad=r.bi>=0&&(aim.bad.indexOf(r.bi)>=0||(!aim.bad.length&&aim.legal.length&&aim.legal.indexOf(r.bi)<0));
  guide.g.material.color.set(bad?"#ff6a5e":"#ffffff");guide.o.userData.m.material.color.set(bad?"#ff6a5e":"#ffe27a");
  if(r.bi>=0){
    var o=aim.b[r.bi],dx=ex?ex[0]:aim.dx,dy=ex?ex[1]:aim.dy,cut=dx*r.nx+dy*r.ny,s=dx*-r.ny+dy*r.nx;
    showBar(guide.o,o[0]+r.nx*R,o[1]+r.ny*R,r.nx,r.ny,.06+.3*cut);
    if(Math.abs(s)>.03){var k=s>0?1:-1;showBar(guide.c,r.x,r.y,-r.ny*k,r.nx*k,.05+.2*Math.abs(s));}
  }
  showPath(c);
  putCue(c,aim.dx,aim.dy,(mode==="spin"?.05:.012)+aim.p*.24,aim.e,aim.a,aim.sb);    /* 당점 시점에서는 큐를 조금 떼어 당점 점이 보이게 */
  paintSpin(c);
}
/* 큐 방향 c, 옆 s, 위 u (3D 좌표). 물리 (x,y,위) → 3D (x, 위, -y) */
function cueAxes(){
  var th=Math.max(.075,Math.asin(Math.min(.985,aim.e||0))),S=Math.sin(th),C=Math.cos(th),dx=aim.dx,dy=aim.dy;
  return {c:new T.Vector3(dx*C,-S,-dy*C),s:new T.Vector3(dy,0,dx),u:new T.Vector3(dx*S,C,-dy*S)};
}
/* 당점 시점에서 공 위에 당점 점과 테두리 */
function paintSpin(c){
  var on=mode==="spin"&&aim.on&&!sim&&c;guide.sr.visible=guide.sd.visible=guide.sx.visible=!!on;if(!on)return;
  var A=cueAxes(),o=new T.Vector3(c[0],R,-c[1]),k=.45,i,v=new T.Vector3(),a=guide.sr.geometry.attributes.position,z=Math.sqrt(1-k*k)*1.004;
  for(i=0;i<=48;i++){var q=i/48*6.2832;v.copy(o).addScaledVector(A.c,-R*z).addScaledVector(A.s,R*k*Math.cos(q)*1.004).addScaledVector(A.u,R*k*Math.sin(q)*1.004);a.setXYZ(i,v.x,v.y,v.z);}
  a.needsUpdate=true;guide.sr.geometry.computeBoundingSphere();
  var x=guide.sx.geometry.attributes.position,w=R*1.004;
  [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(p,j){v.copy(o).addScaledVector(A.c,-w*Math.sqrt(1-k*k*.2)).addScaledVector(A.s,R*k*.45*p[0]).addScaledVector(A.u,R*k*.45*p[1]);x.setXYZ(j,v.x,v.y,v.z);});
  x.needsUpdate=true;guide.sx.geometry.computeBoundingSphere();
  var sa=(aim.a||0)*k,sb=(aim.sb||0)*k,sz=Math.sqrt(Math.max(0,1-sa*sa-sb*sb));
  guide.sd.position.copy(o).addScaledVector(A.c,-R*sz*1.01).addScaledVector(A.s,R*sa).addScaledVector(A.u,R*sb);guide.sd.scale.setScalar(R*.11);
}
/* 당점 시점에서 화면 자리 → 당점(a,b). 공 가운데를 지나고 큐에 수직인 면과 만나는 곳 */
function tipAt(e){
  var c=cuePos();if(!c)return null;
  var r=cv.getBoundingClientRect(),n=new T.Vector2((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);
  applyCam();ray_=ray_||new T.Raycaster();ray_.setFromCamera(n,cam);
  var A=cueAxes(),o=new T.Vector3(c[0],R,-c[1]),pl=new T.Plane().setFromNormalAndCoplanarPoint(A.c,o),p=new T.Vector3();
  if(!ray_.ray.intersectPlane(pl,p))return null;p.sub(o);
  var a=p.dot(A.s)/(R*.45),b=p.dot(A.u)/(R*.45),l=Math.hypot(a,b);if(l>1){a/=l;b/=l;}if(l<.1)a=b=0;
  return [Math.round(a*100)/100,Math.round(b*100)/100,l];
}
/* 화면에서 수구가 있는 곳과 반지름(px) */
function ballScreen(){
  var c=cuePos();if(!c)return null;applyCam();
  var o=new T.Vector3(c[0],R,-c[1]),p=o.clone().project(cam),q=o.clone().add(new T.Vector3(0,R,0)).project(cam);
  return {x:(p.x+1)/2*W,y:(1-p.y)/2*H,r:Math.max(4,Math.abs(q.y-p.y)/2*H)};
}
var CV=new Float32Array(3*400);
function showCurve(pts){
  var n=Math.min(400,pts.length),a=curve.geometry.attributes.position;
  for(var i=0;i<n;i++){CV[i*3]=pts[i][0];CV[i*3+1]=R*.35;CV[i*3+2]=-pts[i][1];}
  a.array.set(CV);a.needsUpdate=true;curve.geometry.setDrawRange(0,n);curve.geometry.computeBoundingSphere();curve.visible=true;
}
/* 큐 놓기. e = 세운 정도 sin(각도), a·b = 당점(옆·위아래). 끝이 공의 당점에 닿게 놓습니다 */
function putCue(c,dx,dy,back,e,a,b){
  var th=Math.max(.075,Math.asin(Math.min(.985,e||0))),S=Math.sin(th),C=Math.cos(th),k=R*.45,o=R+back;a=a||0;b=b||0;
  var x=c[0]-dx*C*o+a*k*dy+b*k*dx*S,y=R+S*o+b*k*C,z=-(c[1]-dy*C*o-a*k*dx+b*k*dy*S);
  cue.position.set(x,y+(th<=.076?.006:0),z);cue.rotation.set(0,Math.atan2(dy,dx),0);cue.rotateZ(-th);cue.visible=true;
}
function setDir(dx,dy){var l=Math.hypot(dx,dy);if(l<1e-6)return;aim.dx=dx/l;aim.dy=dy/l;paintAim();if(mode==="cue"||mode==="spin")aimCam();}
function turn(a){var c=Math.cos(a),s=Math.sin(a);setDir(aim.dx*c-aim.dy*s,aim.dx*s+aim.dy*c);}
/* 쿠션 길 안내: 두 공을 다 맞히거나 쿠션 5번, 6초까지의 길 */
var path=null,dots=[],gdOn=false;
function showPath(c){
  path.visible=false;dots.forEach(function(d){d.visible=false;});if(!gdOn) return;
  var bb=aim.b.map(function(b){return b?b.slice():null;});bb[aim.ci]=c.slice();
  var s=P.make(bb,P.clampIn({dx:aim.dx,dy:aim.dy,p:aim.p>.04?(aim.p-.04)/.96:.45,a:aim.a,b:aim.sb,e:aim.e}),aim.ci),a=path.geometry.attributes.position,n=0,k=0,j=0,cu=0,hit={},ci=aim.ci;
  function add(){if(n<600){a.setXYZ(n++,s.x[ci],R*.4,-s.y[ci]);}}
  add();
  while(!s.done&&s.t<6&&cu<6&&Object.keys(hit).length<2){P.step(s);if(++k%8===0)add();
    for(;j<s.seq.length;j++){add();if(s.seq[j]>=0)hit[s.seq[j]]=1;else if(cu<6){if(cu<5){dots[cu].visible=true;dots[cu].position.set(s.x[ci],R*.4,-s.y[ci]);}cu++;}}
    if(s.pots.length)break;}
  add();a.needsUpdate=true;path.geometry.setDrawRange(0,n);path.visible=true;
}
var ray_=null,pt={on:false};
function world(e){
  var r=cv.getBoundingClientRect(),n=new T.Vector2((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);
  applyCam();ray_=ray_||new T.Raycaster();ray_.setFromCamera(n,cam);
  var o=ray_.ray.origin,d=ray_.ray.direction;if(d.y>-.02)return null;var t=(R-o.y)/d.y;return [o.x+d.x*t,-(o.z+d.z*t)];
}
function down(e){
  if(!aim.on||sim||pt.on) return;
  var w=world(e),c=cuePos();if(!c) return;
  pt={on:true,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,drag:false,w:w};
  if(mode==="spin"){
    /* 공(조금 넉넉히)을 누르면 당점, 그 밖을 위아래로 끌면 큐 각도 */
    var bs=ballScreen(),r=cv.getBoundingClientRect(),dx=e.clientX-r.left-bs.x,dy=e.clientY-r.top-bs.y;
    if(Math.hypot(dx,dy)<bs.r*1.2){pt.tip=true;var t=tipAt(e);if(t&&PV.onSpin)PV.onSpin(t[0],t[1],null);}
    else{pt.ang=true;pt.d0=Math.asin(Math.min(.985,aim.e||0))*180/Math.PI;}
    try{cv.setPointerCapture(e.pointerId);}catch(_){}
    e.preventDefault();return;
  }
  if(aim.hand&&w&&Math.hypot(w[0]-c[0],w[1]-c[1])<(e.pointerType==="mouse"?.07:.13)){pt.drag=true;pt.gx=c[0]-w[0];pt.gy=c[1]-w[1];}
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();
}
function move(e){
  if(!pt.on||e.pointerId!==pt.id||!aim.on) return;
  if(!pt.moved&&Math.hypot(e.clientX-pt.x,e.clientY-pt.y)<6) return;
  var first=!pt.moved;pt.moved=true;
  if(pt.tip){var t=tipAt(e);if(t&&PV.onSpin)PV.onSpin(t[0],t[1],null);return;}
  if(pt.ang){var g=Math.max(0,Math.min(80,Math.round(pt.d0+(pt.y-e.clientY)*(e.pointerType==="mouse"?.3:.4))));if(PV.onSpin)PV.onSpin(null,null,g);return;}
  var w=world(e),c=cuePos();
  if(pt.drag){
    if(w){var x=w[0]+pt.gx,y=w[1]+pt.gy,mx=P.HX-R-.001,my=P.HY-R-.001;x=Math.max(-mx,Math.min(aim.hand===2?P.HEAD:mx,x));y=Math.max(-my,Math.min(my,y));
      if(P.canPlace(aim.b,x,y,aim.hand===2)){aim.ox=Math.round(x*1e5)/1e5;aim.oy=Math.round(y*1e5)/1e5;paintAim();}}
  }else if(mode==="cue"){turn((first?0:pt.lx-e.clientX)*.0032);}
  else if(w){
    if(pt.w&&!first){var a=Math.atan2(w[1]-c[1],w[0]-c[0])-Math.atan2(pt.w[1]-c[1],pt.w[0]-c[0]);a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.hypot(w[0]-c[0],w[1]-c[1])>.06)turn(a);}
  }
  pt.w=w;pt.lx=e.clientX;
}
function up(e){
  if(!pt.on||e.pointerId!==pt.id) return;
  var c=cuePos(),w=pt.w;
  /* 수구를 톡 누르면 당점 시점으로 */
  if(aim.on&&!pt.moved&&mode!=="spin"&&c&&PV.onBallTap){var bs=ballScreen(),r=cv.getBoundingClientRect();
    if(bs&&Math.hypot(e.clientX-r.left-bs.x,e.clientY-r.top-bs.y)<Math.max(bs.r*1.8,e.pointerType==="mouse"?14:24)){pt={on:false};PV.onBallTap();return;}}
  if(aim.on&&!pt.moved&&!pt.drag&&w&&c&&mode==="top"){
    /* 톡 누르면 그곳을 겨눔 */
    if(Math.hypot(w[0]-c[0],w[1]-c[1])>.05) setDir(w[0]-c[0],w[1]-c[1]);
  }
  if(mode==="cue"&&pt.drag) aimCam();
  pt={on:false};
}
/* ── 공 움직임 보이기 ── */
function ev(n,v){if(PV.onEvent)PV.onEvent(n,v);}
function spin(i,s,dt){
  var x=s.wx[i],y=s.wz[i],z=-s.wy[i],w=Math.sqrt(x*x+y*y+z*z);if(w<.01)return;
  var dq=new T.Quaternion().setFromAxisAngle(new T.Vector3(x/w,y/w,z/w),w*dt);balls[i].quaternion.premultiply(dq);
}
function stepSim(now,dt){
  var s=sim.s,i,e;
  if(sim.pre>0){                                    /* 큐를 당겼다 치는 짧은 동작 */
    sim.pre-=dt;var k=Math.max(0,sim.pre/sim.pre0),back=k>.25?.02+sim.in.p*.24*Math.min(1,(1-k)/.75*1.2):(.02+sim.in.p*.24)*(k/.25);
    putCue(sim.c,sim.in.dx,sim.in.dy,back,sim.in.e,sim.in.a,sim.in.b);
    if(sim.pre<=0){sim.pre=0;ev("cue",sim.in.p);sim.hideAt=now+260;}
    return;
  }
  if(sim.hideAt&&now>sim.hideAt){cue.visible=false;sim.hideAt=0;}
  sim.acc+=Math.min(.05,dt)*(sim.rp?rpRate(s.t):1);var n0=s.t;
  while(sim.acc>=P.DT&&!s.done){sim.acc-=P.DT;P.step(s);}
  for(i=0;i<16;i++){
    if(s.on[i]){spin(i,s,s.t-n0);if(balls[i].position.x!==s.x[i]||balls[i].position.z!==-s.y[i])put(i,s.x[i],s.y[i]);}
  }
  while(s.fell&&s.fell.length){e=s.fell.shift();if(potFx.material.map){potFx.material.color.set(CUES[shot.cue].aura||BALLS[shot.ball].trail||"#fff");potT=.6;potFx.visible=true;potFx.position.set(P.POCK[e[1]][0],.055,-P.POCK[e[1]][1]);}fall.push({i:e[0],k:e[1],t:0,x:s.x[e[0]],y:s.y[e[0]]});}
  var mx=[0,0,0];s.hits.forEach(function(h){mx[h[0]]=Math.max(mx[h[0]],h[1]);});s.hits.length=0;
  if(mx[0]>.12)ev("ball",Math.min(1,mx[0]/4));if(mx[1]>.25)ev("rail",Math.min(1,mx[1]/4));if(mx[2])ev("pot",1);
  var ci=s.ci;if(s.on[ci]){if(sim.tx!=null)window.PTRAIL.emit(kind==="carom"?"classic":shot.ball,sim.tx,sim.ty,s.x[ci],s.y[ci]);sim.tx=s.x[ci];sim.ty=s.y[ci];}
  if(sim.rp){if(s.done||s.t>sim.rp.T+.75)rpEnd();return;}
  if(s.done&&!fall.length){if(!sim.end)sim.end=now;if(now-sim.end>250){var cb=sim.cb,res=P.result(s);sim=null;cue.visible=false;if(cb)cb(res);}}
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.1,(now-lastT)/1000)||0,i;lastT=now;
  if(sim){stepSim(now,dt);dirty=true;}
  for(i=fall.length-1;i>=0;i--){var f=fall[i],p=P.POCK[f.k];f.t+=sim&&sim.rp?dt*.3:dt;var k=Math.min(1,f.t/.16);put(f.i,f.x+(p[0]-f.x)*k,f.y+(p[1]-f.y)*k,-.0001-f.t*f.t*4);if(f.t>.28){hide(f.i);fall.splice(i,1);}}
  /* 효과: 공이 구를 때는 매 장면, 겨누는 동안은 1초에 30번만(휴대폰 발열) */
  fxT+=dt;
  if(sim||fxT>=(G3GPU.soft?.066:.032)){var au=window.PCUE.tick(fxT),tr=window.PTRAIL.tick(fxT,H*ren.getPixelRatio(),cam);fxT=0;if(au||tr||fxOn)dirty=true;fxOn=au||tr;}
  if(potT>0){potT-=dt;var pk=Math.max(0,potT/.6);potFx.scale.setScalar(.14+.16*(1-pk));potFx.material.opacity=.4*pk;if(potT<=0)potFx.visible=false;dirty=true;}
  moveCam(dt);
  if(window.G3BALLFX&&G3BALLFX.tick(now,balls.some(function(b){return b.visible;})))dirty=true;
  if(dirty&&G3GPU.go(now)){dirty=false;if(window.G3BALLFX)G3BALLFX.time(now);applyCam();hallTick(now);ren.render(scene,cam);PV.frames++;}
}
var PV={
  frames:0,onEvent:null,onSpin:null,onBallTap:null,BALLS:BALLS,CUES:CUES,TABLES:TABLES,COL:COL,
  color:function(i){return kind==="carom"?CARC[i]||"#fff":ballColor(BALLS[look.ball],i);},
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      build();layout();loadHall();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",function(){pt={on:false};});
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b,s){if(pad.top===t&&pad.bot===b&&pad.side===s)return;pad={top:t,bot:b,side:s};if(ren)aimCam(false);},
  setMode:function(m){mode=m;aimCam(false);if(aim.on)paintAim();},mode:function(){return mode;},
  setBalls:function(b){if(ren&&!sim)setBalls(b);},
  /* 조준 켜기. o: {b 공 자리, hand 0/1/2, legal 맞혀도 되는 공} */
  aimOn:function(o){
    aim.on=true;aim.b=o.b;aim.hand=o.hand;aim.legal=o.legal;aim.bad=o.bad||[];aim.ci=o.ci|0;aim.p=0;pt={on:false};
    if(aim.hand){var c=aim.b[0],f=c&&P.canPlace(aim.b,c[0],c[1],aim.hand===2)?c:P.freeSpot(aim.b);aim.ox=f[0];aim.oy=f[1];}
    /* 처음 방향: 칠 수 있는 공 중 가장 가까운 것 */
    var p=cuePos(),bd=99,t=null;o.legal.forEach(function(k){var b=o.b[k];if(b){var d=Math.hypot(b[0]-p[0],b[1]-p[1]);if(d<bd){bd=d;t=b;}}});
    if(t)setDir(t[0]-p[0],t[1]-p[1]);paintAim();aimCam();
  },
  aimOff:function(){if(!aim.on)return;aim.on=false;pt={on:false};paintAim();aimCam();},
  setPower:function(p){aim.p=p;if(aim.on)paintAim();},
  /* 당점과 큐 각도: a 옆, b 위아래, e = sin(각도) */
  setSpin:function(a,b,e){aim.a=a||0;aim.sb=b||0;aim.e=e||0;if(aim.on)paintAim();},
  setTable:function(k){if(ren)setTable(k);else{kind=k==="carom"?"carom":"pool";P.use(kind);R=P.R;}},table:function(){return kind;},
  turn:function(a){if(aim.on&&!sim)turn(a);},
  setDir:function(x,y){if(aim.on&&!sim)setDir(x,y);},
  /* 지금 겨눈 값 */
  input:function(p,a,b,e){var o={dx:aim.dx,dy:aim.dy,p:p,a:a,b:b,e:e};if(aim.hand){o.cx=aim.ox;o.cy=aim.oy;}return P.clampIn(o);},
  busy:function(){return !!sim;},
  play:function(bef,in_,pre,cb,ci){
    if(!ren){cb();return;}
    ci=ci|0;aim.on=false;pt={on:false};fall=[];window.PTRAIL.start();setBalls(bef);sim={s:P.make(bef,in_,ci),in:in_,acc:0,pre:pre,pre0:pre,c:bef[ci].slice(),cb:cb};
    paintAim();aimCam();dirty=true;
  },
  hall:function(){return {on:!!hall,table:Object.keys(tab3),env:!!envT,far:!!hall&&hall.userData.far,calls:ren.info.render.calls,tris:ren.info.render.triangles};},
  files:function(){return Object.keys(got).filter(has);},
  /* 느린 다시 보기. 보여 줄 순간이 없으면 false */
  replay:function(bef,q,ci,o,cb){return !!ren&&!sim&&replay(bef,q,ci|0,o,cb);},replaying:function(){return !!(sim&&sim.rp);},skipReplay:function(){if(sim&&sim.rp)rpEnd();},
  /* 연습에서만: 치는 공이 쿠션을 타고 가는 길 안내 */
  setGuide:function(v){gdOn=!!v;if(ren){path.visible=false;dots.forEach(function(d){d.visible=false;});if(aim.on)paintAim();}},
  stop:function(){window.PTRAIL.clear();sim=null;fall=[];if(rpCam){rpCam=null;aimCam();}if(ren){cue.visible=false;paintAim();}},
  /* l: 내가 보는 공·당구대 */
  setLook:function(l){
    var n={ball:BALLS[l&&l.ball]?l.ball:"classic",table:TABLES[l&&l.table]?l.table:"classic"},b=n.ball!==look.ball,t=n.table!==look.table;
    look.ball=n.ball;look.table=n.table;if(ren){if(b)paintBalls();if(t)paintTable();}
  },
  /* 치는 사람의 큐와 꼬리 */
  setShooter:function(l){shot.ball=BALLS[l&&l.ball]?l.ball:"classic";var c=CUES[l&&l.cue]?l.cue:"classic";if(c!==shot.cue){shot.cue=c;if(ren)paintCue();}},
  state:function(){return {on:aim.on,hand:aim.hand,dx:aim.dx,dy:aim.dy,busy:!!sim,mode:mode,ox:aim.ox,oy:aim.oy,look:look,shot:shot};},
  /* 검사용: 당구대 자리 → 화면 자리 */
  screen:function(x,y){applyCam();var v=new T.Vector3(x,R,-y).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
};
window.PV=PV;
})();
