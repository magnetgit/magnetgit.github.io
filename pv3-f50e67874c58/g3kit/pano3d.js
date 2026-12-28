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
  return {aspect,port,fov,cz,cy,W:z=>(cz-z)*th*aspect,H:z=>(cz-z)*th,mob:MOB,q:MOB?.5:1,
    /* 그 깊이에서 화면 가운데 높이 + f × 반 높이 */
    Y:(z,f)=>cy+(port?4.5:3.2)*(cz-z)/(cz+100)+(f||0)*(cz-z)*th};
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

/*@@PARTS-BEGIN@@*/
/* ───────── 장면 공통 부품 2 (낮 풍경·바다·실내) ───────── */
/* 넓은 땅: 멀리 갈수록 언덕이 커짐. cols: 땅 색 몇 가지. 돌려주는 gy(x,z) 로 물건을 땅에 올림 */
function land(S,o){const amp=o.amp==null?10:o.amp,sd=o.seed||1,near=o.near||25;
  const gy=(x,z)=>(fbm(x*.011+sd,z*.011,4)-.45)*amp*clamp((-z-near)/90,0,1)+(o.fn?o.fn(x,z):0);
  const gg=new T.PlaneGeometry(1400,620,MOB?90:160,MOB?45:80);gg.rotateX(-Math.PI/2);gg.translate(0,0,-290);const pa=gg.attributes.position,col=[];
  const cs=o.cols.map(C),tmp=new T.Color();
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),y=gy(x,z);pa.setY(i,y);const n=fbm(x*.05+sd*3,z*.05,3),m=fbm(x*.2,z*.2,2);
    const k=clamp(n*cs.length*.999,0,cs.length-1.001),i0=Math.floor(k);tmp.copy(cs[i0]).lerp(cs[i0+1]||cs[i0],k-i0).multiplyScalar(.9+m*.2);if(o.tint)o.tint(tmp,x,y,z);col.push(tmp.r,tmp.g,tmp.b);}
  gg.setAttribute("color",new T.Float32BufferAttribute(col,3));gg.computeVertexNormals();
  /* 잔무늬(풀잎·모래알·눈결): 회색 무늬를 바둑판처럼 깔아 땅 색에 곱함 */
  const tx=o.tex?groundTex(o.tex):null;if(tx){const uv=gg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,pa.getX(i)/6,pa.getZ(i)/6);}
  S.add(new T.Mesh(gg,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:!!o.flat,map:tx})));return gy;}
function groundTex(k){const t=canvasTex(256,256,(c,w,h)=>{const R=rnd(k.length*7);c.fillStyle="#d8d8d8";c.fillRect(0,0,w,h);
  if(k==="grass"){for(let i=0;i<2600;i++){const x=R(0,w),y=R(0,h),l=R(4,11),v=Math.round(R(150,255));c.strokeStyle=`rgb(${v},${v},${v})`;c.lineWidth=R(.8,1.6);c.beginPath();c.moveTo(x,y);c.lineTo(x+R(-2,2),y-l);c.stroke();}}
  else if(k==="sand"){for(let i=0;i<9000;i++){const v=Math.round(R(170,255));c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(R(0,w),R(0,h),1.3,1.3);}c.strokeStyle="rgba(140,140,140,.35)";for(let r=0;r<8;r++){c.beginPath();for(let x=0;x<=w;x+=8)c.lineTo(x,r*32+Math.sin(x/30+r)*5);c.stroke();}}
  else if(k==="leaves"){for(let i=0;i<900;i++){const v=Math.round(R(140,255));c.fillStyle=`rgb(${v},${Math.round(v*R(.8,1))},${Math.round(v*R(.6,.9))})`;c.beginPath();c.ellipse(R(0,w),R(0,h),R(2,5),R(1,3),R(0,3),0,7);c.fill();}}
  else{for(let i=0;i<4000;i++){const v=Math.round(R(190,255));c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(R(0,w),R(0,h),2,2);}}
  },"gt_"+k);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}

/* 잎이 둥근 나무: 줄기 + 잎 덩어리 여러 개(색 섞음) */
function roundTree(parts,x,y,z,s,o){const R=rnd((x*13+z*7)|0);const th=(o.th||2.2)*s;
  parts.push([new T.CylinderGeometry(.14*s,.22*s,th,6),o.trunk||"#5a3a22",mat(x,y+th/2,z)]);
  const n=o.n||6;for(let i=0;i<n;i++){const a=i/n*6.28+R(0,1),r=R(.3,.8)*s,yy=y+th+R(-.1,.9)*s;
    parts.push([new T.IcosahedronGeometry(R(.65,1)*s*(o.big||1),s>4?1:0),o.leaf[i%o.leaf.length],mat(x+Math.cos(a)*r,yy,z+Math.sin(a)*r,R(0,3),R(0,3),0,1,R(.8,1),1)]);}
  parts.push([new T.IcosahedronGeometry(.95*s*(o.big||1),0),o.leaf[0],mat(x,y+th+1*s,z)]);}
/* 야자수: 휜 줄기 마디 + 늘어진 잎 */
function palm(parts,x,y,z,s,lean){const segs=8;let px=x,py=y;lean=lean||.3;
  for(let i=0;i<segs;i++){const k=i/segs,nx=x+Math.sin(k*1.2)*lean*4*s,ny=y+(i+1)*.85*s;const dx=nx-px,dy=ny-py,L=Math.hypot(dx,dy);
    parts.push([new T.CylinderGeometry(.16*s*(1-k*.3),.2*s*(1-k*.3),L,6),i%2?"#8a6a44":"#7a5a38",mat((px+nx)/2,(py+ny)/2,z,0,0,-Math.atan2(dx,dy))]);px=nx;py=ny;}
  for(let i=0;i<9;i++){const a=i/9*6.28+.3;const L=(3.4+(i%3)*.5)*s;const fr=new T.ConeGeometry(.55*s,L,4,8);fr.translate(0,L/2,0);fr.rotateZ(-Math.PI/2);fr.scale(1,.18,1);
    const fp=fr.attributes.position;for(let k=0;k<fp.count;k++){const fx=fp.getX(k)/L;fp.setY(k,fp.getY(k)+(fx*.6-fx*fx*1.9)*s);}fr.computeVertexNormals();
    parts.push([fr,i%2?"#2f8a3a":"#3aa148",mat(px,py,z,0,a,0)]);}
  parts.push([new T.SphereGeometry(.35*s,6,5),"#5a3a1e",mat(px,py-.2*s,z)]);}
/* 하늘의 뭉게구름: 천천히 흐름 */
function clouds(S,up,o){const R=rnd(o.seed||5),arr=[];for(let i=0;i<(MOB?o.n*.6:o.n);i++){const g=new T.Group();const sz=R(o.s0||50,o.s1||110);
    for(let k=0;k<5;k++){const sp=sprite(k<2?(o.shade||"#c8d4e8"):(o.col||"#ffffff"),sz*R(.55,.9),o.op||.9,false,puffTex());sp.position.set(R(-.6,.6)*sz,(k<2?-.12:R(0,.18))*sz,k*.5);g.add(sp);}
    g.position.set(R(-500,500),R(o.y0||70,o.y1||170),R(-560,-380));S.add(g);arr.push([g,R(.6,1.4)*(o.v||2)]);}
  up.push((t,dt)=>{for(const c of arr){c[0].position.x+=c[1]*dt;if(c[0].position.x>560)c[0].position.x=-560;}});}
/* 새 떼: V 자 날개가 퍼덕이며 가로질러 감 */
function birds(S,up,F,o){const R=rnd(o.seed||3),g=new T.Group(),bs=[];const m=new T.MeshBasicMaterial({color:C(o.col||"#2a3040"),side:T.DoubleSide,fog:false});
  for(let i=0;i<o.n;i++){const b=new T.Group();[1,-1].forEach(sd=>{const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute([0,0,0,sd*1.6,.2,-.4,sd*.2,0,-.6],3));const w=new T.Mesh(geo,m);b.add(w);b.userData[sd]=w;});
    b.position.set(o.v?-i*2.2:R(-12,12),o.v?-Math.abs(i-o.n/2)*.9:R(-4,4),o.v?Math.abs(i-o.n/2)*.5:R(-6,6));b.userData.ph=R(0,6);g.add(b);bs.push(b);}
  g.scale.setScalar(o.s||1.4);S.add(g);const z=o.z||-200,per=o.per||40;
  up.push(t=>{const k=((t+(o.off||0))%per)/(per*.6);g.visible=k<1&&!RM();if(!g.visible)return;const w=F.W(z)*1.3;g.position.set(lerp(-w,w,k),(o.y||F.H(z)*.9)+Math.sin(k*5)*4,z);g.rotation.y=Math.PI/2*0;
    bs.forEach(b=>{const f=Math.sin(t*(o.fl||6)+b.userData.ph)*.6;b.userData[1].rotation.z=f;b.userData[-1].rotation.z=-f;});});}
/* 바다: 출렁이는 면. 돌려주는 wave(x,z,t) 로 배를 띄움 */
function sea(S,F,up,o){const SW=F.W(-200)*2.8,sg=new T.PlaneGeometry(SW,o.depth||440,MOB?70:130,MOB?60:110);sg.rotateX(-Math.PI/2);sg.translate(0,0,o.z||-200);
  const sp=sg.attributes.position,base=sp.array.slice(),A=o.amp||1;
  const wave=(x,z,t)=>{const far=clamp((-z+20)/160,0,1);const amp=lerp(1.6,.45,far)*A;return amp*(Math.sin(x*.09+t*.9+z*.05)*.6+Math.sin(x*.21-t*1.3+z*.13)*.3+Math.sin(z*.17+t*1.1)*.5+Math.sin((x+z)*.33+t*1.7)*.15);};
  let col=null;if(o.cols){col=new Float32Array(sp.count*3);const cs=o.cols.map(C),tmp=new T.Color();for(let i=0;i<sp.count;i++){const z=base[i*3+2],k=clamp((-z-(o.c0||10))/(o.c1||150),0,1)*(cs.length-1.001),i0=Math.floor(k);tmp.copy(cs[i0]).lerp(cs[i0+1]||cs[i0],k-i0);col[i*3]=tmp.r;col[i*3+1]=tmp.g;col[i*3+2]=tmp.b;}sg.setAttribute("color",new T.BufferAttribute(col,3));}
  const m=new T.MeshStandardMaterial({color:C(o.cols?"#ffffff":o.col),vertexColors:!!o.cols,roughness:o.rough||.5,metalness:0,flatShading:o.flat!==false,transparent:!!o.op,opacity:o.op||1});
  const me=new T.Mesh(sg,m);S.add(me);
  up.push(t=>{for(let i=0;i<sp.count;i++){const x=base[i*3],z=base[i*3+2];sp.array[i*3+1]=wave(x,z,t)+(o.y||0);}sp.needsUpdate=true;sg.computeVertexNormals();});return wave;}
/* 작은 돛단배 */
function sailboat(s,hullC,sailC){const p=[];const hs=new T.Shape();hs.moveTo(-2.2,.6);hs.quadraticCurveTo(-1.8,-.5,0,-.6);hs.quadraticCurveTo(1.9,-.5,2.6,.7);hs.lineTo(-2.2,.6);
  const hg=new T.ExtrudeGeometry(hs,{depth:1.2,bevelEnabled:false});hg.translate(0,0,-.6);p.push([hg,hullC||"#f4f0e6"]);
  p.push([new T.CylinderGeometry(.05,.06,4.6,5),"#5a4030",mat(0,2.9,0)]);
  const sl=new T.BufferGeometry();sl.setAttribute("position",new T.Float32BufferAttribute([0,.9,0,0,5.1,0,2,.9,0, 0,.9,0,-1.6,.9,0,0,4.4,0],3));p.push([sl,sailC||"#ffffff"]);
  const m=new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,side:T.DoubleSide,flatShading:true}));m.scale.setScalar(s);return m;}
/* 매달린 등: 줄·갓·전구 빛·아래로 떨어지는 빛 고깔 */
function hangLamp(S,x,y,z,o){o=o||{};const p=[];p.push([new T.CylinderGeometry(.03,.03,o.cord||6,4),"#151515",mat(0,(o.cord||6)/2,0)]);
  p.push([new T.ConeGeometry(1.2*(o.s||1),.9*(o.s||1),16,1,true),o.shade||"#2a5a3a",mat(0,0,0)]);
  const g=new T.Group();g.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.6})));
  const bulb=sprite(o.col||"#ffd690",2.2*(o.s||1),.95,true);bulb.position.y=-.35;g.add(bulb);
  const cone=new T.Mesh(new T.ConeGeometry(2.6*(o.s||1),o.beam||9,24,1,true),new T.MeshBasicMaterial({color:C(o.col||"#ffd690"),transparent:true,opacity:(o.bop||.07)*.45,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  cone.position.y=-(o.beam||9)/2-.3;g.add(cone);const l=new T.PointLight(C(o.col||"#ffd690"),(o.i||120)*4,o.d||40,1.2);l.position.y=-1;g.add(l);g.position.set(x,y,z);S.add(g);return {g,bulb,l,cone};}
/* 방: 바닥·뒷벽·옆벽·천장. 안쪽을 봄 */
function room(S,F,o){const Wd=F.W(o.z)*1.08,H=o.h||F.H(o.z)*2.2,z=o.z,g=new T.Group();
  const fl=new T.Mesh(new T.PlaneGeometry(Wd*2,(-z+30)),o.floorM||std(o.floor||"#6a4a30",{flatShading:false}));fl.rotation.x=-Math.PI/2;fl.position.set(0,0,(z+30)/2);g.add(fl);
  const bw=new T.Mesh(new T.PlaneGeometry(Wd*2,H),o.wallM||std(o.wall||"#3a2a24",{flatShading:false}));bw.position.set(0,H/2,z);g.add(bw);
  [1,-1].forEach(sd=>{const sw=new T.Mesh(new T.PlaneGeometry(-z+30,H),o.sideM||o.wallM||std(o.side||o.wall||"#3a2a24",{flatShading:false}));sw.rotation.y=-sd*Math.PI/2;sw.position.set(sd*Wd,H/2,(z+30)/2);g.add(sw);});
  const cl=new T.Mesh(new T.PlaneGeometry(Wd*2,-z+30),std(o.ceil||"#1a1412",{flatShading:false}));cl.rotation.x=Math.PI/2;cl.position.set(0,H,(z+30)/2);g.add(cl);S.add(g);return {W:Wd,H};}
/* 캔버스로 그린 무늬 바닥·벽 */
function patTex(w,h,fn,rx,ry,key){const t=canvasTex(w,h,fn,key);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return t;}
/* 떨어지는 꽃잎·잎(작고 납작한 조각이 돌며 떨어짐) */
function flakes(S,up,F,o){const n=MOB?Math.round(o.n*.55):o.n,R=rnd(o.seed||11),geo=new T.PlaneGeometry(o.s||.35,(o.s||.35)*.65),ms=o.cols.map(c=>new T.MeshBasicMaterial({color:C(c),side:T.DoubleSide,fog:false,transparent:true,opacity:.95}));
  const arr=[];for(let i=0;i<n;i++){const m=new T.Mesh(geo,ms[i%ms.length]);const s={m,ph:R(0,6),z:R(o.z0||-70,o.z1||-6)};const w=F.W(s.z);s.x=R(-w,w);s.y=R(0,F.H(s.z)*2+4);s.v=R(.8,1.8)*(o.v||1);m.rotation.set(R(0,6),R(0,6),0);S.add(m);arr.push(s);}
  let gust=0;up.push((t,dt)=>{gust=o.gust?Math.max(0,Math.sin((t%13)/13*Math.PI*2-1.2))*2.2:0;for(const s of arr){s.y-=s.v*dt;s.x+=(Math.sin(t*.8+s.ph)*.7+(o.wind||.6)+gust*3)*dt;s.m.rotation.x+=dt*(1.2+gust);s.m.rotation.y+=dt*.8;
    const w=F.W(s.z);if(s.y<-0.5||s.x>w+4){s.y=F.H(s.z)*2+4;s.x=R(-w-4,w*.6);}s.m.position.set(s.x,s.y,s.z);}});}

/* 봄 들판: 맑은 하늘·뭉게구름, 안개 낀 먼 산, 숲과 작은 마을 지붕, 굽이치는 시냇물, 왼쪽 꽃 핀 고목, 들꽃·풀, 나비, 바람에 날리는 꽃잎 */
P.spring=function(S,F,up){
  S.fog=new T.Fog(C("#d6eaf4"),160,760);
  S.add(sky({top:"#3f9cf0",mid:"#9fd3fb",hz:"#eaf6fb",sunDir:new T.Vector3(.4,.5,-1),sunCol:"#fff6d0",glow:.5,glowPow:60,hzw:.2}));
  S.add(new T.HemisphereLight(C("#eaf6ff"),C("#8ac36c"),.9));const dl=new T.DirectionalLight(C("#fff4dc"),1.5);dl.position.set(60,90,40);S.add(dl);
  clouds(S,up,{n:12,seed:31,y0:60,y1:150,v:2.2});
  S.add(ridge({z:-600,w:900,base:-4,h:110,col:"#8eaed0",col2:"#b8d0e4",seed:5,fog:false}));
  S.add(ridge({z:-470,w:760,base:-4,h:60,col:"#6f9c88",col2:"#94bca6",seed:9,fog:false}));
  const gy=land(S,{amp:60,near:40,seed:2,tex:"grass",cols:["#7cbc5c","#93cf6e","#a8d97c","#86c464"],fn:(x,z)=>-Math.max(0,3.2-Math.abs(x-Math.sin(z*.03)*24-z*.05)*.6)});
  /* 시냇물: 땅이 파인 곳을 따라 반짝이는 물 띠 */
  const sp=[];for(let k=0;k<=60;k++){const z=10-k*7,x=Math.sin(z*.03)*24+z*.05;sp.push(x,z);}
  const stG=new T.BufferGeometry(),pos=[],idx=[],uv=[];for(let k=0;k<=60;k++){const x=sp[k*2],z=sp[k*2+1],w=1.4+k*.04;pos.push(x-w,gy(x,z)-1.4,z,x+w,gy(x,z)-1.4,z);uv.push(0,k,1,k);if(k<60){const a=k*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
  stG.setAttribute("position",new T.Float32BufferAttribute(pos,3));stG.setAttribute("uv",new T.Float32BufferAttribute(uv,2));stG.setIndex(idx);stG.computeVertexNormals();
  const stM=new T.MeshStandardMaterial({color:C("#7cc8ee"),roughness:.15,metalness:.2,emissive:C("#3a90c0"),emissiveIntensity:.25});S.add(new T.Mesh(stG,stM));
  /* 숲·마을 */
  const tp=[],R=rnd(31);for(let i=0;i<(MOB?40:90);i++){const z=R(-260,-120),x=R(-F.W(z),F.W(z));roundTree(tp,x,gy(x,z),z,R(2.5,4.5),{leaf:["#4f9a44","#5aa84c","#6ab858","#3f8a3a"]});}
  for(let i=0;i<12;i++){const z=R(-200,-150),x=R(-F.W(z)*.2,F.W(z)*.5),y=gy(x,z),s=R(2,3);tp.push([new T.BoxGeometry(2*s,1.4*s,1.6*s),"#f2ead8",mat(x,y+.7*s,z)]);tp.push([new T.ConeGeometry(1.6*s,1.2*s,4),["#c8503a","#3a6aa8","#a85a30"][i%3],mat(x,y+2*s,z,0,Math.PI/4)]);}
  /* 오두막(대표 요소): 오른쪽 언덕 위 */
  const cz=-70,cx=F.port?F.W(cz)*.35:F.W(cz)*.5,cy=gy(cx,cz),s=2.2;
  tp.push([new T.BoxGeometry(4*s,2.6*s,3*s),"#f6efe0",mat(cx,cy+1.3*s,cz)]);tp.push([new T.ConeGeometry(3.4*s,2*s,4),"#b8483a",mat(cx,cy+3.6*s,cz,0,Math.PI/4,0,1,1,.8)]);
  tp.push([new T.BoxGeometry(.9*s,1.5*s,.1),"#7a4a2a",mat(cx+.6*s,cy+.75*s,cz+1.52*s)]);tp.push([new T.BoxGeometry(.9*s,.8*s,.1),"#9fd6f0",mat(cx-1*s,cy+1.5*s,cz+1.52*s)]);
  tp.push([new T.BoxGeometry(.6*s,1.6*s,.6*s),"#8a7a6a",mat(cx+1*s,cy+3.8*s,cz-.5*s)]);
  for(let i=0;i<9;i++){const fx=cx-9+i*2.4;tp.push([new T.BoxGeometry(.2,1.4,.2),"#f4f0e6",mat(fx,gy(fx,cz+9)+.7,cz+9)]);if(i)tp.push([new T.BoxGeometry(2.4,.15,.12),"#f4f0e6",mat(fx-1.2,gy(fx,cz+9)+1,cz+9)]);}
  /* 왼쪽 고목: 굵은 줄기 + 꽃 핀 잎 덩어리 */
  const ox=F.port?-F.W(-40)*.6:-F.W(-40)*.62;roundTree(tp,ox,gy(ox,-40),-40,5,{th:3,n:16,big:.85,leaf:["#5aa84c","#ffe2ee","#6ab858","#ffd0e2","#4f9a44"],trunk:"#6a4a30"});
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true})));
  /* 들꽃: 가까운 땅에 점점이 */
  const fp=[];for(let i=0;i<(MOB?260:620);i++){const z=-6-Math.pow(R(0,1),1.6)*90,x=R(-F.W(z),F.W(z)),y=gy(x,z);const fs=clamp(-z/30,.5,1.6);fp.push([new T.IcosahedronGeometry(R(.12,.22)*fs,0),["#ffffff","#ffe27a","#ff9ec7","#b9a2ff"][i%4],mat(x,y+.25,z)]);
    for(let g=0;g<3;g++)fp.push([new T.ConeGeometry(.07,R(.6,1.4),3),["#5aa040","#6ab84c","#4a9036"][g],mat(x+R(-.5,.5),y+.3,z+R(-.3,.3),R(-.3,.3),0,R(-.3,.3))]);}
  S.add(new T.Mesh(merge(fp),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true})));
  /* 나비 */
  const bf=[];for(let i=0;i<(MOB?4:7);i++){const g=new T.Group(),c=["#ffd84d","#ff9ec7","#9fd7ff","#ffffff"][i%4];[1,-1].forEach(sd=>{const w=new T.Mesh(new T.CircleGeometry(.35,8),new T.MeshBasicMaterial({color:C(c),side:T.DoubleSide}));w.position.x=sd*.3;g.add(w);g.userData[sd]=w;});
    S.add(g);bf.push({g,ph:R(0,6),x:R(-20,20),z:R(-40,-14),v:R(.8,1.6)});}
  up.push((t,dt)=>{for(const b of bf){b.x+=b.v*dt;if(b.x>F.W(b.z))b.x=-F.W(b.z);const f=Math.abs(Math.sin(t*9+b.ph));b.g.position.set(b.x,gy(b.x,b.z)+2+Math.sin(t*1.3+b.ph)*1.2,b.z);b.g.userData[1].rotation.y=f*1.2;b.g.userData[-1].rotation.y=-f*1.2;b.g.rotation.x=-1.1;}});
  flakes(S,up,F,{n:70,cols:["#ffffff","#ffd6e8","#fff3a8"],s:.28,v:.6,wind:1});
};
/* 한여름 바다: 쨍한 하늘과 해, 수평선의 섬과 돛배, 청록 바다와 밀려오는 물결, 모래사장에 파라솔·수건·공·양동이, 오른쪽 위 야자 잎, 갈매기 */
P.summer=function(S,F,up){
  S.fog=new T.Fog(C("#bfe6ff"),140,760);
  const sd=new T.Vector3(.55,.32,-1).normalize();
  S.add(sky({top:"#2a8ef0",mid:"#8fd0ff",hz:"#e8f8ff",sunDir:sd,sunCol:"#fff8d8",glow:.8,glowPow:90,disc:.0012,discCol:"#fffef0",hzw:.18}));
  S.add(new T.HemisphereLight(C("#d8efff"),C("#f0d9a8"),.9));const dl=new T.DirectionalLight(C("#fff6e0"),1.9);dl.position.set(50,110,40);S.add(dl);
  clouds(S,up,{n:8,seed:37,y0:50,y1:120,v:1.6});
  const wave=sea(S,F,up,{cols:["#bff0e6","#3cc8d0","#1aa0c8","#0d6fa8"],c0:-60,c1:200,amp:.45,rough:.3,y:-.3,z:-260,depth:500});
  /* 모래사장: 앞쪽, 물가로 갈수록 젖은 색 */
  const sg=new T.PlaneGeometry(F.W(-60)*2.6,90,80,40);sg.rotateX(-Math.PI/2);sg.translate(0,0,-25);const pa=sg.attributes.position,cc=[];
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i);const shore=-36+Math.sin(x*.05)*3;const y=clamp((shore-z)*-.06,-1.2,0)*-1*0+(z<shore?-.6-(shore-z)*.05:Math.sin(x*.4+z*.9)*.05)+(-z)*.012;pa.setY(i,z<shore?-.8-(shore-z)*.05:Math.max(-.6,(z-shore)*.02-.5)+Math.sin(x*.5+z*1.1)*.05);
    const wet=clamp(1-(z-shore)/8,0,1);const c=C("#fbe8b8").lerp(C("#c9ad78"),wet*.8).multiplyScalar(.95+fbm(x*.3,z*.3,2)*.1);cc.push(c.r,c.g,c.b);}
  sg.setAttribute("color",new T.Float32BufferAttribute(cc,3));sg.computeVertexNormals();S.add(new T.Mesh(sg,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
  /* 밀려왔다 빠지는 거품 줄 */
  const foamM=new T.MeshBasicMaterial({color:C("#ffffff"),transparent:true,opacity:.8,depthWrite:false});const foams=[];
  for(let k=0;k<3;k++){const fg=new T.PlaneGeometry(F.W(-55)*2.6,1.2,60,1);fg.rotateX(-Math.PI/2);const f=new T.Mesh(fg,foamM.clone());S.add(f);foams.push({f,k,b:fg.attributes.position.array.slice()});}
  up.push(t=>{foams.forEach(o=>{const run=(Math.sin(t*.5+o.k*2.1)+1)/2;o.f.position.set(0,-.38+run*.05,-38+run*5-o.k*1.5);o.f.material.opacity=.75*(1-run*.6);const pa=o.f.geometry.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,o.b[i*3+2]+Math.sin(o.b[i*3]*.05+o.k)*3);pa.needsUpdate=true;});});
  /* 섬·돛배 */
  const isl=radial(70,10,40,(r,a,x,z)=>Math.max(0,22*Math.pow(1-r,1.6)+(fbm(x*.05,z*.05)-.5)*6*(1-r)),(y)=>y>2?[.25,.5,.25]:[.85,.78,.55]);const im=new T.Mesh(isl,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));im.position.set(-F.W(-480)*.55,-2,-480);S.add(im);
  const boat=sailboat(2.2);S.add(boat);up.push(t=>{const x=-F.W(-240)*.2+((t*2)%200)-100;boat.position.set(x,wave(x,-240,t)+.3,-240);boat.rotation.z=Math.sin(t*.9)*.05;});
  /* 파라솔·수건·공·양동이·모래성 */
  const p=[],bx=F.port?F.W(-28)*.1:F.W(-28)*.35;
  p.push([new T.CylinderGeometry(.08,.08,6,6),"#f4f4f4",mat(bx,2.8,-28,0,0,.12)]);
  for(let i=0;i<8;i++){const g=new T.ConeGeometry(4.2,1.4,8,1,true,i/8*6.283,6.283/8);p.push([g,i%2?"#ff5a5a":"#ffffff",mat(bx+.7,6,-28,0,0,.12)]);}
  p.push([new T.BoxGeometry(2.2,.05,4.2),"#3aa0e0",mat(bx-3,-.42,-25,0,.3,0)]);p.push([new T.BoxGeometry(2.2,.06,.6),"#ffffff",mat(bx-3,-.4,-25,0,.3,0)]);
  p.push([new T.SphereGeometry(.7,14,10),"#ffcf3a",mat(bx+3.5,.15,-22)]);p.push([new T.CylinderGeometry(.5,.38,.9,10),"#ff7a3a",mat(bx-6.5,.0,-21)]);
  [[0,0,1.3,1.2],[1.1,.2,.8,1.8],[-1,.1,.8,1.6]].forEach(q=>{p.push([new T.CylinderGeometry(q[2]*.85,q[2],q[3],8),"#e8cf98",mat(bx+8+q[0],q[3]/2-.5,-24+q[1])]);p.push([new T.ConeGeometry(q[2]*.85,.6,8),"#e0c48a",mat(bx+8+q[0],q[3]-.2,-24+q[1])]);});
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:true,side:T.DoubleSide})));
  /* 야자수: 오른쪽 앞에서 기울어 들어옴 */
  const pp=[];palm(pp,F.W(-26)*.92,-.5,-26,2.4,-.6);palm(pp,F.W(-40)*1.05,-.5,-40,2.6,-.4);if(!F.port)palm(pp,-F.W(-34)*1.02,-.5,-34,2.2,.5);
  S.add(new T.Mesh(merge(pp),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true,side:T.DoubleSide})));
  birds(S,up,F,{n:4,col:"#40506a",z:-150,per:26,s:1.2});
};

/* 가을 단풍: 노을빛 하늘, 안개 속 먼 산, 줄지은 단풍 숲과 숲으로 들어가는 길·벤치, 앞쪽 큰 단풍나무와 왼쪽 은행나무, 낙엽 더미, 남쪽으로 가는 기러기, 가끔 부는 바람에 쓸리는 낙엽 */
P.autumn=function(S,F,up){
  S.fog=new T.Fog(C("#f0d2a8"),120,640);
  const sd=new T.Vector3(.5,.22,-1).normalize();
  S.add(sky({top:"#6aa0d8",mid:"#f2cfa0",hz:"#ffe2b8",sunDir:sd,sunCol:"#ffd9a0",glow:.6,glowPow:30,hzw:.24}));
  S.add(new T.HemisphereLight(C("#ffe0b8"),C("#a0603a"),.85));const dl=new T.DirectionalLight(C("#ffd8a8"),1.6);dl.position.set(60,70,20);S.add(dl);
  clouds(S,up,{n:7,seed:41,y0:60,y1:130,col:"#fff0dc",shade:"#e8c0a0",v:1.4});
  S.add(ridge({z:-600,w:900,base:-4,h:100,col:"#c8a088",col2:"#e0c0a0",seed:12,fog:false}));
  S.add(ridge({z:-470,w:760,base:-4,h:55,col:"#a8724a",col2:"#c89a70",seed:4,fog:false}));
  const path=(z)=>Math.sin(z*.025)*14-z*.08;
  const gy=land(S,{amp:40,near:40,seed:7,tex:"leaves",cols:["#b8743a","#c88a44","#a8642e","#d09a50"],tint:(c,x,y,z)=>{if(Math.abs(x-path(z))<3.2)c.set("#c8a878");}});
  const R=rnd(41),tp=[],lc=[["#e8572a","#f29b30","#c93a1f"],["#f5c143","#f2a630","#e88a2a"],["#c93a1f","#a8431c","#e8572a"]];
  for(let i=0;i<(MOB?50:120);i++){const z=R(-280,-70),x=R(-F.W(z)*1.1,F.W(z)*1.1);if(Math.abs(x-path(z))<10)continue;roundTree(tp,x,gy(x,z),z,R(3,5),{leaf:lc[i%3],trunk:"#4a2c18"});}
  /* 큰 단풍나무(오른쪽 앞), 은행나무(왼쪽) */
  const mx=F.port?F.W(-36)*.55:F.W(-36)*.6;roundTree(tp,mx,gy(mx,-36),-36,6.5,{th:3,n:16,big:.9,leaf:["#e8572a","#f29b30","#c93a1f","#f5a040"],trunk:"#4a2c18"});
  const gx=-F.W(-50)*(F.port?.5:.58);for(let k=0;k<5;k++)tp.push([new T.ConeGeometry(5.5-k*.8,4,9),k%2?"#f5c843":"#f2b630",mat(gx,gy(gx,-50)+5+k*2.4,-50)]);tp.push([new T.CylinderGeometry(.4,.6,6,6),"#5a3a22",mat(gx,gy(gx,-50)+3,-50)]);
  /* 벤치 */
  const bz=-44,bx=path(bz)+6,by=gy(bx,bz);tp.push([new T.BoxGeometry(4,.2,1.2),"#7a4a2a",mat(bx,by+1.1,bz)]);tp.push([new T.BoxGeometry(4,1,.15),"#7a4a2a",mat(bx,by+1.8,bz-.6)]);[-1.7,1.7].forEach(x=>tp.push([new T.BoxGeometry(.15,1.1,1.2),"#2a2a2a",mat(bx+x,by+.55,bz)]));
  /* 낙엽 더미 */
  for(let i=0;i<5;i++){const z=R(-40,-16),x=R(-F.W(z)*.9,F.W(z)*.9);const r=R(1.2,2.2);tp.push([new T.SphereGeometry(r,10,6,0,6.283,0,1.57),lc[i%3][0],mat(x,gy(x,z)-.1,z,0,0,0,1,.45,1)]);}
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true})));
  flakes(S,up,F,{n:90,cols:["#e8572a","#f29b30","#c93a1f","#f5c143"],s:.5,v:.9,wind:.8,gust:true});
  birds(S,up,F,{n:9,v:true,col:"#3a3040",z:-220,per:34,s:1.6,fl:3.5});
};
/* 벚꽃 바람: 봄 하늘, 언덕 위 줄지은 벚나무, 분홍을 비추는 연못, 앞쪽 크게 비틀린 벚나무(꽃구름·늘어진 가지), 오른쪽 위로 들어온 가지, 바람에 쏟아지는 꽃잎 */
P.sakura=function(S,F,up){
  S.fog=new T.Fog(C("#f6e0e6"),120,640);
  S.add(sky({top:"#7ec0f4",mid:"#cfe6fb",hz:"#ffeef2",sunDir:new T.Vector3(.3,.45,-1),sunCol:"#fff6e0",glow:.4,glowPow:50,hzw:.22}));
  S.add(new T.HemisphereLight(C("#ffe6ee"),C("#a7d89a"),.95));const dl=new T.DirectionalLight(C("#fff2e8"),1.5);dl.position.set(40,90,50);S.add(dl);
  clouds(S,up,{n:8,seed:51,y0:70,y1:150,v:1.6});
  S.add(ridge({z:-560,w:900,base:-4,h:80,col:"#b8c4dc",col2:"#d8dcea",seed:21,fog:false}));
  const pz=-70,px=F.port?0:-F.W(pz)*.15;
  const gy=land(S,{amp:26,near:50,seed:3,tex:"grass",cols:["#86c46f","#93cf7b","#a3d889","#79b863"],fn:(x,z)=>-Math.min(1.8,Math.max(0,1.25-Math.hypot((x-px)/26,(z-pz)/12))*6)});
  /* 연못: 하늘과 분홍을 비추는 물 */
  const pond=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:C("#b8d8f0"),roughness:.08,metalness:.4,emissive:C("#f0c8d8"),emissiveIntensity:.25}));pond.rotation.x=-Math.PI/2;pond.scale.set(23,10.5,1);pond.position.set(px,-.25,pz);S.add(pond);
  const R=rnd(51),tp=[];const pinks=["#ffc2d8","#ffd9e6","#ffb0cb","#fff0f5"];
  for(let i=0;i<(MOB?36:80);i++){const z=R(-260,-110),x=R(-F.W(z),F.W(z));roundTree(tp,x,gy(x,z),z,R(3,4.5),{leaf:pinks,trunk:"#5a3a30"});}
  /* 큰 벚나무: 비틀린 굵은 줄기와 사방으로 뻗은 가지, 그 끝마다 꽃구름 */
  const tz=-38,tx=F.port?F.W(tz)*.25:F.W(tz)*.45,ty=gy(tx,tz);
  const br=(x0,y0,z0,dx,dy,dz,r0,r1,dep)=>{const L=Math.hypot(dx,dy,dz),g=new T.CylinderGeometry(r1,r0,L,7);g.translate(0,L/2,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize());
    tp.push([g,"#4a2c24",new T.Matrix4().compose(new T.Vector3(x0,y0,z0),q,new T.Vector3(1,1,1))]);const ex=x0+dx,ey=y0+dy,ez=z0+dz;
    if(dep>0){for(let k=0;k<3;k++){const a=R(0,6.28);br(ex,ey,ez,dx*.55+Math.cos(a)*L*.45,dy*.5+R(.1,.5)*L*.3,dz*.55+Math.sin(a)*L*.35,r1,r1*.6,dep-1);}}
    else{for(let k=0;k<4;k++)tp.push([new T.IcosahedronGeometry(R(1.4,2.4),1),pinks[k%4],mat(ex+R(-1.5,1.5),ey+R(-.5,1.2),ez+R(-1.5,1.5),R(0,3),R(0,3),0,1,R(.7,.9),1)]);
      for(let k=0;k<3;k++)tp.push([new T.IcosahedronGeometry(R(.6,.9),0),pinks[(k+1)%4],mat(ex+R(-1.6,1.6),ey-R(1.4,2.4),ez+R(-1.6,1.6))]);}};
  br(tx,ty,tz,.8,5,0,1.1,.8,0);[[-6,4,1],[5,5,-1],[-3,6,-2],[3,4,3],[0,6.5,0]].forEach(d=>br(tx+.8,ty+5,tz,d[0],d[1],d[2],.75,.45,1));
  /* 오른쪽 위 가까운 가지 */
  if(!F.port)br(F.W(-14)*1.1,F.H(-14)*1.6+3,-14,-5,-.6,0,.35,.2,0);
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true})));
  /* 연못에 떨어진 꽃잎 */
  const pp=[];for(let i=0;i<120;i++){const a=R(0,6.28),r=Math.sqrt(R(0,1));pp.push([new T.CircleGeometry(.22,5),pinks[i%4],mat(px+Math.cos(a)*r*22,-.2,pz+Math.sin(a)*r*10,-Math.PI/2)]);}
  for(let i=0;i<(MOB?200:500);i++){const z=-8-R(0,1)*80,x=R(-F.W(z),F.W(z));pp.push([new T.CircleGeometry(.2,5),pinks[i%4],mat(x,gy(x,z)+.05,z,-Math.PI/2,0,R(0,6))]);}
  S.add(new T.Mesh(merge(pp),new T.MeshBasicMaterial({vertexColors:true})));
  flakes(S,up,F,{n:170,cols:pinks,s:.32,v:.55,wind:.9,gust:true});
};
/* 파도치는 바다: 노을 하늘(아래서 비친 구름), 등대 섬과 회전하는 불빛, 반짝이는 해 길, 멀리 돛배, 앞쪽 큰 너울과 거품, 바위에 부서지는 물보라, 갈매기 */
P.ocean=function(S,F,up){
  S.fog=new T.Fog(C("#f2c8a0"),140,700);
  const sd=new T.Vector3(0,.06,-1).normalize();
  S.add(sky({top:"#5a78b0",mid:"#f6b888",hz:"#ffe0b0",sunDir:sd,sunCol:"#ffcf8a",glow:1,glowPow:14,disc:.0016,discCol:"#fff2c8",hzw:.2}));
  S.add(new T.HemisphereLight(C("#ffd8b8"),C("#20486a"),.7));const dl=new T.DirectionalLight(C("#ffc890"),1.5);dl.position.set(0,20,-100);S.add(dl);
  clouds(S,up,{n:10,seed:61,y0:50,y1:130,col:"#ffe2c4",shade:"#c8a0a0",v:1.2,op:.7});
  const wave=sea(S,F,up,{cols:["#3a86b0","#2e7098","#286084","#3a5a7a"],c0:0,c1:260,amp:1.4,rough:.45,z:-240,depth:520});
  /* 등대 섬 */
  const lz=-330,lx=F.port?-F.W(lz)*.35:-F.W(lz)*.55;const isl=radial(40,8,30,(r,a,x,z)=>Math.max(0,14*Math.pow(1-r,1.3)+(fbm(x*.08,z*.08)-.5)*5*(1-r)),()=>[.22,.2,.22]);const im=new T.Mesh(isl,std("#ffffff",{vertexColors:true}));im.position.set(lx,-2,lz);S.add(im);
  const lp=[];for(let k=0;k<5;k++)lp.push([new T.CylinderGeometry(2.4-k*.25,2.6-k*.25,4,12),k%2?"#c8323e":"#f4f0e6",mat(0,2+k*4,0)]);lp.push([new T.CylinderGeometry(1.8,1.8,3,10),"#2a2a30",mat(0,21.5,0)]);lp.push([new T.ConeGeometry(2.3,2.4,10),"#c8323e",mat(0,24.2,0)]);
  const lh=new T.Mesh(merge(lp),std("#ffffff",{vertexColors:true}));lh.position.set(lx,10,lz);S.add(lh);
  const lamp=sprite("#fff2b0",10,.9,true);lamp.position.set(lx,31.5,lz);S.add(lamp);
  const beam=new T.Mesh(new T.ConeGeometry(7,140,20,1,true),new T.MeshBasicMaterial({color:C("#fff2c0"),transparent:true,opacity:.028,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));beam.geometry.translate(0,-70,0);beam.rotation.z=Math.PI/2;
  const bg=new T.Group();bg.position.set(lx,31.5,lz);bg.add(beam);S.add(bg);up.push(t=>{bg.rotation.y=t*.5;});
  /* 해가 비친 물길 */
  const gl=new T.Mesh(new T.PlaneGeometry(26,300),new T.MeshBasicMaterial({map:canvasTex(64,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(255,220,150,.9)");g.addColorStop(1,"rgba(255,200,140,0)");c.fillStyle=g;for(let i=0;i<160;i++){c.globalAlpha=Math.random()*.8;c.fillRect(Math.random()*w,Math.random()*h,Math.random()*16+4,2);}},"glit"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));
  gl.rotation.x=-Math.PI/2;gl.position.set(0,1.2,-200);S.add(gl);up.push(t=>{gl.material.map.offset.x=Math.sin(t*.7)*.04;gl.material.opacity=.7+.1*Math.sin(t*1.3);});
  const boat=sailboat(2.4,"#f4f0e6","#fff6e8");S.add(boat);up.push(t=>{const x=F.W(-180)*.5-((t*1.6)%140);boat.position.set(x,wave(x,-180,t),-180);boat.rotation.z=Math.sin(t)*.06;});
  /* 바위와 물보라 */
  const rp=[],rx=F.port?F.W(-40)*.5:F.W(-40)*.62;[[0,0,5],[4,2,3],[-3,3,3.5]].forEach((q,i)=>rp.push([rock(i+7),"#3a3030",mat(rx+q[0],0,-40+q[1],0,i,0,q[2],q[2]*1.2,q[2])]));
  S.add(new T.Mesh(merge(rp),new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9})));
  S.add(particles(MOB?60:130,{size:.7,op:.85,spawn(s){s.x=rx+R(-3,3);s.y=2;s.z=-38;s.vx=R(-4,4);s.vy=R(5,11);s.l=s.m=R(.8,1.6);s.r=1;s.g=1;s.bl=1;},
    step(s,t,dt){const k=(t%5)/5;if(k>.3&&s.l===s.m){s.y=-50;return;}s.l-=dt;if(s.l<=0){s.dead=true;return;}s.vy-=14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.b=s.l/s.m;}}));
  function R(a,b){return a+Math.random()*(b-a);}
  birds(S,up,F,{n:5,col:"#3a3040",z:-160,per:24,s:1.3});
};

/* 열대 휴양지: 짙푸른 하늘·흰 구름·해, 산호초가 비치는 청록 석호, 수상 방갈로, 모래사장과 잔물결, 야자수, 물놀이 튜브, 하늘의 패러글라이더 */
P.resort=function(S,F,up){
  S.fog=new T.Fog(C("#d2effd"),160,780);
  const sd=new T.Vector3(.7,.42,-1).normalize();
  S.add(sky({top:"#1c86e2",mid:"#62b8f6",hz:"#d2effd",sunDir:sd,sunCol:"#fffbe8",glow:.8,glowPow:120,disc:.0011,discCol:"#ffffff",hzw:.2}));
  S.add(new T.HemisphereLight(C("#d8f0ff"),C("#f0e0b8"),.95));const dl=new T.DirectionalLight(C("#fffaf0"),1.9);dl.position.set(70,110,30);S.add(dl);
  clouds(S,up,{n:9,seed:71,y0:60,y1:140,v:1.5});
  const wave=sea(S,F,up,{cols:["#a6ecdc","#2fd0cc","#149ac6","#0e62b0"],c0:-50,c1:220,amp:.35,rough:.25,y:-.3,z:-260,depth:500,op:.92});
  /* 물 밑 모래와 산호 그림자 */
  const bed=new T.Mesh(new T.PlaneGeometry(F.W(-200)*2.8,400),new T.MeshBasicMaterial({map:canvasTex(256,256,(c,w,h)=>{c.fillStyle="#e8e0c0";c.fillRect(0,0,w,h);for(let i=0;i<40;i++){const g=c.createRadialGradient(Math.random()*w,Math.random()*h,2,0,0,0);c.fillStyle="rgba(20,110,130,.25)";c.beginPath();c.ellipse(Math.random()*w,Math.random()*h,Math.random()*30+8,Math.random()*14+4,Math.random()*3,0,7);c.fill();}},"reef")}));
  bed.rotation.x=-Math.PI/2;bed.position.set(0,-2.2,-220);S.add(bed);
  /* 모래사장 */
  const sg=new T.PlaneGeometry(F.W(-40)*2.8,50,60,20);sg.rotateX(-Math.PI/2);sg.translate(0,0,-10);const pa=sg.attributes.position;for(let i=0;i<pa.count;i++){const z=pa.getZ(i);pa.setY(i,(z+30)*.03-.4+Math.sin(pa.getX(i)*.3)*.04);}sg.computeVertexNormals();
  const tx=groundTex("sand");const uv=sg.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,pa.getX(i)/6,pa.getZ(i)/6);
  S.add(new T.Mesh(sg,new T.MeshStandardMaterial({color:C("#f6e6bc"),roughness:1,map:tx})));
  /* 수상 방갈로 */
  const p=[],bz=-120,bxs=F.port?[-.4,.1,.6]:[-.2,.15,.5,.85];
  bxs.forEach((f,i)=>{const x=F.W(bz)*f,z=bz-i*10;for(const dx of[-3,3])for(const dz of[-2.5,2.5])p.push([new T.CylinderGeometry(.25,.25,5,5),"#6a4a30",mat(x+dx,0,z+dz)]);
    p.push([new T.BoxGeometry(8,.4,6.5),"#8a6440",mat(x,2.4,z)]);p.push([new T.BoxGeometry(6,3.4,5),"#e8d8b8",mat(x,4.3,z)]);
    p.push([new T.ConeGeometry(6,3.6,4),"#b88a4a",mat(x,7.8,z,0,Math.PI/4,0,1,1,.85)]);p.push([new T.BoxGeometry(1.2,2,.1),"#5a3a22",mat(x,3.6,z+2.55)]);
    if(i<bxs.length-1)p.push([new T.BoxGeometry(1.6,.25,12),"#8a6440",mat(x+F.W(bz)*.18,2.3,z+4,0,-.5,0)]);});
  /* 야자수, 튜브, 의자 */
  palm(p,-F.W(-24)*.85,-.4,-24,2.4,.6);palm(p,F.W(-30)*.9,-.4,-30,2.7,-.5);palm(p,-F.W(-44)*1.02,-.4,-44,2.5,.3);
  p.push([new T.BoxGeometry(1.6,.2,4),"#ffffff",mat(-F.W(-20)*.35,.2,-20,.15,.3,0)]);p.push([new T.BoxGeometry(1.6,.2,4),"#ffffff",mat(-F.W(-20)*.2,.2,-20,.15,.2,0)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.75,flatShading:true,side:T.DoubleSide})));
  const tubes=[];["#ff6b6b","#ffd23f"].forEach((c,i)=>{const m=new T.Mesh(new T.TorusGeometry(1.1,.42,10,20),std(c,{flatShading:false,roughness:.4}));m.rotation.x=-Math.PI/2;S.add(m);tubes.push([m,F.W(-60)*(i?.3:-.25),-60-i*15,i*2]);});
  up.push(t=>tubes.forEach(([m,x,z,ph])=>{m.position.set(x+Math.sin(t*.3+ph)*2,wave(x,z,t)-.1,z);m.rotation.z=Math.sin(t*.8+ph)*.1;}));
  /* 패러글라이더: 천천히 원을 그림 */
  const pg=new T.Group();const can=new T.Mesh(new T.CylinderGeometry(6,6,3,24,1,true,0,Math.PI),new T.MeshStandardMaterial({color:C("#ff7a3a"),side:T.DoubleSide,roughness:.6}));can.rotation.z=Math.PI/2;can.rotation.y=Math.PI/2;can.scale.set(1,1,.35);pg.add(can);
  const man=new T.Mesh(new T.CapsuleGeometry(.4,1,4,8),std("#3a5aa8"));man.position.y=-7;pg.add(man);
  const lines=new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(-5,0,0),new T.Vector3(0,-6.5,0),new T.Vector3(5,0,0),new T.Vector3(0,-6.5,0)]),new T.LineBasicMaterial({color:C("#ffffff")}));pg.add(lines);
  S.add(pg);up.push(t=>{const a=t*.06;pg.position.set(F.W(-180)*.4+Math.cos(a)*40,F.H(-180)*1.3+Math.sin(t*.2)*4,-180+Math.sin(a)*30);pg.rotation.y=-a;});
  birds(S,up,F,{n:3,col:"#40506a",z:-150,per:30,s:1.2,off:12});
};
/* 대항해 범선: 오른쪽은 갠 하늘과 햇살, 왼쪽은 비구름(멀리 비), 먼 해안의 요새, 큰 범선이 너울을 가르며 나아감, 멀리 또 한 척, 갈매기 */
P.galleon=function(S,F,up){
  S.fog=new T.Fog(C("#d8e4ea"),140,700);
  const sd=new T.Vector3(.55,.18,-1).normalize();
  S.add(sky({top:"#3c5f86",mid:"#8ab4d0",hz:"#ffeccc",sunDir:sd,sunCol:"#fff0c8",glow:.9,glowPow:20,disc:.0012,hzw:.22}));
  S.add(new T.HemisphereLight(C("#e0ecff"),C("#1c4a66"),.8));const dl=new T.DirectionalLight(C("#fff0d0"),1.7);dl.position.copy(sd).multiplyScalar(100).add(new T.Vector3(0,60,60));S.add(dl);
  /* 갠 구름(오른쪽)과 비구름(왼쪽), 그 아래 멀리 비 */
  const R=rnd(1492),cl=[];
  for(let i=0;i<(MOB?14:24);i++){const left=i%2===0;const s=sprite(left?"#7a869e":"#fff6e8",R(80,160),left?.85:.8,false,puffTex());s.position.set(left?R(-520,-60):R(40,520),R(60,170),R(-560,-420));S.add(s);cl.push([s,R(1,2.4)]);}
  up.push((t,dt)=>{for(const c of cl){c[0].position.x+=c[1]*dt*.5;}});
  const rain=new T.Mesh(new T.PlaneGeometry(260,100),new T.MeshBasicMaterial({map:canvasTex(256,128,(c,w,h)=>{const R=rnd(17);
      /* 비 커튼: 가운데가 짙고 가장자리로 갈수록 옅어지는 안개 + 비스듬하고 가는 빗줄기 */
      for(let x=0;x<w;x+=2){const m=Math.pow(Math.sin(x/w*Math.PI),1.5)*(.75+.25*Math.sin(x*.07));const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"rgba(90,104,126,0)");g.addColorStop(.25,`rgba(90,104,126,${.22*m})`);g.addColorStop(.85,`rgba(90,104,126,${.18*m})`);g.addColorStop(1,"rgba(90,104,126,0)");c.fillStyle=g;c.fillRect(x,0,2,h);}
      c.lineWidth=.6;for(let i=0;i<420;i++){const x=R(0,w),m=Math.sin(x/w*Math.PI);c.strokeStyle=`rgba(120,134,156,${R(.05,.14)*m})`;const y0=R(0,h*.5),l=R(h*.25,h*.6);c.beginPath();c.moveTo(x,y0);c.lineTo(x-l*.12,y0+l);c.stroke();}},"rainc2"),transparent:true,depthWrite:false,fog:false}));
  rain.position.set(-260,40,-500);S.add(rain);
  const wave=sea(S,F,up,{cols:["#2c88a8","#1f6f8e","#185a78","#2a6a88"],c0:0,c1:240,amp:1.2,rough:.4,z:-240,depth:520});
  /* 해가 비친 물 */
  const gl=sprite("#fff0c0",120,.25,true);gl.position.set(F.W(-400)*.5,2,-400);gl.scale.set(160,20,1);S.add(gl);
  /* 먼 해안과 요새 */
  const cx=F.W(-420)*.75;const co=radial(70,8,30,(r,a,x,z)=>Math.max(0,18*Math.pow(1-r,1.5)),()=>[.28,.42,.5]);const cm=new T.Mesh(co,std("#ffffff",{vertexColors:true}));cm.position.set(cx,-2,-420);cm.scale.set(1.6,1,.6);S.add(cm);
  const fp=[];fp.push([new T.BoxGeometry(14,8,6),"#7a8a96",mat(0,4,0)]);[-7,7].forEach(x=>{fp.push([new T.CylinderGeometry(2.6,2.8,12,10),"#6a7a86",mat(x,6,0)]);fp.push([new T.ConeGeometry(3,3,10),"#5a3a32",mat(x,13.5,0)]);});
  const fort=new T.Mesh(merge(fp),std("#ffffff",{vertexColors:true}));fort.position.set(cx-10,14,-420);S.add(fort);
  /* 큰 범선 */
  const sz=-62,sx=F.port?0:F.W(sz)*.12;const sh=ship({hull:"#5a3420",trim:"#e3b54a",sail:"#fff6e2",flag:false,lamp:false});
  sh.g.position.set(sx,0,sz);sh.g.rotation.y=F.port?-.6:-.4;sh.g.scale.setScalar(F.port?1.25:1.75);S.add(sh.g);
  up.push(t=>{const y=wave(sx,sz,t);sh.g.position.y=y-.3;sh.g.rotation.z=(wave(sx+4,sz,t)-wave(sx-4,sz,t))*.06+Math.sin(t*.7)*.02;sh.run(t);});
  /* 뱃머리 물보라 */
  S.add(particles(MOB?40:90,{size:.6,op:.9,spawn(s){const k=sh.g.scale.x;s.x=sx+Math.cos(-sh.g.rotation.y)*10.5*k+Math.random()*2;s.y=0;s.z=sz-Math.sin(-sh.g.rotation.y)*10.5*k*-1+Math.random()*2;s.vx=Math.random()*3;s.vy=Math.random()*3+2;s.l=s.m=Math.random()*.8+.4;s.r=1;s.g=1;s.bl=1;},
    step(s,t,dt){s.l-=dt;if(s.l<=0){s.dead=true;return;}s.vy-=9*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.b=s.l/s.m;}}));
  const sh2=ship({hull:"#3a2416",trim:"#c89a40",sail:"#efe4cc",flag:false,lamp:false});sh2.g.scale.setScalar(.6);S.add(sh2.g);
  up.push(t=>{const x=-F.W(-300)*.8+((t*3)%(F.W(-300)*1.6));sh2.g.position.set(x,wave(x,-300,t)-.2,-300);sh2.run(t);});
  birds(S,up,F,{n:3,col:"#2a3040",z:-140,per:22,s:1.3});
};
/* 바람 언덕: 겹친 초록 언덕, 페어웨이와 그린, 바람에 펄럭이는 깃발, 흘러가는 구름과 그 그림자, 하늘의 연 */
P.g3hill=function(S,F,up){
  S.fog=new T.Fog(C("#d8ecf4"),160,760);
  S.add(sky({top:"#4a9ae8",mid:"#a8d4f4",hz:"#eef8fb",sunDir:new T.Vector3(-.4,.55,-1),sunCol:"#fff6d8",glow:.5,glowPow:60,hzw:.2}));
  S.add(new T.HemisphereLight(C("#eef8ff"),C("#7ab85c"),.9));const dl=new T.DirectionalLight(C("#fff6e4"),1.6);dl.position.set(-50,90,40);S.add(dl);
  clouds(S,up,{n:12,seed:81,y0:60,y1:160,v:3});
  S.add(ridge({z:-600,w:900,base:-4,h:70,col:"#8ab0c8",col2:"#a8c8dc",seed:31,fog:false}));
  S.add(ridge({z:-460,w:760,base:-4,h:50,col:"#6a9a6c",col2:"#88b888",seed:33,fog:false}));
  const gz=-110,gx=F.port?F.W(gz)*.2:F.W(gz)*.3;
  const gy=land(S,{amp:46,near:30,seed:9,tex:"grass",cols:["#6aa84c","#7cbc5c","#8ccb68","#5e9a44"],
    tint:(c,x,y,z)=>{const fw=Math.abs(x-(gx*(1-(z-gz)/-120)))<16+(-z)*.02&&z<-20&&z>gz-10;const gr=Math.hypot(x-gx,(z-gz)*1.4)<14;if(gr)c.set("#9ade6c");else if(fw)c.lerp(C("#9ad06a"),.7);}});
  /* 그린 위 깃대와 깃발 */
  const fy=gy(gx,gz);const pole=new T.Mesh(new T.CylinderGeometry(.12,.12,9,6),std("#f4f4f4"));pole.position.set(gx,fy+4.5,gz);S.add(pole);
  const hole=new T.Mesh(new T.CircleGeometry(.7,16),new T.MeshBasicMaterial({color:C("#1a2a10")}));hole.rotation.x=-Math.PI/2;hole.position.set(gx,fy+.05,gz);S.add(hole);
  const fl=new T.PlaneGeometry(4,2.6,10,2),fb=fl.attributes.position.array.slice();fl.translate(2,0,0);const fb2=fl.attributes.position.array.slice();
  const flag=new T.Mesh(fl,new T.MeshStandardMaterial({color:C("#e8323e"),side:T.DoubleSide}));flag.position.set(gx,fy+7.6,gz);S.add(flag);
  up.push(t=>{const pa=fl.attributes.position;for(let i=0;i<pa.count;i++){const x=fb2[i*3];pa.setZ(i,Math.sin(x*1.2-t*5)*.35*(x/4));}pa.needsUpdate=true;fl.computeVertexNormals();});
  /* 모래 벙커, 나무 몇 그루, 앞쪽 골프공·티 */
  const p=[],R=rnd(81);p.push([new T.CircleGeometry(1,20),"#f0dca0",mat(gx-14,gy(gx-14,gz+12)+.1,gz+12,-Math.PI/2,0,0,7,4,1)]);
  for(let i=0;i<(MOB?20:40);i++){const z=R(-260,-60),x=R(-F.W(z),F.W(z));if(Math.abs(x-gx)<30&&z>gz-40)continue;roundTree(p,x,gy(x,z),z,R(2.5,4),{leaf:["#3f8a3a","#4f9a44","#5aa84c"]});}
  const bx=-F.W(-16)*.2;p.push([new T.CylinderGeometry(.08,.04,.6,6),"#ffffff",mat(bx,gy(bx,-16)+.3,-16)]);p.push([new T.SphereGeometry(.22,14,10),"#ffffff",mat(bx,gy(bx,-16)+.8,-16)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:true})));
  /* 앞쪽 들꽃과 바람에 눕는 풀, 나무 울타리, 풍차 */
  {const fp=[],R2=rnd(83);for(let i=0;i<(MOB?160:320);i++){const z=R2(-60,-8),x=R2(-F.W(z),F.W(z)),y=gy(x,z);fp.push([new T.SphereGeometry(.18,5,4),["#ffffff","#ffd84a","#ff8ab0","#b48aff"][i%4],mat(x,y+.5,z)]);fp.push([new T.CylinderGeometry(.03,.03,.5,3),"#4a8a3a",mat(x,y+.25,z)]);}
   S.add(new T.Mesh(merge(fp),std("#ffffff",{vertexColors:true})));
   const fe=[],fz=-26;for(let i=0;i<14;i++){const x=(i/13-.5)*F.W(fz)*1.6,y=gy(x,fz);fe.push([new T.BoxGeometry(.3,2.2,.3),"#8a6a48",mat(x,y+1.1,fz)]);if(i<13){const x2=((i+1)/13-.5)*F.W(fz)*1.6,yy=(y+gy(x2,fz))/2,l=x2-x;[1.5,.7].forEach(h=>fe.push([new T.BoxGeometry(l,.2,.15),"#a07a52",mat((x+x2)/2,yy+h,fz)]));}}
   S.add(new T.Mesh(merge(fe),std("#ffffff",{vertexColors:true,flatShading:false})));
   const mz=-200,mx=F.port?F.W(mz)*.35:F.W(mz)*.55,my=gy(mx,mz),wm=new T.Group();wm.position.set(mx,my,mz);S.add(wm);
   const tw=new T.Mesh(new T.CylinderGeometry(2.6,4.2,16,10),std("#f2ece0"));tw.position.y=8;wm.add(tw);const rf=new T.Mesh(new T.ConeGeometry(3.4,4,10),std("#a84a3a"));rf.position.y=18;wm.add(rf);
   const bl=new T.Group();bl.position.set(0,15,3.4);wm.add(bl);for(let i=0;i<4;i++){const a=new T.Group();a.rotation.z=i*Math.PI/2;const s1=new T.Mesh(new T.BoxGeometry(.4,11,.3),std("#6a4a30"));s1.position.y=5.5;a.add(s1);const s2=new T.Mesh(new T.BoxGeometry(2.2,8,.1),std("#f6f0e4"));s2.position.set(1.2,6.5,0);a.add(s2);bl.add(a);}
   up.push(t=>{bl.rotation.z=-t*.5;});}
  /* 연: 줄에 매달려 바람에 흔들림 */
  const kite=new T.Group();const kg=new T.BufferGeometry();kg.setAttribute("position",new T.Float32BufferAttribute([0,2,0,-1.4,0,0,0,-2.6,0,0,2,0,0,-2.6,0,1.4,0,0],3));kg.computeVertexNormals();
  kite.add(new T.Mesh(kg,new T.MeshBasicMaterial({color:C("#ffcf3a"),side:T.DoubleSide})));const kt=new T.Mesh(new T.PlaneGeometry(.3,4),new T.MeshBasicMaterial({color:C("#ff5a7a"),side:T.DoubleSide}));kt.position.y=-4.6;kite.add(kt);
  const kz=-90,kx=-F.W(kz)*(F.port?.3:.5);kite.position.set(kx,F.H(kz)*1.4,kz);kite.scale.setScalar(1.6);S.add(kite);
  const ln=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(kx,F.H(kz)*1.4-2,kz),new T.Vector3(kx+20,gy(kx+20,-30),-30)]),new T.LineBasicMaterial({color:C("#ffffff"),transparent:true,opacity:.6}));S.add(ln);
  up.push(t=>{kite.rotation.z=Math.sin(t*.9)*.25;kite.position.y=F.H(kz)*1.4+Math.sin(t*.6)*2;kt.rotation.z=Math.sin(t*2)*.4;});
};

/* 할로윈 밤: 보랏빛 밤하늘과 큰 달, 언덕 위 유령의 집(창문이 천천히 일렁), 구부러진 울타리, 앙상한 나무, 묘비, 허수아비, 얼굴마다 다른 호박등, 달 앞을 지나는 마녀, 떠다니는 유령, 박쥐, 낮게 깔린 안개 */
P.halloween=function(S,F,up){
  S.fog=new T.Fog(C("#2a1438"),80,520);
  const md=new T.Vector3(F.port?.2:.45,.38,-1).normalize();
  S.add(sky({top:"#12061f",mid:"#3b1650",hz:"#6a2a50",low:"#1a0a20",sunDir:md,sunCol:"#ffdca0",glow:.5,glowPow:160,hzw:.2}));
  S.add(stars(MOB?120:240,66,.25));
  const moon=sprite("#ffe6a8",70,1,false,canvasTex(128,128,(c)=>{c.fillStyle="#ffe6a8";c.beginPath();c.arc(64,64,58,0,7);c.fill();c.fillStyle="rgba(220,180,110,.45)";[[44,50,12],[80,76,9],[70,40,6],[50,86,7]].forEach(q=>{c.beginPath();c.arc(q[0],q[1],q[2],0,7);c.fill();});},"moon_h"));
  moon.material.toneMapped=false;moon.position.copy(md).multiplyScalar(600);S.add(moon);const mg=sprite("#ffd890",210,.2,true);mg.position.copy(md).multiplyScalar(590);S.add(mg);
  S.add(new T.HemisphereLight(C("#7a5aa8"),C("#1a0a20"),.55));const dl=new T.DirectionalLight(C("#ffe0b0"),.8);dl.position.copy(md).multiplyScalar(100);S.add(dl);
  const gy=land(S,{amp:40,near:40,seed:13,cols:["#1e1228","#24162e","#2a1a30","#181020"],flat:true});
  const R=rnd(66),p=[];
  /* 유령의 집: 언덕 위, 뾰족 지붕과 탑 */
  const hz=-150,hx=F.port?-F.W(hz)*.2:-F.W(hz)*.3,hy=gy(hx,hz),s=3;
  p.push([new T.BoxGeometry(8*s,6*s,6*s),"#1a1020",mat(hx,hy+3*s,hz)]);p.push([new T.ConeGeometry(6.4*s,4*s,4),"#120a18",mat(hx,hy+8*s,hz,0,Math.PI/4,0,1,1,.8)]);
  p.push([new T.BoxGeometry(2.6*s,11*s,2.6*s),"#1a1020",mat(hx+4*s,hy+5.5*s,hz+1*s)]);p.push([new T.ConeGeometry(2.4*s,4.5*s,4),"#120a18",mat(hx+4*s,hy+13.2*s,hz+1*s,0,Math.PI/4)]);
  p.push([new T.BoxGeometry(1.2*s,3.5*s,1.2*s),"#1a1020",mat(hx-2.5*s,hy+9.5*s,hz-1*s,0,0,.08)]);
  const winM=new T.MeshBasicMaterial({color:C("#ffb84a"),toneMapped:false});const wins=new T.Group();
  [[-2.5,2.2],[0,2.2],[2.5,2.2],[-2.5,4.5],[2.5,4.5],[4,7.5],[4,10]].forEach(q=>{const w=new T.Mesh(new T.PlaneGeometry(1*s,1.3*s),winM);w.position.set(hx+q[0]*s,hy+q[1]*s,hz+(q[0]===4?2.31:3.01)*s);wins.add(w);});S.add(wins);
  const hl=new T.PointLight(C("#ff9a3a"),120,60,1.5);hl.position.set(hx,hy+8,hz+20);S.add(hl);
  up.push(t=>{const k=.8+.2*Math.sin(t*1.1)*Math.sin(t*.43+1);winM.color.setRGB(1*k,.72*k,.29*k);hl.intensity=120*k;});
  /* 구부러진 울타리, 묘비 */
  for(let i=0;i<16;i++){const x=hx-30+i*4,z=hz+28+Math.sin(i)*2;p.push([new T.BoxGeometry(.4,R(2.4,3.4),.3),"#100810",mat(x,gy(x,z)+1.3,z,0,0,R(-.25,.25))]);}
  for(let i=0;i<10;i++){const z=R(-70,-36),x=R(-F.W(z)*.9,F.W(z)*.2);const g=i%3===0?new T.BoxGeometry(1.6,2.6,.5):new T.CylinderGeometry(.9,.9,.5,10,1,false,0,Math.PI);
    p.push([g,"#5a5468",i%3===0?mat(x,gy(x,z)+1.2,z,0,R(-.3,.3),R(-.15,.15)):mat(x,gy(x,z)+1.6,z,Math.PI/2,0,0)]);if(i%3)p.push([new T.BoxGeometry(1.8,1.6,.5),"#5a5468",mat(x,gy(x,z)+.8,z)]);
    if(i%4===0){p.push([new T.BoxGeometry(.3,2.4,.3),"#4a4458",mat(x+3,gy(x+3,z)+1.2,z)]);p.push([new T.BoxGeometry(1.4,.3,.3),"#4a4458",mat(x+3,gy(x+3,z)+1.7,z)]);}}
  /* 앙상한 나무(왼쪽): 갈라지는 가지 */
  const tr=(x0,y0,z0,dx,dy,dz,r0,dep)=>{const L=Math.hypot(dx,dy,dz),g=new T.CylinderGeometry(r0*.6,r0,L,6);g.translate(0,L/2,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize());
    p.push([g,"#0c0610",new T.Matrix4().compose(new T.Vector3(x0,y0,z0),q,new T.Vector3(1,1,1))]);if(dep>0)for(let k=0;k<2;k++){const a=R(-1.2,1.2);tr(x0+dx,y0+dy,z0+dz,dx*.4+Math.sin(a)*L*.6,dy*.55,dz*.4+Math.cos(a)*L*.3,r0*.6,dep-1);}};
  const tx=-F.W(-40)*(F.port?.7:.75);tr(tx,gy(tx,-40),-40,.5,9,0,1.1,4);
  /* 허수아비 */
  const sx=F.W(-46)*(F.port?.55:.4),sy=gy(sx,-46);p.push([new T.CylinderGeometry(.2,.2,7,5),"#4a3020",mat(sx,sy+3.5,-46)]);p.push([new T.CylinderGeometry(.15,.15,5,5),"#4a3020",mat(sx,sy+5.2,-46,0,0,Math.PI/2)]);
  p.push([new T.BoxGeometry(2.2,2.6,1),"#6a4a8a",mat(sx,sy+4.6,-46)]);p.push([new T.SphereGeometry(.9,10,8),"#d8b878",mat(sx,sy+6.6,-46)]);p.push([new T.ConeGeometry(1.4,1.6,10),"#2a1a1a",mat(sx,sy+7.8,-46)]);p.push([new T.CylinderGeometry(1.6,1.6,.1,12),"#2a1a1a",mat(sx,sy+7.1,-46)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true})));
  /* 호박등: 모양·얼굴이 제각각, 안의 촛불이 아주 천천히 일렁 */
  const pk=[],faceM=new T.MeshBasicMaterial({color:C("#ffd25a"),toneMapped:false});
  for(let i=0;i<(MOB?5:8);i++){const z=-16-i*3.2-R(0,4),x=(i/(MOB?4:7)-.5)*F.W(z)*1.5+R(-2,2),y=gy(x,z),s=R(.9,1.5);const g=new T.Group();
    const body=new T.Mesh(new T.SphereGeometry(1,16,12),std("#ff8a1c",{flatShading:false,roughness:.6,emissive:C("#ff5a00"),emissiveIntensity:.15}));body.scale.set(1.2,.85,1.1);g.add(body);
    for(let k=0;k<6;k++){const rib=new T.Mesh(new T.SphereGeometry(1.01,8,10,k*1.05,.2),std("#d8681a",{flatShading:false}));rib.scale.copy(body.scale);g.add(rib);}
    const st=new T.Mesh(new T.CylinderGeometry(.12,.18,.5,6),std("#3c6b2a"));st.position.y=.95;st.rotation.z=R(-.4,.4);g.add(st);
    const face=new T.Group();[-1,1].forEach(sd=>{const e=new T.Mesh(new T.CircleGeometry(.24,3),faceM);e.position.set(sd*.38,.22,1.02);e.rotation.z=sd*(i%2?.5:Math.PI/2);face.add(e);});
    const mo=new T.Mesh(new T.PlaneGeometry(.9,.22),faceM);mo.position.set(0,-.25,1.03);face.add(mo);for(let k=0;k<3;k++){const tth=new T.Mesh(new T.PlaneGeometry(.12,.14),new T.MeshBasicMaterial({color:C("#ff8a1c")}));tth.position.set(-.25+k*.25,-.22,1.04);face.add(tth);}
    g.add(face);g.position.set(x,y+.8*s,z);g.scale.setScalar(s);g.rotation.y=R(-.5,.5);S.add(g);pk.push(g);
    if(i%2===0){const l=new T.PointLight(C("#ff9a3a"),25,10,1.6);l.position.set(x,y+1.6*s,z+2);S.add(l);}}
  up.push(t=>{const k=.85+.15*Math.sin(t*1.4)*Math.sin(t*.6);faceM.color.setRGB(1,.82*k,.35*k);});
  /* 유령: 둥실 떠다니는 흰 천 */
  const gh=[];for(let i=0;i<3;i++){const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(1,16,12,0,6.283,0,2.1),new T.MeshStandardMaterial({color:C("#f0f0ff"),transparent:true,opacity:.75,emissive:C("#8a8ab8"),emissiveIntensity:.4,side:T.DoubleSide}));b.scale.set(1,1.5,1);g.add(b);
    [-1,1].forEach(sd=>{const e=new T.Mesh(new T.CircleGeometry(.15,8),new T.MeshBasicMaterial({color:C("#1a1020")}));e.position.set(sd*.35,.4,.98);g.add(e);});S.add(g);gh.push({g,ph:i*2.1,z:-40-i*14});}
  up.push(t=>gh.forEach(o=>{o.g.position.set(Math.sin(t*.12+o.ph)*F.W(o.z)*.7,6+Math.sin(t*.8+o.ph)*1.2+o.ph,o.z);o.g.rotation.y=Math.sin(t*.3+o.ph)*.5;}));
  /* 낮은 안개 */
  const fg=[];for(let i=0;i<(MOB?10:18);i++){const s=sprite("#8a78a8",R(30,60),.16,false,puffTex());s.position.set(R(-120,120),R(1,4),R(-120,-20));S.add(s);fg.push([s,R(.5,1.5)]);}
  up.push((t,dt)=>fg.forEach(f=>{f[0].position.x+=f[1]*dt;if(f[0].position.x>140)f[0].position.x=-140;}));
  /* 달 앞을 지나는 마녀(빗자루), 박쥐 */
  const wt=new T.Group();const wm=new T.MeshBasicMaterial({color:C("#0a0410"),fog:false});
  const bro=new T.Mesh(new T.CylinderGeometry(.08,.08,5,5),wm);bro.rotation.z=Math.PI/2;wt.add(bro);const bru=new T.Mesh(new T.ConeGeometry(.6,1.6,8),wm);bru.rotation.z=Math.PI/2;bru.position.x=-3;wt.add(bru);
  const bd=new T.Mesh(new T.ConeGeometry(.7,2,6),wm);bd.position.set(.3,1,0);wt.add(bd);const hd=new T.Mesh(new T.SphereGeometry(.35,8,6),wm);hd.position.set(.4,2.2,0);wt.add(hd);const ht=new T.Mesh(new T.ConeGeometry(.5,1.4,8),wm);ht.position.set(.2,2.9,0);ht.rotation.z=.4;wt.add(ht);
  wt.scale.setScalar(4);S.add(wt);
  up.push(t=>{const k=((t+4)%30)/12;wt.visible=k<1&&!RM();if(!wt.visible)return;const z=-560,w=F.W(z);const m=md.clone().multiplyScalar(560);wt.position.set(lerp(-w*.6,w*.8,k)+m.x*.0,m.y+Math.sin(k*6)*10-10,z);});
  birds(S,up,F,{n:8,col:"#0a0410",z:-120,per:16,s:1.2,fl:12});
};
/* 수정 동굴: 멀리 햇빛 드는 입구로 이어지는 통로, 양쪽 바위벽, 천장의 종유석, 숨 쉬듯 빛나는 수정 무리, 바닥의 웅덩이(수정 빛이 비침), 떨어지는 물방울, 빛 속 먼지 */
P.cave=function(S,F,up){
  S.fog=new T.Fog(C("#141a2a"),30,260);
  S.background=C("#0b0d14");
  S.add(new T.HemisphereLight(C("#4a5a8a"),C("#14141e"),.8));
  const R=rnd(23);const radAt=z=>lerp(F.W(z)*1.2,16,Math.pow(clamp((14-z)/244,0,1),1.6));const ceil=z=>radAt(z)*.95-1.5;
  /* 통로: 바위 고리가 입구 쪽으로 좁아짐 */
  const tunnel=new T.CylinderGeometry(1,1,1,40,30,true);const tp=tunnel.attributes.position;
  for(let i=0;i<tp.count;i++){const x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i);const a=Math.atan2(z,x);const d=(y+.5);const wz=lerp(14,-230,d);const rad=radAt(wz)*(1+.28*(fbm(a*3+d*6,d*9,3)-.5));tp.setXYZ(i,Math.cos(a)*rad,Math.sin(a)*rad*.5+rad*.5-1.5,wz);}
  tunnel.computeVertexNormals();const cc=[];for(let i=0;i<tp.count;i++){const n=fbm(tp.getX(i)*.1,tp.getZ(i)*.1,3);cc.push(.22*n+.08,.2*n+.08,.26*n+.11);}tunnel.setAttribute("color",new T.Float32BufferAttribute(cc,3));
  S.add(new T.Mesh(tunnel,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true,side:T.BackSide})));
  /* 입구의 햇빛 */
  const op=sprite("#dfefff",40,.9,true);op.position.set(0,6,-232);S.add(op);const op2=sprite("#9fc8ff",110,.22,true);op2.position.set(0,6,-228);S.add(op2);
  const sl=new T.DirectionalLight(C("#cfe0ff"),.6);sl.position.set(0,20,-200);S.add(sl);
  /* 바닥 웅덩이 */
  const pool=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshStandardMaterial({color:C("#0a1a2a"),roughness:.05,metalness:.6,emissive:C("#1a4a6a"),emissiveIntensity:.35}));pool.rotation.x=-Math.PI/2;pool.scale.set(16,36,1);pool.position.set(-3,-1.3,-75);S.add(pool);
  /* 종유석 */
  const st=[];for(let i=0;i<(MOB?50:110);i++){const z=R(-220,0),x=R(-radAt(z)*.8,radAt(z)*.8),l=R(2,10)*clamp(radAt(z)/30,.4,1.4);st.push([new T.ConeGeometry(R(.4,1.4)*(1+(-z)*.0),l,6),"#4a4658",mat(x,ceil(z)-l/2+1,z,Math.PI)]);}
  for(let i=0;i<20;i++){const z=R(-180,-10),x=R(-radAt(z)*.8,radAt(z)*.8);if(Math.abs(x+3)<16&&z<-30&&z>-110)continue;const l=R(1.5,5);st.push([new T.ConeGeometry(R(.6,1.5),l,6),"#4a4658",mat(x,l/2-1.6,z)]);}
  S.add(new T.Mesh(merge(st),new T.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true,emissive:C("#1c1a28"),side:T.DoubleSide})));
  /* 수정 무리: 육각기둥들이 부채꼴로, 은은한 빛을 비춤(천천히 숨 쉼) */
  const cols=["#7af0ff","#c38bff","#ff8bd8","#9effa8"],crys=[];
  const cluster=(x,y,z,s,col,up0)=>{if(!up0)y=-1.6;const g=new T.Group(),m=new T.MeshStandardMaterial({color:C(col),emissive:C(col),emissiveIntensity:.55,roughness:.2,metalness:.1,transparent:true,opacity:.88,flatShading:true});
    for(let k=0;k<7;k++){const L=s*R(1.6,3.6)*(k===0?1.4:1),r=s*R(.25,.45);const cg=new T.CylinderGeometry(r,r,L,6);cg.translate(0,L/2,0);const tip=new T.ConeGeometry(r,r*1.6,6);tip.translate(0,L+r*.8,0);
      const me=new T.Mesh(merge([[cg,col],[tip,col]]),m);me.rotation.set(R(-.6,.6),R(0,6),R(-.6,.6));g.add(me);}
    g.position.set(x,y,z);if(up0)g.rotation.x=Math.PI;S.add(g);const gl=sprite(col,s*14,.22,true);gl.position.set(x,y+(up0?-2:2)*s,z);S.add(gl);const l=new T.PointLight(C(col),40*s,30*s,1.6);l.position.set(x,y+2*s,z+2);S.add(l);crys.push({m,gl,l,ph:R(0,6),s});};
  cluster(F.port?6:radAt(-45)*.5,0,-45,3.4,cols[0]);cluster(-radAt(-35)*.55,0,-35,2.6,cols[1]);cluster(radAt(-90)*.55,0,-90,2.2,cols[2]);cluster(-radAt(-110)*.5,0,-110,2.2,cols[3]);cluster(-radAt(-22)*.75,0,-22,1.8,cols[2]);cluster(radAt(-26)*.8,0,-26,1.6,cols[3]);
  cluster(F.W(-70)*.4,ceil(-70)-1,-70,1.3,cols[1],true);cluster(-F.W(-30)*.5,ceil(-30)-1,-30,1.2,cols[0],true);if(!MOB){cluster(-6,.5,-150,1,cols[2]);cluster(12,.5,-170,1,cols[0]);}
  up.push(t=>crys.forEach(c=>{const k=.75+.25*Math.sin(t*.8+c.ph);c.m.emissiveIntensity=.45*k+.15;c.gl.material.opacity=.2*k;c.l.intensity=40*c.s*k;}));
  /* 빛 속 먼지, 떨어지는 물방울 */
  S.add(particles(MOB?60:130,{size:.35,add:true,spawn(s,f){s.z=R(-200,-10);s.x=R(-F.W(s.z)*.8,F.W(s.z)*.8);s.y=R(1,24);s.ph=R(0,6);s.r=.7;s.g=.85;s.bl=1;},step(s,t,dt){s.y+=Math.sin(t*.3+s.ph)*.3*dt;s.x+=.4*dt;s.b=.4+.3*Math.sin(t*.7+s.ph);if(s.x>F.W(s.z))s.x=-F.W(s.z);}}));
  S.add(particles(12,{size:.45,spawn(s){s.z=R(-100,-40);s.x=-3+R(-12,12);s.y=26;s.v=0;s.r=.7;s.g=.85;s.bl=1;},step(s,t,dt){s.v+=20*dt;s.y-=s.v*dt;if(s.y<.5)s.dead=true;}}));
};

/* 햇살 비치는 바닷속: 위에서 내려오는 빛줄기, 물결 무늬 모래 바닥, 기울어 반쯤 묻힌 난파선(갈비뼈가 보이는 구멍), 닻과 사슬, 금화 상자(물방울), 바위·산호·불가사리, 흔들리는 해초, 말미잘과 흰동가리, 함께 도는 물고기 떼, 거북, 해파리, 멀리 상어·가오리 그림자 */
P.deep=function(S,F,up){
  S.fog=new T.Fog(C("#0d5a8a"),20,260);S.background=C("#0a4a78");
  S.add(sky({top:"#7fd0f0",mid:"#1a7ab0",hz:"#0b5a8a",low:"#06304e",sunDir:new T.Vector3(0,1,-.2),sunCol:"#c8f4ff",glow:.6,glowPow:6,hzw:.5}));
  S.add(new T.HemisphereLight(C("#9fe8ff"),C("#1a4a5a"),1));const dl=new T.DirectionalLight(C("#d8f8ff"),1);dl.position.set(10,100,20);S.add(dl);
  const gy=land(S,{amp:20,near:20,seed:17,tex:"sand",cols:["#d8c89a","#e0d0a4","#c8b888","#e8dab0"]});
  /* 바닥에 일렁이는 빛 무늬 */
  const cau=new T.Mesh(new T.PlaneGeometry(400,300),new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform float t;varying vec3 vW;void main(){vec2 p=vW.xz*.25;float c=0.;for(int i=0;i<3;i++){float fi=float(i);p+=vec2(sin(p.y*1.3+t*.6+fi),cos(p.x*1.1-t*.5+fi*2.));c+=abs(sin(p.x+p.y));}c=pow(max(0.,1.-c/3.),3.)*1.4;float f=smoothstep(-190.,-20.,vW.z);gl_FragColor=vec4(vec3(.7,.95,1.)*c*.35*f,1.);}"}));
  cau.rotation.x=-Math.PI/2;cau.position.set(0,.3,-140);S.add(cau);up.push(t=>cau.material.uniforms.t.value=t);
  /* 빛줄기 */
  const shafts=[];for(let i=0;i<(MOB?5:8);i++){const m=new T.Mesh(new T.CylinderGeometry(2,7,120,12,1,true),new T.MeshBasicMaterial({color:C("#c8f4ff"),transparent:true,opacity:.05,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));
    const z=-40-i*18,x=(i/7-.5)*F.W(z)*1.6;m.position.set(x,50,z);m.rotation.z=.25;S.add(m);shafts.push([m,i]);}
  up.push(t=>shafts.forEach(([m,i])=>{m.material.opacity=.035+.025*Math.sin(t*.4+i*1.7);}));
  const R=rnd(17),p=[];
  /* 난파선: 기울어진 배 몸통 + 부러진 돛대 + 구멍 사이 갈비뼈 */
  const wz=-90,wx=F.port?-F.W(wz)*.2:-F.W(wz)*.35;const sh=ship({hull:"#4a3a2a",trim:"#6a5a3a",sail:"#5a5040",flag:false,lamp:false});
  sh.g.children.slice(1).forEach(c=>c.visible=false);sh.g.position.set(wx,gy(wx,wz)+1,wz);sh.g.rotation.set(.1,.7,.35);sh.g.scale.setScalar(2);S.add(sh.g);
  for(let k=0;k<6;k++)p.push([new T.TorusGeometry(2.4,.18,5,10,Math.PI),"#3a2a1a",mat(wx+6+k*1.4,gy(wx,wz)+2.6,wz+4,0,.7,.35+Math.PI)]);
  p.push([new T.CylinderGeometry(.35,.4,14,6),"#3a2a1a",mat(wx+2,gy(wx,wz)+8,wz,0,0,-.7)]);
  /* 닻·사슬 */
  const ax=wx+16,az=wz+14,ay=gy(ax,az);p.push([new T.CylinderGeometry(.25,.25,5,6),"#3a4a50",mat(ax,ay+2.5,az,0,0,.3)]);p.push([new T.TorusGeometry(1.6,.25,6,12,Math.PI),"#3a4a50",mat(ax+.6,ay+.6,az,0,0,Math.PI+.3)]);
  for(let k=0;k<10;k++)p.push([new T.TorusGeometry(.35,.1,4,8),"#3a4a50",mat(ax-1.4-k*.7,ay+4.6-k*.4,az+k*.5,k%2?Math.PI/2:0,0,0)]);
  /* 금화 상자 */
  const cx=F.port?F.W(-34)*.2:F.W(-34)*.15,cz=-34,cy=gy(cx,cz);p.push([new T.BoxGeometry(3,1.8,2),"#6a4020",mat(cx,cy+.9,cz,0,.3,0)]);p.push([new T.CylinderGeometry(1,1,3,10,1,false,0,Math.PI),"#6a4020",mat(cx-.3,cy+2.3,cz-.9,-1,.3,Math.PI/2)]);
  for(let k=0;k<14;k++)p.push([new T.CylinderGeometry(.25,.25,.08,10),"#ffd24a",mat(cx+R(-1.8,1.8),cy+R(.1,2),cz+R(-.5,1.4),R(0,3),0,R(0,3))]);
  /* 바위·산호·불가사리·조개 */
  const cc=["#ff7a8a","#ffb04a","#c86ad8","#ff5a5a","#f2e06a"];
  for(let i=0;i<(MOB?20:40);i++){const z=R(-120,-14),x=R(-F.W(z)*1.05,F.W(z)*1.05),y=gy(x,z);const k=i%4,c=cc[i%5],s=R(.8,1.8)*(z>-40?1.2:1);
    if(k===0){for(let b=0;b<5;b++)p.push([new T.CylinderGeometry(.12*s,.2*s,R(1.5,3)*s,5),c,mat(x+R(-.6,.6)*s,y+1*s,z+R(-.6,.6)*s,R(-.5,.5),0,R(-.5,.5))]);}
    else if(k===1)p.push([new T.SphereGeometry(1*s,12,8,0,6.283,0,1.6),c,mat(x,y,z,0,0,0,1,.7,1)]);
    else if(k===2){for(let b=0;b<6;b++)p.push([new T.CylinderGeometry(.25*s,.22*s,R(1,2.4)*s,8,1,true),c,mat(x+R(-.7,.7)*s,y+.8*s,z+R(-.7,.7)*s)]);}
    else p.push([rock(i),"#5a6a70",mat(x,y,z,0,R(0,3),0,s*1.6,s,s*1.4)]);
    if(i%5===0){const sg=new T.CylinderGeometry(.6,.6,.12,5);p.push([sg,"#ff7a3a",mat(x+2,y+.1,z+1,0,R(0,3),0)]);}}
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true})));
  /* 해초: 마디가 흔들림 */
  const kelp=[];for(let i=0;i<(MOB?10:20);i++){const z=R(-110,-20),x=R(-F.W(z),F.W(z));if(Math.abs(x-wx)<20&&Math.abs(z-wz)<20)continue;const L=R(8,18),g=new T.PlaneGeometry(.9,L,1,12);g.translate(0,L/2,0);
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:C(i%2?"#2f8a4a":"#4aa058"),side:T.DoubleSide,roughness:.8}));m.position.set(x,gy(x,z),z);m.rotation.y=R(0,3);S.add(m);kelp.push({m,b:g.attributes.position.array.slice(),ph:R(0,6),L});}
  up.push(t=>kelp.forEach(k=>{const pa=k.m.geometry.attributes.position;for(let i=0;i<pa.count;i++){const y=k.b[i*3+1]/k.L;pa.setX(i,k.b[i*3]+Math.sin(t*.9+k.ph+y*3)*y*1.8);pa.setZ(i,Math.cos(t*.7+k.ph+y*2)*y*1.2);}pa.needsUpdate=true;}));
  /* 물고기 한 마리 모양 */
  const fishG=(()=>{const b=new T.SphereGeometry(1,10,8);b.scale(1.4,.7,.35);const tl=new T.ConeGeometry(.6,1,4);tl.rotateZ(Math.PI/2);tl.scale(1,1,.2);tl.translate(-1.7,0,0);return merge([[b,"#ffffff"],[tl,"#ffffff"]]);})();
  /* 물고기 떼: 함께 도는 무리 */
  const school=new T.InstancedMesh(fishG,std("#ffb547",{flatShading:false,roughness:.4,metalness:.2}),MOB?24:48);const offs=[];for(let i=0;i<school.count;i++){offs.push([R(-6,6),R(-3,3),R(-5,5),R(0,6)]);school.setColorAt(i,C(["#ffb547","#ffe36e","#7fd6ff","#ff7a5c"][i%4]));}S.add(school);
  const dm=new T.Object3D();up.push(t=>{const a=t*.12,cx=Math.cos(a)*F.W(-70)*.5,cz=-70+Math.sin(a)*24,cy=14+Math.sin(t*.3)*3;offs.forEach((o,i)=>{dm.position.set(cx+o[0]+Math.sin(t+o[3])*.6,cy+o[1]+Math.sin(t*1.3+o[3])*.4,cz+o[2]);dm.rotation.set(0,-a-Math.PI/2*0+Math.PI,0);dm.rotation.y=Math.atan2(Math.cos(a),Math.sin(a))*-1+Math.PI;dm.scale.setScalar(.55);dm.updateMatrix();school.setMatrixAt(i,dm.matrix);});school.instanceMatrix.needsUpdate=true;});
  /* 거북: 천천히 지나감, 앞발 젓기 */
  const tu=new T.Group();const sh2=new T.Mesh(new T.SphereGeometry(2,12,8,0,6.283,0,1.6),std("#6a8a4a",{roughness:.7}));sh2.scale.set(1.2,.55,1);tu.add(sh2);const hd=new T.Mesh(new T.SphereGeometry(.6,8,6),std("#9ab07a"));hd.position.set(2.8,.1,0);tu.add(hd);
  const fl=[];[[1.4,1],[1.4,-1],[-1.6,1],[-1.6,-1]].forEach(([x,sd])=>{const f=new T.Mesh(new T.BoxGeometry(1.8,.12,.7),std("#9ab07a"));f.geometry.translate(0,0,sd*.9);f.position.set(x,0,sd*1.4);tu.add(f);fl.push([f,sd,x]);});S.add(tu);
  up.push(t=>{const k=((t+8)%40)/40;const z=-55,w=F.W(z)*1.3;tu.position.set(lerp(w,-w,k),22+Math.sin(t*.4)*2,z);tu.rotation.y=Math.PI;fl.forEach(([f,sd,x])=>{f.rotation.x=sd*Math.sin(t*1.6+(x>0?0:1.5))*.5;});});
  /* 해파리: 위아래로 오므렸다 폈다 */
  const jf=[];for(let i=0;i<(MOB?2:4);i++){const g=new T.Group();const bell=new T.Mesh(new T.SphereGeometry(1.4,14,10,0,6.283,0,1.5),new T.MeshStandardMaterial({color:C("#f0b8ff"),transparent:true,opacity:.55,emissive:C("#b06ad8"),emissiveIntensity:.5,side:T.DoubleSide}));g.add(bell);
    for(let k=0;k<6;k++){const tn=new T.Mesh(new T.CylinderGeometry(.04,.02,4,3),new T.MeshBasicMaterial({color:C("#f0c8ff"),transparent:true,opacity:.5}));tn.position.set(Math.cos(k)*.8,-2,Math.sin(k)*.8);g.add(tn);}S.add(g);jf.push({g,bell,ph:R(0,6),x:R(-1,1),z:R(-80,-30)});}
  up.push(t=>jf.forEach(j=>{const s=1+.12*Math.sin(t*1.5+j.ph);j.bell.scale.set(s,1/s,s);j.g.position.set(j.x*F.W(j.z)*.7,10+((t*.8+j.ph*5)%30),j.z);}));
  /* 물방울: 상자에서 한 줄, 그리고 여기저기 */
  S.add(particles(MOB?50:110,{size:.45,op:.7,spawn(s,f){const fromC=Math.random()<.4;s.z=fromC?cz:R(-100,-10);s.x=fromC?cx+R(-.5,.5):R(-F.W(s.z),F.W(s.z));s.y=fromC?cy+2:(f?R(0,40):0);s.v=R(2,5);s.ph=R(0,6);s.r=.85;s.g=.95;s.bl=1;},step(s,t,dt){s.y+=s.v*dt;s.x+=Math.sin(t*2+s.ph)*.4*dt;if(s.y>50)s.dead=true;}}));
  /* 멀리 상어·가오리 그림자 */
  const shk=new T.Mesh(fishG,new T.MeshBasicMaterial({color:C("#0a3a5a")}));shk.scale.set(6,4,6);S.add(shk);up.push(t=>{const k=((t+20)%50)/50;shk.position.set(lerp(-1,1,k)*F.W(-200)*1.3,35,-200);});
};
/* 별빛 천문대: 은하수와 수많은 별, 별자리 선, 지평선 빛과 겹친 산줄기, 별을 비추는 호수, 언덕 위 돔 천문대(틈으로 나온 망원경, 창문 불빛), 낮은 오로라, 별똥별, 반딧불 */
P.starobs=function(S,F,up){
  S.fog=new T.Fog(C("#0a1430"),120,620);
  S.add(sky({top:"#02040e",mid:"#0a1438",hz:"#2a3a6a",low:"#060a1a",sunDir:new T.Vector3(0,0,-1),sunCol:"#5a6ab0",glow:.35,glowPow:6,hzw:.2}));
  S.add(stars(MOB?600:1400,99,.03));
  /* 은하수: 하늘을 비스듬히 가로지르는 띠 */
  const mw=new T.Mesh(new T.PlaneGeometry(1400,260),new T.MeshBasicMaterial({map:canvasTex(512,128,(c,w,h)=>{const R=rnd(4);for(let i=0;i<260;i++){const x=R(0,w),y=h/2+R(-1,1)*R(0,1)*h*.4,r=R(6,26);const g=c.createRadialGradient(x,y,0,x,y,r);const col=["200,190,255","255,220,200","170,200,255"][i%3];g.addColorStop(0,`rgba(${col},${R(.05,.14)})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
      for(let i=0;i<2600;i++){c.fillStyle=`rgba(255,255,255,${R(.2,.9)})`;c.fillRect(R(0,w),h/2+R(-1,1)*R(0,1)*R(0,1)*h*.5,1,1);}for(let i=0;i<30;i++){c.fillStyle="rgba(10,8,20,.35)";c.beginPath();c.ellipse(R(0,w),h/2+R(-8,8),R(10,40),R(2,5),R(-.2,.2),0,7);c.fill();}},"milky"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
  mw.position.set(0,260,-700);mw.rotation.z=.45;mw.lookAt(0,F.cy,F.cz);mw.rotateZ(.5);S.add(mw);
  /* 별자리 */
  const cst=[[-.3,.55],[-.22,.62],[-.12,.6],[-.05,.66],[.04,.6],[.02,.52],[-.08,.5]].map(q=>new T.Vector3(q[0]*900,q[1]*600+40,-700));
  S.add(new T.Line(new T.BufferGeometry().setFromPoints(cst),new T.LineBasicMaterial({color:C("#8aa0ff"),transparent:true,opacity:.25,fog:false})));cst.forEach(v=>{const s=sprite("#ffffff",8,.9,true);s.position.copy(v);S.add(s);});
  S.add(ridge({z:-600,w:900,base:-4,h:70,col:"#1a2448",col2:"#2a3a68",seed:41,fog:false}));S.add(ridge({z:-480,w:760,base:-4,h:44,col:"#0e1630",col2:"#141e40",seed:43,fog:false}));
  S.add(new T.HemisphereLight(C("#3a4a8a"),C("#0a0a18"),.7));const dl=new T.DirectionalLight(C("#b8c8ff"),.6);dl.position.set(-40,80,30);S.add(dl);
  /* 호수: 하늘을 비춤 */
  const lake=new T.Mesh(new T.PlaneGeometry(1400,300),new T.MeshStandardMaterial({color:C("#0a1430"),roughness:.05,metalness:.9,emissive:C("#101a40"),emissiveIntensity:.5}));lake.rotation.x=-Math.PI/2;lake.position.set(0,-.6,-320);S.add(lake);
  const gy=land(S,{amp:50,near:10,seed:21,cols:["#121a30","#1a2238","#141c34"],fn:(x,z)=>z<-160?-30:0});
  /* 언덕 위 천문대 */
  const oz=-90,ox=F.port?F.W(oz)*.25:F.W(oz)*.45,oy=gy(ox,oz),p=[];
  p.push([new T.CylinderGeometry(7,7.5,9,24),"#d8dce8",mat(ox,oy+4.5,oz)]);p.push([new T.SphereGeometry(7.2,24,12,0,6.283,0,1.57),"#c8ccd8",mat(ox,oy+9,oz)]);
  p.push([new T.BoxGeometry(2.6,7.5,.5),"#1a1e2a",mat(ox,oy+12.6,oz+6.3,-.55,0,0)]);p.push([new T.CylinderGeometry(.8,1,9,10),"#4a4e5a",mat(ox,oy+15,oz+5,-.9,0,0)]);
  p.push([new T.BoxGeometry(10,4,8),"#c8ccd8",mat(ox-9,oy+2,oz+2)]);p.push([new T.BoxGeometry(1.6,2.8,.2),"#3a2a1a",mat(ox-6,oy+1.4,oz+6.1)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:false})));
  const wm=new T.MeshBasicMaterial({color:C("#ffd890"),toneMapped:false});[[-12,2.3],[-9,2.3]].forEach(q=>{const w=new T.Mesh(new T.PlaneGeometry(1.6,1.4),wm);w.position.set(ox+q[0],oy+q[1],oz+6.05);S.add(w);});
  const ol=new T.PointLight(C("#ffcf80"),60,30,1.6);ol.position.set(ox-10,oy+3,oz+10);S.add(ol);
  /* 낮은 오로라 */
  const auM=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false,
    vertexShader:"uniform float t;varying vec2 vU;void main(){vU=uv;vec3 p=position;p.z+=sin(p.x*.01+t*.2)*30.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}",
    fragmentShader:"uniform float t;varying vec2 vU;void main(){float a=smoothstep(0.,.3,vU.y)*(1.-smoothstep(.4,1.,vU.y))*(.5+.5*sin(vU.x*30.+t*.25));gl_FragColor=vec4(vec3(.3,1.,.7)*a*.15,1.);}"});
  const au=new T.Mesh(new T.PlaneGeometry(1000,90,80,1),auM);au.position.set(-100,80,-560);S.add(au);up.push(t=>auM.uniforms.t.value=t);
  /* 별똥별: 가끔 하나, 빛 꼬리가 천천히 사라짐 */
  const shoot=new T.Mesh(new T.PlaneGeometry(40,.6),new T.MeshBasicMaterial({map:canvasTex(128,4,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(1,"rgba(255,255,255,1)");c.fillStyle=g;c.fillRect(0,0,w,h);},"shoot"),transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));S.add(shoot);
  up.push(t=>{const k=(t%9)/1.4;shoot.visible=k<1&&!RM();if(!shoot.visible)return;const n=Math.floor(t/9),x0=((n*137)%300)-150;shoot.position.set(x0+k*60,200-k*30,-500);shoot.rotation.z=-.45;shoot.material.opacity=Math.sin(k*Math.PI);});
  /* 반딧불 */
  S.add(particles(MOB?30:60,{size:.4,add:true,spawn(s){s.z=-15-Math.random()*50;s.x=(Math.random()-.5)*F.W(s.z)*2;s.y=Math.random()*4+.5;s.ph=Math.random()*6;s.r=.8;s.g=1;s.bl=.5;},step(s,t,dt){s.x+=Math.sin(t*.5+s.ph)*.5*dt;s.y+=Math.cos(t*.6+s.ph)*.3*dt;s.b=.3+.7*Math.max(0,Math.sin(t*.9+s.ph));}}));
};

/* 우주 공통: 검은 하늘, 많은 별 */
function space(S,o){S.background=C(o.bg||"#02030a");S.add(stars(MOB?700:1600,o.seed||5,-1));S.add(new T.AmbientLight(C("#8890b0"),.35));}
/* 성운 덩어리: 색 구름 스프라이트를 겹쳐 쌓음(아주 천천히 돎) */
function nebula(S,up,o){const R=rnd(o.seed||8),g=new T.Group();for(let i=0;i<(MOB?o.n*.6:o.n);i++){const a=R(0,6.28),r=Math.pow(R(0,1),.6)*o.r;const s=sprite(o.cols[i%o.cols.length],R(o.s0,o.s1),R(.12,.32),true,puffTex());s.position.set(Math.cos(a)*r,Math.sin(a)*r*.7,R(-30,30));s.material.rotation=R(0,6);g.add(s);}
  g.position.copy(o.pos);S.add(g);up.push(t=>{g.rotation.z=t*(o.spin||.004);});return g;}
/* 초신성: 색 가스 성운, 폭발에서 뻗는 가는 줄기, 천천히 도는 빛살 두 겹, 퍼져 나가는 충격파 고리, 흩어지는 물질, 흰 중심과 금빛·장밋빛 빛무리, 앞쪽의 어두운 행성과 위성 */
P.nova=function(S,F,up){space(S,{seed:31});
  const cz=-400,cx=F.port?0:F.W(cz)*.18,cy=F.Y(cz,.3),c=new T.Vector3(cx,cy,cz);
  nebula(S,up,{seed:8,n:60,r:190,s0:80,s1:220,cols:["#ff5a8a","#a05aff","#5a8aff","#ff9a4a"],pos:c});
  /* 빛살: 가는 삼각형 띠가 중심에서 뻗어 서로 반대로 돎 */
  const rays=(n,len,col,op)=>{const pos=[];const R=rnd(n);for(let i=0;i<n;i++){const a=i/n*6.28+R(0,.2),w=R(.01,.03),L=len*R(.5,1);pos.push(0,0,0,Math.cos(a-w)*L,Math.sin(a-w)*L,0,Math.cos(a+w)*L,Math.sin(a+w)*L,0);}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));const cl=[];for(let i=0;i<pos.length/9;i++)cl.push(1,1,1,0,0,0,0,0,0);g.setAttribute("color",new T.Float32BufferAttribute(cl,3));
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:C(col),vertexColors:true,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.position.copy(c);S.add(m);return m;};
  const r1=rays(36,240,"#ffd8a0",.55),r2=rays(24,170,"#ff9ac0",.45);up.push(t=>{r1.rotation.z=t*.02;r2.rotation.z=-t*.03;});
  /* 충격파 고리 */
  const rings=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.RingGeometry(.96,1,96),new T.MeshBasicMaterial({color:C("#ffc8e0"),transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.position.copy(c);m.rotation.x=.35;S.add(m);rings.push([m,i/3]);}
  up.push(t=>rings.forEach(([m,o])=>{const k=(t*.05+o)%1;m.scale.setScalar(20+k*300);m.material.opacity=(1-k)*.3;}));
  /* 흩어지는 물질 */
  S.add(particles(MOB?120:260,{size:2.2,add:true,spawn(s,f){const a=Math.random()*6.28,b=(Math.random()-.5)*1.2;s.d=new T.Vector3(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));s.k=f?Math.random():0;s.v=.04+Math.random()*.05;const col=C(["#ffe0b0","#ff9ac0","#b8a0ff"][Math.floor(Math.random()*3)]);s.r=col.r;s.g=col.g;s.bl=col.b;},
    step(s,t,dt){s.k+=s.v*dt;if(s.k>1){s.dead=true;return;}const r=s.k*300;s.x=c.x+s.d.x*r;s.y=c.y+s.d.y*r;s.z=c.z+s.d.z*r;s.b=1-s.k;}}));
  /* 중심: 흰 심장, 금빛·장밋빛 빛무리, 가로 빛줄 */
  [["#ffffff",40,1],["#ffe6a8",120,.6],["#ff8ab8",260,.35]].forEach(q=>{const s=sprite(q[0],q[1],q[2],true);s.position.copy(c);S.add(s);});
  const streak=sprite("#fff0d8",1,.5,true);streak.scale.set(500,8,1);streak.position.copy(c);S.add(streak);up.push(t=>{streak.material.opacity=.4+.06*Math.sin(t*.6);});
  /* 어두운 행성(빛을 받는 가장자리)과 위성 */
  const pl=new T.Mesh(new T.SphereGeometry(1,48,32),new T.MeshStandardMaterial({color:C("#3a3048"),roughness:.9}));const px=F.port?-F.W(-140)*.3:-F.W(-140)*.5;pl.scale.setScalar(F.port?26:38);pl.position.set(px,F.Y(-140,-.35),-140);S.add(pl);
  const ld=new T.DirectionalLight(C("#ffd8c0"),2.2);ld.position.copy(c);ld.target=pl;S.add(ld);
  const mo=new T.Mesh(new T.SphereGeometry(5,24,16),new T.MeshStandardMaterial({color:C("#8a8090"),roughness:1}));S.add(mo);up.push(t=>{const a=t*.08;mo.position.set(px+Math.cos(a)*60,pl.position.y+Math.sin(a)*12,-140+Math.sin(a)*40);pl.rotation.y=t*.02;});
};
/* 블랙홀: 검은 그림자, 둘레로 휘어 도는 빛의 고리, 가로지르는 뜨거운 원반(다가오는 쪽이 더 밝음), 안쪽으로 끌려 도는 별, 넓은 빛, 천천히 지나는 빛띠 */
P.blackhole=function(S,F,up){space(S,{seed:41});
  const cz=-300,c=new T.Vector3(F.port?0:F.W(cz)*.15,F.Y(cz,.15),cz),Rs=F.port?34:46;
  const glow=sprite("#ffb070",Rs*9,.28,true);glow.position.copy(c);S.add(glow);
  /* 원반: 셰이더로 줄무늬가 돌고 왼쪽(다가오는 쪽)이 밝음 */
  const dm=(lensed)=>new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:"varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform float t;varying vec2 vU;varying vec3 vP;float h(float n){return fract(sin(n)*43758.5);}void main(){float r=length(vP.xy);float a=atan(vP.y,vP.x);float rn=(r-1.13)/2.6;if(rn<0.||rn>1.)discard;"+
      "float sw=a+t*.35/(r*r*.25)+r*1.6;float bands=.55+.45*sin(sw*7.+sin(r*9.)*2.)*sin(r*23.);float dop=.6+.6*cos(a+3.14159)*"+(lensed?".3":"1.")+";float fall=pow(1.-rn,1.6)*smoothstep(0.,.06,rn);"+
      "vec3 col=mix(vec3(1.,.95,.8),vec3(1.,.45,.12),rn);gl_FragColor=vec4(col*fall*bands*dop*"+(lensed?".9":"1.3")+",1.);}"});
  const disk=new T.Mesh(new T.RingGeometry(1.15,3.75,128,8),dm(false));disk.scale.setScalar(Rs);disk.position.copy(c);disk.rotation.x=-Math.PI/2+.2;disk.rotation.z=.15;S.add(disk);
  /* 뒤쪽 원반이 휘어 위아래로 보이는 고리 */
  const lens=new T.Mesh(new T.RingGeometry(1.12,1.75,128,4),dm(true));lens.scale.setScalar(Rs);lens.position.copy(c).add(new T.Vector3(0,0,-2));S.add(lens);
  const hole=new T.Mesh(new T.CircleGeometry(1.05,64),new T.MeshBasicMaterial({color:C("#000000")}));hole.scale.setScalar(Rs);hole.position.copy(c).add(new T.Vector3(0,0,1));S.add(hole);
  const ring=new T.Mesh(new T.RingGeometry(1.05,1.12,96),new T.MeshBasicMaterial({color:C("#fff0d0"),transparent:true,opacity:.8,blending:T.AdditiveBlending,toneMapped:false}));ring.scale.setScalar(Rs);ring.position.copy(c).add(new T.Vector3(0,0,1.2));S.add(ring);
  up.push(t=>{disk.material.uniforms.t.value=t;lens.material.uniforms.t.value=t;ring.material.opacity=.7+.1*Math.sin(t*.7);});
  /* 끌려 도는 별: 나선으로 천천히 안쪽으로 */
  S.add(particles(MOB?120:260,{size:1.6,add:true,spawn(s,f){s.a=Math.random()*6.28;s.r=Rs*(f?1.3+Math.random()*7:8);s.e=Math.random()*.3+.1;s.r0=1;s.g=.9;s.bl=.8;s.r1=1;s.r=s.r;s.rr=s.r;s.r=1;s.g=.92;s.bl=.85;},
    step(s,t,dt){s.rr-=dt*(2+60/s.rr*Rs/40);s.a+=dt*(Rs*1.2/s.rr);if(s.rr<Rs*1.1){s.dead=true;return;}s.x=c.x+Math.cos(s.a)*s.rr;s.y=c.y+Math.sin(s.a)*s.rr*s.e*1.5;s.z=c.z+Math.sin(s.a)*s.rr*.6;s.b=Math.min(1,(s.rr/Rs-1.1)*.6);}}));
};
/* 빅뱅: 공간이 생겨나 늘어남. 금빛 격자가 계속 벌어지고 그 위의 은하들이 서로 멀어짐, 공간 전체에 은은한 따뜻한 빛 */
P.bigbang=function(S,F,up){space(S,{seed:51,bg:"#0a0614"});
  nebula(S,up,{seed:9,n:40,r:500,s0:200,s1:420,cols:["#c86eff","#6ea0ff","#ff78be","#ffb070"],pos:new T.Vector3(0,F.Y(-600,.3),-600),spin:.002});
  const breath=sprite("#ffd8a0",900,.12,true);breath.position.set(0,60,-650);S.add(breath);up.push(t=>{breath.material.opacity=.1+.04*Math.sin(t*.25);});
  /* 늘어나는 격자: 원근 격자를 크기만 키우고, 새 줄이 사이에 생겨남 */
  const gm=new T.ShaderMaterial({uniforms:{t:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:"varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader:"uniform float t;varying vec3 vW;float ln(vec2 p,float s){vec2 g=abs(fract(p/s-.5)-.5)*s;return 1.-smoothstep(0.,.12*s/8.,min(g.x,g.y));}void main(){float ph=fract(t*.04);float s=8.*pow(2.,ph);"+
      "float a=ln(vW.xz,s)*1.+ln(vW.xz,s*.5)*ph;float far=1.-smoothstep(40.,520.,length(vW.xz-vec2(0.,-60.)));gl_FragColor=vec4(vec3(1.,.78,.4)*a*far*.5,1.);}"});
  const grid=new T.Mesh(new T.PlaneGeometry(1600,1200),gm);grid.rotation.x=-Math.PI/2;grid.position.set(0,-6,-300);S.add(grid);up.push(t=>gm.uniforms.t.value=t);
  /* 은하: 나선 모양 스프라이트, 서로 멀어짐 */
  const gt=canvasTex(128,128,(c)=>{c.translate(64,64);for(let i=0;i<900;i++){const k=i/900,a=k*12+(i%2)*Math.PI,r=k*58;const x=Math.cos(a)*r+(Math.random()-.5)*8,y=Math.sin(a)*r*.6+(Math.random()-.5)*6;c.fillStyle=`rgba(255,${200+Math.random()*55|0},${170+Math.random()*80|0},${(1-k)*.6})`;c.fillRect(x,y,1.5,1.5);}
    const g=c.createRadialGradient(0,0,0,0,0,18);g.addColorStop(0,"rgba(255,240,210,.9)");g.addColorStop(1,"rgba(255,240,210,0)");c.fillStyle=g;c.fillRect(-20,-20,40,40);},"galaxy");
  const gs=[];const R=rnd(51);for(let i=0;i<(MOB?14:26);i++){const s=sprite(["#ffffff","#c8d8ff","#ffd8e8"][i%3],R(14,40),.85,true,gt);s.material.rotation=R(0,6);const d=new T.Vector3(R(-1,1),R(-.2,.6),R(-1,.3)).normalize();S.add(s);gs.push({s,d,o:R(0,1),sp:R(.02,.04)});}
  const cen=new T.Vector3(0,F.Y(-300,.15),-300);up.push(t=>gs.forEach(g=>{const k=(g.o+t*g.sp)%1,r=40+k*k*420;g.s.position.copy(cen).addScaledVector(g.d,r);g.s.material.opacity=Math.min(1,k*6)*(1-Math.max(0,k-.85)/.15)*.9;}));
  /* 대표 요소: 가운데의 큰 나선은하 */
  const big=sprite("#fff0e0",F.port?150:220,.95,true,gt);big.position.set(F.port?0:F.W(-320)*.1,F.Y(-320,.35),-320);S.add(big);up.push(t=>{big.material.rotation=t*.02;});
};

/* 실내 공통: 나뭇결 바닥, 벽돌·벽지 벽 무늬 */
function woodTex(base,line,key){return patTex(256,256,(c,w,h)=>{c.fillStyle=base;c.fillRect(0,0,w,h);for(let i=0;i<8;i++){c.fillStyle=`rgba(0,0,0,${.06+(i%3)*.04})`;c.fillRect(0,i*32,w,1.5);for(let k=0;k<40;k++){c.strokeStyle=line;c.globalAlpha=.12;c.beginPath();const y=i*32+Math.random()*32;c.moveTo(0,y);c.bezierCurveTo(w*.3,y+Math.random()*4-2,w*.6,y+Math.random()*4-2,w,y);c.stroke();}c.globalAlpha=1;c.fillStyle="rgba(0,0,0,.15)";c.fillRect(((i*97)%256),i*32,1.5,32);}},6,6,key);}
function brickTex(key,base,mortar){return patTex(256,256,(c,w,h)=>{c.fillStyle=mortar;c.fillRect(0,0,w,h);const R=rnd(3);for(let r=0;r<8;r++)for(let k=0;k<5;k++){const x=k*52+(r%2)*26-26,y=r*32;const v=R(.8,1.15);const b=C(base).multiplyScalar(v);c.fillStyle="#"+b.getHexString();c.fillRect(x+2,y+2,48,28);}},8,4,key);}
/* 선술집의 밤: 벽돌 벽, 눈 내리는 창, 다트 과녁(꽂힌 다트 셋), 천천히 숨 쉬는 등불 셋, 앞쪽 바 카운터와 잔들 */
P.g3pub=function(S,F,up){
  const z=-60,rm=room(S,F,{z,h:F.H(z)*2.6,floorM:std("#ffffff",{map:woodTex("#5a3a22","#2a1a0a","w_pub"),flatShading:false}),wallM:std("#ffffff",{map:brickTex("b_pub","#9a4a32","#4a3a30"),flatShading:false,roughness:.95}),ceil:"#2a1a12"});
  S.add(new T.HemisphereLight(C("#ffc890"),C("#3a2418"),.7));{const fl=new T.PointLight(C("#ffb870"),60,40,1.2);fl.position.set(0,8,13);S.add(fl);}
  /* 천장 들보 */
  const p=[];for(let i=0;i<5;i++)p.push([new T.BoxGeometry(rm.W*2,1.2,1.4),"#3a2414",mat(0,rm.H-.6,z+10+i*16)]);
  /* 창문(밖은 밤과 눈) */
  const wx=-rm.W*.55,wy=F.Y(z,.28);p.push([new T.BoxGeometry(16,12,.6),"#4a2c18",mat(wx,wy,z+.3)]);
  const win=new T.Mesh(new T.PlaneGeometry(14,10),new T.MeshBasicMaterial({color:C("#1a2a4a")}));win.position.set(wx,wy,z+.7);S.add(win);
  p.push([new T.BoxGeometry(.5,10,.4),"#4a2c18",mat(wx,wy,z+.9)]);p.push([new T.BoxGeometry(14,.5,.4),"#4a2c18",mat(wx,wy,z+.9)]);
  S.add(particles(40,{size:.25,att:true,spawn(s,f){s.x=wx+(Math.random()-.5)*13;s.y=f?wy+(Math.random()-.5)*9:wy+5;s.z=z+.8;s.r=1;s.g=1;s.bl=1;s.v=Math.random()*.6+.4;},step(s,t,dt){s.y-=s.v*dt;s.x+=Math.sin(t+s.v*9)*.2*dt;if(s.y<wy-4.8)s.dead=true;}}));
  /* 다트 과녁(대표 요소): 캐비닛, 둥근 판과 칸, 꽂힌 다트 */
  const bx=F.port?rm.W*.2:rm.W*.3,by=F.Y(z,.12);p.push([new T.BoxGeometry(14,16,1),"#3a1e10",mat(bx,by,z+.5)]);
  const board=new T.Mesh(new T.CircleGeometry(5,64),new T.MeshStandardMaterial({map:canvasTex(256,256,(c)=>{c.translate(128,128);const cols=["#1a1a1a","#f2e6c8"],rc=["#c8323e","#2a8a4a"];for(let i=0;i<20;i++){const a0=i/20*6.283-Math.PI/20,a1=a0+6.283/20;
      [[120,100,rc[i%2]],[100,64,cols[i%2]],[64,58,rc[i%2]],[58,14,cols[i%2]]].forEach(q=>{c.fillStyle=q[2];c.beginPath();c.arc(0,0,q[0],a0,a1);c.arc(0,0,q[1],a1,a0,true);c.fill();});}
      c.fillStyle="#2a8a4a";c.beginPath();c.arc(0,0,14,0,7);c.fill();c.fillStyle="#c8323e";c.beginPath();c.arc(0,0,6,0,7);c.fill();c.strokeStyle="#c8c8c8";c.lineWidth=1;for(const r of[120,100,64,58,14,6]){c.beginPath();c.arc(0,0,r,0,7);c.stroke();}},"dboard"),roughness:.8}));
  board.position.set(bx,by,z+1.1);S.add(board);
  [[.8,1.2],[-1.6,-.4],[.3,-2.2]].forEach(q=>{p.push([new T.CylinderGeometry(.08,.06,2.2,6),"#c8c8d0",mat(bx+q[0],by+q[1],z+2.2,Math.PI/2,0,0)]);p.push([new T.ConeGeometry(.5,.9,3),"#e8323e",mat(bx+q[0],by+q[1],z+3.4,-Math.PI/2,0,0)]);});
  /* 뒷벽 선반과 술병 */
  {const sy=F.Y(z,-.12),sx=F.port?-rm.W*.1:-rm.W*.05,R=rnd(9),q=[];for(let r=0;r<2;r++){q.push([new T.BoxGeometry(22,.5,2),"#4a2814",mat(sx,sy+r*5,z+1)]);for(let i=0;i<11;i++){const h=R(2.4,3.6),c=["#2a6a3a","#6a2a1a","#c8a050","#3a3a6a","#8a5a2a"][Math.floor(R(0,5))];q.push([new T.CylinderGeometry(.45,.55,h,10),c,mat(sx-10+i*2,sy+r*5+.25+h/2,z+1.2)]);q.push([new T.CylinderGeometry(.16,.2,1,8),c,mat(sx-10+i*2,sy+r*5+.25+h+.5,z+1.2)]);}}
   S.add(new T.Mesh(merge(q),new T.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:.1,flatShading:false})));}
  /* 바 카운터와 잔 */
  const cz=3;p.push([new T.BoxGeometry(rm.W*2,2.2,4),"#4a2814",mat(0,1.1,cz)]);p.push([new T.BoxGeometry(rm.W*2,.35,5),"#7a4422",mat(0,2.35,cz)]);p.push([new T.BoxGeometry(rm.W*2,.18,.18),"#c8a040",mat(0,.5,cz+2.2)]);for(let i=-8;i<=8;i++)p.push([new T.BoxGeometry(.12,2,.1),"#3a1e0e",mat(i*2.4,1.1,cz+2.02)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.8,flatShading:true})));
  const glassM=new T.MeshStandardMaterial({color:C("#ffe8b0"),transparent:true,opacity:.4,roughness:.05,metalness:.1});const beerM=new T.MeshStandardMaterial({color:C("#e8a020"),emissive:C("#6a3a00"),emissiveIntensity:.4});
  for(let i=0;i<(F.port?3:6);i++){const x=(i/(F.port?2:5)-.5)*F.W(cz)*1.3,g=new T.Mesh(new T.CylinderGeometry(.36,.31,1.1,14),glassM);g.position.set(x,3.07,cz+(i%2)*.8-.6);S.add(g);const b=new T.Mesh(new T.CylinderGeometry(.32,.28,.8,14),beerM);b.position.set(x,2.97,cz+(i%2)*.8-.6);S.add(b);
    const fo=new T.Mesh(new T.CylinderGeometry(.34,.32,.2,14),std("#fff8e8"));fo.position.set(x,3.47,cz+(i%2)*.8-.6);S.add(fo);}
  /* 등불 셋: 따뜻한 빛이 아주 천천히 숨 쉼(깜빡임 없음) */
  const lamps=[-.55,0,.55].map((f,i)=>hangLamp(S,f*F.W(z+24)*1.1,F.Y(z+24,.62),z+24,{shade:"#2a4a2a",col:"#ffc070",i:110,d:70,cord:F.H(z+24),s:1.4,beam:F.Y(z+24,.62),bop:.05}));
  up.push(t=>lamps.forEach((l,i)=>{const k=.85+.15*Math.sin(t*.5+i*2.1);l.l.intensity=440*k;l.bulb.material.opacity=.9*k;}));
};
/* 달밤 볼링장: 저 멀리 핀 위에 달과 별 그림, 레인 셋이 멀리 이어지고(화살표·도랑), 레인 불빛이 핀 쪽으로 천천히 흘러감, 핀 */
P.g3alley=function(S,F,up){
  S.background=C("#0a0a1a");S.fog=new T.Fog(C("#0a0a1a"),80,300);
  S.add(new T.HemisphereLight(C("#b0b0f0"),C("#2a2030"),1.1));const dla=new T.DirectionalLight(C("#ffffff"),.6);dla.position.set(0,40,20);S.add(dla);
  const LW=F.port?7:9,lanes=F.port?[0]:[-1,0,1],L=120;
  const laneTex=patTex(64,512,(c,w,h)=>{c.fillStyle="#d8a868";c.fillRect(0,0,w,h);for(let i=0;i<16;i++){c.fillStyle=`rgba(${120+i%3*20},70,30,.18)`;c.fillRect(i*4,0,1,h);}c.fillStyle="rgba(255,255,255,.08)";c.fillRect(0,0,w,h);},1,1,"lane");
  const p=[];lanes.forEach(k=>{const x=k*(LW+4);const ln=new T.Mesh(new T.PlaneGeometry(LW,L),new T.MeshStandardMaterial({map:laneTex,roughness:.15,metalness:.15}));ln.rotation.x=-Math.PI/2;ln.position.set(x,0,-L/2+10);S.add(ln);
    [-1,1].forEach(sd=>p.push([new T.CylinderGeometry(1,1,L,10,1,true,0,Math.PI),"#2a2a34",mat(x+sd*(LW/2+1),.4,-L/2+10,Math.PI/2,0,Math.PI)]));
    for(let a=0;a<7;a++)p.push([new T.ConeGeometry(.35,1,3),"#6a3a1e",mat(x+(a-3)*LW/8,.03,-22-Math.abs(a-3)*1.4,-Math.PI/2,0,0)]);
    /* 핀 열 개 */
    const pz=-L+16;let n=0;for(let r=0;r<4;r++)for(let c2=0;c2<=r;c2++){const px=x+(c2-r/2)*1.4,zz=pz-r*1.25;const pin=new T.LatheGeometry([[0,0],[.35,.1],[.48,.8],[.3,1.6],[.2,2.1],[.32,2.6],[.25,3],[0,3.1]].map(q=>new T.Vector2(q[0],q[1])),10);
      p.push([pin,"#f6f6f2",mat(px,0,zz,0,0,0,1.3,1.3,1.3)]);p.push([new T.CylinderGeometry(.24,.26,.25,10),"#c8323e",mat(px,2.75,zz,0,0,0,1.3,1,1.3)]);n++;}});
  /* 레인 사이·옆 바닥, 뒤 가림판(달과 언덕 그림) */
  const fl=new T.Mesh(new T.PlaneGeometry(400,L+40),std("#1a1a2a",{flatShading:false,roughness:.5}));fl.rotation.x=-Math.PI/2;fl.position.set(0,-.05,-L/2);S.add(fl);
  const mask=new T.Mesh(new T.PlaneGeometry(F.W(-L)*2.4,F.H(-L)*1.6),new T.MeshBasicMaterial({map:canvasTex(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#0a0a2a");g.addColorStop(1,"#2a1a4a");c.fillStyle=g;c.fillRect(0,0,w,h);
      for(let i=0;i<120;i++){c.fillStyle=`rgba(255,255,255,${Math.random()*.8})`;c.fillRect(Math.random()*w,Math.random()*h*.7,1.2,1.2);}c.fillStyle="#fff2c0";c.beginPath();c.arc(w*.72,h*.3,26,0,7);c.fill();c.fillStyle="#1a1438";c.beginPath();c.moveTo(0,h);for(let x=0;x<=w;x+=16)c.lineTo(x,h*.72-Math.sin(x/60)*18-Math.sin(x/23)*6);c.lineTo(w,h);c.fill();},"alleymask")}));
  mask.position.set(0,F.H(-L)*1.2,-L-6);S.add(mask);
  p.push([new T.BoxGeometry(F.W(-L)*2.4,3,2),"#2a2a3a",mat(0,F.H(-L)*.38,-L-4)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,flatShading:false})));
  /* 핀 위 조명, 레인 위를 흘러가는 빛 띠 */
  const pl=new T.PointLight(C("#fff0d0"),3000,80,1.2);pl.position.set(0,10,-L+20);S.add(pl);
  const bands=[];lanes.forEach((k,i)=>{for(let b=0;b<2;b++){const m=new T.Mesh(new T.PlaneGeometry(LW*.9,10),new T.MeshBasicMaterial({color:C(["#6ab0ff","#ff7ab8","#ffd86a"][(i+b)%3]),transparent:true,opacity:.22,blending:T.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;S.add(m);bands.push([m,k*(LW+4),b*.5+i*.17]);}});
  up.push(t=>bands.forEach(([m,x,o])=>{const k=(t*.08+o)%1;m.position.set(x,.06,10-k*L);m.material.opacity=.22*Math.sin(k*Math.PI);}));
  /* 앞쪽 공 받침과 공 */
  const bx=F.port?F.W(-14)*.55:F.W(-14)*.65;const rack=new T.Mesh(new T.BoxGeometry(6,3,3),std("#3a3a4a"));rack.position.set(bx,1.5,-14);S.add(rack);
  ["#3a5ad8","#c8323e","#2aa86a"].forEach((c,i)=>{const b=new T.Mesh(new T.SphereGeometry(.95,20,14),new T.MeshStandardMaterial({color:C(c),roughness:.15,metalness:.2}));b.position.set(bx-2+i*2,3.9,-14);S.add(b);});
};
/* 늦은 당구장: 어두운 방, 초록 천 당구대 위 낮은 등 하나, 공 몇 개와 큐, 천천히 피어오르는 연기 */
P.g3pool=function(S,F,up){
  const z=-60,rm=room(S,F,{z,h:F.H(z)*2.4,floorM:std("#ffffff",{map:woodTex("#3a2416","#1a0a04","w_pool"),flatShading:false}),wall:"#2e4a40",ceil:"#0e1210"});
  S.background=C("#050807");S.add(new T.HemisphereLight(C("#8ab0a0"),C("#2a2018"),1.8));
  /* 이 장면만 카메라를 조금 높여 당구대 위 초록 천이 보이게 */
  if(F.cam){F.cam.position.y=F.port?12:10;F.cam.lookAt(0,F.port?3:2.5,-60);}
  const tz=F.port?-12:-16,tx=F.port?0:F.W(tz)*.12,p=[];const TG=new T.Group();TG.position.set(tx,0,tz);TG.scale.setScalar(.7);TG.position.x=tx*(1-.7);TG.position.z=tz*(1-.7);S.add(TG);
  p.push([new T.BoxGeometry(22,1.2,12),"#4a2814",mat(tx,6,tz)]);[[-9,-4.5],[9,-4.5],[-9,4.5],[9,4.5]].forEach(q=>p.push([new T.CylinderGeometry(.8,.6,5.6,8),"#3a1e0e",mat(tx+q[0],2.8,tz+q[1])]));
  [[0,-5.5,22,1],[0,5.5,22,1],[-10.5,0,1,12],[10.5,0,1,12]].forEach(q=>p.push([new T.BoxGeometry(q[2],1.2,q[3]),"#5a3018",mat(tx+q[0],7,tz+q[1])]));
  [[-10,-5],[0,-5.3],[10,-5],[-10,5],[0,5.3],[10,5]].forEach(q=>p.push([new T.CylinderGeometry(.55,.55,.2,12),"#050505",mat(tx+q[0],7.02,tz+q[1])]));
  TG.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:false})));
  const felt=new T.Mesh(new T.PlaneGeometry(20,10),std("#1f7a4a",{flatShading:false,roughness:1}));felt.rotation.x=-Math.PI/2;felt.position.set(tx,6.62,tz);TG.add(felt);
  const bc=["#f6f0e0","#e8c020","#2a4ac8","#c8202a","#6a2a9a","#e86a1a","#1a8a3a","#7a1a1a","#111111"];
  [[-4,1],[2,-1.5],[3,1.2],[4.2,.2],[5.2,-.6],[-1,-2.6],[6.5,2.4]].forEach((q,i)=>{const b=new T.Mesh(new T.SphereGeometry(.45,18,12),new T.MeshStandardMaterial({color:C(bc[i]),roughness:.1,metalness:.05}));b.position.set(tx+q[0],7.08,tz+q[1]);TG.add(b);});
  const cue=new T.Mesh(new T.CylinderGeometry(.08,.18,16,8),std("#c8a070",{flatShading:false}));cue.position.set(tx-10,7.3,tz+2);cue.rotation.set(0,0,Math.PI/2+.06);cue.rotation.y=.25;TG.add(cue);
  /* 낮은 등 하나와 그 빛 */
  const lp=hangLamp(S,tx,10.4,tz,{shade:"#1a4a2a",col:"#ffe0a0",i:70,d:30,cord:14,s:1.3,beam:4.6,bop:.06});lp.g.scale.set(2.4,1,1);
  /* 벽의 큐 걸이와 액자 */
  const w=[];for(let i=0;i<5;i++)w.push([new T.CylinderGeometry(.08,.14,12,6),"#a87a4a",mat(-rm.W*.6+i*.9,8,z+.6,0,0,.03)]);w.push([new T.BoxGeometry(5,1,.5),"#3a2010",mat(-rm.W*.6+1.8,2.5,z+.5)]);
  w.push([new T.BoxGeometry(9,6,.4),"#6a4a20",mat(rm.W*.5,12,z+.3)]);S.add(new T.Mesh(merge(w),std("#ffffff",{vertexColors:true})));
  const pic=new T.Mesh(new T.PlaneGeometry(8,5),new T.MeshBasicMaterial({color:C("#3a5a4a")}));pic.position.set(rm.W*.5,12,z+.55);S.add(pic);
  /* 연기: 등불 빛 속으로 천천히 */
  const sm=[];for(let i=0;i<10;i++){const s=sprite("#c8d0c8",4,.12,false,puffTex());S.add(s);sm.push({s,k:i/10,o:Math.random()*6});}
  up.push(t=>sm.forEach(m=>{const k=(m.k+t*.03)%1;m.s.position.set(tx+2+Math.sin(t*.3+m.o)*1.2+k*2.5,4.6+k*6,tz+.5);const z2=2+k*5;m.s.scale.set(z2,z2,1);m.s.material.opacity=Math.sin(k*Math.PI)*.12;m.s.material.rotation=m.o+k;}));
};

/* ───────── 장면 부품 3 (카지노·공방) ───────── */
/* 금속이 비칠 주변 빛(따뜻한 방 느낌). 위·가운데·아래 색과 밝은 판 몇 장 */
function roomEnv(S,F,top,mid,bot,pans){if(!F.ren)return;try{const es=new T.Scene();
  const sm=new T.ShaderMaterial({side:T.BackSide,uniforms:{a:{value:C(top)},b:{value:C(mid)},c:{value:C(bot)}},vertexShader:"varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 a,b,c;varying vec3 vp;void main(){float y=vp.y;vec3 col=y>0.?mix(b,a,smoothstep(0.,.8,y)):mix(b,c,smoothstep(0.,-.6,y));gl_FragColor=vec4(col,1.);}"});
  es.add(new T.Mesh(new T.SphereGeometry(50,24,16),sm));
  (pans||[]).forEach(q=>{const m=new T.Mesh(new T.PlaneGeometry(q[3],q[4]),new T.MeshBasicMaterial({color:C(q[5]).multiplyScalar(q[6]||3),side:T.DoubleSide}));m.position.set(q[0],q[1],q[2]);m.lookAt(0,0,0);es.add(m);});
  const pm=new T.PMREMGenerator(F.ren);const rt=pm.fromScene(es,.03);S.environment=rt.texture;pm.dispose();es.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}}
/* 톱니바퀴 모양: 반지름 r(피치), 이 n개, 살 sp개, 두께 d */
function gearGeo(r,n,d,sp){const th=Math.max(.18,r*.12),ro=r+th*.55,ri=r-th*.6,st=Math.PI*2/n,s=new T.Shape();
  for(let i=0;i<n;i++){const a=i*st,pts=[[a-st*.3,ri],[a-st*.17,ro],[a+st*.17,ro],[a+st*.3,ri]];pts.forEach((q,k)=>{const x=Math.cos(q[0])*q[1],y=Math.sin(q[0])*q[1];(i||k)?s.lineTo(x,y):s.moveTo(x,y);});}
  s.closePath();sp=sp==null?5:sp;const rin=ri-r*.16,hub=Math.max(r*.22,.25);
  if(sp>0&&r>.9)for(let i=0;i<sp;i++){const a0=i*Math.PI*2/sp+.2,a1=(i+1)*Math.PI*2/sp-.2,h=new T.Path();h.absarc(0,0,rin,a0,a1,false);h.absarc(0,0,hub+r*.12,a1-.08,a0+.08,true);h.closePath();s.holes.push(h);}
  const hl=new T.Path();hl.absarc(0,0,hub*.4,0,Math.PI*2,true);s.holes.push(hl);
  const g=new T.ExtrudeGeometry(s,{depth:d||.4,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:1,curveSegments:Math.max(6,Math.round(r*6))});g.translate(0,0,-(d||.4)/2);return g;}
/* 서 있는 사람 실루엣(옷 색, 키 s). 발끝이 0 */
function person(p,x,z,s,suit,skin,ry,o){o=o||{};const a=ry||0,m=(dx,y,dz,rx,ryy,rz,sx,sy,sz)=>{const c=Math.cos(a),sn=Math.sin(a);return mat(x+dx*c+dz*sn,y,z-dx*sn+dz*c,rx,a+(ryy||0),rz,sx,sy,sz);};
  [-1,1].forEach(k=>p.push([new T.CylinderGeometry(.17*s,.14*s,.95*s,8),o.leg||"#141418",m(k*.18*s,.48*s,0)]));
  p.push([new T.CylinderGeometry(.34*s,.3*s,.78*s,10),suit,m(0,1.3*s,0,0,0,0,1,1,.7)]);
  if(o.dress)p.push([new T.CylinderGeometry(.3*s,.55*s,.9*s,12),suit,m(0,.6*s,0)]);
  [-1,1].forEach(k=>p.push([new T.CylinderGeometry(.09*s,.08*s,.75*s,6),suit,m(k*.42*s,1.25*s,0,0,0,k*.12)]));
  p.push([new T.SphereGeometry(.2*s,12,10),skin,m(0,1.95*s,0)]);p.push([new T.CylinderGeometry(.08*s,.09*s,.16*s,6),skin,m(0,1.74*s,0)]);
  if(o.hair)p.push([new T.SphereGeometry(.215*s,12,8,0,Math.PI*2,0,Math.PI*.55),o.hair,m(0,1.99*s,-.02*s)]);
  if(o.shirt)p.push([new T.BoxGeometry(.16*s,.4*s,.05*s),o.shirt,m(0,1.48*s,.21*s)]);}

/* 로열 카지노: 붉은 무늬 양탄자, 금테 두른 나무 벽, 샹들리에, 가운데 룰렛(바퀴가 돎), 양옆 블랙잭 탁자, 벽을 따라 슬롯머신(그림이 천천히 굴러감), 사람들 */
P.casino=function(S,F,up){
  if(F.cam){F.cam.position.y=F.port?8:7;F.cam.lookAt(0,F.port?4:3.6,-60);}
  const z=-46,carpet=patTex(256,256,(c,w,h)=>{c.fillStyle="#4a0a12";c.fillRect(0,0,w,h);c.strokeStyle="rgba(200,150,60,.45)";c.lineWidth=3;for(let i=0;i<2;i++)for(let k=0;k<2;k++){const x=i*128+64,y=k*128+64;c.beginPath();c.moveTo(x,y-50);c.lineTo(x+50,y);c.lineTo(x,y+50);c.lineTo(x-50,y);c.closePath();c.stroke();c.fillStyle="rgba(230,180,80,.35)";c.beginPath();c.arc(x,y,10,0,7);c.fill();c.fillStyle="rgba(20,0,4,.35)";c.beginPath();c.arc(x-64,y-64,18,0,7);c.fill();}},7,5,"cas_carpet");
  const panel=patTex(256,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,"#3a1a0e");g.addColorStop(.5,"#5a2a16");g.addColorStop(1,"#3a1a0e");c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle="#c8a048";c.lineWidth=4;c.strokeRect(18,18,w-36,h*.55);c.strokeRect(18,h*.62,w-36,h*.3);c.fillStyle="rgba(0,0,0,.25)";c.fillRect(0,0,4,h);},8,2,"cas_panel");
  const rm=room(S,F,{z,h:F.H(z)*2.2,floorM:std("#9a7070",{map:carpet,flatShading:false,roughness:1}),wallM:std("#ffffff",{map:panel,flatShading:false,roughness:.6}),ceil:"#1a0a08"});
  roomEnv(S,F,"#3a2010","#6a3a1a","#2a0808",[[0,30,0,30,10,"#ffd890",3],[-30,10,-10,12,8,"#ffb060",2]]);
  S.add(new T.HemisphereLight(C("#ffd8a0"),C("#3a0a10"),.9));const dl=new T.DirectionalLight(C("#ffe0b0"),.7);dl.position.set(5,30,20);S.add(dl);
  /* 금빛 띠(벽 위·아래) */
  const p=[];[1.2,rm.H*.42].forEach(y=>{p.push([new T.BoxGeometry(rm.W*2,.35,.3),"#d8b050",mat(0,y,z+.3)]);[-1,1].forEach(sd=>p.push([new T.BoxGeometry(.3,.35,-z+30),"#d8b050",mat(sd*(rm.W-.2),y,(z+30)/2)]));});
  /* 룰렛 탁자(대표 요소) */
  const rz=F.port?-4:-6,rx=0,tw=F.port?4.2:5.6;
  p.push([new T.CylinderGeometry(1,1,2.3,40),"#3a1a0c",mat(rx,1.15,rz,0,0,0,tw+.5,1,2.9)]);p.push([new T.CylinderGeometry(1,1,.35,40),"#6a3418",mat(rx,2.45,rz,0,0,0,tw+.7,1,3.1)]);
  S.add(new T.Mesh(merge(p),new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.25,flatShading:false})));
  const layTex=canvasTex(512,256,(c,w,h)=>{c.fillStyle="#106a3a";c.fillRect(0,0,w,h);c.strokeStyle="#f2e6c8";c.lineWidth=2;const x0=180,cw=(w-200)/12,ch=(h-90)/3;
    for(let i=0;i<12;i++)for(let k=0;k<3;k++){const n=i*3+(3-k);const red=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].includes(n);c.fillStyle=red?"#b8202a":"#141414";c.fillRect(x0+i*cw+3,30+k*ch+3,cw-6,ch-6);c.strokeRect(x0+i*cw,30+k*ch,cw,ch);c.fillStyle="#f2e6c8";c.font="bold 16px serif";c.textAlign="center";c.fillText(n,x0+i*cw+cw/2,30+k*ch+ch/2+6);}
    c.fillStyle="#1a8a4a";c.fillRect(x0-34,30,30,ch*3);c.strokeRect(x0-34,30,30,ch*3);c.fillStyle="#f2e6c8";c.fillText("0",x0-19,30+ch*1.5+6);
    c.strokeRect(x0,30+ch*3+6,w-200,24);["1-18","EVEN","◆","◆","ODD","19-36"].forEach((t,i)=>{c.fillStyle=t==="◆"?(i===2?"#b8202a":"#141414"):"#f2e6c8";c.fillText(t,x0+(i+.5)*(w-200)/6,30+ch*3+24);});},"cas_lay");
  const felt=new T.Mesh(new T.CircleGeometry(1,48),std("#ffffff",{map:layTex,flatShading:false,roughness:1}));felt.scale.set(tw,2.6,1);felt.rotation.x=-Math.PI/2;felt.position.set(rx,2.64,rz);S.add(felt);
  /* 바퀴 */
  const wh=new T.Group();wh.position.set(rx-tw*.68,2.66,rz);S.add(wh);
  const bowl=new T.Mesh(new T.CylinderGeometry(1.9,1.7,.5,40,1,true),std("#5a2a10",{flatShading:false,roughness:.3,side:T.DoubleSide}));bowl.position.y=.2;wh.add(bowl);
  const rim=new T.Mesh(new T.TorusGeometry(1.9,.12,8,48),std("#d8b050",{metalness:.8,roughness:.25,flatShading:false}));rim.rotation.x=Math.PI/2;rim.position.y=.45;wh.add(rim);
  const ring=new T.Mesh(new T.CircleGeometry(1.65,48),std("#ffffff",{flatShading:false,roughness:.35,map:canvasTex(256,256,(c,w)=>{c.translate(128,128);for(let i=0;i<37;i++){const a0=i/37*6.283,a1=a0+6.283/37;c.fillStyle=i===0?"#1a8a3a":(i%2?"#b8202a":"#141414");c.beginPath();c.arc(0,0,126,a0,a1);c.arc(0,0,80,a1,a0,true);c.fill();}
    const g=c.createRadialGradient(0,0,0,0,0,80);g.addColorStop(0,"#d8b050");g.addColorStop(.25,"#6a3a18");g.addColorStop(1,"#3a1a0a");c.fillStyle=g;c.beginPath();c.arc(0,0,80,0,7);c.fill();c.strokeStyle="#e8c060";c.lineWidth=2;for(let i=0;i<8;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(i*.785)*78,Math.sin(i*.785)*78);c.stroke();}},"cas_wheel")}));
  ring.rotation.x=-Math.PI/2;const spin=new T.Group();spin.add(ring);spin.position.y=.05;wh.add(spin);
  const tur=new T.Mesh(new T.ConeGeometry(.22,.6,12),std("#e8c060",{metalness:.8,roughness:.2,flatShading:false}));tur.position.y=.35;spin.add(tur);
  [0,1,2,3].forEach(i=>{const b=new T.Mesh(new T.CylinderGeometry(.04,.04,.8,6),std("#e8c060",{metalness:.8,roughness:.2}));b.rotation.z=Math.PI/2;b.rotation.y=i*Math.PI/4;b.position.y=.55;spin.add(b);});
  const ball=new T.Mesh(new T.SphereGeometry(.09,12,8),std("#ffffff",{roughness:.1,flatShading:false}));wh.add(ball);
  up.push(t=>{spin.rotation.y=t*.45;const a=-t*1.1;ball.position.set(Math.cos(a)*1.5,.18,Math.sin(a)*1.5);});
  /* 칩 더미 */
  const chips=[],cc=["#c8202a","#2a5ad8","#1f9e5a","#e9b32a","#1a1a1a","#f2f2f2"],R=rnd(21);
  for(let i=0;i<(F.port?10:18);i++){const x=rx+R(-tw*.2,tw*.85),zz=rz+R(-1.8,1.8),n=Math.floor(R(2,9)),c=cc[Math.floor(R(0,6))];for(let k=0;k<n;k++)chips.push([new T.CylinderGeometry(.22,.22,.08,14),c,mat(x+R(-.02,.02),2.68+k*.085,zz)]);}
  /* 블랙잭 탁자 둘(반달 모양) */
  [-1,1].forEach(sd=>{if(F.port&&sd<0)return;const bz=F.port?-24:-20,bx=sd*(F.port?F.W(bz)*.42:F.W(bz)*.6);const g=new T.Group();g.position.set(bx,0,bz);g.rotation.y=-sd*.25;S.add(g);
    const tb=new T.Mesh(new T.CylinderGeometry(3.4,3.4,2.2,32,1,false,Math.PI/2,Math.PI),std("#3a1a0c",{flatShading:false}));tb.position.y=1.1;g.add(tb);
    const tf=new T.Mesh(new T.CircleGeometry(3.2,32,Math.PI,Math.PI),std("#106a3a",{flatShading:false,roughness:1}));tf.rotation.x=-Math.PI/2;tf.position.y=2.22;g.add(tf);
    const tr=new T.Mesh(new T.TorusGeometry(3.4,.22,8,32,Math.PI),std("#5a2a12",{flatShading:false}));tr.rotation.x=-Math.PI/2;tr.rotation.z=Math.PI;tr.position.y=2.25;g.add(tr);
    for(let i=0;i<5;i++){const a=Math.PI*(.15+i*.175),cd=new T.Mesh(new T.PlaneGeometry(.5,.7),std("#f6f0e0",{flatShading:false}));cd.rotation.set(-Math.PI/2,0,a-Math.PI/2);cd.position.set(Math.cos(a)*2.2,2.25,Math.sin(a)*2.2);g.add(cd);}
    const pp=[];person(pp,0,-.6,1.55,"#141418","#e8c0a0",0,{shirt:"#f2f2f2",hair:"#2a1a10"});[0,1,2].forEach(i=>{const a=Math.PI*(.3+i*.2);person(pp,Math.cos(a)*4.6,Math.sin(a)*4.6,1.5,["#6a1a2a","#2a3a5a","#3a3a3a"][i],"#e0b090",-a+Math.PI/2+Math.PI,{dress:i===0,hair:["#5a3018","#1a1a1a","#8a6a40"][i]});});
    g.add(new T.Mesh(merge(pp),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:false})));});
  /* 룰렛 둘레 사람들 */
  const pr=[];person(pr,rx+tw*.2,rz-3.4,1.6,"#141418","#e8c0a0",0,{shirt:"#f2f2f2",hair:"#1a1a1a"});
  [[tw*.9,1.2,"#7a1a3a",1],[tw*.4,3.4,"#2a2a3a",0],[-tw*.1,3.5,"#3a4a2a",0],[tw*1.05,-1.6,"#1a2a4a",0]].forEach((q,i)=>{if(F.port&&i>1)return;person(pr,rx+q[0],rz+q[1],1.5,q[2],"#e0b090",Math.atan2(-q[0]*.3,-q[1]),{dress:!!q[3],hair:["#8a4a20","#1a1a1a","#4a3020","#c8a060"][i]});});
  S.add(new T.Mesh(merge(pr.concat(chips)),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,flatShading:false})));
  /* 슬롯머신: 뒷벽과 옆벽을 따라 */
  const sym=canvasTex(128,512,(c,w,h)=>{c.fillStyle="#fbf4e0";c.fillRect(0,0,w,h);const S7=["7","♦","♣","★","♥","BAR","♠","7"];S7.forEach((s,i)=>{c.fillStyle=["#c8202a","#d83a8a","#1f8e4a","#e0a020","#c8202a","#1a1a1a","#2a3a8a","#c8202a"][i];c.font=s==="BAR"?"bold 30px sans-serif":"bold 54px serif";c.textAlign="center";c.fillText(s,64,i*64+48);});},"cas_sym");
  sym.wrapT=T.RepeatWrapping;const reelMs=[0,1,2].map(i=>{const t=sym.clone();t.needsUpdate=true;t.wrapT=T.RepeatWrapping;t.repeat.set(1,.375);return new T.MeshBasicMaterial({map:t,toneMapped:false,color:C("#e8e0d0")});});
  const sp=[],tops=[],slots=[];const nB=F.port?4:8;
  const addSlot=(x,zz,ry)=>{const c=Math.cos(ry),sn=Math.sin(ry),L=(dx,y,dz)=>[x+dx*c+dz*sn,y,zz-dx*sn+dz*c];
    const q=L(0,2.2,0);sp.push([new T.BoxGeometry(2.2,4.4,1.8),"#2a1a3a",mat(q[0],q[1],q[2],0,ry,0)]);const q2=L(0,4.8,-.1);sp.push([new T.CylinderGeometry(1.1,1.1,1.6,16,1,false,0,Math.PI),"#c8a048",mat(q2[0],q2[1],q2[2],Math.PI/2,ry,Math.PI/2)]);
    const q3=L(0,1.5,.95);sp.push([new T.BoxGeometry(2.3,.25,.5),"#c8a048",mat(q3[0],q3[1],q3[2],0,ry,0)]);const q4=L(1.25,3,.3);sp.push([new T.CylinderGeometry(.05,.05,1.2,6),"#c8c8d0",mat(q4[0],q4[1],q4[2],0,ry,0)]);const q5=L(1.25,3.65,.3);sp.push([new T.SphereGeometry(.16,10,8),"#c8202a",mat(q5[0],q5[1],q5[2])]);
    for(let r=0;r<3;r++){const m=new T.Mesh(new T.PlaneGeometry(.5,.9),reelMs[r]);const q6=L(-.6+r*.6,2.9,.91);m.position.set(q6[0],q6[1],q6[2]);m.rotation.y=ry;S.add(m);}
    const tl=sprite(["#ff6a9a","#6ab0ff","#ffd86a","#8aff9a"][slots.length%4],2.6,.5,true);const q7=L(0,5.3,.2);tl.position.set(q7[0],q7[1],q7[2]);S.add(tl);tops.push(tl);slots.push(1);};
  for(let i=0;i<nB;i++)addSlot((i/(nB-1)-.5)*rm.W*1.6,z+1.4,0);
  [-1,1].forEach(sd=>{for(let i=0;i<4;i++)addSlot(sd*(rm.W-1.4),z+6+i*7,-sd*Math.PI/2);});
  S.add(new T.Mesh(merge(sp),new T.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.35,flatShading:false})));
  up.push(t=>{reelMs.forEach((m,i)=>{m.map.offset.y=(t*(.05+i*.02))%1;});tops.forEach((s,i)=>{s.material.opacity=.35+.15*Math.sin(t*.6+i*1.3);});});
  /* 앞쪽 금빛 기둥과 붉은 벨벳 줄 */
  {const qz=F.port?1:0,n=F.port?3:5,qw=F.W(qz)*.9,q=[],xs=[];for(let i=0;i<n;i++){const x=(i/(n-1)-.5)*qw*2;xs.push(x);q.push([new T.CylinderGeometry(.12,.12,2.6,10),"#d8b050",mat(x,1.3,qz)]);q.push([new T.CylinderGeometry(.5,.6,.2,16),"#d8b050",mat(x,.1,qz)]);q.push([new T.SphereGeometry(.22,12,8),"#e8c060",mat(x,2.7,qz)]);}
   S.add(new T.Mesh(merge(q),new T.MeshStandardMaterial({vertexColors:true,metalness:.85,roughness:.25,flatShading:false})));
   const rope=std("#8a0a1a",{flatShading:false,roughness:.6});for(let i=0;i<n-1;i++){const a=xs[i],b=xs[i+1],pts=[];for(let k=0;k<=12;k++){const f=k/12;pts.push(new T.Vector3(a+(b-a)*f,2.45-Math.sin(f*Math.PI)*.9,qz));}S.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,.09,8,false),rope));}}
  /* 샹들리에: 금빛 고리와 유리 알, 빛이 아주 천천히 숨 쉼 */
  const chs=[];(F.port?[0]:[-1,0,1]).forEach((k,i)=>{const cz=-16-Math.abs(k)*6,cx=k*F.W(cz)*.55,cy=F.Y(cz,.75);const g=new T.Group();g.position.set(cx,cy,cz);S.add(g);
    const cp=[];cp.push([new T.CylinderGeometry(.04,.04,8,4),"#c8a048",mat(0,4,0)]);[1.6,2.4].forEach((r,j)=>{cp.push([new T.TorusGeometry(r,.08,6,32),"#d8b050",mat(0,-j*.9,0,Math.PI/2,0,0)]);for(let a=0;a<12;a++){const an=a/12*6.283;cp.push([new T.OctahedronGeometry(.18),"#fff4e0",mat(Math.cos(an)*r,-j*.9-.4,Math.sin(an)*r,0,0,0,.8,1.6,.8)]);}});
    cp.push([new T.SphereGeometry(.5,12,8),"#d8b050",mat(0,-1.6,0)]);g.add(new T.Mesh(merge(cp),new T.MeshStandardMaterial({vertexColors:true,metalness:.6,roughness:.2,emissive:C("#ffcf80"),emissiveIntensity:.25})));
    const gl=sprite("#ffd890",9,.55,true);gl.position.y=-.6;g.add(gl);const l=new T.PointLight(C("#ffd8a0"),900,60,1.3);l.position.y=-1;g.add(l);chs.push([gl,l,i]);});
  up.push(t=>chs.forEach(([g,l,i])=>{const k=.9+.1*Math.sin(t*.4+i*2);g.material.opacity=.5*k;l.intensity=900*k;}));
  /* 공중에 아주 천천히 떠도는 금빛 먼지 */
  S.add(particles(F.mob?40:80,{size:.18,add:true,op:.7,spawn(s,f){s.x=(Math.random()-.5)*F.W(-30)*2;s.y=Math.random()*F.Y(-30,.8);s.z=-Math.random()*40;s.r=1;s.g=.8;s.bl=.45;s.v=Math.random()*.2+.05;s.o=Math.random()*6;},step(s,t,dt){s.y+=s.v*dt;s.x+=Math.sin(t*.3+s.o)*.1*dt;if(s.y>F.Y(-30,.9))s.y=0;}}));
};

/* 태엽 공방: 맞물려 도는 놋쇠·구리 톱니바퀴들, 실제 시각을 가리키는 뼈대 시계, 째깍이는 밸런스 휠, 구리 관과 압력계, 밸브에서 오르는 김, 작업대 */
P.steam=function(S,F,up){
  if(F.cam){F.cam.position.y=6;F.cam.lookAt(0,F.cy+(F.port?4.5:3.2),-100);}
  const z=-50,plate=patTex(256,256,(c,w,h)=>{c.fillStyle="#3a2416";c.fillRect(0,0,w,h);const R=rnd(4);for(let i=0;i<2;i++)for(let k=0;k<2;k++){const x=i*128,y=k*128,g=c.createLinearGradient(x,y,x+128,y+128);g.addColorStop(0,"#6a3e22");g.addColorStop(1,"#4a2a16");c.fillStyle=g;c.fillRect(x+2,y+2,124,124);
    for(let j=0;j<10;j++){c.fillStyle="rgba(20,40,30,"+R(.05,.15)+")";c.beginPath();c.arc(x+R(0,128),y+R(0,128),R(4,16),0,7);c.fill();}c.fillStyle="#2a160a";for(let j=0;j<4;j++){const bx=x+8+(j%2)*112,by=y+8+(j>>1)*112;c.beginPath();c.arc(bx,by,4,0,7);c.fill();c.fillStyle="rgba(255,220,160,.5)";c.beginPath();c.arc(bx-1,by-1,1.6,0,7);c.fill();c.fillStyle="#2a160a";}}},6,4,"st_plate");
  const rm=room(S,F,{z,h:F.H(z)*2.2,floorM:std("#ffffff",{map:woodTex("#3a2618","#1a0e06","w_st"),flatShading:false}),wallM:std("#ffffff",{map:plate,flatShading:false,roughness:.55,metalness:.3}),ceil:"#140c06"});
  roomEnv(S,F,"#4a3018","#8a5a2a","#1a0e06",[[0,25,10,30,12,"#ffe0a0",4],[20,5,20,10,10,"#ffa050",3]]);
  S.add(new T.HemisphereLight(C("#ffd8a0"),C("#2a1808"),.8));const dl=new T.DirectionalLight(C("#ffe0b0"),1.1);dl.position.set(-10,25,30);S.add(dl);
  const MET={brass:std("#d8a848",{metalness:.85,roughness:.3,flatShading:false}),copper:std("#c87048",{metalness:.85,roughness:.32,flatShading:false}),steel:std("#a8aeb8",{metalness:.85,roughness:.28,flatShading:false}),gold:std("#f0c860",{metalness:.9,roughness:.22,flatShading:false}),dark:std("#3a2a1a",{metalness:.6,roughness:.5,flatShading:false})};
  /* 뼈대 시계(대표 요소): 고리 문자판(가운데가 뚫려 톱니가 보임), 실제 시각 */
  const cz=z+3,cy=F.Y(cz,.2),cx=F.port?0:-F.W(cz)*.08,CR=F.port?7:8.5;const clk=new T.Group();clk.position.set(cx,cy,cz);S.add(clk);
  const dial=new T.Mesh(new T.RingGeometry(CR*.72,CR,96),std("#ffffff",{flatShading:false,roughness:.4,map:canvasTex(512,512,(c,w)=>{c.translate(256,256);c.fillStyle="#efe2c0";c.beginPath();c.arc(0,0,256,0,7);c.fill();c.strokeStyle="#3a2a1a";c.lineWidth=3;c.beginPath();c.arc(0,0,250,0,7);c.stroke();c.beginPath();c.arc(0,0,188,0,7);c.stroke();
      const RN=["XII","I","II","III","IIII","V","VI","VII","VIII","IX","X","XI"];c.fillStyle="#2a1a0e";c.font="bold 34px serif";c.textAlign="center";c.textBaseline="middle";RN.forEach((s,i)=>{const a=i/12*6.283-Math.PI/2;c.save();c.translate(Math.cos(a)*219,Math.sin(a)*219);c.rotate(a+Math.PI/2);c.fillText(s,0,0);c.restore();});
      for(let i=0;i<60;i++){const a=i/60*6.283;c.lineWidth=i%5?1:3;c.beginPath();c.moveTo(Math.cos(a)*244,Math.sin(a)*244);c.lineTo(Math.cos(a)*(i%5?236:230),Math.sin(a)*(i%5?236:230));c.stroke();}},"st_dial")}));
  clk.add(dial);const bez=new T.Mesh(new T.TorusGeometry(CR,.35,10,96),MET.brass);clk.add(bez);const bez2=new T.Mesh(new T.TorusGeometry(CR*.72,.2,8,96),MET.brass);clk.add(bez2);
  /* 시계 안쪽 톱니(뒤에서 맞물려 돎) */
  const gears=[];const addGear=(par,x,y,zz,r,n,m,spd,ph)=>{const g=new T.Mesh(gearGeo(r,n,.5,r>1.2?5:0),m);g.position.set(x,y,zz);g.userData.sp=spd;g.userData.ph=ph||0;par.add(g);gears.push(g);return g;};
  const G0=addGear(clk,0,0,-1.2,CR*.42,36,MET.brass,.12);const r1=CR*.22;addGear(clk,(CR*.42+r1)*Math.cos(.6),(CR*.42+r1)*Math.sin(.6),-1.2,r1,19,MET.copper,-.12*CR*.42/r1,.08);
  const r2=CR*.16;addGear(clk,-(CR*.42+r2)*Math.cos(.9),-(CR*.42+r2)*Math.sin(.9),-1.2,r2,14,MET.steel,-.12*CR*.42/r2,.1);
  addGear(clk,0,0,-.6,CR*.14,12,MET.gold,.5);
  const hand=(len,w,m)=>{const g=new T.Group();const b=new T.Mesh(new T.BoxGeometry(w,len,.12),m);b.position.y=len/2-len*.12;g.add(b);const tip=new T.Mesh(new T.ConeGeometry(w*1.3,len*.18,4),m);tip.position.y=len*.92;g.add(tip);g.position.z=.4;clk.add(g);return g;};
  const hH=hand(CR*.55,.42,MET.dark),hM=hand(CR*.82,.3,MET.dark),hS=hand(CR*.9,.08,std("#a82020",{flatShading:false}));const cap=new T.Mesh(new T.CylinderGeometry(.5,.5,.4,16),MET.brass);cap.rotation.x=Math.PI/2;cap.position.z=.6;clk.add(cap);
  /* 밸런스 휠: 시계 아래, 좌우로 천천히 흔들림 */
  const bw=new T.Group();bw.position.set(cx+(F.port?0:CR*1.25),cy-(F.port?CR*1.35:CR*.62),cz+1);S.add(bw);
  const br=F.port?1.6:2;bw.add(new T.Mesh(new T.TorusGeometry(br,.16,8,48),MET.gold));for(let i=0;i<3;i++){const s=new T.Mesh(new T.BoxGeometry(.12,br*2,.1),MET.gold);s.rotation.z=i*Math.PI/3;bw.add(s);}
  for(let i=0;i<12;i++){const a=i/12*6.283,sc=new T.Mesh(new T.SphereGeometry(.12,8,6),MET.steel);sc.position.set(Math.cos(a)*br,Math.sin(a)*br,0);bw.add(sc);}
  {const pts=[];for(let i=0;i<200;i++){const a=i/200*6.283*5,r=.15+i/200*br*.6;pts.push(new T.Vector3(Math.cos(a)*r,Math.sin(a)*r,.25));}const hs=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:C("#3a6ad8")}));bw.add(hs);}
  /* 왼쪽·오른쪽 톱니 기차(크기·색이 다른 바퀴들이 맞물려 돎) */
  const train=(x0,y0,zz,list,dir)=>{let px=x0,py=y0,pr=0,ps=dir*.15;list.forEach((q,i)=>{const [r,n,mk,ang]=q;if(i){const d=pr+r;px+=Math.cos(ang)*d;py+=Math.sin(ang)*d;ps=-ps*pr/r;}addGear(S,px,py,zz,r,n,MET[mk],ps,i%2?Math.PI/n:0);pr=r;});};
  const wl=F.W(z+2);
  if(!F.port){train(-wl*.78,F.Y(z+2,.45),z+2,[[5,40,"brass",0],[2.6,21,"copper",-.5],[3.6,29,"steel",-1.2],[1.8,14,"gold",-.3],[4.2,34,"brass",-1.6]],1);
    train(wl*.62,F.Y(z+2,.5),z+2,[[4.6,37,"copper",0],[2.2,18,"brass",-2.4],[3.4,27,"steel",-1.9],[2.8,22,"brass",-1.2]],-1);}
  else{train(-wl*.62,F.Y(z+2,.62),z+2,[[3.6,29,"brass",0],[2,16,"copper",-.6],[3,24,"steel",-1.4]],1);train(wl*.5,F.Y(z+2,-.05),z+2,[[3.2,26,"copper",0],[1.8,14,"brass",2.4]],-1);}
  /* 구리 관, 이음쇠, 밸브 바퀴, 압력계 */
  const pp=[],valves=[],needles=[],puffs=[];
  const pipe=(pts,r)=>{const cv=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(q[0],q[1],q[2])),false,"catmullrom",.05);const m=new T.Mesh(new T.TubeGeometry(cv,Math.max(24,pts.length*14),r,10,false),MET.copper);S.add(m);pts.forEach((q,i)=>{if(i&&i<pts.length-1)return;const f=new T.Mesh(new T.TorusGeometry(r*1.15,r*.35,6,16),MET.brass);f.position.set(q[0],q[1],q[2]);f.lookAt(pts[i?i-1:1][0],pts[i?i-1:1][1],pts[i?i-1:1][2]);S.add(f);});};
  const H=F.Y(z+1.5,.9),L0=-wl*.98,R0=wl*.98,zz=z+1.5;
  pipe([[L0,H*.25,zz],[L0*.7,H*.25,zz],[L0*.55,H*.5,zz],[L0*.55,H*1.1,zz]],.7);
  pipe([[R0,H*.15,zz],[R0*.82,H*.15,zz],[R0*.82,H*.62,zz],[R0*.4,H*.62,zz],[R0*.3,H*1.1,zz]],.55);
  pipe([[L0,H*.82,zz],[L0*.3,H*.86,zz],[L0*.1,H*1.2,zz]],.4);
  const valve=(x,y,zz2,s)=>{const g=new T.Group();g.position.set(x,y,zz2);S.add(g);g.add(new T.Mesh(new T.TorusGeometry(s,s*.12,8,24),std("#a82020",{metalness:.4,roughness:.4,flatShading:false})));for(let i=0;i<4;i++){const b=new T.Mesh(new T.BoxGeometry(s*2,s*.12,s*.12),std("#a82020",{metalness:.4,roughness:.4}));b.rotation.z=i*Math.PI/4;g.add(b);}valves.push(g);};
  valve(L0*.7,H*.25,zz+1,1);valve(R0*.82,H*.4,zz+.8,.8);
  const gauge=(x,y,zz2,s,ph)=>{const g=new T.Group();g.position.set(x,y,zz2);S.add(g);const b=new T.Mesh(new T.CylinderGeometry(s,s,.4,32),MET.brass);b.rotation.x=Math.PI/2;g.add(b);
    const f=new T.Mesh(new T.CircleGeometry(s*.86,32),std("#ffffff",{flatShading:false,map:canvasTex(128,128,(c)=>{c.fillStyle="#f2e8cc";c.fillRect(0,0,128,128);c.translate(64,64);c.strokeStyle="#2a1a0e";for(let i=0;i<=10;i++){const a=Math.PI*.75+i/10*Math.PI*1.5;c.lineWidth=i%5?1:2.5;c.beginPath();c.moveTo(Math.cos(a)*54,Math.sin(a)*54);c.lineTo(Math.cos(a)*44,Math.sin(a)*44);c.stroke();}c.strokeStyle="#b02020";c.lineWidth=5;c.beginPath();c.arc(0,0,50,Math.PI*1.95,Math.PI*2.25);c.stroke();c.fillStyle="#2a1a0e";c.font="bold 12px serif";c.textAlign="center";c.fillText("PSI",0,30);},"st_gauge")}));
    f.position.z=.21;g.add(f);const nd=new T.Mesh(new T.BoxGeometry(.06*s*3,s*.75,.04),std("#1a1a1a"));nd.geometry.translate(0,s*.33,0);nd.position.z=.26;g.add(nd);needles.push([nd,ph]);};
  gauge(L0*.55,H*.62,zz+.8,1.3,0);gauge(R0*.4,H*.62,zz+.7,1.1,2);if(!F.port)gauge(L0*.3,H*.86,zz+.6,.9,4);
  /* 김: 밸브 둘레에서 천천히 오름 */
  const puffAt=[[L0*.7+.6,H*.3,zz+1.4],[R0*.82,H*.45,zz+1.2],[R0*.3,H*1.0,zz+1]];
  puffAt.forEach((q,j)=>{for(let i=0;i<6;i++){const s=sprite("#f2ece0",2,.2,false,puffTex());S.add(s);puffs.push({s,q,k:i/6,o:j*1.7+i});}});
  up.push(t=>{gears.forEach(g=>g.rotation.z=g.userData.ph+t*g.userData.sp);
    const d=new Date(),sec=d.getSeconds()+d.getMilliseconds()/1000,mn=d.getMinutes()+sec/60,hr=(d.getHours()%12)+mn/60;hS.rotation.z=-sec/60*6.283;hM.rotation.z=-mn/60*6.283;hH.rotation.z=-hr/12*6.283;
    bw.rotation.z=Math.sin(t*Math.PI*.8)*1.1;valves.forEach((v,i)=>v.rotation.z=Math.sin(t*.15+i)*.4);needles.forEach(([n,ph])=>n.rotation.z=.4+Math.sin(t*.3+ph)*.35+Math.sin(t*1.1+ph)*.05);
    puffs.forEach(p=>{const k=(p.k+t*.06)%1;p.s.position.set(p.q[0]+Math.sin(t*.4+p.o)*.8+k*1.5,p.q[1]+k*7,p.q[2]);const sc=1.5+k*6;p.s.scale.set(sc,sc,1);p.s.material.opacity=Math.sin(k*Math.PI)*.22;p.s.material.rotation=p.o+k*.8;});});
  /* 앞쪽 작업대: 나무 판, 공구, 흩어진 톱니, 회중시계, 기름통, 확대경 */
  const wz=F.port?3:2,ww=F.W(wz)*1.2,bp=[];bp.push([new T.BoxGeometry(ww*2,.5,8),"#6a4426",mat(0,2.15,wz)]);bp.push([new T.BoxGeometry(ww*2,2,.4),"#3a2412",mat(0,1,wz+3.8)]);
  {const R=rnd(31);for(let i=0;i<(F.port?5:9);i++){const r=R(.25,.7),g=new T.Mesh(gearGeo(r,Math.round(r*22),.12,r>.5?4:0),[MET.brass,MET.copper,MET.steel][i%3]);g.rotation.x=-Math.PI/2;g.rotation.z=R(0,6);g.position.set(R(-F.W(wz)*.85,F.W(wz)*.85),2.47,wz+R(-2.5,1.5));if(Math.abs(g.position.x)<1.2)g.position.x+=2.4;S.add(g);}}
  {const oc=new T.Group();oc.position.set(-F.W(wz)*(F.port?.55:.7),2.4,wz-1.4);S.add(oc);const bd=new T.Mesh(new T.CylinderGeometry(.6,.7,1,16),MET.copper);bd.position.y=.5;oc.add(bd);const sp2=new T.Mesh(new T.CylinderGeometry(.06,.14,1.6,8),MET.brass);sp2.position.set(.5,1.4,0);sp2.rotation.z=-.7;oc.add(sp2);const hd=new T.Mesh(new T.TorusGeometry(.4,.07,6,16,Math.PI),MET.brass);hd.position.set(-.55,.6,0);hd.rotation.z=Math.PI/2;oc.add(hd);}
  {const lp=new T.Group();lp.position.set(F.W(wz)*(F.port?.15:.2),2.4,wz-1.8);S.add(lp);const rg=new T.Mesh(new T.TorusGeometry(.55,.1,8,24),MET.brass);rg.rotation.x=-1.2;rg.position.y=1.6;lp.add(rg);const gl=new T.Mesh(new T.CircleGeometry(.5,24),new T.MeshStandardMaterial({color:C("#cfe8ff"),transparent:true,opacity:.35,roughness:.05,metalness:.2}));gl.rotation.x=-1.2;gl.position.y=1.6;lp.add(gl);const st=new T.Mesh(new T.CylinderGeometry(.05,.05,1.6,6),MET.steel);st.position.y=.8;lp.add(st);const bs=new T.Mesh(new T.CylinderGeometry(.5,.6,.15,16),MET.dark);lp.add(bs);}
  S.add(new T.Mesh(merge(bp),std("#ffffff",{vertexColors:true,flatShading:false,roughness:.8})));
  const pw=new T.Group();pw.position.set(F.port?F.W(wz)*.45:F.W(wz)*.5,2.55,wz-.6);pw.rotation.x=-.12;S.add(pw);pw.add(new T.Mesh(new T.CylinderGeometry(1.1,1.1,.3,32),MET.gold));
  const pf=new T.Mesh(new T.CircleGeometry(.95,32),std("#f2e8cc",{flatShading:false}));pf.rotation.x=-Math.PI/2;pf.position.y=.16;pw.add(pf);const pg=new T.Mesh(gearGeo(.5,14,.1,0),MET.brass);pg.rotation.x=-Math.PI/2;pg.position.y=.2;pw.add(pg);gears.push(pg);pg.userData.sp=-.6;pg.userData.ph=0;
  const tl=new T.Group();tl.position.set(-F.W(wz)*.2,2.5,wz-.4);S.add(tl);const sd=new T.Mesh(new T.CylinderGeometry(.06,.06,2.4,8),MET.steel);sd.rotation.z=Math.PI/2;sd.rotation.y=.5;tl.add(sd);const sh=new T.Mesh(new T.CylinderGeometry(.18,.18,1.2,10),std("#a82020",{flatShading:false}));sh.rotation.z=Math.PI/2;sh.rotation.y=.5;sh.position.set(-1.4*Math.cos(.5),0,1.4*Math.sin(.5));tl.add(sh);
  const lt=new T.PointLight(C("#ffb060"),300,40,1.4);lt.position.set(0,F.Y(-20,.5),-20);S.add(lt);
};

/* 카드 느와르: 영화 첫 장면처럼 종이를 오려 붙인 듯한 평면 조각들(진홍·검정·크림·금). 한쪽에서 룰렛이 돌고, 다른 쪽에서 카드 무늬 고리가 돌며,
   실루엣 남자가 카드를 날림. 조각마다 딱딱한 그림자, 천천히 훑고 지나가는 빛 */
function suitShape(k,s){const p=new T.Shape();
  if(k===0){p.moveTo(0,s);p.bezierCurveTo(s*1.35,s*.05,s*.62,-s*.95,0,-s*.3);p.bezierCurveTo(-s*.62,-s*.95,-s*1.35,s*.05,0,s);const st=new T.Shape();st.moveTo(0,-s*.15);st.lineTo(s*.34,-s);st.lineTo(-s*.34,-s);st.closePath();return [p,st];}
  if(k===1){p.moveTo(0,-s*.92);p.bezierCurveTo(-s*1.35,s*.05,-s*.62,s*1.1,0,s*.38);p.bezierCurveTo(s*.62,s*1.1,s*1.35,s*.05,0,-s*.92);return [p];}
  if(k===2){p.moveTo(0,s);p.lineTo(s*.72,0);p.lineTo(0,-s);p.lineTo(-s*.72,0);p.closePath();return [p];}
  const a=new T.Shape();a.absarc(0,s*.46,s*.42,0,Math.PI*2);const b=new T.Shape();b.absarc(-s*.46,-s*.16,s*.42,0,Math.PI*2);const c=new T.Shape();c.absarc(s*.46,-s*.16,s*.42,0,Math.PI*2);const st=new T.Shape();st.moveTo(0,-s*.1);st.lineTo(s*.32,-s);st.lineTo(-s*.32,-s);st.closePath();return [a,b,c,st];}
/* 종이 조각: 앞 조각과 살짝 어긋난 검은 그림자 */
function paper(S,geo,col,x,y,z,o){o=o||{};const g=new T.Group();g.position.set(x,y,z);const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:C(col),side:T.DoubleSide,fog:false}));g.add(m);
  if(o.shadow!==false){const sh=new T.Mesh(geo,new T.MeshBasicMaterial({color:C("#000000"),transparent:true,opacity:o.sop||.55,side:T.DoubleSide,depthWrite:false,fog:false}));sh.position.set(o.sx==null?.35:o.sx,o.sy==null?-.35:o.sy,-.25);g.add(sh);}S.add(g);return g;}
P.noir=function(S,F,up){
  const CR="#f2e6cf",BK="#0c0a0b",GD="#d9a441",RD="#b3202c";S.background=C(BK);
  /* 뒤판: 진홍 바탕에 금빛 햇살 무늬(아르데코) */
  const bz=-70,bw=F.W(bz)*1.2,bh=F.H(bz)*1.3,by=F.Y(bz,0);
  const back=new T.Mesh(new T.PlaneGeometry(bw*2,bh*2),new T.MeshBasicMaterial({fog:false,map:canvasTex(1024,512,(c,w,h)=>{c.fillStyle="#7a0f18";c.fillRect(0,0,w,h);const cx=w*.5,cy=h*1.05;
      for(let i=0;i<36;i++){const a0=Math.PI+i/36*Math.PI,a1=a0+Math.PI/72;c.fillStyle=i%2?"#8e1520":"#6a0c14";c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a0)*w,cy+Math.sin(a0)*w);c.lineTo(cx+Math.cos(a1+Math.PI/72)*w,cy+Math.sin(a1+Math.PI/72)*w);c.closePath();c.fill();}
      c.strokeStyle="rgba(217,164,65,.55)";c.lineWidth=3;for(let r=120;r<900;r+=90){c.beginPath();c.arc(cx,cy,r,Math.PI,0);c.stroke();}
      const g=c.createRadialGradient(w*.5,h*.5,h*.2,w*.5,h*.5,w*.7);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.6)");c.fillStyle=g;c.fillRect(0,0,w,h);},"nr_back")}));
  back.position.set(0,by,bz);S.add(back);
  /* 아래쪽: 검은 무대 띠(종이 한 장) */
  {const gz=-45;paper(S,new T.PlaneGeometry(F.W(gz)*2.4,F.H(gz)*.9),BK,0,F.Y(gz,-1.05),gz,{sx:0,sy:.5,sop:.5});}
  S.add(new T.HemisphereLight(C("#ffd0c0"),C("#200808"),.6));
  /* 가로 금줄 두 개(제목 띠처럼) */
  [.78,-.08].forEach((f,i)=>{const gz=-50,l=paper(S,new T.PlaneGeometry(F.W(gz)*2.2,.25),GD,0,F.Y(gz,f),gz,{sop:.4});});
  /* 카드 무늬 고리(왼쪽 위): 바깥 크림 12개, 안쪽 금 8개가 서로 반대로 돎 */
  const rz=-40,rx=F.port?-F.W(rz)*.25:-F.W(rz)*.55,ry=F.Y(rz,F.port?.5:.38),R1=F.port?6.5:8.5,R2=R1*.58;
  const ring1=new T.Group(),ring2=new T.Group();ring1.position.set(rx,ry,rz);ring2.position.set(rx,ry,rz+.6);S.add(ring1);S.add(ring2);
  const sg=[0,1,2,3].map(k=>new T.ShapeGeometry(suitShape(k,1.05),16)),sg2=[0,1,2,3].map(k=>new T.ShapeGeometry(suitShape(k,.75),16));
  const ringItems=[];
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,k=i%4;const g=paper(S,sg[k],k===1||k===2?RD:CR,0,0,0);S.remove(g);g.position.set(Math.cos(a)*R1,Math.sin(a)*R1,0);ring1.add(g);ringItems.push(g);
    if(k===1||k===2){const bd=new T.Mesh(new T.CircleGeometry(1.45,32),new T.MeshBasicMaterial({color:C(CR),fog:false}));bd.position.z=-.1;g.add(bd);}}
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2;const g=paper(S,sg2[i%4],GD,0,0,0);S.remove(g);g.position.set(Math.cos(a)*R2,Math.sin(a)*R2,0);ring2.add(g);ringItems.push(g);}
  const hub=paper(S,new T.RingGeometry(R2*.45,R2*.55,48),CR,rx,ry,rz+.8);const hub2=paper(S,new T.CircleGeometry(R2*.3,6),RD,rx,ry,rz+.9);
  /* 룰렛(오른쪽 아래): 판판한 종이 바퀴가 돌고, 하얀 공이 반대로 돎 */
  const wz=-22,wr=F.port?6.5:9,wx=F.port?F.W(wz)*.55:F.W(wz)*.72,wy=F.port?F.Y(wz,-.62):F.Y(wz,-.55);
  const wbase=paper(S,new T.CircleGeometry(wr*1.12,64),BK,wx,wy,wz,{sx:.6,sy:-.6,sop:.6});
  const wrim=paper(S,new T.RingGeometry(wr*1.02,wr*1.12,64),GD,wx,wy,wz+.2,{shadow:false});
  const wheel=new T.Group();wheel.position.set(wx,wy,wz+.4);S.add(wheel);
  wheel.add(new T.Mesh(new T.CircleGeometry(wr,74),new T.MeshBasicMaterial({fog:false,map:canvasTex(512,512,(c,w)=>{c.translate(256,256);for(let i=0;i<37;i++){const a0=i/37*6.283,a1=a0+6.283/37;c.fillStyle=i===0?"#1f7a3a":(i%2?RD:BK);c.beginPath();c.moveTo(0,0);c.arc(0,0,256,a0,a1);c.closePath();c.fill();
      c.save();c.rotate((a0+a1)/2);c.fillStyle=CR;c.font="bold 20px serif";c.textAlign="center";c.translate(232,0);c.rotate(Math.PI/2);c.fillText(String([0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26][i]),0,7);c.restore();}
      c.fillStyle=CR;c.beginPath();c.arc(0,0,200,0,7);c.fill();c.fillStyle="#3a1a10";c.beginPath();c.arc(0,0,190,0,7);c.fill();c.strokeStyle=GD;c.lineWidth=6;for(let i=0;i<8;i++){c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(i*.785)*186,Math.sin(i*.785)*186);c.stroke();}
      c.fillStyle=GD;c.beginPath();c.arc(0,0,46,0,7);c.fill();c.fillStyle=BK;c.beginPath();c.arc(0,0,18,0,7);c.fill();},"nr_wheel")})));
  const ball=new T.Mesh(new T.CircleGeometry(wr*.045,16),new T.MeshBasicMaterial({color:C("#ffffff"),fog:false}));ball.position.z=wz+.7;S.add(ball);
  /* 실루엣 남자(왼쪽 아래): 중절모, 한 손은 주머니, 한 손은 위로 카드를 튕김 */
  const fz=-14,fsc=(F.port?F.H(fz)*.85:F.H(fz)*1.05)/310,fx=F.port?-F.W(fz)*.55:-F.W(fz)*.72,fy=F.Y(fz,-1)-.2;
  const fig=new T.Shape(),add=(pts)=>{const s=new T.Shape();pts.forEach((q,i)=>i?s.lineTo(q[0],-q[1]):s.moveTo(q[0],-q[1]));s.closePath();return s;};
  const shapes=[add([[-25,0],[-7,0],[-2,-142],[-21,-152]]),add([[7,0],[25,0],[21,-152],[2,-142]]),add([[-32,-4],[-6,-4],[-6,2],[-32,2]]),add([[6,-4],[32,-4],[32,2],[6,2]]),
    add([[-22,-148],[22,-148],[27,-200],[36,-250],[30,-262],[14,-266],[-14,-266],[-30,-262],[-36,-250],[-27,-200]]),
    add([[-36,-252],[-46,-215],[-43,-178],[-33,-150],[-23,-156],[-31,-190],[-26,-236]]),
    add([[28,-256],[38,-244],[60,-222],[62,-226],[70,-272],[62,-274],[54,-232],[36,-258]]),
    add([[-6,-276],[6,-276],[6,-262],[-6,-262]])];
  const head=new T.Shape();head.absarc(0,288,17,0,Math.PI*2);shapes.push(head);
  shapes.push(add([[-30,-300],[30,-300],[26,-296],[-26,-296]]));shapes.push(add([[-17,-298],[17,-298],[15,-318],[6,-322],[0,-318],[-6,-322],[-15,-318]]));
  const fg=new T.ShapeGeometry(shapes,12);fg.scale(fsc,fsc,1);const man=paper(S,fg,"#050405",fx,fy,fz,{sx:1.2,sy:-.2,sop:.5});
  const band=paper(S,new T.PlaneGeometry(32*fsc,3.5*fsc),RD,fx,fy+303*fsc,fz+.05,{shadow:false});
  /* 날아가는 카드: 손끝에서 오른쪽으로 큰 곡선을 그리며 돌아감 */
  const cardTex=[0,1,2,3].map(k=>canvasTex(128,180,(c,w,h)=>{c.fillStyle=CR;c.fillRect(0,0,w,h);c.strokeStyle=k===1||k===2?RD:BK;c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);c.fillStyle=k===1||k===2?RD:BK;c.font="bold 40px serif";c.textAlign="center";c.fillText(["♠","♥","♦","♣"][k],w/2,h/2+14);c.font="bold 22px serif";c.fillText("A",22,34);},"nr_card"+k));
  const hx=fx+66*fsc,hy=fy+272*fsc,cards=[];
  for(let i=0;i<(F.port?5:8);i++){const g=new T.Group();const m=new T.Mesh(new T.PlaneGeometry(1.5,2.1),new T.MeshBasicMaterial({map:cardTex[i%4],side:T.DoubleSide,fog:false}));g.add(m);const sh=new T.Mesh(new T.PlaneGeometry(1.5,2.1),new T.MeshBasicMaterial({color:C("#000"),transparent:true,opacity:.45,depthWrite:false,fog:false}));sh.position.set(.3,-.3,-.2);g.add(sh);S.add(g);cards.push({g,k:i/(F.port?5:8),s:i*1.7});}
  const ex=F.port?F.W(-30)*.7:F.W(-30)*.9,ey=F.Y(-30,.55);
  /* 천천히 훑는 빛(깜빡임 없이 부드럽게 지나감) */
  const sweep=sprite("#ffe6c0",F.H(bz)*1.6,.0,true);sweep.position.set(0,by,bz+1);S.add(sweep);
  /* 떠다니는 담배 연기 */
  const sm=[];for(let i=0;i<8;i++){const s=sprite("#e8d8d0",4,.1,false,puffTex());S.add(s);sm.push({s,k:i/8,o:i*1.3});}
  up.push(t=>{ring1.rotation.z=t*.08;ring2.rotation.z=-t*.13;ringItems.forEach((g,i)=>g.rotation.z=-(i<12?ring1.rotation.z:ring2.rotation.z));
    wheel.rotation.z=-t*.35;const ba=t*.9;ball.position.set(wx+Math.cos(ba)*wr*.85,wy+Math.sin(ba)*wr*.85,wz+.7);
    cards.forEach(c=>{const k=(c.k+t*.07)%1,x=hx+(ex-hx)*k,y=hy+(ey-hy)*k+Math.sin(k*Math.PI)*(F.port?8:10),zz=fz+(-30-fz)*k+2;c.g.position.set(x,y,zz);c.g.rotation.set(Math.sin(t+c.s)*.3,k*6+c.s,k*9+c.s);const sc=Math.min(1,k*8)*(1-Math.max(0,k-.9)*10);c.g.scale.setScalar(Math.max(.01,sc));});
    const sw=(t*.05)%1;sweep.position.x=(sw*2-1)*bw*1.1;sweep.material.opacity=.18*Math.sin(sw*Math.PI);
    sm.forEach(m=>{const k=(m.k+t*.025)%1;m.s.position.set(fx+12*fsc+Math.sin(t*.25+m.o)*1.2+k*3,hy-30*fsc+k*12,fz-1);const s=3+k*8;m.s.scale.set(s,s,1);m.s.material.opacity=Math.sin(k*Math.PI)*.1;m.s.material.rotation=m.o+k;});});
};

/* ───────── 실내 셋: 거실·오락실·체육관 (카메라를 조금 높여 탁자 위가 보이게) ───────── */
function camUp(F,y,ly){if(F.cam){F.cam.position.y=F.port?y+1.5:y;F.cam.lookAt(0,ly,-60);}}
/* 빛줄기: 위(창)에서 아래(바닥)로 넓어지는 반투명 판 */
function beam(S,a,b,w0,w1,col,op){const g=new T.BufferGeometry(),d=new T.Vector3().subVectors(b,a),side=new T.Vector3(1,0,0);
  const p=[a.x-w0,a.y,a.z, a.x+w0,a.y,a.z, b.x+w1,b.y,b.z, b.x-w1,b.y,b.z];g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));g.setIndex([0,2,1,0,3,2]);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{c:{value:C(col)},o:{value:op}},
    vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform vec3 c;uniform float o;varying vec2 u;void main(){float e=smoothstep(0.,.25,u.x)*smoothstep(1.,.75,u.x);float f=mix(.35,1.,u.y);gl_FragColor=vec4(c*o*e*f,1.);}"});
  const m2=new T.Mesh(g,m);S.add(m2);return m2;}
function pawn(p,x,y,z,s,col){p.push([new T.CylinderGeometry(.32*s,.4*s,.18*s,14),col,mat(x,y+.09*s,z)]);p.push([new T.ConeGeometry(.28*s,.8*s,14),col,mat(x,y+.55*s,z)]);p.push([new T.SphereGeometry(.2*s,12,10),col,mat(x,y+1.02*s,z)]);}

/* 거실의 오후: 줄무늬 벽지, 창으로 드는 햇살과 그 속 먼지, 나무 바닥, 둥근 깔개, 낮은 탁자 위 말판과 말들, 찻잔 김, 소파·화분·스탠드·액자 */
P.g3room=function(S,F,up){
  camUp(F,8,2.2);
  const z=-34,wp=patTex(256,256,(c,w,h)=>{for(let i=0;i<8;i++){c.fillStyle=i%2?"#e8dcc0":"#d8e0c4";c.fillRect(i*32,0,32,h);}c.fillStyle="rgba(150,130,90,.25)";for(let i=0;i<8;i++)for(let k=0;k<6;k++){c.beginPath();c.arc(i*32+16,k*44+(i%2)*22,3,0,7);c.fill();}},6,3,"rm_wall");
  const rm=room(S,F,{z,h:F.H(z)*2.6,floorM:std("#ffffff",{map:woodTex("#a8784a","#5a3a1a","w_room"),flatShading:false,roughness:.6}),wallM:std("#ffffff",{map:wp,flatShading:false}),ceil:"#e8e0d0"});
  S.add(new T.HemisphereLight(C("#fff0d8"),C("#6a5038"),1.1));
  const sun=new T.DirectionalLight(C("#ffd9a0"),2.2);sun.position.set(-30,30,-20);sun.target.position.set(0,0,-8);S.add(sun);S.add(sun.target);
  /* 창(왼쪽 뒤): 바깥 하늘과 나무, 창살, 커튼 */
  const wx=F.port?-rm.W*.35:-rm.W*.5,wy=F.Y(z,.2),ww=F.port?9:12,wh=F.port?13:12;
  const win=new T.Mesh(new T.PlaneGeometry(ww,wh),new T.MeshBasicMaterial({toneMapped:false,map:canvasTex(256,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,"#9ccbf0");g.addColorStop(1,"#f8e8c8");c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle="#fff8e0";c.beginPath();c.arc(w*.2,h*.25,30,0,7);c.fill();
      for(let i=0;i<9;i++){c.fillStyle=["#7aa858","#5a8a48","#8ab868"][i%3];c.beginPath();c.arc(w*(i/8),h*(.78+Math.sin(i)*.06),40+i%3*14,0,7);c.fill();}c.fillStyle="#6a8a58";c.fillRect(0,h*.88,w,h);},"rm_win")}));win.position.set(wx,wy,z+.3);S.add(win);
  const fp=[];fp.push([new T.BoxGeometry(ww+1.2,.6,.8),"#f2ede0",mat(wx,wy+wh/2,z+.5)]);fp.push([new T.BoxGeometry(ww+2,.8,1.6),"#f2ede0",mat(wx,wy-wh/2,z+.8)]);[-1,1].forEach(k=>fp.push([new T.BoxGeometry(.6,wh,.8),"#f2ede0",mat(wx+k*ww/2,wy,z+.5)]));fp.push([new T.BoxGeometry(.3,wh,.5),"#f2ede0",mat(wx,wy,z+.6)]);fp.push([new T.BoxGeometry(ww,.3,.5),"#f2ede0",mat(wx,wy,z+.6)]);
  /* 커튼: 주름진 천 */
  [-1,1].forEach(k=>{const cg=new T.PlaneGeometry(3.2,wh+3,16,1),pa=cg.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,Math.sin(pa.getX(i)*4)*.3);cg.computeVertexNormals();fp.push([cg,"#c86a58",mat(wx+k*(ww/2+1.4),wy-.8,z+1.4)]);});
  /* 소파(뒷벽 앞), 화분, 스탠드, 액자 */
  const sx=F.port?rm.W*.12:rm.W*.22,szz=z+5;fp.push([new T.BoxGeometry(18,3,6),"#5a7a9a",mat(sx,1.5,szz)]);fp.push([new T.BoxGeometry(18,4.5,1.8),"#5a7a9a",mat(sx,3.6,szz-2.6)]);[-1,1].forEach(k=>fp.push([new T.BoxGeometry(1.8,4.2,6),"#4a6a8a",mat(sx+k*9.6,2.1,szz)]));
  [-1,0,1].forEach(k=>fp.push([new T.BoxGeometry(5.4,1,5),"#6a8aaa",mat(sx+k*5.8,3.4,szz+.3)]));[-1,1].forEach(k=>fp.push([new T.BoxGeometry(3,3,1),"#e8b05a",mat(sx+k*6,4.6,szz-1.4,-.2,0,k*.15)]));
  const px=sx+13,pz=z+4;fp.push([new T.CylinderGeometry(1.4,1,2.6,14),"#c8784a",mat(px,1.3,pz)]);
  const lx=sx-13;fp.push([new T.CylinderGeometry(.9,1.1,.3,14),"#3a3a3a",mat(lx,.15,pz)]);fp.push([new T.CylinderGeometry(.1,.1,10,8),"#3a3a3a",mat(lx,5,pz)]);fp.push([new T.CylinderGeometry(1.4,2.2,2.4,16,1,true),"#f2e6c8",mat(lx,10.4,pz)]);
  fp.push([new T.BoxGeometry(7,5,.4),"#8a5a2a",mat(sx,F.Y(z,.28),z+.3)]);
  S.add(new T.Mesh(merge(fp),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,flatShading:false,side:T.DoubleSide})));
  const pic=new T.Mesh(new T.PlaneGeometry(6,4),new T.MeshBasicMaterial({map:canvasTex(128,96,(c,w,h)=>{c.fillStyle="#f0d8a8";c.fillRect(0,0,w,h);c.fillStyle="#7aa8c8";c.fillRect(0,h*.55,w,h);c.fillStyle="#f8f0e0";c.beginPath();c.moveTo(30,h*.55);c.lineTo(50,h*.2);c.lineTo(60,h*.55);c.fill();c.fillStyle="#e86a3a";c.beginPath();c.arc(96,26,12,0,7);c.fill();},"rm_pic")}));pic.position.set(sx,F.Y(z,.28),z+.55);S.add(pic);
  /* 화분 잎 */
  {const lp=[],R=rnd(5);for(let i=0;i<14;i++){const a=R(0,6.28),l=R(2.5,4.5);lp.push([new T.SphereGeometry(1,8,6),i%2?"#4a8a3a":"#5a9a48",mat(px+Math.cos(a)*l*.35,2.6+l*.7,pz+Math.sin(a)*l*.35,R(-.6,.6),a,R(-.6,.6),.35,l*.4,.12)]);}S.add(new T.Mesh(merge(lp),std("#ffffff",{vertexColors:true})));}
  const ll=new T.PointLight(C("#ffd8a0"),120,30,1.5);ll.position.set(lx,9.6,pz);S.add(ll);
  /* 둥근 깔개, 낮은 탁자, 말판(대표 요소) */
  const tz=F.port?-6:-7;const rug=new T.Mesh(new T.CircleGeometry(1,64),std("#ffffff",{flatShading:false,map:canvasTex(256,256,(c)=>{c.translate(128,128);["#b85a48","#e8d0a8","#6a8a9a","#e8d0a8","#b85a48","#d8b880"].forEach((col,i)=>{c.fillStyle=col;c.beginPath();c.arc(0,0,128-i*20,0,7);c.fill();});for(let i=0;i<24;i++){c.fillStyle="#6a3a2a";c.beginPath();c.arc(Math.cos(i*.2618)*98,Math.sin(i*.2618)*98,3,0,7);c.fill();}},"rm_rug")}));
  rug.rotation.x=-Math.PI/2;rug.scale.set(F.port?9:13,F.port?8:10,1);rug.position.set(0,.03,tz);S.add(rug);
  const tp=[];tp.push([new T.CylinderGeometry(5.6,5.6,.5,40),"#7a4a2a",mat(0,2.4,tz)]);tp.push([new T.CylinderGeometry(5.3,5.3,.1,40),"#8a5a34",mat(0,2.68,tz)]);[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+.785;tp.push([new T.CylinderGeometry(.3,.22,2.2,8),"#5a341a",mat(Math.cos(a)*4,1.1,tz+Math.sin(a)*4)]);});
  const board=new T.Mesh(new T.BoxGeometry(6,.25,6),[std("#e8dcc0"),std("#e8dcc0"),std("#ffffff",{flatShading:false,map:canvasTex(512,512,(c,w)=>{const cell=w/15,cols=["#d84a3a","#3a7ad8","#e8b830","#3aa85a"];c.fillStyle="#fbf6e8";c.fillRect(0,0,w,w);
      [[0,0],[9,0],[9,9],[0,9]].forEach((q,i)=>{c.fillStyle=cols[i];c.fillRect(q[0]*cell,q[1]*cell,6*cell,6*cell);c.fillStyle="#fbf6e8";c.fillRect((q[0]+1)*cell,(q[1]+1)*cell,4*cell,4*cell);c.fillStyle=cols[i];[[2,2],[4,2],[2,4],[4,4]].forEach(d=>{c.beginPath();c.arc((q[0]+d[0])*cell-cell*.5+cell*.5,(q[1]+d[1])*cell,cell*.6,0,7);c.fill();});});
      c.strokeStyle="#5a4a3a";c.lineWidth=1.5;for(let i=0;i<15;i++)for(let k=0;k<15;k++){if((i>=6&&i<9)||(k>=6&&k<9)){if(i>=6&&i<9&&k>=6&&k<9)continue;c.strokeRect(i*cell,k*cell,cell,cell);}}
      for(let i=1;i<6;i++){c.fillStyle=cols[0];c.fillRect(i*cell,7*cell,cell,cell);c.fillStyle=cols[2];c.fillRect((14-i)*cell,7*cell,cell,cell);c.fillStyle=cols[1];c.fillRect(7*cell,i*cell,cell,cell);c.fillStyle=cols[3];c.fillRect(7*cell,(14-i)*cell,cell,cell);}
      const m=7.5*cell;[[cols[1],[6,6],[9,6]],[cols[2],[9,6],[9,9]],[cols[3],[9,9],[6,9]],[cols[0],[6,9],[6,6]]].forEach(q=>{c.fillStyle=q[0];c.beginPath();c.moveTo(m,m);c.lineTo(q[1][0]*cell,q[1][1]*cell);c.lineTo(q[2][0]*cell,q[2][1]*cell);c.fill();});
      c.strokeRect(0,0,w,w);},"rm_ludo")}),std("#e8dcc0"),std("#e8dcc0"),std("#e8dcc0")]);
  board.position.set(-.6,2.86,tz);board.rotation.y=.18;S.add(board);
  const cols=["#d84a3a","#3a7ad8","#e8b830","#3aa85a"],cell=6/15;const toPos=(i,k)=>{const x=(i-7)*cell,zz=(k-7)*cell,c=Math.cos(.18),s=Math.sin(.18);return [-.6+x*c+zz*s,tz-x*s+zz*c];};
  [[1,6,0],[8,2,1],[13,8,2],[6,12,3],[3,3,0],[11,3,1]].forEach(q=>{const [x,zz]=toPos(q[0]+.5,q[1]+.5);pawn(tp,x,2.99,zz,.55,cols[q[2]]);});
  /* 주사위 두 알 */
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,flatShading:false})));
  const dice=canvasTex(64,64,(c)=>{c.fillStyle="#fbfbf6";c.fillRect(0,0,64,64);c.fillStyle="#2a2a2a";[[20,20],[44,44],[32,32]].forEach(q=>{c.beginPath();c.arc(q[0],q[1],6,0,7);c.fill();});},"rm_die");
  [[3.2,1.6,.4],[3.9,2.4,1.1]].forEach(q=>{const d=new T.Mesh(new T.BoxGeometry(.6,.6,.6),new T.MeshStandardMaterial({map:dice,roughness:.4}));d.position.set(q[0],3.03,tz+q[1]-3);d.rotation.y=q[2];S.add(d);});
  /* 찻잔과 접시, 김 */
  const cx=F.port?3.2:3.6,cz2=tz+1.8,cp=[];cp.push([new T.CylinderGeometry(1.1,.9,.12,24),"#f6f2ea",mat(cx,2.8,cz2)]);cp.push([new T.CylinderGeometry(.62,.42,.8,24,1,true),"#f6f2ea",mat(cx,3.26,cz2)]);cp.push([new T.CylinderGeometry(.42,.42,.06,20),"#f6f2ea",mat(cx,2.89,cz2)]);cp.push([new T.TorusGeometry(.24,.06,6,12),"#f6f2ea",mat(cx+.66,3.3,cz2,0,0,0)]);
  cp.push([new T.CylinderGeometry(.58,.58,.04,20),"#a8642a",mat(cx,3.5,cz2)]);S.add(new T.Mesh(merge(cp),new T.MeshStandardMaterial({vertexColors:true,roughness:.25,flatShading:false,side:T.DoubleSide})));
  [[cx-.1,3.6,cz2]].forEach(q=>{});const stm=[];for(let i=0;i<6;i++){const s=sprite("#ffffff",1,.15,false,puffTex());S.add(s);stm.push({s,k:i/6,o:i*1.1});}
  /* 햇살과 그 속을 떠도는 먼지 */
  const b1=beam(S,new T.Vector3(wx,wy+wh*.4,z+1),new T.Vector3(wx*.25+2,.1,tz+2),ww*.42,ww*.9,"#ffe0a8",.22);
  const sunP=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:softTex(),color:C("#ffe8b8"),transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false}));sunP.rotation.x=-Math.PI/2;sunP.scale.set(ww*1.6,ww*.8,1);sunP.position.set(wx*.25+2,.06,tz+2);S.add(sunP);
  S.add(particles(F.mob?40:80,{size:.14,add:true,op:.8,spawn(s,f){const k=Math.random();s.x=wx+(wx*.25+2-wx)*k+(Math.random()-.5)*ww*(.4+k*.6);s.y=wy+wh*.4+(.1-wy-wh*.4)*k;s.z=z+1+(tz+2-z-1)*k;s.r=1;s.g=.92;s.bl=.7;s.v=Math.random()*.15+.03;s.o=Math.random()*6;},step(s,t,dt){s.y+=Math.sin(t*.4+s.o)*.05*dt;s.x+=Math.cos(t*.3+s.o)*.08*dt-s.v*dt*.2;}}));
  up.push(t=>{stm.forEach(m=>{const k=(m.k+t*.07)%1;m.s.position.set(cx+Math.sin(t*.6+m.o)*.25+k*.4,3.7+k*3,cz2);const sc=.6+k*2.2;m.s.scale.set(sc,sc,1);m.s.material.opacity=Math.sin(k*Math.PI)*.22;m.s.material.rotation=m.o+k;});b1.material.uniforms.o.value=.2+.03*Math.sin(t*.2);});
};

/* 네온 오락실: 어두운 방, 벽의 네온 줄이 천천히 숨 쉼(깜빡임 없음), 오락기 줄, 무늬 양탄자, 가운데 에어하키 탁자 위로 퍽이 오가고, 공기 방울이 떠오름 */
P.g3rink=function(S,F,up){
  camUp(F,9,2.4);S.background=C("#07050e");
  const z=-40,cp=patTex(256,256,(c,w,h)=>{c.fillStyle="#241840";c.fillRect(0,0,w,h);const R=rnd(8),cols=["#ff4ab0","#3ad8ff","#ffe04a","#7a5aff"];for(let i=0;i<26;i++){c.strokeStyle=cols[i%4];c.globalAlpha=.55;c.lineWidth=3;const x=R(0,w),y=R(0,h),s=R(8,18),k=i%3;c.beginPath();if(k===0){c.arc(x,y,s,0,7);}else if(k===1){c.moveTo(x-s,y+s);c.lineTo(x,y-s);c.lineTo(x+s,y+s);c.closePath();}else{c.moveTo(x-s,y);c.quadraticCurveTo(x,y-s*1.5,x+s,y);c.quadraticCurveTo(x+s*2,y+s*1.5,x+s*3,y);}c.stroke();}c.globalAlpha=1;},6,4,"rk_carpet");
  const rm=room(S,F,{z,h:F.H(z)*2.4,floorM:std("#ffffff",{map:cp,flatShading:false,roughness:.9}),wall:"#2a2050",ceil:"#08060e"});
  S.add(new T.HemisphereLight(C("#9a8aff"),C("#2a1a3a"),1.6));[["#ff4ab0",-1],["#3ad8ff",1]].forEach(q=>{const l=new T.PointLight(C(q[0]),900,70,1.2);l.position.set(q[1]*F.W(-20)*.6,12,-22);S.add(l);});
  /* 오락기들(뒷벽을 따라): 몸통, 기울어진 화면(색 도형), 위 간판 빛 */
  const n=F.port?4:7,ap=[],scr=[],marq=[];const scrTex=(i)=>canvasTex(128,128,(c,w,h)=>{c.fillStyle="#05050f";c.fillRect(0,0,w,h);const R=rnd(i+3),cols=["#ff4ab0","#3ad8ff","#ffe04a","#6aff7a","#ff8a3a"];for(let k=0;k<6;k++)for(let j=0;j<8;j++){if(R(0,1)<.6){c.fillStyle=cols[(k+i)%5];c.fillRect(10+j*14,12+k*12,10,7);}}c.fillStyle="#ffe04a";c.beginPath();c.arc(64,108,8,.4,5.9);c.lineTo(64,108);c.fill();c.fillStyle="#3ad8ff";c.fillRect(20,100,12,10);},"rk_scr"+(i%4));
  for(let i=0;i<n;i++){const x=(i/(n-1)-.5)*rm.W*1.6,zz=z+2.6,col=["#ff4ab0","#3ad8ff","#ffe04a","#7a5aff"][i%4];
    ap.push([new T.BoxGeometry(3.4,7,3.2),"#3a3264",mat(x,3.5,zz)]);ap.push([new T.BoxGeometry(3.6,1.2,1),col,mat(x,7.4,zz+1.2)]);ap.push([new T.BoxGeometry(3.6,.3,1.8),"#2a2448",mat(x,3.6,zz+2)]);ap.push([new T.CylinderGeometry(.08,.08,.6,6),"#888",mat(x-.6,4,zz+2.2)]);ap.push([new T.SphereGeometry(.2,8,6),"#e83a3a",mat(x-.6,4.35,zz+2.2)]);
    [0,1,2].forEach(b=>ap.push([new T.CylinderGeometry(.16,.16,.12,10),["#3ad8ff","#ffe04a","#ff4ab0"][b],mat(x+.2+b*.45,3.8,zz+2.1)]));
    const s=new T.Mesh(new T.PlaneGeometry(2.6,2.4),new T.MeshBasicMaterial({map:scrTex(i),toneMapped:false}));s.position.set(x,5.4,zz+1.62);s.rotation.x=-.18;S.add(s);scr.push(s);
    const mq=new T.Mesh(new T.PlaneGeometry(3.4,1),new T.MeshBasicMaterial({color:C(col),toneMapped:false}));mq.position.set(x,7.4,zz+1.72);S.add(mq);const gl=sprite(col,5,.25,true);gl.position.set(x,7.4,zz+2);S.add(gl);marq.push(gl);}
  S.add(new T.Mesh(merge(ap),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2,flatShading:false})));
  /* 벽의 네온 줄: 물결·번개 모양·별 */
  const neons=[];const neon=(pts,col,r)=>{const cv=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(q[0],q[1],q[2])),false,"catmullrom",.2);const m=new T.MeshBasicMaterial({color:C(col),toneMapped:false});const tb=new T.Mesh(new T.TubeGeometry(cv,pts.length*16,r||.18,8,false),m);S.add(tb);
    const glow=new T.Mesh(new T.TubeGeometry(cv,pts.length*16,(r||.18)*5,8,false),new T.MeshBasicMaterial({color:C(col),transparent:true,opacity:.12,blending:T.AdditiveBlending,depthWrite:false}));S.add(glow);neons.push([m,glow,C(col),neons.length]);};
  const ny=F.Y(z,.42),nz=z+.5,W=rm.W;
  {const p=[];for(let i=0;i<=24;i++){const x=(i/24-.5)*W*1.8;p.push([x,ny+Math.sin(i*.9)*1.2,nz]);}neon(p,"#ff4ab0");}
  {const p=[];for(let i=0;i<=24;i++){const x=(i/24-.5)*W*1.8;p.push([x,ny-3.2+Math.sin(i*.9+2)*1,nz]);}neon(p,"#3ad8ff");}
  {const sx=F.port?0:W*.45,sy=F.Y(z,.7),p=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI*2-Math.PI/2,r=i%2?1.6:3.6;p.push([sx+Math.cos(a)*r,sy-Math.sin(a)*r,nz]);}neon(p,"#ffe04a",.15);}
  {const sx=F.port?-W*.5:-W*.45,sy=F.Y(z,.7),p=[[sx-2.4,sy+2.6,nz],[sx+.6,sy+.2,nz],[sx-.8,sy-.2,nz],[sx+2.4,sy-2.8,nz]];neon(p,"#7a5aff",.15);}
  /* 에어하키 탁자(대표 요소) */
  const tz=F.port?-6:-7,TW=F.port?6:9,TD=F.port?9:6;const tp=[];
  tp.push([new T.BoxGeometry(TW*2+1,2.4,TD*2+1),"#1e1e3a",mat(0,1.6,tz)]);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(q=>tp.push([new T.BoxGeometry(.8,1.2,.8),"#14142a",mat(q[0]*(TW-.5),.3,tz+q[1]*(TD-.5))]));
  [[0,-TD-.25,TW*2+1,.5],[0,TD+.25,TW*2+1,.5],[-TW-.25,0,.5,TD*2],[TW+.25,0,.5,TD*2]].forEach(q=>tp.push([new T.BoxGeometry(q[2],.8,q[3]),"#3a3a6a",mat(q[0],3,tz+q[1])]));
  S.add(new T.Mesh(merge(tp),new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.3,flatShading:false})));
  const top=new T.Mesh(new T.PlaneGeometry(TW*2,TD*2),new T.MeshStandardMaterial({roughness:.2,metalness:.05,map:canvasTex(256,256,(c,w,h)=>{c.fillStyle="#f4f8ff";c.fillRect(0,0,w,h);c.fillStyle="rgba(60,80,140,.25)";for(let i=6;i<w;i+=10)for(let k=6;k<h;k+=10){c.beginPath();c.arc(i,k,1,0,7);c.fill();}
      const vert=F.port;c.strokeStyle="#e83a5a";c.lineWidth=4;c.beginPath();if(vert){c.moveTo(0,h/2);c.lineTo(w,h/2);}else{c.moveTo(w/2,0);c.lineTo(w/2,h);}c.stroke();c.beginPath();c.arc(w/2,h/2,34,0,7);c.stroke();c.strokeStyle="#3a7ad8";
      if(vert){c.beginPath();c.arc(w/2,0,50,0,Math.PI);c.stroke();c.beginPath();c.arc(w/2,h,50,Math.PI,7);c.stroke();}else{c.beginPath();c.arc(0,h/2,50,-Math.PI/2,Math.PI/2);c.stroke();c.beginPath();c.arc(w,h/2,50,Math.PI/2,Math.PI*1.5);c.stroke();}},"rk_top"+(F.port?"v":"h"))}));
  top.rotation.x=-Math.PI/2;top.position.set(0,2.82,tz);S.add(top);
  /* 골문: 양 끝의 어두운 틈 */
  const gm=std("#05050a");[-1,1].forEach(k=>{const g=new T.Mesh(new T.BoxGeometry(F.port?3.6:.3,.9,F.port?.3:3.6),gm);g.position.set(F.port?0:k*(TW+.1),3.05,tz+(F.port?k*(TD+.1):0));S.add(g);});
  /* 말렛 둘, 퍽 */
  const mallet=(col)=>{const g=new T.Group();const b=new T.Mesh(new T.CylinderGeometry(.85,.9,.35,24),std(col,{flatShading:false,roughness:.3}));g.add(b);const h=new T.Mesh(new T.CylinderGeometry(.3,.35,.8,16),std(col,{flatShading:false,roughness:.3}));h.position.y=.55;g.add(h);const k=new T.Mesh(new T.SphereGeometry(.38,16,10),std(col,{flatShading:false,roughness:.3}));k.position.y=1;g.add(k);g.position.y=3;S.add(g);return g;};
  const m1=mallet("#e83a3a"),m2=mallet("#3a6ae8");const puck=new T.Mesh(new T.CylinderGeometry(.55,.55,.16,24),std("#111118",{flatShading:false,roughness:.3}));puck.position.y=2.92;S.add(puck);
  const pg=sprite("#ffe04a",2.4,.25,true);S.add(pg);
  /* 탁자 위로 떠오르는 공기 방울 */
  S.add(particles(F.mob?30:60,{size:.16,add:true,op:.6,spawn(s,f){s.x=(Math.random()-.5)*TW*2;s.z=tz+(Math.random()-.5)*TD*2;s.y=f?2.9+Math.random()*3:2.9;s.r=.6;s.g=.8;s.bl=1;s.v=Math.random()*.5+.3;},step(s,t,dt){s.y+=s.v*dt;if(s.y>6.5)s.dead=true;}}));
  up.push(t=>{neons.forEach(([m,g,c,i])=>{const k=.8+.2*Math.sin(t*.7+i*1.6);m.color.copy(c).multiplyScalar(k);g.material.opacity=.1*k+.02;});marq.forEach((g,i)=>g.material.opacity=.2+.08*Math.sin(t*.5+i));
    /* 퍽: 긴 쪽으로 천천히 왕복하며 옆으로 살짝 튕김 */
    const L=(F.port?TD:TW)-1.5,S2=(F.port?TW:TD)-1,ph=(t*.18)%2,u=ph<1?ph:2-ph,a=-L+u*2*L,b=Math.sin(t*.53)*S2*.7;
    if(F.port){puck.position.set(b,2.92,tz+a);m1.position.set(Math.sin(t*.4)*2,3,tz-L-.6);m2.position.set(Math.sin(t*.5+1)*2,3,tz+L+.6);}else{puck.position.set(a,2.92,tz+b);m1.position.set(-L-.6,3,tz+Math.sin(t*.4)*2);m2.position.set(L+.6,3,tz+Math.sin(t*.5+1)*2);}
    pg.position.set(puck.position.x,3.1,puck.position.z);});
};

/* 오후의 체육관: 높은 창으로 드는 햇살(빛줄기와 먼지), 선 그은 나무 바닥, 푸른 보호대 띠, 농구 골대, 접힌 관람석, 가운데 탁구대 위로 공이 느리게 오감 */
P.g3gym=function(S,F,up){
  camUp(F,8,2.4);
  const z=-50,flr=patTex(512,512,(c,w,h)=>{for(let i=0;i<16;i++){c.fillStyle=i%2?"#d8a868":"#cc9c5c";c.fillRect(0,i*32,w,32);c.fillStyle="rgba(90,50,20,.25)";c.fillRect(0,i*32,w,1);for(let k=0;k<3;k++)c.fillRect(((i*173+k*190)%w),i*32,1.5,32);}},4,4,"gym_floor");
  const rm=room(S,F,{z,h:F.H(z)*2.6,floorM:std("#ffffff",{map:flr,flatShading:false,roughness:.35,metalness:.05}),wall:"#e8e0d0",ceil:"#c8c0b0"});
  S.add(new T.HemisphereLight(C("#fff4e0"),C("#8a6a48"),1.2));const sunL=new T.DirectionalLight(C("#ffe0b0"),1.4);sunL.position.set(-20,40,-30);S.add(sunL);
  /* 바닥 선(코트) */
  const ln=new T.Mesh(new T.PlaneGeometry(rm.W*1.9,-z+20),new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:canvasTex(512,512,(c,w,h)=>{c.strokeStyle="rgba(240,240,250,.85)";c.lineWidth=5;c.strokeRect(30,30,w-60,h-60);c.beginPath();c.moveTo(30,h*.5);c.lineTo(w-30,h*.5);c.stroke();c.beginPath();c.arc(w/2,h/2,60,0,7);c.stroke();
      c.strokeStyle="rgba(220,60,60,.8)";c.beginPath();c.arc(w/2,30,150,0,Math.PI);c.stroke();c.strokeRect(w/2-60,30,120,150);c.strokeStyle="rgba(60,120,220,.7)";c.lineWidth=4;c.strokeRect(60,h*.62,w-120,h*.3);},"gym_lines")}));
  ln.rotation.x=-Math.PI/2;ln.position.set(0,.02,(z-20)/2+5);S.add(ln);
  /* 높은 창 줄과 빛줄기 */
  const wy=F.Y(z,.62),nW=F.port?3:5,wp=[],beams=[];
  for(let i=0;i<nW;i++){const x=(i/(nW-1)-.5)*rm.W*1.6;const w=new T.Mesh(new T.PlaneGeometry(6,5),new T.MeshBasicMaterial({color:C("#fff4d8"),toneMapped:false}));w.position.set(x,wy,z+.2);S.add(w);
    wp.push([new T.BoxGeometry(6.6,.4,.5),"#8a8a90",mat(x,wy+2.6,z+.4)]);wp.push([new T.BoxGeometry(6.6,.4,.5),"#8a8a90",mat(x,wy-2.6,z+.4)]);for(let k=-1;k<=1;k++)wp.push([new T.BoxGeometry(.25,5,.4),"#8a8a90",mat(x+k*3,wy,z+.4)]);wp.push([new T.BoxGeometry(6,.2,.4),"#8a8a90",mat(x,wy,z+.4)]);
    beams.push(beam(S,new T.Vector3(x,wy,z+.5),new T.Vector3(x*.6+8,.05,-14+i*.8),2.6,6,"#ffe6b0",.16));}
  /* 아래 벽: 푸른 보호대 띠 */
  wp.push([new T.BoxGeometry(rm.W*2,4,.8),"#2a5ab0",mat(0,2,z+.4)]);[-1,1].forEach(sd=>wp.push([new T.BoxGeometry(.8,4,-z+30),"#2a5ab0",mat(sd*(rm.W-.4),2,(z+30)/2)]));
  /* 농구 골대(뒷벽 위) */
  const hx=F.port?0:rm.W*.0,hy=F.Y(z,.12);wp.push([new T.BoxGeometry(7,4.4,.3),"#f6f6f6",mat(hx,hy,z+3)]);wp.push([new T.BoxGeometry(.3,.3,3),"#5a5a5a",mat(hx,hy,z+1.5)]);
  S.add(new T.Mesh(merge(wp),new T.MeshStandardMaterial({vertexColors:true,roughness:.7,flatShading:false})));
  const bb=new T.Mesh(new T.PlaneGeometry(2.6,1.8),new T.MeshBasicMaterial({color:C("#e04a2a"),transparent:true,opacity:.9}));bb.position.set(hx,hy-.6,z+3.17);const bbi=new T.Mesh(new T.PlaneGeometry(2.2,1.4),new T.MeshBasicMaterial({color:C("#f6f6f6")}));bbi.position.set(hx,hy-.6,z+3.18);S.add(bb);S.add(bbi);
  const rim=new T.Mesh(new T.TorusGeometry(1.1,.08,8,24),std("#e85a1a",{flatShading:false}));rim.rotation.x=Math.PI/2;rim.position.set(hx,hy-2,z+4.3);S.add(rim);
  {const pts=[];for(let i=0;i<12;i++){const a=i/12*6.283;pts.push(new T.Vector3(Math.cos(a)*1.1,0,Math.sin(a)*1.1),new T.Vector3(Math.cos(a+.3)*.7,-1.4,Math.sin(a+.3)*.7));}const net=new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:C("#f6f6f6")}));net.position.copy(rim.position);S.add(net);}
  /* 점수판과 깃발 줄 */
  {const sx=F.port?0:-rm.W*.45,sy=F.Y(z,.3);const sb=new T.Mesh(new T.PlaneGeometry(9,4),new T.MeshBasicMaterial({toneMapped:false,map:canvasTex(256,112,(c,w,h)=>{c.fillStyle="#141414";c.fillRect(0,0,w,h);c.strokeStyle="#c8c8c8";c.lineWidth=4;c.strokeRect(2,2,w-4,h-4);c.fillStyle="#ff6a3a";c.font="bold 54px monospace";c.textAlign="center";c.fillText("11",64,80);c.fillText("09",192,80);c.fillStyle="#ffd84a";c.font="bold 16px sans-serif";c.fillText("HOME",64,24);c.fillText("GUEST",192,24);},"gym_sb")}));
   sb.position.set(F.port?0:sx,F.port?F.Y(z,.3):sy,z+.4);if(!F.port)S.add(sb);
   const pts=[],cols=["#e84a3a","#f6c83a","#3a8ae8","#3ab86a"],fg=[];const fy=F.Y(z,.92);for(let i=0;i<24;i++){const x=(i/23-.5)*rm.W*1.9,y=fy-Math.sin(i/23*Math.PI)*2.2;fg.push([new T.ConeGeometry(.6,1.6,3),cols[i%4],mat(x,y-.9,z+.6,0,0,Math.PI)]);}
   S.add(new T.Mesh(merge(fg),std("#ffffff",{vertexColors:true})));}
  /* 접힌 관람석(오른쪽 벽) */
  if(!F.port){const bp=[];for(let i=0;i<6;i++)bp.push([new T.BoxGeometry(1.4,1,24),i%2?"#c8c0b0":"#a8a090",mat(rm.W-1.6-i*.0,4.4+i*1,-30)]);S.add(new T.Mesh(merge(bp),std("#ffffff",{vertexColors:true,flatShading:false})));}
  /* 푸른 칸막이(탁구대 둘레) */
  const tz=F.port?-15:-8,bp=[];for(let i=-3;i<=3;i++){bp.push([new T.BoxGeometry(4,1.6,.2),"#2a5ab0",mat(i*4.2,.8,tz-10)]);bp.push([new T.BoxGeometry(3.6,.7,.22),"#f6f6f6",mat(i*4.2,1,tz-10)]);}
  [-1,1].forEach(sd=>{if(F.port)return;for(let i=0;i<2;i++)bp.push([new T.BoxGeometry(.2,1.6,4),"#2a5ab0",mat(sd*14.6,.8,tz-7.6+i*4.2)]);});
  /* 탁구대(대표 요소): 다리, 푸른 판, 흰 테두리와 가운데 줄, 그물 */
  const TL=F.port?4.5:9,TWd=F.port?6.5:4.5,ty=2.4;const tp=[];
  tp.push([new T.BoxGeometry(TL*2,.25,TWd*2),"#1e4a9a",mat(0,ty,tz)]);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(q=>tp.push([new T.BoxGeometry(.3,ty,.3),"#2a2a2a",mat(q[0]*(TL-1),ty/2,tz+q[1]*(TWd-.8))]));
  const wl=[[0,-TWd+.06,TL*2,.12],[0,TWd-.06,TL*2,.12],[-TL+.06,0,.12,TWd*2],[TL-.06,0,.12,TWd*2],F.port?[0,0,.06,TWd*2]:[0,0,TL*2,.06]];wl.forEach(q=>tp.push([new T.BoxGeometry(q[2],.02,q[3]),"#f6f6f6",mat(q[0],ty+.135,tz+q[1])]));
  const along=F.port?"z":"x";/* 공은 긴 쪽(x)으로 오감 */
  S.add(new T.Mesh(merge(tp.concat(bp)),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,flatShading:false})));
  const net=new T.Mesh(new T.PlaneGeometry((F.port?TL:TWd)*2+.6,.7),new T.MeshStandardMaterial({color:C("#f2f2f2"),transparent:true,opacity:.7,side:T.DoubleSide,map:canvasTex(64,16,(c,w,h)=>{c.fillStyle="rgba(255,255,255,.2)";c.fillRect(0,0,w,h);c.strokeStyle="#fff";for(let i=0;i<w;i+=4){c.beginPath();c.moveTo(i,0);c.lineTo(i,h);c.stroke();}for(let k=0;k<h;k+=4){c.beginPath();c.moveTo(0,k);c.lineTo(w,k);c.stroke();}c.fillStyle="#fff";c.fillRect(0,0,w,3);},"gym_net")}));
  if(!F.port)net.rotation.y=Math.PI/2;net.position.set(0,ty+.48,tz);S.add(net);
  /* 라켓 둘 */
  const pad=(col,x,a)=>{const g=new T.Group();const f=new T.Mesh(new T.CylinderGeometry(.75,.75,.1,24),std(col,{flatShading:false}));f.rotation.z=Math.PI/2;g.add(f);const h=new T.Mesh(new T.BoxGeometry(.18,1,.3),std("#8a5a2a",{flatShading:false}));h.position.y=-1;g.add(h);g.position.set(x,ty+1.4,tz);g.rotation.y=a;if(F.port)g.scale.setScalar(.7);S.add(g);return g;};
  const p1=pad("#c8202a",-TL-1,0),p2=pad("#1a1a1a",TL+1,Math.PI);
  const ball=new T.Mesh(new T.SphereGeometry(.26,14,10),std("#fff4e0",{flatShading:false,emissive:C("#ffe0b0"),emissiveIntensity:.2}));S.add(ball);
  const shadow=new T.Mesh(new T.CircleGeometry(.2,16),new T.MeshBasicMaterial({color:C("#000"),transparent:true,opacity:.3,depthWrite:false}));shadow.rotation.x=-Math.PI/2;S.add(shadow);
  /* 빛줄기 속 먼지 */
  S.add(particles(F.mob?50:100,{size:.15,add:true,op:.8,spawn(s,f){s.x=(Math.random()-.5)*rm.W*1.6;s.y=Math.random()*F.Y(z,.5);s.z=-10-Math.random()*36;s.r=1;s.g=.9;s.bl=.65;s.o=Math.random()*6;},step(s,t,dt){s.y+=Math.sin(t*.3+s.o)*.06*dt;s.x+=Math.cos(t*.25+s.o)*.08*dt;}}));
  up.push(t=>{/* 공: 한쪽에서 쳐서 상대 쪽에 한 번 튀고 넘어감. 아주 느리게 */
    const per=3.2,ph=(t%(per*2))/per,dir=ph<1?1:-1,u=ph<1?ph:ph-1;const TR=F.port?TWd:TL,TS=F.port?TL:TWd,x0=-TR+.6,x1=TR-.6,xs=dir>0?x0:x1,xe=dir>0?x1:x0;const x=xs+(xe-xs)*u;
    const bu=.62,y=u<bu?ty+.3+Math.sin(u/bu*Math.PI)*1.4*(1-u/bu*.35)+ (1-u/bu)*.6 - .6*(1-u/bu)*0:ty+.3+Math.sin((u-bu)/(1-bu)*Math.PI)*.9;
    const lat=Math.sin(t*.37)*(TS-1);
    if(F.port){ball.position.set(lat,y,tz+x);shadow.position.set(lat,ty+.14,tz+x);p1.position.set(lat*.8,ty+1.4,tz-TR-1);p2.position.set(lat*.8,ty+1.4,tz+TR+1);p1.rotation.y=Math.PI/2;p2.rotation.y=-Math.PI/2;}
    else{ball.position.set(x,y,tz+lat);shadow.position.set(x,ty+.14,tz+lat);p1.position.z=tz+lat*.8;p2.position.z=tz+lat*.8;}
    const sw=k=>Math.max(0,1-Math.abs(k)*6);p1.rotation.z=.3*sw(dir>0?u:u-1);p2.rotation.z=-.3*sw(dir<0?u:u-1);
    beams.forEach((b,i)=>b.material.uniforms.o.value=.14+.03*Math.sin(t*.15+i));});
};

/*@@PARTS-END@@*/
/* ───────── 그리기 돌리기 ───────── */
function build(){
  const old=ST.sc;if(old){old.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){[].concat(o.material).forEach(m=>{if(m.map&&!Object.values(TEX).includes(m.map))m.map.dispose();m.dispose();});}});}
  const w=innerWidth,h=innerHeight,F=frame(w/h);
  const sc=new T.Scene(),cam=new T.PerspectiveCamera(F.fov,w/h,.5,2000);cam.position.set(0,F.cy,F.cz);cam.lookAt(0,F.cy+(F.port?4.5:3.2),-100);
  ST.sc=sc;ST.cam=cam;ST.up=[];F.cam=cam;F.ren=ST.ren;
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
addEventListener("resize",()=>{if(!ST.key)return;clearTimeout(ST.rz);ST.rz=setTimeout(()=>{if(!ST.ren||!ST.key)return;build();kick();},200);/* 기다리는 사이 테마를 끄면 그릴 것이 없음 */});

function nk(k){k=String(k||"").replace(/^th_/,"");return P[k]?k:k.replace(/_/g,"");}
function apply(k){
  k=String(k||"");if(!P[k]){clearTimeout(ST.rz);if(ST.key){ST.key="";if(ST.cv){ST.cv.remove();ST.cv=null;}if(ST.ren){ST.ren.dispose();ST.ren=null;}ST.sc=null;}return false;}
  if(k===ST.key&&ST.cv)return true;
  if(!ST.ren){let cv=document.getElementById("siteBg");if(cv)cv.remove();cv=document.createElement("canvas");cv.id="siteBg";cv.setAttribute("aria-hidden","true");cv.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none";
    try{ST.ren=new T.WebGLRenderer({canvas:cv,antialias:!MOB,powerPreference:"low-power"});}catch(e){return false;}
    ST.ren.outputColorSpace=T.SRGBColorSpace;ST.ren.toneMapping=T.ACESFilmicToneMapping;ST.ren.toneMappingExposure=1.05;document.body.prepend(cv);ST.cv=cv;}
  ST.key=k;ST.t=0;build();kick();return true;}
window.G3PANO={has:k=>!!P[nk(k)],apply:k=>apply(nk(k)),keys:()=>Object.keys(P),
  /* 시험용: 시간을 건너뛰어 그 순간 한 장 */
  _st:ST,seek(t){if(!ST.key)return;ST.t=t-0.033;step(.033);}};
