/* 퀴즈쇼 3D 화면: 뒤에 깔리는 무대(둥근 무대·고리 조명·뒤 화면·참가자 수만큼의 단상·위에서 내려오는 조명 기둥).
   문제와 보기는 또렷하게 읽히도록 앞쪽 HTML(game.js)로 그립니다. 그림은 모두 코드로 만든 것입니다.
   - 쉬는 화면(대기실·게임 중)에서는 바뀔 때만 다시 그림. 첫 화면만 천천히 돌며 초당 30장 이하.
   - 정답/오답이 나오면 고리 조명 색이 0.6초 동안 부드럽게 바뀜(번쩍임 없음). 움직임 줄이기 설정이면 돌지 않음.
   - 그림자는 쓰지 않음(가벼움). */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,mode="demo",t0=0,stageK="classic",seatN=0,meSeat=-1,
  floor,ringA,ringB,screen,beams=[],pods=[],podG,podTop,glow={c:null,from:null,to:null,s:0,dur:600},GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
var STAGES={
  classic:{bg:"#0d1030",floor:"#1d2150",floor2:"#121436",ring:"#5aa0ff",ring2:"#ffd35a",beam:"#8fb4ff",scr:["#1a2a6a","#3a2a7a"],acc:"#ffd35a"},
  sunny:  {bg:"#1d3550",floor:"#f2e6c8",floor2:"#d9c59a",ring:"#ff9f5a",ring2:"#3cc47c",beam:"#fff2c8",scr:["#3a8fd8","#7ac4ff"],acc:"#ffb84a"},
  forest: {bg:"#0b1f14",floor:"#2c4a2a",floor2:"#1a2e18",ring:"#9bc53d",ring2:"#f0e08a",beam:"#d8f2a8",scr:["#1d4a2a","#3a6a2a"],acc:"#c9f06a"},
  ocean:  {bg:"#06202e",floor:"#14506a",floor2:"#0a3044",ring:"#4fe0d0",ring2:"#bff1ff",beam:"#a8f0ff",scr:["#0a4a6a","#1a7a9a"],acc:"#7ff0e0"},
  retro:  {bg:"#2a0c10",floor:"#6a1a22",floor2:"#3a0c12",ring:"#ffb03a",ring2:"#ff6a5a",beam:"#ffd8a0",scr:["#5a1a1a","#8a3a1a"],acc:"#ffc94a"},
  night:  {bg:"#05060f",floor:"#151a36",floor2:"#0a0c1c",ring:"#b9a8ff",ring2:"#7fd8ff",beam:"#c8c0ff",scr:["#10143a","#2a1a5a"],acc:"#c9b8ff",stars:true},
  aurora: {bg:"#04121a",floor:"#0e2a36",floor2:"#081a22",ring:"#6af0b0",ring2:"#b088ff",beam:"#a8ffd8",scr:["#0a3a3a","#3a1a6a"],acc:"#8affc8",stars:true},
  gold:   {bg:"#140e04",floor:"#3a2a0a",floor2:"#1c1404",ring:"#ffd766",ring2:"#fff1a8",beam:"#ffe7a0",scr:["#4a3408","#8a6418"],acc:"#ffd766"},
  galaxy: {bg:"#08041a",floor:"#24104a",floor2:"#120828",ring:"#ff7ad8",ring2:"#7ab8ff",beam:"#e0b8ff",scr:["#2a0a5a","#0a2a6a"],acc:"#ff9ae0",stars:true}
};
var SEATC=["#e8604c","#f0b429","#2fa58e","#6a6fd8","#d46fb0","#4fb3d9","#9bc53d","#c98a4b","#ff7f6e","#7fd3c0","#b48cff","#ffd35a","#5aa0ff","#ff9f5a","#3cc47c","#e2557e","#8fb4ff","#c9f06a","#d8a62a","#7a9cff"];
function canvas(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function tex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function floorTex(k){
  var d=STAGES[k],S=512,c=canvas(S,S),x=c.getContext("2d"),r=rng(11),i;
  var g=x.createRadialGradient(S/2,S/2,S*.05,S/2,S/2,S*.5);g.addColorStop(0,d.floor);g.addColorStop(1,d.floor2);x.fillStyle=g;x.fillRect(0,0,S,S);
  x.strokeStyle="rgba(255,255,255,.06)";x.lineWidth=2;for(i=1;i<8;i++){x.beginPath();x.arc(S/2,S/2,i*S/16,0,7);x.stroke();}
  for(i=0;i<16;i++){var a=i/16*Math.PI*2;x.beginPath();x.moveTo(S/2,S/2);x.lineTo(S/2+Math.cos(a)*S/2,S/2+Math.sin(a)*S/2);x.stroke();}
  if(d.stars)for(i=0;i<160;i++){x.fillStyle="rgba(255,255,255,"+(.1+r()*.4)+")";x.beginPath();x.arc(r()*S,r()*S,.5+r()*1.3,0,7);x.fill();}
  return tex(c);
}
function screenTex(k){
  var d=STAGES[k],c=canvas(1024,384),x=c.getContext("2d"),r=rng(5),i,j;
  var g=x.createLinearGradient(0,0,1024,384);g.addColorStop(0,d.scr[0]);g.addColorStop(1,d.scr[1]);x.fillStyle=g;x.fillRect(0,0,1024,384);
  /* 물음표·느낌표 무늬 타일(글꼴 없이 그려도 되는 기호만) */
  x.font="bold 54px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
  for(i=0;i<16;i++)for(j=0;j<6;j++){x.fillStyle="rgba(255,255,255,"+(.04+r()*.07)+")";x.fillText(r()<.7?"?":"!",32+i*64,32+j*64);}
  x.strokeStyle=d.acc;x.globalAlpha=.55;x.lineWidth=6;x.strokeRect(10,10,1004,364);x.globalAlpha=1;
  x.fillStyle="rgba(255,255,255,.9)";x.font="900 120px system-ui,sans-serif";x.fillText("QUIZ",512,190);
  return tex(c);
}
function build(){
  scene=new T.Scene();
  cam=new T.PerspectiveCamera(40,1,.1,100);
  scene.add(new T.HemisphereLight(0xdfe8ff,0x140c20,.9));
  var key=new T.DirectionalLight(0xfff1d6,1.1);key.position.set(2,8,6);scene.add(key);
  var d=STAGES[stageK];
  floor=new T.Mesh(new T.CylinderGeometry(6,6.3,.4,64),new T.MeshStandardMaterial({map:floorTex(stageK),roughness:.55,metalness:.1}));floor.position.y=-.2;scene.add(floor);
  ringA=new T.Mesh(new T.TorusGeometry(6.1,.06,8,96),new T.MeshStandardMaterial({color:0x111111,emissive:new T.Color(d.ring),emissiveIntensity:1.1}));ringA.rotation.x=Math.PI/2;ringA.position.y=.02;scene.add(ringA);
  ringB=new T.Mesh(new T.TorusGeometry(2.2,.05,8,64),new T.MeshStandardMaterial({color:0x111111,emissive:new T.Color(d.ring2),emissiveIntensity:1}));ringB.rotation.x=Math.PI/2;ringB.position.y=.02;scene.add(ringB);
  screen=new T.Mesh(new T.PlaneGeometry(10,3.75),new T.MeshBasicMaterial({map:screenTex(stageK)}));screen.position.set(0,3.4,-6.4);scene.add(screen);
  var frame=new T.Mesh(new T.BoxGeometry(10.5,4.2,.2),new T.MeshStandardMaterial({color:0x14121c,roughness:.6}));frame.position.set(0,3.4,-6.55);scene.add(frame);
  /* 위에서 내려오는 빛 기둥(투명, 겹쳐 더함) */
  var bg=new T.ConeGeometry(1.1,7,24,1,true);bg.translate(0,-3.5,0);
  for(var i=0;i<4;i++){var m=new T.Mesh(bg,new T.MeshBasicMaterial({color:new T.Color(d.beam),transparent:true,opacity:.07,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
    m.position.set(-4.5+i*3,7,-2.5);m.rotation.z=(i-1.5)*.12;scene.add(m);beams.push(m);}
  podG=new T.CylinderGeometry(.36,.42,.7,20);podTop=new T.CylinderGeometry(.37,.37,.06,20);
  scene.background=new T.Color(d.bg);
}
/* 참가자 수만큼 단상을 무대 위 반원으로 */
function layoutPods(){
  pods.forEach(function(p){scene.remove(p);p.children.forEach(function(c){if(c.material)c.material.dispose();});});pods=[];
  var n=seatN;if(!n) {dirty=true;return;}
  var rows=n>12?2:1,per=Math.ceil(n/rows);
  for(var i=0;i<n;i++){
    var row=rows===2&&i>=per?1:0,k=row?i-per:i,cnt=row?n-per:per,R=row?4.9:3.9,a0=-1.15,a1=1.15,a=cnt>1?a0+(a1-a0)*k/(cnt-1):0;
    var g=new T.Group(),col=new T.Color(SEATC[i%SEATC.length]);
    var b=new T.Mesh(podG,new T.MeshStandardMaterial({color:0x2a2a38,roughness:.5,metalness:.2}));b.position.y=.35;g.add(b);
    var t=new T.Mesh(podTop,new T.MeshStandardMaterial({color:0x111111,emissive:col,emissiveIntensity:i===meSeat?1.6:.8}));t.position.y=.73;g.add(t);
    g.position.set(Math.sin(a)*R,0,Math.cos(a)*R*.55+.4);scene.add(g);pods.push(g);
  }
  dirty=true;
}
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,1.5));ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true;
}
function place(){
  var a=W/H;
  if(mode==="demo"){var r=a<.8?14:11;cam.position.set(Math.sin(t0)*3.2,a<.8?5.2:4.4,r);cam.lookAt(0,1.6,-1);beams.forEach(function(m,i){m.rotation.z=(i-1.5)*.12+Math.sin(t0*3+i)*.08;});}
  else{cam.position.set(0,a<.8?6.4:5,a<.8?15:12);cam.lookAt(0,1.4,-1.5);beams.forEach(function(m,i){m.rotation.z=(i-1.5)*.12;});}
}
var last=0;
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||!ren) return;
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(mode==="demo"&&!reduce){if(now-last<33)return;last=now;t0+=.003;dirty=true;}
  if(glow.to){
    var s=Math.min(1,(now-(glow.s||now))/glow.dur);if(!glow.s)glow.s=now;
    ringA.material.emissive.copy(glow.from).lerp(glow.to,reduce?1:s);if(s>=1||reduce)glow.to=null;dirty=true;
  }
  if(!dirty||!GP.go(now)) return;
  dirty=false;place();ren.render(scene,cam);
}
var FV=window.FV={
  STAGES:STAGES,SEATC:SEATC,
  init:function(c){cv=c;return import("three").then(function(m){
    T=m;ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"low-power"}));GP.tune(ren,T);
    ren.outputColorSpace=T.SRGBColorSpace;
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);
  });},
  ready:function(){return !!ren;},
  demo:function(){mode="demo";FV.seats(0,-1);FV.mood("idle");dirty=true;},
  play:function(){mode="play";dirty=true;},
  seats:function(n,me){n=Math.max(0,Math.min(20,n|0));if(!scene||(n===seatN&&me===meSeat))return;seatN=n;meSeat=me;layoutPods();},
  /* idle·ask = 무대 색, good = 초록, bad = 붉은빛. 부드럽게 바뀜 */
  mood:function(m){if(!ringA)return;var d=STAGES[stageK],to=new T.Color(m==="good"?"#3cdc7c":m==="bad"?"#ff6a5a":d.ring);
    if(ringA.material.emissive.equals(to)&&!glow.to)return;glow.from=ringA.material.emissive.clone();glow.to=to;glow.s=0;dirty=true;},
  setStage:function(k){k=STAGES[k]?k:"classic";if(k===stageK||!floor){stageK=k;return;}stageK=k;var d=STAGES[k];
    floor.material.map.dispose();floor.material.map=floorTex(k);floor.material.needsUpdate=true;
    screen.material.map.dispose();screen.material.map=screenTex(k);screen.material.needsUpdate=true;
    ringA.material.emissive.set(d.ring);ringB.material.emissive.set(d.ring2);glow.to=null;
    beams.forEach(function(m){m.material.color.set(d.beam);});scene.background.set(d.bg);
    document.body.style.setProperty("--acc",d.acc);dirty=true;},
  stage:function(){return stageK;}
};
})();
