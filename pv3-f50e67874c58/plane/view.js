/* 집 안 비행기 3D 화면. 맵(map.js)의 가구 모양을 방·모양별 InstancedMesh 로 묶어 그려 그리기 횟수가 적습니다.
   assets/plane 의 모델·그림은 list.js(PLAST) 목록에 이름이 있는 것만 받아 바꿔 끼웁니다(없거나 못 받으면 기본 도형).
   밀리고 넘어지는 물건은 묶음 안의 자기 칸(slots) 행렬만 바꿔 그림.
   화면 좌표: x 오른쪽, y 위, 앞으로 가는 방향은 -z(엔진 z 의 반대). 번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;},soft:false};
var M=window.PLMAP,PL=window.PL,LK=window.PLLOOK,RM=false;try{RM=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
var PAINT={classic:["빨강 비행기","#e0604c","#f8efdc","#4f9d96"],sky:["하늘 비행기","#5f9bd0","#ffffff","#f0b84e"],mint:["박하 비행기","#5fb79a","#fbf6e6","#e58a7c"],plum:["자두 비행기","#8a6bb0","#f4ecf8","#f0c25a"],wood:["나무 비행기","#c08a52","#f1dcb8","#6d8f5c"],
  lemon:["레몬 비행기","#ecc552","#fffaf0","#5f8fb0"],peach:["복숭아 비행기","#f0a088","#fff3ea","#8fb996"],forest:["숲빛 비행기","#47765a","#f0e8cf","#d08a4a"],night:["밤하늘 비행기","#3b4a7c","#dfe5f5","#e8c870"],cloud:["구름 비행기","#e9edf2","#ffffff","#8fb4d6"],gold:["황동 비행기","#c79a45","#f6ead0","#7a4a3a"]};
/* 날개 끝 바람 줄기 색(완성 비행기가 돌거나 가속할 때) */
var TRAIL={classic:["흰 바람","#ffffff"],sky:["하늘색 바람","#9fd2ff"],mint:["박하 바람","#a6efcf"],pink:["벚꽃 바람","#ffb8cf"],sunset:["노을 바람","#ffb074"],violet:["보랏빛 바람","#c9b0ff"],gold:["금빛 바람","#ffdc86"]};
var paintK="classic",G={},MT={},TX={},stage=null,root=null,rooms=[],dyn=[],plane=null,sun,hemi,blob,smoke=[],bits=[],wind=[],cb=null,mode="demo",last=0,tm=0,cp={x:0,y:0,z:0,ok:0},prK=1,fpsN=0,fpsT=0,shake=0,reveal=null;

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c,rep){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());}return t;}
function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
/* 바닥·벽 그림: 코드로 그림(이어 붙음) */
var DRAW={
  wood:function(x,r){x.fillStyle="#c89a68";x.fillRect(0,0,256,256);for(var i=0;i<8;i++){x.fillStyle=["#cda06e","#c39362","#d2a878","#bd8d5c"][i%4];x.fillRect(i*32,0,31,256);x.fillStyle="rgba(90,55,25,.25)";x.fillRect(i*32+31,0,1,256);x.fillRect(i*32,(i*97)%256,31,1.5);x.strokeStyle="rgba(110,70,35,.13)";for(var k=0;k<4;k++){x.beginPath();var a=i*32+5+r()*22;x.moveTo(a,0);x.bezierCurveTo(a+4,80,a-4,170,a,256);x.stroke();}}},
  tile:function(x){for(var i=0;i<4;i++)for(var j=0;j<4;j++){x.fillStyle=(i+j)%2?"#e9e4d8":"#b9d2cc";x.fillRect(i*64,j*64,64,64);x.strokeStyle="rgba(120,130,125,.35)";x.strokeRect(i*64+.5,j*64+.5,63,63);}},
  grass:function(x,r){x.fillStyle="#8fbf6c";x.fillRect(0,0,256,256);for(var i=0;i<900;i++){x.fillStyle=["#83b460","#9bca78","#a6d284","#7aa958"][i%4];x.fillRect(r()*256,r()*256,2,5);}},
  road:function(x,r){x.fillStyle="#b9b4aa";x.fillRect(0,0,256,256);for(var i=0;i<700;i++){x.fillStyle=i%2?"rgba(255,255,255,.12)":"rgba(80,75,70,.1)";x.fillRect(r()*256,r()*256,2,2);}x.fillStyle="rgba(90,85,80,.25)";x.fillRect(0,0,256,2);x.fillRect(0,128,256,2);x.fillRect(0,0,2,256);x.fillRect(128,0,2,256);},
  sand:function(x,r){x.fillStyle="#ecd6a4";x.fillRect(0,0,256,256);for(var i=0;i<700;i++){x.fillStyle=i%2?"rgba(255,250,225,.35)":"rgba(170,130,70,.16)";x.fillRect(r()*256,r()*256,2,2);}},
  attic:function(x){for(var i=0;i<8;i++){x.fillStyle=["#b98e63","#b08559","#c0966b","#aa7f54"][i%4];x.fillRect(0,i*32,256,31);x.fillStyle="rgba(70,42,20,.35)";x.fillRect(0,i*32+31,256,1);x.fillRect((i*83)%256,i*32,1.5,31);}},
  living:function(x){x.fillStyle="#f3e2c4";x.fillRect(0,0,256,256);x.fillStyle="#ecd5b0";for(var i=0;i<4;i++)x.fillRect(i*64,0,32,256);x.fillStyle="#dcae86";for(i=0;i<4;i++)for(var j=0;j<4;j++){x.beginPath();x.arc(i*64+48,j*64+(i%2?32:0)+16,4,0,7);x.fill();}},
  dining:function(x){x.fillStyle="#cfe0d2";x.fillRect(0,0,256,256);x.strokeStyle="#bcd2c0";x.lineWidth=5;for(var i=-4;i<8;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64+128,128);x.lineTo(i*64,256);x.stroke();}},
  kitchen:function(x){x.fillStyle="#fbf3e4";x.fillRect(0,0,256,256);x.strokeStyle="#e4d6bd";x.lineWidth=2;for(var j=0;j<8;j++)for(var i=0;i<5;i++)x.strokeRect(i*64-(j%2)*32,j*32,64,32);},
  laundry:function(x){x.fillStyle="#d5e4ee";x.fillRect(0,0,256,256);x.fillStyle="#c5d8e6";for(var i=0;i<8;i++)x.fillRect(i*32,0,3,256);},
  brick:function(x){x.fillStyle="#e8d9c8";x.fillRect(0,0,256,256);for(var j=0;j<8;j++)for(var i=0;i<5;i++){x.fillStyle=["#cf8468","#c67a5e","#d89074"][(i+j*2)%3];x.fillRect(i*64-(j%2)*32+2,j*32+2,60,28);}},
  fence:function(x){x.fillStyle="#a9d4ee";x.fillRect(0,0,256,256);},
  ceil:function(x){x.fillStyle="#f7efe0";x.fillRect(0,0,256,256);}
};
function T_(k){if(TX[k])return TX[k];var c=canvas(256,256);DRAW[k](c.getContext("2d"),rnd(77));return TX[k]=tex(c,1);}
function plate(w,h,k,s){   /* 이어 붙는 그림 판. s = 그림 한 장이 덮는 길이 */
  var g=new T.PlaneGeometry(w,h),u=g.attributes.uv,i;for(i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w/s,u.getY(i)*h/s);
  var m=MT["p"+k]||(MT["p"+k]=new T.MeshStandardMaterial({map:T_(k),roughness:.92}));if(k==="ceil"&&!m.emissiveMap){m.emissiveMap=m.map;m.emissive.set("#fff");m.emissiveIntensity=LK.q()?.36:.42;m.needsUpdate=true;}if(!m.userData.s){m.userData.s=1;if(FT[k])LK.fit(k,m.map,m);LK.surface(k,m);}var o=new T.Mesh(g,m);o.receiveShadow=true;return o;
}
function roundBox(){   /* 모서리가 둥근 1×1×1 상자 */
  var g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal,r=.055,v=new T.Vector3(),q=new T.Vector3(),f=function(a){return Math.abs(a)>.4?Math.sign(a)*.5:Math.sign(a)*(.5-r);};
  for(var i=0;i<p.count;i++){v.set(f(p.getX(i)),f(p.getY(i)),f(p.getZ(i)));q.set(Math.max(-.5+r,Math.min(.5-r,v.x)),Math.max(-.5+r,Math.min(.5-r,v.y)),Math.max(-.5+r,Math.min(.5-r,v.z)));v.sub(q);
    if(v.lengthSq()>1e-9){v.normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,r);}p.setXYZ(i,q.x,q.y,q.z);}
  return g;
}
function mat(c,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:.7},o||{}));}

/* ── 비행기: 기수 -z. 부품마다 묶음 하나(붙었을 때만 보임) ── */
function makePlane(){
  var g=new T.Group(),b=new T.Group();g.add(b);
  var A=mat("#e0604c",{roughness:.45}),B=mat("#f8efdc",{roughness:.5}),C=mat("#4f9d96",{roughness:.5}),D=mat("#46505c",{roughness:.4}),GL=mat("#9fd0e4",{roughness:.15});
  function add(p,ge,m,x,y,z,sx,sy,sz,rx,ry,rz){var o=new T.Mesh(ge,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;p.add(o);return o;}
  var body=new T.Group(),tail=new T.Group(),prop=new T.Group(),wing=new T.Group(),S=new T.SphereGeometry(.5,24,16),Cy=new T.CylinderGeometry(.5,.5,1,20),Bx=G.b;
  add(body,S,A,0,0,0,.92,.9,2.5);add(body,S,B,0,-.13,-.05,.84,.72,2.3);add(body,S,GL,0,.36,-.18,.5,.5,.8);
  add(body,Cy,B,0,0,.62,.62,.1,.62,Math.PI/2);add(body,S,D,.2,.03,-1.07,.09,.12,.09);add(body,S,D,-.2,.03,-1.07,.09,.12,.09);
  add(tail,Bx,C,0,.12,1.02,1.25,.07,.42);add(tail,Bx,C,0,.45,1.06,.08,.62,.42,-.25);add(tail,S,B,0,.72,1.12,.12,.16,.3);
  var hub=add(prop,S,B,0,0,0,.24,.24,.3);prop.position.set(0,0,-1.27);var bl=new T.Group();prop.add(bl);add(bl,Bx,D,0,.36,0,.13,.62,.05,0,.35);add(bl,Bx,D,0,-.36,0,.13,.62,.05,0,-.35);
  var disc=new T.Mesh(new T.CircleGeometry(.7,28),new T.MeshBasicMaterial({color:"#dfe6ea",transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));prop.add(disc);
  add(wing,Bx,A,0,.16,-.18,2.9,.1,.68);add(wing,Bx,B,1.2,.17,-.18,.34,.105,.69);add(wing,Bx,B,-1.2,.17,-.18,.34,.105,.69);add(wing,Cy,D,.55,-.42,-.3,.2,.1,.2,0,0,Math.PI/2);add(wing,Cy,D,-.55,-.42,-.3,.2,.1,.2,0,0,Math.PI/2);
  [body,tail,prop,wing].forEach(function(x){b.add(x);x.userData.p=x.position.clone();});
  g.userData={b:b,parts:[body,tail,prop,wing],bl:bl,disc:disc,A:A,B:B,C:C,GL:GL,xt:[]};
  return g;
}
function paintPlane(k){if(!PAINT[k])k="classic";paintK=k;if(!plane)return;var u=plane.userData,p=PAINT[k];u.base=[new T.Color(p[1]),new T.Color(p[2]),new T.Color(p[3])];repaint(k);tint(0);}
var DARK;function tint(d){var u=plane.userData;DARK=DARK||new T.Color("#4b4038");[u.A,u.B,u.C].forEach(function(m,i){m.color.copy(u.base[i]).lerp(DARK,d*.5);});u.xt.forEach(function(m){m.color.copy(m.userData.c0||(m.userData.c0=m.color.clone())).lerp(DARK,d*.4);});}
function setParts(n){plane.userData.parts.forEach(function(p,i){p.visible=i<=n;p.position.copy(p.userData.p);});}

/* ── 스테이지 짓기 ── */
var kill=[];
function clear(){dyn.forEach(function(d){if(d.rig)d.g.traverse(function(o){if(o.isSkinnedMesh)o.skeleton.dispose();});});if(root){scene.remove(root);kill.forEach(function(x){x.dispose();});}kill=[];rooms=[];dyn=[];root=new T.Group();scene.add(root);}
/* 집 안에서 집 밖으로: 카메라 자리(z)에 따라 안개, 하늘, 햇빛이 이어서 바뀜 */
var MO=null;
function mood(z){
  var q=LK.q(),e=function(a,b){var k=Math.min(1,Math.max(0,(z-a)/(b-a)));return k*k*(3-2*k);},f=e(770,890),k=e(872,925),L=function(a,b,k){return a+(b-a)*k;};
  if(!MO){var C=function(a){return a.map(function(c){return new T.Color(c);});};MO={bg:C(["#f0dfc2","#cfe8f4"]),fg:C(["#f3dfbd","#bfe2f7"]),hs:C(["#fff0da","#dff1ff"]),hg:C(["#b98f68","#a8c48a"]),su:C(["#ffe6bd","#fff0d0"])};scene.background=new T.Color();scene.fog=new T.Fog("#fff",120,310);}
  scene.background.lerpColors(MO.bg[0],MO.bg[1],f);scene.fog.color.lerpColors(MO.fg[0],MO.fg[1],f);scene.fog.near=L(120,170,f);scene.fog.far=L(310,420,f);
  hemi.color.lerpColors(MO.hs[0],MO.hs[1],k);hemi.groundColor.lerpColors(MO.hg[0],MO.hg[1],k);sun.color.lerpColors(MO.su[0],MO.su[1],k);
  hemi.intensity=q?L(.55,.8,k):1.55;sun.intensity=q?L(2.05,3,k):L(1.9,2.3,k);LK.mood(z,k);
}
function build(S){
  if(stage===S)return;stage=S;clear();
  S.rooms.forEach(function(r){r.g=new T.Group();root.add(r.g);rooms.push(r);buildRoom(S,r);LK.room(S,r,r.g,kill,box,AS);LK.items(S,r,r.g,kill);});
  buildDoors(S);
  /* 가구: 방·모양(또는 모델)별로 한 묶음. slots[물건 번호] = 그 물건의 조각들이 들어 있는 칸 */
  slots={};moved={};
  S.rooms.forEach(function(r){
    var L={};
    S.it.forEach(function(it){if(it.m||it.h||M.roomAt(S,it.z)!==r)return;parts(it).forEach(function(p){var k=p.ge.uuid+p.mt.uuid;(L[k]||(L[k]={ge:p.ge,mt:p.mt,a:[]})).a.push({it:it,l:p.l,c:p.c});});});
    Object.keys(L).forEach(function(k){var g=L[k],im=new T.InstancedMesh(g.ge,g.mt,g.a.length);im.castShadow=im.receiveShadow=true;
      g.a.forEach(function(a,i){im.setMatrixAt(i,mA.multiplyMatrices(home0(a.it,mB),a.l));if(a.c)im.setColorAt(i,cT.set(a.c));(slots[a.it.id]||(slots[a.it.id]=[])).push({im:im,i:i,l:a.l});});
      im.computeBoundingSphere();im.boundingSphere.radius+=30;r.g.add(im);kill.push(im);});
  });
  S.dyn.forEach(function(it){var g=new T.Group();if(it.h&&RIG[it.k]&&SKC){root.add(g);dyn.push({it:it,g:g,rig:rigOf(it.k,g),fm:fadeOf(g)});return;}parts(it).forEach(function(p){var o=new T.Mesh(p.ge,p.c?colMat(p.c):p.mt);o.matrixAutoUpdate=false;o.matrix.copy(p.l);o.castShadow=o.receiveShadow=true;g.add(o);});root.add(g);dyn.push({it:it,g:g,fm:it.h?fadeOf(g):null});});
  windSet(S);
}
/* 방해꾼은 카메라 앞을 가릴 때 줄어들지 않고 비쳐 보임. 재질을 따로 두고, 도중에 바꾸면 멈칫하므로 처음부터 비칠 수 있게 만듦 */
function fadeOf(g){var a=[];g.traverse(function(o){if(!o.isMesh)return;var m=o.material.clone();m.transparent=true;o.material=m;a.push(m);kill.push(m);});return a;}
var slots={},moved={},mA,mB,mC,cT,qT,eT,vT,v1,AS={},FL,DEEP=["chandelier","pendant"];
/* 물건 하나의 조각: 모델이 있으면 모델, 없으면 기본 도형. l 은 물건 원점 기준 행렬(90도 돌림 포함) */
function parts(it){
  var o=[],m=AS[it.k];
  if(m){var k=it.s||1,b=new T.Matrix4().makeRotationY((it.r||0)*Math.PI/2).scale(new T.Vector3(k,k,k));m.forEach(function(p){o.push({ge:p.ge,mt:p.mt,l:new T.Matrix4().multiplyMatrices(b,p.l)});});}
  else each(it,function(p,x,y,z,w,h,d,ry){o.push({ge:G[p[0]],mt:MT.inst,c:p[1],l:new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)),new T.Vector3(w,h,d))});});
  if(DEEP.indexOf(it.k)>=0&&it.hy>0)o.push({ge:G.c,mt:MT.inst,c:"#4a4f5a",l:new T.Matrix4().compose(new T.Vector3(0,it.hy/2,0),new T.Quaternion(),new T.Vector3(.16,it.hy,.16))});
  return o;
}
function home0(it,m){return m.makeTranslation(it.x,it.by,-it.z);}
/* 밀리거나 흔들린 물건이 지금 있는 자리(엔진 좌표의 z 를 뒤집어 화면 좌표로) */
function nowM(it,ob,sw,m,ax,ay){
  if(ob){qT.set(-ob.q[0],-ob.q[1],ob.q[2],ob.q[3]);return m.compose(vT.set(ob.x,ob.y,-ob.z),qT,v1).multiply(mC.makeTranslation(-it.cx,-it.cy,it.cz));}
  var h=DEEP.indexOf(it.k)>=0?it.hy||0:0,a=sw?sw.a:0,b=sw?sw.b:0;if(ax&&h)a+=Math.asin(Math.max(-1,Math.min(1,ax/(h+3))));
  eT.set(b,0,a);qT.setFromEuler(eT);return m.compose(vT.set(it.x+(h?0:ax||0),it.by+h+(ay||0),-it.z),qT,v1).multiply(mC.makeTranslation(0,-h,0));
}
function setItem(it,m){(slots[it.id]||[]).forEach(function(s){s.im.setMatrixAt(s.i,mA.multiplyMatrices(m,s.l));s.im.instanceMatrix.needsUpdate=true;});}
/* 비행기와 카메라 사이로 들어와 앞을 가리는 물건은 잠깐 작아져 사라짐 */
var hid={};
function cover(R,id,x,y,z,r,dt){
  var a=(z-(-R.z+1.2))/Math.max(1,cp.z+1.5-(-R.z)),q=a>-.05&&z-r<cp.z+1&&Math.abs(x-(R.x+(cp.x-R.x)*a))<r+1.1&&Math.abs(y-(R.y+(cp.y-R.y)*a))<r+1.1&&R.mode!=="ready",h=hid[id]||0;
  h=q?Math.min(1,h+dt*7):Math.max(0,h-dt*4);hid[id]=h;return h;
}
var sS;function shrink(m,h){return h>.001?m.scale(sS.setScalar(Math.max(.001,1-h))):m;}
function moveItems(R,dt){
  var k,it;if(moved.R!==R)hid={};
  if(moved.R!==R){for(k in moved)if(k!=="R"){it=stage.it[k];setItem(it,home0(it,mB));LK.shade(it.id,1);}moved={R:R};}
  if(!R)return;
  for(k in R.ob){var o=R.ob[k],h0=hid[k]||0,h=cover(R,k,o.x,o.y,-o.z,o.r,dt);if(o.slp&&moved[k]===2&&h===h0)continue;it=stage.it[k];if(!it.m)setItem(it,shrink(nowM(it,o,null,mB),h));LK.shade(it.id,0);moved[k]=o.slp?2:1;}
  for(k in R.sw){var s=R.sw[k];if(s.slp&&moved[k]===2)continue;it=stage.it[k];if(!it.m)setItem(it,nowM(it,null,s,mB));moved[k]=s.slp?2:1;}
}
/* ── 모델 받기: 다 받으면 맵을 한 번 다시 지음 ── */
function loadAssets(){
  var A=window.PLAST;if(!A||/[?&]noassets/.test(location.search))return;
  var IL=new T.TextureLoader(),im=function(d,n,f){if((A[d]||[]).indexOf(n)>=0)IL.load(A.base+d+"/"+n+".webp?v="+A.v,function(t){t.colorSpace=T.SRGBColorSpace;f(t);},undefined,function(){});};
  im("tex","rug-motif",function(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;TX.rug=t;MT.rug=mat("#ffffff",{map:t});if(stage){var s=stage;stage=null;build(s);}});
  im("tex","roof",function(t){LK.roof(MT.roof=colMat("#c96a52"),t);});if(LK.q())im("tex","roof-n",function(t){LK.roof(MT.roof=colMat("#c96a52"),null,t);});
  im("fx","smoke1",function(t){FXT.smoke=t;});im("fx","dust",function(t){FXT.dust=t;});
  im("fx","scrap",function(t){scrap.forEach(function(o,i){var c=t.clone();c.repeat.set(.25,1);c.offset.set((i%4)*.25,0);c.needsUpdate=true;o.s.material.map=c;o.s.material.needsUpdate=true;o.ok=1;});});
  [["wood","floor-wood"],["tile","floor-tile"],["attic","wall-attic"],["living","wall-living"],["kitchen","wall-kitchen"],["grass","grass"],["brick","brick"],["dining","wall-dining"],["laundry","wall-laundry"],["road","road"],["sand","sand"]].forEach(function(p){
    if(LK.q())im("tex",p[1]+"-n",function(t){LK.relief(p[0],t,ren.capabilities.getMaxAnisotropy());if(MT["p"+p[0]])LK.surface(p[0],MT["p"+p[0]]);});
    im("tex",p[1],function(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());TX[p[0]]=t;FT[p[0]]=1;var m=MT["p"+p[0]];if(m){m.map=t;LK.fit(p[0],t,m);m.needsUpdate=true;LK.surface(p[0],m);}});});
  if(!(A.glb||[]).length)return;
  G3LOAD.wait(import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js").then(function(m){
    var L=new m.GLTFLoader();
    return Promise.all(A.glb.map(function(n){return new Promise(function(ok){L.load(A.base+"3d/"+n+".glb?v="+A.v,function(g){
      var a=[];g.scene.updateMatrixWorld(true);g.scene.traverse(function(o){if(!o.isMesh)return;var mt=o.material;LK.finish(n,mt);if(mt.map)mt.map.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());a.push({ge:o.geometry,mt:mt,l:o.matrixWorld.clone()});});
      if(a.length){AS[n]=a;if(g.animations.length){g.scene.traverse(function(o){if(o.isMesh){o.castShadow=o.receiveShadow=true;o.frustumCulled=false;}});RIG[n]={sc:g.scene,cl:g.animations};}}ok();},undefined,function(){ok();});});}));
  }).then(function(){return Object.keys(RIG).length?import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/utils/SkeletonUtils.js").then(function(m){SKC=m.clone;},function(){}):0;
  }).then(function(){usePlane();var s=stage;stage=null;if(s)build(s);},function(){}));
}
/* 비행기 부품 모델: 재질 이름 A/B/C(주색/보조색/포인트)면 칠을 바꿀 수 있음 */
function usePlane(){
  var u=plane.userData;["body","tail","prop","wing"].forEach(function(n,i){var m=AS[n];if(!m)return;var g=u.parts[i],tg=n==="prop"?u.bl:g,keep=n==="prop"?[u.bl,u.disc]:[];
    g.children.slice().forEach(function(c){if(keep.indexOf(c)<0)g.remove(c);});if(n==="prop")tg.children.slice().forEach(function(c){tg.remove(c);});
    m.forEach(function(p){var mt=p.mt;if(/^[ABC]$/.test(mt.name))mt=u[mt.name];else u.xt.push(mt);var o=new T.Mesh(p.ge,mt);o.matrixAutoUpdate=false;o.matrix.copy(p.l);o.castShadow=true;tg.add(o);});
    if(n==="prop"){g.userData.p.set(0,0,-1.12);g.position.copy(g.userData.p);u.disc.scale.setScalar(.68);u.disc.position.z=-.06;}});
  paintPlane(paintK);
}
/* 그림이 입혀진 비행기 칠하기: 그림 속 빨강·청록·크림색을 고른 칠의 세 색으로 바꿈(밝기와 무늬는 그대로) */
function repaint(k){
  var c=PAINT[k].slice(1).map(function(h){var v=parseInt(h.slice(1),16);return [v>>16,v>>8&255,v&255];}),ref=[118,120,238];
  plane.userData.xt.forEach(function(m){
    if(!m.map)return;var u=m.userData;if(!u.m0){u.m0=m.map;}if(k==="classic"){m.map=u.m0;m.needsUpdate=true;return;}
    u.pt=u.pt||{};if(!u.pt[k]){var im=u.m0.image,cv2=canvas(im.width,im.height),x=cv2.getContext("2d");x.drawImage(im,0,0);var d=x.getImageData(0,0,im.width,im.height),p=d.data;
      for(var i=0;i<p.length;i+=4){var a=p[i],b=p[i+1],e=p[i+2],mx=Math.max(a,b,e),mn=Math.min(a,b,e),sat=mx?(mx-mn)/mx:0,j=-1;
        if(a===mx&&sat>.42&&b-e<.45*(mx-mn))j=0;else if(a===mn&&sat>.3&&b>=e*.92&&b>60)j=2;else if(mx>150&&sat<.34&&a>=b&&b>=e)j=1;
        if(j<0)continue;var L=(.3*a+.59*b+.11*e)/ref[j];for(var q=0;q<3;q++)p[i+q]=Math.min(255,c[j][q]*L);}
      x.putImageData(d,0,0);var t=new T.CanvasTexture(cv2);t.colorSpace=T.SRGBColorSpace;t.flipY=u.m0.flipY;t.wrapS=u.m0.wrapS;t.wrapT=u.m0.wrapT;u.pt[k]=t;}
    m.map=u.pt[k];m.needsUpdate=true;});
}
function colMat(c){return MT["c"+c]||(MT["c"+c]=mat(c));}
/* 가구 하나의 조각들(돌린 뒤 자리). 모델 앞면 = 엔진 -z = 화면 +z */
function each(it,f){var lg=it.k==="beam"||it.k==="rope"?(it.sx||1):1,k=it.s||1;M.PR[it.k].forEach(function(p){var a=M.rot(it.r,p[2],p[4]);f(p,a[0]*k,p[3]*k,a[1]*k,p[5]*lg*k,p[6]*k,p[7]*k,(it.r||0)*Math.PI/2);});}
function box(g,c,x,y,z,w,h,d,cast){var o=new T.Mesh(G.b,typeof c==="string"?colMat(c):c);o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=true;o.castShadow=!!cast;g.add(o);return o;}
function plateAt(g,k,w,h,s,x,y,z,rx,ry){var o=plate(w,h,k,s);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,0);g.add(o);kill.push(o.geometry);return o;}
/* 점프대: map.js 의 곡선 그대로 윗판과 두께를 만듦 */
function ramp(g){
  var n=40,z0=-44,z1=M.LIP,o=plateAt(g,"wood",9,48,14,0,0,0,0,0),u=o.geometry,p,uv,sh=new T.Shape(),i,z;u.dispose();kill.pop();
  u=new T.PlaneGeometry(9,48,1,n);p=u.attributes.position;uv=u.attributes.uv;
  for(i=0;i<p.count;i++){z=z1-(z1-z0)*Math.floor(i/2)/n;p.setXYZ(i,i%2?4.5:-4.5,M.rampY(z),-z);uv.setXY(i,(i%2)*9/14,z/14);}
  u.computeVertexNormals();o.geometry=u;kill.push(u);
  sh.moveTo(-z0,M.rampY(z0)-.06);for(i=1;i<=n;i++){z=z0+(z1-z0)*i/n;sh.lineTo(-z,M.rampY(z)-.06);}for(i=n;i>=0;i--){z=z0+(z1-z0)*i/n;sh.lineTo(-z,M.rampY(z)-1.1);}
  var e=new T.ExtrudeGeometry(sh,{depth:9.6,bevelEnabled:false}),m=new T.Mesh(e,colMat("#8f6540"));m.rotation.y=-Math.PI/2;m.position.x=4.8;m.castShadow=m.receiveShadow=true;g.add(m);kill.push(e);
  [[-4,2.4],[4,2.4],[-4,-14],[4,-14]].forEach(function(a){var h=M.rampY(a[1])-1;box(g,"#7a5434",a[0],h-7,-a[1],.9,14,.9,1);});
}
function buildRoom(S,r){
  var g=r.g,L=r.z1-r.z0,zc=-(r.z0+r.z1)/2,i,z;
  if(r.z1<=92){
    if(r.z0<0){   /* 다락: 비탈 널빤지 */
      ramp(g);plateAt(g,"attic",30,40,16,0,46,44,0,0);
      [[-11],[10.8]].forEach(function(a){box(g,"#a9784a",a[0],44.2,20,9,1.4,48);});
      
    }else{for(i=0;i<M.STEPS;i++){var d=(92-4)/M.STEPS,y=M.ST_TOP*(1-i/M.STEPS);box(g,i%2?"#c89a68":"#bf8f5d",0,y/2,-(4+d*(i+.5)),30,y,d,1);box(g,"#d8604c",0,y+.04,-(4+d*(i+.5)),12,.12,d);}}
  }else plateAt(g,r.f,r.hw*2+(r.o?160:2),L,r.o?22:26,0,0,zc,-Math.PI/2,0);
  if(r.o&&r.w==="fence"&&AS.fence){
    AS.fence.forEach(function(p){var n2=Math.floor(L/12),im=new T.InstancedMesh(p.ge,p.mt,n2*2),n=0,m=new T.Matrix4();[-1,1].forEach(function(s){for(var i=0;i<n2;i++){m.makeRotationY(-s*Math.PI/2).setPosition(s*(r.hw+.6),0,-(r.z0+12*(i+.5)));im.setMatrixAt(n++,m.multiply(p.l));}});im.computeBoundingSphere();im.castShadow=true;g.add(im);kill.push(im);});
  }
  if(r.o&&r.w==="fence"){
    var FL=AS.fence?0:Math.max(1,Math.floor(L/12));var im=new T.InstancedMesh(G.b,colMat("#fbfaf5"),FL*2*3),m=new T.Matrix4(),n=0;
    [-1,1].forEach(function(s){for(i=0;i<FL;i++){z=-(r.z0+12*(i+.5));m.makeScale(.6,8,10.6).setPosition(s*(r.hw+.6),4,z);im.setMatrixAt(n++,m);m.makeScale(.8,1,12).setPosition(s*(r.hw+.6),2.4,z);im.setMatrixAt(n++,m);m.makeScale(.8,1,12).setPosition(s*(r.hw+.6),6,z);im.setMatrixAt(n++,m);}});im.computeBoundingSphere();im.castShadow=true;g.add(im);kill.push(im);
    for(i=0;i<L/38;i++){[-1,1].forEach(function(s){var x=s*(r.hw+26+(i*37%17)),h=20+(i*53%16);box(g,LK.houseMat((i+(s>0?2:0))%4),x,h/2,-(r.z0+20+i*38),26,h,26);var rf=new T.Mesh(G.k,colMat("#c96a52"));rf.position.set(x,h+5,-(r.z0+20+i*38));rf.scale.set(40,10,40);rf.rotation.y=Math.PI/4;g.add(rf);});}
    return;
  }
  var wh=r.o?26:r.c+2,wy=wh/2;
  plateAt(g,r.w,L,wh,r.o?18:26,-r.hw,wy,zc,0,Math.PI/2);plateAt(g,r.w,L,wh,r.o?18:26,r.hw,wy,zc,0,-Math.PI/2);
  if(r.o){[-1,1].forEach(function(s){box(g,"#c96a52",s*(r.hw+4),wh+.8,zc,10,1.6,L);});}
  else{
    var c=plate(r.hw*2,L,"ceil",20);c.position.set(0,r.c+.4,zc);c.rotation.x=Math.PI/2;g.add(c);kill.push(c.geometry);
    var fy=r.z1<=92?0:0;[-1,1].forEach(function(s){if(r.z0>=92)box(g,"#fbf4e6",s*(r.hw-.2),1.1,zc,.6,2.2,L);box(g,"#fbf4e6",s*(r.hw-.25),r.c-.3,zc,.7,1.2,L);});
    /* 창문: 햇살 든 유리 + 창틀(양쪽 번갈아) */
    for(i=0,z=r.z0+22;z<r.z1-10;z+=38,i++){var s=i%2?1:-1,yb=r.z1<=92?44:r.c>40?26:r.c*.52,ww=13,hh=Math.min(14,r.c*.42),wx=s*(r.hw-.12);
      LK.win(g,kill,s,r.hw,yb,z,ww,hh,r.z1>92,AS,r.w==="living"||r.w==="dining");
      box(g,"#fffaf0",wx,yb,-z,.7,.6,ww);box(g,"#fffaf0",wx,yb,-z,.7,hh,.6);box(g,"#fffaf0",wx,yb+hh/2,-z,.9,.9,ww+1.4);box(g,"#fffaf0",wx,yb-hh/2,-z,1.3,.9,ww+2);box(g,"#fffaf0",wx,yb,-z-ww/2,.9,hh,.9);box(g,"#fffaf0",wx,yb,-z+ww/2,.9,hh,.9);}
    /* 벽 액자 */
    for(i=0,z=r.z0+40;z<r.z1-8;z+=38,i++){var s2=i%2?1:-1,yp=r.z1<=92?46:Math.min(20,r.c*.55);box(g,"#b98a5a",s2*(r.hw-.2),yp,-z,.6,7,9);box(g,["#8fb8a8","#e6a88c","#8fa9cc","#ecc976"][i%4],s2*(r.hw-.35),yp,-z,.6,5.6,7.6);}
    if(r.f==="wood"&&r.z0>=92){var rg=plate(r.hw*.9,L*.5,"ceil",20);rg.material=MT.rug||colMat(r.hw>20?"#d98a78":"#8fb5a5");if(MT.rug){var ru=rg.geometry.attributes.uv,rw=r.hw*.9,rl=L*.5;for(i=0;i<ru.count;i++)ru.setXY(i,ru.getX(i)*20/rw,ru.getY(i)*20/rl*Math.max(1,Math.round(rl/rw/1.4)));}rg.position.set(0,.06,zc);rg.rotation.x=-Math.PI/2;g.add(rg);kill.push(rg.geometry);}
  }
}
function buildDoors(S){
  S.doors.forEach(function(d){
    if(d.gate)  {var gg=M.roomAt(S,d.z-1).g;S.bx.forEach(function(b){if(b.k==="wall"&&Math.abs(b.z-d.z)<.01&&b.w>.1){var o=plate(b.w*2,26,"brick",18);o.position.set(b.x,13,-(d.z-.8));gg.add(o);kill.push(o.geometry);}});return;}
    var g=M.roomAt(S,d.z-1).g,w=M.roomAt(S,d.z-1).w,H=M.roomAt(S,d.z-1).c+1,hw=M.roomAt(S,d.z-1).hw,l=d.x-d.w/2,r=d.x+d.w/2;
    if(l>-hw)plateAt(g,w,l+hw,H,26,(l-hw)/2,H/2,-(d.z-.8));if(r<hw)plateAt(g,w,hw-r,H,26,(r+hw)/2,H/2,-(d.z-.8));if(d.h<H)plateAt(g,w,d.w,H-d.h,26,d.x,(H+d.h)/2,-(d.z-.8));
    var c=d.end?"#4f9d96":"#fffaf0";box(g,c,l-.4,d.h/2,-d.z,1.4,d.h,2.6,1);box(g,c,r+.4,d.h/2,-d.z,1.4,d.h,2.6,1);box(g,c,d.x,d.h+.5,-d.z,d.w+2.4,1.5,2.6,1);
    if(d.end){box(g,"#4f9d96",l-5.5,d.h/2,-(d.z-1.6),d.w*.9,d.h-.4,.6,1);box(g,"#f0bf58",l-1.6,d.h*.48,-(d.z-2.2),.7,.7,.6);}
  });
}
/* ── 효과: 연기·조각·바람 줄기(모두 천천히 옅어짐) ── */
function softTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.55,"rgba(255,255,255,.5)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
var softT;function initFx(){
  var t=softT=softTex();for(var i=0;i<(GP.soft?18:36);i++){var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);smoke.push({s:s,l:0});}
  for(i=0;i<22;i++){var m=new T.Mesh(i%3?G.b:G.c,mat("#ffffff"));m.visible=false;m.castShadow=true;scene.add(m);bits.push({m:m,l:0,v:[0,0,0],r:[0,0,0]});}
  for(i=0;i<16;i++){var w=new T.Mesh(G.b,new T.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:0,depthWrite:false}));w.visible=false;scene.add(w);wind.push({m:w,z:null,p:i/16});}
  for(i=0;i<8;i++){var sp=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));sp.visible=false;scene.add(sp);scrap.push({s:sp,l:0,v:[0,0,0]});}
  blob=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:"#3a2c20",transparent:true,opacity:.35,depthWrite:false}));blob.rotation.x=-Math.PI/2;blob.renderOrder=1;scene.add(blob);warnInit();
}
var smI=0,FXT={},scrap=[];
function puff(x,y,z,c,sz,life,vy,sp,k){var o=smoke[smI++%smoke.length],mp=FXT[k||"smoke"]||softT;if(o.s.material.map!==mp)o.s.material.map=mp;o.s.material.rotation=mp===softT||k==="dust"?0:Math.random()*6;o.s.visible=true;o.s.position.set(x,y,z);o.s.material.color.set(c);o.l=o.L=life;o.z=sz;o.v=[(Math.random()-.5)*(sp||1),vy||1,(Math.random()-.5)*(sp||1)];}
var pcs=[];
function showPieces(R){
  if(!R.pc){if(pcs.length){pcs.forEach(function(g){scene.remove(g);});pcs=[];}return;}
  if(!pcs.length)R.pc.forEach(function(o,i){var s=plane.userData.parts[i],g=new T.Group(),c=s.clone(true);c.visible=true;c.position.set(0,0,i===1?-1.04:0);if(i===1)c.position.y=-.3;if(i===3)c.position.y=-.1;g.add(c);scene.add(g);pcs.push(g);});
  R.pc.forEach(function(o,i){var g=pcs[i];g.position.set(o.x,o.y,-o.z);g.quaternion.set(-o.q[0],-o.q[1],o.q[2],o.q[3]);});
}
function boom(R){
  var x=R.x,y=R.y,z=-R.z,p=PAINT[paintK],i;plane.visible=false;blob.visible=false;
  for(i=0;i<(GP.soft?9:18);i++){puff(x+(Math.random()-.5)*2,y+(Math.random()-.5)*1.5,z+(Math.random()-.5)*2,["#e9d8bd","#cbbba6","#a89a8a","#f0b98c"][i%4],2.6+Math.random()*2.6,1.5+Math.random()*.9,1.6+Math.random()*2,5);}
  scrap.forEach(function(o,k){if(!o.ok)return;var a=k*2.4;o.l=2.4+k*.12;o.s.visible=true;o.s.position.set(x,y,z);o.s.scale.setScalar(.8+k%3*.25);o.v=[Math.cos(a)*(4+k)+R.vx*.2,6+k%4*1.7,Math.sin(a)*(4+k)-R.vz*.2];});
  bits.forEach(function(b,k){if(k>13)return;b.m.visible=true;b.m.position.set(x,y,z);b.m.material.color.set([p[1],p[2],p[3],"#46505c"][k%4]);var s=.2+Math.random()*.5;b.m.scale.set(s*1.5,s*.35,s);b.l=2.6;var a=Math.random()*7,q=4+Math.random()*8;b.v=[Math.cos(a)*q+R.vx*.2,4+Math.random()*9,Math.sin(a)*q-R.vz*.25];b.r=[Math.random()*8-4,Math.random()*8-4,Math.random()*8-4];});
}
var chI=0;function hitFx(R,big){for(var i=0;i<(big?5:2);i++)puff(R.x+(Math.random()-.5),R.y-.4,-R.z,"#efe3cf",.9+Math.random()*(big?1:.4),.7,1,3,"dust");if(big>8){var pt=PAINT[paintK];for(i=0;i<3;i++){var b=bits[chI++%bits.length];b.m.visible=true;b.m.position.set(R.x,R.y,-R.z);b.m.material.color.set(pt[1+i%3]);b.m.scale.set(.3,.08,.2);b.l=2;b.v=[R.vx*.5+(i-1)*4,3+i*1.5,-R.vz*.5];b.r=[5,3,-4];}}if(big&&!RM)shake=Math.min(.45,big*.02);}
function clearFx(){pcs.forEach(function(g){scene.remove(g);});pcs=[];smoke.forEach(function(o){o.l=0;o.s.visible=false;});bits.forEach(function(b){b.l=0;b.m.visible=false;});scrap.forEach(function(o){o.l=0;o.s.visible=false;});}
var zoneL=[];function windSet(S){zoneL=S.zones;}
function fxStep(dt){
  smoke.forEach(function(o){if(o.l<=0)return;o.l-=dt;if(o.l<=0){o.s.visible=false;return;}var k=1-o.l/o.L;o.s.position.x+=o.v[0]*dt;o.s.position.y+=o.v[1]*dt;o.s.position.z+=o.v[2]*dt;var s=o.z*(.6+k*1.1);o.s.scale.set(s,s,1);o.s.material.opacity=Math.min(1,k*6)*(1-k)*.8;});
  bits.forEach(function(b){if(b.l<=0)return;b.l-=dt;if(b.l<=0){b.m.visible=false;return;}b.v[1]-=16*dt;var p=b.m.position;p.x+=b.v[0]*dt;p.y+=b.v[1]*dt;p.z+=b.v[2]*dt;var f=stage?stage.floor(-p.z):0;if(p.y<f+.1){p.y=f+.1;b.v[1]=Math.abs(b.v[1])*.35;b.v[0]*=.7;b.v[2]*=.7;}b.m.rotation.x+=b.r[0]*dt;b.m.rotation.y+=b.r[1]*dt;});
  scrap.forEach(function(o,i){if(o.l<=0)return;o.l-=dt;if(o.l<=0){o.s.visible=false;return;}var p=o.s.position,f=stage?stage.floor(-p.z)+.3:0;o.v[1]-=(o.v[1]<0?6:13)*dt;if(o.v[1]<-3.5)o.v[1]=-3.5;p.x+=o.v[0]*dt;p.y+=o.v[1]*dt;p.z+=o.v[2]*dt;o.v[0]*=1-1.2*dt;o.v[2]*=1-1.2*dt;if(p.y<f){p.y=f;o.v=[0,0,0];}else o.s.material.rotation+=(i%2?3:-3)*dt;o.s.material.opacity=Math.min(1,o.l*1.6);});
  var pz=cp.z,z=null;zoneL.forEach(function(q){if(-pz>q.z0-90&&-pz<q.z1+6&&!z)z=q;});
  wind.forEach(function(w,i){if(!z){w.m.visible=false;return;}w.m.visible=true;w.p+=dt*.55;if(w.p>1)w.p-=1;var h=(i*.618)%1,h2=(i*.383)%1,xs=z.x1-z.x0,zs=z.z1-z.z0,y1=z.y1||15,p=w.p;
    if(z.fy){w.m.position.set(z.x0+xs*h,9+(y1-9)*p,-(z.z0+zs*h2));w.m.scale.set(.35,2.4,.35);}
    else if(z.fx){w.m.position.set(z.fx>0?z.x0+xs*p:z.x1-xs*p,2+y1*h,-(z.z0+zs*h2));w.m.scale.set(4.5,.09,.09);}
    else{w.m.position.set(z.x0+xs*h,3+y1*h2*.8,-(z.z0+zs*p*1.6));w.m.scale.set(.09,.09,4.5);}
    w.m.material.opacity=Math.sin(p*Math.PI)*.42;});
}
/* 비행기 아래 그림자 동그라미: 바로 아래 가구 윗면이나 바닥에 */
function under(R){var y=stage.floor(R.z),L=stage.grid[Math.floor(R.z/10)]||[];for(var i=0;i<L.length;i++){var b=stage.bx[L[i]];if(Math.abs(b.x-R.x)<b.w&&Math.abs(b.z-R.z)<b.d&&b.y+b.h<R.y+.2&&b.y+b.h>y)y=b.y+b.h;}return y;}

/* ── 매 장 ── */
var lastSm=0;
function draw(now){
  requestAnimationFrame(draw);if(document.hidden||!GP.go(now))return;
  var dt=Math.min(.1,(now-last)/1000||.016);last=now;tm+=dt;
  if(!GP.soft&&mode==="play"&&tm>5){fpsN++;fpsT+=dt;if(fpsT>2){if(fpsN/fpsT<42&&!LK.slower()&&prK>.6){prK=Math.max(.6,prK*.85);size();}fpsN=0;fpsT=0;}}
  var st=cb&&mode==="play"?cb(dt):null,R=st&&st.R;
  if(!R){demo(dt);}else{
    if(stage!==R.S)build(R.S);
    var u=plane.userData;
    if(!st.boom){plane.visible=true;blob.visible=R.mode==="fly";plane.position.set(R.x,R.y,-R.z);plane.rotation.order="YXZ";plane.rotation.set(R.pitch,-R.yaw,R.roll);tint(1-R.hp/100);
      var w=(1-R.hp/100);u.b.scale.set(1,1,1);
      var by=under(R),h=R.y-by;blob.position.set(R.x,by+.08,-R.z);var bs=(R.n===3?1.25:.8)*(1+h*.02);blob.scale.set(bs,bs,1);blob.material.opacity=Math.max(.1,.42-h*.012);
      if(R.hp<45&&R.mode==="fly"&&tm-lastSm>(R.hp<20?.09:.18)){lastSm=tm;puff(R.x,R.y+.4,-R.z+1,R.hp<20?"#8d8379":"#c3b9ad",.9+Math.random()*.6,1,1.3,.6);}
      if(R.suck>.12&&tm-lastSm>.09){lastSm=tm;puff(R.x+(Math.random()-.5)*3,R.y-.6,-R.z-1,"#dfe6ea",.6,.6,-9*R.suck-3,1,"dust");}
      if(R.scr&&tm-lastSm>.12){lastSm=tm;puff(R.x,R.y-.6,-R.z+.8,"#efe3cf",.7,.6,.8,1.5,"dust");}
      spin(dt,R.mode==="ready"?.12:R.bon?1.8:1);if(reveal)revealStep(dt);
    }
    showPieces(R);camera(R,st,dt);
    vis(R.z);
  }
  if(stage)moveItems(R,dt);mood(-cp.z);
  warnStep(R,dt);
  dyn.forEach(function(d){var it=d.it;if(it.h){hunter(d,R,dt);return;}var tt=R?R.f/60:tm,o=M.off(it,tt),ob=R&&R.ob[it.id],sw=R&&R.sw[it.id];nowM(it,ob,sw,mB,o[0],o[1]);mB.decompose(d.g.position,d.g.quaternion,d.g.scale);if(R)d.g.scale.setScalar(Math.max(.001,1-(ob?hid[it.id]||0:cover(R,it.id,it.x+o[0],it.by+o[1]+(DEEP.indexOf(it.k)>=0?-3:3),-it.z,3,dt))));
    if(it.m.wx&&!ob){d.g.rotation.set(0,o[2]>0?Math.PI/2:-Math.PI/2,Math.sin(tt*9)*.04);d.g.position.y+=Math.abs(Math.sin(tt*9))*.18;}else if(it.k==="ball"&&!ob)d.g.rotation.x=-tt*3;});
  fxStep(dt);
  sun.position.set(cp.tx+26,cp.ty+46,cp.tz+14);sun.target.position.set(cp.tx,cp.ty-4,cp.tz-24);
  LK.frame(R,plane,dt,tm,mode==="look");LK.render();
}
function spin(dt,k){var u=plane.userData,on=u.parts[2].visible;if(on){u.bl.rotation.z+=dt*(RM?6:26)*k;u.disc.material.opacity=k>.5?.22:0;}}
/* ── 비행기를 노리는 방해꾼(hunt.js): 자세, 느낌표, 노리는 자리 동그라미, 고무공 ── */
var wrn=[],shots=[];
function warnInit(){
  var c=canvas(64,64),x=c.getContext("2d");x.fillStyle="#fff6e2";x.strokeStyle="#d9603f";x.lineWidth=5;x.beginPath();x.arc(32,32,27,0,7);x.fill();x.stroke();x.fillStyle="#d9603f";x.beginPath();x.roundRect(27,14,10,23,5);x.fill();x.beginPath();x.arc(32,46,5.5,0,7);x.fill();
  var t=tex(c);for(var i=0;i<4;i++){var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,opacity:0})),r=new T.Mesh(new T.RingGeometry(1.5,1.95,36),new T.MeshBasicMaterial({color:"#e8743f",transparent:true,opacity:0,depthTest:false,depthWrite:false,side:T.DoubleSide}));s.visible=r.visible=false;s.renderOrder=r.renderOrder=5;scene.add(s);scene.add(r);wrn.push({s:s,r:r,a:0,q:0,id:-1});
    var b=new T.Mesh(G.s,colMat("#e0604a"));b.scale.setScalar(1.7);b.castShadow=true;b.visible=false;scene.add(b);shots.push(b);}
}
function warnStep(R,dt){
  if(!wrn.length)return;var n=0,m=0,L=R?R.h:[];
  L.forEach(function(h){if(h.b&&m<shots.length){var o=shots[m++];o.visible=true;o.position.set(h.b.x,h.b.y,-h.b.z);}
    var on=!R.dead&&(h.k==="vacuum"?h.s===1:h.s===1||h.s===2&&h.t<h.T||h.k==="cannon"&&h.b&&!h.b.d);if(!on||h.z-R.z>90||h.z<R.z-6||n>=wrn.length)return;
    var w=wrn[n++];if(w.id!==h.i){w.id=h.i;w.a=w.q=0;}
    var d=Math.max(1,h.z+cp.z),k=Math.min(3.4,1.5+d*.022),top={cat:9,vacuum:4.5,cannon:9,magpie:3.4}[h.k];
    w.a+=((h.s===1?1:0)-w.a)*Math.min(1,dt*7);w.s.visible=w.a>.02;w.s.material.opacity=w.a;w.s.position.set(h.x,h.y+top+k*.4,-h.z);w.s.scale.set(k,k,1);
    var g=h.k!=="vacuum";w.q+=((g?1:0)-w.q)*Math.min(1,dt*6);w.r.visible=g&&h.tz>R.z-1;w.r.material.opacity=w.q*(h.s===1?.5:.85);w.r.position.set(h.tx,h.ty,-h.tz);w.r.scale.setScalar(h.s===1?1.5-.5*Math.min(1,h.t/window.PLHUNT.AIM[h.k]):1);});
  for(;n<wrn.length;n++){wrn[n].id=-1;wrn[n].s.visible=wrn[n].r.visible=false;}for(;m<shots.length;m++)shots[m].visible=false;
}
/* ── 뼈대가 든 모델(고양이): 동작 이름 idle, walk, crouch, pounce, land. 상태에 맞춰 부드럽게 이어 틂 ── */
var RIG={},SKC=null,FT={};
function rigOf(k,g){
  var m=SKC(RIG[k].sc),mx=new T.AnimationMixer(m),a={};g.add(m);
  RIG[k].cl.forEach(function(c){var q=a[c.name.toLowerCase()]=mx.clipAction(c);if(/crouch|pounce|land/i.test(c.name)){q.setLoop(T.LoopOnce,1);q.clampWhenFinished=true;}});
  return {mx:mx,a:a,now:null};
}
function clip(r,n,fade,rate){
  var q=r.a[n]||r.a.idle||r.a.walk;if(!q)return;q.timeScale=rate==null?1:rate;
  if(r.now===q)return;q.reset();q.timeScale=rate==null?1:rate;q.setEffectiveWeight(1);q.play();if(r.now)r.now.crossFadeTo(q,fade,false);r.now=q;
}
/* 걷는 속도에 발이 맞게: 한 바퀴에 나아가는 거리(list.js stride)로 재생 속도를 정함. 거의 멈추면 서서 쉼 */
function catRig(r,it,h,tt,dt){
  var s=h?h.s:0,st=((window.PLAST||{}).stride||{})[it.k]||4;
  if(s===0){var a=(tt/it.m.T+(it.m.ph||0))*Math.PI*2,v=Math.abs(Math.cos(a))*it.m.wx*Math.PI*2/it.m.T,w=r.a.walk;
    if(v<(r.now===w?.9:1.5)||!w)clip(r,"idle",.35);else clip(r,"walk",.3,Math.max(.35,v*w.getClip().duration/st));}
  else if(s===1)clip(r,"crouch",.16);
  else if(s===2){var p=r.a.pounce;if(r.now!==p){var y=h.y-it.by,air=(h.vy+Math.sqrt(Math.max(0,h.vy*h.vy+80*y)))/40;clip(r,"pounce",.08,p?p.getClip().duration/Math.max(.3,air):1);}}
  else{var l=r.a.land;if(r.now!==l&&r.now!==r.a.idle)clip(r,"land",.08);else if(!l||r.now===l&&!l.isRunning())clip(r,"idle",.4);}
  r.mx.update(dt);
}
function face(g,a,dt){var d=a-g.rotation.y;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;g.rotation.y+=d*Math.min(1,dt*9);}
function hunter(d,R,dt){
  var it=d.it,g=d.g,h=R&&R.h.filter(function(q){return q.i===it.id;})[0],tt=R?R.f/60:tm,o=M.off(it,tt),x=h?h.x:it.x+o[0],y=h?h.y:it.by,z=h?h.z:it.z,s=h?h.s:0,sq=1,rx=0,rz=0;
  if(it.k==="cat"){
    if(s===0){face(g,(h?h.vx:o[2])>0?Math.PI/2:-Math.PI/2,dt);y+=Math.abs(Math.sin(tt*9))*.18;rz=Math.sin(tt*9)*.04;}
    else if(s===1){face(g,Math.atan2(h.tx-x,6),dt);sq=1-.24*Math.min(1,h.t*3);rz=Math.sin(tt*16)*.03;}
    else if(s===2){rx=clampV(-h.vy*.028,-.8,.6);sq=1.08;}
    else face(g,0,dt);
    if(d.rig){if(s===0)y=h?h.y:it.by;rz=0;sq=1;rx*=.45;if(!R||g.visible)catRig(d.rig,it,h,tt,R&&R.dead?dt*.6:dt);}
  }else if(it.k==="vacuum"){if(s===1)face(g,Math.atan2(h.vx,-Math.max(2,h.vz)),dt);y+=s===1?Math.abs(Math.sin(tt*22))*.06:0;}
  else if(it.k==="cannon"){if(h&&(s===1||h.n))face(g,Math.atan2(h.tx-x,Math.max(4,h.z-h.tz)),dt);if(h&&h.n&&h.t<.35){sq=1-.12*Math.sin(h.t/.35*Math.PI);}}
  else{   /* 까치: 맴돌 때는 날갯짓하듯 흔들리고, 내려올 때는 부리를 목표로 */
    if(s<2){rz=Math.sin(tt*7)*.22;y+=Math.sin(tt*7)*.25;}else{g.rotation.y=Math.atan2(h.vx,-h.vz);rx=-Math.atan2(h.vy,Math.hypot(h.vx,h.vz));}
    if(s===1)face(g,Math.atan2(h.tx-x,Math.max(4,h.z-h.tz)),dt);}
  var fo=R?1-.72*cover(R,it.id,x,y+(it.k==="vacuum"?1:3),-z,3,dt):1;d.fm.forEach(function(m){m.opacity=fo;});
  g.rotation.order="YXZ";g.rotation.x+=(rx-g.rotation.x)*Math.min(1,dt*12);g.rotation.z=rz;g.position.set(x,y,-z);g.scale.set(2-sq,sq,2-sq);if(R)g.visible=z>R.z-16&&z<R.z+240;
}
function clampV(v,a,b){return v<a?a:v>b?b:v;}
function vis(z){rooms.forEach(function(r){r.g.visible=r.z1>z-46&&r.z0<z+340;});dyn.forEach(function(d){d.g.visible=d.it.z>z-16&&d.it.z<z+240;});}
function camera(R,st,dt){
  var ready=R.mode==="ready"||R.mode==="slide",por=H>W,back=ready?8.5:por?11.5:9.5,up=ready?4.2:3.1,k=cp.ok?Math.min(1,dt*(ready?5:7)):1;
  var tx=R.x*(ready?1:.94)-Math.sin(R.yaw)*back*.55,ty=R.y+up-R.pitch*2.2,tz=-R.z+back+Math.min(2.5,Math.max(0,R.vz-18)*.16);
  if(st.boom){tx=R.x;tz=-R.z+13;ty=Math.max(R.y+5,stage.floor(-tz)+6);k=Math.min(1,dt*2);}
  if(ready){tx+=2.6;}
  if(stage){var rm=M.roomAt(stage,-tz),fl=stage.floor(-tz);tx=Math.max(-rm.hw+1.4,Math.min(rm.hw-1.4,tx));var hi=-tz<92&&!ready?fl+(por?7:5.5):fl+1.6;ty=Math.max(hi,Math.min(rm.c-1.4,ty));
    stage.doors.forEach(function(d){if(d.gate)return;var a=-tz-d.z;if(a>-7&&a<5&&!(d.z===92)){tx=Math.max(d.x-d.w/2+1.4,Math.min(d.x+d.w/2-1.4,tx));ty=Math.min(d.h-1.4,ty);}});}
  if(!cp.ok){cp.x=tx;cp.y=ty;cp.z=tz;cp.lx=R.x;cp.ly=R.y;cp.ok=1;}
  cp.x+=(tx-cp.x)*k;cp.y+=(ty-cp.y)*k;cp.z+=(tz-cp.z)*(st.boom?k:Math.min(1,dt*14));
  cp.lx+=(R.x-cp.lx)*Math.min(1,dt*10);cp.ly+=(R.y-cp.ly)*Math.min(1,dt*10);
  shake=Math.max(0,shake-dt*1.2);var sx=Math.sin(tm*38)*shake,sy=Math.cos(tm*31)*shake;
  cam.position.set(cp.x+sx,cp.y+sy,cp.z);cam.lookAt(cp.lx+Math.sin(R.yaw)*3,cp.ly+(ready?.6:1)+R.pitch*2.5,-R.z-9);
  var f=(por?74:60)+(R.bon&&!RM?7:0)+(R.n>=2?Math.min(5,Math.max(0,R.vz-20)*.5):0);cam.fov+=(f-cam.fov)*Math.min(1,dt*3);cam.updateProjectionMatrix();
  cp.tx=R.x;cp.ty=R.y;cp.tz=-R.z;
}
/* 새 부품이 날아와 붙는 모습 */
function revealPart(n){reveal={n:n,t:0};var p=plane.userData.parts[n],b=p.userData.p;p.position.set(b.x+3.5,b.y+4,b.z-1.5);}
function revealStep(dt){reveal.t+=dt;var k=Math.min(1,reveal.t/1.1),e=1-Math.pow(1-k,3),p=plane.userData.parts[reveal.n],b=p.userData.p;p.position.set(b.x+3.5*(1-e),b.y+4*(1-e),b.z-1.5*(1-e));if(k>=1){p.position.copy(b);reveal=null;}}
/* 첫 화면·상점 뒤: 거실을 천천히 도는 완성 비행기 */
var demoS=null;
function demo(dt){
  if(!demoS)demoS=M.build();if(stage!==demoS)build(demoS);
  setParts(3);plane.visible=true;blob.visible=true;clearFxOnce();
  var a=tm*.32,x=Math.sin(a)*15,z=190+Math.cos(a)*22,y=20+Math.sin(a*1.7)*3,yaw=Math.atan2(Math.cos(a)*15,-Math.sin(a)*22);
  if(mode==="look"){var px=0,py=25,pz=224;plane.position.set(px,py,-pz);plane.rotation.set(.12,tm*.5,0);cam.position.set(0,py+1.6,-pz+(H>W?8.5:6.2));cam.lookAt(0,py-(H>W?1.2:H<480?1.75:.7),-pz);cam.fov=46;cp.tx=px;cp.ty=py;cp.tz=-pz;tint(0);blob.visible=false;vis(pz);}
  else{plane.position.set(x,y,-z);plane.rotation.order="YXZ";plane.rotation.set(Math.cos(a*1.7)*.12,-yaw,-.45);tint(0);cam.position.set(Math.sin(tm*.05)*5,19,-150);cam.lookAt(x*.35,18,-z+4);cam.fov=H>W?70:58;blob.position.set(x,.1,-z);blob.scale.set(2,2,1);blob.material.opacity=.15;cp.tx=x;cp.ty=y;cp.tz=-z;vis(150);}
  plane.userData.b.scale.set(1,1,1);cp.z=-160;cam.updateProjectionMatrix();spin(dt,1);cp.ok=0;
}
var fxOn=false;function clearFxOnce(){if(fxOn){clearFx();fxOn=false;}}
function size(){W=innerWidth;H=innerHeight;ren.setPixelRatio(GP.ratio(W,H,1.75)*prK);ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();LK.size();}
function init(c){
  cv=c;
  return import("three").then(function(t){
    T=t;G3LOAD.three(T);ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=GP.soft?1.02:.86;GP.tune(ren,T);
    scene=new T.Scene();cam=new T.PerspectiveCamera(60,1,.5,420);
    LK.init(T,ren,scene,cam);
    hemi=new T.HemisphereLight("#fff4e0","#c9a988",1.5);scene.add(hemi);sun=new T.DirectionalLight("#fff0d2",1.9);sun.castShadow=true;var n=GP.shadow(matchMedia("(pointer: coarse)").matches?1024:2048);sun.shadow.mapSize.set(n,n);var s=sun.shadow.camera;s.left=-42;s.right=42;s.top=48;s.bottom=-48;s.near=1;s.far=130;sun.shadow.bias=-.0012;sun.shadow.normalBias=.06;scene.add(sun);scene.add(sun.target);
    G.b=roundBox();G.c=new T.CylinderGeometry(.5,.5,1,24);G.s=new T.SphereGeometry(.5,24,16);G.k=new T.ConeGeometry(.5,1,18);
    MT.inst=mat("#ffffff",{roughness:.6});
    mA=new T.Matrix4();mB=new T.Matrix4();mC=new T.Matrix4();sS=new T.Vector3();cT=new T.Color();qT=new T.Quaternion();eT=new T.Euler();vT=new T.Vector3();v1=new T.Vector3(1,1,1);plane=makePlane();scene.add(plane);initFx();paintPlane(paintK);LK.sift(scene);
    size();addEventListener("resize",size);loadAssets();
    requestAnimationFrame(draw);
  });
}
window.PLV={init:init,PAINT:PAINT,TRAIL:TRAIL,trail:function(k){LK.trail((TRAIL[k]||TRAIL.classic)[1],!!TRAIL[k]&&k!=="classic");},paint:paintPlane,setParts:setParts,reveal:revealPart,
  play:function(f){cb=f;mode="play";fxOn=true;},demo:function(){mode="demo";},look:function(){mode="look";},reset:function(){clearFx();cp.ok=0;shake=0;reveal=null;},boom:boom,hit:hitFx,debug:function(){return {ren:ren,cam:cam,scene:scene};}};
})();
