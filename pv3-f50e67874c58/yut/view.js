/* 윷놀이 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   판·말·윷가락·마루는 전부 코드로 직접 만든 도형과 그림입니다(외부 그림·모델 없음).
   판 가운데가 (0,0), 칸 사이 2. 참먹이(0번 칸)가 오른쪽 앞. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:120,bot:120};
var world,boardMat,frameMat,sticks=[],tokens=[],bases=[],seats=[],pos=[],anims=[],soft=[],pick=null,canThrow=null,turnSeat=-1,trayGlow,trays=[];
var boardK="classic",stickK="classic",skillOn=false,trapMk=[],treasMk=[],nodeRings=[],traps=[];
var COL=["#d9452f","#2f6fd0","#e2a91c","#2a9a5e"],DARK=["#8f2618","#1d4691","#9c7208","#196b3f"];
var BOARDS={
  classic:{bg:"#efe2c4",ln:"#3b2a1d",st:"#fffaf0",cn:"#c8452f",fr:"#6b4426",grain:"rgba(120,80,40,.10)"},
  mat:{bg:"#cfae6a",ln:"#4a3214",st:"#f3e2b4",cn:"#9b3a1f",fr:"#7a5424",weave:true},
  silk:{bg:"#8e1f2a",ln:"#f1c96b",st:"#b8323e",cn:"#f1c96b",fr:"#3b0f14",silk:true},
  snow:{bg:"#e9f1f7",ln:"#4f6f90",st:"#ffffff",cn:"#3f7fb8",fr:"#8fa6bd",flakes:true},
  night:{bg:"#1b2340",ln:"#d9c58a",st:"#2b3560",cn:"#f2d27a",fr:"#0f142a",stars:true,moon:true},
  royal:{bg:"#2f6b55",ln:"#f6e7b8",st:"#f6e7b8",cn:"#c0392b",fr:"#8c2a1e",dan:true}
};
var STICKS={
  classic:{flat:"#ecd3a2",round:"#8a5a34",ink:"#3f2412"},
  bamboo:{flat:"#ece6ae",round:"#7f9a3a",ink:"#3f5a1a",nodes:true},
  lacquer:{flat:"#f4d9a8",round:"#9b1c1c",ink:"#e6b34a",gloss:true},
  jade:{flat:"#dff3e3",round:"#5fa77a",ink:"#2c6b47",gloss:true},
  najeon:{flat:"#f2efe6",round:"#15151c",ink:"#bfe3ff",shell:true,gloss:true},
  star:{flat:"#e8ecff",round:"#1d2a5c",ink:"#ffe27a",stars:true},
  gold:{flat:"#fff1c2",round:"#c9962c",ink:"#6b4a10",metal:true}
};
var TOKENS={
  classic:{shape:"disc",h:.3},jar:{shape:"jar",h:.52},pebble:{shape:"pebble",h:.36},lantern:{shape:"lantern",h:.56},
  bead:{shape:"bead",h:.62},gat:{shape:"gat",h:.5},gold:{shape:"disc",h:.3,gold:true}
};
/* ── 칸 자리 ── */
var NODE=[];
(function(){
  NODE[0]=[5,5];for(var i=1;i<=4;i++)NODE[i]=[5,5-2*i];NODE[5]=[5,-5];
  for(i=6;i<=9;i++)NODE[i]=[5-2*(i-5),-5];NODE[10]=[-5,-5];
  for(i=11;i<=14;i++)NODE[i]=[-5,-5+2*(i-10)];NODE[15]=[-5,5];
  for(i=16;i<=19;i++)NODE[i]=[-5+2*(i-15),5];
  var t=[1/3,2/3,1,4/3,5/3];
  [20,21,22,23,24].forEach(function(n,j){NODE[n]=[5-10*t[j]/2,-5+10*t[j]/2];});
  [25,26,22,27,28].forEach(function(n,j){NODE[n]=[-5+10*t[j]/2,-5+10*t[j]/2];});
})();
var TRAYP=[[4.3,8.75],[4.3,-8.75],[-4.3,-8.75],[-4.3,8.75]],TRAYW=[[8.75,4.3],[8.75,-4.3],[-8.75,-4.3],[-8.75,4.3]],TRAY=TRAYP.map(function(x){return x.slice();}),TRAY2=[0,2];
function moveTrays(src){
  if(TRAY[0][0]===src[0][0]&&TRAY[0][1]===src[0][1])return;
  for(var j=0;j<4;j++){TRAY[j][0]=src[j][0];TRAY[j][1]=src[j][1];if(trays[j*2]){trays[j*2].position.set(TRAY[j][0],-.52,TRAY[j][1]);trays[j*2+1].position.set(TRAY[j][0],-.42,TRAY[j][1]);}}
  if(trayGlow&&turnSeat>=0&&seats[turnSeat]){var p=trayOf(turnSeat);trayGlow.position.set(p[0],-.4,p[1]);}
  if(!anims.length&&tokens.length)snap(pos);
}
function trayOf(s){var n=seats.length;return TRAY[n===2?TRAY2[s]:s];}
function traySpot(s,k){var t=trayOf(s),o=[[-.55,-.55],[.55,-.55],[-.55,.55],[.55,.55]][k%4];return [t[0]+o[0],t[1]+o[1]];}

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=G3GPU.soft?1:8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function boardTex(k){
  var d=BOARDS[k]||BOARDS.classic,U=100,S=1300,c=canvas(S,S),x=c.getContext("2d"),r=rng(11),i;
  function P(n){return [(NODE[n][0]+6.5)*U,(NODE[n][1]+6.5)*U];}
  x.fillStyle=d.bg;x.fillRect(0,0,S,S);
  if(d.grain){x.strokeStyle=d.grain;for(i=0;i<70;i++){var y=r()*S;x.lineWidth=1+r()*3;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y+r()*30-15,S*.6,y+r()*30-15,S,y+r()*20-10);x.stroke();}}
  if(d.weave){for(var a=0;a<S;a+=26)for(var b=0;b<S;b+=26){x.fillStyle=((a+b)/26)%2?"rgba(90,60,20,.16)":"rgba(255,240,200,.12)";x.fillRect(a,b,26,26);x.strokeStyle="rgba(80,50,15,.25)";x.lineWidth=1;x.beginPath();x.moveTo(a,b+((a/26)%2?13:4));x.lineTo(a+26,b+((a/26)%2?13:4));x.stroke();}}
  if(d.silk){for(i=0;i<40;i++){x.strokeStyle="rgba(255,210,140,"+(.04+r()*.05)+")";x.lineWidth=2;x.beginPath();var cx=r()*S,cy=r()*S;x.arc(cx,cy,30+r()*40,0,Math.PI*1.4);x.stroke();}}
  if(d.flakes)for(i=0;i<160;i++){x.fillStyle="rgba(120,160,200,"+(.12+r()*.18)+")";x.beginPath();x.arc(r()*S,r()*S,2+r()*4,0,7);x.fill();}
  if(d.stars)for(i=0;i<260;i++){x.fillStyle="rgba(255,255,255,"+(.2+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*S,1+r()*2,0,7);x.fill();}
  if(d.moon){x.fillStyle="rgba(255,236,170,.9)";x.beginPath();x.arc(S*.5,S*.5,U*1.25,0,7);x.fill();x.fillStyle=d.bg;x.globalAlpha=.25;x.beginPath();x.arc(S*.5+U*.35,S*.5-U*.2,U*1.1,0,7);x.fill();x.globalAlpha=1;}
  if(d.dan){var cs=["#c0392b","#f6e7b8","#2b4c9b","#f1c40f"];for(i=0;i<4;i++){x.strokeStyle=cs[i];x.lineWidth=12;x.strokeRect(16+i*12,16+i*12,S-32-i*24,S-32-i*24);}}
  /* 길: 바깥 네모와 두 대각선 */
  x.strokeStyle=d.ln;x.lineWidth=9;x.lineCap="round";
  x.beginPath();[0,5,10,15,0].forEach(function(n,j){var p=P(n);if(j)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1]);});x.stroke();
  [[5,15],[10,0]].forEach(function(l){var a=P(l[0]),b=P(l[1]);x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke();});
  /* 칸 */
  for(var n=0;n<=28;n++){
    var p=P(n),big=n%5===0&&n<20||n===22,rad=big?U*.62:U*.4;
    x.beginPath();x.arc(p[0],p[1],rad,0,7);x.fillStyle=big?d.cn:d.st;x.fill();x.lineWidth=6;x.strokeStyle=d.ln;x.stroke();
    if(big){x.beginPath();x.arc(p[0],p[1],rad*.7,0,7);x.lineWidth=4;x.strokeStyle=d.st;x.stroke();}
  }
  /* 참먹이 표시와 가는 방향 화살 */
  var p0=P(0);x.fillStyle=d.ln;x.font="bold 46px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("참먹이",p0[0]-U*.2,p0[1]+U*.95);
  var p1=P(1),p2=P(2);x.save();x.translate((p1[0]+p2[0])/2+U*.6,(p1[1]+p2[1])/2);x.fillStyle=d.cn;x.beginPath();x.moveTo(0,-U*.3);x.lineTo(U*.2,0);x.lineTo(-U*.2,0);x.closePath();x.fill();x.fillRect(-U*.06,0,U*.12,U*.3);x.restore();
  return tex(c);
}
function floorTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(3),i;x.fillStyle="#6b4a2f";x.fillRect(0,0,512,512);
  for(i=0;i<8;i++){x.fillStyle="rgba("+(i%2?"255,220,170":"0,0,0")+",.05)";x.fillRect(i*64,0,64,512);x.fillStyle="rgba(0,0,0,.28)";x.fillRect(i*64,0,2,512);}
  for(i=0;i<160;i++){var X=r()*512;x.strokeStyle="rgba("+(r()<.5?"40,20,8":"200,150,95")+","+(.05+r()*.09)+")";x.lineWidth=.6+r()*2;x.beginPath();x.moveTo(X,0);x.bezierCurveTo(X+r()*10-5,170,X+r()*10-5,340,X,512);x.stroke();}
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,5);return t;
}
function clothTex(){var c=canvas(256,256),x=c.getContext("2d");x.fillStyle="#2f4f6b";x.fillRect(0,0,256,256);
  x.strokeStyle="#e9d7a8";x.lineWidth=6;x.strokeRect(12,12,232,232);x.strokeStyle="#c8452f";x.lineWidth=3;x.strokeRect(24,24,208,208);
  for(var i=0;i<4;i++){x.save();x.translate(128,128);x.rotate(i*Math.PI/2);x.fillStyle="rgba(233,215,168,.35)";x.beginPath();x.ellipse(0,-60,14,30,0,0,7);x.fill();x.restore();}
  return tex(c);}
/* 윷가락 그림: 배(평평한 면)와 등(둥근 면). mark = 빽도 표시 */
var STEX={};
function stickTex(k,flat,mark){
  var key=k+(flat?"f":"r")+(mark?"m":"");if(STEX[key])return STEX[key];
  var d=STICKS[k]||STICKS.classic,c=canvas(512,96),x=c.getContext("2d"),r=rng(5+(flat?1:0)),i;
  x.fillStyle=flat?d.flat:d.round;x.fillRect(0,0,512,96);
  for(i=0;i<26;i++){var y=r()*96;x.strokeStyle="rgba("+(flat?"120,80,40":"0,0,0")+","+(.06+r()*.08)+")";x.lineWidth=1+r()*2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(170,y+r()*6-3,340,y+r()*6-3,512,y);x.stroke();}
  if(d.nodes){x.fillStyle="rgba(60,80,20,.45)";[120,256,392].forEach(function(a){x.fillRect(a,0,6,96);});}
  if(d.shell&&!flat){for(i=0;i<60;i++){var g=x.createLinearGradient(0,0,20,20);g.addColorStop(0,"#bfe3ff");g.addColorStop(.5,"#ffd1f0");g.addColorStop(1,"#c9ffe0");x.fillStyle=g;x.globalAlpha=.55;x.save();x.translate(r()*512,r()*96);x.rotate(r()*3);x.fillRect(-6,-3,12+r()*10,6);x.restore();}x.globalAlpha=1;}
  if(d.stars&&!flat)for(i=0;i<40;i++){x.fillStyle="rgba(255,230,140,"+(.4+r()*.5)+")";x.beginPath();x.arc(r()*512,r()*96,1.5+r()*2,0,7);x.fill();}
  if(!flat){x.strokeStyle=d.ink;x.lineWidth=7;[200,256,312].forEach(function(a){x.beginPath();x.moveTo(a-14,32);x.lineTo(a+14,64);x.moveTo(a+14,32);x.lineTo(a-14,64);x.stroke();});}
  else{x.strokeStyle=d.ink;x.globalAlpha=.5;x.lineWidth=3;x.strokeRect(18,14,476,68);x.globalAlpha=1;}
  if(flat&&mark){x.fillStyle="#c8261c";x.beginPath();x.arc(256,48,24,0,7);x.fill();x.fillStyle="#fff";x.font="bold 30px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("뒤",256,49);}
  var tt=tex(c);if(!flat){tt.center.set(.5,.5);tt.rotation=Math.PI/2;}
  return STEX[key]=tt;
}
var SL=2.4,SR=.24,STY=-.59,TS=1.3;
function makeStick(i){
  var g=new T.Group(),d=STICKS[stickK]||STICKS.classic;
  var o={roughness:d.gloss?.25:.6,metalness:d.metal?.45:0};
  var rm=new T.MeshStandardMaterial(Object.assign({map:stickTex(stickK,false,false)},o));
  var fm=new T.MeshStandardMaterial(Object.assign({map:stickTex(stickK,true,i===0)},o));
  var half=new T.Mesh(new T.CylinderGeometry(SR,SR,SL,18,1,false,0,Math.PI),rm);half.rotation.z=Math.PI/2;
  var fl=new T.Mesh(new T.PlaneGeometry(SL,SR*2),fm);fl.rotation.x=Math.PI/2;fl.position.y=0;
  half.castShadow=fl.castShadow=true;g.add(half,fl);
  return g;
}
function buildSticks(){
  sticks.forEach(function(s){world.remove(s);s.traverse(function(q){if(q.geometry)q.geometry.dispose();if(q.material)q.material.dispose();});});
  sticks=[];for(var i=0;i<4;i++){var s=makeStick(i);world.add(s);sticks.push(s);}
  restSticks(lastF);
}
var STK={x:0,z:11.6},lastF=[false,true,false,true],stickRest=[];
function restSpots(seed){var r=rng(seed||7),a=[],wide=STK.x!==0;for(var i=0;i<4;i++){var o=(i-1.5)*.72+(r()-.5)*.14,l=(r()-.5)*1.1,y=(r()-.5)*.5;a.push(wide?[STK.x+o,STK.z+l,Math.PI/2+y]:[STK.x+l,STK.z+o,y]);}return a;}
function stickPose(s,f,p){s.position.set(p[0],STY+(f?SR:0),p[1]);s.rotation.set(f?Math.PI:0,p[2],0,"YXZ");}
function restSticks(f,seed){lastF=f;stickRest=restSpots(seed);sticks.forEach(function(s,i){stickPose(s,!!f[i],stickRest[i]);});dirty=true;}
/* ── 말 ── */
var GEO={};
function lathe(pts,n){return new T.LatheGeometry(pts.map(function(p){return new T.Vector2(p[0],p[1]);}),n||28);}
function geo(k){
  if(GEO[k]) return GEO[k];
  var g;
  if(k==="disc") g=lathe([[0,0],[.42,0],[.46,.07],[.44,.18],[.34,.26],[.18,.3],[0,.3]]);
  else if(k==="jar") g=lathe([[0,0],[.26,0],[.38,.12],[.41,.26],[.32,.42],[.2,.46],[.23,.52],[0,.52]]);
  else if(k==="lantern") g=lathe([[0,0],[.3,0],[.3,.05],[.36,.12],[.39,.32],[.33,.44],[.12,.48],[.12,.56],[0,.56]],8);
  else if(k==="pebble"){g=new T.SphereGeometry(.42,22,14);g.scale(1,.42,.86);g.translate(0,.18,0);}
  else if(k==="bead"){g=new T.SphereGeometry(.3,24,16);g.translate(0,.32,0);}
  else if(k==="base") g=new T.CylinderGeometry(.36,.38,.06,24).translate(0,.03,0);
  else if(k==="brim") g=new T.CylinderGeometry(.5,.5,.025,32).translate(0,.16,0);
  else if(k==="crown") g=new T.CylinderGeometry(.19,.22,.32,24).translate(0,.33,0);
  else if(k==="band") g=new T.CylinderGeometry(.226,.226,.07,24).translate(0,.22,0);
  else if(k==="ring") g=new T.TorusGeometry(.43,.05,8,28).rotateX(Math.PI/2).translate(0,.16,0);
  else if(k==="done") g=new T.RingGeometry(.42,.56,28).rotateX(-Math.PI/2).translate(0,.01,0);
  return GEO[k]=g;
}
var EMB={};
function emblem(c){
  if(EMB[c]) return EMB[c];
  var sh=new T.Shape(),r=.12;
  if(c===0){sh.absarc(0,0,r,0,Math.PI*2,false);}
  else{var n=c===2?3:4,o=c===1?Math.PI/4:c===2?-Math.PI/2:0;for(var i=0;i<n;i++){var a=o+i*2*Math.PI/n;if(i)sh.lineTo(Math.cos(a)*r*1.2,Math.sin(a)*r*1.2);else sh.moveTo(Math.cos(a)*r*1.2,Math.sin(a)*r*1.2);}if(c===1){/* 네모 */}}
  var g=new T.ShapeGeometry(sh);g.rotateX(-Math.PI/2);return EMB[c]=g;
}
function makeToken(c,look){
  var d=TOKENS[look]||TOKENS.classic,g=new T.Group(),col=new T.Color(COL[c]),m,parts=[];
  if(d.gold) col.lerp(new T.Color("#e8c25a"),.45);
  var main=new T.MeshStandardMaterial({color:col,roughness:d.gold?.3:.45,metalness:d.gold?.55:0});
  if(d.shape==="disc"){parts.push(new T.Mesh(geo("disc"),main));if(d.gold){var rg=new T.Mesh(geo("ring"),new T.MeshStandardMaterial({color:"#ffd766",roughness:.3,metalness:.6}));rg.position.y=-.06;parts.push(rg);}}
  else if(d.shape==="jar"){main.roughness=.22;parts.push(new T.Mesh(geo("jar"),main));}
  else if(d.shape==="pebble"){var st=new T.MeshStandardMaterial({color:new T.Color("#8d8a84").lerp(col,.25),roughness:.9});parts.push(new T.Mesh(geo("pebble"),st));var b=new T.Mesh(geo("ring"),main);b.scale.set(.98,1,.84);b.position.y=.02;parts.push(b);}
  else if(d.shape==="lantern"){main.emissive=new T.Color(COL[c]);main.emissiveIntensity=.35;main.roughness=.6;parts.push(new T.Mesh(geo("lantern"),main));}
  else if(d.shape==="bead"){var gl=new T.MeshStandardMaterial({color:col,roughness:.05,transparent:true,opacity:.82});parts.push(new T.Mesh(geo("bead"),gl),new T.Mesh(geo("base"),main));}
  else if(d.shape==="gat"){var bk=new T.MeshStandardMaterial({color:new T.Color("#1c1a1a").lerp(col,.4),roughness:.5,transparent:true,opacity:.9}),cr=new T.MeshStandardMaterial({color:"#1c1a1a",roughness:.5});var bd=new T.Mesh(geo("band"),main);bd.scale.set(1,2.2,1);parts.push(new T.Mesh(geo("base"),main),new T.Mesh(geo("brim"),bk),new T.Mesh(geo("crown"),cr),bd);}
  var em=new T.Mesh(emblem(c),new T.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.9}));em.position.y=d.h+.012;parts.push(em);
  parts.forEach(function(p){p.castShadow=true;g.add(p);});
  var dn=new T.Mesh(geo("done"),new T.MeshBasicMaterial({color:"#ffd766",transparent:true,opacity:.9}));dn.visible=false;g.add(dn);g.userData.done=dn;
  g.userData.h=d.h;
  return g;
}
/* ── 장면 ── */
function build(){
  scene=new T.Scene();scene.background=new T.Color("#241812");
  cam=new T.PerspectiveCamera(32,1,1,140);
  scene.add(new T.HemisphereLight(0xfff0dc,0x4a3426,1.25));
  var l=new T.DirectionalLight(0xffe6c0,2.1);l.position.set(-8,18,6);l.castShadow=true;l.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var s=l.shadow.camera;s.left=-15;s.right=15;s.top=16;s.bottom=-16;s.far=50;l.shadow.bias=-.0008;l.shadow.normalBias=.03;scene.add(l);
  var fl=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({map:floorTex(),roughness:.75}));fl.rotation.x=-Math.PI/2;fl.position.y=-.62;fl.receiveShadow=true;scene.add(fl);
  world=new T.Group();scene.add(world);
  frameMat=new T.MeshStandardMaterial({roughness:.55});boardMat=new T.MeshStandardMaterial({roughness:.8});
  var fr=new T.Mesh(new T.BoxGeometry(13.6,.56,13.6),frameMat);fr.position.y=-.31;fr.castShadow=fr.receiveShadow=true;world.add(fr);
  var bd=new T.Mesh(new T.PlaneGeometry(13,13),boardMat);bd.rotation.x=-Math.PI/2;bd.position.y=.005;bd.receiveShadow=true;world.add(bd);
  /* 윷 던지는 자리(천) */
  mat=new T.Mesh(new T.PlaneGeometry(5.6,3.4),new T.MeshStandardMaterial({map:clothTex(),roughness:1}));mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;world.add(mat);
  /* 사람마다 말 쟁반 */
  var tm=new T.MeshStandardMaterial({color:"#7a5230",roughness:.6});
  for(var i=0;i<4;i++){var t=new T.Mesh(new T.CylinderGeometry(1.45,1.35,.2,32),tm);t.position.set(TRAY[i][0],-.52,TRAY[i][1]);t.receiveShadow=t.castShadow=true;world.add(t);
    var rim=new T.Mesh(new T.TorusGeometry(1.42,.06,8,40),new T.MeshStandardMaterial({color:COL[i],roughness:.5}));rim.rotation.x=Math.PI/2;rim.position.set(TRAY[i][0],-.42,TRAY[i][1]);world.add(rim);trays.push(t,rim);}
  trayGlow=new T.Mesh(new T.RingGeometry(1.55,1.8,48),new T.MeshBasicMaterial({color:"#fff3c4",transparent:true,opacity:.8}));trayGlow.rotation.x=-Math.PI/2;trayGlow.position.y=-.4;trayGlow.visible=false;world.add(trayGlow);
  /* 보물 칸 표시 */
  [3,8,13,18].forEach(function(n){var m=new T.Mesh(new T.RingGeometry(.48,.6,6),new T.MeshBasicMaterial({color:"#ffcf3f",transparent:true,opacity:.95}));m.rotation.x=-Math.PI/2;m.position.set(NODE[n][0],.02,NODE[n][1]);m.visible=false;world.add(m);treasMk.push(m);});
  for(i=0;i<8;i++){var r=new T.Mesh(new T.RingGeometry(.56,.72,32),new T.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.95,depthTest:false}));r.rotation.x=-Math.PI/2;r.visible=false;r.renderOrder=5;world.add(r);nodeRings.push(r);}
  paintBoard();buildSticks();demo();
}
var mat;
function paintBoard(){var d=BOARDS[boardK];if(boardMat.map)boardMat.map.dispose();boardMat.map=boardTex(boardK);boardMat.needsUpdate=true;frameMat.color.set(d.fr);dirty=true;}
function placeTraps(){
  trapMk.forEach(function(m){world.remove(m);m.traverse(function(q){if(q.material)q.material.dispose();});});trapMk=[];
  traps.forEach(function(t){
    var g=new T.Group(),bm=new T.MeshStandardMaterial({color:"#2b2b2b",roughness:.6}),cm=new T.MeshStandardMaterial({color:COL[seats[t.s]?seats[t.s].c:t.s]||"#888",roughness:.5});
    var base=new T.Mesh(new T.CylinderGeometry(.34,.38,.06,6),cm);base.position.y=.03;g.add(base);
    for(var i=0;i<5;i++){var sp=new T.Mesh(new T.ConeGeometry(.07,.22,5),bm);var a=i/5*Math.PI*2;sp.position.set(Math.cos(a)*.2,.15,Math.sin(a)*.2);g.add(sp);}
    g.position.set(NODE[t.n][0],0,NODE[t.n][1]);world.add(g);trapMk.push(g);
  });
  dirty=true;
}
function setup(list,k){
  tokens.forEach(function(a){a.forEach(function(t){world.remove(t);t.traverse(function(q){if(q.material)q.material.dispose();});});});
  seats=list.map(function(s){return {c:s.c,look:s.look||"classic"};});
  tokens=seats.map(function(s,si){var a=[];for(var i=0;i<k;i++){var t=makeToken(s.c,s.look);t.userData.s=si;t.userData.k=i;world.add(t);a.push(t);}return a;});
  /* 안 쓰는 쟁반은 숨김 */
  var used={};seats.forEach(function(s,i){var t=trayOf(i);TRAY.forEach(function(q,j){if(q===t)used[j]=1;});});
  for(var j=0;j<4;j++){trays[j*2].visible=trays[j*2+1].visible=!!used[j];if(used[j]){var si=-1;seats.forEach(function(s,i){if(trayOf(i)===TRAY[j])si=i;});trays[j*2+1].material.color.set(COL[seats[si].c]);}}
  anims=[];pick=null;dirty=true;
}
function demo(){setup([{c:0},{c:1},{c:2},{c:3}],4);traps=[];placeTraps();snap([[3,3,-1,-1],[7,-1,-1,99],[22,-1,-1,-1],[16,12,-1,-1]]);restSticks([true,true,true,false],3);}
/* 말 하나의 자리 [x,y,z] */
function spot(s,k,ps){
  var p=ps[s][k];
  if(p===-1||p===99||p==null){var q=traySpot(s,k);return [q[0],-.42,q[1]];}
  var n=NODE[p],h=(tokens[s]&&tokens[s][k]?tokens[s][k].userData.h:.3)*TS*.95,idx=0;
  for(var i=0;i<k;i++)if(ps[s][i]===p)idx++;
  return [n[0],idx*h,n[1]];
}
function place(t,q){t.position.set(q[0],q[1],q[2]);t.rotation.set(0,0,0);t.scale.setScalar(TS);}
function snap(ps){
  pos=ps.map(function(a){return a.slice();});if(!tokens.length)return;
  tokens.forEach(function(a,s){a.forEach(function(t,k){if(pos[s]&&k<pos[s].length){place(t,spot(s,k,pos));t.userData.done.visible=pos[s][k]===99;}});});
  rings();dirty=true;
}
function rings(){
  nodeRings.forEach(function(m){m.visible=false;});
  var i=0;
  if(pick&&pick.list) pick.list.forEach(function(x){if(i>=nodeRings.length)return;var t=pick.node?null:tokens[x[0]][x[1]],m=nodeRings[i++];
    var p=pick.node?[NODE[x][0],0,NODE[x][1]]:[t.position.x,t.position.y<0?-.38:.02,t.position.z];
    m.visible=true;m.position.set(p[0],p[1]+.02,p[2]);m.material.color.set(pick.color||(pick.hot&&pick.hot.some(function(h){return h[0]===x[0]&&h[1]===x[1];})?"#e0201b":"#2b1d16"));m.scale.setScalar(pick.node?.8:1);});
  dirty=true;
}
function anim(ms,step,end){anims.push({t0:performance.now(),ms:ms,step:step,end:end});dirty=true;}
function ev(n){if(YV.onEvent)YV.onEvent(n);}
function ease(u){return u*u*(3-2*u);}
/* 부드럽게 퍼지는 고리(번쩍이지 않게) */
function pulse(x,y,z,color,size){
  var m=new T.Mesh(new T.RingGeometry(.5,.62,40),new T.MeshBasicMaterial({color:color,transparent:true,opacity:0,depthTest:false}));m.rotation.x=-Math.PI/2;m.position.set(x,y+.05,z);m.renderOrder=6;world.add(m);
  soft.push({t0:performance.now(),ms:900,m:m,size:size||2});dirty=true;
}
/* 윷 던지기: f = 가락마다 배가 위인지 */
function throwSticks(f,cb){
  var t0=restSpots(Math.floor(Math.random()*999)+1),start=sticks.map(function(s){return s.position.clone();});
  var spin=sticks.map(function(){return (2+Math.floor(Math.random()*3))*Math.PI*2;}),yaw=sticks.map(function(){return (Math.random()-.5)*4;});
  ev("throw");
  anim(1000*YV.speed,function(u){
    sticks.forEach(function(s,i){
      var e=ease(u),h=Math.sin(u*Math.PI)*5.2,p=t0[i];
      s.position.set(start[i].x+(p[0]-start[i].x)*e,start[i].y+(STY+(f[i]?SR:0)-start[i].y)*e+h,start[i].z+(p[1]-start[i].z)*e);
      var rx=(f[i]?Math.PI:0)+spin[i]*(1-e);s.rotation.set(rx,p[2]+yaw[i]*(1-e),0,"YXZ");
    });
  },function(){stickRest=t0;lastF=f.slice();sticks.forEach(function(s,i){stickPose(s,!!f[i],t0[i]);});ev("land");
    /* 탁 하고 떨어진 뒤 작은 튐 */
    anim(260*YV.speed,function(u){sticks.forEach(function(s,i){s.position.y=STY+(f[i]?SR:0)+Math.sin(u*Math.PI)*.18*(1-u);});},cb);});
}
/* 말 무리 옮기기. e = {s,k:[말들],a,b,path,h:[[q,[말들]]],trap,card} */
function moveGroup(e,cb){
  var s=e.s,grp=e.k.slice(),path=e.path.slice(),i=0,start=grp.map(function(k){return tokens[s][k].position.clone();});
  var lead=grp.map(function(k,j){return j;});
  function stepTo(){
    if(i>=path.length){arrive();return;}
    var n=path[i++],last=i===path.length,to;
    var base=n===99?null:NODE[n];
    var f=grp.map(function(k){return tokens[s][k].position.clone();});
    anim((e.a===-1&&i===1?330:175)*YV.speed,function(u){var k=ease(u);
      grp.forEach(function(kk,j){var t=tokens[s][kk],dest;
        if(base) dest=[base[0],j*t.userData.h*TS*.95,base[1]];
        else{var q=traySpot(s,kk);dest=[q[0],-.42,q[1]];}
        t.position.set(f[j].x+(dest[0]-f[j].x)*k,f[j].y+(dest[1]-f[j].y)*k+Math.sin(u*Math.PI)*(base?.7:1.6),f[j].z+(dest[2]-f[j].z)*k);});
    },function(){ev("step");stepTo();});
  }
  function arrive(){
    var b=e.b;grp.forEach(function(k){pos[s][k]=b;});
    if(b===99){grp.forEach(function(k){tokens[s][k].userData.done.visible=true;});ev("goal");var q=traySpot(s,grp[0]);pulse(q[0],-.42,q[1],"#ffd766",3.4);snap(pos);cb();return;}
    var n=NODE[b],todo=[];
    if(e.h&&e.h.length){ev("hit");pulse(n[0],0,n[1],"#ff8a6a",3.2);e.h.forEach(function(h){h[1].forEach(function(k){todo.push([h[0],k]);});});}
    function fly(list,done){
      var left=list.length;if(!left){done();return;}
      list.forEach(function(x){var t=tokens[x[0]][x[1]],f=t.position.clone();pos[x[0]][x[1]]=-1;var to=spot(x[0],x[1],pos);
        anim(640*YV.speed,function(u){var k=ease(u);t.position.set(f.x+(to[0]-f.x)*k,f.y+(to[1]-f.y)*k+Math.sin(u*Math.PI)*3.4,f.z+(to[2]-f.z)*k);t.rotation.x=u*Math.PI*2;},
          function(){t.rotation.x=0;if(!--left)done();});});
    }
    fly(todo,function(){
      if(e.trap!=null){ev("trap");pulse(n[0],0,n[1],"#9a7bff",3);setTimeout(function(){fly(grp.map(function(k){return [s,k];}),function(){snap(pos);cb();});},250*YV.speed);return;}
      if(e.card){ev("card");pulse(n[0],0,n[1],"#ffd766",2.6);}
      snap(pos);cb();
    });
  }
  stepTo();
}
/* 회오리: 상대 무리를 뒤로 */
function gust(e,cb){
  var q=e.q,grp=e.k,f=grp.map(function(k){return tokens[q][k].position.clone();});
  grp.forEach(function(k){pos[q][k]=e.b;});
  var to=grp.map(function(k){return spot(q,k,pos);});ev("gust");
  if(e.a>=0) pulse(NODE[e.a][0],0,NODE[e.a][1],"#8fd6ff",3);
  anim(760*YV.speed,function(u){var k=ease(u);grp.forEach(function(kk,j){var t=tokens[q][kk];t.position.set(f[j].x+(to[j][0]-f[j].x)*k,f[j].y+(to[j][1]-f[j].y)*k+Math.sin(u*Math.PI)*2.2,f[j].z+(to[j][2]-f[j].z)*k);t.rotation.y=u*Math.PI*4;});},
    function(){grp.forEach(function(kk){tokens[q][kk].rotation.y=0;});snap(pos);cb();});
}
/* ── 카메라: 판·쟁반·윷 자리가 위아래 띠 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var wide=W>H*1.1;moveTrays(wide?TRAYW:TRAYP);STK.x=wide?13.2:0;STK.z=wide?0:11.8;mat.position.set(STK.x,-.6,STK.z);mat.rotation.z=wide?Math.PI/2:0;
  if(!anims.length) restSticks(lastF,4);
  var el=(wide?58:66)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3();
  var pts=(wide?[[-10.3,0,-6.8],[10.3,0,-6.8],[-10.3,0,6.8],[10.3,0,6.8],[0,1.4,-6.8]]:[[-6.9,0,-10.3],[6.9,0,-10.3],[-6.9,0,10.3],[6.9,0,10.3],[0,1.2,-10.2]]).concat(wide?[[15.2,0,0],[15.2,0,-2],[15.2,0,2]]:[[-2.8,0,13.4],[2.8,0,13.4]]);
  var tz=wide?0:1.5,tx=wide?2.6:0,lo=12,hi=130,i,d,mx,mn,mw;
  function test(d){
    cam.position.set(tx,Math.sin(el)*d,tz+Math.cos(el)*d);cam.lookAt(tx,0,tz);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    return mw<=.98&&mx-mn<=(top-bot)*.97;
  }
  for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,0,Math.round(off),W,H);cam.updateProjectionMatrix();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
function scrV(x,y,z){var v=new T.Vector3(x,y,z);v.project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function scr(o,y){var v=new T.Vector3();o.getWorldPosition(v);return scrV(v.x,v.y+(y||0),v.z);}
function tap(e){
  if(anims.length) return;
  var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(pick&&pick.list){
    var best=null,bd=1e9;
    pick.list.forEach(function(it){
      var cands=[];
      if(pick.node) cands=[scrV(NODE[it][0],0,NODE[it][1])];
      else{var s=it[0],p=pos[s][it[1]];tokens[s].forEach(function(t,k){if(k===it[1]||p>=0&&p<99&&pos[s][k]===p)cands.push(scr(t,.3));});}
      cands.forEach(function(c){var d=Math.hypot(c[0]-x,c[1]-y);if(d<bd){bd=d;best=it;}});
    });
    if(best!=null&&bd<Math.max(30,W*.045)){pick.cb(best);return;}
  }
  if(canThrow){var c=scrV(STK.x,STY,STK.z),w=Math.max(70,W*.12);if(Math.abs(c[0]-x)<w*1.4&&Math.abs(c[1]-y)<w)canThrow();}
}
var lastW=0;
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];var u=Math.min(1,(now-a.t0)/a.ms);if(u<0)u=0;a.step(u);if(u>=1)done.push(a);}
  if(anims.length) dirty=true;
  if(soft.length){soft=soft.filter(function(f){var u=(now-f.t0)/f.ms;if(u>=1){world.remove(f.m);f.m.geometry.dispose();f.m.material.dispose();return false;}u=Math.max(0,u);f.m.scale.setScalar(f.size*(.5+.5*u));f.m.material.opacity=.75*Math.sin(Math.PI*Math.pow(u,.6));return true;});dirty=true;}
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});dirty=true;}
  /* 고를 수 있는 말과 던질 윷은 천천히 들썩임(번쩍이지 않게). 20번/초만 그림 */
  if(!anims.length&&(pick&&!pick.node||canThrow)&&now-lastW>(G3GPU.soft?80:48)&&!YV.still){
    lastW=now;var w=(1-Math.cos(now/380))/2;
    if(pick&&!pick.node)pick.list.forEach(function(x){var s=x[0],p=pos[s][x[1]];tokens[s].forEach(function(t,k){if(k===x[1]||p>=0&&p<99&&pos[s][k]===p){var q=spot(s,k,pos);t.position.y=q[1]+w*.25;}});});
    if(canThrow)sticks.forEach(function(s,i){s.position.y=STY+(lastF[i]?SR:0)+w*.22;});
    dirty=true;
  }
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);YV.frames++;}
}
function sameLook(list,k){return tokens.length===list.length&&tokens[0]&&tokens[0].length===k&&list.every(function(s,i){return seats[i].c===s.c&&seats[i].look===(s.look||"classic");});}
function unlift(){if(pick&&!pick.node&&!anims.length)pick.list.forEach(function(x){var s=x[0];if(!tokens[s])return;tokens[s].forEach(function(t,k){if(pos[s]&&pos[s][k]!=null)t.position.y=spot(s,k,pos)[1];});});}
var YV={
  frames:0,speed:1,onEvent:null,still:false,COL:COL,BOARDS:BOARDS,TOKENS:TOKENS,STICKS:STICKS,NODE:NODE,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      build();layout();cv.addEventListener("pointerdown",tap);window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  busy:function(){return anims.length>0;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  setup:function(list,k){if(!ren||sameLook(list,k))return false;setup(list,k);return true;},
  snap:function(ps,tr){if(!ren||anims.length)return;snap(ps);if(tr){var key=JSON.stringify(tr);if(key!==YV._tk){YV._tk=key;traps=tr.map(function(t){return {n:t.n,s:t.s};});placeTraps();}}},
  skill:function(on){skillOn=!!on;treasMk.forEach(function(m){m.visible=skillOn;});dirty=true;},
  stop:function(){anims=[];pick=null;canThrow=null;if(ren)rings();},
  demo:function(){if(!ren)return;YV.stop();YV._tk="";demo();YV.skill(false);YV.turn(-1);},
  toss:function(f,cb){YV.pick(null);YV.canThrow(null);throwSticks(f,cb);},
  rest:function(f){if(ren&&!anims.length)restSticks(f,4);},
  move:function(e,cb){YV.pick(null);moveGroup(e,cb);},
  gust:function(e,cb){YV.pick(null);gust(e,cb);},
  trapFx:function(n,s){if(!ren)return;pulse(NODE[n][0],0,NODE[n][1],COL[s]||"#fff",2.4);},
  /* 말 고르기: list = [[자리, 말]], hot = 잡을 수 있는 것 */
  pick:function(s,list,cb,hot,color){
    if(!ren) return;unlift();
    pick=list&&list.length?{list:list,cb:cb,hot:hot,color:color}:null;rings();
  },
  pickNode:function(list,cb){if(!ren)return;unlift();pick=list&&list.length?{node:true,list:list,cb:cb,color:"#7a3cff"}:null;rings();},
  canThrow:function(f){if(!f&&canThrow&&ren&&!anims.length)sticks.forEach(function(s,i){s.position.y=STY+(lastF[i]?SR:0);});canThrow=f||null;dirty=true;},
  turn:function(s){if(!ren||s===turnSeat&&trayGlow.visible===(s>=0))return;turnSeat=s;trayGlow.visible=s>=0&&!!seats[s];if(trayGlow.visible){var p=trayOf(s);trayGlow.position.set(p[0],-.4,p[1]);}dirty=true;},
  setBoard:function(k){k=BOARDS[k]?k:"classic";if(k===boardK)return;boardK=k;if(ren)paintBoard();},
  setSticks:function(k){k=STICKS[k]?k:"classic";if(k===stickK)return;stickK=k;if(ren)buildSticks();},
  at:function(s,k){return scr(tokens[s][k],.3);},nodeAt:function(n){return scrV(NODE[n][0],0,NODE[n][1]);},sticksAt:function(){return scrV(STK.x,STY,STK.z);},trayAt:function(s){var t=trayOf(s);return scrV(t[0],0,t[1]);},
  state:function(){return {pos:pos,busy:anims.length,pick:pick&&pick.list,node:!!(pick&&pick.node),canThrow:!!canThrow,board:boardK,sticks:stickK,seats:seats};}
};
window.YV=YV;
})();
