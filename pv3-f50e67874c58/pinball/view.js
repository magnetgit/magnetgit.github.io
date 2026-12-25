/* 도깨비 야시장 핀볼: 3D 화면. window.PV
   - 기계와 야시장 골목은 Blender 로 만들고 빛을 구운 모델(assets/pinball/room/pin.glb + lm_*.webp). 못 받으면 선분으로 만든 단순한 판으로 대신.
   - 판 좌표(x, 높이, -y)를 기울어진 판 묶음(tbl) 안에 그대로 놓음. 공·플리퍼·과녁·바람개비·발사대·초롱만 움직임.
   - 불빛은 모두 천천히 밝아지고 어두워짐(번쩍임 없음). */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,PB=window.PB,L=PB.L,BR=PB.BR;
var GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},go:function(){return true;},soft:false};
var NOAS=/[?&]noassets/.test(location.search),A="../assets/pinball/",AV="?v=1225-pb1";
var SC={TH:0.11344640137963143,PH:0.86,PZ:0.5365288020653572,by:1.0374835634231567,FZ:-0.517823016166687,lamp:[0,2.25,0.05]};
var GLOW={e_bulb:"#ffdca8",e_lant_r:"#ff7650",e_lant_b:"#74a8ff",e_lant_y:"#ffd27a",e_win:"#ffcf96",e_start:"#ffa648",e_lamp:"#fff2d8",e_moon:"#f6f1da"};
var BALLS={classic:["은구슬","radial-gradient(circle at 35% 30%,#fff,#aeb6c2 45%,#4a525e)",{c:"#e9edf2",m:1,r:.1}],
  gold:["금구슬","radial-gradient(circle at 35% 30%,#fff6c8,#e0a92c 50%,#7a5208)",{c:"#f0b63a",m:1,r:.16}],
  jade:["옥구슬","radial-gradient(circle at 35% 30%,#eafff2,#58c48e 50%,#1d6a48)",{c:"#5fd09a",m:.15,r:.12,e:"#0c3a26"}],
  plum:["자두 구슬","radial-gradient(circle at 35% 30%,#ffe6f4,#c0508e 50%,#5a1840)",{c:"#c8589a",m:.2,r:.18,e:"#3a0c26"}],
  fire:["도깨비불 구슬","radial-gradient(circle at 35% 30%,#f2ffff,#58c8ff 50%,#1a4aa8)",{c:"#8fe0ff",m:.3,r:.2,e:"#1a6ad0"}]};
var FLIPS={classic:["다홍 고무","#c8281e"],teal:["청록 고무","#18a090"],yellow:["개나리 고무","#e8b420"],violet:["제비꽃 고무","#8a58d8"],white:["백자 고무","#e8e4da"]};
var LANTS={classic:["주황 초롱","#ffb060"],blue:["청사초롱","#78b4ff"],pink:["연꽃 초롱","#ff9ac8"],green:["풀빛 초롱","#9ae890"]};
var TONE={cream:.5,pl_white:.72,pl_yellow:.7,pl_orange:.8,rubw:.8};
var lookB="classic",lookF="classic",lookL="classic";
var mode="demo",hook=null,last=0,asReady=false,asCb=[],hasRoom=false,prK=1,fN=0,fT=0,tAcc=0;
var tbl,balls=[],shad=[],glowB=[],ghosts=[],flip=[],tgs=[],spin,plg,lants=[],ins=[],scoreC,scoreTex,scoreKey="",ballMat,flipMat,envTex=null;
var lantK=[0,0,0],tgK=[0,0,0,0,0,0],slK=[0,0],pulse={},demoR=null,close=false;

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function glowTex(){var c=canvas(64,64),g=c.getContext("2d"),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.45,"rgba(255,255,255,.55)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,64,64);return tex(c);}

/* ── 모델 받기 ── */
function loadRoom(){
  if(NOAS||/[?&]noroom/.test(location.search)){fallback();return;}
  G3LOAD.end(function(){if(!asReady)fallback();});
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader();dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);
    var tl=new T.TextureLoader(),LM={},names=["field","tparts","cab","floor","room","cart","gob"],left=names.length+1,gltf=null,bad=false;
    function one(){if(--left>0||asReady)return;if(gltf&&!bad){try{roomReady(gltf,LM);}catch(e){if(window.console)console.warn("pinball room",e);fallback();}}else fallback();}
    function fail(){bad=true;one();}
    names.forEach(function(n){tl.load(A+"room/lm_"+n+".webp"+AV,function(t){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.channel=1;LM[n]=t;one();},undefined,fail);});
    gl.load(A+"room/pin.glb"+AV,function(g){gltf=g;one();},undefined,fail);
  },fallback);
}
function done(){if(asReady)return;asReady=true;movers();asCb.forEach(function(f){try{f();}catch(e){}});asCb=[];size();}
var PART={};
function roomReady(g,LM){
  var KQ=4*Math.PI*1.15,cache={},by={};
  g.scene.updateMatrixWorld(true);
  g.scene.traverse(function(o){if(!o.isMesh)return;var n=(o.parent&&o.parent!==g.scene?o.parent.name:o.name).replace(/_\d+$/,"");(by[n]=by[n]||[]).push(o);});
  function conv(m,lm,part){
    var id=m.name+"|"+part;if(cache[id]) return cache[id];var o;
    if(m.name==="e_back"){o=new T.MeshBasicMaterial({map:m.map||null,color:"#d8d8d8"});}
    else if(GLOW[m.name]){o=new T.MeshBasicMaterial({color:GLOW[m.name]});}
    else{o=new T.MeshBasicMaterial({map:m.map||null,color:m.color.clone().multiplyScalar(TONE[m.name]||1),lightMap:lm,lightMapIntensity:KQ,side:T.DoubleSide});if(m.map){m.map.anisotropy=GP.soft?1:8;}}
    o.name=m.name;return cache[id]=o;
  }
  var room=new T.Group();
  ["floor","room","cart","cab","field","tparts","gob"].forEach(function(n){(by[n]||[]).forEach(function(o){
    o.material=conv(o.material,LM[n],n);o.matrixAutoUpdate=false;o.matrix.copy(o.matrixWorld);room.add(o);});});
  scene.add(room);
  ["m_flip","m_tg","m_spin","m_plg","x_lant","m_score"].forEach(function(n){PART[n]=by[n]||null;});
  hasRoom=true;
  /* 쇠구슬에 비칠 둘레 그림: 판 위에서 한 번 찍음 */
  if(!GP.soft){try{
    var rt=new T.WebGLCubeRenderTarget(128),cc=new T.CubeCamera(.05,30,rt);cc.position.set(0,SC.PH+.3,.15);scene.add(cc);cc.update(ren,scene);scene.remove(cc);
    var pm=new T.PMREMGenerator(ren);envTex=pm.fromCubemap(rt.texture).texture;scene.environment=envTex;rt.dispose();pm.dispose();
  }catch(e){}}
  done();
}
/* 모델을 못 받았을 때: 선분으로 만든 단순한 판(놀이는 그대로) */
function fallback(){
  if(asReady) return;
  scene.background=new T.Color("#141a2c");
  var f=new T.Mesh(new T.PlaneGeometry(.56,1.2),new T.MeshBasicMaterial({color:"#243a5a"}));f.rotation.x=-Math.PI/2;f.position.set(0,0,-.5);tbl.add(f);
  var wm=new T.MeshBasicMaterial({color:"#d8c8a0"}),rm=new T.MeshBasicMaterial({color:"#e86a4a"});
  PB.SEG.forEach(function(s){if(s.k==="tg"||s.k==="plg")return;var b=new T.Mesh(new T.BoxGeometry(s.len,.02,.005),s.k==="sling"||s.k==="rub"?rm:wm);
    b.position.set((s.ax+s.bx)/2,.01,-(s.ay+s.by)/2);b.rotation.y=Math.atan2(s.by-s.ay,s.bx-s.ax);tbl.add(b);});
  PB.CIR.forEach(function(c){var m=new T.Mesh(new T.CylinderGeometry(c.r,c.r,.03,16),c.k==="bump"?rm:wm);m.position.set(c.x,.015,-c.y);tbl.add(m);});
  var pt=new T.Mesh(new T.CircleGeometry(L.pot[2]*.6,16),new T.MeshBasicMaterial({color:"#0a0c14"}));pt.rotation.x=-Math.PI/2;pt.position.set(L.pot[0],.001,-L.pot[1]);tbl.add(pt);
  done();
}
function stdMat(m){
  var n=m.name,met=/steel|chrome|metal/.test(n)?1:0,o=new T.MeshStandardMaterial({color:m.color.clone(),roughness:met?.28:n==="m_flip"?.35:.55,metalness:GP.soft?0:met});o.name=n;return o;
}
function inst(name,mats){
  var g=new T.Group(),src=PART[name];
  if(src){src.forEach(function(o){var k=o.material.name,m=mats&&mats[k]||(mats=mats||{},mats[k]=stdMat(o.material));var c=new T.Mesh(o.geometry,m);g.add(c);});}
  return g;
}
/* ── 움직이는 것들 ── */
function movers(){
  var i,g,m;
  /* 플리퍼 */
  flipMat=new T.MeshStandardMaterial({color:FLIPS[lookF][1],roughness:.6});
  for(i=0;i<2;i++){
    if(PART.m_flip){g=inst("m_flip",{m_flipr:flipMat});}
    else{g=new T.Group();m=new T.Mesh(new T.BoxGeometry(L.FLEN,.018,.02),flipMat);m.position.set(L.FLEN/2,.012,0);g.add(m);}
    var pv=i?L.pivR:L.pivL;g.position.set(pv[0],0,-pv[1]);tbl.add(g);flip.push(g);
  }
  /* 간판 과녁 */
  for(i=0;i<6;i++){
    if(PART.m_tg)g=inst("m_tg");else{g=new T.Group();m=new T.Mesh(new T.BoxGeometry(.005,.024,.036),new T.MeshStandardMaterial({color:"#e8dcb8"}));m.position.y=.014;g.add(m);}
    g.position.set(L.tg[i][0],0,-L.tg[i][1]);g.rotation.y=L.tg[i][2]>0?0:Math.PI;g.userData.x0=L.tg[i][0];g.userData.d=L.tg[i][2];tbl.add(g);tgs.push(g);
  }
  /* 바람개비 */
  if(PART.m_spin)spin=inst("m_spin");else{spin=new T.Group();spin.add(new T.Mesh(new T.BoxGeometry(.04,.026,.002),new T.MeshStandardMaterial({color:"#d83a2a"})));}
  spin.position.set(L.spin[0],.024,-L.spin[1]);tbl.add(spin);
  /* 발사대 */
  if(PART.m_plg)plg=inst("m_plg");else{plg=new T.Group();m=new T.Mesh(new T.CylinderGeometry(.006,.006,.2,10),new T.MeshStandardMaterial({color:"#b8bcc4"}));m.rotation.x=Math.PI/2;m.position.z=.1;plg.add(m);}
  plg.position.set(L.SH[0],BR,-(L.SH[1]-BR));tbl.add(plg);
  /* 초롱 범퍼의 한지 몸통: 맞으면 천천히 밝아졌다 돌아옴 */
  for(i=0;i<3;i++){
    var lm=new T.MeshBasicMaterial({color:"#ffffff"});
    if(PART.x_lant){g=new T.Group();PART.x_lant.forEach(function(o){if(o.material.map){lm.map=o.material.map;}g.add(new T.Mesh(o.geometry,lm));});}
    else{g=new T.Group();m=new T.Mesh(new T.CylinderGeometry(.022,.022,.03,16),lm);m.position.y=.025;g.add(m);}
    g.position.set(L.bump[i][0],0,-L.bump[i][1]);g.userData.m=lm;tbl.add(g);lants.push(g);
  }
  /* 점수판(뒷판 아래 검은 띠) */
  scoreC=canvas(512,128);scoreTex=tex(scoreC);
  if(PART.m_score){scoreTex.flipY=false;PART.m_score.forEach(function(o){o.material=new T.MeshBasicMaterial({map:scoreTex});o.matrixAutoUpdate=false;o.matrix.copy(o.matrixWorld);scene.add(o);});}
  cards();
  /* 판 위 불 */
  var gt=glowTex(),geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);
  L.ins.forEach(function(q){
    var mm=new T.MeshBasicMaterial({map:gt,color:q.c,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});
    var o=new T.Mesh(geo,mm);o.scale.set(q.r*3.4,1,q.r*3.4);o.position.set(q.x,.0016,-q.y);o.renderOrder=2;tbl.add(o);ins.push({q:q,m:mm,v:0});
  });
  /* 공(내 것 6개까지), 공 그림자, 도깨비불 빛, 다른 사람 공 */
  ballMat=new T.MeshStandardMaterial({color:"#e9edf2",metalness:GP.soft?0:1,roughness:.1,envMapIntensity:1.6});
  var bg=new T.SphereGeometry(BR,GP.soft?12:28,GP.soft?8:18),sg=new T.CircleGeometry(BR*1.25,16);sg.rotateX(-Math.PI/2);
  var sm=new T.MeshBasicMaterial({color:"#000",transparent:true,opacity:.34,depthWrite:false});
  for(i=0;i<6;i++){
    m=new T.Mesh(bg,ballMat);m.visible=false;tbl.add(m);balls.push(m);
    m=new T.Mesh(sg,sm);m.visible=false;m.renderOrder=1;tbl.add(m);shad.push(m);
    m=new T.Mesh(geo,new T.MeshBasicMaterial({map:gt,color:"#58c8ff",transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}));m.scale.set(BR*6,1,BR*6);m.visible=false;m.renderOrder=2;tbl.add(m);glowB.push(m);
  }
  var gg=new T.SphereGeometry(BR*.92,12,8);
  for(i=0;i<28;i++){m=new T.Mesh(gg,new T.MeshBasicMaterial({color:"#fff",transparent:true,opacity:.42,depthWrite:false}));m.visible=false;m.renderOrder=3;tbl.add(m);ghosts.push(m);}
  applyLook();
}
/* 앞쪽 안내 카드 두 장(점수 안내 · 길 안내). 글은 고른 언어로 */
function cards(){
  var t=window.G3I18N&&G3I18N.t?function(s){return G3I18N.t(s);}:function(s){return s;};
  [[-.135,[[t("초롱"),"100"],[t("간판"),"500"],[t("구름다리"),"2,500+"],[t("대박"),"20,000+"]]],[.105,[[t("도·깨·비 길"),t("보너스 배수")],[t("간판 6개"),t("야시장 개장")],[t("개장 뒤 항아리"),t("멀티볼")]]]].forEach(function(c){
    var cv2=canvas(416,240),g=cv2.getContext("2d");g.fillStyle="#e6dcc0";g.fillRect(0,0,416,240);g.strokeStyle="#8a3a22";g.lineWidth=6;g.strokeRect(9,9,398,222);
    g.textBaseline="middle";var n=c[1].length,h=200/n;
    c[1].forEach(function(r,i){var y=22+h*(i+.5);g.font="700 "+(n>3?30:28)+"px system-ui,sans-serif";g.fillStyle="#3a2418";g.textAlign="left";g.fillText(r[0],26,y,210);g.fillStyle="#a8321e";g.textAlign="right";g.fillText(r[1],392,y,170);});
    var ge=new T.PlaneGeometry(.126,.071);ge.rotateX(-Math.PI/2);var m=new T.Mesh(ge,new T.MeshBasicMaterial({map:tex(cv2),color:"#b8b0a0"}));m.position.set(c[0],.0352,.0075);tbl.add(m);
  });
}
function applyLook(){
  if(!ballMat) return;
  var b=BALLS[lookB][2];ballMat.color.set(b.c);ballMat.metalness=GP.soft?0:b.m;ballMat.roughness=b.r;ballMat.emissive.set(b.e||"#8a8f98");ballMat.emissiveIntensity=b.e?.55:.12;
  flipMat.color.set(FLIPS[lookF][1]);
}
/* ── 점수판 그리기(글이 바뀔 때만) ── */
function drawScore(a,b,c){
  var k=a+"|"+b+"|"+c;if(k===scoreKey||!scoreC)return;scoreKey=k;
  var g=scoreC.getContext("2d");g.fillStyle="#0b0a0c";g.fillRect(0,0,512,128);
  g.textBaseline="middle";g.textAlign="center";
  g.fillStyle="#ffb24a";g.font="800 62px ui-monospace,Consolas,monospace";g.fillText(a,256,48);
  g.font="700 26px system-ui,sans-serif";g.fillStyle="#ffd9a0";g.textAlign="left";g.fillText(b,18,106);g.textAlign="right";g.fillStyle="#8fd8ff";g.fillText(c,494,106);
  scoreTex.needsUpdate=true;
}
/* ── 장면 ── */
function build(){
  scene=new T.Scene();scene.background=new T.Color("#0c1226");
  cam=new T.PerspectiveCamera(40,1,.05,60);
  tbl=new T.Group();tbl.position.set(0,SC.PH,SC.PZ);tbl.rotation.x=SC.TH;scene.add(tbl);
  scene.add(new T.HemisphereLight("#ffe6c0","#20283c",GP.soft?2.2:.9));
  var pl=new T.PointLight("#ffe2b0",9,0,2);pl.position.set(SC.lamp[0],SC.lamp[1]-.08,SC.lamp[2]);scene.add(pl);
}
/* 판이 화면에 꽉 차게 카메라 놓기. 위쪽은 점수 줄, 아래쪽은 안내 줄만큼 비움 */
var KEY=[],fitKey="",topPx=96,botPx=30;
function fit(){
  if(!KEY.length){[[-.285,0,.075],[.285,0,.075],[-.285,.03,-1.10],[.285,.03,-1.10],[-.27,.12,-1.08],[.27,.12,-1.08],[0,.1,.12]].forEach(function(p){KEY.push(new T.Vector3(p[0],p[1],p[2]));});}
  var a=W/H,port=a<.9,ph=(port?24:a<1.5?40:56)*Math.PI/180;
  if(KEY.length>7)KEY.length=7;
  if(a>=1.5){KEY.push(new T.Vector3(-.3,.5,-1.2),new T.Vector3(.3,.5,-1.2));}   /* 넓은 화면: 뒷판 점수창까지 보이게 */
  var top=1-2*topPx/H,bot=-1+2*(botPx+14)/H,xl=.97,tc=new T.Vector3(0,0,-.5),v=new T.Vector3(),d=new T.Vector3(0,Math.cos(ph),Math.sin(ph));
  tbl.updateMatrixWorld(true);cam.clearViewOffset();cam.aspect=a;cam.fov=port?34:38;cam.updateProjectionMatrix();
  var ctr=tc.clone().applyMatrix4(tbl.matrixWorld),dir=d.clone().transformDirection(tbl.matrixWorld),up=new T.Vector3(0,0,-1).transformDirection(tbl.matrixWorld);
  function ext(dist){
    cam.position.copy(ctr).addScaledVector(dir,dist);cam.up.copy(up);cam.lookAt(ctr);cam.updateMatrixWorld(true);
    var x1=-9,y0=9,y1=-9;KEY.forEach(function(p){v.copy(p).applyMatrix4(tbl.matrixWorld).project(cam);x1=Math.max(x1,Math.abs(v.x));y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);});
    return [x1,y0,y1];
  }
  var lo=.5,hi=7,e,i;
  for(i=0;i<22;i++){var mid=(lo+hi)/2;e=ext(mid);if(e[0]<=xl&&e[2]-e[1]<=top-bot)hi=mid;else lo=mid;}
  e=ext(hi);
  var off=((top+bot)-(e[2]+e[1]))/2;           /* 위아래 가운데 맞춤 */
  cam.setViewOffset(W,H,0,off*H/2,W,H);
  camP.copy(cam.position);camQ.copy(cam.quaternion);
}
var camP=null,camQ=null;
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,2)*prK);ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();fitKey="";
}
function place(dt){
  var wantFit=mode==="play"||close||!hasRoom;
  if(wantFit){var k=W+"x"+H+"|"+topPx+"|"+botPx;if(k!==fitKey){fitKey=k;fit();}cam.position.copy(camP);cam.quaternion.copy(camQ);return;}
  /* 첫 화면: 골목을 아주 천천히 둘러봄 */
  fitKey="";cam.clearViewOffset();cam.fov=W/H<.9?52:40;cam.aspect=W/H;cam.updateProjectionMatrix();
  var a=Math.sin(tAcc*.07)*.38,r=W/H<.9?3.2:3.3;
  cam.up.set(0,1,0);cam.position.set(Math.sin(a)*r,1.9,SC.PZ-.3+Math.cos(a)*r);cam.lookAt(0,1.15,-.1);
  if(W>900)cam.setViewOffset(W,H,W*.27,0,W,H);          /* 넓은 화면: 가운데 창에 가리지 않게 기계를 왼쪽으로 */
}
/* ── 한 장 그리기. R: 내 판(또는 보고 있는 사람의 판 모양), gh: 다른 사람 공 [{c,b:[[x,y,h]…]}] ── */
function draw(R,gh,dt){
  var i,b,n=0,k=Math.min(1,dt*7);
  for(i=0;i<balls.length;i++){
    b=R&&R.balls[i];
    if(!b){balls[i].visible=shad[i].visible=glowB[i].visible=false;continue;}
    var h=b.st===2?(b.h||0)+.004:b.st===3?-.012:0;
    balls[i].visible=true;balls[i].position.set(b.x,BR+h,-b.y);
    shad[i].visible=b.st!==2&&b.st!==3;shad[i].position.set(b.x+.003,.0012,-b.y+.002);
    glowB[i].visible=!!R.mb&&b.st!==3;glowB[i].position.set(b.x,.002,-b.y);glowB[i].material.opacity+=((R.mb?.5:0)-glowB[i].material.opacity)*k;
  }
  /* 다른 사람 공 */
  if(gh)for(i=0;i<gh.length&&n<ghosts.length;i++){var g=gh[i];for(var j=0;j<g.b.length&&n<ghosts.length;j++){var m=ghosts[n++];m.visible=true;m.material.color.set(g.c);m.position.set(g.b[j][0],BR+(g.b[j][2]||0),-g.b[j][1]);}}
  for(;n<ghosts.length;n++)ghosts[n].visible=false;
  if(!R) return;
  flip[0].rotation.y=R.fl[0];flip[1].rotation.y=Math.PI-R.fl[1];
  spin.rotation.x=R.spinA||0;
  plg.position.z=-(L.SH[1]-BR-(R.ch||0)*.018)+(plgK*.006);plgK*=Math.max(0,1-dt*9);
  var lc=LANTS[lookL][1];
  for(i=0;i<3;i++){lantK[i]*=Math.max(0,1-dt*3.2);var lv=.62+.38*lantK[i]+(R.bLv||0)*.06;lants[i].userData.m.color.set(lc).multiplyScalar(Math.min(1.15,lv));var s=1+.05*lantK[i];lants[i].scale.set(s,1,s);}
  for(i=0;i<6;i++){tgK[i]*=Math.max(0,1-dt*8);tgs[i].position.x=tgs[i].userData.x0-tgs[i].userData.d*.004*tgK[i];}
  /* 판 위 불: 목표 밝기로 천천히 */
  var br=.5+.5*Math.sin(tAcc*2.2),wait=PB.waiting(R),t;
  for(i=0;i<ins.length;i++){var o=ins[i],q=o.q;t=0;
    if(q.k==="lane")t=R.lanes[q.i]?1:(R.skillOn&&wait&&R.skill===q.i?.35+.4*br:0);
    else if(q.k==="mult")t=R.mult>=q.i+2?1:0;
    else if(q.k==="tg")t=R.tg[q.i]?1:0;
    else if(q.k==="open")t=R.open?.6+.4*br:R.mb?1:0;
    else if(q.k==="ramp")t=R.comboT>0&&R.combo>q.i?1:0;
    else if(q.k==="jack")t=R.mb?.6+.4*br:0;
    else if(q.k==="extra")t=R.extra?1:0;
    else if(q.k==="save")t=(R.save>0||R.mbSave>R.f)?.9:0;
    var pk=q.k+q.i;if(pulse[pk]>0){t=Math.max(t,pulse[pk]);pulse[pk]-=dt*1.6;}
    o.v+=(t-o.v)*k;o.m.opacity=o.v*.9;o.m.visible=o.v>.01;
  }
}
var plgK=0;
/* 놀이에서 생긴 일을 그림에 알림 */
function fx(e){
  if(e.t==="bump")lantK[e.i]=1;
  else if(e.t==="tg")tgK[e.i]=1;
  else if(e.t==="launch")plgK=1;
  else if(e.t==="in"||e.t==="out")pulse[e.t+e.s]=1;
  else if(e.t==="spin")pulse.spin0=1;
}
function demoStep(dt){
  if(!demoR||demoR.dead)demoR=PB.newRun(1+Math.floor(Math.random()*90000));
  var n=Math.min(6,Math.round(dt*120));for(var i=0;i<n;i++){PB.step(demoR,PB.bot(demoR,3,Math.random));demoR.ev.forEach(fx);}
  return demoR;
}
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||!ren) return;
  if(!GP.go(now)) return;
  var dt=Math.min(.05,last?(now-last)/1000:.016);last=now;tAcc+=dt;
  if(!asReady){ren.clear();return;}
  if(!GP.soft&&prK>.6&&mode==="play"){fN++;fT+=dt;if(fT>=2){if(fN/fT<40){prK=Math.max(.6,prK*.85);size();}fN=0;fT=0;}}
  var st=null;
  if(mode==="play"&&hook) st=hook(dt);
  if(!st){var r=demoStep(dt);st={R:r,gh:null};drawScore("도깨비 야시장","","");}
  draw(st.R,st.gh,dt);place(dt);
  ren.render(scene,cam);
}
var v3=null;
window.PV={
  BALLS:BALLS,FLIPS:FLIPS,LANTS:LANTS,
  init:function(c){cv=c;return import("three").then(function(m){
    T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true}));GP.tune(ren,T);
    ren.outputColorSpace=T.SRGBColorSpace;ren.setClearColor(0x0c1226,1);camP=new T.Vector3();camQ=new T.Quaternion();v3=new T.Vector3();
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);loadRoom();
  });},
  ready:function(){return !!ren;},
  whenAssets:function(f){if(asReady)f();else asCb.push(f);},
  demo:function(c){mode="demo";close=!!c;hook=null;},
  play:function(f){mode="play";hook=f;},
  fx:fx,score:drawScore,
  margins:function(t,b){topPx=t;botPx=b;},
  setLook:function(b,f,l){lookB=BALLS[b]?b:"classic";lookF=FLIPS[f]?f:"classic";lookL=LANTS[l]?l:"classic";applyLook();},
  /* 판 위 자리 → 화면 자리(px) */
  scr:function(x,y,h){if(!tbl||!v3)return [W/2,H/2];v3.set(x,h||.02,-y).applyMatrix4(tbl.matrixWorld).project(cam);return [(v3.x+1)/2*W,(1-v3.y)/2*H];},
  info:function(){return {ready:asReady,room:hasRoom,soft:GP.soft,prK:prK,calls:ren?ren.info.render.calls:0,tris:ren?ren.info.render.triangles:0};}
};
})();
