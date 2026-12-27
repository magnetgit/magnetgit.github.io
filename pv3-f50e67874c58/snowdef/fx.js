/* 눈고개 수비대 · 공격 효과(보이기만). view.js 가 씀.
   모두 처음에 한 번 만들어 두고 돌려 씀. 그림은 _ops/snowdef/fx.py 가 그린 fx/flip.webp·fx/mark.webp.
   flip 여덟 장 넘기는 그림 · mark 바닥 자국 · comet 탄 꼬리 · chip 튀는 조각 · spire 솟는 얼음 · arc 휘두른 자국(칼날이 지난 길 그대로의 면)
   번쩍임 없음: 더하기 섞기와 하얀 화면을 쓰지 않고, 푸른 그늘이 있는 두 색으로만 그림 */
(function(){
"use strict";
window.SDFX=function(T,o){
  var sc=o.scene,B=o.base,LOW=o.low,TL=new T.TextureLoader();
  function tex(n){var t=TL.load(B+"fx/"+n+".webp"+o.v);t.colorSpace=T.NoColorSpace;t.premultiplyAlpha=false;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=2;return t;}
  var tf=tex("flip"),tm=tex("mark"),NZ="float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}";
  function hex(c){var h=parseInt(c.slice(1),16);return [(h>>16)/255,(h>>8&255)/255,(h&255)/255];}
  var CC={};function col(c){return CC[c]||(CC[c]=hex(c));}
  /* 한 번에 그리는 묶음: geo 를 N 개까지, at 는 [이름, 칸 수] */
  function pool(geo,N,at,mat,ro){
    var g=new T.InstancedBufferGeometry(),a={};g.index=geo.index;["position","uv","normal"].forEach(function(k){if(geo.attributes[k])g.setAttribute(k,geo.attributes[k]);});
    at.forEach(function(q){a[q[0]]=new T.InstancedBufferAttribute(new Float32Array(N*q[1]),q[1]).setUsage(T.DynamicDrawUsage);g.setAttribute(q[0],a[q[0]]);});g.instanceCount=0;
    var m=new T.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=ro;m.visible=false;sc.add(m);return {g:g,a:a,m:m,N:N,L:[]};
  }
  function add(P,q){if(P.L.length>=P.N)P.L.shift();P.L.push(q);return q;}
  function done(P,n){P.g.instanceCount=n;P.m.visible=n>0;if(n)for(var k in P.a)P.a[k].needsUpdate=true;}
  function age(P,dt){for(var i=P.L.length-1;i>=0;i--){var q=P.L[i];q.t+=dt;if(q.t>=q.l)P.L.splice(i,1);}}
  var pl=new T.PlaneGeometry(1,1),SH={transparent:true,depthWrite:false};
  function sh(v,f,x){return new T.ShaderMaterial(Object.assign({vertexShader:v,fragmentShader:f},SH,x||{}));}

  /* 넘기는 그림(바닥 가까이에서는 깊이만 앞당겨 땅에 잘리지 않게). iD: 세계 방향(있으면 그림의 오른쪽을 그쪽으로) */
  var FL=pool(pl,LOW?48:110,[["iP",4],["iF",4],["iD",3],["iC",3],["iS",3]],sh(
    "attribute vec4 iP,iF;attribute vec3 iD,iC,iS;varying vec2 u;varying vec3 c,s;varying float a;void main(){c=iC;s=iS;a=iF.w;u=vec2((iF.y+clamp(uv.x,.01,.99))/8.,1.-(iF.x+1.-clamp(uv.y,.01,.99))/10.);vec4 v=viewMatrix*vec4(iP.xyz,1.);float r=iF.z;if(dot(iD,iD)>.01){vec3 d=mat3(viewMatrix)*iD;r=atan(d.y,d.x);}vec2 p=position.xy*iP.w;v.xy+=vec2(p.x*cos(r)-p.y*sin(r),p.x*sin(r)+p.y*cos(r));v.z+=.25;gl_Position=projectionMatrix*v;v.z+=max(0.,iP.w*.5-iP.y)*1.3;vec4 e=projectionMatrix*v;gl_Position.z=e.z/e.w*gl_Position.w;}",
    "uniform sampler2D m;varying vec2 u;varying vec3 c,s;varying float a;void main(){vec4 t=texture2D(m,u);float k=t.a*a;if(k<.02)discard;gl_FragColor=vec4(mix(s,c,t.r),k);}",{uniforms:{m:{value:tf}}}),7);
  var ROW={burst:0,puff:1,ice:2,spray:3,ring:4,cut:5,drop:6,fire:7,bolt:8,claw:9};
  function flip(k,x,y,z,s,l,q){q=q||{};return add(FL,{r:ROW[k],x:x,y:y,z:z,s:s,l:l,t:-(q.w||0),d:q.d||null,rot:q.rot==null?(k==="puff"?(Math.random()-.5)*.5:q.d?0:Math.random()*6.28):q.rot,c:col(q.c||"#ffffff"),sh:col(q.s||"#86a6ea"),a:q.a||.95,vx:q.vx||0,vy:q.vy||0,vz:q.vz||0,g:q.g||0,gs:q.gs||0});}
  /* 바닥 자국. 가장자리부터 찢어지듯 사라짐 */
  var MK=pool(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),LOW?20:44,[["iP",4],["iF",4],["iC",3],["iS",3]],sh(
    "attribute vec4 iP,iF;attribute vec3 iC,iS;varying vec2 u,w;varying vec3 c,s;varying float k,o;void main(){c=iC;s=iS;k=iF.z;o=iF.w;w=uv;u=vec2((mod(iF.x,4.)+clamp(uv.x,.01,.99))/4.,(clamp(uv.y,.01,.99)+1.-floor(iF.x/4.))/2.);float a=cos(iF.y),b=sin(iF.y);vec3 p=position*iP.w;gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+p.x*a+p.z*b,iP.y,iP.z-p.x*b+p.z*a,1.);}",
    NZ+"uniform sampler2D m;varying vec2 u,w;varying vec3 c,s;varying float k,o;void main(){vec4 t=texture2D(m,u);float n=vn(w*9.)*.7+t.g*.3,a=t.a*smoothstep(k-.12,k+.02,n+.02);if(a<.02)discard;gl_FragColor=vec4(mix(s,c,t.r),a*o);}",{uniforms:{m:{value:tm}},polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),2);
  var MR={splat:0,crack:1,arc:2,dent:3,rune:4,ripple:5,melt:6,drag:7};
  function mark(k,x,z,s,rot,l,q){q=q||{};add(MK,{k:MR[k],x:x,y:q.y||.045,z:z,s:s,rot:rot||0,l:l,t:-(q.w||0),a:q.a||.92,c:col(q.c||"#f4f8ff"),sh:col(q.s||"#7d95d6")});}
  /* 탄 꼬리: 뒤로 갈수록 가늘고, 무늬가 뒤로 흐르다 찢어짐 */
  var CM=pool(new T.PlaneGeometry(1,1,8,1),LOW?16:40,[["iA",4],["iB",4],["iC",3],["iS",3]],sh(
    "attribute vec4 iA,iB;attribute vec3 iC,iS;varying vec2 u;varying vec3 c,s;varying float e,a;void main(){u=uv;c=iC;s=iS;e=iB.w;a=1.;vec3 p=mix(iB.xyz,iA.xyz,uv.x),d=iA.xyz-iB.xyz,q=normalize(cross(d,cameraPosition-p)+1e-5);float w=iA.w*pow(uv.x,.55)*(1.-.5*smoothstep(.86,1.,uv.x));gl_Position=projectionMatrix*viewMatrix*vec4(p+q*position.y*w,1.);}",
    NZ+"uniform float t;varying vec2 u;varying vec3 c,s;varying float e,a;void main(){float y=abs(u.y-.5)*2.,n=vn(vec2(u.x*5.+t*13.+e*17.,u.y*3.5+e*9.));float k=u.x*1.15-y*.55-n*.75;float m=smoothstep(.0,.06,k+.12);if(m<.02||y>.98)discard;gl_FragColor=vec4(mix(s,c,step(.22,k)),m*(.35+.6*u.x));}",{uniforms:{t:{value:0}},side:T.DoubleSide}),6);
  function comet(x,y,z,x1,y1,z1,w,sd,c,s){add(CM,{x:x,y:y,z:z,x1:x1,y1:y1,z1:z1,w:w,sd:sd,c:col(c||"#ffffff"),s:col(s||"#8fb4ff"),t:0,l:1e-4});}
  /* 빛기둥: 언제나 화면을 보는 띠지만 둥근 기둥처럼 셈함. 흰 심에서 가장자리로 옅어지고, 결이 비틀리며 앞으로 흐름. 날아가는 동안 장마다 새로 놓음 */
  var BM=pool(new T.PlaneGeometry(1,1,24,1),4,[["iA",4],["iB",4],["iC",3],["iS",3]],sh(
    "attribute vec4 iA,iB;attribute vec3 iC,iS;uniform float t;varying vec2 u;varying vec3 c,s;varying float L,a,E;void main(){u=uv;c=iC;s=iS;a=iB.w;vec3 p=mix(iA.xyz,iB.xyz,uv.x),d=iB.xyz-iA.xyz,q=normalize(cross(d,cameraPosition-p)+1e-5);L=uv.x*length(d);float w=iA.w*mix(.4,1.,smoothstep(0.,1.6,L))*(1.+.05*sin(L*2.6-t*17.))*(1.+.3*smoothstep(2.2,0.,length(d)-L));E=(length(d)-L)/iA.w*2.;gl_Position=projectionMatrix*viewMatrix*vec4(p+q*position.y*w,1.);}",
    NZ+"uniform float t;varying vec2 u;varying vec3 c,s;varying float L,a,E;void main(){float x=u.y*2.-1.,y=abs(x),h=asin(clamp(x,-1.,1.));float n=vn(vec2(L*.55-t*11.,h*1.6+L*.5-t*2.)),m=vn(vec2(L*1.3-t*19.,h*4.2-L*.9+t*3.));"+
      "y=min(1.,length(vec2(y,max(0.,1.-E))));float o=pow(1.-y,1.7),b=smoothstep(.84,.34,y+(n-.5)*.3),k=smoothstep(.4,.14,y+(m-.5)*.07),f=smoothstep(.6,.82,m)*b;vec3 g=mix(s,c,smoothstep(.1,.8,b));g=mix(g,vec3(.93,.985,1.),max(k,f*.6));float A=max(o*.5,b*.86);A=max(A,k);A*=a*smoothstep(0.,.5,L);if(A<.01)discard;gl_FragColor=vec4(g,A);}",{uniforms:{t:{value:0}},side:T.DoubleSide}),8);
  function beam(x,y,z,x1,y1,z1,w,a,c,s){add(BM,{x:x,y:y,z:z,x1:x1,y1:y1,z1:z1,w:w,a:a,c:col(c||"#7fdcff"),s:col(s||"#2f86e6"),t:0,l:1e-4});}
  /* 모인 빛: 부드러운 둥근 빛. 장마다 새로 놓음 */
  var GL=pool(pl,10,[["iP",4],["iC",4]],sh(
    "attribute vec4 iP,iC;varying vec2 u;varying vec4 c;void main(){u=uv*2.-1.;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;v.z+=.5;gl_Position=projectionMatrix*v;}",
    NZ+"uniform float t;varying vec2 u;varying vec4 c;void main(){float r=length(u),g=atan(u.y,u.x),n=vn(vec2(g*2.2+t*1.4,r*3.-t*3.));float o=pow(max(0.,1.-r),1.6),k=smoothstep(.42,.05,r+(n-.5)*.16);float A=max(o*.75,k)*c.a;if(A<.01)discard;gl_FragColor=vec4(mix(c.rgb,vec3(.96,.99,1.),k),A);}",{uniforms:{t:{value:0}}}),9);
  function glow(x,y,z,s,a,c){add(GL,{x:x,y:y,z:z,s:s,a:a,c:col(c||"#6fd2ff"),t:0,l:1e-4});}
  /* 터짐: 저마다 다른 씨앗으로 뭉게뭉게 피는 불덩이(h 1)와 연기(h 0). 밝은 심이 먼저 식고, 어두워지며 구멍이 뚫려 흩어짐 */
  var BL=pool(pl,LOW?26:70,[["iP",4],["iF",4],["iC",3]],sh(
    "attribute vec4 iP,iF;attribute vec3 iC;varying vec2 u;varying vec4 f;varying vec3 c;void main(){f=iF;c=iC;float a=cos(iF.z),b=sin(iF.z);u=uv*2.-1.;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;v.z+=.3;gl_Position=projectionMatrix*v;v.z+=max(0.,iP.w*.5-iP.y)*1.3;vec4 e=projectionMatrix*v;gl_Position.z=e.z/e.w*gl_Position.w;}",
    NZ+"varying vec2 u;varying vec4 f;varying vec3 c;float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.7)*.29+vn(p*4.3+9.1)*.16;}void main(){float r=length(u),k=f.x;if(r>1.)discard;float a=cos(f.z),b=sin(f.z);vec2 q=vec2(u.x*a-u.y*b,u.x*b+u.y*a)*2.5+f.y*vec2(7.3,3.1);q*=1.-.22*k;float n=fb(q),m=fb(q+vec2(-.16*a-.2*b,-.16*b+.2*a));"+
      "float e=.3+.5*(1.-pow(1.-k,3.)),d=e-r+(n-.5)*.95;float A=smoothstep(0.,.1+.3*k,d)*smoothstep(1.,.8,r),z=(k-.3)*1.15;A*=smoothstep(z-.18,z+.12,n+.12*(1.-r));if(A<.015)discard;"+
      "float l=clamp(.5+(n-m)*3.2+u.y*.3,0.,1.),h=f.w*(1.12-k*1.75+d*.75+(n-.5)*.9);vec3 o=mix(c*.56,c,l);o=mix(o,vec3(.62,.17,.07),smoothstep(.08,.3,h));o=mix(o,vec3(.98,.47,.13),smoothstep(.26,.52,h));o=mix(o,vec3(1.,.86,.55),smoothstep(.55,.95,h));gl_FragColor=vec4(o,A*mix(.5*(1.-k*.5),.97,step(.01,f.w)));}"),7);
  function lobe(x,y,z,s,l,q){add(BL,{x:x,y:y,z:z,s:s,l:l,t:-(q.w||0),h:q.h||0,c:col(q.c||"#cfc8c8"),vx:q.vx||0,vy:q.vy||0,vz:q.vz||0,gs:q.gs||0,sd:Math.random(),rot:Math.random()*6.28});}
  /* 폭발 한 번. s 크기, q.c 연기 색, q.snow 0 이면 눈가루 없음 */
  function blast(x,y,z,s,q){q=q||{};var R=Math.random,i,a,v,w=q.w||0,c=q.c||"#cdc6c8",n;s*=.82+R()*.4;
    lobe(x,y,z,s*1.25,.5+R()*.2,{w:w,h:1,c:c,vy:.5,gs:s*.5});n=LOW?1:2+(R()*2|0);
    for(i=0;i<n;i++){a=R()*6.28;v=s*(.28+R()*.3);lobe(x+Math.cos(a)*v,y+(R()-.2)*s*.5,z+Math.sin(a)*v*.7,s*(.5+R()*.5),.42+R()*.35,{w:w+.03+R()*.12,h:.75+R()*.3,c:c,vx:Math.cos(a)*s*.9,vy:.6+R()*1.1,vz:Math.sin(a)*s*.6,gs:s*.35});}
    n=q.smoke!=null?q.smoke:LOW?1:2;for(i=0;i<n;i++){a=R()*6.28;lobe(x+Math.cos(a)*s*.3,y+s*.25,z+Math.sin(a)*s*.25,s*(.55+R()*.5),.7+R()*.6,{w:w+.12+R()*.16,c:c,vx:Math.cos(a)*.5,vy:.9+R()*.9,vz:Math.sin(a)*.4,gs:s*.5});}
    if(q.snow!==0){n=LOW?3:5+(R()*3|0);var g0=R()*6;for(i=0;i<n;i++){a=g0+i/n*6.28+(R()-.5)*.8;v=s*(1.1+R()*1.4);flip("puff",x+Math.cos(a)*s*.25,.3,z+Math.sin(a)*s*.25,s*(.4+R()*.35),.45+R()*.35,{w:w+R()*.05,vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:.3+R()*.7,a:.8,gs:s*.35});}
      for(i=0;i<(LOW?3:7);i++){a=R()*6.28;v=1.4+R()*2.6;chip(x,.25,z,Math.cos(a)*v,2+R()*3,Math.sin(a)*v,.04+R()*.06,.7+R()*.4,i%3?"#f4f8ff":"#ffb765",i%3?"#8aa6e8":"#a8441c");}}}
  /* 녹은 길: 빛이 지나간 줄. 갓 지난 곳은 가장자리가 달아올랐다가 식어 젖은 눈길이 되고, 끝에 눈이 덮음 */
  var SCR=[];
  function scar(x,z,yaw,len,w,st,l){var q=SCR.filter(function(q){return !q.on;})[0];if(!q){if(SCR.length>=3)q=SCR[0];else{var g=new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2).translate(0,0,.5);
      q={m:new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{D:{value:new T.Vector4()},a:{value:0},sd:{value:0}},vertexShader:"varying vec2 u;void main(){u=vec2(position.x*2.,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:NZ+"uniform vec4 D;uniform float a,sd;varying vec2 u;void main(){float L=u.y*D.x,x=abs(u.x),g=a-u.y*D.z;if(g<0.)discard;float n=vn(vec2(u.x*D.y*1.1+sd,L*.8+sd))*.6+vn(vec2(u.x*D.y*3.1,L*2.3+sd))*.4;float w=smoothstep(0.,.18,g)*(.72+.2*vn(vec2(L*.45,sd)));float e=w-x-(n-.5)*.5;e=min(e,min(L,D.x-L)*.9-(n-.4)*.6);float q=clamp((a-D.w+1.3)/1.3,0.,1.);float A=smoothstep(0.,.07,e)*smoothstep(q*1.25-.2,q*1.25,n+.05);if(A<.02)discard;"+
          "float h=exp(-g*.95),r=smoothstep(.32,.06,e);vec3 c=mix(vec3(.47,.53,.78),vec3(.34,.40,.67),smoothstep(.08,.5,e));c=mix(c,vec3(.72,.82,.98),smoothstep(.62,.74,vn(vec2(u.x*D.y*1.4+sd,L*.55+4.)))*.5*smoothstep(.12,.3,e));c=mix(c,mix(vec3(.90,.94,1.),vec3(1.,.60,.26),smoothstep(.12,.55,h)),r*(.55+.45*h));c=mix(c,vec3(.62,.90,1.),smoothstep(.55,1.,h)*.85*smoothstep(.05,.3,e));gl_FragColor=vec4(c,A*.9);}"}))};q.m.frustumCulled=false;q.m.renderOrder=2;sc.add(q.m);SCR.push(q);}}
    q.on=1;q.t=0;q.l=l;q.m.visible=true;q.m.position.set(x,.05,z);q.m.rotation.y=yaw;q.m.scale.set(w,1,len);var U=q.m.material.uniforms;U.D.value.set(len,w,st,l);U.sd.value=Math.random()*20;U.a.value=0;}
  /* 튀는 조각: 굴러 떨어지는 작은 얼음·눈 */
  var LIT="vec3 L=normalize(vec3(-.45,.8,.4));float k=step(.12,dot(normalize(n),L));gl_FragColor=vec4(mix(s,c,k),a);";
  var CH=pool(new T.IcosahedronGeometry(1,0),LOW?50:130,[["iP",4],["iR",4],["iC",3],["iS",3]],sh(
    "attribute vec4 iP,iR;attribute vec3 iC,iS;varying vec3 n,c,s;varying float a;vec3 rt(vec3 v,vec3 k,float t){return v*cos(t)+cross(k,v)*sin(t)+k*dot(k,v)*(1.-cos(t));}void main(){c=iC;s=iS;a=1.;vec3 k=normalize(iR.xyz);n=rt(normal,k,iR.w);gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+rt(position*vec3(.7,1.5,.7),k,iR.w)*iP.w,1.);}",
    "varying vec3 n,c,s;varying float a;void main(){"+LIT+"}",{transparent:false,depthWrite:true}),0);
  function chip(x,y,z,vx,vy,vz,s,l,c,sd){add(CH,{x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,s:s,l:l,t:0,kx:Math.random()-.5,ky:Math.random()-.5,kz:Math.random()-.5,r:Math.random()*6,w:(Math.random()-.5)*22,c:col(c||"#f2f8ff"),sh:col(sd||"#7fa6f0")});}
  /* 솟는 얼음: 땅에서 튀어 올랐다가 살짝 되돌아오고, 끝에 가라앉음 */
  var sp=new T.ConeGeometry(.24,1,5,1).translate(0,.5,0).toNonIndexed();sp.computeVertexNormals();
  var SP=pool(sp,LOW?16:40,[["iP",4],["iR",4],["iC",3],["iS",3]],sh(
    "attribute vec4 iP,iR;attribute vec3 iC,iS;varying vec3 n,c,s;varying float a,y;void main(){c=iC;s=iS;a=1.;y=position.y;float g=iR.z;vec3 p=position*vec3(1.,g,1.)*iP.w;float A=cos(iR.w),B=sin(iR.w);p.xy=vec2(p.x*A-p.y*B,p.x*B+p.y*A);n=vec3(normal.x*A-normal.y*B,normal.x*B+normal.y*A,normal.z);float C=cos(iR.x),D=sin(iR.x);p=vec3(p.x*C+p.z*D,p.y,-p.x*D+p.z*C);n=vec3(n.x*C+n.z*D,n.y,-n.x*D+n.z*C);gl_Position=projectionMatrix*viewMatrix*vec4(iP.xyz+p,1.);}",
    "varying vec3 n,c,s;varying float a,y;void main(){vec3 L=normalize(vec3(-.45,.6,.5));float k=dot(normalize(n),L);vec3 o=mix(s,c,smoothstep(.05,.12,k));o=mix(o,vec3(.93,.97,1.),smoothstep(.72,.98,y)*.7);o=mix(o,s*.8,smoothstep(.3,.0,y)*.5);gl_FragColor=vec4(o,1.);}",{transparent:false,depthWrite:true}),0);
  function spire(x,z,s,h,yaw,tilt,w,l,c,sd){add(SP,{x:x,z:z,s:s,h:h,yaw:yaw,tl:tilt,t:-(w||0),l:l,c:col(c||"#bfe4ff"),sh:col(sd||"#5f8fe6")});}

  /* 휘두른 자국: 미리 잰 날의 길(바깥 줄, 안쪽 줄)을 부드럽게 이은 면. 머리가 지나간 만큼 보이고 꼬리부터 찢어짐 */
  var AN=LOW?2:5,arcs=[],am=null;
  function arcGeo(P){                               /* P: [[바깥, 안], …] (몸 기준) */
    var n=P.length,K=3,N=(n-1)*K+1,R=5,p=new Float32Array(N*R*3),u=new Float32Array(N*R*2),ix=[],i,j,a=new T.Vector3(),b=new T.Vector3();
    var C0=new T.CatmullRomCurve3(P.map(function(q){return q[0];}),false,"centripetal"),C1=new T.CatmullRomCurve3(P.map(function(q){return q[1];}),false,"centripetal");
    for(i=0;i<N;i++){var f=i/(N-1);C0.getPoint(f,a);C1.getPoint(f,b);for(j=0;j<R;j++){var k=j/(R-1),o_=(i*R+j);p[o_*3]=a.x+(b.x-a.x)*k;p[o_*3+1]=a.y+(b.y-a.y)*k;p[o_*3+2]=a.z+(b.z-a.z)*k;u[o_*2]=f;u[o_*2+1]=k;if(i&&j){var q=o_;ix.push(q-R-1,q-1,q-R,q-R,q-1,q);}}}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("uv",new T.BufferAttribute(u,2));g.setIndex(ix);return g;
  }
  function arcMat(){return sh("varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    NZ+"uniform float h,k,t,sd;uniform vec3 c,s;varying vec2 u;void main(){if(u.x>h)discard;float b=h-u.x;float n=vn(vec2(u.x*7.-t*2.6+sd,u.y*9.))*.6+vn(vec2(u.x*19.-t*5.+sd,u.y*17.))*.4;float tail=clamp(b*1.25+k*1.5,0.,1.6);float thin=u.y*1.05+tail*.42;float m=1.-smoothstep(-.05,.03,thin+n*.55*(.25+tail)-1.02);float edge=smoothstep(.0,.05,u.y+.015);if(m*edge<.02)discard;float str=step(.52,vn(vec2(u.x*4.-t*3.+sd,u.y*22.)));float lit=max(1.-smoothstep(.16,.24,u.y+tail*.12),str*(1.-u.y)*.75);gl_FragColor=vec4(mix(s,c,lit),m*edge*(.92-.35*u.y)*(1.-smoothstep(.75,1.,k)));}",
    {side:T.DoubleSide,uniforms:{h:{value:0},k:{value:0},t:{value:0},sd:{value:0},c:{value:new T.Color()},s:{value:new T.Color()}}});}
  function arc(geo,obj,yaw,sweep,life,q){           /* sweep: 머리가 끝까지 가는 시간 */
    var a=arcs.filter(function(x){return !x.on;})[0];if(!a){if(arcs.length>=AN)a=arcs[0];else{a={m:new T.Mesh(geo,arcMat())};a.m.frustumCulled=false;a.m.renderOrder=6;sc.add(a.m);arcs.push(a);}}
    q=q||{};a.on=1;a.t=0;a.sw=sweep;a.l=life;a.m.geometry=geo;a.m.visible=false;a.o=obj;a.yaw=yaw;var U=a.m.material.uniforms,c=col(q.c||"#ffffff"),s=col(q.s||"#83aaf5");U.sd.value=Math.random()*20;U.c.value.setRGB(c[0],c[1],c[2],T.LinearSRGBColorSpace);U.s.value.setRGB(s[0],s[1],s[2],T.LinearSRGBColorSpace);a.m.position.copy(obj.position);a.m.rotation.y=yaw;a.m.scale.copy(obj.scale);return a;
  }
  var time=0;
  function step(dt,cam){
    time+=dt;var i,n,q,k,A,F,C,S,D;
    /* 그림 */
    age(FL,dt);A=FL.a.iP.array;F=FL.a.iF.array;D=FL.a.iD.array;C=FL.a.iC.array;S=FL.a.iS.array;n=0;var e=cam.matrixWorldInverse.elements;
    FL.L.forEach(function(q){q.dp=e[2]*q.x+e[6]*q.y+e[10]*q.z;});FL.L.sort(function(a,b){return a.dp-b.dp;});
    for(i=0;i<FL.L.length;i++){q=FL.L[i];if(q.t<0)continue;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.gs*dt;k=q.t/q.l;A[n*4]=q.x;A[n*4+1]=q.y;A[n*4+2]=q.z;A[n*4+3]=q.s;F[n*4]=q.r;F[n*4+1]=Math.min(7,Math.floor(k*8));F[n*4+2]=q.rot;F[n*4+3]=q.a;for(var j=0;j<3;j++){D[n*3+j]=q.d?q.d[j]:0;C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(FL,n);
    age(MK,dt);A=MK.a.iP.array;F=MK.a.iF.array;C=MK.a.iC.array;S=MK.a.iS.array;n=0;
    for(i=0;i<MK.L.length;i++){q=MK.L[i];if(q.t<0)continue;k=q.t/q.l;var gr=Math.min(1,q.t/.09);A[n*4]=q.x;A[n*4+1]=q.y+i*.0004;A[n*4+2]=q.z;A[n*4+3]=q.s*(.55+.45*gr*(2-gr));F[n*4]=q.k;F[n*4+1]=q.rot;F[n*4+2]=k<.45?-.2:(k-.45)/.55*1.15;F[n*4+3]=q.a;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(MK,n);
    A=CM.a.iA.array;F=CM.a.iB.array;C=CM.a.iC.array;S=CM.a.iS.array;n=0;for(i=0;i<CM.L.length;i++){q=CM.L[i];A[n*4]=q.x;A[n*4+1]=q.y;A[n*4+2]=q.z;A[n*4+3]=q.w;F[n*4]=q.x1;F[n*4+1]=q.y1;F[n*4+2]=q.z1;F[n*4+3]=q.sd;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.s[j];}n++;}
    CM.m.material.uniforms.t.value=time;done(CM,n);CM.L.length=0;
    A=BM.a.iA.array;F=BM.a.iB.array;C=BM.a.iC.array;S=BM.a.iS.array;n=0;for(i=0;i<BM.L.length;i++){q=BM.L[i];A.set([q.x,q.y,q.z,q.w],n*4);F.set([q.x1,q.y1,q.z1,q.a],n*4);C.set(q.c,n*3);S.set(q.s,n*3);n++;}BM.m.material.uniforms.t.value=time%100;done(BM,n);BM.L.length=0;
    A=GL.a.iP.array;C=GL.a.iC.array;n=0;for(i=0;i<GL.L.length;i++){q=GL.L[i];A.set([q.x,q.y,q.z,q.s],n*4);C.set([q.c[0],q.c[1],q.c[2],q.a],n*4);n++;}GL.m.material.uniforms.t.value=time%100;done(GL,n);GL.L.length=0;
    age(BL,dt);A=BL.a.iP.array;F=BL.a.iF.array;C=BL.a.iC.array;n=0;BL.L.forEach(function(q){q.dp=e[2]*q.x+e[6]*q.y+e[10]*q.z+(q.h?.5:0);});BL.L.sort(function(a,b){return a.dp-b.dp;});for(i=0;i<BL.L.length;i++){q=BL.L[i];if(q.t<0)continue;k=Math.exp(-dt*2.6);q.vx*=k;q.vy*=k;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.gs*dt;A.set([q.x,q.y,q.z,q.s*1.5],n*4);F.set([q.t/q.l,q.sd,q.rot,q.h],n*4);C.set(q.c,n*3);n++;}done(BL,n);
    for(i=0;i<SCR.length;i++){q=SCR[i];if(!q.on)continue;q.t+=dt;if(q.t>=q.l){q.on=0;q.m.visible=false;}else q.m.material.uniforms.a.value=q.t;}
                        /* 꼬리는 날아가는 동안 장마다 새로 놓음 */
    age(CH,dt);A=CH.a.iP.array;F=CH.a.iR.array;C=CH.a.iC.array;S=CH.a.iS.array;n=0;
    for(i=0;i<CH.L.length;i++){q=CH.L[i];q.vy-=11*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.06){q.y=.06;q.vy*=-.32;q.vx*=.55;q.vz*=.55;q.w*=.5;}q.r+=q.w*dt;k=q.t/q.l;A[n*4]=q.x;A[n*4+1]=q.y;A[n*4+2]=q.z;A[n*4+3]=q.s*(k>.6?1-(k-.6)/.4:1);F[n*4]=q.kx;F[n*4+1]=q.ky;F[n*4+2]=q.kz;F[n*4+3]=q.r;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(CH,n);
    age(SP,dt);A=SP.a.iP.array;F=SP.a.iR.array;C=SP.a.iC.array;S=SP.a.iS.array;n=0;
    for(i=0;i<SP.L.length;i++){q=SP.L[i];if(q.t<0)continue;k=q.t/.2;var up=k<1?1-Math.pow(1-k,3)*Math.cos(k*4.7):1,dn=(q.l-q.t)/.35;if(dn<1)up*=dn*dn*(3-2*dn);A[n*4]=q.x;A[n*4+1]=-.03;A[n*4+2]=q.z;A[n*4+3]=q.s;F[n*4]=q.yaw;F[n*4+1]=0;F[n*4+2]=Math.max(.02,q.h*up);F[n*4+3]=q.tl;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(SP,n);
    for(i=0;i<arcs.length;i++){var a=arcs[i];if(!a.on)continue;a.t+=dt;if(a.t>=a.l){a.on=0;a.m.visible=false;continue;}a.m.visible=true;var U=a.m.material.uniforms;U.h.value=Math.min(1,a.t/a.sw);U.k.value=Math.max(0,(a.t-a.sw)/(a.l-a.sw));U.t.value=a.t*3;}
  }
  function clear(){[FL,MK,CM,CH,SP,BM,GL,BL].forEach(function(P){P.L.length=0;done(P,0);});SCR.forEach(function(q){q.on=0;q.m.visible=false;});arcs.forEach(function(a){a.on=0;a.m.visible=false;});}
  return {flip:flip,mark:mark,comet:comet,beam:beam,glow:glow,blast:blast,scar:scar,chip:chip,spire:spire,arc:arc,arcGeo:arcGeo,step:step,clear:clear,load:function(){return FL.L.length/FL.N;},count:function(){return [FL,MK,CM,CH,SP].map(function(P){return P.L.length;});}};
};
})();
