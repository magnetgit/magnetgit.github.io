/* 산 테마를 모든 3D 게임에 입히는 공통 층(시안, 미리보기판 전용).
   게임 코드는 건드리지 않습니다. three.js 의 그리기 함수에 끼어들어 게임의 3D 장면(scene)을 알아낸 뒤,
   테마 묶음(그룹) 하나만 장면에 더합니다: 하늘, 판 바깥 바닥, 판 바깥 소품, 떠다니는 효과, 은은한 빛.
   - 카드·공·돌·판 같은 게임 물건과 게임이 만든 물체는 하나도 바꾸지 않습니다(바닥은 게임 바닥 위에 한 겹 덧그림).
   - 산 사람 자기 화면에서만 보입니다: 로그인한 사람의 장착 테마(profiles.eq_theme)를 읽습니다.
     미리보기에서는 주소에 ?theme=sakura / winter / cave 를 붙여 사지 않고 볼 수 있고, ?theme=off 로 끕니다.
   - 쉬는 화면에서 다시 그리지 않는 게임도 효과가 움직이도록, 게임이 한동안 안 그리면 마지막 장면을 초당 30장 이하로 다시 그립니다.
     휴대폰 절전(움직임 줄이기)을 켠 사람은 움직이지 않는 한 장만 보입니다. 탭을 숨기면 멈춥니다.
   - 번쩍이는 효과는 없습니다. 빛은 4초 이상에 걸쳐 천천히만 바뀝니다.
   쓰는 법: g3kit/gpu.js 가 이 파일을 불러옵니다(골프는 페이지에서 직접). window.G3TH3D.set("winter") 로 바로 바꿀 수 있습니다. */
(function(){
"use strict";
if(window.G3TH3D) return;
var N=window.G3NET||{},Q=N.Q||new URLSearchParams(location.search),PV=!!N.PV;
var GAME=(location.pathname.match(/\/([a-z0-9]+)\/(?:index\.html)?$/)||[])[1]||"";
if(GAME==="yacht") return;   /* 요트는 자기 테마 배경(theme.js)을 이미 씀 */
var RM=false;try{RM=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
var GPU=window.G3GPU||{soft:false};
var MOB=Math.min(innerWidth,innerHeight)<600||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);

/* 게임별 손질: back = 3D 가 카드 놀이 뒤 탁자 배경뿐인 게임(바닥 대신 탁자 가장자리 장식), ground=false 바닥을 덮지 않음,
   props=false 소품 없음, sky=false 게임 하늘 유지, avoid = 소품이 가리면 안 되는 HTML 영역(선택자), fx = 효과 양 배율 */
var PROF={
  golf:{ground:false,props:false,sky:false,fx:.8},
  freecell:{back:true,avoid:"#board,.fc-board,#tab,#tableau,#cols"},
  spider:{back:true,avoid:"#board,#tab,#tableau,#cols"},
  mines:{back:true,avoid:"#board,#grid,.mn-grid"},
  quiz:{back:true,avoid:"#qBox,#q,.qz-card"},
  bowling:{fx:.7},curling:{fx:.7},darts:{ground:false}
};
var PF=PROF[GAME]||{};

/* ── 테마 정의 ── 색은 sRGB 글자. sky: 위·가운데·지평선, hz 는 바닥이 멀어지며 녹아드는 색 */
var THEMES={
  sakura:{n:"벚꽃 바람",sky:["#9fd3ff","#ffe1ec","#fff3e6"],hz:"#f6e4e4",sun:[.55,.35,"#fff6d8"],stars:0,
    hemi:["#ffd6e6","#a7d89a",.30],fx:{kind:"petal",n:150,col:["#ffc2d8","#ffd9e6","#ffb0cb"],fall:1,sp:.55},
    props:[["tree",3],["lantern",1],["bush",2]]},
  winter:{n:"겨울 눈밤",sky:["#070d24","#17285a","#3b5288"],hz:"#2c3d6a",moon:[.62,.42,"#fff7e0"],stars:1,
    hemi:["#a9c1ff","#ffffff",.26],fx:{kind:"snow",n:190,col:["#ffffff","#e8f0ff"],fall:1,sp:.32},
    props:[["pine",3],["snowman",1],["lamp",1]]},
  cave:{n:"수정 동굴",sky:["#05030c","#120a26","#1d1238"],hz:"#160f2a",stars:.5,
    hemi:["#8a6bff","#25d7c7",.30],fx:{kind:"mote",n:110,col:["#7ef5e6","#c6a8ff","#9fdcff"],fall:-1,sp:.16},
    props:[["crystal",3],["spire",2],["crystal2",1]]}
};
var S={inR:0,key:"",T:null,on:false,main:null,seq:[],fid:0,recFid:-1,seqRen:null,lastGame:0,lastRep:0,rep:false,t0:performance.now(),
  cache:{},lay:{at:0,sig:""},stat:{reps:0,upd:0,updMs:0}};

/* ───────── 작은 도구 ───────── */
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function cvs(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function col(T,s){return new T.Color(s);}
function noRay(o){o.traverse(function(m){m.raycast=function(){};});return o;}

/* 여러 도형을 정점 색을 가진 한 도형으로 합치기(소품 하나 = 그리기 1~2번) */
function merge(T,parts){
  var pos=[],nor=[],cl=[];
  parts.forEach(function(p){
    var g=p.g.index?p.g.toNonIndexed():p.g.clone();g.applyMatrix4(p.m);
    var a=g.attributes.position,n=g.attributes.normal,c=new T.Color(p.c),i;
    for(i=0;i<a.count;i++){pos.push(a.getX(i),a.getY(i),a.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));cl.push(c.r,c.g,c.b);}
  });
  var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(pos,3));o.setAttribute("normal",new T.Float32BufferAttribute(nor,3));o.setAttribute("color",new T.Float32BufferAttribute(cl,3));
  o.computeBoundingBox();o.computeBoundingSphere();return o;
}
function M(T,x,y,z,sx,sy,sz,ry,rx,rz){var m=new T.Matrix4(),q=new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0));m.compose(new T.Vector3(x,y,z),q,new T.Vector3(sx,sy==null?sx:sy,sz==null?sx:sz));return m;}

/* ───────── 바닥 무늬(이어 붙여도 이음매 없는 512 타일) ───────── */
function wrapDraw(S2,x,y,r,f){for(var i=-1;i<=1;i++)for(var j=-1;j<=1;j++){var xx=x+i*S2,yy=y+j*S2;if(xx>-r&&xx<S2+r&&yy>-r&&yy<S2+r)f(xx,yy);}}
function groundTex(T,k){
  var S2=512,c=cvs(S2,S2),x=c.getContext("2d"),e=null,r=rng(k==="sakura"?7:k==="winter"?11:23),i;
  if(k==="sakura"){
    x.fillStyle="#86c46f";x.fillRect(0,0,S2,S2);
    for(i=0;i<5200;i++){x.fillStyle=["#79b863","#93cf7b","#a3d889","#6fae5c"][i%4];x.globalAlpha=.55;x.fillRect(r()*S2,r()*S2,1.5+r()*2,3+r()*5);}
    x.globalAlpha=1;
    for(i=0;i<34;i++){var fx=r()*S2,fy=r()*S2,fc=["#ffffff","#fff2a6","#ffd6e8"][i%3];wrapDraw(S2,fx,fy,6,function(a,b){x.fillStyle=fc;for(var p=0;p<5;p++){x.beginPath();x.arc(a+Math.cos(p*1.26)*2.6,b+Math.sin(p*1.26)*2.6,2.1,0,7);x.fill();}x.fillStyle="#f4c542";x.beginPath();x.arc(a,b,1.4,0,7);x.fill();});}
    for(i=0;i<70;i++){var px=r()*S2,py=r()*S2,pr=r()*6.3,ps=3+r()*3;wrapDraw(S2,px,py,8,function(a,b){x.save();x.translate(a,b);x.rotate(pr);x.fillStyle=r()<.5?"#ffc6da":"#ffdbe8";x.beginPath();x.ellipse(0,0,ps,ps*.62,0,0,7);x.fill();x.restore();});}
  }else if(k==="winter"){
    var g=x.createLinearGradient(0,0,S2,S2);g.addColorStop(0,"#e9f0ff");g.addColorStop(.5,"#dfe8fb");g.addColorStop(1,"#e9f0ff");x.fillStyle=g;x.fillRect(0,0,S2,S2);
    for(i=0;i<26;i++){var dx=r()*S2,dy=r()*S2,dr=30+r()*70;wrapDraw(S2,dx,dy,dr,function(a,b){var gg=x.createRadialGradient(a,b,1,a,b,dr);gg.addColorStop(0,"rgba(150,175,230,.22)");gg.addColorStop(1,"rgba(150,175,230,0)");x.fillStyle=gg;x.fillRect(a-dr,b-dr,dr*2,dr*2);});}
    for(i=0;i<900;i++){x.fillStyle="rgba(255,255,255,"+(.4+r()*.6)+")";x.fillRect(r()*S2,r()*S2,1,1);}
    for(i=0;i<60;i++){x.fillStyle="rgba(170,200,255,.55)";x.fillRect(r()*S2,r()*S2,1.5,1.5);}
  }else{
    x.fillStyle="#241d33";x.fillRect(0,0,S2,S2);
    for(i=0;i<4000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"150,130,200")+","+(.05+r()*.08)+")";var sz=1+r()*3;x.fillRect(r()*S2,r()*S2,sz,sz);}
    for(i=0;i<40;i++){var sx=r()*S2,sy=r()*S2,sr=20+r()*50;wrapDraw(S2,sx,sy,sr,function(a,b){var gg=x.createRadialGradient(a,b,1,a,b,sr);gg.addColorStop(0,"rgba(60,45,90,.5)");gg.addColorStop(1,"rgba(60,45,90,0)");x.fillStyle=gg;x.fillRect(a-sr,b-sr,sr*2,sr*2);});}
    /* 빛나는 줄기: 같은 선을 무늬와 빛 지도에 함께 그림 */
    e=cvs(S2,S2);var y=e.getContext("2d");y.fillStyle="#000";y.fillRect(0,0,S2,S2);
    var veins=[];for(i=0;i<9;i++){var vx=r()*S2,vy=r()*S2,pts=[[vx,vy]],a2=r()*6.3;for(var s=0;s<7;s++){a2+=r()-.5;vx+=Math.cos(a2)*(18+r()*20);vy+=Math.sin(a2)*(18+r()*20);pts.push([vx,vy]);}veins.push({p:pts,c:i%3?"#3ff0dc":"#b48cff"});}
    [x,y].forEach(function(cx,ci){veins.forEach(function(v){for(var w=0;w<2;w++){cx.strokeStyle=ci?v.c:"#14101f";cx.globalAlpha=ci?(w?1:.35):.9;cx.lineWidth=w?1.4:(ci?6:3);
      for(var oi=-1;oi<=1;oi++)for(var oj=-1;oj<=1;oj++){cx.beginPath();v.p.forEach(function(p,j){var X=p[0]+oi*S2,Y=p[1]+oj*S2;if(j)cx.lineTo(X,Y);else cx.moveTo(X,Y);});cx.stroke();}}});cx.globalAlpha=1;});
  }
  function tx(cv){var t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
  return {map:tx(c),em:e?tx(e):null};
}

/* ───────── 하늘 공(카메라를 따라다니며 맨 먼저 그림) ───────── */
function makeSky(T,th){
  var u={uTop:{value:col(T,th.sky[0])},uMid:{value:col(T,th.sky[1])},uBot:{value:col(T,th.sky[2])},uHz:{value:col(T,th.hz)},
    uStar:{value:th.stars||0},uT:{value:0},uSun:{value:new T.Vector3(0,-1,0)},uSunC:{value:col(T,"#ffffff")},uSunK:{value:0}};
  var lt=th.sun||th.moon;if(lt){var az=lt[0]*6.283,el=lt[1];u.uSun.value.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).normalize();u.uSunC.value=col(T,lt[2]);u.uSunK.value=th.moon?1:.6;}
  var m=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthTest:false,depthWrite:false,fog:false,
    vertexShader:"varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 uTop,uMid,uBot,uHz,uSunC,uSun;uniform float uStar,uT,uSunK;varying vec3 vD;"+
      "float h(vec3 p){p=fract(p*vec3(443.897,441.423,437.195));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}"+
      "void main(){float y=vD.y;vec3 c=y>0.?mix(uMid,uTop,smoothstep(0.,.75,y)):mix(uMid,uBot,smoothstep(0.,-.12,y));c=mix(c,uHz,smoothstep(-.05,-.45,y));"+
      "if(uStar>0.&&y>.02){vec3 q=floor(vD*180.);float s=h(q);float tw=.65+.35*sin(uT*.8+s*40.);c+=vec3(.9,.92,1.)*step(.9965,s)*tw*uStar*smoothstep(.02,.3,y);}"+
      "float d=max(dot(normalize(vD),uSun),0.);if(uSunK>0.){c+=uSunC*(pow(d,800.)*1.4*uSunK+pow(d,40.)*.25+pow(d,6.)*.12);}"+
      "gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  var o=new T.Mesh(new T.SphereGeometry(1,32,16),m);o.renderOrder=-1e4;o.frustumCulled=false;o.name="g3thSky";return o;
}

/* ───────── 바닥(게임 바닥 위에 한 겹, 멀어질수록 지평선 색으로 녹음) ───────── */
function makeGround(T,th,k,geo){
  var tx=groundTex(T,k);
  var m=new T.MeshStandardMaterial({map:tx.map,roughness:k==="winter"?.75:.95,metalness:0,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8});
  if(tx.em){m.emissiveMap=tx.em;m.emissive=col(T,"#ffffff");m.emissiveIntensity=.9;}
  if(k==="winter"){m.emissive=col(T,"#1a2550");m.emissiveIntensity=.35;}
  var U={uC:{value:new T.Vector2()},uR0:{value:10},uR1:{value:40},uHz:{value:col(T,th.hz)},uRep:{value:1},uGl:{value:1}};
  m.onBeforeCompile=function(sh){
    Object.keys(U).forEach(function(n){sh.uniforms[n]=U[n];});
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>","#include <fog_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vWp;uniform vec2 uC;uniform float uR0,uR1,uGl;uniform vec3 uHz;")
      .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance*=uGl;")
      .replace("#include <tonemapping_fragment>","gl_FragColor.rgb=mix(gl_FragColor.rgb,uHz,smoothstep(uR0,uR1,distance(vWp.xz,uC)));\n#include <tonemapping_fragment>");
  };
  m.customProgramCacheKey=function(){return "g3thG";};
  var g=new T.Mesh(geo,m);g.matrixAutoUpdate=false;g.receiveShadow=true;g.name="g3thGround";g.userData.U=U;
  return g;
}

/* ───────── 소품(키 1 기준으로 만들고 늘려 씀) ───────── */
function propMaker(T,k){
  var C=S.cache[k]||(S.cache[k]={}),I=Math.PI;
  function std(){return C.std||(C.std=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,metalness:0,fog:false}));}
  function glowMat(c){return C["g"+c]||(C["g"+c]=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.2,roughness:.3,metalness:0,transparent:true,opacity:.92,flatShading:true,fog:false}));}
  function halo(c){
    if(!C.ht){var cv=cvs(64,64),x=cv.getContext("2d"),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,.9)");g.addColorStop(.35,"rgba(255,255,255,.28)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);C.ht=new T.CanvasTexture(cv);}
    var s=new T.Sprite(new T.SpriteMaterial({map:C.ht,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.75}));s.userData.halo=1;return s;
  }
  var B={
    tree:function(){return C.tree||(C.tree=merge(T,[
      {g:new T.CylinderGeometry(.05,.08,.55,7),m:M(T,0,.27,0,1),c:"#6b4630"},{g:new T.CylinderGeometry(.025,.04,.32,6),m:M(T,.1,.5,0,1,1,1,0,0,-.7),c:"#6b4630"},
      {g:new T.IcosahedronGeometry(.3,1),m:M(T,0,.78,0,1,.8,1),c:"#ffb8cf"},{g:new T.IcosahedronGeometry(.22,1),m:M(T,.22,.66,.05,1,.85,1),c:"#ffc9da"},
      {g:new T.IcosahedronGeometry(.2,1),m:M(T,-.2,.68,-.06,1,.85,1),c:"#ff9fbe"},{g:new T.IcosahedronGeometry(.18,1),m:M(T,.04,.95,.12,1,.8,1),c:"#ffd5e3"},
      {g:new T.IcosahedronGeometry(.16,1),m:M(T,-.06,.62,.22,1,.8,1),c:"#ffadc7"}]));},
    bush:function(){return C.bush||(C.bush=merge(T,[{g:new T.IcosahedronGeometry(.22,1),m:M(T,0,.14,0,1.2,.75,1),c:"#5fa64e"},{g:new T.IcosahedronGeometry(.16,1),m:M(T,.17,.12,.05,1,.8,1),c:"#6fb85a"},
      {g:new T.IcosahedronGeometry(.05,0),m:M(T,.05,.3,.12,1),c:"#ffffff"},{g:new T.IcosahedronGeometry(.05,0),m:M(T,-.12,.25,.08,1),c:"#ffc2d8"},{g:new T.IcosahedronGeometry(.045,0),m:M(T,.2,.22,-.06,1),c:"#fff1a0"}]));},
    lantern:function(){return C.lantern||(C.lantern=merge(T,[{g:new T.BoxGeometry(.24,.08,.24),m:M(T,0,.04,0,1),c:"#9a978f"},{g:new T.CylinderGeometry(.05,.06,.3,6),m:M(T,0,.23,0,1),c:"#a9a69e"},
      {g:new T.BoxGeometry(.2,.16,.2),m:M(T,0,.46,0,1),c:"#b5b2aa"},{g:new T.ConeGeometry(.2,.14,4),m:M(T,0,.61,0,1,1,1,I/4),c:"#8c8a83"},{g:new T.SphereGeometry(.035,6,4),m:M(T,0,.7,0,1),c:"#8c8a83"}]));},
    pine:function(){return C.pine||(C.pine=merge(T,[{g:new T.CylinderGeometry(.04,.06,.18,6),m:M(T,0,.09,0,1),c:"#4a3424"},
      {g:new T.ConeGeometry(.3,.38,8),m:M(T,0,.32,0,1),c:"#1f4b3b"},{g:new T.ConeGeometry(.31,.08,8),m:M(T,0,.47,0,1),c:"#eef4ff"},
      {g:new T.ConeGeometry(.23,.32,8),m:M(T,0,.58,0,1),c:"#24573f"},{g:new T.ConeGeometry(.24,.07,8),m:M(T,0,.71,0,1),c:"#f4f8ff"},
      {g:new T.ConeGeometry(.15,.28,8),m:M(T,0,.82,0,1),c:"#2a6346"},{g:new T.ConeGeometry(.1,.12,8),m:M(T,0,.93,0,1),c:"#ffffff"}]));},
    snowman:function(){return C.snowman||(C.snowman=merge(T,[{g:new T.IcosahedronGeometry(.2,2),m:M(T,0,.18,0,1),c:"#f5f8ff"},{g:new T.IcosahedronGeometry(.14,2),m:M(T,0,.45,0,1),c:"#f8faff"},
      {g:new T.IcosahedronGeometry(.1,2),m:M(T,0,.64,0,1),c:"#ffffff"},{g:new T.ConeGeometry(.025,.12,6),m:M(T,0,.64,.12,1,1,1,0,I/2),c:"#f08a24"},
      {g:new T.CylinderGeometry(.08,.08,.11,10),m:M(T,0,.77,0,1),c:"#26283a"},{g:new T.CylinderGeometry(.12,.12,.015,12),m:M(T,0,.72,0,1),c:"#26283a"},
      {g:new T.TorusGeometry(.12,.03,6,14),m:M(T,0,.55,0,1,1,1,0,I/2),c:"#d8343f"},{g:new T.SphereGeometry(.015,5,4),m:M(T,-.035,.67,.09,1),c:"#1a1a22"},{g:new T.SphereGeometry(.015,5,4),m:M(T,.035,.67,.09,1),c:"#1a1a22"}]));},
    lamp:function(){return C.lamp||(C.lamp=merge(T,[{g:new T.CylinderGeometry(.06,.08,.06,8),m:M(T,0,.03,0,1),c:"#2b2b33"},{g:new T.CylinderGeometry(.02,.025,.8,6),m:M(T,0,.43,0,1),c:"#2f3038"},
      {g:new T.ConeGeometry(.11,.08,4),m:M(T,0,.98,0,1,1,1,I/4),c:"#2f3038"},{g:new T.CylinderGeometry(.06,.06,.04,8),m:M(T,0,.85,0,1),c:"#2f3038"},{g:new T.ConeGeometry(.12,.05,4),m:M(T,0,1,0,1,1,1,I/4),c:"#f4f8ff"}]));},
    spire:function(){return C.spire||(C.spire=merge(T,[{g:new T.ConeGeometry(.16,.7,7),m:M(T,0,.35,0,1),c:"#3a2f52"},{g:new T.ConeGeometry(.09,.42,6),m:M(T,.15,.21,.05,1),c:"#463862"},{g:new T.ConeGeometry(.07,.3,6),m:M(T,-.12,.15,-.06,1),c:"#2f2644"}]));},
    rock:function(){return C.rock||(C.rock=merge(T,[{g:new T.DodecahedronGeometry(.16,0),m:M(T,0,.08,0,1.3,.7,1),c:"#2e2541"}]));}
  };
  /* 빛나는 부분(따로 그림): 등불의 불, 수정 */
  var GL={
    lantern:function(){return {g:C.lw||(C.lw=new T.BoxGeometry(.13,.1,.13)),y:.46,c:"#ffd27a"};},
    lamp:function(){return {g:C.lp||(C.lp=new T.BoxGeometry(.1,.11,.1)),y:.91,c:"#ffc56b"};},
    crystal:function(){return {g:C.cr||(C.cr=merge(T,[{g:new T.OctahedronGeometry(.12,0),m:M(T,0,.32,0,1,3,1),c:"#ffffff"},{g:new T.OctahedronGeometry(.08,0),m:M(T,.13,.2,.04,1,2.6,1,0,0,-.45),c:"#ffffff"},{g:new T.OctahedronGeometry(.07,0),m:M(T,-.12,.17,-.03,1,2.4,1,0,0,.5),c:"#ffffff"},{g:new T.OctahedronGeometry(.05,0),m:M(T,.02,.1,.13,1,2,1,0,.6,0),c:"#ffffff"}])),y:0,c:"#3ff0dc"};},
    crystal2:function(){return {g:C.cr2||(C.cr2=merge(T,[{g:new T.OctahedronGeometry(.1,0),m:M(T,0,.28,0,1,3,1),c:"#ffffff"},{g:new T.OctahedronGeometry(.07,0),m:M(T,.1,.16,-.05,1,2.4,1,0,0,-.5),c:"#ffffff"},{g:new T.OctahedronGeometry(.06,0),m:M(T,-.1,.14,.05,1,2.2,1,0,0,.55),c:"#ffffff"}])),y:0,c:"#b48cff"};}
  };
  return function(type){
    var g=new T.Group(),b=B[type],gl=GL[type];
    if(b)g.add(new T.Mesh(b(),std()));
    if(type==="crystal"||type==="crystal2")g.add(new T.Mesh(B.rock(),std()));
    if(gl){var d=gl(),m=new T.Mesh(d.g,glowMat(d.c));m.position.y=d.y;g.add(m);
      var h=halo(d.c);h.position.y=d.y+(type.indexOf("crystal")===0?.24:0);h.scale.setScalar(type.indexOf("crystal")===0?.9:.6);g.add(h);g.userData.glow=[m.material,h.material];}
    return noRay(g);
  };
}

/* ───────── 떠다니는 효과(모두 그래픽 카드에서 움직임: 매 장 할 일은 시각 하나 넘기기) ───────── */
function makeFx(T,th,n){
  var f=th.fx,P=new Float32Array(n*3),A=new Float32Array(n*4),Cc=new Float32Array(n*3),r=rng(5),i,cs=f.col.map(function(s){return col(T,s);});
  for(i=0;i<n;i++){P[i*3]=r()*2-1;P[i*3+1]=r();P[i*3+2]=r()*2-1;A[i*4]=r();A[i*4+1]=.6+r()*.8;A[i*4+2]=r()*6.28;A[i*4+3]=.7+r()*.6;var c=cs[i%cs.length];Cc[i*3]=c.r;Cc[i*3+1]=c.g;Cc[i*3+2]=c.b;}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("aR",new T.BufferAttribute(A,4));g.setAttribute("aC",new T.BufferAttribute(Cc,3));
  g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  var U={uT:{value:0},uC:{value:new T.Vector3()},uR:{value:10},uH:{value:10},uY:{value:0},uSz:{value:.1},uPx:{value:500},uFall:{value:f.fall},uSp:{value:f.sp},uKind:{value:f.kind==="petal"?0:f.kind==="snow"?1:2}};
  var add=f.kind==="mote";
  var m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,fog:false,
    vertexShader:"attribute vec4 aR;attribute vec3 aC;uniform float uT,uR,uH,uY,uSz,uPx,uFall,uSp;uniform vec3 uC;varying vec3 vC;varying float vA,vRot;"+
      "void main(){float sp=uSp*aR.y;float y=fract(position.y-uFall*uT*sp*.08+aR.x);vec3 p=uC+vec3(position.x*uR,uY+y*uH,position.z*uR);"+
      "p.x+=sin(uT*.7*aR.y+aR.z)*uR*.05;p.z+=cos(uT*.53*aR.y+aR.z*1.3)*uR*.04;"+
      "vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;"+
      "vec2 nd=gl_Position.xy/max(gl_Position.w,1e-3);float mid=1.-smoothstep(.15,.75,length(nd*vec2(.9,1.1)));"+
      "vA=smoothstep(0.,.08,y)*smoothstep(1.,.85,y)*(1.-mid*.6);vC=aC;vRot=uT*(aR.y-.9)*1.6+aR.z;"+
      "gl_PointSize=clamp(uSz*aR.w*uPx/max(-mv.z,.01),1.,64.);}",
    fragmentShader:"uniform float uKind,uT;varying vec3 vC;varying float vA,vRot;"+
      "void main(){vec2 q=gl_PointCoord*2.-1.;float a;"+
      "if(uKind<.5){float c=cos(vRot),s=sin(vRot);q=mat2(c,-s,s,c)*q;q.x*=1.+.35*abs(sin(vRot*.7));float e=length(q*vec2(1.,1.55));a=1.-smoothstep(.72,.95,e);a*=1.-smoothstep(.0,.25,.25-abs(q.x+.85))*step(abs(q.y),.18);gl_FragColor=vec4(vC*(.88+.12*q.y),a*vA*.92);}"+
      "else if(uKind<1.5){float d=length(q);a=1.-smoothstep(.35,1.,d);gl_FragColor=vec4(vC,a*vA*.9);}"+
      "else{float d=length(q);a=pow(max(1.-d,0.),2.2);gl_FragColor=vec4(vC*a*1.4,a*vA);}"+
      "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  var o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=50;o.name="g3thFx";o.raycast=function(){};o.userData.U=U;return o;
}

/* ───────── 장면 읽기: 바닥 찾기와 판(게임 물건)이 화면에서 차지하는 칸 ───────── */
var V3,V3b,BX,BX2;
function flatUp(T,o){
  if(!o.isMesh||!o.geometry||!o.visible)return null;
  var g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();BX.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  var dx=BX.max.x-BX.min.x,dy=BX.max.y-BX.min.y,dz=BX.max.z-BX.min.z;
  if(dy>Math.max(dx,dz)*.02||dx<1e-3||dz<1e-3)return null;
  var nw=V3b.set(0,0,0);var e=o.matrixWorld.elements;nw.set(e[4],e[5],e[6]);  /* 로컬 y 축 */
  var pg=g.type==="PlaneGeometry"||g.type==="CircleGeometry"||g.type==="ShapeGeometry";
  if(pg){nw.set(e[8],e[9],e[10]);}   /* 평면은 로컬 z 가 앞 */
  if(nw.normalize().y<.9)return null;
  return {o:o,area:dx*dz,y:BX.max.y,size:Math.max(dx,dz),cx:(BX.min.x+BX.max.x)/2,cz:(BX.min.z+BX.max.z)/2};
}
function screenRect(T,cam,box,out){
  var xs=[box.min.x,box.max.x],ys=[box.min.y,box.max.y],zs=[box.min.z,box.max.z],x0=1,y0=1,x1=-1,y1=-1,ok=0,i,j,k;
  for(i=0;i<2;i++)for(j=0;j<2;j++)for(k=0;k<2;k++){V3.set(xs[i],ys[j],zs[k]).project(cam);if(V3.z>1||V3.z<-1)continue;ok++;x0=Math.min(x0,V3.x);x1=Math.max(x1,V3.x);y0=Math.min(y0,V3.y);y1=Math.max(y1,V3.y);}
  if(!ok)return null;out=out||{};out.x0=Math.max(-1,x0);out.x1=Math.min(1,x1);out.y0=Math.max(-1,y0);out.y1=Math.min(1,y1);
  if(out.x1<=out.x0||out.y1<=out.y0)return null;out.a=(out.x1-out.x0)*(out.y1-out.y0)/4;return out;
}
function analyse(T,sc,cam,ren){
  var D=S.main.D,floors=[],items=[],sw=ren.domElement.clientWidth||innerWidth,sh=ren.domElement.clientHeight||innerHeight;
  sc.updateMatrixWorld();cam.updateMatrixWorld();
  function inD(o){for(;o;o=o.parent)if(o===D)return true;return false;}   /* 테마 층 안의 것(우리 바닥 등)은 판 찾기에서 뺌 */
  sc.traverse(function(o){if(!o.visible||inD(o))return;var f=flatUp(T,o);if(f)floors.push(f);});
  floors.sort(function(a,b){return b.area-a.area;});
  var floor=floors[0]||null;
  /* 판 영역: 장면 맨 위 자식마다 상자를 화면에 비춰 합침(바닥·하늘·빛·우리 묶음, 화면을 거의 다 덮는 배경은 뺌) */
  var R={x0:1,y0:1,x1:-1,y1:-1},n=0,minY=1e9,cb=new T.Box3(),r={};
  sc.children.forEach(function(c){
    if(c===D||c.isLight||c.isCamera||!c.visible||(floor&&c===floor.o))return;
    BX2.setFromObject(c);if(BX2.isEmpty())return;
    var sr=screenRect(T,cam,BX2,r);if(!sr)return;
    var flat=flatUp(T,c);if(flat&&floor&&flat.area>floor.area*.5)return;
    if(sr.a>.9&&!PF.back)return;
    R.x0=Math.min(R.x0,sr.x0);R.x1=Math.max(R.x1,sr.x1);R.y0=Math.min(R.y0,sr.y0);R.y1=Math.max(R.y1,sr.y1);n++;
    cb.union(BX2);minY=Math.min(minY,BX2.min.y);
  });
  if(PF.back){R={x0:-.62,x1:.62,y0:-.9,y1:.9};}
  /* 피해야 할 HTML(카드 판 등) */
  var avoid=[];if(PF.avoid){try{document.querySelectorAll(PF.avoid).forEach(function(el){var b=el.getBoundingClientRect(),cr=ren.domElement.getBoundingClientRect();if(b.width<20||b.height<20)return;
    avoid.push({x0:(b.left-cr.left)/sw*2-1,x1:(b.right-cr.left)/sw*2-1,y1:1-(b.top-cr.top)/sh*2,y0:1-(b.bottom-cr.top)/sh*2});});}catch(e){}}
  /* 판 가운데: 화면 가운데에서 바닥 높이로 쏜 빛이 닿는 곳 */
  var gy=floor?floor.y:(isFinite(minY)?minY:0);
  if(PF.back&&floor)gy=floor.y;
  var tgt=rayY(T,cam,0,(R.y0+R.y1)/2||0,gy)||rayY(T,cam,0,-.3,gy)||new T.Vector3(0,gy,0);
  var cs=cb.isEmpty()?null:cb.getSize(new T.Vector3());
  var rad=cs?Math.max(cs.x,cs.z)/2:cam.position.distanceTo(tgt)*.4;
  if(!isFinite(rad)||rad<=0)rad=5;
  return {floor:floor,R:R,avoid:avoid,gy:gy,tgt:tgt,rad:Math.min(rad,cam.position.distanceTo(tgt)*1.2),dist:cam.position.distanceTo(tgt),aspect:sw/sh};
}
var RC;
function rayY(T,cam,nx,ny,y){
  RC=RC||new T.Raycaster();RC.setFromCamera({x:nx,y:ny},cam);var d=RC.ray.direction,o=RC.ray.origin;
  if(Math.abs(d.y)<1e-4)return null;var t=(y-o.y)/d.y;if(t<=0)return null;return o.clone().addScaledVector(d,t);
}
function inR(x,y,R,m){return x>R.x0-m&&x<R.x1+m&&y>R.y0-m&&y<R.y1+m;}

/* ───────── 붙이기 / 다시 배치 / 매 장 ───────── */
function attach(ren,sc,cam){
  var T=S.T,th=THEMES[S.key];if(!th)return;
  var D=new T.Group();D.name="g3theme";D.userData.key=S.key;noRay(D);
  S.main={ren:ren,scene:sc,cam:cam,D:D,th:th,props:[],ground:null,sky:null,fx:null,hemi:null,info:null};
  if(PF.sky!==false){S.main.sky=makeSky(T,th);D.add(S.main.sky);}
  var h=new T.HemisphereLight(col(T,th.hemi[0]),col(T,th.hemi[1]),th.hemi[2]);D.add(h);S.main.hemi=h;
  var nfx=Math.round(th.fx.n*(PF.fx||1)*(MOB?.6:1)*(GPU.soft?.45:1));
  S.main.fx=makeFx(T,th,nfx);D.add(S.main.fx);
  sc.add(D);
  layout(true);D.updateMatrixWorld(true);
}
function detach(){
  if(!S.main)return;var D=S.main.D;if(D.parent)D.parent.remove(D);
  D.traverse(function(o){if(o.geometry&&!o.userData.shared&&o.name!=="g3thGround")o.geometry.dispose();if(o.material&&o.material.map&&o.name==="g3thGround")o.material.map.dispose();});
  S.main=null;
}
function layout(force){
  var m=S.main;if(!m)return;var T=S.T,cam=m.cam,ren=m.ren,D=m.D;
  var a=analyse(T,m.scene,cam,ren);m.info=a;
  /* 바닥 */
  if(m.ground){D.remove(m.ground);m.ground=null;}
  if(PF.ground!==false&&!PF.back){
    var geo,mat=new T.Matrix4();
    if(a.floor&&a.floor.size>a.rad*2.2){geo=a.floor.o.geometry;mat.copy(a.floor.o.matrixWorld);m.floorObj=a.floor.o;}
    else{geo=S.cache.disc||(S.cache.disc=new T.CircleGeometry(1,64));var s=Math.max(a.rad*30,a.dist*8);mat.compose(new T.Vector3(a.tgt.x,a.gy+.0015*a.rad,a.tgt.z),new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)),new T.Vector3(s,s,1));m.floorObj=null;}
    var g=S.cache["gr"+S.key];
    if(!g){g=makeGround(T,m.th,S.key,geo);S.cache["gr"+S.key]=g;}
    else if(g.geometry!==geo){g=new T.Mesh(geo,g.material);g.matrixAutoUpdate=false;g.receiveShadow=true;g.name="g3thGround";g.userData.U=S.cache["gr"+S.key].userData.U;}
    g.matrix.copy(mat);g.matrixWorldNeedsUpdate=true;
    /* 무늬 크기: 판 반지름의 약 1.1 배 = 한 칸. 평면 도형의 uv(0~1) 기준 */
    var sz=a.floor&&m.floorObj?a.floor.size:Math.max(a.rad*30,a.dist*8)*2,rep=Math.max(1,sz/(a.rad*1.1));
    g.material.map.repeat.set(rep,rep);if(g.material.emissiveMap)g.material.emissiveMap.repeat.set(rep,rep);
    var U=g.userData.U;U.uC.value.set(a.tgt.x,a.tgt.z);U.uR0.value=Math.max(a.rad*1.6,a.dist*.9);U.uR1.value=Math.max(a.rad*7,a.dist*3.2);
    D.add(g);m.ground=g;
  }
  /* 효과가 날리는 자리 */
  var fx=m.fx;if(fx){var U2=fx.userData.U;U2.uC.value.copy(a.tgt);U2.uR.value=Math.max(a.rad*1.5,a.dist*.75);U2.uY.value=a.gy;U2.uH.value=Math.max(a.dist*1.05,a.rad*1.5);
    U2.uSz.value=a.dist*(m.th.fx.kind==="snow"?.0105:m.th.fx.kind==="petal"?.016:.012);
    var hpx=ren.domElement.clientHeight||innerHeight;U2.uPx.value=hpx*Math.min(devicePixelRatio||1,2)/(2*Math.tan(cam.fov*Math.PI/360));}
  /* 소품 */
  m.props.forEach(function(p){D.remove(p);});m.props=[];
  if(PF.props!==false)placeProps(a);
  m.sig=sig(cam,ren);
}
function placeProps(a){
  var m=S.main,T=S.T,cam=m.cam,mk=propMaker(T,S.key),list=[],th=m.th;
  var H=2*a.dist*Math.tan(cam.fov*Math.PI/360)*(PF.back?.085:.13);   /* 소품 키: 화면 높이의 약 13%(판 거리 기준) */
  if(PF.back)H*=1;
  var maxN=PF.back?(MOB?2:4):(MOB?5:8),r=rng(97),cand=[],cols=16,rows=11,i,j,mg=.04;
  for(i=0;i<cols;i++)for(j=0;j<rows;j++){
    var nx=-.95+1.9*(i+.5)/cols+(r()-.5)*.08,ny=-.92+1.84*(j+.5)/rows+(r()-.5)*.08;
    if(inR(nx,ny,a.R,mg))continue;
    var bad=false;a.avoid.forEach(function(v){if(inR(nx,ny,v,.03))bad=true;});if(bad)continue;
    var p=rayY(T,cam,nx,ny,a.gy);if(!p)continue;var d=p.distanceTo(cam.position);if(d>a.dist*3.2||d<a.dist*.25)continue;
    if(nx>a.R.x0-.2&&nx<a.R.x1+.2&&d<a.dist*1.02)continue;   /* 판 바로 앞(카메라 쪽)에는 두지 않음: 키 큰 소품이 판을 가림 */
    /* 꼭대기와 양옆도 판·HTML 칸 밖이어야 함 */
    var top=V3.copy(p).addScaledVector(cam.up.clone().set(0,1,0),H*1.05).project(cam);if(inR(top.x,top.y,a.R,mg*.5)||Math.abs(top.x)>.98||top.y>.95){continue;}
    a.avoid.forEach(function(v){if(inR(top.x,top.y,v,.02))bad=true;});if(bad)continue;
    var side=V3.copy(p).addScaledVector(cam.matrixWorld.elements?new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0):new T.Vector3(1,0,0),H*.4).project(cam);if(inR(side.x,side.y,a.R,mg*.5))continue;
    var side2=V3.copy(p).addScaledVector(new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),-H*.4).project(cam);if(inR(side2.x,side2.y,a.R,mg*.5))continue;
    var dr=Math.min(Math.abs(nx-Math.max(a.R.x0,Math.min(a.R.x1,nx))),1)+Math.min(Math.abs(ny-Math.max(a.R.y0,Math.min(a.R.y1,ny))),1);
    cand.push({p:p,nx:nx,ny:ny,s:r()*.6+(1-Math.min(dr,1))*.8});
  }
  cand.sort(function(x,y){return y.s-x.s;});
  var picked=[];
  cand.forEach(function(c){if(picked.length>=maxN)return;for(var k=0;k<picked.length;k++){var q=picked[k];if(Math.hypot((c.nx-q.nx)*a.aspect,c.ny-q.ny)<(PF.back?.5:.34))return;}picked.push(c);});
  var bag=[];th.props.forEach(function(t){for(var w=0;w<t[1];w++)bag.push(t[0]);});
  picked.forEach(function(c,ix){
    var type=bag[Math.floor(r()*bag.length)];if(ix===0)type=bag[0];
    var o=mk(type),s=H*(.8+r()*.45);o.scale.setScalar(s);o.position.copy(c.p);o.rotation.y=r()*6.28;o.userData.ph=r()*6.28;
    m.D.add(o);m.props.push(o);
  });
}
function sig(cam,ren){var e=cam.matrixWorld.elements,p=cam.projectionMatrix.elements;return [e[12],e[13],e[14],e[8],e[9],e[10],p[0],p[5],ren.domElement.width,ren.domElement.height].map(function(v){return Math.round(v*50);}).join(",");}

function update(now){
  var m=S.main;if(!m)return;var t0=performance.now(),t=(now-S.t0)/1000,T=S.T,cam=m.cam;
  if(m.D.parent!==m.scene)m.scene.add(m.D);
  if(m.sky){m.sky.position.copy(cam.position);m.sky.scale.setScalar(cam.far*.85);m.sky.material.uniforms.uT.value=RM?0:t;m.sky.updateMatrix();}
  if(m.fx)m.fx.userData.U.uT.value=RM?3:t;
  if(m.ground&&m.floorObj){m.ground.matrix.copy(m.floorObj.matrixWorld);}
  if(m.ground)m.ground.userData.U.uGl.value=S.key==="cave"?(RM?.9:.82+.18*Math.sin(t*1.2)):1;   /* 동굴 빛줄기: 5초에 한 번 천천히 숨쉼 */
  for(var i=0;i<m.props.length;i++){var g=m.props[i].userData.glow;if(g){var k=RM?1:.88+.12*Math.sin(t*1.1+m.props[i].userData.ph);g[0].emissiveIntensity=1.2*k;g[1].opacity=.7*k;}}
  /* 카메라나 화면 크기가 바뀌면 소품 자리를 다시 잡음(잠깐 쉰 뒤) */
  var s=sig(cam,m.ren);
  if(s!==m.sig){m.sigAt=now;m.sig=s;}
  if(m.sigAt&&now-m.sigAt>350){m.sigAt=0;layout();}
  if(now-(m.lastCheck||0)>2500){m.lastCheck=now;var c=m.scene.children.length;if(c!==m.nChild){m.nChild=c;layout();}}
  S.stat.upd++;S.stat.updMs+=performance.now()-t0;
}

/* ───────── three.js 그리기에 끼어들기 ───────── */
function qualifies(ren,sc,cam){
  if(!sc||!sc.isScene||!cam||!cam.isPerspectiveCamera||ren.getRenderTarget())return false;
  var c=ren.domElement,w=c.clientWidth,h=c.clientHeight;return w*h>=innerWidth*innerHeight*.3;
}
function wrapRen(ren){
  /* 게임의 렌더러마다 그리기 함수를 감쌈(three r160 은 함수가 렌더러 안에 있음): 한 장에 그린 순서를 적어 두었다가 다시 그릴 때 그대로 씀 */
  if(ren.__g3th)return;ren.__g3th=1;var T=S.T,oR=ren.render,oCD=ren.clearDepth,oC=ren.clear,vp=new T.Vector4(),scs=new T.Vector4();
  ren.__g3oCD=oCD;ren.__g3oC=oC;
  ren.render=function(sc,cam){
    if(S.on&&!S.rep){
      if(S.fid!==S.recFid||S.seqRen!==this){S.recFid=S.fid;S.seq=[];S.seqRen=this;}
      if(!this.getRenderTarget()){this.getViewport(vp);this.getScissor(scs);S.seq.push({k:"r",sc:sc,cam:cam,ac:this.autoClear,vp:vp.clone(),s:scs.clone(),st:this.getScissorTest(),w:this.domElement.width,h:this.domElement.height});}
      if(S.main&&this===S.main.ren)S.lastGame=performance.now();
    }
    S.inR++;try{return oR.apply(this,arguments);}finally{S.inR--;}   /* 그리는 중에 three 가 스스로 부르는 clear 는 적지 않음 */
  };
  ren.clearDepth=function(){if(S.on&&!S.rep&&!S.inR&&this===S.seqRen&&S.recFid===S.fid)S.seq.push({k:"cd"});return oCD.apply(this,arguments);};
  ren.clear=function(){if(S.on&&!S.rep&&!S.inR&&this===S.seqRen&&S.recFid===S.fid)S.seq.push({k:"c",a:[].slice.call(arguments)});return oC.apply(this,arguments);};
}
function patch(T){
  if(S.patched)return;S.patched=1;
  var P=T.Scene.prototype,old=P.onBeforeRender,vp=new T.Vector4();
  /* three 는 장면을 그리기 직전에 scene.onBeforeRender(렌더러, 장면, 카메라, 대상) 을 부름 → 게임 코드 없이 렌더러·장면·카메라를 알아냄 */
  P.onBeforeRender=function(ren,sc,cam,rt){
    try{
      if(S.on&&!rt&&ren){
        wrapRen(ren);
        if(!S.main&&qualifies(ren,sc,cam))attach(ren,sc,cam);
        else if(S.main&&sc!==S.main.scene&&ren===S.main.ren&&qualifies(ren,sc,cam)&&performance.now()-(S.main.seen||0)>1500){detach();attach(ren,sc,cam);}   /* 게임이 장면을 새로 만든 경우 */
        if(S.main&&sc===S.main.scene){S.main.seen=performance.now();
          if(cam!==S.main.cam&&cam.isPerspectiveCamera&&ren.getViewport(vp).z>=ren.domElement.clientWidth*.6)S.main.cam=cam;
          if(cam===S.main.cam&&S.updF!==S.fid){S.updF=S.fid;update(performance.now());}}
      }
    }catch(e){if(!S.err){S.err=1;try{console.warn("theme3d",e);}catch(_){}}}
    return old.apply(this,arguments);
  };
  requestAnimationFrame(loop);
}
var _v4,_s4;
function replay(){
  var ren=S.seqRen,T=S.T;if(!ren||!S.seq.length)return;
  if(S.seq[0].w!==ren.domElement.width||S.seq[0].h!==ren.domElement.height)return;
  _v4=_v4||new T.Vector4();_s4=_s4||new T.Vector4();
  var ac=ren.autoClear,st=ren.getScissorTest();ren.getViewport(_v4);ren.getScissor(_s4);
  S.rep=true;
  try{S.seq.forEach(function(s){
    if(s.k==="r"){ren.autoClear=s.ac;ren.setViewport(s.vp);ren.setScissor(s.s);ren.setScissorTest(s.st);ren.render(s.sc,s.cam);}
    else if(s.k==="cd")ren.__g3oCD.call(ren);else ren.__g3oC.apply(ren,s.a);
  });}catch(e){}
  S.rep=false;ren.autoClear=ac;ren.setViewport(_v4);ren.setScissor(_s4);ren.setScissorTest(st);S.stat.reps++;
}
function loop(now){
  requestAnimationFrame(loop);S.fid++;
  if(!S.on||!S.main||RM||document.hidden)return;
  var step=GPU.soft?50:MOB?40:33;
  if(now-S.lastGame<step*3.5)return;      /* 게임이 스스로 그리고 있으면 맡겨 둠 */
  if(now-S.lastRep<step-2)return;
  S.lastRep=now;S.updF=-1;replay();
}

/* ───────── 켜고 끄기 ───────── */
function poke(){try{window.dispatchEvent(new Event("resize"));}catch(e){}}   /* 쉬고 있는 게임이 한 장 다시 그리게 */
function set(k){
  k=String(k||"").replace(/^th_/,"");if(!THEMES[k])k="";
  if(k===S.key&&(k?S.on:true))return;
  S.key=k;
  if(S.main){detach();}
  if(!k){S.on=false;poke();return;}
  S.on=true;
  if(S.T){patch(S.T);poke();return;}
  import("three").then(function(T){S.T=T;V3=new T.Vector3();V3b=new T.Vector3();BX=new T.Box3();BX2=new T.Box3();patch(T);poke();},function(){S.on=false;});
}
window.G3TH3D={_S:S,set:set,key:function(){return S.key;},list:function(){return Object.keys(THEMES).map(function(k){return {k:k,n:THEMES[k].n};});},has:function(k){return !!THEMES[String(k||"").replace(/^th_/,"")];},
  stat:function(){var m=S.main;return {key:S.key,on:S.on,attached:!!m,props:m?m.props.length:0,ground:!!(m&&m.ground),floor:!!(m&&m.floorObj),reps:S.stat.reps,upd:S.stat.upd,updMsAvg:S.stat.upd?+(S.stat.updMs/S.stat.upd).toFixed(3):0,info:m&&m.info?{R:m.info.R,rad:+m.info.rad.toFixed(2),dist:+m.info.dist.toFixed(2),gy:+m.info.gy.toFixed(3)}:null};},
  relayout:function(){layout(true);}};

/* ───────── 어떤 테마를 쓸지: 미리보기 주소 → 내 장착 테마 ───────── */
var LS="g3-th3d";
function lsGet(){try{return localStorage.getItem(LS)||"";}catch(e){return "";}}
function lsSet(v){try{if(v)localStorage.setItem(LS,v);else localStorage.removeItem(LS);}catch(e){}}
var force=PV?Q.get("theme"):null;
if(force){set(force==="off"?"":force);return;}
if(Q.has("nodb")){return;}
var pre=lsGet();if(pre)set(pre);   /* 지난번 장착 테마를 먼저(화면이 뒤늦게 바뀌지 않게), 서버 답으로 다시 맞춤 */
window.addEventListener("g3theme",function(e){var k=e&&e.detail?String(e.detail.key||""):"";lsSet(k.replace(/^th_/,""));set(k);});
var tries=0;
(function wait(){
  var A=window.G3ACCT,acc=A&&A._k&&A._k.acc&&A._k.acc();
  if(acc&&acc.uid&&N.sb){N.sb().then(function(c){return c.from("profiles").select("eq_theme").eq("id",acc.uid).single();}).then(function(r){var v=r&&r.data&&r.data.eq_theme?String(r.data.eq_theme).replace(/^th_/,""):"";lsSet(v);set(v);},function(){});return;}
  if(++tries>40){lsSet("");set("");return;}   /* 로그인하지 않았으면 끔 */
  setTimeout(wait,500);
})();
})();
