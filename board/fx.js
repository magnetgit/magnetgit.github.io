/* 털뭉치 보더즈: 눈 자국, 눈가루·김·물방울, 내리는 눈, 후처리. 규칙에는 영향이 없습니다. 번쩍이는 효과는 없습니다. */
(function(){
"use strict";
var T,V3,scene,ren,cam,X={q:1},UT={value:0};
function cv(w,h,f){var c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function init(t,r,s,c,q){T=t;V3=T.Vector3;ren=r;scene=s;cam=c;X.q=q;
  X.rad=cv(64,64,function(x){var g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.35,"rgba(255,255,255,.55)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64);});
  parts();flakes();if(q>=2)post();
}
/* ── 눈 자국: 보드가 지나간 골(가장자리 눈 둔덕까지). 판이 끝날 때까지 남음 ── */
var ROW=160,OF=[-1.75,-1.08,-.74,0,.74,1.08,1.75],HT=[0,.055,.012,.004,.012,.055,0],NX=[-.35,-.1,.95,0,-.95,.1,.35],SH=[1,1.03,.80,.86,.80,1.03,1],AL=[0,.95,1,1,1,.95,0],trMat=null,trIx=null,dentT=null;
function trailMat(){if(trMat)return trMat;trMat=new T.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  var ix=[],i,j;for(i=0;i<ROW-1;i++)for(j=0;j<6;j++){var a=i*7+j,b=a+7;ix.push(a,a+1,b,b,a+1,b+1);}trIx=new T.BufferAttribute(new Uint16Array(ix),1);return trMat;}
function Trail(M,col){this.M=M;this.g=new T.Group();this.g.renderOrder=1;scene.add(this.g);this.col=new T.Color(col);this.k=null;this.n=0;this.last=null;this.on=false;this.dents=[];trailMat();}
Trail.prototype.seg=function(o){var g=new T.BufferGeometry();["position","normal"].forEach(function(k){g.setAttribute(k,new T.BufferAttribute(new Float32Array(ROW*21),3));});g.setAttribute("color",new T.BufferAttribute(new Float32Array(ROW*28),4));g.setIndex(trIx);g.setDrawRange(0,0);var m=new T.Mesh(g,trMat);m.position.copy(o);m.receiveShadow=true;m.renderOrder=1;m.layers.set(1);m.frustumCulled=false;this.g.add(m);this.k=m;this.n=0;return m;};
/* p 자리, r 옆 방향, N 땅의 위 방향, w 반폭, d 깊이 0~1, a 진하기 */
Trail.prototype.row=function(p,r,N,w,d,a){
  var m=this.k;if(!m||this.n>=ROW){var c=this.cp;m=this.seg(p);if(c&&this.on){this.put(m,c);}}this.put(m,this.cp={p:p.clone(),r:r.clone(),N:N.clone(),w:w,d:d,a:a});
};
Trail.prototype.put=function(m,c){var P=m.geometry.attributes.position.array,Q=m.geometry.attributes.normal.array,C=m.geometry.attributes.color.array,i=this.n*21,k=this.n*28,j,o=m.position,l=this.col;
  for(j=0;j<7;j++){var of=OF[j]*c.w,h=.014+HT[j]*(.35+c.d),nx=NX[j]*(.4+c.d*.8),s=1-(1-SH[j])*(.5+c.d*.7);
    P[i+j*3]=c.p.x+c.r.x*of+c.N.x*h-o.x;P[i+j*3+1]=c.p.y+c.r.y*of+c.N.y*h-o.y;P[i+j*3+2]=c.p.z+c.r.z*of+c.N.z*h-o.z;
    var a=c.N.x+c.r.x*nx,b=c.N.y+c.r.y*nx,e=c.N.z+c.r.z*nx,q=1/Math.hypot(a,b,e);Q[i+j*3]=a*q;Q[i+j*3+1]=b*q;Q[i+j*3+2]=e*q;
    C[k+j*4]=l.r*s*s;C[k+j*4+1]=l.g*s*(s*.5+.5);C[k+j*4+2]=l.b*(s*.4+.6);C[k+j*4+3]=AL[j]*c.a;}
  this.n++;var A=m.geometry.attributes;["position","normal","color"].forEach(function(n){var t=A[n];t.needsUpdate=true;});m.geometry.setDrawRange(0,Math.max(0,this.n-1)*36);};
/* 매 장: 땅에 닿아 있으면 이어 그리고, 뜨면 끝을 옅게 맺음 */
Trail.prototype.step=function(p,r,N,w,d,a,down,gap){
  if(!down){if(this.on){this.on=false;if(this.cp){var c=this.cp;this.row(c.p.clone().addScaledVector(this.dir||r,.12),c.r,c.N,c.w*.7,0,0);}}this.last=null;return;}
  if(this.last){var q=this.last.distanceTo(p);if(q<gap)return;this.dir=new V3().subVectors(p,this.last).normalize();if(q>6){this.on=false;this.row(this.cp.p.clone(),this.cp.r,this.cp.N,this.cp.w,0,0);}}
  if(!this.on){this.row(p,r,N,w*.7,0,0);this.on=true;}else this.row(p,r,N,w,d,a);
  this.last=p.clone();};
/* 넘어진 자리: 몸이 박힌 모양 */
Trail.prototype.dent=function(p,r,f,N,s,rot){
  dentT=dentT||cv(256,256,function(x){x.filter="blur(5px)";function el(a,b,c,d,e,f){x.fillStyle=f;x.beginPath();x.ellipse(a,b,c,d,e,0,7);x.fill();}
    [["rgba(255,255,255,.95)",1.22,-5],["rgba(150,178,215,.95)",1,0],["rgba(188,208,234,.9)",.7,7]].forEach(function(l){var k=l[1],y=l[2];el(128,84+y,34*k,34*k,0,l[0]);el(128,146+y,38*k,46*k,0,l[0]);el(70,128+y,40*k,15*k,-.5,l[0]);el(186,128+y,40*k,15*k,.5,l[0]);el(108,204+y,16*k,34*k,.25,l[0]);el(150,204+y,16*k,34*k,-.25,l[0]);el(98,46+y,11*k,20*k,-.4,l[0]);el(158,46+y,11*k,20*k,.4,l[0]);});});
  var g=new T.PlaneGeometry(1,1),m=new T.Mesh(g,this.dm||(this.dm=new T.MeshStandardMaterial({map:dentT,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}))),R=r.clone().multiplyScalar(Math.cos(rot)).addScaledVector(f,Math.sin(rot)),F=new V3().crossVectors(N,R);
  m.matrixAutoUpdate=false;m.matrix.makeBasis(R.multiplyScalar(s),F.multiplyScalar(s),N.clone()).setPosition(p.clone().addScaledVector(N,.05));m.renderOrder=2;m.layers.set(1);m.receiveShadow=true;this.g.add(m);this.dents.push(m);if(this.dents.length>14){var o=this.dents.shift();this.g.remove(o);o.geometry.dispose();}
};
Trail.prototype.dispose=function(){scene.remove(this.g);this.g.traverse(function(o){if(o.geometry)o.geometry.dispose();});if(this.dm)this.dm.dispose();};

/* ── 알갱이: 눈가루, 김, 물방울, 얼음 조각 ── */
var PN,pp,pi=0,pv,pl,pm,pg,PC=new Float32Array(3),pc,ps,fogU;
function parts(){PN=X.q>1?1700:X.q?900:420;pp=new Float32Array(PN*3);pc=new Float32Array(PN*3);ps=new Float32Array(PN*2);pv=new Float32Array(PN*3);pl=new Float32Array(PN*6);
  pg=new T.BufferGeometry();pg.setAttribute("position",new T.BufferAttribute(pp,3));pg.setAttribute("col",new T.BufferAttribute(pc,3));pg.setAttribute("sa",new T.BufferAttribute(ps,2));
  fogU={fogC:{value:new T.Color()},fogR:{value:new T.Vector2(60,400)},H:{value:800},map:{value:X.rad}};
  pm=new T.Points(pg,new T.ShaderMaterial({uniforms:fogU,transparent:true,depthWrite:false,vertexShader:"attribute vec3 col;attribute vec2 sa;uniform float H;varying vec4 c;varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sa.x*H/max(.4,-p.z),H*.42);c=vec4(col,sa.y*smoothstep(.5,2.6,-p.z));f=-p.z;}",
    fragmentShader:"uniform sampler2D map;uniform vec3 fogC;uniform vec2 fogR;varying vec4 c;varying float f;void main(){float a=texture2D(map,gl_PointCoord).a*c.a;if(a<.004)discard;gl_FragColor=vec4(mix(c.rgb,fogC,smoothstep(fogR.x,fogR.y,f)),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));
  pm.frustumCulled=false;pm.renderOrder=6;pm.layers.set(1);scene.add(pm);}
/* 하나 뿜기: 자리, 속도, 수명, 크기, 커짐, 진하기, 무게, 저항, 색 */
function puff(x,y,z,vx,vy,vz,life,size,grow,al,g,drag,c){var i=pi=(pi+1)%PN;pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pv[i*3]=vx;pv[i*3+1]=vy;pv[i*3+2]=vz;pl[i*6]=life;pl[i*6+1]=life;pl[i*6+2]=size;pl[i*6+3]=grow;pl[i*6+4]=al;pl[i*6+5]=g+drag*100;pc[i*3]=c.r;pc[i*3+1]=c.g;pc[i*3+2]=c.b;}
function stepParts(dt,wx,wz){for(var i=0;i<PN;i++){var L=pl[i*6];if(L<=0){ps[i*2+1]=0;continue;}L-=dt;pl[i*6]=L;var gd=pl[i*6+5],dr=Math.floor(gd/100+.5),g=gd-dr*100,k=Math.exp(-dr*dt),a=L/pl[i*6+1];pv[i*3]=pv[i*3]*k+wx*dt*dr*.5;pv[i*3+1]=(pv[i*3+1]-g*dt)*k;pv[i*3+2]=pv[i*3+2]*k+wz*dt*dr*.5;pp[i*3]+=pv[i*3]*dt;pp[i*3+1]+=pv[i*3+1]*dt;pp[i*3+2]+=pv[i*3+2]*dt;ps[i*2]=pl[i*6+2]*(1+pl[i*6+3]*(1-a));ps[i*2+1]=L>0?pl[i*6+4]*Math.min(1,a*1.6)*Math.min(1,(1-a)*9+.25):0;}
  pg.attributes.position.needsUpdate=pg.attributes.sa.needsUpdate=pg.attributes.col.needsUpdate=true;}
function clearParts(){pl.fill(0);ps.fill(0);}

/* ── 내리는 눈(또는 재, 꽃잎): 카메라 둘레 상자 안에서 돌려 씀 ── */
var sn,snU;
function flakes(){var n=X.q>1?2600:X.q?1300:500,a=new Float32Array(n*3),R=window.BDMAP.rng(5),i;for(i=0;i<n*3;i++)a[i]=R();var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));
  snU={t:{value:0},cp:{value:new V3()},off:{value:new V3()},H:{value:800},col:{value:new T.Color("#fff")},k:{value:1},sz:{value:.05},st:{value:new V3()},map:{value:X.rad}};
  sn=new T.Points(g,new T.ShaderMaterial({uniforms:snU,transparent:true,depthWrite:false,vertexShader:"uniform vec3 cp,off;uniform float t,H,sz,k;varying float a;void main(){vec3 B=vec3(46.,28.,46.);vec3 p=position*B+off*(.7+.6*fract(position.x*37.))+vec3(sin(t*.9+position.y*60.),0.,cos(t*.7+position.x*60.))*.5;p=mod(p-cp+B*.5,B)-B*.5+cp;vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=length(p-cp);gl_PointSize=sz*(.6+.9*fract(position.z*51.))*H/max(1.,-v.z);a=k*smoothstep(23.,15.,d)*smoothstep(1.2,3.5,d)*step(fract(position.y*77.),k);}",
    fragmentShader:"uniform sampler2D map;uniform vec3 col;varying float a;void main(){float m=texture2D(map,gl_PointCoord).a*a;if(m<.01)discard;gl_FragColor=vec4(col,m);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"}));
  sn.frustumCulled=false;sn.renderOrder=7;sn.layers.set(1);scene.add(sn);}
function weather(o){snU.k.value=o.k;snU.sz.value=o.s;snU.col.value.set(o.c);X.wv=o.v;sn.visible=o.k>0;}
function stepSnow(dt,t){var v=X.wv||[0,-1.5,0],o=snU.off.value;o.x+=v[0]*dt;o.y+=v[1]*dt;o.z+=v[2]*dt;snU.t.value=t;snU.cp.value.copy(cam.position);}

/* ── 후처리 ── */
var comp=null,ao=null,bloom=null,gr=null,BLM=[.22,.7,1];
var GRADE={uniforms:{tDiffuse:{value:null},v:{value:.16},sat:{value:1.1},sp:{value:0},lo:{value:null},hi:{value:null}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:"uniform sampler2D tDiffuse;uniform float v,sat,sp;uniform vec3 lo,hi;varying vec2 u;void main(){vec2 d=u-vec2(.5,.52);float r=dot(d,d);vec4 c=texture2D(tDiffuse,u);if(sp>.01){vec3 a=c.rgb;float k=sp*smoothstep(.05,.45,r)*.05;for(int i=1;i<6;i++)a+=texture2D(tDiffuse,u-d*k*float(i)).rgb;c.rgb=a/6.;}float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(vec3(l),c.rgb,sat);c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.25);c.rgb*=mix(lo,hi,smoothstep(.08,.85,l));c.rgb*=1.-v*smoothstep(.16,.6,r*1.5);gl_FragColor=c;}"};
var B3="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
function post(){var B=B3+"postprocessing/";
  Promise.all(["EffectComposer","RenderPass","UnrealBloomPass","OutputPass","ShaderPass","GTAOPass"].map(function(n){return import(B+n+".js");})).then(function(m){
    var s=ren.getDrawingBufferSize(new T.Vector2()),rt=new T.WebGLRenderTarget(s.x,s.y,{type:T.HalfFloatType,samples:4}),c=new m[0].EffectComposer(ren,rt);c.addPass(new m[1].RenderPass(scene,cam));
    /* 안전망: NaN·무한대 픽셀이 번짐 단계에서 큰 검은 네모로 퍼지지 않게 걸러 냄 */
    c.addPass(new m[4].ShaderPass({uniforms:{tDiffuse:{value:null}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D tDiffuse;varying vec2 u;void main(){vec4 c=texture2D(tDiffuse,u);if(!(c.r>=0.&&c.r<1e4&&c.g>=0.&&c.g<1e4&&c.b>=0.&&c.b<1e4))c.rgb=vec3(.5);gl_FragColor=vec4(min(c.rgb,vec3(64.)),1.);}"}));
    ao=new m[5].GTAOPass(scene,cam,s.x,s.y);ao.updateGtaoMaterial({radius:.9,distanceExponent:1.3,thickness:1.2,scale:1.1,samples:10,distanceFallOff:1,screenSpaceRadius:false});ao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:5,radiusExponent:1,rings:2,samples:10});ao.blendIntensity=.8;
    var f=ao.render;ao.render=function(){cam.layers.disable(1);var o=cam.far;f.apply(ao,arguments);cam.far=o;cam.layers.enable(1);};c.addPass(ao);
    bloom=new m[2].UnrealBloomPass(new T.Vector2(s.x/2,s.y/2),BLM[0],BLM[1],BLM[2]);c.addPass(bloom);c.addPass(new m[3].OutputPass());LO=LO||new T.Vector3(1,1,1);HI=HI||new T.Vector3(1,1,1);gr=new m[4].ShaderPass(GRADE);gr.uniforms.lo.value=LO;gr.uniforms.hi.value=HI;c.addPass(gr);
    comp=c;size();level(X.q);},function(){});}
var LO,HI;
function look(o){LO=LO||new T.Vector3(1,1,1);HI=HI||new T.Vector3(1,1,1);LO.fromArray(o.lo);HI.fromArray(o.hi);BLM=o.bl;if(bloom){bloom.strength=BLM[0];bloom.radius=BLM[1];bloom.threshold=BLM[2];}fogU.fogC.value.set(o.fog);fogU.fogR.value.set(o.fn,o.ff);}
function size(){var s=ren.getDrawingBufferSize(new T.Vector2()),f=cam.isPerspectiveCamera?1/Math.tan(cam.fov*Math.PI/360):1;fogU.H.value=snU.H.value=s.y*.5*f;if(!comp)return;var z=ren.getSize(new T.Vector2());comp.setPixelRatio(ren.getPixelRatio());comp.setSize(z.x,z.y);}
function level(n){X.q=n;if(ao)ao.enabled=n>=3;}
function slower(){if(comp&&X.q>=2){level(X.q-1);return true;}return false;}
function render(sp){if(gr)gr.uniforms.sp.value=sp||0;if(comp&&X.q>=2)comp.render();else ren.render(scene,cam);}
window.BDX=Object.assign(X,{init:init,cv:cv,Trail:Trail,puff:puff,stepParts:stepParts,clearParts:clearParts,weather:weather,stepSnow:stepSnow,look:look,size:size,slower:slower,render:render,level:level,reset:function(){clearParts();}});
})();
