/* 다락방 비행기 화면 꾸밈: 반사 환경, 창빛, 구석·가구 밑 그늘, 벽 장식, 하늘, 먼지, 날개 끝 바람 줄기, 후처리.
   규칙에는 영향이 없고 view.js 가 부릅니다. 단계 q: 0 가벼움(그래픽 가속 없음·느린 기기), 1 보통(휴대폰), 2 후처리(PC), 3 구석 그늘 계산까지.
   느리면 알아서 한 단계씩 내려갑니다. 번쩍이는 효과는 없습니다(빛 번짐은 창과 하늘에만 옅게). */
(function(){
"use strict";
var T,ren,scene,cam,M=window.PLMAP,GP=window.G3GPU||{},q=1,env=[],TX={},MT={},comp=null,ao=null,bloom=null,dust=null,dome=null,trail=[],RM=false;
try{RM=matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){}
var Q=/[?&]q=(\d)/.exec(location.search);
function cv(w,h,f,rep){var c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
function rnd(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}
function init(t,r,s,c){
  T=t;ren=r;scene=s;cam=c;cam.layers.enable(1);var coarse=matchMedia("(pointer: coarse)").matches;
  q=GP.soft?0:coarse?1:3;if(Q)q=Math.min(3,+Q[1]);
  /* 그라데이션 그림들(흰색, 투명도만) */
  TX.lin=cv(4,64,function(x){var g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.6,"rgba(255,255,255,.28)");g.addColorStop(1,"rgba(255,255,255,1)");x.fillStyle=g;x.fillRect(0,0,4,64);});
  TX.rad=cv(64,64,function(x){for(var i=0;i<64;i++)for(var j=0;j<64;j++){var a=Math.max(0,Math.abs(i-31.5)/32-.42)/.58,b=Math.max(0,Math.abs(j-31.5)/32-.42)/.58,d=Math.max(0,1-Math.hypot(a,b));x.fillStyle="rgba(255,255,255,"+(d*d*(3-2*d)).toFixed(3)+")";x.fillRect(i,j,1,1);}});
  TX.shaft=cv(64,8,function(x){var g=x.createLinearGradient(0,0,64,0);g.addColorStop(0,"rgba(255,255,255,.9)");g.addColorStop(.5,"rgba(255,255,255,.4)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,8);});
  TX.pane=cv(128,128,function(x){x.filter="blur(3px)";x.fillStyle="#fff";[[8,8],[68,8],[8,68],[68,68]].forEach(function(p){x.fillRect(p[0],p[1],52,52);});});
  TX.view=cv(256,256,function(x){var g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,"#8ecbf0");g.addColorStop(.62,"#e4f4fb");g.addColorStop(1,"#f3f6e4");x.fillStyle=g;x.fillRect(0,0,256,256);
    x.fillStyle="rgba(255,255,255,.92)";[[60,70,20],[84,62,26],[112,72,20],[186,108,14],[204,102,18],[222,110,13]].forEach(function(c){x.beginPath();x.arc(c[0],c[1],c[2],0,7);x.fill();});
    [["#b9dba0",190,30],["#94c67d",212,22],["#74ad62",234,16]].forEach(function(h,k){x.fillStyle=h[0];x.beginPath();x.moveTo(0,256);for(var i=0;i<=256;i+=8)x.lineTo(i,h[1]-Math.sin(i/256*Math.PI*(1.4+k*.8)+k*2)*h[2]*.6);x.lineTo(256,256);x.fill();});});
  MT.dark=new T.MeshBasicMaterial({map:TX.lin,color:"#3a2415",transparent:true,opacity:.42,depthWrite:false});
  MT.under=new T.MeshBasicMaterial({map:TX.rad,color:"#2e1c10",transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  MT.pane=new T.MeshBasicMaterial({map:TX.pane,color:"#ffd894",transparent:true,opacity:.36,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  MT.shaft=new T.MeshBasicMaterial({map:TX.shaft,color:"#ffe2ab",transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false});
  MT.view=new T.MeshBasicMaterial({map:TX.view,color:new T.Color(1.3,1.3,1.3),fog:false});
  if(q){env=[0,.33,.67,1].map(makeEnv);}
  motes();ribbons();
  if(q>=2)post();
}
/* ── 반사 환경: 작은 방과 바깥 하늘을 그려서 모든 재질에 비침 ── */
function makeEnv(o){   /* o: 0 집 안 → 1 집 밖. 사이값은 현관문을 지날 때 부드럽게 넘어가는 데 씀 */
  var s=new T.Scene(),g=new T.BoxGeometry(1,1,1),p=new T.PMREMGenerator(ren),C=function(c,k){return new T.Color(c).multiplyScalar(k);};
  function b(c,x,y,z,w,h,d,side){var m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,side:side||T.FrontSide}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m);}
  var bg=C("#c79f78",.42).lerp(C("#8cc6f4",.66),o),L=function(c,k,on){return bg.clone().lerp(C(c,k),on);};
  b(bg,0,10+20*o,0,40+80*o,30+30*o,60+60*o,T.BackSide);b(C("#a97443",.34).lerp(C("#86b45e",.36),o),0,-4+3*o,0,40+80*o,1+o,60+60*o);
  if(o<1){b(L("#fff3df",.7,1-o),0,24,0,38,.5,58);for(var i=-1;i<2;i++){b(L("#fff0cf",5,1-o),19,13,i*18,.5,9,8);b(L("#d9efff",2.6,1-o),-19,13,i*18+8,.5,9,8);}}
  if(o>0){b(L("#fff1cf",9,o),30,46,10,16,1,16);b(L("#ffffff",1,o),-20,48,-20,50,1,40);}
  var t=p.fromScene(s,.03).texture;p.dispose();return t;
}
/* 재질 다듬기: 모델마다 겉감에 맞는 광택 */
var SH={body:.34,tail:.36,prop:.3,wing:.36,fridge:.3,washer:.3,tv:.34,kettle:.24,ball:.36,mailbox:.38,slide:.36,swing:.42,fan:.36,chandelier:.35,pendant:.38,lampost:.42,vacuum:.3,cannon:.36,cabinet:.5,counter:.45,table:.46,coffee:.46,chair:.5,shelf:.55,clock:.45,trunk:.55,blocks:.45,shoes:.55,bin:.5,plant:.62,arch:.42,bench:.55,cat:.85};
/* 휴대폰은 그래픽 메모리가 작아서 그림을 줄여 씀(PC 약 370MB → 약 130MB) */
function thin(t,n){if(!t||q>1||!t.image||t.userData.th)return t;var w=t.image.width,h=t.image.height;t.userData.th=1;if(w<=n)return t;var c=document.createElement("canvas");c.width=n;c.height=Math.round(h*n/w);c.getContext("2d").drawImage(t.image,0,0,c.width,c.height);if(t.image.close)t.image.close();t.image=c;t.needsUpdate=true;return t;}
function finish(n,m){
  if(!q){m.normalMap=m.roughnessMap=m.metalnessMap=m.aoMap=null;thin(m.map,256);}
  else{thin(m.map,512);thin(m.normalMap,256);thin(m.roughnessMap,256);if(m.metalnessMap!==m.roughnessMap)thin(m.metalnessMap,256);if(m.aoMap!==m.roughnessMap)thin(m.aoMap,256);}
  if(m.roughnessMap){m.roughness=1;m.metalness=m.metalnessMap?1:0;}else{m.metalness=n==="kettle"?.25:0;m.roughness=q?(SH[n]||.82):Math.max(.55,m.roughness);}if(m.name==="glow"){var lamp=n!=="tv"&&n!=="washer";m.emissive=new T.Color(lamp?"#ffd58a":"#ffffff");m.emissiveIntensity=lamp?(q>=2?1.6:.8):.45;m.emissiveMap=m.map;}
}
/* 그림의 밝기를 높낮이로 보고 요철 그림을 만듦(바닥·벽) */
function bump(t,k){
  var im=t.image,w=im.width,h=im.height,c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");x.drawImage(im,0,0);var d=x.getImageData(0,0,w,h),p=d.data,L=new Float32Array(w*h),i,j;
  for(i=0;i<L.length;i++)L[i]=(p[i*4]*.3+p[i*4+1]*.59+p[i*4+2]*.11)/255;
  for(j=0;j<h;j++)for(i=0;i<w;i++){var a=(L[j*w+(i+w-1)%w]-L[j*w+(i+1)%w])*k,b=(L[((j+1)%h)*w+i]-L[((j+h-1)%h)*w+i])*k,l=1/Math.hypot(a,b,1),o=(j*w+i)*4;p[o]=(a*l*.5+.5)*255;p[o+1]=(b*l*.5+.5)*255;p[o+2]=(l*.5+.5)*255;p[o+3]=255;}
  x.putImageData(d,0,0);var n=new T.CanvasTexture(c);n.wrapS=n.wrapT=T.RepeatWrapping;n.flipY=t.flipY;n.anisotropy=t.anisotropy;return n;
}
var SURF={wood:[.4,2.2],tile:[.22,2.6],attic:[.7,3],living:[.88,1],kitchen:[.3,2.4],brick:[.88,3.5],grass:[1,2.5],road:[.9,2],sand:[1,1.6],dining:[.88,.8],laundry:[.8,.8]};
var REL={};function relief(k,t,a){thin(t,512);t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,a);fit(k,t);t.needsUpdate=true;REL[k]=t;}
/* 이웃집 지붕의 기와(그림, 요철) */
function roof(m,t,n){[t,n].forEach(function(x){if(!x)return;thin(x,512);x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.set(9,1.6);x.needsUpdate=true;});if(t){m.map=t;m.color.set("#ffffff");}if(n){n.colorSpace=T.NoColorSpace;m.normalMap=n;}m.needsUpdate=true;}
/* 그림마다 크기(1보다 작으면 무늬가 커짐), 요철 세기, 입히는 색 */
var FIT={wood:[.75,.45,"#ffdcb2"],attic:[.62,.5,"#e6b985"],living:[.72,.3],dining:[.8,.3],kitchen:[.66,.32],laundry:[.7,.3,"#f4fbff"],tile:[.8,.35],brick:[.72,.5],grass:[1,.7],road:[1,.4,"#e6e2d8"],sand:[.8,.7]};
function fit(k,t){if(FIT[k])t.repeat.setScalar(FIT[k][0]);}
function surface(k,m){var s=SURF[k];if(!s||!q)return;m.roughness=s[0];
  if(REL[k]){if(m.normalMap&&m.normalMap!==REL[k])m.normalMap.dispose();m.normalMap=REL[k];m.normalScale.setScalar(FIT[k][1]);m.needsUpdate=true;return;}
  if(m.map&&m.map.image)try{var o=m.normalMap;m.normalMap=bump(m.map,s[1]);if(o)o.dispose();}catch(e){}m.needsUpdate=true;}

/* ── 방 꾸밈 ── */
function quad(g,kill,m,a,b,c,d,ord){   /* a b (위) d c (아래) 네 점. 그림 u: a→b, v: 위→아래 */
  var ge=new T.BufferGeometry();ge.setAttribute("position",new T.Float32BufferAttribute([].concat(a,b,c,d),3));ge.setAttribute("uv",new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));ge.setIndex([0,2,1,0,3,2]);
  var o=new T.Mesh(ge,m);o.renderOrder=ord||1;o.layers.set(1);g.add(o);kill.push(ge);return o;
}
function strip(g,kill,x0,y0,z0,x1,y1,z1,ox,oy,oz){   /* (x0..z0)-(x1..z1) 모서리에서 (ox,oy,oz) 쪽으로 옅어지는 그늘 */
  var o=quad(g,kill,MT.darkD,[x0+ox,y0+oy,z0+oz],[x1+ox,y1+oy,z1+oz],[x1,y1,z1],[x0,y0,z0]);return o;
}
function room(S,r,g,kill,box,AS){
  MT.darkD=MT.darkD||(function(){var m=MT.dark.clone();m.side=T.DoubleSide;return m;})();
  var a=-r.z0,b=-r.z1,hw=r.hw,c=r.c+.35,w=5.5,i;
  if(r.o){if(r.w!=="fence")[-1,1].forEach(function(s){var x=s*(hw-.06);strip(g,kill,x,.07,a,x,.07,b,-s*4,0,0);strip(g,kill,x,0,a,x,0,b,0,5,0);});else yard(r,g,kill);return;}
  if(r.z1<=92)return;
  [-1,1].forEach(function(s){var x=s*(hw-.62),wx=s*(hw-.1);
    strip(g,kill,x,.09,a,x,.09,b,-s*w,0,0);strip(g,kill,wx,c,a,wx,c,b,0,-w*1.2,0);strip(g,kill,s*hw,c-.06,a,s*hw,c-.06,b,-s*w,0,0);
    strip(g,kill,wx,0,b+1,wx,c,b+1,0,0,4.5);strip(g,kill,s*hw,0,b+.95,s*hw,c,b+.95,-s*4.5,0,0);
    strip(g,kill,wx,0,a-1,wx,c,a-1,0,0,-4.5);
    wains(r,g,kill,box,s,a,b);});
  strip(g,kill,-hw,.1,b+.9,hw,.1,b+.9,0,0,4.5);strip(g,kill,-hw,c-.05,b+.9,hw,c-.05,b+.9,0,0,4.5);strip(g,kill,-hw,c,b+.85,hw,c,b+.85,0,-w,0);
  if(r.f==="wood")for(i=r.z0+17;i<r.z1-6;i+=30)box(g,r.w==="dining"?"#f3ead8":"#a9774a",0,c-.35,-i,hw*2,.9,1.5);
}
/* 벽 아래 나무 판벽 */
function wains(r,g,kill,box,s,a,b){
  if(!q||r.w==="kitchen"||r.w==="laundry")return;var L=a-b,h=7.4,x=s*(r.hw-.16),col=r.w==="dining"?"#f4eee0":"#f6ecd9";
  box(g,col,x,h/2,(a+b)/2,.3,h,L);box(g,"#fffaf0",x-s*.1,h+.1,(a+b)/2,.75,.5,L);
  var n=Math.floor(L/9),im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:r.w==="dining"?"#e4ecdf":"#eddcc0",roughness:.5}),n),m=new T.Matrix4();
  for(var i=0;i<n;i++)im.setMatrixAt(i,m.makeScale(.16,4,7.2).setPosition(x-s*.2,4.5,a-(L/n)*(i+.5)));im.computeBoundingSphere();im.receiveShadow=true;g.add(im);kill.push(im);kill.push(im.geometry);kill.push(im.material);
}
/* 창 하나: 바깥 풍경, 커튼, 바닥에 드는 햇살과 빛줄기(해는 오른쪽) */
function win(g,kill,s,hw,yb,z,ww,hh,fl,AS,cloth){
  var wx=s*(hw-.3),o=new T.Mesh(new T.PlaneGeometry(ww,hh),MT.view);o.position.set(wx,yb,-z);o.rotation.y=-s*Math.PI/2;g.add(o);kill.push(o.geometry);
  if(q&&cloth&&AS.curtain)[-1,1].forEach(function(e){AS.curtain.forEach(function(p){var c=new T.Mesh(p.ge,p.mt);c.matrixAutoUpdate=false;c.matrix.makeRotationY(-s*Math.PI/2).setPosition(s*(hw-1),yb+hh/2+1.6,-z+e*(ww/2+1.2)).scale(new T.Vector3(.52,(hh+3.4)/18,.7)).multiply(p.l);c.castShadow=false;c.receiveShadow=true;g.add(c);});});
  if(!fl)return;
  var k=s>0?1:.0;if(!k)return;
  var sl=.92,x0=s*(hw-.5),fx=function(y){return x0-s*y/sl;},dz=5,za=-z+ww/2,zb=-z-ww/2,yt=yb+hh/2,yl=yb-hh/2;
  if(fx(yl)*s>-hw+4){var xt=Math.max(-hw+.7,fx(yt)*s)*s;quad(g,kill,MT.pane,[xt,.12,za+dz],[xt,.12,zb+dz],[fx(yl),.12,zb+dz],[fx(yl),.12,za+dz],2);
    if(q)for(var i=0;i<6;i++){var u=(i+.5)/6,zz=za+(zb-za)*u,ge=quad(g,kill,MT.shaft,[x0,yt,zz],[xt,.2,zz+dz],[fx(yl),.2,zz+dz],[x0,yl,zz],3);ge.renderOrder=4;}}
}
/* 가구 밑 그늘: 서 있는 물건마다 부드러운 얼룩 하나. 밀려난 물건의 얼룩은 지움 */
var und={};
function items(S,r,g,kill){
  und=S.rooms[0]===r?{}:und;
  var a=S.it.filter(function(it){return !it.m&&!it.h&&it.b&&it.b.length&&M.roomAt(S,it.z)===r&&Math.abs(it.by-S.floor(it.z))<.2&&!(it.z<92)&&["beam","rope"].indexOf(it.k)<0;});if(!a.length)return;
  var ge=new T.PlaneGeometry(1,1);ge.rotateX(-Math.PI/2);var im=new T.InstancedMesh(ge,MT.under,a.length),m=new T.Matrix4();
  a.forEach(function(it,i){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;it.b.forEach(function(b){if(b.y-b.h>7)return;x0=Math.min(x0,b.x-b.w);x1=Math.max(x1,b.x+b.w);z0=Math.min(z0,b.z-b.d);z1=Math.max(z1,b.z+b.d);});if(x1<x0){x0=z0=-1;x1=z1=1;}
    m.makeScale((x1-x0)*1.25+2.4,1,(z1-z0)*1.25+2.4).setPosition(it.x+(x0+x1)/2,.1,-(it.z+(z0+z1)/2));im.setMatrixAt(i,m);und[it.id]={im:im,i:i,m:m.clone(),on:1};});
  im.computeBoundingSphere();im.renderOrder=1;im.layers.set(1);g.add(im);kill.push(im);kill.push(ge);
}
var Z0;function shade(id,on){var u=und[id];if(!u||u.on===on)return;u.on=on;Z0=Z0||new T.Matrix4().makeScale(0,0,0);u.im.setMatrixAt(u.i,on?u.m:Z0);u.im.instanceMatrix.needsUpdate=true;}

/* ── 집 밖 ── */
/* 하늘은 한 번만 만들고, 멀리 있을 때는 숨겼다가 현관문이 보일 거리(z 600)부터 서서히 나타남 */
function mood(z,k){
  scene.environment=q?env[Math.round(k*(env.length-1))]:null;
  if(!dome)sky();var a=Math.min(1,Math.max(0,(z-600)/60));dome.visible=a>0;dome.material.opacity=a;dome.children[0].material.opacity=a;
}
function sky(){
  var t=cv(1024,512,function(x,w,h){var g=x.createLinearGradient(0,0,0,h),R=rnd(41);g.addColorStop(0,"#1f78d6");g.addColorStop(.3,"#3f9bea");g.addColorStop(.44,"#86c8f5");g.addColorStop(.52,"#d3edfb");g.addColorStop(.54,"#e9f5ee");g.addColorStop(1,"#cfe3c0");x.fillStyle=g;x.fillRect(0,0,w,h);
    for(var k=0;k<13;k++){var cx=k*w/13+R()*30,cy=h*(.24+R()*.17),s=.6+R()*.9,i;x.filter="blur(2px)";x.fillStyle="rgba(196,218,236,.75)";for(i=0;i<8;i++){x.beginPath();x.ellipse(cx+(i-3.5)*11*s,cy+5*s,15*s,8*s,0,0,7);x.fill();}
      x.fillStyle="rgba(255,255,255,.96)";for(i=0;i<9;i++){x.beginPath();x.arc(cx+(i-4)*9.5*s,cy-Math.sin(i/8*Math.PI)*11*s*(.7+R()*.6),(7+R()*6)*s,0,7);x.fill();}}
    x.filter="blur(1px)";[["#a9c6df",.512,34],["#9fcf96",.52,15],["#7cbd68",.532,9]].forEach(function(l,j){x.fillStyle=l[0];x.beginPath();x.moveTo(0,h);for(var i=0;i<=w;i+=8)x.lineTo(i,h*l[1]-Math.abs(Math.sin(i/w*Math.PI*(7+j*4)))*l[2]);x.lineTo(w,h);x.fill();});});
  var so=cv(256,256,function(x){var g=x.createRadialGradient(128,128,4,128,128,126);g.addColorStop(0,"rgba(255,252,235,1)");g.addColorStop(.13,"rgba(255,246,214,.95)");g.addColorStop(.22,"rgba(255,240,196,.38)");g.addColorStop(1,"rgba(255,240,196,0)");x.fillStyle=g;x.fillRect(0,0,256,256);});
  dome=new T.Mesh(new T.SphereGeometry(390,32,20),new T.MeshBasicMaterial({map:t,side:T.BackSide,fog:false,depthWrite:false,transparent:true}));dome.renderOrder=-10;dome.layers.set(1);scene.add(dome);
  var su=new T.Sprite(new T.SpriteMaterial({map:so,transparent:true,depthWrite:false,fog:false}));su.position.set(150,118,-320);su.scale.setScalar(150);su.renderOrder=-9;su.layers.set(1);dome.add(su);
}
/* 마당·놀이터 잔디 포기와 작은 꽃 */
function yard(r,g,kill){
  if(!q)return;var R=rnd(97+r.z1),L=r.z1-r.z0,gr=r.f==="grass",n=Math.round(L*(gr?2.6:.7)*(q>1?1.6:1)),v=[],i,k;
  for(k=0;k<4;k++){var a=k*1.7,c=Math.cos(a),s=Math.sin(a),ox=c*.16,oz=s*.16,h=.8+k%2*.35;v.push(ox-s*.1,0,oz+c*.1,ox+s*.1,0,oz-c*.1,ox+c*.38,h,oz+s*.38);var w=v.slice(-9);v.push(w[3],w[4],w[5],w[0],w[1],w[2],w[6],w[7],w[8]);}   /* 앞뒤 두 장: 뒷면이 까맣게 보이지 않게 */
  var ge=new T.BufferGeometry();ge.setAttribute("position",new T.Float32BufferAttribute(v,3));var nn=[];for(i=0;i<v.length/3;i++)nn.push(0,1,0);ge.setAttribute("normal",new T.Float32BufferAttribute(nn,3));
  var mt=new T.MeshStandardMaterial({color:"#ffffff",roughness:.95}),im=new T.InstancedMesh(ge,mt,n),m=new T.Matrix4(),e=new T.Matrix4(),co=new T.Color();
  for(i=0;i<n;i++){var x=(R()*2-1),z=r.z0+R()*L,sc=.7+R()*.9;x=gr?x*(r.hw-1):Math.sign(x)*(r.hw-1-R()*R()*9);m.makeRotationY(R()*6.3).scale(new T.Vector3(sc,sc,sc)).setPosition(x,0,-z);im.setMatrixAt(i,m);im.setColorAt(i,co.set(["#6fae4c","#84bf5c","#98cd6e","#5f9f45"][i%4]));}
  im.computeBoundingSphere();im.receiveShadow=true;g.add(im);kill.push(im);kill.push(ge);kill.push(mt);
  if(!gr)return;
  var fg=new T.SphereGeometry(.24,7,5),fm=new T.MeshStandardMaterial({color:"#ffffff",roughness:.7}),f=new T.InstancedMesh(fg,fm,110);
  for(i=0;i<110;i++){f.setMatrixAt(i,e.makeScale(1,.6,1).setPosition((R()*2-1)*(r.hw-1),.62,-(r.z0+R()*L)));f.setColorAt(i,co.set(["#fff7e6","#f7c65a","#f29a8c","#cdb4ea"][i%4]));}
  f.computeBoundingSphere();g.add(f);kill.push(f);kill.push(fg);kill.push(fm);
}
/* 이웃집: 창과 문이 그려진 벽 */
function houseMat(i){
  var k="h"+i;if(MT[k])return MT[k];var c=["#f3dcb8","#cfe0d2","#f0c7b4","#d5dfee"][i],t=cv(256,256,function(x){x.fillStyle=c;x.fillRect(0,0,256,256);x.fillStyle="rgba(120,90,60,.10)";for(var j=0;j<16;j++)x.fillRect(0,j*16,256,2);
    [[28,34],[156,34],[28,140],[156,140]].forEach(function(p,n){var w=72,h=62;x.fillStyle="#fffaf0";x.fillRect(p[0]-6,p[1]-6,w+12,h+12);var g=x.createLinearGradient(0,p[1],0,p[1]+h);g.addColorStop(0,"#7fb6d6");g.addColorStop(1,"#cfe9f2");x.fillStyle=g;x.fillRect(p[0],p[1],w,h);x.fillStyle="#fffaf0";x.fillRect(p[0]+w/2-2,p[1],4,h);x.fillRect(p[0],p[1]+h/2-2,w,4);x.fillStyle=["#7fb3a6","#d99a86","#93b4d2","#b99676"][i];x.fillRect(p[0]-20,p[1]-6,12,h+12);x.fillRect(p[0]+w+8,p[1]-6,12,h+12);x.fillStyle="rgba(90,60,40,.18)";x.fillRect(p[0]-6,p[1]+h+6,w+12,4);});});
  t.anisotropy=4;return MT[k]=new T.MeshStandardMaterial({map:t,roughness:.85});
}

/* ── 먼지·꽃가루: 카메라 둘레 상자 안에서 천천히 떠다님 ── */
var DN=0,dp;
function motes(){DN=q?(q>1?170:80):0;if(!DN)return;var g=new T.BufferGeometry(),R=rnd(7);dp=new Float32Array(DN*3);for(var i=0;i<DN*3;i++)dp[i]=R();g.setAttribute("position",new T.BufferAttribute(new Float32Array(DN*3),3));
  dust=new T.Points(g,new T.PointsMaterial({map:TX.rad,color:"#fff0cc",size:.17,transparent:true,opacity:.55,depthWrite:false,sizeAttenuation:true}));dust.frustumCulled=false;dust.renderOrder=5;dust.layers.set(1);scene.add(dust);}
function stepDust(t){if(!dust)return;var p=dust.geometry.attributes.position,a=p.array,bx=[36,22,64],c=[cam.position.x,cam.position.y,cam.position.z-26],i,k;
  for(i=0;i<DN;i++)for(k=0;k<3;k++){var v=dp[i*3+k]*bx[k]+(RM?0:k===1?Math.sin(t*.3+i)*.8-t*.12:Math.sin(t*.21+i*1.7+k)*1.2),d=v-c[k];d-=Math.round(d/bx[k])*bx[k];a[i*3+k]=c[k]+d;}p.needsUpdate=true;}

/* ── 날개 끝 바람 줄기: 빠르게 돌거나 가속할 때만 옅게 ── */
var RN=22;
function ribbons(){if(!q)return;for(var s=0;s<2;s++){var g=new T.BufferGeometry(),ix=[],i;g.setAttribute("position",new T.BufferAttribute(new Float32Array(RN*6),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array(RN*8),4));for(i=0;i<RN-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);
  var m=new T.Mesh(g,new T.MeshBasicMaterial({color:tCol,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=6;m.layers.set(1);m.visible=false;scene.add(m);trail.push({m:m,p:[]});}}
var tCol="#ffffff",tK=.42;
function trailColor(c,b){tCol=c;tK=b?.6:.42;trail.forEach(function(o){o.m.material.color.set(c);});}
/* 상점: 가만히 도는 비행기의 날개 끝에서 뒤로 흐르는 모습을 그대로 놓아 보여 줌 */
function showTrail(plane,t){trail.forEach(function(o,s){o.p=[];for(var i=0;i<RN;i++){var v=new T.Vector3(s?1.42:-1.42,.12+Math.sin(t*1.6-i*.22)*.004*i,.1+i*.11).applyMatrix4(plane.matrixWorld);o.p.push({x:v.x,y:v.y,z:v.z,k:1});}ribbon(o,2.2,.85);});}
function ribbon(o,wd,op){var a=o.m.geometry.attributes.position.array,c=o.m.geometry.attributes.color.array,vis=0;
  for(var i=0;i<RN;i++){var q0=o.p[Math.min(i,o.p.length-1)],w=(.05*(1-i/RN)+.012)*wd,al=q0.k*(op||tK)*(1-i/RN);vis=Math.max(vis,al);a[i*6]=q0.x-w;a[i*6+1]=q0.y;a[i*6+2]=q0.z;a[i*6+3]=q0.x+w;a[i*6+4]=q0.y+w;a[i*6+5]=q0.z;for(var j=0;j<2;j++){var e=(i*2+j)*4;c[e]=c[e+1]=c[e+2]=1;c[e+3]=al;}}
  o.m.visible=vis>.02;o.m.geometry.attributes.position.needsUpdate=o.m.geometry.attributes.color.needsUpdate=true;}
function stepTrail(R,plane,dt){
  trail.forEach(function(o,s){
    if(!R||R.n<3||R.dead||R.mode!=="fly"){o.p=[];o.m.visible=false;return;}
    var v=new T.Vector3(s?1.42:-1.42,.12,.1).applyMatrix4(plane.matrixWorld),k=Math.min(1,Math.max(0,Math.abs(R.roll)-.3)*1.3+(R.bon?.55:0));o.p.unshift({x:v.x,y:v.y,z:v.z,k:k,l:0});if(o.p.length>RN)o.p.pop();ribbon(o,1);});
}

/* ── 후처리(PC): 구석 그늘(GTAO), 창과 하늘의 옅은 번짐, 색감 ── */
var GRADE={uniforms:{tDiffuse:{value:null},v:{value:.12}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform sampler2D tDiffuse;uniform float v;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,1.2);c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.22);c.rgb*=mix(vec3(.97,.98,1.04),vec3(1.03,1.,.96),smoothstep(.1,.8,l));vec2 d=u-.5;c.rgb*=1.-v*smoothstep(.18,.62,dot(d,d)*1.6);gl_FragColor=c;}"};
function post(){
  var B="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/postprocessing/";
  Promise.all(["EffectComposer","RenderPass","UnrealBloomPass","OutputPass","ShaderPass","GTAOPass"].map(function(n){return import(B+n+".js");})).then(function(m){
    var s=ren.getDrawingBufferSize(new T.Vector2()),rt=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:4}),c=new m[0].EffectComposer(ren,rt);
    c.addPass(new m[1].RenderPass(scene,cam));
    ao=new m[5].GTAOPass(scene,cam,s.x,s.y);ao.updateGtaoMaterial({radius:2.2,distanceExponent:1.4,thickness:2,scale:1,samples:12,distanceFallOff:1,screenSpaceRadius:false});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1,rings:2,samples:12});ao.blendIntensity=.85;
    var f=ao.render;ao.render=function(){cam.layers.disable(1);f.apply(ao,arguments);cam.layers.enable(1);};c.addPass(ao);
    bloom=new m[2].UnrealBloomPass(new T.Vector2(s.x/2,s.y/2),.2,.7,1.02);c.addPass(bloom);c.addPass(new m[3].OutputPass());c.addPass(new m[4].ShaderPass(GRADE));
    comp=c;size();level(q);
  },function(){});
}
function size(){if(!comp)return;var s=ren.getSize(new T.Vector2());comp.setPixelRatio(ren.getPixelRatio());comp.setSize(s.x,s.y);}
function level(n){q=n;if(ao)ao.enabled=n>=3;}
/* 느리면 한 단계 내림. 내릴 것이 없으면 false(그때는 화면 크기를 줄임) */
function slower(){if(Q)return true;if(comp&&q>=2){level(q-1);return true;}return false;}
function render(){if(comp&&q>=2)comp.render();else ren.render(scene,cam);}
function frame(R,plane,dt,t,look){if(dome)dome.position.set(cam.position.x,0,cam.position.z);stepDust(t);if(look){plane.updateMatrixWorld();showTrail(plane,t);}else stepTrail(R,plane,dt);}
/* 비치는 것(연기, 표시, 그림자 얼룩)은 구석 그늘 계산에서 뺌 */
function sift(o){o.traverse(function(c){if(c.material&&c.material.transparent)c.layers.set(1);});}
window.PLLOOK={trail:trailColor,sift:sift,init:init,room:room,win:win,items:items,shade:shade,mood:mood,finish:finish,surface:surface,relief:relief,fit:function(k,t,m){thin(t,512);fit(k,t);if(m&&FIT[k]&&FIT[k][2])m.color.set(FIT[k][2]);},roof:roof,houseMat:houseMat,size:size,slower:slower,render:render,frame:frame,q:function(){return q;}};
})();
