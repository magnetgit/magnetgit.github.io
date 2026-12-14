/* 포켓볼 큐대 7종의 모양과 오라. 보이기 전용입니다(치는 힘·조준에는 영향이 없음).
   큐는 -x 쪽으로 뻗습니다: x=0 이 끝(팁), x=-1.4 근처가 손잡이 끝. 무늬는 ../assets/pool/cue 의 그림.
   ★ 오라는 번쩍이지 않게: 천천히 흐르는 무늬와 부드러운 알갱이만 씁니다. */
(function(){
"use strict";
var T,grp,body,pic,key="",mats=[],spin=[],shell=null,mat=null,carry=0,time=0,v=null;
var CALM=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
var SKINS={
  classic:{shaft:"#e3c796",butt:"#6b3a1e",ring:"#f0ece0"},
  walnut:{shaft:"#c79a68",butt:"#3b2416",ring:"#c9a24a"},
  mint:{shaft:"#e8f2ea",butt:"#2a8f74",ring:"#ffffff"},
  ocean:{shaft:"#cfe2f2",butt:"#1a4f8a",ring:"#bfe9ff",aura:"#4fb0ff",fx:0},
  ember:{shaft:"#3a1a12",butt:"#8a1f10",ring:"#5a4a42",aura:"#ff6a2a",fx:1},
  galaxy:{shaft:"#2a2458",butt:"#120f33",ring:"#b79bff",aura:"#8a6bff",fx:2},
  gold:{shaft:"#e8c55a",butt:"#8a5f10",ring:"#ffe9a0",aura:"#ffcf4a",fx:3}
};
/* ── 만들기 도구 ── */
function M(o){var m=new T.MeshStandardMaterial(Object.assign({roughness:.4},o));mats.push(m);return m;}
function put(g,m,par){var q=new T.Mesh(g,m);(par||body).add(q);return q;}
function cyl(at,len,r0,r1,m,seg){var g=new T.CylinderGeometry(r1,r0,len,seg||18);g.rotateZ(Math.PI/2);g.translate(-at-len/2,0,0);return put(g,m);}
/* 돌려 깎은 모양. p: [[자리, 반지름]…], flute: [골 개수, 깊이] */
function lathe(p,m,flute){
  var g=new T.LatheGeometry(p.map(function(a){return new T.Vector2(a[1],a[0]);}),flute?flute[0]*6:22),a=g.attributes.position,i;
  if(flute){for(i=0;i<a.count;i++){var x=a.getX(i),z=a.getZ(i),r=Math.sqrt(x*x+z*z),k=1+flute[1]*Math.cos(Math.atan2(z,x)*flute[0]);if(r>.001){a.setX(i,x*k);a.setZ(i,z*k);}}g.computeVertexNormals();}
  g.rotateZ(Math.PI/2);return put(g,m);
}
function band(at,r,tube,m){var g=new T.TorusGeometry(r,tube,8,24);g.rotateY(Math.PI/2);g.translate(-at,0,0);return put(g,m);}
function ball(at,r,m){var g=new T.SphereGeometry(r,20,14);g.translate(-at,0,0);return put(g,m);}
/* 감아 도는 줄 */
function helix(a,b,r0,r1,turns,tube,m,ph){
  var pts=[],n=Math.ceil(Math.abs(turns)*14),i;for(i=0;i<=n;i++){var t=i/n,q=ph+t*turns*6.2832,r=r0+(r1-r0)*t;pts.push(new T.Vector3(-(a+(b-a)*t),Math.cos(q)*r,Math.sin(q)*r));}
  return put(new T.TubeGeometry(new T.CatmullRomCurve3(pts),n*2,tube,6),m);
}
/* 둘레에 n 개 */
function around(n,f){for(var i=0;i<n;i++){var h=new T.Group();h.rotation.x=i*6.2832/n;body.add(h);f(h,i);}}
/* 납작한 지느러미 모양. pts: [[자리, 높이]…] */
function fin(pts,th,m,par){var s=new T.Shape();pts.forEach(function(p,i){if(i)s.lineTo(-p[0],p[1]);else s.moveTo(-p[0],p[1]);});s.closePath();var g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false});g.translate(0,0,-th/2);return put(g,m,par);}

/* ── 큐마다 다른 모양 ── B 손잡이 재질, S 앞대 재질, Rg 고리 재질 */
var MAKE={
  /* 기본: 곧은 나무 큐, 흰 고리와 고무 끝 */
  classic:function(B,S,Rg){
    cyl(.752,.02,.0118,.0118,Rg);cyl(.772,.6,.012,.016,B);cyl(1.372,.02,.0165,.0165,Rg);cyl(1.392,.018,.015,.012,M({color:"#1c1a1a",roughness:.9}));
  },
  /* 호두나무: 여덟모로 깎은 손잡이, 가죽 감개, 놋쇠 고리와 둥근 놋쇠 머리 */
  walnut:function(B,S,Rg){
    var brass=M({color:"#c9a24a",roughness:.28,metalness:.45}),hide=M({color:"#4a2a18",roughness:.95});
    B.flatShading=true;cyl(.752,.014,.013,.013,brass);cyl(.766,.24,.0135,.0155,B,8);
    band(1.01,.0165,.0022,brass);cyl(1.012,.19,.0165,.0172,hide,20);helix(1.015,1.2,.0174,.018,15,.0011,M({color:"#2c170c",roughness:1}),0);band(1.203,.0172,.0022,brass);
    cyl(1.205,.15,.0175,.0195,B,8);lathe([[1.355,.0195],[1.36,.0215],[1.368,.0215],[1.373,.016],[1.379,.0165],[1.39,.0215],[1.402,.0225],[1.414,.0185],[1.421,.009],[1.423,0]],brass);
  },
  /* 민트: 날렵한 경기용. 마디진 고무 손잡이, 사선 띠, 뒤로 갈수록 가늘어지는 꼬리 */
  mint:function(B,S,Rg){
    var w=M({color:"#f4fbf7",roughness:.3}),rub=M({color:"#143f36",roughness:.95}),neo=M({color:"#8ff0cf",roughness:.4});
    lathe([[.752,.0116],[.765,.0132],[.8,.0128],[.96,.0122],[.985,.0138]],B);helix(.79,.95,.0129,.0123,2.2,.0013,w,0);helix(.79,.95,.0129,.0123,2.2,.0013,neo,3.14);
    cyl(.985,.008,.0145,.0145,w);lathe([[.993,.0142],[1.03,.0152],[1.17,.0168],[1.25,.0158]],rub);
    for(var i=0;i<14;i++)band(1.005+i*.0175,.0148+.0016*Math.sin(Math.min(1,i/9)*1.57),.0017,rub);
    cyl(1.25,.008,.0162,.0162,w);lathe([[1.258,.016],[1.3,.0178],[1.345,.0158],[1.4,.0095],[1.412,.0065],[1.414,0]],B);band(1.33,.0168,.0014,neo);band(1.342,.0161,.0014,w);
  },
  /* 바다: 손잡이를 휘감는 두 갈래 물결, 조개 골, 끝에는 물방울 발톱이 쥔 진주 */
  ocean:function(B,S,Rg){
    var foam=M({color:"#e4f6ff",roughness:.25}),sea=M({color:"#2f9fd6",roughness:.25}),pearl=M({color:"#fbf6f2",roughness:.12,emissive:"#8fb8d6",emissiveIntensity:.12});
    lathe([[.752,.0118],[.758,.016],[.768,.0125],[.79,.0122]],foam);lathe([[.79,.0122],[.9,.0135],[1.0,.0125],[1.12,.0155],[1.25,.0145],[1.3,.0165]],B);
    helix(.8,1.29,.0118,.0148,3,.0034,sea,0);helix(.8,1.29,.0128,.0158,3,.0021,foam,.4);helix(.8,1.29,.0118,.0148,3,.0026,sea,3.14);
    lathe([[1.295,.0145],[1.305,.02],[1.335,.0265],[1.345,.0245],[1.338,.012]],foam,[9,.1]);
    around(5,function(h){var q=new T.Mesh(new T.ConeGeometry(.005,.052,10),sea);q.rotation.z=Math.PI/2+.1;q.position.set(-1.366,.021,0);h.add(q);});
    ball(1.367,.0205,pearl);
  },
  /* 불씨: 검게 탄 손잡이에 불금, 뒤로 휘날리는 불꽃 날개 네 장, 이 빠진 쇠고리 */
  ember:function(B,S,Rg){
    var iron=M({color:"#2a2422",roughness:.6,metalness:.2}),hot=M({color:"#e0661a",roughness:.5,emissive:"#b8380a",emissiveIntensity:.5}),red=M({color:"#7a1a0c",roughness:.6,emissive:"#5a1006",emissiveIntensity:.4,side:T.DoubleSide});
    lathe([[.745,.0105],[.75,.0165],[.775,.0165],[.785,.0122]],iron);
    around(6,function(h,i){fin([[.772,.013],[.79,.0165],[.82+(i%2)*.02,.0128],[.79,.0115]],.004,iron,h);});
    lathe([[.78,.0122],[.87,.0142],[.89,.0128],[1.0,.0155],[1.015,.0138],[1.13,.0172],[1.15,.015],[1.28,.0178]],B,[5,.07]);
    [.885,1.012,1.146].forEach(function(a){band(a,.0138,.0016,hot);});
    lathe([[1.275,.0178],[1.28,.0225],[1.31,.0225],[1.318,.017],[1.35,.0135],[1.385,.009],[1.4,0]],iron);
    around(4,function(h){
      fin([[1.22,.015],[1.25,.024],[1.27,.0215],[1.305,.036],[1.322,.03],[1.375,.043],[1.36,.03],[1.425,.034],[1.38,.021],[1.42,.013],[1.33,.012]],.003,red,h);
      fin([[1.25,.0165],[1.275,.0185],[1.31,.026],[1.325,.0225],[1.365,.03],[1.35,.021],[1.385,.018],[1.33,.013]],.0045,hot,h);
    });
  },
  /* 은하수: 속이 빛나는 떠 있는 마디, 천천히 도는 고리 두 개, 끝에는 고리 두른 행성 */
  galaxy:function(B,S,Rg){
    var core=M({color:"#cbb6ff",emissive:"#7a5aff",emissiveIntensity:.8,roughness:.5}),sil=M({color:"#c9c6e6",roughness:.25,metalness:.3}),pl=M({color:"#5a6fe0",emissive:"#2a1a70",emissiveIntensity:.4,roughness:.5}),rg=M({color:"#d9b8ff",roughness:.4,emissive:"#5a3fa0",emissiveIntensity:.4,side:T.DoubleSide});
    cyl(.75,.6,.0058,.0068,core);lathe([[.748,.0115],[.756,.0155],[.764,.0115]],sil);
    [[.785,.15],[.953,.14],[1.111,.13],[1.259,.08]].forEach(function(p,i){var r=.0132+i*.0012;lathe([[p[0],.005],[p[0]+.008,r],[p[0]+p[1]-.008,r+.001],[p[0]+p[1],.005]],B,[6,.05]);});
    function orbit(at,r,tilt,sp){var h=new T.Group();h.position.x=-at;var w=new T.Group();w.rotation.z=tilt;h.add(w);var g=new T.TorusGeometry(r,.0014,8,48);g.rotateY(Math.PI/2);put(g,sil,w);var b=new T.Mesh(new T.SphereGeometry(.0042,12,8),core);b.position.set(0,r,0);w.add(b);body.add(h);spin.push([h,sp]);}
    orbit(.944,.031,.45,.7);orbit(1.25,.036,-.5,-.5);
    ball(1.385,.0235,pl);var t=new T.RingGeometry(.029,.043,40);t.rotateY(Math.PI/2);t.rotateZ(.45);t.translate(-1.385,0,0);put(t,rg);lathe([[1.338,.005],[1.35,.013],[1.366,.0115]],sil);
  },
  /* 황금: 왕의 지팡이. 세로 골을 판 기둥, 보석 띠, 왕관과 루비 */
  gold:function(B,S,Rg){
    var au=M({color:"#f0c24a",roughness:.25,metalness:.35,emissive:"#5a3a08",emissiveIntensity:.35}),lite=M({color:"#fff0b8",roughness:.25,metalness:.2}),ruby=M({color:"#c4143a",roughness:.1,emissive:"#5a0418",emissiveIntensity:.5}),vel=M({color:"#5a1030",roughness:1});
    lathe([[.745,.0105],[.752,.0175],[.758,.0135],[.766,.0185],[.776,.0135],[.784,.0125]],au);lathe([[.784,.0122],[.93,.0135],[.985,.0145]],B,[12,.08]);
    lathe([[.98,.0135],[.988,.0195],[1.0,.0215],[1.012,.0195],[1.02,.0145]],au);around(6,function(h,i){var q=new T.Mesh(new T.OctahedronGeometry(.0046),i%2?lite:ruby);q.position.set(-1,.0215,0);h.add(q);});
    cyl(1.02,.2,.0155,.0168,vel,20);helix(1.025,1.215,.0157,.017,7,.0013,au,0);helix(1.025,1.215,.0157,.017,-7,.0013,au,0);
    lathe([[1.218,.0165],[1.226,.0215],[1.236,.0175]],au);lathe([[1.236,.0168],[1.29,.0178],[1.325,.0165]],B,[12,.08]);
    lathe([[1.322,.0155],[1.33,.0215],[1.342,.025],[1.36,.0255],[1.364,.022]],au);
    around(8,function(h,i){var l=i%2?.026:.04,q=new T.Mesh(new T.ConeGeometry(.0068,l,8),au);q.rotation.z=Math.PI/2-.28;q.position.set(-1.36-l/2,.0255,0);h.add(q);if(!(i%2)){var d=new T.Mesh(new T.SphereGeometry(.0045,10,8),lite);d.position.set(-1.36-l,.033,0);h.add(d);}});
    var g=new T.OctahedronGeometry(.0185);g.scale(1.25,1,1);g.translate(-1.385,0,0);ruby.flatShading=true;put(g,ruby);
  }
};
/* ── 오라: 큐를 감싸고 흐르는 무늬. 무늬 사이는 비어 있어서 형광등처럼 보이지 않습니다 ── */
var VS="varying vec2 u;varying vec3 n;varying vec3 e;uniform float t;uniform int k;"+
"float h(vec2 p){return fract(sin(dot(p,vec2(27.1,61.7)))*4375.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
"void main(){u=uv;vec3 p=position;float a=uv.x*6.2832,w=1.;"+
"if(k==1)w=.75+1.5*uv.y*ns(vec2(sin(a)*2.+cos(a),uv.y*16.-t*1.6));"+                 /* 불길: 뒤로 갈수록 들쭉날쭉 */
"else if(k==0)w=1.+.3*sin(uv.y*26.-t*1.5+a);else if(k==2)w=1.+.35*ns(vec2(a,uv.y*9.-t*.3));"+
"p.yz*=w;vec4 q=modelViewMatrix*vec4(p,1.);n=normalize(normalMatrix*normal);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}";
var FS="varying vec2 u;varying vec3 n;varying vec3 e;uniform float t;uniform int k;"+
"float h(vec2 p){return fract(sin(dot(p,vec2(27.1,61.7)))*4375.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
"float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.)*.3+ns(p*4.3+7.)*.15;}"+
"void main(){float f=pow(abs(dot(normalize(n),normalize(e))),1.4),a=u.x*6.2832,l=u.y,o=0.;vec3 c=vec3(0.);vec2 ring=vec2(cos(a),sin(a));"+
"if(k==0){float w=sin(a*1.+l*34.-t*1.1),w2=sin(a*2.-l*21.+t*.8+fb(vec2(l*12.,t*.3))*4.);o=smoothstep(.45,1.,w)*.55+smoothstep(.6,1.,w2)*.35;c=mix(vec3(.05,.35,.75),vec3(.65,.95,1.),o);}"+       /* 물결 띠 */
"else if(k==1){float q=fb(vec2(ring.x*1.5+ring.y,l*15.-t*1.5)+ring*.8);o=smoothstep(.4,.72,q+l*.14);c=mix(vec3(.55,.05,.01),vec3(1.,.55,.12),smoothstep(.5,.85,q));}"+               /* 불길 */
"else if(k==2){float q=fb(ring*1.3+vec2(l*7.-t*.16,t*.07));o=smoothstep(.34,.7,q)*.95;c=mix(vec3(.16,.1,.6),vec3(.75,.35,.95),smoothstep(.4,.75,fb(ring+vec2(l*4.,t*.1))));"+
"vec2 g=vec2(u.x*9.,l*70.),i=floor(g);float s=h(i);vec2 d=fract(g)-.5;float st=step(.86,s)*smoothstep(.32,.0,length(d*vec2(1.,1.)))*(.55+.35*sin(t*1.6+s*40.));o+=st*.8;c+=st*vec3(.8,.85,1.);}"+      /* 성운과 별 */
"else{float w=sin(a+l*24.-t*.9),w2=sin(a+3.14+l*24.-t*.9);o=smoothstep(.82,1.,w)*.75+smoothstep(.9,1.,w2)*.5+fb(vec2(l*9.-t*.2,a))*.06;c=mix(vec3(.8,.5,.1),vec3(1.,.92,.6),o);}"+        /* 금빛 리본 */
"o*=f*smoothstep(0.,.12,l)*(1.-smoothstep(.93,1.,l))*(.75+.6*l);gl_FragColor=vec4(c*o,o*(k==1||k==3?.8:.6));}";
/* 오라 알갱이: trail.js 에 맡김 */
var DUST=[
  function(x,y,z){return {x:x,y:y,z:z,vy:rnd(.02,.06),s0:rnd(.006,.014),s1:.016,life:rnd(1,1.8),t:Math.random()<.6?4:0,c:["#e6faff","#8fd6ff","#2f7fb8"],a:.5,add:.7,sway:.012};},
  function(x,y,z){return {x:x,y:y,z:z,vx:rnd(-.03,.03),vz:rnd(-.03,.03),vy:rnd(.06,.15),s0:rnd(.012,.028),s1:.005,life:rnd(.8,1.5),t:Math.random()<.45?1:0,c:["#ffc860","#ff7a1f","#8a1a08"],a:.75,add:.3,sway:.01};},
  function(x,y,z){return {x:x+rnd(-.03,.03),y:y+rnd(-.02,.03),z:z+rnd(-.03,.03),vy:.008,s0:rnd(.01,.026),s1:.006,life:rnd(1.4,2.4),t:2,c:pick([["#ffffff","#c9c0ff","#7a5aff"],["#ffd8ff","#d08bff","#5a3fa0"]]),a:.85,add:.4,tw:rnd(2.5,4)};},
  function(x,y,z){return {x:x,y:y,z:z,vx:rnd(-.02,.02),vz:rnd(-.02,.02),vy:rnd(-.05,.02),s0:rnd(.008,.022),s1:.005,life:rnd(1.2,2),t:Math.random()<.6?2:0,c:["#fff6cf","#ffd668","#b8801e"],a:.85,add:.3,tw:rnd(2.5,4)};}
];
function rnd(a,b){return a+Math.random()*(b-a);}
function pick(a){return a[Math.floor(Math.random()*a.length)];}
function init(three,g,picture){
  T=three;grp=g;pic=picture;v=new T.Vector3();
  mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{t:{value:0},k:{value:0}},vertexShader:VS,fragmentShader:FS});
  var s=new T.CylinderGeometry(.038,.017,1.36,28,90,true);s.rotateZ(Math.PI/2);s.translate(-.73,0,0);
  shell=new T.Mesh(s,mat);shell.renderOrder=2;shell.frustumCulled=false;grp.add(shell);
}
function set(k){
  if(!SKINS[k])k="classic";
  if(k===key) return;key=k;
  if(body){body.traverse(function(o){if(o.geometry)o.geometry.dispose();});grp.remove(body);mats.forEach(function(m){m.dispose();});}
  mats=[];spin=[];body=new T.Group();grp.add(body);
  var d=SKINS[k],S=M({color:d.shaft}),B=M({color:d.butt}),Rg=M({color:d.ring,roughness:.3});
  cyl(0,.012,.0062,.0062,M({color:"#3b78b8",roughness:.9}));cyl(.012,.02,.0064,.0064,Rg);cyl(.032,.72,.0066,.0115,S);
  MAKE[k](B,S,Rg);
  ["shaft","butt"].forEach(function(n){pic("cue/"+k+"-"+n,function(t){if(key!==k)return;var m=n==="shaft"?S:B;m.map=t;m.color.set("#fff");m.needsUpdate=true;});});
  shell.visible=d.fx!=null;if(d.fx!=null)mat.uniforms.k.value=d.fx;
}
/* 큐가 보이는 동안. 움직이는 것이 있으면 true */
function tick(dt){
  var d=SKINS[key];if(!d||d.fx==null||!grp.visible) return false;
  var q=CALM?dt*.25:dt;time=(time+q)%600;mat.uniforms.t.value=time;
  spin.forEach(function(s){s[0].rotation.x+=s[1]*q;});
  carry+=dt*(CALM?6:34);
  for(var n=0;carry>=1&&n<6;n++){carry--;var l=.15+1.2*Math.pow(Math.random(),.6),a=rnd(0,6.28);grp.updateMatrixWorld();v.set(-l,Math.cos(a)*.02,Math.sin(a)*.02).applyMatrix4(grp.matrixWorld);window.PTRAIL.add(DUST[d.fx](v.x,v.y,v.z));}
  carry=Math.min(carry,2);
  return true;
}
window.PCUE={SKINS:SKINS,init:init,set:set,tick:tick,key:function(){return key;}};
})();
