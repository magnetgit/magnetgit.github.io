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
    CM.m.material.uniforms.t.value=time;done(CM,n);CM.L.length=0;                        /* 꼬리는 날아가는 동안 장마다 새로 놓음 */
    age(CH,dt);A=CH.a.iP.array;F=CH.a.iR.array;C=CH.a.iC.array;S=CH.a.iS.array;n=0;
    for(i=0;i<CH.L.length;i++){q=CH.L[i];q.vy-=11*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.06){q.y=.06;q.vy*=-.32;q.vx*=.55;q.vz*=.55;q.w*=.5;}q.r+=q.w*dt;k=q.t/q.l;A[n*4]=q.x;A[n*4+1]=q.y;A[n*4+2]=q.z;A[n*4+3]=q.s*(k>.6?1-(k-.6)/.4:1);F[n*4]=q.kx;F[n*4+1]=q.ky;F[n*4+2]=q.kz;F[n*4+3]=q.r;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(CH,n);
    age(SP,dt);A=SP.a.iP.array;F=SP.a.iR.array;C=SP.a.iC.array;S=SP.a.iS.array;n=0;
    for(i=0;i<SP.L.length;i++){q=SP.L[i];if(q.t<0)continue;k=q.t/.2;var up=k<1?1-Math.pow(1-k,3)*Math.cos(k*4.7):1,dn=(q.l-q.t)/.35;if(dn<1)up*=dn*dn*(3-2*dn);A[n*4]=q.x;A[n*4+1]=-.03;A[n*4+2]=q.z;A[n*4+3]=q.s;F[n*4]=q.yaw;F[n*4+1]=0;F[n*4+2]=Math.max(.02,q.h*up);F[n*4+3]=q.tl;for(j=0;j<3;j++){C[n*3+j]=q.c[j];S[n*3+j]=q.sh[j];}n++;}
    done(SP,n);
    for(i=0;i<arcs.length;i++){var a=arcs[i];if(!a.on)continue;a.t+=dt;if(a.t>=a.l){a.on=0;a.m.visible=false;continue;}a.m.visible=true;var U=a.m.material.uniforms;U.h.value=Math.min(1,a.t/a.sw);U.k.value=Math.max(0,(a.t-a.sw)/(a.l-a.sw));U.t.value=a.t*3;}
  }
  function clear(){[FL,MK,CM,CH,SP].forEach(function(P){P.L.length=0;done(P,0);});arcs.forEach(function(a){a.on=0;a.m.visible=false;});}
  return {flip:flip,mark:mark,comet:comet,chip:chip,spire:spire,arc:arc,arcGeo:arcGeo,step:step,clear:clear,load:function(){return FL.L.length/FL.N;},count:function(){return [FL,MK,CM,CH,SP].map(function(P){return P.L.length;});}};
};
})();
