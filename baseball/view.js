/* 야구 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   선수·야구장·공·방망이·관중은 모두 블렌더로 만든 모델(assets/baseball/3d)입니다. 만든 방법은 assets/baseball/출처.md.
   좌표: 홈플레이트 원점, 투수 쪽 -z, 1루 쪽 +x, 위 +y (engine.js 와 같음). 선수 모델은 +z 를 봅니다. */
(function(){
"use strict";
var K=window.BB,AS="../assets/baseball/",AV="?v=1223-bb4",J3="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
var T,ren,scene,cam,cv,W=1,H=1,pad={top:60,bot:60},SK,PLG,CL={},TX={},PROP={},FANS=[],park,sun,hemi,skyM,screenC,screenT,lampM,dirty=true;
var SOFT=G3GPU.soft,MOB=Math.min(innerWidth,innerHeight)<600;
var WIND=1.30,PCLIP=1.50;             /* 던지는 동작: 손에서 떠날 때까지 걸리는 시간 / 동작 안의 놓는 때 */
var SWD=.11,SCLIP=.15;                /* 스윙: 누른 뒤 배트가 지나가기까지 / 동작 안의 맞는 때 */
var UNI={
  classic:{n:"기본",j:"#f4f1e8",p:"#efece2",t:"#24437a",ink:"#24437a"},away:{n:"원정",j:"#b9c0c8",p:"#b4bbc3",t:"#a8282e",ink:"#a8282e"},
  red:{n:"빨강",j:"#c8332f",p:"#f2efe6",t:"#2a2d36",ink:"#ffffff"},green:{n:"숲",j:"#2f7a4d",p:"#f0ecd8",t:"#f0c24a",ink:"#fff3c4"},
  tang:{n:"귤",j:"#f08a2c",p:"#26282e",t:"#26282e",ink:"#26282e"},sakura:{n:"벚꽃",j:"#f7b9cc",p:"#fff4f5",t:"#c25a86",ink:"#a83f6e"},
  night:{n:"밤하늘",j:"#232c58",p:"#2b3364",t:"#8fd3ff",ink:"#bfe8ff"},gold:{n:"황금",j:"#e0b13f",p:"#fbf4dc",t:"#6a4712",ink:"#5a3a0c",metal:.35}
};
var BATS={classic:{m:"bat",n:"나무 배트"},black:{m:"bat",c:"#2b2d33",n:"검정 배트",r:.35},metal:{m:"bat",c:"#c9d3dd",n:"은빛 배트",r:.25,mt:.85},leek:{m:"leek",n:"대파"},candy:{m:"candy",n:"지팡이 사탕"},fish:{m:"fish",n:"고등어"},gold:{m:"bat",c:"#f0c04a",n:"황금 배트",r:.22,mt:.9}};
/* 하늘과 빛 */
var SKY={
  day:{n:"맑은 낮",a:"#3f86d8",b:"#bfe0f5",c:"#eaf4f4",sun:"#fff3da",si:3.0,sd:[-38,62,34],hs:"#cfe6ff",hg:"#7f9a62",hi:1.35,lamp:.4,ex:1.0,fog:"#cfe2ec"},
  dusk:{n:"노을",a:"#3b4f94",b:"#f4a26a",c:"#ffd9a0",sun:"#ffc58a",si:2.7,sd:[-62,30,22],hs:"#c6b4dc",hg:"#7c7a58",hi:1.2,lamp:1.6,ex:1.02,fog:"#eebf98"},
  night:{n:"야간 경기",a:"#070d22",b:"#16254a",c:"#2f4572",sun:"#f2f6ff",si:2.5,sd:[-26,70,30],hs:"#8fa9dc",hg:"#3d5a3a",hi:1.0,lamp:2.6,ex:1.05,fog:"#22345a"},
  snow:{n:"첫눈",a:"#8fa9c4",b:"#d9e4ee",c:"#f3f7fa",sun:"#ffffff",si:2.1,sd:[-30,60,30],hs:"#eef5ff",hg:"#a9b6b4",hi:1.55,lamp:1,ex:1.0,fog:"#dfe8ef",snow:1}
};
var skyK="day",uCheer={value:0},uTime={value:0};
/* 그래픽 가속이 꺼진 PC: 빛 계산이 가벼운 재질로 바꿈 */
function LT(m){if(!SOFT||!m.isMeshStandardMaterial)return m;var n=new T.MeshLambertMaterial({name:m.name,map:m.map,color:m.color,vertexColors:m.vertexColors,side:m.side,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,emissiveMap:m.emissiveMap,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});return n;}
function lite(g){if(SOFT){var L={};g.scene.traverse(function(o){if(o.isMesh)o.material=L[o.material.uuid]||(L[o.material.uuid]=LT(o.material));});}return g;}
/* 그림판(광고판·전광판)에 쓰는 글도 언어 설정을 따름 */
function TR(t){return window.G3I18N?G3I18N.t(t):t;}
function col(h){return new T.Color(h);}
function loadTex(n,srgb,rep){return new Promise(function(ok){new T.TextureLoader().load(AS+"tex/"+n+".webp"+AV,function(t){t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=SOFT?1:8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}TX[n]=t;ok(t);prog();},undefined,function(){prog();ok(null);});});}
var pN=0,pAll=13;function prog(){pN++;if(BV.onLoad)BV.onLoad(Math.min(1,pN/pAll));}

/* ───── 장면 ───── */
function ground(){
  function lay(x0,z0,w,h,tx,y,o,rep){
    var g=new T.PlaneGeometry(w,h);g.rotateX(-Math.PI/2);
    var m=new T.MeshStandardMaterial({map:tx,roughness:.95,polygonOffset:true,polygonOffsetFactor:-o,polygonOffsetUnits:-o*2});
    if(SOFT)m=LT(m);else m.onBeforeCompile=function(s){s.uniforms.dt={value:TX.detail};
      s.vertexShader="varying vec2 vG;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;");
      s.fragmentShader="uniform sampler2D dt;varying vec2 vG;\n"+s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\nfloat dA=texture2D(dt,vG*.62).g,dB=texture2D(dt,vG*.071).g;diffuseColor.rgb*=mix(1.,.62+dA*.76,.75)*(.84+dB*.32);");};
    var q=new T.Mesh(g,m);q.position.set(x0+w/2,y,z0+h/2);q.receiveShadow=true;q.renderOrder=o;scene.add(q);return q;
  }
  lay(-84,-136,168,168,TX.field,0,0);lay(-34,-52,68,68,TX.infield,.004,1);lay(-4.2,-3.7,8.4,8.4,TX.home,.008,2);
  var far=new T.Mesh(new T.RingGeometry(80,900,48),LT(new T.MeshStandardMaterial({color:0x6c9a5a,roughness:1})));far.rotation.x=-Math.PI/2;far.position.y=-.25;scene.add(far);
}
function skyDome(){
  skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:col("#fff")},b:{value:col("#fff")},c:{value:col("#fff")},t:uTime,st:{value:0},cl:{value:1}},
    vertexShader:"varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"varying vec3 d;uniform vec3 a,b,c;uniform float t,st,cl;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 k=mix(c,b,smoothstep(0.,.16,y));k=mix(k,a,smoothstep(.10,.75,y));vec2 q=v.xz/(v.y+.18)*1.5+vec2(t*.004,0.);float f=n(q)*.5+n(q*2.1)*.28+n(q*4.3)*.15+n(q*8.7)*.07;float m=smoothstep(.52,.80,f)*smoothstep(.02,.22,v.y)*cl;k=mix(k,mix(c,vec3(1.),.55),m*.85);vec2 s=floor(v.xz/(v.y+.3)*140.);k+=st*step(.9965,h(s))*smoothstep(.1,.5,v.y)*.7;gl_FragColor=vec4(k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  var m=new T.Mesh(new T.SphereGeometry(800,32,20),skyM);m.renderOrder=-10;m.frustumCulled=false;scene.add(m);
}
function setSky(k){
  if(!SKY[k])k="day";skyK=k;var s=SKY[k];
  skyM.uniforms.a.value.set(s.a);skyM.uniforms.b.value.set(s.b);skyM.uniforms.c.value.set(s.c);skyM.uniforms.st.value=k==="night"?1:0;skyM.uniforms.cl.value=k==="night"?.12:1;
  sun.color.set(s.sun);sun.intensity=s.si;hemi.color.set(s.hs);hemi.groundColor.set(s.hg);hemi.intensity=s.hi;lampM.emissiveIntensity=s.lamp;ren.toneMappingExposure=s.ex;scene.fog.color.set(s.fog);
  if(snowP)snowP.visible=!!s.snow;dirty=true;
}
function adTex(){
  var A=[["게임 라운지","#1d2d55","#ffffff"],["오늘도 한 판","#c8462f","#fff3d6"],["던지고 치고 달리고","#1f6b4c","#f7f3df"],["홈런은 저 너머로","#e2ab35","#33220a"],["페어플레이","#3b3f8f","#ffe39a"],["친구와 한 이닝","#f2efe6","#24437a"]],c=document.createElement("canvas");c.width=2048;c.height=64;var x=c.getContext("2d"),w=2048/A.length;
  A.forEach(function(a,i){x.fillStyle=a[1];x.fillRect(i*w,0,w,64);x.fillStyle=a[2];x.font="800 36px 'IBM Plex Sans KR',sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(TR(a[0]),i*w+w/2,34,w-24);});
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.repeat.set(1/6.6,1);t.anisotropy=SOFT?1:4;return t;
}
function buildPark(g){
  var lib={};
  g.scene.traverse(function(o){
    if(!o.isMesh)return;var n=o.material.name;
    if(!lib[n]){
      var m=o.material;m.vertexColors=true;m.side=n==="roof"||n==="conc"||n==="seat"||n==="ad"||n==="wall"?T.DoubleSide:T.FrontSide;
      if(n==="screen"){screenC=document.createElement("canvas");screenC.width=1024;screenC.height=420;screenT=new T.CanvasTexture(screenC);screenT.colorSpace=T.SRGBColorSpace;m=new T.MeshBasicMaterial({map:screenT,toneMapped:false});m.name=n;screenT.flipY=false;}
      if(n==="ad"){m.map=adTex();m.map.flipY=false;m.color.set("#e8e8e8");m.map.needsUpdate=true;}
      if(n==="lamp"){lampM=m;m.emissive=col("#fff1cf");}
      if(n==="wall"||n==="seat"){m.emissive=m.color.clone();m.emissiveIntensity=.35;}m.roughness=Math.max(.6,m.roughness);m.metalness=0;lib[n]=m;
    }
    o.material=lib[n];o.receiveShadow=false;o.matrixAutoUpdate=false;
  });
  scene.add(g.scene);park=g.scene;
}
function buildFans(g,list){
  var geo={};g.scene.traverse(function(o){if(o.isMesh)geo[o.name]=o.geometry;});
  var n=SOFT?300:MOB?1300:2300,near=list.filter(function(p){return p[2]>4&&Math.abs(p[0])<30&&p[1]<9;}),cs=["#e04b41","#2f63b0","#f2efe6","#f0b63c","#3f8a57","#7d5ba6","#27324f","#f08ab0","#5fb5d6","#d9d4c7"],kinds=["fan","fanup"],per=[[],[]],r=K.rnd(5);
  near.forEach(function(p){var L=Math.hypot(p[0],p[2]+18),tx=(p[2]+18)/L,tz=-p[0]/L;if(r()<(SOFT?.45:.9))per[r()<.16?1:0].push(p);if(!SOFT&&r()<.72)per[r()<.16?1:0].push([p[0]+tx*.72,p[1],p[2]+tz*.72]);});
  list=list.filter(function(p){return near.indexOf(p)<0;});n=Math.max(200,n-near.length);
  for(var i=0;i<n;i++){var p=list[Math.floor(i*list.length/n)];if(p)per[r()<.3?1:0].push(p);}
  kinds.forEach(function(k,ki){
    if(!geo[k])return;
    var m=new T.MeshLambertMaterial({vertexColors:true});
    m.onBeforeCompile=function(s){s.uniforms.uC=uCheer;s.uniforms.uT=uTime;
      s.vertexShader="uniform float uC,uT;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3;transformed.y+=abs(sin(uT*6.5+ph))*.30*uC"+(ki?"":"*.55")+"+sin(uT*1.3+ph)*.012;"+(ki?"transformed.y-=step(.62,position.y)*0.;transformed.x+=sin(uT*5.+ph)*.05*uC*step(.6,position.y);":""));
      /* 옷만 사람마다 다른 색: 흰 꼭짓점에만 색을 곱함 */
      s.vertexShader=s.vertexShader.replace("#include <color_vertex>","#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz=mix(color.xyz,instanceColor.xyz,step(.93,min(color.r,min(color.g,color.b))));\n#endif");};
    var im=new T.InstancedMesh(geo[k],m,per[ki].length),o=new T.Object3D(),c=new T.Color();
    per[ki].forEach(function(p,i){o.position.set(p[0],p[1]-.06,p[2]);o.rotation.y=Math.atan2(-p[0],-20-p[2])+(r()-.5)*.3;var s=.92+r()*.16;o.scale.set(s,s,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,c.set(cs[Math.floor(r()*cs.length)]));});
    im.frustumCulled=false;scene.add(im);FANS.push(im);
  });
}

/* ───── 선수 ───── */
var numCache={};
function numTex(txt,num,ink,mir){
  var k=txt+num+ink+(mir?"m":"");if(numCache[k])return numCache[k];
  var c=document.createElement("canvas");c.width=512;c.height=256;var x=c.getContext("2d");if(mir){x.translate(512,0);x.scale(-1,1);}x.fillStyle=ink;x.textAlign="center";x.textBaseline="middle";
  x.font="italic 900 88px Georgia,'Times New Roman',serif";x.fillText(txt,256,66,480);x.fillRect(120,112,272,7);
  x.font="900 126px 'Arial Black',Arial,sans-serif";x.fillText(num,128,194,236);
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=SOFT?1:4;return numCache[k]=t;
}
/* glTF 는 그림 위가 v=0 이라, 위 반쪽(가슴 글자)이 v 0~.5 에 옵니다 */
var SKINS=["#e8b48f","#f1c6a4","#c98f66","#dfa57c","#a8714c","#eebf98"];
function Player(hi){
  var g=SK(PLG.scene),me=this;this.o=new T.Group();this.o.add(g);this.g=g;this.ld=2.3;this.hi=hi&&!SOFT;this.part={};this.bone={};this.mat={};this.y=0;
  g.traverse(function(o){
    if(o.isBone){this[o.name.replace(/[._]/g,"")]=o;}
  }.bind(this.bone));
  var by={};
  g.traverse(function(o){
    if(!o.isMesh)return;
    /* 여러 재질로 나뉜 물체는 묶음 이름으로 구분(가장 위쪽에서 맞는 이름) */
    var root=o,n="body",q;while(root&&root!==g){q=/^(bodylo|caplo|helmetlo|gearlo|glovelo|body|cap|helmet|gear|glove|num)/.exec(root.name);if(q)n=q[1];root=root.parent;}
    (me.part[n]=me.part[n]||[]).push(o);
    var mn=o.material.name;if(!by[mn]){var m=o.material.clone();m.vertexColors=mn!=="num";m.metalness=0;m.side=T.FrontSide;
      if(mn!=="num"){m.normalMap=me.hi?TX["man-nrm"]:null;if(m.normalMap)m.normalScale=new T.Vector2(1,1);if(!SOFT){m.aoMap=TX["man-ao"];m.aoMapIntensity=1;}}
      else{m.transparent=true;m.alphaTest=.25;m.depthWrite=false;m.polygonOffset=true;m.polygonOffsetFactor=-2;}
      by[mn]=m;}
    o.material=by[mn];o.castShadow=mn!=="num";o.receiveShadow=me.hi;o.frustumCulled=false;
  });
  this.mat=by;this.mx=new T.AnimationMixer(g);this.act={};this.cur=null;
  this.blob=new T.Mesh(blobG,blobM);this.blob.renderOrder=5;this.o.add(this.blob);
  scene.add(this.o);this.wear({cap:1});
}
Player.prototype.wear=function(w){
  var lo=!this.hi,p=this.part;this.w=w;
  ["body","cap","helmet","gear","glove"].forEach(function(n){var on=n==="body"?1:w[n];(p[n]||[]).forEach(function(o){o.visible=!!on&&!lo;});(p[n+"lo"]||[]).forEach(function(o){o.visible=!!on&&lo;});});
};
Player.prototype.team=function(u,txt,num,skin,left){
  this.left=!!left;this.g.scale.x=left?-1:1;
  var d=UNI[u]||UNI.classic,m=this.mat;m.jersey.color.set(d.j);m.pants.color.set(d.p);m.trim.color.set(d.t);m.jersey.metalness=d.metal||0;m.jersey.roughness=d.metal?.45:.85;m.trim.roughness=.55;
  m.skin.color.set(SKINS[(skin||0)%SKINS.length]);m.num.map=numTex(txt,num,d.ink,left);m.num.color.set("#fff");m.num.needsUpdate=true;
};
Player.prototype.play=function(n,o){
  o=o||{};if(this.cur===n&&!o.re)return;var c=CL[n];if(!c)return;
  var a=this.act[n]||(this.act[n]=this.mx.clipAction(c)),p=this.act[this.cur];a.reset();a.enabled=true;a.setEffectiveWeight(1);a.timeScale=o.rate||1;a.time=o.at||0;
  if(/^(swing|pitch|throw|scoop|slide)$/.test(n)){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}else a.setLoop(T.LoopRepeat,Infinity);
  if(!o.at&&a.loop===T.LoopRepeat&&n!=="run")a.time=(this.seed||0)*c.duration;
  a.play();var f=o.fade==null?.18:o.fade;if(p&&p!==a){if(f>0)p.crossFadeTo(a,f,false);else p.stop();}this.cur=n;
};
Player.prototype.at=function(x,z,yaw,y){this.o.position.set(x,y||0,z);if(yaw!=null)this.o.rotation.y=yaw;};
Player.prototype.hand=function(b,off,out){var B=this.bone[b];out.copy(off);return B.localToWorld(out);};
var blobG,blobM,HO,GO;

/* ───── 만들기 ───── */
var fl=[],bat,run=[],catcher,pitcher,ballM,ballS,batM={},zone,cur,tgt,hint,trail,bases=[],snowP,conf;
function mkLines(){
  var z=K.ZONE,w=z.hw+.02,g=new T.BufferGeometry(),p=[],i;
  function l(a,b,c,d){p.push(a,b,0,c,d,0);}
  l(-w,z.lo,w,z.lo);l(-w,z.hi,w,z.hi);l(-w,z.lo,-w,z.hi);l(w,z.lo,w,z.hi);
  g.setAttribute("position",new T.Float32BufferAttribute(p,3));
  var o=new T.Group(),t=.007;function bar(x,y,sx,sy,op){var m=new T.Mesh(new T.PlaneGeometry(sx,sy),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:op,depthTest:false,side:T.DoubleSide,fog:false,toneMapped:false}));m.position.set(x,y,0);m.renderOrder=20;o.add(m);}
  bar(0,z.lo,2*w,t,.85);bar(0,z.hi,2*w,t,.85);bar(-w,(z.lo+z.hi)/2,t,z.hi-z.lo,.85);bar(w,(z.lo+z.hi)/2,t,z.hi-z.lo,.85);
  for(i=1;i<3;i++){bar(-w+2*w*i/3,(z.lo+z.hi)/2,t*.5,z.hi-z.lo,.30);bar(0,z.lo+(z.hi-z.lo)*i/3,2*w,t*.5,.30);}
  scene.add(o);return o;
}
function ringTex(draw,s){var c=document.createElement("canvas");c.width=c.height=s||256;draw(c.getContext("2d"),c.width);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function plate2(tex,w,h,ro){var m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false}));m.renderOrder=ro;scene.add(m);return m;}
function build(){
  blobG=new T.PlaneGeometry(1.5,1.5);blobG.rotateX(-Math.PI/2);
  blobM=new T.MeshBasicMaterial({map:ringTex(function(x,s){var g=x.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,"rgba(0,0,0,.55)");g.addColorStop(.45,"rgba(0,0,0,.28)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,s,s);},64),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-8});
  HO=new T.Vector3(-.632,.962,.03);GO=new T.Vector3(.630,.905,.045);
  var i,p,B=PROP;
  K.FLD.forEach(function(f,i){var q=new Player(i<2);q.seed=i*.137%1;q.idx=i;fl.push(q);});
  pitcher=fl[0];catcher=fl[1];bat=new Player(true);bat.seed=.2;
  for(i=0;i<3;i++){p=new Player(false);p.seed=.3*i;p.o.visible=false;run.push(p);}
  /* 손·글러브 자리: 쉬는 자세 기준점을 뼈 좌표로 */
  bat.o.updateMatrixWorld(true);HO=bat.bone.handR.worldToLocal(HO.clone());GO=bat.bone.handL.worldToLocal(GO.clone());
  ballM=B.ball;ballM.scale.setScalar(K.BR*1.25);ballM.castShadow=true;scene.add(ballM);
  ballS=new T.Mesh(blobG,blobM);ballS.scale.setScalar(.16);ballS.renderOrder=5;scene.add(ballS);
  ["bat","leek","candy","fish"].forEach(function(n){var m=B[n];m.castShadow=true;m.visible=false;bat.bone.bat.add(m);m.position.set(0,0,0);m.rotation.set(0,0,0);});
  setBat("classic");
  K.BS.slice(0,3).forEach(function(b){var m=B.base.clone();m.position.set(b[0],0,-b[1]);m.rotation.y=Math.PI/4;m.receiveShadow=true;scene.add(m);bases.push(m);});
  B.mound.position.set(0,0,-K.MOUND);B.mound.receiveShadow=true;scene.add(B.mound);B.rubber.position.set(0,.25,-K.MOUND);scene.add(B.rubber);
  zone=mkLines();
  cur=plate2(ringTex(function(x,s){x.translate(s/2,s/2);x.strokeStyle="rgba(20,24,34,.55)";x.lineWidth=16;x.beginPath();x.ellipse(0,0,s*.45,s*.20,0,0,7);x.stroke();x.strokeStyle="#ffd34d";x.lineWidth=8;x.stroke();x.fillStyle="rgba(255,211,77,.16)";x.fill();x.fillStyle="#fff";x.beginPath();x.arc(0,0,7,0,7);x.fill();}),.70,.70,23);
  tgt=plate2(ringTex(function(x,s){x.translate(s/2,s/2);x.lineWidth=18;x.strokeStyle="rgba(15,18,28,.6)";function d(){x.beginPath();x.arc(0,0,s*.30,0,7);x.moveTo(-s*.45,0);x.lineTo(-s*.18,0);x.moveTo(s*.45,0);x.lineTo(s*.18,0);x.moveTo(0,-s*.45);x.lineTo(0,-s*.18);x.moveTo(0,s*.45);x.lineTo(0,s*.18);x.stroke();}d();x.lineWidth=9;x.strokeStyle="#ff7a59";d();}),.24,.24,22);
  hint=plate2(ringTex(function(x,s){x.translate(s/2,s/2);x.lineWidth=26;x.strokeStyle="rgba(15,18,28,.45)";x.beginPath();x.arc(0,0,s*.38,0,7);x.stroke();x.lineWidth=14;x.strokeStyle="#ffffff";x.stroke();}),.13,.13,21);
  /* 공 꼬리 */
  var tg=new T.BufferGeometry(),N=22;tg.setAttribute("position",new T.BufferAttribute(new Float32Array(N*2*3),3));var al=new Float32Array(N*2*4),ix=[];for(i=0;i<N;i++){al.set([1,1,1,Math.pow(1-i/N,1.6)*.5],i*8);al.set([1,1,1,Math.pow(1-i/N,1.6)*.5],i*8+4);if(i<N-1)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);}
  tg.setAttribute("color",new T.BufferAttribute(al,4));tg.setIndex(ix);trail=new T.Mesh(tg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false}));trail.frustumCulled=false;trail.h=[];trail.renderOrder=8;scene.add(trail);
  /* 눈(첫눈 구장)·꽃가루 */
  function pts(n,c,s){var g=new T.BufferGeometry(),a=new Float32Array(n*3),q=new Float32Array(n*3),k;for(k=0;k<n;k++){a[k*3]=(Math.random()-.5)*60;a[k*3+1]=Math.random()*24;a[k*3+2]=-Math.random()*60+12;var cc=col(c[k%c.length]);q[k*3]=cc.r;q[k*3+1]=cc.g;q[k*3+2]=cc.b;}g.setAttribute("position",new T.BufferAttribute(a,3));g.setAttribute("color",new T.BufferAttribute(q,3));var m=new T.Points(g,new T.PointsMaterial({size:s,vertexColors:true,transparent:true,opacity:.9,depthWrite:false}));m.frustumCulled=false;m.visible=false;scene.add(m);return m;}
  snowP=pts(SOFT?120:420,["#ffffff"],.10);conf=pts(SOFT?80:260,["#e8504a","#ffd34d","#57b0e8","#7ccf7a","#ffffff"],.20);
  stand0();
}
function setBat(k){
  var d=BATS[k]||BATS.classic;batM.k=k;["bat","leek","candy","fish"].forEach(function(n){PROP[n].visible=n===d.m;});
  var m=PROP.bat.material;if(d.m==="bat"){m.color.set(d.c||"#fff");m.vertexColors=!d.c;m.roughness=d.r||.5;m.metalness=d.mt?.35:0;m.needsUpdate=true;}dirty=true;
}

/* ───── 자리 잡기 ───── */
var teams=[{u:"classic",b:"classic"},{u:"away",b:"classic"}],TNAME=["LOUNGE","GUESTS"],NUMS=[21,12,45,4,10,7,25,8,34],PNUM=[21,29,55,40,61],BNUM=[3,17,52,9,28,31,5,19,44,16,2,50,38],mode="home",info={def:0,off:1,on:[0,0,0],lead:[2.3,3.6,2.3],p:0,b:0,key:""},live=null;
function yaw(dx,dz){return Math.atan2(dx,dz);}
function dress(){
  var d=teams[info.def],o=teams[info.off],du=d.u,ou=o.u;if(du===ou)ou=ou==="away"?"classic":"away";
  fl.forEach(function(p,i){p.team(du,TNAME[info.def],i?NUMS[i]:PNUM[info.p],i?i*2+info.def:info.p+info.def*3,i===0&&info.pl);p.wear(i===1?{helmet:1,gear:1,glove:1}:{cap:1,glove:1});});
  bat.team(ou,TNAME[info.off],BNUM[info.b],info.b+3,info.bl);bat.wear({helmet:1});setBat(o.b);
  run.forEach(function(p,i){var id=info.on[i]?info.on[i]-1:i;p.team(ou,TNAME[info.off],BNUM[id],id+3);p.wear({helmet:1});});
}
/* 야수 자리: 던지는 쪽이 고른 수비 위치대로 */
function spot(i){var r=live&&live.res;return K.fld(r&&r.fl&&r.df!=null?r.df:info.df)[i];}
function stand0(){          /* 던지기 전 자리. 앞 공이 맞은 공이었으면 화면이 바뀌므로 자세도 바로 바꿈 */
  var fd=live&&!live.hit?.25:0;
  fl.forEach(function(p,i){var f=spot(i),x=f[1],z=-f[2];if(i===0){p.at(0,-K.MOUND+.05,0,.25);p.play("pitch",{re:1,fade:fd});p.act.pitch.paused=true;p.act.pitch.time=0;}
    else if(i===1){p.at(0,1.62,Math.PI);p.play("crouch",{fade:fd});}else{p.at(x,z,yaw(-x,-z));p.play("ready",{fade:fd});}});
  var bs=info.bl&&mode!=="home"?-1:1;bat.o.visible=true;bat.gone=0;bat.at(-1.19*bs,.17,Math.PI/2*bs);bat.play("bidle",{fade:fd});PROP.shown=true;
  run.forEach(function(p,i){p.o.visible=!!info.on[i];p.run2=0;if(!info.on[i])return;var l=lane(i+1+p.ld/K.BASE);p.at(l.x,l.z,yaw(-l.x,-K.MOUND-l.z));p.play("ready");});
  batShow(true);live=null;trail.h.length=0;dirty=true;
}
function batShow(v){bat.bone.bat.visible=v;}

/* ───── 진행 ───── */
/* live: {pit, t0(던지기 동작 시작), rel, arr, res, resAt, sw} — 시간은 모두 초 */
function now(){return BV.clock?BV.clock():performance.now()/1000;}
var tmp,tmp2,PB={};
function startPitch(p,delay,stl){
  stand0();var t=now()+(delay||0);live={pit:p,t0:t,rel:t+WIND,arr:t+WIND+p.T,res:null,sw:null,ph:0,F:null,stl:stl||null};
  return live.arr;
}
function swingAnim(at){if(!live||live.sw!=null)return;live.sw=at;}
function buntPose(on){if(!ren||live&&live.hit)return;bat.play(on?"bunt":"bidle",{fade:.14});}
function result(pl){
  if(!live)return;live.res=pl;
  if(pl.sw&&pl.sw.pw!==2)swingAnim(live.arr+pl.sw.dt-SWD);if(pl.sw&&pl.sw.pw===2)buntPose(true);
  if(pl.h){if(pl.sw.dt>0)live.arr+=pl.sw.dt;var t=now();if(t>live.arr)live.arr=t;}      /* 늦게 맞았거나 소식이 늦게 온 만큼 뒤에서 이어 감 */
  if(pl.h){live.F=K.flight(pl.h,9.5);plan(pl);}
}
/* 수동 주루 지시가 늘었거나 결과가 확정됨: 같은 계산을 다시 해서 이어 그림 */
function update(pl){if(!live)return;live.res=pl;if(pl.fl&&live.F)plan(pl);}
function plan(pl){
  var L=live;L.S=pl.fl&&!pl.foul?K.simPlay(Object.assign({},pl,{_F:L.F})):null;L.hr=pl.r==="HR";
}
/* 견제: 공을 던지지 않고 루로 던짐 */
function pick(pl){
  stand0();var t=now();live={pit:{T:1,k:"fast",x:0,y:0},pk:pl,t0:t,rel:t+9e3,arr:t,res:pl,sw:null,ph:0,F:null};return t;
}
/* 고의4구: 던지지 않고 바로 걸어 나감 */
function free(pl){
  stand0();var t=now();live={pit:{T:1,k:"fast",x:0,y:.8},t0:t-3,rel:t-2,arr:t-.4,res:pl,sw:null,ph:3,F:null,stl:null};pitcher.play("stand",{fade:.3});return t;
}
/* 수비 위치를 바꾸면 걸어서 옮김 */
function shiftStep(dt){
  fl.forEach(function(p,i){if(i<2)return;var f=spot(i),q=p.o.position,dx=f[1]-q.x,dz=-f[2]-q.z,d=Math.hypot(dx,dz);
    if(d<.15){if(p.mvg){p.mvg=0;p.play("ready",{fade:.2});}if(!p.mvg)turn(p,yaw(-q.x,-q.z),dt,8);return;}
    var u=Math.min(1,dt*6.5/d);p.mvg=1;p.at(q.x+dx*u,q.z+dz*u,null);turn(p,yaw(dx,dz),dt,14);p.play("run",{fade:.14,rate:.85});});
}
/* 폭투·낫아웃: 공이 뒤로 빠지고 포수가 쫓아감. 낫아웃이면 타자가 1루로 뜀 */
function wildStep(L,t,dt,b){
  var r=L.res,nk=r.nk,s=t-L.arr,far=nk?nk.far:1,d=far?7.2:2.1,tg=nk?nk.tg:1.9,X=-.36*d,Z=1.2+.9*d,u,o=catcher,F=basePt(0),st;
  if(!L.wd){L.wd=1;emit("wild",r);run.forEach(function(p){p.ws=p.ps;});}
  u=Math.min(1,s/(tg*.85));u=1-(1-u)*(1-u);b.set(X*u,Math.max(.05,.45*Math.abs(Math.cos(u*8))*(1-u)),Z*u);
  if(goTo(o,0,1.62,X,Z,s,.2,tg,dt)){turn(o,nk?yaw(F[0]-X,F[1]-Z):yaw(-X,-20),dt,14);if(!nk&&s>tg+.3)o.play("stand",{fade:.25});}
  run.forEach(function(p,i){if(!info.on[i])return;var mv=r.mv.some(function(m){return m[0]===i;}),end=i+2,ps=p.ws==null?i+1.08:p.ws,x=mv?ps+Math.max(0,s-(L.stl&&L.stl[i]?0:.25))*8.2/K.BASE:ps;
    if(x>=end){place(p,end,dt);p.play(i===2&&s>2?"cheer":"stand",{fade:.25});return;}place(p,x,dt);if(x>ps){turn(p,lane(x).y,dt);p.play("run",{fade:.12});}else p.play("ready",{fade:.15});});
  if(nk){
    if(s>.45&&!bat.gone){bat.gone=1;batShow(false);}
    if(s>.5){var y=Math.min(nk.out?.985:1,Math.max(0,s-.55)/(nk.run-.55));place(bat,y,dt,1);turn(bat,lane(y).y,dt);if(nk.out&&s>nk.tb+.15)bat.play("sad",{fade:.3});else bat.play(s<nk.run?"run":"stand",{fade:.15});}
    var g=fl[2],Q=spot(2);if(goTo(g,Q[1],-Q[2],F[0]*.985,F[1]*.985,s,.1,Math.max(1,nk.tb-.4),dt)){turn(g,yaw(X-F[0],Z-F[1]),dt);g.play("ready",{fade:.12});}
    st=nk.tb-Math.hypot(F[0]-X,F[1]-Z)/33;
    if(s>st-.42&&!L.ct){L.ct=1;o.play("throw",{re:1,fade:.06,at:Math.max(0,s-(st-.42))});}
    if(s>=nk.tb){if(!L.p2){L.p2=1;emit("glove",r);}g.o.updateMatrixWorld(true);g.hand("handL",GO,b);return;}
    if(s>=st){if(!L.p1){L.p1=1;emit("throw");}arc({s:st,e:nk.tb,a:[X,1.7,Z],b:[F[0],1.3,F[1]]},s,b);return;}
    if(s>=tg&&L.ct){o.o.updateMatrixWorld(true);o.hand("handR",HO,b);return;}
  }
  if(s>=tg){o.o.updateMatrixWorld(true);o.hand("handL",GO,b);}
}
function basePt(i){return i<0||i===3?[0,0]:[K.BS[i][0],-K.BS[i][1]];}
/* 주자 자리: 루 단위(0 홈 … 4 홈인) → 땅 위 자리와 달리는 방향 */
function lane(p){var a=Math.max(0,Math.min(3,Math.floor(p))),u=Math.min(1,p-a),A=K.bpos(a),B=K.bpos(a+1);return {x:A[0]+(B[0]-A[0])*u,z:A[1]+(B[1]-A[1])*u,y:yaw(B[0]-A[0],B[1]-A[1])};}
function turn(p,y,dt,k){var d=y-p.o.rotation.y;d=Math.atan2(Math.sin(d),Math.cos(d));p.o.rotation.y+=d*Math.min(1,dt*(k||14));}
function place(p,pos,dt,home){var q=lane(pos);if(pos===0&&home){q.x=-.7*(p.left?-1:1);q.z=.1;}p.at(q.x,q.z,null);return q;}
/* 계산된 길(S)을 따라 달리는 주자들 */
function runSim(S,s,dt){
  var k=Math.min(S.k,Math.floor(s/K.DT));
  S.rn.forEach(function(r){
    var p=r.w?run[r.w-1]:bat,X=r.x,i=Math.min(k,X.length-1),a=X[Math.max(0,i)],b=X[Math.min(X.length-1,i+1)],c=X[Math.min(X.length-1,i+18)],q,mv=b-a;
    if(!r.w){if(s<.42&&!live.res.bt)return;if(a===0&&mv===0&&s<.6)return;if(!p.gone){p.gone=1;batShow(false);}}
    if(r.sc!=null&&s>=r.sc){var u=Math.min(1,(s-r.sc)/.9),h=r.w*.8;p.at(1.3+h*.8+(1-u)*0,(1.6+h*.35)*u,null);turn(p,.4,dt);p.play(u<1?"run":live.res.fin||live.res.runs>1?"cheer":"stand",{fade:.2,rate:.7});return;}
    q=place(p,a,dt,!r.w);
    if(r.out!=null&&s>=r.out){if(r.ob===0||s>r.out+.45)p.play("sad",{fade:.3});else if(p.cur!=="slide")p.play("stand",{fade:.2});return;}
    if(mv){turn(p,q.y+(mv<0?Math.PI:0),dt);
      /* 아슬아슬할 때는 미끄러져 들어감(1루로 뛰는 타자는 그냥 달림) */
      var nb=Math.round(c),near=Math.abs(c-nb)<.004&&nb>0&&c!==a&&(nb>1||r.w)&&X[Math.min(X.length-1,i+30)]===c&&Math.abs(nb-a)*K.BASE<3.6,tight=near&&S.th.some(function(h){return h.base===nb&&Math.abs(h.e-s)<1.3;})||r.out!=null&&r.out-s<.42&&r.ob>1;
      if(tight)p.play("slide",{fade:.10});else p.play("run",{fade:.12,rate:Math.min(1.35,r.v*K.BASE/7.6)});}
    else if(p.cur!=="slide"||s>(p.sl||0)){turn(p,q.y,dt,5);p.play(r.idle||a<1?"ready":"stand",{fade:.22});}
    if(p.cur==="slide"&&mv)p.sl=s+.55;
  });
}
function goTo(p,sx,sz,x,z,s,t0,t1,dt){
  var d=Math.hypot(x-sx,z-sz),u=Math.max(0,Math.min(1,(s-t0)/Math.max(.1,t1-t0)));
  p.at(sx+(x-sx)*u,sz+(z-sz)*u,null);
  if(u>0&&u<1&&d>.6){turn(p,yaw(x-sx,z-sz),dt,18);p.play("run",{fade:.14,rate:Math.min(1.25,Math.max(.55,d/(t1-t0)/6))});return false;}
  return u>=1;
}
/* 야수: 공 잡는 사람, 루에 들어가는 사람, 던지고 받기 */
function fieldSim(S,s,dt,ball){
  var f=live.res.fl,hold={},i,b;
  S.th.forEach(function(h,n){hold[h.c]=1;hold[h.f]=1;});
  fl.forEach(function(p,i){
    var F=spot(i),sx=F[1],sz=-F[2],b,tb=0;
    for(b=1;b<=4;b++)if(S.cov[b]===i&&i!==f.f)tb=b;
    if(i===f.f){
      var got=s>=f.t,rc=.3;
      if(!got){var ok=goTo(p,sx,sz,f.x,f.z,s,rc,Math.max(rc+.2,f.t-.02),dt);
        if(ok||Math.hypot(f.x-sx,f.z-sz)<.6){turn(p,yaw(ball.x-f.x,ball.z-f.z),dt,12);p.play(f.y>1.35?"catchup":"ready",{fade:.12});}
        if(f.y<=1.35&&s>f.t-.16&&!live.sc){live.sc=1;p.at(f.x,f.z,yaw(-f.x,-f.z+.01));p.play("scoop",{re:1,fade:.08});}
        else if(f.y>1.35&&s>f.t-.6&&Math.hypot(p.o.position.x-f.x,p.o.position.z-f.z)<1.4)p.play("catchup",{fade:.15});
        return;}
      if(!thrower(S,p,i,s,dt)){if(s>f.t+.6&&!S.th.some(function(h){return h.f===i||h.c===i;})){p.play(S.outs.length?"cheer":"stand",{fade:.2});}}
      return;
    }
    if(tb){
      var B=K.bpos(tb),x=B[0]*.985,z=B[1]*.985-(tb===4?.55:0);
      if(tb===4&&i===1){x=.35;z=-.55;}
      if(!goTo(p,sx,sz,x,z,s,.35,Math.max(.6,S.tc[tb]),dt))return;
      if(!thrower(S,p,i,s,dt)&&p.cur!=="throw"){turn(p,yaw(ball.x-p.o.position.x,ball.z-p.o.position.z),dt,10);p.play("ready",{fade:.15});}
      return;
    }
    if(i===0&&s>.1&&p.cur==="pitch"&&s>.7)p.play("ready",{fade:.25});
    if(i>5){                                                        /* 나머지 외야수는 뒤를 받치러 조금 움직임 */
      var kx=sx+(f.x-sx)*.28,kz=sz+(f.z-sz)*.28;if(goTo(p,sx,sz,kx,kz,s,.4,.4+Math.hypot(kx-sx,kz-sz)/5,dt)){p.play("ready",{fade:.2});turn(p,yaw(ball.x-kx,ball.z-kz),dt,8);}
    }else if(s>.4){turn(p,yaw(ball.x-p.o.position.x,ball.z-p.o.position.z),dt,6);}
  });
}
/* 던지는 동작: 공이 떠나기 .42초 앞부터 */
function thrower(S,p,i,s,dt){
  for(var n=0;n<S.th.length;n++){var h=S.th[n];if(h.f!==i)continue;
    if(h.walk){if(s>=h.s&&s<h.e){goTo(p,h.a[0],h.a[2],h.b[0],h.b[2],s,h.s,h.e,dt);return true;}continue;}
    if(s>=h.s-.42&&s<h.s+.45){var y=yaw(h.b[0]-p.o.position.x,h.b[2]-p.o.position.z);turn(p,y,dt,22);if(h.key!==1&&p.tk!==h.s){p.tk=h.s;p.play("throw",{re:1,fade:.07,at:Math.max(0,s-(h.s-.42))});}return true;}
  }
  return p.cur==="throw"&&s<(p.tk||0)+.45;
}
function arc(q,s,b){var u=(s-q.s)/(q.e-q.s),D=Math.hypot(q.b[0]-q.a[0],q.b[2]-q.a[2]);b.set(q.a[0]+(q.b[0]-q.a[0])*u,q.a[1]+(q.b[1]-q.a[1])*u+D*.028*4*u*(1-u),q.a[2]+(q.b[2]-q.a[2])*u);}
/* 공 던지기 앞: 리드 폭만큼 루에서 떨어져 서 있음. 도루면 미리 출발 */
function leadStep(t,dt){
  var L=live;
  run.forEach(function(p,i){
    if(!info.on[i])return;p.ld+=((info.lead[i]||2.3)-p.ld)*Math.min(1,dt*3);
    var pos=i+1+p.ld/K.BASE,r=L&&L.stl&&L.stl[i],go=0;p.ps=pos;
    if(r){var x=t-(L.rel-r.jm)-.25;if(x>0){go=1;pos+=r.v*x/K.BASE;}else if(x>-.25)go=.5;}
    p.ps=Math.min(i+2,pos);var end=i+2,cs=L&&L.res&&L.res.cs,ot=cs&&cs.out&&cs.i===i;
    if(go===1){
      if(L.res&&/^(BB|F)$/.test(L.res.r)&&t>L.arr+.5&&!cs){}
      if(ot)end-=.035;
      var tr=L.rel+(end-i-1-p.ld/K.BASE)*K.BASE/r.v-r.jm+.25;p.run2=1;
      if(pos<end){place(p,pos,dt);turn(p,lane(pos).y,dt);if((end-pos)*K.BASE<3.4&&(!L.res||L.res.live===2||cs))p.play("slide",{fade:.1});else p.play("run",{fade:.1,rate:Math.min(1.35,r.v/7.6)});}
      else{place(p,end,dt);if(ot&&t>tr+.5)p.play("sad",{fade:.3});else if(!ot&&t>tr+.55)p.play("stand",{fade:.25});}
      return;
    }
    p.run2=0;place(p,pos,dt);turn(p,go?lane(pos).y:yaw(-lane(pos).x,-K.MOUND-lane(pos).z),dt,8);p.play("ready",{fade:.15});
  });
}
var ev={};
function emit(n,a){if(BV.onEvent)BV.onEvent(n,a);}
function pickStep(L,t,dt,b){
  var s=t-L.t0,p=L.pk,i=p.pb,B=basePt(i),c=i===0?2:i===1?5:4,g=fl[c],F=spot(c),q=run[i],rel=.40,e=rel+Math.hypot(B[0],B[1]+K.MOUND)/34,k,u;
  if(!L.pg){L.pg=1;pitcher.play("throw",{re:1,fade:.10});}
  turn(pitcher,yaw(B[0],B[1]+K.MOUND),dt,16);goTo(g,F[1],-F[2],B[0]*.985,B[1]*.985,s,0,e-.05,dt);if(s>e-.1&&!p.er){turn(g,yaw(-B[0],-K.MOUND-B[1]),dt);g.play("ready",{fade:.1});}
  /* 주자: 아웃이 아니면 먼저 돌아옴. 빠진 공이면 다음 루로 */
  run.forEach(function(r,n){if(!info.on[n])return;var mv=(p.er||p.bk),ld=r.ld/K.BASE,t0=n===i&&p.x0?.52:.26,back=Math.max(0,1-Math.max(0,s-t0)/(p.x0&&n===i?.62:.42));
    if(mv&&s>1.0){var x=Math.min(1,(s-1.0)*(p.bk?.45:7.4/K.BASE)/1);place(r,n+1+x,dt);turn(r,lane(n+1+x).y,dt);r.play(x<1?"run":"stand",{fade:.15,rate:p.bk?.55:1});return;}
    place(r,n+1+ld*(n===i?back:1),dt);if(n!==i||p.bk)return;turn(r,lane(n+1.1).y+Math.PI,dt,18);
    if(p.x0&&s>e+.35)r.play("sad",{fade:.3});else if(back>0&&s>t0)r.play(r.ld*back<2?"slide":"run",{fade:.1});else if(back===0&&s>1.3)r.play("stand",{fade:.25});});
  if(s<rel){pitcher.o.updateMatrixWorld(true);pitcher.hand("handR",HO,b);}
  else if(s<e){if(!L.p1){L.p1=1;emit("throw");}u=(s-rel)/(e-rel);b.set(B[0]*u,1.75+(1-1.75)*u+Math.sin(u*Math.PI)*.35,-K.MOUND+(B[1]+K.MOUND)*u);}
  else if(p.er){u=Math.min(1,(s-e)/1.4);var d=Math.hypot(B[0],B[1]+K.MOUND);b.set(B[0]*(1+u*.55),Math.max(.05,1*(1-u*3)),B[1]+(B[1]+K.MOUND)/d*u*16);}
  else{if(!L.p2){L.p2=1;emit("glove",p);}g.o.updateMatrixWorld(true);g.hand("handL",GO,b);}
}
/* 도루 승부: 포수가 던지고 유격수·3루수가 받음 */
function stealStep(L,t,dt,b){
  var i=L.stl[1]?1:0;if(!L.stl[i])return false;var c=i?4:5,g=fl[c],F=spot(c),B=basePt(i+1),cs=L.res&&L.res.cs,s=t-L.rel;
  if(goTo(g,F[1],-F[2],B[0]*.985,B[1]*.985+.35,s,.1,.1+Math.hypot(F[1]-B[0],-F[2]-B[1])/6,dt)){turn(g,yaw(-B[0],-B[1]),dt);g.play(cs&&s>cs.ball+.5?"stand":"ready",{fade:.12});}
  if(!cs)return false;
  var D=Math.hypot(B[0],B[1]-1.4),out=cs.ball-D/30;
  if(s>out-.42&&!L.ct){L.ct=1;catcher.play("throw",{re:1,fade:.06,at:Math.max(0,s-(out-.42))});}
  if(L.ct)turn(catcher,yaw(B[0],B[1]-1.4),dt,16);
  if(s<out)return false;
  if(s<cs.ball){if(!L.p1){L.p1=1;emit("throw");}var u=(s-out)/(cs.ball-out);b.set(B[0]*u,1.75-1.35*u+Math.sin(u*Math.PI)*1.1,1.2+(B[1]-1.2)*u);return true;}
  if(!L.p2){L.p2=1;emit("glove",L.res);}g.o.updateMatrixWorld(true);g.hand("handL",GO,b);return true;
}
function step(dt){
  var t=now(),L=live,b=ballM.position;uTime.value=t%1000;
  var wild=!!(L&&L.res&&(L.res.wp||L.res.nk)&&t>=L.arr);
  if(!(L&&(L.hit||L.pk))&&!wild)leadStep(t,dt);if(!L)shiftStep(dt);
  if(L&&L.pk)pickStep(L,t,dt,b);
  else if(L){
    var w=t-L.t0;
    if(w>=0&&L.ph===0){L.ph=1;pitcher.play("pitch",{re:1,fade:0});pitcher.act.pitch.timeScale=PCLIP/WIND;pitcher.act.pitch.time=w*PCLIP/WIND;emit("wind");}
    if(L.ph>=1&&t<L.rel){pitcher.o.updateMatrixWorld(true);pitcher.hand("handR",HO,b);}
    if(L.stl&&!L.go&&t>L.rel-.3){L.go=1;emit("steal");}
    if(L.ph===1&&t>=L.rel){L.ph=2;emit("release");}
    if(L.sw!=null&&!L.swd&&t>=L.sw){L.swd=1;bat.play("swing",{re:1,fade:.03,rate:SCLIP/SWD,at:Math.min(.12,(t-L.sw)*SCLIP/SWD)});emit("swing");}
    var hit=L.res&&L.res.h&&t>=L.arr;
    if(L.ph>=2&&!hit){
      K.pitchPos(L.pit,t-L.rel,PB);
      var ve=L.pit.T/16.8*1.35,mitt=L.arr+ve;
      if(wild){L.ph=3;wildStep(L,t,dt,b);}
      else if(L.res&&L.res.r==="HB"&&t>=L.arr){var hs=t-L.arr,sd=L.pit.x<0?1:-1;if(L.ph===2){L.ph=3;emit("plunk");bat.play("sad",{fade:.1});}b.set(L.pit.x+sd*Math.min(1.1,hs*1.6),Math.max(.05,L.pit.y+1.1*hs-4.9*hs*hs),Math.max(-1.6,-1.8*hs));}
      else if(t<mitt)b.set(PB.x,PB.y,PB.z);
      else{if(L.ph===2){L.ph=3;emit("mitt");}if(!(L.stl&&stealStep(L,t,dt,b))){catcher.o.updateMatrixWorld(true);catcher.hand("handL",GO,b);}}
    }
    if(L.stl&&L.ph===2&&!hit&&!wild)stealStep(L,t,dt,b);
    if(hit){
      var s=t-L.arr;if(!L.hit){L.hit=1;trail.h.length=0;emit("contact",L.res);batShow(true);}
      var F=L.F,i=s/K.DT,fi=Math.floor(i),a=F.P[Math.min(fi,F.P.length-1)],c=F.P[Math.min(fi+1,F.P.length-1)],fr=i-fi,ct=L.res.fl,S=L.S,held=null;
      if(ct&&s>=ct.t){
        held=fl[ct.f];if(!L.got){L.got=1;emit(ct.fly?"catch":"glove",L.res);}
        if(S)S.th.forEach(function(q){if(s>=q.s&&s<q.e&&!q.walk){arc(q,s,b);held=null;if(!(L.sn>=q.s)){L.sn=q.s;emit("throw");}}else if(s>=q.e){held=fl[q.c];if(!(L.sg>=q.e)&&!q.walk){L.sg=q.e;emit("glove",L.res);}}});
      }else{
        b.set(a[0]+(c[0]-a[0])*fr,a[1]+(c[1]-a[1])*fr,a[2]+(c[2]-a[2])*fr);
        if(F.over>=0&&fi>=F.over&&!L.ov&&L.res.r==="HR"){L.ov=1;emit("homer",L.res);conf.visible=true;conf.t=t;}
        if(F.wall>=0&&fi>=F.wall&&!L.wl){L.wl=1;emit("wall");}
      }
      if(S){fieldSim(S,s,dt,b);runSim(S,s,dt);S.ev.forEach(function(e){if(s>=e.t&&!(L.ev>=e.t)&&e.k!=="in"){L.ev=e.t;emit("sim",e);}});}
      else if(ct){var pf=fl[ct.f],Q=spot(ct.f);if(!goTo(pf,Q[1],-Q[2],ct.x,ct.z,s,.3,Math.max(.5,ct.t-.05),dt)){}else if(s<ct.t+.7){turn(pf,yaw(b.x-ct.x,b.z-ct.z),dt);pf.play("catchup",{fade:.12});}else pf.play("cheer",{fade:.2});if(s>.5)leadStep(t,dt);}
      if(L.hr){
        if(s>.62){if(!bat.gone){bat.gone=1;batShow(false);}
          [0,1,2,3].forEach(function(w){if(w&&!L.res.mv.some(function(m){return m[0]===w-1;}))return;var p=w?run[w-1]:bat,pos=w+Math.max(0,s-.62)*6.1/K.BASE+(w?p.ld/K.BASE:0);
            if(pos>=4){var h=w*.9;p.at(1.4+h,1.4,null);turn(p,.3,dt);p.play("cheer",{fade:.2});return;}var q=place(p,pos,dt,!w);turn(p,q.y,dt,9);p.play("run",{fade:.12,rate:.8});});}
        if(s>1.2&&!L.lk){L.lk=1;fl.forEach(function(p,i){if(i>1)p.play("stand",{fade:.3});});pitcher.play("sad",{fade:.3});}
      }
      if(held){held.o.updateMatrixWorld(true);held.hand("handL",GO,b);}
    }
    /* 볼넷: 걸어 나가기 / 삼진: 고개 숙임 */
    if(L.res&&!L.res.h&&t>L.arr+.9){
      if(L.res.r==="BB"||L.res.r==="HB"){if(!L.wk){L.wk=1;batShow(false);}var tt=(t-L.arr-.9)/1.9;[2,1,0].forEach(function(i){if(!info.on[i]||run[i].run2||!L.res.mv.some(function(m){return m[0]===i;}))return;walkTo(run[i],i+1+run[i].ld/K.BASE,i+2,tt,dt);});walkTo(bat,.03,1,Math.min(1,tt)*.45,dt);}
      else if(L.res.k&&!L.kd&&!L.res.nk){L.kd=1;bat.play("sad",{fade:.35});if(!L.stl)pitcher.play("cheer",{fade:.3});}
    }
  }else{pitcher.o.updateMatrixWorld(true);pitcher.hand("handR",HO,b);}
  ballM.visible=mode!=="look";ballS.visible=ballM.visible&&b.y<30;ballS.position.set(b.x,.02,b.z);
  if(L&&L.ph>=2&&t<L.rel+30)ballM.rotation.x-=dt*(L.pit.k==="fork"?4:22);
  /* 카메라에서 멀수록 공을 조금 키워 잘 보이게 */
  var dc=cam.position.distanceTo(b);ballM.scale.setScalar(K.BR*1.25*Math.max(1,Math.min(5,dc/(MOB?13:17))));
  doTrail(b,L&&L.ph===2||L&&L.hit&&!L.got);
  if(snowP.visible)fall(snowP,dt,1.4);if(conf.visible){fall(conf,dt,3);if(t-conf.t>7)conf.visible=false;}
  var ch=L&&L.res&&(L.ov||(L.res.fin&&t>L.arr+1))?1:L&&L.hit&&L.res.r!=="F"?.35:0;uCheer.value+=(ch-uCheer.value)*Math.min(1,dt*2.5);
  fl.forEach(function(p){p.mx.update(dt);});bat.mx.update(dt);run.forEach(function(p){if(p.o.visible)p.mx.update(dt);});
}
function walkTo(p,a,b,u,dt){u=Math.max(0,Math.min(1,u));var q=place(p,a+(b-a)*u,dt);turn(p,q.y,dt);p.play(u<1?"run":"stand",{rate:.62});}
function fall(m,dt,v){var a=m.geometry.attributes.position,i;for(i=0;i<a.count;i++){var y=a.getY(i)-dt*v*(.7+(i%7)*.1);if(y<0)y+=24;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(uTime.value*1.3+i)*dt*.5);}a.needsUpdate=true;}
function doTrail(b,on){
  var h=trail.h,g=trail.geometry.attributes.position,i,N=g.count/2;
  if(on)h.unshift(b.clone());else if(h.length)h.pop();if(h.length>N)h.length=N;
  trail.visible=h.length>2;if(!trail.visible)return;
  for(i=0;i<N;i++){var p=h[Math.min(i,h.length-1)],q=h[Math.min(i+1,h.length-1)],o=h[Math.max(0,Math.min(i,h.length-1)-1)];tmp.copy(o).sub(q);tmp2.copy(cam.position).sub(p);tmp.cross(tmp2).normalize().multiplyScalar(ballM.scale.x*.85*(1-i/N));g.setXYZ(i*2,p.x+tmp.x,p.y+tmp.y,p.z+tmp.z);g.setXYZ(i*2+1,p.x-tmp.x,p.y-tmp.y,p.z-tmp.z);}
  g.needsUpdate=true;
}

/* ───── 카메라 ───── */
var cp,cl,cf=40,camK="",snap=true;
function goal(){
  var por=W/H<.9,t=now(),L=live,o={p:[0,1.7,3.6],l:[0,1.02,-8],f:por?52:36,k:4};
  if(mode==="home"){var a=t*.05;o={p:[Math.sin(a)*20,9+Math.sin(t*.07)*2,8+Math.cos(a)*6],l:[0,3.2,-34],f:por?62:44,k:2};}
  else if(mode==="look"){o={p:[0,1.35,por?-.2:-.6],l:[0,por?.78:.86,-6],f:por?40:36,k:9};}
  else{
    if(mode==="pit")o={p:[1.15,2.95,-23.4],l:[-.02,por?.55:.78,0],f:por?15:H<520?9:12.5,k:6};
    else o={p:[por?-.30:.25,1.62,por?4.8:3.5],l:[por?-.34:-.12,por?.98:.80,-6],f:por?52:H<520?32:36,k:6};
    if(L&&L.pk&&t>L.t0+.12){var B=basePt(L.pk.pb),q=L.pk.er||L.pk.bk?.2:0;o={p:[B[0]*.42,5.2+q*6,B[1]*.42+7],l:[B[0]*.90,.8,B[1]*.90],f:por?40:34,k:6};}
    else if(L&&L.stl&&L.res&&L.res.cs&&!L.hit){var i=L.res.cs.i,B2=basePt(i+1);o=i?{p:[B2[0]*.35,4.6,B2[1]*.4+7],l:[B2[0]*.93,.7,B2[1]],f:por?52:36,k:7}:{p:[5.2,3.4,-22],l:[.4,.8,B2[1]],f:por?50:36,k:7};}
    if(L&&L.res&&(L.res.wp||L.res.nk)&&!L.hit&&t>L.arr+.12)o=L.res.nk?{p:L.res.nk.far?[-11,10,18]:[-9,8,13],l:[7,0,-7],f:por?66:48,k:5}:{p:[6,6.5,-15],l:[-1,.3,3],f:por?58:42,k:5};
    if(L&&L.hit&&L.res){
      var b=ballM.position,s=t-L.arr,D=Math.hypot(b.x,b.z);
      if(L.res.r==="HR"&&s>L.F.over*K.DT+1.9){var q=bat.o.position,hx=q.x,hz=q.z;o={p:[hx*.55-4.5,2.6,hz*.55+3.5+(-hz)*.02],l:[hx,1.25,hz],f:por?50:36,k:3};}
      else if(L.res.live||L.S&&s>L.res.fl.t+.25&&!L.hr&&L.S.th.length){ /* 주루를 지켜봄: 공과 앞선 주자를 함께 */var ap=null,k2=Math.floor(s/K.DT);L.S.rn.forEach(function(r){if(r.x[Math.min(k2,r.x.length-1)]<4&&(r.out==null||s<r.out+.6)&&(!ap||r.w>ap.w))ap=r;});var ql=ap?lane(Math.min(3.99,ap.x[Math.min(k2,ap.x.length-1)])):{x:b.x,z:b.z},far=Math.hypot(b.x-ql.x,b.z-ql.z)>34;o=far?{p:[b.x*-.06,15,19],l:[b.x*.16,0,-36],f:por?66:44,k:3}:{p:[(b.x+ql.x)*.27,7.5,(b.z+ql.z)*.25+13],l:[(b.x+ql.x)/2,.8,(b.z+ql.z)/2],f:por?64:46,k:3};}
      else if(L.res.r==="F"&&!L.res.fl)o={p:[0,2.6,6.5],l:[b.x*.8,Math.min(14,b.y),Math.min(b.z,-3)],f:por?60:46,k:4};
      else{var fx=b.x,fz=b.z,z=Math.min(1,D/95);o={p:[fx*.38,5.5+z*9,9+fz*.42],l:[fx,Math.max(1,b.y*.72),fz-1],f:(por?56:42)-z*13,k:s<.35?3:5};}
    }
  }
  return o;
}
function camera(dt){
  var g=goal(),cut=live&&(live.pk&&now()>live.t0+.12?"p":live.res&&live.res.cs?"s":live.res&&(live.res.wp||live.res.nk)&&now()>live.arr+.12?"w":""),k=mode+(live&&live.hit?"h":"")+cut+(W/H<.9);if(k!==camK){if(!(live&&live.hit)||mode==="look")snap=true;camK=k;}
  var a=snap?1:1-Math.exp(-dt*g.k);snap=false;
  cp.lerp(tmp.set(g.p[0],g.p[1],g.p[2]),a);cl.lerp(tmp.set(g.l[0],g.l[1],g.l[2]),Math.min(1,a*1.3));cf+=(g.f-cf)*a;
  cam.position.copy(cp);cam.lookAt(cl);
  /* 위아래 화면 가림(점수판·단추)을 뺀 가운데에 맞춤 */
  cam.fov=cf;cam.setViewOffset(W,H,0,(pad.bot-pad.top)/2,W,H);cam.updateProjectionMatrix();
  /* 그림자는 보는 곳 둘레만 */
  if(sun.castShadow){var fx=live&&live.hit?ballM.position.x*.9:0,fz=live&&live.hit?ballM.position.z*.9:mode==="pit"?-9:mode==="look"?-6:-8,d=SKY[skyK].sd;sun.target.position.set(fx,0,fz);sun.position.set(fx+d[0],d[1],fz+d[2]);sun.target.updateMatrixWorld();}
  var bv=mode==="bat"&&!(live&&(live.hit||live.pk||live.res&&(live.res.cs||live.res.wp||live.res.nk)));catcher.o.visible=!bv;if(bv&&live&&live.ph>=3&&!(live.res&&live.res.r==="HB"))ballM.visible=ballS.visible=false;
}
var lastF=0,frames=0;
function frame(ts){
  requestAnimationFrame(frame);if(!G3GPU.go(ts)||document.hidden||BV.clock)return;
  draw(Math.min(.05,(ts-lastF)/1000||.016));lastF=ts;
}
function draw(dt){
  if(BV.tick)BV.tick(dt,now());
  if(mode==="look"){lookStep(dt);}else step(dt);
  camera(dt);
  var play=mode==="bat"||mode==="pit",L=live,tn=now();
  zone.visible=(play||mode==="watch")&&!(L&&(L.hit||L.pk||L.res&&(L.res.cs||L.res.wp||L.res.nk||L.res.ib)||(L.res&&tn>L.arr+1)));
  cur.visible=!!BV.cur&&zone.visible;if(cur.visible){cur.position.set(BV.cur.x,BV.cur.y,.01);cur.scale.set(BV.cur.pw?.84:1,BV.cur.pw?.8:1,1);}
  tgt.visible=!!BV.aim&&zone.visible;if(tgt.visible)tgt.position.set(BV.aim.x,BV.aim.y,.01);
  hint.visible=false;
  if(mode==="bat"&&L&&L.ph===2&&!L.hit&&tn<L.arr+.05){var s=(tn-L.rel)/L.pit.T;if(s>.42){hint.visible=true;hint.position.set(L.pit.x,L.pit.y,.012);hint.scale.setScalar(1+Math.max(0,1-s)*2.4);hint.material.opacity=Math.min(1,(s-.42)*5)*.9;}}
  if(L&&L.res&&!L.pk&&!L.res.h&&tn>L.arr&&zone.visible){hint.visible=true;hint.position.set(L.pit.x,L.pit.y,.012);hint.scale.setScalar(1);hint.material.opacity=1;}
  ren.render(scene,cam);frames++;BV.frames=frames;
}
function lookStep(dt){
  uTime.value=now()%1000;bat.o.visible=true;bat.at(0,-5.2,Math.sin(now()*.5)*.55-.35);bat.play("bidle");bat.mx.update(dt);batShow(true);
  fl.forEach(function(p){p.mx.update(dt);});if(snowP.visible)fall(snowP,dt,1.4);
}
function layout(){if(!ren)return;W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;MOB=Math.min(W,H)<600;ren.setPixelRatio(G3GPU.ratio(W,H,MOB?1.8:1.75));ren.setSize(W,H,false);cam.aspect=W/H;snap=true;}

/* 전광판 */
function board(g){
  if(!screenC)return;var x=screenC.getContext("2d"),w=1024,h=420,i,n=g?Math.max(g.inn,g.ln[0].length,g.ln[1].length,3):3,F="'IBM Plex Sans KR',sans-serif";
  x.fillStyle="#0b1420";x.fillRect(0,0,w,h);x.textBaseline="middle";
  if(!g){x.fillStyle="#ffd34d";x.textAlign="center";x.font="800 110px "+F;x.fillText(TR("한방 야구"),w/2,170,940);x.fillStyle="#d8e2ee";x.font="600 46px "+F;x.fillText(TR("던지고, 치고, 넘겨라"),w/2,290,900);screenT.needsUpdate=true;return;}
  var cw=Math.min(90,520/(n+0)),x0=330;x.font="600 36px "+F;x.fillStyle="#8fa6bd";x.textAlign="center";for(i=0;i<n;i++)x.fillText(i+1,x0+cw*(i+.5),52);x.fillText("R",920,52);
  [1,0].forEach(function(s,r){var y=135+r*92;x.fillStyle=r?"#132234":"#101c2b";x.fillRect(20,y-42,w-40,84);x.textAlign="left";x.fillStyle=teamInk(s);x.fillRect(20,y-42,12,84);x.fillStyle="#f2f5f8";x.font="700 44px "+F;x.fillText(TR(g.P[s].name),50,y,250);x.textAlign="center";x.font="600 44px "+F;for(i=0;i<n;i++)if(g.ln[s][i]!=null)x.fillText(g.ln[s][i],x0+cw*(i+.5),y);x.fillStyle="#ffd34d";x.font="800 58px "+F;x.fillText(g.sc[s],920,y);});
  function dots(l,n,m,c,xx){x.textAlign="left";x.fillStyle="#c8d4e0";x.font="800 46px "+F;x.fillText(l,xx,345);for(var j=0;j<m;j++){x.beginPath();x.arc(xx+68+j*50,345,17,0,7);x.fillStyle=j<n?c:"#26364a";x.fill();}}
  dots("B",g.b,3,"#57d77a",70);dots("S",g.s,2,"#ffd34d",390);dots("O",g.outs,2,"#ff6a5a",670);
  screenT.needsUpdate=true;
}
function teamInk(s){var u=UNI[teams[s].u]||UNI.classic;return u.t;}

var BV=window.BV={
  UNI:UNI,BATS:BATS,SKY:SKY,WIND:WIND,SWD:SWD,cur:null,aim:null,frames:0,tick:null,onEvent:null,onLoad:null,clock:null,
  init:function(c){
    cv=c;
    return import("three").then(function(m){T=m;G3LOAD.three(T);return Promise.all([import(J3+"loaders/GLTFLoader.js"),import(J3+"utils/SkeletonUtils.js")]);}).then(function(a){
      SK=a[1].clone;tmp=new T.Vector3();tmp2=new T.Vector3();cp=new T.Vector3(0,9,14);cl=new T.Vector3(0,3,-30);
      ren=null;var r=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=!SOFT;r.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(r,T);
      scene=new T.Scene();scene.fog=new T.Fog(0xcfe2ec,150,620);cam=new T.PerspectiveCamera(40,1,.1,1200);
      hemi=new T.HemisphereLight(0xffffff,0x88aa66,1.3);scene.add(hemi);sun=new T.DirectionalLight(0xffffff,3);sun.castShadow=!SOFT;sun.shadow.mapSize.setScalar(G3GPU.shadow(MOB?1024:2048));var s=sun.shadow.camera;s.left=-15;s.right=15;s.top=15;s.bottom=-15;s.near=10;s.far=150;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun);scene.add(sun.target);
      var L=new a[0].GLTFLoader();function glb(n){return L.loadAsync(AS+"3d/"+n+".glb"+AV).then(function(g){prog();return lite(g);});}
      return Promise.all([glb("park"),glb("player"),glb("props"),glb("fans"),fetch(AS+"3d/crowd.json"+AV).then(function(r){prog();return r.json();}),loadTex("field",1),loadTex("infield",1),loadTex("home",1),loadTex("detail",0,1),loadTex("man-nrm",0),loadTex("man-ao",0)]).then(function(q){
        ["man-nrm","man-ao"].forEach(function(n){if(TX[n]){TX[n].flipY=false;TX[n].needsUpdate=true;}});
        PLG=q[1];PLG.animations.forEach(function(c){CL[c.name]=c;});
        q[2].scene.traverse(function(o){if(o.isMesh){o.material.vertexColors=true;PROP[o.name]=o;}});Object.keys(PROP).forEach(function(k){if(PROP[k].parent)PROP[k].parent.remove(PROP[k]);});
        ren=r;skyDome();ground();buildPark(q[0]);buildFans(q[3],q[4]);build();dress();stand0();setSky(skyK);board(null);
        cv.addEventListener("pointerdown",ptr);cv.addEventListener("pointermove",ptr);cv.addEventListener("pointerup",ptr);cv.addEventListener("pointercancel",ptr);
        window.addEventListener("resize",layout);layout();prog();prog();requestAnimationFrame(frame);
      });
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b){pad.top=t;pad.bot=b;},
  mode:function(m){if(m===mode)return;mode=m;if(!ren)return;if(m==="look"){fl.forEach(function(p){p.o.visible=false;});run.forEach(function(p){p.o.visible=false;});}else{fl.forEach(function(p){p.o.visible=true;});if(!live)stand0();}snap=true;},
  /* 공격·수비 팀, 주자, 타순 */
  scene:function(d,o,on,x,key){if(key===info.key)return;info={def:d,off:o,on:on.slice(),lead:x.lead,df:x.df||0,p:x.p,pl:x.pl,b:x.b,bl:x.bl,key:key};if(ren){dress();stand0();}},
  leads:function(a,d){info.lead=a;info.df=d||0;},free:free,pick:pick,update:update,bunt:buntPose,sim:function(){return live&&live.S;},balls:function(){return ballM.position;},
  setTeams:function(a){var k=JSON.stringify(a);if(k===JSON.stringify(teams))return;teams=a;if(ren)dress();},
  setSky:function(k){skyK=SKY[k]?k:"day";if(ren)setSky(skyK);},sky:function(){return skyK;},
  pitch:startPitch,swing:function(at){swingAnim(at);},result:result,live:function(){return live;},now:now,board:board,draw:draw,
  step_:function(d){if(mode==="look")lookStep(d);else step(d);camera(d);},
  wear:function(u,b){if(!ren)return;bat.team(u,"LOUNGE",7,1);bat.play("bidle");bat.wear({cap:1});setBat(b);},
  redress:function(){if(ren)dress();},
  /* 화면 점 → 홈플레이트 면(z=0) 자리 */
  onPtr:null,
  toPlate:function(px,py){if(!ren)return null;var r=cv.getBoundingClientRect(),v=tmp.set((px-r.left)/r.width*2-1,1-(py-r.top)/r.height*2,.5).unproject(cam).sub(cam.position),k=-cam.position.z/v.z;return {x:cam.position.x+v.x*k,y:cam.position.y+v.y*k};},
  screen:function(x,y,z){if(!ren)return null;var v=new T.Vector3(x,y,z||0).project(cam),r=cv.getBoundingClientRect();return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};},
  _:function(){return {scene:scene,cam:cam,ren:ren,fl:fl,bat:bat,run:run,T:T,ball:ballM};}
};
function ptr(e){if(BV.onPtr)BV.onPtr(e);}
})();
