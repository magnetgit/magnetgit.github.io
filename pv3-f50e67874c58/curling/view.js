/* 컬링 3D 장면(three.js). 규칙·통신은 모르고, engine.js 의 물리를 그대로 돌려 보여 줍니다.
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
function graniteTex(k){
  var d=STONES[k]||STONES.classic,c=canvas(256,64),x=c.getContext("2d"),r=rng(k.length*31+7),i;
  x.fillStyle=d.g;x.fillRect(0,0,256,64);
  for(i=0;i<900;i++){x.fillStyle=r()<.5?d.d:"rgba(255,255,255,.35)";x.globalAlpha=.25+r()*.45;var s=1+r()*2.4;x.fillRect(r()*256,r()*64,s,s);}
  x.globalAlpha=1;x.fillStyle=d.band;x.fillRect(0,26,256,12);
  return tex(c);
}
function gMat(k){if(!STONES[k])k="classic";if(!gMats[k])gMats[k]=std({map:graniteTex(k),roughness:.55,metalness:.05});return gMats[k];}
function stoneMesh(){
  var g=new T.Group(),R=C.R,h=.114;
  var prof=[V(0,0,0),V(R*.62,0,0),V(R*.86,.008,0),V(R*.98,.03,0),V(R,h*.5,0),V(R*.98,h-.03,0),V(R*.86,h-.008,0),V(R*.62,h,0),V(0,h,0)].map(function(v){return new T.Vector2(v.x,v.y);});
  var body=new T.Mesh(stoneMesh.geo||(stoneMesh.geo=new T.LatheGeometry(prof,28)),gMat("classic"));g.add(body);
  var hm=hMats[0],post=new T.Mesh(stoneMesh.post||(stoneMesh.post=new T.CylinderGeometry(.022,.026,.05,10)),hm);post.position.set(0,h+.022,.035);g.add(post);
  var bar=new T.Mesh(stoneMesh.bar||(stoneMesh.bar=new T.BoxGeometry(.04,.03,.16)),hm);bar.position.set(0,h+.05,-.025);g.add(bar);
  var cap=new T.Mesh(stoneMesh.cap||(stoneMesh.cap=new T.CylinderGeometry(.07,.075,.012,20)),hm);cap.position.y=h+.004;g.add(cap);
  var sh=new T.Mesh(stoneMesh.sh||(stoneMesh.sh=new T.PlaneGeometry(.5,.5)),blob);sh.rotation.x=-Math.PI/2;sh.position.y=.002;g.add(sh);
  g.userData={body:body,hd:[post,bar,cap]};g.visible=false;scene.add(g);return g;
}
function paintStone(m,t,o){
  var k=(LKS[o]&&LKS[o].stone)||"classic";m.userData.body.material=gMat(k);
  m.userData.hd.forEach(function(x){x.material=hMats[t?1:0];});
}
function blobTex(){var c=canvas(64,64),x=c.getContext("2d"),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,"rgba(20,40,60,.45)");g.addColorStop(.55,"rgba(20,40,60,.18)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c);}
/* 얼음: 작은 물방울 자국(페블)과 은은한 반사 */
function iceTex(k){
  var d=SHEETS[k]||SHEETS.classic,c=canvas(256,2048),x=c.getContext("2d"),r=rng(5),i;
  x.fillStyle=d.ice;x.fillRect(0,0,256,2048);
  for(i=0;i<9000;i++){x.fillStyle=i%3?"rgba(255,255,255,.5)":"rgba(120,150,180,.12)";x.fillRect(r()*256,r()*2048,1.4,1.4);}
  var g=x.createLinearGradient(0,0,256,0);g.addColorStop(0,"rgba(120,150,180,.18)");g.addColorStop(.12,"rgba(0,0,0,0)");g.addColorStop(.88,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(120,150,180,.18)");x.fillStyle=g;x.fillRect(0,0,256,2048);
  return tex(c);
}
var Y0=-9,Y1=34;                                   /* 시트가 깔린 범위(y) */
function line(y,w,col,hgt){var m=new T.Mesh(new T.PlaneGeometry(2*C.W,w),bas({color:col}));m.rotation.x=-Math.PI/2;m.position.set(0,hgt||.0012,-y);scene.add(m);return m;}
function house(ty){
  var g=new T.Group(),R=C.RINGS,ms=[];
  [[R[0],R[1],"o"],[R[1],R[2],"w"],[R[2],R[3],"i"],[R[3],0,"w"]].forEach(function(a,i){
    var m=new T.Mesh(new T.RingGeometry(a[1],a[0],64),a[2]==="w"?tMats.white:a[2]==="o"?tMats.outer:tMats.inner);m.rotation.x=-Math.PI/2;m.position.y=.0008+i*.0001;g.add(m);ms.push(m);
  });
  g.position.z=-ty;scene.add(g);return g;
}
function build(){
  scene=new T.Scene();var sd=SHEETS.classic;scene.background=new T.Color(sd.bg);scene.fog=new T.Fog(sd.bg,20,46);
  cam=new T.PerspectiveCamera(40,1,.05,80);
  camPos=V(0,3,6);camAt=V(0,0,-20);wantPos=camPos.clone();wantAt=camAt.clone();
  scene.add(grp.hemi=new T.HemisphereLight(0xffffff,0x334455,1.25));
  var l=new T.DirectionalLight(0xfff6e8,1.1);l.position.set(-3,8,4);scene.add(l);grp.sun=l;
  blob=bas({map:blobTex(),transparent:true,depthWrite:false});
  hMats=[std({color:TEAMC[0],roughness:.35}),std({color:TEAMC[1],roughness:.35})];
  tMats.ice=std({roughness:.18,metalness:0});tMats.white=bas({color:"#ffffff"});tMats.outer=bas({color:sd.o});tMats.inner=bas({color:sd.i});["white","outer","inner"].forEach(function(k){var m=tMats[k];m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-4;});
  var len=Y1-Y0,ice=new T.Mesh(new T.PlaneGeometry(2*C.W,len),tMats.ice);ice.rotation.x=-Math.PI/2;ice.position.set(0,0,-(Y0+len/2));scene.add(ice);
  /* 바깥 바닥과 벽 */
  var fl=new T.Mesh(new T.PlaneGeometry(30,70),std({color:"#2a3140",roughness:.9}));fl.rotation.x=-Math.PI/2;fl.position.set(0,-.12,-12);scene.add(fl);grp.floor=fl;
  var bd=std({color:"#3b4658",roughness:.6});
  [-1,1].forEach(function(s){var b=new T.Mesh(new T.BoxGeometry(.1,.16,len),bd);b.position.set(s*(C.W+.05),.05,-(Y0+len/2));scene.add(b);});
  var eb=new T.Mesh(new T.BoxGeometry(2*C.W+.2,.16,.1),bd);eb.position.set(0,.05,-Y1);scene.add(eb);
  /* 선: 호그(빨강), 티, 백, 가운데 */
  line(0,.1,"#c8323a");line(C.HOG,.1,"#c8323a");line(C.TEE,.016,"#2b2f3a");line(C.BACK,.016,"#2b2f3a");line(-6.4,.016,"#2b2f3a");
  var cl=new T.Mesh(new T.PlaneGeometry(.016,len),bas({color:"#2b2f3a"}));cl.rotation.x=-Math.PI/2;cl.position.set(0,.0011,-(Y0+len/2));scene.add(cl);
  /* 던지는 발판(핵) */
  var hk=new T.Mesh(new T.BoxGeometry(.16,.03,.2),std({color:"#20242c"}));hk.position.set(-.15,.015,-(-6.4-1.83));scene.add(hk);var hk2=hk.clone();hk2.position.x=.15;scene.add(hk2);
  ringMs=[house(C.TEE),house(-6.4)];
  /* 관중석 쪽 불빛(움직이지 않는 은은한 점) */
  var lg=new T.Group();for(var i=0;i<14;i++){var p=new T.Mesh(new T.PlaneGeometry(1.6,.5),bas({color:"#fff6e8",transparent:true,opacity:.18,fog:false}));p.position.set((i%2?1:-1)*(C.W+3.2),2.6+(i%3)*.5,-(i*2.6-4));p.rotation.y=i%2?-Math.PI/2:Math.PI/2;lg.add(p);}
  scene.add(lg);grp.lights=lg;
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
function broomMesh(){
  var g=new T.Group(),hd=new T.Mesh(new T.BoxGeometry(.24,.035,.08),std({color:"#30343c",roughness:.8})),st=new T.Mesh(new T.CylinderGeometry(.013,.013,1.2,8),std({color:"#c9ccd2",roughness:.4}));
  hd.position.y=.02;st.position.set(0,.55,.28);st.rotation.x=-.5;g.add(hd);g.add(st);g.userData={hd:hd,st:st};return g;
}
function paintBroom(b,k){var d=BROOMS[k]||BROOMS.classic;b.userData.hd.material.color.set(d.h);b.userData.st.material.color.set(d.s);}
function setSheet(k){
  var d=SHEETS[k]||SHEETS.classic;look.sheet=SHEETS[k]?k:"classic";
  if(tMats.ice.map)tMats.ice.map.dispose();tMats.ice.map=iceTex(look.sheet);tMats.ice.needsUpdate=true;
  tMats.outer.color.set(d.o);tMats.inner.color.set(d.i);scene.background.set(d.bg);scene.fog.color.set(d.bg);
  grp.lights.children.forEach(function(p){p.material.color.set(d.lt);});
  dirty=true;
}
/* ── 돌 놓기 ── */
function put(m,x,y){m.position.set(x,0,-y);m.visible=true;}
function setStones(b){
  for(var i=0;i<stones.length;i++){var s=b[i];if(s){paintStone(stones[i],s[2],s[3]);put(stones[i],s[0],s[1]);}else stones[i].visible=false;}
  dirty=true;
}
/* ── 카메라 ── */
/* 위에서 보기: 호그 선 바로 뒤(가드 자리)부터 하우스 뒤 줄까지가 위·아래 단추 사이에 다 들어오는 높이를 찾음 */
var TOPC=26.45,topK="",topV=6.6,tcam=null,tv=null;
function topH(near){
  var k=W+"x"+H+":"+pad.top+":"+pad.bot+":"+pad.side+":"+near;if(k===topK)return topV;
  if(!tcam){tcam=new T.PerspectiveCamera(40,1,.05,200);tv=new T.Vector3();}
  tcam.fov=cam.fov;tcam.aspect=W/H;tcam.setViewOffset(W,H,pad.side/2,(pad.bot-pad.top)/2,W,H);tcam.updateProjectionMatrix();
  var y0=pad.top+6,y1=H-pad.bot-6,h=6;
  if(y1-y0<60){topK=k;topV=14;return topV;}
  for(;h<44;h+=.5){
    tcam.position.set(0,h,-(TOPC-h*.22));tcam.lookAt(0,0,-TOPC);tcam.updateMatrixWorld();
    var ok=true;
    [[0,near],[0,C.TEE+1.83+.4],[C.W,C.TEE],[-C.W,C.TEE]].forEach(function(q){
      tv.set(q[0],0,-q[1]).project(tcam);var sy=(1-tv.y)/2*H,sx=(tv.x+1)/2*W;
      if(sy<y0||sy>y1||sx<2||sx>W-2)ok=false;
    });
    if(ok)break;
  }
  topK=k;topV=h;return h;
}
function aimCam(snap){
  var s=sim&&sim.st&&sim.st.s[sim.st.i];
  if(show){wantPos.set(.42,.34,-(show.y-.72));wantAt.set(0,.06,-show.y);if(show.top){wantPos.set(0,6.4,-(C.TEE-3.6));wantAt.set(0,0,-(C.TEE+.2));}}
  else if(sim&&s&&!s.out&&s.y<C.HOG-1.5&&!sim.top){wantPos.set(s.x*.55,1.35,-(s.y-3.3));wantAt.set(s.x*.8,.05,-(s.y+7));}
  else if(sim||mode==="top"){var th=topH(sim?C.HOG-2:C.HOG-.5);wantPos.set(0,th,-(TOPC-th*.22));wantAt.set(0,0,-TOPC);}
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
  if(scene.fog){scene.fog.near=Math.max(20,d*.95);scene.fog.far=Math.max(46,d+30);}
  cam.position.copy(camPos);cam.lookAt(camAt);cam.setViewOffset(W,H,off.x,off.y,W,H);cam.updateMatrixWorld();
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
  var want=Math.floor((now-s.t0)/1000*60*SPD);
  while(!st.done&&st.k<want) E.simStep(st,E.swAt(log,st.k));
  for(;s.evn<st.ev.length;s.evn++){var e=st.ev[s.evn];if(e[1]==="hit")ev("hit",Math.min(1,e[2]/3));else ev("out",e[2]);}
  for(i=0;i<st.s.length;i++){var a=st.s[i],m=stones[i];if(!m)continue;if(a.out){m.visible=false;continue;}paintStone(m,a.t,a.o);put(m,a.x,a.y);if(a.m)m.rotation.y+=a.c*.016*SPD*(Math.sqrt(a.vx*a.vx+a.vy*a.vy)+.4);}
  for(i=st.s.length;i<stones.length;i++)stones[i].visible=false;
  var th=st.s[st.i],sw=!st.done&&E.swAt(log,st.k)&&th.m;
  var mine=now-rubT<220;   /* 내 손가락·마우스로 문지르는 중이면 브룸이 그 움직임을 따라감 */
  swB.forEach(function(b,j){b.visible=!!sw;if(sw){var w=mine?rubX*(j?-.16:.16):Math.sin(now/70+j*2)*.16;b.position.set(th.x+w,0,-(th.y+.55+j*.3));b.rotation.y=w*2;}});
  if(sw&&now-s.swAt>260){s.swAt=now;ev("sweep",1);}
  if(!th.out&&th.y>C.HOG-1.5)s.top=true;
  if(st.done){if(!s.end)s.end=now;if(now-s.end>450){var cb=s.cb,res=E.simEnd(st);sim=null;swB.forEach(function(b){b.visible=false;});aimCam(false);if(cb)cb(res);}}
  aimCam(false);
}
function frame(now){
  requestAnimationFrame(frame);
  var dt=Math.min(.1,(now-lastT)/1000)||0;lastT=now;
  if(sim){frameSim(now);dirty=true;}
  if(show&&showG&&!calm){showG.rotation.y+=dt*.5;dirty=true;}
  moveCam(dt);if(sim)keepIn();
  if(dirty&&G3GPU.go(now)){dirty=false;applyCam();ren.render(scene,cam);PV.frames++;}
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
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));G3GPU.tune(ren,T);ren.outputColorSpace=T.SRGBColorSpace;
      ray=new T.Raycaster();pl=new T.Plane(new T.Vector3(0,1,0),0);
      build();layout();
      cv.addEventListener("pointerdown",down);cv.addEventListener("pointermove",move);cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",function(){pt={on:false};});
      window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  setPad:function(t,b,s){if(pad.top===t&&pad.bot===b&&pad.side===s)return;pad={top:t,bot:b,side:s};if(ren)aimCam(false);},
  setMode:function(m){mode=m==="top"?"top":"back";if(ren)aimCam(false);},mode:function(){return mode;},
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
  busy:function(){return !!sim;},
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
