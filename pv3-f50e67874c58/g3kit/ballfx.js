/* 특별한 공 스킨의 겉면이 천천히 움직이는 효과(볼링·포켓볼 공용, 다른 공 게임도 쓸 수 있음).
   공 재질(MeshStandardMaterial)에 스스로 빛나는 무늬를 더하는 방식이라 그릴 것이 늘지 않습니다.
   무늬는 공을 따라 같이 구르고, 그 위로 시간에 따라 흐릅니다. 번쩍임 없이 느리고 부드럽게만 바뀝니다.
   - lava  : 용암 줄기가 천천히 흘러감 (불씨)
   - nebula: 성운이 소용돌이치고 작은 별이 은은하게 숨 쉼 (은하수·밤하늘)
   - sheen : 넓고 부드러운 금빛 광택 띠가 공을 천천히 돌아감 (황금)
   그래픽 가속이 꺼진 브라우저(G3GPU.soft)에서는 초당 12장, 그 밖에는 30장까지만 다시 그립니다.
   '동작 줄이기'를 켠 기기에서는 무늬만 보이고 움직이지 않습니다. */
(function(){
"use strict";
var KIND={lava:1,nebula:2,sheen:3};
var TIME={value:0},mats=[],last=0,t0=0;
var still=false;try{still=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(_){}
var FRAG=[
"uniform float bfxT;uniform int bfxK;uniform float bfxS;uniform vec3 bfxA;uniform vec3 bfxB;varying vec3 bfxP;",
"float bfxH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
"float bfxN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);",
" return mix(mix(mix(bfxH(i),bfxH(i+vec3(1,0,0)),f.x),mix(bfxH(i+vec3(0,1,0)),bfxH(i+vec3(1,1,0)),f.x),f.y),",
"  mix(mix(bfxH(i+vec3(0,0,1)),bfxH(i+vec3(1,0,1)),f.x),mix(bfxH(i+vec3(0,1,1)),bfxH(i+vec3(1,1,1)),f.x),f.y),f.z);}",
"float bfxF(vec3 p){return .55*bfxN(p)+.3*bfxN(p*2.03+7.1)+.15*bfxN(p*4.07+3.3);}",
"vec3 bfxC(){",
" vec3 d=normalize(bfxP);float t=bfxT;",
" if(bfxK==1){",            /* 용암: 비틀린 잡음의 능선 = 가는 불 줄기, 위로 흐름 */
"  vec3 q=d*2.6+vec3(0.,-t*.22,t*.05);float w=bfxF(q+vec3(bfxF(q+t*.07),bfxF(q*1.3-t*.05),0.)*1.6);",
"  float r=1.-abs(w*2.-1.);r=pow(r,7.);float g=pow(1.-abs(bfxF(q*.7+t*.03)*2.-1.),3.);",
"  return (bfxA*r+bfxB*g*.12)*bfxS;}",
" if(bfxK==2){",            /* 성운: 위아래로 갈수록 더 비틀어 도는 소용돌이 + 숨 쉬는 별 */
"  float a=t*.16+d.y*1.8,c=cos(a),s=sin(a);vec3 e=vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z);",
"  float n=bfxF(e*2.4+vec3(0.,t*.04,0.));float m=smoothstep(.42,.78,n);",
"  vec3 col=mix(bfxA,bfxB,smoothstep(.3,.7,bfxN(e*1.3+3.)))*m*.75;",
"  vec3 cell=floor(e*15.);float h=bfxH(cell);vec3 f=fract(e*15.)-.5;",
"  float st=step(.9,h)*smoothstep(.2,.0,length(f))*(.45+.4*sin(t*.9+h*60.));",
"  return (col+vec3(1.,.96,.88)*st)*bfxS;}",
" if(bfxK==3){",            /* 광택: 넓은 띠가 공 둘레를 천천히 돌고, 잔물결이 은은히 흐름 */
"  float a=atan(d.z,d.x)+d.y*1.2-t*.7;float b=pow(.5+.5*cos(a),6.);",
"  float rip=pow(.5+.5*sin((d.y+d.x*.5)*18.+bfxF(d*3.+t*.1)*5.-t*.8),4.);",
"  return (bfxA*b+bfxB*rip*.08)*bfxS;}",
" return vec3(0.);}"
].join("\n");
function hook(T,mat){
  if(!mat||mat.userData.bfx) return;
  var u={bfxK:{value:0},bfxS:{value:1},bfxA:{value:new T.Color()},bfxB:{value:new T.Color()}};
  mat.userData.bfx=u;mats.push(mat);
  mat.onBeforeCompile=function(sh){
    sh.uniforms.bfxT=TIME;for(var k in u)sh.uniforms[k]=u[k];
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 bfxP;").replace("#include <begin_vertex>","#include <begin_vertex>\nbfxP=position;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+FRAG).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\nif(bfxK>0)totalEmissiveRadiance+=bfxC();");
  };
  mat.customProgramCacheKey=function(){return "g3bfx";};
  mat.needsUpdate=true;
}
/* kind: lava/nebula/sheen 또는 null(끔). a,b: 무늬 색 두 개. s: 세기 */
function set(mat,kind,a,b,s){
  var u=mat&&mat.userData.bfx;if(!u) return;
  u.bfxK.value=KIND[kind]||0;u.bfxS.value=s==null?1:s;
  if(a)u.bfxA.value.set(a);if(b)u.bfxB.value.set(b);
}
function on(){for(var i=0;i<mats.length;i++)if(mats[i].userData.bfx.bfxK.value)return true;return false;}
/* 매 장면 부르면 다시 그릴 차례일 때 true. vis: 지금 공이 보이는지 */
function tick(now,vis){
  if(!t0)t0=now;
  if(still||!vis||!on()) return false;
  var soft=window.G3GPU&&G3GPU.soft;
  if(now-last<(soft?80:32)) return false;
  last=now;TIME.value=((now-t0)/1000)%3600;return true;
}
/* 이미 다른 이유로 그리는 장면에서도 시간은 흘러야 무늬가 부드럽게 이어짐 */
function time(now){if(!t0)t0=now;if(!still)TIME.value=((now-t0)/1000)%3600;}
window.G3BALLFX={hook:hook,set:set,tick:tick,time:time,on:on};
})();
