/* 눈썰매 배달 3D 화면: 옆에서 보는 눈 내리는 설산, 선물 썰매를 탄 순록(또는 배로 미끄러지는 펭귄), 전나무·얼음 호수, 얼음 바위·눈사람·나무 울타리, 별사탕, 코코아, 배달함.
   모양은 three.js 기본 도형으로 먼저 그리고, assets/hills 의 모델(GLB)·그림을 받으면 그것으로 바꿉니다(아래 loadAssets).
   - 언덕은 펭귄 둘레 구간만 매번 다시 계산하는 띠 하나(눈 윗면 + 앞 얼음벽)라 그리기 횟수가 적습니다.
   - 먼 산 두 겹은 천천히 따라오며(시차), 눈송이는 작은 점으로 천천히 내립니다. 번쩍이는 효과는 없습니다.
   - 첫 화면에서는 봇 펭귄이 혼자 미끄러지는 모습을 뒤에 깝니다. 그리기는 초당 60장 이하(가속 꺼짐은 30장). */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;},soft:false};
var RM=false;try{RM=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
/* 눈밭 꾸미기(상점): 하늘 세 색, 눈 윗면, 얼음벽 위·아래, 먼 산 두 겹, 빛 */
var FIELDS={
  classic:{n:"맑은 눈밭",sky:["#3f8fd8","#a3d0f2","#e8f4fb"],snow:"#fbfdff",ice:["#8cc4ea","#2f5f98"],mt:["#b4cfe6","#8eaed0"],hemi:[0xffffff,0x9db8d8,1.15],sun:0xfff4e0},
  dawn:{n:"새벽 노을",sky:["#5a5fa8","#f2a7a0","#ffe1c2"],snow:"#fff1ec",ice:["#f0c8d0","#8a6aa8"],mt:["#b89ac2","#9a7fb0"],hemi:[0xffe6dc,0x9a86c0,1.1],sun:0xffd6b8},
  night:{n:"별밤 설원",sky:["#0b1430","#1d2c5c","#3b4f86"],snow:"#d9e4f4",ice:["#7f9cc8","#22355e"],mt:["#2b3c6a","#22305a"],hemi:[0xb8c8ff,0x2a3a66,.95],sun:0xcfd8ff,stars:1},
  glacier:{n:"푸른 빙하",sky:["#3fa7c9","#9fe0ea","#e6fbff"],snow:"#eefcff",ice:["#8fe6ef","#1f7c9c"],mt:["#7fc6d6","#5aa8c0"],hemi:[0xeaffff,0x6ab8cc,1.15],sun:0xf0ffff},
  mint:{n:"박하 사탕길",sky:["#8fd8c4","#d8f4ea","#fff8f0"],snow:"#fffafa",ice:["#ffd0dc","#e06a8a"],mt:["#a8e2cf","#86ccb6"],hemi:[0xffffff,0xa8d8c8,1.15],sun:0xfff0f0},
  gold:{n:"금빛 해질녘",sky:["#3a2a5a","#e88a3a","#ffd27a"],snow:"#fff0cc",ice:["#f2c46a","#8a5420"],mt:["#a86a4a","#7a4a3a"],hemi:[0xffe0a8,0x8a5a3a,1.1],sun:0xffc070}
};
/* 펭귄 모자·가방(상점) */
var HATS={classic:["배달 모자","#d9473a"],blue:["파란 모자","#3a6fd9"],beanie:["털모자","#f0b43a"],straw:["밀짚모자","#e8cf7a"],crown:["작은 왕관","#f2c94c"],none:["모자 없음",""]};
var BAGS={classic:["종이 상자","#c8935a"],red:["빨간 가방","#cf4b3c"],mint:["민트 가방","#5fc9a8"],star:["별 상자","#6a5fd8"],gift:["선물 상자","#e46a9a"],gold:["금 상자","#e2b23a"]};
var CHARS={deer:"순록 방울이",peng:"펭귄 펭이"};
var fieldK="classic",hatK="classic",bagK="classic",charK="deer";
var skyTex=null,terrTop,terrFront,topGeo,frontGeo,mts=[],snowPts=null,peng=null,ghosts=[],shadowM,obsPool={},fishIM,cocoaPool=[],boxPool=[],hemi,sun,stars=null,spray=null;
var NC=GP.soft?160:240,SPAN=150,BEHIND=34,ZF=1.2,ZB=-9,FR=4,FD=[0,.7,7,90];   /* FD: 땅 앞면 줄마다 지표에서 내려간 깊이 */

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function skyCanvas(f){
  var c=canvas(8,256),x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,256);
  g.addColorStop(0,f.sky[0]);g.addColorStop(.55,f.sky[1]);g.addColorStop(1,f.sky[2]);x.fillStyle=g;x.fillRect(0,0,8,256);return c;
}
function mat(c,o){o=o||{};o.color=c;o.roughness=o.roughness==null?.75:o.roughness;return new T.MeshStandardMaterial(o);}

/* ── 펭귄(옆으로 누워 배로 미끄러지는 자세, 머리가 +x) ── */
function makePenguin(ghost){
  var g=new T.Group(),body=new T.Group();g.add(body);
  var op=ghost?{transparent:true,opacity:.38,depthWrite:false}:{};
  function M(c,r){var o=Object.assign({},op);o.roughness=r==null?.7:r;return mat(c,o);}
  var dark=M("#1f2b45"),white=M("#f7f7f2"),orange=M("#f39a2b",.5);
  var tor=new T.Mesh(new T.SphereGeometry(.5,20,14),dark);tor.scale.set(1.35,.78,.8);body.add(tor);
  var bel=new T.Mesh(new T.SphereGeometry(.5,18,12),white);bel.scale.set(1.2,.6,.66);bel.position.set(.05,-.12,0);body.add(bel);
  var head=new T.Mesh(new T.SphereGeometry(.34,18,14),dark);head.position.set(.68,.12,0);body.add(head);
  var face=new T.Mesh(new T.SphereGeometry(.27,16,12),white);face.scale.set(.8,.85,1.02);face.position.set(.78,.08,0);body.add(face);
  var beak=new T.Mesh(new T.ConeGeometry(.08,.26,10),orange);beak.rotation.z=-Math.PI/2;beak.position.set(1.05,.06,0);body.add(beak);
  [1,-1].forEach(function(s){
    var eye=new T.Mesh(new T.SphereGeometry(.055,10,8),M("#141820",.3));eye.position.set(.9,.17,.19*s);body.add(eye);
    var shine=new T.Mesh(new T.SphereGeometry(.018,6,5),M("#ffffff",.2));shine.position.set(.93,.19,.23*s);body.add(shine);
    var ch=new T.Mesh(new T.SphereGeometry(.045,8,6),M("#f4a3a8"));ch.position.set(.88,.04,.22*s);ch.scale.set(1,.6,.5);body.add(ch);
    var fp=new T.Group(),fl=new T.Mesh(new T.SphereGeometry(.3,12,8),dark);fl.scale.set(1.1,.18,.45);fl.position.set(-.25,0,0);fp.add(fl);fp.position.set(.18,.0,.38*s);fp.userData.s=s;body.add(fp);
    (s>0?g.userData.fl1=fp:g.userData.fl2=fp);
    var ft=new T.Mesh(new T.SphereGeometry(.12,8,6),orange);ft.scale.set(1.2,.45,.8);ft.position.set(-.72,-.08,.14*s);body.add(ft);
  });
  /* 등에 멘 택배(상자/가방) + 끈 */
  var bag=new T.Group(),bx=new T.Mesh(new T.BoxGeometry(.62,.38,.5),M(BAGS.classic[1],.85));bag.add(bx);
  var tape=new T.Mesh(new T.BoxGeometry(.64,.06,.52),M("#e9d7a8",.6));tape.position.y=.0;bag.add(tape);
  var tape2=new T.Mesh(new T.BoxGeometry(.08,.4,.52),M("#e9d7a8",.6));bag.add(tape2);
  bag.position.set(-.18,.46,0);bag.rotation.z=.05;body.add(bag);
  var strap=new T.Mesh(new T.TorusGeometry(.42,.03,6,20),M("#6b4a2a"));strap.rotation.y=Math.PI/2;strap.scale.set(1,.85,1);strap.position.set(.05,.05,0);body.add(strap);
  /* 모자: 챙 + 둥근 윗부분(종류마다 모양 조금씩) */
  var hat=new T.Group();
  var crown=new T.Mesh(new T.SphereGeometry(.24,14,10,0,Math.PI*2,0,Math.PI/2),M("#d9473a"));crown.scale.set(1,.8,1);hat.add(crown);
  var brim=new T.Mesh(new T.CylinderGeometry(.18,.2,.04,14),M("#d9473a"));brim.position.set(.18,0,0);brim.scale.set(1.1,1,1.1);hat.add(brim);
  var pom=new T.Mesh(new T.SphereGeometry(.07,8,6),M("#fff6e0"));pom.position.y=.2;pom.visible=false;hat.add(pom);
  var spikes=new T.Mesh(new T.CylinderGeometry(.2,.22,.16,5,1,true),M("#f2c94c",.3));spikes.position.y=.08;spikes.visible=false;hat.add(spikes);
  hat.position.set(.66,.38,0);hat.rotation.z=-.25;body.add(hat);
  g.userData={body:body,fl1:g.userData.fl1,fl2:g.userData.fl2,bagM:bx.material,bag:bag,strap:strap,hat:hat,hatM:[crown.material,brim.material],pom:pom,spikes:spikes,brim:brim,crown:crown,mats:[]};
  g.traverse(function(o){if(o.material)g.userData.mats.push(o.material);});
  return g;
}
/* ── 선물 썰매 순록(앉아서 썰매를 타고 미끄러짐, 머리가 +x). 이름 붙은 유명 캐릭터가 아니라 직접 만든 모양(빨간 코 없음, 목에 금빛 방울) ── */
function makeDeer(ghost){
  var g=new T.Group(),body=new T.Group();g.add(body);
  var op=ghost?{transparent:true,opacity:.38,depthWrite:false}:{};
  function M(c,r){var o=Object.assign({},op);o.roughness=r==null?.7:r;return mat(c,o);}
  var fur=M("#9a6a42"),light=M("#e8d2b0"),dark=M("#3a2a20"),wood=M("#b8323a",.5),runner=M("#d9b25a",.35);
  /* 썰매: 바닥판 + 앞이 말린 날 두 개 */
  var base=new T.Mesh(new T.BoxGeometry(1.7,.16,.7),wood);base.position.set(-.1,-.18,0);body.add(base);
  var back=new T.Mesh(new T.BoxGeometry(.14,.42,.7),wood);back.position.set(-.9,.04,0);body.add(back);
  [1,-1].forEach(function(s){var rn=new T.Mesh(new T.TorusGeometry(.2,.035,6,14,Math.PI*1.2),runner);rn.position.set(.72,-.12,.3*s);rn.rotation.z=-Math.PI*.35;body.add(rn);
    var bar=new T.Mesh(new T.BoxGeometry(1.6,.05,.06),runner);bar.position.set(-.05,-.31,.3*s);body.add(bar);});
  /* 선물 상자(가방 색) + 리본 */
  var bag=new T.Group(),bx=new T.Mesh(new T.BoxGeometry(.5,.46,.5),M(BAGS.classic[1],.8));bag.add(bx);
  var rb1=new T.Mesh(new T.BoxGeometry(.52,.07,.52),M("#f6e7b0",.4)),rb2=new T.Mesh(new T.BoxGeometry(.07,.48,.52),M("#f6e7b0",.4));bag.add(rb1);bag.add(rb2);
  bag.position.set(-.55,.16,0);body.add(bag);
  var nSled=body.children.length;   /* 여기까지 썰매·상자(모델을 써도 남김) */
  /* 순록: 몸통·머리·귀·뿔·다리 */
  var tor=new T.Mesh(new T.SphereGeometry(.34,16,12),fur);tor.scale.set(1.25,.95,.9);tor.position.set(.12,.2,0);body.add(tor);
  var bel=new T.Mesh(new T.SphereGeometry(.26,12,10),light);bel.scale.set(1.1,.8,.85);bel.position.set(.22,.12,0);body.add(bel);
  var head=new T.Group();head.position.set(.5,.62,0);body.add(head);
  var hd=new T.Mesh(new T.SphereGeometry(.22,16,12),fur);hd.scale.set(1.1,1,.95);head.add(hd);
  var mz=new T.Mesh(new T.SphereGeometry(.13,12,10),light);mz.scale.set(1.2,.85,.9);mz.position.set(.2,-.06,0);head.add(mz);
  var nose=new T.Mesh(new T.SphereGeometry(.05,8,6),dark);nose.position.set(.33,-.03,0);head.add(nose);
  [1,-1].forEach(function(s){
    var eye=new T.Mesh(new T.SphereGeometry(.035,8,6),M("#141010",.3));eye.position.set(.13,.06,.15*s);head.add(eye);
    var ear=new T.Mesh(new T.SphereGeometry(.09,8,6),fur);ear.scale.set(.6,.3,1.3);ear.position.set(-.05,.12,.22*s);ear.rotation.x=.5*s;head.add(ear);
    var an=new T.Group();an.position.set(-.02,.18,.1*s);head.add(an);
    var a1=new T.Mesh(new T.CylinderGeometry(.025,.035,.34,6),light);a1.position.set(-.04,.16,0);a1.rotation.z=.35;an.add(a1);
    var a2=new T.Mesh(new T.CylinderGeometry(.02,.025,.16,6),light);a2.position.set(.04,.24,0);a2.rotation.z=-.7;an.add(a2);
    var a3=new T.Mesh(new T.CylinderGeometry(.018,.022,.14,6),light);a3.position.set(-.14,.3,0);a3.rotation.z=.9;an.add(a3);
    var leg=new T.Group();leg.position.set(.32,.05,.16*s);body.add(leg);
    var lg=new T.Mesh(new T.CylinderGeometry(.05,.045,.34,8),fur);lg.position.set(.12,-.08,0);lg.rotation.z=-1.1;leg.add(lg);
    var hf=new T.Mesh(new T.SphereGeometry(.06,8,6),dark);hf.position.set(.27,-.16,0);leg.add(hf);
    (s>0?g.userData.fl1=leg:g.userData.fl2=leg);
  });
  var tail=new T.Mesh(new T.SphereGeometry(.08,8,6),light);tail.position.set(-.3,.3,0);body.add(tail);
  var scarf=new T.Mesh(new T.TorusGeometry(.17,.045,6,16),M("#3f8a5a"));scarf.rotation.y=Math.PI/2;scarf.rotation.z=.3;scarf.position.set(.42,.44,0);body.add(scarf);
  var bell=new T.Mesh(new T.SphereGeometry(.06,10,8),M("#e2b23a",.3));bell.position.set(.5,.3,0);body.add(bell);
  body.position.y=.14;
  g.userData={kind:"deer",body:body,fl1:g.userData.fl1,fl2:g.userData.fl2,bagM:bx.material,mats:[],keep:body.children.slice(0,nSled)};
  g.traverse(function(o){if(o.material)g.userData.mats.push(o.material);});
  return g;
}
function makeRunner(k,ghost){var g=k==="deer"?makeDeer(ghost):makePenguin(ghost);dressModel(g,k,ghost);return g;}

/* ── 모델·그림 파일(assets/hills, 이 노트북에서 만든 것: 출처.md). 받기 전이나 못 받으면 위의 코드 도형 그대로.
   순록·펭귄은 몸만 모델로 바꾸고 썰매·선물 상자·모자·가방(상점 색)은 코드 도형을 그대로 얹습니다.
   ?noassets 를 붙이면 파일을 받지 않습니다. ── */
var AS="../assets/hills/",AV="?v=1220-hla",NOAS=/[?&]noassets/.test(location.search),GLB={},snowMap=null,mtMap=null;
var GLBN=["deer","peng","rock","snowman","fence","pine","cocoa"];
/* 모델 놓는 자리(몸 그룹 안): [x, y, 크기] */
var BODYAT={deer:[.16,-.1,1,0],peng:[.1,-.42,1,Math.PI/2]};   /* x, y, 크기, 돌리기(모델 앞이 +x 로) */
function dressModel(g,k,ghost){
  var G=GLB[k];if(!G)return;var u=g.userData,body=u.body;
  var keep=k==="deer"?u.keep:[u.bag,u.hat];     /* 남길 코드 도형(썰매·상자 / 가방·모자) */
  body.children.slice().forEach(function(o){if(keep.indexOf(o)<0)o.visible=false;});
  var m=new T.Mesh(G.g,new T.MeshStandardMaterial(Object.assign({map:G.map,roughness:.75},ghost?{transparent:true,opacity:.38,depthWrite:false}:{})));
  m.userData.sharedGeo=true;var a=BODYAT[k];m.position.set(a[0],a[1],0);m.scale.setScalar(a[2]);m.rotation.y=a[3];body.add(m);
  u.mats.push(m.material);u.fl1=u.fl2=new T.Object3D();    /* 다리·날개 흔들기는 모델에선 쉼 */
}
/* 처음 그리기는 모델·그림을 다 받은 뒤(또는 못 받아 로딩 화면(g3kit/load.js)이 걷히면)부터: 코드 도형이 잠깐 보였다가 바뀌지 않게 */
var GLL=null,GLW={},GLF={},asReady=NOAS,asLeft=0;
function asDone(){if(asReady)return;if(--asLeft<=0)asGo();}
var asCb=[];
function asGo(){if(asReady)return;asReady=true;asCb.splice(0).forEach(function(f){try{f();}catch(e){}});if(GLB[charK]&&peng)setChar(charK,true);if(GLL)setTimeout(function(){needGLB(charK==="deer"?"peng":"deer");},1500);}   /* 다 보인 뒤 다른 캐릭터도 미리 받아 둠(바꿀 때 바로 나오게) */
function needGLB(k,cb){
  if(GLB[k]||GLF[k]||!GLL){if(cb)cb();return;}
  if(GLW[k]){if(cb)GLW[k].push(cb);return;}GLW[k]=cb?[cb]:[];
  function end(){var l=GLW[k];GLW[k]=null;l.forEach(function(f){f();});}
  GLL.load(AS+"3d/"+k+".glb"+AV,function(r){
    var mesh=null;r.scene.traverse(function(o){if(o.isMesh&&!mesh)mesh=o;});
    if(mesh){var map=mesh.material&&mesh.material.map;if(map)map.colorSpace=T.SRGBColorSpace;GLB[k]={g:mesh.geometry,map:map};useGLB(k);}else GLF[k]=1;
    end();
  },undefined,function(){GLF[k]=1;end();});
}
function loadAssets(){
  if(NOAS)return;
  G3LOAD.end(asGo);asLeft=3;      /* 모델 묶음 1 + 그림 2 */
  G3LOAD.wait(import("https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js")).then(function(m){
    GLL=new m.GLTFLoader();
    var need=GLBN.filter(function(k){return k!=="deer"&&k!=="peng"||k===charK;}),n=need.length;   /* 캐릭터는 지금 고른 것만 먼저 */
    need.forEach(function(k){needGLB(k,function(){if(--n===0)asDone();});});
  },asDone);
  var tl=new T.TextureLoader();
  tl.load(AS+"snow.webp"+AV,function(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.MirroredRepeatWrapping;snowMap=t;terrTop.material.map=t;terrTop.material.needsUpdate=true;asDone();},undefined,asDone);
  tl.load(AS+"mountains.webp"+AV,function(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=T.MirroredRepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;mtMap=t;mtPaint();asDone();},undefined,asDone);
}
function useGLB(k){
  var G=GLB[k];
  if(k==="deer"||k==="peng")return;      /* 캐릭터는 setChar 쪽에서 바꿈 */
  if(k==="pine"){pineIM.geometry=G.g;pineIM.material.dispose();pineIM.material=new T.MeshStandardMaterial({map:G.map,roughness:.85});pineSnowIM.visible=false;return;}
  if(k==="cocoa"){cocoaPool.forEach(function(c){scene.remove(c);});cocoaPool.length=0;return;}
  var ok={rock:0,snowman:1,fence:2}[k];if(obsPool[ok]){obsPool[ok].forEach(function(o){scene.remove(o);});delete obsPool[ok];}
}
function modelObj(k,ry){var G=GLB[k],g=new T.Group(),m=new T.Mesh(G.g,new T.MeshStandardMaterial({map:G.map,roughness:.8}));m.rotation.y=ry||0;g.add(m);return g;}
/* 먼 산 그림: 산 모양 판 두 장(좌우 거울)으로, 아래쪽은 그림 맨 아랫줄을 늘여 채움. 색은 눈밭 꾸미기 색을 곱함 */
function mtPaint(){
  if(!mtMap)return;
  mts.forEach(function(L){
    var tw=L.w/2,hTop=tw/4.9,g=new T.PlaneGeometry(L.w,hTop+60);g.translate(L.w/2,(hTop-60)/2,0);   /* 그림 두 장(거울)이 한 판 */
    var uv=g.attributes.uv,p=g.attributes.position;
    for(var i=0;i<uv.count;i++){uv.setXY(i,p.getX(i)/tw,p.getY(i)/hTop);}
    L.a.geometry.dispose();L.a.geometry=g;L.b.geometry=g;
    L.m.map=mtMap;L.m.transparent=true;L.m.alphaTest=.02;L.m.needsUpdate=true;
  });
  mtTint();
}
function mtTint(){if(!mtMap)return;var f=FIELDS[fieldK],w=new T.Color(1,1,1);mts.forEach(function(L){L.m.color.set(f.mt[L.j]).lerp(w,L.j?.45:.6);});}
/* ── 타임어택 밤낮: 남은 시간(d=1 한낮 … 0 한밤)에 따라 해가 지고 노을 뒤 달이 뜸. 별사탕으로 시간이 늘면 천천히 되돌아감(번쩍임 없음) ── */
var dayT=null,dayK=1,dayDrawn=-1,skyC=null,sunG=null,moonG=null,DUSK={sky:["#3a3f7a","#e89a6a","#ffd6a0"],hemi:[0xffd8b8,0x7a6a90,1],sun:0xffb070,mt:["#9a8aac","#7f7096"],snow:"#fde6d8"};
var c1=null,c2=null;
function cc(){if(!c1){c1=new T.Color();c2=new T.Color();}}
function mixC(a,b,t){cc();return c1.set(a).lerp(c2.set(b),t).getStyle();}
function mixH(a,b,t){cc();return c1.set(a).lerp(c2.set(b),t).getHex();}
function dayPal(d){
  var f=FIELDS[fieldK],n=FIELDS.night,A,B,t;
  if(d>=.5){A=f;B=DUSK;t=(1-d)*2;}else{A=DUSK;B=n;t=(.5-d)*2;}
  t=t*t*(3-2*t);
  return {sky:[0,1,2].map(function(i){return mixC(A.sky[i],B.sky[i],t);}),hemi:[mixH(A.hemi[0],B.hemi[0],t),mixH(A.hemi[1],B.hemi[1],t),A.hemi[2]+(B.hemi[2]-A.hemi[2])*t],
    sun:mixH(A.sun,B.sun,t),mt:[0,1].map(function(i){return mixC(A.mt[i],B.mt[i],t);}),snow:mixC(A.snow,B.snow,t)};
}
function buildSunMoon(){
  function disc(col,r,halo){var g=new T.Group(),m=new T.Mesh(new T.CircleGeometry(r,40),new T.MeshBasicMaterial({color:col,fog:false,transparent:true,depthWrite:false}));g.add(m);
    var h=new T.Mesh(new T.CircleGeometry(r*2.1,40),new T.MeshBasicMaterial({color:halo,fog:false,transparent:true,opacity:.18,depthWrite:false}));h.position.z=-.5;g.add(h);g.visible=false;g.renderOrder=-1;scene.add(g);return g;}
  sunG=disc(0xfff0b8,5,0xffe2a0);moonG=disc(0xf4f0de,3.6,0xc8d4ff);
}
function dayStep(dt){
  if(dayT==null){if(dayDrawn>=0){dayDrawn=-1;dayK=1;if(sunG){sunG.visible=false;moonG.visible=false;}sun.intensity=1.5;if(stars)stars.material.opacity=.7;applyField();}return;}
  dayK+=(dayT-dayK)*Math.min(1,dt*1.2);
  if(Math.abs(dayK-dayDrawn)>.004){dayDrawn=dayK;
    var P=dayPal(dayK);
    if(!skyC){skyC=canvas(8,256);if(skyTex)skyTex.dispose();skyTex=tex(skyC);scene.background=skyTex;}
    var x=skyC.getContext("2d"),g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,P.sky[0]);g.addColorStop(.55,P.sky[1]);g.addColorStop(1,P.sky[2]);x.fillStyle=g;x.fillRect(0,0,8,256);skyTex.needsUpdate=true;
    scene.fog.color.set(P.sky[2]);terrTop.material.color.set(P.snow);
    hemi.color.setHex(P.hemi[0]);hemi.groundColor.setHex(P.hemi[1]);hemi.intensity=P.hemi[2];sun.color.setHex(P.sun);sun.intensity=.6+.9*Math.min(1,dayK*1.6);
    var w=new T.Color(1,1,1);if(mtMap)mts.forEach(function(L){L.m.color.set(P.mt[L.j]).lerp(w,(L.j?.45:.6)*(.4+.6*dayK));});else mts.forEach(function(L){L.m.color.set(P.mt[L.j]);});
    if(stars){var so=Math.max(0,Math.min(1,(.45-dayK)/.35));stars.visible=so>0||!!FIELDS[fieldK].stars;stars.material.opacity=FIELDS[fieldK].stars?.7:.7*so;}
  }
  /* 해: 왼쪽 하늘 높이에서 지평선 아래로. 달: 해가 지면 오른쪽에서 떠오름 */
  var hz=camY-2,sy=hz+(dayK-.3)*60,my=hz+Math.min(.3,.55-dayK)*55;
  var hw=(camD+150)*Math.tan(cam.fov/2*Math.PI/180)*cam.aspect;   /* 먼 하늘에서 화면 반 폭: 좁은 휴대폰 화면에서도 해·달이 보이게 */
  sunG.visible=sy>hz-8;sunG.position.set(camX-hw*.5,sy,-150);sunG.children[0].material.color.setHex(mixH(0xffc070,0xfff0b8,Math.min(1,dayK*1.6)));
  moonG.visible=my>hz-6;moonG.position.set(camX+hw*.55,my,-150);
}

function dressPenguin(p,hk,bk){
  var u=p.userData,h=HATS[hk]||HATS.classic,b=BAGS[bk]||BAGS.classic;
  u.bagM.color.set(b[1]);if(u.kind==="deer")return;
  u.hat.visible=hk!=="none";
  if(hk!=="none"){u.hatM.forEach(function(m){m.color.set(h[1]);});}
  u.pom.visible=hk==="beanie";u.brim.visible=hk!=="beanie"&&hk!=="crown";u.crown.visible=hk!=="crown";u.spikes.visible=hk==="crown";
  if(hk==="straw"){u.brim.scale.set(2.1,1,2.1);u.brim.position.set(0,0,0);}else{u.brim.scale.set(1.1,1,1.1);u.brim.position.set(.18,0,0);}
}

/* ── 장애물 모양 ── 0 얼음 바위, 1 눈사람, 2 나무 울타리 */
function makeObs(k){
  var mk=["rock","snowman","fence"][k];if(GLB[mk])return modelObj(mk,k===1?-Math.PI/2:0);   /* 눈사람은 달려오는 쪽(-x)을 봄 */
  var g=new T.Group();
  if(k===0){var m=new T.Mesh(new T.IcosahedronGeometry(.62,0),mat("#bfe6f6",{roughness:.25,flatShading:true}));m.scale.set(1,.85,1);m.position.y=.4;g.add(m);
    var m2=new T.Mesh(new T.IcosahedronGeometry(.34,0),mat("#9fd2ec",{roughness:.25,flatShading:true}));m2.position.set(.45,.2,.2);g.add(m2);}
  else if(k===1){var s=mat("#fbfdff",{roughness:.9});
    var b1=new T.Mesh(new T.SphereGeometry(.45,14,10),s);b1.position.y=.4;g.add(b1);
    var b2=new T.Mesh(new T.SphereGeometry(.3,14,10),s);b2.position.y=.98;g.add(b2);
    var nose=new T.Mesh(new T.ConeGeometry(.05,.22,8),mat("#f08a2a"));nose.rotation.z=Math.PI/2;nose.position.set(-.34,1.0,0);g.add(nose);
    var sc=new T.Mesh(new T.TorusGeometry(.26,.05,6,16),mat("#3a7ad0"));sc.rotation.x=Math.PI/2;sc.position.y=.76;g.add(sc);
    [-.08,.08].forEach(function(z){var e=new T.Mesh(new T.SphereGeometry(.035,6,5),mat("#222"));e.position.set(-.26,1.08,z+.05);g.add(e);});}
  else{var w=mat("#8a5a34",{roughness:.85});
    [-.4,.4].forEach(function(x){var p=new T.Mesh(new T.BoxGeometry(.14,1.0,.14),w);p.position.set(x,.5,0);g.add(p);});
    [.35,.7].forEach(function(y){var r=new T.Mesh(new T.BoxGeometry(1.1,.12,.08),w);r.position.set(0,y,0);g.add(r);});
    var cap=new T.Mesh(new T.BoxGeometry(1.15,.08,.2),mat("#ffffff",{roughness:.9}));cap.position.y=.78;g.add(cap);}
  return g;
}
function getObs(k,i){var a=obsPool[k]||(obsPool[k]=[]);if(!a[i]){a[i]=makeObs(k);scene.add(a[i]);}return a[i];}
/* 별사탕(줍는 것): 몸 + 꼬리 하나의 모양을 여러 개(InstancedMesh)로 */
function fishGeo(){   /* 별사탕: 통통한 별 하나(앞뒤로 볼록) */
  var sh=new T.Shape();for(var i=0;i<10;i++){var a=Math.PI/2+i*Math.PI/5,r=i%2?.15:.34;var x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)sh.lineTo(x,y);else sh.moveTo(x,y);}sh.closePath();
  var g=new T.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2});g.translate(0,0,-.06);return g;
}
function mergeGeo(list){
  var pos=[],nor=[],idx=[],off=0;
  list.forEach(function(g){g=g.index?g:g;var p=g.attributes.position,n=g.attributes.normal;
    for(var i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));}
    if(g.index){for(var j=0;j<g.index.count;j++)idx.push(g.index.getX(j)+off);}else{for(var k=0;k<p.count;k++)idx.push(k+off);}
    off+=p.count;});
  var m=new T.BufferGeometry();m.setAttribute("position",new T.Float32BufferAttribute(pos,3));m.setAttribute("normal",new T.Float32BufferAttribute(nor,3));m.setIndex(idx);return m;
}
function makeCocoa(){
  if(GLB.cocoa){var mg=modelObj("cocoa",0);mg.children[0].position.y=-.25;scene.add(mg);return mg;}
  var g=new T.Group(),cup=new T.Mesh(new T.CylinderGeometry(.26,.22,.42,14),mat("#e9573f"));g.add(cup);
  var top=new T.Mesh(new T.CylinderGeometry(.23,.23,.03,14),mat("#6b3d22"));top.position.y=.2;g.add(top);
  var cream=new T.Mesh(new T.SphereGeometry(.16,10,8),mat("#fffaf0"));cream.scale.y=.6;cream.position.y=.24;g.add(cream);
  var h=new T.Mesh(new T.TorusGeometry(.12,.035,6,12),mat("#e9573f"));h.position.set(.28,0,0);g.add(h);
  scene.add(g);return g;
}
/* 배달함(400m 마다): 기둥 + 빨간 함 + 작은 깃발 + 거리 표 */
function makeBox(){
  var g=new T.Group();
  var post=new T.Mesh(new T.BoxGeometry(.14,1.6,.14),mat("#6b4a2a"));post.position.y=.8;g.add(post);
  var box=new T.Mesh(new T.BoxGeometry(.7,.5,.5),mat("#d9473a"));box.position.y=1.75;g.add(box);
  var lid=new T.Mesh(new T.CylinderGeometry(.25,.25,.7,12,1,false,0,Math.PI),mat("#d9473a"));lid.rotation.z=Math.PI/2;lid.position.y=2.0;g.add(lid);
  var flag=new T.Mesh(new T.BoxGeometry(.06,.34,.26),mat("#f2c94c"));flag.position.set(.38,1.95,.1);g.add(flag);
  var c=canvas(256,96),x=c.getContext("2d");g.userData.c=c;g.userData.x=x;
  var sign=new T.Mesh(new T.PlaneGeometry(1.6,.6),new T.MeshBasicMaterial({map:tex(c),transparent:true}));sign.position.set(0,2.75,.3);g.add(sign);g.userData.sign=sign;
  scene.add(g);return g;
}
function boxLabel(b,m){
  if(b.userData.m===m) return;b.userData.m=m;
  var x=b.userData.x;x.clearRect(0,0,256,96);x.fillStyle="rgba(30,40,60,.82)";roundRect(x,4,8,248,80,18);x.fill();
  x.fillStyle="#fff6e0";x.font="bold 46px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(m+"m",128,50);
  b.userData.sign.material.map.needsUpdate=true;
}
function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
function makeName(txt,col){
  var c=canvas(256,64),x=c.getContext("2d");x.fillStyle="rgba(20,28,44,.7)";roundRect(x,2,6,252,52,24);x.fill();
  x.fillStyle=col||"#fff";x.font="bold 30px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(String(txt).slice(0,10),128,33);
  var s=new T.Sprite(new T.SpriteMaterial({map:tex(c),transparent:true,depthWrite:false,opacity:.85}));s.scale.set(2.4,.6,1);return s;
}

/* ── 언덕 띠(눈 윗면 + 앞 얼음벽) ── */
function buildTerrain(){
  topGeo=new T.BufferGeometry();var tp=new Float32Array(NC*2*3),ti=[];
  for(var i=0;i<NC-1;i++){var a=i*2;ti.push(a,a+1,a+2,a+1,a+3,a+2);}
  topGeo.setAttribute("position",new T.BufferAttribute(tp,3));topGeo.setIndex(ti);
  topGeo.setAttribute("uv",new T.BufferAttribute(new Float32Array(NC*2*2),2));
  terrTop=new T.Mesh(topGeo,mat("#f4f8fc",{roughness:.95,emissive:0x5a6470}));terrTop.frustumCulled=false;scene.add(terrTop);
  frontGeo=new T.BufferGeometry();var fp=new Float32Array(NC*FR*3),fc=new Float32Array(NC*FR*3),fi=[];
  for(i=0;i<NC-1;i++)for(var r=0;r<FR-1;r++){a=i*FR+r;fi.push(a,a+1,a+FR,a+1,a+FR+1,a+FR);}
  frontGeo.setAttribute("position",new T.BufferAttribute(fp,3));frontGeo.setAttribute("color",new T.BufferAttribute(fc,3));frontGeo.setIndex(fi);
  terrFront=new T.Mesh(frontGeo,new T.MeshBasicMaterial({vertexColors:true}));terrFront.frustumCulled=false;scene.add(terrFront);
  /* 눈 가장자리 띠(윗면과 벽 사이 두툼한 눈) */
}
var lip=null,fov=40,kick=0,lastVy=0,prK=1,fN=0,fT=0;
function updTerrain(C,x0){
  var tu=topGeo.attributes.uv.array,tp=topGeo.attributes.position.array,fp=frontGeo.attributes.position.array,fc=frontGeo.attributes.color.array,f=FIELDS[fieldK];
  var ca=new T.Color(f.ice[0]),cb=new T.Color(f.ice[1]),cs=new T.Color(f.snow),dx=SPAN/(NC-1);
  /* 땅 앞면: 눈 → 그늘진 눈 → 다진 눈·얼음 → 깊은 곳(화면 아래까지 꽉 차게, 속이 빈 것처럼 안 보이게) */
  var FC=[cs,cs.clone().lerp(cb,.18).multiplyScalar(.93),ca.clone().lerp(cb,.55),cb.clone().multiplyScalar(.5)];
  for(var i=0;i<NC;i++){
    var x=x0+i*dx,y=C.y(Math.max(0,x)),k=i*6;
    tp[k]=x;tp[k+1]=y;tp[k+2]=ZB;tp[k+3]=x;tp[k+4]=y;tp[k+5]=ZF;
    var uq=i*4;tu[uq]=x/6;tu[uq+1]=ZB/6;tu[uq+2]=x/6;tu[uq+3]=ZF/6;   /* 눈 그림: 6m 마다 한 장 */
    for(var r=0;r<FR;r++){var j=(i*FR+r)*3,c=FC[r];fp[j]=x;fp[j+1]=y-FD[r];fp[j+2]=ZF;fc[j]=c.r;fc[j+1]=c.g;fc[j+2]=c.b;}
  }
  topGeo.attributes.position.needsUpdate=true;topGeo.attributes.uv.needsUpdate=true;topGeo.computeVertexNormals();frontGeo.attributes.position.needsUpdate=true;frontGeo.attributes.color.needsUpdate=true;
}
/* 먼 산: 넓은 톱니 모양 두 장을 이어 붙여 시차로 따라옴 */
function mtShape(seed,w,h){
  var s=new T.Shape(),r=seed;function rnd(){r=(r*9301+49297)%233280;return r/233280;}
  s.moveTo(0,-60);s.lineTo(0,0);var x=0;
  while(x<w){var pw=24+rnd()*40,ph=h*(.35+rnd()*.65),n=10;
    for(var i=1;i<=n;i++){var t=i/n;s.lineTo(x+pw*t,ph*Math.pow(Math.sin(Math.PI*t),1.6)+rnd()*.6);}x+=pw;}
  s.lineTo(w,0);s.lineTo(w,-60);s.lineTo(0,-60);return new T.ShapeGeometry(s);
}
function buildMts(){
  [[-70,.55,200,16,0],[-130,.3,280,30,1]].forEach(function(L,j){
    var g=mtShape(7+j*13,L[2],L[3]),m=new T.MeshBasicMaterial({color:FIELDS[fieldK].mt[j],fog:true});
    var a=new T.Mesh(g,m),b=new T.Mesh(g,m);scene.add(a);scene.add(b);mts.push({a:a,b:b,z:L[0],par:L[1],w:L[2],m:m,j:j});
  });
}
function updMts(cx,cy){
  mts.forEach(function(L){var off=cx*L.par,base=cx-off,k=Math.floor((cx-base-off)/L.w);
    var x0=cx-((cx*(1-L.par))%L.w+L.w)%L.w-L.w*.5;   /* 화면 중앙을 늘 덮도록 두 장 */
    L.a.position.set(x0-L.w*.25,cy*.5-8-L.j*2,L.z);L.b.position.set(x0+L.w*.75,cy*.5-8-L.j*2,L.z);});
}
function buildSnow(){
  var n=GP.soft?90:(RM?0:220);if(!n)return;
  var g=new T.BufferGeometry(),p=new Float32Array(n*3);
  for(var i=0;i<n;i++){p[i*3]=Math.random()*90-45;p[i*3+1]=Math.random()*50-20;p[i*3+2]=Math.random()*14-10;}
  g.setAttribute("position",new T.BufferAttribute(p,3));
  snowPts=new T.Points(g,new T.PointsMaterial({color:0xffffff,size:.12,transparent:true,opacity:.7,depthWrite:false}));snowPts.frustumCulled=false;scene.add(snowPts);
}
function buildStars(){
  var n=160,g=new T.BufferGeometry(),p=new Float32Array(n*3);
  for(var i=0;i<n;i++){p[i*3]=Math.random()*400-200;p[i*3+1]=Math.random()*70+8;p[i*3+2]=-150;}
  g.setAttribute("position",new T.BufferAttribute(p,3));stars=new T.Points(g,new T.PointsMaterial({color:0xfff6e0,size:.5,transparent:true,opacity:.7,depthWrite:false,sizeAttenuation:true}));stars.frustumCulled=false;scene.add(stars);
}
/* 미끄러질 때 뒤로 날리는 눈가루(작은 점 몇 개, 천천히 사라짐) */
function buildSpray(){
  var n=40,g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3));
  spray={pts:new T.Points(g,new T.PointsMaterial({color:0xffffff,size:.22,transparent:true,opacity:.8,depthWrite:false})),v:new Float32Array(n*3),life:new Float32Array(n),i:0,n:n};
  spray.pts.frustumCulled=false;scene.add(spray.pts);
}
function puff(x,y,vx,k){
  if(!spray||RM) return;
  for(var j=0;j<k;j++){var i=spray.i=(spray.i+1)%spray.n,p=spray.pts.geometry.attributes.position.array;
    p[i*3]=x-.6+Math.random()*.3;p[i*3+1]=y+.05;p[i*3+2]=(Math.random()-.5)*.8;spray.v[i*3]=-vx*.15-Math.random()*2;spray.v[i*3+1]=1.5+Math.random()*2;spray.v[i*3+2]=(Math.random()-.5);spray.life[i]=.6+Math.random()*.4;}
}
function updSpray(dt){
  if(!spray) return;var p=spray.pts.geometry.attributes.position.array;
  for(var i=0;i<spray.n;i++){if(spray.life[i]<=0){p[i*3+1]=-999;continue;}spray.life[i]-=dt;spray.v[i*3+1]-=6*dt;p[i*3]+=spray.v[i*3]*dt;p[i*3+1]+=spray.v[i*3+1]*dt;p[i*3+2]+=spray.v[i*3+2]*dt;}
  spray.pts.geometry.attributes.position.needsUpdate=true;
}

/* 전나무(눈 덮인 세모 세 겹): 언덕 뒤쪽에 드문드문. 같은 모양을 여러 개(InstancedMesh)로 그려 가벼움 */
var pineIM=null,pineSnowIM=null,lakeMesh=null,lakeGeo=null;
function buildPines(){
  var gs=[],ss=[];
  [[.0,.9,1.1],[.55,.72,.95],[1.0,.52,.8]].forEach(function(L){var c=new T.ConeGeometry(L[1],L[2],7);c.translate(0,.8+L[0],0);gs.push(c);
    var s=new T.ConeGeometry(L[1]*.62,L[2]*.42,7);s.translate(0,.8+L[0]+L[2]*.32,0);ss.push(s);});
  var tr=new T.CylinderGeometry(.12,.15,.7,6);tr.translate(0,.35,0);
  pineIM=new T.InstancedMesh(mergeGeo(gs.concat([tr])),mat("#2f6a52",{roughness:.85}),60);pineIM.frustumCulled=false;scene.add(pineIM);
  pineSnowIM=new T.InstancedMesh(mergeGeo(ss),mat("#f4f8fc",{roughness:.9,emissive:0x3a4048}),60);pineSnowIM.frustumCulled=false;scene.add(pineSnowIM);
  /* 얼음 호수 겉면: 눈 윗면 바로 위에 반짝이지 않는 매끈한 푸른 얼음 띠(구간마다 다시 만듦) */
  lakeGeo=new T.BufferGeometry();lakeGeo.setAttribute("position",new T.BufferAttribute(new Float32Array(4*3*4),3));lakeGeo.setIndex([0,1,2,1,3,2,4,5,6,5,7,6,8,9,10,9,11,10,12,13,14,13,15,14]);
  lakeMesh=new T.Mesh(lakeGeo,mat("#cdeefa",{roughness:.15,metalness:.05,emissive:0x1a3a48}));lakeMesh.frustumCulled=false;scene.add(lakeMesh);
}
function hash(n){n=Math.sin(n*127.1)*43758.5453;return n-Math.floor(n);}
function updPines(C,lo,hi){
  var M4=new T.Matrix4(),Qn=new T.Quaternion(),V=new T.Vector3(),Sc=new T.Vector3(),k=0,step=6;
  for(var cell=Math.floor(lo/step);cell*step<hi&&k<60;cell++){
    var h=hash(cell+C.seed*.013);if(h<.55)continue;
    var x=cell*step+hash(cell*3.1)*step;if(window.RN&&RN.onLake(C,x))continue;
    var z=-5.5-hash(cell*7.7)*2.5,sc=.8+hash(cell*1.9)*.9;
    V.set(x,C.y(Math.max(0,x))-.15,z);Sc.set(sc,sc,sc);M4.compose(V,Qn,Sc);pineIM.setMatrixAt(k,M4);pineSnowIM.setMatrixAt(k,M4);k++;}
  pineIM.count=pineSnowIM.count=k;pineIM.instanceMatrix.needsUpdate=pineSnowIM.instanceMatrix.needsUpdate=true;
}
function updLakes(C,lo,hi){
  var p=lakeGeo.attributes.position.array,k=0;p.fill(0);
  C.lakes.forEach(function(L){if(k>=4||L[1]<lo||L[0]>hi)return;var y=C.y(L[0])+.03,a=L[0]+1,b=L[1]-1,j=k*12;
    p[j]=a;p[j+1]=y;p[j+2]=-9;p[j+3]=a;p[j+4]=y;p[j+5]=1.21;p[j+6]=b;p[j+7]=y;p[j+8]=-9;p[j+9]=b;p[j+10]=y;p[j+11]=1.21;k++;});
  lakeGeo.attributes.position.needsUpdate=true;lakeGeo.computeVertexNormals();lakeGeo.computeBoundingSphere();
}
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(40,1,.5,400);
  hemi=new T.HemisphereLight(0xffffff,0x9db8d8,1.15);scene.add(hemi);
  sun=new T.DirectionalLight(0xfff4e0,1.5);sun.position.set(-4,10,8);scene.add(sun);
  scene.fog=new T.Fog(0xeef6fb,120,320);
  buildTerrain();buildMts();buildSnow();buildStars();buildSpray();buildPines();buildSunMoon();
  setChar(charK,true);
  shadowM=new T.Mesh(new T.CircleGeometry(.6,20),new T.MeshBasicMaterial({color:0x2a3a5a,transparent:true,opacity:.22,depthWrite:false}));shadowM.rotation.x=-Math.PI/2;scene.add(shadowM);
  fishIM=new T.InstancedMesh(fishGeo(),mat("#ffd24a",{roughness:.3,metalness:.1,emissive:0x5a4000}),80);fishIM.count=0;fishIM.frustumCulled=false;scene.add(fishIM);
  applyField();
}
function setChar(k,force){
  k=CHARS[k]?k:"deer";if(k===charK&&peng&&!force)return;charK=k;
  if(peng&&!force&&GLL&&!GLB[k]&&!GLF[k]){needGLB(k,function(){if(charK===k)setChar(k,true);});return;}   /* 새 캐릭터 모델을 받는 동안은 지금 모습 그대로 */
  if(peng){scene.remove(peng);peng.traverse(function(o){if(o.geometry&&!o.userData.sharedGeo)o.geometry.dispose();if(o.material)o.material.dispose();});}
  peng=makeRunner(k,false);peng.scale.setScalar(1.3);scene.add(peng);dressPenguin(peng,hatK,bagK);
  ghosts.forEach(function(e){scene.remove(e.p);});ghosts=[];
}
function applyField(){
  var f=FIELDS[fieldK];
  if(skyTex)skyTex.dispose();skyTex=tex(skyCanvas(f));scene.background=skyTex;skyC=null;dayDrawn=dayT==null?-1:-9;
  scene.fog.color.set(f.sky[2]);
  terrTop.material.color.set(f.snow);
  mts.forEach(function(L){L.m.color.set(f.mt[L.j]);});mtTint();
  hemi.color.set(f.hemi[0]);hemi.groundColor.set(f.hemi[1]);hemi.intensity=f.hemi[2];sun.color.set(f.sun);
  if(stars)stars.visible=!!f.stars;
  lastX0=null;
}
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,1.5)*prK);ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();
}

/* ── 한 장 그리기: R(내 달리기), C(언덕), gh(다른 사람 위치들) ── */
var camX=0,camY=8,camD=26,camOff=0,lastX0=null,tAcc=0,flap=0,roll=0,ang=0,wasG=1;
function place(R,C,dt,hold,gh){
  var a=W/H,narrow=a<.8;
  var gy=C.y(Math.max(0,R.x)),hgt=R.y-gy,sp=Math.hypot(R.vx,R.vy);
  /* 카메라: 높이·빠르기에 따라 조금 멀어짐(높이 날면 땅이 보이도록), 펭귄은 화면 왼쪽 1/3 쯤 */
  var want=(narrow?21:15)+Math.min(14,Math.max(0,hgt)*.7)+Math.min(7,sp*.12);
  camD+=(want-camD)*Math.min(1,dt*2);
  var aheadK=narrow?.22:.3,vw=2*camD*Math.tan(fov/2*Math.PI/180)*a;
  var tx=R.x+vw*aheadK,ty=(R.y+gy)/2+(narrow?1.5:2.2)+Math.max(0,hgt)*.2;
  camOff+=(vw*aheadK-camOff)*Math.min(1,dt*3);camX=R.x+camOff;if(Math.abs(camY-ty)>40)camY=ty;camY+=(ty-camY)*Math.min(1,dt*3);
  /* 빠르기 느낌: 빠를수록 화면이 살짝 넓어짐(40→47도), 내려앉을 때 카메라가 살짝 눌렸다 돌아옴. 번쩍임 없이 부드럽게 */
  var fw=40+Math.min(7,Math.max(0,sp-12)*.3);fov+=(fw-fov)*Math.min(1,dt*2);if(Math.abs(cam.fov-fov)>.05){cam.fov=fov;cam.updateProjectionMatrix();}
  kick+=(0-kick)*Math.min(1,dt*6);
  cam.position.set(camX,camY+camD*.16+kick,camD);cam.lookAt(camX,camY+kick*.6,0);
  var x0=Math.floor((camX-BEHIND-camD*.6)/(SPAN/(NC-1)))*(SPAN/(NC-1));
  if(x0!==lastX0){lastX0=x0;updTerrain(C,x0);updPines(C,x0,x0+SPAN);updLakes(C,x0,x0+SPAN);}
  updMts(camX,camY);
  if(snowPts){var sp_=snowPts.geometry.attributes.position.array,n=sp_.length/3;
    for(var i=0;i<n;i++){sp_[i*3+1]-=dt*(1.2+(i%5)*.25);sp_[i*3]+=Math.sin((tAcc+i)*.7)*dt*.3;
      var rx=sp_[i*3]-camX;if(rx<-45)sp_[i*3]+=90;else if(rx>45)sp_[i*3]-=90;
      if(sp_[i*3+1]<camY-22)sp_[i*3+1]+=44;else if(sp_[i*3+1]>camY+24)sp_[i*3+1]-=44;}
    snowPts.geometry.attributes.position.needsUpdate=true;}
  if(stars)stars.position.set(camX*.9,camY*.3,0);
  dayStep(dt);
  /* 펭귄 자세: 땅에선 비탈 각도, 공중에선 날아가는 방향으로 천천히. 누르면 몸을 웅크림(납작+날개 붙임) */
  var target=R.gnd?Math.atan(C.dy(R.x)):Math.atan2(R.vy,R.vx)*.8;
  ang+=(target-ang)*Math.min(1,dt*(R.gnd?14:5));
  peng.position.set(R.x,R.y+.36,.3);peng.rotation.z=ang;
  var u=peng.userData,tuck=hold?1:0;roll+=(tuck-roll)*Math.min(1,dt*10);
  u.body.scale.set(1-.08*roll,1+.1*roll*0-.12*roll,1);
  flap+=dt*(R.gnd?0:6);
  var open=R.gnd?(.15-roll*.15):(.9-roll*.8+Math.sin(flap)*.12*(1-roll));
  if(u.kind==="deer"){u.fl1.rotation.z=u.fl2.rotation.z=-.2+open*.5;}else{u.fl1.rotation.x=-open;u.fl2.rotation.x=open;}
  /* 부딪힌 뒤 무적 동안은 반투명(깜빡이지 않음) */
  var inv=R.inv>0&&!R.dead;u.mats.forEach(function(m){if(inv!==!!m.userData.inv){m.userData.inv=inv;m.transparent=inv;m.opacity=inv?.5:1;m.needsUpdate=true;}});
  shadowM.position.set(R.x,gy+.03,.2);shadowM.rotation.set(-Math.PI/2,0,0);var sh=Math.max(.15,1-hgt*.08);shadowM.scale.set(sh*1.4,sh*.7,1);shadowM.material.opacity=.22*sh;
  if(R.gnd&&sp>12&&Math.random()<dt*sp*.6)puff(R.x,R.y,sp,1);
  if(R.gnd&&!wasG){puff(R.x,R.y,sp,6);kick=-Math.min(.6,.05+lastVy*.04);}wasG=R.gnd;if(!R.gnd)lastVy=Math.max(0,-R.vy);
  updSpray(dt);
  /* 장애물·별사탕·코코아·배달함: 화면 안의 것만 */
  var lo=camX-camD*1.3-6,hi=camX+camD*1.3+6,cnt={},O=C.obs;
  for(var k in obsPool)obsPool[k].forEach(function(o){o.visible=false;});
  for(i=0;i<O.length;i++){var o=O[i];if(o.x<lo)continue;if(o.x>hi)break;var n_=cnt[o.k]=(cnt[o.k]||0);cnt[o.k]++;var m=getObs(o.k,n_);m.visible=true;m.position.set(o.x,C.y(o.x)-.05,-.1);m.rotation.z=Math.atan(C.dy(o.x))*.5;
    m.rotation.y=o.hit?.4:0;}
  var S=C.seeds,fc=0,M4=new T.Matrix4(),Qn=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),Sc=new T.Vector3(1,1,1),bob=Math.sin(tAcc*3)*.08,id="g"+R.id;
  for(i=0;i<S.length&&fc<80;i++){var q=S[i];if(q.x<lo)continue;if(q.x>hi)break;if(q[id])continue;
    E.set(0,Math.sin(tAcc*1.5+i)*.5,0);Qn.setFromEuler(E);V.set(q.x,C.y(q.x)+q.dy+bob,0);M4.compose(V,Qn,Sc);fishIM.setMatrixAt(fc++,M4);}
  fishIM.count=fc;fishIM.instanceMatrix.needsUpdate=true;
  var Hh=C.hp,cc=0;cocoaPool.forEach(function(c){c.visible=false;});
  for(i=0;i<Hh.length;i++){var h=Hh[i];if(h.x<lo||h[id])continue;if(h.x>hi)break;var cm=cocoaPool[cc]||(cocoaPool[cc]=makeCocoa());cc++;cm.visible=true;cm.position.set(h.x,C.y(h.x)+h.dy+bob,0);cm.rotation.y=tAcc;}
  var UE=window.RN?RN.UPG_EVERY:400,bi=0;boxPool.forEach(function(b){b.visible=false;});
  for(var mm=Math.ceil(Math.max(lo,1)/UE)*UE;mm<hi;mm+=UE){var b=boxPool[bi]||(boxPool[bi]=makeBox());bi++;b.visible=true;b.position.set(mm,C.y(mm)-.05,-1.2);boxLabel(b,mm);}
  /* 다른 사람(같은 언덕을 달리는 유령 썰매): 가까우면 반투명 썰매 + 이름, 멀면 안 보임(위쪽 막대에 거리로 나옴) */
  var gi=0;
  (gh||[]).forEach(function(g){
    if(g.x<lo||g.x>hi) return;
    var e=ghosts[gi]||(ghosts[gi]=mkGhost());gi++;
    if(e.key!==g.name+g.c){e.key=g.name+g.c;if(e.nm){e.p.remove(e.nm);e.nm.material.map.dispose();}e.nm=makeName(g.name,g.c);e.nm.position.set(0,1.5,0);e.p.add(e.nm);}
    var gy2=C.y(Math.max(0,g.x));e.p.visible=true;e.p.position.set(g.x,Math.max(g.y,gy2)+.28,-2.2);e.p.userData.body.rotation.z=g.a||Math.atan(C.dy(g.x));
  });
  for(;gi<ghosts.length;gi++)ghosts[gi].p.visible=false;
}
function mkGhost(){var p=makeRunner(charK,true);scene.add(p);return {p:p,key:"",nm:null};}

/* ── 돌리기 ── */
var mode="demo",hook=null,demoR=null,last=0,RNg=function(){return window.RN;};
function demoStep(dt){
  var RN=RNg();if(!RN) return null;
  if(!demoR||demoR.dead||demoR.x>3000){demoR=RN.newRun(1+Math.floor(Math.random()*30000));demoR.id="demo";demoR.hp=99;demoR.mhp=99;}
  var n=Math.round(dt*60);for(var i=0;i<n;i++){if(demoR.ch){RN.choose(demoR,0);}var h=RN.bot(demoR,3,Math.random);demoR._h=h;RN.step(demoR,h);}
  return {R:demoR,C:demoR.c,hold:demoR._h,gh:[]};
}
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||!ren) return;
  var dt=Math.min(.05,last?(now-last)/1000:.016);
  if(!GP.go(now)) return;
  if(GP.soft&&now-last<30) return;
  if(!asReady){ren.clear();return;}   /* 받는 동안은 하늘색만 */
  last=now;tAcc+=dt;
  /* 느린 그래픽(가속은 켜졌지만 약한 노트북 등): 2초 평균이 40장 아래면 화면 해상도를 조금씩 낮춤(최저 0.6배). 가속 꺼짐은 gpu.js 가 따로 줄임 */
  if(!GP.soft&&prK>.6&&mode==="play"){fN++;fT+=dt;if(fT>=2){if(fN/fT<40){prK=Math.max(.6,prK*.85);size();}fN=0;fT=0;}}
  var st=null;
  if(mode==="play"&&hook) st=hook(dt);
  else if(mode==="demo") st=RM?(demoR?{R:demoR,C:demoR.c,gh:[]}:demoStep(1/60)):demoStep(dt);
  if(!st||!st.R) return;
  dayT=mode==='play'&&st.day!=null?Math.max(0,Math.min(1,st.day)):null;
  place(st.R,st.C,dt,st.hold,st.gh);
  ren.render(scene,cam);
}
var HV=window.HV={
  FIELDS:FIELDS,HATS:HATS,BAGS:BAGS,CHARS:CHARS,
  setChar:function(k){if(scene)setChar(k);else charK=CHARS[k]?k:"deer";},
  init:function(c){cv=c;return import("three").then(function(m){
    T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"low-power"}));GP.tune(ren,T);
    ren.outputColorSpace=T.SRGBColorSpace;ren.setClearColor(0xb9dcf6,1);
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);loadAssets();
  });},
  ready:function(){return !!ren;},
  whenAssets:function(f){if(asReady)f();else asCb.push(f);},   /* 모델·그림을 다 받은 뒤(배경음 같은 큰 파일은 그다음에 받게) */
  demo:function(){mode="demo";},
  play:function(f){mode="play";hook=f;},
  setField:function(k){k=FIELDS[k]?k:"classic";if(k===fieldK)return;fieldK=k;if(scene)applyField();},
  setLook:function(h,b){hatK=HATS[h]?h:"classic";bagK=BAGS[b]?b:"classic";if(peng)dressPenguin(peng,hatK,bagK);},
  puff:function(x,y,k){puff(x,y,10,k||8);},
  field:function(){return fieldK;},
  scr:function(x,y){var v=new T.Vector3(x,y,0).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
};
})();
