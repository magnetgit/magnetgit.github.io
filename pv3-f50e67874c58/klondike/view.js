/* 클론다이크 3D 화면(프리셀·스파이더와 같은 탁자): 뒤에 깔리는 카드 탁자(펠트·나무 테두리·조명)와 첫 화면의 부채꼴 카드.
   카드 놀이 자체는 또렷하고 빠르게 보이도록 앞쪽 HTML 카드(game.js)로 그립니다. 그림은 모두 코드로 만든 것입니다.
   쉬는 화면에서는 다시 그리지 않고(바뀔 때만 한 장), 첫 화면만 천천히 돌며 초당 30장 이하로 그립니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,mode="demo",felt,rim,fan=[],tableK="classic",t0=0,GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
var TABLES={
  classic:{felt:"#1f6b46",deep:"#0f3a26",rim:"#5a3a22",acc:"#f2b63c"},
  navy:{felt:"#1f4f7a",deep:"#0c2440",rim:"#3b2b22",acc:"#9cc8ff"},
  wine:{felt:"#7a2238",deep:"#3a0c18",rim:"#2e1d14",acc:"#ffb3c2"},
  wood:{felt:"#8a5a34",deep:"#4a2c16",rim:"#2e1b0e",acc:"#ffd59a",grain:true},
  slate:{felt:"#3c4450",deep:"#1a1e24",rim:"#14171c",acc:"#cfd8e3"},
  night:{felt:"#1d2350",deep:"#090b22",rim:"#1a1430",acc:"#b9a8ff",stars:true},
  gold:{felt:"#3a2a10",deep:"#140c02",rim:"#6b4a12",acc:"#ffd766",gold:true}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function feltTex(k){
  var d=TABLES[k]||TABLES.classic,S=1024,c=canvas(S,S),x=c.getContext("2d"),r=rng(11),i;
  var g=x.createRadialGradient(S/2,S/2,S*.08,S/2,S/2,S*.72);g.addColorStop(0,d.felt);g.addColorStop(1,d.deep);x.fillStyle=g;x.fillRect(0,0,S,S);
  for(i=0;i<9000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.02+r()*.03)+")";x.fillRect(r()*S,r()*S,1+r()*2,1);}
  if(d.grain){x.strokeStyle="rgba(40,20,5,.18)";for(i=0;i<120;i++){var y=r()*S;x.lineWidth=1+r()*3;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y+r()*30-15,S*.6,y+r()*30-15,S,y);x.stroke();}}
  if(d.stars)for(i=0;i<260;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*S,.6+r()*1.6,0,7);x.fill();}
  if(d.gold){x.strokeStyle="rgba(255,215,102,.22)";x.lineWidth=3;for(i=0;i<6;i++){x.beginPath();x.arc(S/2,S/2,S*(.18+i*.07),0,7);x.stroke();}}
  x.strokeStyle="rgba(255,255,255,.08)";x.lineWidth=4;x.setLineDash([18,14]);x.strokeRect(S*.06,S*.06,S*.88,S*.88);
  return tex(c);
}
function faceTex(i){
  var c=canvas(200,280),x=c.getContext("2d"),SU=["♣","◆","♥","♠"],RK=["A","K","Q","7","3"],s=i%4,red=s===1||s===2;
  x.fillStyle="#fbf8f1";x.fillRect(0,0,200,280);x.strokeStyle="#d8d2c4";x.lineWidth=6;x.strokeRect(3,3,194,274);
  x.fillStyle=red?"#c8342b":"#1f2328";x.font="bold 56px system-ui,sans-serif";x.textBaseline="top";x.fillText(RK[i%5],16,12);
  x.font="48px system-ui,sans-serif";x.fillText(SU[s],18,70);x.font="120px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(SU[s],100,170);
  return tex(c);
}
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(38,1,.1,100);
  scene.add(new T.HemisphereLight(0xfff4e0,0x1a1410,1.1));
  var sun=new T.DirectionalLight(0xfff1d6,1.6);sun.position.set(3,9,4);sun.castShadow=true;sun.shadow.mapSize.set(GP.shadow(1024),GP.shadow(1024));
  var sc=sun.shadow.camera;sc.left=-8;sc.right=8;sc.top=8;sc.bottom=-8;scene.add(sun);
  felt=new T.Mesh(new T.PlaneGeometry(16,12),new T.MeshStandardMaterial({map:feltTex(tableK),roughness:.95}));felt.rotation.x=-Math.PI/2;felt.receiveShadow=true;scene.add(felt);
  var rm=new T.MeshStandardMaterial({color:TABLES[tableK].rim,roughness:.6});rim=rm;
  [[0,-6.25,16.8,.5],[0,6.25,16.8,.5],[-8.15,0,.5,12],[8.15,0,.5,12]].forEach(function(b){var m=new T.Mesh(new T.BoxGeometry(b[2],.35,b[3]),rm);m.position.set(b[0],.12,b[1]);m.castShadow=true;scene.add(m);});
  var geo=new T.BoxGeometry(1.3,.02,1.82);
  for(var i=0;i<5;i++){
    var mats=[0,0,0,0,0,0].map(function(){return new T.MeshStandardMaterial({color:0xf5f1e8,roughness:.5});});mats[2]=new T.MeshStandardMaterial({map:faceTex(i),roughness:.45});
    var m=new T.Mesh(geo,mats);m.castShadow=true;m.position.set((i-2)*.55,.03+i*.012,.6+Math.abs(i-2)*.12);m.rotation.y=(2-i)*.22;scene.add(m);fan.push(m);
  }
}
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,1.5));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true;
}
function place(){
  var a=W/H;
  if(mode==="demo"){var r=a<.8?9.5:7.2;cam.position.set(Math.sin(t0)*1.2,r,r*.62+Math.cos(t0)*.6);cam.lookAt(0,0,.4);fan.forEach(function(m){m.visible=true;});}
  else{cam.position.set(0,a<.8?15:11,a<.8?1.2:2.2);cam.lookAt(0,0,0);fan.forEach(function(m){m.visible=false;});}
}
var last=0;
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||!ren) return;
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(mode==="demo"&&!reduce){if(now-last<33)return;last=now;t0+=.004;dirty=true;}
  if(!dirty||!GP.go(now)) return;
  dirty=false;place();ren.render(scene,cam);
}
var FV=window.FV={
  TABLES:TABLES,
  init:function(c){cv=c;return import("three").then(function(m){
    T=m;ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"low-power"}));GP.tune(ren,T);
    ren.shadowMap.enabled=true;ren.outputColorSpace=T.SRGBColorSpace;ren.setClearColor(0x0d1410,1);
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);
  });},
  ready:function(){return !!ren;},
  demo:function(){mode="demo";dirty=true;},
  play:function(){mode="play";dirty=true;},
  setTable:function(k){k=TABLES[k]?k:"classic";if(k===tableK||!felt){tableK=k;return;}tableK=k;felt.material.map.dispose();felt.material.map=feltTex(k);felt.material.needsUpdate=true;rim.color.set(TABLES[k].rim);dirty=true;},
  table:function(){return tableK;}
};
})();
