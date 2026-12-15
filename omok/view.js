/* 오목 3D 화면. 판 상태를 받아 그리기만 합니다(규칙 판단 없음).
   바둑판·돌·방은 전부 코드로 만든 도형입니다. 한 칸 = 1, 판 가운데(8,8 자리)가 (0,0). */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:120,bot:120},N=15,H0=(N-1)/2;
var board,boardMat,frameMat,stoneGeo,inst=[null,null],mats=[null,null],cnt=[0,0],slot={},lastMark,ghost,ghostMat,banMarks=[],lineMesh=[],anims=[],soft=[];
var input=null,hoverI=-1,armI=-1,boardK="classic",stoneK=["classic","classic"],lastI=-1,cur=[];
var BOARDS={
  classic:{wood:"#d8a85c",dark:"#b98336",ln:"#3b2512",fr:"#7a4a22",room:"#2b1d14",rug:"#5a3a2a"},
  maple:{wood:"#e3a06a",dark:"#c06a3a",ln:"#4a1f10",fr:"#8a3a1e",room:"#2e1a14",rug:"#7a3326"},
  ebony:{wood:"#3a2c26",dark:"#241a16",ln:"#e9d7b0",fr:"#15100d",room:"#141016",rug:"#2a2238"},
  jade:{wood:"#9ccfb2",dark:"#6fae8d",ln:"#1d4a35",fr:"#2f6a4e",room:"#12241c",rug:"#24493a"},
  paper:{wood:"#f1e6cf",dark:"#e0d0ac",ln:"#5a4a3a",fr:"#a38a64",room:"#2a2622",rug:"#55473a",paper:true},
  night:{wood:"#27315e",dark:"#1a2148",ln:"#c9d3ff",fr:"#11162e",room:"#0b0d1c",rug:"#1d2244",stars:true},
  gold:{wood:"#e8c46a",dark:"#c99a34",ln:"#5a3a08",fr:"#6b1f2b",room:"#261418",rug:"#5c1b26"}
};
var STONES={
  classic:[{c:"#16171a",r:.32,m:0},{c:"#f4f1e8",r:.28,m:0}],
  shell:[{c:"#2b3036",r:.55,m:0},{c:"#fffdf6",r:.18,m:0,sheen:true}],
  glass:[{c:"#1d3550",r:.05,m:0,op:.88},{c:"#e8f4ff",r:.05,m:0,op:.82}],
  wood:[{c:"#5a3a22",r:.8,m:0,grain:true},{c:"#e7c48e",r:.8,m:0,grain:true}],
  candy:[{c:"#7a3a8a",r:.2,m:0,swirl:"#e9a3f0"},{c:"#ffe0ea",r:.2,m:0,swirl:"#ff8fb0"}],
  star:[{c:"#141a3a",r:.3,m:.1,stars:true},{c:"#dfe6ff",r:.25,m:.05,stars:true}],
  gold:[{c:"#3a2a12",r:.32,m:.35,ring:"#d9a53a"},{c:"#f3d277",r:.3,m:.45}]
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function cx(i){return i%N-H0;}function cz(i){return ((i/N)|0)-H0;}
function boardTex(k){
  var d=BOARDS[k]||BOARDS.classic,S=1024,U=S/(N+1),c=canvas(S,S),x=c.getContext("2d"),r=rng(11),i;
  x.fillStyle=d.wood;x.fillRect(0,0,S,S);
  if(d.paper){for(i=0;i<1400;i++){x.fillStyle="rgba(120,100,70,"+(r()*.06)+")";x.fillRect(r()*S,r()*S,1+r()*3,1+r()*3);}}
  else for(i=0;i<120;i++){var y=r()*S;x.strokeStyle="rgba("+(r()<.5?"0,0,0":"255,240,210")+","+(.03+r()*.07)+")";x.lineWidth=1+r()*5;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y+r()*30-15,S*.7,y+r()*30-15,S,y+r()*20-10);x.stroke();}
  if(d.stars)for(i=0;i<260;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.45)+")";x.beginPath();x.arc(r()*S,r()*S,.8+r()*1.8,0,7);x.fill();}
  x.strokeStyle=d.ln;x.lineWidth=2.4;
  for(i=0;i<N;i++){var p=U+i*U;x.beginPath();x.moveTo(U,p);x.lineTo(S-U,p);x.stroke();x.beginPath();x.moveTo(p,U);x.lineTo(p,S-U);x.stroke();}
  x.lineWidth=5;x.strokeRect(U,U,S-2*U,S-2*U);
  x.fillStyle=d.ln;[3,7,11].forEach(function(a){[3,7,11].forEach(function(b){x.beginPath();x.arc(U+a*U,U+b*U,U*.13,0,7);x.fill();});});
  return tex(c);
}
function stoneTex(look,col){
  var d=(STONES[look]||STONES.classic)[col];if(!d.grain&&!d.swirl&&!d.stars&&!d.ring&&!d.sheen)return null;
  var c=canvas(256,256),x=c.getContext("2d"),r=rng(col?5:9),i;x.fillStyle=d.c;x.fillRect(0,0,256,256);
  if(d.grain)for(i=0;i<40;i++){x.strokeStyle="rgba(0,0,0,"+(.05+r()*.12)+")";x.lineWidth=1+r()*3;x.beginPath();var y=r()*256;x.moveTo(0,y);x.bezierCurveTo(80,y+r()*16-8,170,y+r()*16-8,256,y);x.stroke();}
  if(d.swirl)for(i=0;i<6;i++){x.strokeStyle=d.swirl;x.lineWidth=10;x.beginPath();x.moveTo(i*48-20,0);x.lineTo(i*48+60,256);x.stroke();}
  if(d.stars)for(i=0;i<70;i++){x.fillStyle=col?"rgba(90,110,200,"+(.3+r()*.5)+")":"rgba(255,255,230,"+(.3+r()*.6)+")";x.beginPath();x.arc(r()*256,r()*256,.8+r()*2.2,0,7);x.fill();}
  if(d.ring){x.strokeStyle=d.ring;x.lineWidth=14;x.beginPath();x.moveTo(0,140);x.lineTo(256,140);x.stroke();}
  if(d.sheen)for(i=0;i<9;i++){x.strokeStyle="rgba(200,210,230,.35)";x.lineWidth=3;x.beginPath();x.moveTo(0,i*30+8);x.bezierCurveTo(80,i*30-6,170,i*30+20,256,i*30+4);x.stroke();}
  return tex(c);
}
function stoneMat(look,col){
  var d=(STONES[look]||STONES.classic)[col],o={color:d.c,roughness:d.r,metalness:d.m},t=stoneTex(look,col);
  if(t){o.map=t;o.color="#ffffff";}
  if(d.op){o.transparent=true;o.opacity=d.op;}
  return new T.MeshStandardMaterial(o);
}
function makeInst(col){
  if(inst[col]){board.remove(inst[col]);inst[col].dispose();if(mats[col].map)mats[col].map.dispose();mats[col].dispose();}
  mats[col]=stoneMat(stoneK[col],col);
  var m=new T.InstancedMesh(stoneGeo,mats[col],120);m.count=0;m.castShadow=true;m.frustumCulled=false;board.add(m);inst[col]=m;cnt[col]=0;
}
var M4=null;
function setInst(col,k,i,y,s){M4.makeScale(s,s,s);M4.setPosition(cx(i),.06+(y||0),cz(i));inst[col].setMatrixAt(k,M4);inst[col].instanceMatrix.needsUpdate=true;}
function build(){
  scene=new T.Scene();var d=BOARDS[boardK];scene.background=new T.Color(d.room);
  cam=new T.PerspectiveCamera(36,1,.5,200);M4=new T.Matrix4();
  scene.add(new T.HemisphereLight("#fff3e0","#3a2a1c",.95));
  var sun=new T.DirectionalLight("#fff4e2",1.55);sun.position.set(-6,16,8);sun.castShadow=true;var sh=G3GPU.shadow(1024);sun.shadow.mapSize.set(sh,sh);
  var sc=sun.shadow.camera;sc.left=-11;sc.right=11;sc.top=11;sc.bottom=-11;sc.near=4;sc.far=40;sun.shadow.bias=-.0006;scene.add(sun);
  var fill=new T.DirectionalLight("#c9d8ff",.35);fill.position.set(8,6,-6);scene.add(fill);
  /* 바닥과 방석 */
  var floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:d.room,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.05;floor.receiveShadow=true;scene.add(floor);floor.name="floor";
  var rug=new T.Mesh(new T.CircleGeometry(15,48),new T.MeshStandardMaterial({color:d.rug,roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.y=-1.04;rug.receiveShadow=true;scene.add(rug);rug.name="rug";
  board=new T.Group();scene.add(board);
  boardMat=new T.MeshStandardMaterial({map:boardTex(boardK),roughness:.62});
  frameMat=new T.MeshStandardMaterial({color:d.dark,roughness:.7});
  var top=new T.Mesh(new T.BoxGeometry(N+1,.9,N+1),[frameMat,frameMat,boardMat,frameMat,frameMat,frameMat]);top.position.y=-.45;top.receiveShadow=true;top.castShadow=true;board.add(top);
  var legM=new T.MeshStandardMaterial({color:d.fr,roughness:.6});
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(p){var l=new T.Mesh(new T.CylinderGeometry(.75,.55,.25,16),legM);l.position.set(p[0]*(H0-.2),-1.0,p[1]*(H0-.2));board.add(l);});
  board.userData.leg=legM;
  stoneGeo=new T.SphereGeometry(.46,28,16);stoneGeo.scale(1,.42,1);
  makeInst(0);makeInst(1);
  lastMark=new T.Mesh(new T.TorusGeometry(.17,.035,8,24),new T.MeshBasicMaterial({color:"#e0462c"}));lastMark.rotation.x=-Math.PI/2;lastMark.visible=false;board.add(lastMark);
  ghostMat=new T.MeshStandardMaterial({color:"#16171a",transparent:true,opacity:.45,roughness:.4});
  ghost=new T.Mesh(stoneGeo,ghostMat);ghost.visible=false;board.add(ghost);
  var bm=new T.MeshBasicMaterial({color:"#d2402c",transparent:true,opacity:.75});
  for(var i=0;i<40;i++){var g=new T.Group(),a=new T.Mesh(new T.BoxGeometry(.5,.02,.08),bm),b=a.clone();a.rotation.y=Math.PI/4;b.rotation.y=-Math.PI/4;g.add(a,b);g.visible=false;g.position.y=.03;board.add(g);banMarks.push(g);}
  var lm=new T.MeshBasicMaterial({color:"#ffd25a",transparent:true,opacity:.0});
  for(i=0;i<9;i++){var q=new T.Mesh(new T.TorusGeometry(.5,.05,8,28),lm);q.rotation.x=-Math.PI/2;q.visible=false;board.add(q);lineMesh.push(q);}
  board.userData.lineMat=lm;
}
function paintBoard(){
  var d=BOARDS[boardK];if(boardMat.map)boardMat.map.dispose();boardMat.map=boardTex(boardK);boardMat.needsUpdate=true;
  frameMat.color.set(d.dark);board.userData.leg.color.set(d.fr);scene.background.set(d.room);
  scene.getObjectByName("floor").material.color.set(d.room);scene.getObjectByName("rug").material.color.set(d.rug);
  ghostMat.color.set(ghostCol?"#f4f1e8":"#16171a");lastMark.material.color.set(boardK==="ebony"||boardK==="night"?"#ff8a6a":"#e0462c");dirty=true;
}
var ghostCol=0;
/* 판 전체를 그대로 놓기(애니메이션 없음) */
function sync(b,mv){
  cur=b.slice();cnt=[0,0];slot={};
  (mv||[]).forEach(function(i){var c=b[i];if(c!==0&&c!==1)return;slot[i]=[c,cnt[c]];setInst(c,cnt[c]++,i,0,1);});
  for(var i=0;i<b.length;i++)if((b[i]===0||b[i]===1)&&!slot[i]){var c2=b[i];slot[i]=[c2,cnt[c2]];setInst(c2,cnt[c2]++,i,0,1);}
  inst[0].count=cnt[0];inst[1].count=cnt[1];
  lastI=mv&&mv.length?mv[mv.length-1]:-1;mark();dirty=true;
}
function mark(){if(lastI>=0&&slot[lastI]){lastMark.visible=true;lastMark.position.set(cx(lastI),.27,cz(lastI));}else lastMark.visible=false;dirty=true;}
function anim(ms,step,end){anims.push({t0:performance.now(),ms:ms,step:step,end:end});dirty=true;}
function ev(n){if(OV.onEvent)OV.onEvent(n);}
function drop(i,c,cb){
  if(slot[i]){cb&&cb();return;}
  var k=cnt[c]++;inst[c].count=cnt[c];slot[i]=[c,k];cur[i]=c;lastMark.visible=false;
  anim(230*OV.speed,function(u){var e=1-Math.pow(1-u,3);setInst(c,k,i,(1-e)*1.6,1+(1-u)*.15);},function(){setInst(c,k,i,0,1);ev("put");lastI=i;mark();ripple(i);cb&&cb();});
}
function ripple(i){
  var m=new T.Mesh(new T.RingGeometry(.4,.48,32),new T.MeshBasicMaterial({color:"#fff6dc",transparent:true,opacity:.5,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(cx(i),.02,cz(i));board.add(m);soft.push({m:m,t0:performance.now(),ms:520});dirty=true;
}
function showLine(a){
  lineMesh.forEach(function(q,k){var i=a&&a[k];q.visible=i!=null;if(q.visible)q.position.set(cx(i),.29,cz(i));});
  board.userData.lineMat.opacity=0;if(a){anim(700,function(u){board.userData.lineMat.opacity=.85*u;});ev("line");}
  dirty=true;
}
/* ── 카메라: 판 네 귀퉁이가 위아래 띠 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var wide=W>H*1.15,el=(wide?58:66)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3();
  var e=H0+1.05,pts=[[-e,0,-e],[e,0,-e],[-e,0,e],[e,0,e],[-e,-.9,e],[e,-.9,e]];
  var lo=8,hi=120,i,d,mx,mn,mw;
  function test(d){
    cam.position.set(0,Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    return mw<=.97&&mx-mn<=(top-bot)*.98;
  }
  for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,0,Math.round(off),W,H);cam.updateProjectionMatrix();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
/* 화면 좌표 → 칸 번호(판 밖이면 -1) */
var ray=null,ndc=null,plane=null,hit=null;
function cellAt(e){
  var r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  ray.setFromCamera(ndc,cam);if(!ray.ray.intersectPlane(plane,hit))return -1;
  var x=Math.round(hit.x+H0),z=Math.round(hit.z+H0);
  if(x<0||z<0||x>=N||z>=N||Math.abs(hit.x+H0-x)>.62||Math.abs(hit.z+H0-z)>.62)return -1;
  return z*N+x;
}
function setGhost(i){
  if(i<0||!input||cur[i]===0||cur[i]===1){ghost.visible=false;dirty=true;return;}
  ghost.visible=true;ghost.position.set(cx(i),.06,cz(i));ghostMat.opacity=input.can(i)?(i===armI?.78:.45):.18;dirty=true;
}
function onMove(e){if(!input||anims.length||e.pointerType!=="mouse")return;var i=cellAt(e);if(i!==hoverI){hoverI=i;setGhost(i);if(OV.onHover)OV.onHover(i);}}
function onDown(e){
  if(!input||anims.length) return;
  var i=cellAt(e);if(i<0){armI=-1;setGhost(-1);if(OV.onArm)OV.onArm(-1);return;}
  if(cur[i]===0||cur[i]===1) return;
  var why=input.can(i);
  if(e.pointerType==="mouse"){if(why===true){input.put(i);}else if(OV.onBan)OV.onBan(i,why);return;}
  /* 손가락: 한 번 누르면 자리 보여 주기, 같은 자리를 한 번 더 누르면 둠 */
  if(armI===i&&why===true){armI=-1;input.put(i);return;}
  armI=i;setGhost(i);if(OV.onArm)OV.onArm(i,why);
}
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];var u=Math.min(1,(now-a.t0)/a.ms);if(u<0)u=0;a.step(u);if(u>=1)done.push(a);}
  if(anims.length) dirty=true;
  if(soft.length){soft=soft.filter(function(f){var u=(now-f.t0)/f.ms;if(u>=1){board.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();return false;}u=Math.max(0,u);f.m.scale.setScalar(1+u*1.4);f.m.material.opacity=.5*(1-u);return true;});dirty=true;}
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});dirty=true;}
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);OV.frames++;}
}
var OV={
  frames:0,speed:1,onEvent:null,onArm:null,onBan:null,onHover:null,BOARDS:BOARDS,STONES:STONES,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      ray=new T.Raycaster();ndc=new T.Vector2();plane=new T.Plane(new T.Vector3(0,1,0),-.06);hit=new T.Vector3();
      build();layout();cv.addEventListener("pointerdown",onDown);cv.addEventListener("pointermove",onMove);
      cv.addEventListener("pointerleave",function(){if(hoverI>=0&&armI<0){hoverI=-1;setGhost(-1);}});
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  busy:function(){return anims.length>0;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  sync:function(b,mv,line){
    if(!ren)return;anims=[];sync(b,mv);
    lineMesh.forEach(function(q,k){var i=line&&line[k];q.visible=i!=null;if(q.visible)q.position.set(cx(i),.29,cz(i));});
    board.userData.lineMat.opacity=line?.85:0;dirty=true;},
  drop:function(i,c,cb){if(!ren){cb&&cb();return;}OV.input(null);drop(i,c,cb);},
  line:function(a){if(ren)showLine(a);},
  /* 둘 수 있게 하기. o={col 내 돌 색, can(i) → true 또는 못 두는 까닭, put(i)} */
  input:function(o){input=o||null;armI=-1;hoverI=-1;if(o){ghostCol=o.col;ghostMat.color.set(o.col?"#f4f1e8":"#16171a");}if(ren)setGhost(-1);},
  armed:function(){return armI;},
  disarm:function(){armI=-1;if(ren)setGhost(-1);},
  bans:function(list){if(!ren)return;banMarks.forEach(function(g,k){var i=list&&list[k];g.visible=i!=null;if(g.visible)g.position.set(cx(i),.03,cz(i));});dirty=true;},
  setBoard:function(k){k=BOARDS[k]?k:"classic";if(k===boardK)return;boardK=k;if(ren)paintBoard();},
  /* 흑·백 돌 꾸미기(사람마다 자기 돌 색에) */
  setStones:function(kb,kw){kb=STONES[kb]?kb:"classic";kw=STONES[kw]?kw:"classic";if(!ren||(kb===stoneK[0]&&kw===stoneK[1]))return false;
    var keep=[cnt[0],cnt[1]],b=cur.slice(),mv=Object.keys(slot).map(Number);stoneK=[kb,kw];makeInst(0);makeInst(1);
    cnt=[0,0];slot={};mv.forEach(function(i){var c=b[i];slot[i]=[c,cnt[c]];setInst(c,cnt[c]++,i,0,1);});inst[0].count=cnt[0];inst[1].count=cnt[1];void keep;mark();dirty=true;return true;},
  demo:function(){if(!ren)return;OV.input(null);OV.bans(null);var b=[],mv=[106,112,97,96,113,98,127,111,82,142,128,114,81,66];for(var i=0;i<N*N;i++)b.push(-1);mv.forEach(function(i,k){b[i]=k%2;});sync(b,mv);showLine(null);},
  at:function(i){var v=new T.Vector3(cx(i),.1,cz(i));v.project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];},
  state:function(){return {busy:anims.length,board:boardK,stones:stoneK.slice(),last:lastI,armed:armI,n:cnt[0]+cnt[1]};}
};
window.OV=OV;
})();
