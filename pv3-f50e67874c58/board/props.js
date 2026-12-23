/* 털뭉치 보더즈: 물건 모양. assets/board/3d/<이름>.glb 가 있으면 그것을, 없으면 여기 코드 모양을 씁니다.
   - 코드 모양은 모두 한 재질(점마다 색 + 위쪽 눈 덮임 cap + 빛남 em)이라 가볍습니다.
   - 멀리 있는 것은 그림판(미리 찍은 모습)으로 바꿔 그립니다. */
(function(){
"use strict";
var T,MP=window.BDMAP,P={},MAT=null,V3,M4,UN={uSnow:{value:null},uEm:{value:1},uCapT:{value:0}};
function init(t){T=t;V3=T.Vector3;M4=T.Matrix4;UN.uSnow.value=new T.Color("#f4f8ff");
  MAT=mat();}
var NZ="float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}\n";
/* 공통 재질: 위를 보는 면에 눈이 쌓이고, 창·등은 은은히 빛남 */
function mat(o){
  var m=new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.82,metalness:0},o||{}));
  m.onBeforeCompile=function(s){Object.assign(s.uniforms,UN);
    s.vertexShader="attribute vec3 ax;varying vec3 vAx;varying vec3 vW;varying vec3 vWn;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvAx=ax;vec4 w4=vec4(position,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nw4=instanceMatrix*w4;wn=mat3(instanceMatrix)*wn;\n#endif\nvW=(modelMatrix*w4).xyz;vWn=normalize(mat3(modelMatrix)*wn);");
    s.fragmentShader="varying vec3 vAx;varying vec3 vW;varying vec3 vWn;uniform vec3 uSnow;uniform float uEm;float capK;\n"+NZ+s.fragmentShader
     .replace("#include <color_fragment>","#include <color_fragment>\n{float n=n2(vW.xz*2.3+vW.y)*.6+n2(vW.xy*7.+vW.z*5.)*.4;capK=vAx.x*smoothstep(.34,.56,vWn.y+(n-.5)*.42);diffuseColor.rgb*=.86+.28*n;diffuseColor.rgb=mix(diffuseColor.rgb,uSnow,capK);}")
     .replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(vAx.z>0.?vAx.z:roughness,.9,capK);")
     .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n{vec2 e=vec2(n2(vW.xz*9.+vW.y*7.)-.5,n2(vW.zy*9.+vW.x*7.)-.5);normal=normalize(normal+vec3(e*.22,0.));}")
     .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vAx.y*uEm*(1.-capK);");
  };return m;
}
/* ── 모양 쌓기 ── */
function B(){this.p=[];this.n=[];this.c=[];this.a=[];this.m=new M4();this.cap=1;this.em=0;this.rg=0;}
B.prototype.add=function(g,col,x,y,z,rx,ry,rz,sx,sy,sz,fn){
  var ni=g.index?g.toNonIndexed():g,p=ni.attributes.position,n=ni.attributes.normal,m=new M4().compose(new V3(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new V3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));m.premultiply(this.m);
  var nm=new T.Matrix3().getNormalMatrix(m),v=new V3(),q=new V3(),c=new T.Color(col),c2=new T.Color(),i;
  for(i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c2.copy(c);if(fn)fn(v,c2,i);v.applyMatrix4(m);q.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();this.p.push(v.x,v.y,v.z);this.n.push(q.x,q.y,q.z);this.c.push(c2.r,c2.g,c2.b);this.a.push(this.cap,this.em,this.rg);}
  if(ni!==g)ni.dispose();return this;
};
B.prototype.tri=function(a,b,c,col,n){   /* 세 점(시계 반대 방향) */
  var N=n||new V3().subVectors(b,a).cross(new V3().subVectors(c,a)).normalize(),C=col.isColor?col:new T.Color(col),me=this;[a,b,c].forEach(function(v){me.p.push(v.x,v.y,v.z);me.n.push(N.x,N.y,N.z);me.c.push(C.r,C.g,C.b);me.a.push(me.cap,me.em,me.rg);});return this;
};
B.prototype.quad=function(a,b,c,d,col,n){this.tri(a,b,c,col,n);return this.tri(a,c,d,col,n);};
/* 길을 따라 단면을 밀어 만든 모양. pts: V3 들, prof: [[옆,위],...] 닫힌 고리, cols: 단면 변마다 색 */
B.prototype.sweep=function(pts,prof,cols,close){
  var i,j,n=prof.length,rows=[],up=new V3(0,1,0),me=this;
  pts.forEach(function(p,i){var t=new V3().subVectors(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)]).normalize(),r=new V3().crossVectors(t,up).normalize(),u=new V3().crossVectors(r,t);rows.push(prof.map(function(q){return new V3().copy(p).addScaledVector(r,q[0]).addScaledVector(q.length>2?up:u,q[1]);}));});
  for(i=0;i<rows.length-1;i++)for(j=0;j<n;j++){var k=(j+1)%n;if(k===0&&close===false)continue;var c=typeof cols==="function"?cols(i,j):Array.isArray(cols)?cols[j%cols.length]:cols;me.quad(rows[i][j],rows[i+1][j],rows[i+1][k],rows[i][k],c);}
  return rows;
};
B.prototype.tube=function(pts,r,col,seg){   /* 둥근 관: 매끈한 법선 */
  seg=seg||8;var up=new V3(0,1,0),me=this,rows=pts.map(function(p,i){var t=new V3().subVectors(pts[Math.min(pts.length-1,i+1)],pts[Math.max(0,i-1)]).normalize(),a=new V3().crossVectors(t,Math.abs(t.y)>.95?new V3(1,0,0):up).normalize(),b=new V3().crossVectors(a,t),o=[],R=typeof r==="function"?r(i/(pts.length-1)):r;for(var j=0;j<seg;j++){var w=j/seg*6.2832,d=new V3().addScaledVector(a,Math.cos(w)).addScaledVector(b,Math.sin(w));o.push([new V3().copy(p).addScaledVector(d,R),d]);}return o;});
  for(var i=0;i<rows.length-1;i++)for(var j=0;j<seg;j++){var k=(j+1)%seg,q=[rows[i][j],rows[i][k],rows[i+1][k],rows[i+1][j]],C=new T.Color(typeof col==="function"?col(i,j):col);[[0,2,1],[0,3,2]].forEach(function(t){t.forEach(function(h){var v=q[h];me.p.push(v[0].x,v[0].y,v[0].z);me.n.push(v[1].x,v[1].y,v[1].z);me.c.push(C.r,C.g,C.b);me.a.push(me.cap,me.em,me.rg);});});}
  return this;
};
B.prototype.done=function(){var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(this.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(this.n,3));g.setAttribute("color",new T.Float32BufferAttribute(this.c,3));g.setAttribute("ax",new T.Float32BufferAttribute(this.a,3));g.computeBoundingSphere();return g;};
B.prototype.set=function(cap,em,rg){this.cap=cap;this.em=em||0;this.rg=rg||0;return this;};
var GE={};function box(){return GE.b||(GE.b=new T.BoxGeometry(1,1,1));}
function cyl(a,b,n){var k="c"+a+","+b+","+n;return GE[k]||(GE[k]=new T.CylinderGeometry(a,b,1,n));}
function sph(d){return GE["s"+d]||(GE["s"+d]=new T.SphereGeometry(1,d,Math.max(5,Math.round(d*.65))));}
function ico(d){return GE["i"+d]||(GE["i"+d]=new T.IcosahedronGeometry(1,d));}
function rk(sd,am,sy){return function(v){var n=MP.noise(v.x*1.3+sd,v.y*1.3+v.z*1.1,sd)*.7+MP.noise(v.x*2.9+v.z*2+sd,v.y*2.9,sd+3)*.35;v.multiplyScalar(1+n*am);if(v.y<-.35)v.y=-.35;};}
function flat(g){g=g.index?g.toNonIndexed():g.clone();g.computeVertexNormals();return g;}
/* 바위: 법선을 흔든 뒤 다시 계산해야 각이 살아남 */
function rock(b,d,sd,am,col,x,y,z,sx,sy,sz,ry){var g=ico(d).clone();var p=g.attributes.position,v=new V3(),f=rk(sd,am);for(var i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z);}g=flat(g);b.add(g,col,x,y,z,0,ry||0,0,sx,sy,sz,function(v,c){c.multiplyScalar(.82+.3*MP.hs(Math.round(v.x*4),Math.round(v.y*4),Math.round(v.z*4)+sd));});g.dispose();}
/* 눈 두둑: 물건 밑동에 쌓인 눈 */
function drift(b,r,h){b.set(1);b.add(sph(12),"#f4f8ff",0,0,0,0,0,0,r,h,r);}

/* ── 나무 ── */
function pine(H,W,n,sd){
  var b=new B(),R=MP.rng(sd*77+5),i,j;b.set(0);b.add(cyl(.5,1,7),"#5b4131",0,H*.12,0,0,0,0,W*.09,H*.28,W*.09);
  for(i=0;i<n;i++){var t=i/(n-1),y=H*(.13+.72*t),r=W*.5*(1-t*.86)*(.92+R()*.14),h=H*(.27-.1*t),k=11-Math.round(t*3),a0=R()*6,top=new V3((R()-.5)*.1,y+h,(R()-.5)*.1),rim=[],inr=[];
    for(j=0;j<k*2;j++){var a=a0+j/(k*2)*6.2832,q=j%2?r*(.66+R()*.08):r*(.94+R()*.12),dy=j%2?h*.1:-h*(.1+R()*.08);rim.push(new V3(Math.cos(a)*q,y+dy,Math.sin(a)*q));inr.push(new V3(Math.cos(a)*q*.62,y+dy*.2+h*.42+(j%2?.02:.1)*h,Math.sin(a)*q*.62));}
    var c1=new T.Color("#2c5a47").lerp(new T.Color("#3f7a5c"),t+R()*.2),c0=c1.clone().multiplyScalar(.55),wh=new T.Color("#f4f8ff");
    for(j=0;j<k*2;j++){var g=(j+1)%(k*2),nA=new V3().copy(rim[j]).setY(0).normalize().multiplyScalar(.8).setY(.75).normalize();
      b.set(0);b.quad(rim[j],inr[j],inr[g],rim[g],c1,nA);b.tri(new V3(0,y+h*.12,0),rim[j],rim[g],c0,new V3(0,-1,0));
      b.set(1);b.tri(inr[j],top,inr[g],wh,new V3().copy(nA).setY(1.1).normalize());
      if(j%2===0){var m=new V3().lerpVectors(inr[j],rim[j],.78);m.y+=.07*h+.03;b.tri(inr[g],inr[(j+k*2-1)%(k*2)],m,wh,nA);}}}
  b.set(1);b.add(sph(10),"#f4f8ff",0,.02,0,0,0,0,W*.3,.35,W*.3);return b.done();
}
function branchy(b,H,sd,col,lean){   /* 마른 나무 */
  var R=MP.rng(sd*131+9),tips=[];
  (function br(p,d,l,r,k){var q=[p],i,c=p.clone(),v=d.clone();for(i=0;i<3;i++){v.add(new V3((R()-.5)*.35+lean*.1,(R()-.2)*.12,(R()-.5)*.35)).normalize();c=c.clone().addScaledVector(v,l/3);q.push(c);}b.tube(q,function(t){return r*(1-t*.42);},col,k>1?5:4);if(k<=0){tips.push(c);return;}var n=k>2?3:2;for(i=0;i<n;i++)br(q[k>2?1+i:3].clone(),v.clone().add(new V3((R()-.5)*1.9,R()*.5,(R()-.5)*1.9)).normalize(),l*(.62+R()*.16),r*.55,k-1);})(new V3(0,-.2,0),new V3(lean*.2,1,0).normalize(),H*.36,H*.034,3);
  return tips;
}
function leafy(col,col2,W,H,sd){var b=new B(),R=MP.rng(sd*31+3),i;b.set(.6);var tips=branchy(b,H*.95,sd,"#5a4034",0);b.set(1);
  tips.forEach(function(t,i){if(i%2&&i>10)return;rock(b,1,sd+i,.34,i%3?col:col2,t.x*.9,t.y*.96,t.z*.9,W*(.15+R()*.05),W*(.11+R()*.03),W*(.15+R()*.05),R()*6);});b.add(sph(10),"#f4f8ff",0,0,0,0,0,0,W*.2,.3,W*.2);return b.done();}

/* ── 기와지붕: 처마가 살짝 들린 곡선, 골이 있는 기와 ── */
function giwa(b,w,d,y,h,ov){
  var nx=Math.round(w*3),nz=7,s,i,j,W=w/2+ov,D=d/2+ov,A=new T.Color("#39465c"),C2=new T.Color("#4b5a74");
  function pt(i,j,s){var x=(i/nx*2-1)*W,t=j/nz,e=Math.pow(Math.abs(x)/W,3)*.5*t,z=s*t*D;return new V3(x*(1-.03*(1-t)),y+h*(1-t)*(1-t*.28)+e-(i%2?.0:.07),z);}
  for(s=-1;s<2;s+=2)for(i=0;i<nx;i++)for(j=0;j<nz;j++){var a=pt(i,j,s),c=pt(i+1,j,s),e=pt(i+1,j+1,s),f=pt(i,j+1,s);b.set(i/nx>.06&&i/nx<.94&&j<nz-1?1:.55);if(s>0)b.quad(a,f,e,c,i%2?A:C2);else b.quad(a,c,e,f,i%2?A:C2);}
  b.set(1);b.add(box(),"#2f3a4d",0,y+h+.06,0,0,0,0,W*1.94,.26,.34);b.set(0);b.add(box(),"#6a4a36",0,y-.08,D-.12,0,0,0,W*1.9,.1,.1);b.add(box(),"#6a4a36",0,y-.08,-D+.12,0,0,0,W*1.9,.1,.1);
  [-1,1].forEach(function(s){b.set(0);b.tri(new V3(s*w/2,y-.05,-d/2),new V3(s*w/2,y-.05,d/2),new V3(s*w/2,y+h*.9,0),"#e9e0cf",new V3(s,0,0));b.tri(new V3(s*w/2,y-.05,d/2),new V3(s*w/2,y-.05,-d/2),new V3(s*w/2,y+h*.9,0),"#e9e0cf",new V3(s,0,0));});
}
function wallsH(b,w,d,h,y0){   /* 흰 벽, 나무 기둥, 등불 켜진 창호 */
  b.set(0);b.add(box(),"#8d8f96",0,y0+.2,0,0,0,0,w+.8,.4,d+.8);b.add(box(),"#e9e0cf",0,y0+.4+h/2,0,0,0,0,w,h,d);
  var n=Math.max(2,Math.round(w/2.4)),i,s;for(i=0;i<=n;i++)for(s=-1;s<2;s+=2){b.add(box(),"#6a4a36",-w/2+w*i/n,y0+.4+h/2,s*d/2,0,0,0,.22,h,.22);}
  for(s=-1;s<2;s+=2){b.add(box(),"#6a4a36",0,y0+.4+h-.1,s*d/2,0,0,0,w,.2,.2);b.add(box(),"#6a4a36",0,y0+1,s*d/2,0,0,0,w,.12,.16);
    for(i=0;i<n;i++){var cx=-w/2+w*(i+.5)/n,cw=w/n*.62;b.set(0,1);b.add(box(),"#ffb95e",cx,y0+.4+h*.56,s*(d/2+.02),0,0,0,cw,h*.5,.05);b.set(0);for(var k=-1;k<2;k++)b.add(box(),"#5a3e2e",cx+k*cw*.32,y0+.4+h*.56,s*(d/2+.05),0,0,0,.05,h*.5,.04);for(k=-1;k<2;k++)b.add(box(),"#5a3e2e",cx,y0+.4+h*(.56+k*.17),s*(d/2+.05),0,0,0,cw,.05,.04);}}
}
var MK={
  pine1:function(){return pine(10.6,4.8,8,1);},pine2:function(){return pine(7.8,3.9,7,2);},pine3:function(){return pine(4.9,2.9,5,3);},
  snowman:function(){var b=new B();drift(b,1,.2);b.add(sph(18),"#f7faff",0,.6,0,0,0,0,.72);b.add(sph(16),"#f7faff",0,1.42,0,0,0,0,.5);b.add(sph(16),"#f7faff",0,2.0,0,0,0,0,.36);b.set(0);b.add(cyl(0,1,8),"#ff8a34",0,2.0,.5,1.57,0,0,.07,.4,.07);[-.13,.13].forEach(function(x){b.add(sph(8),"#22252e",x,2.1,.31,0,0,0,.045);});b.add(new T.TorusGeometry(.4,.1,8,20),"#d9483b",0,1.76,0,1.57,0,0);b.add(box(),"#d9483b",.24,1.5,.42,.1,0,.15,.18,.5,.08);b.set(.5);b.add(cyl(1,1.1,14),"#2f62a8",0,2.36,0,0,0,0,.27,.26,.27);b.add(sph(8),"#ffffff",0,2.54,0,0,0,0,.09);b.set(0);[-1,1].forEach(function(s){b.add(cyl(.5,1,5),"#5b4131",s*.75,1.55,0,0,0,-s*1.0,.035,.8,.035);});return b.done();},
  spire1:function(){return ice(11.5,2.0,7,4);},spire2:function(){return ice(6.4,2.4,9,8);},
  igloo:function(){var b=new B(),i,j;b.set(1,0,.5);for(j=0;j<5;j++){var y=j*.62,r=3*Math.sqrt(Math.max(.04,1-Math.pow(y/3.4,2))),r2=3*Math.sqrt(Math.max(.02,1-Math.pow((y+.62)/3.4,2))),n=16-j*2;for(i=0;i<n;i++){var a=(i+j*.5)/n*6.2832;b.add(box(),i%3?"#dcecf8":"#c4dff2",Math.cos(a)*(r+r2)/2,y+.31,Math.sin(a)*(r+r2)/2,0,-a-1.5708,0,(r*6.2832/n)*.96,.58,.5);b}}b.add(sph(12),"#eef6fd",0,3.05,0,0,0,0,.95,.42,.95);for(i=0;i<7;i++){a=i/6*3.1416;b.add(box(),"#d3e7f6",Math.cos(a)*1.15,Math.sin(a)*1.3+.1,3.5,0,0,a+1.57,.6,.42,1.5);}b.set(0,.0);b.add(cyl(1,1,16),"#23405c",0,.55,3.0,1.57,0,0,.95,.2,.95);return b.done();},
  whale:function(){var b=new B(),i,s;b.set(.5,0,.55);for(i=-7;i<=7;i++){var z=i*1.45,k=1-Math.pow(i/9,2);for(s=-1;s<2;s+=2){var q=[],j;for(j=0;j<=8;j++){var t=j/8,a=t*2.05;q.push(new V3(s*Math.sin(a)*3.6*Math.sqrt(k),6.3*k+.2-(1-Math.cos(a))*3.6*k*.98,z+t*.7));}b.tube(q,function(t){return .27*(1-t*.62)*k+.05;},"#efe6d2",7);}}
    b.add(sph(14),"#efe6d2",0,2.2,-12.2,.12,0,0,1.7,1.35,2.9);b.add(cyl(.3,1,8),"#e8dec8",0,1.4,-15.4,-1.4,0,0,1.1,4.4,.5);b.set(0);[-1,1].forEach(function(s){b.add(sph(10),"#4a5868",s*1.4,2.5,-12.5,0,0,0,.42,.5,.6);});return b.done();},
  icicle:function(){var b=new B();b.set(0,.12,.12);b.add(cyl(1,.04,7),"#a9dcf5",0,-1.9,0,0,0,0,.42,3.8,.42);b.add(cyl(1,.04,6),"#8fd0f0",.34,-1.1,.12,0,0,0,.24,2.2,.24);b.add(cyl(1,.04,6),"#c4e9fa",-.3,-.9,-.16,0,0,0,.22,1.8,.22);return b.done();},
  stonelamp:function(){var b=new B();b.set(1);b.add(cyl(1,1.15,6),"#8e9199",0,.14,0,0,0,0,.42,.28,.42);b.add(cyl(1,1.1,6),"#9b9ea6",0,.75,0,0,0,0,.17,1,.17);b.add(cyl(1.1,.9,6),"#8e9199",0,1.32,0,0,0,0,.36,.16,.36);b.set(0,1.3);b.add(cyl(1,1,6),"#ffb04a",0,1.58,0,0,0,0,.23,.36,.23);b.set(0);for(var i=0;i<6;i++)b.add(box(),"#84878f",Math.cos(i*1.047)*.27,1.58,Math.sin(i*1.047)*.27,0,-i*1.047,0,.07,.38,.09);b.set(1);b.add(cyl(.18,1,6),"#7f828b",0,1.9,0,0,0,0,.56,.3,.56);b.add(sph(8),"#8e9199",0,2.12,0,0,0,0,.1,.14,.1);return b.done();},
  persim:function(){var b=new B(),R=MP.rng(55),t;b.set(1);t=branchy(b,6.6,12,"#4d3a31",0);b.set(.4,.12,.35);t.forEach(function(p,i){for(var k=0;k<2;k++)b.add(sph(8),i%3?"#ff7a22":"#ff9433",p.x+(R()-.5)*.6,p.y-.2-R()*.35,p.z+(R()-.5)*.6,0,0,0,.17,.15,.17);});b.set(1);b.add(sph(10),"#f4f8ff",0,0,0,0,0,0,1,.3,1);return b.done();},
  jang:function(){var b=new B();b.set(1);b.add(box(),"#8d8f96",0,.12,0,0,0,0,3.8,.24,2.8);var pr=[[0,0],[.36,0],[.5,.18],[.56,.5],[.48,.85],[.34,1]].map(function(q){return new T.Vector2(q[0],q[1]);}),g=new T.LatheGeometry(pr,14);[[-1.2,-.5,1.05],[0,-.6,1.2],[1.2,-.5,1],[-.7,.55,.8],[.35,.6,.85],[1.35,.6,.7]].forEach(function(q,i){b.set(0,0,.35);b.add(g,i%2?"#6b3d2a":"#7a4a30",q[0],.24,q[1],0,0,0,q[2]*.95,q[2],q[2]*.95);b.set(1);b.add(cyl(.9,1,14),"#5a3324",q[0],.24+q[2]*1.03,q[1],0,0,0,q[2]*.44,.09,q[2]*.44);});return b.done();},
  stall:function(){var b=new B(),i;b.set(0);[[-2.2,-1.1],[2.2,-1.1],[-2.2,1.1],[2.2,1.1]].forEach(function(q){b.add(cyl(1,1,7),"#7a5540",q[0],1.4,q[1],0,0,0,.09,2.8,.09);});b.add(box(),"#8a6146",0,.95,.5,0,0,0,4.5,.14,1.4);b.add(box(),"#6d4a37",0,.45,.5,0,0,0,4.3,.86,1.2);for(i=0;i<10;i++){b.set(.55);b.add(box(),i%2?"#f3ead8":"#c8453b",-2.25+i*.5,3.05,0,.16,0,0,.5,.07,3);b.set(0);b.add(cyl(1,.6,4),i%2?"#f3ead8":"#c8453b",-2.25+i*.5,2.7,1.5,0,.785,0,.3,.34,.05);}
    b.set(0,0,.5);var R=MP.rng(3);for(i=0;i<16;i++)b.add(sph(7),["#ff8a34","#d9483b","#f2c14e","#7fb069"][i>>2],-1.9+(i%4)*.24+(i>>2)*1.04,1.12+R()*.08,.5+(i%3-1)*.24,0,0,0,.14);b.set(0,1.2);[-1.6,1.6].forEach(function(x){b.add(sph(10),"#ff9a3c",x,2.45,1.35,0,0,0,.22,.28,.22);});return b.done();},
  hanok1:function(){var b=new B();wallsH(b,10,6,2.7,0);giwa(b,10,6,3.1,2.4,1.2);return b.done();},hanok2:function(){var b=new B();wallsH(b,7,5,2.5,0);giwa(b,7,5,2.9,2.1,1.1);return b.done();},
  lantern:function(){var b=new B();b.set(0);b.add(cyl(1,1,5),"#3a2c26",0,-.1,0,0,0,0,.02,.22,.02);b.add(cyl(1,1,10),"#3a2c26",0,-.24,0,0,0,0,.2,.07,.2);b.set(0,1.5);b.add(sph(12),"#ff8b35",0,-.6,0,0,0,0,.36,.38,.36);b.set(0);b.add(cyl(1,1,10),"#3a2c26",0,-.96,0,0,0,0,.2,.07,.2);b.add(cyl(1,.4,6),"#d9483b",0,-1.12,0,0,0,0,.05,.26,.05);return b.done();},
  mill:function(){var b=new B(),i;b.set(.8);for(i=0;i<12;i++){var a=i/12*6.2832;b.add(box(),"#6d4a37",0,3.4+Math.sin(a)*2.8,Math.cos(a)*2.8,-a,0,0,1.2,.12,.9);[-.6,.6].forEach(function(x){b.add(box(),"#7a5540",x,3.4+Math.sin(a)*1.45,Math.cos(a)*1.45,-a,0,0,.1,.12,2.8);b.add(box(),"#7a5540",x,3.4+Math.sin(a+.26)*2.9,Math.cos(a+.26)*2.9,-a-.26+1.57,0,0,.12,.16,1.56);});}b.add(cyl(1,1,8),"#4d3a31",0,3.4,0,0,0,1.57,.18,3,.18);[-1.3,1.3].forEach(function(x){b.add(box(),"#5a4034",x,1.7,.9,-.28,0,0,.22,3.7,.22);b.add(box(),"#5a4034",x,1.7,-.9,.28,0,0,.22,3.7,.22);});return b.done();},
deadtree:function(){var b=new B(),R=MP.rng(77);b.set(.75);var t=branchy(b,8.6,21,"#6d5d55",.5);b.set(0);
    t.forEach(function(p,i){if(i%3===2)return;var r=.13+R()*.15;b.add(sph(8),"#f4f8ff",p.x,p.y+r*.15,p.z,0,R()*6,0,r*1.35,r*.7,r*1.15);});
    for(var i=0;i<5;i++){var w=i/5*6.28;b.set(.5);b.tube([new V3(0,.55,0),new V3(Math.cos(w)*.4,.16,Math.sin(w)*.4),new V3(Math.cos(w)*.85,-.12,Math.sin(w)*.85)],function(q){return .17*(1-q*.6);},"#6d5d55",5);}
    b.set(1);b.add(sph(12),"#f4f8ff",.1,-.05,0,0,0,0,1.0,.24,.9);return b.done();},
  boulder1:function(){var b=new B();b.set(1);rock(b,3,3,.42,"#7d8796",0,1.1,0,2.5,2.7,2.4);rock(b,2,9,.4,"#6f7988",1.7,.4,1,1.2,1,1.1);return b.done();},
  boulder2:function(){var b=new B();b.set(1);rock(b,3,14,.45,"#7a8494",0,1.8,0,3.9,4.8,3.5);rock(b,2,17,.4,"#6c7685",-2.8,.7,1.4,1.7,1.7,1.6);return b.done();},
  cairn:function(){var b=new B(),y=0;b.set(.8);[[.8,.3],[.66,.26],[.56,.24],[.42,.2],[.32,.17],[.2,.14]].forEach(function(q,i){rock(b,1,40+i,.2,["#7d8796","#8a8f9a","#6c7685"][i%3],(i%2-.5)*.1,y+q[1],0,q[0],q[1]*1.25,q[0]*.9,i);y+=q[1]*1.7;});return b.done();},
  sled:function(){var b=new B();b.set(.7);[-.7,.7].forEach(function(x){b.tube([new V3(x,.5,2),new V3(x,.16,1.6),new V3(x,.08,1),new V3(x,.08,-1.7)],.06,"#5a4034",6);[-1.2,0,1.1].forEach(function(z){b.add(box(),"#6d4a37",x,.3,z,0,0,0,.08,.42,.08);});});b.add(box(),"#8a6146",0,.52,-.1,0,0,0,1.7,.1,3.3);b.add(box(),"#a5754f",0,.88,-.6,0,.1,0,1.3,.62,1.1);b.add(box(),"#5f7d8c",.1,.8,.7,0,-.2,0,1.2,.46,.9);b.add(sph(8),"#b0563c",-.2,1.25,-.6,0,0,1.57,.22,.6,.22);return b.done();},
  basalt1:function(){return hexr(5.4,2.3,13,5);},basalt2:function(){return hexr(9.3,3.2,19,8);},
  maple:function(){return leafy("#c93a2b","#ee7a2e",7,7.6,6);},
  vent:function(){var b=new B(),i;b.set(.5);for(i=0;i<9;i++){var a=i/9*6.2832;rock(b,1,60+i,.35,i%2?"#5d4a48":"#6d5450",Math.cos(a)*1.25,.35,Math.sin(a)*1.25,.72,.75+(i%3)*.2,.7,a);}b.set(0,.55);b.add(cyl(1,1,14),"#ff7a3a",0,.42,0,0,0,0,.9,.1,.9);return b.done();},
  lifttower:function(){var b=new B();b.set(1);b.add(cyl(1,1.2,8),"#8d949f",0,.5,0,0,0,0,.6,1,.6);b.set(.4,0,.4);b.add(cyl(.8,1,12),"#3d6f9e",0,7,0,0,0,0,.36,14,.36);b.set(1,0,.4);b.add(box(),"#3d6f9e",0,13.7,0,0,0,0,6,.4,.4);[-2.6,2.6].forEach(function(x){b.add(box(),"#e0a63a",x,13.45,0,0,0,0,.28,.3,1.9);for(var i=-2;i<3;i++)b.add(cyl(1,1,10),"#2b3040",x,13.3,i*.4,0,0,1.57,.17,.14,.17);});return b.done();},
  chair:function(){var b=new B();b.set(0,0,.4);b.tube([new V3(0,0,0),new V3(0,-1.6,-.25),new V3(0,-2.1,-.3)],.05,"#4a5262",6);b.set(.8);b.add(box(),"#c8453b",0,-2.55,.15,0,0,0,2.2,.1,.6);b.add(box(),"#c8453b",0,-2.15,-.2,-.15,0,0,2.2,.6,.08);[-1.05,1.05].forEach(function(x){b.add(box(),"#4a5262",x,-2.3,0,0,0,0,.07,.9,.07);});return b.done();},
  chalet:function(){var b=new B(),i,s;b.set(0);for(i=0;i<9;i++)b.add(box(),i%2?"#8a5f41":"#7a5238",0,.45+i*.4,0,0,0,0,9,.38,7.4);b.set(1);b.add(box(),"#83878f",0,.1,0,0,0,0,9.6,.4,8);var h=4;for(s=-1;s<2;s+=2)b.add(box(),"#5e4231",s*2.65,h+1.45,0,0,0,-s*.66,6.8,.34,9.2);b.set(0);[3.7,-3.7].forEach(function(z){b.tri(new V3(-4.5,h-.1,z),new V3(4.5,h-.1,z),new V3(0,h+3.4,z),"#8a5f41",new V3(0,0,Math.sign(z)));b.tri(new V3(4.5,h-.1,z),new V3(-4.5,h-.1,z),new V3(0,h+3.4,z),"#8a5f41",new V3(0,0,Math.sign(z)));});
    b.set(0,1);[[-2.8,2],[2.8,2],[0,4.8]].forEach(function(q){b.add(box(),"#ffc06a",q[0],q[1],3.74,0,0,0,1.5,1.2,.06);b.add(box(),"#ffc06a",q[0],q[1],-3.74,0,0,0,1.5,1.2,.06);});b.set(0);[[-2.8,2],[2.8,2],[0,4.8]].forEach(function(q){b.add(box(),"#f3ead8",q[0],q[1],3.78,0,0,0,.1,1.2,.06);b.add(box(),"#f3ead8",q[0],q[1],3.78,0,0,0,1.5,.1,.06);b.add(box(),"#c8453b",q[0]-1,q[1],3.76,0,0,0,.4,1.3,.08);b.add(box(),"#c8453b",q[0]+1,q[1],3.76,0,0,0,.4,1.3,.08);});b.add(box(),"#5a3e2e",0,1.4,3.76,0,0,0,1.3,2.2,.1);b.set(1);b.add(box(),"#8e7468",2.6,h+3,-1.6,0,0,0,.9,2.4,.9);return b.done();},
  groomer:function(){var b=new B(),i;b.set(1,0,.4);b.add(box(),"#d8433a",0,1.35,-.4,0,0,0,2.6,.8,4.2);b.add(box(),"#d8433a",0,2.2,.6,0,0,0,2.3,1.2,1.9);b.set(0,.15,.1);b.add(box(),"#8fc4e6",0,2.3,1.58,-.12,0,0,2.1,.9,.06);[-1,1].forEach(function(s){b.set(0,0,.5);b.add(box(),"#2b2f3a",s*1.5,.6,-.2,0,0,0,.8,1.0,4.6);for(i=0;i<9;i++)b.add(box(),"#4a505e",s*1.5,.6,-2.3+i*.52,0,0,0,.86,1.06,.12);b.set(0,.15,.1);b.add(box(),"#8fc4e6",s*1.17,2.3,.6,0,0,0,.05,.8,1.4);});b.set(.7,0,.4);b.add(box(),"#e0a63a",0,.7,2.7,.2,0,0,3.9,1.2,.18);b.set(0,1);[-.8,.8].forEach(function(x){b.add(cyl(1,1,8),"#fff0c0",x,2.95,1.4,1.57,0,0,.13,.1,.13);});return b.done();},
  station:function(){var b=new B();b.set(1);b.add(box(),"#9aa4b2",0,2,0,0,0,0,7.6,4,6.4);b.add(box(),"#c8453b",0,4.05,0,0,0,0,8,.35,6.8);b.set(.9,0,.35);b.add(sph(20),"#e8edf5",-1.4,5,-.3,0,0,0,2.5,2.4,2.5);b.set(1);b.add(cyl(1,1,6),"#4a5262",2.8,6.6,-1.6,0,0,0,.09,5.4,.09);[0,1.2,2.2].forEach(function(y,i){b.add(box(),"#4a5262",2.8,6.4+y,-1.6,0,i,0,1.6-i*.4,.07,.07);});b.set(0,1);[-2.4,0,2.4].forEach(function(x){b.add(box(),"#ffd08a",x,2.5,3.23,0,0,0,1.2,.9,.06);});b.set(0);b.add(box(),"#5b6472",0,.9,3.25,0,0,0,1.1,1.9,.08);return b.done();},
  hut:function(){var b=new B(),i;b.set(.4);for(i=0;i<8;i++){b.add(box(),i%2?"#6d5a4c":"#5e4d41",-2.6+i*.75,1.5-(i>5?.5:0),2.2,0,0,(i%3-1)*.04,.7,3-(i>5?1:0),.12);b.add(box(),i%2?"#6d5a4c":"#5e4d41",-2.6+i*.75,1.5,-2.2,0,0,0,.7,3,.12);}for(i=0;i<6;i++)b.add(box(),i%2?"#6d5a4c":"#5e4d41",-2.95,1.5,-1.9+i*.76,0,0,0,.12,3,.7);b.set(1);b.add(box(),"#4d4038",-1,3.7,1.2,.55,0,.04,5.4,.16,3);b.add(box(),"#4d4038",0,3.7,-1.2,-.55,0,-.03,6.6,.16,3);return b.done();},
  bath:function(){var b=new B(),i;b.set(1);b.add(box(),"#7b6355",0,.2,0,0,0,0,8.4,.4,6.4);b.set(0);[-3.6,0,3.6].forEach(function(x){[-2.6,2.6].forEach(function(z){b.add(cyl(1,1,8),"#8a5a3a",x,1.9,z,0,0,0,.16,3.2,.16);});});b.add(box(),"#e6d6bb",0,1.7,-2.6,0,0,0,7.4,2.6,.1);for(i=0;i<5;i++){b.set(0,.2);b.add(box(),i%2?"#30557e":"#3b659a",-2.9+i*1.45,2.9,2.66,0,0,0,1.35,.9,.04);}b.set(0,1.2);[-3.6,3.6].forEach(function(x){b.add(sph(10),"#ff9a3c",x,2.6,3,0,0,0,.25,.32,.25);});giwa(b,8,5.6,3.5,1.5,.6);return b.done();},
  monkey:function(){var b=new B();b.set(0);b.add(sph(12),"#8a6a55",0,.3,0,0,0,0,.36,.42,.32);b.add(sph(14),"#94735c",0,.78,.03,0,0,0,.27,.26,.26);b.add(sph(10),"#e58a78",0,.75,.2,0,0,0,.17,.17,.11);[-.27,.27].forEach(function(x){b.add(sph(8),"#c97a68",x,.78,0,0,0,0,.05,.08,.06);});[-.07,.07].forEach(function(x){b.add(sph(6),"#22252e",x,.81,.305,0,0,0,.025);});b.set(1);b.add(box(),"#f3f6fb",0,1.03,.02,0,.2,0,.34,.09,.28);b.set(0);b.add(box(),"#4a86c0",0,1.03,.02,0,.2,0,.345,.03,.285);return b.done();},
  spout:function(){var b=new B();b.set(.6);b.add(cyl(1,1,8),"#6f8f4a",0,.6,-.5,0,0,0,.1,1.4,.1);b.add(cyl(1,1,8),"#86a658",0,1.25,.1,1.35,0,0,.09,1.8,.09);b.set(1);b.add(cyl(1,.9,12),"#83878f",0,.25,.75,0,0,0,.55,.5,.55);b.set(0,.1,.08);b.add(cyl(1,1,12),"#7fd0e0",0,.5,.75,0,0,0,.45,.03,.45);b.add(cyl(1,1,6),"#bfeaf2",0,.82,.95,0,0,0,.035,.7,.035);return b.done();}
};
function ice(H,W,n,sd){var b=new B(),R=MP.rng(sd*91+1),i;for(i=0;i<n;i++){var a=i*2.4,r=i?W*(.25+.5*Math.sqrt(i/n)):0,h=H*(i?.32+.5*R()*(1-i/n*.5):1),w=(i?.3:.42)*W*(.8+R()*.4),t=i?.16+R()*.22:.03;b.set(.35,.08,.16);
    var g=cyl(.52,1,6),q=cyl(0,.52,6);var ex=Math.cos(a)*r,ez=Math.sin(a)*r,rx=Math.sin(a)*t,rz=-Math.cos(a)*t,f=function(v,c){var k=v.y+.5;c.set("#4f9fd0").lerp(new T.Color("#d8f2fd"),k*.85+.1*((Math.round(v.x*9)&1)));};
    b.m.makeTranslation(ex,-.3,ez).multiply(new M4().makeRotationFromEuler(new T.Euler(rx,R()*3,rz)));b.add(flat(g),"#8fd0f0",0,h*.4,0,0,0,0,w,h*.8,w,f);b.add(flat(q),"#e6f8ff",0,h*.9,0,0,0,0,w,h*.2,w,function(v,c){c.set("#dff5fe");});}
  b.m.identity();b.set(1);b.add(sph(12),"#f4f8ff",0,0,0,0,0,0,W*.85,.6,W*.85);return b.done();}
function hexr(H,W,n,sd){var b=new B(),R=MP.rng(sd*91+1),i,g=flat(cyl(1,1,6));for(i=0;i<n;i++){var a=i*2.4,r=W*.92*Math.sqrt(i/n),h=H*(1-r/W*.72)*(.82+R()*.3),w=W*.27;b.set(1,0,.7);b.add(g,["#54484c","#614f50","#4a4147"][i%3],Math.cos(a)*r,h/2-.3,Math.sin(a)*r,(R()-.5)*.06,.5,(R()-.5)*.06,w,h,w,function(v,c){c.multiplyScalar(.75+.4*(v.y+.5));});}return b.done();}

/* ── 불러오기 ── */
var REG={},IMP={};
function fromGLB(k,g){   /* 재질별로 나눠 둠 */
  var out=[];g.scene.updateMatrixWorld(true);g.scene.traverse(function(o){if(!o.isMesh)return;var ge=o.geometry.clone();ge.applyMatrix4(o.matrixWorld);var m=o.material;m.metalness=Math.min(m.metalness,.3);if(m.map)m.map.anisotropy=4;out.push({ge:ge,mt:m});});REG[k]={parts:out,glb:1};
}
function part(k){if(REG[k])return REG[k];var f=MK[k];if(!f)return null;return REG[k]={parts:[{ge:f(),mt:MAT}]};}
/* 멀리서 볼 그림판: 실제 모양을 옆에서 한 장 찍어 십자 두 장에 붙임 */
function impostor(k,ren,lit){
  var key=k+lit.id;if(IMP[key])return IMP[key];var r=part(k),bb=new T.Box3();r.parts.forEach(function(p){p.ge.computeBoundingBox();bb.union(p.ge.boundingBox);});
  var w=Math.max(bb.max.x,-bb.min.x,bb.max.z,-bb.min.z)*2.02,h=bb.max.y-Math.max(-.5,bb.min.y),S=256,rt=new T.WebGLRenderTarget(S,S,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,samples:4}),sc=new T.Scene(),cm=new T.OrthographicCamera(-w/2,w/2,bb.max.y,bb.max.y-h,-50,50);rt.texture.colorSpace=T.NoColorSpace;
  r.parts.forEach(function(p){var o=new T.Mesh(p.ge,p.mt);sc.add(o);});sc.environment=lit.env;sc.environmentIntensity=lit.ei;var d=new T.DirectionalLight(lit.sun,lit.si*.75);d.position.set(.6,1.1,.9);sc.add(d,new T.HemisphereLight(lit.h1,lit.h2,lit.hi));
  var tm=ren.toneMapping,cc=new T.Color(),ca=ren.getClearAlpha();ren.getClearColor(cc);ren.toneMapping=T.NoToneMapping;ren.setClearColor(lit.h2,0);ren.setRenderTarget(rt);ren.clear();ren.render(sc,cm);ren.setRenderTarget(null);ren.setClearColor(cc,ca);ren.toneMapping=tm;
  var ge=new T.PlaneGeometry(w,h);ge.translate(0,bb.max.y-h/2,0);var g2=ge.clone();g2.rotateY(Math.PI/2);var pos=[],uv=[],nn=[];[ge,g2].forEach(function(g){var q=g.toNonIndexed();pos=pos.concat(Array.from(q.attributes.position.array));uv=uv.concat(Array.from(q.attributes.uv.array));});for(var i=0;i<pos.length/3;i++)nn.push(0,1,0);var G=new T.BufferGeometry();G.setAttribute("position",new T.Float32BufferAttribute(pos,3));G.setAttribute("uv",new T.Float32BufferAttribute(uv,2));G.setAttribute("normal",new T.Float32BufferAttribute(nn,3));
  return IMP[key]={ge:G,mt:new T.MeshBasicMaterial({map:rt.texture,alphaTest:.42,side:T.DoubleSide}),rt:rt};
}
function clearImp(){Object.keys(IMP).forEach(function(k){IMP[k].rt.dispose();IMP[k].ge.dispose();IMP[k].mt.dispose();delete IMP[k];});}
window.BDP={init:init,B:B,mat:mat,get MAT(){return MAT;},UN:UN,MK:MK,part:part,fromGLB:fromGLB,impostor:impostor,clearImp:clearImp,NZ:NZ,rock:rock,giwa:giwa,wallsH:wallsH,box:box,cyl:cyl,sph:sph,ico:ico,flat:flat,has:function(k){return !!(REG[k]&&REG[k].glb);}};
})();
