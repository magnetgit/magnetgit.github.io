/* 지뢰찾기 대전 3D 화면: 뒤에 깔리는 들판(땅·나무 울타리·조명)과 첫 화면의 칸 몇 개와 작은 깃발.
   판 자체는 또렷하고 빠르게 보이도록 앞쪽 HTML 칸(game.js)으로 그립니다. 그림은 모두 코드로 만든 것입니다.
   쉬는 화면에서는 다시 그리지 않고(바뀔 때만 한 장), 첫 화면만 천천히 돌며 초당 30장 이하로 그립니다. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,mode="demo",ground,rim,deco=[],flag,tableK="classic",t0=0,GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
var TABLES={
  classic:{ground:"#4f8a3c",deep:"#24461c",rim:"#6b4a2a",acc:"#ffd35a",tile:"#7fb36a"},
  sand:{ground:"#d6b06a",deep:"#8a6a34",rim:"#6e5232",acc:"#ffe1a0",tile:"#e6c98c",dune:true},
  snow:{ground:"#dfe8f0",deep:"#8fa3b8",rim:"#4e5c6c",acc:"#9fd0ff",tile:"#f3f7fb",snow:true},
  sea:{ground:"#3f9fb8",deep:"#174c66",rim:"#cfb27a",acc:"#bff1ff",tile:"#e8d6a6",wave:true},
  autumn:{ground:"#b4632a",deep:"#5a2a12",rim:"#3a2414",acc:"#ffc06a",tile:"#d88a44",leaf:true},
  night:{ground:"#1f2a52",deep:"#080c20",rim:"#1a1430",acc:"#b9a8ff",tile:"#3a4a86",stars:true},
  gold:{ground:"#5a4416",deep:"#1c1204",rim:"#8a6418",acc:"#ffd766",tile:"#c9a046",gold:true}
};
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function groundTex(k){
  var d=TABLES[k]||TABLES.classic,S=1024,c=canvas(S,S),x=c.getContext("2d"),r=rng(7),i;
  var g=x.createRadialGradient(S/2,S/2,S*.08,S/2,S/2,S*.74);g.addColorStop(0,d.ground);g.addColorStop(1,d.deep);x.fillStyle=g;x.fillRect(0,0,S,S);
  for(i=0;i<9000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.02+r()*.04)+")";x.fillRect(r()*S,r()*S,1+r()*2,1+r()*2);}
  if(d.dune){x.strokeStyle="rgba(120,80,30,.16)";x.lineWidth=5;for(i=0;i<26;i++){var y=r()*S;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(S*.3,y-40,S*.6,y+40,S,y);x.stroke();}}
  if(d.snow)for(i=0;i<500;i++){x.fillStyle="rgba(255,255,255,"+(.3+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*S,1+r()*2.5,0,7);x.fill();}
  if(d.wave){x.strokeStyle="rgba(255,255,255,.14)";x.lineWidth=3;for(i=0;i<40;i++){var wy=r()*S,wx=r()*S;x.beginPath();x.arc(wx,wy,20+r()*30,Math.PI*1.1,Math.PI*1.9);x.stroke();}}
  if(d.leaf)for(i=0;i<220;i++){x.fillStyle=["rgba(255,170,60,.5)","rgba(200,70,30,.45)","rgba(255,220,120,.4)"][i%3];x.save();x.translate(r()*S,r()*S);x.rotate(r()*7);x.beginPath();x.ellipse(0,0,7,3.5,0,0,7);x.fill();x.restore();}
  if(d.stars)for(i=0;i<260;i++){x.fillStyle="rgba(255,255,255,"+(.15+r()*.5)+")";x.beginPath();x.arc(r()*S,r()*S,.6+r()*1.6,0,7);x.fill();}
  if(d.gold){x.strokeStyle="rgba(255,215,102,.2)";x.lineWidth=3;for(i=0;i<6;i++){x.beginPath();x.arc(S/2,S/2,S*(.16+i*.07),0,7);x.stroke();}}
  x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=2;for(i=1;i<16;i++){x.beginPath();x.moveTo(i*S/16,0);x.lineTo(i*S/16,S);x.moveTo(0,i*S/16);x.lineTo(S,i*S/16);x.stroke();}
  return tex(c);
}
function numTex(n){
  var c=canvas(128,128),x=c.getContext("2d"),COL=["","#2a62d6","#2f8a3a","#d23a2f","#5b3aa8"];
  x.fillStyle="#efe6d2";x.fillRect(0,0,128,128);x.strokeStyle="rgba(0,0,0,.15)";x.lineWidth=6;x.strokeRect(3,3,122,122);
  if(n){x.fillStyle=COL[n];x.font="bold 84px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(String(n),64,70);}
  return tex(c);
}
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(38,1,.1,100);
  scene.add(new T.HemisphereLight(0xfff4e0,0x1a1410,1.1));
  var sun=new T.DirectionalLight(0xfff1d6,1.6);sun.position.set(3,9,4);sun.castShadow=true;sun.shadow.mapSize.set(GP.shadow(512),GP.shadow(512));
  var sc=sun.shadow.camera;sc.left=-6;sc.right=6;sc.top=6;sc.bottom=-6;scene.add(sun);
  ground=new T.Mesh(new T.PlaneGeometry(16,12),new T.MeshStandardMaterial({map:groundTex(tableK),roughness:.95}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  var rm=new T.MeshStandardMaterial({color:TABLES[tableK].rim,roughness:.7});rim=rm;
  [[0,-6.2,16.6,.3],[0,6.2,16.6,.3],[-8.1,0,.3,12],[8.1,0,.3,12]].forEach(function(b){var m=new T.Mesh(new T.BoxGeometry(b[2],.4,b[3]),rm);m.position.set(b[0],.18,b[1]);m.castShadow=true;scene.add(m);});
  /* 첫 화면: 닫힌 칸(볼록한 덮개) 몇 개, 열린 숫자 칸 몇 개, 작은 깃발 하나 */
  var tg=new T.BoxGeometry(.9,.18,.9),og=new T.BoxGeometry(.9,.04,.9),tm=new T.MeshStandardMaterial({color:TABLES[tableK].tile,roughness:.6});
  var lay=[[0,0,"c"],[1,0,"c"],[2,0,"f"],[-1,0,1],[-2,0,0],[0,1,1],[1,1,2],[2,1,"c"],[-1,1,0],[-2,1,0],[0,-1,"c"],[1,-1,"c"],[-1,-1,2],[-2,-1,1],[2,-1,"c"]];
  lay.forEach(function(L){
    var m;
    if(typeof L[2]==="number"){var mats=[0,0,0,0,0,0].map(function(){return new T.MeshStandardMaterial({color:0xd9cfb8,roughness:.8});});mats[2]=new T.MeshStandardMaterial({map:numTex(L[2]),roughness:.8});m=new T.Mesh(og,mats);m.position.set(L[0]*.98,.02,L[1]*.98+.4);}
    else{m=new T.Mesh(tg,tm);m.position.set(L[0]*.98,.09,L[1]*.98+.4);m.castShadow=true;}
    m.receiveShadow=true;scene.add(m);deco.push(m);
    if(L[2]==="f"){
      flag=new T.Group();
      var pole=new T.Mesh(new T.CylinderGeometry(.025,.025,.8,8),new T.MeshStandardMaterial({color:0x3a3028}));pole.position.y=.4;flag.add(pole);
      var cloth=new T.Mesh(new T.BufferGeometry().setFromPoints([new T.Vector3(0,.78,0),new T.Vector3(.42,.66,0),new T.Vector3(0,.52,0)]),new T.MeshStandardMaterial({color:0xe0483a,side:T.DoubleSide}));
      cloth.geometry.computeVertexNormals();flag.add(cloth);flag.position.set(L[0]*.98,.18,L[1]*.98+.4);flag.traverse(function(o){o.castShadow=true;});scene.add(flag);deco.push(flag);
    }
  });
}
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,1.5));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true;
}
function place(){
  var a=W/H;
  if(mode==="demo"){var r=a<.8?9.5:7.2;cam.position.set(Math.sin(t0)*1.2,r,r*.62+Math.cos(t0)*.6);cam.lookAt(0,0,.4);deco.forEach(function(m){m.visible=true;});if(flag)flag.rotation.y=Math.sin(t0*6)*.25;}
  else{cam.position.set(0,a<.8?15:11,a<.8?1.2:2.2);cam.lookAt(0,0,0);deco.forEach(function(m){m.visible=false;});}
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
    ren.shadowMap.enabled=true;ren.outputColorSpace=T.SRGBColorSpace;ren.setClearColor(0x0e140c,1);
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);
  });},
  ready:function(){return !!ren;},
  demo:function(){mode="demo";dirty=true;},
  play:function(){mode="play";dirty=true;},
  setTable:function(k){k=TABLES[k]?k:"classic";if(k===tableK||!ground){tableK=k;return;}tableK=k;ground.material.map.dispose();ground.material.map=groundTex(k);ground.material.needsUpdate=true;rim.color.set(TABLES[k].rim);
    deco.forEach(function(m){if(m.geometry&&m.geometry.parameters&&m.geometry.parameters.height>.1&&m.material&&m.material.color)m.material.color.set(TABLES[k].tile);});dirty=true;},
  table:function(){return tableK;}
};
})();
