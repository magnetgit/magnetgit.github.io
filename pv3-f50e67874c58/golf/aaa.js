/* 골프 고급 장면: 블렌더로 만든 나무·바위, 코드로 그린 재질 그림, 나무 그림자, 물결, 풀 포기, 바람에 흔들림.
   그리기만 합니다(규칙·공의 움직임과 무관). 받지 못하면 옛 장면 그대로(주소에 ?noaaa 를 붙여도 옛 장면).
   번쩍이는 효과는 쓰지 않습니다. 모든 움직임은 느리고 부드럽게. */
(function(){
"use strict";
var T=null,ren=null,K=window.GCOURSE,AS="../assets/golf/aaa/",CDN="https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/";
var A={ok:false,tex:{},geo:{},prop:{},sky:{},env:{},mat:{}},UT={value:0},UW={value:null},UC={value:null},UB={value:null},pm=null,onReady=null;
/* 하늘: 해 방향(게임 좌표), 안개 색, 하늘빛 — make_sky.py 가 계산한 값 */
var SKY={meadow:{sun:[-.5265,.766,.3687],fog:"#cbe1f2",amb:"#98b7e2",top:"#5d8ed5"},coast:{sun:[-.4284,.829,.3594],fog:"#d2ecf6",amb:"#77a6e0",top:"#658cd2"},desert:{sun:[-.623,.6947,.3597],fog:"#f1ddb9",amb:"#88b1d5",top:"#5c98d0"},
  lake:{sun:[-.5481,.7431,.3838],fog:"#d7e7f1",amb:"#b4c6dd",top:"#5e8fcf"},winter:{sun:[-.6634,.5,.5567],fog:"#e9eef2",amb:"#d3dbe4",top:"#7697b9"},autumn:{sun:[-.7647,.5,.4066],fog:"#f6debb",amb:"#9caecc",top:"#4b81c4"},rain:{sun:[-.5265,.766,.3687],fog:"#bfc8d0",amb:"#6e7882",top:"#5e6b77"}};
var EL0=-6*Math.PI/180,EL1=62*Math.PI/180;   /* 하늘 그림이 담은 높이 범위(지평선 아래 6도 ~ 위 62도) */
/* 그림 한 장의 칸 (잎 그림 leaf.webp, 위가 v=0) */
var CELL={grass:[.5,.5,.75,.75],tall:[.75,.5,1,.75],flower:[.5,.75,.75,1],reed:[.75,.75,1,1]};
function keep(x){x.userData.keep=1;return x;}
function texLoad(k,file,o,fin){
  new T.TextureLoader().load(AS+file,function(t){
    o=o||{};if(!o.lin)t.colorSpace=T.SRGBColorSpace;if(!o.clamp)t.wrapS=t.wrapT=T.RepeatWrapping;if(o.noflip)t.flipY=false;t.anisotropy=o.an||4;A.tex[k]=keep(t);fin(true);
  },undefined,function(){fin(false);});
}
function load(three,renderer,cb){
  T=three;ren=renderer;onReady=cb;UW.value=new T.Vector3(1,0,.2);UC.value=new T.Vector3();UB.value=new T.Vector3(0,-99,0);
  if(/[?&]noaaa/.test(location.search)||!ren.capabilities.isWebGL2) return;
  /* 받는 동안 busy=true, 진행은 p(0~1). 무게: 그림 10장 30, 불러오는 도구 10, 나무·풀 45, 소품 15 */
  var left=1,bad=false,done=0,part={n:0,p:0};API.busy=true;API.p=0;
  function prog(){API.p=Math.min(1,(done+45*part.n+15*part.p)/100);if(API.onProg)try{API.onProg(API.p);}catch(e){}}
  function frac(k){return function(e){if(e&&e.lengthComputable&&e.total>0){part[k]=Math.max(part[k],Math.min(1,e.loaded/e.total));prog();}};}
  function fin(ok,w){if(!ok)bad=true;done+=w||0;prog();if(--left===0){API.busy=false;if(!bad){A.ok=API.ok=true;API.p=1;if(onReady)onReady();}if(API.onDone)try{API.onDone(!bad);}catch(e){}}}
  [["leaf","leaf.webp",{noflip:1,clamp:1,an:4}],["bark","bark.webp",{noflip:1}],["stone","stone.webp",{noflip:1}],["gd","grass_d.webp",{lin:1,an:8}],["gn","grass_n.webp",{lin:1,an:4}],["fd","fine_d.webp",{lin:1,an:8}],
   ["sd","sand_d.webp",{lin:1,an:8}],["sn","sand_n.webp",{lin:1,an:4}],["wn","water_n.webp",{lin:1,an:4}],["ball","ball_n.webp",{lin:1,an:8}]].forEach(function(q){left++;texLoad(q[0],q[1],q[2],function(ok){fin(ok,3);});});
  left++;
  Promise.all([import(CDN+"loaders/GLTFLoader.js"),import(CDN+"loaders/DRACOLoader.js")]).then(function(m){
    done+=10;prog();var dr=new m[1].DRACOLoader();dr.setDecoderPath(CDN+"libs/draco/gltf/");var gl=new m[0].GLTFLoader();gl.setDRACOLoader(dr);
    gl.load(AS+"nature.glb",function(g){
      g.scene.traverse(function(x){if(!x.isMesh)return;var nm=x.parent&&x.parent!==g.scene?x.parent.name:x.name,mn=x.material&&x.material.name||"m";(A.geo[nm]=A.geo[nm]||{})[mn]=keep(x.geometry);});
      /* 소품·골프채 머리(없어도 장면은 뜸: 그때는 코드로 만든 옛 모양) */
      gl.load(AS+"props.glb",function(p){p.scene.traverse(function(x){if(x.isMesh)A.prop[x.parent&&x.parent!==p.scene?x.parent.name:x.name]=keep(x.geometry);});dr.dispose();part.p=1;fin(true);},frac("p"),function(){dr.dispose();part.p=1;fin(true);});
      part.n=1;prog();
    },frac("n"),function(){fin(false);});
  }).catch(function(){fin(false);});
  fin(true);
}
/* 하늘 그림은 코스 종류마다 한 장. 처음 쓸 때 받음 */
function sky(name,cb){
  var s=A.sky[name];if(!s){s=A.sky[name]={t:null,w:[]};new T.TextureLoader().load(AS+"sky_"+name+".webp",function(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping;t.anisotropy=4;keep(t);s.t=t;s.w.forEach(function(f){f(t);});s.w=[];});}
  if(s.t)cb(s.t);else s.w.push(cb);
}
function domeOf(name,t){
  var S=SKY[name],g=new T.Group(),dm=new T.MeshBasicMaterial({color:t?"#ffffff":S.fog,map:t||null,side:T.BackSide,fog:false,depthWrite:false});
  var band=new T.Mesh(A.domeG||(A.domeG=keep(new T.SphereGeometry(1500,48,14,0,6.2832,Math.PI/2-EL1,EL1-EL0))),dm);
  var cap=new T.Mesh(A.capG||(A.capG=keep(new T.CircleGeometry(1500*Math.cos(EL1)+2,40))),new T.MeshBasicMaterial({color:S.top,fog:false,depthWrite:false,side:T.DoubleSide}));cap.rotation.x=Math.PI/2;cap.position.y=1500*Math.sin(EL1);
  var low=new T.Mesh(A.lowG||(A.lowG=keep(new T.CylinderGeometry(1500*Math.cos(EL0),20,1500*Math.sin(-EL0)+400,40,1,true))),new T.MeshBasicMaterial({color:S.fog,fog:false,depthWrite:false,side:T.BackSide}));low.position.y=-(1500*Math.sin(-EL0)+400)/2+1500*Math.sin(EL0)+1;
  band.renderOrder=cap.renderOrder=low.renderOrder=-3;g.add(band,cap,low);g.userData.mat=dm;return g;
}
function env(name,t){
  if(A.env[name])return A.env[name];
  if(!pm)pm=new T.PMREMGenerator(ren);
  var sc=new T.Scene(),d=domeOf(name,t),gr=new T.Mesh(new T.CircleGeometry(1400,24),new T.MeshBasicMaterial({color:name==="winter"?"#dfe6ea":name==="desert"?"#c9b078":"#5f9a48"}));gr.rotation.x=-Math.PI/2;gr.position.y=-2;sc.add(d,gr);
  var e=keep(pm.fromScene(sc,.03,1,3000).texture);d.traverse(function(m){if(m.material)m.material.dispose();});gr.geometry.dispose();gr.material.dispose();
  return A.env[name]=e;
}
function col(h){return new T.Color(h);}
/* ── 재질 ── */
var SWAY="vec3 ip=vec3(0.);\n#ifdef USE_INSTANCING\nip=instanceMatrix[3].xyz;\n#endif\nfloat ph=ip.x*.37+ip.z*.23;float hy=max(0.,position.y-1.2);float sw=(sin(uT*1.1+ph)+.45*sin(uT*2.3+ph*1.7))*(.010+.05*uWd.z)*hy;transformed.x+=sw*uWd.x;transformed.z+=sw*uWd.y;";
function leafMat(snow){
  var k="leaf"+(snow?1:0);if(A.mat[k])return A.mat[k];
  var m=keep(new T.MeshLambertMaterial({map:A.tex.leaf,alphaTest:.4,side:T.DoubleSide,vertexColors:true}));
  m.customProgramCacheKey=function(){return "g"+k;};
  m.onBeforeCompile=function(s){
    s.uniforms.uT=UT;s.uniforms.uWd=UW;
    s.vertexShader="uniform float uT;uniform vec3 uWd;varying float vAo;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+SWAY+"transformed+=normal*sin(uT*2.4+position.x*3.1+position.y*2.3+ph)*(.012+.05*uWd.z);vAo=color.r;");
    s.fragmentShader="varying float vAo;\n"+s.fragmentShader.replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;")
      .replace("#include <color_fragment>","#include <color_fragment>\n"+(snow?"float sn=smoothstep(.6,.98,vAo)*smoothstep(-.1,.7,normalize(vNormal).y+.35)*.85;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.97,1.),sn);":""));
  };
  m.userData.depth=keep(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:A.tex.leaf,alphaTest:.4,side:T.DoubleSide}));
  return A.mat[k]=m;
}
function barkMat(){
  if(A.mat.bark)return A.mat.bark;
  var m=keep(new T.MeshLambertMaterial({map:A.tex.bark,vertexColors:true}));
  m.customProgramCacheKey=function(){return "gbark";};
  m.onBeforeCompile=function(s){s.uniforms.uT=UT;s.uniforms.uWd=UW;s.vertexShader="uniform float uT;uniform vec3 uWd;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n"+SWAY);};
  return A.mat.bark=m;
}
function plainMat(k,o){return A.mat[k]||(A.mat[k]=keep(new T.MeshLambertMaterial(o)));}
/* ── 나무: 종류·거리별로 한 번에 그림 ── */
function species(C,t,n){
  var th=C.th,k=t.k,h=((t.id*7919)%100)/100;
  if(th==="winter")return ["conifer"];
  if(th==="coast")return k<.5?["palm"]:[h<.5?"flat":"broad_a"];
  if(th==="desert")return k>.62?["palm"]:["flat"];
  if(k>.62)return ["conifer"];
  if(th==="meadow"&&n%3===2)return ["broad_b",n%2?"#ffb9d0":"#ffd2df"];
  if(th==="autumn"&&n%3===1)return ["tall","#ffcf3a"];
  return [h<.4?"broad_a":h<.75?"broad_b":"tall"];
}
function trees(hole,list,snow,lite){
  /* list: [{x,y,z,s,rot,kind,lod,c(잎 색),b(줄기 색)}] */
  var by={},o=new T.Object3D(),cw=new T.Color(1,1,1);
  list.forEach(function(t){var k=t.kind+"_L"+t.lod;(by[k]=by[k]||[]).push(t);});
  Object.keys(by).forEach(function(k){
    var g=A.geo[k],ls=by[k];if(!g)return;
    ["bark","leaf"].forEach(function(part){
      if(!g[part])return;
      var im=new T.InstancedMesh(g[part],part==="leaf"?leafMat(snow):barkMat(),ls.length);
      ls.forEach(function(t,i){o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.rot,0);o.scale.set(t.s*t.w,t.s,t.s*t.w);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,part==="leaf"?t.c:(t.b||cw));});
      im.frustumCulled=false;im.castShadow=!ls[0].far;im.receiveShadow=!lite&&!ls[0].far;
      if(part==="leaf")im.customDepthMaterial=leafMat(snow).userData.depth;
      hole.add(im);
    });
  });
}
/* 코드로 만든 한 장짜리 모델(바위·선인장·덤불)을 여러 개 */
function scatter(hole,name,mat,ls){
  var g=A.geo[name];if(!g||!ls.length)return;var geo=g[Object.keys(g)[0]],o=new T.Object3D(),im=new T.InstancedMesh(geo,mat,ls.length);
  ls.forEach(function(t,i){o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.rot||0,0);o.scale.set(t.s,t.sy||t.s,t.s);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(t.c)im.setColorAt(i,t.c);});
  im.frustumCulled=false;im.castShadow=im.receiveShadow=true;hole.add(im);return im;
}
/* ── 땅 재질: 위에서 본 그림(색) × 가까이서 보이는 풀·모래 결, 결의 요철 ── */
function groundMat(tx,mask,pinU){
  var gm=new T.MeshLambertMaterial({map:tx});
  gm.customProgramCacheKey=function(){return "gga";};
  gm.onBeforeCompile=function(sh){
    var u=sh.uniforms;u.uPin={value:pinU};u.uMask={value:mask};u.uGd={value:A.tex.gd};u.uFd={value:A.tex.fd};u.uSd={value:A.tex.sd};u.uGn={value:A.tex.gn};u.uSn={value:A.tex.sn};
    sh.vertexShader="varying vec3 vWp;\n"+sh.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvWp=position;");
    sh.fragmentShader="varying vec3 vWp;uniform vec3 uPin;uniform sampler2D uMask,uGd,uFd,uSd,uGn,uSn;\n"+sh.fragmentShader
      .replace("#include <map_fragment>","if(distance(vWp.xz,uPin.xy)<uPin.z)discard;\n#include <map_fragment>\nvec4 mk=texture2D(uMask,vMapUv);vec2 wq=vWp.xz;float g1=texture2D(uGd,wq*.45).r,g2=texture2D(uGd,wq*.071).r,g3=texture2D(uGd,wq*.011).r,f1=texture2D(uFd,wq*.9).r,s1=texture2D(uSd,wq*.35).r;"+
        "float dt=mix(.5+g1*(.6+.8*g2),.8+.4*f1,mk.g);dt=mix(dt,.72+.56*s1,mk.r);diffuseColor.rgb*=dt*(.84+.32*g3);")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\nvec3 dn=texture2D(uGn,vWp.xz*.45).xyz*2.-1.;vec3 sn=texture2D(uSn,vWp.xz*.3).xyz*2.-1.;vec2 pd=mix(dn.xy*(1.-mk.g*.85)*.6,sn.xy*.75,mk.r);"+
        "float nf=1.-smoothstep(30.,140.,length(vViewPosition));normal=normalize(normal+mat3(viewMatrix)*vec3(pd.x,0.,pd.y)*nf);");
  };
  return gm;
}
/* 땅 높이를 그림으로(물 깊이·풀 포기 높이에 씀) */
function heightTex(C){
  var n=C.nx*C.nz,d=new Uint16Array(n);for(var i=0;i<n;i++)d[i]=T.DataUtils.toHalfFloat(C.grid[i]);
  var t=new T.DataTexture(d,C.nx,C.nz,T.RedFormat,T.HalfFloatType);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
/* ── 물: 잔물결, 하늘 비침, 얕은 물빛, 물가의 느린 거품 ── */
function water(C,th,ht,skyName,ice,fogC,fog,sun){
  var one=new T.DataTexture(new Uint8Array([200,220,235,255]),1,1);one.colorSpace=T.SRGBColorSpace;one.needsUpdate=true;
  var m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uN:{value:A.tex.wn},uSky:{value:one},uH:{value:ht},uT:UT,uWd:UW,uIce:{value:ice?1:0},uDeep:{value:col(th.water).multiplyScalar(ice?.95:.62)},uShal:{value:col(th.water).lerp(col(ice?"#e8f4fa":"#7fe0d0"),.55)},
    uFogC:{value:col(fogC)},uFog:{value:new T.Vector2(fog[0],fog[1])},uSun:{value:new T.Vector3(sun[0],sun[1],sun[2])},uRect:{value:new T.Vector3(C.x0,C.z0,K.CELL)},uGrid:{value:new T.Vector2(C.nx,C.nz)},uEl:{value:new T.Vector2(EL0,EL1)}},
    vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform sampler2D uN,uSky,uH;uniform float uT,uIce;uniform vec3 uDeep,uShal,uFogC,uSun,uWd,uRect;uniform vec2 uFog,uGrid,uEl;varying vec3 vW;\nvoid main(){"+
      "vec2 p=vW.xz;vec2 hu=((p-uRect.xy)/uRect.z+.5)/uGrid;float h=texture2D(uH,clamp(hu,0.,1.)).r;float d=max(0.,-h);vec2 oo=abs(hu-.5)-.5;d=mix(d,max(d,1.6),step(0.,max(oo.x,oo.y))*step(h,0.));"+
      "vec2 fl=uWd.xy*(.015+.04*uWd.z);vec3 n1=texture2D(uN,p*.085+uT*(fl+vec2(.010,.006))).xyz*2.-1.;vec3 n2=texture2D(uN,p*.19+uT*(fl*.6-vec2(.009,.013))).xyz*2.-1.;vec3 n3=texture2D(uN,p*.021+uT*vec2(.003,-.002)).xyz*2.-1.;"+
      "vec2 nn=(n1.xy+n2.xy*.6+n3.xy*.8)*(.2*(1.-uIce*.85));vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;vec3 N=normalize(vec3(nn.x,1.,nn.y));N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(50.,350.,dist)*.75));"+
      "vec3 R=reflect(-V,N);R.y=abs(R.y)+.02;R=normalize(R);vec3 sk=textureLod(uSky,vec2(atan(R.z,-R.x)/6.2831853,clamp((asin(R.y)-uEl.x)/(uEl.y-uEl.x),.01,.99)),1.5).rgb;"+
      "float F=min(.03+.97*pow(1.-max(dot(N,V),0.),5.),.82)*(1.-.35*uIce);float sh=exp(-d*1.9);vec3 c=mix(mix(uDeep,uShal,sh),sk,F);"+
      "c+=vec3(1.,.96,.86)*pow(max(dot(R,uSun),0.),70.)*.22*(1.-uIce);"+
      "float fo=smoothstep(.3,0.,d)*(.5+.5*sin(uT*.7+d*13.+n3.x*3.))*(.6+.4*n1.y)*(1.-uIce);c=mix(c,vec3(.95,.98,1.),clamp(fo,0.,.7));"+
      "float a=smoothstep(0.,.07,d)*(1.-.4*sh*(1.-F));c=mix(c,uFogC,smoothstep(uFog.x,uFog.y,dist));gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"});
  sky(skyName,function(t){m.uniforms.uSky.value=t;});
  var w=new T.Mesh(new T.PlaneGeometry(3200,3200),m);w.rotation.x=-Math.PI/2;w.position.set((C.x0+C.x1)/2,0,(C.z0+C.z1)/2);w.renderOrder=-1;return w;
}
/* ── 풀 포기: 카메라 둘레 S m 안에만 깔고, 카메라를 따라 자리를 돌려 씀. 높이·색·깎은 잔디 여부는 그림에서 읽음 ── */
function tufts(C,tx,mask,ht,n,S,tall,dens){
  var q=CELL.grass,e=.004,w=.34,h=.36,P=[],U=[],I=[],k,a;
  for(k=0;k<2;k++){a=k*1.5708+.4;var cx=Math.cos(a)*w,cz=Math.sin(a)*w,b=k*4;P.push(-cx,0,-cz,cx,0,cz,cx,1,cz,-cx,1,-cz);U.push(q[0]+e,q[3]-e,q[2]-e,q[3]-e,q[2]-e,q[1]+e,q[0]+e,q[1]+e);I.push(b,b+1,b+2,b,b+2,b+3);}
  var g=new T.InstancedBufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setIndex(I);
  var off=new Float32Array(n*2),rnd=new Float32Array(n*3),r=K.rng(41);
  for(k=0;k<n;k++){off[k*2]=r()*S;off[k*2+1]=r()*S;rnd[k*3]=.6+r()*.9;rnd[k*3+1]=r()*6.283;rnd[k*3+2]=r()<.3?1:0;}
  g.setAttribute("aOff",new T.InstancedBufferAttribute(off,2));g.setAttribute("aRnd",new T.InstancedBufferAttribute(rnd,3));g.instanceCount=n;
  var m=new T.MeshLambertMaterial({map:A.tex.leaf,alphaTest:.35,side:T.DoubleSide});
  m.customProgramCacheKey=function(){return "gtuft";};
  m.onBeforeCompile=function(s){
    var u=s.uniforms;u.uT=UT;u.uWd=UW;u.uCam=UC;u.uBall=UB;u.uS={value:S};u.uH={value:ht};u.uMk={value:mask};u.uGc={value:tx};u.uRect={value:new T.Vector4(C.x0,C.z0,C.x1-C.x0,C.z1-C.z0)};u.uGrid={value:new T.Vector3(C.nx,C.nz,K.CELL)};u.uTall={value:new T.Vector2(h*tall,dens)};
    s.vertexShader="attribute vec2 aOff;attribute vec3 aRnd;uniform float uT,uS;uniform vec3 uWd,uCam,uGrid,uBall;uniform vec4 uRect;uniform vec2 uTall;uniform sampler2D uH,uMk,uGc;varying vec3 vTint;varying float vHy;\n"+s.vertexShader
      .replace("#include <beginnormal_vertex>","vec3 objectNormal=vec3(0.,1.,0.);")
      .replace("#include <uv_vertex>","#include <uv_vertex>\nvMapUv.x+=aRnd.z*.25;")
      .replace("#include <begin_vertex>","vec2 wp=aOff+floor((uCam.xz-aOff)/uS+.5)*uS;vec2 rc=(wp-uRect.xy)/uRect.zw;float inb=step(0.,rc.x)*step(rc.x,1.)*step(0.,rc.y)*step(rc.y,1.);"+
        "float hh=texture2D(uH,((wp-uRect.xy)/uGrid.z+.5)/uGrid.xy).r;vec2 cu=vec2(rc.x,1.-rc.y);vec4 mk=texture2D(uMk,cu);vTint=texture2D(uGc,cu).rgb;"+
        "float rough=step(max(mk.r,max(mk.g,mk.b)),.3)*inb*step(.3,hh)*step(fract(aRnd.y*7.31),uTall.y);float fd=1.-smoothstep(uS*.30,uS*.47,distance(wp,uCam.xz));float sc=aRnd.x*rough*fd;"+
        /* 카메라에서 공을 잇는 줄에 걸리는 풀은 그 줄 아래까지만 낮춤(러프에서 공이 풀에 가려 안 보이지 않게). 보이는 것만 바뀜 */
        "float low=1.;if(uBall.y>-50.){vec2 bd=uCam.xz-uBall.xz,rl=wp-uBall.xz;float bl=max(length(bd),.01),bt=dot(rl,bd)/bl,sd=abs(rl.x*bd.y-rl.y*bd.x)/bl;float cap=uBall.y+.03+(uCam.y-uBall.y)*max(bt-.35,0.)/bl-hh;float tl=uTall.x*(1.+aRnd.z*.5)*max(sc,.001);low=mix(clamp(cap/tl,.05,1.),1.,max(smoothstep(.5,.85,sd),smoothstep(-.1,-.4,bt)));}"+
        "float ca=cos(aRnd.y),sa=sin(aRnd.y);vec3 transformed=vec3(position.x*ca-position.z*sa,position.y*uTall.x*(1.+aRnd.z*.5)*low,position.x*sa+position.z*ca)*sc;"+
        "float sw=sin(uT*1.6+wp.x*.31+wp.y*.27)+.5*sin(uT*2.9+wp.x*.9);transformed.xz+=uWd.xy*sw*(.02+.1*uWd.z)*position.y*sc;transformed+=vec3(wp.x,hh-.02,wp.y);vHy=position.y;");
    s.fragmentShader="varying vec3 vTint;varying float vHy;\n"+s.fragmentShader
      .replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;")
      .replace("#include <map_fragment>","vec4 tx4=texture2D(map,vMapUv);diffuseColor.a*=tx4.a;diffuseColor.rgb=vTint*(.66+.5*tx4.g)*(.78+.42*vHy);");
  };
  var me=new T.Mesh(g,m);me.frustumCulled=false;me.receiveShadow=true;return me;
}
/* 꽃·갈대: 십자 판을 자리마다 세움. 꽃은 흰 꽃잎에만 색을 입힘 */
function cards(hole,cell,ls,w,h,flower){
  if(!ls.length)return;
  var q=CELL[cell],e=.004,P=[],U=[],I=[],k,a;
  for(k=0;k<2;k++){a=k*1.5708;var cx=Math.cos(a)*w/2,cz=Math.sin(a)*w/2,b=k*4;P.push(-cx,0,-cz,cx,0,cz,cx,h,cz,-cx,h,-cz);U.push(q[0]+e,q[3]-e,q[2]-e,q[3]-e,q[2]-e,q[1]+e,q[0]+e,q[1]+e);I.push(b,b+1,b+2,b,b+2,b+3);}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setAttribute("normal",new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex(I);
  var mk="card"+(flower?1:0),m=A.mat[mk];
  if(!m){m=A.mat[mk]=keep(new T.MeshLambertMaterial({map:A.tex.leaf,alphaTest:.4,side:T.DoubleSide}));m.customProgramCacheKey=function(){return "g"+mk;};
    m.onBeforeCompile=function(s){s.uniforms.uT=UT;s.uniforms.uWd=UW;
      s.vertexShader="uniform float uT;uniform vec3 uWd;varying vec3 vIc;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvec3 ip=instanceMatrix[3].xyz;float sw=sin(uT*1.5+ip.x*.7+ip.z*.5)*(.02+.09*uWd.z)*position.y;transformed.x+=sw*uWd.x;transformed.z+=sw*uWd.y;vIc=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nvIc=instanceColor;\n#endif");
      s.fragmentShader="varying vec3 vIc;\n"+s.fragmentShader.replace("#include <normal_fragment_begin>","float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;")
        .replace("#include <color_fragment>",flower?"float wh=smoothstep(.78,.93,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vIc,wh);":"diffuseColor.rgb*=vIc;");};}
  var im=new T.InstancedMesh(g,m,ls.length),o=new T.Object3D();
  ls.forEach(function(t,i){o.position.set(t.x,t.y,t.z);o.rotation.set(0,t.rot||0,0);o.scale.setScalar(t.s||1);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,t.c||new T.Color(1,1,1));});
  im.frustumCulled=false;im.receiveShadow=true;hole.add(im);
}
/* 깃발: 바람 세기만큼 펄럭임(느리게) */
function flagMesh(){
  var g=new T.PlaneGeometry(.75,.48,12,4);g.translate(.375,-.24,0);
  var m=new T.MeshLambertMaterial({color:"#e23a2c",side:T.DoubleSide});
  m.customProgramCacheKey=function(){return "gflag";};
  m.onBeforeCompile=function(s){s.uniforms.uT=UT;s.uniforms.uWd=UW;
    s.vertexShader="uniform float uT;uniform vec3 uWd;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nfloat f=position.x/.75;float w=.25+.75*uWd.z;transformed.z+=sin(position.x*8.-uT*(2.2+3.*uWd.z)+position.y*2.)*.07*f*w;transformed.y-=f*f*.3*(1.-w)+sin(position.x*5.-uT*2.)*.015*f;transformed.x-=f*f*.12*(1.-w);");};
  var me=new T.Mesh(g,m);me.castShadow=true;return me;
}
/* ── 코스 밖 땅: 언덕이 이어지고 숲이 둘러쌈 ── */
function skirt(C,th,i){
  var xs=[],zs=[],k,R=[1000,700,480,320,210,130,80,45,22,8];
  R.forEach(function(d){xs.push(C.x0-d);});for(k=C.x0;k<C.x1-.01;k+=4)xs.push(k);xs.push(C.x1);R.slice().reverse().forEach(function(d){xs.push(C.x1+d);});
  R.forEach(function(d){zs.push(C.z0-d);});for(k=C.z0;k<C.z1-.01;k+=4)zs.push(k);zs.push(C.z1);R.slice().reverse().forEach(function(d){zs.push(C.z1+d);});
  var nx=xs.length,nz=zs.length,P=new Float32Array(nx*nz*3),Cl=new Float32Array(nx*nz*3),U=new Float32Array(nx*nz*2),I=[],a,b,n=0,out=col(th.out).multiplyScalar(1.9),sho=col(th.shore).multiplyScalar(1.9),c=new T.Color();
  function hgt(x,z){
    var dx=Math.max(C.x0-x,0,x-C.x1),dz=Math.max(C.z0-z,0,z-C.z1),d=Math.hypot(dx,dz);
    if(d<=0)return (x>C.x0+.5&&x<C.x1-.5&&z>C.z0+.5&&z<C.z1-.5)?-9:Math.min(C.h(x,z),C.h(x+2,z),C.h(x-2,z),C.h(x,z+2),C.h(x,z-2))-.2;
    var e=C.h(x,z),land=K.ss(0,.8,e),hill=2+(5*Math.sin(x*.011+i)+4.5*Math.sin(z*.013+i*2)+3.5*Math.sin((x+z)*.007+1))*K.ss(30,380,d)+16*K.ss(120,800,d);
    return -2.6+(e+(Math.max(hill,e*.5+1)-e)*K.ss(0,90,d)+2.6)*land-(d<3?.2:0);
  }
  for(b=0;b<nz;b++)for(a=0;a<nx;a++){var y=hgt(xs[a],zs[b]);P[n*3]=xs[a];P[n*3+1]=y;P[n*3+2]=zs[b];U[n*2]=xs[a]*.13;U[n*2+1]=zs[b]*.13;c.copy(out).lerp(sho,K.ss(1.2,.2,y));Cl[n*3]=c.r;Cl[n*3+1]=c.g;Cl[n*3+2]=c.b;n++;}
  for(b=0;b<nz-1;b++)for(a=0;a<nx-1;a++){var p=b*nx+a;I.push(p,p+nx,p+1,p+1,p+nx,p+nx+1);}
  var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("color",new T.BufferAttribute(Cl,3));g.setAttribute("uv",new T.BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  var me=new T.Mesh(g,plainMat("skirt",{map:A.tex.gd,vertexColors:true}));me.userData.hgt=hgt;return me;
}
/* ── 한 홀 짓기 ── o: {C, th(색표), wind, rain, tx(땅 그림), mask, pin(Vector3), lite} */
function build(hole,o){
  var C=o.C,th=o.th,name=o.rain?"rain":C.th,S=SKY[name],i,r=K.rng(977+C.i*31),snow=C.th==="winter",lite=o.lite;
  hole.userData.env={name:name,sun:S.sun,fog:S.fog,amb:S.amb,rain:o.rain,fogD:o.rain?[160,640]:[240,940]};
  /* 하늘: 카메라를 따라다니는 둥근 하늘 */
  var dome=domeOf(name,null),dm=dome.userData.mat;hole.add(dome);hole.userData.dome=dome;
  sky(name,function(t){dm.map=t;dm.color.set("#ffffff");dm.needsUpdate=true;if(o.dirty)o.dirty();});
  /* 땅 */
  var wm=C.x1-C.x0,lm=C.z1-C.z0,geo=new T.PlaneGeometry(wm,lm,C.nx-1,C.nz-1);geo.rotateX(-Math.PI/2);geo.translate((C.x0+C.x1)/2,0,(C.z0+C.z1)/2);
  var pa=geo.attributes.position;for(i=0;i<pa.count;i++)pa.setY(i,C.grid[i]);geo.computeVertexNormals();
  var gnd=new T.Mesh(geo,groundMat(o.tx,o.mask,o.pin));gnd.receiveShadow=true;hole.add(gnd);
  var ht=heightTex(C);hole.userData.ht=ht;
  hole.add(water(C,th,ht,name,snow,S.fog,hole.userData.env.fogD,S.sun));
  var sk=skirt(C,th,C.i);hole.add(sk);
  /* 나무: 코스 안(공이 걸리는 나무) + 코스 밖 숲 */
  var line=[[0,0]].concat(C.d.path.length?C.d.path:[]).concat([[C.d.g[0],C.d.g[1]]]),list=[],base=th.tree.map(col);
  function leafCol(n,k,kind,ov){var c=ov?col(ov):base[n%4].clone().multiplyScalar(.95+k*.4);if(kind==="conifer"&&!ov)c.copy(base[3]).multiplyScalar(snow?1.5:1.25);if(kind==="palm")c.copy(base[1]).multiplyScalar(1.5);return c.multiplyScalar(1.55);}
  function barkCol(kind){return kind==="palm"?new T.Color(1.7,1.5,1.3):kind==="tall"?new T.Color(2.1,2.05,1.95):null;}
  C.trees.forEach(function(t,n){var sp=species(C,t,n),near=K.segd(line,t.x,t.z)<60;
    list.push({x:t.x,y:t.y-.08,z:t.z,s:t.s,w:.92+((t.id*13)%10)*.016,rot:t.k*20,kind:sp[0],lod:(!lite&&near)?0:1,c:leafCol(n,t.k,sp[0],sp[1]),b:barkCol(sp[0])});});
  var nf=lite?170:480,tries=0,made=0;
  while(made<nf&&tries++<nf*6){
    var ang=r()*6.283,dd=6+Math.pow(r(),1.6)*330,x=(r()<.5?C.x0-dd*Math.abs(Math.cos(ang))-2:C.x1+dd*Math.abs(Math.cos(ang))+2),z=C.z0-160+r()*(lm+330);
    if(r()<.3){x=C.x0-120+r()*(wm+240);z=r()<.75?C.z0-4-dd:C.z1+4+dd*.5;}
    var y=sk.userData.hgt(x,z);if(y<.6)continue;
    var ft={id:made*7+3,k:r()},sp2=species(C,ft,made),sc=.95+r()*.9;
    if(C.th==="desert"&&r()<.6)continue;
    list.push({x:x,y:y-.1,z:z,s:sc,w:1,rot:r()*6.283,kind:sp2[0],lod:1,far:true,c:leafCol(made,ft.k,sp2[0],sp2[1]).multiplyScalar(.92),b:barkCol(sp2[0])});made++;
  }
  trees(hole,list,snow,lite);
  /* 풀 포기(거친 풀밭), 물가 갈대 */
  if(!snow){var tf=tufts(C,o.tx,o.mask,ht,lite?2600:C.th==="desert"?3600:7500,lite?26:34,C.th==="desert"?.8:1,C.th==="desert"?.45:1);hole.add(tf);}
  if(C.th!=="winter"&&C.th!=="desert"){var rd=[],a,b,rc=col(C.th==="autumn"?"#d9c27a":"#b9d07a");
    for(b=1;b<C.nz-1;b+=1)for(a=1;a<C.nx-1;a+=1){var h0=C.grid[b*C.nx+a];if(h0>.06&&h0<.5&&r()<(C.th==="lake"?.5:.3)){var rx=C.x0+a*2+(r()-.5)*2,rz=C.z0+b*2+(r()-.5)*2;if(C.surf(rx,rz)===K.ROUGH&&rd.length<(lite?150:520))rd.push({x:rx,y:C.h(rx,rz)-.05,z:rz,rot:r()*3,s:.8+r()*.7,c:rc});}}
    cards(hole,"reed",rd,1.1,1.5,false);}
  hole.userData.aaa=true;
}
/* 화면에 올릴 때: 조명·안개·그림자를 이 홀에 맞춤 */
var tmp=null;
function apply(scene,hole,L,C){
  var e=hole.userData.env;if(!e)return;
  scene.fog=new T.Fog(e.fog,e.fogD[0],e.fogD[1]);
  L.hemi.color.set(e.amb).lerp(col("#ffffff"),.55);L.hemi.groundColor.set(e.rain?"#70786a":"#8a9a6a");L.hemi.intensity=e.rain?1.75:1.5;
  L.sun.color.set(e.rain?"#dfe6ee":e.name==="autumn"?"#ffe2b8":"#fff1d8");L.sun.intensity=e.rain?.9:2.5;
  var cx=(C.x0+C.x1)/2,cz=(C.z0+C.z1)/2,s=e.sun;L.sun.position.set(cx+s[0]*500,s[1]*500,cz+s[2]*500);L.sun.target.position.set(cx,0,cz);L.sun.target.updateMatrixWorld();L.sun.updateMatrixWorld();
  var sc=L.sun.shadow.camera;sc.up.set(0,0,-1);sc.position.copy(L.sun.position);sc.lookAt(L.sun.target.position);sc.updateMatrixWorld();var inv=sc.matrixWorld.clone().invert(),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];tmp=tmp||new T.Vector3();
  [C.x0,C.x1].forEach(function(x){[-3,24].forEach(function(y){[C.z0,C.z1].forEach(function(z){tmp.set(x,y,z).applyMatrix4(inv);mn[0]=Math.min(mn[0],tmp.x);mn[1]=Math.min(mn[1],tmp.y);mn[2]=Math.min(mn[2],tmp.z);mx[0]=Math.max(mx[0],tmp.x);mx[1]=Math.max(mx[1],tmp.y);mx[2]=Math.max(mx[2],tmp.z);});});});
  sc.left=mn[0];sc.right=mx[0];sc.bottom=mn[1];sc.top=mx[1];sc.near=-mx[2]-10;sc.far=-mn[2]+10;sc.updateProjectionMatrix();
  L.sun.castShadow=!e.rain||true;L.sun.shadow.intensity=e.rain?.45:1;
  ren.shadowMap.needsUpdate=true;
  sky(e.name,function(t){if(hole.parent===scene){scene.environment=env(e.name,t);ren.shadowMap.needsUpdate=true;}});
}
/* 블렌더로 만든 소품 하나. kind "metal" 은 골프채 머리(윤기), 그 밖은 무광. 색은 꼭짓점 색 × tint */
function prop(name,kind,tint){
  var g=A.prop[name];if(!g)return null;var k=(kind||"p")+(tint||""),m=A.mat["prop_"+k];
  if(!m)m=A.mat["prop_"+k]=keep(kind==="metal"?new T.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.32,envMapIntensity:.9}):new T.MeshLambertMaterial({vertexColors:true,color:tint||"#ffffff"}));
  var me=new T.Mesh(g,m);me.castShadow=true;me.receiveShadow=kind!=="metal";return me;
}
/* 매 장면: 시간·바람·카메라 */
function tick(now,cam,hole,wind,wmax,ball){
  if(ball)UB.value.set(ball.x,ball.y,ball.z);else UB.value.set(0,-99,0);
  UT.value=(now/1000)%4000;UC.value.copy(cam.position);
  var w=Math.hypot(wind[0]||0,wind[1]||0);if(w>1e-3)UW.value.set(wind[0]/w,wind[1]/w,Math.min(1,w/(wmax||5.5)));else UW.value.z=0;
  var sp=hole&&hole.userData.spin;if(sp){sp.rotation.z=UT.value*(.12+.5*UW.value.z);sp.updateMatrix();sp.updateMatrixWorld(true);}
  var d=hole&&hole.userData.dome;if(d){d.position.set(cam.position.x,Math.min(cam.position.y-1.5,30),cam.position.z);d.updateMatrix();d.updateMatrixWorld(true);}
}
var API={ok:false,busy:false,p:0,onProg:null,onDone:null,load:load,build:build,apply:apply,tick:tick,flag:flagMesh,cards:cards,scatter:scatter,plain:plainMat,prop:prop,A:A,SKY:SKY};
window.GAAA=API;
})();
