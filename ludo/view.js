/* 루도 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   말판·말·주사위·거실은 전부 코드로 직접 만든 임시 도형입니다. 한 칸 = 1, 말판 가운데가 (0,0). */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:120,bot:120};
var world,boardMat,frameMat,die,dieBox,ring=[],tokens=[],seats=[],pos=[],anims=[],pick=null,canRoll=null,rot=0,turnSeat=-1,baseGlow,boardK="classic";
var COL=["#e8604c","#f0b429","#2fa58e","#6a6fd8"],DARK=["#a93a2a","#b07c0c","#1b7161","#44489f"];
var BOARDS={
  classic:{bg:"#f3e3c3",sq:"#fffaf0",ln:"#b08a5a",fr:"#8a5a34",grain:"rgba(150,100,50,.10)"},
  forest:{bg:"#cfe0b8",sq:"#f6faec",ln:"#6f8f5a",fr:"#4b5f38",grain:"rgba(60,100,40,.12)"},
  sea:{bg:"#bfe0ea",sq:"#f3fbff",ln:"#5f97ad",fr:"#2e6179",grain:"rgba(30,110,150,.12)"},
  candy:{bg:"#fbd9e4",sq:"#fff7fa",ln:"#d98aa6",fr:"#c65f86",grain:"rgba(220,90,140,.10)"},
  night:{bg:"#262c54",sq:"#3d4580",ln:"#8f9be0",fr:"#171a36",grain:"rgba(255,255,255,.08)",stars:true},
  gold:{bg:"#e6c878",sq:"#fff6da",ln:"#8f6a1c",fr:"#6b1f2b",grain:"rgba(120,80,10,.14)"}
};
var TOKENS={
  classic:{rough:.42,metal:0},wood:{rough:.85,metal:0,ring:"#8a5a34"},candy:{rough:.25,metal:0,ring:"#ffffff",twist:true},
  glass:{rough:.06,metal:0,op:.72},steel:{rough:.28,metal:.22,ring:"#cfd6dd"},gold:{rough:.35,metal:.15,ring:"#ffd766",crown:true}
};
/* ── 칸 자리 (11×11, x 오른쪽, y 아래). 한 칸의 크기 C, 말판 전체는 15 ── */
var C=15/11,Q0=[[4,10],[4,9],[4,8],[4,7],[4,6],[3,6],[2,6],[1,6],[0,6],[0,5]],TRACK=[],YARD=[1.45,8.55];
function turnCell(p,n){for(var i=0;i<n;i++)p=[10-p[1],p[0]];return p;}
for(var qi=0;qi<4;qi++)Q0.forEach(function(p){TRACK.push(turnCell(p,qi));});
function cell(c,r){return r<40?TRACK[(c*10+r)%40]:turnCell([5,9-(r-40)],c);}
function xz(p){return [(p[0]-5)*C,(p[1]-5)*C];}
function baseSpot(c,k){var o=[[-1,-1],[1,-1],[-1,1],[1,1]][k];return turnCell([YARD[0]+o[0]*.68,YARD[1]+o[1]*.68],c);}

function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
/* 자리 무늬: 동그라미, 세모, 네모, 마름모 (색을 구별하기 어려운 사람도 알 수 있게) */
function sym(x,c,cx,cy,r){x.beginPath();if(c===0)x.arc(cx,cy,r*.85,0,7);else{var n=c===1?3:4,o=c===2?Math.PI/4:0;for(var i=0;i<n;i++){var a=-Math.PI/2+o+i*2*Math.PI/n;x.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}}x.closePath();}
function boardTex(k){
  var d=BOARDS[k]||BOARDS.classic,U=110,S=U*11,c=canvas(S,S),x=c.getContext("2d"),r=rng(7),i,q;
  x.fillStyle=d.bg;x.fillRect(0,0,S,S);
  x.strokeStyle=d.grain;for(i=0;i<80;i++){var y=r()*S;x.lineWidth=1+r()*4;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y+r()*36-18,S*.6,y+r()*36-18,S,y+r()*24-12);x.stroke();}
  if(d.stars)for(i=0;i<300;i++){x.fillStyle="rgba(255,255,255,"+(.2+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*S,1+r()*2,0,7);x.fill();}
  function mid(p){return [(p[0]+.5)*U,(p[1]+.5)*U];}
  function sq(p,f){rr(x,p[0]*U+7,p[1]*U+7,U-14,U-14,30);x.fillStyle=f;x.fill();x.strokeStyle=d.ln;x.lineWidth=4;x.stroke();}
  /* 길을 잇는 리본 */
  x.beginPath();TRACK.forEach(function(p,a){var m=mid(p);if(a)x.lineTo(m[0],m[1]);else x.moveTo(m[0],m[1]);});x.closePath();
  x.lineJoin="round";x.strokeStyle=d.ln;x.globalAlpha=.55;x.lineWidth=U*.34;x.stroke();x.globalAlpha=1;
  for(q=0;q<4;q++){
    /* 집: 둥근 마당과 말 자리 넷, 출발 칸으로 이어지는 길 */
    var b=mid(turnCell(YARD,q)),s0=mid(cell(q,0));
    x.strokeStyle=COL[q];x.lineWidth=U*.3;x.lineCap="round";x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(s0[0],s0[1]);x.stroke();
    x.beginPath();x.arc(b[0],b[1],U*1.82,0,7);x.fillStyle=COL[q];x.fill();x.lineWidth=7;x.strokeStyle=DARK[q];x.stroke();
    x.beginPath();x.arc(b[0],b[1],U*1.55,0,7);x.fillStyle=d.sq;x.fill();
    x.globalAlpha=.16;x.fillStyle=COL[q];sym(x,q,b[0],b[1],U*1.1);x.fill();x.globalAlpha=1;
    for(i=0;i<4;i++){var h=mid(baseSpot(q,i));x.beginPath();x.arc(h[0],h[1],U*.36,0,7);x.lineWidth=5;x.strokeStyle=COL[q];x.globalAlpha=.6;x.stroke();x.globalAlpha=1;}
  }
  TRACK.forEach(function(p,a){
    var s=a%10===0,g=a%10===9,q=Math.floor(a/10),m=mid(p);sq(p,s?COL[q]:d.sq);
    if(s){x.fillStyle="rgba(255,255,255,.9)";sym(x,q,m[0],m[1],U*.24);x.fill();}
    if(g){                                         /* 도착 길로 꺾어 드는 칸: 화살촉 */
      q=(q+1)%4;x.save();x.translate(m[0],m[1]);x.rotate(q*Math.PI/2);x.fillStyle=COL[q];x.beginPath();x.moveTo(0,-U*.26);x.lineTo(U*.22,U*.16);x.lineTo(-U*.22,U*.16);x.closePath();x.fill();x.restore();
    }
  });
  for(q=0;q<4;q++)for(i=0;i<4;i++){var g=cell(q,40+i),gm=mid(g);sq(g,COL[q]);x.beginPath();x.arc(gm[0],gm[1],U*.2,0,7);x.fillStyle="rgba(255,255,255,.35)";x.fill();}
  /* 한가운데: 네 색 꽃잎 */
  var o=S/2;for(q=0;q<4;q++){x.save();x.translate(o,o);x.rotate(q*Math.PI/2);x.beginPath();x.ellipse(0,U*.22,U*.17,U*.24,0,0,7);x.fillStyle=COL[q];x.fill();x.restore();}
  x.beginPath();x.arc(o,o,U*.12,0,7);x.fillStyle=d.sq;x.fill();
  return tex(c);
}
function woodTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(3),i;x.fillStyle="#5a3b28";x.fillRect(0,0,512,512);
  for(i=0;i<4;i++){x.fillStyle="rgba("+(i%2?"255,220,170":"0,0,0")+",.05)";x.fillRect(0,i*128,512,128);x.fillStyle="rgba(0,0,0,.3)";x.fillRect(0,i*128,512,2);}
  for(i=0;i<160;i++){var y=r()*512;x.strokeStyle="rgba("+(r()<.5?"30,15,5":"190,130,80")+","+(.05+r()*.1)+")";x.lineWidth=.6+r()*2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(170,y+r()*10-5,340,y+r()*10-5,512,y);x.stroke();}
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t;
}
function rugTex(){var c=canvas(256,256),x=c.getContext("2d");x.fillStyle="#3f6a66";x.beginPath();x.arc(128,128,126,0,7);x.fill();
  [[118,"#f0d9ae",4],[104,"#e8604c",8],[90,"#f0d9ae",3]].forEach(function(a){x.beginPath();x.arc(128,128,a[0],0,7);x.strokeStyle=a[1];x.lineWidth=a[2];x.stroke();});return tex(c);}
function pipTex(n){
  var c=canvas(128,128),x=c.getContext("2d");x.fillStyle="#fffaf0";x.fillRect(0,0,128,128);
  var P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
  x.fillStyle=n===1?"#d3402c":"#33261e";P[n].forEach(function(p){x.beginPath();x.arc(64+p[0]*32,64+p[1]*32,n===1?18:12,0,7);x.fill();});return tex(c);
}
/* 둥근 모서리 주사위 */
function dieGeo(){
  var g=new T.BoxGeometry(1,1,1,8,8,8),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),k=new T.Vector3(),r=.15,h=.5-r;
  for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);k.set(Math.max(-h,Math.min(h,v.x)),Math.max(-h,Math.min(h,v.y)),Math.max(-h,Math.min(h,v.z)));v.sub(k).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(k);p.setXYZ(i,v.x,v.y,v.z);}
  return g;
}
/* 면 순서 +x -x +y -y +z -z */
var FACE=[2,5,1,6,3,4],UPQ={};
function upQuat(n){
  if(UPQ[n]) return UPQ[n].clone();
  var d=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][FACE.indexOf(n)];
  var q=new T.Quaternion().setFromUnitVectors(new T.Vector3(d[0],d[1],d[2]),new T.Vector3(0,1,0));UPQ[n]=q;return q.clone();
}
var bodyGeo,headGeo=[],ringGeo;
function makeGeo(){
  bodyGeo=new T.LatheGeometry([[0,0],[.36,0],[.38,.06],[.33,.14],[.2,.26],[.155,.46],[.15,.6],[.21,.66],[.18,.71],[0,.71]].map(function(p){return new T.Vector2(p[0],p[1]);}),24);
  headGeo=[new T.SphereGeometry(.235,20,14),new T.ConeGeometry(.27,.5,3,1),new T.BoxGeometry(.37,.37,.37),new T.OctahedronGeometry(.29)];
  ringGeo=new T.TorusGeometry(.3,.045,8,24);
}
function makeToken(c,look){
  var d=TOKENS[look]||TOKENS.classic,g=new T.Group(),o={color:COL[c],roughness:d.rough,metalness:d.metal};
  if(look==="wood")o.color=new T.Color(COL[c]).lerp(new T.Color("#c08a58"),.15);
  var tt=tokTex(look&&TOKENS[look]?look:"classic");if(tt&&tt.t)o.map=tt.t;
  if(d.op){o.transparent=true;o.opacity=d.op;}
  var m=new T.MeshStandardMaterial(o);if(tt&&!tt.t)tt.w.push(m);var b=new T.Mesh(bodyGeo,m),h=new T.Mesh(headGeo[c],m);
  h.position.y=c===1?.93:.88;if(c===2)h.rotation.y=Math.PI/4;
  b.castShadow=h.castShadow=true;g.add(b,h);
  if(d.ring){var rm=new T.MeshStandardMaterial({color:d.ring,roughness:.4,metalness:d.metal*.6});
    var t=new T.Mesh(ringGeo,rm);t.rotation.x=Math.PI/2;t.position.y=.12;g.add(t);
    if(d.twist){var t2=new T.Mesh(ringGeo,rm);t2.scale.setScalar(.62);t2.rotation.x=Math.PI/2;t2.position.y=.4;g.add(t2);}
    if(d.crown)for(var i=0;i<5;i++){var s=new T.Mesh(new T.ConeGeometry(.055,.17,6),rm);s.position.set(Math.cos(i*1.257)*.17,1.1,Math.sin(i*1.257)*.17);g.add(s);}
  }
  g.traverse(function(q){q.userData.own=true;});
  return g;
}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#2b1d16");
  cam=new T.PerspectiveCamera(32,1,1,120);
  scene.add(new T.HemisphereLight(0xfff0dc,0x4a3426,1.25));
  var l=new T.DirectionalLight(0xffe6c0,2.1);l.position.set(-7,16,5);l.castShadow=true;l.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var s=l.shadow.camera;s.left=-13;s.right=13;s.top=14;s.bottom=-14;s.far=45;l.shadow.bias=-.0008;l.shadow.normalBias=.03;scene.add(l);
  var tb=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({map:woodTex(),roughness:.7}));tb.rotation.x=-Math.PI/2;tb.position.y=-.6;tb.receiveShadow=true;scene.add(tb);
  rug=new T.Mesh(new T.CircleGeometry(2.1,40),new T.MeshStandardMaterial({map:rugTex(),roughness:1}));rug.rotation.x=-Math.PI/2;rug.position.set(0,-.58,10.2);rug.receiveShadow=true;scene.add(rug);
  /* 탁자 위 소품: 찻잔과 책 */
  var cup=new T.Group(),cm=new T.MeshStandardMaterial({color:"#f2ead9",roughness:.35});
  var cb=new T.Mesh(new T.LatheGeometry([[0,0],[.6,0],[.75,.2],[.9,1.1],[.82,1.1],[.68,.25],[0,.2]].map(function(p){return new T.Vector2(p[0],p[1]);}),28),cm);cb.castShadow=true;
  var tea=new T.Mesh(new T.CircleGeometry(.83,28),new T.MeshStandardMaterial({color:"#8a4b22",roughness:.2}));tea.rotation.x=-Math.PI/2;tea.position.y=.92;
  var hd=new T.Mesh(new T.TorusGeometry(.32,.08,8,20),cm);hd.position.set(.95,.6,0);
  var sc=new T.Mesh(new T.CylinderGeometry(1.5,1.2,.14,36),cm);sc.receiveShadow=true;cup.add(cb,tea,hd,sc);cup.position.set(6.4,-.5,-10.6);scene.add(cup);
  [["#7a3b46",0],["#3f6a66",.36]].forEach(function(b,i){var m=new T.Mesh(new T.BoxGeometry(3.6,.34,2.5),new T.MeshStandardMaterial({color:b[0],roughness:.8}));m.position.set(-5.8,-.42+b[1],-10.6);m.rotation.y=.2-i*.35;m.castShadow=m.receiveShadow=true;scene.add(m);});
  world=new T.Group();scene.add(world);
  frameMat=new T.MeshStandardMaterial({roughness:.55});boardMat=new T.MeshStandardMaterial({roughness:.75});
  var fr=new T.Mesh(new T.BoxGeometry(16.2,.56,16.2),frameMat);fr.position.y=-.31;fr.castShadow=fr.receiveShadow=true;world.add(fr);
  var bd=new T.Mesh(new T.PlaneGeometry(15,15),boardMat);bd.rotation.x=-Math.PI/2;bd.position.y=.005;bd.receiveShadow=true;world.add(bd);
  [[0,-7.8,16.2,.5],[0,7.8,16.2,.5],[-7.8,0,.5,15.2],[7.8,0,.5,15.2]].forEach(function(a){var m=new T.Mesh(new T.BoxGeometry(a[2],.24,a[3]),frameMat);m.position.set(a[0],.06,a[1]);m.castShadow=m.receiveShadow=true;world.add(m);});
  baseGlow=new T.Mesh(new T.RingGeometry(2.14,2.46,48),new T.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.85}));baseGlow.rotation.x=-Math.PI/2;baseGlow.position.y=.02;baseGlow.visible=false;world.add(baseGlow);
  makeGeo();
  die=new T.Mesh(dieGeo(),FACE.map(function(n){return new T.MeshStandardMaterial({map:pipTex(n),roughness:.35});}));die.scale.setScalar(1.7);die.castShadow=true;scene.add(die);restDie(6);
  for(var i=0;i<4;i++){var m=new T.Mesh(new T.RingGeometry(.54,.69,32),new T.MeshBasicMaterial({color:"#ffffff",transparent:true,opacity:.95,depthTest:false}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=5;world.add(m);ring.push(m);}
  paintBoard();demo();if(AS)["home","capture"].forEach(function(k){FX[k]=new T.TextureLoader().load(AS+"fx/"+k+".webp",function(t){t.ready=true;});FX[k].colorSpace=T.SRGBColorSpace;});
}
function paintBoard(){var d=BOARDS[boardK];if(boardMat.map)boardMat.map.dispose();boardMat.map=boardTex(boardK);boardMat.needsUpdate=true;frameMat.color.set(d.fr);dirty=true;
  /* 니트로5에서 만든 말판 그림(칸 배치가 boardTex 와 같음). 못 받으면 코드 그림 그대로 */
  var k=boardK;if(AS)loadImg(k,function(im){if(k!==boardK)return;var c=canvas(1650,1650);c.getContext("2d").drawImage(im,0,0,1650,1650);boardMat.map.dispose();boardMat.map=tex(c);boardMat.needsUpdate=true;dirty=true;});
}
function loadImg(k,cb){var im=IMGS[k];if(im){if(im.ok)cb(im);else im.addEventListener("load",function(){cb(im);});return;}im=IMGS[k]=new Image();im.onload=function(){im.ok=true;cb(im);};im.onerror=function(){delete IMGS[k];};im.src=AS+"board/"+k+".webp";}
var AS=/[?&]noassets/.test(location.search)?"":"../assets/ludo/",IMGS={},TT={},FX={};   /* 니트로5 그림 */
function tokTex(k){
  if(!AS) return null;
  if(!TT[k]){TT[k]={t:null,w:[]};new T.TextureLoader().load(AS+"token/"+k+".webp",function(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;TT[k].t=t;TT[k].w.forEach(function(m){m.map=t;m.needsUpdate=true;});TT[k].w=[];dirty=true;},null,function(){});}
  return TT[k];
}
/* 효과 그림: 한 번 커지며 서서히 사라짐(번쩍이지 않게) */
function fx(k,x,z,size){
  if(!AS) return;
  if(!FX[k]||!FX[k].ready) return;
  var m=new T.Sprite(new T.SpriteMaterial({map:FX[k],transparent:true,opacity:0,depthTest:false,depthWrite:false}));m.position.set(x,.8,z);m.renderOrder=6;world.add(m);
  soft.push({t0:performance.now(),ms:900,m:m,size:size});dirty=true;
}
var soft=[];
var DIE={x:0,y:.27,z:10.2},TS=1.5,rug;
function restDie(n){die.position.set(DIE.x,DIE.y,DIE.z);var y=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.35);die.quaternion.copy(y.multiply(upQuat(n)));dirty=true;}
function setup(list,k,r){
  tokens.forEach(function(a){a.forEach(function(t){world.remove(t);t.traverse(function(q){if(q.material)q.material.dispose();});});});
  seats=list.map(function(s){return {c:s.c,look:s.look||"classic"};});rot=r|0;world.rotation.y=rot*Math.PI/2;
  tokens=seats.map(function(s,si){var a=[];for(var i=0;i<k;i++){var t=makeToken(s.c,s.look);t.userData={s:si,k:i};world.add(t);a.push(t);}return a;});
  anims=[];pick=null;dirty=true;
}
function demo(){setup([{c:0},{c:1},{c:2},{c:3}],4,0);snap([[4,17,-1,-1],[8,-1,-1,-1],[13,23,-1,-1],[6,41,-1,-1]]);}
/* 말 하나가 있을 자리. 같은 칸에 여럿이면 조금씩 비켜 섬 */
function spot(s,k,ps){
  var c=seats[s].c,r=ps[s][k],n=ps[s].length,p,sc=1;
  if(r<0){p=xz(baseSpot(c,k));return [p[0],p[1],1];}
  var me=cell(c,r),same=[];
  ps.forEach(function(a,q){a.forEach(function(v,i){if(v>=0){var d=cell(seats[q].c,v);if(d[0]===me[0]&&d[1]===me[1])same.push(q*10+i);}});});
  p=xz(me);
  if(same.length>1){var i=same.indexOf(s*10+k),a=i/same.length*Math.PI*2+.6,R=.25;sc=same.length>3?.58:.72;return [p[0]+Math.cos(a)*R,p[1]+Math.sin(a)*R,sc];}
  return [p[0],p[1],1];
}
function place(t,q){t.position.set(q[0],0,q[1]);t.scale.setScalar(q[2]*TS);t.rotation.y=-rot*Math.PI/2;}
function snap(ps){pos=ps.map(function(a){return a.slice();});if(!tokens.length)return;tokens.forEach(function(a,s){a.forEach(function(t,k){if(pos[s]&&k<pos[s].length)place(t,spot(s,k,pos));});});rings();dirty=true;}
function rings(){
  ring.forEach(function(m){m.visible=false;});
  if(pick&&pick.list) pick.list.forEach(function(k,i){var t=tokens[pick.s][k];ring[i].visible=true;ring[i].position.set(t.position.x,.03,t.position.z);ring[i].material.color.set(pick.hot&&pick.hot.indexOf(k)>=0?"#e0201b":"#2b1d16");});
  dirty=true;
}
function anim(ms,step,end){anims.push({t0:performance.now(),ms:ms,step:step,end:end});dirty=true;}
function ev(n){if(LV.onEvent)LV.onEvent(n);}
/* 주사위: 옆에서 던져 들어와 튀다가 정해진 눈으로 멈춤 */
function rollDie(d,cb){
  var end=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),(Math.random()-.5)*1.1).multiply(upQuat(d));
  var ax=new T.Vector3(Math.random()-.5,Math.random()*.4,-1).normalize(),turns=(2+Math.random())*Math.PI*2,side=DIE.x?1:Math.random()<.5?-1:1,q=new T.Quaternion();
  ev("roll");
  anim(780*LV.speed,function(u){
    var e=1-Math.pow(1-u,2.2),b=Math.abs(Math.sin(u*Math.PI*2.5))*(1-u)*2.6;
    die.position.set(DIE.x+side*5*(1-e),DIE.y+b,DIE.z+1.2*(1-e));
    q.setFromAxisAngle(ax,turns*(1-e));die.quaternion.copy(q).multiply(end);
  },function(){die.position.set(DIE.x,DIE.y,DIE.z);die.quaternion.copy(end);ev("die");anim(260*LV.speed,function(){},cb);});
}
function ease(u){return u*u*(3-2*u);}
/* 한 칸씩 콩콩. e={s,k,a,b,h} */
function moveTok(e,cb){
  var t=tokens[e.s][e.k],c=seats[e.s].c,path=[],r;
  if(e.a<0) path=[0]; else for(r=e.a+1;r<=e.b;r++)path.push(r);
  t.scale.setScalar(TS);var i=0;
  function stepTo(){
    if(i>=path.length){arrive();return;}
    var r=path[i++],last=i===path.length,np,f=t.position.clone(),to;
    if(last){np=pos.map(function(a){return a.slice();});np[e.s][e.k]=e.b;e.h.forEach(function(h){np[h[0]][h[1]]=-1;});to=spot(e.s,e.k,np);}
    else{var p=xz(cell(c,r));to=[p[0],p[1],1];}
    var hop=e.a<0?1.4:.5;
    anim((e.a<0?360:150)*LV.speed,function(u){var k=ease(u);t.position.set(f.x+(to[0]-f.x)*k,Math.sin(u*Math.PI)*hop,f.z+(to[1]-f.z)*k);t.scale.setScalar((1+(to[2]-1)*k)*TS);},
      function(){ev("step");stepTo();});
  }
  function arrive(){
    pos[e.s][e.k]=e.b;var n=e.h.length;
    if(!n){snap(pos);if(e.b>=40&&e.a<40){ev("goal");fx("home",t.position.x,t.position.z,3.6);}cb();return;}
    ev("hit");fx("capture",t.position.x,t.position.z,2.8);
    e.h.forEach(function(h){
      var q=tokens[h[0]][h[1]],f=q.position.clone();pos[h[0]][h[1]]=-1;var to=spot(h[0],h[1],pos);
      anim(620*LV.speed,function(u){var k=ease(u);q.position.set(f.x+(to[0]-f.x)*k,Math.sin(u*Math.PI)*3.2,f.z+(to[1]-f.z)*k);q.rotation.x=u*Math.PI*2;q.scale.setScalar(TS);},
        function(){q.rotation.x=0;if(!--n){snap(pos);cb();}});
    });
  }
  stepTo();
}
/* ── 카메라: 말판과 주사위 자리가 위아래 띠 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var wide=W>H*1.1;DIE.x=wide?10.9:0;DIE.z=wide?2.5:10.2;rug.position.set(DIE.x,-.58,DIE.z);if(!anims.length)die.position.set(DIE.x,DIE.y,DIE.z);
  var el=(wide?60:70)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3();
  var pts=[[-8.15,0,-8.15],[8.15,0,-8.15],[-8.15,0,8.15],[8.15,0,8.15],[0,1.2,-8]].concat(wide?[[13,0,2.5]]:[[-2,0,11.9],[2,0,11.9]]);
  var tz=wide?0:1.6,lo=12,hi=110,i,d,mx,mn,mw;
  function test(d){
    cam.position.set(0,Math.sin(el)*d,tz+Math.cos(el)*d);cam.lookAt(0,0,tz);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    return mw<=.98&&mx-mn<=(top-bot)*.97;
  }
  for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  /* 남는 세로 자리는 가운데로 */
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,0,Math.round(off),W,H);cam.updateProjectionMatrix();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
function scr(o,y){var v=new T.Vector3();o.getWorldPosition(v);v.y+=y||0;v.project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function tap(e){
  if(anims.length) return;
  var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(pick&&pick.list){
    var best=-1,bd=1e9;pick.list.forEach(function(k){var p=scr(tokens[pick.s][k],.4),d=Math.hypot(p[0]-x,p[1]-y);if(d<bd){bd=d;best=k;}});
    if(best>=0&&bd<Math.max(34,W*.05)){var f=pick.cb;f(best);}
    return;
  }
  if(canRoll){var p=scr(die,0);if(Math.hypot(p[0]-x,p[1]-y)<90)canRoll();}
}
var lastW=0;
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];var u=Math.min(1,(now-a.t0)/a.ms);if(u<0)u=0;a.step(u);if(u>=1)done.push(a);}
  if(anims.length) dirty=true;
  if(soft.length){soft=soft.filter(function(f){var u=(now-f.t0)/f.ms;if(u>=1){world.remove(f.m);f.m.material.dispose();return false;}u=Math.max(0,u);f.m.scale.setScalar(f.size*(.6+.4*u));f.m.material.opacity=.7*Math.sin(Math.PI*Math.pow(u,.6));return true;});dirty=true;}
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});dirty=true;}
  /* 고를 수 있는 말과 굴릴 주사위는 천천히 들썩임(번쩍이지 않게). 느린 움직임이라 20번/초만 그려 배터리 아낌 */
  if(!anims.length&&(pick||canRoll)&&now-lastW>(G3GPU.soft?80:48)){
    lastW=now;var w=(1-Math.cos(now/380))/2;
    if(pick)pick.list.forEach(function(k){tokens[pick.s][k].position.y=w*.28;});
    if(canRoll)die.position.y=DIE.y+w*.35;
    dirty=true;
  }
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);LV.frames++;}
}
function sameLook(list,k,r){return tokens.length===list.length&&rot===(r|0)&&tokens[0].length===k&&list.every(function(s,i){return seats[i].c===s.c&&seats[i].look===(s.look||"classic");});}
var LV={
  frames:0,speed:1,onEvent:null,COL:COL,BOARDS:BOARDS,TOKENS:TOKENS,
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
  /* list=[{c,look}], k=말 수, r=말판 돌리기(내 집이 앞쪽 왼편에 오게) */
  setup:function(list,k,r){if(!ren||sameLook(list,k,r))return false;setup(list,k,r);return true;},
  snap:function(ps){if(ren&&!anims.length)snap(ps);},
  stop:function(){anims=[];pick=null;canRoll=null;if(ren)rings();},
  demo:function(){if(!ren)return;LV.stop();demo();LV.turn(-1);},
  roll:function(d,cb){LV.pick(null);LV.canRoll(null);rollDie(d,cb);},
  die:function(d){if(ren&&!anims.length)restDie(d);},
  move:function(e,cb){LV.pick(null);moveTok(e,cb);},
  pick:function(s,list,cb,hot){
    if(!ren) return;
    if(pick)pick.list.forEach(function(k){if(tokens[pick.s]&&tokens[pick.s][k]&&!anims.length)tokens[pick.s][k].position.y=0;});
    pick=list&&list.length?{s:s,list:list,cb:cb,hot:hot}:null;rings();
  },
  canRoll:function(f){if(!f&&canRoll&&ren&&!anims.length)die.position.y=DIE.y;canRoll=f||null;dirty=true;},
  turn:function(s){if(!ren||s===turnSeat&&baseGlow.visible===(s>=0))return;turnSeat=s;baseGlow.visible=s>=0&&!!seats[s];if(baseGlow.visible){var p=xz(turnCell(YARD,seats[s].c));baseGlow.position.set(p[0],.02,p[1]);}dirty=true;},
  setBoard:function(k){k=BOARDS[k]?k:"classic";if(k===boardK)return;boardK=k;if(ren)paintBoard();},
  at:function(s,k){return scr(tokens[s][k],.4);},dieAt:function(){return scr(die,0);},
  state:function(){return {pos:pos,busy:anims.length,pick:pick&&pick.list,canRoll:!!canRoll,board:boardK,seats:seats,rot:rot};}
};
window.LV=LV;
})();
