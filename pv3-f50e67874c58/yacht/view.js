/* 요트 다이스 3D 화면. 점수판 하나(눈·붙잡기·굴린 번호)를 받아 그리기만 합니다(규칙 판단 없음).
   탁자·주사위 판(펠트)·주사위 컵·주사위는 전부 코드로 만든 도형입니다. 판 가운데가 (0,0), 주사위 한 변 = 1.25.
   주사위·펠트 꾸미기는 라운지 상점의 상품(items.kind = dice, felt) 값 그대로 그립니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:120,bot:120,right:0};
var dice=[],rings=[],cup,cupGrp,feltMat,rimMat,anims=[],pickCb=null,rollCb=null,cur=null,lastKey="",C=null,PH=null,world=null,mode="idle",play=null,acc=0,lastT=0,R=[],spots=[],cupPose=null,rattleT=0,landT=0,queued=null;
var K=window.YPHYS,DS=K.DS,TW=K.TW,TD=K.TD,CUP=K.CUP,Y0=-.02,KEEPZ=TD/2+1.5,KEEPY=-.5+DS/2;
var LOOK={dice:null,felt:null},lookKey="",FELT=null,floorM=null,BACKDROP=false;
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function hex(v,d){return typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v)?v:d;}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}

/* ── 주사위 면 그림 ── */
var PIPS={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]};
function diceLook(d){
  d=(d&&window.YDSKIN&&window.YDSKIN.recolor(d))||d||{};var st=(Array.isArray(d.bg)?d.bg:[]).map(function(x){return hex(x,null);}).filter(Boolean);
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
function diceMats(d,f){
  /* 라운지 요트 다이스와 같은 그림·재질(dskin.js). 없으면 아래 간단한 그림 */
  if(window.YDSKIN){try{var M=window.YDSKIN.mats(T,d,f),r=FACE.map(function(n){return M[n];});r.shared=true;return r;}catch(e){}}
  var L=diceLook(d),p=MATP[L.fx]||{roughness:.32,clearcoat:.3};
  return FACE.map(function(n){
    var o={map:faceTex(L,n),roughness:p.roughness,metalness:p.metalness||0,clearcoat:p.clearcoat||0,clearcoatRoughness:.25};
    if(p.emissive){o.emissive=new T.Color(L.bg[0]).lerp(new T.Color("#ffffff"),.2);o.emissiveIntensity=p.emissive;o.emissiveMap=o.map;}
    return new T.MeshPhysicalMaterial(o);
  });
}
/* ── 펠트 그림 ── */
function feltTex(f){
  f=f||{};var a=hex(f.a,"#165a4d"),b=hex(f.b,"#0c3a32"),fx=typeof f.fx==="string"&&f.fx?f.fx:({"#1f3c7a":"navy","#7a1f33":"wine","#4d2a80":"violet"})[String(f.a||"").toLowerCase()]||"",S=1024,c=canvas(S,Math.round(S*TD/TW)),x=c.getContext("2d"),h=c.height,r=rng(11),i;
  var g=x.createRadialGradient(S/2,h/2,40,S/2,h/2,S*.62);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,S,h);
  for(i=0;i<9000;i++){x.fillStyle=r()<.5?"rgba(255,255,255,.035)":"rgba(0,0,0,.05)";x.fillRect(r()*S,r()*h,1.5,1.5);}   /* 천결 */
  if(fx==="stars"||fx==="galaxy"){for(i=0;i<160;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.45)+")";x.beginPath();x.arc(r()*S,r()*h,.7+r()*1.8,0,7);x.fill();}}
  else if(fx==="sakura"){for(i=0;i<60;i++){x.fillStyle="rgba(255,190,215,"+(.25+r()*.35)+")";x.beginPath();x.ellipse(r()*S,r()*h,9,5,r()*3,0,7);x.fill();}}
  else if(fx==="ocean"){x.strokeStyle="rgba(255,255,255,.08)";x.lineWidth=3;for(i=0;i<26;i++){x.beginPath();var y=i*h/26;x.moveTo(0,y);for(var k=0;k<=S;k+=32)x.lineTo(k,y+Math.sin(k/60+i)*6);x.stroke();}}
  else if(fx==="halloween"||fx==="pumpkin"){for(i=0;i<22;i++){x.fillStyle="rgba(255,140,30,.13)";x.beginPath();x.arc(r()*S,r()*h,10+r()*14,0,7);x.fill();}}
  else if(fx==="xmas"){for(i=0;i<90;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.3)+")";x.beginPath();x.arc(r()*S,r()*h,1.5+r()*2.5,0,7);x.fill();}}
  else if(fx==="cyber"){x.strokeStyle="rgba(120,255,240,.12)";x.lineWidth=1.5;for(i=0;i<S;i+=48){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();}for(i=0;i<h;i+=48){x.beginPath();x.moveTo(0,i);x.lineTo(S,i);x.stroke();}}
  else if(fx==="nova"||fx==="bigbang"){var cx=S/2,cy=h/2,R=fx==="nova"?h*.85:h*.95;
    for(i=0;i<(fx==="nova"?26:40);i++){var a0=i/(fx==="nova"?26:40)*6.283+r()*.1,w0=fx==="nova"?.04:.025;x.fillStyle=i%2?"rgba(255,225,170,.13)":"rgba(255,150,190,.08)";if(fx==="bigbang")x.fillStyle=i%2?"rgba(255,236,170,.14)":"rgba(255,170,70,.1)";x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+Math.cos(a0-w0)*R,cy+Math.sin(a0-w0)*R);x.lineTo(cx+Math.cos(a0+w0)*R,cy+Math.sin(a0+w0)*R);x.fill();}
    var cg=x.createRadialGradient(cx,cy,0,cx,cy,h*(fx==="nova"?.26:.18));cg.addColorStop(0,"rgba(255,255,245,.85)");cg.addColorStop(.3,fx==="nova"?"rgba(255,205,120,.45)":"rgba(255,236,170,.6)");cg.addColorStop(.65,fx==="nova"?"rgba(255,95,155,.18)":"rgba(255,160,50,.25)");cg.addColorStop(1,"rgba(255,95,155,0)");x.fillStyle=cg;x.beginPath();x.arc(cx,cy,h*.3,0,7);x.fill();
    x.strokeStyle=fx==="nova"?"rgba(255,205,160,.3)":"rgba(255,240,190,.3)";x.lineWidth=2;x.beginPath();x.ellipse(cx,cy,h*.42,h*.36,0,0,7);x.stroke();
    if(fx==="bigbang")for(i=0;i<40;i++){var a1=r()*6.283,d1=h*(.15+r()*.4);x.fillStyle=["#ffffff","#ffe9a8","#ffc24a","#ff9a2e"][i%4];x.globalAlpha=.55;x.beginPath();x.arc(cx+Math.cos(a1)*d1*1.4,cy+Math.sin(a1)*d1,1.5+r()*2.5,0,7);x.fill();}
    x.globalAlpha=1;for(i=0;i<14;i++){x.fillStyle="rgba(255,255,255,.7)";x.beginPath();x.arc(r()*S,r()*h,1.5,0,7);x.fill();}}
  else if(fx==="blackhole"){var bx=S/2,by=h/2;for(i=0;i<16;i++){x.fillStyle="rgba(255,255,255,"+(.4+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*h,1.2+r(),0,7);x.fill();}
    var hz=x.createRadialGradient(bx,by,h*.12,bx,by,h*.75);hz.addColorStop(0,"rgba(255,140,40,.25)");hz.addColorStop(.4,"rgba(255,100,20,.08)");hz.addColorStop(1,"rgba(255,100,20,0)");x.fillStyle=hz;x.fillRect(0,0,S,h);
    x.save();x.translate(bx,by);x.rotate(-.24);x.scale(1,.3);var cols=["#ffe7b0","#ff9a2e","#b8480c","#ffcf8a","#ff7a1a","#7a2c06"];
    for(i=0;i<36;i++){x.strokeStyle=cols[i%6];x.globalAlpha=.75;x.lineWidth=h*.2;x.beginPath();x.arc(0,0,h*.42,i/36*6.283,(i+1)/36*6.283+.01);x.stroke();}x.restore();x.globalAlpha=1;
    x.fillStyle="#000";x.beginPath();x.arc(bx,by,h*.16,0,7);x.fill();x.strokeStyle="rgba(255,214,150,.85)";x.lineWidth=3;x.stroke();}
  else if(fx==="chart"){x.strokeStyle="rgba(190,230,240,.13)";x.lineWidth=1.5;for(i=0;i<=S;i+=h/4){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();}for(i=0;i<=h;i+=h/4){x.beginPath();x.moveTo(0,i);x.lineTo(S,i);x.stroke();}
    var isl=function(cx2,cy2,rr2){x.beginPath();for(var k=0;k<=12;k++){var a2=k/12*6.283,q2=rr2*(.75+r()*.45);x.lineTo(cx2+Math.cos(a2)*q2*1.4,cy2+Math.sin(a2)*q2);}x.closePath();x.fillStyle="rgba(217,160,90,.2)";x.fill();x.strokeStyle="rgba(240,214,160,.6)";x.lineWidth=2;x.stroke();};
    isl(S*.18,h*.3,h*.09);isl(S*.6,h*.62,h*.07);isl(S*.82,h*.25,h*.06);
    x.setLineDash([12,10]);x.strokeStyle="rgba(255,243,176,.75)";x.lineWidth=3;x.beginPath();x.moveTo(S*.06,h*.84);x.bezierCurveTo(S*.3,h*.5,S*.5,h*.9,S*.7,h*.6);x.bezierCurveTo(S*.8,h*.45,S*.85,h*.4,S*.92,h*.3);x.stroke();x.setLineDash([]);
    x.strokeStyle="rgba(224,83,61,.9)";x.lineWidth=5;x.beginPath();x.moveTo(S*.92-12,h*.3-12);x.lineTo(S*.92+12,h*.3+12);x.moveTo(S*.92+12,h*.3-12);x.lineTo(S*.92-12,h*.3+12);x.stroke();
    var px=S-h*.22,py=h*.78,pr=h*.14;x.strokeStyle="#d9a05a";x.lineWidth=2;x.beginPath();x.arc(px,py,pr,0,7);x.stroke();x.beginPath();x.arc(px,py,pr*.85,0,7);x.stroke();
    x.fillStyle="#e0533d";x.beginPath();x.moveTo(px,py-pr*.8);x.lineTo(px+8,py);x.lineTo(px-8,py);x.fill();x.fillStyle="#efe6cf";x.beginPath();x.moveTo(px,py+pr*.8);x.lineTo(px+8,py);x.lineTo(px-8,py);x.fill();
    x.strokeStyle="rgba(217,160,90,.5)";x.lineWidth=2;rr(x,14,14,S-28,h-28,14);x.stroke();}
  else if(fx==="forest"){var mx=S-h*.2,my=h*.18,mg=x.createRadialGradient(mx,my,0,mx,my,h*.3);mg.addColorStop(0,"rgba(240,236,190,.35)");mg.addColorStop(1,"rgba(160,220,190,0)");x.fillStyle=mg;x.fillRect(0,0,S,h);
    x.fillStyle="#f5f0cc";x.beginPath();x.arc(mx,my,h*.09,0,7);x.fill();
    var trees=function(base,ht,al,sh){x.fillStyle="rgba(6,20,15,"+al+")";x.beginPath();x.moveTo(0,h);for(var k=-1;k<=S/40+1;k++){var tx=k*40+sh,th=ht*(.6+r()*.5);x.lineTo(tx,base);x.lineTo(tx+20,base-th);x.lineTo(tx+40,base);}x.lineTo(S,h);x.closePath();x.fill();};
    trees(h*.82,h*.42,.34,20);trees(h*.95,h*.32,.85,0);
    var ms=x.createLinearGradient(0,h,0,h*.7);ms.addColorStop(0,"rgba(150,210,180,.16)");ms.addColorStop(1,"rgba(150,210,180,0)");x.fillStyle=ms;x.fillRect(0,h*.7,S,h*.3);
    for(i=0;i<14;i++){var fx2=r()*S,fy=h*(.3+r()*.55),fg2=x.createRadialGradient(fx2,fy,0,fx2,fy,9);fg2.addColorStop(0,"rgba(234,255,154,.9)");fg2.addColorStop(1,"rgba(200,255,120,0)");x.fillStyle=fg2;x.fillRect(fx2-9,fy-9,18,18);}}
  else if(fx==="navy"||fx==="wine"||fx==="violet"){x.strokeStyle="rgba(233,241,255,.12)";x.lineWidth=4;x.beginPath();x.arc(S/2,h/2,h*.3,0,7);x.stroke();x.beginPath();x.arc(S/2,h/2,h*.24,0,7);x.stroke();
    var sh2=x.createLinearGradient(0,0,S,h);sh2.addColorStop(.3,"rgba(255,255,255,0)");sh2.addColorStop(.5,"rgba(255,255,255,.05)");sh2.addColorStop(.7,"rgba(255,255,255,0)");x.fillStyle=sh2;x.fillRect(0,0,S,h);}
  if(fx==="gold"){for(i=0;i<9;i++){var gx=S*(.05+r()*.87),gy=h*(.08+r()*.78),gs=6+r()*6;x.fillStyle="rgba(255,233,168,.75)";x.beginPath();x.moveTo(gx,gy-gs);x.lineTo(gx+gs*.2,gy-gs*.2);x.lineTo(gx+gs,gy);x.lineTo(gx+gs*.2,gy+gs*.2);x.lineTo(gx,gy+gs);x.lineTo(gx-gs*.2,gy+gs*.2);x.lineTo(gx-gs,gy);x.lineTo(gx-gs*.2,gy-gs*.2);x.fill();}}
  if(fx==="royal"||fx==="gold"||fx==="velvet"||fx==="jewel"){x.strokeStyle=fx==="jewel"?"rgba(190,230,255,.16)":"rgba(255,215,120,.2)";x.lineWidth=4;rr(x,30,30,S-60,h-60,40);x.stroke();x.lineWidth=1.5;rr(x,46,46,S-92,h-92,30);x.stroke();}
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
  var l=new T.DirectionalLight(0xffe8c8,2.2);l.position.set(-5,15,7);l.castShadow=true;l.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var s=l.shadow.camera;s.left=-10;s.right=10;s.top=9;s.bottom=-9;s.far=40;l.shadow.bias=-.0008;l.shadow.normalBias=.03;scene.add(l);
  floorM=new T.Mesh(new T.PlaneGeometry(80,80),new T.MeshStandardMaterial({map:woodTex(),roughness:.7}));floorM.rotation.x=-Math.PI/2;floorM.position.y=-.5;floorM.receiveShadow=true;scene.add(floorM);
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
  var lane=new T.Mesh(new T.ShapeGeometry(roundRect(DS*5+3.2,DS+.9,.45),6),new T.MeshStandardMaterial({color:"#2b1c12",roughness:.9}));
  lane.rotation.x=-Math.PI/2;lane.position.set(0,-.49,KEEPZ);lane.receiveShadow=true;scene.add(lane);
  for(var li=0;li<5;li++){var sl=new T.Mesh(new T.RingGeometry(.56,.62,4,1,Math.PI/4),new T.MeshBasicMaterial({color:"#c9a14a",transparent:true,opacity:.35,depthWrite:false}));sl.rotation.x=-Math.PI/2;var kp=keepSpot(li);sl.position.set(kp[0],-.48,kp[1]);scene.add(sl);}
  /* 주사위 컵: 나무 통, 놋쇠 띠 두 줄, 안은 어두운 가죽 */
  cupGrp=new T.Group();cup=new T.Group();
  var wood=new T.MeshStandardMaterial({color:"#7a4a26",roughness:.55}),brass=new T.MeshStandardMaterial({color:"#c9a14a",roughness:.35,metalness:.6}),inner=new T.MeshStandardMaterial({color:"#2a1a12",roughness:.9,side:T.BackSide});
  var RO=K.CUPRO,RI=K.CUPR,HH=K.CUPH;
  var prof=[[0,0],[RO-.04,0],[RO,.05],[RO+.05,HH],[RI+.02,HH],[RI,HH-.06],[RI,.14],[0,.14]].map(function(p){return new T.Vector2(p[0],p[1]);});
  var body=new T.Mesh(new T.LatheGeometry(prof,40),wood);body.castShadow=true;body.receiveShadow=true;
  var lin=new T.Mesh(new T.CylinderGeometry(RI-.005,RI-.005,HH-.2,36,1,true),inner);lin.position.y=.14+(HH-.2)/2;
  var bot=new T.Mesh(new T.CircleGeometry(RI-.005,36),new T.MeshStandardMaterial({color:"#2a1a12",roughness:.95}));bot.rotation.x=-Math.PI/2;bot.position.y=.145;bot.receiveShadow=true;
  [.42,HH-.4].forEach(function(y){var b=new T.Mesh(new T.TorusGeometry(RO+.02+y/HH*.05,.06,8,40),brass);b.rotation.x=Math.PI/2;b.position.y=y;cup.add(b);});
  cup.add(body,lin,bot);cupGrp.add(cup);scene.add(cupGrp);
  var geo=dieGeo(),mats=diceMats(null);
  for(i=0;i<5;i++){
    var m=new T.Mesh(geo,mats);m.scale.setScalar(DS);m.castShadow=true;scene.add(m);dice.push(m);R.push(new T.Quaternion());
    var ring=new T.Mesh(new T.RingGeometry(.74,.86,40),new T.MeshBasicMaterial({color:"#f2c46b",transparent:true,opacity:.7,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);rings.push(ring);
  }
  applyLook(true);demo();
}
function applyLook(force){
  var k=JSON.stringify(LOOK);if(!force&&k===lookKey)return;lookKey=k;
  var m=diceMats(LOOK.dice,LOOK.felt),old=dice[0].material;dice.forEach(function(d){d.material=m;});
  if(Array.isArray(old)&&old!==m&&!old.shared)old.forEach(function(x){if(x.map)x.map.dispose();x.dispose();});
  if(FELT){FELT.dispose();FELT=null;}else if(feltMat.map)feltMat.map.dispose();
  if(window.YFELT){FELT=window.YFELT.make(T,LOOK.felt);feltMat.map=FELT.tex;rimMat.color.set(FELT.rim);}
  else{feltMat.map=feltTex(LOOK.felt);var f=LOOK.felt||{};rimMat.color.set(f.fx==="royal"||f.fx==="gold"?"#4a2a14":f.fx==="cyber"?"#1d2630":"#5c3d22");}
  feltMat.needsUpdate=true;fxSync();dirty=true;
}
/* ── 자리 ── */
function keepSpot(i){return [(i-2)*(DS+.62),KEEPZ];}
function V3(a){return new T.Vector3(a[0],a[1],a[2]);}
function poseQ(p){return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),p.a).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),p.b));}
function setCup(p){cupPose=p;cupGrp.position.set(p.x,p.y+Y0,p.z);cupGrp.quaternion.copy(poseQ(p));dirty=true;}
/* 컵 안 k 번째 자리(세상 좌표, 물리 기준) */
function slotAt(p,k){var l=K.SLOT[k],v=new T.Vector3(l[0],l[1],l[2]).applyQuaternion(poseQ(p));return [v.x+p.x,v.y+p.y,v.z+p.z];}
function inLie(v){var q=poseQ(K.LIE).invert(),l=new T.Vector3(v[0]-K.LIE.x,v[1]-K.LIE.y,v[2]-K.LIE.z).applyQuaternion(q);return Math.hypot(l.x,l.z)<K.CUPRO+.75&&l.y>-.75&&l.y<K.CUPH+.75;}
/* 판 위 빈자리(누운 컵과 다른 주사위를 피해서) */
function freeSpot(taken){
  for(var t=0;t<300;t++){
    var p=[-TW/2+1+Math.random()*(TW-2),.5,-TD/2+1+Math.random()*(TD-2)];
    if(inLie(p))continue;
    if(taken.every(function(q){return Math.hypot(q[0]-p[0],q[2]-p[2])>DS*1.6;}))return p;
  }
  return [-3+Math.random(),.5,0];
}
function yawQ(n,yaw){return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw).multiply(upQuat(n));}
/* 멈춘 상태의 주사위 자리·방향 계산 */
function restLayout(st){
  var out=[],taken=[],i;
  var pose=st.r>0?K.LIE:K.REST;
  for(i=0;i<5;i++){
    var held=st.r>0&&st.h[i];
    if(held){var k=keepSpot(i);out.push({p:[k[0],KEEPY-Y0,k[1]],q:yawQ(st.d[i],0),held:1});continue;}
    if(st.r===0){out.push({p:slotAt(pose,i),q:yawQ(st.d[i],K.SLOT[i][3]),cup:1});continue;}
    var sp=spots[i];
    if(!sp||!sp.ok||sp.v!==st.d[i]){var p=freeSpot(taken.concat(spots.filter(function(x,j){return x&&j!==i&&!st.h[j];}).map(function(x){return x.p;})));sp=spots[i]={p:p,q:yawQ(st.d[i],(Math.random()-.5)*1.4),ok:1,v:st.d[i]};}
    taken.push(sp.p);out.push({p:sp.p,q:sp.q.clone()});
  }
  return {cup:pose,d:out};
}
function putDie(i,p,q){dice[i].position.set(p[0],p[1]+Y0,p[2]);dice[i].quaternion.copy(q);}
function ringsOn(){
  for(var i=0;i<5;i++){var held=cur&&cur.r>0&&cur.r<3&&cur.h[i]&&!cur.sh;rings[i].visible=!!held&&!!pickCb&&mode==="idle"&&!anims.length;var k=keepSpot(i);rings[i].position.set(k[0],-.48,k[1]);}
  dirty=true;
}
function placeAll(st){
  var L=restLayout(st);setCup(L.cup);
  for(var i=0;i<5;i++){putDie(i,L.d[i].p,L.d[i].q);R[i].identity();}
  ringsOn();
}
function anim(ms,step,end){var a={t0:performance.now(),ms:Math.max(1,ms),step:step,end:end};anims.push(a);dirty=true;return a;}
function ease(u){return u*u*(3-2*u);}
function ev(n){if(YV.onEvent)YV.onEvent(n);}
function stopWorld(){if(world)world.clear();mode="idle";play=null;queued=null;}
/* 주사위 여럿을 지금 자리에서 목표로 옮김(hop: 띄우는 높이) */
function moveDice(list,ms,hop,delay){
  list.forEach(function(m){
    var d=dice[m.i],f=[d.position.x,d.position.y-Y0,d.position.z],fq=d.quaternion.clone(),dl=(delay||0)*(m.k||0);
    anim(ms+dl,function(u0){var u=Math.max(0,Math.min(1,(u0*(ms+dl)-dl)/ms)),e=ease(u),to=typeof m.to==="function"?m.to():m.to;
      d.position.set(f[0]+(to[0]-f[0])*e,f[1]+(to[1]-f[1])*e+Math.sin(u*Math.PI)*hop+Y0,f[2]+(to[2]-f[2])*e);
      d.quaternion.copy(fq).slerp(m.q,e);},null);
  });
}
/* 흔들기 시작: 컵을 들어 올리고 굴릴 주사위를 컵에 담음 → 그다음부터는 물리로 흔듦 */
function startShake(st,then){
  stopWorld();anims=[];mode="toShake";
  var from=cupPose||K.REST,ms=420*YV.speed,mov=[],k=0,i;
  for(i=0;i<5;i++){if(st.r>0&&st.h[i])continue;mov.push(i);}
  rings.forEach(function(r){r.visible=false;});
  var lift=st.r===0;
  var list=mov.map(function(i,k){return {i:i,k:k,q:dice[i].quaternion.clone(),to:null};});
  anim(ms,function(u){setCup(K.lerpPose(from,K.SHK,ease(u)));},null);
  list.forEach(function(m){
    var d=dice[m.i],f=[d.position.x,d.position.y-Y0,d.position.z],fq=d.quaternion.clone(),k=m.k;
    anim(ms,function(u){
      var cp=K.lerpPose(from,K.SHK,ease(u)),to=slotAt(cp,k);
      if(lift){d.position.set(to[0],to[1]+Y0,to[2]);return;}
      var e=ease(Math.min(1,u*1.15));d.position.set(f[0]+(to[0]-f[0])*e,f[1]+(to[1]-f[1])*e+Math.sin(Math.min(1,u*1.15)*Math.PI)*2.4+Y0,f[2]+(to[2]-f[2])*e);
    },null);
  });
  anim(ms,function(){},function(){
    world.fill(list.map(function(m){var q=dice[m.i].quaternion;return {i:m.i,q:[q.x,q.y,q.z,q.w]};}));
    list.forEach(function(m){R[m.i].identity();});
    mode="shake";acc=0;lastT=performance.now();ev("shake");
    if(queued){var q=queued;queued=null;cur=copy(q.st);throwStart(q.st.d.slice(),q.cb);return;}
    if(then)then();
  });
}
/* 흔들기 취소: 컵과 주사위가 흔들기 전 자리로 */
function cancelShake(st){
  if(play&&play.snap){world.restore(play.snap);}
  play=null;anims=[];
  var L=restLayout(st),from=cupPose,ms=380*YV.speed;
  if(world)world.clear();mode="idle";
  anim(ms,function(u){setCup(K.lerpPose(from,L.cup,ease(u)));},null);
  moveDice(L.d.map(function(t,i){return {i:i,to:t.p,q:t.q};}).filter(function(m){return !(st.r>0&&st.h[m.i]);}),ms,st.r>0?1.6:0,0);
  anim(ms,function(){},function(){placeAll(st);});
}
/* 던지기: 지금 흔드는 상태에서 끝까지 계산해 두고 틀기 시작. vals 가 아직 없으면(내가 누름, 답 기다림) 쏟기 직전에 멈춰 기다림 */
function throwStart(vals,cb){
  if(mode!=="shake"){if(cb)cb();return;}
  var snap=world.snap(),rec=world.record(5);
  play={rec:rec,t:0,vals:vals||null,cb:cb||null,snap:snap,wait:0,hitI:0,pour:false,R0:R.map(function(q){return q.clone();}),R1:null,bt0:0};
  if(vals)mapFaces();
  mode="throw";lastT=performance.now();
}
function mapFaces(){
  var rec=play.rec,n=rec.n,f=rec.F-1;
  for(var k=0;k<n;k++){
    var i=rec.idx[k],o=(f*n+k)*7,j=K.upAxis([rec.D[o+3],rec.D[o+4],rec.D[o+5],rec.D[o+6]]);
    var nj=AX[j],nv=AX[FACE.indexOf(play.vals[i])];
    play.R1=play.R1||[];play.R1[i]=new T.Quaternion().setFromUnitVectors(nv,nj);
  }
  play.bt0=play.t;
}
var AX=null;
function playFrame(now){
  var dt=Math.max(0,Math.min(.25,(now-lastT)/1000));lastT=Math.max(lastT,now);
  var rec=play.rec;
  if(!play.vals&&play.t+dt/YV.speed>.3){play.wait+=dt;if(play.wait>4){abortThrow();return;}}
  else play.t+=dt/YV.speed;
  var f=Math.min(rec.F-1,Math.floor(play.t/K.DT)),n=rec.n,q=new T.Quaternion();
  /* 정해진 눈으로 바꿔 그리는 회전은 컵 안에서 구르는 동안 조금씩 더해 줌(눈이 한 번에 바뀌어 보이지 않게) */
  if(play.R1){var bu=Math.min(1,(play.t-play.bt0)/.2);for(var r=0;r<n;r++){var ri=rec.idx[r];R[ri].copy(play.R0[ri]).slerp(play.R1[ri],bu);}}
  for(var k=0;k<n;k++){var i=rec.idx[k],o=(f*n+k)*7;dice[i].position.set(rec.D[o],rec.D[o+1]+Y0,rec.D[o+2]);q.set(rec.D[o+3],rec.D[o+4],rec.D[o+5],rec.D[o+6]);dice[i].quaternion.copy(q).multiply(R[i]);}
  var po=f*5;setCup({x:rec.P[po],y:rec.P[po+1],z:rec.P[po+2],a:rec.P[po+3],b:rec.P[po+4]});
  if(!play.pour&&play.t>K.PUSH_AT){play.pour=true;ev("pour");}
  while(play.hitI<rec.hit.length&&rec.hit[play.hitI]<=f){play.hitI++;if(now-landT>110){landT=now;ev("land");}}
  dirty=true;
  fxTrailStep(now);
  if(f>=rec.F-1)endThrow();
}
/* ── 주사위 효과(dfx.js): 3D 위치를 화면 좌표로 바꿔 넘김 ── */
var fxw=null,fxPrev={},fxT=0;
function fxOn(){var d=LOOK.dice;return fxw&&window.YDFX&&d&&window.YDFX.has(d.fx)?d.fx:null;}
function dScr(i){var v=dice[i].position.clone().project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function dUnit(){var a=new T.Vector3(0,.5+Y0,0).project(cam),b=new T.Vector3(DS,.5+Y0,0).project(cam);return Math.max(12,Math.abs(b.x-a.x)/2*W);}
function fxAuraEls(){
  if(mode!=="idle"||anims.length)return [];
  var u=dUnit(),out=[];dice.forEach(function(d,i){var ps=d.position;if(world&&world.inCup(cupPose||K.REST,[ps.x,ps.y-Y0,ps.z]))return;var p=dScr(i);out.push( {isConnected:true,style:{visibility:""},parentNode:fxw,offsetLeft:p[0],offsetTop:p[1],offsetWidth:u});});return out;
}
function fxSync(){var fx=fxOn();if(!fxw||!window.YDFX)return;if(fx)window.YDFX.aura(fxw,fx,fxAuraEls);else window.YDFX.stop(fxw);}
function fxTrailStep(now){
  var fx=fxOn();if(!fx||!play)return;var dt=fxT?(now-fxT)/1000:0;fxT=now;if(dt<=0||dt>.2)return;
  var rec=play.rec,u=dUnit();
  for(var k=0;k<rec.n;k++){var i=rec.idx[k],ps=dice[i].position;
    if(world&&cupPose&&world.inCup(cupPose,[ps.x,ps.y-Y0,ps.z])){fxPrev[i]=null;continue;}
    var p=dScr(i),o=fxPrev[i];fxPrev[i]=p;if(o)window.YDFX.trail(fxw,fx,"d"+i,p[0],p[1],o[0],o[1],dt,u);}
}
function fxLandAll(idx){var fx=fxOn();fxPrev={};fxT=0;if(!fx)return;var u=dUnit();idx.forEach(function(i){var p=dScr(i);window.YDFX.burst(fxw,fx,p[0],p[1],u);});}
function abortThrow(){
  /* 답이 오지 않음: 흔들던 상태로 되돌림 */
  var s=play.snap;play=null;world.restore(s);mode="shake";lastT=performance.now();
}
function endThrow(){
  var p=play,rec=p.rec,n=rec.n,taken=[],fix=[];play=null;mode="idle";if(world)world.clear();
  var i,k;
  for(i=0;i<5;i++)if(cur.r>0&&cur.h[i]){}
  for(k=0;k<n;k++){
    i=rec.idx[k];var d=dice[i],pp=[d.position.x,d.position.y-Y0,d.position.z],q=d.quaternion.clone();
    var up=new T.Vector3(0,1,0),best=null,bd=-2;AX.forEach(function(a){var w=a.clone().applyQuaternion(q),dd=w.dot(up);if(dd>bd){bd=dd;best=w;}});
    var bad=bd<.985||pp[1]>.62||inLie(pp)||taken.some(function(t){return Math.hypot(t[0]-pp[0],t[2]-pp[2])<DS*1.05;});
    if(bad){
      var fq=new T.Quaternion().setFromUnitVectors(best,up).multiply(q);
      var np=pp[1]>.62||inLie(pp)||taken.some(function(t){return Math.hypot(t[0]-pp[0],t[2]-pp[2])<DS*1.05;})?freeSpot(taken):[pp[0],.5,pp[2]];
      fix.push({i:i,to:np,q:fq});spots[i]={p:np,q:fq,ok:1,v:cur.d[i]};taken.push(np);
    }else{spots[i]={p:[pp[0],.5,pp[2]],q:q,ok:1,v:cur.d[i]};taken.push(pp);}
  }
  var landed=[];for(k=0;k<n;k++)landed.push(rec.idx[k]);
  var done=function(){placeAll(cur);fxLandAll(landed);ev("settle");if(p.cb)p.cb();};
  if(fix.length){moveDice(fix,300*YV.speed,.9,0);anim(300*YV.speed,function(){},done);}else done();
}
/* 붙잡기 바뀜: 주사위가 앞쪽 칸으로 가거나 판 위 제자리로 돌아감 */
var holdLater=0;
function holdAnim(st){
  var L=restLayout(st),list=[];
  for(var i=0;i<5;i++){var d=dice[i],t=L.d[i];if(Math.hypot(d.position.x-t.p[0],d.position.z-t.p[2])<.05)continue;list.push({i:i,to:t.p,q:t.q});}
  rings.forEach(function(r){r.visible=false;});
  if(!list.length){ringsOn();return;}
  var n0=anims.length;moveDice(list,150*YV.speed,1.1,0);anim(150*YV.speed,function(){},function(){placeAll(st);});
  for(i=n0;i<anims.length;i++)anims[i].hold=1;
  ev("hold");
}
/* 고정/해제 움직임만 도는 중(짧음): 이때도 다른 주사위를 누를 수 있어야 함 */
function holdOnly(){return anims.length>0&&anims.every(function(a){return a.hold;});}
function finishHold(){if(!holdOnly())return;anims=[];holdLater=0;if(cur)placeAll(cur);dirty=true;}
/* 점수를 적음: 컵을 세우고 주사위를 모두 컵에 담음 */
function gather(st,cb){
  stopWorld();anims=[];
  var from=cupPose||K.LIE,ms=300*YV.speed;
  rings.forEach(function(r){r.visible=false;});
  anim(ms,function(u){setCup(K.lerpPose(from,K.REST,ease(u)));},null);
  var L=restLayout(st);
  var list=L.d.map(function(t,i){return {i:i,k:i,to:t.p,q:t.q};});
  anim(ms*.6,function(){},function(){moveDice(list,ms*1.3,2.6,50);anim(ms*1.3+260,function(){},function(){placeAll(st);if(cb)cb();});});
}
function demo(){
  stopWorld();anims=[];cur={d:[5,3,6,2,4],h:[0,0,0,0,0],r:1,n:0,k:0,sh:0};
  var P=[[-3.8,-1.6],[-1.6,-.4],[.3,-2.1],[1.9,-.2],[-.6,1.6]],Y=[.3,-.2,.15,-.35,.1];
  spots=P.map(function(p,i){return {p:[p[0],.5,p[1]],q:yawQ(cur.d[i],Y[i]),ok:1,v:cur.d[i]};});
  placeAll(cur);
}
/* ── 카메라: 판 전체가 위아래 띠 사이에 다 들어오게 ── */
var MAXW=900;
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var el=(W>H*1.1?58:66)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3();
  var hw=TW/2+.7,hd=TD/2+.7,pts=[[-hw,0,-hd],[hw,0,-hd],[-hw,-.5,KEEPZ+.9],[hw,-.5,KEEPZ+.9],[K.SHK.x,K.SHK.y+K.CUPH+.3,K.SHK.z],[2,2.6,K.CUP.z]];
  var lo=8,hi=120,i,d,mx,mn,mw;
  function test(d){
    cam.position.set(0,Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    /* 큰 PC 화면에서 판이 지나치게 커지지 않게(주사위 사이 마우스 거리가 길어짐): 판 너비 최대 MAXW px */
    return mw<=Math.min(.97*(W-pad.right)/W,MAXW/W)&&mx-mn<=(top-bot)*.97;
  }
  for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,Math.round(pad.right/2),Math.round(off),W,H);cam.updateProjectionMatrix();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();}
function scr(o,y){var v=new T.Vector3();o.getWorldPosition(v);v.y+=y||0;v.project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function cupScr(){var p=cupPose||K.REST,l=new T.Vector3(0,K.CUPH*.5,0).applyQuaternion(poseQ(p)),v=new T.Vector3(p.x+l.x,p.y+l.y+Y0,p.z+l.z).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];}
function tap(e){
  var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  /* 주사위를 먼저 봄: 모바일에서는 컵 누르는 범위가 판 오른쪽 주사위까지 덮어서, 주사위를 눌렀는데 흔들기가 되던 문제 */
  if(pickCb&&mode==="idle"&&(!anims.length||holdOnly())){
    /* 움직이는 중인 주사위는 지금 자리와 가는 자리 둘 다로 맞춤 */
    var L=cur?restLayout(cur):null,best=-1,bd=1e9;
    dice.forEach(function(d,i){var p=scr(d,.3),q=Math.hypot(p[0]-x,p[1]-y);
      if(L&&anims.length){var t=L.d[i].p,v=new T.Vector3(t[0],t[1]+Y0+.3,t[2]).project(cam);q=Math.min(q,Math.hypot((v.x+1)/2*W-x,(1-v.y)/2*H-y));}
      if(q<bd){bd=q;best=i;}});
    var a=scr(dice[0],0),b=new T.Vector3(dice[0].position.x+DS,dice[0].position.y,dice[0].position.z).project(cam),unit=Math.abs((b.x+1)/2*W-a[0]);
    var cd=rollCb?Math.hypot(cupScr()[0]-x,cupScr()[1]-y):1e9;
    if(best>=0&&bd<Math.max(unit*1.3,34)&&bd<=cd){if(e.cancelable)e.preventDefault();pickCb(best);return;}
  }
  if(rollCb&&(mode==="shake"||mode==="idle")&&(!anims.length||holdOnly())){var c=cupScr(),rad=Math.max(56,W*.09);if(Math.hypot(c[0]-x,c[1]-y)<rad){rollCb();return;}}
}
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];var u=Math.min(1,(now-a.t0)/a.ms);if(u<0)u=0;a.step(u);if(u>=1)done.push(a);}
  if(anims.length) dirty=true;
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});dirty=true;}
  if(holdLater&&!anims.length){holdLater=0;if(cur&&mode==="idle")holdAnim(cur);}   /* 움직이는 동안 또 누른 고정/해제 */
  if(mode==="shake"&&world){
    var dt=Math.max(0,Math.min(.1,(now-lastT)/1000));lastT=Math.max(lastT,now);acc+=dt/YV.speed;var steps=0,hits=0;
    while(acc>=K.DT&&steps<4){hits+=world.shakeStep(K.DT);acc-=K.DT;steps++;}
    if(steps>=4)acc=0;
    world.dice.forEach(function(d){var b=d.b;dice[d.i].position.set(b.position.x,b.position.y+Y0,b.position.z);dice[d.i].quaternion.set(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w).multiply(R[d.i]);});
    var p=world.pose;setCup(p);
    if(hits&&now-rattleT>110){rattleT=now;ev("rattle");}
  }else if(mode==="throw"&&play) playFrame(now);
  if(FELT&&FELT.anim&&!document.hidden&&FELT.tick(now/1000))dirty=true;
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);YV.frames++;}
}
function copy(st){var c=JSON.parse(JSON.stringify(st));c.sh=c.sh?1:0;return c;}
var YV={
  frames:0,speed:1,onEvent:null,diceLook:diceLook,faceCSS:null,
  init:function(el){
    cv=el;
    return Promise.all([import("three"),import("cannon-es")]).then(function(m){
      T=m[0];C=m[1];YV.T=T;PH=K.make(C);world=PH.World();YV.C=C;YV.PH=PH;
      AX=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(function(a){return new T.Vector3(a[0],a[1],a[2]);});
      ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,alpha:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      fxw=document.createElement("div");fxw.id="fxw";fxw.style.cssText="position:fixed;inset:0;pointer-events:none;overflow:hidden";cv.parentNode.insertBefore(fxw,cv.nextSibling);
      build();layout();if(BACKDROP)YV.setBackdrop(true);cv.addEventListener("pointerdown",tap);window.addEventListener("resize",layout);requestAnimationFrame(frame);
      if(YV.onReady)YV.onReady();
    });
  },
  ready:function(){return !!ren;},
  /* 다음 상태를 받을 수 없는 동안(움직이는 중). 내가 던지고 답을 기다리는 동안은 받아야 하므로 아님 */
  busy:function(){return (anims.length>0&&!holdOnly())||mode==="toShake"||(mode==="throw"&&!!play&&!!play.vals);},
  shaking:function(){return mode==="shake"||mode==="toShake"||(mode==="throw"&&!!play&&!play.vals);},
  setPad:function(t,b,r){r=r||0;if(pad.top===t&&pad.bot===b&&pad.right===r)return;pad.top=t;pad.bot=b;pad.right=r;if(ren)layout();},
  /* 라운지 장면 테마: 나무 바닥을 걷고 뒤의 장면이 보이게 */
  setBackdrop:function(on){BACKDROP=!!on;if(!ren){return;}floorM.visible=!on;scene.background=on?null:new T.Color("#21170f");ren.setClearColor(0x000000,on?0:1);dirty=true;},
  setLook:function(look){LOOK={dice:look&&look.dice||null,felt:look&&look.felt||null};if(ren)applyLook(false);},
  /* 점수판 하나 보이기. key 가 바뀌면(다른 사람 판, 새 판) 바로 놓음. 같은 판이면 흔들기·던지기·취소·붙잡기·점수 적기를 장면으로 */
  show:function(st,key,cb){
    if(!ren){if(cb)cb();return;}
    var same=key===lastKey&&cur;
    if(!same){
      lastKey=key;stopWorld();anims=[];spots=[];cur=copy(st);
      if(cur.sh){var c0=copy(st);c0.sh=0;placeAll(c0);startShake(cur);}else placeAll(cur);
      if(cb)cb();return;
    }
    if(st.n===cur.n+1&&st.r>0){
      if(mode==="toShake"){queued={st:st,cb:cb};return;}
      var was=cur;cur=copy(st);
      if(play&&!play.vals){play.vals=st.d.slice();play.cb=cb;mapFaces();return;}
      if(mode==="shake"){throwStart(st.d.slice(),cb);return;}
      var go=function(){var t=0;var w=function(){t++;if(t<18){requestAnimationFrame(w);return;}throwStart(cur.d.slice(),cb);};requestAnimationFrame(w);};
      var c1=copy(was);c1.sh=1;startShake(c1,go);return;
    }
    if(st.n===cur.n&&st.k===cur.k){
      if(st.sh&&!cur.sh){cur=copy(st);if(mode!=="shake"&&mode!=="toShake")startShake(cur);if(cb)cb();return;}
      if(!st.sh&&cur.sh){cur=copy(st);if(mode==="shake"||mode==="toShake"||(mode==="throw"&&play&&!play.vals))cancelShake(cur);if(cb)cb();return;}
      var hc=cur.h.join()!==st.h.join()||cur.r!==st.r;cur=copy(st);
      if(hc&&mode==="idle"){if(!anims.length)holdAnim(cur);else holdLater=1;}else ringsOn();
      if(cb)cb();return;
    }
    if(st.k===cur.k+1&&st.r===0&&!st.sh&&mode==="idle"){cur=copy(st);gather(cur,cb);return;}
    stopWorld();anims=[];cur=copy(st);
    if(cur.sh){var c2=copy(st);c2.sh=0;placeAll(c2);startShake(cur);}else placeAll(cur);
    if(cb)cb();
  },
  /* 내 화면에서 먼저 보여 주기(방장 답을 기다리지 않게) */
  shakeLocal:function(){finishHold();if(!ren||!cur||cur.sh||mode!=="idle"||anims.length)return false;cur.sh=1;startShake(cur);return true;},
  cancelLocal:function(){if(!ren||!cur||!cur.sh||mode==="throw")return false;cur.sh=0;cancelShake(cur);return true;},
  throwLocal:function(){if(!ren||mode!=="shake")return false;throwStart(null,null);return true;},
  localHold:function(h){if(!ren||!cur||mode!=="idle")return;cur.h=h.slice();if(!anims.length)holdAnim(cur);else holdLater=1;},
  demo:function(){if(!ren)return;YV.canPick(null);YV.canRoll(null);lastKey="";demo();},
  canPick:function(f){pickCb=f||null;if(ren&&cur&&!anims.length&&mode==="idle")ringsOn();dirty=true;},
  holdOnly:function(){return holdOnly();},
  canRoll:function(f){rollCb=f||null;dirty=true;},
  dieAt:function(i){return scr(dice[i],.3);},
  /* 시험용: 화면에 보이는 각 주사위의 윗면 눈 */
  topFaces:function(){return dice.map(function(d){var up=new T.Vector3(0,1,0),b=-1,bd=-2;AX.forEach(function(a,k){var w=a.clone().applyQuaternion(d.quaternion);if(w.y>bd){bd=w.y;b=k;}});return FACE[b];});},cupAt:function(){return cupScr();},
  state:function(){return {busy:anims.length,mode:mode,cur:cur,pick:!!pickCb,roll:!!rollCb,look:LOOK,pending:!!(play&&!play.vals)};}
};
window.YV=YV;
})();
