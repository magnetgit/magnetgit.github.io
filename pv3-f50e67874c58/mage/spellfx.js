/* 견습 마법사의 할로윈 밤 · 덧그리기(view.js 의 MV.scene()·MV.onDraw 자리를 씀). window.MFX
   - 마법 효과: 날아가는 마법 모양(고드름·불덩이·바람 칼날·별·잎·새·회오리), 장판(가시·결정·독 거품·김), 떨어지는 마법, 체인 라이트닝 번개, 터짐·퍼짐, 불·독 걸린 몹, 핑 표시
   - 적 공격: 거미줄·저주 구슬·뼈 화살·호박 폭탄(떨어질 자리 표시), 휘두르기 표시
   - 맵: 물체(호박·묘비·나무…), 들어갈 수 있는 건물(둥근 벽+문, 안의 숨은 물건), 맵 가장자리 울타리
     view.js 가 직접 그리게 되면(MV.drawsProps / MV.drawsPlaces / MV.drawsEdge 를 true 로) 여기서는 그리지 않습니다.
   번쩍이지 않게: 모든 효과는 옅은 색(불투명도 0.5 아래)으로 부드럽게 커지고 사라집니다. 그리기 횟수를 늘리지 않게 종류마다 InstancedMesh 하나. */
(function(){
"use strict";
var V=window.MV,K=window.SV,T=null,S=null,ok=false;
var M={},tm,tq,tv,te,tc,one,rings=[],lines=[],pingEl=null,pingL=[];
function inst(geo,mat,n){var m=new T.InstancedMesh(geo,mat,n);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.count=0;m.frustumCulled=false;S.scene.add(m);return m;}
function std(c){return new T.MeshStandardMaterial({color:c||0xffffff,roughness:.85});}
function glow(){return new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending});}
function init(){
  if(ok)return true;if(!V.ready||!V.ready()||!V.scene)return false;
  S=V.scene();T=S.T;tm=new T.Matrix4();tq=new T.Quaternion();tv=new T.Vector3();te=new T.Euler();tc=new T.Color();one=new T.Vector3();
  /* 맵 물체: 모양 4가지(둥근 기둥·원뿔·공·상자)에 색을 입혀 맞춤 */
  M.cyl=inst(new T.CylinderGeometry(1,1,1,12),std(),260);M.cone=inst(new T.ConeGeometry(1,1,10),std(),200);
  M.sph=inst(new T.SphereGeometry(1,14,10),std(),200);M.box=inst(new T.BoxGeometry(1,1,1),std(),420);
  /* 지형지물 임시 모양(노트북 쪽 view.js 가 MV.drawsTerrain 을 켜면 안 그림) */
  M.tbox=inst(new T.BoxGeometry(1,1,1),std(),360);M.tdisc=inst(new T.CircleGeometry(1,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.1}),80);
  M.tsph=inst(new T.SphereGeometry(1,12,8),std(),260);M.tcyl=inst(new T.CylinderGeometry(1,1,1,16,1,true),std(),60);
  [M.cyl,M.cone,M.sph,M.box].forEach(function(m){m.castShadow=false;m.receiveShadow=true;});
  /* 바닥 고리(표시·퍼짐), 적 탄, 숨은 물건 */
  M.ring=inst(new T.RingGeometry(.82,1,40).rotateX(-Math.PI/2),glow(),120);
  M.fill=inst(new T.CircleGeometry(1,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.16,depthWrite:false}),80);
  M.eb=inst(new T.SphereGeometry(.18,10,8),new T.MeshBasicMaterial({color:0xffffff}),160);
  /* 적 공격 표시(내 마법과 헷갈리지 않게 늘 같은 빨강): 바닥 채움·띠·굵은 테두리. 보통 섞기라 어두운 테두리도 보임. 번쩍이지 않고 천천히 차오르기만 */
  var eM=function(o){return new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:o,depthWrite:false});};
  M.efill=inst(new T.CircleGeometry(1,36).rotateX(-Math.PI/2),eM(.3),60);
  M.erect=inst(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),eM(.28),40);
  M.ering=inst(new T.RingGeometry(.86,1,40).rotateX(-Math.PI/2),eM(.9),200);
  M.loot=inst(new T.OctahedronGeometry(.42,0),new T.MeshStandardMaterial({color:0xffffff,emissive:0x332200,roughness:.4}),40);
  /* 마법 모양: 고드름·불덩이 속·빛무리·바람 칼날·별·잎·새·회오리 고리·가시·얼음 결정·번개 마디·작은 알갱이 */
  var add=function(o){return new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});};
  var icem=new T.MeshStandardMaterial({color:0xffffff,emissive:0x2a4a66,roughness:.22,metalness:.05});
  M.icicle=inst(new T.ConeGeometry(.17,1,6).rotateX(Math.PI/2),icem,240);
  M.crys=inst(new T.OctahedronGeometry(.2,0).scale(1,2.6,1).translate(0,.45,0),icem,300);
  M.thorn=inst(new T.ConeGeometry(.12,1,5).translate(0,.5,0),new T.MeshStandardMaterial({color:0xffffff,emissive:0x0c1608,roughness:.7}),400);
  M.core=inst(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xffffff}),240);
  M.glow=inst(new T.SphereGeometry(1,12,8),add(.3),320);
  M.blade=inst(new T.TorusGeometry(1,.07,4,22,Math.PI*1.1).rotateX(-Math.PI/2).rotateY(Math.PI*1.05),add(.75),200);
  M.star=inst(starGeo(),new T.MeshBasicMaterial({color:0xffffff}),200);
  M.leaf=inst(leafGeo(),new T.MeshStandardMaterial({color:0xffffff,emissive:0x1a2a10,roughness:.6,side:T.DoubleSide}),200);
  M.bird=inst(birdGeo(),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),160);
  M.tor=inst(new T.TorusGeometry(1,.06,4,26).rotateX(Math.PI/2),add(.6),160);
  M.funnel=inst(new T.CylinderGeometry(1,.2,1,16,1,true).translate(0,.5,0),add(.2),40);
  M.seg=inst(new T.BoxGeometry(1,1,1),add(.85),700);
  M.pg=inst(new T.IcosahedronGeometry(1,0),add(.8),PCAP);
  M.pb=inst(new T.SphereGeometry(1,8,6),add(.4),240);
  M.pl=inst(leafGeo(),new T.MeshStandardMaterial({color:0xffffff,emissive:0x221a10,roughness:.6,side:T.DoubleSide}),240);
  tc2=new T.Color();
  pingEl=document.createElement("div");pingEl.id="fxl";document.body.appendChild(pingEl);
  ok=true;return true;
}
function put(m,i,x,h,y,sx,sy,sz,ry,col,rx,rz){tv.set(x,h+(V.deckAt?V.deckAt(x,y):0),-y);te.set(rx||0,ry||0,rz||0,"YXZ");tq.setFromEuler(te);one.set(sx,sy,sz);tm.compose(tv,tq,one);m.setMatrixAt(i,tm);if(col!=null){tc.set(col);m.setColorAt(i,tc);}}
/* 물체 모양 표: [모양, 높이 위치, 가로, 세로, 색] 여러 조각 */
var SHP={
  pumpkin:[["sph",.45,1,.75,"#e8822e"],["cyl",.95,.08,.25,"#4a7a2a"]],
  hay:[["cyl",.45,1,.9,"#d8b860"]],
  lantern:[["cyl",.8,.12,1.6,"#4a3a2a"],["sph",1.75,.32,.3,"#ffb44a"]],
  scarecrowpost:[["cyl",1,.1,2,"#7a5a3a"],["box",1.5,1.2,.12,"#7a5a3a"]],
  tree:[["cyl",.9,.25,1.8,"#5a3d2a"],["cone",2.4,1.3,2.2,"#2f5a3a"]],
  mushroom:[["cyl",.4,.18,.8,"#efe4d4"],["sph",.9,.7,.4,"#c0405a"]],
  cauldron:[["sph",.45,.75,.55,"#2a2a32"],["cyl",.85,.55,.06,"#6fe08a"]],
  stump:[["cyl",.3,.7,.6,"#6a4a30"]],
  tomb:[["box",.55,.9,1.1,"#8a8fa0"]],
  deadtree:[["cyl",1.1,.18,2.2,"#4a3a34"],["box",1.9,1,.1,"#4a3a34"]],
  statue:[["cyl",.3,.6,.6,"#9aa0b0"],["sph",1.15,.45,.6,"#b0b4c4"]],
  crypt:[["box",.8,2,1.6,"#6a6f80"],["cone",1.9,1.5,.7,"#4a4f60"]],
  pillar:[["cyl",1.1,.45,2.2,"#c8c0b0"]],
  well:[["cyl",.4,.95,.8,"#8a8478"],["cyl",.82,.78,.05,"#2a3a5a"]],
  bookpile:[["box",.25,1,.5,"#8a3a3a"],["box",.65,.85,.4,"#3a5a8a"]],
  lanterntower:[["cyl",1.6,.8,3.2,"#5a4030"],["sph",3.7,1.6,1.3,"#f08a2e"]],
  bigcauldron:[["sph",1.2,2,1.4,"#24242c"],["cyl",2.2,1.6,.1,"#8f6ad8"]],
  belltower:[["box",2.4,2.6,4.8,"#6a6f80"],["cone",5.4,2.1,1.6,"#3a3f50"]],
  clocktower:[["box",2.6,2.4,5.2,"#8a7a6a"],["cone",5.8,2,1.8,"#4a3a5a"],["cyl",4,.8,.1,"#f0e6c8"]]
};
var WALLC={hut:"#8a6a44",barn:"#a0522d",hollow:"#5a3d2a",witchhut:"#5a4a6a",crypthouse:"#7a7f90",chapel:"#9a9488",classroom:"#a8907a",greenhouse:"#7fb0a0"};
var LOOTC={chest:"#ffcf5a",page:"#f0e6c8",relic:"#b48cff",pile:"#ff8fb8"};
var EBC={web:"#f2e4ea",hex:"#d0306a",bone:"#f0d2c4",bomb:"#ff4a3a"},ERED="#ff2f45",EDARK="#4a0610",LANES=[];
/* ===== 마법 이펙트 (번쩍이지 않게: 알갱이는 천천히 나타나고 옅어지며 사라짐, 같은 자리 깜빡임 없음) ===== */
var TAU=Math.PI*2,SOFT=!!(window.G3GPU&&G3GPU.soft),RM=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
var Q=RM?.4:SOFT?.5:1,PCAP=Q<1?420:900,PS=[],FX=[],BOLTS=[],tc2,CC={},dtc=0,cx=0,cy=0;
function starGeo(){var sh=new T.Shape();for(var i=0;i<10;i++){var a=i/10*TAU+Math.PI/2,r=i%2?.45:1,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)sh.lineTo(x,y);else sh.moveTo(x,y);}sh.closePath();
  return new T.ExtrudeGeometry(sh,{depth:.22,bevelEnabled:false}).translate(0,0,-.11).rotateX(-Math.PI/2);}
function leafGeo(){var sh=new T.Shape();sh.moveTo(0,-1);sh.quadraticCurveTo(.66,-.1,0,1);sh.quadraticCurveTo(-.66,-.1,0,-1);return new T.ShapeGeometry(sh,6).rotateX(-Math.PI/2);}
function birdGeo(){var sh=new T.Shape();sh.moveTo(0,-1);sh.lineTo(1,.55);sh.lineTo(.25,.3);sh.lineTo(0,.8);sh.lineTo(-.25,.3);sh.lineTo(-1,.55);sh.closePath();return new T.ShapeGeometry(sh).rotateX(-Math.PI/2);}
var EP={fire:["#ff9a3a","#ffc46a","#ff7040"],ice:["#d8f2ff","#9fdcff","#bfe8ff"],wind:["#c8ffe6","#a0f0d0","#e0fff2"],star:["#ffe68a","#fff0b8","#d8c4ff"],leaf:["#9fe67a","#c8f08a","#6fcf5a"],
  pois:["#a6f05a","#b88aff","#7fd84a"],heal:["#ffc8e4","#ffe6a0","#c8ffd0"],dust:["#b8a080","#9a8a70","#c8b498"],bolt:["#e8f0ff","#b8c8ff","#fff4c8"],steam:["#e8f0f8","#d0dce8"]};
var ECOL={fire:"#ff8a3d",ice:"#bfe8ff",wind:"#b8f4da",star:"#ffe27a",leaf:"#8fe07a"};
var CLAW={rm1:1,Hx_claw:1},QUAKE={rt2:1,Hx_quake:1},HEALK={rh1:1,rh2:1,S5_wild:1,Hx_spring:1,L_leaf:1,M_grove:1,S8_origin:1,S6_winter:1},THORNK={rt1:1},INF={};
function info(k){var I=INF[k];if(I)return I;var S=K.SP[k]||{el:["star"],t:"shot"},o={};try{o=S.p?S.p(1):{};}catch(e){}
  I=INF[k]={k:k,e0:S.el[0],e1:S.el[1]||S.el[0],els:S.el,t:S.t,v:S.v,tier:S.tier||0,base:!!S.base,pois:!!(o.pois||o.spore),heal:!!(o.heal||o.healAll||HEALK[k]),
    claw:!!CLAW[k],quake:!!QUAKE[k],thorn:!!THORNK[k],c:ECOL[S.el[0]]||"#fff"};
  if(k==="wp")I.c="#f4efe2";if(k==="Hx_maple")I.c="#ff8a4a";if(k==="Hx_candy")I.c="#ff9ad0";if(k==="Hx_snow")I.c="#eef8ff";if(k==="Hx_witch")I.c="#b48cff";
  return I;}
function pal(I,alt){if(I.pois&&Math.random()<.5)return EP.pois;if(I.heal&&Math.random()<.5)return EP.heal;var e=alt?I.e1:I.els[(Math.random()*I.els.length)|0];return EP[e]||EP.star;}
function pk(a){return a[(Math.random()*a.length)|0];}
function cl(c,k){var b=CC[c]||(CC[c]=new T.Color(c));return tc2.copy(b).multiplyScalar(k);}
function vis(x,y){return Math.abs(x-cx)<24&&Math.abs(y-cy)<18;}
function hsh(a,b,i){var v=Math.sin(a*12.9898+b*78.233+i*37.719)*43758.5453;return v-Math.floor(v);}
/* 알갱이: m 0 빛 1 거품 2 잎 3 눈(흔들림) */
function pe(x,y,h,vx,vy,vh,d,s,c,m,g,al){if(PS.length>=PCAP)return;PS.push({x:x,y:y,h:h,vx:vx,vy:vy,vh:vh,t:0,d:d,s:s,c:c,m:m||0,g:g||0,r:Math.random()*6.3,a:al||.75});}
function rate(r){var n=r*dtc*Q;return (n|0)+(Math.random()<n%1?1:0);}
function burst(x,y,h,n,sp,up,d,s,P,m,g){n=Math.ceil(n*Q);for(var i=0;i<n;i++){var a=Math.random()*TAU,v=sp*(.35+.65*Math.random());pe(x,y,h,Math.cos(a)*v,Math.sin(a)*v,up*(.4+.6*Math.random()),d*(.7+.6*Math.random()),s*(.7+.6*Math.random()),pk(P),m,g);}}
function ring(x,y,r,n,h,sp,up,d,s,P,m,tan){n=Math.ceil(n*Q);for(var i=0;i<n;i++){var a=Math.random()*TAU,rr=r*(.85+.15*Math.random()),c=Math.cos(a),q=Math.sin(a);
  pe(x+c*rr,y+q*rr,h,c*sp-(tan?q*tan:0),q*sp+(tan?c*tan:0),up*(.5+.5*Math.random()),d*(.75+.5*Math.random()),s*(.8+.4*Math.random()),pk(P),m,0);}}
function fx(o){o.t=0;FX.push(o);if(FX.length>80)FX.shift();}
/* 터질 때 모양: 속성마다 다르게 */
function burstEl(I,x,y,r,big){
  var n=Math.min(30,8+r*(big?5:3));
  switch(I.e0){
    case "fire":burst(x,y,.3,n,r*1.6,2.2,.7,.09,EP.fire,0,1.2);fx({m:"glow",x:x,y:y,h:.3,s0:r*.3,s1:r*.75,d:.4,c:"#ff8a3d",k:.28});break;
    case "ice":for(var i=0;i<(big?7:4);i++){var a=i/(big?7:4)*TAU+Math.random()*.5,rr=r*(.4+.4*Math.random());fx({m:"crys",x:x+Math.cos(a)*rr,y:y+Math.sin(a)*rr,s0:.7+.4*Math.random(),d:.75,c:"#d8f2ff",rx:(Math.random()-.5)*.6,rz:(Math.random()-.5)*.6});}
      burst(x,y,.4,n,r*1.3,1,.6,.07,EP.ice,3,.6);break;
    case "wind":ring(x,y,r*.4,n,.5,r*1.4,.4,.5,.07,EP.wind,0,r*1.6);fx({m:"blade",x:x,y:y,h:.5,s0:r*.4,s1:r*.95,d:.35,c:"#b8f4da",ry:Math.random()*TAU,spin:5});break;
    case "leaf":burst(x,y,.4,n*.6,r*1.2,1.4,.8,.13,EP.leaf,2,1.5);if(I.pois)burst(x,y,.2,n*.6,r*.8,.8,.9,.12,EP.pois,1,-.4);break;
    default:burst(x,y,.5,n,r*1.7,1.2,.6,.08,EP.star,0,.4);fx({m:"star",x:x,y:y,h:.6,s0:r*.2,s1:r*.45,d:.4,c:"#ffe27a",spin:4});
  }
}
function lightning(pts){
  var segs=[],nodes=[];
  for(var i=0;i+1<pts.length;i++){var a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,n=Math.max(3,Math.min(9,Math.round(L/.6))),nx=-dy/L,ny=dx/L,px=a[0],py=a[1],ph=i?.7:1;
    for(var j=1;j<=n;j++){var f=j/n,end=j===n,off=end?0:(Math.random()-.5)*Math.min(1,L*.28),qx=a[0]+dx*f+nx*off,qy=a[1]+dy*f+ny*off,qh=end?.7:.8+(Math.random()-.5)*.4;
      segs.push([px,py,ph,qx,qy,qh,1]);
      if(!end&&Math.random()<.3){var fa=Math.atan2(dy,dx)+(Math.random()<.5?1:-1)*(.5+Math.random()*.6),fl=.35+Math.random()*.5;segs.push([qx,qy,qh,qx+Math.cos(fa)*fl,qy+Math.sin(fa)*fl,qh-.15,.55]);}
      px=qx;py=qy;ph=qh;}
    nodes.push(b);}
  BOLTS.push({segs:segs,t:0,d:.5});if(BOLTS.length>12)BOLTS.shift();
  nodes.forEach(function(p){burst(p[0],p[1],.7,5,2.2,1.2,.35,.06,EP.bolt,0,1.5);});
}
var tv2=null;
function seg(x0,y0,h0,x1,y1,h1,w,col){var dx=x1-x0,dy=y1-y0,dh=h1-h0,hz=Math.hypot(dx,dy),L=Math.hypot(hz,dh)||.01;
  bump("seg",(x0+x1)/2,(h0+h1)/2,(y0+y1)/2,w,w,L,Math.atan2(dx,-dy),col,-Math.asin(dh/L),0);}
/* 발자국 빛 종류: [색들, 알갱이 모양(0 빛·2 잎·3 눈), 초당 수, 위로, 수명, 크기, 무게] */
var TRK={ember:[["#ff9a3a","#ffc46a"],0,16,.7,.7,.07,0],frost:[["#d8f2ff","#9fdcff"],3,12,.15,.9,.07,.1],petal:[["#ffc8e4","#ffe6f2"],2,7,.35,1.1,.09,.25],
  candy:[["#ff8fb8","#8fe3ff","#ffd25a"],0,14,.35,.8,.07,0],star:[["#ffe68a","#fff2c0"],0,14,.5,.9,.06,0],bat:[["#6a4a8a","#3a2a52"],2,7,.5,.9,.1,0],
  moon:[["#eef2ff","#c8d0ff"],0,12,.45,1,.07,0],dawn:[["#ffcf7a","#ff9f7a","#ffe6a0"],0,16,.6,.9,.08,0]},TRP=[];
function drawFx(st,t,dt){
  dtc=Math.min(dt,.05);
  var my=st.H&&(st.H[me]||st.H[0]);if(my){cx=my.x;cy=my.y;}
  /* 발자국 빛(상점 꾸미기, 보이기만): 걷는 고양이 발밑에 은은한 알갱이 */
  (st.H||[]).forEach(function(h,i){var tr=h.tr&&TRK[h.tr],o=TRP[i];TRP[i]={x:h.x,y:h.y};
    if(!tr||!o||h.down||!vis(h.x,h.y))return;var mv=Math.hypot(h.x-o.x,h.y-o.y);if(mv<.004||mv>2)return;
    for(var n=rate(tr[2]);n-->0;){var j=(Math.random()-.5)*.5,q=(Math.random()-.5)*.5;
      pe(h.x+j,h.y+q,.06+Math.random()*.12,(Math.random()-.5)*.3,(Math.random()-.5)*.3,tr[3],tr[4],tr[5],pk(tr[0]),tr[1],tr[6]);}});
  /* 날아가는 마법 */
  (st.B||[]).forEach(function(b){
    if(!vis(b.x,b.y))return;
    var In=info(b.sp||b.k);if(sprShot(b,In,t))return;if(In.t==="wave"||In.t==="bounce"||In.t==="spiral"){newShot(b,In,t);return;}
    var I=info(b.sp||b.k),s=b.s||1,sc=I.base?.72:1,ang=Math.atan2(b.vx||0,-(b.vy||0)),sp=Math.hypot(b.vx||0,b.vy||0)||1,ux=(b.vx||0)/sp,uy=(b.vy||0)/sp,tr=I.base?.55:1;
    if(I.t==="tornado"){
      var c=I.c,ss=.75+.22*Math.min(3,s);
      bump("funnel",b.x,0,b.y,.95*ss,2.1*ss,.95*ss,t*5,cl(c,.3));
      for(var i=0;i<4;i++){var ox=Math.sin(t*5+i*1.4+b.x)*.13*ss,oy=Math.cos(t*4+i*1.1+b.y)*.13*ss,rr=(.32+.27*i)*ss;bump("tor",b.x+ox,(.2+i*.5)*ss,b.y+oy,rr,1,rr,0,cl(c,.42-i*.07));}
      for(var n=rate(12*ss);n-->0;){var a=Math.random()*TAU,r0=(.3+.8*Math.random())*ss;pe(b.x+Math.cos(a)*r0,b.y+Math.sin(a)*r0,Math.random()*1.8*ss,-Math.sin(a)*3,Math.cos(a)*3,.9,.45,.065,pk(I.k==="h_wl"?EP.pois:I.k==="Hx_snow"?EP.ice:EP.wind),0,0);}
      if(I.k==="h_wl"&&Math.random()<dtc*6*Q)pe(b.x,b.y,.4+Math.random()*1.4,(Math.random()-.5)*3,(Math.random()-.5)*3,.6,.8,.14,"#8fd86a",2,.3);
      if(I.k==="Hx_snow")bump("glow",b.x,.45*ss,b.y,.55*ss,.55*ss,.55*ss,0,cl("#eef8ff",.4));
      return;}
    if(I.t==="homing"){
      var big=I.tier>=3,s2=Math.min(1.4,s)*(big?.62:.48)*(I.k==="M_dragon"?.8:1),fl=.7+.3*Math.sin(t*16+b.x*3);
      bump("bird",b.x,.95+Math.sin(t*6+b.y)*.1,b.y,s2*fl,1,s2,ang,cl(I.c,I.k==="wp"?.95:1),0,Math.sin(t*16+b.x*3)*.25);
      if(I.e0==="fire"||big)bump("glow",b.x,.95,b.y,s2*.5,s2*.4,s2*.5,0,cl(I.c,.32));
      for(var n2=rate((big?30:14)*tr);n2-->0;)pe(b.x-ux*s2*.6+(Math.random()-.5)*.2,b.y-uy*s2*.6+(Math.random()-.5)*.2,.9,-ux*.6,-uy*.6,I.e0==="fire"?.8:.1,.5,big?.1:.06,pk(pal(I,Math.random()<.4)),I.k==="Hx_maple"?2:0,0);
      return;}
    if(I.t==="boomer"){bump("leaf",b.x,.7,b.y,.55*s,1,.55*s,t*16,cl("#8fe07a",1));bump("glow",b.x,.7,b.y,.5*s,.25,.5*s,0,cl("#8fe07a",.3));
      for(var n3=rate(12);n3-->0;)pe(b.x,b.y,.7,(Math.random()-.5),(Math.random()-.5),.3,.5,.09,pk(EP.leaf),2,.6);return;}
    var e0=I.e0,trailP=EP[I.e1]||EP.star,w=s*sc;
    if(e0==="ice"){bump("icicle",b.x,.65,b.y,1.25*w,1.25*w,1.35*w*(I.base?.85:1.3),ang,cl("#e4f6ff",1));bump("glow",b.x-ux*.25*w,.65,b.y-uy*.25*w,.32*w,.32*w,.32*w,0,cl("#9fdcff",.35));
      for(var n4=rate(34*tr);n4-->0;)pe(b.x-ux*.4*w+(Math.random()-.5)*.12,b.y-uy*.4*w+(Math.random()-.5)*.12,.65,-ux*.8,-uy*.8,-.2,.4,.055,pk(trailP),I.e1==="fire"?0:3,.5);}
    else if(e0==="fire"){bump("core",b.x,.62,b.y,.15*w,.15*w,.15*w,0,cl("#ffd890",1));bump("glow",b.x,.62,b.y,.38*w,.38*w,.38*w,0,cl("#ff8a3d",.55));
      for(var n5=rate(36*tr);n5-->0;)pe(b.x+(Math.random()-.5)*.18,b.y+(Math.random()-.5)*.18,.62,-ux*.6+(Math.random()-.5)*.6,-uy*.6+(Math.random()-.5)*.6,1.1,.5,.075*w,pk(trailP),0,-.6);}
    else if(e0==="wind"){bump("blade",b.x,.6,b.y,.55*w,1,.55*w,ang,cl("#c8ffe6",.9));bump("blade",b.x-ux*.3,.6,b.y-uy*.3,.4*w,1,.4*w,ang,cl("#a0f0d0",.4));
      for(var n6=rate(14*tr);n6-->0;)pe(b.x,b.y,.6,-ux+(Math.random()-.5),-uy+(Math.random()-.5),.2,.35,.05,pk(EP.wind),0,0);}
    else if(e0==="leaf"){
      if(I.pois){bump("core",b.x,.6,b.y,.15*w,.15*w,.15*w,0,cl("#9fd860",1));bump("glow",b.x,.6,b.y,.36*w,.36*w,.36*w,0,cl("#a68aff",.4));
        for(var n7=rate(14);n7-->0;)pe(b.x+(Math.random()-.5)*.2,b.y+(Math.random()-.5)*.2,.55,0,0,.3,.6,.07,pk(EP.pois),1,0);}
      else{bump("leaf",b.x,.62,b.y,.32*w,1,.32*w,t*12,cl("#9fe67a",1));for(var n8=rate(16*tr);n8-->0;)pe(b.x,b.y,.6,-ux*.5,-uy*.5,.2,.45,.06,pk(trailP),0,0);}}
    else{var lg=I.k==="rr1"||I.k==="Hx_snipe";
      if(lg)bump("icicle",b.x,.65,b.y,1.3*w,1.3*w,1.8*w,ang,cl("#fff0b8",1));
      bump("star",b.x,.65,b.y,.3*w,.3*w,.3*w,t*7,cl(I.c,1));bump("glow",b.x,.65,b.y,.4*w,.4*w,.4*w,0,cl("#ffe27a",.38));
      for(var n9=rate(26*tr);n9-->0;)pe(b.x+(Math.random()-.5)*.15,b.y+(Math.random()-.5)*.15,.65,-ux*.4,-uy*.4,(Math.random()-.5)*.5,.55,.06,pk(trailP),0,0);}
  });
  drawNew(st,t,dt);
  /* 도는 구슬(별 구슬·별자리·꼬리 회오리…) */
  (st.O2||[]).forEach(function(o,i){var I=info(o[2]);if(!vis(o[0],o[1]))return;if(sprShot({x:o[0],y:o[1],sp:o[2],vx:-Math.sin(t*3+i),vy:Math.cos(t*3+i),id:i},I,t))return;
    if(I.e0==="wind"){bump("blade",o[0],.6,o[1],.5,1,.5,t*10+i,cl("#c8ffe6",.85));}
    else if(I.e0==="leaf"){bump("leaf",o[0],.7,o[1],.32,1,.32,t*6+i,cl("#ffb8d8",1));}
    else{var ic=I.e0==="ice";bump("star",o[0],.6+Math.sin(t*3+i)*.08,o[1],ic?.3:.27,.3,ic?.3:.27,t*3+i,cl(ic?"#dff4ff":I.c,1));}
    bump("glow",o[0],.6,o[1],.34,.34,.34,0,cl(I.c,.32));
    if(Math.random()<dtc*7*Q)pe(o[0],o[1],.6,0,0,.15,.45,.05,pk(pal(I)),0,0);});
  /* 둘레 장판(불 망토·눈보라·꽃밭·가시 털…): 속성 알갱이 */
  if(st.H&&K.auras)K.auras({H:st.H}).forEach(function(a){if(!vis(a.x,a.y)||has(a.sp))return;var I=info(a.sp),r=a.r,n=rate(Math.min(42,r*r*2.2));
    if(I.thorn){for(var j=0;j<12;j++){var aa=j/12*TAU+t*.4,hh=.45+.12*Math.sin(t*3+j);bump("thorn",a.x+Math.cos(aa)*r*.86,0,a.y+Math.sin(aa)*r*.86,1,hh,1,0,cl("#5f9a44",1),Math.sin(aa)*.35,-Math.cos(aa)*.35);}}
    while(n-->0){var q=Math.random()*TAU,rr=Math.sqrt(Math.random())*r,px=a.x+Math.cos(q)*rr,py=a.y+Math.sin(q)*rr,e=I.els[(Math.random()*I.els.length)|0];
      if(I.heal&&Math.random()<.5)pe(px,py,.15,-Math.sin(q)*.4,Math.cos(q)*.4,.55,1.3,.12,pk(EP.heal),2,0);
      else if(I.pois&&Math.random()<.6)pe(px,py,.1,0,0,.5,1,.08+Math.random()*.07,pk(EP.pois),1,0);
      else if(e==="fire")pe(px,py,.1,0,0,1.2,.8,.07,pk(EP.fire),0,-.4);
      else if(e==="ice")pe(px,py,2+Math.random(),-Math.sin(q)*1.2,Math.cos(q)*1.2,-1,1.6,.06,pk(EP.ice),3,0);
      else if(e==="wind")pe(px,py,.3+Math.random()*.6,-Math.sin(q)*3,Math.cos(q)*3,.1,.5,.05,pk(EP.wind),0,0);
      else if(e==="leaf")pe(px,py,.1,(Math.random()-.5)*.5,(Math.random()-.5)*.5,.6,1.1,.1,pk(EP.leaf),2,.2);
      else pe(px,py,.2+Math.random()*.9,0,0,.1,.7,.07,pk(EP.star),0,0);}});
  /* 바닥 장판: 가시 덩굴은 가시가 솟고, 얼음 발자국은 결정, 독은 거품, 김은 연기 */
  var zn={};(st.Z||[]).forEach(function(z){zn[z.sp]=(zn[z.sp]||0)+1;});
  (st.Z||[]).forEach(function(z){if(!vis(z.x,z.y))return;var zk=Math.min(1,2.5/zn[z.sp]),I=info(z.sp),age=(z.max||1)-z.life,gr=Math.min(1,age*5),fd=Math.min(1,z.life*2.2),k=gr*fd,r=z.r;
    if(sprFloor(z.sp,z.x,z.y,r*(.85+.15*gr),t,.85*fd*Math.max(.45,zk),.2))return;
    if(I.t==="roots"){var nn=Math.min(14,4+Math.round(r*4)),tc_=I.k==="Hx_witch"?"#8a6ad8":I.pois?"#6f9a3a":"#4f8a3a";
      for(var j=0;j<nn;j++){var h1=hsh(z.x,z.y,j),h2=hsh(z.y,z.x,j+5),rr=Math.sqrt(h1)*r*.9,aa=h2*TAU;bump("thorn",z.x+Math.cos(aa)*rr,0,z.y+Math.sin(aa)*rr,1.1,(.45+.55*hsh(z.x,j,z.y))*k*(1+.04*Math.sin(t*4+j)),1.1,0,cl(tc_,1),Math.sin(aa)*.3,-Math.cos(aa)*.3);}
      if(I.pois)for(var p1=rate(zk*r*3);p1-->0;){var q1=Math.random()*TAU,s1=Math.random()*r;pe(z.x+Math.cos(q1)*s1,z.y+Math.sin(q1)*s1,.1,0,0,.4,.9,.08,pk(EP.pois),1,0);}
      if(I.k==="Hx_witch"&&Math.random()<zk*dtc*r*3*Q)pe(z.x+(Math.random()-.5)*r,z.y+(Math.random()-.5)*r,.2,0,0,.8,.8,.07,pk(EP.star),0,0);
      return;}
    var e0=I.e0;
    if(I.pois){for(var p2=rate(zk*r*r*4);p2-->0;){var q2=Math.random()*TAU,s2=Math.sqrt(Math.random())*r;pe(z.x+Math.cos(q2)*s2,z.y+Math.sin(q2)*s2,.08,0,0,.45+Math.random()*.3,.8+Math.random()*.4,.07+Math.random()*.08,pk(EP.pois),1,0);}
      if(Math.random()<zk*dtc*r*1.5*Q)pe(z.x+(Math.random()-.5)*r,z.y+(Math.random()-.5)*r,.2,(Math.random()-.5)*.3,(Math.random()-.5)*.3,.15,1.6,.35,"#4a7a3a",0,0,.3);return;}
    if(I.k==="h_fi"){for(var p3=rate(zk*r*2.5);p3-->0;)pe(z.x+(Math.random()-.5)*r*1.4,z.y+(Math.random()-.5)*r*1.4,.15,0,0,.7,1.3,.22,pk(EP.steam),0,-.1,.16);}
    if(I.k==="S7_mist"){for(var p4=rate(zk*r*2.5);p4-->0;)pe(z.x+(Math.random()-.5)*r*1.4,z.y+(Math.random()-.5)*r*1.4,.2,(Math.random()-.5)*.4,(Math.random()-.5)*.4,.25,1.8,.3,pk([EP.heal[0],EP.ice[1],"#d8c4ff"]),0,0,.14);}
    if(e0==="ice"||I.e1==="ice"){var nc=Math.min(8,2+Math.round(r*2.5));for(var j2=0;j2<nc;j2++){var c1=hsh(z.x,z.y,j2),c2=hsh(z.y,z.x,j2+3),cr=Math.sqrt(c1)*r*.85,ca=c2*TAU;bump("crys",z.x+Math.cos(ca)*cr,0,z.y+Math.sin(ca)*cr,.8,(.45+.5*hsh(j2,z.x,z.y))*k,.8,ca,cl("#d4f0ff",1),(c1-.5)*.5,(c2-.5)*.5);}
      if(Math.random()<zk*dtc*r*1.5*Q)pe(z.x+(Math.random()-.5)*r,z.y+(Math.random()-.5)*r,1.2,0,0,-.5,1.2,.05,pk(EP.ice),3,0);}
    else if(e0==="fire"){for(var p5=rate(zk*r*3);p5-->0;)pe(z.x+(Math.random()-.5)*r*1.4,z.y+(Math.random()-.5)*r*1.4,.1,0,0,1,.8,.07,pk(EP.fire),0,-.4);}
    else if(Math.random()<zk*dtc*r*3*Q)pe(z.x+(Math.random()-.5)*r,z.y+(Math.random()-.5)*r,.2,0,0,.5,.8,.06,pk(EP[e0]||EP.star),0,0);});
  /* 떨어지는 마법(별똥별·불씨 비·얼음 운석…): 하늘에서 비스듬히 내려옴 */
  (st.W||[]).forEach(function(w){if(!vis(w.x,w.y))return;var I=info(w.sp),k=Math.max(0,w.t)/(w.max||1),h=.3+8.5*k,x=w.x-2.4*k,y=w.y+.8*k,s=.32+.16*w.r;if(sprFall(w,I,t,x,h,y,s))return;
    if(I.e0==="fire"){bump("core",x,h,y,s*.55,s*.55,s*.55,0,cl("#ffd890",1));bump("glow",x,h,y,s*1.3,s*1.3,s*1.3,0,cl("#ff8a3d",.5));}
    else if(I.e0==="ice"){bump("icicle",x,h,y,s*2.6,s*2.6,s*3.4,0,cl("#e4f6ff",1),Math.PI/2-.26,0);bump("glow",x,h+.4,y,s,s*1.6,s,0,cl("#9fdcff",.35));}
    else if(I.e0==="leaf"){bump("sph",x,h,y,s*1.6,s*.9,s*1.6,0,I.e1==="fire"?"#d06a3a":"#c0405a");bump("cyl",x,h-.35*s,y,s*.4,s*.7,s*.4,0,"#efe4d4");bump("glow",x,h,y,s*1.2,s*1.2,s*1.2,0,cl("#ff9a5a",.3));}
    else if(I.e0==="wind"){bump("blade",x,h,y,s*1.4,1,s*1.4,t*12,cl("#c8ffe6",.9));}
    else{bump("star",x,h,y,s*1.1,s*1.1,s*1.1,t*5,cl(I.c,1));bump("glow",x,h,y,s*1.2,s*1.2,s*1.2,0,cl(I.e1==="ice"?"#9fdcff":"#ffe27a",.45));}
    for(var n=rate(40);n-->0;)pe(x+(Math.random()-.5)*s*.6,y+(Math.random()-.5)*s*.6,h+(Math.random()-.5)*s*.6,.9,0,.9,.5,.08+.04*s,pk(pal(I,Math.random()<.4)),I.e0==="ice"?3:0,0);});
  /* 불·독에 걸린 몹 */
  (st.E||[]).forEach(function(e){if(!(e.burnT>0||e.bn||e.poisT>0||e.ps))return;if(!vis(e.x,e.y))return;
    if((e.burnT>0||e.bn)&&Math.random()<dtc*4*Q)pe(e.x+(Math.random()-.5)*.5,e.y+(Math.random()-.5)*.5,.5,0,0,1.2,.6,.07,pk(EP.fire),0,-.5);
    if((e.poisT>0||e.ps)&&Math.random()<dtc*3*Q)pe(e.x+(Math.random()-.5)*.5,e.y+(Math.random()-.5)*.5,.6,0,0,.5,.8,.07,pk(EP.pois),1,0);});
  /* 잠깐 남는 모양 */
  FX=FX.filter(function(o){o.t+=dt;return o.t<o.d;});
  FX.forEach(function(o){var f=o.t/o.d,e=1-Math.pow(1-f,2);
    if(o.m==="crys"){var g=f<.2?f/.2:1-(f-.2)/.8;bump("crys",o.x,0,o.y,o.s0,o.s0*g,o.s0,0,cl(o.c,1),o.rx,o.rz);}
    else if(o.m==="blade"){var sb=o.s0+(o.s1-o.s0)*e;bump("blade",o.x,o.h,o.y,sb,1,sb,o.ry+(o.spin||0)*o.t,cl(o.c,.9*(1-f)));}
    else if(o.m==="star"){var ss=o.s0+(o.s1-o.s0)*e;bump("star",o.x,o.h,o.y,ss,ss,ss,(o.spin||0)*o.t,cl(o.c,1-f));}
    else{var sg=o.s0+(o.s1-o.s0)*e;bump("glow",o.x,o.h,o.y,sg,sg*.7,sg,0,cl(o.c,(o.k||.3)*(1-f)));}});
  /* 번개(체인 라이트닝): 모양은 그대로 두고 천천히 옅어짐(깜빡임 없음) */
  BOLTS=BOLTS.filter(function(b){b.t+=dt;return b.t<b.d;});
  BOLTS.forEach(function(b){var f=b.t/b.d,a=Math.pow(1-f,1.4);b.segs.forEach(function(s){seg(s[0],s[1],s[2],s[3],s[4],s[5],.2*s[6],cl("#7f9cff",.42*a));seg(s[0],s[1],s[2],s[3],s[4],s[5],.055*s[6],cl("#eef4ff",.85*a));});});
  /* 알갱이 */
  PS=PS.filter(function(p){p.t+=dt;return p.t<p.d;});
  PS.forEach(function(p){var f=p.t/p.d,dr=Math.max(0,1-1.6*dt);p.vx*=dr;p.vy*=dr;p.vh-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;if(p.h<.04){p.h=.04;p.vh=0;}
    if(p.m===1){var sb=p.s*(.5+.7*f);bump("pb",p.x,p.h,p.y,sb,sb,sb,0,cl(p.c,f>.8?(1-f)/.2*.8:.8));}
    else if(p.m===2){var sl=p.s*(f>.8?(1-f)/.2:1);bump("pl",p.x+Math.sin(t*2+p.r)*.15,p.h,p.y,sl,1,sl,p.r+t*2.5,cl(p.c,1),Math.sin(t*3+p.r)*.6,0);}
    else{if(p.m===3)p.x+=Math.sin(t*2.4+p.r)*.4*dt;var sz=p.s*(f<.15?.4+f/.15*.6:1-(f-.15)/.85*.6);bump("pg",p.x,p.h,p.y,sz,sz,sz,p.r,cl(p.c,p.a*(f<.15?f/.15:1-f)));}});
  ["icicle","crys","thorn","core","glow","blade","star","leaf","bird","tor","funnel","seg","pg","pb","pl"].forEach(function(k){M[k].count=cnt[k]||0;M[k].instanceMatrix.needsUpdate=true;if(M[k].instanceColor)M[k].instanceColor.needsUpdate=true;});
}
/* ── 학원 PC 그림 이펙트(assets/mage/fx/<키>[-쓰임].webp, 목록 fx/list.json) ──
   그림이 있는 마법은 코드 모양 대신 그림으로 그립니다. 그림 한 장 = InstancedMesh 하나(그 마법을 처음 볼 때 받음).
   가로 한 줄 시트(칸 수 f 는 늘 list.json 에서 읽음), 일반 섞기(더하기 아님), 깊이 쓰기 끔, 불투명도는 0.92 아래로 부드럽게.
   놓는 법: 바닥(ring·ground·claw·spin·clock·hit·fan·wave·beam·bolt·proj) = 땅에 눕혀 방향대로 돌림, 세움(orb·mine·tor·tower·fall) = 카메라를 봄 */
var FXL=null,FXB="../assets/mage/fx/",FXV="?v=1221-fx2",SPR={},SPRU=[],sq=null,camQ=null,NOFX=/[?&](noassets|nofx)/.test(location.search),HITS=[];
if(!NOFX)fetch(FXB+"list.json"+FXV).then(function(r){return r.ok?r.json():null;}).then(function(j){if(j&&typeof j==="object")FXL=j;},function(){});
var UP={orb:1,mine:1,tor:1,tower:1,fall:1};
function sprMat(tex,f){
  return new T.ShaderMaterial({uniforms:{map:{value:tex},uN:{value:f}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:"attribute vec3 aP;varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=aP;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform sampler2D map;uniform float uN;varying vec2 vUv;varying vec3 vP;void main(){float u=vP.z>0.5?fract(vUv.x*vP.z):clamp(vUv.x,0.002,0.998);vec4 c=texture2D(map,vec2((u+vP.x)/uN,vUv.y));c.a*=vP.y;if(c.a<0.01)discard;gl_FragColor=c;\n#include <colorspace_fragment>\n}"});
}
/* 그림 이름 n 을 쓸 수 있으면 그 정보, 아직이면 받기 시작하고 null */
function spr(n){if(!FXL||NOFX)return null;var L=FXL[n];if(!L)return null;var E=SPR[n];if(E)return E.m?E:null;
  E=SPR[n]={L:L,m:null};
  new T.TextureLoader().load(FXB+n+".webp"+FXV,function(tx){tx.colorSpace=T.SRGBColorSpace;tx.generateMipmaps=false;tx.minFilter=T.LinearFilter;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;
    var cap=/-hit$|-end$/.test(n)?140:L.use==="proj"||L.use==="orb"?200:96,g=new T.PlaneGeometry(1,1),a=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);
    g.setAttribute("aP",a);var m=new T.InstancedMesh(g,sprMat(tx,Math.max(1,L.f|0)),cap);m.count=0;m.frustumCulled=false;m.renderOrder=3;S.scene.add(m);E.m=m;E.a=a;E.n=0;},undefined,function(){E.bad=1;});
  return null;}
function has(n){return !!(FXL&&FXL[n]&&!NOFX);}
/* 한 장 그리기: x,y 땅 자리, h 높이, sw·sh 크기, a 방향(라디안, 게임 각도), al 불투명, fr 칸, rep 띠 되풀이 */
function sp(E,x,h,y,sw,sh,a,al,fr,rep,fl){var i=E.n;if(i>=E.m.instanceMatrix.count)return;E.n=i+1;if(i===0)SPRU.push(E);
  tv.set(x,h+(V.deckAt?V.deckAt(x,y):0),-y);if(UP[E.L.use]&&!fl)tq.copy(camQ);else{te.set(-Math.PI/2,a||0,0,"YXZ");tq.setFromEuler(te);}
  one.set(sw,sh,1);tm.compose(tv,tq,one);E.m.setMatrixAt(i,tm);
  /* 화면을 덮을 만큼 큰 바닥 그림(특이점 테두리·태초의 빛 같은 큰 고리)은 눈이 편하게 0.5 안팎으로 */
  var big=!UP[E.L.use]&&!rep&&Math.max(sw,sh)>9?Math.max(.45,.92-(Math.max(sw,sh)-9)*.06):.92;E.a.setXYZ(i,fr||0,Math.min(big,al),rep||0);}
function frame(E,t,ph){var f=E.L.f|0;if(f<2)return 0;return Math.floor(t*(E.L.fps||12)+(ph||0))%f;}
function sprBegin(){SPRU.forEach(function(E){E.n=0;E.m.count=0;});SPRU=[];if(!camQ)camQ=new T.Quaternion();var C=S.cam;if(C)camQ.copy(C.quaternion);}
function sprEnd(){SPRU.forEach(function(E){E.m.count=E.n;E.m.instanceMatrix.needsUpdate=true;E.a.needsUpdate=true;});}
/* 둘레로 퍼지는 마법: 맞은 자리 그림이 없으면 몸통 바닥 그림을 커지며 옅어지게 */
function sprPulse(e){var n=body(e.sp);if(!n||UP[FXL[n].use])return false;return addHit(n,e.x,e.y,Math.max(1.4,e.r*2),.55);}
/* 맞은 자리·터짐: -hit(없으면 -end), 한 번 재생 */
function hitName(k){return has(k+"-hit")?k+"-hit":has(k+"-end")?k+"-end":null;}
function addHit(n,x,y,r,d){if(!n||HITS.length>=120)return false;spr(n);HITS.push({n:n,x:x,y:y,r:r,t:0,d:d||.45,a:Math.random()*6.28});return true;}
function drawHits(dt){HITS=HITS.filter(function(o){o.t+=dt;return o.t<o.d;});
  HITS.forEach(function(o){var E=spr(o.n);if(!E)return;var f=o.t/o.d,N=E.L.f|0,fr=N>1?Math.min(N-1,Math.floor(f*N)):0,s=o.r*(N>1?1:.7+.3*f),al=N>1?(f>.7?(1-f)/.3:1):(1-f*f);
    sp(E,o.x,o.up?.9:.12,o.y,s,s,o.a,al*.9,fr,0);});}
/* 몸통 그림 이름: 키 그대로, 광선류는 -shot */
function body(k){return has(k)?k:null;}
/* 날아가는 마법 그림 */
function sprShot(b,I,t){var k=b.sp||b.k,n=b.size&&b.size<.8&&has(k+"-shard")?k+"-shard":body(k);if(!n)return false;var E=spr(n);if(!E)return !!SPR[n]&&!SPR[n].bad;
  var u=E.L.use,s=(b.s||1)*(I.base?.8:1)*(k==="M_dragon"?.55:1),a=Math.atan2(b.vy||0,b.vx||0),ph=b.id||0;   /* 서리불 용: 화면을 덮지 않게 작게 */
  if(u==="proj")sp(E,b.x,.62,b.y,1.5*s,.75*s,a,.92,frame(E,t,ph),0);
  else if(u==="wave"){var ws=Math.max(1.6,2.4*s/2);sp(E,b.x,.3,b.y,ws,ws,a,.9,frame(E,t,ph),0);}
  else if(u==="tor"){var ts=(.75+.22*Math.min(3,s))*2.2;sp(E,b.x,ts*.5,b.y,ts,ts,0,.9,frame(E,t,ph),0);}
  else if(u==="orb"||u==="mine")sp(E,b.x,.65,b.y,.85*s,.85*s,0,.92,frame(E,t,ph),0);
  else if(u==="fall")sp(E,b.x,.9,b.y,.7*s,1.4*s,0,.92,frame(E,t,ph),0);
  else sp(E,b.x,.4,b.y,1.2*s,1.2*s,t*3,.85,frame(E,t,ph),0);
  return true;}
/* 바닥에 까는 그림(장판·둘레·고리): 반지름 r, 천천히 돎 */
function sprFloor(k,x,y,r,t,al,spin,h){var n=body(k);if(!n)return false;var E=spr(n);if(!E)return !!SPR[n]&&!SPR[n].bad;
  if(UP[E.L.use]){var s=Math.min(2.4,r*.9);sp(E,x,s*.5,y,s,s,0,al,frame(E,t,x),0);return true;}
  sp(E,x,h||.06,y,r*2,r*2,(spin==null?.25:spin)*t,al,frame(E,t,x+y),0);return true;}
/* 떨어지는 마법 */
function sprFall(w,I,t,x,h,y,s){var n=body(w.sp);if(!n)return false;var E=spr(n);if(!E)return !!SPR[n]&&!SPR[n].bad;
  if(E.L.use==="fall"||UP[E.L.use])sp(E,x,h,y,s*1.4,s*2.8,0,.92,frame(E,t,w.x),0);else sp(E,x,h,y,s*2,s*2,t*2,.9,frame(E,t,w.x),0);return true;}
/* 광선: 띠를 길이만큼 이어 붙임(-root 시작, -hit 끝). 숨결은 부채꼴 그림 */
function sprBeam(b,I,t,fi){var n=has(b.sp)&&FXL[b.sp].use!=="tower"?b.sp:has(b.sp+"-shot")?b.sp+"-shot":null;if(!n)return false;var E=spr(n);if(!E)return !!SPR[n]&&!SPR[n].bad;
  if(b.cone||E.L.use==="fan"){var L=b.len,wd=Math.max(1.2,2*L*Math.sin(Math.min(1.2,b.w))),cx_=b.x+Math.cos(b.a)*L*.5,cy_=b.y+Math.sin(b.a)*L*.5;sp(E,cx_,.5,cy_,L,wd,b.a,.88*fi,frame(E,t,b.id||0),0);return true;}
  var w=Math.max(.5,b.w*2.4),L2=b.len,asp=(E.L.w||256)/(E.L.h||64),rep=Math.max(1,L2/(w*asp));
  sp(E,b.x+Math.cos(b.a)*L2*.5,.75,b.y+Math.sin(b.a)*L2*.5,L2,w,b.a,.9*fi,frame(E,t,b.id||0),rep);
  var R=spr(b.sp+"-root");if(R)sp(R,b.x,.8,b.y,1.1,1.1,0,.9*fi,frame(R,t,0),0);
  var H=spr(b.sp+"-hit");if(H){var hs=1.3+.1*Math.sin(t*4);sp(H,b.x+Math.cos(b.a)*L2,.12,b.y+Math.sin(b.a)*L2,hs,hs,t*.8,.75*fi,frame(H,t,0),0);}
  return true;}
/* 번개 줄(체인 라이트닝): 마디마다 번개 그림을 늘여 붙임 */
var SBOLT=[];
function sprLine(k,pts){var n=body(k);if(!n)return false;var E=spr(n);if(!E)return !!SPR[n]&&!SPR[n].bad;SBOLT.push({n:n,pts:pts,t:0,d:.45});if(SBOLT.length>10)SBOLT.shift();
  var hn=hitName(k);for(var i=1;i<pts.length;i++)addHit(hn,pts[i][0],pts[i][1],1.4,.4);return true;}
function drawSBolt(dt){SBOLT=SBOLT.filter(function(o){o.t+=dt;return o.t<o.d;});
  SBOLT.forEach(function(o){var E=spr(o.n);if(!E)return;var al=Math.pow(1-o.t/o.d,1.3)*.92;
    for(var i=0;i+1<o.pts.length;i++){var a=o.pts[i],b=o.pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<.05)continue;
      sp(E,(a[0]+b[0])/2,.75,(a[1]+b[1])/2,L,Math.min(1.4,.5+L*.18),Math.atan2(dy,dx),al,0,0);}});}
/* 블랙홀·시계·탑·지뢰 그림 */
function sprZS(z,I,t,k,o){var T_=I.t,id=z.sp;
  if(T_==="vortex"){var C=spr(id+"-core"),Rm=spr(id+"-rim");if(!C&&!Rm)return !!(has(id+"-core")||has(id+"-rim"));
    var pr=o.pr||4;if(Rm)sp(Rm,z.x,.07,z.y,pr*2*k,pr*2*k,t*.5,.75*k,frame(Rm,t,0),0);
    if(C)sp(C,z.x,.09,z.y,z.r*2.4*k,z.r*2.4*k,-t*(I.k==="N_cage"?.2:1.6),.75*k,frame(C,t,0),0);return true;}
  if(T_==="clock"){var D=spr(id),Hd=spr(id+"-hand");if(!D)return has(id);sp(D,z.x,.06,z.y,z.r*2,z.r*2,0,.85*k,frame(D,t,0),0);
    if(Hd){var ha=-t*.6,hl=z.r*.85;sp(Hd,z.x+Math.cos(ha)*hl*.5,.08,z.y+Math.sin(ha)*hl*.5,hl*.66,hl,ha-Math.PI/2,.9*k,0,0,1);}return true;}
  if(T_==="sentry"){var W=spr(id);if(!W)return has(id);var hh=2.4*Math.max(.3,k);sp(W,z.x,hh*.5,z.y,hh*.66,hh,0,.95,frame(W,t,z.x),0);return true;}
  if(T_==="mine"){var Mi=spr(id);if(!Mi)return has(id);var ms=.9*(1+.04*Math.sin(t*3+z.x));sp(Mi,z.x,.4,z.y,ms,ms,0,.95,frame(Mi,t,z.x),0);return true;}
  return false;}
var cnt;
function bump(m,x,h,y,sx,sy,sz,ry,col,rx,rz){var i=cnt[m]||0;if(i>=M[m].instanceMatrix.count)return;cnt[m]=i+1;put(M[m],i,x,h,y,sx,sy,sz,ry,col,rx,rz);}
function draw(st,now,dt){
  if(!init()||!st)return;
  cnt={};sprBegin();var t=now/1000,my=st.H&&st.H[me]||st.H&&st.H[0];
  /* 맵 물체 */
  if(!V.drawsProps)(st.P||[]).forEach(function(p){var sh=SHP[p.k];if(!sh)return;var s=p.s||1;
    sh.forEach(function(q){var w=q[2]*s*(p.k==="tomb"||p.k==="crypt"||p.k==="bookpile"?1:1),hh=q[3]*s;
      if(q[0]==="cone")bump("cone",p.x,q[1]*s,p.y,w,hh,w,p.a,q[4]);
      else if(q[0]==="sph")bump("sph",p.x,q[1]*s,p.y,w*.5*2,hh,w*.5*2,p.a,q[4]);
      else if(q[0]==="cyl")bump("cyl",p.x,q[1]*s,p.y,w,hh,w,p.a,q[4]);
      else bump("box",p.x,q[1]*s,p.y,w,hh,(p.k==="tomb"?.28:p.k==="scarecrowpost"||p.k==="deadtree"?.12:w*.8),p.a,q[4]);});});
  /* 지형지물(임시 모양) */
  if(!V.drawsTerrain)(st.TR||[]).forEach(function(p){var T=K.TRK&&K.TRK[p.k];if(!T)return;var s=p.s||1,a=p.a||0,R=T.r*s,l=T.l*s,w=T.w*s,ca=Math.cos(a),sa=Math.sin(a),i;
    switch(p.k){
      case "pond":bump("tdisc",p.x,.03,p.y,R,1,R,0,"#2d5f96");bump("tcyl",p.x,.08,p.y,R+.15,.16,R+.15,0,"#6a6a5a");break;
      case "fountain":bump("tdisc",p.x,.32,p.y,R,1,R,0,"#4a86c0");bump("tcyl",p.x,.3,p.y,R+.1,.6,R+.1,0,"#a8a4b8");bump("cyl",p.x,.9,p.y,.35,1.8,.35,0,"#c8c4d8");bump("sph",p.x,1.9,p.y,.7,.3,.7,0,"#c8c4d8");break;
      case "stream":bump("tbox",p.x,.02,p.y,l+.3,.04,w,a,"#2d5f96");break;
      case "bridge":case "logbridge":bump("tbox",p.x,.22,p.y,l,.14,w,a,p.k==="bridge"?"#a07a4a":"#7a5a3a");
        for(i=-1;i<=1;i+=2){bump("tbox",p.x-sa*i*w/2,.55,p.y+ca*i*w/2,l,.08,.1,a,"#6a4a2a");}break;
      case "path":bump("tbox",p.x,.012,p.y,l+.4,.02,w,a,"#6e5a40");break;
      case "cornrow":for(i=0;i<6;i++){var u=(i-2.5)*l/6;bump("cyl",p.x+ca*u,.9,p.y+sa*u,.12,1.8,.12,0,"#b8a050");bump("cone",p.x+ca*u,1.6,p.y+sa*u,.35,.9,.35,i,"#7a9a3a");}break;
      case "stonewall":bump("tbox",p.x,.6,p.y,l,1.2,w,a,"#7a7a84");break;
      case "hedge":bump("tbox",p.x,.75,p.y,l,1.5,w,a,"#2f5a32");break;
      case "brokenwall":bump("tbox",p.x,.45,p.y,l,.9,w,a,"#8a7e74");break;
      case "bigroot":bump("tbox",p.x,.45,p.y,l,.7,w,a,"#5a3e2a");bump("tsph",p.x+ca*l*.42,.5,p.y+sa*l*.42,.7,.6,.7,0,"#5a3e2a");break;
      case "irongate":for(i=-1;i<=1;i+=2)bump("cyl",p.x+ca*i*l/2,.9,p.y+sa*i*l/2,.18,1.8,.18,0,"#3a3a44");bump("tbox",p.x,1.7,p.y,l,.1,.1,a,"#3a3a44");break;
      case "stairs":for(i=0;i<3;i++)bump("tbox",p.x-ca*(i-1)*l/3,.1+i*.12,p.y-sa*(i-1)*l/3,l/3,.2+i*.24,w,a,"#9a96a4");break;
      case "rocks":bump("tsph",p.x,.3,p.y,R,R*.6,R*.85,a,"#7c7a80");break;
      case "gravemound":bump("tsph",p.x,0,p.y,R,.55,R*.75,a,"#4e3e30");bump("tbox",p.x,.6,p.y,.12,.9,.5,a,"#8a8a94");break;
      case "bush":bump("tsph",p.x,.35,p.y,R,.75,R,a,"#3a6a34");break;
      case "deadbush":bump("tsph",p.x,.3,p.y,R,.6,R,a,"#6a5a3e");break;
      case "hill":bump("tsph",p.x,-R*.86,p.y,R,R,R,0,"#3e5a30");break;
      case "pumpkinpatch":bump("tdisc",p.x,.02,p.y,R,1,R,0,"#3a5a2a");for(i=0;i<5;i++){var g=i*1.3+a,d=R*.55;bump("sph",p.x+Math.cos(g)*d,.25,p.y+Math.sin(g)*d,.3,.25,.3,0,"#e0782a");}break;
      case "shroomring":for(i=0;i<9;i++){var g2=i/9*TAU;bump("cyl",p.x+Math.cos(g2)*R,.12,p.y+Math.sin(g2)*R,.06,.24,.06,0,"#eee");bump("tsph",p.x+Math.cos(g2)*R,.26,p.y+Math.sin(g2)*R,.2,.12,.2,0,"#c84a5a");}break;
    }});
  /* 건물: 둥근 벽(문 자리 비움) + 지붕(안에 있으면 숨김) + 숨은 물건 */
  if(!V.drawsPlaces)(st.PL||[]).forEach(function(p){
    if(!my||Math.abs(p.x-my.x)>26||Math.abs(p.y-my.y)>22)return;
    var col=WALLC[p.k]||"#888",n=16,inside=Math.hypot(my.x-p.x,my.y-p.y)<p.r;
    for(var i=0;i<n;i++){var a=i/n*Math.PI*2,da=Math.atan2(Math.sin(a-p.door),Math.cos(a-p.door));if(Math.abs(da)<.6)continue;
      bump("box",p.x+Math.cos(a)*p.r,inside?.45:1.1,p.y+Math.sin(a)*p.r,1.05,inside?.9:2.2,.3,a+Math.PI/2,col);}
    if(!inside)bump("cone",p.x,2.9,p.y,p.r*1.25,1.6,p.r*1.25,p.door,p.k==="greenhouse"?"#a8d8d0":"#4a3a4a");
    if(!p.got)bump("loot",p.x,.7+Math.sin(t*2+p.id)*.12,p.y,1,1,1,t*1.2,LOOTC[p.it]||"#fff");
  });
  /* 맵 가장자리 울타리 */
  if(!V.drawsEdge&&my&&K.MAPHALF){var H=K.MAPHALF,ec=["#5a3a2a","#2f4a34","#4a4f60","#6a5a4a"][st.map||0];
    for(var k=-12;k<=12;k++){var u=Math.round(my.x/3)*3+k*3,v=Math.round(my.y/3)*3+k*3;
      if(Math.abs(my.y-H)<24&&Math.abs(u)<=H)bump("box",u,.6,H+.3,2.8,1.2,.25,0,ec);
      if(Math.abs(my.y+H)<24&&Math.abs(u)<=H)bump("box",u,.6,-H-.3,2.8,1.2,.25,0,ec);
      if(Math.abs(my.x-H)<26&&Math.abs(v)<=H)bump("box",H+.3,.6,v,.25,1.2,2.8,0,ec);
      if(Math.abs(my.x+H)<26&&Math.abs(v)<=H)bump("box",-H-.3,.6,v,.25,1.2,2.8,0,ec);}}
  /* 둘레 장판 마법(불 망토·가시 털·꽃밭…): 은은한 원 + 천천히 숨쉬는 테두리 */
  if(st.H&&K.auras)K.auras({H:st.H}).forEach(function(a){if(sprFloor(a.sp,a.x,a.y,a.r,t,.8,.3))return;var c=K.spellColor(a.sp),r=a.r*(1+.04*Math.sin(t*2.2+a.s));
    bump("fill",a.x,.05,a.y,a.r,1,a.r,0,c);bump("ring",a.x,.065,a.y,r,1,r,t*.6,cl(c,.55));});
  /* 떨어질 자리(내 마법): 안쪽이 차오름 */
  (st.W||[]).forEach(function(w){var f=1-Math.max(0,w.t)/(w.max||1),c=K.spellColor(w.sp);bump("ring",w.x,.07,w.y,w.r,1,w.r,0,c);bump("fill",w.x,.06,w.y,w.r*f,1,w.r*f,0,c);});
  /* 적 탄 · 폭탄 떨어질 자리 */
  /* 적 공격: 빨간 바닥 표시 = 피해야 할 곳. 폭탄은 떨어질 원이 다 차면 터짐, 날아오는 탄은 발밑에 빨간 고리 + 어두운 테두리 */
  (st.EB||[]).forEach(function(q){
    if(q.k==="bomb"){var f=1-Math.max(0,q.life),r=q.r||1.4,dh=0;
      bump("ering",q.tx,.075+dh,q.ty,r,1,r,0,ERED);bump("ering",q.tx,.07+dh,q.ty,r*1.06,1,r*1.06,0,EDARK);bump("efill",q.tx,.06+dh,q.ty,r*f,1,r*f,0,ERED);
      bump("eb",q.x,.5+Math.sin(f*Math.PI)*2.2,q.y,2,2,2,0,EBC.bomb);}
    else{var dh2=0,rr=q.k==="bone"?.42:.5;
      bump("ering",q.x,.07+dh2,q.y,rr,1,rr,0,ERED);bump("ering",q.x,.065+dh2,q.y,rr*1.18,1,rr*1.18,0,EDARK);
      bump("eb",q.x,.6+dh2,q.y,q.k==="bone"?.9:1.2,q.k==="bone"?.9:1.2,q.k==="bone"?2.2:1.2,Math.atan2(q.vx||0,-(q.vy||0)),EBC[q.k]||"#fff");}});
  /* 돌진 길(빗자루·호박 대왕): 미리 빨간 띠로, 출발할 때까지 안쪽이 차오름 */
  LANES=LANES.filter(function(g){g.t+=dt;return g.t<g.d+.25;});
  LANES.forEach(function(g){var f=Math.min(1,g.t/g.d),out=g.t>g.d?1-(g.t-g.d)/.25:1,cx=g.x+Math.cos(g.a)*g.l/2,cy=g.y+Math.sin(g.a)*g.l/2,ry=Math.atan2(Math.cos(g.a),-Math.sin(g.a)),dh=0;
    bump("erect",cx,.06+dh,cy,g.w*2,1,g.l,ry,cl(ERED,out));
    var fx_=g.x+Math.cos(g.a)*g.l*f/2,fy_=g.y+Math.sin(g.a)*g.l*f/2;bump("erect",fx_,.065+dh,fy_,g.w*2,1,g.l*f,ry,cl(ERED,.9*out));
    for(var e=-1;e<=1;e+=2){var ox=-Math.sin(g.a)*g.w*e,oy=Math.cos(g.a)*g.w*e;seg(g.x+ox,g.y+oy,.07+dh,g.x+ox+Math.cos(g.a)*g.l,g.y+oy+Math.sin(g.a)*g.l,.07+dh,.07,cl(ERED,out));}});
  /* 퍼지는 고리 */
  rings=rings.filter(function(g){g.t+=dt;return g.t<g.d;});
  rings.forEach(function(g){var f=g.t/g.d,r=g.grow?g.r*(.4+.6*f):g.r;tc.set(g.c).multiplyScalar(1-f);bump("ring",g.x,.08,g.y,r,1,r,0,null);M.ring.setColorAt(cnt.ring-1,tc);});
  drawFx(st,t,dt);drawHits(dt);drawSBolt(dt);sprEnd();
  ["cyl","cone","sph","box","ring","fill","eb","efill","erect","ering","loot","tbox","tdisc","tsph","tcyl"].forEach(function(k){M[k].count=cnt[k]||0;M[k].instanceMatrix.needsUpdate=true;if(M[k].instanceColor)M[k].instanceColor.needsUpdate=true;});
  /* 핑: 땅 고리 + 머리 위 그림(DOM) */
  pingL=pingL.filter(function(p){return now-p.at<6000;});
  if(pingEl.childElementCount!==pingL.length)pingEl.innerHTML=pingL.map(function(p){return '<span class="pg">'+pingPic(p.k,p.e)+'</span>';}).join("");
  pingL.forEach(function(p,i){var s=V.screen(p.x,p.y,1.6),d=pingEl.children[i];if(!s||!d)return;d.style.left=s.x+"px";d.style.top=s.y+"px";d.style.opacity=Math.min(1,(6000-(now-p.at))/1200);
    if(((now-p.at)/1000|0)!==p.lr){p.lr=(now-p.at)/1000|0;rings.push({x:p.x,y:p.y,r:1.6,c:p.c,t:0,d:1,grow:1});}});
}
/* ── 새 상위 마법 임시 모양(학원 PC 그림 assets/mage/fx 가 오면 바꿈). 번쩍임 없이 천천히 숨쉬듯 ── */
var ZAPS=[];
function newShot(b,I,t){var sp=Math.hypot(b.vx||0,b.vy||0)||1,ux=(b.vx||0)/sp,uy=(b.vy||0)/sp,ang=Math.atan2(b.vx||0,-(b.vy||0)),s=b.s||1;
  if(I.t==="wave"){var c=I.pois?"#8fe0b0":"#a8e6ff";bump("blade",b.x,.35,b.y,1.25*s/3,1,1.25*s/3,ang+Math.PI,cl(c,.7));bump("glow",b.x,.3,b.y,.55,.18,.55,0,cl(c,.25));
    for(var n=rate(10);n-->0;)pe(b.x+(Math.random()-.5)*.8,b.y+(Math.random()-.5)*.8,.25,-ux*.8,-uy*.8,.6,.5,.07,pk(EP.ice),3,.4);return;}
  if(I.t==="bounce"){var c2=I.k==="Hn_moon"?"#fff2d0":"#cfeeff";bump("core",b.x,.55,b.y,.22*s,.22*s,.22*s,0,cl(c2,1));bump("glow",b.x,.55,b.y,.45*s,.45*s,.45*s,0,cl("#8fdcff",.35));
    for(var n2=rate(14);n2-->0;)pe(b.x,b.y,.55,-ux*.5,-uy*.5,.1,.45,.06,pk(EP.ice),3,0);return;}
  if(I.t==="spiral"){if(I.e0==="leaf")bump("leaf",b.x,.6,b.y,.3,1,.3,t*10+b.x,cl(I.pois?"#9fd860":"#ffb0d8",1));else bump("star",b.x,.6,b.y,.24,.24,.24,t*6,cl("#fff0b0",1));
    if(Math.random()<.3)pe(b.x,b.y,.6,0,0,.2,.4,.05,pk(I.e0==="leaf"?EP.leaf:EP.star),0,0);}
}
function drawNew(st,t,dt){
  /* 광선·숨결 */
  (st.BM||[]).forEach(function(b){var I=info(b.sp),fi=Math.min(1,(b.max-b.life)*5)*Math.min(1,b.life*3),c=I.c;if(sprBeam(b,I,t,fi))return;
    if(b.cone){var n=rate(70*(b.len/5));for(;n-->0;){var a=b.a+(Math.random()*2-1)*b.w,v=4+Math.random()*4;pe(b.x+Math.cos(a)*.6,b.y+Math.sin(a)*.6,.7,Math.cos(a)*v,Math.sin(a)*v,.6,b.len/v*.9,.12,pk(I.els.length>1&&Math.random()<.5?(EP[I.e1]||EP.fire):(EP[I.e0]||EP.fire)),0,-.3);}return;}
    var x1=b.x+Math.cos(b.a)*b.len,y1=b.y+Math.sin(b.a)*b.len,br=.85+.15*Math.sin(t*5+b.a);
    seg(b.x,b.y,.8,x1,y1,.8,b.w*2.2,cl(c,.28*fi*br));seg(b.x,b.y,.8,x1,y1,.8,b.w*.6,cl("#fff6e0",.42*fi));
    if(vis(x1,y1)&&Math.random()<.6)pe(x1,y1,.8,(Math.random()-.5)*2,(Math.random()-.5)*2,1,.4,.1,pk(EP[I.e0]||EP.star),0,0);});
  /* 탑이 쏜 빛줄기 */
  ZAPS=ZAPS.filter(function(z){z.t+=dt;return z.t<.35;});ZAPS.forEach(function(z){var f=1-z.t/.35,zn_=z.sp&&(has(z.sp+"-shot")?z.sp+"-shot":null),ZE=zn_&&spr(zn_);
    if(ZE){var L_=z.l,asp=(ZE.L.w||192)/(ZE.L.h||96),ww=Math.min(.9,.4+L_*.04);sp(ZE,z.x+Math.cos(z.a)*L_*.5,1,z.y+Math.sin(z.a)*L_*.5,L_,ww,z.a,.9*f,frame(ZE,z.t,0),ZE.L.use==="beam"?Math.max(1,L_/(ww*asp)):0);var zh=hitName(z.sp);if(zh&&z.t<dt*1.5)addHit(zh,z.x+Math.cos(z.a)*L_,z.y+Math.sin(z.a)*L_,1.2,.35);return;}
    if(zn_&&SPR[zn_]&&!SPR[zn_].bad)return;seg(z.x,z.y,1.6,z.x+Math.cos(z.a)*z.l,z.y+Math.sin(z.a)*z.l,.8,.35,cl(z.c,.6*f));});
  /* 블랙홀·시계·탑·지뢰 */
  (st.ZS||[]).forEach(function(z){if(!vis(z.x,z.y))return;var I=info(z.sp),T=I.t,age=(z.max||1)-z.life,k=Math.min(1,age*4)*Math.min(1,z.life*3),o=K.SP[z.sp].p(1);if(sprZS(z,I,t,k,z.q||o))return;
    if(T==="vortex"){var pr=o.pr||4,cage=I.k==="N_cage";
      if(cage){for(var i=0;i<16;i++){var a=i/16*TAU+t*.2;bump("thorn",z.x+Math.cos(a)*z.r,0,z.y+Math.sin(a)*z.r,1.4,1.3*k,1.4,a,cl("#6fae4a",1));}bump("ring",z.x,.06,z.y,z.r,1,z.r,t*.3,cl("#b8a0ff",.5*k));return;}
      bump("sph",z.x,.5,z.y,z.r*.55*k,z.r*.3*k,z.r*.55*k,0,"#0c0716");
      for(var j=0;j<4;j++){var rr=(z.r*.7+j*(pr-z.r)/4)*(1-((t*.6+j/4)%1)*.25);bump("tor",z.x,.12+j*.05,z.y,rr*k,1,rr*k,-t*(1.6-j*.25),cl(j%2?"#8a6aff":"#c8b0ff",.22-j*.04));}
      for(var n=rate(30);n-->0;){var a2=Math.random()*TAU,d=pr*(.7+.3*Math.random());pe(z.x+Math.cos(a2)*d,z.y+Math.sin(a2)*d,.3,-Math.cos(a2)*d*.9-Math.sin(a2)*2,-Math.sin(a2)*d*.9+Math.cos(a2)*2,.1,.9,.07,pk(EP.star.concat(["#a88aff"])),0,0);}
      return;}
    if(T==="clock"){bump("ring",z.x,.06,z.y,z.r,1,z.r,0,cl("#cfe6ff",.5*k));bump("fill",z.x,.05,z.y,z.r,1,z.r,0,cl("#8fb8ff",.5*k));
      for(var q=0;q<12;q++){var a3=q/12*TAU;bump("tbox",z.x+Math.cos(a3)*z.r*.86,.08,z.y+Math.sin(a3)*z.r*.86,.08,.04,.3,a3,"#e8f0ff");}
      bump("tbox",z.x+Math.cos(-t*.4)*z.r*.3,.1,z.y+Math.sin(-t*.4)*z.r*.3,z.r*.6,.04,.1,-t*.4,"#ffe6a0");bump("tbox",z.x+Math.cos(-t*.05)*z.r*.22,.11,z.y+Math.sin(-t*.05)*z.r*.22,z.r*.44,.05,.14,-t*.05,"#ffe6a0");return;}
    if(T==="sentry"){var lh=I.k!=="N_tower",col=I.k==="N_tower"?"#bfeaff":I.k==="N_fortress"?"#ffe6ff":"#fff0c0";
      bump("cyl",z.x,.6,z.y,.32,1.2*k,.32,0,lh?"#e8e0d0":"#9fc8e8");bump("crys",z.x,1.2*k,z.y,1.6,1.6,1.6,t*.8,cl(col,1));bump("glow",z.x,1.7,z.y,.5,.5,.5,0,cl(col,.25+.08*Math.sin(t*2)));return;}
    if(T==="mine"){var arm=z.life<(z.max-.5),sc=.32*(1+.05*Math.sin(t*3+z.x));bump("sph",z.x,.2,z.y,sc*1.2,sc,sc*1.2,0,I.k==="Hn_jack"?"#f08a2a":"#e0782a");bump("cyl",z.x,.42,z.y,.05,.14,.05,0,"#4a7a2a");
      if(arm)bump("glow",z.x,.25,z.y,.42,.2,.42,0,cl("#ffb050",.2+.08*Math.sin(t*2.5+z.y)));}
  });
}
/* 핑 그림(노트북 그림 assets/mage/ping/<종류>.webp, 없으면 이모지) */
var PIMG={here:1,nogo:1,help:1,danger:1,item:1,gather:1};
function pingPic(k,e){return PIMG[k]&&!/[?&]noassets/.test(location.search)?'<img src="../assets/mage/ping/'+k+'.webp?v=1221-mge" alt="'+e+'" onerror="this.replaceWith(this.alt)">':e;}
window.MPINGPIC=pingPic;
var me=0,PE={here:"🐾",nogo:"😾",help:"😿",danger:"⚠️",item:"🍬",gather:"🎩"};
var prevDraw=V.onDraw;
V.onDraw=function(st,now,dt){if(prevDraw)prevDraw(st,now,dt);try{draw(st,now,dt);}catch(e){if(!draw.err){draw.err=1;console.warn("spellfx",e);}}};
/* 둘레로 퍼지는 마법(고리·숨결·땅울림·발톱…) */
function pulseFx(I,x,y,r){var n=Math.min(34,10+r*3.5);
  if(I.claw){var a0=Math.random()*TAU;for(var i=0;i<3;i++)fx({m:"blade",x:x,y:y,h:.55+i*.12,s0:r*.55,s1:r*1.02,d:.34,c:i===1?"#ffd890":"#ff9a3a",ry:a0+i*.5,spin:7});burst(x,y,.5,n*.6,r*1.6,1.4,.55,.08,EP.fire,0,.8);return;}
  if(I.quake){ring(x,y,r*.3,n,.15,r*2.2,1.6,.65,.11,EP.dust,0,0);if(I.k==="Hx_quake")burst(x,y,1.2,n*.5,r*1.8,1,.7,.08,EP.star,0,.5);return;}
  if(I.heal&&I.t==="nova"){for(var j=0;j<Math.ceil(n*Q);j++){var q=Math.random()*TAU,rr=Math.sqrt(Math.random())*r;pe(x+Math.cos(q)*rr,y+Math.sin(q)*rr,.1,0,0,1.3,1,.09,pk(EP.heal),j%3?0:2,-.2);}if(I.k!=="S8_origin")return;}
  switch(I.e0){
    case "fire":ring(x,y,r*.35,n,.4,r*2,.8,.55,.09,EP.fire,0,0);break;
    case "ice":for(var k=0;k<8;k++){var a=k/8*TAU+Math.random()*.3;fx({m:"crys",x:x+Math.cos(a)*r*.75,y:y+Math.sin(a)*r*.75,s0:.9,d:.7,c:"#d8f2ff",rx:Math.sin(a)*.5,rz:-Math.cos(a)*.5});}ring(x,y,r*.3,n,.5,r*2,.3,.6,.07,EP.ice,3,0);break;
    case "wind":ring(x,y,r*.45,n,.5,r*1.6,.3,.5,.06,EP.wind,0,r*2.2);fx({m:"blade",x:x,y:y,h:.5,s0:r*.5,s1:r,d:.4,c:"#b8f4da",ry:Math.random()*TAU,spin:6});fx({m:"blade",x:x,y:y,h:.7,s0:r*.4,s1:r*.9,d:.4,c:"#e0fff2",ry:Math.random()*TAU,spin:-6});break;
    case "leaf":ring(x,y,r*.35,n*.7,.3,r*1.7,.8,.8,.13,EP.leaf,2,0);break;
    default:ring(x,y,r*.35,n,.6,r*2,.4,.6,.08,I.els.indexOf("fire")>=0?EP.star.concat(EP.fire):EP.star,0,0);
  }
}
window.MFX={ok:function(){return ok;},
  has:function(k){return has(k)||has(k+"-core")||has(k+"-rim");},
  reset:function(){HITS=[];SBOLT=[];rings=[];lines=[];pingL=[];PS=[];FX=[];BOLTS=[];ZAPS=[];if(pingEl)pingEl.innerHTML="";},
  draw:function(st,mi){me=mi|0;},
  ping:function(k,x,y,c){pingL.push({k:k,e:PE[k]||"❗",x:x,y:y,c:c||"#ffffff",at:performance.now(),lr:-1});if(pingL.length>6)pingL.shift();},
  ev:function(e){
    if(!ok)return;
    switch(e.k){
      case "hit":if(e.sp&&vis(e.x,e.y)){var hb=K.SP[e.sp]&&K.SP[e.sp].base;addHit(hitName(e.sp),e.x,e.y,hb?.8:1.2,hb?.28:.36);}break;
      case "zap":if(vis(e.x,e.y))ZAPS.push({x:e.x,y:e.y,a:e.a,l:e.l,c:info(e.sp).c,sp:e.sp,t:0});break;
      case "line":if(e.pts&&e.pts.length>1&&vis(e.pts[0][0],e.pts[0][1])){if(!sprLine(e.sp,e.pts))lightning(e.pts);}break;
      case "pulse":if(vis(e.x,e.y)&&(addHit(hitName(e.sp),e.x,e.y,Math.max(1.4,e.r*2),.5)||sprPulse(e)))break;rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.55,grow:1});if(vis(e.x,e.y))pulseFx(info(e.sp),e.x,e.y,e.r);break;
      case "impact":if(vis(e.x,e.y)&&addHit(hitName(e.sp),e.x,e.y,Math.max(1.4,e.r*2.2),.5))break;rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.45,grow:1});if(vis(e.x,e.y))burstEl(info(e.sp),e.x,e.y,e.r,1);break;
      case "pop":if(vis(e.x,e.y)&&addHit(hitName(e.sp),e.x,e.y,Math.max(1.1,e.r*2),.4))break;rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.35,grow:1});if(vis(e.x,e.y))burstEl(info(e.sp),e.x,e.y,e.r,0);break;
      case "lane":LANES.push({x:e.x,y:e.y,a:e.a,l:e.l,w:e.w,d:e.d||.7,t:0});break;
      case "bomb":rings.push({x:e.x,y:e.y,r:e.r,c:"#ff5a4a",t:0,d:.45,grow:1});if(vis(e.x,e.y))burst(e.x,e.y,.3,10,e.r*1.4,1.2,.6,.09,EP.dust.concat(["#ff9a3a"]),0,1);break;
      case "swing":rings.push({x:e.x,y:e.y,r:e.r,c:"#e8c060",t:0,d:.35,grow:1});break;
      case "warn":if(e.r)rings.push({x:e.x,y:e.y,r:e.r,c:"#ff6a6a",t:0,d:e.t||.7});else rings.push({x:e.x,y:e.y,r:1.2,c:"#ff6a6a",t:0,d:.6});break;
      case "blink":rings.push({x:e.x,y:e.y,r:.9,c:"#c8c0ff",t:0,d:.5,grow:1});break;
      case "loot":rings.push({x:e.x,y:e.y,r:1.8,c:"#ffd27a",t:0,d:.8,grow:1});break;
    }
    if(rings.length>60)rings.splice(0,rings.length-60);
  }
};
})();
