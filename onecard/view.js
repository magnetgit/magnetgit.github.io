/* 원카드 3D 화면. 상태를 받아 그리기만 합니다(규칙 판단 없음).
   탁자·카드는 코드로 만든 도형입니다. 내 손패는 화면 아래 띠(직교 카메라)에, 나머지는 탁자 위에 그립니다.
   한 단위 = 카드 폭. 탁자 가운데가 (0,0), 내 자리는 +z(앞). */
(function(){
"use strict";
var HL=0,T=null,ren,scene,cam,hs,hcam,cv,W=1,H=1,dirty=true,pad={top:100,bot:80},HB=200;
var C=window.OCARD,CWW=1,CHH=1.4,RX=6.4,RZ=4.1,PS=1.55,PX=1.6;
var deckG,discG,seatsG,ringG,glow,dirArrows=[],seats=[],meIdx=-1,deckBack=null,deckN=0,discList=[],discFace={},anims=[],hand=[],handOpt={},onTap=null,texCache={},geo,matsBasic={};
function ease(u){return u*u*(3-2*u);}
function tex(cvs){var k=cvs.__k||(cvs.__k=Math.random().toString(36).slice(2));if(texCache[k])return texCache[k];var t=new T.CanvasTexture(cvs);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;texCache[k]=t;return t;}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%233280;return h;}
/* 카드 한 장: 앞(+z)과 뒤(-z) 두 판 */
function card(c,face,back,basic){
  var g=new T.Group(),M=basic?T.MeshBasicMaterial:T.MeshStandardMaterial,o={transparent:true,alphaTest:.4,side:T.FrontSide};
  if(!basic){o.roughness=.62;o.metalness=0;}
  var fm=new M(Object.assign({map:tex(c?C.face(c,face):C.back(back))},o)),bm=new M(Object.assign({map:tex(C.back(back))},o));
  var f=new T.Mesh(geo,fm),b=new T.Mesh(geo,bm);b.rotation.y=Math.PI;
  if(!basic){f.castShadow=b.castShadow=true;f.receiveShadow=true;}
  g.add(f,b);g.userData={c:c,f:fm,b:bm};return g;
}
function setFace(g,c,face){g.userData.c=c;g.userData.f.map=tex(C.face(c,face));g.userData.f.needsUpdate=true;}
function dispose(g){g.traverse(function(o){if(o.material)o.material.dispose();});if(g.parent)g.parent.remove(g);}
function feltTex(){
  var s=1024,c=document.createElement("canvas");c.width=c.height=s;var x=c.getContext("2d"),r=rng(4),i;
  var g=x.createRadialGradient(s/2,s/2,s*.05,s/2,s/2,s*.55);g.addColorStop(0,"#2a9468");g.addColorStop(1,"#17604c");x.fillStyle=g;x.fillRect(0,0,s,s);
  for(i=0;i<9000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.025+r()*.03)+")";x.fillRect(r()*s,r()*s,1.5,1.5);}
  x.strokeStyle="rgba(240,220,160,.28)";x.lineWidth=5;x.beginPath();x.ellipse(s/2,s/2,s*.36,s*.36,0,0,7);x.stroke();
  x.lineWidth=2;x.beginPath();x.ellipse(s/2,s/2,s*.33,s*.33,0,0,7);x.stroke();
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function woodTex(){
  var c=document.createElement("canvas");c.width=c.height=512;var x=c.getContext("2d"),r=rng(3),i;x.fillStyle="#4a2c1c";x.fillRect(0,0,512,512);
  for(i=0;i<160;i++){var y=r()*512;x.strokeStyle="rgba("+(r()<.5?"20,10,4":"170,110,70")+","+(.06+r()*.1)+")";x.lineWidth=.6+r()*2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(170,y+r()*10-5,340,y+r()*10-5,512,y);x.stroke();}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,1);return t;
}
function build(){
  scene=new T.Scene();scene.background=new T.Color("#241a12");
  cam=new T.PerspectiveCamera(36,1,.1,200);
  hs=new T.Scene();hcam=new T.OrthographicCamera(0,1,0,-1,-1000,1000);hcam.position.z=500;
  geo=new T.PlaneGeometry(CWW,CHH);
  scene.add(new T.HemisphereLight("#fff1dc","#3a2a1c",1.6));
  var sun=new T.DirectionalLight("#fff3e0",2.0);sun.position.set(-4,14,7);sun.castShadow=true;sun.shadow.mapSize.setScalar(G3GPU.shadow(1024));
  var sc=sun.shadow.camera;sc.left=-9;sc.right=9;sc.top=8;sc.bottom=-8;sc.near=1;sc.far=40;sun.shadow.bias=-.0008;scene.add(sun);
  /* 바닥·탁자 */
  var floor=new T.Mesh(new T.PlaneGeometry(120,120),new T.MeshStandardMaterial({color:"#2a1d14",roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.4;floor.receiveShadow=true;scene.add(floor);
  var shape=new T.Shape();shape.absellipse(0,0,RX+.55,RZ+.55,0,Math.PI*2);var hole=new T.Path();hole.absellipse(0,0,RX,RZ,0,Math.PI*2,true);shape.holes.push(hole);
  var rim=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:true,bevelSize:.18,bevelThickness:.12,bevelSegments:3,curveSegments:64}),new T.MeshStandardMaterial({map:woodTex(),roughness:.55}));
  rim.rotation.x=-Math.PI/2;rim.position.y=-.52;rim.receiveShadow=true;scene.add(rim);
  var felt=new T.Mesh(new T.CircleGeometry(1,96),new T.MeshStandardMaterial({map:feltTex(),roughness:.92}));
  felt.scale.set(RX,RZ,1);felt.rotation.x=-Math.PI/2;felt.position.y=-.06;felt.receiveShadow=true;scene.add(felt);
  var leg=new T.Mesh(new T.CylinderGeometry(1.2,1.8,2,24),new T.MeshStandardMaterial({color:"#3a2416",roughness:.7}));leg.position.y=-1.5;scene.add(leg);
  deckG=new T.Group();deckG.position.set(-PX,0,-.1);deckG.scale.setScalar(PS);scene.add(deckG);
  discG=new T.Group();discG.position.set(PX,0,-.1);discG.scale.setScalar(PS);scene.add(discG);
  seatsG=new T.Group();scene.add(seatsG);
  /* 순서 방향: 가운데 둘레의 화살표 넷(천천히 돎) */
  ringG=new T.Group();ringG.position.set(0,.02,-.1);scene.add(ringG);
  var am=new T.MeshBasicMaterial({color:"#f0d9a0",transparent:true,opacity:.35,depthWrite:false});
  for(var i=0;i<4;i++){var a=new T.Mesh(new T.ConeGeometry(.16,.42,3),am);a.rotation.x=-Math.PI/2;var piv=new T.Group();piv.rotation.y=i*Math.PI/2;a.position.set(2.55,0,0);piv.add(a);ringG.add(piv);dirArrows.push(a);}
  var ring=new T.Mesh(new T.RingGeometry(2.5,2.56,96),am);ring.rotation.x=-Math.PI/2;ringG.add(ring);
  /* 차례인 자리: 은은한 빛 원판(번쩍이지 않음) */
  glow=new T.Mesh(new T.CircleGeometry(1.25,48),new T.MeshBasicMaterial({color:"#f2b63c",transparent:true,opacity:.22,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.02;glow.visible=false;scene.add(glow);
}
/* ── 자리 ── */
function seatPos(i,n){var a=Math.PI/2+Math.PI*2*i/n,k=meIdx>=0&&i===0?1.02:.8;return new T.Vector3(Math.cos(a)*RX*k,0,Math.sin(a)*RZ*k);}
function setupSeats(list,me){
  seats.forEach(function(s){dispose(s.g);});seats=[];meIdx=me;
  var n=list.length,sc=n<=4?1.3:n<=6?1.1:.95;
  list.forEach(function(p,i){
    var g=new T.Group(),pos=seatPos(i,n);g.position.copy(pos);g.lookAt(0,0,-.1);seatsG.add(g);
    seats.push({id:p.id,back:p.back||null,face:p.face||null,g:g,pos:pos,n:0,cards:[],sc:sc,me:i===me});
  });
  dirty=true;
}
/* 남의 손패: 뒷면이 가운데를 보게 부채꼴로 세움 */
function layoutSeat(s){
  if(s.me) return;
  var want=Math.min(s.n,18);
  while(s.cards.length<want){var m=card(null,null,s.back);m.rotation.y=Math.PI;s.g.add(m);s.cards.push(m);}
  while(s.cards.length>want) dispose(s.cards.pop());
  var k=s.cards.length,sp=Math.min(.34,3.2/Math.max(1,k));
  s.cards.forEach(function(m,i){
    var t=i-(k-1)/2;m.scale.setScalar(s.sc);
    m.position.set(-t*sp*s.sc,.75*s.sc,-Math.abs(t)*.03);m.rotation.set(-.28,Math.PI,t*.06);
    m.position.z+=i*.004;
  });
  dirty=true;
}
function seatCardWorld(s){
  var m=s.cards.length?s.cards[s.cards.length-1]:null,p=new T.Vector3(),q=new T.Quaternion();
  if(m){m.getWorldPosition(p);m.getWorldQuaternion(q);}else{p.copy(s.pos);p.y=.6;s.g.getWorldQuaternion(q);}
  return {p:p,q:q};
}
/* ── 덱·버린 더미 ── */
var deckMeshes=[];
function layoutDeck(){
  var want=deckN?Math.max(1,Math.min(14,Math.ceil(deckN/4))):0;
  if(deckMeshes.length&&deckMeshes[0].userData.bk!==deckBack){deckMeshes.forEach(dispose);deckMeshes=[];}
  while(deckMeshes.length<want){var m=card(null,null,deckBack);m.userData.bk=deckBack;m.rotation.x=Math.PI/2;deckG.add(m);deckMeshes.push(m);}
  while(deckMeshes.length>want) dispose(deckMeshes.pop());
  deckMeshes.forEach(function(m,i){m.position.set(i*.004,.02+i*.022,-i*.004);m.rotation.z=(i%3-1)*.02;});
  dirty=true;
}
function deckTop(){return new T.Vector3(-PX,(.05+deckMeshes.length*.022)*PS,-.1);}
var discMeshes=[];
function discSlot(c,i){var r=rng(hash(c)+i*17);return {x:(r()-.5)*.36,z:(r()-.5)*.3,y:.02+i*.012,rz:(r()-.5)*.9};}
function layoutDisc(){
  var list=discList.slice(-9);
  discMeshes.forEach(dispose);discMeshes=[];
  list.forEach(function(c,i){
    var m=card(c,discFace[c]||null,null),s=discSlot(c,i);m.rotation.set(-Math.PI/2,0,s.rz);m.position.set(s.x,s.y,s.z);discG.add(m);discMeshes.push(m);
  });
  dirty=true;
}
function discTopWorld(){var i=Math.min(discList.length,9),c=discList[discList.length-1]||"x",s=discSlot(c,i);return new T.Vector3(PX+s.x*PS,(s.y+.02)*PS,-.1+s.z*PS);}
/* ── 움직임 ── */
function anim(ms,step,end,delay){anims.push({t0:performance.now()+(delay||0),ms:Math.max(1,ms),step:step,end:end});dirty=true;}
function fly(m,from,to,qf,qt,ms,arc,end,delay,s0,s1){
  s0=s0||1;s1=s1||s0;m.position.copy(from);m.quaternion.copy(qf);m.scale.setScalar(s0);m.visible=!delay;
  anim(ms,function(u){m.visible=true;var k=ease(u);m.scale.setScalar(s0+(s1-s0)*k);m.position.lerpVectors(from,to,k);m.position.y+=Math.sin(u*Math.PI)*arc;m.quaternion.slerpQuaternions(qf,qt,k);},end,delay);
}
function qFlatUp(rz){return new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,rz||0));}
function qFlatDown(){return new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0));}
/* 화면 좌표 → 손패 띠 좌표(직교 카메라: x 오른쪽, y 위가 0이고 아래로 음수) */
function scr(v){var p=v.clone().project(cam);return [(p.x+1)/2*W,(1-p.y)/2*H];}
function worldPx(v){var a=scr(v),b=scr(v.clone().add(new T.Vector3(0,0,CHH)));return Math.max(20,Math.abs(b[1]-a[1])*1.2);}

/* ── 내 손패(아래 띠) ── */
function handSize(){var ch=Math.min(HB*.86,170,W*.3),cw=ch*CWW/CHH;return {cw:cw,ch:ch};}
function layoutHand(){
  var n=hand.length,sz=handSize(),avail=W-24,sp=n>1?Math.min(sz.cw*.74,(avail-sz.cw)/(n-1)):0,x0=W/2-sp*(n-1)/2,base=-(H-HL-HB/2-6);
  hand.forEach(function(h,i){
    var t=i-(n-1)/2,lift=0;
    if(handOpt.legal&&handOpt.legal.indexOf(h.c)>=0) lift=10;
    if(handOpt.sel===h.c) lift=30;
    h.tx=x0+i*sp;h.ty=base+lift-Math.abs(t)*Math.min(3,40/n)*(n>8?.4:1);h.tr=-t*Math.min(.035,.5/Math.max(n,1));h.ts=sz.ch/CHH;h.z=i;
    var dim=handOpt.dim&&!(handOpt.legal&&handOpt.legal.indexOf(h.c)>=0);
    h.m.userData.f.color.set(dim?"#8d8d8d":"#ffffff");
  });
  dirty=true;
}
function setHand(cards,face,o){
  handOpt=o||{};var keep=[],now=performance.now(),from=deckMeshes.length?scr(deckTop()):[W/2,H/2],fs=worldPx(deckTop())/CHH,k=0;
  hand.forEach(function(h){if(cards.indexOf(h.c)<0||h.face!==face){hs.remove(h.m);dispose(h.m);}else keep.push(h);});
  hand=cards.map(function(c){
    for(var i=0;i<keep.length;i++)if(keep[i].c===c)return keep[i];
    var m=card(c,face,null,true);hs.add(m);
    var h={c:c,m:m,face:face,x:from[0],y:-from[1],r:0,s:fs,t0:now+(k++)*110,born:true};m.visible=false;return h;
  });
  layoutHand();
}
function stepHand(now){
  var moving=false;
  hand.forEach(function(h){
    if(h.t0&&now<h.t0){h.m.visible=false;moving=true;return;}
    h.m.visible=true;
    var f=h.born?.16:.3;
    var dx=h.tx-h.x,dy=h.ty-h.y,dr=h.tr-h.r,ds=h.ts-h.s;
    if(Math.abs(dx)+Math.abs(dy)+Math.abs(ds)>.5||Math.abs(dr)>.002){h.x+=dx*f;h.y+=dy*f;h.r+=dr*f;h.s+=ds*f;moving=true;}else{h.x=h.tx;h.y=h.ty;h.r=h.tr;h.s=h.ts;h.born=false;}
    h.m.position.set(h.x,h.y,h.z);h.m.rotation.set(0,0,h.r);h.m.scale.setScalar(h.s);
  });
  return moving;
}
function handHit(cx,cy){
  var best=null;
  for(var i=hand.length-1;i>=0;i--){
    var h=hand[i],w=h.s*CWW/2,hh=h.s*CHH/2,dx=cx-h.x,dy=-cy-h.y,c=Math.cos(-h.r),s=Math.sin(-h.r),lx=dx*c-dy*s,ly=dx*s+dy*c;
    if(Math.abs(lx)<=w&&Math.abs(ly)<=hh){best=h;break;}
  }
  return best;
}
function tap(e){
  var r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  if(!onTap) return;
  var h=handHit(x,y);if(h) onTap(h.c);
}
/* ── 카메라: 탁자가 위 띠와 손패 띠 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var el=(W>H?52:70)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*(pad.bot+(meIdx>=0?HB:0)+HL)/H,v=new T.Vector3(),mx,mn,mw;
  var pts=[[-RX-.6,0,0],[RX+.6,0,0],[0,0,-RZ-.6],[0,1.5,-RZ*.8],[0,0,RZ+.6],[-RX*.8,1.2,0],[RX*.8,1.2,0]];
  function test(d){
    cam.position.set(0,Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    mx=-9;mn=9;mw=0;pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});
    return mw<=.97&&mx-mn<=(top-bot)*.97;
  }
  var lo=6,hi=120,d,i;for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}
  test(hi);
  var off=((top+bot)/2-(mx+mn)/2)/2*H;
  cam.setViewOffset(W,H,0,Math.round(off),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  hcam.left=0;hcam.right=W;hcam.top=0;hcam.bottom=-H;hcam.updateProjectionMatrix();
  layoutHand();dirty=true;
}
function layout(){var r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);HB=Math.round(Math.min(220,Math.max(130,H*.27)));ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);fit();if(OV.onLayout)OV.onLayout();}
var lastA=0;
function frame(now){
  requestAnimationFrame(frame);
  var i,a,done=[];
  for(i=0;i<anims.length;i++){a=anims[i];if(now<a.t0)continue;var u=Math.min(1,(now-a.t0)/a.ms);a.step(u);if(u>=1)done.push(a);}
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});}
  if(anims.length) dirty=true;
  if(stepHand(now)) dirty=true;
  /* 화살표와 차례 빛은 천천히(초당 30번만 그림) */
  /* 첫 화면(판 밖)에서는 탁자가 패널 뒤에 가려 있으니 돌리지 않음: 쉬는 동안 GPU·배터리 아낌 */
  if(now-lastA>(G3GPU.soft?90:33)&&(document.body.classList.contains("playing")||document.body.classList.contains("looking"))){lastA=now;ringG.rotation.y-=OV.dir*.004;if(glow.visible)glow.material.opacity=.16+.08*(1-Math.cos(now/700))/2;dirty=true;}
  if(dirty&&G3GPU.go(now)){dirty=false;ren.autoClear=true;ren.render(scene,cam);ren.autoClear=false;ren.clearDepth();ren.render(hs,hcam);OV.frames++;}
}
var OV={
  frames:0,dir:1,onLayout:null,
  init:function(el){
    cv=el;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);
      build();layout();cv.addEventListener("pointerdown",tap);window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return !!ren;},
  busy:function(){return anims.length>0;},
  handH:function(){return meIdx>=0?HB:0;},
  setPad:function(t,b,hl){hl=hl||0;if(pad.top===t&&pad.bot===b&&HL===hl)return;pad.top=t;pad.bot=b;HL=hl;if(ren)fit();},
  /* list=[{id,back,face}] 놀이 순서대로, me=내 자리 번호(구경이면 -1). 내가 있으면 0번이 나 */
  setup:function(list,me){
    if(!ren) return;
    var key=JSON.stringify([list,me]);if(key===OV._key)return;OV._key=key;
    var old=meIdx;setupSeats(list,me);if(old!==me)fit();
  },
  /* 탁자 위를 한 번에 맞춤. p={counts:[자리별 장수], deckN, disc:[카드], faces:{카드:앞면}, turn, dir, back(덱 뒷면)} */
  snap:function(p){
    if(!ren||anims.length) return;
    deckBack=p.back||null;deckN=p.deckN||0;layoutDeck();
    for(var c in (p.faces||{}))discFace[c]=p.faces[c];
    if(p.disc.join()!==discList.join()){discList=p.disc.slice();layoutDisc();}
    seats.forEach(function(s,i){s.n=p.counts[i]||0;layoutSeat(s);});
    OV.turn(p.turn);OV.dir=p.dir||1;
    dirArrows.forEach(function(a){a.rotation.z=OV.dir>0?Math.PI:0;});   /* 자리는 dir=1 일 때 시계 방향(나→왼쪽→맞은편)으로 돎: 화살표 끝도 그쪽으로 */
  },
  turn:function(i){var s=seats[i];glow.visible=!!s;if(s){glow.position.set(s.pos.x*.86,.02,s.pos.z*.86);}dirty=true;},
  /* 자리 i가 카드 c를 냄 */
  play:function(i,c,face,cb){
    var s=seats[i];discFace[c]=face||null;
    var to=discTopWorld(),n=discList.length,sl=discSlot(c,Math.min(n,9)),qt=qFlatUp(sl.rz);
    to.set(PX+sl.x*PS,(sl.y+.02)*PS,-.1+sl.z*PS);
    function land(){discList.push(c);layoutDisc();if(OV.onEvent)OV.onEvent("land",c);cb&&cb();}
    if(s&&s.me){
      var h=null,k;for(k=0;k<hand.length;k++)if(hand[k].c===c)h=hand[k];
      if(h){
        hand.splice(hand.indexOf(h),1);layoutHand();
        var sp=scr(to),fx=h.x,fy=h.y,fs=h.s,ts=worldPx(to)/CHH,fr=h.r;
        anim(330,function(u){var e=ease(u);h.m.position.set(fx+(sp[0]-fx)*e,fy+(-sp[1]-fy)*e+Math.sin(u*Math.PI)*40,50);h.m.scale.setScalar(fs+(ts-fs)*e);h.m.rotation.z=fr*(1-e)+sl.rz*e;},
          function(){hs.remove(h.m);dispose(h.m);land();});
        return;
      }
      land();return;
    }
    if(!s){land();return;}
    var w=seatCardWorld(s);if(s.n>0){s.n--;layoutSeat(s);}
    var m=card(c,face,s.back);scene.add(m);if(OV.onEvent)OV.onEvent("throw");
    fly(m,w.p,to,w.q,qt,380,.9,function(){dispose(m);land();},0,s.sc,PS);
  },
  /* 자리 i가 덱에서 n장 */
  draw:function(i,n,cb){
    var s=seats[i];if(!s||!n){cb&&cb();return;}
    var left=n,shown=Math.min(n,8),per=n>8?60:110;
    for(var k=0;k<shown;k++)(function(k){
      var from=deckTop(),m=card(null,null,deckBack),qf=qFlatDown();scene.add(m);
      var last=k===shown-1;
      if(s.me){
        var tp=new T.Vector3(cam.position.x*.0,0,RZ+1.4);
        fly(m,from,tp,qf,qFlatUp(0),300,.8,function(){dispose(m);if(last){if(OV.onEvent)OV.onEvent("drawn");cb&&cb();}},k*per,PS,1.6);
      }else{
        var w=seatCardWorld(s);
        fly(m,from,w.p,qf,w.q,300,.8,function(){dispose(m);s.n+=last?left-(shown-1):1;layoutSeat(s);if(last){if(OV.onEvent)OV.onEvent("drawn");cb&&cb();}},k*per,PS,s.sc);
      }
      if(OV.onEvent)setTimeout(function(){OV.onEvent("deal");},k*per);
    })(k);
    if(deckN>0){deckN=Math.max(0,deckN-n);setTimeout(layoutDeck,shown*per);}
  },
  /* 버린 카드를 다시 섞음: 버린 더미가 덱으로 미끄러짐 */
  shuffle:function(cb){
    var top=discList[discList.length-1],ms=discMeshes.slice(0,-1);
    ms.forEach(function(m,i){var f=m.getWorldPosition(new T.Vector3());discG.remove(m);scene.add(m);fly(m,f,deckTop(),m.getWorldQuaternion(new T.Quaternion()),qFlatDown(),420,.6,function(){dispose(m);},i*30,PS);});
    discMeshes=discMeshes.slice(-1);discList=top?[top]:[];
    setTimeout(function(){deckN=Math.max(deckN,ms.length*3);layoutDeck();if(OV.onEvent)OV.onEvent("shuffle");cb&&cb();},460+ms.length*30);
  },
  /* 파산: 그 자리 카드가 덱으로 */
  bust:function(i,cb){
    var s=seats[i];if(!s||s.me){cb&&cb();return;}
    s.cards.forEach(function(m,k){var f=m.getWorldPosition(new T.Vector3()),q=m.getWorldQuaternion(new T.Quaternion());s.g.remove(m);scene.add(m);fly(m,f,deckTop(),q,qFlatDown(),480,1.2,function(){dispose(m);},k*25,s.sc,PS);});
    s.cards=[];s.n=0;setTimeout(function(){cb&&cb();},520+18*25);
  },
  setHand:function(cards,face,o){if(ren)setHand(cards,face,o);},
  handOpts:function(o){handOpt=o||{};if(ren)layoutHand();},
  handCards:function(){return hand.map(function(h){return h.c;});},
  onTap:function(f){onTap=f||null;},
  seatAt:function(i){var s=seats[i];if(!s||!ren)return null;var v=s.pos.clone();v.y=s.me?0:1.6;return scr(v);},
  discAt:function(){if(!ren)return null;return scr(new T.Vector3(PX,0,-.1-CHH*.62*PS));},
  deckAt:function(){if(!ren)return null;return scr(new T.Vector3(-PX,0,-.1+CHH*.68*PS));},
  handTop:function(){return H-HB;},
  /* 첫 화면 뒤 배경, 꾸미기 미리보기 */
  demo:function(back,face,showHand){
    if(!ren) return;
    anims=[];OV._key=null;
    setupSeats([{id:"me"},{id:"a",back:back},{id:"b",back:back},{id:"c",back:back}],showHand?0:-1);
    meIdx=showHand?0:-1;fit();
    OV.snap({counts:[0,5,7,4],deckN:30,back:back,disc:["S9","H9","H4","DK","D7"],faces:{S9:face,H9:face,H4:face,DK:face,D7:face},turn:-1,dir:1});
    discList=["S9","H9","H4","DK","D7"];discFace={};discList.forEach(function(c){discFace[c]=face;});layoutDisc();
    setHand(showHand?["HA","SK","D7","C10","JC"]:[],face,{});
  },
  cardRect:function(c){for(var i=0;i<hand.length;i++)if(hand[i].c===c){var h=hand[i];return {x:h.tx-h.ts*CWW/2,y:-h.ty-h.ts*CHH/2,w:h.ts*CWW,h:h.ts*CHH};}return null;},
  dbg:function(){return {disc:discList.slice(),dm:discMeshes.length,deck:deckMeshes.length,deckN:deckN,seats:seats.map(function(s){return s.n;}),hand:hand.length,anims:anims.length,cam:cam.position.toArray()};},
  clear:function(){if(!ren)return;anims=[];setHand([],null,{});}
};
window.OV=OV;
})();
