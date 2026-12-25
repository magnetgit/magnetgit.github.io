/* 볼링 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음). 공과 핀의 움직임은 phys.js.
   무늬는 assets/bowling 의 그림(출처.md 참고)을 쓰고, 못 받으면 코드로 그린 무늬로 대신합니다. 단위 m. 좌표는 phys.js 와 같습니다(파울 라인 z=0, 핀 쪽이 -). */
(function(){
"use strict";
var T=null,P=null,ren,scene,cam,cam2,cv,W=1,H=1,dirty=true;
var FOV=36,PITCH=9*Math.PI/180,BASE={y:1.75,z:4.4},END={y:1.3,z:-14.2};
var pad={top:190,bot:110},lane,ball,blob,arrow,pins=[],pinMat,pinMat2,laneMat,ballMat;
var mask=1023,sim=null,drop=0,camK=0,lastT=0;
var aim={on:false,active:false,x:0,cb:null,sm:[]};
var look={ball:"classic",lane:"classic",pin:"classic",fx:"classic",sign:"classic"},color="#4da3ff";

/* ── 꾸미기: 무늬를 정하는 숫자들 ── */
var BALLS={
  classic:{swirl:["rgba(255,255,255,.35)","rgba(0,0,0,.28)"]},
  marble:{base:"#e9e4da",swirl:["#b8ada0","#8d8377","#ffffff"]},
  candy:{base:"#ff7fb0",swirl:["#ffe3ef","#ff4d8d","#ffd24d"]},
  forest:{base:"#1f5a3d",swirl:["#3f9a5f","#c9b46a","#123524"]},
  ember:{base:"#2a0d08",swirl:["#ff5a1f","#ffb02e","#7a1b0c"],glow:"#ff4a12",fx:["lava","#ff6a1a","#ff9a3a",.85]},
  galaxy:{base:"#120f33",swirl:["#5a3fd6","#2a6fe0","#c58bff"],dots:true,glow:"#2a2080",fx:["nebula","#8a5cff","#3a86ff",.8]},
  gold:{base:"#c9962c",swirl:["#ffe9a0","#8a5f10","#fff6d0"],metal:.2,fx:["sheen","#ffcf70","#fff0c8",.42]}
};
var LANES={
  classic:{a:[206,160,104],gut:"#3a3f47",line:"#5a3517"},
  walnut:{a:[118,76,48],gut:"#2a2320",line:"#e6c48c"},
  mint:{a:[158,205,186],gut:"#38564c",line:"#1d4f40"},
  night:{a:[38,44,84],gut:"#15172b",line:"#8fb8ff"},
  gold:{a:[214,178,96],gut:"#4d3c14",line:"#7a1f1f"}
};
var PINS={
  classic:{base:"#f6f3ea",band:"#c8322b"},
  mint:{base:"#eefaf4",band:"#1f9a73"},
  candy:{base:"#fff0f5",band:"#ff4d8d",twist:true},
  night:{base:"#26305c",band:"#ffd65a"},
  gold:{base:"#f2cf6b",band:"#8a1f1f"}
};
/* 공 꼬리(그 공에만 딸려 옴)와 스트라이크 이펙트(따로 파는 상품). 깜빡이지 않고 부드럽게만 움직입니다 */
var TRAIL={candy:["#ffb3d1","#ffe08a","#b8f0ff"],forest:["#8fd18a","#d9e8a0"],ember:["#ff8a3d","#ffc46b","#e2552a"],galaxy:["#a98bff","#7fb6ff","#f0c8ff"],gold:["#ffe08a","#fff0b8"]};
var FXS={classic:null,
  petal:{shape:"petal",col:["#ffc4d8","#ff9fbf","#ffe3ec"],n:46,g:-.35,spin:1},
  bubble:{shape:"bubble",col:["#bfefff","#d9c8ff","#c8ffe6"],n:34,g:.3,spin:0},
  snow:{shape:"snow",col:["#ffffff","#d6ecff"],n:50,g:-.25,spin:.6},
  star:{shape:"star",col:["#ffe08a","#a9c8ff","#e6b8ff"],n:44,g:-.12,spin:.5},
  gold:{shape:"leaf",col:["#ffd65a","#fff0b0","#e0a82e"],n:54,g:-.4,spin:1.4}};
var ptex={},parts=[],trAcc=0;
function shapeTex(k){
  if(ptex[k]) return ptex[k];
  var c=canvas(64,64),x=c.getContext("2d"),i,g;x.translate(32,32);x.fillStyle=x.strokeStyle="#fff";x.lineCap="round";
  if(k==="petal"){x.beginPath();x.moveTo(0,26);x.bezierCurveTo(-28,8,-20,-24,-4,-26);x.lineTo(0,-19);x.lineTo(4,-26);x.bezierCurveTo(20,-24,28,8,0,26);x.fill();}
  else if(k==="bubble"){x.lineWidth=3;x.globalAlpha=.9;x.beginPath();x.arc(0,0,26,0,7);x.stroke();x.globalAlpha=.16;x.fill();x.globalAlpha=.9;x.beginPath();x.arc(-9,-10,5,0,7);x.fill();}
  else if(k==="snow"){x.lineWidth=4;for(i=0;i<6;i++){x.save();x.rotate(i*Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-26);x.moveTo(0,-16);x.lineTo(7,-23);x.moveTo(0,-16);x.lineTo(-7,-23);x.stroke();x.restore();}}
  else if(k==="star"){x.beginPath();for(i=0;i<10;i++){var r=i%2?11:27,a=i*Math.PI/5-Math.PI/2;x.lineTo(Math.cos(a)*r,Math.sin(a)*r);}x.closePath();x.fill();}
  else if(k==="leaf"){x.beginPath();x.moveTo(-20,-8);x.lineTo(8,-20);x.lineTo(22,6);x.lineTo(-6,20);x.closePath();x.fill();}
  else{g=x.createRadialGradient(0,0,0,0,0,30);g.addColorStop(0,"rgba(255,255,255,.9)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(-32,-32,64,64);}
  return ptex[k]=tex(c);
}
function part(o){
  if(parts.length>180) return;
  var sp=new T.Sprite(new T.SpriteMaterial({map:shapeTex(o.shape),color:o.col,transparent:true,opacity:0,depthWrite:false,fog:false}));
  sp.position.set(o.x,o.y,o.z);scene.add(sp);o.sp=sp;o.t0=performance.now();o.rot=Math.random()*6;parts.push(o);
}
function stepParts(now,dt){
  for(var i=parts.length-1;i>=0;i--){var p=parts[i],t=(now-p.t0)/p.ms,m=p.sp.material;
    if(t>=1||p.dead){scene.remove(p.sp);m.dispose();parts.splice(i,1);continue;}
    p.vy+=p.g*dt;var q=p.sp.position;q.x+=p.vx*dt;q.y+=p.vy*dt;q.z+=p.vz*dt;p.vx*=1-1.3*dt;if(p.g<0&&p.vy<-.35)p.vy=-.35;
    var s=p.s*(p.grow?1-.5*t:1);p.sp.scale.set(s,s,1);m.rotation=p.rot+p.spin*t*2;m.opacity=p.op*Math.min(1,t*7)*(t<.5?1:(1-t)*2);}
}
function strikeFx(k,full){
  var d=FXS[k];if(!d) return;var n=full?d.n:Math.round(d.n*.45),z=-P.L.len+.15;
  for(var i=0;i<n;i++){var a=Math.random()*6.283,r=.3+Math.random()*.75;
    part({shape:d.shape,col:d.col[i%d.col.length],x:(Math.random()-.5)*.7,y:.15+Math.random()*.35,z:z+Math.random()*.5,vx:Math.cos(a)*r,vy:.5+Math.random()*.75,vz:Math.random()*.25,g:d.g,spin:d.spin*(Math.random()*2-1),s:.05+Math.random()*.05,op:.95,ms:1500+Math.random()*400});}
}
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
/* 기본 공: 고른 색 바탕에 진주 같은 결과 손가락 구멍 세 개(코드로 그림) */
function pearlTex(col){
  var c=canvas(1024,512),x=c.getContext("2d"),r=rng(23),i;
  x.fillStyle=col;x.fillRect(0,0,1024,512);x.lineCap="round";
  try{x.filter="blur(7px)";}catch(e){}
  for(i=0;i<70;i++){
    x.strokeStyle=i%3===0?"#000":"#fff";x.globalAlpha=i%3===0?.10+r()*.14:.06+r()*.16;x.lineWidth=5+r()*34;
    var y=r()*512,x0=r()*1024,a=r()*120-60,b=r()*160-80;
    [0,-1024,1024].forEach(function(o){x.beginPath();x.moveTo(x0+o,y);x.bezierCurveTo(x0+o+110,y+a,x0+o+230,y+b,x0+o+360,y+a*.4);x.stroke();});
  }
  try{x.filter="none";}catch(e){}
  x.globalAlpha=1;
  [[480,224],[540,224],[510,292]].forEach(function(p,n){
    var R=n===2?19:16,g=x.createRadialGradient(p[0]+3,p[1]+4,1,p[0],p[1],R);g.addColorStop(0,"#000");g.addColorStop(.75,"#0a0a0e");g.addColorStop(1,"#2a2a30");
    x.fillStyle=g;x.beginPath();x.arc(p[0],p[1],R,0,7);x.fill();
    x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=2;x.beginPath();x.arc(p[0],p[1],R+1,.2,2.2);x.stroke();
  });
  return tex(c);
}
function ballTex(k,col){
  if(k==="classic") return pearlTex(col);
  var d=BALLS[k]||BALLS.classic,c=canvas(512,256),x=c.getContext("2d"),r=rng(17);
  x.fillStyle=d.base||col;x.fillRect(0,0,512,256);x.lineCap="round";
  for(var i=0;i<26;i++){x.strokeStyle=d.swirl[i%d.swirl.length];x.globalAlpha=.35+r()*.4;x.lineWidth=3+r()*13;
    var y=r()*256,x0=r()*512;[0,-512].forEach(function(o){x.beginPath();x.moveTo(x0+o,y);x.bezierCurveTo(x0+o+60,y-50+i*3%60,x0+o+130,y+60-i%40,x0+o+210,y+i%30-10);x.stroke();});}
  x.globalAlpha=1;
  if(d.dots)for(i=0;i<150;i++){x.fillStyle=i%4?"#fff":"#ffe9b0";x.beginPath();x.arc(r()*512,r()*256,.5+r()*1.5,0,7);x.fill();}
  x.fillStyle="#0b0b0d";[[240,112],[270,112],[255,146]].forEach(function(p){x.beginPath();x.arc(p[0],p[1],8,0,7);x.fill();});
  return tex(c);
}
function laneTex(k){
  var d=LANES[k]||LANES.classic,c=canvas(256,2048),x=c.getContext("2d"),r=rng(31),n=39,w=256/n,i;
  for(i=0;i<n;i++){
    for(var y=-r()*400;y<2048;y+=300+r()*300){var m=.9+r()*.16;x.fillStyle="rgb("+d.a.map(function(v){return Math.min(255,v*m|0);}).join(",")+")";x.fillRect(i*w,y,w+.5,620);}
    x.fillStyle="rgba(0,0,0,.10)";x.fillRect(i*w,0,.7,2048);
  }
  /* 겨눌 때 보는 화살표 7개와 점. 위쪽(y=0)이 핀 쪽, 레인 전체 19.4m */
  var ppm=2048/19.4;x.fillStyle=d.line;
  for(i=-3;i<=3;i++){var ax=128+i*32,ay=2048-(4.9-Math.abs(i)*.2)*ppm;x.beginPath();x.moveTo(ax,ay-34);x.lineTo(ax+5,ay);x.lineTo(ax-5,ay);x.closePath();x.fill();}
  for(i=-4;i<=4;i++)if(i){x.beginPath();x.ellipse(128+i*22,2048-2.1*ppm,2.4,7,0,0,7);x.fill();}
  x.fillRect(0,2048-5,256,5);
  var g=x.createLinearGradient(0,0,0,700);g.addColorStop(0,"rgba(255,255,255,.22)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,256,700);
  return tex(c);
}
function pinTex(k){
  var d=PINS[k]||PINS.classic,c=canvas(128,256),x=c.getContext("2d");x.fillStyle=d.base;x.fillRect(0,0,128,256);
  /* 위 = 머리. 목에 띠 두 줄 */
  x.fillStyle=d.band;
  if(d.twist)for(var i=-2;i<6;i++){x.beginPath();x.moveTo(i*32,102);x.lineTo(i*32+16,102);x.lineTo(i*32+32,62);x.lineTo(i*32+16,62);x.fill();}
  else{x.fillRect(0,66,128,11);x.fillRect(0,86,128,11);}
  x.fillStyle="rgba(0,0,0,.12)";x.fillRect(0,246,128,10);
  return tex(c);
}
/* ── 간판 ── 그림은 sign.js. 가볍게: 작은 그림 한 장을 세 번 이어 붙이고, 1초에 12번만(느린 기기·공이 구르는 동안은 더 드물게) 새로 그립니다.
   대기실·첫 화면에서는 멈춰 있습니다 */
var signMat=null,signBase=null,sg={key:"classic",tex:null,x:null,at:0,t:0,mood:"",m0:0};
function soft(){return !!(window.G3GPU&&G3GPU.soft);}
function setSign(k){
  if(!signMat||k===sg.key) return;sg.key=k;
  if(k!=="classic"){
    if(!sg.tex){
      var S=window.BSIGN,c=canvas(soft()?S.W/2:S.W,soft()?S.H/2:S.H);sg.x=c.getContext("2d");
      sg.tex=tex(c);sg.tex.generateMipmaps=false;sg.tex.minFilter=T.LinearFilter;sg.tex.anisotropy=1;sg.tex.wrapS=T.RepeatWrapping;sg.tex.repeat.set(3,1);
    }
    sg.at=0;signDraw();
  }
  signMat.map=k==="classic"?signBase:sg.tex;signMat.needsUpdate=true;dirty=true;
  if(mir){mir.userData.sign.map=signMat.map;mir.userData.sign.needsUpdate=true;}
}
function signDraw(){BSIGN.paint(sg.x,sg.key,sg.t,sg.mood,sg.t-sg.m0);sg.tex.needsUpdate=true;dirty=true;}
function signTick(now){
  if(sg.key==="classic"||!BV.inset&&!BV.signOn) {sg.at=now;return;}
  var gap=soft()?250:quality<1?170:sim&&!sim.end?170:83;
  if(now-sg.at<gap) return;
  sg.t+=Math.min(.4,(now-sg.at)/1000);sg.at=now;
  if(sg.mood&&sg.t-sg.m0>3) sg.mood="";
  signDraw();
}
function wallTex(){
  /* 핀 위 가림판: 밤 언덕과 달, 직접 그린 그림 */
  var c=canvas(1024,192),x=c.getContext("2d"),g=x.createLinearGradient(0,0,0,192),r=rng(5),i;
  g.addColorStop(0,"#1b1747");g.addColorStop(.6,"#5b3a86");g.addColorStop(1,"#f08a5d");x.fillStyle=g;x.fillRect(0,0,1024,192);
  for(i=0;i<90;i++){x.fillStyle="rgba(255,255,255,"+(.3+r()*.6)+")";x.fillRect(r()*1024,r()*95,1.6,1.6);}
  x.fillStyle="#ffe9b8";x.beginPath();x.arc(770,52,27,0,7);x.fill();
  [["#3a2b66",130,30,.011],["#241c48",152,22,.019],["#130f2b",172,14,.031]].forEach(function(h,n){x.fillStyle=h[0];x.beginPath();x.moveTo(0,192);for(var u=0;u<=1024;u+=8)x.lineTo(u,h[1]+Math.sin(u*h[3]+n*2)*h[2]*.6);x.lineTo(1024,192);x.fill();});
  x.font="800 60px system-ui,'Malgun Gothic',sans-serif";x.textAlign="center";x.textBaseline="middle";x.shadowColor="#ff6f91";x.shadowBlur=22;x.fillStyle="#fff3e6";x.fillText("달밤 볼링장",512,86);
  return tex(c);
}
function glowTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(0,0,0,.6)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
function pinGeo(){
  var h=.381,pr=[[0,0],[.026,0],[.0285,.008],[.040,.05],[.0605,.114],[.0575,.15],[.045,.19],[.029,.23],[.0233,.262],[.0255,.29],[.0318,.335],[.029,.362],[.018,.377],[0,.381]];
  return new T.LatheGeometry(pr.map(function(p){return new T.Vector2(p[0],p[1]-h/2);}),18);
}
function build(){
  var L=P.L,i,j;
  scene=new T.Scene();scene.background=new T.Color("#0d0b1c");scene.fog=new T.Fog("#0d0b1c",16,34);
  cam=new T.PerspectiveCamera(FOV,1,.1,60);cam2=new T.PerspectiveCamera(24,1.6,.1,20);
  scene.add(new T.AmbientLight(0xe8e0ff,1.15));
  var dl=new T.DirectionalLight(0xfff2dd,1.5);dl.position.set(2,6,4);scene.add(dl);
  var deck=new T.PointLight(0xfff0d8,5,5,1.4);deck.position.set(0,1.7,-L.len+.9);scene.add(deck);
  var std=function(o){return new T.MeshStandardMaterial(o);},bas=function(o){return new T.MeshBasicMaterial(o);};
  function plane(w,d,m,x,y,z){var q=new T.Mesh(new T.PlaneGeometry(w,d),m);q.rotation.x=-Math.PI/2;q.position.set(x,y,z);scene.add(q);envOld.push(q);return q;}
  function box(w,h,d,m,x,y,z){var q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);scene.add(q);envOld.push(q);return q;}
  laneMat=bas({color:"#cfcfcf"});   /* 레인은 구운 빛(lightMap)으로 밝기를 정하고, 윤기는 아래에 비친 모습으로 냄 */
  amb=scene.children[0];pinMat=std({roughness:.28});pinMat2=std({roughness:.28});
  var gut=std({color:"#3a3f47",roughness:.6});laneMat.userData.gut=gut;
  var step=2*(L.half+L.gut)+.22,zc=-19.4/2;
  for(i=-3;i<=3;i++){
    lanes.push(envOld.splice(envOld.indexOf(plane(L.half*2,19.4,laneMat,i*step,0,zc)),1)[0]);
    [-1,1].forEach(function(s){plane(L.gut,19.4,gut,i*step+s*(L.half+L.gut/2),-.07,zc);box(.22,.1,19.4,std({color:"#231d33",roughness:.8}),i*step+s*step/2,-.01,zc);});
  }
  /* 들어서는 마루 */
  plane(16,6,std({color:"#a9764a",roughness:.45}),0,-.002,3);
  box(16,.004,.05,std({color:"#2a1a10"}),0,.001,.02);
  for(i=-3;i<=3;i++){var dt=new T.Mesh(new T.CircleGeometry(.018,12),bas({color:"#3a2312"}));dt.rotation.x=-Math.PI/2;dt.position.set(i*.15,.003,.6);scene.add(dt);}
  /* 핀 뒤 어두운 칸, 가림판, 벽, 천장, 줄 조명 */
  /* 핀 피트: 레인 끝 아래로 파인 칸과 뒤쪽 완충막 */
  box(16,1.6,.1,bas({color:"#0b0918",fog:false}),0,.45,L.back-.06);
  plane(16,1.2,bas({color:"#05040b",fog:false}),0,L.pitY,-19.9);
  box(16,.34,.02,bas({color:"#191428",fog:false}),0,L.pitY/2-.012,-19.412);
  gearBuild(std,bas);
  var mw=new T.Mesh(new T.PlaneGeometry(12.3,1.5),signMat=bas({map:signBase=wallTex(),fog:false}));mw.position.set(0,1.42,-L.len+.35);scene.add(mw);signMesh=mw;
  for(i=-3;i<=3;i++)[-1,1].forEach(function(s){box(.2,1.05,2.1,std({color:"#1a1530"}),i*step+s*step/2,.15,-L.len-.9);});
  [-1,1].forEach(function(s){
    var w=new T.Mesh(new T.PlaneGeometry(30,4),std({color:"#241d45",roughness:1}));w.rotation.y=-s*Math.PI/2;w.position.set(s*6.3,2,-8);scene.add(w);envOld.push(w);
    [[.5,"#ff6f91"],[1.1,"#6fd6ff"],[1.7,"#c58bff"]].forEach(function(n){box(.03,.035,26,bas({color:n[1]}),s*6.25,n[0],-7);});
    box(.05,.04,18,bas({color:"#ffd9a0"}),s*2.9,3.05,-8);
  });
  var ce=new T.Mesh(new T.PlaneGeometry(14,30),std({color:"#16122b",roughness:1}));ce.rotation.x=Math.PI/2;ce.position.set(0,3.2,-8);scene.add(ce);envOld.push(ce);
  /* 핀: 내 레인 10개 + 옆 레인은 한 덩어리로 */
  var pg=pinGeo();
  for(i=0;i<10;i++){var m=new T.Mesh(pg,pinMat);scene.add(m);pins.push(m);}
  STEP=step;
  var im=NBim=new T.InstancedMesh(pg,pinMat2,60)   /* 재질을 같이 쓰면 그릴 때마다 다시 준비해서 느려짐 */,o=new T.Object3D(),n=0;
  for(j=-3;j<=3;j++)if(j)for(i=0;i<10;i++){o.position.set(j*step+P.SPOT[i].x,L.pinH/2,P.SPOT[i].z);o.updateMatrix();im.setMatrixAt(n++,o.matrix);}
  im.frustumCulled=false;scene.add(im);
  var bg=new T.SphereGeometry(L.ballR,20,14);
  [1,-1,2,-2,3,-3].forEach(function(off){var m=new T.Mesh(bg,std({color:"#888",roughness:.22,metalness:.1}));m.visible=false;scene.add(m);NB[off]={key:"",mask:1023,ball:m,a:null};});
  /* 공 */
  ballMat=std({roughness:.16,metalness:.1});
  ball=new T.Mesh(new T.SphereGeometry(L.ballR,32,22),ballMat);scene.add(ball);if(window.G3BALLFX)G3BALLFX.hook(T,ballMat);   /* 특별한 공은 겉면이 천천히 움직임(g3kit/ballfx.js) */
  blob=new T.Mesh(new T.PlaneGeometry(.34,.34),bas({map:glowTex(),transparent:true,depthWrite:false}));blob.rotation.x=-Math.PI/2;scene.add(blob);
  /* 조준 표시: 공 앞의 갈매기 무늬 */
  var sh=new T.Shape();sh.moveTo(0,.16);sh.lineTo(.07,0);sh.lineTo(0,.05);sh.lineTo(-.07,0);sh.closePath();
  arrow=new T.Group();for(i=0;i<3;i++){var a=new T.Mesh(new T.ShapeGeometry(sh),bas({color:"#fff",transparent:true,opacity:.75-i*.2}));a.rotation.x=-Math.PI/2;a.position.set(0,.006,-.22-i*.22);arrow.add(a);}
  scene.add(arrow);
  envOld=envOld.filter(function(q){return q!==bar&&q!==tray&&q.parent===scene;});
  paintLook();place(1023);restBall();
}
/* ── 옆 레인: 다른 사람(개인전)·다른 팀이 치는 모습. 핀이 쓰러지는 움직임은 두 번째 워커에서 미리 계산해 틀어 줍니다.
   가볍게: 옆 핀은 한 덩어리(InstancedMesh)라 그리는 수가 늘지 않고, 그래픽 가속이 꺼진 기기에서는 굴리지 않고 결과만 바꿉니다 ── */
var NB={},NBim=null,STEP=1,nbM=null,nbQ=null,nbV=null,nbS=null,nbAny=false;
function nbIdx(off){return (off<0?off+3:off+2)*10;}
function nbPins(off,m){
  var b=nbIdx(off),L=P.L;
  for(var i=0;i<10;i++){nbV.set(off*STEP+P.SPOT[i].x,L.pinH/2,P.SPOT[i].z);nbS.setScalar(m>>i&1?1:0);nbM.compose(nbV,nbQ.set(0,0,0,1),nbS);NBim.setMatrixAt(b+i,nbM);}
  NBim.instanceMatrix.needsUpdate=true;dirty=true;
}
function nbSet(off,e){
  var n=NB[off];if(!n) return;
  if(!e){if(n.key!=="none"){n.key="none";n.a=null;n.ball.visible=false;nbPins(off,1023);}return;}
  n.ball.material.color.set(e.color||"#888");
  if(e.key===n.key){if(!n.a&&n.mask!==e.up){n.mask=e.up;nbPins(off,e.up);}return;}
  n.key=e.key;n.next=e.up;
  if(e.inp&&e.fresh&&!(window.G3GPU&&G3GPU.soft)){
    var p=P.path(e.inp),a=n.a={p:p,acc:0,before:e.before,rec:null,pt:null,end:0,k:e.key};nbPins(off,e.before);n.mask=e.before;
    P.ask(e.inp,e.before,true,true).then(function(r){if(n.a===a)a.rec=r||{data:null};},function(){if(n.a===a)a.rec={data:null};});
  }else{n.a=null;n.ball.visible=false;n.mask=e.up;nbPins(off,e.up);}
}
function nbStep(dt){
  var L=P.L,any=false;
  for(var off in NB){
    var n=NB[off],a=n.a;if(!a) continue;any=true;
    var b=n.ball,st=a.p.st,x0=off*STEP;
    if(a.end){a.end+=dt;if(a.end>1.0){n.a=null;b.visible=false;n.mask=n.next;nbPins(+off,n.next);}continue;}
    if(a.pt==null){
      a.acc+=dt;
      while(a.acc>=L.dt){a.acc-=L.dt;P.roll(st,a.p.in_,L.dt);if(st.z<=L.hand&&!st.gutter&&a.rec&&a.rec.data){a.pt=a.acc;break;}}
      var by=L.ballR;
      if(st.gutter){by=L.ballR-.065;if(st.z<L.edge)by=Math.max(L.pitY+L.ballR,by-4.9*Math.pow((L.edge-st.z)/Math.abs(st.vz||1),2));if(st.z<-L.len-1.6){a.end=1e-6;}}
      else if(st.z<=L.hand&&a.pt==null){if(a.rec){a.end=1e-6;b.visible=false;continue;}st.z=L.hand;}   /* 계산이 아직이면 핀 앞에서 잠깐 기다림. 계산이 안 되면 결과만 */
      b.visible=true;b.position.set(x0+st.x,by,st.z);b.rotation.x-=st.vz*dt/L.ballR;
      continue;
    }
    a.pt+=dt;
    var R=a.rec,d=R.data,f0=Math.min(R.n-1,Math.floor(a.pt*60)),f1=Math.min(R.n-1,f0+1),u=f0===f1?0:a.pt*60-f0,o0=f0*P.ST,o1=f1*P.ST,bi=nbIdx(+off);
    b.position.set(x0+d[o0]+(d[o1]-d[o0])*u,d[o0+1]+(d[o1+1]-d[o0+1])*u,d[o0+2]+(d[o1+2]-d[o0+2])*u);b.visible=b.position.z>L.back;
    for(var i=0;i<10;i++){
      if(!(a.before>>i&1)) continue;
      var p0=o0+3+i*7,p1=o1+3+i*7;
      nbV.set(x0+d[p0]+(d[p1]-d[p0])*u,d[p0+1]+(d[p1+1]-d[p0+1])*u,d[p0+2]+(d[p1+2]-d[p0+2])*u);
      nbQ.set(d[p0+3],d[p0+4],d[p0+5],d[p0+6]).slerp(tq.set(d[p1+3],d[p1+4],d[p1+5],d[p1+6]),u);
      nbS.setScalar(nbV.y<-.6?0:1);nbM.compose(nbV,nbQ,nbS);NBim.setMatrixAt(bi+i,nbM);
    }
    NBim.instanceMatrix.needsUpdate=true;
    if(f0>=R.n-1) a.end=1e-6;
  }
  return any;
}
var FT={},A="../assets/bowling/";
/* ── 볼링장 모델(블렌더로 만들고 빛을 구워 넣은 것, assets/bowling/room). 못 받으면 코드로 만든 옛 볼링장 그대로.
   가볍게: 빛 계산 없이 구운 밝기만 씀. 레인에 비치는 모습은 뒤집은 사본 한 벌(그래픽 가속이 꺼진 기기에서는 끔) ── */
var RV="?v=4",curtG=null,cA=0,cV=0,cZ=0,cP=0,envOld=[],lanes=[],signMesh=null,amb=null,room=null,mir=null,mirPins=[],mirBall=null,mirMats=[],pinMatM=null,ballMatM=null,clipP=null;
var GLOW={ledv:"#8a66ff",ledp:"#ff5c96",ledb:"#58b4ff",lamp:"#fff0d2",pinlamp:"#fff8ea"};
/* 새 볼링장 받기. BV.load 로 진행(0~1)과 끝남을 알림: 받는 도구 12%, 빛 그림 10장 38%, 모델 50% */
function loadRoom(){
  var LD=BV.load;
  if(/[?&]noroom/.test(location.search)) return;
  LD.busy=true;LD.p=0;
  var fin=false,tex=0,glb=0,tool=0;
  function prog(){if(fin)return;LD.p=Math.min(.99,tool*.12+tex/10*.38+glb*.5);if(LD.onProg)try{LD.onProg(LD.p);}catch(e){}}
  function done(ok){if(fin)return;fin=true;LD.busy=false;LD.ok=ok;LD.p=1;if(LD.onDone)try{LD.onDone(ok);}catch(e){}}
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")]).then(function(m){
    tool=1;prog();
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader();dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);
    var tl=new T.TextureLoader(),LM={},names=["hall","pit","floor","gutter","caps","mask","returns","lounge","curt"],left=names.length+2,gltf=null;
    function one(){if(--left===0&&gltf){try{roomReady(gltf,LM);done(true);}catch(e){done(false);}}}
    function fail(){left=-99;done(false);}
    names.forEach(function(n){tl.load(A+"room/lm_"+n+".webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.channel=1;LM[n]=t;tex++;prog();one();},undefined,fail);});
    tl.load(A+"room/lm_lane.webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;LM.lane=t;tex++;prog();one();},undefined,fail);
    gl.load(A+"room/alley.glb"+RV,function(g){gltf=g;glb=1;prog();one();},function(e){if(e&&e.total>0){glb=Math.min(.95,e.loaded/e.total);prog();}},fail);
  },function(){done(false);});
}
function roomReady(g,LM){
  var K=2*Math.PI*1.15,byName={},cache={};
  function conv(m,lm){
    var id=m.name+"|"+(lm?lm.uuid:"");if(cache[id]) return cache[id];
    var o=m.name==="screen"?new T.MeshBasicMaterial({map:m.map,fog:false}):GLOW[m.name]?new T.MeshBasicMaterial({color:GLOW[m.name],fog:false}):new T.MeshBasicMaterial({map:m.map||null,color:m.color,lightMap:lm,lightMapIntensity:K,side:T.DoubleSide,fog:false});
    o.name=m.name;return cache[id]=o;
  }
  g.scene.traverse(function(o){
    if(!o.isMesh) return;
    var n=o.parent&&o.parent!==g.scene?o.parent.name:o.name,root=n.replace(/_\d+$/,"");byName[root]=byName[root]||[];byName[root].push(o);
    if(root.indexOf("m_")===0){o.material=new T.MeshStandardMaterial({map:o.material.map||null,color:o.material.color,roughness:o.material.name==="steel"?.3:.55,metalness:o.material.name==="steel"||o.material.name==="metal"?.6:.1});return;}
    o.material=conv(o.material,LM[root]);o.matrixAutoUpdate=false;o.updateMatrix();
  });
  /* 움직이는 부분은 떼어서 덮개에 붙임 */
  ["m_sweep","m_table"].forEach(function(n,i){
    var grp=new T.Group();(byName[n]||[]).forEach(function(o){grp.add(o);});
    if(i===0){bar.children.forEach(function(c,k){if(k===0){c.geometry.dispose();c.geometry=new T.PlaneGeometry(1.08,.19);c.material=c.material[4];c.position.z=.0315;}else c.visible=false;});bar.add(grp);}
    else{tray.material.visible=false;tray.add(grp);}
  });
  /* 내 레인의 피트 쿠션: 윗봉을 축으로 흔들리게 따로 둠 */
  if(byName.curt){curtG=new T.Group();curtG.position.set(0,.735,P.L.back+.01);byName.curt.forEach(function(o){o.matrixAutoUpdate=true;o.position.set(0,-.735,-(P.L.back+.01));curtG.add(o);});g.scene.add(curtG);}
  room=g.scene;scene.add(room);envOld.forEach(function(q){q.visible=false;});
  laneMat.lightMap=LM.lane;laneMat.lightMapIntensity=K*1.3;laneMat.color.set("#ffffff");laneMat.needsUpdate=true;
  scene.fog=null;scene.background.set("#05040b");amb.intensity=.62;
  if(!soft()){
    /* 레인에 비친 모습: 볼링장·핀·공·간판을 위아래로 뒤집어 레인 밑에 둠. 레인을 살짝 비치게 해서 보임 */
    ren.localClippingEnabled=true;clipP=[new T.Plane(new T.Vector3(0,-1,0),0),new T.Plane(new T.Vector3(0,0,1),-P.L.edge)];
    function mm(m){var c=m.clone();c.clippingPlanes=clipP;mirMats.push(c);return c;}
    mir=new T.Group();mir.scale.y=-1;var mc={};
    ["hall","mask","pit","caps","returns"].forEach(function(n){(byName[n]||[]).forEach(function(o){var id=o.material.uuid;mir.add(new T.Mesh(o.geometry,mc[id]||(mc[id]=mm(o.material))));});});
    pinMatM=mm(pinMat);ballMatM=mm(ballMat);ballMatM.onBeforeCompile=function(){};
    for(var i=0;i<10;i++){var q=new T.Mesh(pins[i].geometry,pinMatM);mir.add(q);mirPins.push(q);}
    var im=new T.InstancedMesh(NBim.geometry,pinMatM,60);im.instanceMatrix=NBim.instanceMatrix;im.frustumCulled=false;mir.add(im);
    mirBall=new T.Mesh(ball.geometry,ballMatM);mir.add(mirBall);
    var sg2=new T.Mesh(signMesh.geometry,mm(signMat));sg2.position.copy(signMesh.position);mir.add(sg2);mir.userData.sign=sg2.material;sg2.material.color.set("#242424");   /* 간판이 레인에 또렷이 비치면 화살표·점이 가려져서 흐리게만 */
    scene.add(mir);
    laneMat.transparent=true;laneMat.opacity=.93;
    /* 비스듬히 볼수록(멀리 있는 레인일수록) 더 많이 비침 */
    laneMat.onBeforeCompile=function(sh){
      sh.vertexShader="varying vec3 vWp;\n"+sh.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
      sh.fragmentShader="varying vec3 vWp;\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\nvec3 vd=normalize(cameraPosition-vWp);diffuseColor.a*=mix(1.06,.74,pow(1.-abs(vd.y),3.));");
    };laneMat.needsUpdate=true;lanes.forEach(function(q){q.renderOrder=-1;});
    /* 공과 핀에 볼링장이 비치게 */
    try{var pm=new T.PMREMGenerator(ren);mir.visible=false;var env=pm.fromScene(scene,0,.1,40).texture;mir.visible=true;pm.dispose();
      [ballMat,pinMat,pinMat2,ballMatM,pinMatM].forEach(function(m){m.envMap=env;m.envMapIntensity=m===ballMat||m===ballMatM?1.5:.9;m.needsUpdate=true;});}catch(e){}
  }
  paintLook();dirty=true;BV.room=true;
}
function mirSync(){
  if(!mir) return;
  for(var i=0;i<10;i++){var a=pins[i],b=mirPins[i];b.visible=a.visible;b.position.copy(a.position);b.quaternion.copy(a.quaternion);}
  mirBall.visible=ball.visible;mirBall.position.copy(ball.position);mirBall.quaternion.copy(ball.quaternion);
}
/* 그림 하나. 이미 받았으면 바로 주고, 아니면 받기 시작하고 null (다 받으면 다시 입힘) */
function file(k){
  var f=FT[k];if(f) return f.tex;
  f=FT[k]={tex:null};if(/[?&]noassets/.test(location.search)) return null;
  new T.TextureLoader().load(A+k+".webp",function(t){t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.userData.keep=true;f.tex=t;if(k.indexOf("fx/")<0)paintLook();},undefined,function(){});
  return null;
}
/* 스트라이크·스페어·핀 먼지: 한 번 부드럽게 나타났다 사라짐. 깜빡임 없음(사용자가 다트에서 번쩍임을 싫어함) */
var fxs=[];
function fx(k,x,y,z,size,op,ms,cols){
  var t=file("fx/"+k);if(!t) return;
  if(cols){var key=t;t=key.userData.cp||(key.userData.cp=key.clone());t.userData={};t.repeat.set(1/cols,1);}
  var sp=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,opacity:0,depthWrite:false,depthTest:!!cols,fog:false}));
  sp.position.set(x,y,z);scene.add(sp);fxs.push({sp:sp,t0:performance.now(),ms:ms,size:size,op:op,cols:cols||0});
}
function stepFx(now){
  for(var i=fxs.length-1;i>=0;i--){var f=fxs[i],t=(now-f.t0)/f.ms,m=f.sp.material;
    if(t>=1){scene.remove(f.sp);m.dispose();fxs.splice(i,1);continue;}
    var s=f.size*(.75+.4*t);f.sp.scale.set(s,s,1);m.opacity=f.op*Math.min(1,Math.max(0,t)*5)*(1-Math.max(0,t));
    if(f.cols)m.map.offset.x=Math.min(f.cols-1,Math.floor(Math.max(0,t)*f.cols))/f.cols;}
}
function clearFx(){parts.forEach(function(p){p.dead=true;});stepParts(performance.now(),0);fxs.forEach(function(f){f.t0=-1e9;});stepFx(performance.now());}
function paintLook(){
  if(!T) return;
  var b=BALLS[look.ball]||BALLS.classic,ld=LANES[look.lane]||LANES.classic;
  /* 그림 파일을 먼저 쓰고, 받는 중이거나 못 받으면 코드 무늬 */
  function sw(m,slot,k,make){
    var f=slot==="ball"&&k==="classic"?null:file(slot+"/"+k),o=m.map;m.map=f||make();m.needsUpdate=true;if(o&&!o.userData.keep)o.dispose();return !!f;
  }
  var bf=sw(ballMat,"ball",look.ball,function(){return ballTex(look.ball,color);}),eg=bf&&look.ball==="ember"?file("ball/ember-glow"):null;
  ballMat.color.set(bf&&look.ball==="classic"?color:"#ffffff");ballMat.metalness=b.metal||.1;
  if(window.G3BALLFX){var bx=b.fx||[];G3BALLFX.set(ballMat,bx[0],bx[1],bx[2],bx[3]);}
  ballMat.emissiveMap=eg;ballMat.emissive.set(eg?"#ffffff":b.glow||"#000000");ballMat.emissiveIntensity=eg?.9:b.glow?(bf?.12:.35):0;
  sw(laneMat,"lane",look.lane,function(){return laneTex(look.lane);});laneMat.userData.gut.color.set(ld.gut);
  sw(pinMat,"pin",look.pin,function(){return pinTex(look.pin);});pinMat.metalness=look.pin==="gold"?.15:0;
  pinMat2.map=pinMat.map;pinMat2.metalness=pinMat.metalness;pinMat2.needsUpdate=true;
  if(mir){pinMatM.map=pinMat.map;pinMatM.metalness=pinMat.metalness;pinMatM.needsUpdate=true;
    ["map","emissiveMap"].forEach(function(k){ballMatM[k]=ballMat[k];});ballMatM.color.copy(ballMat.color);ballMatM.emissive.copy(ballMat.emissive);ballMatM.emissiveIntensity=ballMat.emissiveIntensity;ballMatM.metalness=ballMat.metalness;ballMatM.needsUpdate=true;
    mir.userData.sign.map=signMat.map;mir.userData.sign.needsUpdate=true;}
  dirty=true;
}
/* ── 핀 덮개: 앞 막대(투구 번호판)와 판. 1초 남짓 내려와 남은 핀을 들어 올리고, 쓰러진 핀을 뒤로 쓸어 낸 뒤 다시 세웁니다 ── */
var gear=null,bar,tray,barTex,barTxt="",GEAR_T=1.3;
function gearBuild(std,bas){
  var c=canvas(1024,192);barTex=tex(c);barTex.userData.c=c;
  bar=new T.Group();
  var m=new T.Mesh(new T.BoxGeometry(1.14,.22,.05),[0,1,2,3,4,5].map(function(i){return i===4?bas({map:barTex,fog:false}):std({color:"#2a2350",roughness:.6});}));
  bar.add(m);[-1,1].forEach(function(s){var a=new T.Mesh(new T.BoxGeometry(.05,1.2,.05),std({color:"#3a3266",roughness:.6}));a.position.set(s*.53,.7,-.01);bar.add(a);});
  tray=new T.Mesh(new T.BoxGeometry(1.15,.07,1.0),std({color:"#3a3266",roughness:.6}));
  bar.visible=tray.visible=false;scene.add(bar);scene.add(tray);barText("달밤 볼링장");
}
function barText(t){
  if(t===barTxt||!barTex) return;barTxt=t;
  var c=barTex.userData.c,x=c.getContext("2d");x.fillStyle="#1b1747";x.fillRect(0,0,1024,192);x.strokeStyle="#f2b63c";x.lineWidth=8;x.strokeRect(8,8,1008,176);
  x.fillStyle="#fff3e6";x.textAlign="center";x.textBaseline="middle";x.font="800 92px system-ui,'Malgun Gothic',sans-serif";x.fillText(t,512,102);barTex.needsUpdate=true;dirty=true;
}
function ease(t,a,b){t=(t-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
/* 피트 쿠션: 공이나 핀이 닿으면 뒤로 밀렸다가 흔들리며 돌아옴 */
function curtStep(dt){
  if(!curtG) return false;
  var L=P.L,th=L.back+L.ballR+.05,z=sim?ball.position.z:0,i,q;
  if(sim){if(z<th&&cZ>=th&&z>L.back-1.5)cV+=2.4;if(sim.rp)dt*=.38;}
  cZ=z;
  if(sim||gear) for(i=0;i<10;i++){q=pins[i];if(q.visible&&q.position.z<L.back+.14){if(!(cP>>i&1)){cP|=1<<i;cV+=.8;}}else cP&=~(1<<i);}
  if(cA===0&&cV===0) return false;
  cV+=(-38*cA-5.5*cV)*dt;cA+=cV*dt;
  if(cA<-.04){cA=-.04;cV=Math.abs(cV)*.3;}else if(cA>.5){cA=.5;cV=0;}
  if(Math.abs(cA)<.002&&Math.abs(cV)<.012)cA=cV=0;
  curtG.rotation.x=cA;return true;
}
function gearStart(up,same){
  gear={t:0,up:up,same:same,next:null,done:false,from:pins.map(function(q){return {x:q.position.x,y:q.position.y,z:q.position.z};}),swapped:false};
}
function gearEnd(){
  if(!gear) return;var n=gear.next;gear=null;bar.visible=tray.visible=false;
  if(n!=null){place(n);restBall();}else{for(var i=0;i<10;i++)pins[i].visible=false;ball.visible=blob.visible=false;mask=0;}
  dirty=true;
}
function gearStep(dt){
  var G=gear,L=P.L,i,q;
  if(G.next==null&&G.t>.74&&G.hold==null) G.hold=0;
  if(G.hold!=null&&G.next==null&&G.hold<2.5){G.hold+=dt;}      /* 다음에 세울 핀을 아직 모름(방장 답을 기다림) */
  else G.t+=dt*.74;                                          /* 단계가 눈에 보이게 조금 천천히(약 1.75초) */
  var t=G.t;
  var by=1.15-.98*ease(t,0,.2)+.98*ease(t,1.04,GEAR_T),bz=-18.02-1.42*ease(t,.4,.68)+1.42*ease(t,.68,.86);
  var ty=1.15-.72*ease(t,0,.2)+.36*ease(t,.22,.4)-.36*ease(t,.72,.94)+.72*ease(t,.98,1.2);   /* .43 = 핀 머리 높이 */
  bar.visible=tray.visible=true;bar.position.set(0,by,bz);tray.position.set(0,ty,-L.len-.4);
  if(t>.4){ball.visible=blob.visible=false;}
  if(t>=.72&&!G.swapped&&G.next!=null){G.swapped=true;place(G.next);}
  var lift=t<.22?0:ty-.43;
  for(i=0;i<10;i++){
    q=pins[i];
    if(G.swapped){if(q.visible)q.position.y=L.pinH/2+(t<.94?Math.max(0,lift):0);continue;}
    if(!q.visible) continue;
    if(G.up>>i&1){var k=ease(t,.22,.4),f=G.from[i];q.position.set(f.x+(P.SPOT[i].x-f.x)*k,f.y+(L.pinH/2-f.y)*k+Math.max(0,lift),f.z+(P.SPOT[i].z-f.z)*k);q.quaternion.slerp(tq.set(0,0,0,1),k);}
    else{
      if(t>.2&&q.position.z>bz-.07){var mz=q.position.z-(bz-.07);q.position.z=bz-.07;q.rotateY(mz*2);}       /* 막대에 밀려감 */
      if(q.position.z<L.edge){                                    /* 피트에 떨어진 핀: 바닥 벨트에 실려 쿠션 밑으로 */
        var fy=L.pitY+.058;if(room){if(q.position.y>fy+.004){q.position.y=Math.max(fy,q.position.y-dt*3.2);q.quaternion.slerp(tq.set(-.7071,0,0,.7071),Math.min(1,dt*9));}else q.position.z-=dt*1.5;if(q.position.z<L.back-.12)q.visible=false;}
        else{q.position.y-=dt*3.2;if(q.position.y<-.7)q.visible=false;}}
    }
  }
  if(t>=GEAR_T) gearEnd();
}
function place(m){
  mask=m;
  for(var i=0;i<10;i++){var q=pins[i];q.visible=!!(m>>i&1);q.position.set(P.SPOT[i].x,P.L.pinH/2,P.SPOT[i].z);q.quaternion.set(0,0,0,1);}
  dirty=true;
}
function restBall(){ball.visible=blob.visible=true;ball.position.set(aim.x,P.L.ballR,0);ball.rotation.set(-.5,0,0);blob.position.set(aim.x,.004,0);arrow.position.x=aim.x;camK=0;setCam();dirty=true;}
function setCam(){
  var k=camK,e=k*k*(3-2*k),py=BASE.y+(END.y-BASE.y)*e,pz=BASE.z+(END.z-BASE.z)*k,p=PITCH*(1+.15*e),ty=py-Math.tan(p)*10,tz=pz-10;
  if(lobK>0&&room){
    /* 첫 화면·대기실: 쉬는 자리 뒤에서 볼링장을 둘러보는 시점(천천히 좌우로) */
    var u=lobK*lobK*(3-2*lobK),sx=soft()?0:Math.sin(lobT*.16)*1.5;
    cam.position.set(sx*u,py+(1.95-py)*u,pz+(9.0-pz)*u);cam.lookAt(sx*.3*u,ty+(.35-ty)*u,tz+(-8-tz)*u);return;
  }
  cam.position.set(0,py,pz);cam.lookAt(0,ty,tz);
}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(G3GPU.soft?Math.max(.3,G3GPU.ratio(W,H)*quality):Math.max(1,Math.min(window.devicePixelRatio||1,2)*quality));ren.setSize(W,H,false);
  cam.aspect=W/H;
  /* 위아래 띠 사이 가운데가 화면 가운데가 되게 밉니다 */
  cam.clearViewOffset();var s=Math.round(Math.max(0,pad.bot-90)+(135-pad.top)*.25);if(s)cam.setViewOffset(W,H,0,s,W,H);
  cam.updateProjectionMatrix();
  cam2.position.set(0,1.05,-P.L.len+2.7);cam2.lookAt(0,.12,-P.L.len-.45);
  setCam();dirty=true;
}
/* 핀 확대 창: 멀리 있을 때만 */
/* 좁은 화면에서는 간판 글씨를 가리지 않게 왼쪽(남은 핀 모니터 아래)에 작게 */
function insetBox(){if(W<600){var n=Math.min(112,W*.29);return {w:n,h:n/1.6,x:8,y:pad.top+98};}var w=Math.min(150,W*.36),h=w/1.6;return {w:w,h:h,x:W-w-8,y:pad.top+6};}
function render(){
  mirSync();
  ren.setScissorTest(false);ren.setViewport(0,0,W,H);ren.render(scene,cam);
  var el=document.getElementById("inset"),show=BV.inset&&!sim&&!gear;
  if(el){el.hidden=!show;}
  if(show){
    var b=insetBox();if(el){el.style.cssText="left:"+b.x+"px;top:"+b.y+"px;width:"+b.w+"px;height:"+b.h+"px";}
    ren.setScissorTest(true);ren.setScissor(b.x,H-b.y-b.h,b.w,b.h);ren.setViewport(b.x,H-b.y-b.h,b.w,b.h);ren.render(scene,cam2);ren.setScissorTest(false);
  }
}
/* ── 조작: 옆으로 끌면 공 자리, 위로 튕기면 굴림. 세기 = 빠르기, 방향 = 각도, 휘어 튕기면 공도 휨 ── */
var quality=1,tq=null,lobK=0,lobT=0;
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function mPerPx(){return 2*Math.hypot(BASE.z,BASE.y)*Math.tan(FOV*Math.PI/360)/H;}
function down(e){
  if(sim&&sim.rp){sim.rp.skip=true;return;}
  if(gear){if(gear.next==null)return;gearEnd();}      /* 덮개가 움직이는 동안 누르면 건너뛰고 바로 던질 수 있음 */
  if(!aim.on||aim.active) return;
  aim.active=true;aim.pid=e.pointerId;aim.x0=e.clientX;aim.b0=aim.x;aim.y0=e.clientY;aim.sm=[{t:performance.now(),x:e.clientX,y:e.clientY,b:aim.x}];aim.lock=null;
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  e.preventDefault();
}
function move(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  var t=performance.now(),sm=aim.sm,low=stroke(sm,t,e.clientY);
  /* 위로 끌기 시작하면(던지는 동작) 공 자리는 그 자리에 고정. 옆으로만 끌면 자리 옮기기 */
  if(low&&low.y-e.clientY>Math.max(22,H*.03)) aim.x=low.b;
  else aim.x=clamp(aim.b0+(e.clientX-aim.x0)*mPerPx(),-.42,.42);
  sm.push({t:t,x:e.clientX,y:e.clientY,b:aim.x});while(sm.length>2&&t-sm[0].t>1400)sm.shift();
  if(!sim)restBall();
}
function up(e){
  if(!aim.active||e.pointerId!==aim.pid) return;
  move(e);aim.active=false;
  if(!aim.on) return;
  var s=aim.sm,n=s.length,b=s[n-1],now=b.t,i,w=s[0];
  for(i=n-1;i>=0&&now-s[i].t<=170;i--) w=s[i];                    /* 놓기 직전 0.17초 = 빠르기 */
  var v=(w.y-b.y)/Math.max(16,b.t-w.t)/H*1000,a=stroke(s,now,b.y);
  if(!a||v<.35||w.y-b.y<Math.max(14,H*.018)||a.y-b.y<Math.max(28,H*.04)) return;      /* 튕긴 게 아니면 자리만 옮김 */
  /* 던지는 동작 전체를 봅니다. 앞부분이 향한 쪽과 놓을 때 향한 쪽이 다르면(휘게 끌었으면) 그만큼 회전이 걸립니다.
     공이 그린 길을 그대로 따라가는 게 아니라, 처음 향한 쪽으로 나갔다가 회전 때문에 휘어 들어옵니다. 앞으로 길게 끌수록 회전이 더 걸립니다 */
  var rise=a.y-b.y,side=(b.x-a.x)/rise,s1=side,spin=0,i0=s.indexOf(a);
  function xAt(y){for(var k=i0+1;k<n;k++)if(s[k].y<=y){var c=s[k-1],d=s[k],h=c.y-d.y;return h>0?c.x+(d.x-c.x)*clamp((c.y-y)/h,0,1):d.x;}return b.x;}   /* 그 높이를 지날 때의 가로 자리 */
  if(n-i0>3){
    s1=(xAt(a.y-rise*.4)-a.x)/(rise*.4);
    var bend=(b.x-xAt(a.y-rise*.6))/(rise*.4)-s1,len=clamp(.45+(rise/H-.12)*2.6,.45,1.35);
    spin=clamp(Math.sign(bend)*Math.max(0,Math.abs(bend)-.14)*.95*len,-1,1);
  }
  aim.x=a.b;
  var dir=side+(s1-side)*.45*Math.min(1,Math.abs(spin)*1.5);         /* 커브일 때는 처음 향한 쪽으로 더 나감 */
  var in_={x:a.b,ang:clamp(dir*.11,-.1,.1),spd:clamp(4.6+v*1.45,5,9.4),spin:spin};
  for(var k in in_)in_[k]=Math.round(in_[k]*1e4)/1e4;
  if(aim.cb) aim.cb(in_);
}
/* 던지는 동작이 시작된 곳: 최근 1.2초 안에서 손가락이 가장 아래에 있던 때 */
function stroke(sm,now,y){
  var a=null;for(var i=sm.length-1;i>=0&&now-sm[i].t<1200;i--){if(!a||sm[i].y>a.y+.5)a=sm[i];}
  return a&&a.y>y?a:null;
}
function cancel(e){if(aim.active&&e.pointerId===aim.pid)aim.active=false;}
/* ── 공 굴리기 ── */
function ev(n,d){if(BV.onEvent)BV.onEvent(n,d);}
/* 느린 다시 보기: 내가 친 스트라이크를 핀 옆 가까이에서 한 번 천천히. 화면을 누르면 건너뜀. 번쩍임 없음 */
function rpShow(on){var el=document.getElementById("replay");if(el)el.hidden=!on;}
function rpPose(t){
  var R=sim.rec,d=R.data,f0=Math.max(0,Math.min(R.n-1,Math.floor(t*60))),f1=Math.min(R.n-1,f0+1),u=f0===f1?0:clamp(t*60-f0,0,1),o0=f0*P.ST,o1=f1*P.ST,i;
  ball.position.set(d[o0]+(d[o1]-d[o0])*u,d[o0+1]+(d[o1+1]-d[o0+1])*u,d[o0+2]+(d[o1+2]-d[o0+2])*u);ball.visible=ball.position.z>P.L.back;blob.visible=false;
  for(i=0;i<10;i++){var a0=o0+3+i*7,a1=o1+3+i*7,q=pins[i];q.position.set(d[a0]+(d[a1]-d[a0])*u,d[a0+1]+(d[a1+1]-d[a0+1])*u,d[a0+2]+(d[a1+2]-d[a0+2])*u);
    q.quaternion.set(d[a0+3],d[a0+4],d[a0+5],d[a0+6]).slerp(tq.set(d[a1+3],d[a1+4],d[a1+5],d[a1+6]),u);}
}
function stepSim(now){
  var dt=Math.max(0,Math.min(.05,(now-lastT)/1000)),s=sim.s,L=P.L,i;
  if(sim.rp){
    var rp=sim.rp,k;rp.t+=dt*.38;k=clamp((rp.t-rp.t0)/(rp.t1-rp.t0),0,1);
    if(rp.skip||k>=1){rpPose(sim.rec.n/60);sim.rp=null;sim.end=now-9000;rpShow(false);setCam();return;}
    rpPose(rp.t);var e=k*k*(3-2*k),sd=rp.side;
    cam.position.set(sd*(.46-.16*e),.42+.1*e,-L.len+2.0-.55*e);cam.lookAt(-sd*.04,.2,-L.len-.5);
    return;
  }
  if(sim.end){
    var g=(now-sim.end)/1000;
    if(!sim.tidy){sim.tidy=true;ev("done");
      if(sim.after===0){var sk=sim.before===1023;if(look.fx!=="classic"){strikeFx(look.fx,sk);sim.wait=sk?1.8:1.5;}else fx(sk?"strike":"spare",0,.42,-L.len-.1,sk?1.15:.95,.8,1050);if(sk&&look.fx==="classic")fx("confetti",0,.55,-L.len,1.5,.75,1050);}}
    if(g>(sim.wait||(sim.after===0?1.05:.5))&&!sim.rpDone&&BV.slowmo&&sim.mine&&sim.before===1023&&sim.after===0&&sim.hitT!=null&&sim.rec&&sim.rec.data){
      sim.rpDone=true;sim.rp={t:sim.hitT-.22,t0:sim.hitT-.22,t1:Math.min(sim.rec.n/60,sim.hitT+1.15),side:ball.position.x>0?-1:1,skip:false};clearFx();rpShow(true);return;}
    if(g>(sim.wait||(sim.after===0?1.05:.5))){var cb=sim.cb,res=sim.after,same=res===sim.before;sim=null;
      for(i=0;i<10;i++) pins[i].visible=pins[i].visible&&pins[i].position.y>L.pitY-.1;
      mask=res;gearStart(res,same);if(cb)cb(res);}
    return;
  }
  sim.n++;if(dt>.024)sim.slow++;
  var R=sim.rec,pl=false;
  if(sim.pt==null){
    sim.acc+=dt;
    while(sim.acc>=L.dt&&s.phase!=="done"){
      sim.acc-=L.dt;P.step(s);
      if(s.phase==="hit"&&!sim.own){if(R&&R.data){sim.pt=sim.acc;R.before=sim.before;ev("pins",R);break;}sim.own=true;}   /* 핀 앞에 다다름: 미리 계산해 둔 움직임을 틂. 아직 안 왔으면 여기서 직접 계산 */
    }
  }else sim.pt+=dt;
  pl=sim.pt!=null;
  var al=clamp(sim.acc/L.dt,0,1),f0=0,f1=0,u=0,o0=0,o1=0,d=pl?R.data:null;
  if(pl){f0=Math.min(R.n-1,Math.floor(sim.pt*60));f1=Math.min(R.n-1,f0+1);u=f0===f1?0:sim.pt*60-f0;o0=f0*P.ST;o1=f1*P.ST;if(f0>=R.n-1)s.phase="done";}
  var bz,bx,by=L.ballR;
  if(pl){bx=d[o0]+(d[o1]-d[o0])*u;by=d[o0+1]+(d[o1+1]-d[o0+1])*u;bz=d[o0+2]+(d[o1+2]-d[o0+2])*u;}
  else if(s.ball){var pp=s.ball.previousPosition,qq=s.ball.position;bx=pp.x+(qq.x-pp.x)*al;bz=pp.z+(qq.z-pp.z)*al;by=pp.y+(qq.y-pp.y)*al;}
  else{bx=s.st.x+s.st.vx*sim.acc;bz=s.st.z+s.st.vz*sim.acc;if(s.st.gutter){by=L.ballR-.065;if(bz<L.edge){var fall=(L.edge-bz)/Math.abs(s.st.vz);by=Math.max(L.pitY+L.ballR,by-4.9*fall*fall);}if(!sim.gut){sim.gut=true;ev("gutter");}}}
  ball.rotation.x-=(sim.pz-bz)/L.ballR;sim.pz=bz;
  ball.position.set(bx,by,bz);blob.position.set(bx,s.st.gutter?-.066:.004,bz);
  ball.visible=bz>L.back;blob.visible=bz>L.edge+.05;
  var tr=TRAIL[look.ball];
  if(tr&&!s.st.gutter&&bz>-L.len-.2){trAcc+=dt*34;while(trAcc>=1){trAcc-=1;part({shape:"dot",col:tr[(Math.random()*tr.length)|0],x:bx+(Math.random()-.5)*.12,y:by+(Math.random()-.4)*.1,z:bz+.1+Math.random()*.12,vx:(Math.random()-.5)*.12,vy:.05,vz:0,g:.1,spin:0,s:.09+Math.random()*.06,op:.55,ms:620,grow:true});}}
  for(i=0;i<10;i++){var b=s.pins[i],mv;if(!b)continue;
    if(pl){var a0=o0+3+i*7,a1=o1+3+i*7,q=pins[i];q.position.set(d[a0]+(d[a1]-d[a0])*u,d[a0+1]+(d[a1+1]-d[a0+1])*u,d[a0+2]+(d[a1+2]-d[a0+2])*u);
      q.quaternion.set(d[a0+3],d[a0+4],d[a0+5],d[a0+6]).slerp(tq.set(d[a1+3],d[a1+4],d[a1+5],d[a1+6]),u);
      mv=Math.abs(q.position.x-P.SPOT[i].x)+Math.abs(q.position.z-P.SPOT[i].z)>.012;}
    else{P.pose(b,pins[i].position);pins[i].quaternion.copy(b.quaternion);mv=b.velocity.lengthSquared()>.4;}
    if(!sim.hit&&mv){sim.hit=true;if(pl)sim.hitT=sim.pt;fx("dust-4",bx,.16,bz+.1,.55,.5,600,4);ev("hit",pl);}}
  camK=clamp(-bz/(BASE.z-END.z+.2),camK,1);setCam();
  if(s.phase==="done"){sim.end=now;if(sim.after==null)sim.after=pl?R.up:P.standing(s)&sim.before;
    if(sim.n>40&&sim.slow/sim.n>.15&&quality>.55){quality-=.2;layout();}}   /* 느린 기기: 그림 선명도를 조금 낮춰 부드럽게 */
}
function frame(now){
  requestAnimationFrame(frame);
  if(sim){stepSim(now);dirty=true;}
  else if(gear){gearStep(Math.max(0,Math.min(.05,(now-lastT)/1000)));dirty=true;}
  if(curtStep(Math.max(0,Math.min(.05,(now-lastT)/1000))))dirty=true;
  if(nbAny&&nbStep(Math.max(0,Math.min(.05,(now-lastT)/1000))))dirty=true;else nbAny=false;
  if(drop){var t=(now-drop)/420,e=t>=1?0:(1-t)*(1-t)*.5;for(var i=0;i<10;i++)if(pins[i].visible)pins[i].position.y=P.L.pinH/2+e;if(t>=1)drop=0;dirty=true;}
  if(fxs.length){stepFx(now);dirty=true;}
  if(parts.length){stepParts(now,Math.min(.05,(now-lastT)/1000));dirty=true;}
  var lt=BV.lobby&&room?1:0;
  if(lobK!==lt||lt&&!soft()){var ld=Math.max(0,Math.min(.05,(now-lastT)/1000));lobK=lt>lobK?Math.min(1,lobK+ld*1.3):Math.max(0,lobK-ld*1.8);lobT+=ld;setCam();dirty=true;}
  signTick(now);
  lastT=now;
  var av=aim.on&&!sim&&!gear&&ball.visible;if(arrow.visible!==av){arrow.visible=av;dirty=true;}
  if(window.G3BALLFX&&G3BALLFX.tick(now,ball.visible))dirty=true;
  if(dirty&&G3GPU.go(now)){dirty=false;if(window.G3BALLFX)G3BALLFX.time(now);render();BV.frames++;}
}
var BV={
  frames:0,inset:false,slowmo:false,load:{busy:false,p:0,ok:false,onProg:null,onDone:null},onEvent:null,BALLS:BALLS,LANES:LANES,PINS:PINS,FXS:FXS,
  init:function(el){
    cv=el;P=window.BPHYS;
    return Promise.all([import("three"),P.load()]).then(function(r){
      T=r[0];tq=new T.Quaternion();nbM=new T.Matrix4();nbQ=new T.Quaternion();nbV=new T.Vector3();nbS=new T.Vector3();ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      build();layout();loadRoom();["strike","spare","confetti","dust-4"].forEach(function(k){file("fx/"+k);});P.warm();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",cancel);
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ren)layout();},
  setAim:function(on,cb){aim.on=!!on;aim.cb=cb||null;if(!on)aim.active=false;dirty=true;},
  busy:function(){return !!sim;},
  /* 다음 공 준비: 핀 세우고 공을 제자리에 */
  ready2:function(m,label){if(!ren||sim)return;if(label)barText(label);
    if(gear){if(gear.same&&gear.up===m){gear=null;bar.visible=tray.visible=false;}else{gear.next=m;return;}}      /* 하나도 안 쓰러졌으면 덮개 없이 바로 */
    clearFx();var fresh=m===1023&&mask!==1023;place(m);restBall();if(fresh)drop=performance.now();},
  /* 공 굴리기. before: 굴리기 전 핀, after: 결과 핀(내가 던진 공은 null → 이 기기에서 나온 결과를 씀), cb(결과 핀): 다 끝난 뒤 */
  play:function(in_,before,after,cb){
    if(!ren){if(cb)cb();return;}
    if(gear){gear=null;bar.visible=tray.visible=false;}
    drop=0;aim.active=false;place(before);aim.x=in_.x;restBall();
    var s=P.make(before);P.throwBall(s,in_);sim={mine:after==null,s:s,acc:0,before:before,after:after,cb:cb,pz:0,rec:null,pt:null,own:false,n:0,slow:0};lastT=performance.now();ev("throw");
    var me=sim;P.ask(in_,before,true).then(function(r){if(sim===me)me.rec=r;},function(){});
  },
  files:function(){var o={};for(var k in FT)o[k]=!!FT[k].tex;return o;},
  /* 옆 레인 보여 주기. list[칸] = {key, up 지금 서 있는 핀, before, inp, fresh(방금 친 공이면 굴려 보여 줌), color} 칸은 1,-1,2,-2,3,-3 */
  lanes:function(list){if(!ren)return;[1,-1,2,-2,3,-3].forEach(function(off){nbSet(off,list&&list[off]);});for(var k in NB)if(NB[k].a)nbAny=true;},
  stop:function(){rpShow(false);sim=null;if(gear){gear=null;bar.visible=tray.visible=false;}if(T)clearFx();drop=0;},
  reset:function(){if(!ren)return;rpShow(false);sim=null;if(gear){gear=null;bar.visible=tray.visible=false;}drop=0;aim.x=0;place(1023);restBall();},
  setLook:function(l,col){
    var n={ball:BALLS[l&&l.ball]?l.ball:"classic",lane:LANES[l&&l.lane]?l.lane:"classic",pin:PINS[l&&l.pin]?l.pin:"classic",fx:l&&l.fx in FXS?l.fx:"classic",sign:l&&window.BSIGN&&BSIGN.has(l.sign)?l.sign:"classic"};
    if(ren)setSign(n.sign);
    var same=n.ball===look.ball&&n.lane===look.lane&&n.pin===look.pin&&(col||color)===color;look=n;if(same)return;color=col||color;if(ren)paintLook();
  },
  /* 간판 캐릭터의 기분: yay 스트라이크·스페어, aww 0핀 */
  mood:function(m){sg.mood=m;sg.m0=sg.t;},
  state:function(){return {mask:mask,x:aim.x,on:aim.on,busy:!!sim,curt:+cA.toFixed(3),nb:Object.keys(NB).filter(function(k){return NB[k].a;}).map(function(k){var a=NB[k].a;return k+(a.pt!=null?"핀":a.end?"끝":"굴러감");}).join(" "),gear:gear?+gear.t.toFixed(2):null,camK:camK,look:look};}
};
window.BV=BV;
})();
