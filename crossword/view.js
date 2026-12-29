/* 십자말풀이 3D 화면: 뒤에 깔리는 책상(눈금 재단판·글자 나무토막·연필·지우개·자·종이). 판과 뜻풀이는 또렷하게 읽히도록 앞쪽 HTML(game.js)로 그립니다.
   그림은 모두 코드로 만든 것입니다. 쉬는 화면에서는 바뀔 때만 다시 그리고, 첫 화면만 천천히 움직임(초당 30장 이하). 번쩍임 없음. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,mode="demo",t0=0,deskK="mat",mat,blocks=[],sheets=[],key,hemi,
  GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
/* 책상 종류(상점). b=바탕, l=눈금선, k: 무늬(mat 눈금·wood 나뭇결·dots 점·marble 대리석·star 별) */
var DESKS={
  mat:   {b:"#1f6a5c",e:"#174f45",l:"rgba(214,255,238,.34)",k:"mat",acc:"#ffc93c",bg:"#123a33"},
  navy:  {b:"#26407a",e:"#1a2d59",l:"rgba(205,224,255,.34)",k:"mat",acc:"#ffc93c",bg:"#14223f"},
  pink:  {b:"#d98aa4",e:"#b86a86",l:"rgba(255,245,250,.5)",k:"mat",acc:"#ffe08a",bg:"#6d3a4c"},
  oak:   {b:"#b98350",e:"#8a5c32",l:"rgba(80,44,18,.28)",k:"wood",acc:"#ffd35a",bg:"#4a2f1a"},
  walnut:{b:"#5d3d2a",e:"#3c2618",l:"rgba(20,8,2,.4)",k:"wood",acc:"#ffc27a",bg:"#25160d"},
  marble:{b:"#e6e6ea",e:"#bfc0c8",l:"rgba(110,116,130,.28)",k:"marble",acc:"#ffb84a",bg:"#5b5f6b"},
  night: {b:"#161b3a",e:"#0d1026",l:"rgba(220,226,255,.7)",k:"star",acc:"#b9a8ff",bg:"#080a1a"},
  gold:  {b:"#3a2c10",e:"#211806",l:"rgba(255,215,110,.55)",k:"dots",acc:"#ffd766",bg:"#140e04"}
};
var LET="가나다라마바사아자차카타파하";
var BC=["#f3dfb8","#f6c9b0","#cfe3c2","#c4dcec","#f2d58a"];
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function deskTex(k){
  var d=DESKS[k],S=1024,c=canvas(S,S),x=c.getContext("2d"),r=rng(17),i,j;
  x.fillStyle=d.b;x.fillRect(0,0,S,S);x.strokeStyle=d.l;x.fillStyle=d.l;
  if(d.k==="mat"){
    for(i=0;i<=32;i++){x.globalAlpha=i%4?.4:1;x.lineWidth=i%4?1:2.4;x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,S);x.moveTo(0,i*32);x.lineTo(S,i*32);x.stroke();}
    x.globalAlpha=1;x.font="600 20px system-ui,sans-serif";for(i=1;i<8;i++){x.fillText(String(i),i*128+5,20);x.fillText(String(i),5,i*128-5);}
    x.lineWidth=1.6;x.globalAlpha=.6;x.beginPath();x.moveTo(0,S);x.lineTo(S,0);x.stroke();x.beginPath();x.arc(512,512,256,0,7);x.stroke();
  }else if(d.k==="wood"){
    for(i=0;i<8;i++){x.globalAlpha=.10+r()*.14;x.fillRect(0,i*128,S,128);x.globalAlpha=.8;x.fillRect(0,i*128,S,3);
      for(j=0;j<16;j++){var y=i*128+8+r()*112,a=2+r()*5;x.globalAlpha=.25+r()*.4;x.lineWidth=.8+r()*1.6;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(300,y+a,640,y-a*2,S,y+a);x.stroke();}}
  }else if(d.k==="marble"){
    for(i=0;i<26;i++){x.globalAlpha=.2+r()*.6;x.lineWidth=.6+r()*3;var X=r()*S,Y=r()*S;x.beginPath();x.moveTo(X,Y);for(j=0;j<5;j++){X+=60+r()*120;Y+=(r()-.35)*150;x.lineTo(X,Y);}x.stroke();}
  }else if(d.k==="star"){
    for(i=0;i<320;i++){x.globalAlpha=.15+r()*.8;x.beginPath();x.arc(r()*S,r()*S,.6+r()*1.9,0,7);x.fill();}
  }else{for(i=0;i<16;i++)for(j=0;j<16;j++){x.globalAlpha=.75;x.beginPath();x.arc(32+i*64+(j%2?32:0),32+j*64,3.4,0,7);x.fill();}}
  x.globalAlpha=1;var g=x.createRadialGradient(S/2,S/2,S*.3,S/2,S/2,S*.75);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.28)");x.fillStyle=g;x.fillRect(0,0,S,S);
  return tex(c);
}
function faceTex(ch,col){
  var c=canvas(128,128),x=c.getContext("2d");x.fillStyle=col;x.fillRect(0,0,128,128);
  x.strokeStyle="rgba(90,55,25,.35)";x.lineWidth=5;x.strokeRect(9,9,110,110);
  x.fillStyle="#3a2a20";x.font="800 78px 'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(ch,64,69);return tex(c);
}
function std(col,r,m){return new T.MeshStandardMaterial({color:col,roughness:r==null?.7:r,metalness:m||0});}
function mesh(g,m,x,y,z,sh){var o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sh!==false;o.receiveShadow=true;return o;}
function paperTex(){
  var c=canvas(512,512),x=c.getContext("2d"),r=rng(4),i,j;x.fillStyle="#fbf6e9";x.fillRect(0,0,512,512);
  var on=["2,1","2,2","2,3","2,4","1,3","3,3","4,3","5,3","5,4","5,5","5,6","3,6","4,6","6,6","4,1","4,2"];
  for(i=0;i<8;i++)for(j=0;j<8;j++){if(on.indexOf(i+","+j)<0)continue;x.fillStyle="#fff";x.fillRect(36+i*55,36+j*55,55,55);x.strokeStyle="#c7705d";x.lineWidth=3;x.strokeRect(36+i*55,36+j*55,55,55);
    if(r()<.6){x.fillStyle="#33415f";x.font="700 36px 'Malgun Gothic','Noto Sans KR',sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(LET[(i*3+j)%14],63+i*55,65+j*55);}}
  return tex(c);
}
function build(){
  scene=new T.Scene();var d=DESKS[deskK];scene.background=new T.Color(d.bg);
  cam=new T.PerspectiveCamera(38,1,.1,100);
  hemi=new T.HemisphereLight(0xfff6e6,0x26302c,1.15);scene.add(hemi);
  key=new T.DirectionalLight(0xfff0d2,1.7);key.position.set(-5,9,3.5);key.castShadow=true;var s=GP.shadow(1024);key.shadow.mapSize.set(s,s);
  var sc=key.shadow.camera;sc.left=-10;sc.right=10;sc.top=9;sc.bottom=-9;sc.far=30;key.shadow.radius=4;key.shadow.bias=-.0006;scene.add(key);
  mat=new T.Mesh(new T.PlaneGeometry(26,26),new T.MeshStandardMaterial({map:deskTex(deskK),roughness:.85}));mat.rotation.x=-Math.PI/2;mat.receiveShadow=true;scene.add(mat);
  /* 글자 나무토막: 화면 가장자리에 흩어 놓음(가운데는 판 자리) */
  var bg=new T.BoxGeometry(.92,.92,.92),wood=std("#e5c897",.75),P=[[-5.6,-3.1,.3],[-4.5,-3.6,-.2],[-5.1,-3.3,.12,1],[5.4,-3.4,-.35],[6.4,-2.6,.2],[5.9,2.6,.5],[-6.2,1.6,-.4],[-6.4,3.2,.2],[-5.3,3.8,.6],[6.6,3.7,-.15],[1.9,-4.7,.25],[-1.6,-4.9,-.3],[3.4,4.9,.15],[-2.7,5,-.2]];
  P.forEach(function(p,i){
    var top=new T.MeshStandardMaterial({map:faceTex(LET[(i*5+3)%14],BC[i%5]),roughness:.7}),side=new T.MeshStandardMaterial({map:faceTex(LET[(i*3+8)%14],BC[(i+2)%5]),roughness:.7});
    var m=mesh(bg,[wood,side,top,wood,side,wood],p[0],.46+(p[3]?.92:0),p[1]);m.rotation.y=p[2];scene.add(m);blocks.push(m);
  });
  /* 연필 두 자루 */
  function pencil(col,x,z,rot){
    var g=new T.Group(),b=mesh(new T.CylinderGeometry(.13,.13,3.4,6),std(col,.5),0,0,0),tip=mesh(new T.ConeGeometry(.13,.42,6),std("#ecc797",.8),0,1.91,0),lead=mesh(new T.ConeGeometry(.045,.15,6),std("#2b2b30",.5),0,2.06,0),
      band=mesh(new T.CylinderGeometry(.137,.137,.24,12),std("#c9ccd2",.35,.6),0,-1.8,0),er=mesh(new T.CylinderGeometry(.13,.13,.26,12),std("#ef8f94",.9),0,-2.02,0);
    g.add(b,tip,lead,band,er);g.rotation.set(Math.PI/2,0,rot);g.position.set(x,.13,z);scene.add(g);
  }
  pencil("#f2b92e",6.6,.4,.25);pencil("#e4604e",-7.1,-.9,-.35);
  /* 지우개 */
  var er=new T.Group();er.add(mesh(new T.BoxGeometry(1.5,.42,.72),std("#fafafa",.9),.3,.21,0),mesh(new T.BoxGeometry(1,.46,.76),std("#3f77c9",.7),-.1,.23,0));er.position.set(4.6,0,4.1);er.rotation.y=.4;scene.add(er);
  /* 자 */
  var rc=canvas(512,64),x=rc.getContext("2d");x.fillStyle="#f6d98d";x.fillRect(0,0,512,64);x.fillStyle="#5a3e1a";for(var i=0;i<=50;i++)x.fillRect(6+i*10,0,1.6,i%10===0?26:i%5===0?19:12);
  var ruler=mesh(new T.BoxGeometry(5.4,.07,.72),[std("#e3c06c"),std("#e3c06c"),new T.MeshStandardMaterial({map:tex(rc),roughness:.6}),std("#e3c06c"),std("#e3c06c"),std("#e3c06c")],-4,.04,-5);ruler.rotation.y=.16;scene.add(ruler);
  /* 가운데 종이(첫 화면에서 보임) */
  var pm=new T.MeshStandardMaterial({map:paperTex(),roughness:.95}),pw=mesh(new T.BoxGeometry(4.4,.03,4.4),[std("#f3ecdb"),std("#f3ecdb"),pm,std("#f3ecdb"),std("#f3ecdb"),std("#f3ecdb")],.2,.02,.2,false);pw.rotation.y=-.12;scene.add(pw);sheets.push(pw);
  var p2=mesh(new T.BoxGeometry(4.4,.02,4.4),std("#efe5cd",.95),-.2,.008,-.1,false);p2.rotation.y=.16;scene.add(p2);sheets.push(p2);
}
function size(){W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;ren.setPixelRatio(GP.ratio(W,H,1.5));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true;}
function place(){
  sheets.forEach(function(o){o.visible=mode==="demo";});   /* 놀 때는 판 뒤에 종이 글자가 겹쳐 보이지 않게 */
  var a=W/H,h=a<.8?19:a<1.3?15:12.4,s=mode==="demo"?Math.sin(t0)*.7:0;
  cam.position.set(s,h,mode==="demo"?h*.42:h*.16);cam.lookAt(s*.4,0,0);
}
var last=0;
function loop(now){
  requestAnimationFrame(loop);if(document.hidden||!ren) return;
  var rd=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(mode==="demo"&&!rd){if(now-last<33)return;last=now;t0+=.004;dirty=true;}
  if(!dirty||!GP.go(now)) return;dirty=false;place();ren.render(scene,cam);
}
var FV=window.FV={
  DESKS:DESKS,
  init:function(c){cv=c;return import("three").then(function(m){
    T=m;ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"low-power"}));GP.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
    ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.shadowMap.needsUpdate=true;
    build();size();addEventListener("resize",size);
    cv.addEventListener("webglcontextrestored",function(){ren.shadowMap.needsUpdate=true;dirty=true;});   /* 그래픽이 끊겼다 돌아오면 그림자까지 다시 그림 */
    requestAnimationFrame(loop);});},
  ready:function(){return !!ren;},
  demo:function(){if(mode!=="demo"){mode="demo";dirty=true;}},
  play:function(){if(mode!=="play"){mode="play";dirty=true;}},
  setDesk:function(k){k=DESKS[k]?k:"mat";var d=DESKS[k];document.body.style.setProperty("--acc",d.acc);if(k===deskK||!mat){deskK=k;return;}deskK=k;mat.material.map.dispose();mat.material.map=deskTex(k);mat.material.needsUpdate=true;scene.background.set(d.bg);dirty=true;},
  desk:function(){return deskK;}
};
})();
