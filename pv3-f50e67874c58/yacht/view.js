/* 요트 다이스 3D 화면. 점수판 하나(눈·붙잡기·굴린 번호)를 받아 그리기만 합니다(규칙 판단 없음).
   탁자·주사위 판(펠트)·주사위 컵·주사위는 전부 코드로 만든 도형입니다. 판 가운데가 (0,0), 주사위 한 변 = 1.25.
   주사위·펠트 꾸미기는 라운지 상점의 상품(items.kind = dice, felt) 값 그대로 그립니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:120,bot:120,right:0};
var dice=[],rings=[],cup,cupGrp,feltMat,rimMat,anims=[],soft=[],pickCb=null,rollCb=null,cur=null,lastN=-1,lastKey="";
var DS=1.25,TW=12.4,TD=8.2,KEEPZ=2.75,CUP={x:4.55,z:-2.2};
var LOOK={dice:null,felt:null},lookKey="";
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function hex(v,d){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}

/* ── 주사위 면 그림 ── */
var PIPS={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
function diceLook(d){
  d=d||{};var st=(Array.isArray(d.bg)?d.bg:[]).map(function(x){return hex(x,null);}).filter(Boolean);
  return {bg:st.length?st:["#fbf8f1","#efe8da"],pip:hex(d.pip,"#1c2422"),red:hex(d.red,"#c33f2b"),fx:typeof d.fx==="string"?d.fx:""};
}
function lum(h){var n=parseInt(h.slice(1),16);return (.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255;}
function faceTex(L,n){
  var S=256,c=canvas(S,S),x=c.getContext("2d"),g=x.createLinearGradient(0,0,S,S),r=rng(n*7+3),i;
  L.bg.forEach(function(col,i){g.addColorStop(L.bg.length>1?i/(L.bg.length-1):0,col);});x.fillStyle=g;x.fillRect(0,0,S,S);
  /* 무늬(번쩍이지 않는 고정 무늬) */
  var fx=L.fx;
  if(fx==="stars"||fx==="galaxy"){for(i=0;i<40;i++){x.fillStyle="rgba(255,255,255,"+(.3+r()*.6)+")";x.beginPath();x.arc(r()*S,r()*S,.6+r()*1.8,0,7);x.fill();}}
  else if(fx==="marble"){x.strokeStyle="rgba(120,118,126,.35)";for(i=0;i<5;i++){x.lineWidth=1+r()*3;x.beginPath();var y0=r()*S;x.moveTo(0,y0);x.bezierCurveTo(S*.3,y0+r()*80-40,S*.7,y0+r()*80-40,S,y0+r()*60-30);x.stroke();}}
  else if(fx==="sheen"||fx==="pearl"||fx==="gold"){var s=x.createLinearGradient(0,0,S,S*.8);s.addColorStop(.3,"rgba(255,255,255,0)");s.addColorStop(.45,"rgba(255,255,255,.55)");s.addColorStop(.58,"rgba(255,255,255,0)");x.fillStyle=s;x.fillRect(0,0,S,S);}
  else if(fx==="ocean"){x.strokeStyle="rgba(255,255,255,.25)";x.lineWidth=3;for(i=0;i<7;i++){x.beginPath();x.ellipse(S/2,S*1.25,S*(.4+i*.16),S*(.25+i*.12),0,0,7);x.stroke();}}
  else if(fx==="sakura"){for(i=0;i<9;i++){x.fillStyle=i%3?"rgba(255,255,255,.75)":"rgba(255,150,190,.75)";x.beginPath();x.ellipse(r()*S,r()*S,6,3.5,r()*3,0,7);x.fill();}}
  else if(fx==="pumpkin"){x.fillStyle="rgba(110,35,0,.25)";for(i=0;i<S;i+=26)x.fillRect(i,0,5,S);}
  else if(fx==="xmas"){x.strokeStyle="rgba(255,255,255,.22)";x.lineWidth=9;for(i=-S;i<S*2;i+=40){x.beginPath();x.moveTo(i,0);x.lineTo(i+S,S);x.stroke();}}
  else if(fx==="cyber"){x.strokeStyle="rgba(120,255,240,.28)";x.lineWidth=2;for(i=0;i<8;i++){var a=r()*S,b=r()*S;x.beginPath();x.moveTo(a,b);x.lineTo(a+(r()<.5?40:-40),b);x.lineTo(a+(r()<.5?40:-40),b+40);x.stroke();}}
  else if(fx==="fire"){for(i=0;i<14;i++){var fg=x.createRadialGradient(0,0,0,0,0,30);x.save();x.translate(r()*S,S*.6+r()*S*.5);fg.addColorStop(0,"rgba(255,140,40,.45)");fg.addColorStop(1,"rgba(255,80,20,0)");x.fillStyle=fg;x.beginPath();x.arc(0,0,30,0,7);x.fill();x.restore();}}
  else if(fx==="ruby"||fx==="emerald"||fx==="sapphire"){for(i=0;i<8;i++){x.fillStyle=i%2?"rgba(255,255,255,.18)":"rgba(0,0,0,.16)";x.beginPath();x.moveTo(S/2,S/2);x.arc(S/2,S/2,S,i*Math.PI/4,(i+1)*Math.PI/4);x.closePath();x.fill();}}
  else if(fx==="ink"||fx==="mint"){var q=x.createRadialGradient(S*.3,S*.32,0,S*.3,S*.32,S*.45);q.addColorStop(0,"rgba(255,255,255,.18)");q.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=q;x.fillRect(0,0,S,S);}
  /* 눈: 1 은 붉고 크게 */
  var ring=lum(L.pip)>.55?"rgba(8,18,40,.55)":"rgba(255,255,255,.7)",pr=n===1?30:20;
  PIPS[n].forEach(function(p){
    var cx=S/2+p[0]*66,cy=S/2+p[1]*66;
    x.beginPath();x.arc(cx,cy,pr,0,7);x.fillStyle=n===1?L.red:L.pip;x.fill();
    x.lineWidth=2.5;x.strokeStyle=ring;x.globalAlpha=L.bg.length>1||L.fx?.8:0;x.stroke();x.globalAlpha=1;
    var sh=x.createRadialGradient(cx-pr*.3,cy-pr*.35,0,cx,cy,pr);sh.addColorStop(0,"rgba(255,255,255,.22)");sh.addColorStop(1,"rgba(0,0,0,.18)");x.fillStyle=sh;x.beginPath();x.arc(cx,cy,pr,0,7);x.fill();
  });
  return tex(c);
}
var MATP={gold:{metalness:.45,roughness:.28},pearl:{roughness:.22,clearcoat:1},ruby:{roughness:.12,clearcoat:1},emerald:{roughness:.12,clearcoat:1},sapphire:{roughness:.12,clearcoat:1},
  marble:{roughness:.25,clearcoat:.6},cyber:{roughness:.3,emissive:.12},fire:{roughness:.4,emissive:.16},stars:{roughness:.3,clearcoat:.5},galaxy:{roughness:.3,clearcoat:.5}};
var FACE=[2,5,1,6,3,4];   /* 면 순서 +x -x +y -y +z -z (마주 보는 면의 합 7) */
function diceMats(d){
  var L=diceLook(d),p=MATP[L.fx]||{roughness:.32,clearcoat:.3};
  return FACE.map(function(n){
    var o={map:faceTex(L,n),roughness:p.roughness,metalness:p.metalness||0,clearcoat:p.clearcoat||0,clearcoatRoughness:.25};
    if(p.emissive){o.emissive=new T.Color(L.bg[0]).lerp(new T.Color("#ffffff"),.2);o.emissiveIntensity=p.emissive;o.emissiveMap=o.map;}
    return new T.MeshPhysicalMaterial(o);
  });
}
/* ── 펠트 그림 ── */
function feltTex(f){
  f=f||{};var a=hex(f.a,"#165a4d"),b=hex(f.b,"#0c3a32"),fx=typeof f.fx==="string"?f.fx:"",S=1024,c=canvas(S,Math.round(S*TD/TW)),x=c.getContext("2d"),h=c.height,r=rng(11),i;
  var g=x.createRadialGradient(S/2,h/2,40,S/2,h/2,S*.62);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,S,h);
  for(i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(255,255,255,.035)":"rgba(0,0,0,.05)";x.fillRect(r()*S,r()*h,1.5,1.5);}   /* 천결 */
  if(fx==="stars"||fx==="galaxy"){for(i=0;i<160;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.45)+")";x.beginPath();x.arc(r()*S,r()*h,.7+r()*1.8,0,7);x.fill();}}
  else if(fx==="sakura"){for(i=0;i<60;i++){x.fillStyle="rgba(255,190,215,"+(.25+r()*.35)+")";x.beginPath();x.ellipse(r()*S,r()*h,9,5,r()*3,0,7);x.fill();}}
  else if(fx==="ocean"){x.strokeStyle="rgba(255,255,255,.08)";x.lineWidth=3;for(i=0;i<26;i++){x.beginPath();var y=i*h/26;x.moveTo(0,y);for(var k=0;k<=S;k+=32)x.lineTo(k,y+Math.sin(k/60+i)*6);x.stroke();}}
  else if(fx==="halloween"||fx==="pumpkin"){for(i=0;i<22;i++){x.fillStyle="rgba(255,140,30,.13)";x.beginPath();x.arc(r()*S,r()*h,10+r()*14,0,7);x.fill();}}
  else if(fx==="xmas"){for(i=0;i<90;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.3)+")";x.beginPath();x.arc(r()*S,r()*h,1.5+r()*2.5,0,7);x.fill();}}
  else if(fx==="cyber"){x.strokeStyle="rgba(120,255,240,.12)";x.lineWidth=1.5;for(i=0;i<S;i+=48){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();}for(i=0;i<h;i+=48){x.beginPath();x.moveTo(0,i);x.lineTo(S,i);x.stroke();}}
  else if(fx==="royal"||fx==="gold"||fx==="velvet"||fx==="jewel"){x.strokeStyle=fx==="jewel"?"rgba(190,230,255,.16)":"rgba(255,215,120,.2)";x.lineWidth=4;rr(x,30,30,S-60,h-60,40);x.stroke();x.lineWidth=1.5;rr(x,46,46,S-92,h-92,30);x.stroke();}
  return tex(c);
}

function woodTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(3),i;x.fillStyle="#6a4529";x.fillRect(0,0,512,512);
  for(i=0;i<160;i++){var y=r()*512;x.strokeStyle="rgba("+(r()<.5?"30,15,5":"190,130,80")+","+(.05+r()*.1)+")";x.lineWidth=.6+r()*2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(170,y+r()*10-5,340,y+r()*10-5,512,y);x.stroke();}
  var t=tex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3);return t;
}
function dieGeo(){
  var g=new T.BoxGeometry(1,1,1,8,8,8),p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3(),k=new T.Vector3(),r=.14,h=.5-r;
  for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);k.set(Math.max(-h,Math.min(h,v.x)),Math.max(-h,Math.min(h,v.y)),Math.max(-h,Math.min(h,v.z)));v.sub(k).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(k);p.setXYZ(i,v.x,v.y,v.z);}
  return g;
}
var UPQ={};
function upQuat(n){
  if(!UPQ[n]){var d=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][FACE.indexOf(n)];UPQ[n]=new T.Quaternion().setFromUnitVectors(new T.Vector3(d[0],d[1],d[2]),new T.Vector3(0,1,0));}
  return UPQ[n].clone();
}
function restQ(n,yaw){return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw).multiply(upQuat(n));}
function roundRect(w,d,r){var s=new T.Shape(),x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#21170f");
  cam=new T.PerspectiveCamera(30,1,1,120);
  scene.add(new T.HemisphereLight(0xfff2de,0x3a2a1e,1.2));
  var l=new T.DirectionalLight(0xffe8c8,2.2);l.position.set(-5,15,7);l.castShadow=true;l.shadow.mapSize.set(1024,1024);
  var s=l.shadow.camera;s.left=-10;s.right=10;s.top=9;s.bottom=-9;s.far=40;l.shadow.bias=-.0008;l.shadow.normalBias=.03;scene.add(l);
  var tb=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({map:woodTex(),roughness:.7}));tb.rotation.x=-Math.PI/2;tb.position.y=-.5;tb.receiveShadow=true;scene.add(tb);
  /* 주사위 판: 나무 테 + 펠트 */
  rimMat=new T.MeshStandardMaterial({color:"#5c3d22",roughness:.5});
  var outer=roundRect(TW+1.1,TD+1.1,.9),hole=roundRect(TW,TD,.6);outer.holes.push(hole);
  var rim=new T.Mesh(new T.ExtrudeGeometry(outer,{depth:.75,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:3,curveSegments:10}),rimMat);
  rim.rotation.x=-Math.PI/2;rim.position.y=-.5;rim.castShadow=rim.receiveShadow=true;scene.add(rim);
  feltMat=new T.MeshStandardMaterial({roughness:.95});
  var felt=new T.Mesh(new T.ShapeGeometry(roundRect(TW,TD,.6),10),feltMat);felt.rotation.x=-Math.PI/2;felt.position.y=-.02;felt.receiveShadow=true;
  /* ShapeGeometry 의 uv 는 좌표 그대로라 0~1 로 맞춤 */
  var uv=felt.geometry.attributes.uv,pp=felt.geometry.attributes.position;for(var i=0;i<uv.count;i++)uv.setXY(i,pp.getX(i)/TW+.5,pp.getY(i)/TD+.5);
  scene.add(felt);
  /* 붙잡은 주사위 자리: 펠트에 살짝 박음질한 줄 */
  var lane=new T.Mesh(new T.ShapeGeometry(roundRect(DS*5+2.2,DS+.7,.45),6),new T.MeshBasicMaterial({color:"#000000",transparent:true,opacity:.16,depthWrite:false}));
  lane.rotation.x=-Math.PI/2;lane.position.set(-.9,-.01,KEEPZ);scene.add(lane);
  /* 주사위 컵: 나무 통, 놋쇠 띠 두 줄, 안은 어두운 가죽 */
  cupGrp=new T.Group();cup=new T.Group();
  var wood=new T.MeshStandardMaterial({color:"#7a4a26",roughness:.55}),brass=new T.MeshStandardMaterial({color:"#c9a14a",roughness:.35,metalness:.6}),inner=new T.MeshStandardMaterial({color:"#2a1a12",roughness:.9,side:T.BackSide});
  var prof=[[0,0],[.78,0],[.8,.05],[.95,1.9],[.9,1.9],[.74,.12],[0,.12]].map(function(p){return new T.Vector2(p[0],p[1]);});
  var body=new T.Mesh(new T.LatheGeometry(prof,32),wood);body.castShadow=true;
  var lin=new T.Mesh(new T.CylinderGeometry(.9,.74,1.76,28,1,true),inner);lin.position.y=1.0;
  [.35,1.55].forEach(function(y){var b=new T.Mesh(new T.TorusGeometry(.8+y*.08,.05,8,32),brass);b.rotation.x=Math.PI/2;b.position.y=y;cup.add(b);});
  cup.add(body,lin);cup.scale.setScalar(1.05);cupGrp.add(cup);cupGrp.position.set(CUP.x,-.02,CUP.z);scene.add(cupGrp);
  var geo=dieGeo(),mats=diceMats(null);
  for(i=0;i<5;i++){
    var m=new T.Mesh(geo,mats);m.scale.setScalar(DS);m.castShadow=true;scene.add(m);dice.push(m);
    var ring=new T.Mesh(new T.RingGeometry(.92,1.08,40),new T.MeshBasicMaterial({color:"#f2c46b",transparent:true,opacity:.7,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);rings.push(ring);
  }
  applyLook(true);demo();
}
function applyLook(force){
  var k=JSON.stringify(LOOK);if(!force&&k===lookKey)return;lookKey=k;
  var m=diceMats(LOOK.dice),old=dice[0].material;dice.forEach(function(d){d.material=m;});
  if(Array.isArray(old)&&old!==m)old.forEach(function(x){if(x.map)x.map.dispose();x.dispose();});
  if(feltMat.map)feltMat.map.dispose();feltMat.map=feltTex(LOOK.felt);feltMat.needsUpdate=true;
  var f=LOOK.felt||{};rimMat.color.set(f.fx==="royal"||f.fx==="gold"?"#4a2a14":f.fx==="cyber"?"#1d2630":"#5c3d22");dirty=true;
}
/* ── 자리 ── */
function keepSpot(i){return [-.9+(i-2)*(DS+.42),KEEPZ];}
var spots=[];
function freeSpots(keep){
  /* 굴려 나온 주사위가 멈출 자리: 굴리는 마당(판 위쪽) 안에서 서로 떨어지게 */
  var out=[],tries=0;
  for(var i=0;i<5;i++){
    if(keep[i]){out.push(null);continue;}
    var p,ok=false;
    while(!ok&&tries++<400){
      p=[-5+Math.random()*8.2,-3.1+Math.random()*4];
      ok=Math.hypot(p[0]-CUP.x,p[1]-CUP.z)>2.1&&out.every(function(q){return !q||Math.hypot(q[0]-p[0],q[1]-p[1])>DS*1.55;});
    }
    out.push(p);
  }
  return out;
}
function homeSpots(){return [[-3.6,-1.4],[-1.7,-.6],[.1,-1.6],[1.9,-.5],[-.8,.9]];}
function placeAll(st,instant){
  for(var i=0;i<5;i++){
    var d=dice[i],held=st.h[i]&&st.r>0&&st.r<3,p=held?keepSpot(i):(spots[i]||homeSpots()[i]);
    d.position.set(p[0],DS/2-.02,p[1]);
    d.quaternion.copy(restQ(st.d[i],d.userData.yaw||0));
    rings[i].visible=!!held&&!!pickCb;rings[i].position.set(p[0],.0,p[1]);
  }
  dirty=true;
}
function anim(ms,step,end){anims.push({t0:performance.now(),ms:ms,step:step,end:end});dirty=true;}
function ease(u){return u*u*(3-2*u);}
function ev(n){if(YV.onEvent)YV.onEvent(n);}
/* 컵을 흔들어 굴림: 들고 흔든 뒤 기울여 쏟고, 주사위가 튀며 정해진 눈으로 멈춤 */
function rollAnim(st,cb){
  var mov=st.m||[1,1,1,1,1],tg=freeSpots(mov.map(function(x){return !x;})),sp=YV.speed;
  ev("shake");
  var c0=cupGrp.position.clone();
  anim(520*sp,function(u){var a=Math.sin(u*Math.PI*7)*(1-u*.3);cupGrp.position.set(c0.x+a*.18,c0.y+Math.sin(u*Math.PI)*.0+Math.min(1,u*4)*1.3,c0.z+Math.cos(u*Math.PI*9)*.12);cupGrp.rotation.z=a*.12;},function(){
    /* 쏟기 */
    anim(260*sp,function(u){cupGrp.rotation.z=ease(u)*1.45;cupGrp.position.y=c0.y+1.3+ease(u)*.5;},function(){
      ev("pour");var left=0;
      for(var i=0;i<5;i++){if(!mov[i])continue;left++;(function(i){
        var d=dice[i],to=tg[i];spots[i]=to;d.userData.yaw=(Math.random()-.5)*1.2;
        var end=restQ(st.d[i],d.userData.yaw),ax=new T.Vector3(Math.random()-.5,Math.random()*.3,Math.random()-.5).normalize(),turns=(2+Math.random()*1.5)*Math.PI*2,q=new T.Quaternion();
        var f=new T.Vector3(CUP.x-1.1,2.4,CUP.z+.2),delay=i*45,ms=(760+Math.random()*220)*sp,hit=false;
        rings[i].visible=false;
        anim(ms+delay,function(u0){
          var u=Math.max(0,(u0*(ms+delay)-delay)/ms),e=1-Math.pow(1-u,2.1),b=Math.abs(Math.sin(u*Math.PI*2.2))*(1-u)*(1-u)*2.4;
          d.position.set(f.x+(to[0]-f.x)*e,DS/2-.02+(f.y-DS/2)*(1-e)*(1-e)+b,f.z+(to[1]-f.z)*e);
          q.setFromAxisAngle(ax,turns*(1-e));d.quaternion.copy(q).multiply(end);
          if(!hit&&u>.35){hit=true;ev("land");}
        },function(){d.position.set(to[0],DS/2-.02,to[1]);d.quaternion.copy(end);if(!--left){ev("settle");}});
      })(i);}
      /* 컵 제자리로 */
      anim(900*sp,function(u){var k=ease(Math.max(0,u*1.6-.6));cupGrp.rotation.z=1.45*(1-k);cupGrp.position.set(c0.x,c0.y+1.8*(1-k),c0.z);},function(){cupGrp.position.copy(c0);cupGrp.rotation.z=0;cb&&cb();});
    });
  });
}
/* 붙잡기 바뀜: 주사위가 앞줄로 가거나 마당으로 돌아감 */
function holdAnim(st){
  for(var i=0;i<5;i++){(function(i){
    var d=dice[i],held=st.h[i]&&st.r>0&&st.r<3,p=held?keepSpot(i):(spots[i]||homeSpots()[i]),f=d.position.clone();
    if(Math.hypot(f.x-p[0],f.z-p[1])<.05){rings[i].visible=!!held&&!!pickCb;return;}
    rings[i].visible=false;
    anim(240*YV.speed,function(u){var k=ease(u);d.position.set(f.x+(p[0]-f.x)*k,DS/2-.02+Math.sin(u*Math.PI)*.8,f.z+(p[1]-f.z)*k);},function(){rings[i].visible=!!held&&!!pickCb;rings[i].position.set(p[0],0,p[1]);dirty=true;});
  })(i);}
  ev("hold");
}
function demo(){spots=homeSpots();cur={d:[6,6,6,6,6].map(function(v,i){return [5,3,6,2,4][i];}),h:[0,0,0,0,0],r:0,n:0};dice.forEach(function(d,i){d.userData.yaw=[.3,-.2,.15,-.35,.1][i];});lastN=-1;placeAll(cur);}
/* ── 카메라: 판 전체가 위아래 띠 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var el=(W>H*1.1?58:66)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3();
  var hw=TW/2+.7,hd=TD/2+.7,pts=[[-hw,0,-hd],[hw,0,-hd],[-hw,0,hd],[hw,0,hd],[CUP.x,2.2,CUP.z]];
  var lo=8,hi=120,i,d,mx,mn,mw;
  function test(d){
    cam.position.set(0,Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    return mw<=.97*(W-pad.right)/W&&mx-mn<=(top-bot)*.97;
  }
  for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,Math.round(pad.right/2),Math.round(off),W,H);cam.updateProjectionMatrix();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));ren.setSize(W,H,false);fit();}
function scr(o,y){var v=new T.Vector3();o.getWorldPosition(v);v.y+=y||0;v.project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function tap(e){
  if(anims.length) return;
  var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(pickCb){
    var best=-1,bd=1e9;dice.forEach(function(d,i){var p=scr(d,.3),q=Math.hypot(p[0]-x,p[1]-y);if(q<bd){bd=q;best=i;}});
    var p0=scr(dice[0],0),p1=scr(dice[1],0),unit=Math.max(30,Math.hypot(p0[0]-p1[0],p0[1]-p1[1])*.45,W*.035);
    if(best>=0&&bd<Math.max(unit,34)){pickCb(best);return;}
  }
  if(rollCb){var c=scr(cupGrp,1);if(Math.hypot(c[0]-x,c[1]-y)<Math.max(60,W*.08))rollCb();}
}
var lastW=0;
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];var u=Math.min(1,(now-a.t0)/a.ms);if(u<0)u=0;a.step(u);if(u>=1)done.push(a);}
  if(anims.length) dirty=true;
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});dirty=true;}
  /* 굴릴 수 있을 때 컵이 천천히 들썩임(번쩍이지 않게). 30번/초만 그림 */
  if(!anims.length&&rollCb&&now-lastW>32){lastW=now;cupGrp.position.y=-.02+(1-Math.cos(now/420))/2*.28;dirty=true;}
  if(dirty){dirty=false;ren.render(scene,cam);YV.frames++;}
}
var YV={
  frames:0,speed:1,onEvent:null,diceLook:diceLook,faceCSS:null,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
      build();layout();cv.addEventListener("pointerdown",tap);window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  busy:function(){return anims.length>0;},
  setPad:function(t,b,r){r=r||0;if(pad.top===t&&pad.bot===b&&pad.right===r)return;pad.top=t;pad.bot=b;pad.right=r;if(ren)layout();},
  /* look = {dice:상품 data 또는 null, felt:상품 data 또는 null} */
  setLook:function(look){LOOK={dice:look&&look.dice||null,felt:look&&look.felt||null};if(ren)applyLook(false);},
  /* 점수판 하나 보이기. key 가 바뀌면(다른 사람 판, 새 판) 바로 놓고, 같은 판에서 굴림 번호가 오르면 굴리는 장면 */
  show:function(st,key,cb){
    if(!ren){if(cb)cb();return;}
    var same=key===lastKey&&cur;
    if(same&&st.n===lastN+1&&st.r>0){cur=JSON.parse(JSON.stringify(st));lastN=st.n;rollAnim(cur,function(){placeAll(cur);cb&&cb();});return;}
    if(same&&st.n===lastN){var hc=cur.h.join()!==st.h.join()||cur.r!==st.r;cur=JSON.parse(JSON.stringify(st));if(hc&&!anims.length)holdAnim(cur);if(cb)cb();return;}
    lastKey=key;lastN=st.n;cur=JSON.parse(JSON.stringify(st));if(!spots.length||!same)spots=freeSpots([0,0,0,0,0]);anims=[];cupGrp.position.set(CUP.x,-.02,CUP.z);cupGrp.rotation.z=0;placeAll(cur);if(cb)cb();
  },
  demo:function(){if(!ren)return;YV.canPick(null);YV.canRoll(null);anims=[];lastKey="";demo();},
  canPick:function(f){pickCb=f||null;if(ren&&cur&&!anims.length){rings.forEach(function(r,i){r.visible=!!pickCb&&!!cur.h[i]&&cur.r>0&&cur.r<3;});}dirty=true;},
  canRoll:function(f){if(!f&&rollCb&&ren&&!anims.length)cupGrp.position.y=-.02;rollCb=f||null;dirty=true;},
  /* 붙잡기를 내 화면에서 먼저 보여 줌(서버 답을 기다리지 않게) */
  localHold:function(h){if(!ren||!cur)return;cur.h=h.slice();holdAnim(cur);},
  dieAt:function(i){return scr(dice[i],.3);},cupAt:function(){return scr(cupGrp,1);},
  state:function(){return {busy:anims.length,cur:cur,pick:!!pickCb,roll:!!rollCb,look:LOOK};}
};
window.YV=YV;
})();
