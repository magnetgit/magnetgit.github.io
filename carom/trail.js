/* 포켓볼 흰 공이 지나간 자리에 남는 효과. 스킨 이름에 맞는 알갱이를 뿌립니다.
   ★ 번쩍이지 않게: 나타나고 사라지는 것은 서서히, 반짝임은 1초에 한 번보다 느리고 얕게.
   알갱이 전부를 점 묶음 하나로 그립니다(그리기 한 번). 물리·규칙과는 관계없는 보이기 전용입니다. */
(function(){
"use strict";
var MAX=420,T,R,pts,geo,mat,A={},L=[],head=0,carry=0,tmp=null;
var CALM=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
function rnd(a,b){return a+Math.random()*(b-a);}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
/* 그림 조각 5칸(64px): 0 부드러운 빛, 1 불꽃, 2 별, 3 사탕 알갱이, 4 물결 고리 */
function atlas(){
  var c=document.createElement("canvas");c.width=320;c.height=64;var x=c.getContext("2d"),g;
  g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.4,"rgba(255,255,255,.35)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
  x.save();x.translate(64,0);x.filter="blur(2px)";x.beginPath();x.moveTo(33,5);x.bezierCurveTo(37,20,52,27,49,43);x.bezierCurveTo(47,56,38,59,32,59);x.bezierCurveTo(24,59,15,54,15,43);x.bezierCurveTo(15,31,27,25,33,5);
  g=x.createRadialGradient(32,46,2,32,38,34);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.45,"rgba(255,255,255,.75)");g.addColorStop(1,"rgba(255,255,255,.12)");x.fillStyle=g;x.fill();x.restore();
  x.save();x.translate(128,0);g=x.createRadialGradient(32,32,0,32,32,15);g.addColorStop(0,"rgba(255,255,255,.9)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);
  x.filter="blur(1px)";x.fillStyle="#fff";x.beginPath();for(var i=0;i<8;i++){var a=i*Math.PI/4,r=i%2?4.5:(i%4?20:28);x.lineTo(32+Math.sin(a)*r,32-Math.cos(a)*r);}x.fill();x.restore();
  x.save();x.translate(192,0);x.filter="blur(.6px)";x.fillStyle="#fff";x.beginPath();x.roundRect(10,23,44,18,9);x.fill();x.restore();
  x.save();x.translate(256,0);x.filter="blur(1.5px)";x.strokeStyle="#fff";x.lineWidth=4;x.beginPath();x.arc(32,32,25,0,7);x.stroke();x.restore();
  var t=new T.CanvasTexture(c);return t;                       /* 색 바꿈 없이 그대로 씀 */
}
/* 종류마다: step = 몇 m 마다, make = 알갱이들. d 방향(화면 앞뒤 흔들림용), k 빠르기 0~1 */
var FX={
  /* 불길: 지나간 자리에서 노랑→주황→검붉게 타오르다 사그라듦 */
  ember:{step:.02,make:function(x,z,k){
    add({x:x+rnd(-.01,.01),y:.02,z:z+rnd(-.01,.01),vy:rnd(.03,.08),s0:rnd(.06,.105),s1:.022,life:rnd(1.1,2),t:1,c:["#ffb84a","#f2661a","#b02408","#4a0f06"],a:.5,add:.45,sway:rnd(.005,.012),rot:rnd(-.3,.3)});
    if(Math.random()<.4)add({x:x,y:.008,z:z,s0:.1,s1:.07,life:2,t:0,c:["#d9480c","#7a1a06","#2a0804"],a:.42,add:.25});
    if(Math.random()<.16)add({x:x,y:.03,z:z,vx:rnd(-.06,.06),vz:rnd(-.06,.06),vy:rnd(.08,.18),s0:.016,s1:.006,life:rnd(1.2,2.1),t:0,c:["#ffe0a0","#ff8a2a","#8a1a08"],a:.9,add:.8,sway:.014});
  }},
  /* 밤하늘: 옅은 은하 띠 위에 별이 천천히 깜빡임 */
  night:{step:.022,make:function(x,z){
    add({x:x+rnd(-.01,.01),y:.006,z:z+rnd(-.01,.01),s0:.1,s1:.14,life:2,t:0,c:[pick(["#3f5cff","#6a4fe0","#2f7fd6"]),"#3a2f9a","#141040"],a:.2,add:.9});
    if(Math.random()<.5)add({x:x+rnd(-.045,.045),y:rnd(.008,.05),z:z+rnd(-.045,.045),vy:.006,s0:rnd(.026,.07),s1:.02,life:rnd(1.8,3),t:2,c:pick([["#ffffff","#cfdcff","#8fa8ff"],["#fff3cf","#ffe9a8","#b8a86a"],["#e6d8ff","#c0a8ff","#7a66c8"]]),a:.85,add:1,tw:rnd(3,5),rot:rnd(-.2,.2)});
  }},
  /* 황금 띠: 금가루가 흩날렸다 내려앉으며 은은하게 빛남 */
  gold:{step:.02,make:function(x,z,k){
    if(Math.random()<.6)add({x:x,y:.006,z:z,s0:.075,s1:.09,life:1.5,t:0,c:["#f2b53a","#b87a14","#5a3a08"],a:.24,add:.15});
    for(var i=0;i<1+(Math.random()<.5);i++)add({x:x+rnd(-.014,.014),y:rnd(.02,.05),z:z+rnd(-.014,.014),vx:rnd(-.12,.12),vz:rnd(-.12,.12),vy:rnd(.04,.22),g:.28,s0:rnd(.018,.052),s1:.012,life:rnd(1.2,2.2),t:Math.random()<.7?2:0,c:pick([["#fff6cf","#ffd668","#c98a1e"],["#ffe9a0","#ffc23a","#9a6510"]]),a:.9,add:.2,tw:rnd(3,5),rot:rnd(0,1.5)});
  }},
  /* 사탕: 알록달록한 설탕 알갱이가 톡톡 튀어 굴러떨어짐 */
  candy:{step:.028,make:function(x,z){
    add({x:x+rnd(-.01,.01),y:.03,z:z+rnd(-.01,.01),vx:rnd(-.13,.13),vz:rnd(-.13,.13),vy:rnd(.2,.42),g:1.5,hop:1,s0:rnd(.028,.042),s1:.028,life:rnd(1.4,2.2),t:3,c:pick([["#ff7fb0"],["#ffd24d"],["#6fd6ff"],["#8fe39a"],["#c79bff"],["#ffffff"]]),a:.95,add:0,rot:rnd(0,3.1),vr:rnd(-3,3)});
    if(Math.random()<.4)add({x:x,y:.006,z:z,s0:.07,s1:.09,life:.9,t:0,c:["#ff9ac0","#ff7fb0","#7a2f50"],a:.16,add:.7});
  }},
  /* 옥: 물 위를 지나간 듯 잔물결이 퍼지고 옥빛 알갱이가 떠오름 */
  jade:{step:.075,make:function(x,z){
    add({x:x,y:.005,z:z,s0:.04,s1:.24,life:2,t:4,c:["#c8ffe6","#4fbf8f","#1f6a4a"],a:.42,add:.5,flat:1});
    for(var i=0;i<2;i++)add({x:x+rnd(-.04,.04),y:.01,z:z+rnd(-.03,.03),vy:rnd(.025,.06),s0:rnd(.02,.04),s1:.012,life:rnd(1.4,2.2),t:0,c:["#d8ffe9","#7fe0b0","#2f8a60"],a:.6,add:.9,sway:.01});
  }}
};
function rgb(h){var n=parseInt(h.slice(1),16);return [(n>>16)/255,(n>>8&255)/255,(n&255)/255];}
function add(p){
  p.age=0;p.vx=p.vx||0;p.vy=p.vy||0;p.vz=p.vz||0;p.ph=rnd(0,6.3);p.rot=p.rot||0;p.c=p.c.map(rgb);
  L[head]=p;head=(head+1)%MAX;
}
function init(three,scene,radius){
  T=three;R=radius;geo=new T.BufferGeometry();
  [["position",3],["col",4],["inf",4]].forEach(function(a){A[a[0]]=new T.BufferAttribute(new Float32Array(MAX*a[1]),a[1]);A[a[0]].setUsage(T.DynamicDrawUsage);geo.setAttribute(a[0],A[a[0]]);});
  mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    uniforms:{m:{value:atlas()},h:{value:800},sq:{value:1}},
    /* inf: 크기(m), 그림 칸, 도는 각, 더해 섞는 정도(+2 면 바닥에 누운 것) */
    vertexShader:"attribute vec4 col;attribute vec4 inf;uniform float h;varying vec4 c;varying vec3 f;varying float fl;void main(){c=col;fl=step(1.5,inf.w);f=vec3(inf.y,inf.z,inf.w-2.*fl);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;vec4 z=projectionMatrix*vec4(p.xy,p.z+inf.x*.75,1.);gl_Position.z=z.z/z.w*gl_Position.w;gl_PointSize=min(160.,inf.x*h*projectionMatrix[1][1]*.5/max(.05,-p.z));}",
    fragmentShader:"uniform sampler2D m;uniform float sq;varying vec4 c;varying vec3 f;varying float fl;void main(){vec2 q=gl_PointCoord-.5;q.y/=mix(1.,sq,fl);float s=sin(f.y),o=cos(f.y);q=mat2(o,-s,s,o)*q;if(abs(q.x)>.48||abs(q.y)>.48)discard;float a=texture2D(m,vec2((q.x+.5+f.x)/5.,.5-q.y)).a*c.a;gl_FragColor=vec4(c.rgb*a,a*(1.-f.z));}"});
  pts=new T.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=3;pts.visible=false;scene.add(pts);
}
/* 공이 (x0,y0) → (x1,y1) 로 움직인 동안 지나간 자리에 뿌림(물리 좌표) */
function emit(kind,x0,y0,x1,y1){
  var d=FX[kind];if(!d||!pts) return;
  var dx=x1-x0,dy=y1-y0,l=Math.sqrt(dx*dx+dy*dy);if(l<1e-5||l>.6)return;
  var at=d.step-carry,n=0;
  while(at<=l&&n++<24){d.make(x0+dx*at/l,-(y0+dy*at/l));at+=d.step;}
  carry=n>=24?0:l-(at-d.step);
}
function mix(c,k){
  if(c.length===1)return c[0];
  var p=k*(c.length-1),i=Math.min(c.length-2,Math.floor(p)),f=p-i,a=c[i],b=c[i+1];
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];
}
/* 한 장면. 남은 알갱이가 있으면 true */
function tick(dt,px,cam){
  if(!pts) return false;
  var n=0,i,P=A.position.array,C=A.col.array,I=A.inf.array;
  for(i=0;i<L.length;i++){
    var p=L[i];if(!p) continue;
    p.age+=dt;if(p.age>=p.life){L[i]=null;continue;}
    var k=p.age/p.life;
    p.vy-=(p.g||0)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
    if(p.y<.005){p.y=.005;if(p.hop&&p.vy<-.12){p.vy*=-.45;p.vx*=.6;p.vz*=.6;}else{p.vy=0;p.vx*=.9;p.vz*=.9;p.vr=0;}}
    p.rot+=(p.vr||0)*dt;
    /* 서서히 나타났다 서서히 사라짐 */
    var a=p.a*Math.min(1,p.age/.14)*(k<.45?1:(1-k)/.55);
    if(p.tw&&!CALM)a*=.68+.32*Math.sin(p.ph+p.age*p.tw);
    var c=mix(p.c,k),sw=p.sway?Math.sin(p.ph+p.age*4)*p.sway*k*2:0;
    P[n*3]=p.x+sw;P[n*3+1]=p.y;P[n*3+2]=p.z+sw*.5;
    C[n*4]=c[0];C[n*4+1]=c[1];C[n*4+2]=c[2];C[n*4+3]=a;
    I[n*4]=p.s0+(p.s1-p.s0)*k;I[n*4+1]=p.t;I[n*4+2]=p.rot+(p.t===1?Math.sin(p.ph+p.age*5)*.15:0);I[n*4+3]=p.add+(p.flat?2:0);
    n++;
  }
  pts.visible=n>0;geo.setDrawRange(0,n);
  if(n){A.position.needsUpdate=A.col.needsUpdate=A.inf.needsUpdate=true;mat.uniforms.h.value=px;
    tmp=tmp||new T.Vector3();cam.getWorldDirection(tmp);mat.uniforms.sq.value=Math.max(.2,Math.abs(tmp.y));}
  return n>0;
}
window.PTRAIL={init:init,add:add,emit:emit,tick:tick,start:function(){carry=0;},clear:function(){L=[];head=0;},count:function(){return L.filter(Boolean).length;},has:function(k){return !!FX[k];}};
})();
