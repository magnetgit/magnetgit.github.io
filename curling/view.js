/* 컬링 3D 장면(three.js). 규칙·통신은 모르고, engine.js 의 물리를 그대로 돌려 보여 줍니다.
   경기장(벽·관중석·천장)은 블렌더로 만들고 빛을 구워 넣은 assets/curling/room. 못 받으면(?noroom) 코드로 만든 옛 모습.
   얼음은 그리는 식 하나로 고리·선·물방울 자국을 그리고, 거울에 비친 장면을 흐리게 섞음(느린 기기는 끔).
   화면 좌표: three 의 X = 판의 x, Z = -y(멀리 갈수록 -), Y = 위. */
(function(){
"use strict";
var E=window.CURL,C=E.C,T=null,ren=null,scene,cam,cv,W=1,H=1,dirty=true,lastT=0;
var pad={top:0,bot:0,side:0},off={x:0,y:0},wantOff={x:0,y:0};
var camPos,camAt,wantPos,wantAt,mode="back",show=null;
var SPD=2.4;                                       /* 보여 주는 빠르기(물리 시간의 몇 배) */
var TEAMC=["#e0453d","#f2c230"],TEAMN=["빨강","노랑"];
/* 꾸미기: 돌(화강암 색과 띠), 브룸(머리·자루), 시트(하우스 고리 색·얼음·관중석 불빛) */
var STONES={classic:{g:"#8e9196",d:"#5d6066",band:"#c9cbcf"},ocean:{g:"#4f6f8f",d:"#2e465e",band:"#a9c4dc"},jade:{g:"#5d8a72",d:"#365645",band:"#c3dccb"},
  rose:{g:"#a57b7f",d:"#6d4b4f",band:"#e9cfd1"},night:{g:"#2c2f3a",d:"#15171e",band:"#8f9bd6"},gold:{g:"#7d7466",d:"#4e483f",band:"#e3c15a"},ember:{g:"#6a3f35",d:"#3b211c",band:"#f08a4b"},aurora:{g:"#3f5d63",d:"#20363a",band:"#8de0c8"}};
var BROOMS={classic:{h:"#30343c",s:"#c9ccd2"},red:{h:"#b8323a",s:"#e8e2da"},sky:{h:"#3d86d6",s:"#f0f4f8"},lime:{h:"#7fb23a",s:"#2d3a22"},violet:{h:"#7b56c9",s:"#e6def7"},gold:{h:"#1d1d22",s:"#e3c15a"},ember:{h:"#d9653a",s:"#3a2620"}};
var SHEETS={classic:{o:"#2c6fd1",i:"#d23b3b",ice:"#eef3f7",bg:"#1a2230",lt:"#fff6e8"},green:{o:"#2f9a5f",i:"#e0b52f",ice:"#eef5f1",bg:"#17241e",lt:"#f4fff0"},
  violet:{o:"#7652c8",i:"#e05a9c",ice:"#f1eff8",bg:"#1f1a2e",lt:"#f6efff"},sunset:{o:"#e0703a",i:"#8a3fb0",ice:"#f7f1ec",bg:"#2a1c1a",lt:"#ffe9d6"},night:{o:"#3a5fa8",i:"#c9d6ff",ice:"#dfe6f0",bg:"#0c1020",lt:"#cdd8ff"},
  rink:{o:"#e0453d",i:"#33c3d6",ice:"#eef6f8",bg:"#141a26",lt:"#e8fbff"}};
var look={sheet:"classic"},LKS={};         /* LKS[사람 번호] = {stone, broom} */
var calm=false;try{calm=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}   /* 움직임 줄이기 설정이면 상점 미리보기를 돌리지 않음 */
var stones=[],blob=null,gMats={},hMats=[],tMats={},ringMs=[],grp={},aimG=null,pathM=null,stopM=null,broomM=null,swB=[],showG=null;
var rubX=0,rubT=0;
var sim=null,aim={on:false,x:0,y:C.TEE,c:1,v:3,pk:""},pt={on:false};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,ren.capabilities.getMaxAnisotropy());return t;}
function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function std(o){return new T.MeshStandardMaterial(o);}
function bas(o){return new T.MeshBasicMaterial(o);}
function V(x,y,z){return new T.Vector3(x,y,z);}
var A="../assets/curling/",RV="?v=2",granImg=null,envT=null;
function soft(){return !!(window.G3GPU&&G3GPU.soft);}
/* 돌: 화강암 알갱이 그림에 꾸미기 색을 곱하고, 가운데 부딪히는 띠를 두름. v 는 옆모습 순서(아래 → 위) */
function graniteTex(k){
  var d=STONES[k]||STONES.classic,c=canvas(1024,256),x=c.getContext("2d"),r=rng(k.length*31+7),i;
  x.fillStyle=d.g;x.fillRect(0,0,1024,256);
  if(granImg){x.globalCompositeOperation="overlay";for(i=0;i<4;i++)x.drawImage(granImg,i*256,0,256,256);x.globalCompositeOperation="multiply";x.globalAlpha=.45;for(i=0;i<4;i++)x.drawImage(granImg,i*256,0,256,256);x.globalAlpha=1;x.globalCompositeOperation="source-over";
    for(i=0;i<260;i++){x.fillStyle=i%3?d.d:d.band;x.globalAlpha=.35+r()*.4;x.beginPath();x.arc(r()*1024,r()*256,.8+r()*2.2,0,7);x.fill();}x.globalAlpha=1;}
  else for(i=0;i<2600;i++){x.fillStyle=r()<.5?d.d:"rgba(255,255,255,.35)";x.globalAlpha=.25+r()*.45;var s=1+r()*3;x.fillRect(r()*1024,r()*256,s,s);}
  x.globalAlpha=.78;x.fillStyle=d.band;x.fillRect(0,119,1024,18);x.globalAlpha=1;
  x.fillStyle="rgba(0,0,0,.35)";x.fillRect(0,117,1024,2);x.fillRect(0,137,1024,2);
  var t=tex(c);t.wrapS=T.RepeatWrapping;return t;
}
function gMat(k){if(!STONES[k])k="classic";if(!gMats[k])gMats[k]=std({map:graniteTex(k),roughness:.24,metalness:0,envMapIntensity:1.1});return gMats[k];}
function pf(a){return a.map(function(v){return new T.Vector2(v[0],v[1]);});}
function stoneMesh(){
  var g=new T.Group(),R=C.R,S=stoneMesh;
  if(!S.geo){
    /* 옆모습: 오목한 밑, 둥근 어깨, 살짝 배부른 띠, 오목한 윗면 */
    S.geo=new T.LatheGeometry(pf([[0,.008],[.045,.007],[.06,.0005],[.068,0],[.085,.003],[.108,.010],[.126,.021],[.138,.034],[.1438,.047],[R,.057],[.1438,.067],[.138,.080],[.127,.093],[.111,.104],[.095,.110],[.080,.1135],[.066,.114],[.05,.1125],[0,.111]]),soft()?28:52);
    var uv=S.geo.attributes.uv,ps=S.geo.attributes.position;for(var i=0;i<uv.count;i++){var y=ps.getY(i),q=Math.sqrt(ps.getX(i)*ps.getX(i)+ps.getZ(i)*ps.getZ(i));uv.setXY(i,uv.getX(i),y<.057?.5*Math.pow(q/R,1.6)*.86+.07*(y/.057):1-.5*Math.pow(q/R,1.6)*.86-.07*((.114-y)/.057));}
    /* 손잡이: 색 판, 목, 굽은 막대 */
    S.cap=new T.LatheGeometry(pf([[.0855,.1100],[.0855,.1140],[.0835,.1195],[.076,.1240],[.055,.1262],[0,.1262]]),soft()?20:40);
    S.neck=new T.LatheGeometry(pf([[.030,.124],[.021,.130],[.0165,.140],[.016,.152],[.0175,.160]]),18);S.neck.translate(0,0,.034);
    var cv3=new T.CatmullRomCurve3([[0,.148,.036],[0,.163,.040],[0,.171,.026],[0,.1735,0],[0,.1735,-.035],[0,.1705,-.066],[0,.165,-.084]].map(function(a){return V(a[0],a[1],a[2]);}));
    S.bar=new T.TubeGeometry(cv3,soft()?14:30,.0128,12,false);S.bar.scale(1.28,1,1);
    S.tip=new T.SphereGeometry(.0128,12,10);S.tip.scale(1.28,1,1);S.tip.translate(0,.165,-.084);
    S.ring=new T.TorusGeometry(.0862,.0022,6,40);S.ring.rotateX(Math.PI/2);S.ring.translate(0,.1125,0);
    S.sh=new T.PlaneGeometry(.52,.52);S.halo=new T.RingGeometry(R+.012,R+.05,40);
  }
  var body=new T.Mesh(S.geo,gMat("classic"));g.add(body);
  var hd=[S.cap,S.neck,S.bar,S.tip].map(function(q){var m=new T.Mesh(q,hMats[0]);g.add(m);return m;});
  g.add(new T.Mesh(S.ring,S.steel||(S.steel=std({color:"#c9ced6",metalness:.95,roughness:.25,envMapIntensity:1.6}))));
  var sh=new T.Mesh(S.sh,blob);sh.rotation.x=-Math.PI/2;sh.position.y=.002;sh.renderOrder=1;g.add(sh);
  var hl=new T.Mesh(S.halo,haloM[0]);hl.rotation.x=-Math.PI/2;hl.position.y=.004;hl.renderOrder=2;g.add(hl);
  g.userData={body:body,hd:hd,hl:hl};g.visible=false;scene.add(g);return g;
}
function paintStone(m,t,o){
  var k=(LKS[o]&&LKS[o].stone)||"classic";m.userData.body.material=gMat(k);
  m.userData.hd.forEach(function(x){x.material=hMats[t?1:0];});m.userData.hl.material=haloM[t?1:0];
}
function blobTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,"rgba(14,30,50,.62)");g.addColorStop(.42,"rgba(14,30,50,.48)");g.addColorStop(.62,"rgba(14,30,50,.17)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
var Y0=-9,Y1=34;                                   /* 시트가 깔린 범위(y) */
/* 얼음: 고리·선은 식으로 그려 멀리서도 깨지지 않음. uR 은 거울에 비친 장면(흐리게), uL 은 구운 빛 */
var haloM=[],iceU=null,mirRT=null,mirCam=null,mirMx=null,roomG=null,roofG=null,roomMs=[],hudT=null,hudC=null,info=null,oldEnv=null;
function px1(r,g,b){var t=new T.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.needsUpdate=true;return t;}
function iceMat(){
  iceU={uR:{value:px1(0,0,0)},uL:{value:px1(255,255,255)},uP:{value:px1(128,128,128)},uM:{value:mirMx=new T.Matrix4()},uK:{value:0},uLk:{value:.86},uO:{value:new T.Color()},uI:{value:new T.Color()},uC:{value:new T.Color()},uG:{value:new T.Color("#8fa6bd")}};
  var m=new T.MeshBasicMaterial({color:0xffffff,fog:true});
  m.onBeforeCompile=function(sh){
    for(var k in iceU)sh.uniforms[k]=iceU[k];
    sh.vertexShader="varying vec3 vWp;\n"+sh.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;");
    sh.fragmentShader=`varying vec3 vWp;uniform sampler2D uR,uL,uP;uniform mat4 uM;uniform float uK,uLk;uniform vec3 uO,uI,uC,uG;
float ln(float d,float w){float f=fwidth(d)+1e-5;return clamp((w*.5-abs(d))/f+.5,0.,1.)*min(1.,w/f+.15);}
float dc(float d,float r){return clamp((r-d)/(fwidth(d)+1e-5)+.5,0.,1.);}
vec3 hs(vec3 c,vec2 q,vec3 w){float d=length(q);c=mix(c,uO,dc(d,1.83)*.94);c=mix(c,w,dc(d,1.22));c=mix(c,uI,dc(d,.61)*.94);return mix(c,w,dc(d,.15));}
`+sh.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
{ float y=-vWp.z,cx=vWp.x-4.9*floor((vWp.x+2.45)/4.9);
  vec3 pb=texture2D(uP,vWp.xz*.9).rgb;float fr=texture2D(uP,vWp.xz*vec2(.37,.05)).b;
  vec3 w=uC*uC*vec3(.96,.99,1.02)*(.97+.05*(pb.b-.5)+.05*fr),c=w;
  c=hs(c,vec2(cx,y-28.35),w*1.02);c=hs(c,vec2(cx,y+6.4),w*1.02);
  vec3 rd=vec3(.60,.045,.05),dk=vec3(.035,.05,.10);
  c=mix(c,rd,.92*max(ln(y,.1),ln(y-21.95,.1)));
  c=mix(c,dk,.85*max(max(ln(y-28.35,.02),ln(y+6.4,.02)),max(ln(y-30.18,.02),ln(cx,.02))));
  c=mix(c,uO,.55*ln(abs(cx)-2.32,.035));
  vec3 lc=texture2D(uL,vec2((vWp.x+7.43)/14.86,(9.-vWp.z)/43.)).rgb;vec3 L=uK>.4?lc*2.*uLk:vec3(uLk);
  c*=L*(1.-.10*step(2.45,abs(vWp.x)));
  vec3 vd=normalize(cameraPosition-vWp);float F=mix(.05,.66,pow(1.-clamp(vd.y,0.,1.),3.2));
  vec2 n=(pb.rg-.5);c*=1.+dot(n,vec2(.22,-.34));
  if(uK>.9){
    vec4 q=uM*vec4(vWp,1.);vec2 uv=q.xy/q.w+n*vec2(.014,.05)*min(1.,6./q.w);vec3 rf=vec3(0.);float sw=0.;
    for(int i=-4;i<=4;i++){float t=float(i)/4.,wt=1.-.8*t*t;rf+=wt*texture2D(uR,uv+vec2(0.,t*.030),1.6).rgb;sw+=wt;}
    c=c*(1.-F*.72)+rf/sw*F*1.15;
  }else c=mix(c,uG*uLk,F*.45);
  diffuseColor.rgb=c; }`);
  };
  return m;
}
function build(){
  scene=new T.Scene();var sd=SHEETS.classic;scene.background=new T.Color(sd.bg);scene.fog=new T.Fog(sd.bg,20,46);
  cam=new T.PerspectiveCamera(40,1,.05,80);
  camPos=V(0,3,6);camAt=V(0,0,-20);wantPos=camPos.clone();wantAt=camAt.clone();
  scene.add(grp.hemi=new T.HemisphereLight(0xffffff,0x334455,1.25));
  var l=new T.DirectionalLight(0xfff6e8,1.1);l.position.set(-3,8,4);scene.add(l);grp.sun=l;
  blob=bas({map:blobTex(),transparent:true,depthWrite:false});
  hMats=TEAMC.map(function(c){return std({color:c,roughness:.26,envMapIntensity:1.15});});
  haloM=TEAMC.map(function(c){return bas({color:c,transparent:true,opacity:0,depthWrite:false});});
  var len=Y1-Y0;tMats.ice=iceMat();
  var ice=new T.Mesh(new T.PlaneGeometry(14.86,len),tMats.ice);ice.rotation.x=-Math.PI/2;ice.position.set(0,0,-(Y0+len/2));ice.renderOrder=-1;scene.add(ice);grp.ice=ice;
  /* 모델을 못 받을 때 쓰는 단순한 바깥(바닥·칸막이·불빛) */
  var root=scene;oldEnv=new T.Group();root.add(oldEnv);
  var fl=new T.Mesh(new T.PlaneGeometry(40,80),std({color:"#2a3140",roughness:.9}));fl.rotation.x=-Math.PI/2;fl.position.set(0,-.12,-12);oldEnv.add(fl);
  var bd=std({color:"#3b4658",roughness:.6});
  [-7.35,-2.45,2.45,7.35].forEach(function(x){var b=new T.Mesh(new T.BoxGeometry(.15,.12,len),bd);b.position.set(x,.04,-(Y0+len/2));oldEnv.add(b);});
  var lg=new T.Group();for(var i=0;i<14;i++){var p=new T.Mesh(new T.PlaneGeometry(1.6,.5),bas({color:"#fff6e8",transparent:true,opacity:.18,fog:false}));p.position.set((i%2?1:-1)*8.6,2.6+(i%3)*.5,-(i*2.6-4));p.rotation.y=i%2?-Math.PI/2:Math.PI/2;lg.add(p);}
  oldEnv.add(lg);grp.lights=lg;
  /* 던지는 발판(핵) */
  var hk=new T.Mesh(new T.BoxGeometry(.16,.03,.2),std({color:"#20242c"}));hk.position.set(-.15,.015,-(-6.4-1.83));scene.add(hk);var hk2=hk.clone();hk2.position.x=.15;scene.add(hk2);
  for(var k=0;k<20;k++)stones.push(stoneMesh());
  /* 겨누기: 브룸 자리 표시, 첫 부분 길, 멈출 즈음 선 */
  aimG=new T.Group();scene.add(aimG);
  var tg=new T.Mesh(new T.RingGeometry(.16,.2,32),bas({color:"#1d6fe0",transparent:true,opacity:.85,depthWrite:false}));tg.rotation.x=-Math.PI/2;tg.position.y=.004;aimG.add(tg);
  broomM=broomMesh();aimG.add(broomM);broomM.position.set(0,0,0);
  pathM=new T.Mesh(new T.BufferGeometry(),bas({color:"#1d6fe0",transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide}));scene.add(pathM);
  stopM=new T.Mesh(new T.PlaneGeometry(2*C.W-.1,.06),bas({color:"#f2a93c",transparent:true,opacity:.7,depthWrite:false}));stopM.rotation.x=-Math.PI/2;stopM.position.y=.003;scene.add(stopM);
  aimG.visible=pathM.visible=stopM.visible=false;
  for(k=0;k<2;k++){var b=broomMesh();b.visible=false;scene.add(b);swB.push(b);}
  setSheet("classic");
}
/* 브룸: 천 덮개 머리(밑은 폼), 돌아가는 목, 카본 자루와 손잡이 감개 */
function broomMesh(){
  var S=broomMesh;
  if(!S.hd){
    var q=new T.Shape(),w=.105,h=.036,r=.022;q.moveTo(-w+r,-h);q.lineTo(w-r,-h);q.quadraticCurveTo(w,-h,w,-h+r);q.lineTo(w,h-r);q.quadraticCurveTo(w,h,w-r,h);q.lineTo(-w+r,h);q.quadraticCurveTo(-w,h,-w,h-r);q.lineTo(-w,-h+r);q.quadraticCurveTo(-w,-h,-w+r,-h);
    S.hd=new T.ExtrudeGeometry(q,{depth:.016,bevelEnabled:true,bevelThickness:.005,bevelSize:.005,bevelSegments:2,curveSegments:5});S.hd.rotateX(-Math.PI/2);S.hd.translate(0,.017,0);
    S.pad=new T.BoxGeometry(.20,.016,.066);S.pad.translate(0,.009,0);
    S.nk=new T.CylinderGeometry(.013,.020,.05,14);S.nk.translate(0,.055,.004);
    S.st=new T.CylinderGeometry(.0115,.0125,1.16,12);S.gr=new T.CylinderGeometry(.0145,.0145,.26,12);S.gr.translate(0,.44,0);S.bd=new T.CylinderGeometry(.0132,.0132,.14,12);S.bd.translate(0,-.18,0);
    S.mp=std({color:"#15181e",roughness:.95});S.mk=std({color:"#aeb6c2",metalness:.9,roughness:.3});S.mg=std({color:"#14171d",roughness:.85});
  }
  var g=new T.Group(),hd=new T.Mesh(S.hd,std({color:"#30343c",roughness:.62})),st=new T.Mesh(S.st,std({color:"#c9ccd2",roughness:.28,metalness:.15}));
  g.add(hd);g.add(new T.Mesh(S.pad,S.mp));g.add(new T.Mesh(S.nk,S.mk));
  var bd=new T.Mesh(S.bd,hd.material);st.add(bd);st.add(new T.Mesh(S.gr,S.mg));
  st.position.set(0,.58,.285);st.rotation.x=.49;g.add(st);g.userData={hd:hd,st:st};return g;
}
function paintBroom(b,k){var d=BROOMS[k]||BROOMS.classic;b.userData.hd.material.color.set(d.h);b.userData.st.material.color.set(d.s);}
function setSheet(k){
  var d=SHEETS[k]||SHEETS.classic;look.sheet=SHEETS[k]?k:"classic";
  iceU.uO.value.set(d.o);iceU.uI.value.set(d.i);iceU.uC.value.set(d.ice);iceU.uG.value.set(d.lt).multiplyScalar(.7);
  iceU.uLk.value=look.sheet==="night"?(roomG?.70:.74):roomG?1:.86;
  scene.background.set(roomG?"#05070c":d.bg);if(scene.fog)scene.fog.color.set(d.bg);
  grp.lights.children.forEach(function(p){p.material.color.set(d.lt);});
  /* 경기장 빛깔도 시트에 맞춰 살짝 */
  var tn=new T.Color(TINT[look.sheet]||"#ffffff"),led=new T.Color(d.o).lerp(new T.Color("#ffffff"),.35);
  roomMs.forEach(function(m){if(m.name==="led")m.color.copy(led);else if(m.name==="strip")m.color.set(d.lt).multiplyScalar(look.sheet==="night"?1.5:2.3);else if(!m.userData.fix)m.color.copy(m.userData.c).multiply(tn);});
  dirty=true;
}
var TINT={green:"#e6ffee",violet:"#e2d6ff",sunset:"#ffdcb8",night:"#7f95cf",rink:"#dcf6ff"};
/* ── 경기장 모델 ── */
function loadRoom(){
  var tl=new T.TextureLoader();
  tl.load(A+"room/pebble.webp"+RV,function(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;iceU.uP.value=t;dirty=true;});
  new T.ImageLoader().load(A+"room/granite.webp"+RV,function(im){granImg=im;Object.keys(gMats).forEach(function(k){var m=gMats[k];if(m.map)m.map.dispose();m.map=graniteTex(k);m.needsUpdate=true;});dirty=true;});
  if(/[?&]noroom/.test(location.search))return;
  var base="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
  G3LOAD.wait(Promise.all([import(base+"loaders/GLTFLoader.js"),import(base+"loaders/DRACOLoader.js")])).then(function(m){
    var gl=new m[0].GLTFLoader(),dr=new m[1].DRACOLoader(),X={},left=5;dr.setDecoderPath(base+"libs/draco/gltf/");gl.setDRACOLoader(dr);
    function ok(k,v){X[k]=v;if(--left===0)roomReady(X);}function no(){left=-99;}
    ["hall","roof","nstones","ice"].forEach(function(n){tl.load(A+"room/lm_"+n+".webp"+RV,function(t){t.colorSpace=T.SRGBColorSpace;if(n!=="ice"){t.flipY=false;t.channel=1;}t.anisotropy=2;ok(n,t);},undefined,no);});
    gl.load(A+"room/rink.glb"+RV,function(g){ok("g",g.scene);},undefined,no);
  },function(){});
}
function roomReady(X){
  var cache={},GL={strip:"#fff6e8",led:"#5fd6e6",warm:"#ffc27a",lampw:"#ffe0ae"};
  roomG=X.g;
  roomG.traverse(function(o){
    if(!o.isMesh)return;var p=o;while(p.parent&&p.parent!==roomG)p=p.parent;var root=p.name.replace(/_\d+$/,""),id=o.material.name+"|"+root,m=o.material,c=cache[id];
    if(root==="roof")roofG=p;
    if(!c){
      if(GL[m.name]){c=bas({color:GL[m.name],fog:false});if(m.name!=="led"&&m.name!=="strip"){c.color.multiplyScalar(1.5);c.userData.fix=1;}}
      else if(root==="crowd")c=bas({vertexColors:true,fog:false});
      else{if(m.map)m.map.anisotropy=8;c=bas({map:m.map||null,color:m.color,lightMap:X[root],lightMapIntensity:2*Math.PI,fog:false,side:T.DoubleSide});}
      c.name=m.name;c.userData.c=c.color.clone();cache[id]=c;roomMs.push(c);
    }
    o.material=c;o.matrixAutoUpdate=false;o.updateMatrix();
  });
  scene.add(roomG);oldEnv.visible=false;scene.fog=null;
  /* 큰 점수판 */
  hudC=canvas(1024,384);hudT=tex(hudC);var sc=new T.Mesh(new T.PlaneGeometry(7.55,2.83),bas({map:hudT,fog:false}));sc.position.set(0,5.9,-39.82);roomG.add(sc);
  iceU.uL.value=X.ice;iceU.uK.value=.5;
  grp.hemi.intensity=.55;grp.sun.intensity=.9;grp.sun.position.set(-2,9,3);
  /* 돌에 경기장이 비치게(한 번만) */
  try{var hid=[aimG,pathM,stopM].concat(stones,swB),was=hid.map(function(q){return q.visible;});hid.forEach(function(q){q.visible=false;});
    setSheet(look.sheet);var h=new T.Group();h.position.set(0,1.2,-22);scene.position.set(0,-1.2,22);var pm=new T.PMREMGenerator(ren);envT=pm.fromScene(scene,.02,.1,60).texture;pm.dispose();scene.position.set(0,0,0);scene.updateMatrixWorld(true);scene.environment=envT;hid.forEach(function(q,i){q.visible=was[i];});}catch(e){}
  if(!soft()){mirRT=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});mirCam=new T.PerspectiveCamera();iceU.uR.value=mirRT.texture;iceU.uK.value=1;}
  setSheet(look.sheet);drawInfo();PV.room=true;layout();dirty=true;
}
/* 거울 장면: 카메라를 얼음 아래로 뒤집어 작은 그림으로 한 번 그림 */
var mv=null;
function mirror(){
  if(!mirRT)return;if(!mv)mv={t:V(0,0,0),u:V(0,0,0)};
  var w=Math.max(2,Math.round(ren.domElement.width*.5)),h=Math.max(2,Math.round(ren.domElement.height*.5));if(mirRT.width!==w||mirRT.height!==h)mirRT.setSize(w,h);
  mirCam.position.set(cam.position.x,-cam.position.y,cam.position.z);mirCam.up.set(0,1,0).applyQuaternion(cam.quaternion);mirCam.up.y*=-1;
  cam.getWorldDirection(mv.t);mv.t.y*=-1;mv.t.add(mirCam.position);mirCam.lookAt(mv.t);mirCam.updateMatrixWorld();
  mirCam.near=cam.near;mirCam.far=cam.far;mirCam.projectionMatrix.copy(cam.projectionMatrix);mirCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  mirMx.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
  var a=[grp.ice,aimG,pathM,stopM],v=a.map(function(q){return q.visible;});a.forEach(function(q){q.visible=false;});var rf=roofG&&roofG.visible;if(roofG)roofG.visible=true;
  ren.setRenderTarget(mirRT);ren.render(scene,mirCam);ren.setRenderTarget(null);
  a.forEach(function(q,i){q.visible=v[i];});if(roofG)roofG.visible=rf;
}
/* 경기장 큰 점수판: {p:[빨강, 노랑], left:[남은 돌], end, ends, ham} */
function drawInfo(){
  if(!hudC)return;var x=hudC.getContext("2d"),o=info,f='"IBM Plex Sans KR","Noto Sans KR",system-ui,sans-serif';
  x.fillStyle="#070c16";x.fillRect(0,0,1024,384);x.textAlign="center";x.textBaseline="middle";
  if(!o){x.fillStyle="#5fd6e6";x.font="800 118px "+f;x.fillText("CURLING",512,170);x.fillStyle="#8fa6bd";x.font="600 44px "+f;x.fillText("GAME LOUNGE",512,282);}
  else{[0,1].forEach(function(t){var L=t?530:24;x.fillStyle=TEAMC[t];x.fillRect(L,24,470,14);x.fillStyle="#101a2b";x.fillRect(L,38,470,232);x.fillStyle="#ffffff";x.font="800 210px "+f;x.fillText(o.p[t],L+235,164);
      for(var i=0;i<o.st;i++){x.beginPath();x.arc(L+235+(i-(o.st-1)/2)*46,244,13,0,7);x.fillStyle=i<o.left[t]?TEAMC[t]:"#2a3850";x.fill();}});
    x.fillStyle="#cfe3f2";x.font="700 62px "+f;x.fillText(o.pz?"CHALLENGE":"END "+(o.end>o.ends?"+":o.end+" / "+o.ends),512,330);}
  hudT.needsUpdate=true;dirty=true;
}
/* ── 돌 놓기 ── */
function put(m,x,y){m.position.set(x,0,-y);m.visible=true;}
function setStones(b){
  for(var i=0;i<stones.length;i++){var s=b[i];if(s){paintStone(stones[i],s[2],s[3]);put(stones[i],s[0],s[1]);}else stones[i].visible=false;}
  dirty=true;
}
/* ── 카메라 ── */
/* 위에서 보기: near(가드 자리)부터 하우스 뒤 줄까지가 위·아래 단추 사이에 다 들어오는 높이를 찾음 */
var topK="",topV={h:6.6,c:26.45},tcam=null,tv=null,home=false,homeT=0;
function topH(near){
  var k=W+"x"+H+":"+pad.top+":"+pad.bot+":"+pad.side+":"+near;if(k===topK)return topV;
  if(!tcam){tcam=new T.PerspectiveCamera(40,1,.05,200);tv=new T.Vector3();}
  tcam.fov=cam.fov;tcam.aspect=W/H;tcam.setViewOffset(W,H,pad.side/2,(pad.bot-pad.top)/2,W,H);tcam.updateProjectionMatrix();
  var y0=pad.top+6,y1=H-pad.bot-6,h=6;
  var tc=(near+C.TEE+2.23)/2,TOPC=tc;
  if(y1-y0<60){topK=k;topV={h:14,c:tc};return topV;}
  for(;h<44;h+=.25){
    tcam.position.set(0,h,-(TOPC-h*.22));tcam.lookAt(0,0,-TOPC);tcam.updateMatrixWorld();
    var ok=true;
    [[0,near],[0,C.TEE+1.83+.4],[C.W,C.TEE],[-C.W,C.TEE]].forEach(function(q){
      tv.set(q[0],0,-q[1]).project(tcam);var sy=(1-tv.y)/2*H,sx=(tv.x+1)/2*W;
      if(sy<y0||sy>y1||sx<2||sx>W-2)ok=false;
    });
    if(ok)break;
  }
  topK=k;topV={h:h,c:tc};return topV;
}
/* 위 시점의 앞쪽 끝: 가드 자리까지. 그보다 앞에 멈춘 돌이나 들어오는 돌이 있으면 그 앞까지 */
function topNear(){
  var n=C.TEE-4.7,a=sim?sim.st.s:null;
  if(a)a.forEach(function(q,i){if(!q.out&&q.y>C.HOG-2)n=Math.min(n,i===sim.st.i&&q.m?q.y-1.2:q.y-.4);});
  else stones.forEach(function(m){if(m.visible)n=Math.min(n,-m.position.z-.4);});
  return Math.max(C.HOG-2,Math.floor(n*2)/2);
}
function aimCam(snap){
  var s=sim&&sim.st&&sim.st.s[sim.st.i];
  if(show){wantPos.set(.42,.34,-(show.y-.72));wantAt.set(0,.06,-show.y);if(show.top){wantPos.set(0,6.4,-(C.TEE-3.6));wantAt.set(0,0,-(C.TEE+.2));}}
  else if(sim&&sim.rp){var rp=sim.rp;if(s&&!s.out)rp.fy=Math.max(C.HOG+1.5,Math.min(C.TEE+.6,s.y+.6));if(W/H<.8){wantPos.set(-2.2,1.9,-(rp.fy-5.6));wantAt.set(.1,.1,-(rp.fy+.3));}else{wantPos.set(-2.3,1.25,-(rp.fy-4.4));wantAt.set(.15,.1,-rp.fy);}}
  else if(sim&&s&&!s.out&&s.y<C.HOG-1.5&&!sim.top){wantPos.set(s.x*.55,1.35,-(s.y-3.3));wantAt.set(s.x*.8,.05,-(s.y+7));}
  else if(sim||mode==="top"){var th=topH(topNear());wantPos.set(0,th.h,-(th.c-th.h*.22));wantAt.set(0,0,-th.c);}
  else if(home){var hs=calm?0:Math.sin(homeT*.09);wantPos.set(-1.5+hs*.5,.62,-(C.TEE-4.6));wantAt.set(.35+hs*.2,.62,-(C.TEE+2.2));}
  else{wantPos.set(0,2.5,5.2);wantAt.set(0,0,-(C.TEE*.62));}
  wantOff.x=pad.side/2;wantOff.y=(pad.bot-pad.top)/2;
  if(snap){camPos.copy(wantPos);camAt.copy(wantAt);off.x=wantOff.x;off.y=wantOff.y;}
  dirty=true;
}
function moveCam(dt){
  var k=1-Math.exp(-dt*(sim?3.2:5));
  if(camPos.distanceTo(wantPos)+camAt.distanceTo(wantAt)+(Math.abs(off.x-wantOff.x)+Math.abs(off.y-wantOff.y))/300>.003){camPos.lerp(wantPos,k);camAt.lerp(wantAt,k);off.x+=(wantOff.x-off.x)*k;off.y+=(wantOff.y-off.y)*k;dirty=true;}
}
function applyCam(){
  /* 멀리서 내려다볼수록 near 를 키워 고리 깊이 겹침(깨져 보임)을 막고, 안개도 카메라 거리만큼 밀어 어두워지지 않게 */
  var d=camPos.distanceTo(camAt),nr=Math.max(.05,Math.min(2,camPos.y*.08));
  if(Math.abs(cam.near-nr)>.01){cam.near=nr;cam.updateProjectionMatrix();}
  roofFade();if(scene.fog){scene.fog.near=Math.max(20,d*.95);scene.fog.far=Math.max(46,d+30);}
  cam.position.copy(camPos);cam.lookAt(camAt);cam.setViewOffset(W,H,off.x,off.y,W,H);cam.updateMatrixWorld();
}
/* 위에서 볼 때는 천장을 숨기고, 돌 둘레에 편 색 고리를 부드럽게 켬 */
function roofFade(){
  if(roofG)roofG.visible=camPos.y<6.1;
  var k=show?0:Math.max(0,Math.min(1,(camPos.y-4)/4));haloM.forEach(function(m){m.opacity=.9*k;m.visible=k>.01;});
}
/* 따라가던 시점에서 위 시점으로 옮겨 가는 사이 던진 돌이 화면 밖(아래)으로 빠지지 않게 바라보는 곳을 돌 쪽으로 당김 */
var kv=null,kp=null;
function keepIn(){
  var st=sim&&sim.st;if(!st||!sim.top||camPos.distanceTo(wantPos)<.25)return;
  var th=st.s[st.i];if(!th||th.out)return;
  if(!kv){kv=new T.Vector3();kp=new T.Vector3();}
  var lo=-1+2*Math.min(.45,(pad.bot+24)/H),hi=1-2*Math.min(.3,(pad.top+24)/H);
  for(var n=0;n<8;n++){applyCam();kv.set(th.x,0,-th.y).project(cam);if(kv.z<1&&kv.y>lo&&kv.y<hi&&Math.abs(kv.x)<.95)break;camAt.lerp(kp.set(th.x,0,-th.y),.25);}
}
function layout(){
  var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);cam.aspect=W/H;cam.fov=W/H<.8?52:40;cam.updateProjectionMatrix();aimCam(true);
}
/* ── 겨누기 ── */
function inpOf(){var u=aim.y>1?aim.x/aim.y:0;return E.clampIn({u:u,v:aim.v,c:aim.c});}
function ribbon(pts,w){
  var p=[],idx=[],i;
  for(i=0;i<pts.length;i++){var a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/l*w,ny=dx/l*w;
    p.push(pts[i][0]+nx,.003,-(pts[i][1]+ny),pts[i][0]-nx,.003,-(pts[i][1]-ny));
    if(i&&(i%4)<3){var o=(i-1)*2;idx.push(o,o+1,o+2,o+1,o+3,o+2);}}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(idx);return g;
}
function paintAim(){
  if(!ren) return;
  var on=aim.on&&!sim&&!show;aimG.visible=pathM.visible=stopM.visible=on;
  if(!on){dirty=true;return;}
  aimG.position.set(aim.x,0,-aim.y);broomM.rotation.y=aim.c>0?.35:-.35;
  var key=[aim.x,aim.y,aim.c,aim.v].join(",");
  if(aim.pk!==key){aim.pk=key;
    /* 처음 40% 쯤까지만 길을 보여 줌(끝은 스스로 읽기) */
    var st=E.simStart([],inpOf(),0),a=st.s[0],pts=[[0,0]],lim=Math.min(C.HOG,a.vy*a.vy/(2*C.F)*.42),n=0;
    while(!st.done&&a.y<lim&&n++<3000){E.simStep(st,false);if(n%6===0)pts.push([a.x,a.y]);}
    if(pathM.geometry)pathM.geometry.dispose();pathM.geometry=ribbon(pts,.025);
    var d=aim.v*aim.v/(2*C.F);stopM.position.z=-Math.min(Y1-.5,d);stopM.visible=d<Y1;
  }
  dirty=true;
}
/* ── 굴리기 ── */
function ev(n,v){if(PV.onEvent)PV.onEvent(n,v);}
function frameSim(now){
  var s=sim,st=s.st,log=s.log()||[],i;
  /* 기록이 바뀌었는데 이미 지나간 걸음이면 처음부터 다시(같은 결과가 나옴) */
  var lk=JSON.stringify(log);
  if(lk!==s.lk){var early=99999;for(i=0;i<log.length;i++){var u=s.used[i];if(!u||u[0]!==log[i][0]||u[1]!==log[i][1]){early=log[i][0];break;}}if(s.used.length>log.length)early=0;
    s.used=log.map(function(x){return x.slice();});s.lk=lk;
    if(early<st.k){var k=st.k;st=s.st=E.simStart(s.bef,s.inp,s.team,s.o);s.evn=1e9;while(!st.done&&st.k<k)E.simStep(st,E.swAt(log,st.k));s.evn=st.ev.length;}}
  var want=s.rp?rpStep(s.rp,now):Math.floor((now-s.t0)/1000*60*SPD);
  while(!st.done&&st.k<want) E.simStep(st,E.swAt(log,st.k));
  for(;s.evn<st.ev.length;s.evn++){var e=st.ev[s.evn];if(e[1]==="hit")ev("hit",Math.min(1,e[2]/3));else ev("out",e[2]);}
  for(i=0;i<st.s.length;i++){var a=st.s[i],m=stones[i];if(!m)continue;if(a.out){m.visible=false;continue;}paintStone(m,a.t,a.o);put(m,a.x,a.y);if(a.m)m.rotation.y+=a.c*.016*SPD*(Math.sqrt(a.vx*a.vx+a.vy*a.vy)+.4);}
  for(i=st.s.length;i<stones.length;i++)stones[i].visible=false;
  var th=st.s[st.i],sw=!st.done&&E.swAt(log,st.k)&&th.m;
  var mine=now-rubT<220;   /* 내 손가락·마우스로 문지르는 중이면 브룸이 그 움직임을 따라감 */
  swB.forEach(function(b,j){b.visible=!!sw;if(sw){var w=mine?rubX*(j?-.16:.16):Math.sin(now/70+j*2)*.16;b.position.set(th.x+w,0,-(th.y+.55+j*.3));b.rotation.y=w*2;}});
  if(sw&&now-s.swAt>260){s.swAt=now;ev("sweep",1);}
  if(!s.rp&&!th.out&&th.y>C.HOG-1.5)s.top=true;
  if(st.done){if(!s.end)s.end=now;if(now-s.end>450){var cb=s.cb,res=E.simEnd(st);sim=null;swB.forEach(function(b){b.visible=false;});aimCam(false);if(cb)cb(res);}}
  aimCam(false);
}
/* 느린 다시 보기: 맞는 순간 앞뒤(안 맞으면 멈추기 전)만 느리게, 나머지는 빨리 넘김 */
function rpStep(r,now){var dt=Math.min(.1,(now-r.t)/1000);r.t=now;r.k+=dt*60*(r.k<r.k1?.8:Math.max(SPD,(r.K-r.k1)/80));return Math.floor(r.k);}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.1,(now-lastT)/1000)||0;lastT=now;
  if(sim){frameSim(now);dirty=true;}
  if(home&&!sim&&!show&&!calm&&mode!=="top"){homeT+=dt;aimCam(false);}
  if(show&&showG&&!calm){showG.rotation.y+=dt*.5;dirty=true;}
  moveCam(dt);if(sim)keepIn();
  if(dirty&&G3GPU.go(now)){dirty=false;applyCam();if(PV.frames>1)mirror();ren.render(scene,cam);PV.frames++;}
}
/* ── 손짓: 시트를 눌러 브룸 자리 고르기 ── */
var ray=null,pl=null;
function pick(e){
  var r=cv.getBoundingClientRect(),v=new T.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(v,cam);var p=new T.Vector3();if(!ray.ray.intersectPlane(pl,p))return null;return [p.x,-p.z];
}
/* 누른 곳으로 바로 옮기고, 끌 때는 움직인 만큼의 0.4배만(멀리 있는 하우스라 손 떨림에 덜 예민하게) */
function down(e){if(!aim.on||sim||show)return;var p=pick(e);if(!p||p[1]<C.HOG-2)return;pt={on:true,id:e.pointerId,p0:p,b0:p};try{cv.setPointerCapture(e.pointerId);}catch(_){}if(PV.onPick)PV.onPick(p[0],p[1]);}
function move(e){if(!pt.on||pt.id!==e.pointerId)return;var p=pick(e);if(p&&PV.onPick)PV.onPick(pt.b0[0]+(p[0]-pt.p0[0])*.4,pt.b0[1]+(p[1]-pt.p0[1])*.4);}
function up(e){if(pt.id===e.pointerId)pt={on:false};}
var PV={
  frames:0,onEvent:null,onPick:null,STONES:STONES,BROOMS:BROOMS,SHEETS:SHEETS,TEAMC:TEAMC,TEAMN:TEAMN,SPD:SPD,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;G3LOAD.three(T);ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      ray=new T.Raycaster();pl=new T.Plane(new T.Vector3(0,1,0),0);
      build();layout();loadRoom();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",function(){pt={on:false};});
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b,s){if(pad.top===t&&pad.bot===b&&pad.side===s)return;pad={top:t,bot:b,side:s};if(ren)aimCam(false);},
  setMode:function(m){mode=m==="top"?"top":"back";if(ren)aimCam(false);},mode:function(){return mode;},
  setHome:function(v){v=!!v;if(home===v)return;home=v;homeT=0;if(ren)aimCam(true);},
  setInfo:function(o){var k=JSON.stringify(o||null);if(PV._ik===k)return;PV._ik=k;info=o||null;drawInfo();},
  setStones:function(b){if(ren&&!sim)setStones(b||[]);},
  /* 사람마다 꾸미기 {stone, broom} */
  setLooks:function(map){LKS=map||{};},
  setSheet:function(k){if(ren&&k!==look.sheet)setSheet(k);},
  aimOn:function(o){aim.on=true;aim.x=o.x;aim.y=o.y;aim.c=o.c;aim.v=o.v;aim.pk="";if(ren){paintBroom(broomM,o.broom||"classic");paintAim();aimCam(false);}},
  setAim:function(o){if(o.x!=null)aim.x=o.x;if(o.y!=null)aim.y=o.y;if(o.c)aim.c=o.c;if(o.v)aim.v=o.v;if(o.broom&&ren)paintBroom(broomM,o.broom);paintAim();},
  aimOff:function(){if(!aim.on)return;aim.on=false;pt={on:false};paintAim();},
  input:inpOf,
  /* 던지기를 보여 줌. o: {bef, in, team, o 던진 사람, log() 스위핑 기록, cb(res), late 이미 흐른 ms} */
  play:function(o){
    if(!ren){if(o.cb)o.cb(E.run(o.bef,o.in,o.team,o.log()||[],o.o));return;}
    aim.on=false;paintAim();setStones(o.bef);
    sim={bef:o.bef,inp:o.in,team:o.team,o:o.o,log:o.log,cb:o.cb,t0:performance.now()-(o.late||0),st:E.simStart(o.bef,o.in,o.team,o.o),used:[],lk:"[]",evn:0,end:0,swAt:0,top:false};
    var sb=(LKS[o.o]&&LKS[o.o].broom)||"classic";swB.forEach(function(b){paintBroom(b,sb);});
    ev("throw",1);aimCam(false);
  },
  /* 방금 던진 돌을 가까이서 느리게 한 번 더. 움직임 줄이기 설정이면 보여 주지 않음. 보여 주면 true */
  replay:function(o){
    if(!ren||calm||sim||show) return false;
    var log=o.log||[],st=E.simStart(o.bef,o.in,o.team,o.o),kh=-1,i;
    while(!st.done)E.simStep(st,E.swAt(log,st.k));
    for(i=0;i<st.ev.length;i++)if(st.ev[i][1]==="hit"){kh=st.ev[i][0];break;}
    var K=st.k,k0=Math.max(0,kh>=0?kh-80:K-220),k1=kh>=0?Math.min(K,kh+120):K,now=performance.now();
    st=E.simStart(o.bef,o.in,o.team,o.o);while(st.k<k0)E.simStep(st,E.swAt(log,st.k));
    aim.on=false;paintAim();
    sim={bef:o.bef,inp:o.in,team:o.team,o:o.o,log:function(){return log;},cb:o.cb,t0:now,st:st,used:log.map(function(x){return x.slice();}),lk:JSON.stringify(log),evn:st.ev.length,end:0,swAt:0,top:false,rp:{k:k0,k1:k1,K:K,t:now,fy:C.TEE}};
    var sb=(LKS[o.o]&&LKS[o.o].broom)||"classic";swB.forEach(function(b){paintBroom(b,sb);});
    frameSim(now);aimCam(true);return true;
  },
  replaying:function(){return !!(sim&&sim.rp);},
  busy:function(){return !!sim;},
  topView:function(){return sim?!!sim.top:mode==="top";},
  /* 지금 보여 주는 걸음(스위핑을 누른 때를 알릴 때) */
  step:function(){return sim?sim.st.k:-1;},
  rub:function(dx){rubX=Math.max(-1,Math.min(1,rubX+dx));rubT=performance.now();},
  thrown:function(){var a=sim&&sim.st.s[sim.st.i];return a&&!a.out?[a.x,a.y,a.m]:null;},
  sim:function(){return sim?sim.st:null;},
  stop:function(){sim=null;swB.forEach(function(b){b.visible=false;});aimCam(false);},
  /* 상점: 돌 하나·브룸을 가까이서 보여 줌. tab: stone|broom|sheet */
  setShow:function(tab,stoneK,broomK){
    if(!ren) return;
    if(!tab){show=null;if(showG)showG.visible=false;aimCam(false);return;}
    show={y:12,top:tab==="sheet"};
    if(!showG){showG=new T.Group();var s=stoneMesh();scene.remove(s);s.visible=true;showG.add(s);var b=broomMesh();b.position.set(.3,0,.05);b.rotation.y=.6;showG.add(b);showG.userData={s:s,b:b};scene.add(showG);}
    showG.visible=tab!=="sheet";showG.position.set(0,0,-show.y);
    LKS[-1]={stone:stoneK,broom:broomK};paintStone(showG.userData.s,0,-1);paintBroom(showG.userData.b,broomK);
    aim.on=false;paintAim();aimCam(false);dirty=true;
  }
};
window.PV=PV;
})();
