/* 눈고개 수비대 · 산 너머의 우두머리를 보여 주는 짧은 장면(보이기만). view.js 가 씀.
   카메라가 천천히 낮아져 하늘과 산이 보이고, 앞산 뒤에 선 우두머리가 손을 뻗어 명령한 뒤 제자리로 돌아옴. 번쩍임 없음.
   play({k:"boss", h 키, z 자리, T 길이, roar}) 설인 왕   play({k:"reveal", T}) 설인 왕이 주저앉고 뒤에 훨씬 큰 그림자가 드러남(그림자는 임시 윤곽) */
(function(){
"use strict";
window.SDSHOW=function(T,h){
  var sc=h.scene,cam=h.cam,D=Math.PI/180,G=null,sky,near,K=null,big=null,on=null,V3=T.Vector3,a=new V3(),b=new V3(),c=new V3(),q0=new T.Quaternion(),q1=new T.Quaternion(),M=new T.Matrix4(),UP=new V3(0,1,0);
  function cl(x){return x<0?0:x>1?1:x;}function sm(x){x=cl(x);return x*x*(3-2*x);}
  function ridge(d,H,col,mist,o){
    var g=new T.BufferGeometry(),v=[],k=[],ix=[],m=new T.Color(mist),t=new T.Color(col),n=260;function tr(x){x=x-Math.floor(x);return 1-Math.abs(x-.5)*2;}
    for(var i=0;i<=n;i++){var u=(i/n-.5)*Math.PI*1.1,y=H*(.3+.42*tr(i*.041+o)+.2*tr(i*.103+o*2.3)+.09*tr(i*.271+o*3.1)+.04*tr(i*.63)),x=Math.sin(u)*d,z=-Math.cos(u)*d;v.push(x,-4,z,x,y*(.62+.16*tr(i*.37+o)),z,x,y,z);
      var w=t.clone().lerp(m,.35),s=t.clone().lerp(new T.Color("#eef1ff"),.42+.3*tr(i*.19));k.push(m.r,m.g,m.b,w.r,w.g,w.b,s.r,s.g,s.b);
      if(i<n){var j=i*3;ix.push(j,j+3,j+1,j+1,j+3,j+4,j+1,j+4,j+2,j+2,j+4,j+5);}}
    g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("color",new T.Float32BufferAttribute(k,3));g.setIndex(ix);
    var e=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false,side:T.DoubleSide}));e.frustumCulled=false;return e;}
  function build(){
    G=new T.Group();G.visible=false;sc.add(G);
    sky=new T.Mesh(new T.SphereGeometry(225,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{hy:{value:.12},dk:{value:0}},vertexShader:"varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec3 p;uniform float hy,dk;float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
      "void main(){float y=p.y;vec3 c=mix(vec3(.64,.60,.83),vec3(.36,.42,.74),smoothstep(-.02,.2,y));c=mix(c,vec3(.13,.18,.45),smoothstep(.16,.6,y));vec2 q=vec2(p.x*3.,y*8.);float w=.55*n(q)+.3*n(q*2.1+4.)+.15*n(q*4.3+9.);c=mix(c,vec3(.24,.27,.56),smoothstep(.45,.8,w)*smoothstep(0.,.12,y)*.6);"+
      "float g=exp(-pow(length(vec2(p.x,(p.y-hy)*1.25))/.27,2.));c=mix(c,mix(vec3(.99,.72,.56),vec3(.55,.62,.86),dk),g*.85);c=mix(vec3(.292,.371,.658),c,smoothstep(-.06,.03,y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}"}));
    sky.renderOrder=-20;sky.frustumCulled=false;G.add(sky);
    G.add(ridge(165,31,"#6675be","#93a4d4",.35));near=ridge(92,13,"#4a59a4","#93a4d4",4.62);G.add(near);}
  function king(){
    if(K)return K;K=h.actor("mb_bking");G.add(K.o);return K;}
  /* 임시 윤곽: 뿔 달린 큰 어깨와 펼친 손. 최종 보스 그림이 오면 이 두 장을 바꿈 */
  function shade(){
    if(big)return big;function pic(w,H,f){var e=document.createElement("canvas");e.width=w;e.height=H;f(e.getContext("2d"));var t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;return t;}
    function pl(w,H,t){var m=new T.Mesh(new T.PlaneGeometry(w,H),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:0}));m.frustumCulled=false;return m;}
    var body=pic(512,512,function(g){var l=g.createLinearGradient(0,20,0,512);l.addColorStop(0,"#1d2350");l.addColorStop(.6,"#2b3470");l.addColorStop(1,"rgba(80,92,160,0)");g.fillStyle=l;g.beginPath();g.moveTo(20,512);g.quadraticCurveTo(28,300,120,250);g.quadraticCurveTo(190,226,206,190);g.quadraticCurveTo(196,150,204,116);g.quadraticCurveTo(140,110,112,20);g.quadraticCurveTo(170,76,222,78);g.quadraticCurveTo(256,58,290,78);g.quadraticCurveTo(342,76,400,20);g.quadraticCurveTo(372,110,308,116);g.quadraticCurveTo(316,150,306,190);g.quadraticCurveTo(322,226,392,250);g.quadraticCurveTo(484,300,492,512);g.closePath();g.fill();
      g.fillStyle="#cfe2ff";[[236,132],[276,132]].forEach(function(p,i){g.beginPath();g.ellipse(p[0],p[1],9,3.4,i?-.25:.25,0,7);g.fill();});});
    var hand=pic(256,256,function(g){g.strokeStyle=g.fillStyle="#1a1f49";g.lineCap="round";g.beginPath();g.ellipse(128,160,42,46,0,0,7);g.fill();[[98,130,70,50,20],[118,120,108,26,21],[140,120,150,30,20],[160,132,190,60,18],[94,172,44,140,20]].forEach(function(f){g.lineWidth=f[4];g.beginPath();g.moveTo(f[0],f[1]);g.lineTo(f[2],f[3]);g.stroke();});g.lineWidth=44;g.beginPath();g.moveTo(130,190);g.lineTo(150,256);g.stroke();});
    big={b:pl(78,78,body),h:pl(26,26,hand)};G.add(big.b,big.h);big.b.renderOrder=-6;big.h.renderOrder=-5;return big;}
  /* 뼈를 돌려 다음 마디가 (x,y,z) 쪽을 보게. k 0~1 만큼만 */
  function bone(n){return K.o.getObjectByName(n)||K.o.getObjectByName(n.replace(".",""));}
  function aim(n,m,x,y,z,k){var u=bone(n),v=bone(m);if(!u||!v||k<=0)return;u.updateWorldMatrix(true,true);a.setFromMatrixPosition(u.matrixWorld);b.setFromMatrixPosition(v.matrixWorld).sub(a).normalize();c.set(x,y,z).normalize();
    q0.setFromUnitVectors(b,c);u.parent.getWorldQuaternion(q1);u.getWorldQuaternion(qW);qW.premultiply(q0).premultiply(q1.invert());u.quaternion.slerp(qW,k);u.updateMatrixWorld(true);}
  var qW=new T.Quaternion(),P0=new V3(),Q0=new T.Quaternion(),P1=new V3(),Q1=new T.Quaternion();
  function play(o){
    if(!G)build();if(!h.ready("mb_bking"))return false;var p=cam.aspect,nw=Math.min(1,p/.95);on={o:o,t:0,T:o.T||3,in_:Math.min(1,(o.T||3)*.34),out:Math.min(.8,(o.T||3)*.27)};G.visible=true;king();var r=o.k==="reveal",H=(r?27:o.h||36)*(r?1:.35+.65*nw),z=r?-108:o.z||-120;
    on.H=H;var s=H/K.h;K.o.scale.setScalar(s);K.o.position.set(r?-9*nw:0,r?0:-H*.13,z);K.o.rotation.y=.12;K.ry=.12;
    K.o.traverse(function(m){if(/^(crown|cape)/.test(m.name)&&!m.isBone&&(m.parent.isBone||!/^(crown|cape)/.test(m.parent.name)))m.visible=!/_(crack|torn)/.test(m.name);m.castShadow=false;});K.one=0;K.base="";K.loop("idle",.8);
    if(r){shade();big.b.position.set(9*nw,20,-158);big.b.scale.setScalar(.5+.5*nw);big.h.position.set(9*nw-17*nw,18,-156);big.h.scale.setScalar(.5+.5*nw);}else if(big){big.b.visible=big.h.visible=false;}
    P1.set(0,8,13);b.set(0,r?17:8+H*.2,-100);Q1.setFromRotationMatrix(M.lookAt(P1,b,UP));sky.position.copy(P1);sky.material.uniforms.hy.value=cl((r?.2:(H*.42)/130));sky.material.uniforms.dk.value=0;return true;}
  function stop(){if(!on)return;on=null;G.visible=false;}
  /* 누르면 바로 돌아오기 시작 */
  function skip(){if(on)on.t=Math.max(on.t,on.T-on.out*.6);}
  /* camUpd 뒤에 부름: 평소 시점과 낮은 시점 사이를 섞음 */
  function upd(dt){
    if(!on)return 0;on.t+=dt;var t=on.t,T_=on.T,k=Math.min(sm(t/on.in_),sm((T_-t)/on.out));if(t>=T_){stop();return 0;}
    var r=on.o.k==="reveal",u=t/T_;
    K.upd(dt);
    if(!r){var e=sm((t-on.in_*.55)/.55);aim("uarm.L","farm.L",.62,.12,.8,e);aim("farm.L","hand.L",.05,.2+.12*Math.sin(t*2.2),1,e);K.o.rotation.y=.12-.1*e;if(!on.m&&t>on.in_*.5){on.m=1;if(on.o.roar)K.once("roar",null,1);}}
    else{if(!on.m&&t>.5){on.m=1;K.go("kneel",.7,false,.3);K.one=99;}if(on.m&&K.cur&&K.cur.time>.95)K.cur.timeScale=0;
      var g=sm((t-1.3)/1.5);big.b.visible=big.h.visible=true;big.b.material.opacity=g*.92;big.b.position.y=14+8*g;big.h.material.opacity=sm((t-2)/1.1)*.95;big.h.position.y=17+7*sm((t-2)/1.6);big.h.rotation.z=.25-.3*sm((t-2.2)/1.5);sky.material.uniforms.dk.value=g;}
    P0.copy(cam.position);Q0.copy(cam.quaternion);cam.position.lerp(P1,k);cam.quaternion.slerp(Q1,k);cam.updateMatrixWorld();
    var f=sc.fog;f.near+=(62-f.near)*k;f.far+=(215-f.far)*k;return k;}
  return {play:play,stop:stop,skip:skip,upd:upd,on:function(){return !!on;}};
};
})();
