/* 골프 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음). 땅은 course.js, 공의 움직임은 phys.js.
   모델·무늬는 전부 코드로 직접 만든 임시 모양입니다. 깜빡이는 효과는 쓰지 않습니다. */
(function(){
"use strict";
var T=null,SK=window.GSKIN,K=window.GCOURSE,P=window.GPHYS,ren,scene,cam,cv,W=1,H=1,dirty=true,lastT=0,det=null,soft=null;
var C=null,wind=[0,0],hole=null,texCv=null,ppm=4,key="";
var AA=window.GAAA||null,LT={hemi:null,sun:null},lite=false;   /* 고급 장면(aaa.js), 조명, 가벼운 기기 여부 */
var balls=[],vp=0,aim={on:false,ang:0,club:0,p:0,k:0,mode:"",pid:null,cb:null,x0:0,y0:0,t0:0},camP=null,camL=null,snap=true,club=null,swing=0,ring=null,dots=null,flag=null,cup=null,puffs=[],mapEl=null,tagEl=null,padB=0;
var TH={
  meadow:{rough:"#4e8a3c",fair:["#74b84e","#69ab46"],green:["#92d868","#88cd60"],fringe:"#7cc054",sand:"#ecdcaa",sky:["#3f97e0","#d8efff"],water:"#2f88bd",tree:["#2f6b33","#3c7d3a","#4f8f3f","#285a38"],shore:"#8a8a55",out:"#4a8038"},
  coast:{rough:"#84a150",fair:["#80bd5c","#76b254"],green:["#98dc72","#8dd169"],fringe:"#8ac864",sand:"#f5e6bb",sky:["#1f9fe0","#e6fbff"],water:"#1aa3bd",tree:["#4c8a48","#5f9a4e","#3d7a4c","#77a855"],shore:"#f0deae",out:"#84a150"},
  desert:{rough:"#c2a868",fair:["#9cbf5a","#91b452"],green:["#a8dc70","#9ed167"],fringe:"#a2c860",sand:"#f2dca4",sky:["#e0a35a","#fff1d6"],water:"#2fa6a8",tree:["#6f8a3a","#82973f","#5a7a34","#94a04a"],shore:"#e2c98c",out:"#c9b277"},
  lake:{rough:"#4f8a46",fair:["#72b654","#68aa4c"],green:["#90d66c","#86cb64"],fringe:"#7ac05a",sand:"#e8dcb0",sky:["#5aa0d8","#e2f2ff"],water:"#2c7fb8",tree:["#2e6a3c","#3f7d42","#4e8f48","#2a5c40"],shore:"#9a9a6a",out:"#4a8040"},
  winter:{rough:"#e6ecef",fair:["#a8b07c","#9ea673"],green:["#94b872","#8aae6a"],fringe:"#a2ae7a",sand:"#e9e2cf",sky:["#8fa9c0","#eef4f8"],water:"#7fa9c2",tree:["#2c4a3c","#355544","#2a4438","#3d5d4a"],shore:"#d6dde1",out:"#e2e8ec"},
  autumn:{rough:"#8f8a44",fair:["#9db955","#92ae4d"],green:["#b0d868","#a6ce60"],fringe:"#a0c258",sand:"#ecd6a4",sky:["#e58a4e","#ffeacb"],water:"#4a86a5",tree:["#c8551f","#d9822b","#b03a24","#8a7a2c"],shore:"#93845a",out:"#877f3e"}
};
/* ── 꾸미기: 색을 정하는 숫자들 ── */
var BALLS={classic:{a:"#ffffff"},peach:{a:"#ffb7a1",b:"#fff0e6"},melon:{a:"#7fd68a",b:"#2f8a4a"},ocean:{a:"#3f8fe0",b:"#bfe6ff"},ember:{a:"#3a120a",b:"#ff6a2a",glow:"#8a2a08"},night:{a:"#1a1748",b:"#8f7bff",glow:"#1d1660"},gold:{a:"#e0ab35",b:"#fff0b5",metal:.7}};
var TRAILS={classic:["#ffffff"],mint:["#7ff0c8","#2fae8a"],sunset:["#ffd27a","#ff5f7a"],petal:["#ffc7dd","#ff8fbf"],wave:["#8fe3ff","#2f6fe0"],rainbow:["#ff6b6b","#ffd24d","#5fd38a","#4da3ff","#c58bff"],gold:["#fff2b8","#e0a020"]};
var CLUBS={classic:{sh:"#c9ced6",hd:"#3a4048",gr:"#22262c",fx:"#ffffff"},walnut:{sh:"#6b4226",hd:"#8a5a34",gr:"#2d1a0e",fx:"#e6c48c"},mint:{sh:"#d8f5ea",hd:"#2fae8a",gr:"#15604a",fx:"#9ff5d8"},coral:{sh:"#ffd9cc",hd:"#ff6f5e",gr:"#8a2f2a",fx:"#ffb3a1"},ice:{sh:"#cfefff",hd:"#7fc8f5",gr:"#2a5a80",fx:"#cfefff"},gold:{sh:"#f2d58a",hd:"#d9a02e",gr:"#5a3a0c",fx:"#ffe9a0"}};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
/* 그림 파일: 받으면 갈아 끼우고, 못 받으면 코드로 그린 모양 그대로 */
var AS="../assets/golf/",files={};
function file(path,cb){
  if(/[?&]noassets/.test(location.search)) return;
  var f=files[path];
  if(!f){f=files[path]={t:null,w:[]};new T.TextureLoader().load(AS+path,function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;f.t=t;f.w.forEach(function(c){c(t);});f.w=[];dirty=true;},undefined,function(){f.w=[];f.bad=true;});}
  if(f.t)cb(f.t);else if(!f.bad)f.w.push(cb);
}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function col(h){return new T.Color(h);}

/* ── 땅 그림: 코스 치수 그대로 위에서 본 그림 ── */
var maskCv=null;
function paintGround(hi){
  var d=C.d,th=TH[C.th],wm=C.x1-C.x0,lm=C.z1-C.z0,i,x,r=K.rng(5+C.i);
  ppm=hi?Math.min(8,(lite?3000:4090)/lm):Math.min(7,2040/lm);var c=canvas(Math.round(wm*ppm),Math.round(lm*ppm));x=c.getContext("2d");
  function X(v){return (v-C.x0)*ppm;}function Z(v){return (v-C.z0)*ppm;}
  function el(e,k){x.beginPath();x.ellipse(X(e[0]),Z(e[1]),e[2]*k*ppm,e[3]*k*ppm,0,0,7);}
  x.fillStyle=th.rough;x.fillRect(0,0,c.width,c.height);
  for(i=0;i<700;i++){x.fillStyle=i%2?"rgba(0,0,0,.05)":"rgba(255,255,255,.045)";x.beginPath();x.ellipse(r()*c.width,r()*c.height,(1+r()*5)*ppm,(1+r()*4)*ppm,r()*3,0,7);x.fill();}
  /* 물가 */
  var s=canvas(C.nx,C.nz),q=s.getContext("2d"),im=q.createImageData(C.nx,C.nz),sc=col(th.shore).getHex();
  for(i=0;i<C.nx*C.nz;i++){var a=K.ss(1.5,.5,C.grid[i]);im.data[i*4]=sc>>16;im.data[i*4+1]=sc>>8&255;im.data[i*4+2]=sc&255;im.data[i*4+3]=a*255;}
  q.putImageData(im,0,0);x.imageSmoothingEnabled=true;x.drawImage(s,-ppm,-ppm,c.width+2*ppm,c.height+2*ppm);
  function path(w,st){x.lineCap=x.lineJoin="round";x.lineWidth=w*ppm;x.strokeStyle=st;x.beginPath();d.path.forEach(function(p,n){if(n)x.lineTo(X(p[0]),Z(p[1]));else x.moveTo(X(p[0]),Z(p[1]));});x.stroke();}
  function stripes(cols,w){var t=canvas(Math.max(2,Math.round(w*2*ppm)),4),y=t.getContext("2d");y.fillStyle=cols[0];y.fillRect(0,0,t.width,4);y.fillStyle=cols[1];y.fillRect(0,0,t.width/2,4);return x.createPattern(t,"repeat");}
  /* 카트 길: 칠 길 오른쪽으로 나란히(그림만, 표면은 러프 그대로) */
  var cp=d.path.length?[[6,-4]].concat(d.path.map(function(p,n,a){var q=a[Math.min(n+1,a.length-1)],pv=a[Math.max(0,n-1)],dx=q[0]-pv[0],dz=q[1]-pv[1],l=Math.hypot(dx,dz)||1,off=d.fw/2+7;return [p[0]-dz/l*off,p[1]+dx/l*off];})):[[7,-4],[d.g[0]+d.g[2]+8,d.g[1]+d.g[3]*.5]];
  cp.push([d.g[0]+d.g[2]+8,d.g[1]]);
  x.lineCap=x.lineJoin="round";x.beginPath();cp.forEach(function(p,n){if(n)x.lineTo(X(p[0]),Z(p[1]));else x.moveTo(X(p[0]),Z(p[1]));});
  x.lineWidth=3*ppm;x.strokeStyle=C.th==="winter"?"rgba(150,160,168,.55)":"rgba(120,110,90,.35)";x.stroke();x.lineWidth=2.4*ppm;x.strokeStyle=C.th==="winter"?"#c4ccd2":C.th==="desert"?"#d8c79c":"#cfc6b0";x.stroke();
  /* 가을 낙엽, 봄 꽃잎이 러프에 흩어짐 */
  var fall=C.th==="autumn"?["#e0782c","#f0c02a","#c4462a","#d99a3a"]:C.th==="meadow"?["#f7c4d4","#fbe0e8"]:null;
  if(fall)for(i=0;i<(C.th==="autumn"?1600:500);i++){x.fillStyle=fall[i%fall.length];x.globalAlpha=.55;x.beginPath();x.ellipse(r()*c.width,r()*c.height,(.25+r()*.35)*ppm,(.15+r()*.2)*ppm,r()*3,0,7);x.fill();}
  x.globalAlpha=1;
  if(d.path.length){path(d.fw+4,"rgba(255,255,255,.09)");path(d.fw,stripes(th.fair,5));}
  x.fillStyle=stripes(th.fair,2);x.fillRect(X(-4),Z(-5),8*ppm,10*ppm);
  el(d.g,1.18);x.fillStyle=th.fringe;x.fill();
  d.b.forEach(function(b){el(b,1.07);x.fillStyle="rgba(60,70,20,.35)";x.fill();el(b,1);x.fillStyle=th.sand;x.fill();});
  el(d.g,1);x.fillStyle=stripes(th.green,1.6);x.fill();
  if(hi){
    /* 모래 턱: 해 쪽 가장자리는 그늘, 반대쪽은 밝게 */
    d.b.forEach(function(b){x.save();el(b,1);x.clip();var g2=x.createRadialGradient(X(b[0])+b[2]*.35*ppm,Z(b[1])-b[3]*.3*ppm,Math.min(b[2],b[3])*.35*ppm,X(b[0]),Z(b[1]),Math.max(b[2],b[3])*1.05*ppm);g2.addColorStop(0,"rgba(255,255,240,.10)");g2.addColorStop(.7,"rgba(120,96,40,0)");g2.addColorStop(1,"rgba(96,74,30,.42)");x.fillStyle=g2;x.fillRect(0,0,c.width,c.height);x.restore();});
    /* 표면 종류: 빨강 = 모래, 초록 = 깎은 잔디(페어웨이·그린·티), 파랑 = 카트 길 */
    var mp=ppm/2,m=canvas(Math.round(wm*mp),Math.round(lm*mp)),y=m.getContext("2d");y.fillStyle="#000";y.fillRect(0,0,m.width,m.height);y.scale(.5,.5);y.lineCap=y.lineJoin="round";
    y.strokeStyle="#00f";y.lineWidth=2.6*ppm;y.beginPath();cp.forEach(function(p,n){if(n)y.lineTo(X(p[0]),Z(p[1]));else y.moveTo(X(p[0]),Z(p[1]));});y.stroke();
    y.strokeStyle=y.fillStyle="#0f0";if(d.path.length){y.lineWidth=(d.fw+1)*ppm;y.beginPath();d.path.forEach(function(p,n){if(n)y.lineTo(X(p[0]),Z(p[1]));else y.moveTo(X(p[0]),Z(p[1]));});y.stroke();}
    y.fillRect(X(-4.3),Z(-5.3),8.6*ppm,10.6*ppm);y.beginPath();y.ellipse(X(d.g[0]),Z(d.g[1]),d.g[2]*1.2*ppm,d.g[3]*1.2*ppm,0,0,7);y.fill();
    y.fillStyle="#f00";d.b.forEach(function(b){y.beginPath();y.ellipse(X(b[0]),Z(b[1]),b[2]*ppm,b[3]*ppm,0,0,7);y.fill();});
    y.fillStyle="#0f0";y.beginPath();y.ellipse(X(d.g[0]),Z(d.g[1]),d.g[2]*ppm,d.g[3]*ppm,0,0,7);y.fill();
    maskCv=m;
  }
  texCv=c;return c;
}
function noiseTex(){
  var c=canvas(128,128),x=c.getContext("2d"),im=x.createImageData(128,128),r=K.rng(9),i;
  for(i=0;i<128*128;i++){var v=70+r()*115;im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=v;im.data[i*4+3]=255;}
  x.putImageData(im,0,0);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;
}
function softTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.5,"rgba(255,255,255,.5)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
function lam(o){return new T.MeshLambertMaterial(o);}
function bas(o){return new T.MeshBasicMaterial(o);}
function wipe(o){o.traverse(function(m){if(m.geometry&&!m.geometry.userData.keep)m.geometry.dispose();if(m.material&&!m.material.userData.keep){var q=m.material.map;if(q&&q!==soft&&!q.userData.keep)q.dispose();m.material.dispose();}});if(o.userData.ht)o.userData.ht.dispose();if(o.userData.mask)o.userData.mask.dispose();scene.remove(o);}
/* 다음 홀을 쉬는 동안 미리 만들어 두면(ready) 바뀔 때 멈추지 않습니다 */
var ready=null;
function holeKey(c,w){return c.i+":"+c.pin.x+":"+w+":"+!!GV.big;}
/* 비 오는 날은 하늘이 흐리고 안개가 가까움 */
function skyOf(){var s=TH[C.th].sky;return (wind[2]|0)===2?["#6f7c88","#c3ccd4"]:s;}
function buildHole(){
  var old=hole;
  if(ready&&ready.key===key){hole=ready.hole;cup=ready.cup;flag=ready.flag;texCv=ready.texCv;ppm=ready.ppm;ready=null;}
  else makeHole();
  scene.add(hole);scene.fog=new T.Fog(skyOf()[1],220,(wind[2]|0)===2?760:1150);
  if(hole.userData.aaa)AA.apply(scene,hole,LT,C);
  else{LT.hemi.color.set(0xffffff);LT.hemi.groundColor.set(0x8aa070);LT.hemi.intensity=1.75;LT.sun.color.set(0xfff3dc);LT.sun.intensity=1.9;LT.sun.position.set(-60,90,40);LT.sun.castShadow=false;scene.environment=null;}
  /* 옛 홀은 새 홀을 그린 뒤에 버립니다(그리기 도구를 다시 준비하느라 멈추지 않게) */
  if(old){scene.remove(old);setTimeout(function(){wipe(old);},1500);}
}
function prepHole(c,w){
  var k=holeKey(c,w);if(!ren||k===key||(ready&&ready.key===k))return;
  if(ready){wipe(ready.hole);ready=null;}
  var o=[C,wind,hole,cup,flag,texCv,ppm];C=c;wind=w;
  makeHole();ready={key:k,hole:hole,cup:cup,flag:flag,texCv:texCv,ppm:ppm};
  hole.traverse(function(m){if(m.material&&m.material.map)ren.initTexture(m.material.map);});
  C=o[0];wind=o[1];hole=o[2];cup=o[3];flag=o[4];texCv=o[5];ppm=o[6];
}
/* ── 계절 꾸밈: 겉모습만(공과 부딪히지 않고 표면 판정도 그대로). 칠 길·그린·벙커·물·나무를 피해 러프에만 놓음 ──
   봄(초원) 진달래·철쭉 화단 · 여름(바닷가·호수) 수국 화단, 호수 분수 · 가을(단풍) 국화 화단 · 겨울 눈사람 · 사막 선인장
   공통: 티 옆 벤치·볼 닦개, 카트 길(땅 그림) */
var SEASON={meadow:{bed:["#e0457b","#f37aa6","#c9337a","#fbe3ec"],n:3},coast:{bed:["#6f8fe0","#9a7ad8","#b9c8f5","#ffffff"],n:3},lake:{bed:["#6f8fe0","#9a7ad8","#b9c8f5","#ffffff"],n:3},
  autumn:{bed:["#f2a33a","#e86a2c","#f7d35a","#b8442c"],n:3},winter:{bed:null,n:0},desert:{bed:null,n:0}};
function freeSpot(x,z,r){
  if(C.out(x,z)||C.surf(x,z)!==K.ROUGH||C.h(x,z)<.4)return false;
  var d=C.d,q;if(K.ell(d.g,x,z)<1.7)return false;
  for(q=0;q<d.b.length;q++)if(K.ell(d.b[q],x,z)<1.5)return false;
  if(d.path.length&&K.segd(d.path,x,z)<d.fw/2+3)return false;
  if(Math.abs(x)<6&&Math.abs(z)<8)return false;
  var tr=C.near(x,z);if(tr)for(q=0;q<tr.length;q++)if(Math.hypot(tr[q].x-x,tr[q].z-z)<r+2.6*tr[q].s)return false;
  return true;
}
function decor(o,hi){
  var se=SEASON[C.th]||{},r=K.rng(311+C.i*7),g=C.d.g,i,k,spots=[];
  /* 놓을 자리: 티 양옆, 그린 둘레(뒤·옆), 길 옆 */
  function tryAt(x,z,rr){if(spots.length<14&&freeSpot(x,z,rr)){spots.push([x,z]);return true;}return false;}
  for(k=0;k<40&&spots.length<4;k++)tryAt((r()<.5?-1:1)*(9+r()*7),-4-r()*14,3);
  for(k=0;k<60&&spots.length<9;k++){var a=r()*6.283,f=1.9+r()*.8;tryAt(g[0]+Math.sin(a)*g[2]*f,g[1]+Math.cos(a)*g[3]*f-(Math.cos(a)>0?0:4),3);}
  /* 화단: 낮은 꽃무더기 */
  if(se.bed&&hi){
    var fl=[],bu=[];spots.forEach(function(p,j){for(var q=0;q<12;q++){var a=q/12*6.283+r(),rr=q?.5+r()*1.5:0,x=p[0]+Math.sin(a)*rr,z=p[1]+Math.cos(a)*rr;fl.push({x:x,y:C.h(x,z)-.03,z:z,rot:r()*3,s:.8+r()*.5,c:col(se.bed[(q+j)%se.bed.length])});}
      for(var q2=0;q2<3;q2++){var a2=q2*2.1+r(),x2=p[0]+Math.sin(a2)*1.1,z2=p[1]+Math.cos(a2)*1.1;bu.push({x:x2,y:C.h(x2,z2)-.05,z:z2,rot:r()*6,s:.8+r()*.4});}});
    AA.cards(hole,"flower",fl,.95,.8,true);
  }else if(se.bed){
    var nb=0,bd=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),lam({flatShading:true}),spots.length*11),cc=new T.Color();
    spots.forEach(function(p,j){for(var q=0;q<11;q++){var a=q/11*6.283+r(),rr=q?.6+r()*1.3:0,x=p[0]+Math.sin(a)*rr,z=p[1]+Math.cos(a)*rr,s=.32+r()*.22;
      o.rotation.set(r()*3,r()*3,0);o.position.set(x,C.h(x,z)+s*.45,z);o.scale.set(s,s*.7,s);o.updateMatrix();bd.setMatrixAt(nb,o.matrix);cc.set(se.bed[(q+j)%se.bed.length]);bd.setColorAt(nb++,cc);}});
    bd.count=nb;bd.frustumCulled=false;hole.add(bd);
    /* 화단 잎: 꽃 밑의 짙은 초록 */
    var lf=new T.InstancedMesh(new T.CylinderGeometry(1,1.1,.35,9),lam({color:"#3f6b34"}),spots.length);spots.forEach(function(p,j){o.rotation.set(0,0,0);o.position.set(p[0],C.h(p[0],p[1])+.1,p[1]);o.scale.set(1.9,1,1.9);o.updateMatrix();lf.setMatrixAt(j,o.matrix);});lf.frustumCulled=false;hole.add(lf);
  }
  /* 겨울: 눈사람 · 사막: 선인장 */
  if(hi&&C.th==="desert"){
    var cs=spots.slice(0,8).map(function(p,j){return {n:j%2?"a":"b",x:p[0],y:C.h(p[0],p[1])-.05,z:p[1],rot:r()*6,s:.85+r()*.5};});
    ["a","b"].forEach(function(n){AA.scatter(hole,"cactus_"+n,AA.plain("cactus",{color:"#7fae56",vertexColors:true}),cs.filter(function(q){return q.n===n;}));});
  }else if(hi&&C.th==="winter"&&AA.A.prop.snowman){
    spots.slice(0,6).forEach(function(p){var sm=AA.prop("snowman");sm.position.set(p[0],C.h(p[0],p[1])-.05,p[1]);sm.rotation.y=r()*6;sm.scale.setScalar(.85+r()*.3);hole.add(sm);});
  }else if(C.th==="winter"||C.th==="desert"){
    var grp=new T.Group(),mats={};function m(cl){return mats[cl]||(mats[cl]=lam({color:cl,flatShading:true}));}
    spots.slice(0,6).forEach(function(p,j){var y=C.h(p[0],p[1]),gg=new T.Group();
      if(C.th==="winter"){[[0,.55,.6],[0,1.4,.42],[0,2.0,.28]].forEach(function(b){var me=new T.Mesh(hi?new T.SphereGeometry(b[2],18,12):new T.IcosahedronGeometry(b[2],1),hi?lam({color:"#f6f9fb"}):m("#f6f9fb"));me.position.set(0,b[1],0);gg.add(me);});var nose=new T.Mesh(new T.ConeGeometry(.06,.3,6),m("#ef7a2a"));nose.rotation.x=Math.PI/2;nose.position.set(0,2.0,.3);gg.add(nose);}
      else{var tr2=new T.Mesh(new T.CylinderGeometry(.32,.38,3.2,8),m("#5f8f3a"));tr2.position.y=1.6;gg.add(tr2);[[-1,1.4],[1,2.0]].forEach(function(a){var arm=new T.Mesh(new T.CylinderGeometry(.2,.22,1.1,7),m("#6a9a40"));arm.position.set(a[0]*.62,a[1],0);gg.add(arm);var h=new T.Mesh(new T.CylinderGeometry(.2,.2,.7,7),m("#6a9a40"));h.rotation.z=Math.PI/2;h.position.set(a[0]*.35,a[1]-.5,0);gg.add(h);});}
      gg.position.set(p[0],y,p[1]);gg.rotation.y=r()*6;grp.add(gg);});
    hole.add(grp);
  }
  /* 호수: 가장 큰 연못 가운데 분수(물기둥 + 물보라) */
  if(C.th==="lake"){var big=null;C.d.l.forEach(function(e){if(Math.min(e[2],e[3])>=10&&(!big||e[2]*e[3]>big[2]*big[3]))big=e;});
    if(big&&C.h(big[0],big[1])<-.5){var fw=new T.Group(),wm2=lam({color:"#eaf6ff",transparent:true,opacity:.7});var col2=new T.Mesh(new T.CylinderGeometry(.18,.35,6,8),wm2);col2.position.y=3;fw.add(col2);var top=new T.Mesh(new T.ConeGeometry(2.2,2.4,12,1,true),lam({color:"#eaf6ff",transparent:true,opacity:.45,side:T.DoubleSide}));top.position.y=5.4;top.rotation.x=Math.PI;fw.add(top);var ring2=new T.Mesh(new T.RingGeometry(1.6,2.6,20),bas({color:"#ffffff",transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}));ring2.rotation.x=-Math.PI/2;ring2.position.y=.05;fw.add(ring2);fw.position.set(big[0],0,big[1]);hole.add(fw);}}
  /* 공통: 티 왼쪽 벤치와 볼 닦개 */
  if(hi&&AA.A.prop.bench){
    var pb=AA.prop("bench");pb.position.set(-8.5,C.h(-8.5,1.5),1.5);pb.rotation.y=.5;hole.add(pb);
    var pw=AA.prop("washer");pw.position.set(6.5,C.h(6.5,-1),-1);pw.rotation.y=-.4;hole.add(pw);
    [[-13,5,.5],[13,5,-.5],[-14,-1,.3],[14,-1,-.3],[-12,9,.9],[12,9,-.9]].some(function(q){if(!freeSpot(q[0],q[1],2.2))return false;var ct=AA.prop("cart");ct.position.set(q[0],C.h(q[0],q[1]),q[1]);ct.rotation.y=q[2];hole.add(ct);return true;});
    return;
  }
  var bx=-8.5,bz=1.5,by=C.h(bx,bz),wood=lam({color:C.th==="winter"?"#7a5a40":"#8a5e3a"}),iron=lam({color:"#3a3f45"}),bench=new T.Group();
  var seat=new T.Mesh(new T.BoxGeometry(1.8,.1,.5),wood);seat.position.y=.48;bench.add(seat);var back=new T.Mesh(new T.BoxGeometry(1.8,.4,.08),wood);back.position.set(0,.8,-.24);bench.add(back);
  [-.75,.75].forEach(function(x2){var lg=new T.Mesh(new T.BoxGeometry(.08,.48,.45),iron);lg.position.set(x2,.24,0);bench.add(lg);});
  bench.position.set(bx,by,bz);bench.rotation.y=.5;hole.add(bench);
  var wash=new T.Group(),pl=new T.Mesh(new T.CylinderGeometry(.05,.05,1,6),iron);pl.position.y=.5;wash.add(pl);var hd=new T.Mesh(new T.BoxGeometry(.28,.3,.2),lam({color:"#2f6b4a"}));hd.position.y=1.08;wash.add(hd);wash.position.set(6.5,C.h(6.5,-1),-1);hole.add(wash);
}
function makeHole(){
  if(AA&&AA.ok&&!soft3d){try{makeHoleA();return;}catch(e){try{console.warn("golf aaa",e);}catch(_){ }AA.ok=false;}}
  makeHole0();
}
/* 고급 장면: 땅·물·나무·풀은 aaa.js, 여기서는 코스 그림과 소품·홀컵을 놓음 */
function makeHoleA(){
  hole=new T.Group();
  var th=TH[C.th],i,o=new T.Object3D(),rain=(wind[2]|0)===2;
  var tx=new T.CanvasTexture(paintGround(true));tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=lite?4:8;
  var mk=new T.CanvasTexture(maskCv);mk.anisotropy=2;hole.userData.mask=mk;
  var cupR=GV.big?P.BCUP:.125,pinU=new T.Vector3(C.pin.x,C.pin.z,cupR);
  AA.build(hole,{C:C,th:th,wind:wind,rain:rain,tx:tx,mask:mk,pin:pinU,lite:lite,dirty:function(){dirty=true;}});
  /* 경계 말뚝 */
  var pts=[],v;for(v=C.z0+3;v<C.z1-3;v+=16){pts.push([C.x0+3,v],[C.x1-3,v]);}for(v=C.x0+3;v<C.x1-3;v+=16)pts.push([v,C.z0+3],[v,C.z1-3]);
  pts=pts.filter(function(p){return C.h(p[0],p[1])>.2;});
  var sk2=new T.InstancedMesh(new T.CylinderGeometry(.045,.05,1.1,8),lam({color:"#f4f4f0"}),pts.length);pts.forEach(function(p,n){o.position.set(p[0],C.h(p[0],p[1])+.5,p[1]);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();sk2.setMatrixAt(n,o.matrix);});sk2.frustumCulled=false;sk2.castShadow=true;hole.add(sk2);
  /* 티 표시 */
  [-2.6,2.6].forEach(function(xx){var m=AA.prop("tee_mark","p","#f2b63c")||new T.Mesh(new T.SphereGeometry(.1,20,14),new T.MeshStandardMaterial({color:"#f2b63c",roughness:.35}));m.position.set(xx,C.h(xx,-.4),-.4);m.castShadow=true;hole.add(m);});
  var n0=hole.children.length;
  decor(o,true);dcProps();
  for(i=n0;i<hole.children.length;i++)hole.children[i].traverse(function(m){if(m.isMesh&&!m.material.transparent){m.castShadow=true;m.receiveShadow=true;}});
  mkCup(cupR);
  flag=new T.Group();var pole=new T.Mesh(new T.CylinderGeometry(.016,.016,2.4,10),new T.MeshStandardMaterial({color:"#fbfbf6",roughness:.4}));pole.position.y=1.2;pole.scale.y=1.1;pole.castShadow=true;
  var fl=AA.flag();fl.position.y=2.62;flag.add(pole,fl);
  var py=C.h(C.pin.x,C.pin.z);flag.position.set(C.pin.x,py,C.pin.z);flag.rotation.y=-Math.atan2(wind[1],wind[0]);hole.add(flag);
  hole.traverse(function(m){if(m!==flag){m.updateMatrix();m.matrixAutoUpdate=false;}});
}
function makeHole0(){
  hole=new T.Group();
  var th=TH[C.th],wm=C.x1-C.x0,lm=C.z1-C.z0,i,o=new T.Object3D();
  /* 하늘 */
  var sk=canvas(4,256),x=sk.getContext("2d"),g=x.createLinearGradient(0,0,0,256);var sky=skyOf();g.addColorStop(0,sky[0]);g.addColorStop(.49,sky[1]);g.addColorStop(1,sky[1]);x.fillStyle=g;x.fillRect(0,0,4,256);
  var st=new T.CanvasTexture(sk);st.colorSpace=T.SRGBColorSpace;
  var dome=new T.Mesh(new T.SphereGeometry(1500,24,16),bas({map:st,side:T.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-2;hole.add(dome);
  /* 먼 산과 구름 */
  var r=K.rng(31+C.i),mid=(C.z0+C.z1)/2;
  var hls=new T.InstancedMesh(new T.ConeGeometry(1,1,7),lam({color:th.tree[3],flatShading:true}),22),nh=0,a,R;
  for(i=0;i<22;i++){a=i/22*6.283+r()*.2;R=820+r()*120;var hw=150+r()*120,hh=(C.th==="coast"?35:80)+r()*70;o.position.set(Math.sin(a)*R,10,mid+Math.cos(a)*R);o.rotation.set(0,r()*6,0);o.scale.set(hw,hh,hw);o.updateMatrix();if(C.th!=="coast"||i%3===0)hls.setMatrixAt(nh++,o.matrix);}
  hls.count=nh;hls.frustumCulled=false;hole.add(hls);o.rotation.set(0,0,0);o.scale.setScalar(1);
  var cm=new T.SpriteMaterial({map:soft,color:"#fff",transparent:true,opacity:.5,fog:false,depthWrite:false});
  for(i=0;i<(soft3d?0:16);i++){a=r()*6.283;var sp=new T.Sprite(cm);sp.position.set(Math.sin(a)*900,210+r()*230,mid+Math.cos(a)*900);sp.scale.set(260+r()*260,50+r()*50,1);sp.renderOrder=-1;hole.add(sp);}
  /* 땅 */
  var gx=soft3d?Math.round((C.nx-1)/2.5):C.nx-1,gz=soft3d?Math.round((C.nz-1)/2.5):C.nz-1,geo=new T.PlaneGeometry(wm,lm,gx,gz);geo.rotateX(-Math.PI/2);geo.translate((C.x0+C.x1)/2,0,(C.z0+C.z1)/2);
  var pa=geo.attributes.position;for(i=0;i<pa.count;i++)pa.setY(i,soft3d?C.h(pa.getX(i),pa.getZ(i))-.03:C.grid[i]);geo.computeVertexNormals();
  var tx=new T.CanvasTexture(paintGround());tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=soft3d?1:8;
  var gm=lam({map:tx});
  var cupR=GV.big?P.BCUP:.125,pinU=new T.Vector3(C.pin.x,C.pin.z,cupR);
  gm.customProgramCacheKey=function(){return "gg"+(soft3d?1:0);};
  gm.onBeforeCompile=function(sh){
    sh.uniforms.uPin={value:pinU};
    sh.vertexShader="varying vec2 vXZ;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvXZ=position.xz;");
    /* 홀 자리는 땅을 그리지 않음 = 진짜로 뚫린 구멍 */
    sh.fragmentShader="varying vec2 vXZ;uniform vec3 uPin;\n"+sh.fragmentShader.replace("#include <map_fragment>","if(distance(vXZ,uPin.xy)<uPin.z)discard;\n#include <map_fragment>\n"+(soft3d?"":"float dn=texture2D(uDet,vMapUv*uRep).r,dm=texture2D(uDet,vMapUv*uRep*.11).r;diffuseColor.rgb*=.7+.4*dn+.2*dm;"));
    if(!soft3d){sh.uniforms.uDet={value:det};sh.uniforms.uRep={value:new T.Vector2(wm/2.2,lm/2.2)};sh.fragmentShader="uniform sampler2D uDet;uniform vec2 uRep;\n"+sh.fragmentShader;}
  };
  hole.add(new T.Mesh(geo,gm));
  /* 물, 코스 밖 땅 */
  var wt=new T.Mesh(new T.PlaneGeometry(C.th==="coast"?3000:wm,C.th==="coast"?3000:lm),new T.MeshPhongMaterial({color:th.water,shininess:60,specular:"#335566",transparent:true,opacity:.9}));wt.rotation.x=-Math.PI/2;wt.position.set((C.x0+C.x1)/2,0,mid);hole.add(wt);
  if(C.th!=="coast")[[0,-1],[0,1],[-1,0],[1,0]].forEach(function(s){
    var w=s[0]?1200:3000,l=s[0]?lm:1200,m=new T.Mesh(new T.PlaneGeometry(w,l),lam({color:th.out}));m.rotation.x=-Math.PI/2;
    m.position.set(s[0]?(s[0]<0?C.x0-600:C.x1+600):0,1.2,s[0]?mid:(s[1]<0?C.z0-600:C.z1+600));hole.add(m);});
  /* 나무 */
  var nT=C.trees.length,tk=new T.InstancedMesh(new T.CylinderGeometry(.16,.28,1,6),lam({color:"#6b4a30"}),nT),A=new T.InstancedMesh(new T.IcosahedronGeometry(1,soft3d?0:1),lam({flatShading:true}),nT),B=new T.InstancedMesh(new T.ConeGeometry(1,1,7),lam({flatShading:true}),nT),na=0,nb=0,c=new T.Color();
  C.trees.forEach(function(t,n){
    o.rotation.set(0,t.k*20,0);o.position.set(t.x,t.y+1.6*t.s,t.z);o.scale.set(t.s,3.4*t.s,t.s);o.updateMatrix();tk.setMatrixAt(n,o.matrix);
    c.set(th.tree[n%4]).multiplyScalar(.85+t.k*.3);
    /* 계절 나무: 봄(초원) 벚나무, 가을(단풍) 은행나무가 섞임. 겨울은 모두 눈 덮인 소나무 */
    var cone=(t.k>.62&&C.th!=="coast")||C.th==="winter";
    if(!cone){if(C.th==="meadow"&&n%3===2)c.set(n%2?"#f6b8cb":"#f9cdd9");else if(C.th==="autumn"&&n%3===1)c.set("#f0c02a");}   /* 둥근 나무만 벚꽃·은행 */
    if(cone){o.position.set(t.x,t.y+5.2*t.s,t.z);o.scale.set(2.5*t.s,7.6*t.s,2.5*t.s);o.updateMatrix();B.setColorAt(nb,c);B.setMatrixAt(nb++,o.matrix);}
    else{o.position.set(t.x,t.y+5*t.s,t.z);o.scale.set(2.5*t.s,3*t.s,2.5*t.s);o.updateMatrix();A.setColorAt(na,c);A.setMatrixAt(na++,o.matrix);}
  });
  A.count=na;B.count=nb;[tk,A,B].forEach(function(m){m.frustumCulled=false;hole.add(m);});
  if(C.th==="winter"){var cap=new T.InstancedMesh(new T.ConeGeometry(1,1,7),lam({color:"#f4f7f9",flatShading:true}),nT);C.trees.forEach(function(t,n){o.rotation.set(0,t.k*20,0);o.position.set(t.x,t.y+7.4*t.s,t.z);o.scale.set(1.35*t.s,3.3*t.s,1.35*t.s);o.updateMatrix();cap.setMatrixAt(n,o.matrix);});cap.frustumCulled=false;hole.add(cap);}
  /* 나무 밑 그림자 */
  var sh=new T.InstancedMesh(new T.CircleGeometry(1,12),bas({color:"#000",transparent:true,opacity:.2,depthWrite:false}),nT);
  C.trees.forEach(function(t,n){var g=C.grad(t.x,t.z);o.position.set(t.x+.8,C.h(t.x,t.z)+.12,t.z+.5);o.rotation.set(0,0,0);o.up.set(0,1,0);var nv=new T.Vector3(-g[0],1,-g[1]).normalize();o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),nv);o.scale.setScalar(2.4*t.s);o.updateMatrix();sh.setMatrixAt(n,o.matrix);});
  sh.frustumCulled=false;hole.add(sh);o.quaternion.set(0,0,0,1);
  /* 경계 말뚝 */
  var pts=[],v;for(v=C.z0+3;v<C.z1-3;v+=16){pts.push([C.x0+3,v],[C.x1-3,v]);}for(v=C.x0+3;v<C.x1-3;v+=16)pts.push([v,C.z0+3],[v,C.z1-3]);
  pts=pts.filter(function(p){return C.h(p[0],p[1])>.2;});
  var sk2=new T.InstancedMesh(new T.CylinderGeometry(.06,.06,1.1,6),lam({color:"#fff"}),pts.length);pts.forEach(function(p,n){o.position.set(p[0],C.h(p[0],p[1])+.5,p[1]);o.rotation.set(0,0,0);o.scale.setScalar(1);o.updateMatrix();sk2.setMatrixAt(n,o.matrix);});sk2.frustumCulled=false;hole.add(sk2);
  /* 티 표시 */
  [-2.6,2.6].forEach(function(xx){var m=new T.Mesh(new T.SphereGeometry(.16,12,8),lam({color:"#f2b63c"}));m.position.set(xx,C.h(xx,-.4)+.14,-.4);hole.add(m);});
  decor(o);dcProps();mkCup(cupR);
  flag=new T.Group();var pole=new T.Mesh(new T.CylinderGeometry(.018,.018,2.4,8),lam({color:"#fafafa"}));pole.position.y=1.2;pole.scale.y=1.1;
  var fs=new T.Shape();fs.moveTo(0,0);fs.lineTo(.75,-.24);fs.lineTo(0,-.5);var fl=new T.Mesh(new T.ShapeGeometry(fs),bas({color:"#e8402f",side:T.DoubleSide}));fl.position.y=2.38;
  var py=C.h(C.pin.x,C.pin.z);
  flag.add(pole,fl);flag.position.set(C.pin.x,py,C.pin.z);flag.rotation.y=-Math.atan2(wind[1],wind[0]);hole.add(flag);
  hole.traverse(function(m){if(m!==flag){m.updateMatrix();m.matrixAutoUpdate=false;}});
}
/* 홀마다 다른 볼거리(공과 부딪히지 않음) */
function dcProps(){
  var rocks=[];
  (C.d.dc||[]).forEach(function(q){
    var g=new T.Group(),y=C.h(q[1],q[2]);
    function ad(geo,c,x2,y2,z2){var m=new T.Mesh(geo,lam({color:c,flatShading:true}));m.position.set(x2||0,y2||0,z2||0);g.add(m);return m;}
    if(hole.userData.aaa&&AA.A.prop[q[0]]){var pm=AA.prop(q[0]);pm.position.set(q[1],y,q[2]);pm.rotation.y=q[1]>0?-.7:.7;hole.add(pm);
      if(q[0]==="mill"){var bl2=AA.prop("m_mill_blades"),h2=new T.Group();h2.position.copy(pm.position);h2.rotation.y=pm.rotation.y;bl2.position.set(0,8.6,2.9);h2.add(bl2);hole.add(h2);hole.userData.spin=bl2;}
      return;}
    if(q[0]==="mill"){ad(new T.CylinderGeometry(1.9,2.8,9,8),"#efe6d2",0,4.5,0);ad(new T.ConeGeometry(2.3,2.6,8),"#b5523a",0,10.2,0);ad(new T.BoxGeometry(1,2,.2),"#6b4a30",0,1.2,2.6);var bl=new T.Group();bl.position.set(0,8.6,2.6);bl.rotation.z=.5;for(var n=0;n<4;n++){var w=new T.Mesh(new T.BoxGeometry(1,5.2,.12),lam({color:"#fbf6ea"}));w.position.set(Math.sin(n*1.571)*3,Math.cos(n*1.571)*3,0);w.rotation.z=-n*1.571;bl.add(w);}g.add(bl);}
    else if(q[0]==="light"){for(var n2=0;n2<4;n2++)ad(new T.CylinderGeometry(1.7-n2*.2,1.9-n2*.2,3,12),n2%2?"#d9493a":"#faf7f0",0,1.5+n2*3,0);ad(new T.CylinderGeometry(1.5,1.5,.3,12),"#3a4048",0,12.1,0);ad(new T.CylinderGeometry(.8,.8,1.4,10),"#ffe9a0",0,12.9,0);ad(new T.ConeGeometry(1.2,1.1,10),"#d9493a",0,14.1,0);}
    else if(hole.userData.aaa){[[0,0,2.4,"a"],[2.3,.9,1.5,"b"],[-1.9,-1.1,1.8,"c"]].forEach(function(r2,n3){rocks.push({n:r2[3],x:q[1]+r2[0],y:Math.max(-.5,C.h(q[1]+r2[0],q[2]+r2[1])-.2),z:q[2]+r2[1],s:r2[2],rot:q[1]+n3*2.1});});return;}
    else{y=-.4;[[0,0,2.2],[2.1,.8,1.4],[-1.7,-1,1.6]].forEach(function(r2){var m=ad(new T.DodecahedronGeometry(r2[2]),"#8a8f8c",r2[0],.2,r2[1]);m.scale.y=.8;});}
    g.position.set(q[1],y,q[2]);g.rotation.y=q[1]>0?-.7:.7;hole.add(g);
  });
  if(rocks.length)["a","b","c"].forEach(function(n){AA.scatter(hole,"rock_"+n,AA.plain("rock",{map:AA.A.tex.stone,vertexColors:true}),rocks.filter(function(r2){return r2.n===n;}));});
}
/* 홀컵 */
function mkCup(cupR){
  var i,py=C.h(C.pin.x,C.pin.z),gr=C.grad(C.pin.x,C.pin.z),nv=new T.Vector3(-gr[0],1,-gr[1]).normalize();
  cup=new T.Group();
  /* 테두리, 안쪽 벽(위는 밝고 아래는 어둡게), 바닥 */
  var rim=new T.Mesh(new T.RingGeometry(cupR*.985,cupR*1.16,40),bas({color:"#f4f4ee",polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4})),dp=cupR*1.9,wg=new T.CylinderGeometry(cupR,cupR,dp,32,1,true),wc=[],wp=wg.attributes.position;
  for(i=0;i<wp.count;i++){var lt=wp.getY(i)>0?.82:.2;wc.push(lt,lt*.98,lt*.92);}
  wg.setAttribute("color",new T.Float32BufferAttribute(wc,3));wg.rotateX(Math.PI/2);wg.translate(0,0,-dp/2);
  var wall=new T.Mesh(wg,bas({vertexColors:true,side:T.BackSide})),bot=new T.Mesh(new T.CircleGeometry(cupR,28),bas({color:"#1b1d19"}));bot.position.z=-dp;
  rim.renderOrder=1;cup.add(rim,wall,bot);cup.position.set(C.pin.x,py+.006-(soft3d?.02:0),C.pin.z);cup.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),nv);hole.add(cup);
}
/* ── 공과 궤적 ── */
var TN=70,tv1=null,tv2=null,tcl=null;
function mkBall(){
  var b={m:new T.Mesh(new T.SphereGeometry(.05,28,20),new T.MeshStandardMaterial({roughness:.35})),ring:new T.Mesh(new T.RingGeometry(.1,.14,28),bas({transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3})),sim:null,tr:[],fade:0,look:"",col:"",x:0,y:0,z:0,hide:false};
  b.ring.rotation.x=-Math.PI/2;
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(TN*6),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array(TN*8),4));g.setAttribute("uv",new T.BufferAttribute(new Float32Array(TN*4),2));
  var ix=[];for(var i=0;i<TN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
  b.line=new T.Mesh(g,bas({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,forceSinglePass:true}));b.line.frustumCulled=false;b.line.visible=false;
  b.sh=new T.Mesh(new T.CircleGeometry(.09,16),bas({color:"#000",transparent:true,opacity:.4,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));b.sh.rotation.x=-Math.PI/2;
  scene.add(b.m,b.ring,b.line,b.sh);return b;
}
function ballTex(d){var c=canvas(128,64),x=c.getContext("2d");x.fillStyle=d.a;x.fillRect(0,0,128,64);if(d.b){x.fillStyle=d.b;x.fillRect(0,22,128,9);x.fillRect(0,38,128,4);x.fillRect(20,0,10,64);}var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;return t;}
function dress(b,l,color){
  var k=BALLS[l&&l.ball]?l.ball:"classic",t=TRAILS[l&&l.trail]?l.trail:"classic",s=k+t+(l&&l.club||"")+color;if(b.look===s)return;b.look=s;
  var d=BALLS[k],m=b.m.material;m.map=ballTex(d);
  if(AA&&AA.ok&&!m.normalMap){m.normalMap=AA.A.tex.ball;m.normalScale.set(.9,.9);m.envMapIntensity=.55;b.m.receiveShadow=true;}m.metalness=d.metal||0;m.emissive.set(d.glow||"#000");m.emissiveMap=null;m.needsUpdate=true;b.line.material.map=null;b.line.material.needsUpdate=true;
  file("ball/"+k+".webp",function(x){if(b.look!==s)return;x.wrapS=T.RepeatWrapping;m.map=x;m.metalness=Math.min(m.metalness,.15);m.needsUpdate=true;dirty=true;});
  if(k==="ember")file("ball/ember-glow.webp",function(x){if(b.look!==s)return;m.emissiveMap=x;m.emissive.set("#ffffff");m.needsUpdate=true;});
  file("trail/"+t+".webp",function(x){if(b.look!==s)return;b.line.material.map=x;b.line.material.needsUpdate=true;});
  if(b.kind!==k){
    b.kind=k;SK.patch(m,k);m.needsUpdate=true;
    if(b.acc){scene.remove(b.acc);b.acc.traverse(function(x){if(x.geometry)x.geometry.dispose();if(x.material)x.material.dispose();});}
    b.acc=SK.acc(k);if(b.acc){scene.add(b.acc);b.acc.userData.anim(0);}
  }
  b.ring.material.color.set(color);b.tc=TRAILS[t].map(col);b.club=CLUBS[l&&l.club]?l.club:"classic";dirty=true;
}
function drawTrail(b){
  var n=b.tr.length,L=b.line;L.visible=n>1&&b.fade<1;if(!L.visible)return;
  L.geometry.setDrawRange(0,(n-1)*6);
  var pic=!!L.material.map,ua=L.geometry.attributes.uv,pa=L.geometry.attributes.position,ca=L.geometry.attributes.color,d=tv1||(tv1=new T.Vector3()),c=tv2||(tv2=new T.Vector3()),q=tcl||(tcl=new T.Color());
  for(var i=0;i<n;i++){
    var j=Math.min(i,n-1),p=b.tr[j],p2=b.tr[Math.min(n-1,j+1)],p0=b.tr[Math.max(0,j-1)];
    d.subVectors(p2,p0);c.subVectors(cam.position,p);var w=clamp(c.length()*.0075,.02,1);d.cross(c).normalize().multiplyScalar(w*(.25+.75*j/n));
    pa.setXYZ(i*2,p.x+d.x,p.y+d.y,p.z+d.z);pa.setXYZ(i*2+1,p.x-d.x,p.y-d.y,p.z-d.z);
    var u=n>1?j/(n-1)*(b.tc.length-1):0,f=Math.floor(u);q.copy(b.tc[f]).lerp(b.tc[Math.min(b.tc.length-1,f+1)],u-f);
    if(pic)q.set(1,1,1);
    ua.setXY(i*2,1-j/(n-1),0);ua.setXY(i*2+1,1-j/(n-1),1);
    var al=pic?.85*(1-b.fade):.75*(j/n)*(1-b.fade);ca.setXYZW(i*2,q.r,q.g,q.b,al);ca.setXYZW(i*2+1,q.r,q.g,q.b,al);
  }
  pa.needsUpdate=ca.needsUpdate=ua.needsUpdate=true;
}
function placeBall(b){
  var d=Math.hypot(cam.position.x-b.x,cam.position.y-b.y,cam.position.z-b.z),k=Math.max(GV.big?2:1,Math.min(d*.05,6)),sunk=!!(b.sim&&b.sim.s.sunk);
  if(sunk)k=GV.big?2:1;
  b.m.position.set(b.x,b.y+.045*k,b.z);b.m.scale.setScalar(k);
  var h=C?C.h(b.x,b.z):0;b.sh.position.set(b.x,Math.max(h,0)+.015,b.z);b.sh.scale.setScalar(k);
  b.ring.position.set(b.x,Math.max(h,0)+.02,b.z);b.ring.scale.setScalar(k);
  if(b.acc){b.acc.visible=!b.hide;b.acc.position.copy(b.m.position);b.acc.scale.setScalar(k);}
  b.m.visible=!b.hide;b.sh.visible=!b.hide&&!sunk;b.ring.visible=!b.hide&&!b.sim;
  if(GV.big){var hot=aim.hit!=null&&balls[aim.hit]===b;b.ring.material.color.set(hot?"#ff4a3a":b.col);if(hot)b.ring.scale.setScalar(k*1.35);}
}
/* ── 부드럽게 퍼지는 알갱이(깜빡임 없음) ── */
function puff(x,y,z,color,n,sp,size){
  for(var i=0;i<n;i++){
    var s=null;for(var j=0;j<puffs.length;j++)if(!puffs[j].visible){s=puffs[j];break;}
    if(!s){if(puffs.length>=48)return;s=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false}));scene.add(s);puffs.push(s);}
    var a=i/n*6.283;s.visible=true;s.material.color.set(color);s.position.set(x,y+.05,z);s.userData={t:0,v:[Math.cos(a)*sp,sp*(.9+Math.random()*.8),Math.sin(a)*sp],size:size};
  }
}
function stepPuffs(dt){puffs.forEach(function(s){if(!s.visible)return;var u=s.userData;u.t+=dt;if(u.t>.8){s.visible=false;dirty=true;return;}s.position.x+=u.v[0]*dt;s.position.y+=u.v[1]*dt;s.position.z+=u.v[2]*dt;u.v[1]-=5*dt;s.material.opacity=.28*(1-u.t/.8);s.scale.setScalar(u.size*(1+u.t));dirty=true;});}
/* ── 채마다 다른 타격 이펙트: 잎·물방울·눈송이·깃털이 천천히 흩날리고, 바닥에 옅은 고리가 퍼짐 ── */
var bits=[],rings=[];
function burst(kind,x,y,z,putt){
  var f=SK.FX[kind]||SK.FX.classic,n=Math.ceil(f.n*(putt?.5:1)*(soft3d?.5:1)),i,j,s;
  for(i=0;i<n;i++){
    for(s=null,j=0;j<bits.length;j++)if(!bits[j].visible){s=bits[j];break;}
    if(!s){if(bits.length>=40)break;s=new T.Sprite(new T.SpriteMaterial({map:SK.pic(f.p),transparent:true,depthWrite:false}));scene.add(s);bits.push(s);}
    var a=i/n*6.283+Math.random()*.4,o=f.out*(putt?.5:1)*(.6+Math.random()*.7);
    if(s.material.map!==SK.pic(f.p)){s.material.map=SK.pic(f.p);}
    s.material.color.set(f.c[i%f.c.length]);s.material.opacity=0;s.visible=true;s.position.set(x,y+.08,z);
    s.userData={t:0,d:1.3+Math.random()*.6,vx:Math.cos(a)*o,vz:Math.sin(a)*o,vy:f.up*(putt?.6:1)*(.6+Math.random()*.6),f:f,ph:Math.random()*6.3,rot:(Math.random()-.5)*2.4,sz:f.sz*(.75+Math.random()*.5),x:x,z:z,fl:C.h(x,z)};
  }
  if(f.ring){
    for(s=null,j=0;j<rings.length;j++)if(!rings[j].visible){s=rings[j];break;}
    if(!s){s=new T.Mesh(new T.RingGeometry(.86,1,48),bas({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));s.rotation.x=-Math.PI/2;scene.add(s);rings.push(s);}
    s.visible=true;s.material.color.set(f.arc[0]);s.position.set(x,C.h(x,z)+.04,z);s.userData={t:0,r:putt?.45:.95};
  }
}
function stepBits(dt){
  bits.forEach(function(s){
    if(!s.visible)return;var u=s.userData,f=u.f;u.t+=dt;var k=u.t/u.d;dirty=true;if(k>=1){s.visible=false;return;}
    var dr=Math.exp(-dt*1.4);u.vx*=dr;u.vz*=dr;u.vy=u.vy*Math.exp(-dt*1.1)-f.g*dt;
    if(f.spin){var c=Math.cos(f.spin*dt),q=Math.sin(f.spin*dt),rx=s.position.x-u.x,rz=s.position.z-u.z;s.position.x=u.x+rx*c-rz*q;s.position.z=u.z+rx*q+rz*c;}
    s.position.x+=(u.vx+Math.sin(u.t*3+u.ph)*f.sw)*dt;s.position.z+=(u.vz+Math.cos(u.t*2.6+u.ph)*f.sw)*dt;s.position.y=Math.max(u.fl+.03,s.position.y+u.vy*dt);
    s.material.rotation=u.ph+u.rot*u.t;s.material.opacity=.8*Math.min(1,k/.12)*Math.min(1,(1-k)/.45);s.scale.setScalar(u.sz);
  });
  rings.forEach(function(s){if(!s.visible)return;var u=s.userData;u.t+=dt;var k=u.t/.9;dirty=true;if(k>=1){s.visible=false;return;}s.scale.setScalar(.12+u.r*(1-(1-k)*(1-k)));s.material.opacity=.38*Math.min(1,k/.15)*(1-k);});
}
/* 휘두른 자국: 채 머리가 지나간 길에 옅은 부채꼴 */
var AN=22,arc=null;
function arcStart(){
  if(soft3d) return;
  if(!arc){
    var g=new T.BufferGeometry(),ix=[];g.setAttribute("position",new T.BufferAttribute(new Float32Array(AN*6),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array(AN*8),4));
    for(var i=0;i<AN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
    arc=new T.Mesh(g,bas({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false,forceSinglePass:true}));arc.frustumCulled=false;scene.add(arc);
  }
  arc.userData={p:[],fade:0};arc.visible=true;
}
function arcStep(dt,r0,r1){
  if(!arc||!arc.visible) return;
  var u=arc.userData,i,n,d;
  if(r0!=null&&club){
    var pv=club.userData.pv,arm=pv.children[0];
    for(i=1;i<=2;i++){pv.rotation.x=r0+(r1-r0)*i/2;club.updateMatrixWorld(true);u.p.push([arm.localToWorld(new T.Vector3(.03,-1.02,0)),arm.localToWorld(new T.Vector3(.01,-.6,0))]);if(u.p.length>AN)u.p.shift();}
    u.kind=SK.FX[club.userData.kind]||SK.FX.classic;
  }else{u.fade+=dt/.55;if(u.fade>=1){arc.visible=false;dirty=true;return;}}
  n=u.p.length;if(n<2||!u.kind)return;
  var pa=arc.geometry.attributes.position,ca=arc.geometry.attributes.color,c0=col(u.kind.arc[0]),c1=col(u.kind.arc[1]);
  for(i=0;i<n;i++){d=u.p[i];pa.setXYZ(i*2,d[0].x,d[0].y,d[0].z);pa.setXYZ(i*2+1,d[1].x,d[1].y,d[1].z);var al=.5*(i/(n-1))*(1-u.fade);ca.setXYZW(i*2,c0.r,c0.g,c0.b,al);ca.setXYZW(i*2+1,c1.r,c1.g,c1.b,0);}
  pa.needsUpdate=ca.needsUpdate=true;arc.geometry.setDrawRange(0,(n-1)*6);dirty=true;
}
/* 그림 효과: 한 번 나타났다 부드럽게 사라짐(깜빡임 없음). n 칸짜리 그림이면 차례로 넘김 */
var fxs=[];
function fx(path,x,y,z,size,dur,op,n,grow){
  file(path,function(t){
    if(!C) return;
    if(n>1){var src=t;t=src.userData.cp;if(!t){t=src.userData.cp=src.clone();t.userData={};t.repeat.set(1/n,1);}}
    var s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,opacity:0,depthWrite:false,fog:false}));s.position.set(x,y,z);scene.add(s);
    fxs.push({s:s,t:0,d:dur,op:op,n:n||1,size:size,grow:grow||0});
  });
}
function stepFx(dt){
  for(var i=fxs.length-1;i>=0;i--){
    var f=fxs[i],u;f.t+=dt;u=f.t/f.d;dirty=true;
    if(u>=1){scene.remove(f.s);f.s.material.dispose();fxs.splice(i,1);continue;}
    if(f.n>1)f.s.material.map.offset.x=Math.min(f.n-1,Math.floor(u*f.n))/f.n;
    f.s.material.opacity=f.op*Math.min(1,u/.15)*Math.min(1,(1-u)/.5);f.s.scale.setScalar(f.size*(1+f.grow*u));
  }
}
/* ── 채 ── */
var clubs={};
function buildClub(k,putt,ci){
  var pn=AA&&AA.ok&&!CLUBS[k]||AA&&AA.ok&&k==="classic"?(putt?"club_putter":ci!=null&&ci>=2?"club_iron":"club_driver"):"";if(pn&&!AA.A.prop[pn])pn="";
  var id=k+(putt?1:0)+(GV.big?"b":"")+pn;if(club&&club.userData.id===id)return;
  if(club)club.visible=false;
  if(clubs[id]){club=clubs[id];return;}
  var d=CLUBS[k]||CLUBS.classic,g=new T.Group(),pv=new T.Group();g.userData={id:id,pv:pv};
  var L=1.02,lean=.36,sh=new T.Mesh(new T.CylinderGeometry(.009,.011,L,8),new T.MeshStandardMaterial({color:d.sh,metalness:.5,roughness:.35})),gr=new T.Mesh(new T.CylinderGeometry(.02,.016,.3,8),lam({color:d.gr})),hm=new T.MeshStandardMaterial({color:d.hd,metalness:.45,roughness:.35,flatShading:k==="ice"}),made=SK.club(k,putt,hm,L),hd=made.head;
  if(pn){hd=AA.prop(pn,"metal");if(GV.big)hd.scale.setScalar(1.25);}
  [[sh,"shaft"],[gr,"grip"],[{material:hm},"head"]].forEach(function(q){file("club/"+(CLUBS[k]?k:"classic")+"-"+q[1]+".webp",function(t){q[0].material.map=t;q[0].material.color.set("#fff");if(q[0].material.metalness)q[0].material.metalness=.25;q[0].material.needsUpdate=true;dirty=true;});});
  var arm=new T.Group();arm.rotation.z=lean;sh.position.y=-L/2;gr.position.y=-.12;hd.position.set(.03,-L,0);hd.rotation.z=-lean;arm.add(sh,gr,hd,made.deco);pv.add(arm);g.userData.anim=made.anim;g.userData.kind=CLUBS[k]?k:"classic";if(made.anim)made.anim(0);
  /* 손잡이는 공의 왼쪽 위, 머리는 공 바로 뒤 */
  pv.position.set(-Math.sin(lean)*L-.03,Math.cos(lean)*L+.05,GV.big?.18:.13);g.add(pv);scene.add(g);club=clubs[id]=g;
}
function keep(t){t.px=t.x;t.py=t.y;t.pz=t.z;}
function mid(a,b,f){return a==null?b:a+(b-a)*f;}
/* ── 카메라 ── */
function ballAng(i){var b=balls[i];if(!b)return 0;return i===GV.me&&aim.on?aim.ang:P.angTo(b,C.pin);}
function camWant(){
  var b=balls[vp]||{x:0,y:C.h(0,0),z:0},p=new T.Vector3(),l=new T.Vector3(),a,s=b.sim;
  if(s){
    a=s.s.a;var putt=s.s.putt,dd=putt?2.7:11,uu=putt?1.25:4;
    if(s.s.sunk){dd=1.25;uu=1.5;}
    if(!putt&&!s.s.sunk){var sp=Math.hypot(s.s.vx,s.s.vz);if(sp>2)s.ca=Math.atan2(s.s.vx,-s.s.vz);if(s.ca!=null)a=s.ca;if(!s.s.air&&sp<5)dd=8;}
    p.set(b.x-Math.sin(a)*dd,b.y+uu,b.z+Math.cos(a)*dd);p.y=Math.max(p.y,C.h(p.x,p.z)+1);l.set(b.x+Math.sin(a)*(putt?1.5:6),b.y+(putt?.1:.6),b.z-Math.cos(a)*(putt?1.5:6));
  }else if(GV.close){   /* 꾸미기: 공과 채를 가까이서 */
    var f=GV.close==='club'?1.3:.4;p.set(b.x+f*.95,b.y+f*.62,b.z+f*.75);l.set(b.x-(f>1?.12:0),b.y+(f>1?.3:.06),b.z);
  }else{
    a=ballAng(vp);var gr=C.surf(b.x,b.z)===K.GREEN,d=gr?3:5.2,u=gr?1.35:1.9;
    p.set(b.x-Math.sin(a)*d,0,b.z+Math.cos(a)*d);p.y=Math.max(b.y+u,C.h(p.x,p.z)+.9);
    l.set(b.x+Math.sin(a)*12,b.y+(gr?-.35:.75),b.z-Math.cos(a)*12);
    if(!gr){var t=P.target(C,b);l.y=Math.max(l.y,Math.min(b.y+2.2,b.y+.75+(C.h(t.x,t.z)-b.y)*.1));}
  }
  return [p,l];
}
function stepCam(dt){
  if(!C) return;
  var w=camWant(),s=balls[vp]&&balls[vp].sim;
  if(snap||!camP){camP=w[0].clone();camL=w[1].clone();snap=false;dirty=true;}
  else{
    var kp=1-Math.exp(-dt*(s?3.2:aim.mode==="turn"?30:4.5)),kl=1-Math.exp(-dt*(s?7:aim.mode==="turn"?30:6));
    if(camP.distanceToSquared(w[0])>1e-5||camL.distanceToSquared(w[1])>1e-5)dirty=true;
    camP.lerp(w[0],kp);camL.lerp(w[1],kl);
    var fl=C.h(camP.x,camP.z)+.7;if(camP.y<fl)camP.y=fl;
  }
  cam.position.copy(camP);cam.lookAt(camL);
}
/* ── 그린 경사 표시: 퍼터를 잡으면 공과 깃발 둘레의 그린에 작은 화살표가 내리막 쪽으로 천천히 흐름 ──
   흰색 = 거의 평평, 노랑 = 조금 기움, 주황 = 많이 기움. 기울수록 빨리 흐름. 움직임 줄이기면 멈춘 화살표만. 공 움직임에는 영향 없음 */
var slope=null,slGeo=null,slMat=null,slKey="",slT=0,slO=null;
function slopeBuild(b){
  if(slope){scene.remove(slope);slope.dispose();slope=null;}
  var mx=(b.x+C.pin.x)/2,mz=(b.z+C.pin.z)/2,d=Math.hypot(b.x-C.pin.x,b.z-C.pin.z),R=Math.min(15,Math.max(4.5,d*.6+3)),sp=Math.max(.75,Math.sqrt(3.14*R*R/(lite||soft3d?200:420))),L=[],x,z,g,m,r=K.rng(977+C.i);
  for(x=mx-R;x<=mx+R;x+=sp)for(z=mz-R;z<=mz+R;z+=sp){
    if(Math.hypot(x-mx,z-mz)>R||C.surf(x,z)!==K.GREEN||Math.hypot(x-C.pin.x,z-C.pin.z)<.35||Math.hypot(x-b.x,z-b.z)<.3)continue;
    g=C.grad(x,z);m=Math.hypot(g[0],g[1]);L.push({x:x,z:z,dx:m>1e-5?-g[0]/m:0,dz:m>1e-5?-g[1]/m:1,m:m,ph:r()});
  }
  if(!L.length)return;
  if(!slGeo){slGeo=new T.BufferGeometry();slGeo.setAttribute("position",new T.BufferAttribute(new Float32Array([0,0,.17,-.075,0,-.09,0,0,-.035,0,0,.17,0,0,-.035,.075,0,-.09]),3));slGeo.userData.keep=1;
    slMat=bas({transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});slMat.userData.keep=1;slO=new T.Object3D();}
  slope=new T.InstancedMesh(slGeo,slMat,L.length);slope.frustumCulled=false;slope.renderOrder=2;slope.userData={L:L,sp:sp};
  var c=new T.Color();L.forEach(function(q,i){slope.setColorAt(i,c.set(q.m<.01?"#ffffff":q.m<.025?"#ffe27a":"#ff9d5c"));});
  scene.add(slope);slopePose(0);
}
function slopePose(t){
  var L=slope.userData.L,sp=slope.userData.sp,i,q,f,off,x,z,k;
  for(i=0;i<L.length;i++){q=L[i];
    if(q.m<.004){off=0;k=.45;}
    else if(calm){off=0;k=1+Math.min(1,q.m*22);}
    else{f=(t*(.22+Math.min(.08,q.m)*7)+q.ph)%1;off=(f-.5)*sp*.85;k=(1+Math.min(1,q.m*22))*Math.sin(Math.PI*f);}
    x=q.x+q.dx*off;z=q.z+q.dz*off;slO.position.set(x,C.h(x,z)+.035,z);slO.rotation.set(0,Math.atan2(q.dx,q.dz),0);slO.scale.setScalar(Math.max(.001,k));slO.updateMatrix();slope.setMatrixAt(i,slO.matrix);
  }
  slope.instanceMatrix.needsUpdate=true;
}
function slopeSync(now){
  var b=balls[GV.me],on=!!(aim.on&&C&&b&&!b.sim&&!b.hide&&vp===GV.me&&aim.club>=P.PUTT&&!GV.close);
  if(!on){if(slope&&slope.visible){slope.visible=false;dirty=true;}return;}
  var key=C.i+":"+C.pin.x+":"+C.pin.z+":"+b.x.toFixed(1)+":"+b.z.toFixed(1);
  if(key!==slKey){slKey=key;slopeBuild(b);dirty=true;}
  if(!slope)return;
  if(!slope.visible){slope.visible=true;dirty=true;}
  if(!calm&&!document.hidden&&now-slT>40){slT=now;slopePose(now/1000);dirty=true;}
}
/* ── 조준 안내: 바람을 뺀 예상 길 ── */
function guide(){
  var show=aim.on&&C&&balls[GV.me]&&!balls[GV.me].sim&&vp===GV.me;
  dots.visible=show&&!GV.close;ring.visible=false;
  var hideC=GV.close==="ball"||GV.close==="trail";   /* 상점에서 공을 볼 때는 채를 치움 */
  if(club){club.visible=(show&&!hideC)||swing>0;}
  if(!show){if(aim.hit!=null){aim.hit=null;dots.material.color.set("#ffffff");if(GV.onAim)GV.onAim(null);}return;}
  var b=balls[GV.me],putt=aim.club>=P.PUTT,d=Math.hypot(b.x-C.pin.x,b.z-C.pin.z),pw=aim.mode==="pull"?Math.max(.02,aim.p):putt?Math.min(1,(d+.3)/P.CLUBS[aim.club].r):1;
  var s=P.start(C,b,P.clampIn({c:aim.club,a:aim.ang,p:pw,k:0}),[0,0,wind[2]|0]),pts=[],n=0,last=0,x0=s.x,z0=s.z,y=C.h(s.x,s.z);
  s.quick=true;   /* 안내선은 '물에 빠지면 어디서 치나' 계산을 건너뜁니다 */
  var hit=null;
  if(GV.big){
    s=P.startBump(C,b,P.clampIn({c:aim.club,a:aim.ang,p:pw,k:0}),[0,0,wind[2]|0],GV.targets||[]);s.quick=true;
    while(!s.done&&n++<3600&&pts.length<480){
      P.stepBump(s);
      if(s.land||putt?Math.hypot(s.x-x0,s.z-z0)>(putt?.16:.7):s.t-last>.09){pts.push(s.x,s.y+(putt?.03:.06),s.z);last=s.t;x0=s.x;z0=s.z;}
      if(s.grp.bodies.length>1){hit=s.grp.bodies[1].pi;pts.push(s.x,s.y+.06,s.z);break;}
    }
  }else while(!s.done&&n++<3600){P.step(s);if(putt?Math.hypot(s.x-x0,s.z-z0)>.16:s.t-last>.09){pts.push(s.x,s.y+(putt?.03:.05),s.z);last=s.t;x0=s.x;z0=s.z;}if(!putt&&s.land)break;if(pts.length>260)break;}
  var m=pts.length/3;if(putt&&!GV.big)m=Math.max(3,Math.ceil(m*.55));m=Math.min(m,GV.big?160:90,pts.length/3);
  if(hit!==aim.hit){aim.hit=hit;dots.material.color.set(hit!=null?"#ff5a48":"#ffffff");if(GV.onAim)GV.onAim(hit);}
  var pa=dots.geometry.attributes.position;for(var i=0;i<m*3;i++)pa.array[i]=pts[i];pa.needsUpdate=true;dots.geometry.setDrawRange(0,m);
  aim.land=s.land;
  /* 바람 없이 쳤을 때 처음 떨어지는 곳이 물이면 경고(노란 테두리 원 + 느낌표) */
  aim.water=!putt&&!!s.land&&C.surf(s.land.x,s.land.z)===K.WATER;
  if(!putt&&s.land){var q=s.land,h=Math.max(0,C.h(q.x,q.z)),g=C.grad(q.x,q.z);ring.visible=!GV.close;ring.position.set(q.x,h+.25,q.z);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(-g[0],1,-g[1]).normalize());ring.scale.setScalar(clamp(Math.hypot(q.x-b.x,q.z-b.z)*.02,.6,3.6));}
  /* 채 자세 */
  buildClub(b.club||"classic",putt,aim.club);club.visible=!hideC||swing>0;club.position.set(b.x,b.y,b.z);club.rotation.y=-aim.ang;
  if(!swing)club.userData.pv.rotation.x=-(aim.mode==="pull"?aim.p*(putt?.55:2.1):0);
  dirty=true;GV.mapDirty=true;
}
/* ── 조작: 옆으로 끌면 방향, 아래로 당겼다 놓으면 침. 놓는 순간 바늘이 가운데면 똑바로 ── */
function down(e){
  if(e.button) return;                                   /* 왼쪽 단추·손가락만 */
  if(!aim.on||aim.pid!=null||!balls[GV.me]||balls[GV.me].sim||balls[GV.me].ext) return;
  aim.pid=e.pointerId;aim.x0=e.clientX;aim.y0=e.clientY;aim.mode="";aim.lx=e.clientX;
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();
}
function move(e){
  if(aim.pid==null||e.pointerId!==aim.pid) return;
  if(e.pointerType==="mouse"&&e.buttons&2){cancel(e);return;}   /* 당기는 중 오른쪽 단추 = 취소 */
  var dx=e.clientX-aim.x0,dy=e.clientY-aim.y0;
  if(!aim.mode){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;aim.mode=dy>Math.abs(dx)?"pull":"turn";aim.lx=e.clientX;aim.y0=e.clientY;aim.t0=performance.now();aim.p=0;}
  if(aim.mode==="turn"){var f=e.shiftKey?.2:1;aim.ang+=(e.clientX-aim.lx)*(aim.club>=P.PUTT?.0009:.0019)*f;aim.lx=e.clientX;aim.re=true;}
  else{aim.p=clamp((e.clientY-aim.y0)/Math.min(H*.28,260),0,1);aim.re=true;}
}
function up(e){
  if(aim.pid==null||e.pointerId!==aim.pid) return;
  move(e);if(aim.pid==null) return;
  var m=aim.mode;aim.pid=null;
  if(m==="pull"){
    needle(performance.now());var p=aim.p,k=aim.k;aim.mode="";aim.p=0;pull(false);
    if(aim.on&&p>=.06&&aim.cb)aim.cb(P.clampIn({c:aim.club,a:aim.ang,p:p,k:Math.abs(k)<.07?0:k}));
  }
  aim.mode="";guide();
}
function cancel(e){if(aim.pid!=null&&e.pointerId===aim.pid){aim.pid=null;aim.mode="";aim.p=0;pull(false);guide();}}
function needle(now){var w=aim.club>=P.PUTT?2.7:3+1.8*aim.p;aim.ph=(aim.ph||0)+w*Math.min(.05,(now-(aim.nt||now))/1000);aim.nt=now;aim.k=-Math.cos(aim.ph);}
function pull(on){if(!on){aim.ph=0;aim.nt=0;}if(GV.onPull)GV.onPull(on,aim.p,aim.k);}
/* ── 한 장면 ── */
function ev(n,i){if(GV.onEvent)GV.onEvent(n,i);}
var EVC={sand:["#ecdcaa",9,1.4,.5],splash:["#e6f7ff",12,2.6,.8],tree:["#6a8a3a",8,1.2,.7],bounce:null,hole:["#fff2c0",10,.9,.22]};
function stepBall(b,i,dt){
  if(b.sim){
    var S=b.sim,s=S.s,n;
    S.acc+=dt*S.rate;
    var gp=s.grp;
    while(S.acc>=P.DT&&!(gp?gp.done:s.done)){S.acc-=P.DT;if(gp)gp.bodies.forEach(keep);else keep(s);if(gp)P.stepBump(s);else P.step(s);}
    var fr=(gp?gp.done:s.done)?1:clamp(S.acc/P.DT,0,1);
    if(gp)gp.bodies.forEach(function(t,n){
      if(!n)return;var q=balls[t.pi];if(!q||q.sim===S)return;
      /* 날아가던 공이 맞음: 원래 가던 길을 멈추고 튕겨 나감 */
      if(q.sim){var os=q.sim;if(q.ext!==S){q.ext=S;q.tr=[];q.fade=0;}q.sim=null;balls.forEach(function(z){if(z.ext===os)z.ext=null;});if(os.cb)os.cb();}
      if(!q.ext){q.ext=S;q.tr=[];q.fade=0;}
      q.x=mid(t.px,t.x,t.done?1:fr);q.y=Math.max(mid(t.py,t.y,t.done?1:fr),t.sunk?-9:0);q.z=mid(t.pz,t.z,t.done?1:fr);
      if(!t.done){q.tt=(q.tt||0)+dt;if(q.tt>.03){q.tt=0;q.tr.push(new T.Vector3(q.x,q.y+.1,q.z));if(q.tr.length>TN)q.tr.shift();}}
      while(t.ev.length){var e2=t.ev.shift();if(EVC[e2])puff(q.x,q.y,q.z,EVC[e2][0],EVC[e2][1],EVC[e2][2],EVC[e2][3]);ev(e2,i);}
    });
    /* 계산 칸 사이를 이어서 부드럽게 */
    b.x=mid(S.s.px,s.x,s.done?1:fr);b.z=mid(s.pz,s.z,s.done?1:fr);b.y=Math.max(mid(s.py,s.y,s.done?1:fr),s.C.h(s.x,s.z)<0?0:-99);
    var sp=Math.hypot(s.vx,s.vz)*dt*S.rate;b.m.rotation.x-=Math.min(.9,sp/.1);
    while(s.ev.length){n=s.ev.shift();if(EVC[n])puff(b.x,b.y,b.z,EVC[n][0],EVC[n][1],EVC[n][2],EVC[n][3]);
      if(i===vp){if(n==="splash")fx("fx/splash-4.webp",b.x,1,b.z,3.4,.8,.8,4);else if(n==="sand")fx("fx/sand-4.webp",b.x,b.y+.5,b.z,2,.7,.75,4);else if(n==="hole")fx("fx/cup.webp",b.x,b.y+.15,b.z,.7,1.2,.6,1,.5);}ev(n,i);}
    S.tt+=dt;if(S.tt>.03){S.tt=0;b.tr.push(new T.Vector3(b.x,b.y+.05,b.z));if(b.tr.length>TN)b.tr.shift();}
    if(s.done&&!S.hid&&S.res.st==="water"){S.hid=true;b.hide=true;}
    if(gp?gp.done:s.done){
      if(!S.end){S.end=performance.now();if(S.res.st==="water")b.hide=true;}
      if(performance.now()-S.end>(S.res.st==="ok"?450:1000)){b.sim=null;b.x=S.res.x;b.z=S.res.z;b.y=C.h(b.x,b.z);b.hide=S.res.st==="hole";balls.forEach(function(q){if(q.ext===S)q.ext=null;});if(S.cb)S.cb();guide();}
    }
    GV.mapDirty=true;dirty=true;
  }else if(b.ext){dirty=true;
  }else if(b.tr.length){b.fade+=dt/1.6;if(b.fade>=1){b.tr=[];}dirty=true;}
}
function drawMap(){
  if(!mapEl||!C||!texCv) return;
  var w=mapEl.width,h=mapEl.height,x=mapEl.getContext("2d"),sx=w/(C.x1-C.x0),sz=h/(C.z1-C.z0);
  function X(v){return (v-C.x0)*sx;}function Z(v){return (v-C.z0)*sz;}
  if(GV.mapFor!==texCv){
    GV.mapFor=texCv;var m=canvas(w,h),q=m.getContext("2d");q.drawImage(texCv,0,0,w,h);
    q.fillStyle=TH[C.th].water;for(var b=0;b<C.nz;b++)for(var a=0;a<C.nx;a++)if(C.grid[b*C.nx+a]<0)q.fillRect(X(C.x0+a*2-1),Z(C.z0+b*2-1),2*sx+1,2*sz+1);
    q.fillStyle="rgba(20,50,20,.75)";C.trees.forEach(function(t){q.beginPath();q.arc(X(t.x),Z(t.z),2.2*t.s*sx,0,7);q.fill();});GV.mapBase=m;
  }
  x.drawImage(GV.mapBase,0,0);
  x.fillStyle="#e8402f";x.strokeStyle="#fff";x.lineWidth=2;x.beginPath();x.arc(X(C.pin.x),Z(C.pin.z),5,0,7);x.fill();x.stroke();
  var me=balls[GV.me];
  if(aim.on&&me&&!me.sim){var L=aim.club>=P.PUTT?Math.hypot(me.x-C.pin.x,me.z-C.pin.z):P.maxDist(aim.club,C.surf(me.x,me.z)),e=aim.land&&aim.club<P.PUTT?aim.land:{x:me.x+Math.sin(aim.ang)*L,z:me.z-Math.cos(aim.ang)*L};x.strokeStyle="rgba(255,255,255,.9)";x.beginPath();x.moveTo(X(me.x),Z(me.z));x.lineTo(X(e.x),Z(e.z));x.stroke();x.beginPath();x.arc(X(e.x),Z(e.z),5,0,7);x.stroke();}
  balls.forEach(function(b,i){if(b.hide||!b.on)return;x.fillStyle=b.col;x.strokeStyle=i===GV.me?"#fff":"#000";x.lineWidth=2;x.beginPath();x.arc(X(b.x),Z(b.z),i===GV.me?5:4,0,7);x.fill();x.stroke();});
}
var tv=null,tgT="",tgP="",ldEl=null,ldT="",ldP="",wwEl=null,wwP="";
/* 예상 착지점 위에 거리 글씨 */
function landTag(){
  if(!ldEl){ldEl=document.createElement("div");ldEl.id="landTag";ldEl.hidden=true;tagEl.parentNode.insertBefore(ldEl,tagEl);}
  var b=balls[GV.me],on=!!(GV.showTag&&ring.visible&&aim.mode==="pull"&&aim.land&&b);
  if(on){tv.copy(ring.position).project(cam);on=tv.z<1&&Math.abs(tv.x)<1&&Math.abs(tv.y)<1;}
  if(ldEl.hidden===on)ldEl.hidden=!on;if(!on)return;
  var ps="translate(-50%,10px) translate("+((tv.x+1)/2*W).toFixed(1)+"px,"+((1-tv.y)/2*H).toFixed(1)+"px)",tx=Math.round(Math.hypot(aim.land.x-b.x,aim.land.z-b.z))+"m 착지";
  if(ps!==ldP)ldEl.style.transform=ldP=ps;if(tx!==ldT)ldEl.textContent=ldT=tx;
}
/* ── 날리는 것: 겨울 눈발 · 봄 벚꽃잎 · 가을 낙엽 · 비 오는 날 빗줄기 ──
   3D 위에 얹은 가벼운 2D 그림(3D 를 다시 그리지 않음). 적게·작게·반투명, 판 중일 때만 초당 30번, 숨은 탭에서는 멈춤 */
var fxCv=null,fxX=null,fxP=[],fxK="",fxT=0,fxLast=0;
function fxKind(){
  if(!C||!GV.showTag)return "";
  var rain=(wind[2]|0)===2;
  if(C.th==="winter")return rain?"snow2":"snow";
  if(rain)return "rain";
  return C.th==="meadow"?"petal":C.th==="autumn"?"leaf":"";
}
var FXS={snow:{n:70,c:["rgba(255,255,255,.75)"],v:[22,48],r:[1,2.4]},snow2:{n:120,c:["rgba(255,255,255,.8)"],v:[30,70],r:[1.2,2.8]},
  petal:{n:18,c:["rgba(250,190,210,.75)","rgba(255,222,232,.75)"],v:[14,30],r:[2,3.4]},leaf:{n:14,c:["rgba(232,130,50,.7)","rgba(240,192,42,.7)","rgba(196,70,42,.7)"],v:[18,36],r:[2.4,3.8]},
  rain:{n:80,c:["rgba(200,220,240,.35)"],v:[420,620],r:[9,16]}};
function fxSeed(k,W2,H2,all){var f=FXS[k],n=Math.round(f.n*Math.min(1.4,Math.max(.5,W2*H2/(900*700))));fxP=[];for(var i=0;i<n;i++)fxP.push({x:Math.random()*W2,y:all?Math.random()*H2:-10,v:f.v[0]+Math.random()*(f.v[1]-f.v[0]),r:f.r[0]+Math.random()*(f.r[1]-f.r[0]),a:Math.random()*6.28,c:f.c[i%f.c.length]});}
function fxTick(now){
  var k=document.hidden?"":fxKind();
  if(!fxCv){if(!k)return;fxCv=document.createElement("canvas");fxCv.id="fxCv";fxCv.setAttribute("aria-hidden","true");fxCv.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0";cv.parentNode.insertBefore(fxCv,cv.nextSibling);fxX=fxCv.getContext("2d");}
  if(!k){if(fxK){fxK="";fxX.clearRect(0,0,fxCv.width,fxCv.height);fxCv.style.display="none";}return;}
  if(now-fxLast<33)return;var dt=Math.min(.1,(now-(fxLast||now))/1000);fxLast=now;
  var W2=innerWidth,H2=innerHeight;if(fxCv.width!==W2||fxCv.height!==H2){fxCv.width=W2;fxCv.height=H2;}
  if(k!==fxK){fxK=k;fxCv.style.display="";fxSeed(k,W2,H2,true);}
  var x=fxX,wx=(wind[0]||0)*6,rain=k==="rain";x.clearRect(0,0,W2,H2);
  for(var i=0;i<fxP.length;i++){var p=fxP[i];p.a+=dt*(rain?0:1.6);p.y+=p.v*dt;p.x+=(wx+(rain?0:Math.sin(p.a)*14))*dt;
    if(p.y>H2+12||p.x<-20||p.x>W2+20){p.y=-10;p.x=Math.random()*W2;}
    x.fillStyle=x.strokeStyle=p.c;
    if(rain){x.lineWidth=1;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x+wx*.03,p.y+p.r);x.stroke();}
    else if(k==="petal"||k==="leaf"){x.beginPath();x.ellipse(p.x,p.y,p.r,p.r*.55,p.a,0,6.283);x.fill();}
    else{x.beginPath();x.arc(p.x,p.y,p.r,0,6.283);x.fill();}
  }
}
/* 상대 공 위치: 공 위에 아래를 가리키는 작은 화살표 + 이름. 화면에서 늘 같은 크기, 언덕·나무에 가려도 보임.
   맵을 가리지 않게 작고 반투명하게, 내가 당겨 조준하거나 공이 날아가는 동안은 더 흐리게, 가까이 있어 공이 잘 보이면 숨김 */
var bmEl=null,bmV=[];
function marks(){
  if(!bmEl){bmEl=document.createElement("div");bmEl.id="ballMarks";tagEl.parentNode.insertBefore(bmEl,tagEl);}
  var mb=balls[GV.me],busy=aim.mode==="pull"||!!(mb&&(mb.sim||mb.ext)),op=busy?.28:.72,cp=cam.position;   /* 내가 당겨 조준하거나 내 공이 날아가는 동안만 흐리게 */
  for(var i=0;i<Math.max(balls.length,bmV.length);i++){
    var b=balls[i],v=bmV[i];
    if(!v){v=bmV[i]={el:document.createElement("div"),on:false,t:"",p:"",o:""};v.el.className="bm";v.el.style.display="none";v.el.innerHTML='<span></span><svg viewBox="0 0 12 9" aria-hidden="true"><path d="M0 0h12L6 9z"/></svg>';bmEl.appendChild(v.el);}
    var on=!!(GV.showTag&&b&&b.on&&!b.hide&&i!==GV.me&&C);
    if(on){var y=b.y+.12;tv.set(b.x,y,b.z).project(cam);on=tv.z<1&&Math.abs(tv.x)<1.02&&Math.abs(tv.y)<1.02&&Math.hypot(b.x-cp.x,y-cp.y,b.z-cp.z)>14;}
    if(v.on!==on){v.on=on;v.el.style.display=on?"":"none";}
    if(!on)continue;
    var t=(b.nm||"").slice(0,6);if(v.t!==t){v.t=t;v.el.firstChild.textContent=t;v.el.style.color=b.col||"#fff";}
    var ps="translate(-50%,-100%) translate("+((tv.x+1)/2*W).toFixed(1)+"px,"+((1-tv.y)/2*H-4).toFixed(1)+"px)";if(v.p!==ps)v.el.style.transform=v.p=ps;
    var o=String(op);if(v.o!==o)v.el.style.opacity=v.o=o;
  }
}
/* 물 경고: 예상 착지점 위 */
function waterTag(){
  if(!wwEl){wwEl=document.createElement("div");wwEl.id="waterWarn";wwEl.hidden=true;wwEl.setAttribute("role","img");wwEl.setAttribute("aria-label","떨어질 곳이 물이에요");wwEl.innerHTML="<b>!</b>";tagEl.parentNode.insertBefore(wwEl,tagEl);}
  var on=!!(GV.showTag&&aim.on&&ring.visible&&aim.water&&balls[GV.me]);
  if(on){tv.copy(ring.position).project(cam);on=tv.z<1&&Math.abs(tv.x)<1&&Math.abs(tv.y)<1;}
  if(wwEl.hidden===on)wwEl.hidden=!on;if(!on)return;
  var ps="translate(-50%,-50%) translate("+((tv.x+1)/2*W).toFixed(1)+"px,"+((1-tv.y)/2*H).toFixed(1)+"px)";
  if(ps!==wwP)wwEl.style.transform=wwP=ps;
}
function tag(){
  if(!tagEl||!C) return;
  if(!tv)tv=new T.Vector3();
  var b=balls[vp],v=tv.set(C.pin.x,flag.position.y+2.5*flag.scale.y,C.pin.z).project(cam),d=b?Math.hypot(b.x-C.pin.x,b.z-C.pin.z):0,on=GV.showTag&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1&&d>.5;
  if(tagEl.hidden===on)tagEl.hidden=!on;if(on){var ps="translate(-50%,-100%) translate("+((v.x+1)/2*W).toFixed(1)+"px,"+((1-v.y)/2*H).toFixed(1)+"px)",tx=d<30?d.toFixed(1)+"m":Math.round(d)+"m";if(ps!==tgP)tagEl.style.transform=tgP=ps;if(tx!==tgT)tagEl.textContent=tgT=tx;}
  landTag();waterTag();marks();
}
var drewLast=false,aaT=0;
/* 공·채의 느린 움직임: 판이나 상점에서 가까이 보일 때만, 초당 30장 */
var animT=0,calm=false;
try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
function animate(now){
  if(soft3d||calm||!(GV.showTag||GV.close)||document.hidden||now-animT<32) return;
  var go=false,t=now/1000,i,b;
  if(club&&club.visible&&club.userData.anim){club.userData.anim(t);go=true;}
  for(i=0;i<balls.length;i++){b=balls[i];if(b.hide||!b.on||!SK.moves(b.kind))continue;
    if(i!==vp&&!b.sim&&Math.hypot(b.x-cam.position.x,b.z-cam.position.z)>40)continue;
    if(b.acc)b.acc.userData.anim(t);go=true;}
  if(go){SK.time.value=t%628;animT=now;dirty=true;}
}
function frame(now){
  requestAnimationFrame(frame);
  try{fxTick(now);}catch(e){}
  /* 화면이 아주 자주 바뀌는 모니터(120Hz 이상)에서는 절반만, 가속이 꺼진 곳에서는 초당 30장만 */
  if(now-lastT<(soft3d?30:11)) return;
  var gap=now-lastT,dt=Math.max(0,Math.min(.05,gap/1000||0));lastT=now;
  if(!C) return;
  for(var i=0;i<balls.length;i++)stepBall(balls[i],i,dt);
  stepPuffs(dt);stepFx(dt);
  if(aim.re){aim.re=false;guide();}
  if(aim.mode==="pull"){needle(now);pull(true);}
  if(swing&&club){var t=(now-swing)/260,pv=club.userData.pv,r0=pv.rotation.x,r1=GV.sw0+(1.9-GV.sw0)*Math.min(1,t);if(t<1.2&&GV.sw0<-.02)arcStep(dt,r0,r1);else arcStep(dt);pv.rotation.x=r1;if(now-swing>650){swing=0;pv.rotation.x=0;club.visible=false;guide();}dirty=true;}
  else arcStep(dt);
  stepBits(dt);animate(now);
  try{slopeSync(now);}catch(e){}
  stepCam(dt);
  /* 고급 장면: 물결·나뭇잎·깃발이 천천히 움직임(판과 상점에서만, 초당 30장, 움직임 줄이기면 멈춤) */
  if(hole&&hole.userData.aaa){AA.tick(calm?0:now,cam,hole,wind,K.WMAX,balls[vp]&&!balls[vp].hide?balls[vp]:null);if(!calm&&!document.hidden&&(GV.showTag||GV.close)&&now-aaT>31){aaT=now;dirty=true;}}
  if(dirty){
    dirty=false;
    var fd=cam.position.distanceTo(flag.position);flag.scale.setScalar(clamp(fd/70,1,3.4));
    for(i=0;i<balls.length;i++){placeBall(balls[i]);drawTrail(balls[i]);}
    ren.render(scene,cam);tag();GV.frames++;pace(gap,drewLast);drewLast=true;
  }else drewLast=false;
  if(GV.mapDirty&&now-(GV.mapT||0)>(soft3d?400:100)){GV.mapDirty=false;GV.mapT=now;drawMap();}
}
/* 화면이 계속 느리면(초당 45장 아래) 그림을 조금 덜 촘촘하게. 한 번에 한 단계, 최대 세 단계 */
var quality=1,qn=0,qs=0,qw=0;
try{quality=+sessionStorage.getItem("g3g-q")||1;}catch(e){}
function pace(gap,drew){
  if(!drew||gap>(soft3d?600:120)||document.hidden){return;}
  qn++;qs+=gap;if(qn<(soft3d?12:50))return;
  var avg=qs/qn;qn=0;qs=0;
  if(avg<=(soft3d?45:22)){qw=0;return;}
  if(++qw<2||quality<.5) return;
  qw=0;quality*=.82;try{sessionStorage.setItem("g3g-q",quality.toFixed(2));}catch(e){}
  layout();
}
/* 처음 쓸 때 멈칫하지 않게, 시작 화면에서 모든 그리기 도구와 그림을 한 번씩 준비 */
function warm(){
  if(!C||!balls.length) return;
  ["fx/splash-4.webp","fx/sand-4.webp","fx/cup.webp","fx/ace.webp","fx/confetti.webp"].forEach(function(f){file(f,function(t){if(f.indexOf("-4")>0&&!t.userData.cp){var c=t.userData.cp=t.clone();c.userData={};c.repeat.set(.25,1);ren.initTexture(c);}else ren.initTexture(t);});});
  var b=balls[0],keepV=[dots,ring,b.line,b.m,b.sh,b.ring].map(function(m){return [m,m.visible];}),map=b.line.material.map,sp=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false})),sp2=new T.Sprite(new T.SpriteMaterial({map:soft,transparent:true,depthWrite:false,fog:false}));
  ["leaf","bubble","snow","feather","blade"].forEach(function(n){ren.initTexture(SK.pic(n));});
  buildClub(b.club||"classic",true);var c1=club;buildClub(b.club||"classic",false);
  scene.add(sp,sp2);keepV.forEach(function(q){q[0].visible=true;});c1.visible=club.visible=true;
  b.line.geometry.setDrawRange(0,6);dots.geometry.setDrawRange(0,1);
  [sp,sp2].forEach(function(s){s.position.copy(cam.position);s.frustumCulled=false;});
  var fc=[c1,club,b.m].map(function(m){m.traverse(function(x){x.frustumCulled=false;});return m;});
  ren.setScissorTest(true);ren.setScissor(0,0,1,1);ren.render(scene,cam);
  b.line.material.map=map?null:soft;b.line.material.needsUpdate=true;ren.render(scene,cam);b.line.material.map=map;b.line.material.needsUpdate=true;
  ren.setScissorTest(false);
  fc.forEach(function(m){m.traverse(function(x){x.frustumCulled=true;});});
  scene.remove(sp,sp2);warmKeep.push(sp,sp2);keepV.forEach(function(q){q[0].visible=q[1];});c1.visible=club.visible=false;dots.geometry.setDrawRange(0,0);dirty=true;
}
var warmKeep=[];
/* 그래픽 가속이 꺼져 CPU 로 그리는 브라우저인지 */
var soft3d=false;
function isSoft(){
  if(/[?&]soft3d/.test(location.search)) return true;
  try{
    var c=document.createElement("canvas"),g=c.getContext("webgl2")||c.getContext("webgl"),e=g&&g.getExtension("WEBGL_debug_renderer_info"),n=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):"",x=g&&g.getExtension("WEBGL_lose_context");
    if(x)x.loseContext();
    GV.noaccel=/swiftshader|llvmpipe|basic render|software|warp/i.test(n);
    return GV.noaccel;
  }catch(_){return false;}
}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  var pr=Math.min(window.devicePixelRatio||1,2)*quality;if(soft3d)pr=Math.min(pr,Math.sqrt(360000/(W*H))*quality);ren.setPixelRatio(Math.max(.3,pr));ren.setSize(W,H,false);cam.aspect=W/H;cam.fov=W>H?46:58;cam.clearViewOffset();var o=Math.max(padB,W>H?Math.round(H*.09):0);if(o)cam.setViewOffset(W,H,0,o,W,H);cam.updateProjectionMatrix();dirty=true;
}
var GV={
  poke:function(){dirty=true;},
  frames:0,onEvent:null,onPull:null,me:-1,showTag:false,mapDirty:false,BALLS:BALLS,TRAILS:TRAILS,CLUBS:CLUBS,
  init:function(el,map,tg){
    cv=el;mapEl=map;tagEl=tg;
    return import("three").then(function(m){
      T=m;SK.init(T);soft3d=GV.soft3d=isSoft();ren=new T.WebGLRenderer({canvas:cv,antialias:!soft3d,powerPreference:"high-performance"});ren.outputColorSpace=T.SRGBColorSpace;
      scene=new T.Scene();cam=new T.PerspectiveCamera(58,1,.08,2200);
      LT.hemi=new T.HemisphereLight(0xffffff,0x8aa070,1.75);scene.add(LT.hemi);var dl=LT.sun=new T.DirectionalLight(0xfff3dc,1.9);dl.position.set(-60,90,40);scene.add(dl);
      lite=soft3d||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<700||
        /* 태블릿은 데스크톱 사이트로 열려 PC 처럼 보일 때가 많음: 손가락이 주된 입력이거나 휴대 기기용 그래픽 칩이면 가벼운 그림 */
        navigator.maxTouchPoints>1&&(matchMedia("(pointer: coarse)").matches||/Adreno|Mali|PowerVR|Xclipse|Immortalis|Apple GPU/i.test((window.G3GPU||{}).renderer||""));
      if(AA&&!soft3d){
        /* 그림자는 홀을 지을 때 한 번만 그려 두고 계속 씀(나무·소품은 제자리) */
        ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;
        dl.castShadow=true;dl.shadow.mapSize.set(lite?1024:2048,lite?2048:4096);dl.shadow.bias=-.0006;dl.shadow.normalBias=.25;dl.shadow.radius=lite?2:3;
        AA.load(T,ren,function(){if(!C)return;ready=null;key=holeKey(C,wind);buildHole();balls.forEach(function(b){b.look="";});dirty=true;GV.mapDirty=true;if(GV.onAAA)GV.onAAA();});
      }
      det=noiseTex();soft=softTex();
      ring=new T.Mesh(new T.RingGeometry(.78,1,40),bas({color:"#fff",transparent:true,opacity:.8,side:T.DoubleSide,depthTest:false,forceSinglePass:true}));ring.visible=false;scene.add(ring);
      var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(480),3));dots=new T.Points(g,new T.PointsMaterial({color:"#fff",size:3.5*Math.min(window.devicePixelRatio||1,2),sizeAttenuation:false,transparent:true,opacity:.85,fog:false}));dots.frustumCulled=false;dots.visible=false;scene.add(dots);
      layout();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",cancel);
      /* 게임 화면에서는 오른쪽 단추 메뉴(뒤로·새로고침)를 안 띄움. 글 쓰는 칸과 링크는 그대로 */
      document.addEventListener("contextmenu",function(e){if(!(e.target.closest&&e.target.closest("input,textarea,select,a,[contenteditable]")))e.preventDefault();});
      window.addEventListener("resize",layout);
      /* 그래픽 장치가 끊겼다 돌아오면 다시 그림 */
      cv.addEventListener("webglcontextrestored",function(){layout();GV.mapDirty=true;dirty=true;});
      GV.setHole(K.make(0,0),[1,0]);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setHole:function(c,w){
    if(!ren) return;
    var k=holeKey(c,w);if(k===key)return;key=k;
    C=c;wind=w;buildHole();snap=true;aim.mode="";aim.pid=null;pull(false);
    if(mapEl){var r=(c.x1-c.x0)/(c.z1-c.z0);mapEl.height=420;mapEl.width=Math.round(420*r);GV.mapDirty=true;}
    balls.forEach(function(b){b.sim=b.ext=null;b.tr=[];b.hide=false;});guide();dirty=true;
  },
  /* list: [{x,z,color,look,hide}] — 날고 있지 않은 공만 제자리에 둡니다 */
  setBalls:function(list,me){
    if(!ren||!C) return;
    GV.me=me;
    while(balls.length<list.length)balls.push(mkBall());
    for(var i=0;i<balls.length;i++){
      var b=balls[i],q=list[i];b.on=!!q;
      if(!q){b.sim=b.ext=null;b.hide=true;continue;}
      b.col=q.color;b.nm=q.name||"";dress(b,q.look,q.color);
      if(!b.sim&&!b.ext){var ch=b.x!==q.x||b.z!==q.z||b.hide!==!!q.hide;b.x=q.x;b.z=q.z;b.y=C.h(q.x,q.z);b.hide=!!q.hide;if(ch){dirty=true;GV.mapDirty=true;}}
    }
  },
  view:function(i){if(vp===i)return;vp=i;snap=true;dirty=true;guide();},
  /* 날고 있는 공이 계산으로 몇 초 지났나(안 날면 -1) */
  simT:function(i){var b=balls[i];return b&&b.sim&&!b.ext?b.sim.s.t:-1;},
  flying:function(i){return !!(balls[i]&&(balls[i].sim||balls[i].ext));},
  stop:function(){balls.forEach(function(b){b.sim=b.ext=null;b.tr=[];});},
  /* 공 하나를 날립니다. res: 정해진 결과(여기에 맞춰 끝남) */
  fly:function(i,from,in_,w,res,cb,rest){
    var b=balls[i];if(!ren||!b){if(cb)cb();return;}
    b.x=from.x;b.z=from.z;b.hide=false;b.tr=[];b.fade=0;
    var s=rest?P.startBump(C,from,in_,w,rest):P.start(C,from,in_,w);b.ext=null;b.sim={s:s,acc:0,tt:0,rate:s.putt?1:GV.RATE,res:res,cb:cb};
    if(i===vp){buildClub(b.club||"classic",s.putt,in_.c);club.position.set(b.x,C.h(b.x,b.z),b.z);club.rotation.y=-in_.a;club.visible=true;swing=performance.now();GV.sw0=-in_.p*(s.putt?.55:2.1);}
    if(i===vp){burst(b.club||"classic",b.x,C.h(b.x,b.z),b.z,s.putt);arcStart();}
    ev(s.putt?"putt":"shot",i);dirty=true;
  },
  /* 상점: 채를 고르면 한 번 휘둘러 보임 */
  demo:function(){var b=balls[vp];if(!club||!b||swing||b.sim)return;GV.sw0=-1.7;club.userData.pv.rotation.x=-1.7;swing=performance.now();arcStart();burst(b.club||"classic",b.x,C.h(b.x,b.z),b.z,false);},
  setPad:function(b){if(b===padB)return;padB=b;if(ren)layout();},
  /* 홀인원·이글 축하 그림 */
  cheer:function(ace){if(!C)return;var y=C.h(C.pin.x,C.pin.z);if(ace)fx("fx/ace.webp",C.pin.x,y+1.1,C.pin.z,1.6,2.4,.7,1,.2);fx("fx/confetti.webp",C.pin.x,y+1.2,C.pin.z,2.2,2.6,.75,1,.35);},
  prep:prepHole,warm:warm,quality:function(){return [quality,ren.getPixelRatio(),ren.info.render.calls];},
  mem:function(){return ren?{geo:ren.info.memory.geometries,tex:ren.info.memory.textures,prog:ren.info.programs?ren.info.programs.length:0}:null;},
  RATE:1.5,
  /* 이 입력이 화면에서 몇 ms 걸리나 */
  dur:function(s){return Math.round((s.grp?s.grp.t:s.t)/(s.putt?1:GV.RATE)*1000)+(s.res.st==="ok"?450:1000);},
  setAim:function(on,cb){on=!!on;aim.cb=cb||null;if(on!==aim.on){aim.on=on;if(!on){aim.pid=null;aim.mode="";aim.p=0;pull(false);}guide();dirty=true;}},
  setShot:function(ang,c){aim.ang=ang;aim.club=c;guide();dirty=true;},
  setClub:function(c){aim.club=c;guide();},
  turn:function(d){aim.ang+=d;guide();},
  state:function(){return {on:aim.on,ang:aim.ang,club:aim.club,mode:aim.mode,vp:vp,land:aim.land,water:!!aim.water,fly:balls.map(function(b){return !!b.sim;})};},
  camAng:function(){if(!cam||!camL)return 0;return Math.atan2(camL.x-camP.x,-(camL.z-camP.z));}
};
window.GV=GV;
})();
