/* 퀴즈쇼 3D 화면: 뒤에 깔리는 무대(둥근 무대·고리 조명·뒤 화면·참가자 수만큼의 단상·위에서 내려오는 조명 기둥).
   문제와 보기는 또렷하게 읽히도록 앞쪽 HTML(game.js)로 그립니다. 그림은 모두 코드로 만든 것입니다.
   - 쉬는 화면(대기실·게임 중)에서는 바뀔 때만 다시 그림. 첫 화면만 천천히 돌며 초당 30장 이하.
   - 정답/오답이 나오면 고리 조명 색이 0.6초 동안 부드럽게 바뀜(번쩍임 없음). 움직임 줄이기 설정이면 돌지 않음.
   - 그림자는 쓰지 않음(가벼움).
   - 판에서는 단상마다 참가자(people.js)가 서 있음. 화면의 #crowd 자리에 딱 맞게 카메라를 잡고, 단상 앞면이 이름표가 됨.
     이름·점수·고른 답(game.js 의 #seats 칸)은 frame() 이 각자 단상 앞면 자리에 맞춰 놓음. 3D 를 못 띄워도 같은 자리에 나옴.
     사람이 있는 동안은 초당 30장, 기기가 느리면 저절로 화소와 장수를 줄임. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,mode="demo",t0=0,stageK="classic",seatN=0,meSeat=-1,
  floor,ringA,ringB,screen,beams=[],pods=[],men=[],steps=[],ids=[],cols=1,box=null,mark=null,lv=0,podG,podTop,QZP=window.QZP,glow={c:null,from:null,to:null,s:0,dur:600},GP=window.G3GPU||{ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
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
/* word = 글자 QUIZ 를 넣을지. 사람이 서는 판에서는 머리와 겹치지 않게 뺌 */
function screenTex(k,word){
  var d=STAGES[k],c=canvas(1024,384),x=c.getContext("2d"),r=rng(5),i,j;
  var g=x.createLinearGradient(0,0,1024,384);g.addColorStop(0,d.scr[0]);g.addColorStop(1,d.scr[1]);x.fillStyle=g;x.fillRect(0,0,1024,384);
  /* 물음표·느낌표 무늬 타일(글꼴 없이 그려도 되는 기호만) */
  x.font="bold 54px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
  for(i=0;i<16;i++)for(j=0;j<6;j++){x.fillStyle="rgba(255,255,255,"+(.04+r()*.07)+")";x.fillText(r()<.7?"?":"!",32+i*64,32+j*64);}
  x.strokeStyle=d.acc;x.globalAlpha=.55;x.lineWidth=6;x.strokeRect(10,10,1004,364);x.globalAlpha=1;
  if(word===false)return tex(c);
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
  podG=new T.BoxGeometry(1,1,.4);podG.translate(0,-.5,-.2);podTop=new T.BoxGeometry(1.03,.06,.46);
  scene.background=new T.Color(d.bg);
  mark=new T.Mesh(new T.ConeGeometry(.09,.15,4),new T.MeshBasicMaterial({color:new T.Color(d.acc)}));mark.rotation.x=Math.PI;mark.visible=false;scene.add(mark);
}
/* 참가자 수만큼 단상과 사람. 자리는 place() 가 화면 크기에 맞춰 잡음 */
var MS=.62,ROWZ=1.0,ZF=1.6;                       /* 사람 크기, 줄 사이, 맨 앞줄 */
function layoutPods(){
  pods.forEach(function(p){scene.remove(p);p.children.forEach(function(c){if(c.material)c.material.dispose();});});pods=[];
  men.forEach(function(m){scene.remove(m.o);m.dispose();});men=[];
  mark.visible=false;box=null;screenSet();
  if(!seatN){dirty=true;return;}
  var look=QZP&&QZP.ready()?QZP.deal(ids):null;
  for(var i=0;i<seatN;i++){
    var g=new T.Group(),col=new T.Color(SEATC[i%SEATC.length]);
    var b=new T.Mesh(podG,new T.MeshStandardMaterial({color:0x2a2a38,roughness:.5,metalness:.2}));g.add(b);
    var t=new T.Mesh(podTop,new T.MeshStandardMaterial({color:0x111111,emissive:col,emissiveIntensity:i===meSeat?1.6:.8}));t.position.set(0,.03,-.2);g.add(t);
    scene.add(g);pods.push(g);
    if(look){var m=QZP.Man(look[i],QZP.hash(ids[i])%97+i);m.o.scale.setScalar(MS);scene.add(m.o);men.push(m);}
  }
  dirty=true;
}
var word=true;
function screenSet(force){var w=!(mode==="play"&&seatN);if(w===word&&!force)return;word=w;screen.material.map.dispose();screen.material.map=screenTex(stageK,w);screen.material.needsUpdate=true;dirty=true;}
/* 뒷줄이 서는 계단: tops[i] = 뒤로 i+1 번째 줄 바닥 높이 */
function stepsFor(tops,wd){
  while(steps.length<tops.length){var m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.7}));scene.add(m);steps.push(m);}
  steps.forEach(function(m,i){var on=i<tops.length;m.visible=on;if(!on)return;var h=Math.max(.05,tops[i]);m.scale.set(wd,h,ROWZ);m.position.set(0,h/2,ZF-(i+1)*ROWZ+.1);m.material.color.set(STAGES[stageK].floor).multiplyScalar(1.5-.15*i);});
}
/* 화면(px) 배치: b = #crowd 자리 [가운데 x, 가운데 y, 폭, 높이]. s = 몸 크기 1 의 px, lh·lw = 이름표 높이·폭.
   한 줄 = 단상 위로 보이는 몸(UP) + 이름표. 뒷줄 이름표가 앞사람 머리에 가리지 않음 */
var UP=.82,TOPS=.2,nameW=0;   /* nameW = 가장 긴 이름의 폭(글자 크기 배수): 한 줄에 안 들어가면 이름표를 높여 두 줄 */
function plan(b,n){
  var rows=Math.ceil(n/cols),cw=b[2]/cols,rh=b[3]/rows,lh=Math.round(Math.max(26,Math.min(66,rh*.33,cw*.62)));
  if(nameW*9.6>Math.min(cw-7,lh*3.6)-10&&rh>=82)lh=Math.max(lh,46);
  var s=Math.max(14,Math.min((b[3]-rows*lh)/(rows*UP+TOPS),cw/.6,360)),pitch=UP*s+lh,all=rows*pitch+TOPS*s;
  return {rows:rows,cw:cw,s:s,lh:lh,lw:Math.round(Math.min(cw-7,lh*3.6)),pitch:pitch,x0:b[0]-b[2]/2,bot:b[1]+Math.min(b[3],all+(b[3]-all)*.6)/2};
}
/* 이름표 놓기(글자 크기는 quiz.css 가 --lh·--lw 로 정함) */
var tagEl=null,tagK="",lastP=null;
function tags(p,n){
  if(!tagEl)return;
  lastP=p;if(FV.onMove&&n)FV.onMove();
  var k=[p.lh,p.lw,p.x0.toFixed(1),p.bot.toFixed(1),p.pitch.toFixed(1),cols,n].join();if(k===tagK)return;tagK=k;
  tagEl.style.setProperty("--lh",p.lh+"px");tagEl.style.setProperty("--lw",p.lw+"px");
  for(var i=0;i<tagEl.children.length&&i<n;i++){var b=p.rows-1-Math.floor(i/cols);
    tagEl.children[i].style.transform="translate("+(p.x0+(i%cols+.5)*p.cw-p.lw/2).toFixed(1)+"px,"+(p.bot-b*p.pitch-p.lh).toFixed(1)+"px)";}
}
function crowdBox(){var el=document.getElementById("crowd"),r=el&&el.getBoundingClientRect();return r&&r.width>=20&&r.height>=20?[r.left+r.width/2,r.top+r.height/2,r.width,r.height]:null;}
/* #crowd 자리(px)에 사람들이 꽉 차게. 화면 자리를 먼저 정하고 그 자리에 보이도록 3D 위치를 거꾸로 구함 */
function frame(dt){
  var t=crowdBox(),i,mv=false;if(!t)return false;
  if(!box||box[2]!==t[2]||Math.abs(box[3]-t[3])<.3||!dt)box=t;else for(i=0;i<4;i++){var d=t[i]-box[i];if(Math.abs(d)>.3){box[i]+=d*Math.min(1,dt*9);mv=true;}else box[i]=t[i];}
  var n=seatN,p=plan(box,n),s=p.s,fov=22,k=Math.tan(fov*Math.PI/360),dist=H/(2*s*k),F=dist*s,pit=.13,cp=Math.cos(pit),sp=Math.sin(pit);
  cam.fov=fov;cam.near=.5;cam.far=dist+40;
  var ty=(p.bot-box[1])/s,cy=ty+sp*dist,cz=ZF+.5+cp*dist;
  cam.position.set(0,cy,cz);cam.lookAt(0,ty,ZF+.5);
  cam.setViewOffset(W,H,W/2-box[0],H/2-box[1],W,H);
  /* 화면 높이 py 에 보이는, 깊이 z 인 점의 y */
  function yAt(py,z){var v=(box[1]-py)/F,dz=cz-z;return cy+dz*(v*cp-sp)/(cp+v*sp);}
  /* 양 끝 사람이 팔을 벌려도 손끝이 화면 안에 남게: REACH = 가장 크게 벌렸을 때 몸 가운데에서 손끝까지(몸 크기 1 기준) */
  var REACH=.41,room=p.cw/2+Math.max(0,Math.min(p.x0,W-p.x0-p.cw*cols))-8,lim=Math.max(.2,QZP?QZP.ARM.up[0]-Math.max(0,REACH-room/s)/1.3:1);
  var tops=[],b;
  for(b=0;b<p.rows;b++){if(b)tops.push(yAt(p.bot-b*p.pitch,ZF-b*ROWZ+.5));}
  for(i=0;i<n;i++){
    b=p.rows-1-Math.floor(i/cols);var z=ZF-b*ROWZ,zf=z+.5,y1=yAt(p.bot-b*p.pitch-p.lh,zf),y0=yAt(p.bot-b*p.pitch,zf),q=((cz-zf)*cp+(cy-y1)*sp)/dist,x=((i%cols)-(cols-1)/2)*p.cw/s*q;
    pods[i].position.set(x,y1,zf);pods[i].children[0].scale.set(p.lw/s*q,y1-y0+.12,1);pods[i].children[1].scale.x=p.lw/s*q;
    if(men[i]){men[i].lim=i%cols===0||i%cols===cols-1?lim:1;men[i].o.scale.setScalar(MS*q);men[i].o.position.set(x,y1-.6*q,z-.06);men[i].o.rotation.y=-x*.035;}
    if(i===meSeat&&n>1){mark.visible=!!men.length;mark.position.set(x,y1+(.78+(men[i]?men[i].cur[0]*MS:0))*q,z-.04);}
  }
  stepsFor(tops,Math.max(cols*p.cw/s,2)+1.2);
  tags(p,n);
  return mv;
}
function size(){
  W=cv.clientWidth||innerWidth;H=cv.clientHeight||innerHeight;
  ren.setPixelRatio(GP.ratio(W,H,1.5)*[1,.8,.62][lv]);ren.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();dirty=true;
}
function place(){
  var a=W/H;
  if(cam.fov!==40||cam.view){cam.fov=40;cam.near=.1;cam.far=100;cam.clearViewOffset();cam.updateProjectionMatrix();steps.forEach(function(m){m.visible=false;});mark.visible=false;}
  if(mode==="demo"){var r=a<.8?14:11;cam.position.set(Math.sin(t0)*3.2,a<.8?5.2:4.4,r);cam.lookAt(0,1.6,-1);beams.forEach(function(m,i){m.rotation.z=(i-1.5)*.12+Math.sin(t0*3+i)*.08;});}
  else{cam.position.set(0,a<.8?6.4:5,a<.8?15:12);cam.lookAt(0,1.4,-1.5);beams.forEach(function(m,i){m.rotation.z=(i-1.5)*.12;});}
}
var last=0,lastR=0,slow=0,cnt=0;
/* 느린 기기 살피기: 화면이 늦게 도는 것이 이어지면 화소를 줄이고, 그래도 늦으면 장수까지 줄임 */
function watchSpeed(dt){
  if(GP.soft||lv>=2||dt>500)return;
  slow+=dt;cnt++;if(cnt<90)return;
  var av=slow/cnt;slow=cnt=0;if(av>27){lv++;size();}
}
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||!ren){lastR=now;return;}
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches,crowd=mode==="play"&&men.length>0;
  if(mode==="demo"&&!reduce){if(now-last<33)return;last=now;t0+=.003;dirty=true;}
  if(crowd){watchSpeed(now-lastR);lastR=now;if(now-last<(GP.soft?(seatN>8?95:62):lv>1?48:31))return;}
  else lastR=now;
  if(glow.to){
    var s=Math.min(1,(now-(glow.s||now))/glow.dur);if(!glow.s)glow.s=now;
    ringA.material.emissive.copy(glow.from).lerp(glow.to,reduce?1:s);if(s>=1||reduce)glow.to=null;dirty=true;
  }
  if(crowd){
    var dt=Math.min(.12,(now-last)/1000);last=now;
    men.forEach(function(m){if(!reduce)m.update(dt);else if(m.next||m.mix<1||m.still!==m.fn){m.still=m.fn;if(m.next)m.go(m.next.a,m.next.n);m.mix=1;m.t=.9;m.bl=9;m.update(0);dirty=true;}});
    if(frame(dt)||!reduce)dirty=true;
    if(!dirty)return;dirty=false;ren.render(scene,cam);return;
  }
  if(!dirty||!GP.go(now)) return;
  dirty=false;if(mode==="play"&&seatN&&frame(0)){}else if(!(mode==="play"&&seatN))place();ren.render(scene,cam);
}
var FV=window.FV={
  STAGES:STAGES,SEATC:SEATC,
  init:function(c){cv=c;var L=window.G3LOAD;return import("three").then(function(m){
    T=m;if(L)L.three(T);
    /* 사람 모형: 못 받아도 단상만으로 그대로 할 수 있음 */
    if(QZP){var p=QZP.load(T,"../assets/quiz/3d/people.bin?v=1228-ppl").then(function(){if(seatN)layoutPods();},function(){});if(L)L.wait(p,30000);}
    ren=new T.WebGLRenderer(GP.opts({canvas:cv,antialias:true,powerPreference:"low-power"}));GP.tune(ren,T);
    ren.outputColorSpace=T.SRGBColorSpace;
    build();size();addEventListener("resize",size);requestAnimationFrame(loop);
  });},
  ready:function(){return !!ren;},
  demo:function(){mode="demo";FV.seats([],-1,1);if(screen)screenSet();FV.mood("idle");dirty=true;},
  play:function(){mode="play";if(screen)screenSet();dirty=true;},
  /* L = 자리 순서대로 사람 번호, me = 내 자리, c = 한 줄 칸 수(이름 칸과 같게) */
  seats:function(L,me,c){if(!scene)return;L=L.slice(0,20);if(c!==cols){cols=Math.max(1,c|0);dirty=true;}
    if(L.join("|")===ids.join("|")&&me===meSeat)return;ids=L;seatN=L.length;meSeat=me;layoutPods();},
  /* i번 자리 몸짓: a = 동작 이름, n = 변형, d = 늦게 시작(초), now = 바로 */
  act:function(i,a,n,d,now){var m=men[i];if(m)m.play(a,n,now,d);if(pods[i]){var e=a==="out"?.12:i===meSeat?1.6:.8,q=pods[i].children[1].material;if(q.emissiveIntensity!==e){q.emissiveIntensity=e;dirty=true;}}},
  /* 이름표 칸들(el 의 자식 = 자리 순서)을 단상 앞면에 놓음. 내용을 새로 그린 뒤마다 부름 */
  tags:function(el,n,c,w){tagEl=el;nameW=w||0;tagK="";var b=ren&&box&&seatN===n&&cols===c?box:crowdBox();if(!b)return;if(!ren)cols=c;tags(plan(b,n),n);},
  /* i번 자리 사람의 머리 위 자리(화면 px)와 몸 크기: 말풍선을 놓을 때 씀. onMove = 자리가 바뀌면 부름 */
  head:function(i){var p=lastP;if(!p||i<0)return null;var r=Math.floor(i/cols),b=p.rows-1-r;return {r:r,cw:p.cw,top:p.bot-(b+1)*p.pitch,base:p.bot-b*p.pitch-p.lh,x:p.x0+(i%cols+.5)*p.cw,y:p.bot-b*p.pitch-p.lh-UP*p.s,s:p.s};},onMove:null,
  men:function(){return men;},level:function(){return lv;},
  /* idle·ask = 무대 색, good = 초록, bad = 붉은빛. 부드럽게 바뀜 */
  mood:function(m){if(!ringA)return;var d=STAGES[stageK],to=new T.Color(m==="good"?"#3cdc7c":m==="bad"?"#ff6a5a":d.ring);
    if(ringA.material.emissive.equals(to)&&!glow.to)return;glow.from=ringA.material.emissive.clone();glow.to=to;glow.s=0;dirty=true;},
  setStage:function(k){k=STAGES[k]?k:"classic";if(k===stageK||!floor){stageK=k;return;}stageK=k;var d=STAGES[k];
    floor.material.map.dispose();floor.material.map=floorTex(k);floor.material.needsUpdate=true;
    screenSet(true);
    ringA.material.emissive.set(d.ring);ringB.material.emissive.set(d.ring2);glow.to=null;
    beams.forEach(function(m){m.material.color.set(d.beam);});scene.background.set(d.bg);mark.material.color.set(d.acc);
    document.body.style.setProperty("--acc",d.acc);dirty=true;},
  stage:function(){return stageK;}
};
})();
