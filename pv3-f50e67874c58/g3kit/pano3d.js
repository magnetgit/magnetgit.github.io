/* 테마 3D 풍경(라운지 첫 화면 배경, 3D 요트 판 뒤 배경).
   요트 시절 2D 테마 그림(yacht/theme.js 의 장면)을 같은 구도·같은 요소로 3D 장면으로 다시 만든 것입니다.
   - 장면마다 하늘(그러데이션·해/달·별), 먼 산줄기, 대표 요소(화산·오두막·해적선 등)를 크게, 움직이는 것(연기·파도·용·썰매)을 둡니다.
   - 이 파일에 장면이 있는 테마만 3D 로 그리고, 없는 테마는 지금처럼 2D 그림(theme.js)을 씁니다: G3PANO.has(key).
   - 초당 30장 이하(게임 중에는 15장), 탭을 숨기면 멈춤, 움직임 줄이기를 켜면 한 장만. 번쩍이는 빛은 없고 빛은 천천히만 바뀝니다.
   - 휴대폰은 알갱이 수·해상도를 줄입니다.
   쓰는 법: import("…/g3kit/pano3d.js") 뒤 G3PANO.apply("volcano") → true(3D 로 그림) / false(장면 없음). G3PANO.apply("") 끄기.
   캔버스 id 는 2D 그림과 같은 "siteBg"(라운지·요트 CSS 가 그대로 먹음). */
import * as T from "three";

const MOB=Math.min(innerWidth,innerHeight)<600||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches;}catch(e){return false;}};
const ST={key:"",ren:null,cv:null,sc:null,cam:null,up:[],raf:0,last:0,t:0,rz:0};
const DPR=()=>Math.min(devicePixelRatio||1,MOB?1.25:1.5);

/* ───────── 작은 도구들 ───────── */
function rnd(seed){let s=seed>>>0;return(a,b)=>{s=(s*1664525+1013904223)>>>0;const v=s/4294967296;return a===undefined?v:a+v*(b-a);};}
function hash(x,y){const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);}
function vnoise(x,y){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  const a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;}
function fbm(x,y,o){let v=0,a=.5,f=1;for(let i=0;i<(o||4);i++){v+=a*vnoise(x*f,y*f);f*=2.03;a*=.5;}return v;}
const C=(h)=>new T.Color(h);
const lerp=(a,b,k)=>a+(b-a)*k;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

let TEX={};
function canvasTex(w,h,fn,key){if(key&&TEX[key])return TEX[key];const cv=document.createElement("canvas");cv.width=w;cv.height=h;fn(cv.getContext("2d"),w,h);
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;if(key)TEX[key]=t;return t;}
/* 부드러운 동그라미(빛·연기·알갱이) */
function softTex(){return canvasTex(64,64,(c,w)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.35,"rgba(255,255,255,.55)");g.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g;c.fillRect(0,0,64,64);},"soft");}
/* 뭉게구름·연기 덩어리 */
function puffTex(){return canvasTex(128,128,(c)=>{const R=rnd(9);for(let i=0;i<14;i++){const x=R(34,94),y=R(40,92),r=R(16,30);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(1,"rgba(255,255,255,0)");c.fillStyle=g;c.fillRect(0,0,128,128);}},"puff");}

function sprite(col,size,op,add,map){const m=new T.SpriteMaterial({map:map||softTex(),color:C(col),transparent:true,opacity:op==null?1:op,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,fog:false,toneMapped:!add});
  const s=new T.Sprite(m);s.scale.set(size,size,1);return s;}
function std(col,o){return new T.MeshStandardMaterial(Object.assign({color:C(col),roughness:.88,metalness:0,flatShading:true},o||{}));}

/* 여러 도형을 한 덩어리로(그리기 횟수 줄이기). parts: [geometry, color, matrix] */
function merge(parts){
  let n=0;const gs=parts.map(p=>{let g=p[0].index?p[0].toNonIndexed():p[0].clone();if(p[2])g.applyMatrix4(p[2]);n+=g.attributes.position.count;return g;});
  const pos=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  gs.forEach((g,i)=>{const a=g.attributes.position.array;pos.set(a,o*3);const c=C(parts[i][1]),cc=g.attributes.color;
    for(let k=0;k<g.attributes.position.count;k++){if(cc){col[(o+k)*3]=cc.getX(k);col[(o+k)*3+1]=cc.getY(k);col[(o+k)*3+2]=cc.getZ(k);}else{col[(o+k)*3]=c.r;col[(o+k)*3+1]=c.g;col[(o+k)*3+2]=c.b;}}
    o+=g.attributes.position.count;g.dispose();});
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("color",new T.BufferAttribute(col,3));g.computeVertexNormals();return g;}
const M4=()=>new T.Matrix4();
function mat(x,y,z,rx,ry,rz,sx,sy,sz){const m=new T.Matrix4();m.compose(new T.Vector3(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),new T.Vector3(sx==null?1:sx,sy==null?(sx==null?1:sx):sy,sz==null?(sx==null?1:sx):sz));return m;}

/* 하늘: 위·가운데·지평선 색, 해/달 빛 번짐 */
function sky(o){
  const u={top:{value:C(o.top)},mid:{value:C(o.mid)},hz:{value:C(o.hz)},low:{value:C(o.low||o.hz)},sd:{value:new T.Vector3().copy(o.sunDir||new T.Vector3(0,.2,-1)).normalize()},
    sc:{value:C(o.sunCol||"#000000")},gl:{value:o.glow||0},gp:{value:o.glowPow||8},disc:{value:o.disc||0},dc:{value:C(o.discCol||o.sunCol||"#ffffff")},hzw:{value:o.hzw||.16}};
  const m=new T.ShaderMaterial({uniforms:u,depthWrite:false,side:T.BackSide,fog:false,
    vertexShader:"varying vec3 vD;void main(){vD=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader:"uniform vec3 top,mid,hz,low,sd,sc,dc;uniform float gl,gp,disc,hzw;varying vec3 vD;void main(){vec3 d=normalize(vD);float y=d.y;"+
      "vec3 c=y>0.?mix(mix(hz,mid,smoothstep(0.,hzw,y)),top,smoothstep(hzw,.62,y)):mix(hz,low,smoothstep(0.,.08,-y));"+
      "float k=max(dot(d,sd),0.);c+=sc*pow(k,gp)*gl;c=mix(c,dc,disc>0.?smoothstep(1.-disc,1.-disc*.55,k):0.);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}"});
  const s=new T.Mesh(new T.SphereGeometry(900,48,24),m);s.renderOrder=-10;s.frustumCulled=false;return s;}

/* 별: 위쪽 하늘에만, 아주 천천히 반짝(깜빡이지 않음) */
function stars(n,seed,minY){const R=rnd(seed),p=new Float32Array(n*3),c=new Float32Array(n*3);
  for(let i=0;i<n;i++){const a=R(0,6.283),y=R(minY||.05,1),r=Math.sqrt(1-y*y);p[i*3]=Math.cos(a)*r*800;p[i*3+1]=y*800;p[i*3+2]=Math.sin(a)*r*800;const b=R(.35,1);c[i*3]=b;c[i*3+1]=b;c[i*3+2]=b*R(.9,1.1);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("color",new T.BufferAttribute(c,3));
  const m=new T.PointsMaterial({size:MOB?2.2:2.4,sizeAttenuation:false,vertexColors:true,map:softTex(),transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending});
  const s=new T.Points(g,m);s.renderOrder=-9;return s;}

/* 둥근 언덕·산(가운데가 높은 높이 그물). fh(r01,ang,x,z) → 높이, fc(y,slope,r01,x,z) → [r,g,b] */
function radial(R,NR,NS,fh,fc){
  const pos=[],col=[],idx=[];const tmp=new T.Color();
  for(let i=0;i<=NR;i++){const r=i/NR;for(let j=0;j<NS;j++){const a=j/NS*Math.PI*2,x=Math.cos(a)*r*R,z=Math.sin(a)*r*R,y=fh(r,a,x,z);pos.push(x,y,z);}}
  for(let i=0;i<NR;i++)for(let j=0;j<NS;j++){const a=i*NS+j,b=i*NS+(j+1)%NS,c=(i+1)*NS+j,d=(i+1)*NS+(j+1)%NS;idx.push(a,b,c,b,d,c);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const nr=g.attributes.normal;for(let k=0;k<pos.length/3;k++){const y=pos[k*3+1],sl=1-nr.getY(k),r=Math.floor(k/NS)/NR;const cc=fc(y,sl,r,pos[k*3],pos[k*3+2]);col.push(cc[0],cc[1],cc[2]);}
  g.setAttribute("color",new T.Float32BufferAttribute(col,3));return g;}
/* 먼 산줄기(가로로 긴 띠). 앞면만 보이므로 아주 가벼움 */
function ridge(o){const R=rnd(o.seed||1),N=o.n||90,W=o.w,pos=[],idx=[],col=[];const top=C(o.col),bot=C(o.col2||o.col);
  for(let i=0;i<=N;i++){const x=-W+2*W*i/N,k=fbm(i*.11*(o.f||1)+o.seed,3.1,4);const y=o.base+o.h*Math.pow(k,o.pow||1.6)*(o.env?o.env(i/N):1)+(o.jag?R(-1,1)*o.jag:0);
    pos.push(x,y,0,x,o.base-30,0);col.push(top.r,top.g,top.b,bot.r,bot.g,bot.b);if(i<N){const a=i*2;idx.push(a,a+1,a+2,a+2,a+1,a+3);}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);
  const m=new T.MeshBasicMaterial({vertexColors:true,fog:o.fog!==false});const me=new T.Mesh(g,m);me.position.z=o.z;return me;}

/* 떠다니는 알갱이(불티·눈·빗방울 아님). 매 장마다 step(p,dt) 로 움직임 */
function particles(n,o){const p=new Float32Array(n*3),c=new Float32Array(n*3),st=[];
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(p,3));g.setAttribute("color",new T.BufferAttribute(c,3));
  const m=new T.PointsMaterial({size:o.size,sizeAttenuation:o.att!==false,vertexColors:true,map:softTex(),transparent:true,opacity:o.op==null?1:o.op,depthWrite:false,fog:false,blending:o.add?T.AdditiveBlending:T.NormalBlending,toneMapped:!o.add});
  const pts=new T.Points(g,m);pts.frustumCulled=false;
  for(let i=0;i<n;i++){const s={i:i};o.spawn(s,true);st.push(s);}
  pts.userData.step=(t,dt)=>{for(const s of st){o.step(s,t,dt);if(s.dead){s.dead=false;o.spawn(s,false);}p[s.i*3]=s.x;p[s.i*3+1]=s.y;p[s.i*3+2]=s.z;const b=s.b==null?1:s.b;c[s.i*3]=s.r*b;c[s.i*3+1]=s.g*b;c[s.i*3+2]=s.bl*b;}
    g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;};
  pts.userData.step(0,0);return pts;}
function setRGB(s,hex){const c=C(hex);s.r=c.r;s.g=c.g;s.bl=c.b;}

/* 울퉁불퉁한 바위(꼭짓점이 같은 자리면 같은 만큼 밀어서 갈라지지 않게) */
function rock(seed){const g=new T.IcosahedronGeometry(1,1),pa=g.attributes.position;for(let k=0;k<pa.count;k++){const x=pa.getX(k),y=pa.getY(k),z=pa.getZ(k);const f=.75+.5*vnoise(x*1.7+seed*3.1,y*1.7+z*1.3);pa.setXYZ(k,x*f,y*f,z*f);}g.computeVertexNormals();return g;}
/* 바늘잎나무: 층층이 원뿔, 눈 얹기 */
function pineParts(parts,x,y,z,s,o){const lv=o.lv||4;parts.push([new T.CylinderGeometry(.12*s,.16*s,.9*s,6),o.trunk||"#3a2416",mat(x,y+.45*s,z)]);
  for(let k=0;k<lv;k++){const r=(1.25-k*.24)*s,h=(1.25-k*.12)*s,yy=y+(.7+k*.72)*s;
    parts.push([new T.ConeGeometry(r,h,8,1),k%2?o.c1:o.c2,mat(x,yy+h/2,z,0,k*.6)]);
    if(o.snow)parts.push([new T.ConeGeometry(r*.72,h*.42,8,1),o.snow,mat(x,yy+h*.62,z,0,k*.6+.2)]);}
  if(o.snow)parts.push([new T.ConeGeometry(.2*s,.45*s,8),o.snow,mat(x,y+(.7+lv*.72)*s+.55*s,z)]);}

/* ───────── 장면 공통 틀 ───────── */
function frame(aspect){
  /* 카메라 위치·보는 곳은 모든 장면이 같음. W(z): 그 깊이에서 화면 가로 반 폭 */
  const port=aspect<.9,fov=port?62:48,cz=16,cy=3;const th=Math.tan(fov*Math.PI/360);
  return {aspect,port,fov,cz,cy,W:z=>(cz-z)*th*aspect,H:z=>(cz-z)*th,mob:MOB,q:MOB?.5:1};
}

/* ───────── 장면 ───────── */
const P={};

/* 용의 화산: 붉은 밤하늘, 화구가 숨 쉬듯 빛나는 화산, 흘러내리는 용암 줄기, 기슭의 용암 호수, 불티, 연기, 화산 둘레를 도는 용 */
P.volcano=function(S,F,up){
  S.fog=new T.Fog(C("#2a0a0c"),120,620);
  S.add(sky({top:"#0b0306",mid:"#32090d",hz:"#8a2a12",low:"#2a0a08",sunDir:new T.Vector3(F.port?0:.25,.18,-1),sunCol:"#ff5a18",glow:.38,glowPow:12,hzw:.2}));
  S.add(stars(MOB?120:220,7,.35));
  S.add(new T.HemisphereLight(C("#ff9a6a"),C("#1a0606"),.55));
  const dl=new T.DirectionalLight(C("#ffb080"),.6);dl.position.set(-30,40,20);S.add(dl);
  /* 재 구름: 하늘에 낮게 깔린 어두운 덩어리, 아주 천천히 흐름 */
  const R=rnd(4242),ash=[];
  for(let i=0;i<(MOB?14:26);i++){const s=sprite("#1c0a0c",R(60,150),R(.35,.7),false,puffTex());s.position.set(R(-260,260),R(40,140),R(-420,-260));S.add(s);ash.push([s,R(.5,1.6)]);}
  up.push((t,dt)=>{for(const a of ash){a[0].position.x+=a[1]*dt;if(a[0].position.x>300)a[0].position.x=-300;}});
  /* 먼 산줄기 두 겹 */
  S.add(ridge({z:-560,w:900,base:-2,h:70,col:"#2c0d0f",col2:"#1a0607",seed:3,jag:1.5,fog:false}));
  S.add(ridge({z:-420,w:700,base:-2,h:34,col:"#1c0708",col2:"#120405",seed:8,jag:1,fog:false}));
  /* 화산 */
  const vz=-210,vx=F.port?0:F.W(vz)*.24,VR=F.port?80:100,VH=72,cr=.12;
  const vf=(r,a,x,z)=>{let h;if(r<cr)h=VH-9*(1-r/cr)*(1-r/cr);else h=VH*Math.pow(1-(r-cr)/(1-cr),1.35);
      const n=fbm(x*.06+9,z*.06,4);const gully=Math.pow(Math.abs(Math.sin(a*9+fbm(x*.03,z*.03)*3)),3);return Math.max(0,h+(n-.5)*9*(r>cr?1:.3)-gully*5*r*(1-r)*4+(fbm(x*.25,z*.25,2)-.5)*1.6);};
  /* 화산 위 (x,z) 자리의 높이(세계 좌표) */
  const vh=(X,Z)=>{const x=X-vx,z=Z-vz,r=Math.hypot(x,z)/VR;return vf(Math.min(r,1),Math.atan2(z,x),x,z)-1;};
  const g=radial(VR,MOB?30:46,MOB?72:120,vf,
    (y,sl,r,x,z)=>{const k=clamp(y/VH,0,1),n=fbm(x*.09,z*.09+y*.12,3),band=.5+.5*Math.sin(y*.55+n*4);const glow=Math.pow(k,5)*.5;const b=lerp(.55,1.15,n)*lerp(.85,1.1,band);
      return [(lerp(.09,.2,k)+glow)*b,(lerp(.035,.06,k)+glow*.3)*b,(lerp(.035,.055,k)+glow*.08)*b];});
  const vm=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}));vm.position.set(vx,-1,vz);S.add(vm);
  /* 화구 속 용암과 그 빛 */
  const lavaMat=new T.MeshBasicMaterial({color:C("#ff7a22"),toneMapped:false});
  const crater=new T.Mesh(new T.CircleGeometry(VR*cr*.86,32),lavaMat);crater.rotation.x=-Math.PI/2;crater.position.set(vx,VH-1-7.5,vz);S.add(crater);
  const cg1=sprite("#ff8a30",70,.55,true),cg2=sprite("#ffd080",26,.6,true);cg1.position.set(vx,VH+4,vz+2);cg2.position.set(vx,VH-2,vz+3);S.add(cg1,cg2);cg1.material.depthTest=cg2.material.depthTest=false;cg1.renderOrder=cg2.renderOrder=2;
  const big=sprite("#ff5a18",260,.22,true);big.position.set(vx,VH-10,vz-30);S.add(big);
  const pl=new T.PointLight(C("#ff7a2a"),60,0,1);pl.position.set(vx,VH+10,vz+10);S.add(pl);
  up.push((t)=>{const k=.8+.2*Math.sin(t*1.1);cg1.material.opacity=.5*k;cg2.material.opacity=.55*k;pl.intensity=60*k;big.material.opacity=.2+.04*Math.sin(t*.7);});
  /* 용암 줄기: 화구 가장자리에서 넘쳐 골을 따라 흘러내림. 비탈에 붙은 띠(가운데는 뜨겁고 밝게, 가장자리·아래쪽은 식어 검은 껍질),
     껍질 사이 갈라진 틈으로 빛이 비치고, 무늬가 천천히 아래로 흘러감. 기슭에서는 넓게 퍼져 호수로 들어가며 김이 오름 */
  const LV="uniform float t;varying vec2 vU;varying float vL;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}"+
    "float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.07+vec2(1.7,9.2);a*=.5;}return v;}";
  const lavaM=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,
    vertexShader:"attribute float aL;varying vec2 vU;varying float vL;void main(){vU=uv;vL=aL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:LV+"void main(){float x=abs(vU.x*2.-1.);float y=vU.y;"+
      /* 흐르는 무늬: 길이 방향으로 천천히 내려감, 가운데가 더 빨리 */
      "float sp=.22*(1.-x*x*.7);vec2 p=vec2(vU.x*2.6,y*.55-t*sp);float q=fb(p*vec2(1.,1.6));float r=fb(p*vec2(2.2,3.)+q*1.8+vec2(0.,-t*.05));"+
      /* 식는 정도: 가장자리·아래쪽·껍질 무늬 */
      "float cool=x*x*.85+vL*.62+(r-.5)*1.35+.04;float crust=smoothstep(.42,.56,cool);"+
      "vec3 hot=mix(vec3(1.,.88,.5),vec3(1.,.38,.05),smoothstep(-.1,.3,cool));hot=mix(hot,vec3(.7,.1,.02),smoothstep(.28,.46,cool));"+
      "float crack=1.-smoothstep(.0,.045,abs(fb(p*vec2(5.,6.)+q*3.)-.5));vec3 rock=vec3(.045,.02,.018)*(.7+.6*q)+vec3(1.,.3,.04)*crack*(1.-smoothstep(.6,1.,cool))*.95;"+
      "vec3 c=mix(hot*1.25,rock,crust);float a=1.-smoothstep(.82,1.,x+ (r-.5)*.25);c=c*c*1.15;"+
      "gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}"});
  const glowM=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,blending:T.AdditiveBlending,
    vertexShader:"attribute float aL;varying vec2 vU;varying float vL;void main(){vU=uv;vL=aL;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:LV+"void main(){float x=abs(vU.x*2.-1.);float a=pow(1.-x,2.)*(1.-vL*.55)*(.85+.15*sin(t*.8+vU.y*.3));gl_FragColor=vec4(vec3(1.,.32,.06)*a*.5,1.);}"});
  up.push(t=>{lavaM.uniforms.t.value=t;glowM.uniforms.t.value=t;});
  /* 비탈에 붙인 띠: 중심선 pts, 폭 ws. 가로로 6칸 나눠 각 칸 높이를 비탈에서 다시 읽음 */
  const strip=(pts,ws,lift,m,wm)=>{const NX=6,pos=[],uv=[],al=[],idx=[];let L=0;const tot=pts.length-1;
    for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[Math.min(tot,i+1)],o=pts[Math.max(0,i-1)];const dx=q.x-o.x,dz=q.z-o.z,dl=Math.hypot(dx,dz)||1;const sx=-dz/dl,sz=dx/dl;
      if(i)L+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z);const w=ws[i]*(wm||1);
      for(let j=0;j<=NX;j++){const f=j/NX*2-1,X=p.x+sx*f*w,Z=p.z+sz*f*w;pos.push(X,vh(X,Z)+lift*(1-Math.abs(f)*.6),Z);uv.push(j/NX,L*.12);al.push(i/tot);}}
    for(let i=0;i<tot;i++)for(let j=0;j<NX;j++){const a=i*(NX+1)+j,b=a+1,c=a+NX+1,d=c+1;idx.push(a,c,b,b,c,d);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("aL",new T.Float32BufferAttribute(al,1));g.setIndex(idx);
    const me=new T.Mesh(g,m);me.renderOrder=1;return me;};
  const steamAt=[];
  [[-.32,0],[.3,1],[-1.0,2],[.95,3],[.02,4]].forEach(([a0,ri])=>{if(MOB&&ri>2)return;
    /* 비탈을 따라 내려가는 길: 옆으로 조금씩 굽이치며, 낮은 쪽(골)으로 끌림 */
    const pts=[],ws=[];let a=a0+Math.PI*.5;const N=46;
    for(let k=0;k<=N;k++){const f=k/N,r=cr*.98+(1.02-cr)*Math.pow(f,.92);
      const x0=Math.cos(a)*r*VR,z0=Math.sin(a)*r*VR;const e=.012,hl=vh(vx+Math.cos(a-e)*r*VR,vz+Math.sin(a-e)*r*VR),hr=vh(vx+Math.cos(a+e)*r*VR,vz+Math.sin(a+e)*r*VR);
      a+=clamp((hl-hr)*.004,-.012,.012)+Math.sin(k*.45+ri*2.1)*.006;
      pts.push(new T.Vector3(vx+x0,0,vz+z0));ws.push((1.6+f*f*6.5+Math.sin(k*.7+ri)*.35*f)*(1+fbm(k*.2,ri,2)*.5));}
    S.add(strip(pts,ws,1.2,glowM,2.6));S.add(strip(pts,ws,1.5,lavaM,1));
    steamAt.push(pts[N]);});
  /* 용암이 호수에 닿는 자리: 김 */
  const stm=[];steamAt.forEach((p,i)=>{for(let k=0;k<4;k++){const s=sprite("#d8b0a0",6,.3,false,puffTex());S.add(s);stm.push({s,p,k:(k/4+i*.13)%1});}});
  up.push(t=>{for(const m of stm){const k=(m.k+t*.07)%1;m.s.position.set(m.p.x+k*8,vh(m.p.x,m.p.z)+1+k*22,m.p.z);const z=6+k*22;m.s.scale.set(z,z,1);m.s.material.opacity=(1-k)*.28*Math.min(1,k*6);}});
  /* 연기: 화구에서 올라와 바람에 눕는 덩어리 */
  const smoke=[];const SN=MOB?10:18;
  for(let i=0;i<SN;i++){const s=sprite("#2a1618",20,.5,false,puffTex());S.add(s);smoke.push({s,k:i/SN,o:R(-1,1),sz:R(.8,1.3)});}
  up.push((t,dt)=>{for(const m of smoke){const k=(m.k+t*.028)%1;const sz=(14+k*90)*m.sz;m.s.position.set(vx+m.o*4+k*k*90,VH+4+k*120+sz*.3,vz+2-k*20);m.s.material.depthTest=false;m.s.renderOrder=1;m.s.scale.set(sz,sz,1);m.s.material.opacity=(1-k)*.55*Math.min(1,k*8);m.s.material.rotation=m.o+k*.8;}});
  /* 불티: 화구와 호수에서 피어오름 */
  const lz=-30;
  S.add(particles(MOB?70:150,{size:MOB?.7:.8,add:true,spawn(s,first){const rim=Math.random()<.55;s.rim=rim;
      if(rim){s.x=vx+R(-6,6);s.y=VH-2+(first?R(0,60):0);s.z=vz+R(-4,4);s.vy=R(6,20);}else{s.x=R(-F.W(lz),F.W(lz));s.y=.3+(first?R(0,12):0);s.z=lz+R(-14,14);s.vy=R(1.5,4);}
      s.l=s.m=R(2,5);s.ph=R(0,6);s.r=1;s.g=.55;s.bl=.2;},
    step(s,t,dt){s.l-=dt;if(s.l<=0){s.dead=true;return;}s.y+=s.vy*dt;s.x+=(Math.sin(t*1.8+s.ph)*(s.rim?3:.8)+(s.rim?5:.6))*dt;const a=Math.min(1,s.l/s.m*1.6);s.b=a;s.g=.4+.35*a;}}));
  /* 용암 호수(앞쪽 넓게): 굳은 껍질 사이로 천천히 흐르는 빛 */
  const lake=new T.Mesh(new T.PlaneGeometry(F.W(-110)*2.6,125,1,1),new T.ShaderMaterial({uniforms:{t:{value:0}},
    vertexShader:"varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform float t;varying vec2 vU;varying vec3 vW;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}"+
      "float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.1;a*=.5;}return v;}void main(){vec2 p=vW.xz*vec2(.14,.2);float q=fb(p+vec2(t*.03,t*.012));float r=fb(p*1.7+q*2.2-vec2(t*.02,0.));"+
      "float crust=smoothstep(.33,.43,r)*(.75+.25*smoothstep(.3,.7,q));vec3 hot=mix(vec3(1.,.72,.3),vec3(.9,.22,.04),smoothstep(.2,.36,r));vec3 c=mix(hot*.95,vec3(.05,.018,.015)+vec3(.12,.03,0.)*(1.-smoothstep(.46,.6,r)),crust);float far=smoothstep(-40.,-112.,vW.z);c=mix(c,vec3(.03,.01,.01)+hot*.15*(1.-crust),far*.85);c=c*c*1.1;"+
      "gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}"}));
  lake.rotation.x=-Math.PI/2;lake.position.set(0,0,-52);S.add(lake);up.push(t=>{lake.material.uniforms.t.value=t;});
  /* 화산 기슭과 호수 사이의 검은 땅, 앞쪽 바위 */
  const gr=new T.Mesh(new T.PlaneGeometry(1400,400,1,1),new T.MeshStandardMaterial({color:C("#140606"),roughness:1}));gr.rotation.x=-Math.PI/2;gr.position.set(0,-.4,-284);S.add(gr);
  const rp=[];for(let i=0;i<(MOB?16:30);i++){const side=i%2?1:-1,z=R(-40,0),x=side*R(F.W(z)*.55,F.W(z)*1.1),s=R(.5,1.8)*(z>-8?1.2:1);
    const geo=rock(i);
    rp.push([geo,i%3?"#120607":"#1e0b0b",mat(x,s*.2,z,0,R(0,3),0,s,s*R(.5,.9),s)]);}
  const rocks=new T.Mesh(merge(rp),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true,emissive:C("#3a0a02"),emissiveIntensity:.25}));S.add(rocks);
  const lakeL=new T.PointLight(C("#ff6a1a"),300,70,1.6);lakeL.position.set(0,6,lz);S.add(lakeL);
  /* 용: 화산 둘레를 크게 돌며 가끔 화구 빛 앞을 지나감 */
  const dr=dragon();dr.g.scale.setScalar(2.2);S.add(dr.g);const orx=F.port?50:VR*.9,orz=60;
  up.push((t,dt)=>{const a=t*.11+1.2,x=vx+Math.cos(a)*orx,z=vz+20+Math.sin(a)*orz,y=VH*.72+Math.sin(t*.37)*6;
    dr.g.position.set(x,y,z);dr.g.rotation.set(0,Math.atan2(-Math.sin(a)*orx,Math.cos(a)*orz),.22);dr.flap(t);});
};

/* 3D 용(검은 그림자 + 배 쪽은 용암 빛을 받은 붉은 기운). 날개 펄럭임 */
function dragon(){
  const g=new T.Group(),bm=std("#120708",{emissive:C("#3a0c04"),emissiveIntensity:.5,flatShading:true});
  const parts=[];
  /* 몸통·목·머리·꼬리: 이어진 타원 덩어리 */
  const chain=[[0,0,0,1.6],[0,.2,1.6,1.35],[0,.5,3,1],[0,.9,4.2,.75],[0,1.3,5.2,.6],[0,1.5,6.1,.55],[0,.1,-1.7,1.25],[0,0,-3.2,.95],[0,-.1,-4.6,.7],[0,-.1,-6,.5],[0,0,-7.3,.36],[0,.1,-8.5,.25],[0,.2,-9.6,.16]];
  chain.forEach(c=>parts.push([new T.SphereGeometry(c[3],10,8),"#120708",mat(c[0],c[1],c[2],0,0,0,1,.8,1.25)]));
  /* 머리: 주둥이와 뿔 */
  parts.push([new T.ConeGeometry(.45,1.6,6),"#120708",mat(0,1.45,7.1,Math.PI/2,0,0)]);
  parts.push([new T.ConeGeometry(.14,1,5),"#1e0c0a",mat(.3,2.05,5.8,-.9,0,-.3)]);parts.push([new T.ConeGeometry(.14,1,5),"#1e0c0a",mat(-.3,2.05,5.8,-.9,0,.3)]);
  /* 등 가시 */
  for(let i=0;i<9;i++){parts.push([new T.ConeGeometry(.16,.6-i*.04,4),"#1e0c0a",mat(0,.9+.1*Math.cos(i),3.4-i*1.35,-.4,0,0)]);}
  /* 꼬리 끝 지느러미, 다리 */
  parts.push([new T.ConeGeometry(.5,1.1,3),"#120708",mat(0,.2,-10.2,-Math.PI/2,0,0,1,1,.3)]);
  [[.9,-.9,1.2],[-.9,-.9,1.2],[.8,-.9,-1.6],[-.8,-.9,-1.6]].forEach(l=>parts.push([new T.CylinderGeometry(.22,.12,1.5,5),"#120708",mat(l[0],l[1],l[2],.7,0,0)]));
  g.add(new T.Mesh(merge(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true,emissive:C("#3a0c04"),emissiveIntensity:.6})));
  /* 눈: 작고 은은한 주황 빛 */
  [.32,-.32].forEach(x=>{const e=sprite("#ffb040",.9,.85,true);e.position.set(x,1.7,6.4);g.add(e);});
  /* 날개: 어깨에서 펴지는 막 + 뼈대 */
  const wm=new T.MeshStandardMaterial({color:C("#1a0a0b"),roughness:.7,side:T.DoubleSide,flatShading:true,emissive:C("#4a1206"),emissiveIntensity:.45,transparent:true,opacity:.97});
  const wings=[];
  [1,-1].forEach(sd=>{const pv=new T.Group();pv.position.set(sd*.9,.7,1.2);g.add(pv);
    const tip=[[3.4,1.2,-.6],[7.6,.6,-1.2],[6.6,0,-3.6],[5,0,-5.4],[2.8,0,-5.8],[0,0,-3.2]];
    const pos=[];for(let i=0;i<tip.length-1;i++){pos.push(0,0,0,sd*tip[i][0],tip[i][1],tip[i][2],sd*tip[i+1][0],tip[i+1][1],tip[i+1][2]);}
    /* 막이 뼈 사이에서 살짝 처지도록 가운데 점 추가 */
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
    pv.add(new T.Mesh(geo,wm));
    const bones=[];const tv=i=>i<0?new T.Vector3():new T.Vector3(sd*tip[i][0],tip[i][1],tip[i][2]);
    [[-1,0],[0,1],[0,2],[0,3],[0,4]].forEach(([a,b])=>{const pA=tv(a),pB=tv(b);
      const d=pB.clone().sub(pA),L=d.length();const cy=new T.CylinderGeometry(.09,.16,L,5);cy.translate(0,L/2,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
      bones.push([cy,"#0e0506",new T.Matrix4().compose(pA,q,new T.Vector3(1,1,1))]);});
    pv.add(new T.Mesh(merge(bones),bm));
    wings.push([pv,sd]);});
  g.scale.setScalar(1.25);
  return {g,flap(t){const f=Math.sin(t*2.6);wings.forEach(([w,sd])=>{w.rotation.z=sd*(f*.65+.15);w.rotation.x=-.1+f*.08;});g.position.y+=f*-.6;}};
}

/* 겨울 눈밤: 남색 밤하늘·별·오로라, 초승달, 눈 덮인 봉우리, 눈 쌓인 전나무 숲, 불 켜진 통나무 오두막(굴뚝 연기), 눈사람, 가로등, 내리는 눈, 가끔 하늘을 지나가는 산타 썰매 */
P.winter=function(S,F,up){
  S.fog=new T.Fog(C("#3a5688"),80,560);
  const moonDir=new T.Vector3(F.port?-.25:-.55,.42,-1).normalize();
  S.add(sky({top:"#050b22",mid:"#183062",hz:"#5a7cb0",low:"#7d97c2",sunDir:moonDir,sunCol:"#fff4d8",glow:.35,glowPow:500,hzw:.22}));
  S.add(stars(MOB?260:520,53,.12));
  /* 초승달 */
  const moonT=canvasTex(128,128,(c)=>{c.fillStyle="#fffbe6";c.beginPath();c.arc(64,64,52,0,7);c.fill();c.globalCompositeOperation="destination-out";c.beginPath();c.arc(86,50,48,0,7);c.fill();},"moon_c");
  const moon=sprite("#ffffff",34,1,false,moonT);moon.material.toneMapped=false;moon.position.copy(moonDir).multiplyScalar(600);S.add(moon);
  const mg=sprite("#fff2c8",90,.08,true);mg.position.copy(moonDir).multiplyScalar(590);S.add(mg);
  /* 오로라: 하늘에 걸린 초록빛 천, 천천히 일렁임 */
  const auM=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
    vertexShader:"uniform float t;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*.012+t*.25)*40.+sin(p.x*.031-t*.17)*16.;p.y+=sin(p.x*.02+t*.2)*8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
    fragmentShader:"uniform float t;varying vec2 vU;void main(){float a=smoothstep(0.,.35,vU.y)*(1.-smoothstep(.45,1.,vU.y));float s=.55+.45*sin(vU.x*40.+t*.3)*sin(vU.x*13.-t*.2);a*=s*smoothstep(0.,.15,vU.x)*smoothstep(1.,.85,vU.x);"+
      "vec3 c=mix(vec3(.25,1.,.62),vec3(.45,.7,1.),vU.y);gl_FragColor=vec4(c*a*.32,1.);}"});
  const au=new T.Mesh(new T.PlaneGeometry(900,120,120,1),auM);au.position.set(60,170,-520);au.rotation.x=.25;S.add(au);up.push(t=>{auM.uniforms.t.value=t;});
  S.add(new T.HemisphereLight(C("#9fb8ff"),C("#e8f0ff"),.75));
  const dl=new T.DirectionalLight(C("#dfe6ff"),.75);dl.position.copy(moonDir).multiplyScalar(100);S.add(dl);
  /* 눈 덮인 봉우리(멀리) */
  const R=rnd(53);const peak=(x,z,r,h,seed)=>{const g=radial(r,18,48,(rr,a,px,pz)=>Math.max(0,h*Math.pow(1-rr,1.25)+(fbm(px*.03+seed,pz*.03,4)-.5)*h*.35*(1-rr)),
      (y,sl)=>{const snow=y>h*.42-sl*h*.4;return snow?[.9,.94,1]:[.2,.28,.46];});const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}));m.position.set(x,-2,z);S.add(m);};
  const PZ=-380;[[-.95,.9,130],[-.45,1.15,110],[.05,.85,150],[.55,1.2,120],[1.05,.95,140],[-1.5,.8,120],[1.6,.8,120]].forEach((p,i)=>peak(F.W(PZ)*p[0],PZ-R(0,60),p[2],p[1]*95,i*7.3));
  /* 눈밭: 낮은 언덕이 겹친 땅 */
  const gg=new T.PlaneGeometry(1200,560,MOB?80:140,MOB?40:70);gg.rotateX(-Math.PI/2);const pa=gg.attributes.position,gc=[];
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i)-200;const y=(fbm(x*.012,z*.012,4)-.45)*10*clamp((-z-20)/80,0,1)+(fbm(x*.08,z*.08,2)-.5)*.6;pa.setY(i,y);
    const k=.92+fbm(x*.1,z*.1,2)*.08;gc.push(.86*k,.9*k,1*k);}
  gg.setAttribute("color",new T.Float32BufferAttribute(gc,3));gg.computeVertexNormals();
  const ground=new T.Mesh(gg,new T.MeshStandardMaterial({vertexColors:true,roughness:.95}));ground.position.z=-200;S.add(ground);
  const gy=(x,z)=>(fbm(x*.012,z*.012,4)-.45)*10*clamp((-z-20)/80,0,1);
  /* 오두막 자리 */
  const cz=-52,cx=F.port?F.W(cz)*.25:F.W(cz)*.4;
  /* 전나무 숲: 뒤쪽 줄은 빽빽이, 앞쪽은 띄엄띄엄 */
  const tp=[],pc={c1:"#1d4038",c2:"#17352f",snow:"#f2f7ff"};
  const NT=MOB?70:150;for(let i=0;i<NT;i++){const z=R(-200,-30),x=R(-F.W(z)*1.15,F.W(z)*1.15);if(Math.abs(x-cx)<26&&Math.abs(z-cz)<20)continue;if(z>-60&&Math.abs(x)<F.W(z)*.3)continue;
    pineParts(tp,x,gy(x,z)-.2,z,R(2.4,5.2),pc);}
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true})));
  /* 통나무 오두막 */
  const cab=new T.Group();cab.position.set(cx,gy(cx,cz),cz);cab.rotation.y=F.port?-.35:-.55;cab.scale.setScalar(1.6);S.add(cab);
  const cp=[],W=8,D=6,Hh=4.2;
  for(let k=0;k<7;k++){const y=.3+k*.6;cp.push([new T.CylinderGeometry(.32,.32,W+.8,8),k%2?"#6b4226":"#5e3a20",mat(0,y,D/2,0,0,Math.PI/2)]);cp.push([new T.CylinderGeometry(.32,.32,W+.8,8),k%2?"#6b4226":"#5e3a20",mat(0,y,-D/2,0,0,Math.PI/2)]);
    cp.push([new T.CylinderGeometry(.32,.32,D+.8,8),k%2?"#5e3a20":"#6b4226",mat(W/2,y+.3,0,Math.PI/2,0,0)]);cp.push([new T.CylinderGeometry(.32,.32,D+.8,8),k%2?"#5e3a20":"#6b4226",mat(-W/2,y+.3,0,Math.PI/2,0,0)]);}
  cp.push([new T.BoxGeometry(W-.2,Hh,D-.2),"#4a2c18",mat(0,Hh/2,0)]);
  /* 박공 벽 + 지붕(두 장) + 지붕 위 눈 */
  const gab=new T.Shape();gab.moveTo(-W/2,0);gab.lineTo(W/2,0);gab.lineTo(0,2.8);gab.lineTo(-W/2,0);const gabG=new T.ExtrudeGeometry(gab,{depth:D-.4,bevelEnabled:false});gabG.translate(0,0,-(D-.4)/2);
  cp.push([gabG,"#5a3820",mat(0,Hh,0)]);
  const rl=Math.hypot(W/2+.9,3.2);[1,-1].forEach(s=>{cp.push([new T.BoxGeometry(rl,.35,D+1.6),"#3a2414",mat(s*(W/4+.2),Hh+1.45,0,0,0,-s*Math.atan2(3.2,W/2+.9))]);
    cp.push([new T.BoxGeometry(rl+.3,.55,D+1.9),"#f4f8ff",mat(s*(W/4+.12),Hh+1.82,0,0,0,-s*Math.atan2(3.2,W/2+.9))]);});
  /* 굴뚝, 문, 창틀, 문 화환 */
  cp.push([new T.BoxGeometry(1.1,3.4,1.1),"#6e6258",mat(W/4+.6,Hh+2.6,-1)]);cp.push([new T.BoxGeometry(1.5,.45,1.5),"#f4f8ff",mat(W/4+.6,Hh+4.4,-1)]);
  cp.push([new T.BoxGeometry(1.5,2.7,.2),"#2e1a0c",mat(1.6,1.35,D/2+.36)]);
  cp.push([new T.TorusGeometry(.42,.14,6,14),"#1f7a3a",mat(1.6,2.1,D/2+.5)]);cp.push([new T.SphereGeometry(.14,6,5),"#e3263e",mat(1.6,1.68,D/2+.55)]);
  [[-2.2,2.1],[-.3,2.1]].forEach(([x,y])=>{cp.push([new T.BoxGeometry(1.7,1.7,.15),"#3a2010",mat(x,y,D/2+.34)]);});
  cp.push([new T.BoxGeometry(1.7,1.5,.15),"#3a2010",mat(-W/2-.34,2.1,0,0,Math.PI/2)]);
  /* 눈 더미 */
  cp.push([new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),"#f4f8ff",mat(-3.6,0,D/2+.6,0,0,0,2.2,.6,1)]);cp.push([new T.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2),"#f4f8ff",mat(4,0,D/2+.2,0,0,0,1.6,.5,1.2)]);
  cab.add(new T.Mesh(merge(cp),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true})));
  /* 따뜻한 창문 빛 */
  const winM=new T.MeshBasicMaterial({color:C("#ffcf70"),toneMapped:false});
  [[-2.2,2.1,D/2+.43,0],[-.3,2.1,D/2+.43,0],[-W/2-.43,2.1,0,Math.PI/2]].forEach(w=>{const m=new T.Mesh(new T.PlaneGeometry(1.35,1.2),winM);m.position.set(w[0],w[1],w[2]);m.rotation.y=w[3]?-Math.PI/2:0;cab.add(m);
    const bar=new T.Mesh(new T.BoxGeometry(1.35,.09,.05),new T.MeshBasicMaterial({color:C("#3a2010")}));bar.position.set(w[0],w[1],w[2]+(w[3]?0:.03));bar.rotation.y=m.rotation.y;cab.add(bar);});
  const cl=new T.PointLight(C("#ffb860"),160,30,1.5);cl.position.set(-1,2.2,D/2+3);cab.add(cl);
  const cgw=sprite("#ffc070",14,.28,true);cgw.position.set(-1.2,2,D/2+1.2);cab.add(cgw);
  up.push(t=>{const k=.92+.08*Math.sin(t*.9)*Math.sin(t*.37+1);winM.color.setRGB(1*k,.81*k,.44*k);cl.intensity=160*k;});
  /* 굴뚝 연기 */
  const sm=[];for(let i=0;i<10;i++){const s=sprite("#c8d2e6",2,.4,false,puffTex());cab.add(s);sm.push({s,k:i/10,o:R(-1,1)});}
  up.push(t=>{for(const m of sm){const k=(m.k+t*.05)%1;m.s.position.set(W/4+.6+k*k*7+m.o*.3,Hh+4.8+k*12,-1);const z=1.4+k*6;m.s.scale.set(z,z,1);m.s.material.opacity=(1-k)*.45*Math.min(1,k*6);}});
  /* 눈사람 */
  const sx=F.port?-F.W(-24)*.4:-F.W(-24)*.08,szz=-24,sp=[];
  [[.95,1.1],[.7,2.55],[.5,3.6]].forEach(([r,y])=>sp.push([new T.SphereGeometry(r,14,10),"#f6f9ff",mat(0,y,0)]));
  sp.push([new T.CylinderGeometry(.38,.38,.6,12),"#1a1a22",mat(0,4.35,0)]);sp.push([new T.CylinderGeometry(.62,.62,.07,14),"#1a1a22",mat(0,4.06,0)]);
  sp.push([new T.ConeGeometry(.08,.55,6),"#f08a1e",mat(0,3.62,.65,Math.PI/2,0,0)]);
  sp.push([new T.TorusGeometry(.52,.13,6,14),"#d8263c",mat(0,3.12,0,Math.PI/2,0,0)]);sp.push([new T.BoxGeometry(.24,.8,.08),"#d8263c",mat(.25,2.7,.55,.2,0,.2)]);
  [[-.17,3.75,.45],[.17,3.75,.45],[0,2.85,.68],[0,2.5,.7],[0,1.7,.95]].forEach(p=>sp.push([new T.SphereGeometry(.07,5,4),"#1a1a22",mat(p[0],p[1],p[2])]));
  [1,-1].forEach(s=>{sp.push([new T.CylinderGeometry(.04,.05,1.5,4),"#4a2c18",mat(s*1.2,2.85,0,0,0,s*1.05)]);sp.push([new T.CylinderGeometry(.03,.04,.45,4),"#4a2c18",mat(s*1.6,3.25,0,0,0,s*.2)]);});
  const snm=new T.Mesh(merge(sp),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:false}));snm.position.set(sx,gy(sx,szz)-.1,szz);snm.rotation.y=.3;snm.scale.setScalar(1.5);S.add(snm);
  /* 앞쪽: 눈 얹힌 나무 울타리, 가장자리의 가까운 전나무, 눈 언덕 */
  const fp=[];const fz=-20,fw=F.W(fz);for(let i=0;i<14;i++){const x=-fw*1.05+i*fw*.16;if(x>-fw*.2)break;const y=gy(x,fz);fp.push([new T.BoxGeometry(.28,1.8,.28),"#6b4a2e",mat(x,y+.8,fz+i*.25)]);fp.push([new T.BoxGeometry(.4,.18,.4),"#f4f8ff",mat(x,y+1.78,fz+i*.25)]);
    if(i)[.5,1.25].forEach(h=>{fp.push([new T.BoxGeometry(fw*.16,.16,.12),"#7a5636",mat(x-fw*.08,y+h,fz+i*.25-.12,0,-Math.atan2(.25,fw*.16),0)]);});fp.push([new T.BoxGeometry(fw*.16,.1,.2),"#f4f8ff",mat(x-fw*.08,y+1.36,fz+i*.25-.12,0,-Math.atan2(.25,fw*.16),0)]);}
  const npn=[];[[1.05,-26,6.5],[.82,-34,5.5],[-1.1,-30,6],[1.25,-44,7]].forEach(([fx,z,sc])=>{const x=F.W(z)*fx;pineParts(npn,x,gy(x,z)-.3,z,sc,pc);});
  [[-.3,-14,4],[.4,-16,5],[-.75,-12,3.5]].forEach(([fx,z,r])=>npn.push([new T.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),"#eef4ff",mat(F.W(z)*fx,-.2,z,0,0,0,r,.35*r/2.5,r*.5)]));
  S.add(new T.Mesh(merge(fp.concat(npn)),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true})));
  /* 가로등 둘(따뜻한 빛) */
  [[-.55,-34],[.15,-70]].forEach(([fx,z],i)=>{const x=F.W(z)*fx*(F.port?.6:1);const lp=[];lp.push([new T.CylinderGeometry(.12,.16,5,6),"#1e2230",mat(0,2.5,0)]);lp.push([new T.BoxGeometry(.7,.8,.7),"#1e2230",mat(0,5.3,0)]);lp.push([new T.ConeGeometry(.6,.4,4),"#f4f8ff",mat(0,5.9,0,0,Math.PI/4)]);
    const m=new T.Mesh(merge(lp),std("#ffffff",{vertexColors:true}));m.position.set(x,gy(x,z),z);S.add(m);
    const gl=sprite("#ffd890",6,.75,true);gl.position.set(x,gy(x,z)+5.3,z);S.add(gl);const l=new T.PointLight(C("#ffcf80"),60,18,1.6);l.position.set(x,gy(x,z)+5,z);S.add(l);});
  /* 내리는 눈 */
  S.add(particles(MOB?260:600,{size:MOB?.35:.32,op:.95,spawn(s,f){s.z=R(-90,-4);const w=F.W(s.z);s.x=R(-w,w);s.y=f?R(-1,F.H(s.z)*2+4):F.H(s.z)*2+6;s.v=R(1.2,2.6);s.ph=R(0,6);s.r=1;s.g=1;s.bl=1;},
    step(s,t,dt){s.y-=s.v*dt;s.x+=Math.sin(t*.7+s.ph)*.6*dt;if(s.y<gy(s.x,s.z)-.5)s.dead=true;}}));
  /* 산타 썰매: 30초쯤마다 달 쪽 하늘을 가로지름 */
  const sl=sleigh();S.add(sl.g);const PER=32;
  up.push((t,dt)=>{const k=((t+6)%PER)/12;sl.g.visible=k<1&&!RM();if(!sl.g.visible)return;const z=-260,w=F.W(z)*1.25;sl.g.position.set(lerp(-w,w,k),F.H(z)*1.25+Math.sin(k*6)*6+(F.port?10:0),z);sl.g.rotation.set(0,Math.PI/2,Math.sin(k*6)*.06);sl.run(t);});
};
function sleigh(){const g=new T.Group(),p=[];
  /* 썰매: 붉은 몸, 금색 테, 활대 */
  p.push([new T.BoxGeometry(2.4,1.1,1.6),"#b81e2a",mat(0,.9,0)]);p.push([new T.BoxGeometry(.6,1.6,1.6),"#b81e2a",mat(-1.1,1.3,0)]);
  p.push([new T.BoxGeometry(2.6,.12,1.7),"#e3b54a",mat(0,1.5,0)]);
  [.7,-.7].forEach(z=>{p.push([new T.TorusGeometry(.45,.07,5,10,Math.PI),"#e3b54a",mat(1.4,.3,z,0,0,-Math.PI/2)]);p.push([new T.BoxGeometry(3,.08,.08),"#e3b54a",mat(0,-.15,z)]);});
  /* 산타: 붉은 옷·흰 수염 */
  p.push([new T.SphereGeometry(.5,8,6),"#c8202c",mat(-.4,1.9,0)]);p.push([new T.SphereGeometry(.28,8,6),"#f2c8a8",mat(-.25,2.5,0)]);p.push([new T.SphereGeometry(.26,8,6),"#ffffff",mat(-.1,2.35,0)]);
  p.push([new T.ConeGeometry(.28,.5,8),"#c8202c",mat(-.3,2.85,0,0,0,.3)]);p.push([new T.SphereGeometry(.1,6,4),"#ffffff",mat(-.42,3.1,0)]);
  p.push([new T.SphereGeometry(.55,8,6),"#6b3a1e",mat(-1.1,2.1,0)]);   /* 선물 자루 */
  /* 순록 넷 */
  const deer=[];for(let i=0;i<4;i++){const x=3.2+i*1.9,z=i%2?.45:-.45;const dp=[];dp.push([new T.SphereGeometry(.5,8,6),"#7a4a2a",mat(0,0,0,0,0,0,1.4,.7,.7)]);dp.push([new T.SphereGeometry(.26,8,6),"#7a4a2a",mat(.8,.45,0,0,0,0,1.3,.9,.9)]);
    dp.push([new T.CylinderGeometry(.03,.04,.6,4),"#d8b080",mat(.75,.95,.15,.3,0,-.3)]);dp.push([new T.CylinderGeometry(.03,.04,.6,4),"#d8b080",mat(.75,.95,-.15,-.3,0,-.3)]);
    [[.4,.25],[.4,-.25],[-.45,.25],[-.45,-.25]].forEach(l=>dp.push([new T.CylinderGeometry(.06,.05,.7,4),"#5a3418",mat(l[0],-.5,l[1])]));
    const d=new T.Mesh(merge(dp),std("#ffffff",{vertexColors:true}));d.position.set(x,1,z);g.add(d);deer.push(d);}
  const nose=sprite("#ff4a3a",1,.9,true);nose.position.set(3.2+3*1.9+1.15,1.45,.45);g.add(nose);
  /* 고삐 */
  const lg=new T.BufferGeometry().setFromPoints([new T.Vector3(1.2,1.5,0),new T.Vector3(9.2,1.2,0)]);g.add(new T.Line(lg,new T.LineBasicMaterial({color:C("#e3b54a")})));
  g.add(new T.Mesh(merge(p),std("#ffffff",{vertexColors:true,emissive:C("#202030"),emissiveIntensity:.4})));
  g.scale.setScalar(2.3);
  return {g,run(t){deer.forEach((d,i)=>{d.position.y=1+Math.sin(t*5+i*1.3)*.18;});nose.material.opacity=.75+.15*Math.sin(t*1.5);}};}

/* 검은 해적선: 폭풍 치는 밤바다, 찢긴 구름 사이 달, 수평선의 바위, 검은 돛의 해적선(등불·해골 깃발), 멀리 떠오른 크라켄(빛나는 눈·촉수), 비. 번개는 번쩍이지 않게 구름 속에서만 천천히 밝아짐 */
P.pirate=function(S,F,up){
  S.fog=new T.Fog(C("#18263a"),50,460);
  const md=new T.Vector3(F.port?-.15:-.5,.32,-1).normalize();
  S.add(sky({top:"#03050c",mid:"#0d1526",hz:"#2c4256",low:"#0b1c28",sunDir:md,sunCol:"#b8ccff",glow:.5,glowPow:18,hzw:.18}));
  S.add(stars(MOB?60:120,17,.4));
  const moon=sprite("#e4ecff",30,1,false,canvasTex(128,128,(c)=>{c.fillStyle="#e4ecff";c.beginPath();c.arc(64,64,54,0,7);c.fill();c.fillStyle="rgba(150,170,210,.5)";[[48,52,12],[82,72,8],[60,88,6]].forEach(q=>{c.beginPath();c.arc(q[0],q[1],q[2],0,7);c.fill();});},"moon_f"));
  moon.material.toneMapped=false;moon.position.copy(md).multiplyScalar(600);S.add(moon);
  const mg=sprite("#a8c0ff",200,.25,true);mg.position.copy(md).multiplyScalar(590);S.add(mg);
  S.add(new T.HemisphereLight(C("#5a6e9a"),C("#06101a"),.6));
  const dl=new T.DirectionalLight(C("#c8d8ff"),1.2);dl.position.copy(md).multiplyScalar(100);S.add(dl);
  const fill=new T.DirectionalLight(C("#7088c0"),.9);fill.position.set(10,20,60);S.add(fill);
  /* 찢긴 폭풍 구름: 겹겹이 흐름, 몇 덩이는 안에서 천천히 밝아짐(번개 대신) */
  const R=rnd(1717),cl=[];
  for(let i=0;i<(MOB?18:34);i++){const s=sprite(i%3?"#232c40":"#141a28",R(70,170),R(.55,.9),false,puffTex());s.position.set(R(-300,300),R(50,170),R(-460,-300));S.add(s);cl.push([s,R(1,3)]);}
  const glows=[];for(let i=0;i<3;i++){const s=sprite("#9fb6ff",R(90,140),0,true,puffTex());s.position.set(R(-200,200),R(80,150),-450);S.add(s);glows.push({s,ph:R(0,20)});}
  up.push((t,dt)=>{for(const c of cl){c[0].position.x+=c[1]*dt;if(c[0].position.x>330)c[0].position.x=-330;}
    for(const g of glows){const k=((t+g.ph)%11)/11;g.s.material.opacity=k<.3?Math.sin(k/.3*Math.PI)*.22:0;}});
  /* 수평선의 뾰족 바위 */
  const rp=[];[[-.95,24],[-.82,14],[.9,30],[.78,16],[1.1,18]].forEach(([fx,h])=>{const z=-300;const g=new T.ConeGeometry(h*.6,h*1.4,6,3);const pa=g.attributes.position;for(let k=0;k<pa.count;k++)pa.setX(k,pa.getX(k)*(1+R(-.2,.2)));rp.push([g,"#070b14",mat(F.W(z)*fx,h*.55,z,0,R(0,3),R(-.1,.1))]);});
  S.add(new T.Mesh(merge(rp),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})));
  /* 바다: 여러 물결이 겹친 출렁이는 면(달빛이 비침) */
  const SW=F.W(-200)*2.6,sg=new T.PlaneGeometry(SW,420,MOB?70:130,MOB?60:110);sg.rotateX(-Math.PI/2);sg.translate(0,0,-190);
  const sp=sg.attributes.position,base=sp.array.slice();
  const wave=(x,z,t)=>{const far=clamp((-z+20)/160,0,1);const amp=lerp(2.2,.6,far);return amp*(Math.sin(x*.09+t*.9+z*.05)*.6+Math.sin(x*.21-t*1.3+z*.13)*.3+Math.sin(z*.17+t*1.1)*.5+Math.sin((x+z)*.33+t*1.7)*.15);};
  const sea=new T.Mesh(sg,new T.MeshStandardMaterial({color:C("#16384c"),roughness:.62,metalness:0,flatShading:true}));S.add(sea);
  up.push((t)=>{for(let i=0;i<sp.count;i++){const x=base[i*3],z=base[i*3+2];sp.array[i*3+1]=wave(x,z,t);}sp.needsUpdate=true;sg.computeVertexNormals();});
  /* 해적선 */
  const sz=-58,sx=F.port?-F.W(sz)*.1:-F.W(sz)*.3;const sh=ship({hull:"#221e26",hull2:"#1c1a1e",trim:"#8a7448",sail:"#2e3038",flag:true,lamp:true});
  sh.g.position.set(sx,0,sz);sh.g.rotation.y=F.port?-.5:-.35;sh.g.scale.setScalar(F.port?1.2:1.7);S.add(sh.g);
  up.push((t)=>{const y=wave(sx,sz,t);sh.g.position.y=y-.4;sh.g.rotation.z=(wave(sx+4,sz,t)-wave(sx-4,sz,t))*.08+Math.sin(t*.8)*.03;sh.g.rotation.x=(wave(sx,sz+4,t)-wave(sx,sz-4,t))*.05;sh.run(t);});
  /* 크라켄: 멀리서 떠오른 머리와 빛나는 두 눈, 물 위로 휘는 촉수 */
  const kz=-110,kx=F.port?F.W(kz)*.42:F.W(kz)*.46;const kr=new T.Group();kr.position.set(kx,0,kz);kr.scale.setScalar(1.5);kr.rotation.y=-.3;S.add(kr);
  const km=new T.MeshStandardMaterial({color:C("#3a1746"),roughness:.55,flatShading:false,emissive:C("#14041a"),emissiveIntensity:.5});
  const head=new T.Mesh(new T.SphereGeometry(9,24,16,0,Math.PI*2,0,Math.PI*.55),km);head.scale.set(1,1.15,.9);kr.add(head);
  const eyes=[];[-3.6,3.6].forEach(x=>{const e=sprite("#ffb040",6,.95,true);e.position.set(x,4.2,7.6);kr.add(e);const e2=sprite("#ffe6a0",1.6,1,true);e2.position.set(x,4.2,7.9);kr.add(e2);eyes.push(e,e2);});
  const tents=[];const TN=MOB?4:6;for(let i=0;i<TN;i++){const ang=(i/(TN-1)-.5)*2.6,tn=tentacle(MOB?16:22,1.6-i%2*.3,km);tn.mesh.position.set(Math.sin(ang)*(12+i%2*5),0,Math.cos(ang)*6+R(-2,6));tn.mesh.rotation.y=ang+R(-.3,.3);kr.add(tn.mesh);tents.push([tn,R(0,6),R(10,17)]);}
  up.push((t)=>{kr.position.y=-1.2+Math.sin(t*.6)*.7;eyes.forEach((e,i)=>{e.material.opacity=(i%2?1:.8)*(.85+.15*Math.sin(t*.8));});tents.forEach(([tn,ph,L])=>tn.update(t,ph,L));});
  /* 달빛이 물에 떨어진 길 */
  const path=sprite("#b8ccff",1,.0,true);
  /* 비: 비스듬한 빗줄기 */
  const RN=MOB?260:620,rg=new T.BufferGeometry(),ra=new Float32Array(RN*6),rs=[];
  for(let i=0;i<RN;i++){const z=R(-80,10),w=F.W(z);rs.push({x:R(-w,w),y:R(-2,F.H(z)*2+6),z,v:R(26,38),w});}
  rg.setAttribute("position",new T.BufferAttribute(ra,3));const rain=new T.LineSegments(rg,new T.LineBasicMaterial({color:C("#9fb4d8"),transparent:true,opacity:.35,depthWrite:false,fog:false}));rain.frustumCulled=false;S.add(rain);
  up.push((t,dt)=>{for(let i=0;i<RN;i++){const r=rs[i];r.y-=r.v*dt;r.x+=r.v*.28*dt;if(r.y<-1){r.y=F.H(r.z)*2+6;r.x=R(-r.w-6,r.w);}ra[i*6]=r.x;ra[i*6+1]=r.y;ra[i*6+2]=r.z;ra[i*6+3]=r.x-.35;ra[i*6+4]=r.y+1.3;ra[i*6+5]=r.z;}rg.attributes.position.needsUpdate=true;});
};
/* 범선(대항해·해적 같이 씀): 배 몸통(앞이 들리고 뒤에 선미루), 돛대 셋, 부푼 돛, 깃발, 등불 */
function ship(o){
  const g=new T.Group(),p=[];
  /* 옆모습 윤곽을 밀어 만든 배 몸통, 아래로 갈수록 좁게 */
  const s=new T.Shape();s.moveTo(-9,3.4);s.lineTo(-8.6,1.2);s.quadraticCurveTo(-6,-1.4,0,-1.6);s.quadraticCurveTo(7,-1.4,9.6,1.6);s.lineTo(11,3.2);s.lineTo(8.5,2.4);s.lineTo(-6,2.4);s.lineTo(-6.3,4.4);s.lineTo(-9.4,4.6);s.lineTo(-9,3.4);
  const hg=new T.ExtrudeGeometry(s,{depth:4.2,bevelEnabled:true,bevelSize:.3,bevelThickness:.4,bevelSegments:1,curveSegments:8});hg.translate(0,0,-2.1);
  const hp=hg.attributes.position;for(let i=0;i<hp.count;i++){const y=hp.getY(i),x=hp.getX(i);const k=clamp((y+1.6)/4.4,0,1);let sc=lerp(.35,1,Math.sqrt(k));if(x>6)sc*=lerp(1,.35,(x-6)/5);hp.setZ(i,hp.getZ(i)*sc);}hg.computeVertexNormals();
  p.push([hg,o.hull]);
  /* 갑판 띠·포문·선미 창 */
  p.push([new T.BoxGeometry(17,.25,.2),o.trim,mat(.5,2.1,2.05)]);p.push([new T.BoxGeometry(17,.25,.2),o.trim,mat(.5,2.1,-2.05)]);
  for(let i=0;i<7;i++){p.push([new T.BoxGeometry(.55,.45,.15),o.lamp?"#8a2a14":"#22140a",mat(-5+i*2,1.2,2.02)]);p.push([new T.BoxGeometry(.55,.45,.15),o.lamp?"#8a2a14":"#22140a",mat(-5+i*2,1.2,-2.02)]);}
  /* 돛대·활대 */
  const masts=[[-4.5,11],[1,14],[6.2,10]];masts.forEach(([x,h])=>{p.push([new T.CylinderGeometry(.16,.24,h,6),"#0a0a0c",mat(x,2.4+h/2,0)]);[.35,.62,.86].forEach(f=>p.push([new T.CylinderGeometry(.09,.09,h*.55*(1.1-f*.4),5),"#0a0a0c",mat(x,2.4+h*f,0,Math.PI/2,0,0)]));
    p.push([new T.CylinderGeometry(.5,.5,.4,8),"#0a0a0c",mat(x,2.4+h*.78,0)]);});
  p.push([new T.CylinderGeometry(.1,.14,6,5),"#0a0a0c",mat(12,4.4,0,0,0,-1.1)]);   /* 뱃머리 돛대 */
  g.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:true})));
  /* 돛: 바람에 부푼 천. 찢어진 자리는 해적선만 */
  const sails=[];const sm=new T.MeshStandardMaterial({color:C(o.sail),roughness:.9,side:T.DoubleSide,flatShading:true});
  masts.forEach(([x,h],mi)=>{[[.35,.62],[.62,.86]].forEach(([a,b],si)=>{const wd=h*.55*(1.1-a*.4)*.95,ht=h*(b-a)*.92;const sg=new T.PlaneGeometry(wd,ht,8,6);const pa=sg.attributes.position,b0=pa.array.slice();
      const m=new T.Mesh(sg,sm);m.position.set(x,2.4+h*(a+b)/2,0);m.rotation.y=Math.PI/2;g.add(m);sails.push({pa,b0,wd,ht,ph:mi+si});
      if(o.flag){/* 해골 무늬 */}});});
  const jib=new T.BufferGeometry();jib.setAttribute("position",new T.Float32BufferAttribute([7,12,0,7,3.2,0,12.5,6.8,0],3));jib.computeVertexNormals();g.add(new T.Mesh(jib,sm));
  /* 해골 깃발 */
  const fl=new T.PlaneGeometry(3,1.9,8,1),fpa=fl.attributes.position,fb=fpa.array.slice();
  const flag=new T.Mesh(fl,new T.MeshStandardMaterial({map:canvasTex(128,80,(c)=>{c.fillStyle=o.flag?"#0a0a0c":"#c8323e";c.fillRect(0,0,128,80);if(o.flag){c.fillStyle="#e8e4d8";c.beginPath();c.arc(64,34,14,0,7);c.fill();c.fillRect(56,40,16,10);c.fillStyle="#0a0a0c";c.beginPath();c.arc(58,33,4,0,7);c.arc(70,33,4,0,7);c.fill();
      c.strokeStyle="#e8e4d8";c.lineWidth=6;c.beginPath();c.moveTo(40,52);c.lineTo(88,72);c.moveTo(88,52);c.lineTo(40,72);c.stroke();}else{c.fillStyle="#e3b54a";c.fillRect(0,34,128,12);}},o.flag?"jolly":"flagred"),side:T.DoubleSide,roughness:.9}));
  flag.position.set(1+1.5,2.4+14+.95,0);g.add(flag);
  /* 등불: 선미와 돛대에 따뜻한 빛, 아주 천천히 일렁 */
  const lamps=[];if(o.lamp){[[-9,5.4,0],[1,9,.3],[10.6,3.8,0]].forEach(q=>{const s=sprite("#ffb84a",2.6,.9,true);s.position.set(q[0],q[1],q[2]);g.add(s);lamps.push(s);});
    const ll=new T.PointLight(C("#ffa040"),80,24,1.6);ll.position.set(-8,6,0);g.add(ll);lamps.push(ll);}
  return {g,run(t){for(const s of sails){for(let i=0;i<s.pa.count;i++){const x=s.b0[i*3],y=s.b0[i*3+1];const u=x/s.wd+.5,v=y/s.ht+.5;s.pa.setZ(i,(Math.sin(u*Math.PI)*.9+.1)*(Math.sin(v*Math.PI)*.6+.4)*1.6*(1+.08*Math.sin(t*1.3+s.ph+u*2)));}s.pa.needsUpdate=true;}
    for(let i=0;i<fpa.count;i++){const x=fb[i*3];const u=x/3+.5;fpa.setZ(i,Math.sin(u*4-t*4)*.25*u);}fpa.needsUpdate=true;
    lamps.forEach((l,i)=>{if(l.isSprite)l.material.opacity=.82+.12*Math.sin(t*1.7+i*2);});}};
}
/* 촉수: 굵기가 점점 가늘어지는 관. 매 장 모양을 다시 계산(물 위로 솟아 휘어짐) */
function tentacle(N,r0,m){const RS=7,pos=new Float32Array((N+1)*RS*3),idx=[];for(let i=0;i<N;i++)for(let j=0;j<RS;j++){const a=i*RS+j,b=i*RS+(j+1)%RS,c=(i+1)*RS+j,d=(i+1)*RS+(j+1)%RS;idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setIndex(idx);const mesh=new T.Mesh(g,m);mesh.frustumCulled=false;
  const P0=new T.Vector3(),P1=new T.Vector3(),tg=new T.Vector3(),nx=new T.Vector3(),ny=new T.Vector3(),UP=new T.Vector3(1,0,0);
  const pt=(k,t,ph,L,o)=>{const a=k*2.4+Math.sin(t*.7+ph)*.5*k;o.set(0,Math.sin(a)*L*.55*k*(1.4-k*.4)-1,(1-Math.cos(a))*L*.3*k+Math.sin(t*.5+ph+k*3)*1.2*k);return o;};
  return {mesh,update(t,ph,L){for(let i=0;i<=N;i++){const k=i/N;pt(k,t,ph,L,P0);pt(Math.min(1,k+.02),t,ph,L,P1);tg.subVectors(P1,P0).normalize();if(tg.lengthSq()<1e-6)tg.set(0,1,0);nx.crossVectors(tg,UP).normalize();ny.crossVectors(tg,nx).normalize();
      const r=r0*(1-k*.92);for(let j=0;j<RS;j++){const a=j/RS*Math.PI*2,c=Math.cos(a)*r,s=Math.sin(a)*r,o=(i*RS+j)*3;pos[o]=P0.x+nx.x*c+ny.x*s;pos[o+1]=P0.y+nx.y*c+ny.y*s;pos[o+2]=P0.z+nx.z*c+ny.z*s;}}
    g.attributes.position.needsUpdate=true;g.computeVertexNormals();}};}

/* ───────── 그리기 돌리기 ───────── */
function build(){
  const old=ST.sc;if(old){old.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{if(m.map&&!Object.values(TEX).includes(m.map))m.map.dispose();m.dispose();});}});}
  const w=innerWidth,h=innerHeight,F=frame(w/h);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(F.fov,w/h,.5,2000);cam.position.set(0,F.cy,F.cz);cam.lookAt(0,F.cy+(F.port?4.5:3.2),-100);
  ST.sc=sc;ST.cam=cam;ST.up=[];
  try{P[ST.key](sc,F,ST.up);}catch(e){console.error("pano3d",e.stack);}
  ST.ren.setPixelRatio(DPR());ST.ren.setSize(w,h,false);
  step(0);
}
function step(dt){ST.t+=dt;for(const f of ST.up){try{f(ST.t,dt);}catch(e){}}ST.sc.traverse(o=>{if(o.userData.step)o.userData.step(ST.t,dt);});ST.ren.render(ST.sc,ST.cam);}
function loop(now){ST.raf=0;if(!ST.key||document.hidden)return;
  const playing=document.body.classList.contains("playing"),gap=playing?1000/15:1000/30;
  if(now-ST.last>=gap-2){const dt=Math.min(.1,(now-ST.last)/1000||.033);ST.last=now;step(dt);}
  if(!RM())ST.raf=requestAnimationFrame(loop);}
function kick(){if(!ST.raf&&ST.key&&!document.hidden){ST.last=performance.now()-40;ST.raf=requestAnimationFrame(loop);}}
document.addEventListener("visibilitychange",kick);
addEventListener("resize",()=>{if(!ST.key)return;clearTimeout(ST.rz);ST.rz=setTimeout(()=>{build();kick();},200);});

function nk(k){k=String(k||"").replace(/^th_/,"");return P[k]?k:k.replace(/_/g,"");}
function apply(k){
  k=String(k||"");if(!P[k]){if(ST.key){ST.key="";if(ST.cv){ST.cv.remove();ST.cv=null;}if(ST.ren){ST.ren.dispose();ST.ren=null;}ST.sc=null;}return false;}
  if(k===ST.key&&ST.cv)return true;
  if(!ST.ren){let cv=document.getElementById("siteBg");if(cv)cv.remove();cv=document.createElement("canvas");cv.id="siteBg";cv.setAttribute("aria-hidden","true");cv.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none";
    try{ST.ren=new T.WebGLRenderer({canvas:cv,antialias:!MOB,powerPreference:"low-power"});}catch(e){return false;}
    ST.ren.outputColorSpace=T.SRGBColorSpace;ST.ren.toneMapping=T.ACESFilmicToneMapping;ST.ren.toneMappingExposure=1.05;document.body.prepend(cv);ST.cv=cv;}
  ST.key=k;ST.t=0;build();kick();return true;}
window.G3PANO={has:k=>!!P[nk(k)],apply:k=>apply(nk(k)),keys:()=>Object.keys(P),
  /* 시험용: 시간을 건너뛰어 그 순간 한 장 */
  _st:ST,seek(t){if(!ST.key)return;ST.t=t-0.033;step(.033);}};
