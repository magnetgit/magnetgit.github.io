/* 눈고개 수비대(가칭) · 3D 화면. 규칙은 engine.js(SD), 화면 연결은 game.js.
   - 모델: assets/snowdef/3d/list.json 에 있는 이름이면 그 glb 를 쓰고, 없으면 초안 그림을 오려 세운 임시 모습(cut/<이름>.webp).
     새 모델은 _ops/snowdef/import.mjs 로 넣으면 코드를 고치지 않아도 바뀜. <이름>_lo 가 있으면 휴대폰이나 많이 나올 때 그것을 씀.
   - 빛은 천천히만 바뀜(번쩍임 없음). 불·연기는 느리게 일렁임. */
(function(){
"use strict";
var SD=window.SD,GPU=window.G3GPU||{soft:false,ratio:function(){return Math.min(devicePixelRatio||1,2);},opts:function(o){return o;},tune:function(r){return r;},shadow:function(n){return n;},go:function(){return true;}};
/* 그래픽 설정: sd-gfx = auto(기본)·hi·mid·lo. 상은 PC 모델, 중은 _lo 모델, 하는 _xs 모델과 바닥 그늘.
   자동은 기기를 보고 고르고, 해 보니 너무 느렸던 기기는 sd-gfxA 에 적어 두었다가 다음에 한 단계 낮춤. 사람이 고른 값은 저절로 바꾸지 않음. 시험은 ?gfx=lo */
var QSET=(function(){var q=/[?&]gfx=(\w+)/.exec(location.search);try{q=q?q[1]:localStorage.getItem("sd-gfx");}catch(e){q=null;}return q==="hi"||q==="mid"||q==="lo"?q:"auto";})(),
  SFT=GPU.soft,DEVM=Math.min(innerWidth,innerHeight)<600||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)||touchDev(),
  QUAL=QSET!=="auto"?QSET:SFT?"lo":(function(){var a=null;try{a=localStorage.getItem("sd-gfxA");}catch(e){}return a==="lo"||a==="mid"&&!DEVM?a:DEVM?"mid":"hi";})(),
  MOB=QUAL==="mid"||QUAL==="lo"&&DEVM,SOFT=QUAL==="lo"||/[?&]soft3d/.test(location.search);
/* 태블릿은 데스크톱 사이트로 열려 기기 이름이 PC 처럼 보일 때가 많음: 손가락이 주된 입력이고 터치 점이 여럿이거나, 그래픽 칩이 휴대 기기용이면 가벼운 판을 씀.
   마우스가 주인 터치 노트북은 해당하지 않음 */
function touchDev(){var t=navigator.maxTouchPoints>1,q=window.matchMedia;return t&&(!!(q&&q("(pointer:coarse)").matches)||/Adreno|Mali|PowerVR|Xclipse|Immortalis/i.test(GPU.renderer||""));}
var NOA=/[?&]noassets/.test(location.search),B1="../assets/snowdef/",B=window.SDA||B1,AV="?v="+((document.currentScript&&(document.currentScript.src.match(/v=([^&]+)/)||[])[1])||"1");
var T=null,GLTF=null,SKU=null,ren,sc,cam,sun,LIST={models:{},sfx:{}},ready=null,W=0,H=0,mode="menu",V={};
var D2R=Math.PI/180,tmp,tmp2,tmpQ,NAT=null,FX=null,FS=null,ON=V.nat={fx:1,shake:0,spring:1,wind:1,stop:1,face:/nat=face0/.test(location.search)?0:1};   /* ON: 시험할 때 하나씩 끌 수 있게 */

function clamp(v,a,b){return v<a?a:v>b?b:v;}
function mulb(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};}

/* ───────── 준비 ───────── */
function load(prog){
  if(ready)return ready;
  prog=prog||function(){};
  ready=Promise.all([import("three").then(function(m){if(window.G3LOAD)G3LOAD.three(m);return m;}),import("three/addons/loaders/GLTFLoader.js"),import("three/addons/utils/SkeletonUtils.js"),import("three/addons/libs/meshopt_decoder.module.js"),
    fetch(B+"3d/list.json"+AV).then(function(r){return r.json();}).catch(function(){return LIST;}),fetch(B1+"3d/list.json"+AV).then(function(r){return r.json();}).catch(function(){return {models:{}};})]).then(function(a){
    T=a[0];NAT=window.SDNAT&&SDNAT(T,{low:MOB});var LM=new T.LoadingManager();if(MOB)LM.setURLModifier(function(u){return u.replace(/\/t\/h-(\w+)\.webp/,"/t/h-$1_m.webp");});GLTF=new a[1].GLTFLoader(LM);SKU=skelKeep(a[2]);GLTF.setMeshoptDecoder(a[3].MeshoptDecoder);if(!NOA){LIST=a[4];for(var k1 in a[5].models){LIST.models[k1]=a[5].models[k1];LIST.models[k1].own=1;}}   /* 이 저장소에 있는 모델(네 방향 장치)이 같은 이름의 바깥 모델을 대신함 */
    
    tmp=new T.Vector3();tmp2=new T.Vector3();tmpQ=new T.Quaternion();
    prog(.3);init();prog(.5);
    /* 첫 화면에서 바로 보이는 것만 먼저 */
    var need=["ob_gate","ob_base","pr_pine1","pr_lantern"].concat(["pr_pine1_lo","pr_pine2","pr_pine3","pr_rock1","pr_rock2","pr_rock3","pr_ice1","pr_ice2"].filter(has)),n=0;
    return Promise.all(need.map(function(k){return model(k).then(function(){prog(.5+.4*(++n/need.length));});})).then(function(){buildDef();requestAnimationFrame(loop);prog(1);V.ready=true;});
  });
  return ready;
}
function init(){
  var cv=document.getElementById("cv");
  ren=new T.WebGLRenderer(Object.assign(GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}),{stencil:true}));
  ren.outputColorSpace=T.SRGBColorSpace;ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.08;
  /* 중: 바닥 전체가 그늘을 물어보므로 한 점에 네 번만 물음(원래 열댓 번). 가장자리는 부드럽게 이어짐 */
  if(MOB&&!SOFT)T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace("#if defined( SHADOWMAP_TYPE_PCF )","#if defined( SHADOWMAP_TYPE_PCF_SOFT )\nvec2 sT=vec2(1.)/shadowMapSize,sU=shadowCoord.xy*shadowMapSize-.5,sF=fract(sU),sB=(floor(sU)+.5)*sT;shadow=mix(mix(texture2DCompare(shadowMap,sB,shadowCoord.z),texture2DCompare(shadowMap,sB+vec2(sT.x,0.),shadowCoord.z),sF.x),mix(texture2DCompare(shadowMap,sB+vec2(0.,sT.y),shadowCoord.z),texture2DCompare(shadowMap,sB+sT,shadowCoord.z),sF.x),sF.y);\n#elif defined( SHADOWMAP_TYPE_PCF )");
  ren.shadowMap.enabled=!SOFT;ren.shadowMap.type=T.PCFSoftShadowMap;GPU.tune(ren,T);
  sc=new T.Scene();sc.background=new T.Color("#93a4d4");sc.fog=new T.Fog("#93a4d4",70,150);
  cam=new T.PerspectiveCamera(30,1,1,260);
  hemi=new T.HemisphereLight("#c3d0ff","#8d86c8",1.45);sc.add(hemi);
  sun=new T.DirectionalLight("#ffd9a6",2.5);sun.castShadow=!SOFT;sun.shadow.mapSize.setScalar(MOB?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;
  var c=sun.shadow.camera;c.near=5;c.far=120;c.left=-30;c.right=30;c.top=30;c.bottom=-30;sc.add(sun);sc.add(sun.target);
  /* 금속이 까맣게 보이지 않게 아주 작은 하늘을 비춰 둠 */
  if(!SOFT){var es=new T.Scene(),g=new T.SphereGeometry(10,24,12),m=new T.ShaderMaterial({side:T.BackSide,vertexShader:"varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:"varying vec3 p;void main(){vec3 c=mix(vec3(.55,.56,.72),vec3(.80,.88,1.),smoothstep(-.3,.6,p.y));c+=vec3(1.,.72,.42)*pow(max(0.,dot(normalize(vec3(-.6,.45,.55)),p)),6.)*1.6;gl_FragColor=vec4(c,1.);}"});
    es.add(new T.Mesh(g,m));var pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(es,.02).texture;
    /* 쇠·렌즈·얼음·결이 있는 재질에 비칠 설산: 위 하늘, 서쪽 노을, 지평선의 먼 산과 숲, 밝은 눈밭. 밝은 점이 없어 움직여도 번쩍이지 않음 */
    m.fragmentShader="varying vec3 p;float h(float a){return sin(a*3.+.6)*.05+sin(a*7.+2.)*.03+sin(a*17.)*.012;}void main(){float a=atan(p.x,p.z),y=p.y;vec3 sk=mix(vec3(.86,.84,.95),vec3(.20,.33,.72),smoothstep(.02,.75,y));sk+=vec3(1.,.62,.30)*pow(max(0.,dot(normalize(vec3(-.6,.4,.55)),p)),5.)*1.5;"+
      "float mt=.17+h(a),tr=.045+abs(fract(a*5.1)-.5)*.07;vec3 c=mix(vec3(.42,.47,.72),sk,smoothstep(mt-.015,mt+.015,y));c=mix(vec3(.07,.12,.22),c,smoothstep(tr-.01,tr+.01,y));c=mix(mix(vec3(.62,.66,.86),vec3(.95,.95,1.),smoothstep(-.7,-.05,y)),c,smoothstep(-.03,-.01,y));gl_FragColor=vec4(c,1.);}";
    m.needsUpdate=true;ENV=pm.fromScene(es,0).texture;pm.dispose();}
  DEF=new T.Group();OFF=new T.Group();DYN=new T.Group();sc.add(DEF,OFF,DYN);OFF.visible=false;
  if(window.SDHV)HV=SDHV(T,{at:at,merged:merged,VC:VC,lam:lam,mulb:mulb,hgt:hgt,puff:puff,burst:burst,rnd:rnd,SOFT:SOFT,MOB:MOB,BIG:BIG,CELL:SD.CELL,P:SD.HLP,DYN:function(){return DYN;},now:function(){return S?S.t:0;},sound:function(k){V.onboss&&V.onboss(k);}});
  fxInit();resize();addEventListener("resize",resize);
}
var DEF,OFF,DYN,qs=1,ENV=null,hemi=null,HV=null,HEL=false,HK=0,SUNI=2.5,OC="#ff9a3c";   /* HEL 지옥 땅인가, HK 하늘과 빛이 바뀐 정도 0~1, SUNI 해의 세기, OC 상대 공격의 예고 색 */
function resize(){if(!ren)return;W=innerWidth;H=innerHeight;var px=SFT?9e9:QUAL==="lo"?1.3e6:MOB?2.4e6:9e9;ren.setDrawingBufferSize(W,H,Math.min(GPU.ratio(W,H,QUAL==="lo"?1.5:MOB?1.75:2),Math.sqrt(px/Math.max(1,W*H)))*qs);cam.aspect=W/H;cam.updateProjectionMatrix();fitLimits();}

/* ───────── 모델 불러오기 ───────── */
var MD={},HDEF={mb_gnome:1.76,mb_owl:1.15};
function has(n){return !!LIST.models[n]||!!DVM[n];}
var DVM={tw_log:1,tw_flame:1,tw_log_up:1,tw_flame_up:1};["aa","ice","net","roll"].forEach(function(k){DVM["tw_"+k]=DVM["tw_"+k+"_up"]=1;});for(var dv2_ in SD.DV2)DVM["tw_"+dv2_]=1;DVM.tw_net_on=DVM.tw_net_up_on=1;if(window.SDHN)SDHN.forEach(function(n){DVM[n]=1;});if(SD.GNON)DVM.mb_moth=DVM.mb_weas=DVM.mb_beet=1;                      /* 임시 모델(코드 도형). 같은 이름 glb 가 목록에 생기면 그쪽을 씀 */
function model(n){
  if(MD[n])return MD[n].p;
  var o=MD[n]={g:null};
  if(!has(n)){o.p=Promise.resolve(null);o.none=1;return o.p;}
  var L=LIST.models[n],L0=/_lo$/.test(n)&&LIST.models[n.slice(0,-3)];if(L0)["hit","speed"].forEach(function(k){if(!L[k]&&L0[k])L[k]=L0[k];});   /* 가벼운 판도 때리는 순간과 걷는 빠르기는 본 모델과 같게 */
  var xs=/_xs$/.test(n),n0=xs?n.slice(0,-3):n;if(xs){L=Object.assign({},LIST.models[n0]);L.tail=null;}   /* 타워가 많을 때 쓰는 아주 가벼운 판 */
  var x=xs?LIST.models[n]:SOFT&&LIST.models[n+"_xs"],f=x||L;   /* 그래픽 가속이 꺼진 컴퓨터는 아주 가벼운 판(_xs)으로 */
  o.n=xs?n0+"_lo":n;o.p=GLTF.loadAsync((f.own?B1:B)+"3d/"+n0+(x?"_xs":"")+".glb?v="+f.r+"-"+f.kb).then(function(g){
    var root=g.scene,box;root.updateMatrixWorld(true);
    twoMats(root);
    root.traverse(function(m){if(!m.isMesh)return;m.castShadow=!SOFT;m.userData.art=/^(mb|eb)_/.test(n)?2:/^(tw|hr)_/.test(n)?1:0;m.receiveShadow=ART&&!!m.userData.art&&!SOFT&&!MOB&&!/_lo$/.test(n);m.frustumCulled=false;if(m.isSkinnedMesh)m.computeBoundingSphere();fixMat(m);if(SOFT&&/^mb_gloom/.test(n)&&!/eye|ember/.test(m.material.name)&&!m.material.lit_){m.material.lit_=1;m.material.color.multiplyScalar(1.9);}});   /* 아주 가벼운 판의 검은 갑옷이 한 덩어리로 보이지 않게 조금 밝힘 */
    box=new T.Box3().setFromObject(root);var h=L.h||0,s=L.scale||1;
    if(xs&&!/[?&]one=0/.test(location.search))oneBody(root,g);
    if(L.tmp)s=({ob_gate:1.32,ob_base:1.55,mb_owl:1.25})[n]||1;
    o.g=root;o.s=s;o.h=h||Math.max(.3,box.max.y*s);o.clips={};g.animations.forEach(function(a){o.clips[a.name]=a;});if(/^tw_peac/.test(n))peacWing(o.clips.attack);o.L=L;o.lift=L.tmp&&n==="mb_owl"?1.5:0;volley(o);if(!x)eyePrep(o);if(NAT&&ON.face&&!x&&!/_lo$/.test(n)&&/^(tw|mb|hr)_/.test(n)&&L.face!=="done")NAT.face(root);o.sb=NAT&&!x&&(MOB?/^(tw|hr)_/:/^(?!.*_lo$)(tw|mb|hr)_/).test(n)?NAT.prep(root,L.cloth||L0&&L0.cloth):null;if(o.sb&&/^hr_fox_(?!ball)/.test(n))o.sb.S.forEach(function(q){if(/^coat/.test(q.n))q.m*=.14;});   /* 여우의 짧은 솜재킷: 밑단 띠와 따로 놀면 틈이 벌어져 조금만 흔들림 */if(o.sb)bakedCloth(o);if(/^tw_deer_b/.test(n))root.traverse(function(q){if(q.isMesh)(Array.isArray(q.material)?q.material:[q.material]).forEach(function(t){if(t.name==="pal")t.userData.brass=1;});});if(DVM[n.replace(/_lo$/,"")]){o.s/=BIG;o.h/=BIG;}   /* 길 위 장치는 실제 크기로 옴 */
    return o;
  }).catch(function(e){console.warn("모델",n,e&&e.message);o.none=1;return null;});
  return o.p;
}
/* 표정(모프)이 있는 조각과 없는 조각이 재질 하나를 함께 쓰면 그릴 때마다 셰이더를 다시 고르므로 둘로 나눔 */
function twoMats(root){var U=new Map();root.traverse(function(m){if(!m.isMesh||Array.isArray(m.material))return;var k=m.geometry.morphAttributes.position?1:0,u=U.get(m.material);if(!u){u=[null,null];u[k]=m.material;U.set(m.material,u);}else m.material=u[k]||(u[k]=m.material.clone());});}
/* 타워가 많을 때 쓰는 아주 가벼운 판(_xs)은 조각과 그림을 모두 하나로 이어 붙여 한 번에 그림(조각마다 따로 그리면 CPU 가 밀림).
   색과 빛나는 색만 한 장에 모으고, 표정과 비침은 뺌: 이 판은 작게만 보임. 붙일 수 없는 모델이면 원래대로 둠 */
var ONM=1024;
function oneBody(root,g){try{
  var L=[],K=null,cells=[],byTex=new Map(),i,j,emi=false;root.traverse(function(m){if(m.isMesh)L.push(m);});if(L.length<2)return;
  L.forEach(function(m){if(!m.isSkinnedMesh||Array.isArray(m.material)||!m.geometry.attributes.uv&&m.material.map)throw new Error("조각 "+m.name);if(!K||m.skeleton.bones.length>K.bones.length)K=m.skeleton;});
  /* 그림마다 칸 하나. 작은 색판은 번지지 않게 그대로 키움 */
  L.forEach(function(m){var t=m.material,k=t.map?t.map.uuid+(t.emissiveMap?t.emissiveMap.uuid:""):t.uuid,c=byTex.get(k);if(!c){c={t:t,im:t.map&&t.map.image,z:!t.map?16:Math.min(512,Math.max(128,t.map.image.width))};byTex.set(k,c);cells.push(c);}m.userData.cell=c;if(t.emissiveMap||t.emissive&&t.emissive.getHex())emi=true;});
  cells.sort(function(a,b){return b.z-a.z;});var W=512,H=0,x,y,row,tot;for(;;){x=y=row=0;tot=0;cells.forEach(function(c){if(x+c.z>W){x=0;y+=row;row=0;}c.x=x;c.y=y;x+=c.z;row=Math.max(row,c.z);tot=y+row;});H=512;while(H<tot)H*=2;if(H<=W||W>=ONM)break;W*=2;}
  function sheet(em){var q=em?.5:1,c=document.createElement("canvas");c.width=W*q;c.height=H*q;var x=c.getContext("2d");x.fillStyle=em?"#000":"#fff";if(em)x.fillRect(0,0,c.width,c.height);
    cells.forEach(function(e){var t=e.t,im=em?t.emissiveMap&&t.emissiveMap.image:e.im,col=em?t.emissive:t.color,X=e.x*q,Y=e.y*q,Z=e.z*q,k;if(im){x.save();x.beginPath();x.rect(X,Y,Z,Z);x.clip();x.imageSmoothingEnabled=im.width>=e.z;x.drawImage(im,X-1,Y-1,Z+2,Z+2);x.drawImage(im,X+1,Y+1,Z-2,Z-2);if(col&&col.getHex()!==0xffffff){x.globalCompositeOperation="multiply";x.fillStyle="#"+col.getHexString();x.fillRect(X,Y,Z,Z);}x.restore();}
      else if(col){k=em?Math.min(1,t.emissiveIntensity):1;x.fillStyle="#"+col.clone().multiplyScalar(k).getHexString();x.fillRect(X,Y,Z,Z);}});
    var o=new T.CanvasTexture(c);o.colorSpace=T.SRGBColorSpace;o.flipY=false;o.anisotropy=2;return o;}
  var P=[],N=[],U=[],SI=[],SW=[],I=[],base=0,v=new T.Vector3(),M=new T.Matrix4(),NM=new T.Matrix3(),names={};K.bones.forEach(function(b,i){names[b.name]=i;});
  L.forEach(function(m){var G=m.geometry,A=G.attributes,c=m.userData.cell,mp=m.skeleton.bones.map(function(b){if(names[b.name]==null)throw new Error("뼈 "+b.name);return names[b.name];}),k,n=A.position.count,tr=m.material.map;
    /* 조각마다 압축 자리가 달라 묶은 자세의 자리를 기준 조각에 맞춤 */
    M.copy(K.boneInverses[mp[0]]).invert().multiply(m.skeleton.boneInverses[0]).multiply(m.bindMatrix);NM.getNormalMatrix(M);if(tr)tr.updateMatrix();var u2=new T.Vector2();
    for(k=0;k<n;k++){v.fromBufferAttribute(A.position,k).applyMatrix4(M);P.push(v.x,v.y,v.z);v.fromBufferAttribute(A.normal,k).applyMatrix3(NM).normalize();N.push(v.x,v.y,v.z);
      if(tr){u2.fromBufferAttribute(A.uv,k).applyMatrix3(tr.matrix);if(u2.x<-.02||u2.x>1.02||u2.y<-.02||u2.y>1.02)throw new Error("그림 자리 "+m.name+" "+u2.x.toFixed(2)+","+u2.y.toFixed(2));u2.x=clamp(u2.x,0,1);u2.y=clamp(u2.y,0,1);}else u2.set(.5,.5);
      U.push((c.x+1+u2.x*(c.z-2))/W,(c.y+1+u2.y*(c.z-2))/H);for(j=0;j<4;j++){SI.push(mp[A.skinIndex.getComponent(k,j)]||0);SW.push(A.skinWeight.getComponent(k,j));}}
    var ix=G.index;if(ix)for(k=0;k<ix.count;k++)I.push(base+ix.getX(k));else for(k=0;k<n;k++)I.push(base+k);base+=n;});
  var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(P,3));o.setAttribute("normal",new T.Float32BufferAttribute(N,3));o.setAttribute("uv",new T.Float32BufferAttribute(U,2));o.setAttribute("skinIndex",new T.Uint16BufferAttribute(SI,4));o.setAttribute("skinWeight",new T.Float32BufferAttribute(SW,4));o.setIndex(I);
  var t=new T.MeshStandardMaterial({map:sheet(false),roughness:.8,metalness:0,side:T.DoubleSide});t.name="one";t.alphaTest=L.some(function(m){return m.material.alphaTest>0;})?.5:0;if(emi){t.emissiveMap=sheet(true);t.emissive.setHex(0xffffff);t.emissiveIntensity=.9;}
  var m0=L[0],m=new T.SkinnedMesh(o,t);m.name="one";m.position.copy(m0.position);m.quaternion.copy(m0.quaternion);m.scale.copy(m0.scale);m0.parent.add(m);m.bind(K,new T.Matrix4());m.castShadow=!SOFT;m.receiveShadow=false;m.frustumCulled=false;m.userData.art=1;m.computeBoundingSphere();
  L.forEach(function(q){q.parent.remove(q);q.geometry.dispose();});fixMat(m);g.animations.forEach(function(a){a.tracks=a.tracks.filter(function(q){return !/morphTargetInfluences/.test(q.name);});});
}catch(e){console.warn("한 덩이",e.message);}}
/* ───────── 시선·깜박임 ─────────
   안구 뼈와 목록의 eye:{yaw,up,down,bones}(도)가 함께 있는 새 얼굴만. 옛 얼굴과 가벼운 판은 동작에 구운 표정 그대로.
   표정 이름은 얼굴-만들기-안내 4단계: blink·blinkArc·wide·squint·happy·tight 에 _L·_R (좌우를 안 나눈 이름도 됨) */
var BLK=/^(?:s_)?blink(_?[LR])?$/,ARC=/^blinkArc/;
function eyePrep(o){
  if(/_lo$/.test(o.n||""))return;var e=o.L.eye,bk=false,N=((e||{}).bones||["eye.L","eye.R"]).map(function(n){return n.replace(/[.\s]/g,"");}),B=N.map(function(n){return o.g.getObjectByName(n);});
  if(!e||!B[0]||!B[1]){o.g.traverse(function(m){for(var k in m.morphTargetDictionary||{})if(BLK.test(k))bk=true;});if(!bk)return;e={};B=[];}   /* 눈 뼈가 없어도 blink 표정이 있으면 깜박임만 */
  o.ey={yaw:(e.yaw||20)*D2R,up:(e.up||e.pitch||12)*D2R,down:(e.down||e.pitch||18)*D2R,lid:e.lid!=null?e.lid:/^hr_fox_/.test(o.n||"")?0:.3,b:B.map(function(b){var q=b.parent.getWorldQuaternion(new T.Quaternion()).invert();
    return {n:b.name,q:b.quaternion.clone(),f:new T.Vector3(0,0,1).applyQuaternion(q),u:new T.Vector3(0,1,0).applyQuaternion(q),r:new T.Vector3(1,0,0).applyQuaternion(q)};})};
  /* 아픔·쓰러짐·기쁨에서는 구운 눈동자 움직임(어지러운 눈)을 쓰고, 나머지 동작의 눈동자 방향은 게임이 돌림. 쉬기·걷기에 구운 깜박임도 무작위로 바꿈 */
  for(var k in o.clips){var c=o.clips[k];if(!/^(hit|down|cheer)/.test(k))c.tracks=c.tracks.filter(function(t){return !(/\.quaternion$/.test(t.name)&&N.indexOf(t.name.slice(0,-11))>=0);});
    if(/^(idle|move)/.test(k))c.tracks.forEach(function(t){var m=/^(.*)\.morphTargetInfluences$/.exec(t.name),d=m&&(o.g.getObjectByName(m[1])||{}).morphTargetDictionary;if(!d)return;
      var n=t.values.length/t.times.length;for(var b in d)if(BLK.test(b)||ARC.test(b))for(var i=d[b];i<t.values.length;i+=n)t.values[i]=0;});}
}
function eyeRig(m,b){
  if(!m||!m.ey)return null;var e={c:m.ey,b:m.ey.b.map(function(q){return b.getObjectByName(q.n);}),mo:[],y:0,p:0,ty:0,tp:0,g:1,w:Math.random()*2,bt:1+Math.random()*3,bn:0,bp:9};e.bq=e.b.map(function(q){return q.quaternion.clone();});
  b.traverse(function(q){var d=q.morphTargetDictionary;if(!d)return;var o={hu:d.hurt==null?-1:d.hurt,ha:d.happy==null?-1:d.happy,m:q,bl:[],wide:[],sq:[],shut:[],raw:q.morphTargetInfluences.slice(),v:q.morphTargetInfluences.slice()};
    function old(k){return d[k]!=null&&(d[k+"_L"]!=null||d[k+"_R"]!=null);}var ob=old("blink"),ow=old("wide");   /* 옛 이름과 새 이름(_L·_R)이 함께 있으면 새 이름만 움직임 */
    for(var n in d){if(n==="blink"&&ob||n==="wide"&&ow)continue;if(BLK.test(n)){var a=d[n.replace("blink","blinkArc")];o.bl.push([d[n],a==null?-1:a]);}else if(/^wide/.test(n))o.wide.push(d[n]);else if(/^squint/.test(n))o.sq.push(d[n]);else if(/^(s_)?(happy|tight|dizzy|laugh)/.test(n))o.shut.push(d[n]);}
    e.mo.push(o);});return e;
}
/* 동작 계산 앞: 동작이 낸 원래 값으로 되돌림(동작 계산은 값이 바뀔 때만 다시 쓰기 때문) */
function eyePre(e){if(!e)return;e.b.forEach(function(b,i){b.quaternion.copy(e.bq[i]);});e.mo.forEach(function(o){for(var i=0;i<o.raw.length;i++)o.m.morphTargetInfluences[i]=o.raw[i];});}
var eV,eD,eQ,eR;
/* 동작 계산 뒤. a: 몸, to: 바라볼 것(없으면 두리번), th: 바라볼 높이, busy: 아픔·쓰러짐(구운 눈동자, 깜박임 없음) */
function eyePost(e,a,dt,to,th,busy,still){
  if(!e)return;if(!eV){eV=new T.Vector3();eD=new T.Vector3();eQ=new T.Quaternion();eR=new T.Quaternion();}
  var i,j,o,v,c=e.c,far=eV.copy(a.o.position).sub(cam.position).length(),px_=a.h*a.o.scale.x*H/(2*Math.tan(cam.fov*D2R/2)*far);
  e.b.forEach(function(b,i){e.bq[i].copy(b.quaternion);});e.mo.forEach(function(o){for(j=0;j<o.raw.length;j++)o.raw[j]=o.m.morphTargetInfluences[j];if(a.fl>0&&o.hu>=0)o.raw[o.hu]=Math.max(o.raw[o.hu],a.fk||0);if(a.jt>0&&o.ha>=0)o.raw[o.ha]=1;});
  if(px_<26){e.off=1;return;}                                                              /* 아주 멀어서 눈이 안 보이면 셈을 건너뜀(전체 보기에서 캐릭터가 44~53픽셀) */
  /* 시선. 눈길을 크게 옮길 때는 절반쯤 함께 깜박임 */
  var y0=e.ty,p0=e.tp;
  if(!c.b.length||busy)e.w=.4;
  else if(to){var q=c.b[0],b=e.b[0];b.parent.updateWorldMatrix(true,false);eD.set(to.x,th,to.z);b.parent.worldToLocal(eD);eD.sub(b.position).normalize();
    var z=eD.dot(q.f),x=eD.dot(q.r),y=eD.dot(q.u);if(z>-.2){e.ty=clamp(Math.atan2(x,z),-c.yaw,c.yaw);e.tp=clamp(Math.atan2(y,Math.hypot(x,z)),-c.down,c.up);}else e.ty=e.tp=0;e.w=.6;}
  else if((e.w-=dt)<=0){e.w=1.4+Math.random()*2.8;if(Math.random()<.45)e.ty=e.tp=0;else{e.ty=(Math.random()*1.5-.75)*c.yaw;v=Math.random()*1.1-.6;e.tp=v*(v>0?c.up:c.down);}}
  if(!busy&&!still&&e.bp>8&&e.bt>.6&&Math.abs(e.ty-y0)+Math.abs(e.tp-p0)>.2&&Math.random()<.5)e.bt=0;
  i=1-Math.exp(-dt*(to?9:14));e.y+=(e.ty-e.y)*i;e.p+=(e.tp-e.p)*i;e.g=clamp(e.g+(busy?-dt/.08:dt/.2),0,1);
  for(i=0;i<c.b.length;i++){o=c.b[i];eQ.setFromAxisAngle(o.u,e.y);eR.setFromAxisAngle(o.r,-e.p);eQ.multiply(eR).multiply(o.q);e.b[i].quaternion.slerp(eQ,e.g);}
  /* 깜박임: 감는 데 .08초, 잠깐 멈추고, 뜨는 데 .15초. 다섯에 한 번은 두 번 */
  var bl=0;if(busy||still&&(e.bp>8||e.bp<.12)){if(e.bp>8||busy)e.bp=9;else e.bp=.12+.15*(1-e.bp/.12);e.bn=0;e.bt=Math.max(e.bt,busy?.8:.35);}   /* still: 공격하는 동안. 감던 눈은 바로 다시 뜸 */
  else if((e.bt-=dt)<=0){e.bp=0;e.bn=Math.random()<.2?1:0;e.bt=2.4+Math.random()*4;}
  if(e.bp<.27){e.bp+=dt;bl=e.bp<.08?e.bp/.08:e.bp<.12?1:Math.max(0,1-(e.bp-.12)/.15);bl=bl*bl*(3-2*bl);}else{e.bp=9;if(e.bn){e.bn=0;e.bp=0;}}
  /* 표정: 나타날 때는 빠르게, 돌아올 때는 천천히 따라감 */
  var up=e.off?1:1-Math.exp(-dt*32),dn=e.off?1:1-Math.exp(-dt*12),gu=e.p>0?e.p/c.up*e.g:0,gd=e.p<0?-e.p/c.down*e.g:0;e.off=0;
  for(i=0;i<e.mo.length;i++){o=e.mo[i];var I=o.m.morphTargetInfluences,sh=0,k;for(j=0;j<o.v.length;j++){k=o.raw[j]-o.v[j];o.v[j]+=k*(k>0?up:dn);I[j]=o.v[j];}
    for(j=0;j<o.shut.length;j++)sh=Math.max(sh,Math.min(1,o.v[o.shut[j]]));                 /* 이미 감긴 표정(반달눈·꽉 감음)에는 깜박임을 겹치지 않음 */
    k=bl*(1-sh);for(j=0;j<o.wide.length;j++)I[o.wide[j]]=Math.max(I[o.wide[j]],.3*gu*(1-sh))*(1-k);for(j=0;j<o.sq.length;j++)I[o.sq[j]]*=1-k;
    for(j=0;j<o.bl.length;j++){v=Math.max(I[o.bl[j][0]],k,c.lid*gd*(1-sh));I[o.bl[j][0]]=v;if(o.bl[j][1]>=0)I[o.bl[j][1]]=4*v*(1-v);}}
}
/* 한 동작에 세 발 넘게 쏘는 모델(회전포)은 첫 발~마지막 발 사이를 떼어 이어 쏘는 반복 동작으로 씀 */
function volley(o){
  var c=o.clips.attack,H=o.L.hit||{},h=H.attack;if(o.clips.fire&&H.fire!=null){o.fh=[].concat(H.fire);o.shot=o.clips.fire.duration/o.fh.length;return;}   /* 모델에 fire 가 있으면 그것을: hit.fire 는 한 바퀴 안에서 쏘는 때(하나 또는 여럿) */
  if(!c||!h||!(h.length>2))return;
  if(h.length===3)h=h.slice(1);   /* 첫 발은 총을 올리는 중이라 이음매가 튐 */
  var a=h[0],d=h[h.length-1]-a,n=Math.max(4,Math.round(d*30)),t=[],i;for(i=0;i<=n;i++)t.push(d*i/n);
  o.clips.fire=new T.AnimationClip("fire",d,c.tracks.map(function(k){var q=k.createInterpolant(),v=[];t.forEach(function(x){var r=q.evaluate(a+x);for(var j=0;j<r.length;j++)v.push(r[j]);});return new k.constructor(k.name,t,v);}));
  o.shot=d/(h.length-1);o.fh=h.slice(0,-1).map(function(x){return x-a;});
}
/* 둘째 마디부터의 옷 뼈 움직임이 이미 구워진 파일(쉬기·걷기에서 1.5도 넘게 움직임)은 게임 흔들림을 약하게 해 두 배로 흔들리지 않게 */
function bakedCloth(o){var A=new T.Quaternion(),B=new T.Quaternion();o.sb.S.forEach(function(q){
  if(!q.c||!/[2-9][LMR]?$/.test(q.n))return;var w=0;["idle","move"].forEach(function(c){c=o.clips[c];if(c)c.tracks.forEach(function(t){if(t.name!==q.n+".quaternion")return;A.fromArray(t.values,0);for(var i=4;i<t.values.length;i+=4)w=Math.max(w,A.angleTo(B.fromArray(t.values,i)));});});
  if(w>1.5*D2R){q.m*=.3;q.baked=1;}});}
var RIM={value:0};
/* 무기 금속 그림이 옅은 크림색이라 따뜻한 색만 짙은 금색·놋쇠색으로(회색 쇠는 그대로) */
var GOLD="{vec3 q=diffuseColor.rgb;float t=(q.r-q.b)/max(q.r,.02),w=smoothstep(.05,.3,t)*(1.-smoothstep(.68,.93,t));diffuseColor.rgb=mix(q,pow(q,vec3(1.1,1.8,2.7))*vec3(.94,.92,1.),w);}\n";
/* 순록 B 의 등 통은 무기가 아닌 옷 색판(pal)에 있어 따로 놋쇠색으로 */
var BRASS="{vec3 q=diffuseColor.rgb;diffuseColor.rgb=mix(q,q*vec3(.72,.55,.35),smoothstep(.55,.62,q.r)*smoothstep(.7,.78,(q.r-q.b)/q.r));}";
/* 크림색 털 뭉치(작은 알갱이)는 알마다 남색 테두리가 겹치면 잿빛으로 보이므로 테두리와 어둡게 하기를 줄임 */
var WOOL="smoothstep(.2,.38,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.02))*smoothstep(.4,.6,lm)";
/* 천·가죽·털 결을 구운 그림(3d/t/ 의 따로 둔 파일)은 아종·무기끼리 같은 파일을 가리킴: 그래픽 메모리에는 한 장만 둠 */
var TXS={},TXK=["map","normalMap","roughnessMap","metalnessMap","aoMap","emissiveMap"];
function share(t){TXK.forEach(function(k){var x=t[k],n=x&&x.name;if(!n||!/^t\/[ht]-/.test(n))return;var K=n+x.colorSpace+x.channel+x.wrapS+x.wrapT+x.repeat.x+x.repeat.y+x.offset.x+x.offset.y,o=TXS[K];
  if(!o)TXS[K]=x;else if(o!==x){t[k]=o;}});}
/* 캐릭터를 만들 때마다 뼈 그림이 한 장씩 그래픽 메모리에 올라감: 화면에서 빠진 것은 바로 내림(다시 붙으면 three 가 저절로 다시 만듦) */
var SKL=[];
function skelKeep(u){return {clone:function(g){var o=u.clone(g),L=[];o.traverse(function(q){if(q.isSkinnedMesh&&L.indexOf(q.skeleton)<0)L.push(q.skeleton);});if(L.length)SKL.push({o:o,s:L});return o;}};}
function skelSweep(){var n=0;SKL=SKL.filter(function(e){var p=e.o;while(p&&p!==sc)p=p.parent;if(p){e.w=0;return true;}e.s.forEach(function(k){if(k.boneTexture){k.dispose();n++;}});return (e.w=(e.w||0)+1)<20;});return n;}
/* 미리 올리기: 몹이 처음 나오는 순간 셰이더를 만들고 그림을 올리느라 멈칫하지 않게, 준비 시간에 땅속에서 한 마리씩 한 장만 그려 둠(화면과 그림자에 안 보임) */
var KEEP={},WRMD={},WRM=[],WRMA=null,WRMT=0;
function preload_(L){
  var pl=S&&S.ph==="plan",K=pl?/^e[bh]_/:/^(mb|pr|vh)_|^tw_roll_ball/;KEEP={};WRM=[];   /* 공격 준비 때는 지난 몹 대신 성채를 올려 둠. 타워는 세울 때 하나씩 올라감 */
  L.forEach(function(n){if(!has(n))return;var b=n+"_break",on=K.test(n),f=function(k){model(k);if(on)KEEP[k]=1;};real(n).forEach(f);if(has(b)){real(b).forEach(f);if(on)WRM.push([b,0]);}
    if(on){WRM.push([n,0]);if(!MOB&&!SOFT&&has(n+"_lo"))WRM.push([n,1]);}});sweep();
}
function warmUpd(){
  if(WRMA){DYN.remove(WRMA.o);WRMA=null;}if(!WRM.length||++WRMT%4||mode==="menu"||mode==="look")return;
  for(var i=0;i<WRM.length;i++){var w=WRM[i],k=real_(w[0])[w[1]]||w[0],m=MD[k];if(m&&!m.g&&!m.none)continue;WRM.splice(i,1);if(WRMD[k]){i--;continue;}
    if(m&&m.g){WRMD[k]=1;var a=WRMA=mk(w[0],C.x,C.z,w[1]);if(w[1])a.set(w[0]);a.o.position.y=-40;}return;}
}
/* 화면에 없는 캐릭터의 큰 그림을 그래픽 메모리에서 내림(다시 나오면 three 가 저절로 올림). 화면이 바뀔 때 한 번. 이번 웨이브에 나올 것(KEEP)은 둠 */
function sweep(){if(!ren)return;skelSweep();var U=new Set(),each=function(r,f){r.traverse(function(q){if(q.material)(Array.isArray(q.material)?q.material:[q.material]).forEach(function(t){TXK.forEach(function(k){if(t[k])f(t[k]);});});});},n=0;each(sc,function(x){U.add(x);});
  for(var k in MD)if(/^(tw|hr|mb|eb)_/.test(k)&&!KEEP[k]&&MD[k].g)each(MD[k].g,function(x){var i=x.image;if(!U.has(x)&&i&&i.width>=512){U.add(x);x.dispose();delete WRMD[k];n++;}});return n;}
/* 고글 렌즈(lens)와 맑은 얼음(crystal): 굴절 없이 반투명 + 비침. 불투명한 것을 다 그린 뒤 그리므로 뒤의 털과 눈이 남고, 깊이를 써서 앞뒤가 섞이지 않음.
   비스듬할수록 진하고 많이 비침. 햇빛 반짝임은 줄여 번쩍이지 않게 */
var GLS=/(^|_)(lens|crystal)(?![a-z])|^ice(\.\d+)?$/;
function glass(t){
  var ice=/crystal|^ice/.test(t.name),k=t.opacity<.995?t.opacity:ice?.62:.55;t.transparent=true;t.depthWrite=true;t.side=T.FrontSide;t.alphaTest=0;t.metalness=0;t.opacity=1;
  if(SOFT){t.opacity=ice?.85:.75;return;}
  t.roughness=clamp(t.roughness,ice?.16:.12,.5);t.envMap=ENV;t.envMapIntensity=1;t.customProgramCacheKey=function(){return "gls"+ice+k.toFixed(2);};
  t.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>","float nv=clamp(dot(nonPerturbedNormal,normalize(vViewPosition)),0.,1.),fr=pow(1.-nv,"+(ice?"2.5":"3.")+");"+
    "vec3 tn=mix(diffuseColor.rgb/max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),.05),vec3(1.),"+(ice?".5":".12")+"+.8*fr);"+   /* 비친 것에도 렌즈 색이 배게(코팅 렌즈) */
    "vec3 sp=min(radiance*tn*("+(ice?".40":".26")+"+.6*fr)+min(reflectedLight.directSpecular,vec3(1.))*.15,vec3(1.)),df=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse"+(ice?")*mix(vec3(1.),pow(diffuseColor.rgb,vec3(1.6))*1.15,.8)*(.62+.5*fr":"")+");"+
    "float a0=mix("+k.toFixed(3)+",.92,fr)*diffuseColor.a,a1=1.-(1.-a0)*(1.-min(1.,dot(sp,vec3(.3,.5,.2))));outgoingLight=(df*a0+sp)/max(a1,.01)+totalEmissiveRadiance;diffuseColor.a=a1;\n#include <opaque_fragment>");};
}
function hasSkin(m){var R=m,y=false;while(R.parent)R=R.parent;R.traverse(function(q){if(q.isMesh&&!Array.isArray(q.material)&&q.material.name==="skin")y=true;});return y;}
/* 캐릭터(동물·주인공·몹·상대 건물)만 원화처럼 보이게 하는 빛. 지도와 해는 그대로 두고 재질 안에서만 셈.
   - 채우는 빛(하늘·비친 하늘)이 해와 거의 같은 세기라 몸이 납작하고 어두운 색이 회보라로 떴음: 채우는 빛을 줄이고 아래를 보는 면은 더 어둡게, 보랏빛은 옅게
   - 색 바꾸기를 영화식(ACES) 대신 색을 지키는 식으로: 빨강이 분홍, 주황이 노랑으로 바래지 않음 */
var ART=!/[?&]art=0/.test(location.search),
 LIT="#include <lights_fragment_end>\n"+(SOFT?"reflectedLight.indirectDiffuse*=1.6;":"")+"{float hy=dot(normal,viewMatrix[1].xyz)*.5+.5;reflectedLight.indirectDiffuse*=mix(vec3(.28,.265,.26),vec3(.76,.73,.69),hy);reflectedLight.directDiffuse*=vec3(1.06,1.20,1.62);\n#ifdef STANDARD\nreflectedLight.indirectSpecular*=mix(vec3(1.),vec3(1.04,.99,.90),metalnessFactor);\n#endif\n}",
 TON="{vec3 q=max(gl_FragColor.rgb,0.)*1.06;q=max(mix(vec3(dot(q,vec3(.25,.6,.15))),q,1.08),0.);float x=min(q.r,min(q.g,q.b)),o=x<.08?x-6.25*x*x:.04;q-=o;float k=max(q.r,max(q.g,q.b));if(k>.72){float d=.28,n=1.-d*d/(k+d-.72);q*=n/k;float g=1.-1./(.15*(k-n)+1.);q=mix(q,vec3(n),g);}gl_FragColor.rgb=q;}";
/* 몹은 차가운 흰빛으로(따뜻한 색은 우리 편만) */
var LIT2=LIT.replace("vec3(.28,.265,.26),vec3(.76,.73,.69)","vec3(.32,.36,.40),vec3(.73,.81,.83)").replace("vec3(1.06,1.20,1.62)","vec3(1.02,1.42,2.20)");
function artLit(s,k){if(ART)s.fragmentShader=s.fragmentShader.replace("#include <lights_fragment_end>",k===2?LIT2:LIT).replace("#include <tonemapping_fragment>",TON);}
function fixMat(m){
  var a=Array.isArray(m.material)?m.material:[m.material];
  a.forEach(function(t){if(t.userData.sd)return;t.userData.sd=1;share(t);if(GLS.test(t.name)){glass(t);return;}
    var det=!!t.normalMap,skin=t.name==="pal"||t.name==="body";   /* det: 결을 구운 새 재질. body: 색판 대신 그림을 쓰는 몸(눈·속눈썹도 함께) */
    if(t.map)t.map.anisotropy=SOFT?1:4;if(det)t.normalMap.anisotropy=4;
    if(t.name==="pal"&&t.map&&!(t.map.image&&t.map.image.width>256)){t.map.wrapS=t.map.wrapT=T.ClampToEdgeWrapping;t.map.minFilter=t.map.magFilter=T.NearestFilter;t.map.generateMipmaps=false;t.map.needsUpdate=true;}   /* 작은 색판: 가장자리 칸이 반대쪽 색과 섞여 얼룩지지 않게 */
    if(t.name==="eye_glow"&&t.emissive&&t.emissive.b>t.emissive.r){t.color.setRGB(0,0,0);t.emissive.setRGB(0,.62,1);t.emissiveIntensity=1;t.toneMapped=false;t.envMapIntensity=0;return;}   /* 눈빛은 하얗게 날아가지 않게 색 그대로 */
    if(t.emissiveMap)t.emissiveIntensity=Math.min(t.emissiveIntensity,.9);
    if(/^cali_/.test(t.name)){var cg_=/glow/.test(t.name);if(!cg_)t.color.multiplyScalar(/hair/.test(t.name)?1.2:SOFT?2:1.5);if(!SOFT)t.metalness=Math.min(t.metalness,.6);t.emissiveIntensity=cg_?1.25:1;}   /* 칼리베아: 붉은 지옥 빛 아래에서 쇠와 살이 한 덩어리로 검게 뭉치지 않게 밝힘 */
    if(SOFT){t.metalness=0;}
    else{if(!t.metalnessMap)t.metalness=Math.min(t.metalness==null?0:t.metalness,.55);t.envMapIntensity=.75;if(det||t.metalnessMap||/(^|_)metal/.test(t.name)){t.envMap=ENV;t.envMapIntensity=1;}   /* 금속 그림이 있으면 그 값을 그대로 */
      var bare=t.name==="skin"||t.name==="head"&&hasSkin(m),pal=skin,gold=/_metal$/.test(t.name)&&!det,brs=function(){return t.userData.brass&&!det;};if(pal||gold)t.customProgramCacheKey=function(){return pal?brs()?"palb":"pal":"metal";};   /* 결을 구운 그림은 색이 이미 맞으므로 금색·놋쇠색으로 바꾸지 않음 */
      if(bare){t.envMapIntensity=.45;t.customProgramCacheKey=function(){return "bare";};}   /* 매끈한 맨살과 등딱지: 테두리 빛이 넓게 번져 유리처럼 비쳐 보이던 것을 줄임 */
      var art=ART&&m.userData.art||0;t.customProgramCacheKey=function(){return "sd"+[art,gold,bare,pal,brs(),skin].map(Number).join("");};   /* 셰이더가 갈리는 것마다 이름을 다르게(같으면 먼저 만든 것을 함께 씀) */
      t.onBeforeCompile=function(s){if(art)artLit(s,art);s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n"+(gold?GOLD:"")+"float lm=dot(diffuseColor.rgb,vec3(.3,.5,.2)),wl="+(pal?WOOL:"0.")+";"+(brs()?BRASS:"")+"diffuseColor.rgb*=mix(1.,"+(art?art===2?".74":".80":".62")+",smoothstep(.45,.95,lm)*(1.-.5*wl));").replace("#include <opaque_fragment>","float nv=clamp(dot(nonPerturbedNormal,normalize(vViewPosition)),0.,1.);"+(art?"outgoingLight+=pow(1.-nv,3.)*(vec3(.02)+diffuseColor.rgb*.5)*(1.-metalnessFactor);outgoingLight=mix(outgoingLight,outgoingLight*vec3(.30,.30,.36),":"outgoingLight+=pow(1.-nv,"+(bare?"5.":"2.5")+")*vec3(.3,.34,.46)*(.3+diffuseColor.rgb)*(1.-lm);outgoingLight=mix(outgoingLight,vec3(.018,.03,.11),")+"smoothstep("+(bare?".78,.96":".6,.86")+",1.-nv)*(.25+.6*lm)*(1.-.85*wl));\n#include <opaque_fragment>");if(skin)palFace(s);};
      if(skin)faceAt(m);}
    if(/eye|glow/.test(t.name)&&t.emissive&&t.emissive.getHex()===0&&t.map){t.emissiveMap=t.map;t.emissive.setHex(0x888888);}
  });
  if(SOFT)m.material=Array.isArray(m.material)?a.map(function(t){return lam(t,m.userData.art);}):lam(m.material,m.userData.art);
}
/* 눈·속눈썹도 무기와 같은 색판(pal)을 씀: 테두리 빛, 하늘 비침, 쇠 느낌이 눈에 걸리면 옆에서 회색으로 바래므로 머리뼈를 따르는 점(aFc=1)만 뺌 */
function faceAt(m){var g=m.geometry,w=g.attributes.skinWeight,k=g.attributes.skinIndex;if(!m.isSkinnedMesh||!w||g.attributes.aFc)return;
  var B=m.skeleton.bones.map(function(b){return /^(head|eyeL|eyeR|jaw)$/.test(b.name);}),f=new Float32Array(w.count),i,j;
  for(i=0;i<w.count;i++)for(j=0;j<4;j++)if(B[k.getComponent(i,j)])f[i]+=w.getComponent(i,j);
  g.setAttribute("aFc",new T.BufferAttribute(f,1));}
function palFace(s){
  s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute float aFc;varying float vFc;").replace("#include <begin_vertex>","#include <begin_vertex>\nvFc=aFc;");
  s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying float vFc;").replace("#include <metalnessmap_fragment>","#include <metalnessmap_fragment>\nfloat fc=vFc*(1.-wl);metalnessFactor*=1.-fc;").replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\nradiance*=1.-fc;iblIrradiance*=1.-fc;").replace("#include <opaque_fragment>","outgoingLight=mix(outgoingLight,reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+reflectedLight.directSpecular*.3+totalEmissiveRadiance,fc);\n#include <opaque_fragment>");}
/* 그래픽 가속이 꺼진 컴퓨터: 같은 그림에 셈이 훨씬 적은 재질 */
function lam(t,art){if(!SOFT||!t.isMeshStandardMaterial)return t;if(t.userData.lam)return t.userData.lam;
  var o={name:t.name,map:t.map,color:t.color,emissive:t.emissive,emissiveMap:t.emissiveMap,emissiveIntensity:t.emissiveIntensity,side:t.side,transparent:t.transparent,opacity:t.opacity,alphaTest:t.alphaTest,depthWrite:t.depthWrite,vertexColors:t.vertexColors,flatShading:t.flatShading,toneMapped:t.toneMapped};
  var l=t.userData.lam=new T.MeshLambertMaterial(o);if(/_metal$/.test(t.name)){l.onBeforeCompile=function(s){s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n"+GOLD);};l.customProgramCacheKey=function(){return "gold";};}if(art&&ART){var b0=l.onBeforeCompile,k0=/_metal$/.test(t.name)?"gold":"";l.onBeforeCompile=function(s){if(k0)b0(s);artLit(s,art);};l.customProgramCacheKey=function(){return "lart"+art+k0;};}l.userData={sd:1};return l;}
/* 움직이지 않는 뼈 모델을 지금 자세 그대로 굳힌 한 덩이로(보이지 않게 접힌 면은 버림) */
function baked(b){b.updateMatrixWorld(true);var inv=b.matrixWorld.clone().invert(),g=new T.Group(),v=new T.Vector3();
  b.traverse(function(q){if(!q.isMesh)return;var G=q.geometry,p=G.attributes.position,u=G.attributes.uv,n=p.count,P=new Float32Array(n*3),I=G.index?G.index.array:null,N=I?I.length:n,K=[],i,x,y,z;if(q.isSkinnedMesh)q.skeleton.update();
    for(i=0;i<n;i++){v.fromBufferAttribute(p,i);if(q.isSkinnedMesh)q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld).applyMatrix4(inv);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;}
    for(i=0;i<N;i+=3){x=I?I[i]:i;y=I?I[i+1]:i+1;z=I?I[i+2]:i+2;var ax=P[y*3]-P[x*3],ay=P[y*3+1]-P[x*3+1],az=P[y*3+2]-P[x*3+2],bx=P[z*3]-P[x*3],by=P[z*3+1]-P[x*3+1],bz=P[z*3+2]-P[x*3+2],cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx;if(cx*cx+cy*cy+cz*cz>1e-12)K.push(x,y,z);}
    if(!K.length)return;var o=new T.BufferGeometry();o.setAttribute("position",new T.BufferAttribute(P,3));if(u)o.setAttribute("uv",u);if(G.attributes.color)o.setAttribute("color",G.attributes.color);o.setIndex(K);o.computeVertexNormals();
    var m=new T.Mesh(o,q.material);m.frustumCulled=true;g.add(m);});return g;}
/* 오려 세운 그림 */
var CT={},TL_=null;
function cutTex(n){if(CT[n])return CT[n];TL_=TL_||new T.TextureLoader();var t=CT[n]=TL_.load(B+"cut/"+n+".webp"+AV,function(){t.userData.a=t.image.width/t.image.height;(t.userData.cb||[]).forEach(function(f){f();});t.userData.cb=null;});t.colorSpace=T.SRGBColorSpace;t.userData={a:0,cb:[]};return t;}
var TILT=-36*D2R;
function blank(){var g=new T.Group(),m=new T.Mesh(BG_||(BG_=new T.BufferGeometry()),new T.MeshBasicMaterial());m.visible=false;g.add(m);g.userData.pl=m;return g;}
var BG_=null;
function standee(n,h){
  var g=new T.Group(),t=cutTex(n),m=new T.Mesh(new T.PlaneGeometry(1,1).translate(0,.5,0),new T.MeshBasicMaterial({map:t,alphaTest:.4,transparent:false,toneMapped:false,side:T.DoubleSide}));
  function sz(){m.scale.set(h*t.userData.a,h,1);}if(t.userData.a)sz();else t.userData.cb.push(sz);
  m.rotation.x=TILT;g.add(m);g.userData.pl=m;return g;
}

/* 멀리서도 알아보게 캐릭터만 규칙 크기보다 크게 그림 */
var BIG=1.5;function bigOf(n){return /^vh_/.test(n)?1.25:BIG*(/^mb_(imp|hare)/.test(n)?1.25:/^mb_ghand/.test(n)?3.3:/^tw_orga/.test(n)?.7:/^tw_phnx/.test(n)?.76:/^tw_samj/.test(n)?.72:/^tw_haet/.test(n)?.87:/^tw_porb/.test(n)?.62:/^tw_mdrg/.test(n)?1:/^tw_toad/.test(n)?.88:1);}   /* 멀리서도 표정이 보이게 규칙 크기보다 크게 그림 */
/* ───────── 움직이는 것 하나 ─────────
   3D 모델이면 동작을 섞어 틀고, 오린 그림이면 기울이고 튕겨 흉내만 냄 */
var HGT={tw_peng:1.75,tw_squ:1.7,tw_beav:1.75,tw_deer:2.2,tw_racc:1.75,tw_wal:1.95,tw_ott:1.85,tw_alp:2.1,eb_spire:4.2,eb_cata:3.4,eb_beacon:3.9,eb_bolt:4.1,eb_nest:3.2,eb_bell:3.6,eb_store:2.4,eb_cage:2.7,eb_altar:3,eb_keg:2.7,eb_wall:3.6,eb_citadel:9,mb_imp:1,mb_hare:.6,mb_golem:2.4,mb_owl:1.4,mb_spirit:1.6,mb_ram:1.3,mb_gnome:1.6,mb_yeti:3.3,vh_balloon:4.25};
function hOf(n){return HGT[n]||HGT[n.replace(/_[ab]$/,"")]||1.6;}
var free={};
function Actor(n){this.n=n;this.o=new T.Group();this.h=hOf(n);this.ry=0;this.base="";this.t=Math.random()*6;this.one=0;this.wob=0;this.fall=0;this.sq=0;this.set(n);}
Actor.prototype.set=function(n){
  var s=this,use=s.want=s.pickM(n);
  if(has(use)&&!(MD[use]&&MD[use].none)){
    var m=MD[use];if(m&&m.g){s.build(m);return;}
    s.stand(n,true);model(use).then(function(m){if(m&&s.want===use&&!s.dead)s.build(m);else if(!m)s.stand(n);});
  }else s.stand(n);
};
Actor.prototype.pickM=function(n){var lo=n+"_lo";return SOFT&&has(n+"_xs")?n:this.lite&&MOB&&has(n+"_xs")?n+"_xs":has(lo)&&(SOFT||MOB||this.many||this.lite)?lo:n;};
/* 타워 수에 제한이 없어, 아주 많아지면(CRW) 낮은 등급부터 가볍게 그림: 가벼운 판, 바닥 그늘만, 동작은 두 장에 한 번.
   새 모델을 다 받은 뒤에 바꿔 빈자리가 보이지 않고, 때리거나 쓰러지는 동안에는 바꾸지 않음. 한 장에 둘까지만 바꿈 */
var CRW=48,crwOn=false,crwN=0;
Actor.prototype.setLite=function(on){var s=this,u;if(!s.b||!s.mx||s.pop>0||s.an)return false;s.lite=on;s.skp=false;s.crowd();u=s.pickM(s.n);if(u===s.want)return true;
  s.want=u;model(u).then(function f(m){if(!m||s.want!==u||s.dead||s.lite!==on)return;if((s.one>0||s.down)&&!s.off){setTimeout(function(){f(m);},250);return;}var o=s.one>0?s.oc:null;s.build(m);if(o)s.one=0;});return true;};
Actor.prototype.crowd=function(){var s=this,b=s.b;if(!b||SOFT)return;b.traverse(function(q){if(q.isMesh)q.castShadow=!s.lite;if(q.isSkinnedMesh&&!q.skeleton.cw){var k=q.skeleton,up=k.update;k.cw=1;k.update=function(){if(!s.skp)up.call(k);};}});
  if(!b.cw){b.cw=1;var um=b.updateMatrixWorld;b.updateMatrixWorld=function(f){if(!s.skp)um.call(b,f);};}};
/* 바꾸는 순간 한꺼번에 받느라 멈칫하지 않게, 문턱에 가까워지면 가벼운 판을 하나씩 미리 받아 그래픽 메모리에 올려 둠 */
var crQ=0,crP={};
function crowdPre(){if(!MOB||SOFT||crwN<CRW-22||crQ-->0)return;crQ=12;for(var k in TA){var n=TA[k].n+"_xs";if((SD.TK[TA[k].tk]||{}).dev||(TA[k].gG||0)>2||crP[n]||!has(n))continue;crP[n]=1;model(n).then(function(m){if(m&&m.g)m.g.traverse(function(q){if(!q.isMesh||!q.material.isMaterial)return;[q.material.map,q.material.emissiveMap].forEach(function(t){if(t)ren.initTexture(t);});if(!crP.c&&q.name==="one"){crP.c=1;ren.compile(m.g,cam,sc);}});});return;}}
function crowdStep(){var n=0,k,a,g,L=[];for(k in TA){a=TA[k];if(a.b&&!(SD.TK[a.tk]||{}).dev)n++;}crwN=n;crwOn=n>(crwOn?CRW-6:CRW);crowdPre();
  var top=!crwOn?0:MOB?n>CRW*1.6?4:n>CRW*1.15?3:2:n>CRW*2?3:2;
  for(k in TA){a=TA[k];g=a.gG||0;if((SD.TK[a.tk]||{}).dev)continue;var want=g<top;if(want!==!!a.lite)L.push([want?g:-g,a,want]);}
  /* 휴대 기기에서 55마리가 넘으면 대장이 아닌 몹과 타워는 진짜 그림자 대신 발밑 그늘만(그림자도 한 번 더 그리는 일이라) */
  var ns=MOB&&!SOFT&&n>CRW*1.15;if(ns||crwS){[TA,MA].forEach(function(m){for(var k in m){a=m[k];if(!a.b||a.big||a.boss||a.lite||(SD.TK[a.tk]||{}).dev)continue;if(a.nsB===a.b&&!!a.ns===ns)continue;a.nsB=a.b;a.ns=ns;a.b.traverse(function(q){if(q.isMesh&&!q.userData.ol)q.castShadow=!ns;});}});crwS=ns;}
  if(L.length&&(crwT=!crwT)){L.sort(function(x,y){return x[0]-y[0];});for(var i=0,c=0;i<L.length&&c<1;i++)if(L[i][1].setLite(L[i][2]))c++;}}
var crwT=false,crwS=false;
Actor.prototype.clear=function(){if(this.b){this.o.remove(this.b);if(this.mx)this.mx.stopAllAction();this.b=null;this.mx=null;}if(this.ft){this.o.remove(this.ft);this.ft.material.dispose();this.ft=null;}};
/* 모델이 오기 전에는 비워 둠(옛 그림이 먼저 보이지 않게). 모델이 없거나 못 받았을 때만 오린 그림 */
Actor.prototype.stand=function(n,wait){this.clear();this.b=wait?blank():standee(n,this.h);this.pl=this.b.userData.pl;this.o.add(this.b);};
/* 한 몸을 이루는 조각들은 같은 뼈를 쓰는데 복사하면 조각마다 뼈대가 따로 생겨, 매 장 같은 셈을 서너 번 되풀이함. 하나로 합침 */
function oneSkel(b){var L=[];b.traverse(function(q){if(!q.isSkinnedMesh)return;var k=q.skeleton,i;for(i=0;i<L.length;i++)if(L[i].boneInverses===k.boneInverses&&L[i].bones[0]===k.bones[0]&&L[i].bones.length===k.bones.length){q.skeleton=L[i];return;}L.push(k);});}
/* 화면 밖에 있는 몸은 그리지 않고 동작도 세 장에 한 번만 셈. 그림자가 화면에 걸칠 수 있어 넉넉히 둠 */
var frM,frF,frS;
function cull(){if(!frM){frM=new T.Matrix4();frF=new T.Frustum();frS=new T.Sphere();}cam.updateMatrixWorld();frF.setFromProjectionMatrix(frM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  [MA,TA,UA,GA].forEach(function(m){for(var k in m){var a=m[k],p;if(!a||!a.b||!a.mx&&!(a.m&&a.m.hv)||!a.o)continue;p=a.o.position;var h=a.h*Math.max(1,a.o.scale.x);frS.center.set(p.x,p.y+h*.5,p.z);frS.radius=h*1.4+3;a.off=!frF.intersectsSphere(frS);a.b.visible=!a.off;}});}
Actor.prototype.build=function(m){
  this.clear();this.pl=null;this.m=m;var b=this.b=SKU.clone(m.g);b.scale.multiplyScalar(m.s);b.position.y=m.lift;this.o.add(b);this.h=m.h+m.lift;
  oneSkel(b);this.mx=new T.AnimationMixer(b);this.ac={};this.sk={};var s=this;b.traverse(function(q){if(/^sock_/.test(q.name))s.sk[q.name]=q;if(q.name==="ball")s.ball=q;if((q.name==="pouch"||q.name==="ember")&&!s.sk.sock_muzzle)s.sk.sock_muzzle=q;if(q.name==="turn")s.turn=q;if(q.name==="sock_muzzle_l")s.sk.sock_muzzle2=q;if(/^w_/.test(q.name)||q.name==="handL")s.sk[q.name]=q;if(q.name==="prop"&&/^tw_cml/.test(m.n||s.n||""))s.sk.sock_muzzle=q;});if(/^mb_chal/.test(m.n||"")){s.sk.sock_muzzle=s.sk.sock_ladle;s.sk.sock_head=b.getObjectByName("head");s.sk.anvil=b.getObjectByName("anvil");}gunParts(this.sk);this.lmp=lamp(this.sk.w_light_2,b);if(/^tw_narw(_lo)?$/.test(m.n||s.n||"")){var hn=b.getObjectByName("horn");if(hn&&(this.lmp=lamp(hn,b)))this.lmp.position.set(.006,.25,.2);}if(/^tw_monk(_lo)?$/.test(m.n||s.n||"")&&!s.sk.sock_muzzle){var tl_=b.getObjectByName("tool");if(tl_){var wh_=new T.Object3D();wh_.name="sock_muzzle";wh_.position.set(-.102,.064,-.019);tl_.add(wh_);s.sk.sock_muzzle=wh_;}}   /* 눈원숭이: 삽날 가운데 물구멍 */   /* 일각고래: 뿔 홈의 호박빛 */this.ey=eyeRig(m,b);this.sp=NAT&&NAT.rig(m.sb,b);flameTail(this);
  if(this.n==="vh_balloon")ride(this);if(OPR[(m.n||"").replace("_lo","")])board(this,OPR[m.n.replace("_lo","")]);
  this.skp=false;if(this.lite||MOB&&this.tk)this.crowd();
  var w=this.base||"idle";this.base="";this.loop(w);
};
/* 화염 에너지 꼬리: 몸의 뿌리(sock_root0~)와 떨어져 떠 있는 끝(sock_tail0~)을 물결치는 불빛 띠로 이음. 목록의 tail:[[뿌리,끝],…]로도 정함.
   띠는 모두 한 번에 그리고 모양은 그래픽 칩이 셈. 천천히 흐르고 번쩍임 없음. 뼈가 작아지면(알이 될 때) 띠도 가늘어지고, 두 자리가 만나면(알) 사라짐 */
var FTG=null;
function flameTail(a){
  var L=a.m&&a.m.L||{},b=a.b,P=[],i,x,y,f=function(n){return b.getObjectByName(n)||b.getObjectByName(n.replace(/\./g,""));};var bw=function(e){return Math.hypot(e[0],e[1],e[2])||1e-6;};
  if(L.tail)L.tail.forEach(function(q){x=f(q[0]);y=f(q[1]);if(x&&y)P.push([x,y]);});else for(i=0;i<8;i++){x=b.getObjectByName("sock_root"+i);y=b.getObjectByName("sock_tail"+i);if(x&&y)P.push([x,y]);}
  if(!P.length)return;P=P.slice(0,8);b.updateMatrixWorld(true);P.forEach(function(q){var z=bw(b.matrixWorld.elements);q[2]=bw(q[0].matrixWorld.elements)/z;q[3]=bw(q[1].matrixWorld.elements)/z;});
  if(!FTG){var N=MOB||SOFT?12:20,p=[],ix=[],j,k;for(j=0;j<8;j++)for(k=0;k<=N;k++){p.push(j,k/N,-1,j,k/N,1);if(k<N){i=(j*(N+1)+k)*2;ix.push(i,i+1,i+2,i+2,i+1,i+3);}}FTG=new T.BufferGeometry();FTG.setAttribute("position",new T.Float32BufferAttribute(p,3));FTG.setIndex(ix);FTG.userData.n=N*6;}
  var A=[],B=[];for(i=0;i<8;i++){A.push(new T.Vector4());B.push(new T.Vector4());}
  var m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{A:{value:A},B:{value:B},K:{value:1},t:{value:0},bk:{value:new T.Vector3()}},
    vertexShader:"uniform vec4 A[8];uniform vec4 B[8];uniform float K,t;uniform vec3 bk;varying vec3 v;"+
      "vec3 at(vec3 a,vec3 b,float u,float j){float l=distance(a,b);vec3 c=a+bk*l*.45,d=mix(b,a,.25)+vec3(0.,l*.12,0.);float q=1.-u;vec3 p=q*q*q*a+3.*q*q*u*c+3.*q*u*u*d+u*u*u*b;float s=sin(u*3.1416)*l;"+
      "return p+s*vec3(sin(u*5.-t*1.5+j*1.7)*.05,sin(u*4.2-t*1.2+j*2.3)*.06,cos(u*4.6-t*1.35+j)*.05);}"+
      "void main(){int i=int(position.x+.5);vec4 a=A[i],b=B[i];float u=position.y,j=position.x;vec3 p=at(a.xyz,b.xyz,u,j),d=at(a.xyz,b.xyz,u+.03,j)-at(a.xyz,b.xyz,u-.03,j),e=cameraPosition-p;vec3 s=normalize(cross(d,e)+vec3(1e-5));"+
      "float w=K*smoothstep(.35,1.15,distance(a.xyz,b.xyz)/K)*min(a.w,b.w)*(.05+.098*smoothstep(0.,.3,u)*(1.-.75*smoothstep(.8,1.,u)))*(1.+.13*sin(u*8.-t*2.4+j*2.));v=vec3(position.z,u,j);gl_Position=projectionMatrix*viewMatrix*vec4(p+s*w*position.z,1.);}",
    fragmentShader:"uniform float t;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}"+
      /* 깃털처럼: 가운데 밝은 심, 양쪽으로 끝을 향해 비스듬히 뻗은 불꽃 깃가지, 가장자리는 깃가지마다 갈라짐 */
      "void main(){float x=abs(v.x),u=v.y,s=step(0.,v.x)*9.+v.z*5.,w=u*21.-x*3.6-t*1.1;float b=n(vec2(w,x*1.3+s)),c=n(vec2(w*2.3+3.,x*2.+s)),f=n(vec2(u*5.-t*1.6,v.z*7.+v.x));"+
      "float e=.62+.42*smoothstep(.25,.8,b*.7+c*.3)-x;float a=smoothstep(0.,.1,e);float y=smoothstep(.32,.74,b*.6+c*.4+(f-.5)*.35);"+
      "vec3 k=mix(vec3(.74,.075,.008),vec3(1.,.30,.02),smoothstep(.05,.6,y));k=mix(k,vec3(1.,.66,.12),smoothstep(.55,1.,y)*(1.-.45*x));k=mix(k,vec3(1.,.52,.07),(1.-smoothstep(.0,.2,e))*.6);"+
      "float r=1.-smoothstep(.07,.19,x+(c-.5)*.06);k=mix(k,vec3(1.,.84,.38),r*.92);k*=.94+.1*f;a*=smoothstep(0.,.04,u)*smoothstep(1.,.985,u)*.97;if(a<.01)discard;gl_FragColor=vec4(k,a);\n#include <colorspace_fragment>\n}"});
  var o=a.ft=new T.Mesh(FTG,m);o.name="flametail";o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=3;
  o.onBeforeRender=function(){var u=m.uniforms,g=a.o.matrixWorld.elements,k=Math.hypot(g[0],g[1],g[2]);u.t.value=a.t%2000;u.K.value=k*(a.m.h||2)/2.4;u.bk.value.set(-g[8]/k,-g[9]/k,-g[10]/k);
    for(var i=0;i<8;i++){var q=P[i],r=A[i],w=B[i];if(!q){r.w=w.w=0;continue;}var e=q[0].matrixWorld.elements,f=q[1].matrixWorld.elements,z=b.matrixWorld.elements,zk=bw(z);r.set(e[12],e[13],e[14],Math.min(1,bw(e)/zk/q[2]));w.set(f[12],f[13],f[14],Math.min(1,bw(f)/zk/q[3]));}
    m.uniformsNeedUpdate=true;};
  a.o.add(o);
}
/* 함정을 다루는 동물: 목록의 stand(가로, 앞뒤, 높이)·yaw 자리에 세우고 함정과 같은 순간에 같은 이름의 동작을 틂 */
var OPR={tw_fixwall:"tw_fixwall_beav",tw_turn:"tw_turn_ott",tw_flak:"tw_flak_squ",tw_sluice:"tw_sluice_wal",tw_maker:"tw_maker_alp"};
function board(a,n){
  var L=LIST.models[n];if(!L)return;var r=a.rd,p=L.stand;if(!r||r.n!==n){r=a.rd=new Actor(n);a.op=1;}
  var s=n==="tw_flak_squ"&&a.sk.sock_stand;r.o.rotation.y=(L.yaw||0)*D2R;if(s){r.o.position.set(0,0,0);s.add(r.o);}else{r.o.position.set(p[0],p[2],-p[1]);a.b.add(r.o);}
}
function operate(a,dt){var r=a.rd;if(!r)return;
  if(a.down){if(!r.down){if(r.mx&&!r.m.clips.down){if(r.o.visible){r.o.visible=false;r.o.getWorldPosition(tmp);burst(tmp.x,tmp.y+.7,tmp.z,12,"#ffffff",1.8,.34,.7,-2,.9);}}else r.fell();}}
  else{if(r.down)r.rise();if(!r.o.visible){r.o.visible=true;r.o.getWorldPosition(tmp);burst(tmp.x,tmp.y+.6,tmp.z,8,"#ffffff",1.4,.3,.6,-2,.9);}}
  if(r.n==="tw_flak_squ")gunner(a,r,dt);r.upd(dt);
}
/* 대공포 다람쥐: 손이 포 손잡이를 따라가게, 포가 든 각도(5·45·80도)에 맞춰 만든 세 자세를 섞음 */
function gunner(a,r,dt){
  if(!r.mx)return;var g=r.gn;if(!g||g.b!==r.b){g=r.gn={b:r.b,A:{},w:{idle:1,attack:0,reload:0},t:0,k:"idle"};r.mx.stopAllAction();r.cur=null;["idle_lo","idle","idle_hi","attack_lo","attack","attack_hi","reload"].forEach(function(n){var c=r.act(n);if(!c)return;c.reset();c.setLoop(T.LoopRepeat,Infinity);c.play();c.paused=true;c.setEffectiveWeight(0);g.A[n]=c;});}
  r.one=0;r.base="gun";var k=a.one>0&&a.cur?a.cur.getClip().name:"idle",A=a.aa,p=A?45+A.p/D2R:45,lo=clamp((45-p)/40,0,1),hi=clamp((p-45)/35,0,1);if(k!=="attack"&&k!=="reload")k="idle";g.t+=dt;
  for(var n in g.w){g.w[n]+=((n===k?1:0)-g.w[n])*Math.min(1,dt*12);var t=n==="idle"?g.t%4:n===k?Math.min(a.cur.time,g.A[n]?g.A[n].getClip().duration-.01:0):null;
    [["_lo",lo],["",1-lo-hi],["_hi",hi]].forEach(function(e){var c=g.A[n+e[0]];if(!c){return;}if(n==="reload"){if(e[0])return;e[1]=1;}c.setEffectiveWeight(g.w[n]*e[1]);if(t!=null)c.time=t;});}
}
/* 열기구: 바구니 받침(sock_rider)에 비버를 태움. 받침 뼈가 어느 쪽을 보든 비버는 바구니 앞을 봄. 포탄은 선반(sock_drop)에서 떨어짐 */
var LIFT=3.6;
function ride(a){var s=a.sk.sock_rider,r=a.rd,q;if(a.sk.sock_drop)a.sk.sock_muzzle=a.sk.sock_drop;if(!s)return;if(!r)r=a.rd=new Actor("tw_beav");a.b.updateMatrixWorld(true);
  q=s.getWorldQuaternion(new T.Quaternion()).invert().multiply(a.b.getWorldQuaternion(new T.Quaternion()));r.o.quaternion.copy(q);r.o.scale.setScalar(.9*a.b.getWorldScale(new T.Vector3()).x/s.getWorldScale(new T.Vector3()).x);s.add(r.o);}
function tname2(q){return q.k==="loon"?"vh_balloon":tname(q.k,q.v);}
/* 뜬 높이: 부를 때는 땅에서 떠오르고, 터지면 모델의 떨어지는 동작(2.05초에 닿음)에 맞춰 내려앉음 */
function loonUpd(a,q,dt){
  var y=a.ly||0,plan=S.ph==="plan",k;if(q.hp>0){k=plan?.25:LIFT;y+=(k-y)*Math.min(1,dt*(plan?6:1.6));a.dt_=0;a.ls=y;}
  else{a.dt_=(a.dt_||0)+dt;k=clamp((a.dt_-.25)/1.8,0,1);y=a.ls*(1-k*k*(1.6-.6*k));if(a.rd&&!a.rd.down){if(a.rd.act("fall")){a.rd.down=true;a.rd.one=0;a.rd.go("fall",1,false,.08);}else if(a.dt_>1.75)a.rd.fell();}   /* 떨어지는 동작은 열기구의 down 과 같은 때에 시작(4.4초) */
    
    if(k>=1&&!a.th){a.th=1;burst(a.o.position.x,.3,a.o.position.z,12,"#ffffff",2,.42,.9,-2,.8);}if(k>=1&&Math.random()<dt*1.6)puff(a.o.position.x+rnd(.4),1,a.o.position.z,0,.8,0,.3,.3,1.6,"#6b6a78",.4);}
  if(q.hp>0&&a.th){a.th=0;if(a.rd&&a.rd.down)a.rd.rise();}
  a.ly=y;a.o.position.y=y;a.bl.position.y=(.05-y)/a.sc;a.bl.scale.setScalar(2.6-.12*y);
  if(a.rd){a.rd.lk=null;var r_=a.rd,h_=a.hq;a.hq=q.hp;if(!r_.down&&q.hp>0){if(h_!=null&&q.hp<h_-1&&!(r_.one>0)&&r_.act("rideHit"))r_.once("rideHit",null,1);if(!(r_.one>0))r_.loop(r_.act("ride")?"ride":"idle");}r_.upd(dt);}
}
Actor.prototype.act=function(c){var a=this.ac[c];if(!a){var k=this.m.clips[c];if(!k)return null;a=this.ac[c]=this.mx.clipAction(k);}return a;};
Actor.prototype.loop=function(c,sp){
  if(this.down)return;   /* 쏘다가 쓰러진 타워가 쏘기를 그치며 다시 서던 것을 막음 */
  if(!this.mx){this.base=c;return;}
  if(this.m.hv){this.base=c;return;}if(!this.m.clips[c])c=this.m.clips.idle?"idle":Object.keys(this.m.clips)[0];if(!c)return;
  if(this.base===c){if(sp&&!this.one)this.cur.timeScale=sp;this.bsp=sp||1;return;}
  this.base=c;this.bsp=sp||1;if(this.one>0)return;this.go(c,this.bsp,true,.2);
};
Actor.prototype.go=function(c,sp,lp,fade,at){
  var a=this.act(c);if(!a)return false;
  a.reset();a.setLoop(lp?T.LoopRepeat:T.LoopOnce,Infinity);a.clampWhenFinished=!lp;a.timeScale=sp||1;if(at)a.time=at;a.enabled=true;a.setEffectiveWeight(1);
  if(lp&&!at)a.time=Math.random()*a.getClip().duration;
  if(this.cur&&this.cur!==a){a.crossFadeFrom(this.cur,fade,false);}a.play();this.cur=a;return true;
};
/* 쏘는(때리는) 중에 맞으면 그 동작은 그대로 두고 윗몸과 머리만 뒤로 움찔, 얼굴은 맞은 표정. 쏘는 때와 피해는 그대로.
   동작이 매번 자세를 새로 쓰지 않는 뼈도 있어서, 더한 만큼은 다음 셈 전에 되돌림 */
var FLT=.38,FLB=[["spine",.05],["chest",.08],["neck",.09],["head",.17]],fA,fQ,fP;
Actor.prototype.unflinch=function(){var u=this.fu;if(!u)return;for(var i=0;i<u.length;i++)u[i][0].quaternion.copy(u[i][1]);this.fu=null;};
Actor.prototype.flinch=function(dt){
  if(!(this.fl>0))return;if(!fA){fA=new T.Vector3();fQ=new T.Quaternion();fP=new T.Quaternion();}this.fl-=dt;var t=FLT-this.fl,k=t<.06?t/.06:Math.max(0,1-(t-.06)/(FLT-.06));k=this.fk=k*k*(3-2*k);if(this.fl<=0||!this.b){this.fk=0;return;}
  var s=this,a=this.o.rotation.y,u=[];this.o.updateWorldMatrix(true,true);
  FLB.forEach(function(e){var b=s.b.getObjectByName(e[0]);if(!b||!b.isBone)return;u.push([b,b.quaternion.clone()]);
    fA.set(-Math.cos(a),0,Math.sin(a));fQ.setFromAxisAngle(fA,e[1]*k);fA.set(0,1,0);fQ.multiply(fP.setFromAxisAngle(fA,s.fs*e[1]*.7*k));   /* 오른쪽 축으로 뒤로 젖히고 조금 틀기 */
    b.parent.getWorldQuaternion(fP);b.quaternion.premultiply(fP.clone().invert().multiply(fQ).multiply(fP));});
  this.fu=u;
};
/* 한 번 하는 동작. w: 이 시간 뒤가 때리는 순간이 되게 빠르기를 맞춤 */
Actor.prototype.once=function(c,w,pri){
  this.wob=c==="attack"||c==="attack2"||c==="cast"?1:this.wob;if(c==="hit")this.sq=1;
  if(!this.mx||this.down)return;if(c==="hit"&&this.one>0&&/^(attack2?|cast)$/.test(this.oc||"")){this.fl=FLT;this.fs=Math.random()<.5?-1:1;return;}if((this.pri||0)>(pri||0)&&this.one>0)return;
  if(c==="attack2"&&!this.m.clips.attack2)c="attack";var cd=this.dst?c+"_d"+this.dst:c;if(!this.m.clips[cd])cd=c;if(!this.m.clips[cd])return;   /* 상한 건물은 떨어진 조각이 되살아나지 않는 동작으로 */
  var d=this.m.clips[cd].duration,sp=1,at=0,slow=0;this.ss=null;
  if(w!=null){var ht=(this.m.L.hit||{})[c];if(ht&&ht.length)ht=ht[0];if(ht==null)ht=d*.4;sp=clamp(ht/Math.max(.05,w),1,2.5);at=Math.max(0,ht-w*sp);if(ht<w&&ht>0){sp=Math.max(.6,ht/w);slow=ht/sp-ht;}}
  var aft=!slow&&sp>1&&(c==="cast"||/^tw_alp/.test(this.n));   /* 알파카는 꽂고 외치는 순간까지만 빠르게 당기고, 외치는 모습은 제 빠르기로 */   /* 모델의 때가 규칙보다 이르면 첫 발까지만 천천히, 그 뒤는 제 빠르기 */
  if(this.go(cd,sp,false,.1,at)){if(slow||aft)this.ss={a:this.cur,t:ht};this.one=(aft?w+d-ht:slow?d+slow:(d-at)/sp)-.12;this.pri=pri||0;this.oc=c;}
};
/* 하던 동작을 앞의 때로 되돌려 이어 하기: 같은 동작의 사본과 겹쳐 넘김 */
Actor.prototype.again=function(c,at,sp,fade){if(!this.mx||!this.m.clips[c]||!this.cur)return;var k=c+"@",A=this.ac,n;if(!this.m.clips[k]){this.m.clips[k]=this.m.clips[c].clone();this.m.clips[k].name=c;}
  n=this.cur===A[k]?c:k;this.ss=null;if(this.go(n,sp,false,fade,at)){this.one=(this.m.clips[c].duration-at)/sp-.12;}};
/* 긴 동작의 한 토막만: t0 부터 t1 까지 제 빠르기로 */
Actor.prototype.seg=function(c,t0,t1){if(!this.mx||this.down||!this.m.clips[c]||(this.pri||0)>2&&this.one>0)return;this.ss=null;if(this.go(c,1,false,.18,t0)){this.one=t1-t0-.1;this.pri=2;this.oc=c;}};
Actor.prototype.fell=function(){if(this.eg>0&&!this.egu){this.down=true;this.egd=1;return;}this.eg=0;this.down=true;this.fall=0;if(this.mx&&this.m.clips.down)this.go("down",1,false,this.torn?.45:.08);};
Actor.prototype.rise=function(){this.down=false;this.fall=0;this.one=0;if(this.mx){this.base="";this.loop("idle");if(this.egd){this.egd=0;this.eg=EGG;this.egu=0;}else if(this.m.clips.up&&!this.m.clips.egg)this.once("up",null,3);}};
/* 맞은 쪽으로 몸이 밀렸다가 돌아옴. dx·dz: 밀리는 방향(세계), p: 세기 */
Actor.prototype.kick=function(dx,dz,p){
  if(!this.mx||this.b0||this.down||this.kt<.12)return;var l=Math.hypot(dx,dz)||1,c=Math.cos(this.ry),s=Math.sin(this.ry);dx/=l;dz/=l;
  this.kx=dx*s+dz*c;this.kz=-(dx*c-dz*s);this.kp=p*(this.big?.45:1);this.kt=0;if(this.sp&&this.sp.live)this.sp.push((dx)*p*5,p*1.2,(dz)*p*5);
};
Actor.prototype.lean=function(dt){
  var k=0,w=0;if(this.kt<.7){this.kt+=dt;k=this.kp*Math.exp(-5.5*this.kt)*Math.sin(Math.min(this.kt*17,9.42));}
  if(this.strug>0)w=this.strug;if(this.down){k=0;w=0;}
  if(!k&&!w&&!this.ln)return;this.ln=k||w?1:0;
  this.b.rotation.set((this.kx||0)*k+Math.sin(this.t*9.1)*.13*w,Math.sin(this.t*6.3)*.2*w,(this.kz||0)*k+Math.sin(this.t*11.7)*.16*w);
};
/* ───────── 흔들림과 타격감 ─────────
   흔들림(nat.js)은 화면에서 충분히 크게 보이는 것만, 주인공 다음으로 한 장에 SWN 명까지. 가벼운 모델(_lo·_xs)에는 없음 */
var swn=0,WD={x:0,z:0};
function wind(r,p){if(ON.wind)NAT.wind(p.x,p.z,TIME,WD);else WD.x=WD.z=0;r.wx=WD.x;r.wz=WD.z;}
function pxOf(a){return a.h*a.o.scale.x*H/(2*Math.tan(cam.fov*D2R/2)*tmp.copy(a.o.position).sub(cam.position).length());}
function sway(a,dt){var r=a.sp;if(!r)return;var on=ON.spring&&swn<(MOB?12:24)&&pxOf(a)>(r.live?28:34);if(on){swn++;wind(r,a.o.position);}if(on||r.live)r.post(dt,on,a.down?.35:1,a.down);}
/* 맞는 순간 그 몸의 동작만 아주 짧게 느려짐. 옷과 귀는 제 빠르기로 계속 흔들려 앞으로 더 나갔다 돌아옴.
   같은 몸은 .5초 안에 다시 멈추지 않아, 연달아 맞아도 끊겨 보이지 않음 */
function hold(a,t){if(!ON.stop||!a||a.b0||a.down||!a.mx||TIME-(a.hsT||-9)<.5)return;a.hsT=TIME;a.hs=t;}
function held(a,dt){if(!(a.hs>0))return dt;var u=Math.min(a.hs,dt);a.hs-=u;return dt-u*.9;}
/* 휘두르기·터짐의 바람: 둘레의 옷과 꼬리를 밀어냄. dx·dz 가 있으면 그 방향, 없으면 가운데에서 바깥으로 */
function gust(x,z,r,p,dx,dz){if(!ON.spring)return;function f(a){var g=a&&(a===heroA?a.rg:a.sp);if(!g||!g.live)return;var ex=a.o.position.x-x,ez=a.o.position.z-z,d=Math.hypot(ex,ez);if(d>r)return;var k=p*(1-.7*d/r),l;if(dx==null){l=d||1;g.push(ex/l*k,k*.25,ez/l*k);}else{l=Math.hypot(dx,dz)||1;g.push(dx/l*k,k*.12,dz/l*k);}}
  [MA,TA,UA,GA].forEach(function(m){for(var k in m)f(m[k]);});f(heroA);}
/* 손에 든 등불: 3초에 한 번 아주 조금 밝아졌다 어두워짐 */
function lamp(o,b){if(!o||SOFT)return null;b.updateMatrixWorld(true);var m=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:"#ff9d42",transparent:true,opacity:.3,depthWrite:false,blending:T.AdditiveBlending})),k=o.getWorldScale(new T.Vector3()).x||1;m.scale.setScalar(.62/k);m.name="lamp";o.add(m);return m;}
Actor.prototype.upd=function(dt){
  this.t+=dt;if(this.lmp)this.lmp.material.opacity=.3+.06*Math.sin(this.t*2.1);
  if(this.mx){this.lean(dt);var md=held(this,dt);eyePre(this.ey);if(this.sp)this.sp.pre();this.unflinch();var lz=(this.lite?1:MOB&&crwOn&&this.tk&&this.one<=0?1:0)&&!this.pop&&!this.down&&this.x0===this.o.position.x&&this.z0===this.o.position.z&&this.r0===this.o.rotation.y&&(this.lite&&crwN>CRW*1.15?2:1);this.x0=this.o.position.x;this.z0=this.o.position.z;this.r0=this.o.rotation.y;this.skp=false;if((this.off||lz)&&(this.ofn=(this.ofn==null?Math.random()*6|0:this.ofn)+1)%(this.off||lz>1?3:2)){this.ofd=(this.ofd||0)+md;this.skp=!!lz;}else{this.mx.update(md+(this.ofd||0));this.ofd=0;}if(/^tw_orga(_lo)?$/.test(this.n))orgLamp(this,dt);else if(/^tw_hyun/.test(this.n)){var hg=glowOf(this);if(hg)hg.emissiveIntensity=hg.userData.b0*(1+.08*Math.sin(TIME*1.2));}else if(/^tw_mdrg/.test(this.n))mecGlow(this,dt);if(this.fat!=null)meal(this,dt);if(this.aa)aaPose(this,dt);if(this.ss&&this.ss.a.time>=this.ss.t-1e-4){this.ss.a.timeScale=1;this.ss=null;}this.flinch(dt);sway(this,dt);if(this.an)ancUpd(this,dt);if(this.ey)eyePost(this.ey,this,dt,this.lk&&this.lk.o.position,this.lk?mid(this.lk):0,this.down||this.one>0&&(this.oc==="hit"||this.oc==="cheer"),this.one>0);if(this.one>0&&!this.down){this.one-=md;if(this.one<=0){this.pri=0;var b=this.base;this.base="";this.loop(b||"idle",this.bsp);}}
    if(this.down&&!this.m.clips.down)this.tip(dt);else if(this.down&&this.m.clips.idle_down&&this.cur&&this.cur.paused&&this.cur.getClip().name==="down")this.go("idle_down",1,true,.25);
    if(this.m.hv)HV.move(this,dt);
  }else if(this.pl){
    var mv=this.base==="move",p=this.pl,k=Math.sin(this.t*(mv?9:2.1));
    this.wob=Math.max(0,this.wob-dt*3);this.sq=Math.max(0,this.sq-dt*4);
    p.position.y=mv?Math.abs(k)*.07:0;p.rotation.z=(mv?k*.05:0)+Math.sin(this.wob*Math.PI)*.12-this.sq*.07;
    p.rotation.y=0;if(this.down)this.tip(dt);
  }
};
Actor.prototype.tip=function(dt){this.fall=Math.min(1,this.fall+dt*1.6);var e=this.fall*this.fall*(3-2*this.fall),x=this.pl||this.b;if(this.pl){x.rotation.z=e*1.35;x.position.y=e*.15;}else x.rotation.x=-e*1.35;};
Actor.prototype.sock=function(n,out,def,fwd){
  var q=this.sk&&this.sk[n];if(q&&this.mx){q.getWorldPosition(out);if(isFinite(out.x))return out;}
  var a=this.o.rotation.y;return out.set(this.o.position.x+Math.sin(a)*(fwd||0),this.o.position.y+this.h*def*(this.sc||1),this.o.position.z+Math.cos(a)*(fwd||0));
};
/* 움직이는 무기 부품(w_…): 탄이 나오는 자리는 w_muzzle, 줄이 나오는 자리는 w_tip(없으면 총구). 갈고리·작살은 줄에 매달려 나가 있는 동안 무기에서 숨김 */
function gunParts(k){if(k.w_muzzle)k.sock_muzzle=k.w_muzzle;if(!k.sock_muzzle2&&(k.w_muzzleL||k.w_muzzle2))k.sock_muzzle2=k.w_muzzleL||k.w_muzzle2;k.line=k.w_guide||k.w_tip||k.w_spool||k.sock_muzzle;k.hk=k.w_harpoon||k.w_hook||k.w_anchor||null;if(k.w_anchor){k.line=k.handL||k.line;k.ch=Object.keys(k).filter(function(n){return /^w_chain\d/.test(n);}).map(function(n){return k[n];});}if(k.hk)k.hs=k.hk.scale.clone();}
var hkW=null;
/* 낚싯대: 쉴 때는 대 끝에서 갈고리까지 짧은 줄. 줄이 나가 있으면 갈고리를 숨기고, 돌아오면 다시 보임 */
function cord(p,q,sag){var n=sag?5:1,i,f,x=p.x,y=p.y,z=p.z,X,Y,Z;for(i=1;i<=n;i++){f=i/n;X=p.x+(q.x-p.x)*f;Y=p.y+(q.y-p.y)*f-Math.sin(f*Math.PI)*sag;Z=p.z+(q.z-p.z)*f;strand(x,y,z,X,Y,Z,1);x=X;y=Y;z=Z;}}
/* 가는 둥근 줄: 옅은 밧줄빛 가운데에 짙은 테. 가까이서는 가늘고, 멀리서는 화면에서 1.5픽셀보다 가늘어지지 않음 */
function strand(x,y,z,X,Y,Z,al){var u=2*Math.tan(cam.fov*D2R/2)/H*Math.hypot(cam.position.x-X,cam.position.y-Y,cam.position.z-Z),w=Math.max(.026,u*1.5);rib(x,y,z,X,Y,Z,w,"#8d7a5c",al*.9);rib(x,y,z,X,Y,Z,w*.5,"#efe4cb",al);}
/* 등 감개에서 나온 줄은 오른쪽 어깨를 넘어 앞의 고리로: 어깨 위 점들을 가슴뼈에 붙여 둠(묶은 자세의 자리) */
var OVER=[[-.15,1.045,-.17],[-.18,1.085,-.06],[-.19,1.08,.05],[-.21,.99,.14]],ovC=null;
function overPts(a){if(a.ovB===a.b)return a.ov;a.ovB=a.b;a.ov=null;var g=a.m.g,c=g.getObjectByName("chest"),b=a.b.getObjectByName("chest");if(c&&b){g.updateMatrixWorld(true);var m=c.matrixWorld.clone().invert().multiply(g.matrixWorld);a.ov={b:b,p:OVER.map(function(q){return new T.Vector3(q[0],q[1],q[2]).applyMatrix4(m);})};}return a.ov;}
function overCord(a,p,q){var o=overPts(a);if(!o){cord(p,q,.05);return;}if(!ovC)ovC=new T.CatmullRomCurve3(OVER.concat([0,0]).map(function(){return new T.Vector3();}),false,"centripetal");
  var P=ovC.points,i,n=14,v=P[0].copy(p);for(i=0;i<o.p.length;i++)P[i+1].copy(o.p[i]).applyMatrix4(o.b.matrixWorld);P[P.length-1].copy(q);var x=p.x,y=p.y,z=p.z;for(i=1;i<=n;i++){v=ovC.getPoint(i/n,tmp2);strand(x,y,z,v.x,v.y,v.z,1);x=v.x;y=v.y;z=v.z;}}
function lineUpd(){for(var i=0;i<2;i++){var G=i?UA:TA,id;for(id in G){var a=G[id],k=a.sk;if(!k||!k.hk||!a.mx)continue;var out=shots.some(function(s){return s.id===id&&s.rope;})||TH.some(function(h){return h.by===id;});
  if(out){if(k.hk.scale.x!==.0001)k.hs.copy(k.hk.scale);k.hk.scale.setScalar(.0001);if(k.ch)k.ch.forEach(function(c){c.scale.setScalar(.0001);});a.hid=1;a.hT=TIME;}else if(a.hid&&k.ch&&TIME-a.hT<.15){k.hk.scale.setScalar(.0001);k.ch.forEach(function(c){c.scale.setScalar(.0001);});}else if(a.hid){if(k.ch)k.ch.forEach(function(c){c.scale.setScalar(1);});if(k.hk.scale.x===.0001)k.hk.scale.copy(k.hs);a.hid=0;}   /* 동작이 바꾼 크기는 기억해 두었다가 되돌림 */
  if(k.w_out_b&&k.w_guide&&!a.down){hkW=hkW||new T.Vector3();k.w_out_b.getWorldPosition(tmp);k.w_guide.getWorldPosition(hkW);overCord(a,tmp,hkW);if(!out&&k.w_line&&k.hk.scale.x>.5){k.w_line.getWorldPosition(tmp);cord(hkW,tmp,0);}}   /* 등 감개에서 총 위 고리를 지나 작살까지 */
  if(!out&&k.w_tip&&k.w_hook&&!a.down){hkW=hkW||new T.Vector3();k.w_tip.getWorldPosition(tmp);k.w_hook.getWorldPosition(hkW);if(tmp.distanceTo(hkW)>.06)strand(tmp.x,tmp.y,tmp.z,hkW.x,hkW.y,hkW.z,1);}}}}
/* 오린 그림은 늘 카메라 쪽을 봄: 회전은 3D 만 */
/* 타워가 도는 법: 천천히 빨라졌다 느려지고, 가장 빨라도 반 바퀴에 .5초쯤(쏠 때), 1초쯤(쉴 때) */
function turn(a,f,dt,fast){var d=wrapA(f-a.ry),m=fast?(a.tk==="squ"?15:7.5):3.2,v=clamp(d*(fast?11:6),-m,m);a.vr=(a.vr||0)+(v-(a.vr||0))*Math.min(1,dt*(fast?22:9));var s=a.vr*dt;if(Math.abs(s)>Math.abs(d)&&s*d>0){s=d;a.vr=0;}a.ry=wrapA(a.ry+s);a.o.rotation.y=a.pl?0:a.ry;}
function face(a,f,dt){var d=f-a.ry;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;a.ry+=d*Math.min(1,dt*10);a.o.rotation.y=a.pl?0:a.ry;}

/* ───────── 땅 그리기 ───────── */
var GS=100,GZ=0,LS=0;                              /* 땅 한 변(m), 땅 그림 한가운데의 z, 지금 열린 땅(0~3) */
function px(n){return (n+GS/2)/GS;}function pz(n){return (n-GZ+GS/2)/GS;}
/* 열린 땅의 네모 [왼, 오른, 위, 아래]. 새 땅이 열리면 LS 를 올려 땅을 다시 지음(buildDef) */
var FLAT=[[-22,22,-36,20],[22,42.5,-36,9],[-42.5,-22,-36,9],[-22,22,-63,-36]];
function outBy(x,z){for(var i=0,m=1e9;i<=(HLO?0:LS);i++){var q=FLAT[i];m=Math.min(m,Math.max(0,q[0]-x,x-q[1],q[2]-z,z-q[3]));}return m;}
function snowCanvas(seed,dark){
  if(HEL)return HV.ash(seed,GS,dark);
  var n=Math.round((SOFT||MOB?1024:2048)*Math.min(1.25,GS/100)),c=document.createElement("canvas");c.width=c.height=n;var g=c.getContext("2d"),R=mulb(seed),i;
  g.fillStyle=dark?"#aab6e0":"#c6d2f0";g.fillRect(0,0,n,n);
  for(i=0;i<(dark?150:120);i++){var x=R()*n,y=R()*n,r=n*(.03+R()*.08),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,dark?"rgba(112,124,190,.38)":"rgba(140,158,214,.40)");q.addColorStop(1,"rgba(140,158,214,0)");g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
  /* 바람에 쌓인 눈결 */
  g.lineCap="round";for(i=0;i<420;i++){var x0=R()*n,y0=R()*n,l=n*(.012+R()*.035),h=n*.0022;g.lineWidth=n*(.0012+R()*.0022);g.strokeStyle=dark?"rgba(104,116,184,.4)":"rgba(128,146,206,.45)";g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(x0+l*.5,y0-l*.22,x0+l,y0+l*.05);g.stroke();g.strokeStyle="rgba(240,246,255,.6)";g.beginPath();g.moveTo(x0,y0-h);g.quadraticCurveTo(x0+l*.5,y0-l*.22-h,x0+l,y0+l*.05-h);g.stroke();}
  for(i=0;i<2600;i++){g.fillStyle="rgba("+(R()<.5?"255,255,255":"170,186,234")+","+(.15+R()*.25)+")";g.fillRect(R()*n,R()*n,1.5,1.5);}
  return {c:c,g:g,n:n,R:R};
}
function roads(K,PS,dark){                        /* 다져진 눈길: 가장자리 그늘, 바퀴 자국. 겹마다 모든 길을 그려 갈림길이 이어져 보이게. PS=[[점들, 폭]…] */
  var g=K.g,n=K.n,s=n/GS;g.lineCap=g.lineJoin="round";
  function line(P,lw,col,off){g.lineWidth=lw*s;g.strokeStyle=col;g.beginPath();P.forEach(function(p,i){var q=P[Math.min(i+1,P.length-1)],r=P[Math.max(0,i-1)],dx=q[0]-r[0],dz=q[1]-r[1],l=Math.hypot(dx,dz)||1,x=px(p[0]-dz/l*(off||0))*n,y=pz(p[1]+dx/l*(off||0))*n;if(i)g.lineTo(x,y);else g.moveTo(x,y);});g.stroke();}
  (K.hell?[[1.7,K.rd[0]],[1.0,K.rd[1]],[.45,K.rd[2]],[0,K.rd[3]],[-1.1,K.rd[4]]]:[[1.7,dark?"#cfd8f4":"#e9effc"],[1.0,dark?"#8a95c9":"#9dadd9"],[.45,dark?"#66719f":"#7386bb"],[0,dark?"#7f8bc0":"#8fa1d2"],[-1.1,dark?"#7581b8":"#8496c9"]]).forEach(function(q,i){PS.forEach(function(p){line(p[0],p[1]+q[0],q[1]);});});
  PS.forEach(function(p){if(p[2])return;var tk=K.hell?"rgba(58,34,44,.42)":"rgba(70,84,146,.38)",tl=K.hell?"rgba(232,206,200,.2)":"rgba(214,226,255,.4)";line(p[0],.13,tk,-p[1]*.2);line(p[0],.13,tk,p[1]*.2);line(p[0],.06,tl,-p[1]*.2+.12);line(p[0],.06,tl,p[1]*.2+.12);});
}
/* 산장 둘레는 불빛을 받아 따뜻한 눈빛 */
function warm(K){var g=K.g,n=K.n;[[0,14.5,13,.5],[-6.4,15.4,7,.4],[6.6,15.6,7,.4],[-8.2,8,4,.35],[8.2,8,4,.35]].forEach(function(q){var x=px(q[0])*n,y=pz(q[1])*n,r=q[2]/GS*n,a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,"rgba(255,196,120,"+q[3]+")");a.addColorStop(1,"rgba(255,206,140,0)");g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);});}
function steps(K,P){var g=K.g,n=K.n,s=n/GS,R=K.R;for(var i=0;i<P.length;i+=2){for(var k=0;k<3;k++){var x=P[i][0]+(R()-.5)*2.2,z=P[i][1]+(R()-.5)*2.2;g.fillStyle=R()<.5?(K.hell?"rgba(52,30,40,.34)":"rgba(70,84,146,.30)"):K.hell?"rgba(226,204,200,.24)":"rgba(226,234,255,.38)";g.beginPath();g.ellipse(px(x)*n,pz(z)*n,.13*s,.09*s,R()*3,0,7);g.fill();}}}
/* 지옥에서는 노는 땅과 길만 남고 둘레가 용암 바다로 꺼짐. HLO 는 공격 화면(건물 자리도 남김), HRS 남겨야 할 길의 점 [x,z,반지름] */
var HLO=null,HRS=[],HRB={};
function hellY(x,z){var o=outBy(x,z),d=99,i,q;if(!HLO&&o<=.9)return 0;if(HRB.k!==HRS){HRB={k:HRS};HRS.forEach(function(p){for(var a=-1;a<2;a++)for(var b=-1;b<2;b++){var c=(Math.floor(p[0]/9)+a)+"_"+(Math.floor(p[1]/9)+b);(HRB[c]=HRB[c]||[]).push(p);}});}
  var L=HRB[Math.floor(x/9)+"_"+Math.floor(z/9)]||[];for(i=0;i<L.length;i++){q=L[i];d=Math.min(d,Math.hypot(q[0]-x,q[1]-z)-q[2]);if(d<=0)return 0;}
  d=HLO?(o>0?d:d-2.4):Math.min(d,o-.9);d-=1+Math.sin(x*.83+z*.41)*.55+Math.sin(z*1.07-x*.37)*.45+(1+Math.sin(x*.27-z*.39+.7))*.8;if(d<=0)return 0;
  var k=Math.min(1,d/2),b=Math.sin(x*.29+1.3)*Math.cos(z*.23-.6)+.35*Math.sin(x*.71-z*.53);k=k*k*(3-2*k);return -2.7*k+(b>.62?Math.min(1,(b-.62)*4)*2.9*k:0);}
function hgt(x,z,path){                            /* 노는 곳은 평평하고 바깥은 언덕 */
  if(HEL)return hellY(x,z);
  var e=outBy(x,z),k=Math.min(1,e/14);return k*k*(7+Math.sin(x*.31+z*.17)*2.2+Math.cos(z*.27-x*.12)*2)*(z>20?.35:1);
}
/* 중과 하에서는 틈의 불빛을 땅 그림에 바로 칠해 그림을 한 장만 읽음(숨 쉬듯 밝아지는 것은 상에서만). 지옥 땅의 모양은 구간이 바뀌어도 같아 다시 씀 */
var CRK=[],HGEO=null,FENG=null;function groundTex(K){if(K.cr&&(MOB||SOFT)){var g=K.g;g.save();g.globalCompositeOperation="lighter";g.globalAlpha=.66;g.drawImage(K.cr.image,0,0,K.n,K.n);g.restore();K.cr.dispose();K.cr=null;}
  var t=K.t=new T.CanvasTexture(K.c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=SOFT?1:HEL&&MOB?4:8;t.flipY=true;}
function groundMesh(K){
  var N=Math.round((SOFT?40:72)*(HEL&&!SOFT?1.35:1)*GS/100),old=HEL&&!HLO&&HGEO&&HGEO.ls===LS,g=old?HGEO.g:new T.PlaneGeometry(GS,GS,N,N);if(!old){g.rotateX(-Math.PI/2);g.translate(0,0,GZ);var p=g.attributes.position;
  for(var i=0;i<p.count;i++)p.setY(i,hgt(p.getX(i),p.getZ(i)));g.computeVertexNormals();if(HEL&&!HLO){if(HGEO)HGEO.g.dispose();HGEO={ls:LS,g:g};}}
  if(!K.t)groundTex(K);
  var m=new T.Mesh(g,new T.MeshLambertMaterial({map:K.t}));if(K.cr){m.material.emissive.set("#ffffff");m.material.emissiveMap=K.cr;m.material.emissiveIntensity=.6;CRK.push(m);}m.receiveShadow=true;return m;
}
/* 격자 칸에 서 있는 나무와 바위: 그 칸에 타워를 놓으면 눈가루를 날리며 치워지고, 비면 다시 보임. DECO[칸] = [[그림, 번호, 행렬]…] */
var DECO={},decoOn={},M0=null;
function decoSync(){var on={};M0=M0||new T.Matrix4().makeScale(0,0,0);S.T.forEach(function(t){on[t.sp]=1;if(t.s2!=null)on[t.s2]=1;});for(var c in DECO){var o=on[c]?1:0;if((decoOn[c]||0)===o)continue;decoOn[c]=o;DECO[c].forEach(function(d){d[0].setMatrixAt(d[1],o?M0:d[2]);d[0].instanceMatrix.needsUpdate=true;});
  if(o){var s=SD.SPOT[c];for(var i=0;i<7;i++)puff(s.x+rnd(1.2),.3+Math.random()*1.2,s.z+rnd(1),rnd(1.2),.9,rnd(1),.34,.5,.8,"#f4f8ff",.7);}}}
/* 여러 개를 한 번에 그리기: glb 하나를 자리마다 복사 */
function scatter(grp,n,L){var m=MD[n];if(!m||!m.g||!L.length)return;m.g.updateMatrixWorld(true);
  m.g.traverse(function(q){if(!q.isMesh)return;var g=q.geometry,im=new T.InstancedMesh(g,q.material,L.length),M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),U=new T.Vector3(0,1,0);
    /* 뼈가 달린 임시 모델도 서 있는 모양 그대로 */
    if(q.isSkinnedMesh){g=g.clone();var a=g.attributes.position,b=new Float32Array(a.count*3),v=new T.Vector3();for(var i=0;i<a.count;i++){v.fromBufferAttribute(a,i);q.applyBoneTransform(i,v);v.applyMatrix4(q.matrixWorld);b[i*3]=v.x;b[i*3+1]=v.y;b[i*3+2]=v.z;}g.setAttribute("position",new T.BufferAttribute(b,3));g.computeVertexNormals();g.deleteAttribute("skinIndex");g.deleteAttribute("skinWeight");im.geometry=g;}
    var mw=q.isSkinnedMesh?new T.Matrix4():q.matrixWorld;
    L.forEach(function(p,i){M.compose(P.set(p[0],hgt(p[0],p[1])-.05,p[1]),Q.setFromAxisAngle(U,p[3]||0),S.setScalar((p[2]||1)*m.s)).multiply(mw);im.setMatrixAt(i,M);if(p[5]!=null)(DECO[p[5]]=DECO[p[5]]||[]).push([im,i,M.clone()]);if(p[4])im.setColorAt(i,p[4]);});
    im.castShadow=!SOFT;im.receiveShadow=false;im.frustumCulled=false;grp.add(im);});}
function merged(parts){                            /* [geometry, 색, 행렬] → 정점 색 한 도형 */
  var ps=[],ns=[],cs=[],c=new T.Color();parts.forEach(function(q){var g=q[0].index?q[0].toNonIndexed():q[0];if(q[2])g=g.clone().applyMatrix4(q[2]);var a=g.attributes.position,b=g.attributes.normal;c.set(q[1]);for(var i=0;i<a.count;i++){ps.push(a.getX(i),a.getY(i),a.getZ(i));ns.push(b.getX(i),b.getY(i),b.getZ(i));cs.push(c.r,c.g,c.b);}});
  var o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(ps,3));o.setAttribute("normal",new T.Float32BufferAttribute(ns,3));o.setAttribute("color",new T.Float32BufferAttribute(cs,3));return o;}
function at(x,y,z,rx,ry,rz,s){var m=new T.Matrix4();m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),s&&s.length?new T.Vector3(s[0],s[1],s[2]):new T.Vector3(s||1,s||1,s||1));return m;}
/* 그래픽 가속이 꺼진 컴퓨터에는 면이 적은 나무로 */
function pines(grp,L){
  /* 그래픽 가속이 꺼지면 모두 가벼운 나무, 휴대폰은 먼 숲만 가벼운 나무. 길 안쪽은 낮은 나무로 길을 덜 가림 */
  var got=function(n){return MD[n]&&MD[n].g;},W={};
  if(got("pr_pine1_lo")&&got("pr_pine2")&&got("pr_pine3")){L.forEach(function(p,i){var inn=outBy(p[0],p[1])<=0,n=SOFT||MOB&&!inn?"pr_pine1_lo":inn?(i%5<3?"pr_pine3":"pr_pine1"):["pr_pine1","pr_pine2","pr_pine2","pr_pine3","pr_pine1"][i%5];(W[n]=W[n]||[]).push(p);});for(var n in W)scatter(grp,n,W[n]);return;}
  var m=MD.pr_pine1;if(!SOFT||!m||!L.length){scatter(grp,"pr_pine1",L);return;}
  var h=m.h/m.s,a=new T.CylinderGeometry(h*.035,h*.045,h*.2,4),c=function(r,k){return new T.ConeGeometry(h*r,h*k,6,1,true);},g=merged([[a,"#4a3a44",at(0,h*.1,0)],[c(.27,.42),"#1f4a56",at(0,h*.36,0)],[c(.21,.36),"#2b5c66",at(0,h*.58,0,0,.5)],[c(.14,.3),"#dfe9ff",at(0,h*.84,0)]]),im=new T.InstancedMesh(g,VC(),L.length),M=new T.Matrix4();
  L.forEach(function(p,i){im.setMatrixAt(i,M.copy(at(p[0],hgt(p[0],p[1])-.05,p[1],0,p[3]||0,0,(p[2]||1)*m.s)));if(p[5]!=null)(DECO[p[5]]=DECO[p[5]]||[]).push([im,i,M.clone()]);});im.frustumCulled=false;grp.add(im);}
var vcMat=null;function VC(){return vcMat||(vcMat=lam(new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:0,flatShading:true})));}
/* 길의 점을 5m 칸에 나눠 담아 가까운 칸만 봄(m 은 5 까지) */
var NRB=null;function nearRoad(x,z,m){var r,i,j,a,L;if(!NRB||NRB.ls!==LS){NRB={ls:LS};for(r=0;r<SD.NR;r++){if(SD.RL[r]>LS)continue;var P=SD.RT[r].p;for(i=0;i<P.length;i+=3){a=Math.floor(P[i][0]/5)*1000+Math.floor(P[i][1]/5);(NRB[a]=NRB[a]||[]).push(P[i]);}}}
  for(i=-1;i<2;i++)for(j=-1;j<2;j++){L=NRB[(Math.floor(x/5)+i)*1000+Math.floor(z/5)+j];if(L)for(r=0;r<L.length;r++)if(Math.hypot(L[r][0]-x,L[r][1]-z)<m)return true;}return false;}

/* 장치 임시 모델: 통나무 벽, 화염 방사기 */
function devModels(){
  var cy=new T.CylinderGeometry(1,1,1,10),co=new T.ConeGeometry(1,1,10),bx=new T.BoxGeometry(1,1,1),sp=new T.SphereGeometry(1,12,8),to=new T.TorusGeometry(1,.16,6,16),H=Math.PI/2,P=[],i;
  function put(n,h){var g=new T.Group(),m=new T.Mesh(merged(P),VC());m.castShadow=!SOFT;m.frustumCulled=false;g.add(m);MD[n]={g:g,s:1/BIG,h:h/BIG,clips:{},L:{},lift:0,p:Promise.resolve(null)};MD[n].p=Promise.resolve(MD[n]);P=[];}
  /* 장군 셋의 임시 모양: 하프를 든 나방, 연을 탄 바람족제비, 쟁기 뿔 딱정벌레 */
  if(DVM.mb_moth&&!LIST.models.mb_moth){
    P.push([co,"#5b5f9c",at(0,.95,0,0,0,0,[.95,1.9,.95])],[sp,"#c9d0f4",at(0,1.75,0,0,0,0,[.48,.55,.42])],[sp,"#e8ecff",at(0,2.4,.04,0,0,0,[.36,.38,.36])],[to,"#a9c4ff",at(.55,1.6,.75,0,.4,0,[.5,.75,1])]);
    [-1,1].forEach(function(k){P.push([sp,"#7d86c8",at(k*1.15,1.95,-.3,0,k*.25,k*.45,[1,.62,.07])],[sp,"#6a72b4",at(k*.95,1.2,-.32,0,k*.25,-k*.3,[.7,.5,.07])],[co,"#dfe6ff",at(k*.24,2.9,.1,.3,0,-k*.5,[.05,.75,.05])]);for(var j=0;j<3;j++){var g=k*(.5+j*.75);P.push([sp,"#eef3ff",at(Math.sin(g)*.92,.5,Math.cos(g)*.92,0,0,0,[.17,.24,.17])]);}});put("mb_moth",2.8);}
  if(DVM.mb_weas&&!LIST.models.mb_weas){
    P.push([sp,"#6f7fd0",at(0,.5,-.1,.18,0,0,[1.9,.06,1.25])],[co,"#4a57a6",at(0,.52,-1.6,-1.4,0,0,[.7,1.3,.07])],[cy,"#dfe6ff",at(0,.6,0,0,0,H,[.05,3.6,.05])],[sp,"#eef2ff",at(0,1,.1,.5,0,0,[.34,.62,.34])],[sp,"#ffffff",at(0,1.5,.42,0,0,0,[.3,.28,.34])]);
    [-1,1].forEach(function(k){P.push([sp,"#8f9be0",at(k*1.75,.55,.1,0,0,k*.3,[.55,.05,.8])],[co,"#dfe6ff",at(k*.17,1.8,.36,0,0,0,[.08,.24,.08])],[sp,"#4a57a6",at(k*.5,.4,-2.5,.1,k*.2,0,[.09,.04,.8])]);});put("mb_weas",1.9);}
  if(DVM.mb_beet&&!LIST.models.mb_beet){
    P.push([sp,"#3a4688",at(0,.95,-.3,0,0,0,[1.35,.95,1.7])],[sp,"#4d5aa6",at(0,1.25,-.5,0,0,0,[1.15,.8,1.35])],[sp,"#2c356c",at(0,.75,1.25,0,0,0,[.8,.55,.6])],[co,"#cfdcff",at(0,.75,2.25,1.9,0,0,[.9,1.7,.22])],[co,"#cfdcff",at(0,1.75,1.75,.75,0,0,[.16,1.4,.16])]);
    [-1,1].forEach(function(k){[-.9,0,.9].forEach(function(z){P.push([cy,"#262f60",at(k*1.35,.4,z,0,0,k*.7,[.13,1.1,.13])]);});});put("mb_beet",2.2);}
  /* 벽: 가로 통나무 셋을 세운 기둥에 묶고 앞에 뾰족한 말뚝, 위에 눈 */
  if(!LIST.models.tw_log){
    for(i=0;i<3;i++){P.push([cy,["#8a5638","#a06a45","#93603e"][i],at(0,.3+i*.5,0,0,0,H,[.27,3.3,.27])]);[-1,1].forEach(function(k){P.push([cy,"#e0b98a",at(k*1.66,.3+i*.5,0,0,0,H,[.22,.03,.22])],[cy,"#b98656",at(k*1.68,.3+i*.5,0,0,0,H,[.12,.03,.12])]);});}
    [-1.15,1.15].forEach(function(x){P.push([cy,"#6b4129",at(x,.95,-.3,0,0,0,[.17,1.9,.17])],[co,"#a9764f",at(x,2.08,-.3,0,0,0,[.19,.4,.19])],[to,"#d9b26a",at(x,.85,-.02,0,H,0,[.42,.42,1.1])],[to,"#d9b26a",at(x,1.25,-.02,0,H,0,[.42,.42,1.1])]);});
    [-.75,0,.75].forEach(function(x){P.push([cy,"#7a4a30",at(x,.55,.62,.95,0,0,[.11,1.35,.11])],[co,"#e7c79a",at(x,1.02,1.26,.95,0,0,[.13,.36,.13])]);});
    for(i=0;i<6;i++)P.push([sp,"#f7faff",at(-1.35+i*.54,1.58,0,0,0,0,[.36,.13,.26])]);
    P.push([bx,"#d9483b",at(0,1.28,.3,0,0,0,[.62,.5,.05])],[bx,"#ffd27a",at(0,1.28,.33,0,0,H/2,[.2,.2,.05])]);
    put("tw_log",2.1);}
  /* 화염 방사기: 짧은 다리 위 구리 화로와 앞으로 뻗은 나팔 대롱 */
  if(!LIST.models.tw_flame){
    for(i=0;i<3;i++){var a=i/3*6.283+.5;P.push([cy,"#3a4468",at(Math.sin(a)*.42,.3,Math.cos(a)*.42,Math.cos(a)*-.5,0,Math.sin(a)*.5,[.08,.75,.08])]);}
    P.push([sp,"#c9693a",at(0,1.02,-.12,0,0,0,[.55,.55,.55])],[to,"#ffd27a",at(0,1.02,-.12,H,0,0,[.55,.55,.7])],[to,"#7a3d26",at(0,1.02,-.12,0,0,0,[.55,.55,.6])]);
    P.push([cy,"#8a4a2c",at(0,1.02,.5,H,0,0,[.17,.7,.17])],[new T.CylinderGeometry(.34,.16,.4,12),"#ffb24a",at(0,1.02,.96,H,0,0)],[new T.CylinderGeometry(.24,.12,.06,12),"#5a1f12",at(0,1.02,1.16,H,0,0)]);
    P.push([cy,"#3a4468",at(0,1.72,-.18,0,0,0,[.13,.5,.13])],[co,"#4d5a88",at(0,2.02,-.18,0,0,0,[.26,.2,.26])],[cy,"#a33a30",at(.52,.9,-.42,0,0,0,[.2,.75,.2])],[sp,"#c94a3c",at(.52,1.28,-.42,0,0,0,[.2,.14,.2])],[sp,"#f7faff",at(0,1.5,-.24,0,0,0,[.36,.12,.3])]);
    put("tw_flame",2.1);}
  if(HV)HV.names().forEach(function(n){if(LIST.models[n])return;MD[n]=HV.make(n);MD[n].p=Promise.resolve(MD[n]);});
  var X=SDV(T,at);for(i in X)if(!LIST.models[i]){P=X[i][0];put(i,X[i][1]);}
}
function inLand(x,z,m){return SD.LANDS.some(function(l,i){var q=l.rect;return i<=LS&&x>q[0]-m&&x<q[1]+m&&z>q[2]-m&&z<q[3]+m;});}
/* 아직 안 열린 입구: 눈더미와 쓰러진 나무로 막혀 있음 */
var shutG=[];
function shutMesh(r,x,z,al){var P=[],R=mulb(90+r),sn=new T.IcosahedronGeometry(1,1),cy=new T.CylinderGeometry(1,1,1,8),i;
  for(i=0;i<9;i++){var u=(i-4)*.5,s=.7+R()*.5;P.push([sn,i%2?"#eef3ff":"#dfe8fb",at(al?x+(R()-.5)*1.4:x+u,s*.28,al?z+u:z+(R()-.5)*1.4,0,R()*3,0,[s,s*.72,s])]);}
  P.push([cy,"#7a4a30",at(x,1.02,z,0,al?Math.PI/2+.25:.25,Math.PI/2,[.24,4.4,.24])],[cy,"#8a5638",at(x,.72,z+.3,0,al?Math.PI/2-.35:-.35,Math.PI/2,[.2,4,.2])]);
  var m=new T.Mesh(merged(P),VC());m.castShadow=!SOFT;m.receiveShadow=true;DEF.add(m);shutG[r]=m;}

/* 격자: 놓을 수 있는 칸의 가장자리를 눈에 옅게 다져 둔 자국. 한가운데는 둥근 빈터 */
function grid(K){var g=K.g,n=K.n,s=n/GS,h=SD.CELL/2-.1;
  function sq(x,z,o,c,w){var a=px(x-h)*n+o,b=pz(z-h)*n+o,q=h*2*s,r=.34*s;g.strokeStyle=c;g.lineWidth=w*s;g.beginPath();g.moveTo(a+r,b);g.arcTo(a+q,b,a+q,b+q,r);g.arcTo(a+q,b+q,a,b+q,r);g.arcTo(a,b+q,a,b,r);g.arcTo(a,b,a+q,b,r);g.closePath();g.stroke();}
  SD.SPOT.forEach(function(p){if(p.road||p.ld>LS)return;sq(p.x,p.z,s*.05,K.hell?"rgba(226,190,186,.2)":"rgba(244,248,255,.55)",.07);sq(p.x,p.z,0,K.hell?"rgba(20,8,14,.5)":"rgba(104,122,184,.34)",.07);});
  var x=px(0)*n,y=pz(-14)*n,a=g.createRadialGradient(x,y,s*.4,x,y,s*2.9);a.addColorStop(0,K.hell?"rgba(150,118,122,.5)":"rgba(150,166,214,.6)");a.addColorStop(.8,K.hell?"rgba(130,98,104,.36)":"rgba(138,156,210,.42)");a.addColorStop(1,K.hell?"rgba(130,98,104,0)":"rgba(138,156,210,0)");g.fillStyle=a;g.beginPath();g.arc(x,y,s*2.9,0,7);g.fill();}
var padG,gateA,gateT=0,baseA,glows=[];
/* 땅을 다시 지을 때: 앞서 지은 것 치우기. 모델에서 온 도형과 재질(MD)은 함께 쓰므로 남기고, 여기서 만든 그림만 지움 */
function wipeDef(){var D=DEF;DECO={};decoOn={};padK=cellK="";shutG=[];glows=[];LGL=[];D.children.slice().forEach(function(o){D.remove(o);o.traverse(function(q){if(q.isInstancedMesh)q.dispose();else if(q.name==="sea")q.geometry.dispose();else if(q.isMesh&&q.material&&q.material.map&&q.material.map.isCanvasTexture&&o===q){if(q.material.emissiveMap)q.material.emissiveMap.dispose();q.material.map.dispose();if(!HGEO||q.geometry!==HGEO.g)q.geometry.dispose();}});});CRK=[];}
function helOn(){return !!(HV&&S&&SD.hellOf(S)&&(S.hl||S.w>SD.FIN+1));}
var HST=0;function hst(){return helOn()?HV.stageOf(S.w):0;}
function landTo(l){var h=helOn();if(l===LS&&h===HEL&&(!h||HST===hst())&&gateA||TR)return false;LS=l;HEL=h;if(gateA)wipeDef();buildDef();return true;}
/* 땅 그림은 다섯 걸음으로 나눠 그림. 지옥에서 다음 웨이브에 구간이 바뀌면 준비하는 동안 한 걸음씩 미리 그려 두어(prepUpd) 바뀌는 순간 멈칫하지 않음 */
function openWays(){return LS?SD.ways(SD.LANDS[LS].w):SD.ways(20);}
var PREP=null,KSTEP=[
  function(K,OP){Object.assign(K,snowCanvas(77));grid(K);},
  function(K,OP){roads(K,OP.map(function(r){return [SD.RT[r].p,3];}).concat([[[[0,8],[0,13.4]],3.6,1]]));OP.forEach(function(r){steps(K,SD.RT[r].p);});if(HEL)K.snow(px,pz,1);},
  function(K,OP){if(HEL)K.cr=HV.ember(K,{X:px,Z:pz,gz:GZ,cell:SD.CELL,home:1,spots:SD.SPOT.filter(function(p){return !p.road&&p.ld<=LS;}),roads:OP.map(function(r){return [SD.RT[r].p,3];})});},
  function(K){warm(K);groundTex(K);},
  function(K){if(HEL){HV.warmUp();ren.initTexture(K.t);if(K.cr)ren.initTexture(K.cr);}}];
function prepUpd(dt){if(!HEL||TR||S.ph!=="place")return;var n=HV.stageOf(S.w+1);if(n===HST||SD.landNo(S.w+1)!==LS)return;if(!PREP||PREP.st!==n||PREP.ls!==LS)PREP={st:n,ls:LS,K:{step:0},t:1.2};
  var K=PREP.K;if(K.step>=KSTEP.length||(PREP.t-=dt)>0)return;PREP.t=.4;GS=LS?126:100;GZ=LS?-13:0;try{HV.as(n,function(){KSTEP[K.step](K,openWays());});}finally{GS=100;GZ=0;}K.step++;}
function buildDef(){
  GS=LS?126:100;GZ=LS?-13:0;
  HLO=null;HRS=[];if(HEL){HV.stage(S.w);HST=hst();SD.RT.forEach(function(q,r){if(r<SD.NR&&SD.RL[r]<=LS)q.p.forEach(function(p,i){if(i%2===0)HRS.push([p[0],p[1],2.6]);});});HRS=HRS.filter(function(p){return outBy(p[0],p[1])>-3;});}
  var r,OP=openWays(),K=HEL&&PREP&&PREP.st===HST&&PREP.ls===LS?PREP.K:{};for(r=K.step||0;r<KSTEP.length;r++)KSTEP[r](K,OP);PREP=null;
  if(HEL)HV.sea(DEF,-13);
  DEF.add(groundMesh(K));GS=100;GZ=0;   /* 상대 진영 땅은 늘 100m */
  /* 나무: 길과 자리를 피해서 */
  var R=mulb(4242),L=[],i,x,z,t=0,w=new T.Color();
  var tz=LS>2?-73:-47;while(L.length<(SOFT?110:230)*(LS>2?1.3:LS?1.15:1)&&t++<5000){x=(R()-.5)*(LS?112:92);z=tz+R()*(31-tz);var inn=outBy(x,z)<=0;
    if(inLand(x,z,1.6)||nearRoad(x,z,inn?2.9:4.2)||z>7&&Math.abs(x)<9&&z<21||inn&&R()<.25||L.some(function(q){return Math.hypot(q[0]-x,q[1]-z)<1.7;}))continue;
    if(z>22&&Math.abs(x)<26||Math.abs(z-9)<1.4&&Math.abs(x)<23)continue;                     /* 집 앞과 울타리 줄은 비움 */
    L.push([x,z,(inn?.8:1.05)+R()*.55,R()*6,new T.Color().setHSL(.58,.1+R()*.15,.86+R()*.14)]);}
  /* 칸 안의 나무와 바위: 길에서 두 칸 넘게 떨어진 곳에는 나무, 길가에는 낮은 바위만 드문드문. 길을 가리지 않게 작게 */
  var CR=[];SD.SPOT.forEach(function(p){if(p.road||p.ld>LS)return;var q=R(),far=!nearRoad(p.x,p.z,3.4);if(far&&q<.4)L.push([p.x+(R()-.5)*.7,p.z+(R()-.5)*.7,.6+R()*.34,R()*6,new T.Color().setHSL(.58,.1+R()*.15,.86+R()*.14),p.i]);else if(q>(far?.86:.93))CR.push([p.x+(R()-.5)*.8,p.z+(R()-.5)*.8,.55+R()*.35,R()*6,null,p.i]);});
  if(HEL){HV.trees(DEF,L.filter(function(p,i){return i%5<3||p[5]!=null;}),DECO);hellBig(DEF,mulb(505),-66,30,54,[[4,-62.6,.66],[20,-62.6,.66],[43,-18,.66,-1.57],[-43,-26,.66,1.57],[-43,-2,.66,1.57]].slice(0,LS>2?5:0));}else pines(DEF,L);
  var RK=[[],[],[]],rkM=HEL||[1,2,3].every(function(k){return MD["pr_rock"+k]&&MD["pr_rock"+k].g;}),rk=[],Rg=new T.IcosahedronGeometry(1,0),sn=new T.IcosahedronGeometry(1,1);
  for(i=0,t=0;i<46+LS*8&&t<1600;t++){x=(R()-.5)*(LS?88:50);z=(LS>2?-65:-38)+R()*(LS>2?83:56);if(inLand(x,z,.6)||nearRoad(x,z,2.7)||z>8&&Math.abs(x)<7||Math.abs(z-9)<1.5&&Math.abs(x)<23)continue;var s=.35+R()*.6;i++;if(rkM){RK[i%3].push([x,z,.55+s*.7,R()*6]);continue;}rk.push([Rg,R()<.5?"#6f78a0":"#7f88ae",at(x,s*.25+hgt(x,z),z,R()*3,R()*3,0,[s,s*.75,s])],[sn,"#f6f9ff",at(x,s*.62+hgt(x,z),z,0,0,0,[s*.8,s*.32,s*.8])]);}
  if(rkM){CR.forEach(function(c,j){RK[j%3].push(c);});if(HEL)HV.rocks(DEF,[].concat(RK[0],RK[1],RK[2]),DECO);else RK.forEach(function(l,k){scatter(DEF,"pr_rock"+(k+1),l);});}
  /* 나무 울타리와 문 기둥 */
  var lq=SOFT?5:7,log=new T.CylinderGeometry(.17,.2,1,lq,1,SOFT),tip=new T.ConeGeometry(.2,.35,lq,1,SOFT),cap=new T.SphereGeometry(.2,lq,SOFT?3:5);
  for(x=-21;x<=21;x+=.46){if(Math.abs(x)<2.15)continue;var hh=1.55+R()*.28,zz=9+Math.sin(x*.35)*.18;rk.push([log,R()<.5?"#8a5a3c":"#9b6846",at(x,hh/2,zz,0,0,0,[1,hh,1])],[tip,"#a9764f",at(x,hh+.16,zz)],[cap,HEL?"#c3b9c8":"#f7faff",at(x,hh+.2,zz,0,0,0,[.85,.42,.85])]);}
  [[-1,1.05],[1,1.05]].forEach(function(q){for(var a=0;a<2;a++)rk.push([new T.CylinderGeometry(.09,.09,19,6),"#75492f",at(q[0]*11.6,.65+a*.6,9.2+Math.sin(11.6*.35)*.1,0,0,Math.PI/2)]);});
  var fk=LS+(HEL?"h":"")+(rkM?"":"r");if(!FENG||FENG.k!==fk){if(FENG)FENG.g.dispose();FENG={k:fk,g:merged(rk)};}var st=new T.Mesh(FENG.g,VC());st.castShadow=!SOFT;st.receiveShadow=true;DEF.add(st);
  /* 타워 자리 받침 */
  padG=padMesh();DEF.add(padG);cellM=cellMesh();DEF.add(cellM);
  gateA=still("ob_gate",0,9);DEF.add(gateA.o);baseA=still("ob_base",0,15.5);DEF.add(baseA.o);
  var sidec=still("ob_base",-6.4,16.6,.75,.5),sided=still("ob_base",6.6,16.8,.7,-.45);DEF.add(sidec.o,sided.o);
  if(SOFT)[sidec,sided].forEach(function(a){if(!a.mx)return;DEF.updateMatrixWorld(true);var g=baked(a.b);g.position.copy(a.b.position);g.quaternion.copy(a.b.quaternion);g.scale.copy(a.b.scale);a.o.remove(a.b);a.o.add(g);});
  [[-2.8,10.4],[2.8,10.4],[-4,14.2],[4,14.2],[-8.2,8],[8.2,8]].forEach(function(p){var k=1.35,ry=p[0]<0?0:Math.PI,a=still("pr_lantern",p[0],p[1],k,ry);DEF.add(a.o);glow(p[0]+(p[0]<0?.31:-.31)*k,.93*k,p[1],2.2,"#ffb24a",DEF);LGL.push(glows[glows.length-1].m);});lampTint();   /* 등은 +X 로 달려 있어 길 쪽으로 돌림 */
  glow(0,1.3,14,5,"#ffb24a",DEF,.5);glow(-6.4,1.1,15.4,3.4,"#ffa040",DEF,.45);glow(6.6,1.1,15.6,3.4,"#ffa040",DEF,.45);
  if(!DVM.ok){DVM.ok=1;devModels();}if(!LS){shutMesh(1,-18.6,-18,1);shutMesh(2,20,-30.5,0);}
  /* 몹이 나오는 곳: 푸른 안개 */
  OP.forEach(function(r){var p0=SD.RT[r].p[4];glow(p0[0],1,p0[1],7,HEL?"#c8241c":"#7fb8ff",DEF,HEL?.26:.38);});
}
/* 용암 위의 큰 물건과 옅은 불빛, 길가 화로. 길을 가리지 않게 앞쪽(z 가 큰 곳)에는 세우지 않음 */
function hellBig(grp,R,z0,z1,X,gate){var L=[],B=[],i,x,z,t=0;while(L.length<(SOFT?14:30)&&t++<900){x=(R()-.5)*2*X;z=z0+R()*(z1-z0);if(hellY(x,z)>-2.2||z>2&&Math.abs(x)<30||gate.some(function(q){return Math.hypot(q[0]-x,q[1]-z)<8;})||L.some(function(q){return Math.hypot(q[0]-x,q[1]-z)<6;}))continue;L.push([x,z]);}
  for(i=0;i<HRS.length;i+=23){var q=HRS[i];B.push([q[0]+(i%2?2.5:-2.5),q[1]+1.2,.9,0]);}B=B.filter(function(p){return !HRS.some(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])<Math.min(q[2],3.4)-.3;});});if(!HLO) B=B.filter(function(p){return outBy(p[0],p[1])>0;});
  HV.big(grp,L,B,gate);if(HV.stageOf(S.w)>2)gate.forEach(function(q){glow(q[0],3,q[1],8*q[2]*1.5,"#c8241c",grp,.32);});if(!MOB&&!SOFT)L.forEach(function(p,i){if(i%2===0)glow(p[0]+2,-.6,p[1]+2,15,"#ff4a1c",grp,.17);});}
/* 새 땅을 덮고 있던 눈안개: 땅이 열리면 가장자리부터 천천히 걷힘 */
var MIST=[];
function mist(l){var q=SD.LANDS[l].rect,i,j,nx=Math.round((q[1]-q[0])/6),nz=Math.round((q[3]-q[2])/6);for(i=0;i<=nx;i++)for(j=0;j<=nz;j++){var x=q[0]+(q[1]-q[0])*i/nx,z=q[2]+(q[3]-q[2])*j/nz,m=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:"#dfe7ff",transparent:true,opacity:.62,depthWrite:false,depthTest:false,fog:false}));
    m.position.set(x+rnd(1.5),2.2,z+rnd(1.5));m.scale.setScalar(13);m.renderOrder=6;DYN.add(m);var d=Math.hypot(x,z+10);MIST.push({m:m,t:-Math.max(0,d-18)*.05-.6,dx:(x-(q[0]+q[1])/2)*.12+.6,dz:(z-(q[2]+q[3])/2)*.05});}}
function mistUpd(dt){for(var i=MIST.length-1;i>=0;i--){var f=MIST[i];f.t+=dt;if(f.t<=0)continue;f.m.position.x+=f.dx*dt;f.m.position.z+=f.dz*dt;f.m.material.opacity=.62*Math.pow(Math.max(0,1-f.t/2.6),1.5);if(f.t>2.6){DYN.remove(f.m);f.m.material.dispose();MIST.splice(i,1);}}}
/* 정예: 몸이 1.25배, 머리 위에 보랏빛 얼음 왕관, 발밑에 옅은 빛 */
var ELG=null,ELM=null;
function elite(a){a.sc*=1.25;a.o.scale.setScalar(a.sc);if(!ELG){var P=[],c=new T.ConeGeometry(.09,.42,5),i;for(i=0;i<6;i++){var u=i/6*6.283;P.push([c,i%2?"#cbb8ff":"#8f73f0",at(Math.sin(u)*.27,.16+(i%2?0:.07),Math.cos(u)*.27,Math.cos(u)*.28,0,-Math.sin(u)*.28,[1,i%2?.8:1.15,1])]);}P.push([new T.TorusGeometry(.27,.05,6,16),"#7a5fe0",at(0,.02,0,Math.PI/2,0,0)]);ELG=merged(P);ELM=lam(new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:0,emissive:"#5a3fd0",emissiveIntensity:.45,flatShading:true}));}
  var k=1/(a.sc||1),m=new T.Mesh(ELG,ELM),h=new T.Mesh(ELD||(ELD=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)),new T.MeshBasicMaterial({map:softTex(),color:"#8f73f0",transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  m.position.set(0,a.h,0);m.scale.setScalar(k*1.2);m.castShadow=false;h.position.set(0,.09*k,0);h.scale.setScalar(4*k);h.renderOrder=1;a.o.add(m,h);a.el=m;}
/* 왕관은 머리뼈를 따라감. 머리 꼭대기 높이는 모델마다 한 번만 잼(뿔과 귀는 빼고 한가운데 정수리) */
var ELD=null,ETOP={},eA=null,eB=null;
function crown(a){if(!a.el||!a.b)return;if(!eA){eA=new T.Vector3();eB=new T.Vector3();}if(a.eb!==a.b){a.eb=a.b;a.eh=null;a.b.traverse(function(q){if(q.isBone&&/^head/i.test(q.name)&&!a.eh)a.eh=q;});}if(!a.eh)return;
  a.eh.getWorldPosition(eA);var u=ETOP[a.n];if(u==null){u=0;a.o.updateMatrixWorld(true);a.b.traverse(function(q){if(!q.isSkinnedMesh)return;q.skeleton.update();var g=q.geometry,I=g.attributes.skinIndex,w=g.attributes.skinWeight,H=q.skeleton.bones.indexOf(a.eh),n=g.attributes.position.count,i;if(H<0)return;
      for(i=0;i<n;i+=2){if((I.getX(i)===H?w.getX(i):0)+(I.getY(i)===H?w.getY(i):0)<.5)continue;eB.fromBufferAttribute(g.attributes.position,i);q.applyBoneTransform(i,eB);eB.applyMatrix4(q.matrixWorld);if(Math.hypot(eB.x-eA.x,eB.z-eA.z)<.16*a.sc)u=Math.max(u,eB.y-eA.y);}});u/=a.sc;ETOP[a.n]=u;}
  a.o.worldToLocal(eA);a.el.position.set(eA.x,eA.y+u-.02,eA.z);}
function still(n,x,z,s,ry){var g=new T.Group(),m=MD[n];g.position.set(x,0,z);if(s)g.scale.setScalar(s);g.rotation.y=ry||0;var a={o:g,n:n};if(m&&m.g){a.b=SKU.clone(m.g);a.b.scale.multiplyScalar(m.s);g.add(a.b);a.h=m.h;
    if(Object.keys(m.clips).length){a.mx=new T.AnimationMixer(a.b);a.m=m;if(m.clips.idle){a.mx.clipAction(m.clips.idle).play();a.mx.update(0);}}}return a;   /* 쉬는 자세로: 깨진 조각이 숨음 */}
function glow(x,y,z,s,c,g,o){var m=new T.Sprite(new T.SpriteMaterial({depthTest:false,map:softTex(),color:c,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:o||.55,fog:false}));m.position.set(x,y,z);m.scale.setScalar(s);m.renderOrder=2;g.add(m);glows.push({m:m,o:o||.55,p:Math.random()*6});return m;}
var _soft=null;function softTex(){if(_soft)return _soft;var c=document.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d"),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,"rgba(255,255,255,1)");q.addColorStop(.35,"rgba(255,255,255,.55)");q.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=q;g.fillRect(0,0,64,64);_soft=new T.CanvasTexture(c);return _soft;}
/* 꾸미기(겉모습만): 등불 빛깔 · 타워 받침 · 주인공 발자취. 서버 품목 sdlamp·sdpad·sdtrail 의 data.k 와 같은 이름 */
var LAMPS={classic:["호박빛 등불","#ffb24a"],sky:["하늘빛 등불","#6cc4ff"],moss:["숲빛 등불","#8fe06a"],pink:["벚꽃빛 등불","#ff9cc0"],violet:["오로라 등불","#b48cff"]},
  PADS={classic:["소나무 받침","#a87a52",["#6b4630","#a87a52","#b5875d","#9c6f4a","#f6f9ff"]],birch:["자작나무 받침","#e2d3b8",["#8d7a62","#d8c7a8","#eadcc2","#cdb995","#f6f9ff"]],stone:["돌 받침","#8f97b4",["#5b6280","#8f97b4","#a3abc6","#7f87a6","#f6f9ff"]],
    walnut:["금테 호두 받침","#6a4028",["#3c2418","#6a4028","#7a4c30","#5a3522","#e8b84e"]],night:["별밤 받침","#2c3768",["#1a2146","#2c3768","#36437c","#242e5a","#9fd0ff"]]},
  TRAILS={classic:["눈 발자국","#eaf2ff",null],petal:["벚꽃 발자취","#ffb3cf",["#ffc4da","#ff9dc2"]],leaf:["단풍 발자취","#ff8b3d",["#ff8b3d","#e8552f","#ffc04a"]],star:["별가루 발자취","#ffd766",["#ffe08a","#fff3c4","#ffc84a"]],glow:["반딧불 발자취","#b9ff6a",["#c8ff7a","#9cf05a"]]},
  LOOK={lamp:"classic",pad:"classic",trail:"classic"},LGL=[],LMAT=null;
function lampTint(){var m=MD.pr_lantern;if(!LMAT&&m&&m.g)m.g.traverse(function(q){if(q.isMesh&&q.material.name==="lamp_glow")LMAT={t:q.material,m:q.material.map,e:q.material.emissiveMap,c:q.material.color.clone(),v:q.material.emissive.clone()};});
  var k=LOOK.lamp,c=(LAMPS[k]||LAMPS.classic)[1],t=LMAT&&LMAT.t;LGL.forEach(function(g){g.material.color.set(c);});if(!t)return;
  if(k==="classic"){t.map=LMAT.m;t.emissiveMap=LMAT.e;t.color.copy(LMAT.c);t.emissive.copy(LMAT.v);}else{t.map=null;t.emissiveMap=null;t.color.set(c).multiplyScalar(.5);t.emissive.set(c).multiplyScalar(.55);}t.needsUpdate=true;}
function setLook(o){var p=LOOK.pad;["lamp","pad","trail"].forEach(function(t){if(o[t]&&{lamp:LAMPS,pad:PADS,trail:TRAILS}[t][o[t]])LOOK[t]=o[t];});
  if(padG&&p!==LOOK.pad){DEF.remove(padG);padG.geometry.dispose();padG.dispose();padG=padMesh();DEF.add(padG);padK="";}if(padG)lampTint();}
/* 발자취: 달리는 발밑에서 조금씩 떠올랐다 가라앉음 */
var trT=0;function trail(h,dt,on){var L=(TRAILS[LOOK.trail]||TRAILS.classic)[2];if(!L||!on)return;trT+=dt;var iv=SOFT?.16:.05;while(trT>iv){trT-=iv;var g=LOOK.trail==="glow"||LOOK.trail==="star",b=h.o.position;
  puff(b.x+rnd(.7),.15+Math.random()*.5,b.z+rnd(.5),rnd(.5),g?.55:.9,rnd(.4),g?.13:.2,0,g?1.5:1.2,L[Math.floor(Math.random()*L.length)],.95,g?.1:-1.1);}}
function padMesh(){
  var pc=PADS[LOOK.pad][2],P=[],nq=SOFT?14:20,d=new T.CylinderGeometry(.95,1.05,.22,nq,1,SOFT),t=new T.CylinderGeometry(.86,.86,.05,nq),pl=new T.BoxGeometry(.32,.04,1.5),sn=new T.TorusGeometry(.98,.11,SOFT?5:6,nq);
  P.push([d,pc[0],at(0,.1,0)],[t,pc[1],at(0,.22,0)],[sn,pc[4],at(0,.06,0,Math.PI/2,0,0)]);[-.5,-.17,.17,.5].forEach(function(o,i){P.push([pl,i%2?pc[2]:pc[3],at(o,.245,0,0,0,0,[1,1,Math.sqrt(1-o*o)*1.02])]);});
  var m=new T.InstancedMesh(merged(P),VC(),SD.SPOT.length);m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;return m;
}
/* 받침은 길이 아닌 칸에 선 타워 밑에만 */
var padK="",cellM=null,cellK="";
function padSync(){var L=S.T.filter(function(t){return !SD.SPOT[t.sp].road;}),k=L.map(function(t){return t.sp;}).join();if(k===padK)return;padK=k;L.forEach(function(t,i){var p=SD.SPOT[t.sp];padG.setMatrixAt(i,at(p.x,0,p.z,0,p.i*1.7,0));});padG.count=L.length;padG.instanceMatrix.needsUpdate=true;}
/* 놓을 수 있는 칸: 바닥에 깔린 네모 빛. 고르는 동안만 보임 */
function cellMesh(){var c=document.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d");function rr(a,r){g.beginPath();g.moveTo(a+r,a);g.arcTo(64-a,a,64-a,64-a,r);g.arcTo(64-a,64-a,a,64-a,r);g.arcTo(a,64-a,a,a,r);g.arcTo(a,a,64-a,a,r);g.closePath();}
  rr(3,9);g.fillStyle="rgba(255,255,255,.34)";g.fill();rr(5,8);g.strokeStyle="#fff";g.lineWidth=4;g.stroke();var t=new T.CanvasTexture(c),q=new T.PlaneGeometry(SD.CELL-.16,SD.CELL-.16);q.rotateX(-Math.PI/2);
  var m=new T.InstancedMesh(q,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false,color:"#ffb24a",fog:false}),SD.SPOT.length);m.count=0;m.frustumCulled=false;m.renderOrder=3;return m;}
function cellSync(L,pul){var k=L?L.join():"";cellM.visible=!!L;if(!L)return;cellM.material.opacity=.5+pul*.16;if(k===cellK)return;cellK=k;L.forEach(function(c,i){var p=SD.SPOT[c];cellM.setMatrixAt(i,at(p.x,p.road?.12:.07,p.z));});cellM.count=L.length;cellM.instanceMatrix.needsUpdate=true;}


/* 길목 바다코끼리가 딛고 선 다진 눈 턱. 동작이 발판 밖 땅(발보다 0.25 아래)을 치고 그 땅에 무기를 떨어뜨리게 만들어져 있음. 쓰러진 사이 지나가는 몹은 턱을 타고 넘음 */
var MND=[],mndN=0;
function mound(x,z,k){var m=MND[mndN];if(!m){m=MND[mndN]=new T.Mesh(MND.g||(MND.g=new T.LatheGeometry([[0,.25],[.84,.247],[.94,.225],[1.02,.15],[1.09,.05],[1.15,-.02]].map(function(p){return new T.Vector2(p[0],p[1]);}).reverse(),SOFT?16:28)),MND.m||(MND.m=lam(new T.MeshStandardMaterial({color:"#959dc9",roughness:.95,metalness:0}))));m.receiveShadow=true;}if(m.parent!==DYN)DYN.add(m);m.visible=true;m.position.set(x,0,z);m.scale.y=k==null?1:Math.max(.01,k);mndN++;}
function mndY(x,z){for(var y=0,i=0;i<mndN;i++){var p=MND[i].position,d=Math.hypot(x-p.x,z-p.z);if(d<1.2)y=Math.max(y,.25*Math.min(1,(1.2-d)/.3));}return y;}

/* ───────── 상대 진영 맵 ───────── */
var offKey="",offG=null,bld={};
function ebn(k,w){return (HV&&SD.hellW(w==null?S.w:w)?"eh_":"eb_")+k;}
/* 공격 화면의 땅 그림. 방어를 이기고 기뻐하는 장면 동안 미리 그려 두었다가(offSoon) 화면이 바뀔 때 씀. 한꺼번에 하면 그 순간 멈칫함 */
var OFK=null,OFKt=0;
function offHell(O){if(!HEL)return;HV.stage(S.w);HLO=O.B.map(function(b){return [b.x,b.z];});HRS=O.B.map(function(b){return [b.x,b.z,b.k==="citadel"?6.5:b.k==="wall"?3.6:2.9];});O.E.map(function(e){return [O.N[e[0]],O.N[e[1]]];}).concat([[{x:0,z:26},O.N[0]],[O.N[O.N.length-1],{x:0,z:-24}]]).forEach(function(e){var n=Math.ceil(Math.hypot(e[1].x-e[0].x,e[1].z-e[0].z)/1.6);for(var i=0;i<=n;i++)HRS.push([e[0].x+(e[1].x-e[0].x)*i/n,e[0].z+(e[1].z-e[0].z)*i/n,2.5]);});}
function offLand(S){var O=S.off;offHell(O);
  var K=snowCanvas(S.seed%9999+S.w*13+5,true);var ps=O.E.map(function(e){return [[[O.N[e[0]].x,O.N[e[0]].z],[O.N[e[1]].x,O.N[e[1]].z]],2.7];});ps.push([[[0,24],[O.N[0].x,O.N[0].z]],3.2],[[[O.N[O.N.length-1].x,O.N[O.N.length-1].z],[0,-22]],4,1]);roads(K,ps,true);if(HEL){K.snow(px,pz,0);K.cr=HV.ember(K,{X:px,Z:pz,cell:SD.CELL,spots:[],roads:ps});}groundTex(K);ren.initTexture(K.t);if(K.cr)ren.initTexture(K.cr);HLO=null;return K;}
function offSoon(dt){if(!S.off||S.ph!=="plan"||HEL!==helOn())return;var k=S.seed+":"+S.w;if(offKey===k)return;OFKt+=dt;if(OFKt<.5)return;if(!OFK||OFK.k!==k){OFK={k:k,K:offLand(S)};OFKt=.1;}else{OFKt=0;buildOff(S);}}
function buildOff(S){
  var O=S.off,key=S.seed+":"+S.w;if(offKey===key)return;offKey=key;
  if(HEL!==helOn()){HEL=helOn();LS=-1;}   /* 지옥의 공격 화면으로 바로 들어온 판: 방어 땅은 돌아갈 때 새로 지음 */
  if(offG){OFF.remove(offG);offG.traverse(function(q){if(q.isMesh&&!q.userData.keep){if(q.material.map&&q.material.map.isCanvasTexture)q.material.map.dispose();if(q.material.emissiveMap&&q.material.emissiveMap.isCanvasTexture)q.material.emissiveMap.dispose();if(q.isInstancedMesh)q.dispose();else q.geometry.dispose();}});CRK=CRK.filter(function(m){return m.parent!==offG;});}
  bld={};offG=new T.Group();OFF.add(offG);
  var K=OFK&&OFK.k===key?OFK.K:offLand(S);OFK=null;offHell(O);if(HEL)HV.sea(offG,-10);offG.add(groundMesh(K));
  function onRoad(x,z,m){return O.E.some(function(e){var a=O.N[e[0]],c=O.N[e[1]],dx=c.x-a.x,dz=c.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(a.x+dx*t-x,a.z+dz*t-z)<m;});}
  var R=mulb(S.seed%7777+S.w*31+3),L=[],t=0,x,z;
  while(L.length<(SOFT?90:190)&&t++<4000){x=(R()-.5)*92;z=-48+R()*76;var inn=Math.abs(x)<21&&z>-34&&z<20;if(onRoad(x,z,2.5)||Math.hypot(x,z+25)<8||z>14&&Math.abs(x)<9||O.B.some(function(b){return Math.hypot(b.x-x,b.z-z)<3.2;})||inn&&R()<.6)continue;L.push([x,z,(inn?.75:1)+R()*.5,R()*6,new T.Color().setHSL(.62,.35,.62+R()*.16)]);}
  if(HEL){HV.trees(offG,L.slice(0,Math.round(L.length*.55)));hellBig(offG,mulb(S.seed%977+S.w),-46,22,40,[[0,-37,1.15]]);}else pines(offG,L);
  /* 얼음 기둥 */
  var IC=[[],[]],icM=MD.pr_ice1&&MD.pr_ice1.g&&MD.pr_ice2&&MD.pr_ice2.g,I=[],cn=new T.ConeGeometry(.4,1,5);for(t=0;I.length<120&&IC[0].length+IC[1].length<40&&t<700;t++){x=(R()-.5)*54;z=-40+R()*58;if(onRoad(x,z,2.4)||O.B.some(function(b){return Math.hypot(b.x-x,b.z-z)<(b.k==="citadel"?5.6:2.2);})||z>13&&Math.abs(x)<8)continue;if(icM||HEL){IC[R()<.55?0:1].push([x,z,.75+R()*.5,R()*6]);continue;}for(var k=0;k<3;k++){var s=.6+R()*1.5;I.push([cn,["#8fd2ff","#5f8fe6","#b9ecff","#7a78d8"][Math.floor(R()*4)],at(x+(R()-.5),s*.42+hgt(x,z),z+(R()-.5),(R()-.5)*.5,R()*3,(R()-.5)*.5,[.7,s,.7])]);}}
  if(HEL)HV.rocks(offG,IC[0].concat(IC[1]).map(function(p){p[2]*=1.25;return p;}));else if(icM)IC.forEach(function(l,k){scatter(offG,"pr_ice"+(k+1),l);});
  if(I.length){var im=new T.Mesh(merged(I),lam(new T.MeshStandardMaterial({vertexColors:true,roughness:.25,metalness:.1,flatShading:true})));im.castShadow=!SOFT;offG.add(im);}
  glow(0,1.6,-21.5,9,HEL?"#e0344a":"#7fdcff",offG,.45);
  HLO=null;
  O.B.forEach(function(b){var a=new Actor(ebn(b.k));a.o.position.set(b.x,0,b.z);a.yw=yawB(O,b);offG.add(a.o);a.id=b.id;a.b0=b;bld[b.id]=a;if(b.hp<=0)rubble(a,true);});
}
/* 무너질 때 가장 큰 조각이 떨어지는 곳(F, 모델 기준 x·z. json 의 fall 로 바꿀 수 있음)이 길과 옆 건물을 덮지 않게 미리 돌려 세움. 앞(+z, 쳐들어오는 쪽)을 크게 벗어나지 않게 60도까지만 */
function yawB(O,b,c,lim){                            /* c 를 가운데로 ±lim 도 안에서 고름 */
  if(b.k==="citadel"||b.k==="wall")return b.a||0;if(SD.BK[b.k].obj)return b.x>0?-.35:.35;c=c||0;lim=lim||60;
  var best=c,bs=-1e9,L=LIST.models["eb_"+b.k],F=L&&L.fall||{bolt:[-2.6,2.7]}[b.k]||[3.7,0];
  for(var d=-lim;d<=lim;d+=20){var r=c+d*D2R,x=b.x+Math.cos(r)*F[0]+Math.sin(r)*F[1],z=b.z-Math.sin(r)*F[0]+Math.cos(r)*F[1],m=9;
    O.E.forEach(function(e){var A=O.N[e[0]],B=O.N[e[1]],dx=B.x-A.x,dz=B.z-A.z,t=clamp(((x-A.x)*dx+(z-A.z)*dz)/(dx*dx+dz*dz),0,1);m=Math.min(m,Math.hypot(A.x+t*dx-x,A.z+t*dz-z));});
    O.B.forEach(function(q){if(q!==b)m=Math.min(m,Math.hypot(q.x-x,q.z-z)-SD.BK[q.k].rad);});
    m=Math.min(m,2.6)-Math.abs(d)*.002;if(m>bs){bs=m;best=r;}}
  return best;
}
/* turn 뼈가 있는 건물은 기둥째 돌아 우리 편을 겨눔(b.f). 무너지기 시작하면 가까운 빈 쪽으로 조금 틀고 멈춤 */
function aimB(a,b,dt){
  if(!a.turn)return;var g;
  if(b.hp<=0){if(a.tEnd==null)a.tEnd=yawB(S.off,b,a.yw+(a.tr||0),40)-a.yw;g=a.tEnd;}else g=b.f==null?0:b.f-a.yw;
  var d=g-(a.tr||0);while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;
  a.tr=(a.tr||0)+(b.hp<=0&&a.rubNow?d:d*Math.min(1,dt*(b.hp<=0?5:7)));a.turn.rotation.y=a.tr;
}
/* 무너진 건물: 밑동은 서 있고 꼭대기(그 건물을 알아보는 부분)가 옆에 떨어져 있음 */
function rubble(a,now){
  if(a.rub&&!(a.mx&&!a.brk))return;if(a.rub)now=true;if(a.pl&&!a.pl.material.map){a.rubL=1;return;}if(a.rubL)now=true;   /* 그릴 것이 아직 하나도 없으면 온 뒤에 부서진 모습으로 */
  a.rub=true;a.rubNow=!!now;a.broke=now?1:0;   /* 무너진 뒤에 모델이 늦게 오면 부서진 끝 모습으로 */
  if(a.pl){var t=a.pl.material.map,h=a.h,g=new T.Group();
    function part(v0,v1){var q=new T.PlaneGeometry(1,1),u=q.attributes.uv;for(var i=0;i<4;i++)u.setY(i,v0+(v1-v0)*u.getY(i));q.translate(0,.5,0);var m=new T.Mesh(q,new T.MeshBasicMaterial({map:t,alphaTest:.4,color:"#a9b6d8",toneMapped:false,side:T.DoubleSide}));m.scale.set(h*(t.userData.a||.7),h*(v1-v0),1);return m;}
    var lo=part(0,.3),hi=part(.52,1);lo.rotation.x=TILT;hi.rotation.x=TILT;hi.position.set(0,h*.5,0);g.add(lo,hi);a.o.remove(a.b);a.b=g;a.pl=null;a.o.add(g);a.hi=hi;
    var I=[],R=mulb(Math.round(Math.abs(a.o.position.x*97+a.o.position.z*31))+7),c=new T.IcosahedronGeometry(.42,0),n=a.n==="eb_citadel"?26:9,rr=a.n==="eb_citadel"?4:1.5;for(var i=0;i<n;i++){var an=R()*6.28,d=R()*rr+.4;I.push([c,["#cfe8ff","#7fb6ee","#eef6ff","#5b74c8"][i%4],at(Math.cos(an)*d,.12,Math.sin(an)*d*.8,R()*3,R()*3,0,.5+R()*.9)]);}
    a.o.add(new T.Mesh(merged(I),VC()));
    if(now)a.broke=1;
  }else if(a.mx){a.brk=1;a.hi=null;a.down=true;if(a.m.clips["break"])a.go("break",1,false,.05,now?a.m.clips["break"].duration-.02:0);}
}
function rubUpd(a,dt){if(!a.hi||a.done)return;a.broke=Math.min(1,a.broke+dt*.75);var k=a.broke,e=k*k,s=a.o.position.x>0?-1:1;a.hi.position.set(s*e*(a.h*.32+.6),a.h*.5*(1-e)+.12,e*.9);a.hi.rotation.z=-s*e*1.25;a.hi.rotation.x=TILT-(e*.5);if(k>=1)a.done=1;}

/* ───────── 효과: 알갱이·띠·고리·탄 ───────── */
var rgT,PN,pk=[],pm,pAttr,HN=90,hb,RN_=40,rings=[],discs=[],RB,rbN=420,rbPos,rbCol,ribs=[],SH={},shots=[];
function quadGeo(n,attrs){var g=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1);g.index=q.index;g.setAttribute("position",q.attributes.position);g.setAttribute("uv",q.attributes.uv);var o={};attrs.forEach(function(a){o[a[0]]=new T.InstancedBufferAttribute(new Float32Array(n*a[1]),a[1]).setUsage(T.DynamicDrawUsage);g.setAttribute(a[0],o[a[0]]);});g.instanceCount=0;return {g:g,o:o};}
function fxInit(){
  fireInit();touchInit();if(window.SDFX&&!SFT)FX=SDFX(T,{scene:sc,base:B,v:AV,low:MOB});if(FX)FS=SDFXS(T,FX,{who:who,mid:mid,puff:puff,rnd:rnd,toolPath:toolPath,towers:function(f){for(var k in TA)f(TA[k]);for(k in UA)f(UA[k]);},quake:quake,crowd:crowd,later:function(t,f){Q.push([t,f]);},hero:function(){return heroA;}});if(window.SDSTY)ST_=SDSTY(T,{soft:SOFT,rope:rope,halo:function(){var m=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:"#ffb050",transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending}));m.scale.setScalar(.81);return m;},skin:SKU.clone,glb:function(p,f){GLTF.loadAsync(B+p+AV).then(function(g){f(g.scene,g.animations);}).catch(function(){});},faces:facesOf,mat:flyMat,scene:sc,low:MOB||SOFT,fx:FX,who:who,mid:mid,puff:puff,ring:ring,rib:rib,gust:gust,quake:quake,mobs:function(){return S.ph==="off"&&S.off?S.off.G:S.M;},iron:ironChain,rim:function(x,z,r,c,a){for(var i=0,n=20;i<n;i++){var p=i/n*6.283,q=(i+.62)/n*6.283;rib(x+Math.cos(p)*r,.12,z+Math.sin(p)*r,x+Math.cos(q)*r,.12,z+Math.sin(q)*r,.11,c,a,0,1);}}});
  PN=SOFT?260:MOB?520:900;
  var q=quadGeo(PN,[["iP",4],["iC",4]]);pAttr=q;pm=new T.Mesh(q.g,new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:"attribute vec4 iP;attribute vec4 iC;varying vec2 u;varying vec4 c;void main(){u=uv-.5;c=iC;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iP.w;gl_Position=projectionMatrix*v;}",
    fragmentShader:"varying vec2 u;varying vec4 c;void main(){float d=length(u)*2.;float a=smoothstep(1.,.15,d)*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);}"}));pm.frustumCulled=false;pm.renderOrder=6;sc.add(pm);
  /* 체력 막대: 한 번에 그림. iD = 폭·높이·비율·종류(0 상대, 1 우리, 2 갑옷) */
  hb=quadGeo(HN,[["iP",4],["iD",4]]);var hm=new T.Mesh(hb.g,new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,vertexShader:"attribute vec4 iP;attribute vec4 iD;varying vec2 u;varying vec4 d;void main(){u=uv;d=iD;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*iD.xy*iP.w;gl_Position=projectionMatrix*v;}",
    fragmentShader:"varying vec2 u;varying vec4 d;void main(){vec2 p=u*d.xy;float b=min(min(p.x,d.x-p.x),min(p.y,d.y-p.y));vec3 c=vec3(.07,.09,.17);float a=.82;if(b>d.y*.18){float f=(p.x-d.y*.18)/(d.x-d.y*.36);if(f<d.z){c=d.w<.5?vec3(.32,.78,1.):d.w<1.5?vec3(1.,.70,.24):d.w>3.5?vec3(1.,.90,.60):vec3(.75,.55,1.);c*=.82+.3*u.y;}else c=vec3(.16,.19,.3);}gl_FragColor=vec4(c,a);}"}));hm.frustumCulled=false;hm.renderOrder=9;sc.add(hm);
  /* 땅 고리·원판 */
  rgT=new T.RingGeometry(.972,1,96).rotateX(-Math.PI/2);var rg=new T.RingGeometry(.93,1,56).rotateX(-Math.PI/2),dg=new T.CircleGeometry(1,40).rotateX(-Math.PI/2),i;
  for(i=0;i<RN_;i++){var m=new T.Mesh(rg,new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));m.visible=false;m.renderOrder=4;sc.add(m);rings.push({m:m,t:0});}
  for(i=0;i<16;i++){var d=new T.Mesh(dg,new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));d.visible=false;d.renderOrder=3;sc.add(d);discs.push(d);}
  /* 띠: 광선·번개·밧줄·꼬리 */
  RB=new T.BufferGeometry();rbPos=new T.BufferAttribute(new Float32Array(rbN*12),3).setUsage(T.DynamicDrawUsage);rbCol=new T.BufferAttribute(new Float32Array(rbN*16),4).setUsage(T.DynamicDrawUsage);
  var ix=[];for(i=0;i<rbN;i++)ix.push(i*4,i*4+1,i*4+2,i*4+2,i*4+1,i*4+3);RB.setIndex(ix);RB.setAttribute("position",rbPos);RB.setAttribute("color",rbCol);
  var rm=new T.Mesh(RB,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));rm.frustumCulled=false;rm.renderOrder=5;sc.add(rm);
  /* 날아가는 것 */
  function P(a){return merged(a);}
  var cy=new T.CylinderGeometry(1,1,1,7),co=new T.ConeGeometry(1,1,7),ic=new T.IcosahedronGeometry(1,1),i0=new T.IcosahedronGeometry(1,0),hx=Math.PI/2;
  var G={arrow:P([[cy,"#8a5a3c",at(0,0,0,hx,0,0,[.03,.8,.03])],[co,"#cfe6ff",at(0,0,.46,hx,0,0,[.075,.2,.075])],[co,"#ff8a3c",at(0,0,-.38,hx,0,0,[.08,.16,.02])]]),
    acorn:P([[ic,"#c98a4b",at(0,0,.03,0,0,0,[.09,.09,.13])],[ic,"#6b4630",at(0,0,-.05,0,0,0,[.1,.1,.06])]]),burr:P([[i0,"#5f7a2e",at(0,0,0,0,0,0,.17)],[i0,"#8a9a3c",at(0,0,0,1,1,0,.16)]]),
    shell:P([[ic,"#f4f8ff",at(0,0,0,0,0,0,.28)],[i0,"#cfdcf5",at(.05,.05,0,1,0,0,.26)]]),fw:P([[cy,"#e8604c",at(0,0,0,hx,0,0,[.13,.5,.13])],[co,"#ffc531",at(0,0,.34,hx,0,0,[.15,.22,.15])]]),
    ball:P([[ic,"#eaf6ff",at(0,0,0,0,0,0,.16)],[i0,"#8ff6ff",at(0,0,0,1,0,0,.13)]]),hook:P([[cy,"#5b6377",at(0,0,0,hx,0,0,[.03,.9,.03])],[co,"#d8dee8",at(0,0,.5,hx,0,0,[.1,.26,.1])]]),net:P([[new T.TorusGeometry(.4,.03,4,10),"#c9b27a",at(0,0,0)],[new T.TorusGeometry(.2,.03,4,8),"#c9b27a",at(0,0,0)]]),
    ice:P([[co,"#8fd2ff",at(0,0,.3,hx,0,0,[.12,.7,.12])],[co,"#dff4ff",at(0,0,-.2,-hx,0,0,[.12,.4,.12])]]),rock:P([[ic,"#eef4ff",at(0,0,0,0,0,0,.55)],[i0,"#8fc4f2",at(0,0,0,1,1,0,.52)]]),puck:P([[cy,"#bfe4ee",at(0,0,0,0,0,0,[.2,.1,.2])]]),cocoa:P([[ic,"#ff8a3c",at(0,0,0,0,0,0,.16)]])};
  Object.keys(G).forEach(function(k){var m=new T.InstancedMesh(G[k],VC(),64);m.count=0;m.frustumCulled=false;m.castShadow=!SOFT;sc.add(m);SH[k]={m:m,n:0};});
}
var KIND={skynet:"net",flak:"shell",peng:"arrow",penga:"ice",pengb:"arrow",squ:"acorn",squa:"acorn",squb:"burr",beav:"shell",beava:"shell",beavb:"fw",loon:"shell",walb:"puck",wal:"puck",clus:"shell",hook:"hook",hooka:"net",hookb:"hook",pool:"cocoa",h_ball:"ball",h_sling:"ball",h_blaster:"shell",h_staff:"ice",e_cata:"rock",e_spire:"ice"};
var ci=new Map?new Map():null;function colr(c){var o=ci.get(c);if(!o){o=new T.Color(c);o=[o.r,o.g,o.b];/* 셰이더가 직접 쓰므로 sRGB 값으로 */var h=parseInt(c.slice(1),16);o=[(h>>16)/255,(h>>8&255)/255,(h&255)/255];ci.set(c,o);}return o;}
var ASH={};["#ffffff","#f4f8ff","#eef3ff","#e6f4ff","#dff0ff","#dff4ff","#eef6ff","#cfeaff","#e8f4ff"].forEach(function(c){ASH[c]="#cbc1d1";});   /* 지옥에서는 눈가루 대신 잿가루 */
function puff(x,y,z,vx,vy,vz,s,gs,life,c,a,gv){if(HEL&&ASH[c]){if(MOB&&s>.2&&Math.random()<.4)return;c=ASH[c];}if(pk.length>=PN)pk.shift();pk.push({x:x,y:y,z:z,vx:vx,vy:vy,vz:vz,s:s,gs:gs,t:0,l:life,c:colr(c),a:a,g:gv||0});}
function rnd(a){return (Math.random()-.5)*a;}
function burst(x,y,z,n,c,sp,s,life,gv,a){for(var i=0;i<n;i++){var an=Math.random()*6.28,e=Math.random();puff(x,y,z,Math.cos(an)*sp*e,Math.random()*sp*.9,Math.sin(an)*sp*e,s*(.6+Math.random()*.7),s*.4,life*(.6+Math.random()*.6),c,a||.9,gv==null?-6:gv);}}
function ring(x,z,r0,r1,l,c,a,y){var q=rings.filter(function(r){return r.t<=0;})[0];if(!q)return;q.t=q.l=l;q.r0=r0;q.r1=r1;q.a=a||.7;q.m.material.color.set(c);q.m.position.set(x,(y||0)+.12,z);q.m.visible=true;q.m.scale.setScalar(r0);q.m.material.opacity=0;}
function rib(x0,y0,z0,x1,y1,z1,w,c,a,l,flat){if(ribs.length>=rbN)return;ribs.push([x0,y0,z0,x1,y1,z1,w,colr(c),a,l||0,l||0,flat]);}
function fxOn(){return FX&&ON.fx;}
function fxUpd(dt){
  if(FX)FX.step(dt,cam);
  var i,o=pAttr.o,n=0,A=o.iP.array,Cc=o.iC.array;
  for(i=pk.length-1;i>=0;i--){var p=pk[i];p.t+=dt;if(p.t>=p.l){pk.splice(i,1);continue;}p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.06&&p.g<0){p.y=.06;p.vy=0;p.vx*=.8;p.vz*=.8;}p.s+=p.gs*dt;}
  /* 뒤에 있는 것부터 그려야 겹침이 자연스러움 */
  pk.sort(function(a,b){return a.z-b.z;});
  for(i=0;i<pk.length;i++){var q=pk[i],k=q.t/q.l,f=Math.min(1,k*6)*(1-k*k);A[n*4]=q.x;A[n*4+1]=q.y;A[n*4+2]=q.z;A[n*4+3]=q.s;Cc[n*4]=q.c[0];Cc[n*4+1]=q.c[1];Cc[n*4+2]=q.c[2];Cc[n*4+3]=q.a*f;n++;}
  pAttr.g.instanceCount=n;o.iP.needsUpdate=o.iC.needsUpdate=true;
  rings.forEach(function(r){if(r.t<=0)return;r.t-=dt;if(r.t<=0){r.m.visible=false;return;}var k=1-r.t/r.l,e=1-(1-k)*(1-k);r.m.scale.setScalar(r.r0+(r.r1-r.r0)*e);r.m.material.opacity=r.a*Math.min(1,k*5)*(1-k);});
  /* 띠 */
  var P=rbPos.array,Q=rbCol.array,m=0,cx=cam.position;
  for(i=0;i<ribs.length&&m<rbN;i++){var b=ribs[i],dx=b[3]-b[0],dy=b[4]-b[1],dz=b[5]-b[2],ux,uy,uz;if(b[11]){ux=-dz;uy=0;uz=dx;}else{var ex=cx.x-b[0],ey=cx.y-b[1],ez=cx.z-b[2];ux=dy*ez-dz*ey;uy=dz*ex-dx*ez;uz=dx*ey-dy*ex;}
    var l=Math.hypot(ux,uy,uz)||1,w=b[6]*.5/l;ux*=w;uy*=w;uz*=w;var al=b[8]*(b[10]?Math.max(0,b[9]/b[10]):1),j=m*12,h=m*16;
    P[j]=b[0]-ux;P[j+1]=b[1]-uy;P[j+2]=b[2]-uz;P[j+3]=b[0]+ux;P[j+4]=b[1]+uy;P[j+5]=b[2]+uz;P[j+6]=b[3]-ux;P[j+7]=b[4]-uy;P[j+8]=b[5]-uz;P[j+9]=b[3]+ux;P[j+10]=b[4]+uy;P[j+11]=b[5]+uz;
    for(var e=0;e<4;e++){Q[h+e*4]=lin(b[7][0]);Q[h+e*4+1]=lin(b[7][1]);Q[h+e*4+2]=lin(b[7][2]);Q[h+e*4+3]=al;}m++;}
  RB.setDrawRange(0,m*6);rbPos.needsUpdate=rbCol.needsUpdate=true;
  ribs=ribs.filter(function(b){if(!b[10])return false;b[9]-=dt;return b[9]>0;});
}
function lin(c){return c*c*(.305306*c+.682171)+.012522*c;}
/* 탄 */
var Mx,Pv,Qv,Sv,Up;
/* 몸 가운데 높이(크게 그린 배율과 떠 있는 높이까지) */
function mid(a){var l=a.m?a.m.lift:0;return a.o.position.y+((a.mx?a.b.position.y:0)+(a.h-l)*.5)*(a.sc||1);}
/* 멀리서도 보이게 키운 배율, 꼬리 색, 맞은 자리 색 */
var SZ={arrow:1.7,acorn:1.8,burr:1.5,shell:1.45,fw:1.6,puck:.7,hook:1.7,cocoa:1.7,ball:1.7,ice:1.7,rock:1.25},
  TRL={arrow:"#ffd9a0",ball:"#bff4ff",ice:"#8ff6ff",acorn:"#e0a860",burr:"#b9c96a",puck:"#ffffff"},
  IMP={arrow:"#ffe2b0",acorn:"#d9a05c",burr:"#b9c96a",ball:"#dff6ff",ice:"#a8f0ff",puck:"#ffffff",hook:"#d8c68e"};
/* ───── 무기와 몹이 닿는 모습 ─────
   NL 몹을 덮은 그물, TH 갈고리·작살 줄, STK 몸에 박힌 화살, WV 퍼지는 음파, ECH 튀는 메아리. 규칙은 엔진, 여기는 보이기만 */
var NL=[],TH=[],STK=[],WV=[],ECH=[],netM,wavM,NN=44,WN=22,bndM,HOLD={},HMK=[],HTX;
function touchInit(){
  var c=document.createElement("canvas");c.width=1024;c.height=512;var g=c.getContext("2d"),i,j;g.strokeStyle=g.fillStyle="#fff";g.lineWidth=8;g.lineCap="round";
  for(i=-6;i<14;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128+512,512);g.moveTo(i*128,0);g.lineTo(i*128-512,512);g.stroke();}
  for(i=0;i<=16;i++)for(j=1;j<8;j++)if((i+j)%2===0){g.beginPath();g.arc(i*64,j*64,9,0,7);g.fill();}   /* 매듭 */
  g.lineWidth=13;g.beginPath();g.moveTo(0,502);g.lineTo(1024,502);g.stroke();
  var t=new T.CanvasTexture(c);t.anisotropy=4;
  netM=new T.InstancedMesh(new T.SphereGeometry(1,18,9,0,Math.PI*2,0,Math.PI/2),new T.MeshStandardMaterial({color:"#b98a3c",alphaMap:t,transparent:true,alphaTest:.1,depthWrite:false,side:T.DoubleSide,roughness:.9,emissive:"#5a3c12"}),NN);
  netM.count=0;netM.frustumCulled=false;netM.castShadow=!SOFT;sc.add(netM);
  /* 느려진 상대 탑에 감기는 굵은 밧줄 두 가닥 */
  bndM=new T.InstancedMesh(new T.TorusGeometry(1,.055,6,SOFT?20:36),new T.MeshStandardMaterial({color:"#c8913f",roughness:.85,emissive:"#7a4a12"}),32);bndM.count=0;bndM.frustumCulled=false;sc.add(bndM);
  HTX=["stop","slow"].map(function(k){var q=document.createElement("canvas");q.width=q.height=96;var d=q.getContext("2d");d.fillStyle="#3a2716";d.beginPath();d.arc(48,48,44,0,7);d.fill();d.lineWidth=5;d.strokeStyle="#ffc65a";d.beginPath();d.arc(48,48,40,0,7);d.stroke();d.fillStyle=d.strokeStyle="#fff1cf";d.lineCap=d.lineJoin="round";
    if(k==="stop"){d.fillRect(30,28,13,40);d.fillRect(53,28,13,40);}else{d.lineWidth=10;[26,46].forEach(function(y){d.beginPath();d.moveTo(27,y);d.lineTo(48,y+20);d.lineTo(69,y);d.stroke();});}var x=new T.CanvasTexture(q);x.colorSpace=T.SRGBColorSpace;return x;});
  wavM=quadGeo(WN,[["iP",4],["iD",4]]);var cy=new T.CylinderGeometry(1,1,1,SOFT||MOB?64:120,1,true);wavM.g.index=cy.index;wavM.g.setAttribute("position",cy.attributes.position);wavM.g.setAttribute("uv",cy.attributes.uv);
  /* iP = 자리·반지름, iD = 높이·진하기·종류(0 전령, 1 우퍼, 2 함성)·흐름 */
  var m=new T.Mesh(wavM.g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:"attribute vec4 iP;attribute vec4 iD;varying vec2 u;varying vec4 d;void main(){u=uv;d=iD;float a=uv.x*6.28318,n=d.z<.5?6.:d.z<1.5?9.:14.,k=d.z<.5?.015:d.z<1.5?.05:.03;float r=iP.w*(1.+k*sin(a*n+d.w));float y=iP.y+position.y*d.x+sin(a*n+d.w)*d.x*(d.z<.5?.1:.2);gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+position.x*r,y,iP.z+position.z*r,1.);}",
    fragmentShader:"varying vec2 u;varying vec4 d;void main(){float v=u.y,e=smoothstep(0.,.22,v)*smoothstep(1.,.78,v),l=smoothstep(.26,.44,v)*smoothstep(.74,.56,v);vec3 c=d.z<.5?mix(vec3(.55,.36,.98),vec3(.86,.78,1.),l):d.z<1.5?mix(vec3(.24,.2,.66),vec3(.5,.56,1.),v):mix(vec3(1.,.62,.3),vec3(1.,.86,.5),l);float a=d.y*(d.z<.5?e*.45+l*.55:d.z<1.5?e*(.95-.45*v):e*.35+l*.4);if(a<.01)discard;gl_FragColor=vec4(c,a);}"}));
  m.frustumCulled=false;m.renderOrder=5;sc.add(m);wavM.m=m;
}
/* 맞은 몹은 젖혀지는 동안만 발이 늦어지고 곧 따라붙음. 보이는 자리만 최대 0.13초 늦고 규칙의 자리와 도착 시간은 그대로 */
function slip(a,q,dt){var v=a.vq||(a.vq=[q.x,q.z,0,0]);if(dt>0){var k=Math.min(1,dt*12),l=Math.hypot(q.x-v[0],q.z-v[1])/dt;if(l<14){v[2]+=((q.x-v[0])/dt-v[2])*k;v[3]+=((q.z-v[1])/dt-v[3])*k;}v[0]=q.x;v[1]=q.z;}
  a.lag=a.slT>0?Math.min(.13,(a.lag||0)+dt*.75):Math.max(0,(a.lag||0)-dt*.3);a.slT=(a.slT||0)-dt;lerpTo(a,q.x-v[2]*a.lag,q.z-v[3]*a.lag,dt);}
/* 이어 쏘는 동작의 쏘는 순간(목록의 hit.fire)을 게임의 탄이 나가는 때에 맞춤 */
/* 국자로 퍼서 뿌리는 순록 A: 때리는 순간이 늦은 긴 동작이라, 규칙이 쏘기 전(기다림이 끝나 갈 때)부터 푸기 시작함. 쏘는 때와 피해는 규칙 그대로. 몹이 가 버리면 그만둠 */
function preHit(a){var h=a.m&&a.mx&&/^tw_deer_a/.test(a.n)&&a.m.clips.attack&&(a.m.L.hit||{}).attack;return h?[].concat(h)[0]:0;}
function early(a,q,L,dt){var h=preHit(a);if(!h||a.down||!L)return;var s=q._s||SD.sOf(S,q),w=Math.min(.35,s.iv*.4),m,d;
  if(a.pw){if(q.cd<=0&&(a.pw-=dt)<=0){a.pw=0;a.pn=TIME;if(a.one>0&&a.oc==="attack")a.one=.001;}return;}
  if(a.one>0||q.stn>0||q.cd>h-w||h-w<.1||TIME-(a.pn||-9)<1.5)return;m=null;d=9e9;
  L.forEach(function(x){if(!(x.hp>0)||!(x.fly?s.air:s.gnd!==0))return;var e=Math.hypot(x.x-a.o.position.x,x.z-a.o.position.z);if(e<d){d=e;m=x;}});   /* 걸어오는 몹은 다가올 만큼 미리 봄 */
  if(!m||q.cd<=0&&d<=s.R)return;if(d>s.R){if(m.b||m.ph!=="walk")return;var f=SD.pos(m.r,m.s+SD.spd(m)*Math.max(.4,q.cd)),g=SD.pos(m.r,m.s);if(Math.hypot(f.x+m.x-g.x-a.o.position.x,f.z+m.z-g.z-a.o.position.z)>s.R)return;}a.pw=.75;a.once("attack",w+Math.max(q.cd,.3),2);}
function onHit(a,w){var h=preHit(a),c=a.cur;if(!a.pw)return false;a.pw=0;if(!(a.one>0)||a.oc!=="attack"||!c||c.time>=h)return false;c.timeScale=clamp((h-c.time)/w,.5,2.5);a.ss={a:c,t:h};a.one=w+c.getClip().duration-h-.12;return true;}
function inStep(a){if(a.sy==null)return;var w=a.sy,h=a.m&&a.m.fh,c=a.cur;a.sy=null;if(!h||!c||a.base!=="fire"||a.one>0||a.down)return;   /* 맞는 동작이 나오는 동안은 건드리지 않음 */ var d=c.getClip().duration;a.fi=((a.fi==null?-1:a.fi)+1)%h.length;c.time=(((h[a.fi]-w*(c.timeScale||1))%d)+d)%d;}
function mobOf(id){var f=function(m){return m.id===id;};return S&&(S.M.filter(f)[0]||S.off&&S.off.G.filter(f)[0]);}
function crowd(f){var k;for(k in MA)f(MA[k]);for(k in GA)f(GA[k]);}
/* 음파는 북 울림판(s)에서 태어나 퍼지면서 실제 범위의 가운데(x,z)로 자리를 잡음 */
function wave(x,z,y,r1,h,l,al,kd,wt,hit,p,s){if(WV.length<WN)WV.push({x:s?s.x:x,z:s?s.z:z,xs:s?s.x:x,zs:s?s.z:z,xe:x,ze:z,y:y,r0:.35,r:.35,r1:r1,h:h,l:l,a:al,kd:kd,t:-wt,hit:hit?{}:null,p:p||0});}
/* 화살이 박힐 때·대포가 터질 때 밀림 */
var HEAVY=/^(shell|fw|clus|slam|echo|blaster|staff)$/,HSTOP={h_ball:.055,h_sling:.045,h_blaster:.06,h_staff:.05,penga:.05,wal:.07};   /* 맞는 순간 몹이 멈칫하는 시간(초). 연사 타워는 없음 */
function strike(s){
  if(s.tg)s.to=s.tg;var a=s.to&&who(s.to),dx=s.x-s.x0,dz=s.z-s.z0;if(a&&!TA[s.to]&&!UA[s.to]){a.kick&&a.kick(dx,dz,s.kd==="acorn"?.2:s.kd==="puck"?.55:.38);if(HSTOP[s.k]||s.kd==="puck")hold(a,HSTOP[s.k]||.07);
    if((s.kd==="arrow"||s.kd==="ice"||s.kd==="burr")&&STK.length<14&&!a.b0){var l=Math.hypot(dx,dz)||1;STK.push({id:s.to,kd:s.kd,t:.9,x:-dx/l*.22+rnd(.25),y:rnd(.35),z:-dz/l*.22,q:Qv.clone()});}}
  if(s.tg)s.to=null;if(fxOn()&&FS.hit(s,dx,dz))return;var c=IMP[s.kd];if(c)burst(s.px,s.py,s.pz,s.kd==="acorn"?3:7,c,s.kd==="acorn"?1.6:2.4,s.kd==="acorn"?.2:.28,.45,-5,.9);
}
function boomKick(x,z,r){crowd(function(a){var dx=a.o.position.x-x,dz=a.o.position.z-z;if(dx*dx+dz*dz<=(r+.4)*(r+.4))a.kick(dx||.1,dz,.5);});}
function tether(by,id,t){TH=TH.filter(function(h){return h.id!==id;});TH.push({by:by,id:id,t:t,l:t});}
/* 쇠사슬: 넓고 좁은 고리가 번갈아 */
/* 울버린의 닻에 걸린 몹: 도는 동안 닻 뼈에 매달리고, 놓은 뒤에는 그 자리에서 이어서 날아감 */
var hgV=null;
function hung(a,q,f){
  hgV=hgV||new T.Vector3();var gb=q.lf.gb,th=gb?.667:.6,o=who(gb||q.lf.sp[4]),b=o&&o.b&&o.b.getObjectByName(gb?"sock_grab":"sock_muzzle"),p=a.o.position,k,h;if(!b||gb&&!o.lp)return;
  if(gb)p.y=0;if(f<th){b.getWorldPosition(hgV);h=(mid(a)-p.y)*(gb?1.35:1);k=clamp(q.lf.t/.16,0,1);k*=k*(3-2*k);a.hg=[q.lf.x0+(hgV.x-q.lf.x0)*k,Math.max(0,(hgV.y-h)*k),q.lf.z0+(hgV.z-q.lf.z0)*k];p.set(a.hg[0],a.hg[1],a.hg[2]);if(f+.03>=th)a.hx=null;}
  else if(a.hg){if(!a.hx)a.hx=[a.hg[0]-q.x,a.hg[1],a.hg[2]-q.z];k=(f-th)/(1-th);p.set(q.x+a.hx[0]*(1-k),Math.max(0,a.hx[1]*(1-k)+Math.sin(k*Math.PI)*1.7),q.z+a.hx[2]*(1-k));}}
function ironChain(x,y,z,x1,y1,z1,sag){var L=Math.hypot(x1-x,y1-y,z1-z),n=Math.max(4,Math.min(26,Math.round(L/.2))),px=x,py=y,pz=z,i;for(i=1;i<=n;i++){var f=i/n,nx=x+(x1-x)*f,ny=y+(y1-y)*f-Math.sin(f*Math.PI)*sag,nz=z+(z1-z)*f,w=i%2?.13:.06;rib(px,py,pz,nx,ny,nz,w,"#3b4254",1);rib(px,py,pz,nx,ny,nz,w*.5,"#a9b3c4",1);px=nx;py=ny;pz=nz;}}
function rope(x,y,z,x1,y1,z1,sag,al){var n=6,px=x,py=y,pz=z,i;for(i=1;i<=n;i++){var f=i/n,nx=x+(x1-x)*f,ny=y+(y1-y)*f-Math.sin(f*Math.PI)*sag,nz=z+(z1-z)*f;strand(px,py,pz,nx,ny,nz,al);px=nx;py=ny;pz=nz;}}
function put(kd,x,y,z,q,k){var h=SH[kd];if(!h||h.n>=64)return;Mx.compose(Pv.set(x,y,z),q,Sv.setScalar(k));h.m.setMatrixAt(h.n++,Mx);}
var Eu=null,Qn=null;
function touchUpd(dt){
  if(!S)return;
  var i,k,n=0,live={},a;Eu=Eu||new T.Euler();Qn=Qn||new T.Quaternion();
  function net(x,y,z,w,h,q){if(n>=NN)return;Mx.compose(Pv.set(x,y,z),q,Sv.set(w,h,w));netM.setMatrixAt(n++,Mx);}
  /* 날아가는 그물: 앞이 벌어진 채 빙글 돌며 커짐 */
  shots.forEach(function(s){if(s.kd!=="net"||s.w>0||s.px==null)return;var f=Math.min(1,s.t/s.fl),w=.35+f*1.45;Up.set(s.x0-s.x,s.y0-(s.y||.8),s.z0-s.z).normalize();Qn.setFromUnitVectors(tmp2.set(0,1,0),Up);Eu.set(0,TIME*7,0);Qn.multiply(new T.Quaternion().setFromEuler(Eu));net(s.px,s.py,s.pz,w,w*.55,Qn);});
  /* 덮은 그물 */
  function cover(q,a){if(!a||!(q.gr>0)||q.gw!=="n"||q.hp<=0||ST_&&ST_.over(q.id))return;live[q.id]=1;var e=NL.filter(function(e){return e.id===q.id;})[0];if(!e){if(NL.length>=NN-4)return;NL.push(e={id:q.id,t:0,o:0,s:Math.random()*9});}
    e.t+=dt;var l=a.m?a.m.lift:0;e.x=a.o.position.x;e.z=a.o.position.z;e.y=a.b.position.y*a.sc;e.h=(a.h-l)*a.sc;e.lv=Math.min(1,q.gr/.35);}
  S.M.forEach(function(q){cover(q,MA[q.id]);});if(S.off&&S.ph==="off")S.off.G.forEach(function(q){cover(q,GA[q.id]);});
  NL=NL.filter(function(e){if(!live[e.id])e.o+=dt;return e.o<.9;});
  NL.forEach(function(e){var o=e.o/.9,b=1-Math.pow(1-Math.min(1,e.t*4),2),j=live[e.id]?1:0,w=e.h*.55*(1.7-.7*b)*(1+j*.06*Math.sin(TIME*13+e.s)),h=e.h*1.12*(.4+.6*b)*(1+j*.09*Math.sin(TIME*17+e.s*2));
    if(!j){w*=1+.25*Math.min(1,o*3);h*=Math.max(.1,1-o*3.2);if(o>.6){w*=1-(o-.6)*2.4;}e.y=Math.max(0,e.y-dt*5);}
    Eu.set(j*.08*Math.sin(TIME*10+e.s),e.s,j*.1*Math.sin(TIME*12.3+e.s));net(e.x,e.y+.04,e.z,Math.max(.01,w),h,Qn.setFromEuler(Eu));});
  /* 상대 탑: 멈추면 그물이 통째로 덮이고, 느려지면 밧줄이 감김. 머리 위 작은 표시. 모두 서서히 나타났다 사라짐 */
  var bn=0,hk=0,off_=S.off&&S.ph==="off";
  (off_?S.off.B:[]).forEach(function(b){var o=bld[b.id],e=HOLD[b.id];if(!o)return;var jm=b.hp>0&&b.stn>0&&b.jr-S.t>SD.JAMR-.1,sl=b.hp>0&&b.ast>0&&b.as>0;if(!e){if(!jm&&!sl)return;e=HOLD[b.id]={j:0,s:0,q:0,r:Math.random()*6};}
    e.q=sl?.7:Math.max(0,e.q-dt);e.j+=((jm?1:0)-e.j)*Math.min(1,dt*(jm?9:5));e.s+=((e.q>0&&b.hp>0&&!jm?1:0)-e.s)*Math.min(1,dt*4);if(!(b.hp>0))e.j=e.s=0;
    var R=SD.BK[b.k].rad*1.12,h=o.h*.92,t,i,m;
    if(e.j>.03){t=e.j;Eu.set(0,e.r,0);net(b.x,.05,b.z,R*(1.5-.4*t),h*(.25+.8*t),Qn.setFromEuler(Eu));}
    if(e.s>.03)for(i=0;i<2&&bn<32;i++){Eu.set(Math.PI/2+(i?-.16:.2),0,e.r+i*2);Mx.compose(Pv.set(b.x,h*(i?.62:.34)+(1-e.s)*.8,b.z),Qn.setFromEuler(Eu),Sv.setScalar(R*(i?.86:1)*(1.35-.35*e.s)*Math.min(1,e.s*3)));bndM.setMatrixAt(bn++,Mx);}
    t=Math.max(e.j,e.s);if(t>.05){m=HMK[hk];if(!m){m=HMK[hk]=new T.Sprite(new T.SpriteMaterial({map:HTX[0],transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=60;sc.add(m);}hk++;m.visible=true;m.material.map=HTX[e.j>=e.s?0:1];m.material.opacity=Math.min(1,t*1.2);m.scale.setScalar(1.15);m.position.set(b.x,o.h*.86+1.35,b.z);}});
  if(!off_)HOLD={};for(;hk<HMK.length;hk++)HMK[hk].visible=false;bndM.count=bn;bndM.visible=bn>0;bndM.instanceMatrix.needsUpdate=true;
  netM.count=n;netM.instanceMatrix.needsUpdate=true;netM.visible=n>0;
  /* 줄: 팽팽하게 당기다가 느슨해지며 풀림 */
  TH=TH.filter(function(h){h.t-=dt;return h.t>0;});
  TH.forEach(function(h){var o=who(h.by);a=who(h.id);if(!o||!a||o.an)return;o.sock("line",tmp,.62,.55);var y=mid(a),e,b=Math.min(1,h.t/.28);   /* 끝나는 0.28초는 갈고리가 줄에 끌려 무기로 돌아옴 */
    Up.set(a.o.position.x-tmp.x,y-tmp.y,a.o.position.z-tmp.z).normalize();h.q=(h.q||new T.Quaternion()).setFromUnitVectors(tmp2.set(0,0,1),Up);b=b*b;var x=tmp.x+(a.o.position.x-Up.x*.3-tmp.x)*b,z=tmp.z+(a.o.position.z-Up.z*.3-tmp.z)*b;y=tmp.y+(y-Up.y*.3-tmp.y)*b;
    e=o.m&&o.m.g&&hookOf(o.m)?hookAt(o,x,y,z,h.q):0;if(!e)put("hook",x,y,z,h.q,SZ.hook);(o.sk&&o.sk.ch?ironChain:rope)(tmp.x,tmp.y,tmp.z,x-Up.x*e,y-Up.y*e,z-Up.z*e,b<1?.12:.03+Math.sin(TIME*20)*.02,1);});
  /* 작살은 박힌 채 남음 */
  function stuck(q,a){if(a&&q.hp>0&&q.gw==="s"&&q.gr>0&&!TH.some(function(h){return h.id===q.id;})){Eu.set(.9,a.ry+.5,0,"YXZ");put("hook",a.o.position.x-.15,mid(a)+.45,a.o.position.z-.2,Qn.setFromEuler(Eu),1.4);}}
  S.M.forEach(function(q){stuck(q,MA[q.id]);});if(S.off&&S.ph==="off")S.off.G.forEach(function(q){stuck(q,GA[q.id]);});
  STK=STK.filter(function(e){e.t-=dt;return e.t>0&&who(e.id);});
  STK.forEach(function(e){a=who(e.id);put(e.kd,a.o.position.x+e.x,mid(a)+e.y,a.o.position.z+e.z,e.q,SZ[e.kd]*.85*Math.min(1,e.t*5));});
  /* 음파 */
  var P=wavM.o.iP.array,D=wavM.o.iD.array;n=0;
  WV=WV.filter(function(w){w.t+=dt;return w.t<w.l;});
  WV.forEach(function(w){if(w.t<0)return;var f=w.t/w.l,e=1-(1-f)*(1-f);w.r=w.r0+(w.r1-w.r0)*e;w.x=w.xs+(w.xe-w.xs)*e;w.z=w.zs+(w.ze-w.zs)*e;
    if(w.hit)crowd(function(a){var dx=a.o.position.x-w.x,dz=a.o.position.z-w.z,d=Math.hypot(dx,dz);if(d<=w.r&&!w.hit[a.uid=a.uid||Math.random()]){w.hit[a.uid]=1;a.kick(dx,dz,w.p);if(a.mx&&!a.big&&TIME-(a.hc||-9)>1.4){a.hc=TIME;a.once("hit",null,1);}burst(a.o.position.x,mid(a),a.o.position.z,3,w.kd===1?"#8088ff":"#c8b0ff",1.3,.2,.4,-2,.8);}});
    if(w.kd===1&&Math.random()<dt*30){k=Math.random()*6.28;puff(w.x+Math.cos(k)*w.r,.15,w.z+Math.sin(k)*w.r,Math.cos(k),.7,Math.sin(k),.34,.5,.6,"#ffffff",.6);}
    if(n>=WN)return;P[n*4]=w.x;P[n*4+1]=w.y+(w.kd===1?w.h*.5:0);P[n*4+2]=w.z;P[n*4+3]=w.r;D[n*4]=w.h;D[n*4+1]=w.a*Math.min(1,f*7)*(1-f*f);D[n*4+2]=w.kd;D[n*4+3]=TIME*(w.kd===1?5:9);n++;});
  wavM.g.instanceCount=n;wavM.o.iP.needsUpdate=wavM.o.iD.needsUpdate=true;wavM.m.visible=n>0;
  /* 메아리: ))) 모양이 한 마리에서 다음 마리로 */
  ECH=ECH.filter(function(e){e.t+=dt;return e.t<e.l+.12;});
  ECH.forEach(function(e){if(e.t<0)return;if(!e.go){e.go=1;var o=e.a?who(e.a):null;if(o){if(e.i)tmp.set(o.o.position.x,mid(o),o.o.position.z);else o.sock("sock_muzzle",tmp,.65,.4);e.x=tmp.x;e.y=tmp.y;e.z=tmp.z;}}
    var q=who(e.b);if(q){e.x1=q.o.position.x;e.y1=mid(q);e.z1=q.o.position.z;}if(e.x1==null||e.x==null)return;
    var dx=e.x1-e.x,dz=e.z1-e.z,g=Math.atan2(dx,dz),f=Math.min(1,e.t/e.l);
    if(f>=1&&!e.hit){e.hit=1;if(q){q.kick&&!q.b0&&q.kick(dx,dz,.4);if(fxOn())FS.echo(e.x1,e.y1,e.z1);else{burst(e.x1,e.y1,e.z1,5,"#c8a0ff",1.8,.24,.45,-3,.85);ring(e.x1,e.z1,.2,1.3,.45,"#b48cff",.7);}}}
    for(i=0;i<4;i++){var h=f-i*.13;if(h<0||h>1)continue;var cx=e.x+dx*h,cy=e.y+(e.y1-e.y)*h,cz=e.z+dz*h,R=.42+h*.5,al=.95*(1-i*.17)*(e.t>e.l?Math.max(0,1-(e.t-e.l)/.12):1),px,pz;for(k=0;k<=12;k++){var an=g+(k/12-.5)*2,nx=cx+Math.sin(an)*R-Math.sin(g)*R*.7,nz=cz+Math.cos(an)*R-Math.cos(g)*R*.7;if(k){rib(px,cy,pz,nx,cy,nz,.2,"#8a5cf0",al*.6,0,1);rib(px,cy+.01,pz,nx,cy+.01,nz,.08,"#f0e4ff",al,0,1);}px=nx;pz=nz;}}});
}
/* 탄이 닿을 자리: 몸 가운데가 아니라 쏜 쪽을 보는 가슴 겉면. 모델이 아직 없거나 건물이면 가운데 */
function aim(s,a){var p=a.o.position,c=a.kick&&!a.b0&&a.b&&(a.cb&&a.cbo===a.b?a.cb:(a.cbo=a.b,a.cb=a.b.getObjectByName("chest")||a.b.getObjectByName("sock_hit")));
  if(!c||a.down){s.x=p.x;s.z=p.z;s.y=mid(a);return;}
  c.getWorldPosition(tmp2);var dx=s.x0-tmp2.x,dz=s.z0-tmp2.z,l=Math.hypot(dx,dz)||1,k=Math.min(.55,a.h*a.sc*.16,l*.5);s.x=tmp2.x+dx/l*k;s.z=tmp2.z+dz/l*k;s.y=Math.max(tmp2.y,mid(a));}
/* 손에 든 눈구슬과 똑같은 공이 날아가게: 주인공 모델에서 무기 재질(Material_0)의 면만 떼어 냄. 없으면 예전 흰 덩어리 */
var BM=[],bmN=0,Eq=null,Zv=null;
function ballOf(d){if(d.bg!==undefined)return d.bg;d.bg=null;var w=facesOf(d.g,"w_ball");if(w){w.g.center();w.g.computeBoundingSphere();return d.bg={g:w.g,m:flyMat(w.m,"ball_fly")};}d.g.updateMatrixWorld(true);d.g.traverse(function(q){if(d.bg||!q.isSkinnedMesh||q.material.name!=="Material_0")return;
    var a=q.geometry.attributes,n=a.position.count,P=new Float32Array(n*3),N=new Float32Array(n*3),U=a.uv&&new Float32Array(n*2),v=new T.Vector3(),g=new T.BufferGeometry(),i;
    for(i=0;i<n;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(q.bindMatrix).toArray(P,i*3);v.fromBufferAttribute(a.normal,i).transformDirection(q.bindMatrix).toArray(N,i*3);if(U){U[i*2]=a.uv.getX(i);U[i*2+1]=a.uv.getY(i);}}
    g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(N,3));if(U)g.setAttribute("uv",new T.BufferAttribute(U,2));if(q.geometry.index)g.setIndex(q.geometry.index);g.center();g.computeBoundingSphere();
    var m=q.material.clone();m.name="ball_fly";m.onBeforeCompile=q.material.onBeforeCompile;m.customProgramCacheKey=q.material.customProgramCacheKey;d.bg={g:g,m:m};});return d.bg;}
/* 모델에서 한 뼈(bn)에 붙은 면만 그 뼈 기준으로 떼어 냄. 손에 든 것과 똑같은 것이 날아가거나 빛나게 할 때 씀 */
function facesOf(g0,bn){var out=null;g0.traverse(function(q){if(out||!q.isSkinnedMesh||!q.geometry.index)return;var bi=-1,a=q.geometry.attributes,ix=q.geometry.index,P=[],N=[],U=[],v=new T.Vector3(),m4,i,j,k,t,on;q.skeleton.bones.forEach(function(b,n){if(b.name===bn)bi=n;});if(bi<0)return;m4=q.skeleton.boneInverses[bi].clone().multiply(q.bindMatrix);
    for(i=0;i<ix.count;i+=3){t=ix.getX(i);for(on=0,k=0;k<4;k++)if(a.skinIndex.getComponent(t,k)===bi&&a.skinWeight.getComponent(t,k)>.5)on=1;if(!on)continue;for(j=0;j<3;j++){t=ix.getX(i+j);v.fromBufferAttribute(a.position,t).applyMatrix4(m4);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,t).transformDirection(m4);N.push(v.x,v.y,v.z);if(a.uv)U.push(a.uv.getX(t),a.uv.getY(t));}}
    if(!P.length)return;var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));if(U.length)g.setAttribute("uv",new T.Float32BufferAttribute(U,2));out={g:g,P:P,m:q.material};});return out;}
function flyMat(m0,n){var m=m0.clone();m.name=n;m.onBeforeCompile=m0.onBeforeCompile;m.customProgramCacheKey=m0.customProgramCacheKey;return m;}
/* 지팡이 조각(w_shard): 가장 긴 쪽을 z 로 세워 날아가는 쪽을 보게. 여럿이면 날면서 서로 벌어져 하나하나 보임(모프) */
function shardOf(d){if(d.sg!==undefined)return d.sg;d.sg=null;var f=facesOf(d.g,"w_shard");if(!f)return null;var g=f.g,P=f.P,v=new T.Vector3(),i,j,k;
    /* 이어진 면끼리 묶어 가장 큰 조각의 긴 쪽을 z 로(무리 모양은 그대로) */
    var id={},G=[],n=P.length/3,K=function(t){return Math.round(P[t*3]*2e3)+","+Math.round(P[t*3+1]*2e3)+","+Math.round(P[t*3+2]*2e3);};function top(t){while(G[t]!==t)t=G[t];return t;}
    for(i=0;i<n;i++){G[i]=i;var ky=K(i);if(id[ky]==null)id[ky]=i;else G[i]=top(id[ky]);if(i%3)G[top(i)]=top(i-1);}
    var C={},L=[],big=null,ax=new T.Vector3(0,0,1),ln=0;for(i=0;i<n;i++){k=top(i);(C[k]=C[k]||[]).push(i);}for(k in C){L.push(C[k]);if(!big||C[k].length>big.length)big=C[k];}
    for(i=0;i<big.length;i++)for(j=0;j<i;j++){v.set(P[big[i]*3]-P[big[j]*3],P[big[i]*3+1]-P[big[j]*3+1],P[big[i]*3+2]-P[big[j]*3+2]);if(v.lengthSq()>ln){ln=v.lengthSq();ax.copy(v);}}
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(ax.normalize(),v.set(0,0,1)));g.center();g.computeBoundingSphere();
    if(L.length>1){var A=g.attributes.position,Q=new Float32Array(A.array),off=[],sp=Math.sqrt(ln)*1.5;L.forEach(function(c,ci){var an=ci/L.length*Math.PI*2+Math.PI/2,x=0,y=0,z=0;c.forEach(function(t){x+=A.getX(t);y+=A.getY(t);z+=A.getZ(t);});x/=c.length;y/=c.length;z/=c.length;var o_=new T.Vector3(Math.cos(an)*sp,Math.sin(an)*sp*.6,(ci-(L.length-1)/2)*sp*.9);off.push(o_);x=o_.x-x;y=o_.y-y;z=o_.z-z;c.forEach(function(t){Q[t*3]+=x;Q[t*3+1]+=y;Q[t*3+2]+=z;});});g.morphAttributes.position=[new T.BufferAttribute(Q,3)];g.off=off;}
    return d.sg={g:g,m:flyMat(f.m,"shard_fly"),z:1,n:L.length};}
/* 하키 퍽(w_puck): 납작한 쪽을 y 로 세워 눕힌 채 돌며 날아감 */
/* 갈고리·작살(w_hook, w_harpoon): 긴 쪽을 z 로, 줄이 매이는 쪽이 뒤로 가게. 줄 끝(e)은 꽁무니 */
function hookOf(d){if(d.hg!==undefined)return d.hg;d.hg=null;var bn=null,g0=d.g,o=g0.getObjectByName("w_harpoon")||g0.getObjectByName("w_hook")||g0.getObjectByName("w_anchor"),l=g0.getObjectByName("w_chain17")||g0.getObjectByName("w_line")||g0.getObjectByName("w_tip"),f=o&&facesOf(g0,bn=o.name);if(!f)return null;g0.updateMatrixWorld(true);f.g.computeBoundingBox();var c=f.g.boundingBox.getCenter(new T.Vector3()),z=f.g.boundingBox.getSize(new T.Vector3()),ax=z.x>z.y&&z.x>z.z?0:z.y>z.z?1:2,v=new T.Vector3().setComponent(ax,1);
  if(l){var p=o.worldToLocal(l.getWorldPosition(new T.Vector3()));if(p.getComponent(ax)>c.getComponent(ax))v.negate();}
  f.g.center();f.g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v,new T.Vector3(0,0,1)));f.g.computeBoundingSphere();return d.hg={g:f.g,m:flyMat(f.m,"hook_fly"),z:1,e:z.getComponent(ax)/2};}
function hookAt(a,x,y,z,q){var b=a&&a.m&&a.m.g&&hookOf(a.m);if(!b||bmN>7)return 0;var m=BM[bmN];if(!m){m=BM[bmN]=new T.Mesh(b.g,b.m);m.castShadow=!SOFT;DYN.add(m);}bmN++;if(m.parent!==DYN)DYN.add(m);if(m.geometry!==b.g){m.geometry=b.g;m.updateMorphTargets();}m.material=b.m;m.visible=true;m.position.set(x,y,z);m.quaternion.copy(q);m.scale.setScalar(a.o.scale.x*a.b.scale.x);return b.e*m.scale.x;}
function puckOf(d){if(d.pk!==undefined)return d.pk;d.pk=null;var f=facesOf(d.g,"w_puck"),z;if(!f)return null;f.g.computeBoundingBox();z=f.g.boundingBox.getSize(new T.Vector3());if(z.x<z.y&&z.x<z.z)f.g.rotateZ(Math.PI/2);else if(z.z<z.y)f.g.rotateX(Math.PI/2);f.g.center();f.g.computeBoundingSphere();return d.pk={g:f.g,m:flyMat(f.m,"puck_fly"),y:1};}
/* 지팡이 수정: 모으는 동안 아래에서 위로 빛이 천천히 차오르고, 쏘고 나면 서서히 빠짐(번쩍임 없음) */
function crystalOf(h){if(h.cr!==undefined&&h.crB===h.b)return h.cr;h.crB=h.b;h.cr=null;if(!h.b)return null;var b=h.b.getObjectByName("w_crystal"),f=b&&facesOf(h.b,"w_crystal");if(!f)return null;f.g.computeBoundingBox();var z=f.g.boundingBox.getSize(new T.Vector3()),ax=z.x>z.y&&z.x>z.z?0:z.y>z.z?1:2,lo=f.g.boundingBox.min.getComponent(ax),hi=f.g.boundingBox.max.getComponent(ax),t=h.b.getObjectByName("sock_muzzle"),p,up=1;
  if(t){h.b.updateMatrixWorld(true);p=b.worldToLocal(t.getWorldPosition(new T.Vector3()));if(Math.abs(p.getComponent(ax)-lo)<Math.abs(p.getComponent(ax)-hi))up=0;}
  var u={f:{value:0},r:{value:up?new T.Vector2(lo,hi):new T.Vector2(hi,lo)}},m=new T.Mesh(f.g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:"uniform vec2 r;varying float y;varying float e;void main(){y=(position."+"xyz"[ax]+"-r.x)/(r.y-r.x);vec4 v=modelViewMatrix*vec4(position,1.);e=1.-abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));gl_Position=projectionMatrix*v;}",
    fragmentShader:"uniform float f;varying float y;varying float e;void main(){float k=smoothstep(y-.1,y+.22,f*1.25-.1);gl_FragColor=vec4(mix(vec3(.45,.9,1.),vec3(.9,1.,1.),k*(1.-e*.6)),k*.85);}"}));m.name="crystal_glow";m.renderOrder=3;b.add(m);
  var g=new T.Sprite(new T.SpriteMaterial({map:softTex(),color:"#8fe9ff",transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));f.g.boundingBox.getCenter(g.position);h.b.updateMatrixWorld(true);g.sz=(hi-lo);b.add(g);return h.cr={m:m,g:g,u:u,v:0};}
function crystalUpd(h,dt){if(h.wp!=="staff"||!h.d||!h.d.full||!/_staff$/.test(h.an))return;var c=crystalOf(h);if(!c)return;var w=null,i;for(i=0;i<shots.length;i++)if(shots[i].id==="hero"&&shots[i].k==="h_staff"&&shots[i].w>0)w=shots[i];
  if(w){w.w0=w.w0||w.w;c.v=Math.max(c.v,1-w.w/w.w0);}else c.v=Math.max(0,c.v-dt*2.2);var e=c.v*c.v*(3-2*c.v);c.u.f.value=e;c.m.visible=c.g.visible=e>.01;c.g.material.opacity=.5*e;c.g.scale.setScalar(c.g.sz*(1.6+1.1*e));}
function flyBall(s,x,y,z){var pw=s.kd==="puck"&&who(s.id),h=pw||heroA,b=pw?pw.m&&pw.m.g&&puckOf(pw.m):h&&h.d&&h.d.full&&(s.k==="h_ball"&&h.wp==="ball"?ballOf(h.d):s.k==="h_staff"&&h.wp==="staff"?shardOf(h.d):null);if(!b||bmN>7)return false;var m=BM[bmN];if(!m){m=BM[bmN]=new T.Mesh(b.g,b.m);m.castShadow=!SOFT;DYN.add(m);}bmN++;
  if(m.parent!==DYN)DYN.add(m);if(m.geometry!==b.g){m.geometry=b.g;m.updateMorphTargets();}m.material=b.m;if(b.n>1&&m.morphTargetInfluences){var sp_=Math.min(1,s.t/.14);m.morphTargetInfluences[0]=sp_*(2-sp_);}m.visible=true;m.position.set(x,y,z);m.scale.setScalar(h.o.scale.x*h.b.scale.x);if(b.z){m.quaternion.copy(Qv);if(b.g.off&&fxOn()){s.mt=1;m.updateMatrixWorld();tmp2.set(0,0,1).applyQuaternion(Qv);var L_=Math.min(.75,s.t*9);b.g.off.forEach(function(o){Pv.copy(o).multiplyScalar(m.morphTargetInfluences?m.morphTargetInfluences[0]:1).applyMatrix4(m.matrixWorld);FX.comet(Pv.x-tmp2.x*.05,Pv.y-tmp2.y*.05,Pv.z-tmp2.z*.05,Pv.x-tmp2.x*L_,Pv.y-tmp2.y*L_,Pv.z-tmp2.z*L_,.11,0,"#e6faff","#58b4f2");});}}else if(b.y)m.rotation.set(0,s.t*16,0);else m.rotation.set(s.t*11,Math.atan2(s.x-s.x0,s.z-s.z0),0,"YXZ");return true;}
/* 국물: 국자 입에서 길게 이어져 나가는 방울 줄기(앞이 크고 뒤로 갈수록 작음) */
function soup(s){var i,f,f2,X=s.x-s.x0,Z=s.z-s.z0,Y=.15-s.y0,H=.55+Math.hypot(X,Z)*.12;function yy(f){return s.y0+Y*f+Math.sin(f*Math.PI)*H;}
  for(i=0;i<11;i++){f=(s.t-i*.0115)/s.fl;if(f<0||f>1)continue;f2=f+.02;tmp2.set(X*.02,yy(f2)-yy(f),Z*.02).normalize();Eq.setFromUnitVectors(Zv,tmp2);var k=SZ.cocoa*(s.k==="e_pour"?2.9:1)*(1-.075*i)*(.93+.07*Math.sin(i*2.1+s.t*20))*Math.min(1,.6+f*1.6),h=SH.cocoa;if(!h||h.n>=h.m.instanceMatrix.count)return;Mx.compose(Pv.set(s.x0+X*f,yy(f),s.z0+Z*f),Eq,Sv.set(k*.72,k*.72,k*1.5));h.m.setMatrixAt(h.n++,Mx);}}
/* 바다거북의 닻 넷: 모델 안의 닻과 줄(anc·rp 뼈)이 걸린 몹까지 실제로 날아갔다가 감겨 돌아옴. 투사체를 따로 그리지 않음 */
var ANN=["A.L","A.R","B.L","B.R"],anD,anV,anM;
function ancGo(a,s){if(!a.an){var B=ANN.map(function(k){k=T.PropertyBinding.sanitizeNodeName(k);var c=a.b.getObjectByName("anc"+k),r=a.b.getObjectByName("rp"+k);return c&&r?{c:c,r:r,t:9,T:9,w:0}:null;});if(B.indexOf(null)>=0)return 0;a.an=B;}
  var q=null,bd=1e9;a.an.forEach(function(n){if(n.t<n.T-.3)return;n.r.getWorldPosition(tmp2);var d=Math.hypot(tmp2.x-s.x,tmp2.z-s.z);if(d<bd){bd=d;q=n;}});if(!q)return 1;q.t=0;q.id=s.to;q.x=s.x;q.y=.5;q.z=s.z;q.fl=Math.max(.2,s.fl);q.T=q.fl+1.15;q.w=0;a.an.forEach(function(n){if(n!==q&&n.t>=n.T)n.w=2.1;});return 1;}   /* 걸 몹이 없는 닻은 제자리에 매달려 있음 */
function ancUpd(a,dt){anD=anD||new T.Vector3(0,-1,0);anV=anV||new T.Vector3();anM=anM||new T.Matrix4();var up=0;
  a.an.forEach(function(n){n.t+=dt;if(n.w>0&&n.t>=n.T){n.w-=dt;n.c.position.set(n.r.position.x,n.r.position.y-.09,n.r.position.z);n.r.quaternion.identity();n.c.quaternion.identity();return;}if(!(n.t<n.T))return;var m=who(n.id);if(m&&n.t<n.fl+.35){n.x=m.o.position.x;n.y=mid(m);n.z=m.o.position.z;}
    if(!up){n.r.parent.updateWorldMatrix(true,false);anM.copy(n.r.parent.matrixWorld).invert();up=1;}
    var f=n.t<n.fl?n.t/n.fl:n.t<n.fl+.2?1:1-(n.t-n.fl-.2)/(n.T-n.fl-.2),e=n.t<n.fl?f:f*f*(3-2*f);
    anV.set(n.x,n.y+Math.sin(e*Math.PI)*(n.t<n.fl?.7:.1),n.z).applyMatrix4(anM);var rx=n.r.position.x,ry=n.r.position.y,rz=n.r.position.z;anV.set(rx+(anV.x-rx)*e,ry-.09*(1-e)+(anV.y-ry)*e,rz+(anV.z-rz)*e);n.c.position.copy(anV);
    anV.set(anV.x-rx,anV.y-ry,anV.z-rz).normalize();n.r.quaternion.setFromUnitVectors(anD,anV);n.c.quaternion.copy(n.r.quaternion);});}
function shotUpd(dt){bmN=0;Eq=Eq||new T.Quaternion();Zv=Zv||new T.Vector3(0,0,1);
  if(!Mx){Mx=new T.Matrix4();Pv=new T.Vector3();Qv=new T.Quaternion();Sv=new T.Vector3(1,1,1);Up=new T.Vector3(0,0,1);}
  var k;for(k in SH)SH[k].n=0;
  for(var i=shots.length-1;i>=0;i--){var s=shots[i];
    if(s.w>0){s.w-=dt;if(s.w>0){if(fxOn())FS.pre(s,dt);continue;}var a=!s.hop&&who(s.id);if(s.hop){var hf=s.hop.f&&who(s.hop.f);s.x0=hf?hf.o.position.x:s.hop.x;s.z0=hf?hf.o.position.z:s.hop.z;s.y0=hf?mid(hf):.6;var hb=s.hop.sk&&who(s.hop.by);if(hb){var hs=hb.b&&hb.b.getObjectByName(s.hop.sk);if(hs){hs.getWorldPosition(tmp);s.x0=tmp.x;s.y0=tmp.y;s.z0=tmp.z;}else s.y0=2.4;s.hop.s=1;}}else if(a){a.sock(s.h2?"sock_muzzle2":s.cap&&a.sk&&a.sk["w_cap"+s.cap]?"w_cap"+s.cap:"sock_muzzle",tmp,.62,.55);s.x0=tmp.x;s.y0=tmp.y;s.z0=tmp.z;if(s.kd==="hook"&&a.n==="tw_turt"&&a.mx)s.an=ancGo(a,s);}else{s.x0=s.x;s.y0=3;s.z0=s.z;}s.t=0;if(s.hop&&!s.hop.s)ring(s.x0,s.z0,.15,.8,.3,"#ffffff",.6);else muzzle(s);if(s.snd)V.onsfx&&V.onsfx(s.snd);}
    if(s.kd==="cocoa"&&s.px==null)s.t=.001;else s.t+=dt;var to=s.to&&who(s.to);if(to)aim(s,to);
    var f=Math.min(1,s.t/s.fl),hb=s.hi&&who(s.hi),y1=hb?(s.y=mid(hb)):s.arc?s.hi&&s.y||(s.kd==="fw"?1.6:.15):s.y||.8,x=s.x0+(s.x-s.x0)*f,z=s.z0+(s.z-s.z0)*f,up=s.kd==="cocoa"?Math.sin(f*Math.PI)*(.55+Math.hypot(s.x-s.x0,s.z-s.z0)*.12):s.arc?Math.sin(f*Math.PI)*(2+Math.hypot(s.x-s.x0,s.z-s.z0)*.16)*(s.k==="beava"?1.9:1)*(s.arc<1?s.arc:1):0,y=s.tg?Math.max(.45,s.y0+(y1-s.y0)*f/(s.fh||1)):s.y0+(y1-s.y0)*f+up;
    if(s.px==null){Up.set(s.x-s.x0,(s.arc?(s.k==="beava"?2:1.4)*Math.hypot(s.x-s.x0,s.z-s.z0):y1-s.y0),s.z-s.z0).normalize();Qv.setFromUnitVectors(tmp2.set(0,0,1),Up);}   /* 첫 장면부터 날아갈 쪽을 봄 */
    if(s.px!=null){Up.set(x-s.px,y-s.py,z-s.pz);if(Up.lengthSq()>1e-6)Qv.setFromUnitVectors(tmp2.set(0,0,1),Up.normalize());
      if(s.an);else if(fxOn()&&FS.fly(s,x,y,z,dt));
      else if(TRL[s.kd])rib(s.px,s.py,s.pz,x,y,z,s.k==="penga"?.2:.12,s.foe||s.k==="penga"?"#8ff6ff":TRL[s.kd],.62,s.k==="penga"?.34:.2);
      else if(s.kd==="shell"||s.kd==="rock")puff(x,y,z,0,.2,0,.28,.3,.4,"#f4f8ff",.5);
      else if(s.kd==="fw")puff(x,y,z,0,.1,0,.28,.2,.45,"#ffb24a",.7);
      else if(s.kd==="cocoa")puff(x,y,z,0,.1,0,.26,.2,.4,"#ff8a3c",.7);
      if(s.kd==="hook"||s.kd==="net"&&s.k!=="skynet")s.rope=1;}
    if(s.kd==="hook")s.rope=1;var hk=s.an?1:0;if(s.rope&&!s.an){var o=who(s.id);if(o){if(s.kd==="hook")hk=hookAt(o,x,y,z,Qv);tmp2.set(0,0,-hk).applyQuaternion(Qv);o.sock("line",tmp,.62,.55);(o.sk&&o.sk.ch?ironChain:rope)(tmp.x,tmp.y,tmp.z,x+tmp2.x,y+tmp2.y,z+tmp2.z,.12,1);}}
    s.px=x;s.py=y;s.pz=z;if(s.kd==="cocoa")soup(s);else if(s.kd!=="net"&&!hk&&!flyBall(s,x,y,z))put(s.kd,x,y,z,Qv,(SZ[s.kd]||1)*(s.cap||s.k==="clus"?.5:s.hop&&s.hop.s?.55:s.k==="h_sling"?.45*Math.min(1,.5+s.t*5):s.k==="h_ball"?.75:s.kd==="shell"&&!s.foe?.4+.6*Math.min(1,f/.45):1));   /* 큰 눈덩이는 포구 크기로 나와 날아가며 커짐: 쏜 이의 얼굴을 덮지 않게 */
    if(f>=(s.fh||1)&&!s.st){s.st=1;strike(s);}
    if(f>=1)shots.splice(i,1);}
  for(k=bmN;k<BM.length;k++)BM[k].visible=false;if(ST_){ST_.upd(dt,S&&(S.ph==="off"?S.off&&S.off.U:S.T),TIME,S&&S.Z);sitUpd();}touchUpd(dt);lineUpd();
  for(k in SH){SH[k].m.count=SH[k].n;SH[k].m.instanceMatrix.needsUpdate=true;}
}
/* 쌍발 연노수: 두 손이 다 쏘는 동작이라 표적이 하나뿐이면 왼손 화살도 같은 몹에게 날아가 보이게 함(보이기만, 피해는 규칙대로 한 발). 둘째 표적이 있으면 그 화살이 왼손 것 */
function twin(e){var n=shots.length-1,i;if(e.h2){for(i=n-1;i>=0;i--)if(shots[i].tw&&shots[i].id===e.id&&shots[i].w>0){shots.splice(i,1);break;}return;}
  if(n<0||n>=89)return;var o=shots[n],q={};for(i in o)q[i]=o[i];q.w=o.w+.17;q.h2=1;q.tw=1;shots.push(q);}
/* 폭죽 대포: 여섯 발을 쏘는 동작이라 모델이 쏘는 때마다 한 발씩 제 구멍에서 나가 폭발 자리 둘레에 떨어짐. 규칙은 첫 발 하나(피해 한 번), 나머지는 보이기만 */
function salvo(a){var o=shots[shots.length-1],h=a&&a.m&&a.m.L.hit&&a.m.L.hit.attack,i,j,q,sp,g;if(!o||!h||!h.length||!a.sk||!a.sk.w_cap2)return;o.cap=1;sp=clamp(h[0]/o.w,1,2.5);
  for(i=1;i<h.length&&shots.length<90;i++){q={};for(j in o)q[j]=o[j];g=i*2.4;q.w=o.w+(h[i]-h[0])/sp;q.x+=Math.sin(g)*.6;q.z+=Math.cos(g)*.6;q.cap=i+1;q.cz=1;q.to=q.hi=null;shots.push(q);}}
function muzzle(s){var k=s.k;if(fxOn()&&FS.shot(s))return;if(/^beav|h_blaster/.test(k)){for(var i=0;i<5;i++)puff(s.x0,s.y0,s.z0,rnd(1.2),.6+Math.random(),rnd(1.2),.35,.8,.7,"#ffffff",.6);}else if(/^squ/.test(k))puff(s.x0,s.y0,s.z0,0,.3,0,.22,.3,.25,"#ffe2b0",.55);else if(k==="e_spire")puff(s.x0,s.y0,s.z0,0,.1,0,.5,.4,.4,"#a8f0ff",.5);}

/* ───────── 상태 맞추기 ───────── */
var ST_=null,MA={},TA={},UA={},GA={},heroA=null,corpse=[],WR=[],S=null,hurtT={};
function who(id){if(id==="hero")return heroA;return MA[id]||TA[id]||UA[id]||GA[id]||bld[id]||null;}
function drop(m,k){var a=m[k];if(a){a.dead=1;DYN.remove(a.o);if(a.bl)DYN.remove(a.bl);delete m[k];}}
function unwreck(){WR.forEach(function(a){a.dead=1;DYN.remove(a.o);});WR=[];}
function clearAll(){if(ST_)ST_.clear();for(var bk_ in BAGS)DYN.remove(BAGS[bk_].o);BAGS={};for(bk_ in BALLS)DYN.remove(BALLS[bk_].i);BALLS={};for(bk_ in MEN)DYN.remove(MEN[bk_].o);MEN={};for(bk_ in WAVES)dropWave(bk_);SC=null;C.pitch=C.tp=PIT;[MA,TA,UA,GA].forEach(function(m){for(var k in m)drop(m,k);});corpse.forEach(function(c){DYN.remove(c.a.o);});corpse=[];unwreck();shots=[];pk=[];ribs=[];beams={};GF=[];NL=[];TH=[];STK=[];WV=[];ECH=[];Q.length=0;if(FX)FX.clear();}
/* 바닥 그늘(그림자를 안 쓰는 기기와 오린 그림) */
var PUD=new WeakSet();   /* 코코아 웅덩이를 이미 그린 자리 */
var blobM=null,blobG=null;function blob(r){blobG=blobG||new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);blobM=blobM||new T.MeshBasicMaterial({map:softTex(),color:"#2c3468",transparent:true,opacity:.72,depthWrite:false});var m=flat("blob",blobG,blobM,null,2);m.scale.setScalar(r);m.position.y=.05;return m;}
/* 발밑 그늘과 등급 고리처럼 모두 같은 납작한 그림은 자리만 둔 빈 물건으로 두고, 한 장에 한 번에 몰아서 그림(태블릿은 그리는 횟수가 많으면 느려짐) */
var FLT={};function flat(k,g,mt,col,ro){var o=new T.Object3D(),f=FLT[k]||(FLT[k]={L:[],g:g,m:mt,ro:ro||0,c:!!col,n:0});o.fc=col?new T.Color(col):null;f.L.push(o);return o;}
function flatUpd(){sc.updateMatrixWorld();for(var k in FLT){var f=FLT[k],n=0,m=f.im,i,p,o,v,w=0;if(!m||f.n<f.L.length){if(m){sc.remove(m);m.dispose();}f.n=f.L.length+40;m=f.im=new T.InstancedMesh(f.g,f.m,f.n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);if(f.c)m.setColorAt(0,new T.Color());m.frustumCulled=false;m.renderOrder=f.ro;m.matrixAutoUpdate=false;sc.add(m);}
    for(i=0;i<f.L.length;i++){o=f.L[i];v=true;for(p=o;p&&p!==sc;p=p.parent)if(!p.visible)v=false;if(!p){o.fx=(o.fx||0)+1;if(o.fx>120)continue;f.L[w++]=o;continue;}o.fx=0;f.L[w++]=o;if(!v)continue;m.setMatrixAt(n,o.matrixWorld);if(f.c)m.setColorAt(n,o.fc);n++;}
    f.L.length=w;m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(f.c)m.instanceColor.needsUpdate=true;}}
/* 공작: 꼬리가 펴진 동안(동작의 0.55~7.6초) 날개가 꼬리판을 뚫지 않게, 어깨에서 앞으로 22도 옮기고 퍼덕이는 폭을 조금 줄임 */
function peacWing(c){if(!c)return;var U=new T.Vector3(0,.798,-.603),q=new T.Quaternion(),m=new T.Quaternion(),r=new T.Quaternion();function sm(x,a,b){x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);}
  c.tracks.forEach(function(t){var w=/^w([123])([LR])\.quaternion$/.exec(t.name),i,e,j;if(!w)return;j=0;while(j<t.times.length-1&&t.times[j]<3.55)j++;m.fromArray(t.values,j*4);
    for(i=0;i<t.times.length;i++){e=sm(t.times[i],.55,1.2)*(1-sm(t.times[i],6.9,7.6));if(!e)continue;q.fromArray(t.values,i*4).slerp(m,.3*e);if(w[1]==="1")q.premultiply(r.setFromAxisAngle(U,(w[2]==="L"?-1:1)*.384*e));q.toArray(t.values,i*4);}});}
function mk(n,x,z,many){var a=new Actor(n);if(many){a.many=1;}a.o.position.set(x,0,z);a.sc=bigOf(n);a.o.scale.setScalar(a.sc);a.bl=blob(Math.max(.95,a.h*.72));a.o.add(a.bl);DYN.add(a.o);a.sx=x;a.sz=z;return a;}
/* 장치는 하나씩 강화. 그물 덫의 임시 모델은 몹을 묶은 동안 기둥이 모인 모습으로 바뀜 */
function tnameT(q){if(!SD.TK[q.k].dev)return tname(q.k,q.v);var n="tw_"+q.k+(q.u?"_up":"");if(q.k==="net"&&TA[q.id]&&TA[q.id].hd>TIME&&!LIST.models[n])n+="_on";return n;}
function tname(k,v){if(v&&SD.UN[v]&&SD.UN[v].md)return SD.UN[v].md;v=v&&SD.UN[v]?SD.UN[v].mv:v;return "tw_"+k+(v?"_"+v:"");}
/* 등급 표시: 몸 크기, 발밑의 등급 색 테, 머리 위의 마름모(특수 하나 … 히든 다섯) */
function gKey(q){return SD.TK[q.k]&&SD.TK[q.k].g?q.k:q.v;}
var GSC=[1,1,1.12,1.22,1.3,1.5,1.55],gTx={},gRg=null,gRm=null;
function gBadge(g){if(gTx[g])return gTx[g];var c=document.createElement("canvas"),n=g-1,x=c.getContext("2d"),i,px;c.width=160;c.height=40;x.fillStyle=SD.GD[g].c;x.strokeStyle="#10183a";x.lineWidth=5;x.lineJoin="round";for(i=0;i<n;i++){px=80+(i-(n-1)/2)*27;x.beginPath();x.moveTo(px,6);x.lineTo(px+12,20);x.lineTo(px,34);x.lineTo(px-12,20);x.closePath();x.stroke();x.fill();}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;var m=gTx[g]=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false});
  /* 늘 화면을 보는 그림. 같은 등급끼리 한 번에 그림 */
  m.onBeforeCompile=function(s){s.vertexShader=s.vertexShader.replace("#include <project_vertex>","vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*mvPosition;");};return m;}
var gBq=null;
function grade(a,q,n){var dv_=SD.TK[q.k]&&SD.TK[q.k].dev,g=SD.TK[q.k]&&q.k!=="loon"?SD.gOf(q):0,u=SD.UN[q.v];if(a.gK===gKey(q))return;a.gK=gKey(q);a.gG=g;a.sc=bigOf(n)*(dv_?1:u&&u.big?2:GSC[g]);if(!(a.pop>0))a.pop=.6;
  if(a.gB){a.o.remove(a.gB);if(a.gR)a.o.remove(a.gR);a.gB=a.gR=null;}if(g<2){a.o.scale.setScalar(a.sc);return;}
  a.gB=flat("bdg"+g,gBq||(gBq=new T.PlaneGeometry(1,1)),gBadge(g),null,0);a.gB.scale.set(1.5,.375,1).multiplyScalar(1/Math.sqrt(a.sc/BIG));a.o.add(a.gB);if(dv_){a.o.scale.setScalar(a.sc);return;}if(!gRg)gRg=new T.RingGeometry(.56,.66,40).rotateX(-Math.PI/2);
  a.gR=flat("ring",gRg,gRm=gRm||new T.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false,toneMapped:false}),SD.GD[g].c);a.gR.position.y=.05;a.o.add(a.gR);a.o.scale.setScalar(a.sc);}
/* 하늘 유닛: 놓은 칸 위에 떠서 둘레를 돎. 규칙의 자리는 칸 그대로이고 보이는 몸만 움직임.
   모델에 fly(발이 떠 있는 높이)가 있으면 제 날개로 날고, 빌린 모습은 등에 천 날개를 달아 줌 */
var SKY=2.5,SKR=1.45;
function airy(q){var u=SD.UN[q.v];return !!u&&(u.c==="air"||u.c==="asup");}
/* 용의 비늘 틈: 숨을 들이쉬며 천천히 밝아지고 내뿜으며 식음. 하늘을 도는 고유 기술 때는 잔잔히 켜 둠 */
var DGK=[[0,0],[.3,0],[.75,.9],[1.15,2.6],[1.4,2.1],[2.9,1.6],[3.4,.5],[3.9,0]];
/* 오르간의 종이 등: 늘 느리게 숨 쉬다가 건반을 누르면 천천히 밝아졌다 가라앉음 */

/* 용 기사 가슴 원(재질 core): 레이저 때 1초 넘게 천천히 밝아졌다가 천천히 식음. 깜빡이지 않음 */
var MEK=[[0,1],[.4,1.1],[1.75,3.2],[3.7,3.2],[5.1,1]];
function mecGlow(a,dt){if(a.meB!==a.b){a.meB=a.b;a.meM=null;a.b.traverse(function(o){if(!o.isMesh||Array.isArray(o.material)||o.material.name!=="core")return;var m=o.material,c=a.meM||m.clone();if(!a.meM){c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.userData={b0:m.emissiveIntensity};a.meM=c;}o.material=c;});a.meG=1;}
  if(!a.meM)return;var c=a.cur,g=1,i,t;if(c&&a.one>0&&c.getClip().name==="cast"){t=c.time;for(i=1;i<MEK.length&&MEK[i][0]<t;i++);if(i<MEK.length)g=MEK[i-1][1]+(MEK[i][1]-MEK[i-1][1])*(t-MEK[i-1][0])/(MEK[i][0]-MEK[i-1][0]);}
  a.meG+=(g-a.meG)*Math.min(1,dt*4);a.meM.emissiveIntensity=a.meM.userData.b0*a.meG;}
function orgLamp(a,dt){var og=glowOf(a);if(og){a.orT=(a.orT==null?9:a.orT)+dt;var ot=a.orT,ov=ot<.6?ot/.6:ot<3?1-(ot-.6)/2.4:0;og.emissiveIntensity=og.userData.b0*(.85+.15*Math.sin(TIME*1.1)+.7*ov*ov*(3-2*ov));}}
/* 쇠먹보: 동작을 섞은 뒤 등 판(pl4~6)과 배의 불을 먹은 수만큼 키움. 새로 먹은 것은 동작에서 등이 덜컥 자라는 때(3.98초)에 붙음 */
function meal(a,dt){if(a.mlB!==a.b){a.mlB=a.b;a.ml=["pl4","pl5","pl6","fire"].map(function(n){return a.b.getObjectByName(n);});}
  if(a.fs==null||a.fat<a.fs||!(a.one>0&&a.oc==="attack")||a.cur&&a.cur.time>3.95)a.fs=a.fat;a.fv=a.fv==null?a.fs:a.fv+(a.fs-a.fv)*Math.min(1,dt*9);
  for(var i=0;i<3;i++)if(a.ml[i])a.ml[i].scale.setScalar(Math.max(.001,clamp((a.fv-i*2)/2+.12*(a.fv>i*2+.2?1:0),0,1)));if(a.ml[3])a.ml[3].scale.multiplyScalar(1+a.fv*.07);}
function scaleGlow(a,dt){if(a.dgB!==a.b){a.dgB=a.b;a.dgM=null;a.b&&a.b.traverse(function(o){if(o.isMesh&&!Array.isArray(o.material)&&/^body/.test(o.material.name)&&o.material.emissiveMap){a.dgM=a.dgM||o.material.clone();o.material=a.dgM;a.dgM.emissive.set("#ffffff");a.dgM.emissiveIntensity=0;}});}
  if(!a.dgM)return;var c=a.cur,g=0,i,t;if(a.lp&&a.lp.e.y==="dash")g=1.4;else if(c&&a.one>0&&c.getClip().name==="attack"){t=c.time;for(i=1;i<DGK.length&&DGK[i][0]<t;i++);if(i<DGK.length)g=DGK[i-1][1]+(DGK[i][1]-DGK[i-1][1])*(t-DGK[i-1][0])/(DGK[i][0]-DGK[i-1][0]);}
  a.dg=(a.dg||0)+(g-(a.dg||0))*Math.min(1,dt*7);a.dgM.emissiveIntensity=a.dg;}
var EGG=3.6;
function airUpd(a,q,dt){
  if(/^tw_drgn/.test(a.n))scaleGlow(a,dt);
  var L=a.m&&a.m.L||{},own=L.fly?L.fly*a.m.s*a.sc:0,dn=q.dn>0||a.eg>0,on=S.ph==="def"&&!dn&&!q.mg&&!q.mb,k,x,z,rf=TIME-(a.fT||-9)<1.1||a.one>0;
  if(a.eg>0&&!a.down){a.eg+=dt;if(!a.egu&&a.eg>=EGG){a.egu=1;a.one=0;a.once("up",null,5);}if(a.eg>=EGG+3.4)a.eg=0;}   /* 봉황: 바닥의 알로 잠깐 있다가 금이 벌어지며 다시 날아오름 */
  if(a.sk_==null){a.sk_=0;a.st_=0;a.th_=(q.sp*2.4)%6.28;a.o.rotation.order="YXZ";}
  if(dn){a.fa=(a.fa||0)+dt;k=clamp((a.fa-.14)/.56,0,1);a.sk_=1-k*k;}else{a.fa=0;a.sk_+=((on||q.go||S.ph==="off"?1:.42)-a.sk_)*Math.min(1,dt*2.2);}
  a.st_+=((on&&!q.go&&!a.lp?1:0)-a.st_)*Math.min(1,dt*1.8);if(on&&!a.lp)a.th_+=dt*(rf?.35:.62);
  var h=Math.max(0,SKY-own),y=.25*(1-a.sk_)+(dn?h*a.sk_:own?Math.max(0,h*a.sk_+(a.sk_<.9&&!dn?-(own-.7)*(1-a.sk_)*.9:0)):h*a.sk_)+(dn?0:Math.sin(TIME*1.7+a.th_)*.09*a.sk_);
  x=q.x+Math.cos(a.th_)*SKR*a.st_;z=q.z+Math.sin(a.th_)*SKR*a.st_;a.o.position.set(x,Math.max(y,own&&!dn?-(own-.3):0),z);
  var tg=a.st_>.35&&!rf&&!q.go,rl=tg&&a.st_>.6?-.17:0;a.o.rotation.z+=((dn?0:rl)-a.o.rotation.z)*Math.min(1,dt*3);if(!(a.lp&&/^(fling|stoop|bomber)$/.test(a.lp.e.y)))a.o.rotation.x+=((dn||own?0:a.lp?.42:q.go?.34:tg?.2:.1)-a.o.rotation.x)*Math.min(1,dt*5);
  if(own||!a.mx){if(a.wg&&a.wg.parent){a.wg.parent.remove(a.wg);a.wgB=null;}}else if(ST_&&a.b){if(a.wgB!==a.b){a.wgB=a.b;if(a.wg&&a.wg.parent)a.wg.parent.remove(a.wg);if(!a.wg)a.wg=ST_.wing();var b=a.b.getObjectByName("chest")||a.b.getObjectByName("spine");a.o.updateWorldMatrix(true,true);
      a.wg.position.set(0,(a.h||1.6)*.56,-.2);a.wg.quaternion.identity();a.wg.scale.setScalar((a.h||1.6)/1.85);if(b){a.o.add(a.wg);a.wg.updateWorldMatrix(true,false);b.attach(a.wg);}else a.o.add(a.wg);}
    a.fp=(a.fp||0)+dt*(dn?0:a.lp||q.go?15:rf?10:7);var f=dn?-.7:Math.sin(a.fp)*.42+.1,f2=dn?-.5:Math.sin(a.fp-.9)*.3;a.wg.userData.w.forEach(function(w,i){var s=i?-1:1;w.rotation.z=s*f;w.userData.o.rotation.z=s*f2;});}
  if(a.sk_>.2&&ST_&&!a.lp)ST_.put("shade",x,.11,z,.95);
  return tg?Math.atan2(-Math.sin(a.th_),Math.cos(a.th_)):null;}
/* 등급 고리는 놓은 칸에 남김 */
function airRing(a,q){if(!a.gR)return;a.o.updateMatrixWorld();a.gR.position.set(q.x,.31,q.z);a.o.worldToLocal(a.gR.position);a.gR.quaternion.copy(a.o.quaternion).invert();}
function lerpTo(a,x,z,dt){if(a.hs>0)dt*=.15;var k=Math.min(1,dt*(a.dg>0?4.5:14));if(a.dg>0)a.dg-=dt;a.o.position.x+=(x-a.o.position.x)*k;a.o.position.z+=(z-a.o.position.z)*k;if(Math.hypot(x-a.o.position.x,z-a.o.position.z)>4){a.o.position.x=x;a.o.position.z=z;}}
var LASTPH="",TIME=0;
/* 쉬는 타워가 볼 쪽: 이번 웨이브에 몹이 오는 길 가운데 제 사거리에 가장 먼저 들어오는 곳 */
var wK="",wL=[],wM={};
function watch(q){
  var k=S.seed+":"+S.w;if(wK!==k){wK=k;wL=[];wM={};SD.waveOf(S.seed,S.w).sum.forEach(function(x){var r=x.r+(SD.MK[x.k].fly?SD.NR:0);if(wL.indexOf(r)<0)wL.push(r);});}
  var u=q.id+":"+q.sp+":"+(S.sup.r||0)+(q.v||"")+(q.b||0),v=wM[u];if(v!=null)return v;
  var s=SD.sOf(S,q),sp=SD.SPOT[q.sp],b=null,bd=1e9;
  if(q.k==="log"||q.k==="flame")v=0;   /* 네 방향 장치: 모퉁이에서도 비스듬히 돌지 않고 길 칸에 반듯하게 */
  else if(sp.road&&!SD.TK[q.k].edge)v=Math.atan2(-sp.dx,-sp.dz);                /* 길을 막는 이는 오는 쪽을 정면으로 */
  else{wL.forEach(function(r){var P=SD.RT[r].p;for(var i=0;i<P.length;i++){var d=Math.hypot(P[i][0]-q.x,P[i][1]-q.z);if(d<=s.R*.85&&d>=s.MIN){var c=i*SD.RT[r].st/SD.RT[r].L;if(c<bd){bd=c;b=P[Math.min(i+3,P.length-1)];}break;}}});
    v=b?Math.atan2(b[0]-q.x,b[1]-q.z):Math.atan2(-q.x*.4,-30-q.z);}
  return wM[u]=v;
}
/* 싸우는 중: 때린 지 얼마 안 됐으면 그 몹 쪽(엔진 값), 아니면 다가오는 가장 가까운 몹 쪽 */
/* 큰북 너구리: 큰북이 받침대 밖 땅에 서 있어, 길 쪽을 보고 서서 좌우 조금만 돌아봄(북이 땅 위를 크게 미끄러지지 않게) */
function gaze(q,a){var g=gaze_(q,a);if(a.n!=="tw_racc_a"||S.ph!=="def"||SD.STY[q.v])return g;var w=watch(q);return w+clamp(wrapA(g-w),-.55,.55);}
function gaze_(q,a){
  if(S.ph!=="def")return watch(q);var s=q._s||SD.sOf(S,q);if(TIME-(a.fT||-9)<1.1&&s.ty!=="pulse"&&s.ty!=="aura")return q.f||0;   /* 둘레에 울리는 타워는 겨눈 쪽(q.f)이 없음 */
  var b=null,bd=s.R*(q.k==="aa"?1.2:1.5);S.M.forEach(function(m){var d=Math.hypot(m.x-q.x,m.z-q.z);if(m.hp>0&&d<bd&&(m.fly?s.air:s.gnd!==0)){bd=d;b=m;}});
  return b?Math.atan2(b.x-q.x,b.z-q.z):watch(q);
}
/* 눈이 따라갈 것: 방금 겨눈 상대, 없으면 L 에서 가장 가까운 것 */
function near(a,L,R,ok){
  var m=TIME-(a.fT||-9)<1.1&&who(a.lt),b=null,bd=R;if(m&&!m.down)return m;
  L.forEach(function(q){if(q.hp<=0||ok&&!ok(q))return;var d=Math.hypot(q.x-a.o.position.x,q.z-a.o.position.z);if(d<bd){bd=d;b=q;}});return b?who(b.id):null;
}
/* 공격 부대가 한 줄로 모여 걸을 때 몸이 겹치지 않게, 그리는 자리만 서로 밀어 벌림. 규칙의 자리·거리·빠르기는 그대로이고 최대 UGAP 까지만 벗어남 */
var UDIA=1.75,UGAP=1.7;
/* 몸 반지름: 그린 크기를 따름. 틀이나 다리가 옆으로 넓은 것만 더 잡음 */
function girth(a){return UDIA/2*clamp(a.sc/BIG,1,2.1)*(/^tw_(porb|orga)/.test(a.nn)?1.35:/^tw_(krak|hyun|mamm)/.test(a.nn)?1.15:1);}
/* 떠나기 전 줄 세우기: 몸 너비대로 자리를 나누고 한 줄이 차면 뒤로 */
function lineUp(U){var P=[],R=[],w=0,z=19,m=0;function end(){var x=-w/2;R.forEach(function(e){x+=e[1];P[e[0]]=[x,z+m-UDIA/2];x+=e[1];});z+=m*2+.15;R=[];w=m=0;}
  U.forEach(function(q,i){var a=UA[q.id],g=(a?girth(a):UDIA/2)+.15;if(R.length&&w+g*2>16.5)end();R.push([i,g]);w+=g*2;m=Math.max(m,g);});if(R.length)end();return P;}
function spread(U,dt){
  var L=[],i,j,a,b,k=Math.min(1,dt*6);U.forEach(function(q){a=UA[q.id];if(a&&q.hp>0){if(a.ox==null)a.ox=a.oz=0;L.push([q,a]);}});if(!dt)return;
  for(i=0;i<L.length;i++)for(j=0;j<i;j++){a=L[i];b=L[j];var G,dx=a[0].x+a[1].ox-b[0].x-b[1].ox,dz=a[0].z+a[1].oz-b[0].z-b[1].oz,d=Math.hypot(dx,dz);G=girth(a[1])+girth(b[1]);if(d>=G)continue;if(d<.02){dx=Math.cos(i*2.4);dz=Math.sin(i*2.4);d=1;}var m=(G-Math.min(d,G))*.5*k;if(d===1&&m<=0)m=.02;a[1].ox+=dx/d*m;a[1].oz+=dz/d*m;b[1].ox-=dx/d*m;b[1].oz-=dz/d*m;}
  L.forEach(function(e){a=e[1];k=Math.exp(-dt*.5);a.ox*=k;a.oz*=k;var l=Math.hypot(a.ox,a.oz),mx=UGAP+2*girth(a)-UDIA;if(l>mx){a.ox*=mx/l;a.oz*=mx/l;}});
}
/* ───────── 막아 내거나 이겼을 때 기뻐하기 ─────────
   엔진은 바로 다음 단계로 넘어가고(저장·셈은 그대로), 그림만 이긴 자리에 잠깐 남음: 막아 낸 받침대 위, 성채 앞에서 저마다 조금씩 어긋나게 이쪽을 보며 기뻐하고
   카메라가 모여 있는 쪽으로 부드럽게 다가감. 언제 끝낼지는 game.js 가 정함(누르면 바로 넘어감). cheer 동작이 없는 모델은 기쁜 표정만 */
var SW=null;function show(o){if(!window.SDSHOW)return false;if(!SW)SW=SDSHOW(T,{scene:sc,cam:cam,actor:function(n){return new Actor(n);},ready:function(n){if(!has(n))return false;var q=need([n]);return q.n>=q.all;}});return SW.play(o);}
var SC=null,JN=2.3,PIT=50*D2R;
function joyIn(a){a.jy=.05+Math.random()*.4;a.jt=0;a.jr=rnd(.45);}
function joyUpd(a,dt){
  if(a.jy==null)return false;if(a.jy>0){a.jy-=dt;return false;}
  if(!a.jt){a.jt=JN;if(a.rd&&a.rd.act("rideCheer"))a.rd.once("rideCheer",null,1);a.once("cheer",null,1);if(a.one>0&&a.oc==="cheer")a.jt=Math.max(JN,a.one+.2);}
  a.jt-=dt;if(a.jt<=0){a.jt=0;a.jy=null;}return a.jt>0;
}
function sceneOn(from){
  if(!S||LASTPH!==from||!heroA)return false;var M=from==="def"?TA:UA,L=[],P=[],k,a,b=null,p=W/H<.7,hp=heroA.o.position;
  for(k in M){a=M[k];if(a.down||!a.mx||a.tk&&SD.TK[a.tk].dev)continue;joyIn(a);L.push(a);P.push(a.o.position);}
  for(k in MA)bury(k,MA);for(k in GA)bury(k,GA);beams={};
  /* 타워가 가장 많이 모인 곳(가까우면 주인공까지). 타워가 없을 때만 주인공 */
  P.push(hp);var RX=p?3.3:8,RZ=p?9:5;   /* 세로 화면은 위아래로, 가로 화면은 옆으로 넓게 모음 */
  P.forEach(function(c){if(c===hp&&P.length>1)return;var q=P.filter(function(q){return Math.abs(q.x-c.x)<RX&&Math.abs(q.z-c.z)<RZ;}),x=q.map(function(o){return o.x;}),z=q.map(function(o){return o.z;}),x0=Math.min.apply(0,x),x1=Math.max.apply(0,x),z0=Math.min.apply(0,z),z1=Math.max.apply(0,z);if(!b||q.length>b.n)b={x:(x0+x1)/2,z:(z0+z1)/2,r:(x1-x0)/2,h:(z1-z0)/2,n:q.length};});
  var u=clamp((b.z+b.h-1)/6,0,1),pt=((p?34:30)+u*(p?16:12))*D2R,tn=Math.tan(cam.fov*D2R/2);   /* 산장 가까이면 지붕에 가리지 않게 조금 더 위에서 */
  C.tx=b.x;C.td=clamp(Math.max((b.r+1.7)/tn/Math.min(1.25,W/H),(b.h*Math.sin(pt)+2.6)/tn*.95+b.h*.6),p?17:12.5,p?36:26);C.tz=b.z+.6-u*1.6+(p?C.td*.045:0);C.tp=pt;
  heroA.jy=.1;heroA.jt=0;SC={from:from,M:M,L:L};return true;
}
function sceneOff(){if(!SC)return;SC=null;C.tp=C.pitch=PIT;for(var k in TA)TA[k].jy=null;}
function sceneSync(dt){
  var k,a,i;for(k in SC.M){a=SC.M[k];a.lk=null;if(!a.down&&a.jy!=null||a.jd){joyUpd(a,dt);if(!(a.jy>0)){a.jd=1;face(a,a.jr,dt);}}if(!a.down)a.loop("idle",1);a.upd(dt);}
  if(SC.from==="off")for(k in bld){a=bld[k];if(!a||!a.o)continue;rubble(a);if(a.brk)a.mx.update(dt);else rubUpd(a,dt);}
  else WR.forEach(function(w){w.mx.update(dt);});
  fireUpd(dt);corpses(dt);heroSync(dt);gateSync(dt);if(SC.from!=="off")offSoon(dt);
}
function sync(dt){
  var i,k,seen,a,m;if(!S)return;swn=0;if(SC){sceneSync(dt);return;}
  var off=S.ph==="plan"||S.ph==="off"||S.ph==="over"&&S.why==="off";
  if(DEF.visible===off){DEF.visible=!off;OFF.visible=off;clearAll();}
  if(TIME-(V.skT||0)>4||TIME<(V.skT||0)){V.skT=TIME;skelSweep();}
  if(LASTPH!==S.ph){if(S.ph==="place"){for(k in MA)drop(MA,k);corpse.forEach(function(c){DYN.remove(c.a.o);});corpse=[];unwreck();GF=[];gateReset();}LASTPH=S.ph;}
  if(!off&&landTo(SD.landNo(S.w)))gateReset();mistUpd(dt);if(!off)prepUpd(dt);
  if(off)buildOff(S);else for(i=1;i<3;i++)if(shutG[i])shutG[i].visible=SD.rnOf(S.w)<=i;
  /* 몹. 목록의 speed.move 는 모델 크기에서의 걷는 속도라 크게 그린 만큼(a.sc) 나눠야 딛는 발이 미끄러지지 않음(토끼는 뛰어다녀 그대로) */
  seen={};var cnt={};S.M.forEach(function(q){cnt[q.k]=(cnt[q.k]||0)+1;});
  S.M.forEach(function(q){seen[q.id]=1;a=MA[q.id];if(a)a.hq=q;if(!a){a=MA[q.id]=mk(mbn(q.k),q.x,q.z,cnt[q.k]>8);a.big=SD.MK[q.k].big;if(SD.MK[q.k].boss){a.boss=q.k;a.sc*=(SD.MK[q.k].sc||1)*(q.sm?.6:1);a.o.scale.setScalar(a.sc);a.ry=q.f||0;}if(q.el)elite(a);}
    slip(a,q,dt);if(q.hd_&&ANV&&ANV.id===q.id&&TIME-ANV.t<.2){a.o.position.set(ANV.x,ANV.y,ANV.z);a.onA=1;}else a.onA=0;if(a.onA||a.anS<1){a.anS=a.anS==null?1:a.anS;a.anS+=((a.onA?Math.min(1,1/(a.h*a.sc)):1)-a.anS)*Math.min(1,dt*7);if(!a.onA&&a.anS>.985)a.anS=1;a.o.scale.setScalar(a.sc*a.anS);}if(!a.onA)a.o.position.y=q.fly&&!(q.gr>0)?0:mndY(a.o.position.x,a.o.position.z);if(q.lf){var lf_=Math.min(1,q.lf.t/q.lf.T);a.o.position.x=q.x;a.o.position.z=q.z;a.o.position.y+=q.lf.h*Math.min(1,Math.sin(Math.min(1,lf_*1.15)*Math.PI)*1.25);if(q.lf.gb||q.lf.sp&&q.lf.sp[4])hung(a,q,lf_);a.lfz=1;a.o.rotation.z=Math.sin(TIME*9)*.22;}else if(a.lfz){a.lfz=0;a.hg=null;a.o.rotation.z=0;}face(a,q.f||0,dt);var walk=(q.ph==="walk"&&!q.bk||q.ph==="in")&&!(q.stn>0);
    var C_=a.mx?a.m.clips:{},ch=walk&&q.chg&&C_.charge;
    if(a.boss&&!(a.m&&a.m.hv)&&bossView(q,a,dt,walk)){}else if(!landed(q,a,dt)){var L_=a.m&&a.m.L.speed||{};a.loop(ch?"charge":walk?(a.torn&&C_.move_torn?"move_torn":"move"):"idle",walk&&a.m?clamp((SD.mbase(q.k)==="hare"?SD.MK[q.k].sp*(q.st>0?1-q.sl:1):SD.spd(q))/((ch?L_.charge:L_.move)||SD.MK[q.k].sp)/(SD.mbase(q.k)==="hare"?1:a.sc),.3,2.6):1);}
    /* 대장은 처음 멈춰 선 곳에서 한 번 포효(입김) */
    if(C_.roar&&!a.boss&&!walk&&!a.rd&&!(q.stn>0)&&a.mx){a.rd=1;a.rt=1.6;a.once("roar",null,2);V.onmatk&&V.onmatk(a.n,"roar");}
    if(a.rt>0){a.rt-=dt;if(a.rt<1.25&&a.rt>.35&&Math.random()<dt*26){a.sock("sock_mouth",tmp,.8,1);puff(tmp.x,tmp.y,tmp.z,Math.sin(a.ry)*4+rnd(1.4),rnd(.8),Math.cos(a.ry)*4+rnd(1.4),.35,1.3,.8,"#e4f3ff",.5);}}
    if(SD.mbase(q.k)==="gnome"&&a.ball)a.ball.scale.setScalar(1+((q.g||1)-1)*.6);   /* 다 가리지 않게 보이는 크기는 조금 덜 키움 */
    if(q.wrg&&q.bk&&Math.random()<dt*9)puff(q.x+rnd(.4),(a.h||1.4)*a.sc+.1,q.z,rnd(.5),1.3,0,.18,.3,.7,"#ffb59a",.75);
    if(q.st>0&&Math.random()<dt*2)puff(q.x+rnd(.6),.4,q.z+rnd(.6),0,.5,0,.16,.1,.8,"#b9a6ff",.7);
    if(q.chg)a.chF=1;if(q.chg&&walk&&fxOn())FS.rush(a,dt);else if(q.chg&&Math.random()<dt*14)puff(q.x,.15,q.z,rnd(1),.6,rnd(1),.3,.5,.6,"#ffffff",.6);
    inNet(q,a,dt);a.upd(dt);if(a.el)crown(a);if(a.boss&&!(a.m&&a.m.hv))bossLate(q,a,dt);if(SD.MK[q.k].n0)iceMob(q,a,dt);else if(SD.MK[q.k].w)gadget(q,a,dt);});
  for(k in MA)if(!seen[k])bury(k,MA);
  slUpd(dt);fireUpd(dt);netUpd(dt);ballUpd(dt);waveUpd(dt);menUpd(dt);bossRest(dt);if(SD.GLON)gloomHand(dt);hsUpd(dt);
  /* 타워 */
  padSync();decoSync();
  seen={};mndN=0;S.T.forEach(function(q){seen[q.id]=1;a=TA[q.id];var n=tnameT(q);if(!a){a=TA[q.id]=mk(n,q.x,q.z);a.ry=Math.PI;a.nn=n;a.tk=q.k;a.pop=1;}if(a.nn!==n){if((q.u||q.v)&&!a.up_){lift(a,"#ffd27a",5);a.up_=1;}if(!q.u&&!q.v)a.up_=0;a.nn=n;a.set(n);}if(a.gK!==gKey(q))grade(a,q,n);if(a.gB)a.gB.position.y=(a.h||1.8)+(a.m&&a.m.L.fly?a.m.L.fly*a.m.s:0)+.22;if(a.skT>0){a.skT-=dt;for(var sk_=0;sk_<2;sk_++)if(Math.random()<dt*34){var g_=Math.random()*6.28;puff(a.o.position.x+Math.sin(g_)*2,a.o.position.y+.3+Math.random()*2.6,a.o.position.z+Math.cos(g_)*2,-Math.sin(g_)*2.4,.5,-Math.cos(g_)*2.4,.2,.05,.75,"#ffc65a",.9);}}
    var rd_=SD.SPOT[q.sp].road,y=!rd_||q.k==="wal"?.25:0;if(q.k==="wal"&&rd_&&!q.go)mound(q.x,q.z);if(q.mg||q.mb&&!q.go){if((a.mgT=(a.mgT||0)-dt)<=0){a.mgT=.55;ring(q.x,q.z,1.5,.5,.6,"#7df0ff",.75,.3);}if(Math.random()<dt*9)puff(q.x+rnd(1.4),.3+Math.random()*1.4,q.z+rnd(1),0,.9,0,.12,.2,.8,"#c8f8ff",.8);}if(q.go){a.gy=Math.max(0,(a.gy==null?y:a.gy)-dt*1.5);a.gm=1;}else if(a.gm){a.gy=Math.min(y,a.gy+dt*1.5);if(a.gy>=y)a.gm=0;}else a.gy=y;a.o.position.set(q.x,a.gy,q.z);if(CP[q.id])coilAt(a,q,dt);if(SIDE[q.k]){a.o.position.x+=Math.cos(a.o.rotation.y)*SIDE[q.k];a.o.position.z-=Math.sin(a.o.rotation.y)*SIDE[q.k];}if(a.lp&&q.dn>0){a.lp=null;a.o.visible=true;}var ar_=airy(q),tg_=null;a.uv=q.v;if(ar_)tg_=airUpd(a,q,dt);else if(a.sk_!=null){a.sk_=null;a.o.rotation.x=a.o.rotation.z=0;if(a.wg&&a.wg.parent)a.wg.parent.remove(a.wg);a.wgB=null;}if(a.pop>0){a.pop=Math.max(0,a.pop-dt*4);var e=1-a.pop*a.pop*.5;a.o.scale.setScalar(a.sc*e);}
    var rf=TIME-(a.fT||-9)<.6;var gz=q.go||q.sw||q.af>0?q.f:tg_!=null?tg_:gaze(q,a);if(q.go)turn(a,gz,dt,1);else if(SD.TK[q.k].dev&&(!SD.TK[q.k].edge||a.m&&a.m.clips.reload))a.o.rotation.y=gz=watch(q);else if(a.pop>.95&&S.ph==="place"){a.ry=gz;face(a,gz,dt);}else if(!(q.dn>0)&&!(q.zz>0))turn(a,gz,dt,rf||q.sw);if(a.ey){var s_=q._s||SD.sOf(S,q);a.lk=S.ph==="def"?near(a,S.M,s_.R*1.6,function(m){return m.fly?s_.air:s_.gnd!==0;}):null;}
    if(ar_&&(q.go||tg_!=null||a.lp&&a.m&&a.m.L.fly)&&!(q.dn>0)){if(q.go)a.one=Math.min(a.one,.05);a.loop(a.m&&a.m.L.fly?"move":"idle",1);}else if(q.go){a.one=Math.min(a.one,.05);a.loop("move",a.m&&(a.m.L.speed||{}).move?clamp(SD.RUN[q.k]/(a.m.L.speed.move*a.sc),.5,2.9):1.6);if(Math.random()<dt*9)puff(q.x+rnd(.3),.12,q.z+rnd(.3),rnd(.4),.5,rnd(.4),.24,.3,.55,"#ffffff",.6);}else a.loop(rf&&(a.rap||q.k==="flame")?"fire":a.dst&&!(q.op>0)&&a.m&&a.m.clips["idle_d"+a.dst]?"idle_d"+a.dst:q.op>0&&a.m&&a.m.clips.idle_open?a.dst===2?"idle_open_d":"idle_open":a.hd>TIME&&a.mx&&a.m.clips.hold?"hold":"idle",rf&&a.rap||1);if(SD.TK[q.k].dev)devMove(a,q,dt,gz);inStep(a);if(S.ph==="def"&&!(q.dn>0)&&!q.go)early(a,q,S.M,dt);if(a.lp)ST_.pose(a,dt);if(ar_)airRing(a,q);
    if(SD.isWall(q.k)&&a.mx&&q.mh&&!(q.dn>0))worn(a,S.ph==="def"?q.hp/q.mh:q.k==="log"?q.hp/q.mh:1);
    if(q.dn>0){if(!a.down){if(a.mx&&a.m.clips["break"]&&SD.isWall(q.k)){a.one=0;a.go("break",1,false,.05);a.down=true;}else a.fell();}}else if(a.down){a.dst=0;a.rise();}var ud_=q.zz>0?dt*(/ice|snow/.test(q.zk)?0:.3):q.lz>0?dt*.7:dt;a.upd(ud_);if(a.op)operate(a,ud_);});
  for(k in TA)if(!seen[k]){if(DVM[TA[k].n]||/_on$/.test(TA[k].n))wreck(k);else drop(TA,k);}
  WR.forEach(function(w){w.mx.update(dt);});
  /* 오펜스 */
  seen={};if(off&&S.off){if(S.ph==="off")spread(S.off.U,dt);var LN_=S.ph==="plan"?lineUp(S.off.U):null;S.off.U.forEach(function(q,j){var x=q.x,z=q.z,a_=UA[q.id];if(S.ph==="off"&&a_&&a_.ox!=null){x+=a_.ox;z+=a_.oz;}if(LN_){x=LN_[j][0]+(q.g?.5:0);z=LN_[j][1];}
      seen[q.id]=1;a=UA[q.id];var n=tname2(q);if(!a){a=UA[q.id]=mk(n,x,z);a.ry=Math.PI;a.nn=n;if(q.hp<=0){a.fell();a.fall=1;}}if(a.nn!==n){a.nn=n;a.set(n);}if(a.gK!==q.v&&q.k!=="loon"){grade(a,q,n);a.pop=0;}if(a.gB)a.gB.position.y=(a.h||1.8)+(a.m&&a.m.L.fly?a.m.L.fly*a.m.s:0)+.22;
      if(q.hp>0){if(a.down){a.rise();a.o.position.set(x,0,z);if(a.gB)a.gB.visible=true;if(a.gR)a.gR.visible=true;}if(a.lb){a.o.position.x=a.lb[0];a.o.position.z=a.lb[1];a.lb=null;}lerpTo(a,x,z,dt);var rf=TIME-(a.fT||-9)<.6;face(a,S.ph==="plan"?Math.PI*.9:q.f||0,dt);if(!(airy(q)&&a.m&&a.m.L.fly))a.loop(q.mv&&S.ph==="off"?"move":rf&&a.rap?"fire":"idle",q.mv&&a.m&&(a.m.L.speed||{}).move?clamp((q.k==="loon"?1.7:q.k==="wal"?2.3:2)*(q.ch?1-SD.BK.beacon.sl:1)*(q.jg?SD.JOG:1)/(a.m.L.speed.move*a.sc),.5,2.9):1);inStep(a);if(a.ey)a.lk=S.ph==="off"?near(a,S.off.B.concat(S.off.G),16):null;if(S.ph==="off"&&!q.mv)early(a,q,S.off.B.concat(S.off.G),dt);}
      else if(!a.down)a.fell();
      if(q.hp<=0&&a.gB){a.gB.visible=false;if(a.gR)a.gR.visible=false;}
      /* 쓰러지면 눈이 쌓이며 몸을 살짝 받침: 놓친 무기가 발보다 0.25 아래에 눕게 만들어져 있어 평지에서는 묻힘 */
      a.mh=q.hp>0||q.k==="loon"?0:Math.min(1,(a.mh||0)+dt*2.2);var mh_=a.mh*a.mh*(3-2*a.mh);if(a.mh>0)mound(a.o.position.x,a.o.position.z,mh_);a.o.position.y=.25*mh_;if(q.k==="loon")loonUpd(a,q,dt);else if(airy(q)){/* 나는 유닛은 늘 날갯짓 하나만: 위에서 서 있는 동작을 먼저 부르면 매 장 날갯짓이 아무 데서나 다시 시작해 파닥거림 */if(a.m&&a.m.L.fly&&!a.down)a.loop("move",1);a.uv=q.v;airUpd(a,{x:a.o.position.x,z:a.o.position.z,sp:j,go:q.mv&&S.ph==="off"?1:0,dn:q.hp>0?0:1},dt);airRing(a,a.o.position.clone());}if(a.lp){if(q.hp<=0){a.lp=null;a.o.visible=true;if(a.bl)a.bl.visible=true;}else{a.lb=[a.o.position.x,a.o.position.z];ST_.pose(a,dt);}}a.upd(dt);});
    S.off.G.forEach(function(q){seen[q.id]=1;a=GA[q.id];if(!a)a=GA[q.id]=mk("mb_"+q.k,q.x,q.z);a.hq=q;lerpTo(a,q.x,q.z,dt);face(a,q.f||0,dt);if(!landed(q,a,dt))a.loop(q.mv?"move":"idle",q.mv&&a.m&&(a.m.L.speed||{}).move?clamp(SD.MK[q.k].sp*(q.st>0?1-q.sl:1)/a.m.L.speed.move/a.sc,.3,2.6):1);a.upd(dt);});
    S.off.B.forEach(function(b){a=bld[b.id];if(!a)return;a.o.rotation.y=a.mx?a.yw:0;if(b.hp<=0){rubble(a);if(a.brk&&a.m.hv)HV.move(a,dt);else if(a.brk){a.mx.update(dt);aimB(a,b,dt);}else rubUpd(a,dt);if(Math.random()<dt*2.2)fireAt(b.x,.4,b.z,SD.BK[b.k].rad*.7,1);return;}
      var f=b.hp/b.mh;if(a.mx){a.upd(dt);aimB(a,b,dt);if(b.k==="beacon"&&S.ph==="off"&&!(b.stn>0)&&(a.bt=(a.bt||0)+dt)>4){a.bt=0;a.once("attack",null,2);V.onbld&&V.onbld(a.n,"attack");if(fxOn()){var bh=(a.m.L.hit||{}).attack;Q.push([(Array.isArray(bh)?bh[0]:bh)||.5,(function(a){return function(){if(!a.dead&&!a.brk)FS.chill(a,SD.BK.beacon.r*SD.C);};})(a)]);}}}else if(a.pl){a.wob=Math.max(0,a.wob-dt*2.5);a.sq=Math.max(0,a.sq-dt*5);a.pl.rotation.z=(f<.34?.07:f<.67?.03:0)*(b.x>0?-1:1)+Math.sin(a.sq*20)*a.sq*.02;a.pl.scale.y=a.h*(1+Math.sin(a.wob*Math.PI)*.05);var g=b.stn>0?.62:1;a.pl.material.color.setRGB(g,g,g*1.05);}
      if(fxOn()&&S.ph==="off"){if(a.hpv!=null&&b.hp>a.hpv+.5&&TIME-(a.mnT||-9)>1.9){a.mnT=TIME;FS.mend(a,SD.BK[b.k].rad);}a.hpv=b.hp;}
      if(a.mx)worn(a,f);
      if(f<.67&&Math.random()<dt*(f<.34?2.6:1.1))fireAt(b.x,a.h*.45,b.z,SD.BK[b.k].rad*.5,1);
      if(b.stn>0&&Math.random()<dt*3)puff(b.x+rnd(1.6),a.h*.8,b.z+rnd(1),0,-.6,0,.16,0,1.2,"#ffffff",.9);});}
  for(k in UA)if(!seen[k])drop(UA,k);for(k in GA)if(!seen[k])bury(k,GA);
  /* 쓰러진 몹 */
  corpses(dt);
  heroSync(dt);gateSync(dt);
  for(k=mndN;k<MND.length;k++)MND[k].visible=false;
}
/* ───────── 주인공 온기 기술 ─────────
   큰 눈덩이와 눈사태 포는 덩이가 날아가고, 별똥은 위에서 떨어지고, 회오리와 얼음 정원은 바닥에 남음 */
var HF=[],GD={};
function hsBall(r){var m=MD.tw_roll_ball,o;if(m&&m.g)o=m.g.clone();else{model("tw_roll_ball");o=zMesh("snow").clone();}o.scale.setScalar(r);DYN.add(o);return o;}
function hsFly(e){
  var c={ball:"#ffb24a",sling:"#ffe08a",glaive:"#8ff6ff",blaster:"#ffb24a",staff:"#a8f0ff"}[e.k],T0=e.w+e.fl;ring(e.x,e.z,e.r*.96,e.r,T0,c,.9,.1);
  if(e.k==="ball"||e.k==="blaster")HF.push({k:"b",t:-e.w,T:e.fl,x:e.x,z:e.z,R:e.r,r:e.k==="ball"?1.25:.7});
  else if(e.k==="sling")for(var i=0;i<6;i++)HF.push({k:"s",t:-(T0-.45)-i*.12,T:.45,x:e.x,z:e.z,R:e.r,i:i});
  else if(e.k==="staff")Q.push([T0,function(){for(var i=0;i<13;i++){var g=i*2.4,d=Math.sqrt(i/13)*e.r*.92,h=.7+Math.random()*.9;HF.push({k:"i",t:-i*.018,T:2.1,x:e.x+Math.cos(g)*d,z:e.z+Math.sin(g)*d,h:h,g:g});}ring(e.x,e.z,.4,e.r,.6,"#c8f4ff",.8);if(fxOn())FX.mark("ripple",e.x,e.z,e.r*2.1,Math.random()*6.28,2.2,{a:.8,c:"#f2fdff",s:"#7fc4f4"});}]);
}
function hsUpd(dt){
  for(var i=HF.length-1;i>=0;i--){var f=HF[i],u,o;f.t+=dt;if(f.t<0)continue;u=Math.min(1,f.t/f.T);
    if(!f.o){if(f.k==="b"){if(heroA){heroA.o.getWorldPosition(tmp);f.x0=tmp.x;f.z0=tmp.z;}else{f.x0=f.x;f.z0=f.z;}f.o=hsBall(f.r*.35);}
      else{f.o=new T.Mesh(f.k==="s"?(zG.o=zG.o||starG()):(zG.c=zG.c||new T.ConeGeometry(.3,1,5)),f.k==="s"?(zG.sm=zG.sm||new T.MeshBasicMaterial({color:"#ffe9a8"})):(zG.cm=zG.cm||new T.MeshPhongMaterial({color:"#9fdcff",specular:"#ffffff",shininess:70,transparent:true,opacity:.86,flatShading:true})));DYN.add(f.o);if(f.k==="s"){var g=f.i*2.4,q=f.i?.55*f.R:0;f.dx=Math.cos(g)*q;f.dz=Math.sin(g)*q;}else f.o.rotation.set(Math.cos(f.g)*.28,f.g,-Math.sin(f.g)*.28);}}
    o=f.o;
    if(f.k==="b"){o.scale.setScalar(f.r*(.35+.65*Math.min(1,u*2.2)));o.position.set(f.x0+(f.x-f.x0)*u,1.9*(1-u)+f.r*.4*u+Math.sin(u*Math.PI)*3.4,f.z0+(f.z-f.z0)*u);o.rotation.x+=dt*7;o.rotation.z+=dt*3;if(Math.random()<dt*40)puff(o.position.x,o.position.y,o.position.z,rnd(.6),.3,rnd(.6),.4,.3,.6,"#ffffff",.8);}
    else if(f.k==="s"){var y=9*(1-u*u)+.3;o.scale.setScalar(1.7);o.position.set(f.x+f.dx-(1-u)*2.2,y,f.z+f.dz-(1-u)*1.4);o.quaternion.copy(cam.quaternion);o.rotateZ(f.t*6);if(Math.random()<dt*50)puff(o.position.x,o.position.y,o.position.z,.8,2,.5,.22,.05,.35,"#ffe9b8",.8,0);}
    else{var e=f.t<.22?f.t/.22:f.t>f.T-.3?Math.max(0,(f.T-f.t)/.3):1;e=e*(2-e);o.scale.set(e,f.h*e+.01,e);o.position.set(f.x,f.h*e*.42,f.z);}
    if(u>=1){DYN.remove(o);if(f.k==="b"){burst(f.x,.5,f.z,30,"#ffffff",5,.55,1,-6,.95);if(fxOn())FX.mark("splat",f.x,f.z,f.R*1.9,Math.random()*6.28,3,{a:.8,c:"#ffffff",s:"#c9d8f6"});}else if(f.k==="s")burst(o.position.x,.4,o.position.z,8,"#ffe9b8",2.6,.2,.5,-4);else burst(f.x,.4,f.z,3,"#cdeeff",1.6,.2,.6,-5);HF.splice(i,1);}}
  /* 회오리: 바닥에서 위로 넓어지며 도는 눈 띠 */
  if(S)S.Z.forEach(function(z){if(z.k!=="spin")return;var a=Math.min(1,(z.m-z.t)*4)*Math.min(1,z.t*3);for(var l=0;l<6;l++){var y=.2+l*.5,r=z.r*(.42+l*.1),g0=TIME*(6.5-l*.35)+l*1.1;for(var j=0;j<7;j++){var g=g0+j*.36,n=g+.36;rib(z.x+Math.cos(g)*r,y+j*.03,z.z+Math.sin(g)*r,z.x+Math.cos(n)*r,y+j*.03+.03,z.z+Math.sin(n)*r,.26*(1-j*.1),l%2?"#ffffff":"#bfeaff",a*(.75-j*.09),0);}}
    if(Math.random()<dt*50){var q=Math.random()*6.28;puff(z.x+Math.cos(q)*z.r*.9,.2,z.z+Math.sin(q)*z.r*.9,-Math.sin(q)*4,1.6,Math.cos(q)*4,.35,.1,.7,"#ffffff",.8,0);}});
}
/* ───────── 변종 몹의 소품 ───────── 완성 소품(pr_shield, pr_board, pr_lamp)이 있으면 그것, 없으면 간단히 만든 것 */
var GADN={shimp:"pr_shield",share:"pr_board",lgnome:"pr_lamp_back"};
function gadMake(k){var g=new T.Group(),n=GADN[k],m,i;
  function box(c,x,y,z,px,py,pz){var b=new T.Mesh(new T.BoxGeometry(x,y,z),new T.MeshLambertMaterial({color:c}));b.position.set(px,py,pz);b.castShadow=!SOFT;g.add(b);return b;}
  if(MD[n]&&MD[n].g){m=MD[n].g.clone();g.add(m);g.real=1;g.traverse(function(q){if(k==="lgnome"&&q.isMesh)(Array.isArray(q.material)?q.material:[q.material]).forEach(function(t){if(/light|glow|glass|flame/i.test(t.name)){q.material=t.clone();g.fl=q;}});});return g;}
  if(has(n))return null;
  if(k==="shimp"){for(i=0;i<4;i++)box(i%2?"#a5673a":"#8f552e",.17,.74-Math.abs(i-1.5)*.1,.05,(i-1.5)*.175,0,0);box("#5d6f9c",.72,.07,.08,0,.18,.01);box("#5d6f9c",.72,.07,.08,0,-.18,.01);m=new T.Mesh(new T.SphereGeometry(.09,10,8),new T.MeshLambertMaterial({color:"#c9d6f2"}));m.position.z=.05;g.add(m);}
  if(k==="share"){[-.13,.13].forEach(function(x){box("#a5673a",.12,.035,.72,x,0,0);var t=box("#8f552e",.12,.035,.18,x,.045,.42);t.rotation.x=-.6;});box("#5d6f9c",.42,.04,.07,0,.03,.14);box("#5d6f9c",.42,.04,.07,0,.03,-.16);}
  if(k==="lgnome"){box("#6a4a34",.05,1.5,.05,0,-.35,-.1);box("#6a4a34",.05,.05,.34,0,.4,.05);box("#4a5680",.2,.05,.2,0,.3,.2);box("#4a5680",.2,.05,.2,0,.02,.2);m=new T.Mesh(new T.CylinderGeometry(.075,.085,.22,8),new T.MeshBasicMaterial({color:"#ffcf70"}));m.position.set(0,.16,.2);g.add(m);g.fl=m;}
  return g;}
function gadget(q,a,dt){
  var k=q.k,g=a.gad,p=a.o.position;if(k==="twin"){if(q.tw&&!a.twd){a.twd=1;a.sc*=.66;a.o.scale.setScalar(a.sc);burst(p.x,1,p.z,12,"#cfe8ff",2.4,.3,.7,-1,.85);}return;}
  if(!g){g=a.gad=gadMake(k);if(!g){model(GADN[k]);return;}
    if(g.real){var U=a.m&&a.m.s||1;if(k==="lgnome"){var ch=a.b.getObjectByName("chest"),r0=a.m.g.getObjectByName("chest");if(!ch){a.gad=null;return;}var qr=new T.Quaternion(),qs=new T.Vector3(),qg=new T.Quaternion();a.m.g.updateMatrixWorld(true);r0.getWorldQuaternion(qr);r0.getWorldScale(qs);a.m.g.getWorldQuaternion(qg);g.quaternion.copy(qr.invert().multiply(qg));g.scale.setScalar(1/qs.x);ch.add(g);}
      else{a.o.add(g);g.scale.setScalar(U);if(k==="share"){g.position.y=.08*U;a.b.position.y+=.08*U;}}g.y0=g.position.y;g.z0=g.position.z;}
    else a.o.add(g);
    if(g.real){}else if(k==="shimp"){g.position.set(0,a.h*.42,.46);g.scale.setScalar(a.h*.62);}else if(k==="share"){g.position.set(0,.03,0);g.scale.setScalar(a.h*1.25);}else{g.position.set(-a.h*.36,a.h*.72,.1);g.scale.setScalar(a.h*.75);}g.y0=g.position.y;g.z0=g.position.z;}
  if(g.kick>0){g.kick=Math.max(0,g.kick-dt*5);}var w=TIME*7+(p.x+p.z);
  if(k==="shimp"&&g.real){var hd=a.hdL||(a.hdL=a.b.getObjectByName("handL"));if(hd){
    /* 방패 든 팔은 달릴 때 뒤로 흔들지 않고 앞에 내민 자세로 듦 */
    var AR=a.arL||(a.arL=["uarmL","farmL","handL"].map(function(n){return a.b.getObjectByName(n);}).filter(Boolean));hd.getWorldPosition(tmp);a.o.worldToLocal(tmp);
    if(!(a.arZ>=tmp.z)){a.arZ=tmp.z;a.arQ=AR.map(function(b){return b.quaternion.clone();});}else AR.forEach(function(b,i){b.quaternion.slerp(a.arQ[i],.88);});AR[0].updateWorldMatrix(true,true);
    hd.getWorldPosition(tmp);a.o.worldToLocal(tmp);g.position.copy(tmp);g.position.z+=.06-.12*(g.kick||0);g.rotation.set(-.1-.2*(g.kick||0),.12,Math.sin(w)*.04);}}
  else if(k==="shimp"){g.position.y=g.y0+Math.sin(w)*.025;g.position.z=g.z0-.12*(g.kick||0);g.rotation.x=-.12-.2*(g.kick||0);}
  else if(k==="lgnome"){if(!g.real)g.rotation.z=Math.sin(w*.35)*.05;var on=!(q.lo>=3);if(g.fl)g.fl.material.color.set(on?"#ffcf70":"#59617c");if(on){if(Math.random()<dt*3)puff(p.x+rnd(1),a.h*a.sc*.8,p.z+rnd(1),0,.5,0,.14,.05,.9,"#ffd890",.7,0);}}
}
/* ───────── 보스 ─────────
   완성 모델이 아직 없는 보스는 바탕 몹을 크게 그림. 예고는 바닥 표시(bossMarks) + 몸동작 + 소리로 함께 알림 */
function mbn(k){var n="mb_"+k;return has(n)?n:"mb_"+SD.mbase(k);}
function hold1(a,c,sp,at){if(a.bk_===c)return;a.bk_=c;a.one=0;a.pri=0;a.go(c,sp||1,false,.14,at||0);a.one=99;a.pri=9;a.oc=c;}
function free1(a){if(!a.bk_)return;a.bk_="";a.one=.01;a.pri=0;}
/* 참이면 이 보스의 동작은 여기서 정함 */
/* 칼리베아: 동작의 때가 규칙과 같음(쇳물 1.6초에 국자를 떠남, 망치 1.3초에 모루를 침, 벼리기 4초에 세 번, 놓치기 4초).
   모루는 몸에 달려 있어 벼리는 몹을 그 위에 올림. 내려친 뒤에는 잠깐 마무리 동작을 보인 다음 걸음 */
var ANV=null,ANT=[1,2.1,3.2];
function anvAt(a,v){var f=a.ry;return v.set(a.o.position.x+Math.sin(f)*.52*a.k_,.99*a.k_,a.o.position.z+Math.cos(f)*.52*a.k_);}
function chalView(q,a,dt){
  var s=q.cs,i,n;a.k_=a.o.scale.x*a.m.s;
  if(q.opn>0){hold1(a,"drop",a.m.clips.drop.duration/Math.max(.5,a.op0||q.opn));return true;}
  if(s&&/^(forge|pour|smash)$/.test(s.k)){hold1(a,s.k,1,s.t);a.chT=0;anvAt(a,tmp2);
    if(s.k==="forge"){ANV={id:s.to,x:tmp2.x,y:tmp2.y,z:tmp2.z,t:TIME};for(n=0,i=0;i<3;i++)if(s.t>=ANT[i])n=i+1;if(n>(a.fgk||0)){burst(tmp2.x,tmp2.y+.15,tmp2.z,n>2?12:7,"#ffd9a0",2.6,.13,.45,-6);V.onboss&&V.onboss("anvil");}a.fgk=n;}
    else if(s.k==="pour"&&s.t>.5&&Math.random()<dt*16){a.sock("sock_ladle",tmp,.7,1);puff(tmp.x+rnd(.3),tmp.y+.1,tmp.z+rnd(.3),0,.7,0,.22,.12,.7,"#ffa050",.65,-1);}
    return true;}
  a.fgk=0;if(a.bk_&&/^(pour|smash)$/.test(a.bk_)&&(a.chT+=dt)<(a.bk_==="pour"?.85:.45))return true;
  if(a.bk_)free1(a);return false;
}
function bossView(q,a,dt,walk){
  if(q.k==="gloom"||q.k==="ghand")return gloomView(q,a,dt);if(q.co)coilPull(q);if(SD.GNP[q.k]){if(q.k==="weas"&&a.mx&&a.m.clips.crash)return weasView(q,a,dt,walk);if(q.k==="weas"){var al_=q.gr>0?0:1.6+1.35*(q.hi||0);a.alt=(a.alt==null?al_:a.alt)+(al_-(a.alt==null?al_:a.alt))*Math.min(1,dt*(q.gr>0?4:1.6));a.o.position.y+=a.alt+(q.gr>0?0:Math.sin(TIME*1.7)*.18);}if(!a.mx)return gloomView(q,a,dt);if(q.k==="beet"&&a.m.clips.flipped)return beetView(q,a,dt);}
  if(!a.mx)return false;var c=a.m.clips,s=q.cs,o=q.opn>0;if(q.k==="chal"&&c.forge)return chalView(q,a,dt);
  if(q.dash){free1(a);a.loop(c.charge?"charge":"move",c.charge?clamp(9.5/(((a.m.L.speed||{}).charge||4.5)*a.sc),.6,1.6):1.5);if(fxOn())FS.rush(a,dt);if(Math.random()<dt*30)puff(q.x+rnd(1.2),.2,q.z+rnd(1.2),rnd(1.4),1,rnd(1.4),.45,.8,.8,"#ffffff",.7);return true;}
  /* 감았던 칼은 풀린 뒤 되감는 동작(5.8초부터)을 마저 함 */
  if(q.k==="bking"&&c.coil&&!q.co&&a.coW){a.coW=0;if(q.rs>0&&!s&&!o){a.bk_="";hold1(a,"coil",clamp(1.2/q.rs,.7,1.6),5.8);a.coR=1;}}if(q.co)a.coW=1;if(a.coR){if(q.rs>0&&!s&&!o)return true;a.coR=0;}
  if(q.co){if(c.coil)hold1(a,"coil",1,1.8+q.co.T-q.co.t);else hold1(a,"attack2",.3,.5);return true;}
  if(o){if(q.k==="bowl"){if(!(q.gr>0)){if(a.bk_!=="o"){a.bk_="o";a.one=0;a.once("hit",null,3);}a.loop("idle",.6);return true;}free1(a);return false;}
    var w=q.k==="bram"&&c.stuck?"stuck":q.k==="bgol"&&c.kneel?"kneel":q.k==="bking"&&c.kneel?"kneel":q.k==="moth"&&c.stagger?"stagger":"";if(q.k==="bking"&&a.opW==="whip"&&c.whip){hold1(a,"whip",1,2.1+(a.op0||q.opn)-q.opn);return true;}
    if(w)hold1(a,w,clamp(c[w].duration/Math.max(.5,a.op0||q.opn),.5,1.6));else{if(a.bk_!=="o"){a.bk_="o";a.one=0;a.once("hit",null,3);}a.loop("idle",.5);}return true;}
  if(s){
    if(s.k==="paw"){if(c.scrape)hold1(a,"scrape",c.scrape.duration/s.T,s.t);else a.loop("idle");
      if(s.t%.55<dt)burst(q.x-Math.sin(q.f)*.6,.2,q.z-Math.cos(q.f)*.6,7,"#ffffff",2.4,.34,.6,-4,.85);return true;}
    if(s.k==="lift"){var l=c.slam?"slam":"attack2";if(c.slam)hold1(a,"slam",1,s.t);else hold1(a,l,.85/s.T,s.t*.85/s.T);return true;}
    if(s.k==="breath"){a.loop("idle",.7);if(Math.random()<dt*22){a.sock("sock_mouth",tmp,.8,1);var g=Math.random()*6.28,r=2.4+Math.random()*1.4,x=Math.cos(g)*r,y=rnd(1.6),z=Math.sin(g)*r;puff(tmp.x+x,tmp.y+y,tmp.z+z,-x*1.5,-y*1.5,-z*1.5,.2,-.1,.62,"#dff2ff",.8,0);}return true;}
    if(s.k==="ball"){if(c.lift)hold1(a,"lift",1,s.t);else hold1(a,"attack2",.62/s.T,s.t*.62/s.T);return true;}
    if(s.k==="whip"||s.k==="coil"){if(c[s.k])hold1(a,s.k,1,s.t);else hold1(a,"attack2",.6/s.T,s.t*.6/s.T);return true;}
    if(s.k==="bell"){a.loop("idle",1.3);return true;}
    if(s.k==="harp"){if(c.play)hold1(a,"play",c.play.duration/s.T,s.t);else a.loop("idle");harpNote(q,a,s,dt);return true;}
  }
  if(a.bk_&&!/slam|lift/.test(a.bk_)&&!(a.thr>0))free1(a);if(/slam|lift/.test(a.bk_)&&(a.slT0=(a.slT0||0)+dt)>.9){a.slT0=0;free1(a);}
  if(a.thr>0){a.thr-=dt;return true;}
  return false;
}
/* 벤타리스: 모델이 이미 떠 있는 높이라 줄이 끊길수록 내려앉힘. 떨어지면 crash → grounded → rise, 바람길은 tilt → swing(놓는 순간이 규칙의 끝) */
function hideB(b){if(!b||b.cut_)return;b.cut_=1;b.updateMatrix=function(){this.scale.setScalar(.0001);T.Object3D.prototype.updateMatrix.call(this);};}
function weasView(q,a,dt,walk){
  var c=a.m.clips,s=q.cs,dn=q.gr>0&&(q.gr<900||q.opn>0),low=q.gr>=900?1:1-Math.min(1,(q.hi==null?3:q.hi)/3),y=dn?0:-1.45*low*a.sc,r;
  if(a.wB!==a.b){a.wB=a.b;["rp00","rp10","rp20"].forEach(function(n){hideB(a.b.getObjectByName(n));});}   /* 모델의 짧은 줄은 숨기고 얼레꾼까지 이어지는 줄을 그림(genView) */
  a.alt=a.alt==null?y:a.alt+(y-a.alt)*Math.min(1,dt*(dn?6:1.6));a.o.position.y+=a.alt+(dn?0:Math.sin(TIME*1.7)*.12);
  if(dn){r=q.gr<900?q.gr:q.opn;if(!a.wG){a.wG=1;a.wT=0;a.swT=0;}var t0=a.wT;a.wT+=dt;
    if(t0<.8&&a.wT>=.8){var p=a.o.position;burst(p.x,.4,p.z,SOFT?14:34,"#ffffff",4.6,.5,1,-5,.9);boomKick(p.x,p.z,2.6);V.onboss&&V.onboss("hit_slam");}
    if(a.wT<c.crash.duration)hold1(a,"crash",1,a.wT);else if(r<c.rise.duration)hold1(a,"rise",1,c.rise.duration-r);else{if(a.bk_)free1(a);a.loop("grounded",1);}
    return true;}
  if(a.wG){a.wG=0;free1(a);}
  if(s&&s.k==="wind"){var h=(a.m.L.hit||{}).swing||.3,e=s.t-(s.T-h);if(e<0)hold1(a,"tilt",c.tilt.duration/(s.T-h),s.t*c.tilt.duration/(s.T-h));else if(a.bk_!=="swing"){hold1(a,"swing",1,e);a.swT=c.swing.duration-e;}}
  else if(!(a.swT>0))free1(a);
  if(a.swT>0)a.swT-=dt;if(!a.bk_)a.loop(walk?"move":"idle",1);
  return true;}
/* 스카라곤: 쟁기를 박고 뒷발로 굴러 새 길을 뚫음(dig, 규칙의 3초와 같음), 벽을 3초 동안 밂(push), 몰아 맞으면 뒤집혀(flip → flipped → rise) 6초 동안 배를 보임.
   등에 쌓인 눈은 걸을 때 조금씩, 쟁기질할 때 많이 쏟아지고, 뒤집힐 때 한꺼번에 떨어짐 */
function beetSnow(a,n,dt){var x=-Math.sin(a.ry),z=-Math.cos(a.ry);if(SOFT)n*=.5;
  if(Math.random()<n*dt){a.sock("sock_snow",tmp,.75,-.5);puff(tmp.x+rnd(1.8),tmp.y+.2,tmp.z+rnd(1.8),x*2.2+rnd(1.8),1.1,z*2.2+rnd(1.8),.34+Math.random()*.3,.3,1.1,"#ffffff",.95,-9);}}
function beetView(q,a,dt){
  var c=a.m.clips,s=q.cs,p=a.o.position,x=-Math.sin(a.ry),z=-Math.cos(a.ry);p.x+=x*1.1;p.z+=z*1.1;   /* 쟁기가 몸에서 멀리 나와 있어, 벽에 쟁기가 닿은 채 밀게 몸을 조금 뒤에 그림 */
  if(q.opn>0){var u=Math.max(0,(a.op0||q.opn)-q.opn),v=a.flT==null?-1:a.flT;a.flT=u;
    if(u<c.flip.duration-.03)hold1(a,"flip",1,u);else if(q.opn<c.rise.duration)hold1(a,"rise",1,c.rise.duration-q.opn);else{free1(a);a.loop("flipped",1);}
    if(v<.35&&u>=.35){a.sock("sock_snow",tmp,.75,-.5);burst(tmp.x,tmp.y,tmp.z,SOFT?16:46,"#ffffff",4.4,.55,1.2,-8,.95);}
    var L=c.rise.duration-q.opn;if(v<.98&&u>=.98||L>=1.22&&L-dt<1.22){burst(p.x,.3,p.z,SOFT?14:36,"#ffffff",5,.5,1,-6,.92);boomKick(p.x,p.z,2.6);V.onboss&&V.onboss("hit_slam");}
    return true;}
  a.flT=null;
  if(s&&s.k==="plow"){hold1(a,"dig",c.dig.duration/s.T,s.t*c.dig.duration/s.T);var e=s.t/s.T*3;
    if(e>.44&&e-dt<=.46&&!a.dgB){a.dgB=1;a.sock("sock_plow",tmp,.1,2);burst(tmp.x,.3,tmp.z,SOFT?10:26,"#ffffff",3.6,.42,.8,-6,.92);boomKick(tmp.x,tmp.z,1.4);}
    if(e>.5&&e<2.6){beetSnow(a,42,dt);["sock_dig_L","sock_dig_R"].forEach(function(n){if(Math.random()<dt*(SOFT?12:26)){a.sock(n,tmp,.1,-1.6);puff(tmp.x+rnd(.4),.2,tmp.z+rnd(.4),x*(4+Math.random()*3)+rnd(1.6),2.2+Math.random()*2,z*(4+Math.random()*3)+rnd(1.6),.34,.35,.8,"#ffffff",.95,-9);}});}
    return true;}
  a.dgB=0;if(a.bk_)free1(a);
  if(q.psh>0){a.loop("push",1);beetSnow(a,9,dt);["sock_plow_L","sock_plow_R"].forEach(function(n){if(Math.random()<dt*(SOFT?5:12)){a.sock(n,tmp,.05,2);puff(tmp.x+rnd(.5),.15,tmp.z+rnd(.5),rnd(2),1.4,rnd(2),.32,.4,.7,"#ffffff",.9,-6);}});return true;}
  if(a.base==="move")beetSnow(a,4,dt);
  return false;}
/* 최종 보스. 동작이 든 모델이 오기 전까지는 몸을 기울이고 들썩여 뜻을 보임 */
function gloomView(q,a,dt){
  if(q.k==="ghand"){handMob(q,a);return true;}
  if(q.k==="gloom")return gloomBody(q,a,dt);
  return gloomLean(q,a,dt);}
/* 녹타리스: 1페이즈는 mb_gloom, 변신(m.tf)의 2.2초부터는 mb_gloom2. 동작의 시각은 규칙의 시각과 같음(마왕-설계표.md) */
var GLT={cut:"cut",beck:"beck",winter:"winter",palm:"slam",step:"step"},GLM=["mask_smile","mask_angry","mask_weep"];
function gloomBody(q,a,dt){
  var e=q.tf>0?SD.GL.tf-q.tf:-1,n=q.p2&&!q.kn&&(e<0||e>=2.2)?"mb_gloom2":"mb_gloom",p=a.o.position,i;
  if((a.nk_||"mb_gloom")!==n){if(e>=0)husk(a);a.nk_=n;a.bk_="";a.one=0;a.gHd=0;a.set(n);}
  if(e>=0){var g=Math.random()*6.28,d=1.2+Math.random()*2.6;if(Math.random()<dt*(SOFT?14:30))puff(p.x+Math.sin(g)*d,.4+Math.random()*5,p.z+Math.cos(g)*d,-Math.sin(g)*.8,.3,-Math.cos(g)*.8,.42,.12,1.1,"#39438c",.4,0);
    if(!a.mx)return true;
    var c0=a.m.clips;if(e<2.2&&c0.shed){hold1(a,"shed",1,e);a.unB=a.unB&&a.unO===a.b?a.unB:(a.unO=a.b,a.b.getObjectByName("under"));if(a.unB&&e>=.4)a.unB.visible=false;}else if(e>=2.2&&c0.rise){hold1(a,"rise",1,e-2.2);gloomBits(q,a);}else a.loop("idle",.6);return true;}
  if(!a.mx)return true;
  var c=a.m.clips,s=q.cs,w=a.opW;if(q.p2)gloomBits(q,a);
  /* 절반이 가까우면 갑옷 틈에서 남색 안개가 새어 나옴 */
  if(!q.p2&&q.hp<q.mh*.64&&Math.random()<dt*7)puff(p.x+rnd(1.1),2+Math.random()*4,p.z+rnd(.8)+.6,rnd(.3),.5,.3,.3,.3,1.6,"#39438c",.45,0);
  if(q.opn>0){var u=Math.max(0,(a.op0||q.opn)-q.opn);if(w==="half"&&c.kneel)hold1(a,"kneel",1,u);else if(w==="cut"&&c.cut)hold1(a,"cut",1,2.9+u);else if((w==="mask"||w==="glove")&&c.swap)hold1(a,"swap",w==="mask"?1:.5,w==="mask"?u:u*.5);else a.loop("idle",.6);return true;}
  if(s&&c[GLT[s.k]]){hold1(a,GLT[s.k],1,s.t);a.gHd=1;}
  else if(q.rs>0&&a.gHd){}
  else{a.gHd=0;free1(a);a.loop(q.ph==="walk"&&!s&&c.move?"move":"idle",q.ph==="walk"&&!s?clamp(SD.spd(q)/(((a.m.L.speed||{}).move||SD.MK.gloom.sp)*a.sc),.4,2):1);}
  if(s&&s.k==="winter")inhale(q,dt,a);return true;}
/* 떨어진 갑옷과 눈에 꽂힌 칼: 옛 몸에서 그것만 남겨 두었다가 천천히 눈에 묻음 */
function husk(a){
  var b=a.b;if(!b||!a.mx||!a.m.clips.shed)return;var g=new T.Group();a.b=null;a.mx=null;b.traverse(function(m){if(m.isMesh)m.visible=/^(armor|sword|lamp)/.test(m.name)||m.parent&&/^(armor|sword|lamp)/.test(m.parent.name);});
  g.position.copy(a.o.position);g.rotation.copy(a.o.rotation);g.scale.copy(a.o.scale);g.add(b);DYN.add(g);BFX.husk.push({o:g,t:0});}
function huskUpd(dt){BFX.husk=BFX.husk.filter(function(h){h.t+=dt;if(h.t>5)h.o.position.y-=dt*.22;if(h.t<14&&S&&S.ph==="def")return true;DYN.remove(h.o);return false;});}
/* 2페이즈의 가면과 장갑. 동작은 늘 mask1 자리가 쓴 가면이라, 바꿔 쓰는 동작이 끝나면 메시의 뼈 번호만 한 칸씩 돌림. 길에 내려가 있거나 해진 장갑만큼 몸 곁의 장갑을 숨김 */
function gloomBits(q,a){
  var B=a.gB,i,m,k;
  if(!B||B.b!==a.b){B=a.gB={b:a.b,w:-1,m:[],g:[]};GLM.forEach(function(n){B.m.push(a.b.getObjectByName(n));});[3,4,2,1].forEach(function(n){B.g.push(a.b.getObjectByName("glove"+n));});
    if(!a.m.mk){a.m.mk=B.m.map(function(o){if(!o||!o.isSkinnedMesh)return null;var J=B.m.map(function(x){var g=x&&x.geometry,j=g&&g.attributes.skinIndex,w=g&&g.attributes.skinWeight;return w?j.getComponent(0,w.getX(0)>.5?0:w.getY(0)>.5?1:w.getZ(0)>.5?2:3):0;});
      return J.map(function(b){var g=o.geometry.clone(),n=g.attributes.position.count,A=new Uint16Array(n*4),W=new Float32Array(n*4);for(var v=0;v<n;v++){A[v*4]=b;W[v*4]=1;}g.setAttribute("skinIndex",new T.BufferAttribute(A,4));g.setAttribute("skinWeight",new T.BufferAttribute(W,4));return g;});});}}
  /* 규칙의 q.fa 는 공격이 끝나는 순간 다음 가면으로 넘어가 있음 */
  k=q.fa||0;if(q.nx==="mask"||q.opn>0&&/mask|glove/.test(a.opW||""))k=(k+2)%3;
  if(B.w!==k){for(i=0;i<3;i++){m=B.m[i];if(m&&a.m.mk[i])m.geometry=a.m.mk[i][(i-k+3)%3];}if(B.w>=0&&a.cur){a.bk_="";a.one=0;a.mx.stopAllAction();a.cur=null;a.base="";}B.w=k;}
  var out=0;S.gl&&S.gl.gv.forEach(function(h){if(h<=0)out++;});var cl=a.cur&&a.cur.getClip().name;
  for(i=0;i<4;i++)if(B.g[i])B.g[i].visible=i>=out||cl==="rise"||cl==="down";
  if(cl!=="slam"){var dn=0;S.M.forEach(function(h){if(h.sm&&h.hp>0)dn++;});for(i=3;i>=0&&dn>0;i--)if(B.g[i]&&B.g[i].visible){B.g[i].visible=false;dn--;}}}
function inhale(q,dt,a){if(Math.random()<dt*24){var g=q.f+rnd(.8),d=2+Math.random()*4,y=1+Math.random()*2,up=.8;if(a&&a.sk&&a.sk.sock_mouth){a.sock("sock_mouth",tmp,.6,0);up=(tmp.y-y)/.7;}puff(q.x+Math.sin(g)*d,y,q.z+Math.cos(g)*d,-Math.sin(g)*d,up,-Math.cos(g)*d,.2,-.05,.7,"#dff2ff",.8,0);}}
/* 동작이 든 모델이 오기 전의 임시 몸 */
function gloomLean(q,a,dt){
  var s=q.cs,u=s?clamp(s.t/s.T,0,1):0,o=q.opn>0,lx=o?.3:s?(s.k==="winter"?-.24*u:s.k==="beck"?-.08:-.3*u):.04*Math.sin(TIME*2.6),y=o?-.5:q.p2&&q.k==="gloom"?.35+.12*Math.sin(TIME*1.3):0;a.gx=(a.gx||0)+(lx-(a.gx||0))*Math.min(1,dt*6);a.gyy=(a.gyy||0)+(y-(a.gyy||0))*Math.min(1,dt*5);
  if(!a.mx){a.o.rotation.x=a.gx;a.o.position.y+=a.gyy+(q.ph==="walk"&&!s&&!o&&!q.p2?Math.abs(Math.sin(TIME*2.6))*.12:0);}
  if(s&&s.k==="winter")inhale(q,dt);
  a.loop(q.ph==="walk"&&!s&&!o?"move":"idle",1);return true;}
/* 사복검에 감긴 타워: 임금 쪽으로 한 칸 끌려왔다가 풀리면 제자리로(자리는 그대로) */
var CP={};
function coilPull(q){CP[q.co.b]={x:q.x,z:q.z,tm:TIME};}
function coilAt(a,q,dt){var c=CP[q.id],on=c&&TIME-c.tm<.2&&q.zz>0;a.cp=clamp((a.cp||0)+dt*(on?4:-2.2),0,1);if(!(a.cp>0)){delete CP[q.id];return;}var dx=c.x-q.x,dz=c.z-q.z,d=Math.hypot(dx,dz)||1,k=a.cp*a.cp*(3-2*a.cp)*Math.min(SD.C,Math.max(0,d-2.6))/d;a.o.position.x+=dx*k;a.o.position.z+=dz*k;if(on)a.o.position.x+=Math.sin(TIME*19)*.05;}
/* 산 너머에서 내려오는 손(mb_ghand): 예고하는 동안 하늘에서 내려와 맴돌다 slam(0.9초에 닿음), 들릴 때는 lift 뒤에 다시 올라감. 바닥에 있는 동안은 몹(ghand)이 그림.
   갑옷 껍데기는 산 너머의 큰 손에만 있고, 손 체력이 절반 아래면 벗겨짐 */
var GH={o:[],up:[],at:[],cl:null};
function handSkin(a,mir,bare){a.b.traverse(function(m){if(m.name==="armor"||m.parent&&m.parent.name==="armor")m.visible=!bare;});var k=Math.abs(a.o.scale.y)||1;a.o.scale.x=mir?-k:k;}
function handMob(q,a){
  if(a.hM==null){var b=null,bd=9;GH.at.forEach(function(w){var d=Math.hypot(w.x-q.x,w.z-q.z);if(d<bd){bd=d;b=w;}});a.hM=b?b.i%2:q.hi%2;a.hT0=TIME;if(a.bl)a.bl.scale.setScalar(.36);}
  a.ry=0;a.o.rotation.y=0;if(!a.mx)return;var bare=q.sm||q.hp<q.mh*.5;if(bare&&!q.sm&&!a.hB){a.hB=1;burst(q.x,1.6,q.z,16,"#8d97bd",3,.34,1,-7,.95);}handSkin(a,a.hM,bare);
  if(TIME-a.hT0<1&&!a.bk_)hold1(a,"slam",1,.9);else if(TIME-a.hT0>=1.05){free1(a);a.loop("rest",1);}}
function handPose(a,n,t){var c=a.act(n);if(!c)return;if(a.cur!==c){a.mx.stopAllAction();c.reset();c.play();a.cur=c;}c.paused=true;c.time=clamp(t,0,c.getClip().duration-.001);a.mx.update(0);}
function gloomHand(dt){
  var g=S&&S.ph==="def"&&S.gl,L=[],n=0,i;
  if(g&&g.c)L.push({x:g.c.x,z:g.c.z,t:g.c.t,T:g.c.T,i:g.c.i,k:1,bare:g.h[g.c.i].hp<g.h[g.c.i].mh*.5});
  if(g)S.M.forEach(function(q){if(q.k==="gloom"&&q.cs&&q.cs.k==="palm"&&q.cs.t>.7)q.cs.L.forEach(function(p,j){L.push({x:p.x,z:p.z,t:q.cs.t,T:q.cs.T,i:j,k:.6,bare:1});});});
  if(L.length)GH.at=L;if(g)["mb_gloom","mb_gloom2"].forEach(function(k){k+=MOB&&!SOFT?"_lo":"";var o=MD[k];if(!o)model(k);else if(o.g&&!o.up_){o.up_=1;o.g.traverse(function(m){if(m.isMesh)[m.material.map,m.material.normalMap].forEach(function(t){if(t)ren.initTexture(t);});});}});   /* 바꿔 끼우는 순간 멈칫하지 않게 그림을 미리 올려 둠 */
  GH.up=GH.up.filter(function(w){w.t+=dt;return g&&w.t<(w.limp?2.6:2);});L=L.concat(GH.up);
  if(g||L.length)L.forEach(function(c){
    var a=GH.o[n];if(!a){a=GH.o[n]=new Actor("mb_ghand");}n++;if(!a.o.parent)DYN.add(a.o);a.o.visible=!!a.mx;if(!a.mx)return;var s=bigOf("mb_ghand")*SD.MK.ghand.sc*c.k,y,u;a.o.scale.setScalar(s);handSkin(a,c.i%2,c.bare);
    if(c.up){if(c.limp){handPose(a,"rest",0);a.o.position.set(c.x,-Math.max(0,c.t-.7)*1.2,c.z);return;}handPose(a,"lift",c.t);u=Math.max(0,c.t-.35);a.o.position.set(c.x,u*u*7,c.z-u*u*4);return;}
    u=c.T-.9;if(c.t<u)handPose(a,"hover",c.t%3);else handPose(a,"slam",c.t-u);var hb=a.b.getObjectByName("hand");y=hb?Math.max(0,hb.position.y-.2)*s:0;u=1-clamp(c.t/1.1,0,1);a.o.position.set(c.x,-y*.5+u*u*14,c.z-y*.12-u*u*8);});
  for(i=n;i<GH.o.length;i++)GH.o[i].o.visible=false;
  /* 두 손이 물러간 뒤 산을 넘어오는 몸(규칙의 몸은 4초 뒤에 나옴) */
  var K=GH.cl;if(g&&g.ph===1.5){if(!K){K=GH.cl=new Actor("mb_gloom");var r=SD.pos(g.r,0);K.o.position.set(r.x,0,r.z);K.o.rotation.y=Math.atan2(r.dx,r.dz);K.o.scale.setScalar(bigOf("mb_gloom")*SD.MK.gloom.sc);DYN.add(K.o);}if(K.mx&&K.m.clips.climb)handPose(K,"climb",g.t);}
  else if(K){DYN.remove(K.o);K.dead=1;GH.cl=null;}}
/* 바닥 예고판: 길을 가로지르는 띠와 앞쪽 부채꼴 */
var ZN={};
function zone(id,kind,x,z,a,l,w,al){var o=ZN[id],g,i;if(!o){if(kind==="band"){g=new T.PlaneGeometry(2,2);g.rotateX(-Math.PI/2);}else{g=new T.CircleGeometry(1,28,-w,w*2);g.rotateX(-Math.PI/2);g.rotateY(-Math.PI/2);}
    o=ZN[id]=new T.Mesh(g,new T.MeshBasicMaterial({color:OC,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));o.frustumCulled=false;o.renderOrder=3;sc.add(o);}
  o.visible=true;o.tm=TIME;o.material.opacity=al;o.position.set(x,.11,z);o.rotation.y=a;if(kind==="band")o.scale.set(l,1,w);else o.scale.setScalar(l);}
function gloomMarks(disc,mr,m,c,f){var O=OC;
  if(c.k==="cut"){zone("b0","band",c.x,c.z,c.a,c.l,c.w,.22);zone("b1","band",c.x,c.z,c.a,Math.max(.05,c.l*f),c.w,.3);}
  else if(c.k==="winter"){zone("f0","fan",c.x,c.z,c.a,c.r,c.w,.2);zone("f1","fan",c.x,c.z,c.a,Math.max(.05,c.r*f),c.w,.3);}
  else if(c.k==="beck")mr(m.x,m.z,1.5+6*f,O,.4);
  else if(c.k==="palm")c.L.forEach(function(p){disc(p.x,p.z,p.r,O,.16);disc(p.x,p.z,Math.max(.05,p.r*f),O,.34);mr(p.x,p.z,p.r,O,1);});
  else{disc(c.x,c.z,c.r,O,.2);disc(c.x,c.z,Math.max(.05,c.r*f),O,.36);mr(c.x,c.z,c.r,O,1);}}
/* 동작을 셈한 뒤: 종 흔들기, 떨어진 종, 머리 위 눈덩이, 어질어질 */
/* 모르펠라: 줄을 뜯는 순간(json 의 play.notes)마다 달에서 음이 나와 둘레로 번짐 */
var NOTES=[.55,.9,1.25,1.62,1.98,2.34];
function harpNote(q,a,s,dt){
  NOTES.forEach(function(n,i){n*=s.T/3;if(s.t<n||s.t-dt>=n)return;a.sock("sock_moon",tmp,.6,.8);var x=tmp.x,y=tmp.y,z=tmp.z;ring(x,z,.4,s.r*(.5+.1*i),1.1,"#a9c4ff",.42,.1);for(var j=0;j<(SOFT?3:6);j++){var g=j/6*6.28+i;puff(x,y,z,Math.cos(g)*1.5,.5+rnd(.5),Math.sin(g)*1.5,.13,.03,1.1,"#cfe0ff",.7,0);}V.onboss&&V.onboss("note"+i);});}
/* 옷자락의 요람 여섯: 남은 수(q.cr)만큼만 보이고, 떨어진 것은 바닥에 굴렀다가 눈에 묻힘 */
var CRO=[0,3,1,4,2,5];
function cradles(q,a){
  var n=q.cr==null?6:q.cr,k,b,o;if(a.crB!==a.b){a.crB=a.b;a.crL=CRO.map(function(i){return [a.b.getObjectByName("cr"+i),a.b.getObjectByName("ch"+i),"sock_cradle"+i];});if(a.crN==null)a.crN=n;}
  while(a.crN>n){a.crN--;b=a.crL[5-a.crN];if(!b[0])continue;b[0].getWorldPosition(tmp);var m=MD.pr_cradle,p=a.o.position,dx=tmp.x-p.x,dz=tmp.z-p.z,d=Math.hypot(dx,dz)||1;burst(tmp.x,tmp.y+.2,tmp.z,8,"#d5f0ff",2.2,.2,.7,-7,.9);if(!m||!m.g){model("pr_cradle");continue;}
    o=new T.Group();o.add(m.g.clone());o.scale.setScalar(a.sc*(a.b.scale.x||1));o.position.copy(tmp);o.rotation.y=Math.atan2(dx,dz);DYN.add(o);BFX.cra.push({o:o,x:dx/d*2.2,y:2.6,z:dz/d*2.2,w:4+Math.random()*2,t:0,n:0});}
  for(k=0;k<6-n;k++)a.crL[k].forEach(function(z){if(z&&z.isObject3D&&!z.cut_){z.cut_=1;z.updateMatrix=function(){this.scale.setScalar(.0001);T.Object3D.prototype.updateMatrix.call(this);};}});}   /* 쓰러지는 동안에도 다시 나타나지 않게 */
function cradleUpd(dt){for(var i=BFX.cra.length-1;i>=0;i--){var c=BFX.cra[i],p=c.o.position;c.t+=dt;if(c.n<3){c.y-=dt*12;p.x+=c.x*dt;p.y+=c.y*dt;p.z+=c.z*dt;c.o.rotation.x+=c.w*dt;if(p.y<.06&&c.y<0){p.y=.06;c.n++;c.y*=-.4;c.x*=.5;c.z*=.5;c.w*=.45;burst(p.x,.1,p.z,4,"#ffffff",1.3,.18,.5,-5,.85);}}
    else{c.o.rotation.x+=(Math.round((c.o.rotation.x-.35)/6.283)*6.283+.35-c.o.rotation.x)*Math.min(1,dt*7);if(c.t>7)p.y-=dt*.3;}if(c.t>9||!S||S.ph!=="def"){DYN.remove(c.o);BFX.cra.splice(i,1);}}}
var BFX={husk:[],wnd:[],cra:[],bell:[],ball:null,fly:null,star:null,ice:{},tower:0};
function bossLate(q,a,dt){
  var p=a.o.position,s=q.cs,i;
  if(q.k==="bgol"&&a.mx)towerUpd(q,a,dt);
  if(q.k==="moth"&&a.mx)cradles(q,a);
  if(q.k==="bowl"&&a.mx){if(a.bB===undefined||a.bO!==a.b){a.bO=a.b;a.bB=null;a.bM=[];a.b.traverse(function(m){if(/^bell/.test(m.name)){if(m.isBone)a.bB=m;else a.bM.push(m);}});}
    if(q.nb1&&!a.bGone){a.bGone=1;var m=MD.pr_bell;a.sock("sock_bell",tmp,.2,0);if(m&&m.g){var o=new T.Group(),g=m.g.clone(),mx;g=SKU.clone(m.g);o.add(g);o.scale.setScalar(a.sc);o.position.set(tmp.x,0,tmp.z);DYN.add(o);mx=new T.AnimationMixer(g);if(m.clips.fall){var ac=mx.clipAction(m.clips.fall);ac.setLoop(T.LoopOnce);ac.clampWhenFinished=true;ac.play();}BFX.bell.push({o:o,mx:mx,t:0,y:Math.max(0,tmp.y-.66*a.sc)});}}
    a.bM.forEach(function(m){m.visible=!a.bGone;});
    if(a.bB&&a.bB.isBone&&!a.bGone){var u=s&&s.k==="bell"?s.t/s.T:0;a.bw=(a.bw||0)+((s?.12+.62*u:.05)-(a.bw||0))*Math.min(1,dt*5);a.bp=(a.bp||0)+dt*(2.4+5*u);a.bB.rotateZ(Math.sin(a.bp)*a.bw);}}
  /* 설인 왕: 반 넘게 다치면 무릎 꿇는 동안 왕관에 금이 가고 망토가 찢어짐. 머리 위에서 커지는 눈덩이 */
  if(q.k==="bking"){whipChain(q,a,dt);if(a.kO!==a.b){a.kO=a.b;a.kM=[];a.b.traverse(function(m){if(/^(crown|cape)/.test(m.name)&&!m.isBone&&(m.parent.isBone||!/^(crown|cape)/.test(m.parent.name)))a.kM.push(m);});}
    a.kT=q.p2?(a.kT||0)+dt:0;var brk=a.kT>.6||q.p2&&!(q.opn>0);a.kM.forEach(function(m){var w=/_(crack|torn)/.test(m.name);m.visible=w===brk;});if(brk&&!a.kD){a.kD=1;a.sock("sock_head",tmp,.95,0);burst(tmp.x,tmp.y+.4,tmp.z,14,"#bfe6ff",3,.22,.8,-7);}
    var on=s&&s.k==="ball",B=BFX.ball;if(on){if(!B){var mb=MD.pr_snowball&&MD.pr_snowball.g?MD.pr_snowball:MD.tw_roll_ball;if(mb&&mb.g){B=BFX.ball={o:mb.g.clone(),r:.05};DYN.add(B.o);}else model("pr_snowball");}
      if(B){var bt=clamp((s.t-.26)/2.74,0,1),br=(.1+.52*bt)*a.sc*(q.pb>0?.75+.25*q.pb/(q.pm||1):.3);B.r+=(br-B.r)*Math.min(1,dt*8);B.o.visible=s.t>.26;B.o.scale.setScalar(B.r);if(a.sock("sock_snow",tmp,1.1,.2)!==false)B.o.position.copy(tmp);B.o.rotation.y+=dt*.6;}}
    else if(B&&B.o.visible&&!BFX.fly){B.o.visible=false;if(q.opn>0)burst(B.o.position.x,B.o.position.y,B.o.position.z,26,"#ffffff",3.4,.5,.9,-7,.95);B.r=.05;}}
  /* 약점이 열린 동안: 머리 위를 천천히 도는 별 셋 */
  if(q.opn>0){if(!BFX.star){BFX.star=new T.Group();var sg=starG(),sm=new T.MeshBasicMaterial({color:"#ffd25e"});for(i=0;i<3;i++){var k=new T.Mesh(sg,sm);k.scale.setScalar(1.35);BFX.star.add(k);}DYN.add(BFX.star);}
    BFX.stT=TIME;BFX.star.visible=true;a.sock(q.k==="beet"?"sock_belly":"sock_head",tmp,.95,0);BFX.star.position.set(tmp.x,q.k==="beet"?tmp.y+1.1:Math.max(tmp.y+.6,a.fly?0:a.h*a.sc*.86),tmp.z);BFX.star.children.forEach(function(k,j){var g=TIME*2.2+j*2.09;k.position.set(Math.cos(g)*.95,Math.sin(g*2)*.08,Math.sin(g)*.95);k.quaternion.copy(cam.quaternion);});}
}
/* 설인 왕의 사복검(뼈 w01~w14). 동작의 칼은 크게 그린 몸만큼 길어서 예고한 자리보다 멀리 나감: 벌어진 마디를 .73배로 좁혀 맞춤(몸 배율 1.2 기준).
   감아 당기기는 칼을 겨눈 타워까지 뻗은 뒤 몸통을 휘감게 마디를 다시 놓음 */
var WP_=[],WQ=null;
function whipChain(q,a,dt){
  if(a.wO!==a.b){a.wO=a.b;a.wB=[];for(var n=1;n<15;n++){var b=a.b.getObjectByName("w"+(n<10?"0":"")+n);if(b)a.wB.push(b);}}
  var W=a.wB,c=a.cur,i,j;if(W.length<14||!c||!c.getClip)return;var k=c.getClip().name,t=c.time;if(k!=="whip"&&k!=="coil")return;
  for(i=1;i<14;i++){var y=W[i].position.y;if(y>.115)W[i].position.y=.115+(y-.115)*.73;}
  if(k==="whip"){if(t>2&&t<2.7)for(i=7;i<14;i++)if(Math.random()<dt*22){W[i].getWorldPosition(tmp);puff(tmp.x,.2,tmp.z,rnd(1.2),1+Math.random(),rnd(1.2),.34,.6,.7,"#ffffff",.75);}return;}
  var id=q.co?q.co.b:q.cs&&q.cs.k==="coil"?q.cs.b:a.coB;if(id)a.coB=id;var g=TA[id];if(!g||a.coT)return;var u=t<5.8?clamp((t-1.62)/.22,0,1):clamp((6.15-t)/.35,0,1);u=u*u*(3-2*u);if(u<=0)return;
  if(!WQ){WQ={q:new T.Quaternion(),p:new T.Quaternion(),d:new T.Vector3(),e:new T.Vector3(),m:new T.Matrix4(),v:new T.Vector3(),s:new T.Vector3()};for(i=0;i<15;i++)WP_.push(new T.Vector3());}
  W[0].updateWorldMatrix(true,true);for(i=0;i<14;i++)W[i].getWorldPosition(WP_[i]);
  /* 길: 손에서 타워의 둘레까지 곧게, 거기서부터 몸통을 감아 올라감 */
  var o=g.o.position,h=WP_[0],r=.62*(g.sc||1),dx=h.x-o.x,dz=h.z-o.z,d=Math.hypot(dx,dz)||1,th=Math.atan2(dx,dz)-Math.acos(clamp(r/Math.max(d,r+.01),0,1)),y0=o.y+.42*g.h*(g.sc||1),y1=.2*g.h*(g.sc||1),ex=o.x+Math.sin(th)*r,ez=o.z+Math.cos(th)*r,L0=Math.hypot(h.x-ex,h.y-y0,h.z-ez),st=Math.max(.36,(L0+r*8.2)/13),wob=q.co?Math.sin(TIME*19)*.03:0;
  for(i=1;i<14;i++){var l=st*i,v=WQ.v;if(l<L0){var f=l/L0;v.set(h.x+(ex-h.x)*f,h.y+(y0-h.y)*f-Math.sin(f*Math.PI)*.12*(q.co?0:1),h.z+(ez-h.z)*f);}else{var w=(l-L0)/r,a_=th-w;v.set(o.x+Math.sin(a_)*(r+wob),y0+y1*w/6.3,o.z+Math.cos(a_)*(r+wob));}WP_[i].lerp(v,u);}
  for(i=0;i<14;i++){var B=W[i],P=B.parent;P.updateWorldMatrix(false,false);if(i){WQ.e.copy(WP_[i]);P.worldToLocal(WQ.e);B.position.copy(WQ.e);}
    P.getWorldQuaternion(WQ.p);if(i<13)WQ.d.copy(WP_[i+1]).sub(WP_[i]).normalize();WQ.e.set(0,1,0).applyQuaternion(WQ.p);WQ.q.setFromUnitVectors(WQ.e,WQ.d).multiply(WQ.p);B.quaternion.copy(WQ.p.invert().multiply(WQ.q));B.updateMatrixWorld(false);}
}
/* 별 하나: 두께 있는 다섯 뿔 */
function starG(){var s=new T.Shape(),i,r,g;for(i=0;i<10;i++){r=i%2?.12:.27;g=i*Math.PI/5;s[i?"lineTo":"moveTo"](Math.sin(g)*r,Math.cos(g)*r);}return new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false});}
/* 걷는 요새의 망루: 등에 얹혀 있다가 부서지거나 쓰러지기 직전에 떨어져 그 자리에 무너짐. 서리꼬마 둘이 타고 있음 */
function towerUpd(q,a,dt){
  var m=MD.pr_tower,t=a.twr;if(a.twO)return;if(!t){if(!m||!m.g)return;var s=a.b.getObjectByName("sock_tower");if(!s)return;t=a.twr={g:SKU.clone(m.g),n:q.tn||0,im:[]};t.mx=new T.AnimationMixer(t.g);s.add(t.g);t.id=t.mx.clipAction(m.clips.idle);t.id.play();
    var im=MD.mb_imp;if(im&&im.g&&im.clips.idle)["sock_imp1","sock_imp2"].forEach(function(n,i){var k=t.g.getObjectByName(n);if(!k)return;var g=SKU.clone(im.g),mx=new T.AnimationMixer(g);g.scale.setScalar(.45);k.add(g);mx.clipAction(im.clips.idle).play();mx.update(i*.7);t.im.push({g:g,mx:mx});});}
  if((q.tn||0)>t.n){t.n=q.tn;var h=t.mx.clipAction(m.clips.hit);h.reset();h.setLoop(T.LoopOnce);h.play();}
  t.mx.update(dt);t.im.forEach(function(k){k.g.visible=!(q.ic>4.2);k.mx.update(dt);});
  if(q.nt2)towerOff(a);
}
function towerOff(a){var t=a.twr,m=MD.pr_tower;if(!t||a.twO)return;a.twO=1;t.g.getWorldPosition(tmp);t.g.parent.remove(t.g);t.im.forEach(function(k){k.g.visible=false;});var o=new T.Group(),S_=a.sc*(a.m&&a.m.s||1);o.add(t.g);o.scale.setScalar(S_);o.rotation.y=a.ry;o.position.set(tmp.x,1.33*S_,tmp.z);DYN.add(o);t.mx.stopAllAction();var c=t.mx.clipAction(m.clips["break"]);c.setLoop(T.LoopOnce);c.clampWhenFinished=true;c.play();BFX.bell.push({o:o,mx:t.mx,t:0,y:Math.max(0,tmp.y-1.33*S_),b0:1.33*S_,ht:.72,R:2.4});}
/* 새 얼음 몹: 땅속 자국, 벽에 걸린 사다리, 버섯 갓이 막는 곳, 까치가 든 태엽. 규칙은 engine.js iceStep */
var IV={tr:[],T:null};
function ivIm(g,m,n){var o=new T.InstancedMesh(g,m,n);o.frustumCulled=false;o.count=0;sc.add(o);return o;}
function ivMake(){
  var H=Math.PI/2,P=[],i,cy=new T.CylinderGeometry(1,1,1,6),q;
  IV.mole=ivIm(new T.SphereGeometry(1,10,5,0,6.284,0,1.57),new T.MeshLambertMaterial({color:"#dfe8fb"}),90);
  [-1,1].forEach(function(k){P.push([cy,"#a9d8ee",at(k*.32,1.2,0,0,0,0,[.055,2.4,.055])]);});for(i=0;i<6;i++)P.push([cy,"#dcf3fc",at(0,.28+i*.38,0,0,0,H,[.04,.64,.04])]);
  IV.lad=ivIm(merged(P),VC(),24);IV.lad.castShadow=!SOFT;
  q=new T.RingGeometry(.96,1,48);q.rotateX(-H);IV.cap=ivIm(q,new T.MeshBasicMaterial({color:"#b9a6ff",transparent:true,opacity:.42,depthWrite:false}),8);
  P=[];for(i=0;i<4;i++)P.push([new T.TorusGeometry(.2-.03*i,.035,5,14),"#ffc45a",at(0,i*.09,0,H,0,0,1)]);IV.spr=ivIm(merged(P),VC(),4);
  IV.D=new T.Object3D();IV.T=1;
}
function ivPut(o,x,y,z,rx,ry,sx,sy,sz){var D=IV.D;if(o.count>=o.instanceMatrix.count)return;D.rotation.order="YXZ";D.position.set(x,y,z);D.rotation.set(rx||0,ry||0,0);D.scale.set(sx,sy==null?sx:sy,sz==null?sx:sz);D.updateMatrix();o.setMatrixAt(o.count++,D.matrix);o.instanceMatrix.needsUpdate=true;}
function iceView(dt){
  if(!IV.T)ivMake();["mole","lad","cap","spr"].forEach(function(k){IV[k].count=0;});if(!S||S.ph!=="def"){IV.tr=[];return;}
  IV.tr=IV.tr.filter(function(p){p.t+=dt;if(p.t>2.4)return false;var k=Math.min(1,p.t*6)*(p.t>1.6?(2.4-p.t)/.8:1);ivPut(IV.mole,p.x,0,p.z,0,p.a,p.r*(.7+.3*k),.24*k*p.r/.45,p.r*(.7+.3*k));return true;});
  var LW=[];S.T.forEach(function(t){if(!(t.ldr>0))return;var a=TA[t.id],q=SD.SPOT[t.sp];if(!a||!q)return;var u=clamp(Math.min((SD.IC.ladT-t.ldr)*3,t.ldr*3),.05,1),f=Math.atan2(-q.dx,-q.dz),big=t.k!=="log",D_=big?2.1:1.9,h_=big?1.45:1.05,hb=MA[t.ldb];if(!big)f=Math.round(f/Math.PI*2)*Math.PI/2;LW.push([t,q,big?2.1:1.5,big?3:2.9]);
    [0,1].forEach(function(k){if(!k&&hb&&hb.m&&hb.m.clips.hold)return;var g=f+k*Math.PI;ivPut(IV.lad,t.x+Math.sin(g)*D_,0,t.z+Math.cos(g)*D_,-.36*u,g,1.25,h_*u,1.25);});});
  /* 사다리가 걸린 벽은 몹이 타고 넘음 */
  if(LW.length)S.M.forEach(function(m){var a=MA[m.id];if(!a||m.hp<=0||m.k==="vole"||m.fly||m.ug>0||SD.MK[m.k].big===2)return;LW.forEach(function(w){var d=Math.hypot(m.x-w[0].x,m.z-w[0].z)/w[3];if(d<1)a.o.position.y+=w[2]*Math.min(1,1.35*(1-d));});});
  S.M.forEach(function(m){var a=MA[m.id];if(!a||m.hp<=0)return;var p=a.o.position;if(m.k==="mush"&&m.cp>0)ivPut(IV.cap,p.x,.14,p.z,0,0,SD.IC.capR*SD.C);if(m.fl)ivPut(IV.spr,p.x,p.y+1.25+(a.m?a.m.lift||0:0),p.z,0,TIME*2,1.5);});
}
/* 서리 코알라: 고개를 갸웃하고, 타워 앞에서 뛰어올라 몸통을 껴안음. 떼이면 엉덩방아.
   동작의 팔은 앞 .3 자리의 통나무를 안는 모양(json cling)이라 그 자리가 타워 가운데에 오게 놓음 */
function koalaHug(q,a,dt){
  var p=a.o.position,c=a.mx&&a.m.clips,h,t=TA[q.tp],u=q.tl>0?Math.sin(Math.min(1,(SD.IC.hugT-q.tl)*2.5)*1.57):0;
  if(!c||!c.cling){a.o.rotation.z=.32*u;return;}
  if(u&&(h=a.hdK&&a.hdB===a.b?a.hdK:(a.hdB=a.b,a.hdK=a.b.getObjectByName("head"))))h.rotateZ(.42*u);
  var e=0,y=0,o,H=a.sc,f=q.f;if(t){o=t.o.position;y=Math.max(0,o.y+.56*t.h*(t.sc||1)-.5*H);}
  if(q.go_&&t){var v=SD.spd(q)*1.5,d=Math.hypot(q.x-o.x,q.z-o.z)-.9,k=.82-d/Math.max(.3,v);if(k>0){hold1(a,"leap",1,k);a.kl=k;}else free1(a);e=clamp((k-.3)/.52,0,1);e=e*e*(3-2*e);}
  else if(q.hg&&t){if(a.bk_!=="cling"){if(a.bk_)free1(a);a.bk_="cling";a.one=0;a.pri=0;a.go("cling",1,true,.18);a.one=99;a.pri=9;a.ky=y;}e=1;f=q.ha+Math.PI;a.kq=1.2;}
  else if(a.bk_){if(a.bk_==="cling"&&q.hp>0){a.bk_="";hold1(a,"fall",1,0);a.kf=1.35;}a.kf=(a.kf||0)-dt;if(!(a.kf>0))free1(a);if(a.ky>0&&a.bk_==="fall"){a.kv=(a.kv||0)+dt*9;a.ky=Math.max(0,a.ky-a.kv*dt);p.y+=a.ky;if(!a.ky){a.kv=0;for(var i=0;i<7;i++)puff(p.x+rnd(1),.2,p.z+rnd(1),rnd(1.6),.8,rnd(1.6),.3,.5,.6,"#ffffff",.8);}}}
  if(e>0){p.x+=(o.x-Math.sin(f)*.3*H-p.x)*e;p.z+=(o.z-Math.cos(f)*.3*H-p.z)*e;p.y+=(y-p.y)*e;}
  if(a.bl)a.bl.visible=!(e>.5);
}
/* 눈방울: 몸 하나를 .6 / 1.1 / 1.9배로 키워 씀. 가지는 작은 것 하나, 중간 둘, 큰 것 셋. 큰 것만 씩 웃음.
   합쳐질 때 둘이 가운데로 다가가 납작해지고(규칙의 1.5초), 커진 몸이 눈 더미에서 솟아남(merge) */
var CLZ=[.6,1.1,1.9],CLT=[/B$/,/[LR]$/,/./];
function clumpUpd(q,a,dt){
  var r=q.tier||0,p=a.o.position,i,g,c=q.ct>0&&MA[q.cl],T_=SD.IC.mer;if(!a.z0){a.z0=a.sc;a.zk=CLZ[r];a.zt=r;}
  if(a.cB!==a.b){a.cB=a.b;a.cT=[];a.cG=[];a.b.traverse(function(m){if(/^twig/.test(m.name))a.cT.push(m);if(m.morphTargetDictionary&&m.morphTargetDictionary.grin!=null)a.cG.push(m);});a.zt=-1;}
  if(a.zt!==r){if(a.zt>=0&&a.zt<r&&a.mx){a.one=0;a.once("merge",null,5);}a.zt=r;a.cT.forEach(function(m){m.visible=CLT[r].test(m.name);});}
  a.cG.forEach(function(m){m.morphTargetInfluences[m.morphTargetDictionary.grin]=r>1?1:0;});
  a.zk+=(CLZ[r]-a.zk)*Math.min(1,dt*14);a.sc=a.z0*a.zk;var e=0;
  if(c){e=clamp(1-q.ct/T_,0,1);e=e*e*(3-2*e);a.cx=((c.cox==null?c.o.position.x:c.cox)-p.x)*.42;a.cz=((c.coz==null?c.o.position.z:c.coz)-p.z)*.42;a.ce=e;
    if(Math.random()<dt*16){g=TIME*9+(q.id<q.cl?0:3.14);puff(p.x+a.cx*1.2+Math.cos(g)*.8,.3+Math.random()*.6,p.z+a.cz*1.2+Math.sin(g)*.8,-Math.cos(g)*1.2,.3,-Math.sin(g)*1.2,.24,.05,.5,"#ffffff",.95);}}
  else a.ce=(a.ce||0)*Math.max(0,1-dt*3);
  a.cox=p.x;a.coz=p.z;if(a.ce>.01){p.x+=a.cx*a.ce;p.z+=a.cz*a.ce;}
  a.o.scale.set(a.sc*(1+.25*e),a.sc*(1-.5*e),a.sc*(1+.25*e));
}
/* 태엽 도둑 까치: 다가와 내려앉고(perch, 닿기 .7초 전부터) 태엽을 돌려 뽑고(pluck, 규칙의 2초) 발로 쥐고 날아오름(takeoff → flee).
   태엽 구멍이 함정 가운데에 오게 까치를 그만큼 뒤에, 함정 윗면 높이에 앉힘 */
var RC=null;
function magpUpd(q,a,dt){
  var c=a.m.clips,p=a.o.position,t=TA[q.tp],o=t&&t.o.position,e=0,d;if(!c.pluck)return;
  if(a.wuB!==a.b){a.wuB=a.b;a.wu=a.b.getObjectByName("windup");}
  if(q.go_&&o){d=Math.hypot(q.x-o.x,q.z-o.z);var k=c.perch.duration-d/Math.max(.3,SD.spd(q));if(k>0){hold1(a,"perch",1,k);e=k/c.perch.duration;}else free1(a);}
  else if(q.si>0&&o){e=1;hold1(a,"pluck",c.pluck.duration/SD.IC.sit,(SD.IC.sit-q.si)*c.pluck.duration/SD.IC.sit);a.got=1;}
  else if(q.fl){a.tk=(a.tk||0)+dt;if(a.tk<c.takeoff.duration-.05)hold1(a,"takeoff",1,a.tk);else{if(a.bk_)free1(a);a.loop("flee",clamp(SD.spd(q)*1.1/((a.m.L.speed.flee||3.4)*a.sc)*1.4,.8,1.6));}e=Math.max(0,1-a.tk/.5);}
  else{if(a.bk_&&a.bk_!=="cheer")free1(a);a.got=0;a.tk=0;}
  if(e>0&&o&&(q.go_||q.si>0)){if(a.pT!==q.tp){a.pT=q.tp;RC=RC||new T.Raycaster();a.pY=0;a.pD=.535;   /* 앉을 자리: 뒤쪽 끝이 비어 있으면 더 높은 가운데 쪽에 앉음 */
      [.535,.3,.05].forEach(function(f){RC.set(new T.Vector3(o.x-Math.sin(q.f)*f*a.sc,o.y+9,o.z-Math.cos(q.f)*f*a.sc),new T.Vector3(0,-1,0));var h=RC.intersectObject(t.b,true)[0],y=h?clamp(h.point.y,0,2.2):0;if(y>a.pY+.25){a.pY=y;a.pD=f;}});}
    a.px=o.x-Math.sin(q.f)*a.pD*a.sc;a.pz=o.z-Math.cos(q.f)*a.pD*a.sc;}
  if(e>0&&a.px!=null){e=e*e*(3-2*e);p.x+=(a.px-p.x)*e;p.z+=(a.pz-p.z)*e;p.y+=a.pY*e;}
  if(a.wu)a.wu.visible=!!a.got;
  /* 그물이나 북소리로 떨어지면 땅에서 퍼덕임 */
  var dn=q.gr>0&&!(q.si>0);a.gy=(a.gy||0)+((dn?1:0)-(a.gy||0))*Math.min(1,dt*6);if(a.gy>.01)p.y-=a.gy*(a.m.L.fly||1.1)*.92*a.sc;
}
function iceMob(q,a,dt){
  var p=a.o.position,k=q.k,i;
  if(k==="mole"){a.o.visible=!(q.ug>0);if(q.dgt>.4&&q.dgt<1.35&&Math.random()<dt*24)puff(p.x+rnd(.8),.15,p.z+rnd(.8),rnd(2),2+Math.random()*1.4,rnd(2),.24,.1,.6,"#eef3ff",.95,-8);
    if(q.ug>0){a.trD=(a.trD||0)+Math.hypot(p.x-(a.trX==null?p.x:a.trX),p.z-(a.trZ==null?p.z:a.trZ));if(a.trD>.34){a.trD=0;IV.tr.push({x:p.x+rnd(.12),z:p.z+rnd(.12),t:0,a:Math.random()*6,r:.36+Math.random()*.16});if(IV.tr.length>88)IV.tr.shift();}if(Math.random()<dt*10)puff(p.x,.3,p.z,rnd(1),1.3,rnd(1),.18,.1,.45,"#ffffff",.9,-6);}a.trX=p.x;a.trZ=p.z;}
  else if(k==="vole"){var bw=(q.ld>0||q.lk)&&TA[q.lt];a.bo=clamp((a.bo||0)+(bw?dt*3:-dt*3),0,1);if(bw){var bp=bw.o.position;a.bx=bp.x-Math.sin(q.f)*1.6;a.bz=bp.z-Math.cos(q.f)*1.6;}if(a.bo>0){var be=a.bo*a.bo*(3-2*a.bo);p.x+=(a.bx-p.x)*be;p.z+=(a.bz-p.z)*be;}if(q.lk&&!(a.one>.05)&&a.mx)a.once("hold",null,3);}
  else if(k==="koala"){koalaHug(q,a,dt);if(q.tl>0||q.go_&&!a.mx){var t=TA[q.tp];if(t){var o=t.o.position;rib(p.x,a.h*a.sc*.8,p.z,o.x,1.1,o.z,.06,"#9fd0ff",.5,0);}if(Math.random()<dt*4)puff(p.x,a.h*a.sc+.3,p.z,rnd(.3),.8,0,.16,.1,.9,"#a9d6ff",.85);}
    if(q.hg&&Math.random()<dt*8)puff(p.x+rnd(1),.4+Math.random(),p.z+rnd(1),0,.4,0,.18,.1,.7,ICE_,.85);}
  else if(k==="clump")clumpUpd(q,a,dt);
  else if(k==="magpie"&&a.mx)magpUpd(q,a,dt);
  else if(k==="mush"){
    /* 갓: 나올 때 펼치고, 찢어지면 처져서 그대로 걸음 */
    if(a.mx){if(!a.opn){a.opn=1;if(q.cp>0)a.once("open",null,3);else a.torn=1;}if(!(q.cp>0)&&!a.torn){a.torn=1;a.once("torn",null,4);}
      /* 찢어진 갓은 뒤로 젖혀져 얼굴이 드러남: 위에서 내려다봐도 구별됨 */
      if(a.torn){a.tq=Math.min(1,(a.tq||0)+dt*2);if(a.cpB!==a.b){a.cpB=a.b;a.cpK=a.b.getObjectByName("cap");}if(a.cpK)a.cpK.rotateX(-.62*a.tq*a.tq*(3-2*a.tq));}}
    if(q.cp>0&&a.cH>0){a.cH-=dt;ring(p.x,p.z,.4,1.3,.35,"#c9b8ff",.6,a.h*a.sc);a.cH=0;}}
}
/* 장군 셋: 눈무덤(숨 쉬듯 오르내리는 눈더미), 하프와 무덤을 잇는 얼음빛 실, 연줄 */
var GRV={im:null,M:null};
/* 연줄: 연의 고리에서 얼레꾼의 얼레까지. 연이 등 뒤에 있으면 왼어깨를 넘어감. sag 처짐 */
function ropeSeg(A,B,sag,al){var n=SOFT?5:8,x=A.x,y=A.y,z=A.z,w=Math.max(.04,4*Math.tan(cam.fov*D2R/2)/H*Math.hypot(cam.position.x-B.x,cam.position.y-B.y,cam.position.z-B.z));for(var j=1;j<=n;j++){var u=j/n,x1=A.x+(B.x-A.x)*u,y1=Math.max(.04,A.y+(B.y-A.y)*u-Math.sin(u*Math.PI)*sag),z1=A.z+(B.z-A.z)*u;rib(x,y,z,x1,y1,z1,w,"#d8cba8",al,0);x=x1;y=y1;z=z1;}}
var RPA,RPB,RPC;
function reelRope(k,r,n,al){RPA=RPA||new T.Vector3();RPB=RPB||new T.Vector3();RPC=RPC||new T.Vector3();var p=r.o.position,h=r.o.rotation.y;k.sock(n,RPA,.3,0);if(r.mx)r.sock("sock_rope",RPB,.7,.3);else RPB.set(p.x,1.3,p.z);
  if(r.mx&&(RPA.x-p.x)*Math.sin(h)+(RPA.z-p.z)*Math.cos(h)<0){r.sock("sock_rope_b",RPC,.9,0);ropeSeg(RPA,RPC,.8,al);ropeSeg(RPC,RPB,0,al);}else ropeSeg(RPA,RPB,.8,al);}
/* 줄이 끊김: 갈고리에 끊기면 바로, 쓰러지면 얼레를 놓치는 0.33초에. 끝이 연 아래로 늘어지며 사라짐 */
function reelCut(r,to,dead){var n=r.kS,w=dead&&r.mx?.33:0,H=null,D=1.1;if(!n)return;BFX.wnd.push({t:0,l:w+D,f:function(f){var k=MA[to],t=f*(w+D)-w,u;if(!k||!k.mx||!k.sock)return;if(t<0&&r.o.parent){reelRope(k,r,n,1);H=RPB.clone();return;}
    if(!H)H=new T.Vector3(r.o.position.x,1.1,r.o.position.z);u=clamp(t/D,0,1);k.sock(n,RPA=RPA||new T.Vector3(),.3,0);RPB=RPB||new T.Vector3();RPB.set(H.x+(RPA.x-H.x)*u,Math.max(.05,H.y+.5*u-3.2*u*u),H.z+(RPA.z-H.z)*u);ropeSeg(RPA,RPB,.8+u*1.2,1-u*u);}});}
function genView(){
  var g=S&&S.ph==="def"&&S.gn,L=g?g.G:[],i,z,k,b=null;if(L.length&&!GRV.im){GRV.im=new T.InstancedMesh(zMesh("snow").geometry,new T.MeshLambertMaterial({color:"#dbe5ff",emissive:"#5f7fe0",emissiveIntensity:.35}),30);GRV.im.frustumCulled=false;GRV.M=new T.Matrix4();sc.add(GRV.im);}
  if(GRV.im){GRV.im.visible=L.length>0;GRV.im.count=Math.min(30,L.length);for(i=0;i<GRV.im.count;i++){z=L[i];k=clamp(Math.min((SD.GNP.moth.life-z.t)*2.5,z.t),0,1);var h=(.36+.07*Math.sin(TIME*2.2+z.x*3))*k;GRV.im.setMatrixAt(i,GRV.M.makeScale(.62*k+.01,h+.01,.62*k+.01).setPosition(z.x,.04,z.z));}GRV.im.instanceMatrix.needsUpdate=true;}
  if(!g)return;S.M.forEach(function(m){if(m.hp>0&&m.k===g.k)b=m;});var a=b&&MA[b.id];if(!a)return;var p=a.o.position,c=b.cs;
  if(b.k==="moth"&&c&&c.k==="harp"){if(a.sock)a.sock("sock_moon",tmp,.6,.8);else tmp.set(p.x,2.6,p.z);}if(b.k==="moth"&&c&&c.k==="harp")L.forEach(function(q){if(Math.hypot(q.x-b.x,q.z-b.z)<=c.r)rib(tmp.x,tmp.y,tmp.z,q.x,.4,q.z,.07,"#bcd4ff",.25+.5*c.t/c.T,0);});
  if(b.k==="weas"&&!(b.gr>0)&&a.mx&&a.wB){var RS=["sock_rope0","sock_rope1","sock_rope2"];S.M.forEach(function(m){var ra=MA[m.id];if(m.k!=="reel"||m.cut||m.hp<=0||!ra||!RS.length)return;var r=ra.o.position,d=1e9,bi=0,n=ra.kS;
      if(RS.indexOf(n)<0){RS.forEach(function(k,i){a.sock(k,tmp,.3,0);var e=Math.hypot(tmp.x-r.x,tmp.z-r.z);if(e<d){d=e;bi=i;}});n=ra.kS=RS[bi];}RS.splice(RS.indexOf(n),1);reelRope(a,ra,n,1);});}
  else if(b.k==="weas"&&!(b.gr>0))S.M.forEach(function(m){if(m.k!=="reel"||m.cut||m.hp<=0||!MA[m.id])return;var r=MA[m.id].o.position,n=6,x=r.x,y=1.5,zz=r.z;for(var j=1;j<=n;j++){var u=j/n,X=r.x+(p.x-r.x)*u,Y=1.5+(p.y+.5-1.5)*u-Math.sin(u*Math.PI)*1.1,Z=r.z+(p.z-r.z)*u;rib(x,y,zz,X,Y,Z,.07,"#e6ecff",.85,0);x=X;y=Y;zz=Z;}});
  if(b.k==="beet"&&b.psh>0&&!a.mx&&Math.random()<.4)puff(b.x+Math.sin(b.f)*2+rnd(1.6),.3,b.z+Math.cos(b.f)*2+rnd(1.6),rnd(1.6),1.2,rnd(1.6),.4,.7,.7,"#ffffff",.8);
}
function bossRest(dt){
  if(BFX.cra.length)cradleUpd(dt);if(BFX.husk.length)huskUpd(dt);
  if(BFX.wnd.length)BFX.wnd=BFX.wnd.filter(function(w){w.t+=dt;if(w.t>=0&&w.t<w.l)w.f(w.t/w.l);return w.t<w.l;});
  if(BFX.star&&BFX.stT!==TIME)BFX.star.visible=false;
  for(var i=BFX.bell.length-1;i>=0;i--){var b=BFX.bell[i];b.t+=dt;b.mx.update(dt);b.y=Math.max(0,b.y-dt*b.t*22);b.o.position.y=(b.b0||0)+(b.t>8?-(b.t-8)*.25:b.y);if(!b.h&&b.t>(b.ht||.5)&&b.y<=0){b.h=1;burst(b.o.position.x,.2,b.o.position.z,16,"#ffffff",3,.4,.8,-6,.9);boomKick(b.o.position.x,b.o.position.z,b.R||1.6);if(b.R){burst(b.o.position.x,.3,b.o.position.z,26,"#c98a52",4.2,.3,.9,-7);V.onboss&&V.onboss("hit_slam");}}if(b.t>16||S.ph!=="def"){DYN.remove(b.o);BFX.bell.splice(i,1);}}
  var f=BFX.fly;if(f&&BFX.ball){f.t+=dt;var u=Math.min(1,f.t/f.w),o=BFX.ball.o;o.visible=true;o.scale.setScalar(f.r);o.position.set(f.x0+(f.x-f.x0)*u,f.y0*(1-u)+f.r*.5*u+Math.sin(u*Math.PI)*2.6,f.z0+(f.z-f.z0)*u);o.rotation.x+=dt*5;if(u>=1){BFX.fly=null;o.visible=false;burst(f.x,.5,f.z,34,"#ffffff",5,.6,1,-6,.95);boomKick(f.x,f.z,f.R);gust(f.x,f.z,f.R*1.4,5);}}
  if(BFX.ball&&!f&&!S.M.some(function(m){return m.cs&&m.cs.k==="ball";}))BFX.ball.o.visible=false;
  /* 멈춘 타워: 얼음은 얼음 덩이에 갇히고, 눈은 허리까지 묻히고, 기절은 별이 돔 */
  var seen={};if(S.ph==="def")S.T.forEach(function(t){if(!(t.zz>0))return;var a=TA[t.id];if(!a)return;seen[t.id]=1;var z=BFX.ice[t.id],P=a.o.position;
    if(!z){z=BFX.ice[t.id]={o:zMesh(t.zk),k:t.zk,v:0};DYN.add(z.o);}z.v=Math.min(1,z.v+dt*3.5);var e=Math.min(z.v,Math.min(1,t.zz*2.5)),h=a.h*BIG;z.o.visible=true;
    if(t.zk==="ice"){z.o.position.set(P.x,P.y+h*.42,P.z);z.o.scale.set(1.05,h*.56*(.4+.6*e),1.05);z.o.material.opacity=.56*e;}
    else if(t.zk==="snow"){z.o.position.set(P.x,P.y,P.z);z.o.scale.set(1.2*e,h*.4*e+.01,1.2*e);}
    else{z.o.position.set(P.x,P.y+h+.3,P.z);z.o.scale.setScalar(.75*e+.01);z.o.children.forEach(function(k,j){var g=TIME*2.4+j*2.09;k.position.set(Math.cos(g)*.8,0,Math.sin(g)*.8);k.quaternion.copy(cam.quaternion);});}});
  for(var k in BFX.ice)if(!seen[k]){var q=BFX.ice[k];if(q.k!=="stun"&&q.k!=="slam"){var w=q.o.position;burst(w.x,w.y+.4,w.z,10,q.k==="ice"?"#cdeeff":"#ffffff",2.4,.24,.7,-6,.9);}DYN.remove(q.o);delete BFX.ice[k];}
  if(S.ph==="def")S.T.forEach(function(t){if((t.lz>0||t.wnd>0)&&Math.random()<dt*4){var a=TA[t.id];if(a)puff(a.o.position.x+rnd(.7),a.o.position.y+a.h*BIG*.9,a.o.position.z+rnd(.7),0,-.9,0,.2,.05,1,"#a99bff",.75,0);}});
}
var zG={};function zMesh(k){var m,g;
  if(k==="ice"){g=zG.i=zG.i||new T.CylinderGeometry(.62,.95,2,7);m=new T.Mesh(g,new T.MeshPhongMaterial({color:"#8fd0ff",specular:"#ffffff",shininess:60,transparent:true,opacity:.4,depthWrite:false,flatShading:true}));m.rotation.y=Math.random()*6;return m;}
  if(k==="snow"){if(!zG.s){g=zG.s=new T.SphereGeometry(1,18,8,0,6.284,0,1.57);var P=g.attributes.position,i;for(i=0;i<P.count;i++){var x=P.getX(i),y=P.getY(i),z=P.getZ(i),q=1+.1*Math.sin(x*4.1+1)*Math.cos(z*3.7)+(y<.12?.22:0);P.setXYZ(i,x*q,y*(1+.12*Math.sin(x*3+z*5)),z*q);}g.computeVertexNormals();}g=zG.s;m=new T.Mesh(g,new T.MeshLambertMaterial({color:"#f4f8ff"}));m.receiveShadow=true;return m;}
  g=zG.o=zG.o||starG();zG.m=zG.m||new T.MeshBasicMaterial({color:"#ffd25e"});m=new T.Group();for(var i=0;i<3;i++){var q=new T.Mesh(g,zG.m);m.add(q);}return m;}
/* 돌진할 길: 이음매가 겹치지 않게 한 장으로 잇는 띠(바탕 + 차오르는 부분) */
function way(r,s0,s1,f){var W=BFX.way,n=36,i,q,j;if(!W){W=BFX.way=[0,1].map(function(k){var g=new T.BufferGeometry(),ix=[];for(i=0;i<n;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setAttribute("position",new T.BufferAttribute(new Float32Array((n+1)*6),3));g.setIndex(ix);
    var m=new T.Mesh(g,new T.MeshBasicMaterial({color:OC,transparent:true,opacity:k?.42:.24,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.frustumCulled=false;m.renderOrder=3;sc.add(m);return m;});}
  BFX.wayT=TIME;W.forEach(function(m,k){var P=m.geometry.attributes.position,e=k?s0+(s1-s0)*f:s1,w=k?.95:1.15;for(i=0;i<=n;i++){q=SD.pos(r,s0+(e-s0)*i/n);j=i*2;P.setXYZ(j,q.x-q.dz*w,.1+k*.01,q.z+q.dx*w);P.setXYZ(j+1,q.x+q.dz*w,.1+k*.01,q.z-q.dx*w);}P.needsUpdate=true;m.visible=true;});}
/* 바닥 예고: 주황색이 서서히 차오름 */
function bossMarks(disc,mr){if(S&&S.ph==="def")S.M.forEach(function(m){var g=m.aim;if(!g||m.hp<=0)return;var f=clamp(g.t/g.T,0,1);disc(g.x,g.z,g.r,OC,.16);disc(g.x,g.z,Math.max(.05,g.r*f),OC,.34);mr(g.x,g.z,g.r,OC,1);});if(BFX.way&&BFX.wayT!==TIME)BFX.way.forEach(function(m){m.visible=false;});for(var zk_ in ZN)if(ZN[zk_].tm!==TIME)ZN[zk_].visible=false;if(!S||S.ph!=="def")return;if(S.gl&&S.gl.c){var gc=S.gl.c,gf=clamp(gc.t/gc.T,0,1);disc(gc.x,gc.z,gc.r,OC,.16);disc(gc.x,gc.z,Math.max(.05,gc.r*gf),OC,.34);mr(gc.x,gc.z,gc.r,OC,1);}S.M.forEach(function(m){if(m.k==="lgnome"&&m.hp>0&&!(m.lo>=3)){mr(m.x,m.z,2.5*SD.C,"#ffc870",.45);disc(m.x,m.z,2.5*SD.C,"#ffc870",.07);}var c=m.cs;if(!c)return;var f=clamp(c.t/c.T,0,1),O=OC;
  if(m.k==="gloom")return gloomMarks(disc,mr,m,c,f);
  if(c.k==="whip"){var wi_=c.cut?"h":"w";zone(wi_+"0","fan",c.x,c.z,c.a,c.r,c.w,.2);zone(wi_+"1","fan",c.x,c.z,c.a,Math.max(.05,c.r*f),c.w,.3);return;}
  if(c.k==="wind"){zone("w0","band",c.x,c.z,c.a+Math.PI/2,c.l,c.w,.18);zone("w1","band",m.x+Math.sin(c.a)*c.l*f,m.z+Math.cos(c.a)*c.l*f,c.a+Math.PI/2,Math.max(.05,c.l*f),c.w,.28);return;}
  if(c.k==="harp"){mr(c.x,c.z,c.r,O,.8);mr(c.x,c.z,Math.max(.1,c.r*f),O,.4);return;}
  if(c.k==="plow"&&S.gn&&S.gn.xl>=0)way(S.gn.xl,2,24,f);
  if(c.k==="paw"){var a=SD.pos(m.r,c.s1);way(m.r,c.s0,c.s1,f);mr(a.x,a.z,1.6*SD.C,O,1);disc(a.x,a.z,1.6*SD.C,O,.16);disc(a.x,a.z,1.6*SD.C*f,O,.3);return;}
  if(c.k==="breath"){mr(m.x,m.z,1+c.r*f*.98,O,.5);return;}
  disc(c.x,c.z,c.r,O,.16);disc(c.x,c.z,Math.max(.05,c.r*f),O,.34);mr(c.x,c.z,c.r,O,1);});}
/* 그물 덫에 걸린 몹: 자루 안으로 모여 떠올라 버둥거리다가, 풀리면 제자리로 내려옴 */
function inNet(q,a,dt){
  var t=q.nt&&q.stn>0&&TA[q.nt];if(t&&t.hd>TIME)a.nv=t.sk&&t.sk.sock_catch?t.sk.sock_catch.getWorldPosition(a.nv&&a.nv.own?a.nv:Object.assign(new T.Vector3(),{own:1})):t.o.position;a.nw=(a.nw||0)+((t&&t.hd>TIME?1:0)-(a.nw||0))*Math.min(1,dt*8);if(a.nw<.01){a.nw=0;if(!a.nz)return;a.nz=0;a.o.rotation.z=0;return;}if(!a.nv)return;
  a.nz=1;var k=a.nw,g=(parseInt(String(q.id).slice(1),10)||0)*2.4,p=a.o.position;p.x+=(a.nv.x+Math.sin(g)*.42-p.x)*k;p.z+=(a.nv.z+Math.cos(g)*.42-p.z)*k;p.y+=k*((a.nv.own?a.nv.y-.1:.62)+.32*(g%1)+Math.sin(TIME*3.1)*.04);a.o.rotation.z=k*(.35*Math.sin(g)+Math.sin(TIME*13+g)*.13);}
/* 길 가운데가 모델의 한가운데에서 비낀 만큼(크게 그린 값) */
var SIDE={sluice:.3,maker:.3};
/* 녹은 물결: 길을 따라 휘는 띠 한 장. 앞머리는 솟은 물마루, 뒤는 얇게 깔리다 스러지는 물. 끝나면 잦아들며 사라짐 */
var WAVES={},wvM=null,WN=26,WK=8;
function dropWave(k){var w=WAVES[k];if(!w)return;sc.remove(w.m);w.m.geometry.dispose();delete WAVES[k];}
function waveUpd(dt){var sn={},k,w;(S.RB||[]).forEach(function(q){if(!q.wv)return;sn[q.id]=1;if(q.w>0)return;w=WAVES[q.id];if(!w){var g=new T.BufferGeometry(),ix=[],i,j,n=(WN+1)*(WK+1);for(i=0;i<WN;i++)for(j=0;j<WK;j++){var a=i*(WK+1)+j,b=a+WK+1;ix.push(a,b,a+1,b,b+1,a+1);}
      g.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3));g.setAttribute("color",new T.BufferAttribute(new Float32Array(n*4),4));g.setIndex(ix);if(!wvM)wvM=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
      w=WAVES[q.id]={m:new T.Mesh(g,wvM),r:q.r,s0:q.s,s:q.s,a:0,e:0};w.m.frustumCulled=false;w.m.renderOrder=4;sc.add(w.m);}w.s=q.s;w.a=Math.min(1,w.a+dt*4);
    if(q.x!=null&&Math.random()<dt*(SOFT?12:36)){var p=SD.pos(q.r,Math.max(0,q.s)),o=rnd(2.6);puff(p.x-p.dz*o,.75+Math.random()*.3,p.z+p.dx*o,-p.dx*3+rnd(.8),1.4,-p.dz*3+rnd(.8),.2,.35,.55,"#ffffff",.8,-6);}});
  for(k in WAVES){w=WAVES[k];if(!sn[k]){w.a-=dt*1.1;w.e+=dt;if(w.a<=0){dropWave(k);continue;}}
    var P=w.m.geometry.attributes.position,Cc=w.m.geometry.attributes.color,L=Math.min(8.5,w.s0-w.s+.6),n=0;
    for(var i_=0;i_<=WN;i_++){var u=i_/WN,d=u*u*L,p_=SD.pos(w.r,Math.max(0,w.s-.5+d)),cr=Math.sin(Math.PI*clamp(d/2.1,0,1)),sharp=d<.7?d/.7:1;for(var j_=0;j_<=WK;j_++){var v=j_/WK*2-1,ed=1-Math.pow(Math.abs(v),4),wob=.09*Math.sin(v*7+TIME*6+w.r)+.06*Math.sin(d*5-TIME*8),h=.1+(.95*cr*(.55+.45*ed)+wob*(cr+.25))*ed*clamp(w.a*1.4,0,1),wd=1.75+.14*Math.sin(d*2.2+TIME*3);
        P.setXYZ(n,p_.x-p_.dz*v*wd,Math.max(.09,h),p_.z+p_.dx*v*wd);var fo=clamp(cr*1.25-.55+wob*2,0,1)*(d<1.5?1:.5),al=w.a*(d<2.1?.9:.62*(1-(d-2.1)/Math.max(.1,L-2.1)))*(.25+.75*ed)*sharp;
        var st_=.5+.5*Math.sin(v*11+Math.sin(d*2.4-TIME*5)*1.6+d*3);fo=clamp(fo+(d>1.2?.28*st_*st_:0),0,1);Cc.setXYZW(n,.05+.9*fo,.42+.55*fo,.55+.43*fo,clamp(al,0,1));n++;}}
    P.needsUpdate=Cc.needsUpdate=true;}}
/* 눈사람: 공방에서 태어나(spawn) 걷고(move) 끌어안고(hug, hold) 무너짐(break). 눈더미는 잠깐 뒤 가라앉음 */
var MEN={};
function menUpd(dt){var sn={},k,a;(S.MN||[]).forEach(function(q){sn[q.id]=1;a=MEN[q.id];if(!a){a=MEN[q.id]=mk("tw_maker_man_"+(q.v?"b":"a"),q.x,q.z);var t=TA[q.by];if(t&&t.sk&&t.sk.sock_make){t.sk.sock_make.getWorldPosition(tmp);a.o.position.set(tmp.x,.1,tmp.z);}a.ry=q.f;a.o.rotation.y=q.f;a.once("spawn",null,3);a.sT=0;}
    if(!a.sT&&a.mx){a.sT=1;if(q.st===0){a.one=0;a.once("spawn",null,3);}}
    if(q.st>0){var K=Math.min(1,dt*(q.st===1?3.5:9));a.o.position.x+=(q.x-a.o.position.x)*K;a.o.position.z+=(q.z-a.o.position.z)*K;a.o.position.y+=(mndY(a.o.position.x,a.o.position.z)-a.o.position.y)*K;face(a,q.f,dt);}
    if(q.st===3){if(!a.bk){a.bk=1;a.one=0;a.go("break",1,false,.08);a.base="break";a.one=99;}if(q.t>1.7)a.o.position.y-=dt*1.1;}else a.loop(q.st===2?"hold":"move",q.st===1?1.1:1);
    if(q.st===1&&Math.random()<dt*5)puff(a.o.position.x+rnd(.5),.12,a.o.position.z+rnd(.5),rnd(.4),.4,rnd(.4),.2,.25,.5,"#ffffff",.6);a.upd(dt);});
  for(k in MEN)if(!sn[k]){MEN[k].dead=1;DYN.remove(MEN[k].o);delete MEN[k];}}
var BAGS={},BALLS={};
function netUpd(dt){var k,t,b,on;for(k in TA){t=TA[k];if(t.tk!=="net")continue;on=t.hd>TIME?1:0;b=BAGS[k];if(!b){if(!on||LIST.models["tw_net"])continue;var m=MD["xx_bag"+(/_up/.test(t.nn)?"_up":"")];b=BAGS[k]={o:m.g.clone(),v:0};DYN.add(b.o);}
    b.v+=(on-b.v)*Math.min(1,dt*9);var s=.25+.75*b.v;b.o.visible=b.v>.04;b.o.position.set(t.o.position.x,.25+.85*b.v+Math.sin(TIME*3.1)*.04*b.v,t.o.position.z);b.o.scale.set(s*1.05,s*(1+.03*Math.sin(TIME*12)),s*1.05);b.o.rotation.z=Math.sin(TIME*2.6)*.06*b.v;}
  for(k in BAGS)if(!TA[k]){DYN.remove(BAGS[k].o);delete BAGS[k];}}
/* 굴러가는 눈덩이: 굴러갈수록 커짐 */
function ballUpd(dt){var sn={};(S.RB||[]).forEach(function(q){if(q.w>0||q.x==null||q.wv)return;sn[q.id]=1;var b=BALLS[q.id],r=q.rad*(.7+.45*Math.min(1,1-(q.s-q.s1)/14));if(!b){var bn="tw_roll_ball"+(q.bst?"_up":""),m=MD[bn];if(!m||!m.g){if(!m)model(bn);return;}b=BALLS[q.id]={o:m.g.clone(),i:new T.Group(),x:q.x,z:q.z,r:r};var by=TA[q.by];if(by&&by.sk&&by.sk.sock_ball){by.sk.sock_ball.getWorldPosition(tmp);b.x=tmp.x;b.z=tmp.z;b.r=/_up$/.test(by.nn)?.54:.4;}b.i.add(b.o);DYN.add(b.i);}
    var k=Math.min(1,dt*14),dx=(q.x-b.x)*k,dz=(q.z-b.z)*k,d=Math.hypot(dx,dz);b.x+=dx;b.z+=dz;if(d>1e-4)b.i.rotation.y=Math.atan2(dx,dz);r=b.r+=(r-b.r)*Math.min(1,dt*3);b.o.rotation.x+=d/r;b.o.scale.setScalar(r);b.i.position.set(b.x,r*.95,b.z);
    if(Math.random()<dt*(SOFT?8:18))puff(b.x+rnd(r),.2,b.z+rnd(r),rnd(.8),.7,rnd(.8),.3,.6,.6,"#ffffff",.7);});
  for(var k_ in BALLS)if(!sn[k_]){DYN.remove(BALLS[k_].i);delete BALLS[k_];}}
function corpses(dt){
  for(var i=corpse.length-1;i>=0;i--){var c=corpse[i];c.t+=dt;c.a.upd(dt);var h=c.a.boss?Math.max(3.8,c.a.boss==="gloom"?5.2:0):2.6;if(c.t>h){c.a.o.scale.setScalar(c.a.sc*Math.max(.01,1-(c.t-h)*2));if(c.t>h+.3&&!c.p){c.p=1;burst(c.a.o.position.x,.3,c.a.o.position.z,6,"#ffffff",1.2,.35,.8,-1,.7);}}if(c.t>h+.5){DYN.remove(c.a.o);corpse.splice(i,1);}}
}
/* 끌려 내려온 나는 몹: 내려앉아 바닥에서 파닥이고, 그물에 덮였으면 몸부림. 풀리면 다시 날아오름. 파닥이는 중이면 참 */
function landed(q,a,dt){
  if(!q.fly)return false;var C_=a.mx?a.m.clips:{},gd=q.gr>0;
  if(C_.ground_in&&a.gd!==gd){if(gd||a.gd)a.once(gd?"ground_in":"ground_out",null,3);a.gd=gd;}
  a.lf=(a.lf||0)+((gd?-1:0)-(a.lf||0))*Math.min(1,dt*(gd?5:3));a.b.position.y=(a.pl?1.5:(a.m?a.m.lift:0))*(1+a.lf);if(a.pl)a.o.children[0].position.y=a.b.position.y;
  var net=gd&&q.gw==="n";a.strug=(a.strug||0)+((net?1:gd&&q.gw==="h"?.35:0)-(a.strug||0))*Math.min(1,dt*6);if(a.strug<.02)a.strug=0;
  if(gd&&C_.grounded){a.loop("grounded",net?1.5:1);return true;}return false;
}
function bury(k,M){var a=M[k];delete M[k];if(corpse.length>18||!a.fellBy){a.dead=1;DYN.remove(a.o);return;}
  var bn=a.n+"_break";if(!SOFT&&(MOB||a.many)&&has(bn+"_lo"))bn+="_lo";if(has(bn)){var m=MD[bn];if(m&&m.g){a.build(m);a.go("down",1,false,0,.001);a.down=true;}else{model(bn);a.fell();}}else a.fell();if(a.wB){if(a.wG)a.go("down",1,false,.35,1.05);a.upd=(function(u){return function(dt){u.call(a,dt);a.o.position.y-=a.o.position.y*Math.min(1,dt*5);};})(a.upd);}a.fallY=a.b.position.y;if(a.torn&&a.cpK&&a.cpB===a.b)a.upd=(function(u){return function(dt){u.call(a,dt);a.tq=Math.max(0,a.tq-dt*1.6);if(a.tq>0)a.cpK.rotateX(-.62*a.tq*a.tq*(3-2*a.tq));};})(a.upd);   /* 찢어져 젖혀진 갓은 쓰러지는 동안 천천히 down 의 갓으로 이어짐 */if(!a.m||a.b.position.y>.3)a.sink=1;corpse.push({a:a,t:0});if(a.sink)a.upd=(function(u){return function(dt){u.call(a,dt);a.b.position.y=Math.max(0,a.b.position.y-dt*4);};})(a.upd);}
/* 상한 정도(남은 체력 비율)에 맞춰 dmg1·dmg2 를 한 번 틀고, 그 뒤로는 상한 채 쉬는 동작으로 */
function worn(a,f){
  var st=f<.34?2:f<.67?1:0;
  if(a.dst&&a.m.clips.fix&&st<a.dst){if(a.one>0)return;a.dst--;var fc=a.dst?"fix_d2":"fix";if(a.go(fc,1,false,.1)){a.base=a.dst?"idle_d1":"idle";a.bsp=1;a.one=a.m.clips[fc].duration-.05;a.pri=3;if(a.op)a.rd.once("fix",null,3);[.45,.85].forEach(function(t){Q.push([t,function(){var p=a.o.position;burst(p.x+rnd(.8),1.3,p.z+.3,5,"#ffd08a",1.2,.14,.45,-4,.9);}]);});}return;}
  if(a.dst&&!st&&S&&S.ph!=="def"){a.dst=0;a.base="";a.loop("idle");return;}
  if((a.dst||0)>=st)return;
  a.dst=st;V.onbld&&V.onbld(a.n,"dmg",st);var dc=a.m.clips["dmg"+st],w=a.m.clips["idle_d"+st]?"idle_d"+st:"idle";
  if(dc&&a.go("dmg"+st,1,false,.1)){a.base=w;a.bsp=1;a.one=dc.duration-.05;a.pri=3;}else{a.base="";a.loop(w);}
}
/* 길 위 장치의 부품 움직임. 요격 터렛: 몸통 대신 yaw·pitch 만 겨눔. 관을 돌아가며 쏘고, 쏜 관의 화살은 잠깐 뒤 다시 밀려 올라옴.
   그물: 묶는 동안 hold, 풀리면 reset. 굴림대: 굴린 뒤 reload */
function devMove(a,q,dt,g){
  if(!a.mx)return;var c=a.m.clips;
  if(q.k==="net"&&c.hold){var on=a.hd>TIME;if(on)a.hw=1;else if(a.hw){a.hw=0;if(!q.gone)a.once("reset",null,2);}}
  else if(/^(roll|skynet|flak)$/.test(q.k)&&a.rl&&a.one>0&&a.one<.06&&c.reload){a.rl=0;a.one=0;a.pri=0;if(!q.gone)a.once("reload",null,1);}
  if((q.k==="aa"||q.k==="skynet"||q.k==="flak")&&c.reload){var A=aaOf(a),f=TIME-(a.fT||-9)<1.1&&who(a.lt),b=f,p=a.o.position,t=0,d;if(!b){d=1e9;S.M.forEach(function(m){var e=Math.hypot(m.x-p.x,m.z-p.z);if(m.hp>0&&m.fly&&e<d&&e<(q._s||SD.sOf(S,q)).R*1.25){d=e;b=who(m.id);}});}
    A.yT=wrapA((b?Math.atan2(b.o.position.x-p.x,b.o.position.z-p.z):g)-a.o.rotation.y);if(b){d=Math.hypot(b.o.position.x-p.x,b.o.position.z-p.z);t=Math.atan2(mid(b)-p.y-a.h*BIG*.62,d);A.pT=clamp(t,(q.k==="aa"?-35:5)*D2R,70*D2R)-45*D2R;}else A.pT=-20*D2R;}
  if(q.k==="steam"&&Math.random()<dt*((a.stT||0)>TIME?48:9)){a.sock("sock_steam"+(1+Math.floor(Math.random()*4)),tmp,.3,0);puff(tmp.x,tmp.y,tmp.z,rnd(.2),(a.stT||0)>TIME?1.7:.7,rnd(.2),.42,.6,1.4,"#ffffff",.62);}
  if(q.k==="sluice"){if(a.fl&&a.one>0&&a.one<.06&&c.fill){a.fl=0;a.one=0;a.pri=0;a.once("fill",null,1);}
    var wt=TIME-(a.slT||-9);if(wt>.7&&wt<2.5&&Math.random()<dt*(SOFT?14:34)){a.sock("sock_flow",tmp,1,1);puff(tmp.x+rnd(1.4),tmp.y+rnd(.4),tmp.z+rnd(.6),Math.sin(a.o.rotation.y)*2.4+rnd(.6),.6,Math.cos(a.o.rotation.y)*2.4+rnd(.6),.34,.5,.6,"#d9f6f4",.7,-6);}
    if(Math.random()<dt*(wt>4&&wt<8?16:5)){a.sock("sock_mill",tmp,1,1);puff(tmp.x+rnd(.2),tmp.y,tmp.z+rnd(.2),rnd(.3),.2,rnd(.3),.16,.12,.6,"#d9f6f4",.75,-5);}}
  if(q.k==="maker"&&a.one>0&&TIME-(a.mkT||-9)<1.9&&Math.random()<dt*14){a.sock("sock_make",tmp,.4,1);puff(tmp.x+rnd(1),tmp.y+.3,tmp.z+rnd(1),rnd(1.2),.8,rnd(1.2),.24,.3,.6,"#ffffff",.75);}
  if(q.k==="heart"){var gl=glowOf(a);if(gl){var gt=TIME-(a.htT||-9),gv=gt<1?.55+1.05*gt*gt*(3-2*gt):gt<2.4?1.6-1.05*(gt-1)/1.4:.55;gl.emissiveIntensity=gl.userData.b0*gv/.55;}if(Math.random()<dt*2){a.sock(Math.random()<.5?"sock_steamL":"sock_steamR",tmp,.9,0);puff(tmp.x,tmp.y,tmp.z,rnd(.15),.6,0,.16,.3,1.5,"#fff3e2",.4);}}
  if(q.k==="fixwall"&&Math.random()<dt*1.6){a.sock("sock_smoke"+(1+Math.floor(Math.random()*2)),tmp,1,0);puff(tmp.x,tmp.y,tmp.z,rnd(.1),.5,0,.14,.25,1.4,"#d6d2cc",.35);}
}
/* 빛나는 재질은 이 모델만의 것으로 하나 떠서 밝기를 바꿈 */
function glowOf(a){if(a.glB===a.b)return a.glM;a.glB=a.b;a.glM=null;a.b.traverse(function(o){if(!o.isMesh)return;var L=Array.isArray(o.material)?o.material:[o.material];L.forEach(function(m,i){if(m.name!=="glow")return;if(!a.glM){a.glM=m.clone();a.glM.userData={b0:m.emissiveIntensity};}if(Array.isArray(o.material))o.material[i]=a.glM;else o.material=a.glM;});});return a.glM;}
function aaOf(a){var A=a.aa;if(A&&A.B===a.b)return A;if(!tbA){tbA=new T.Vector3();tbQ=new T.Quaternion();tbP=new T.Quaternion();}A=a.aa={B:a.b,y:0,p:0,yT:0,pT:0,i:0,T:[],yw:a.b.getObjectByName("yaw"),pt:a.b.getObjectByName("pitch")};
  for(var i=1,o;(o=a.b.getObjectByName("dart"+i));i++)A.T.push({d:o,b:a.b.getObjectByName("brl"+i),m:a.b.getObjectByName("muzzle"+i),t:9,s:o.scale.clone()});A.T.forEach(function(q){q.p=q.b&&q.b.position.clone();});A.q0=A.yw.quaternion.clone();A.q1=A.pt.quaternion.clone();if(A.T[0])a.sk.sock_muzzle=A.T[0].m;else{a.sk.sock_muzzle=a.b.getObjectByName("muzzle1");a.sk.sock_muzzle2=a.b.getObjectByName("muzzle2")||a.sk.sock_muzzle;}return A;}
/* 동작을 셈한 뒤에 부름 */
function aaPose(a,dt){var A=a.aa;if(!A||A.B!==a.b)return;var k=Math.min(1,dt*9);if(a.down)A.yT=A.pT=0;A.y+=wrapA(A.yT-A.y)*k;A.p+=(A.pT-A.p)*k;
  A.yw.quaternion.copy(A.q0);A.pt.quaternion.copy(A.q1);turnBy(A.yw,0,A.y,a);turnBy(A.pt,1,-A.p,a);
  A.T.forEach(function(q){q.t+=dt;var u=q.t<.75?.001:q.t<1.15?(q.t-.75)/.4:1;if(!a.down)q.d.scale.copy(q.s).multiplyScalar(Math.max(.001,u*u*(3-2*u)));if(q.b&&q.t<.6&&q.r0&&!a.down){q.b.position.copy(q.p);var z=Math.sin(Math.min(1,q.t/.08)*Math.PI/2)*(1-Math.max(0,(q.t-.08)/.32));q.b.position.addScaledVector(q.r0,-.16*z);}});}
/* 뼈를 세계 축으로 돌림. x 가 1 이면 겨눈 방향의 오른쪽 축(위아래) */
var tbA,tbQ,tbP;
function turnBy(b,x,g,a){if(!b)return;b.updateWorldMatrix(true,false);if(x){var r=a.o.rotation.y+a.aa.y;tbA.set(Math.cos(r),0,-Math.sin(r));}else tbA.set(0,1,0);tbQ.setFromAxisAngle(tbA,g);b.parent.getWorldQuaternion(tbP);b.quaternion.premultiply(tbP.clone().invert().multiply(tbQ).multiply(tbP));}
/* 한 발: 다음 관이 쏘고, 화살은 그 관 끝에서 나감 */
function aaShot(a){if(!a||!a.mx||!a.m.clips.reload)return;var A=aaOf(a),q=A.T[A.i++%A.T.length],o=q.b;q.t=0;a.sk.sock_muzzle=q.m;if(o&&q.m){o.updateWorldMatrix(true,true);var v=q.m.getWorldPosition(new T.Vector3()),w=q.d.getWorldPosition(new T.Vector3());v.sub(w);if(v.lengthSq()<1e-6)return;v.normalize();o.parent.getWorldQuaternion(tbP);q.r0=v.applyQuaternion(tbP.invert());}}
/* 부서진 길 위 장치: break 의 끝 모습이 싸움이 끝날 때까지 바닥에 남음. 없으면 그냥 치움 */
function wreck(k){var a=TA[k];delete TA[k];if(!a.mx||!a.m.clips["break"]||S.ph!=="def"){a.dead=1;DYN.remove(a.o);return;}
  a.one=0;a.go("break",1,false,.05);a.down=true;WR.push(a);}
/* ───────── 화염 방사기의 불 ─────────
   몹: 엔진의 m.bu(남은 초)를 따라 몸에 불꽃이 붙고 꺼질 때 작아짐. 땅: 불길이 닿은 곳이 잠깐 타고(FB초) 녹은 자국이 남았다가 사라짐(보이기만).
   불꽃·자국은 각각 한 번에 그림. iP = 자리·크기, iD = 흔들림·세기·높이비·기울기 */
var FN=72,GN_=26,FB=1.7,GL=8,flm,gnm,GF=[];
function fireInit(){
  flm=quadGeo(FN,[["iP",4],["iD",4]]);gnm=quadGeo(GN_,[["iP",4],["iD",4]]);
  var m=new T.Mesh(flm.g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},
    vertexShader:"attribute vec4 iP;attribute vec4 iD;varying vec2 u;varying vec4 d;void main(){u=uv;d=iD;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=vec2(position.x+iD.w*uv.y*uv.y,(position.y+.42)*iD.z)*iP.w;v.z+=.9;gl_Position=projectionMatrix*v;}",
    fragmentShader:"varying vec2 u;varying vec4 d;uniform float t;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}void main(){float y=u.y,k=d.x*6.28;float w=(sin(y*7.-t*5.5+k)*.09+sin(y*13.-t*8.+k*2.)*.045)*(.25+y*1.3);float x=(u.x-.5+w)*2.;float n=vn(vec2(u.x*5.+k*3.,y*4.5-t*3.2+k))*.65+vn(vec2(u.x*10.-k,y*8.-t*5.))*.35;float e=.86*sqrt(max(y,0.)*3.2)*(1.-y)*(1.-y*.2)+.02;float f=1.-abs(x)/max(e,.001)-(n-.5)*(.5+y*1.6);float q=fwidth(f)*1.2+.01;float a=smoothstep(0.,q,f)*smoothstep(0.,.05,y)*smoothstep(1.,.93,y)*smoothstep(.02,.35,d.y);if(a<.02)discard;float g=f-y*.55-.12;vec3 o=mix(vec3(.9,.34,.13),vec3(1.,.62,.2),smoothstep(0.,q,g+.1));o=mix(o,vec3(1.,.85,.45),smoothstep(0.,q,g-.14));if(d.x>9.5){o=mix(vec3(.16,.36,.93),vec3(.3,.68,1.),smoothstep(0.,q,g+.1));o=mix(o,vec3(.84,.97,1.),smoothstep(0.,q,g-.14));}gl_FragColor=vec4(o,a*.95);}"}));
  m.frustumCulled=false;m.renderOrder=6;sc.add(m);flm.m=m;
  var n=new T.Mesh(gnm.g,new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:"attribute vec4 iP;attribute vec4 iD;varying vec2 u;varying vec4 d;void main(){u=(uv-.5)*2.;d=iD;gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+position.x*iP.w,iP.y,iP.z-position.y*iP.w,1.);}",
    fragmentShader:"varying vec2 u;varying vec4 d;void main(){float g=atan(u.y,u.x),r=length(u)*(1.+.13*sin(g*3.+d.x*6.28)+.08*sin(g*7.+d.x*17.));float q=fwidth(r)*1.3;float a=(smoothstep(1.,1.-q,r)*.45+smoothstep(.78,.78-q,r)*.55)*d.y;if(a<.01)discard;vec3 c=mix(vec3(.42,.44,.62),vec3(.25,.22,.31),smoothstep(.78,.78-q,r));c=mix(c,d.x>9.5?vec3(.2,.5,.95):vec3(.86,.36,.13),step(.02,d.z)*smoothstep(.62*d.z,.62*d.z-q,r+.12*sin(g*5.+d.x*9.)));gl_FragColor=vec4(c,a*.72);}"}));
  n.frustumCulled=false;n.renderOrder=2;sc.add(n);gnm.m=n;
}
function scorch(e){
  var i,j,k,x,z,q,r,n;
  for(i=0;i<2;i++){k=e.a+rnd(1.1);r=e.r*(.38+Math.random()*.55);x=e.x+Math.sin(k)*r;z=e.z+Math.cos(k)*r;q=null;
    for(j=0;j<GF.length;j++)if(Math.hypot(GF[j].x-x,GF[j].z-z)<.75){q=GF[j];break;}
    if(q){q.f=TIME+FB;continue;}
    if(GF.length>=GN_)GF.shift();n=.62+Math.random()*.3;GF.push({x:x,z:z,r:n,bl:e.u?10:0,s:Math.random(),b:TIME,f:TIME+FB});}
}
function fireUpd(dt){
  var P=flm.o.iP.array,D=flm.o.iD.array,n=0,L=[],i,j,k,a,q;
  function flame(x,y,z,s,ph,st,hr,ln){if(n>=FN)return;P[n*4]=x;P[n*4+1]=y;P[n*4+2]=z;P[n*4+3]=s;D[n*4]=ph;D[n*4+1]=st;D[n*4+2]=hr;D[n*4+3]=ln;n++;}
  S.M.forEach(function(m){a=MA[m.id];if(!a)return;var on=m.hp>0&&m.bu>0?Math.min(1,m.bu/.9):0;if(on)a.fb=m.bh?10:0;a.fi=(a.fi||0)+(on-(a.fi||0))*Math.min(1,dt*7);if(a.fi>.03)L.push(a);});
  corpse.forEach(function(c){a=c.a;if(a.fi>.03){a.fi=Math.max(0,a.fi-dt*1.1);L.push(a);}});
  var per=L.length>14?2:L.length>8?3:4,sm=Math.min(1,(SOFT||MOB?6:12)/(L.length||1));
  L.forEach(function(a){var p=a.o.position,h=Math.min(3.4,a.h*a.o.scale.y),w=h*.24,s=.3+h*.2,f=a.fi;if(a.fs==null)a.fs=Math.random();
    for(i=0;i<per;i++){k=a.fs+i*.37;flame(p.x+[-.75,.7,.05,-.15][i]*w,p.y+h*[.3,.42,.68,.12][i],p.z+(i===3?w*.6:0),s*[1,.9,1.05,.8][i]*(.35+.65*f),k+(a.fb||0),Math.min(1,f*1.4),1.45+.12*Math.sin(TIME*2.3+k*9),.1*Math.sin(TIME*1.9+k*6));}
    if(Math.random()<dt*3*sm)puff(p.x+rnd(w),p.y+h*1.05,p.z,rnd(.2),1,0,.26,.4,1.3,"#4c4c5a",.34*f);});
  GF=GF.filter(function(g){return TIME-g.f<GL&&TIME>=g.b-1;});
  GF.forEach(function(g){var v=Math.min(1,(TIME-g.b)*3,Math.max(0,(g.f-TIME)/.8));if(v<=.02)return;for(j=0;j<2;j++){k=g.s+j*.43;flame(g.x+(j?.24:-.2)*g.r*1.5,.08,g.z+(j?.16:-.12),(.5+g.r*.3)*(j?.78:1)*(.3+.7*v),k+(g.bl||0),Math.min(1,v*1.5),1.25+.1*Math.sin(TIME*2.6+k*8),.08*Math.sin(TIME*2+k*5));}
    if(Math.random()<dt*.5)puff(g.x,.5,g.z,rnd(.2),.8,0,.24,.35,1.3,"#6a6a78",.2);});
  if(S&&S.ph==="def")S.T.forEach(function(t){if(!(t.op>0)||t.k!=="firegate"||t.dn>0)return;a=TA[t.id];if(!a||!a.mx)return;var u=Math.min(1,(3-t.op-.3)*4)*Math.min(1,t.op*4);if(u<=0)return;var fx=Math.sin(a.o.rotation.y),fz=Math.cos(a.o.rotation.y);
    for(j=0;j<2;j++){a.sock(j?"sock_fireR":"sock_fireL",tmp,.4,.4);var x0=tmp.x,y0=tmp.y,z0=tmp.z,cx=t.x+fx*2.3,cz=t.z+fz*2.3;for(i=0;i<4;i++){k=((TIME*1.15+i*.25+j*.12)%1);var w=Math.sin(Math.min(1,k*1.25)*Math.PI*.5);flame(x0+(cx-x0)*w,y0*(1-k)+.15,z0+(cz-z0)*w,(.55+k*.85)*u,i*.31+j*.5,Math.min(1,(1-k)*2.2)*u,1.3,.1*Math.sin(TIME*2+i));}}
    if(Math.random()<dt*7)puff(t.x+fx*2+rnd(1.2),1.2,t.z+fz*2+rnd(1),rnd(.2),1.4,0,.3,.5,1.2,"#4c4c5a",.28);});
  if(S)S.Z.forEach(function(z){if(z.k!=="cloud")return;var v=Math.min(1,z.t/1.2);if(Math.random()<dt*(SOFT?16:46)){var g=Math.random()*6.28,q=z.r*.75*Math.sqrt(Math.random());puff(z.x+Math.cos(g)*q,3+rnd(.35),z.z+Math.sin(g)*q,rnd(.15),0,rnd(.15),1.15*(.5+.5*v),.3,1.5,Math.random()<.3?"#d9e2f6":"#ffffff",.62*v);}
    if(Math.random()<dt*14){var g2=Math.random()*6.28,q2=z.r*Math.sqrt(Math.random());puff(z.x+Math.cos(g2)*q2,2.6,z.z+Math.sin(g2)*q2,0,-1.5,0,.09,0,1.5,"#ffffff",.95);}});
  flm.g.instanceCount=n;flm.o.iP.needsUpdate=flm.o.iD.needsUpdate=true;flm.m.visible=n>0;flm.m.material.uniforms.t.value=TIME;
  P=gnm.o.iP.array;D=gnm.o.iD.array;n=0;
  GF.forEach(function(g){var u=Math.min(1,(TIME-g.b)*1.6),o=TIME<g.f?1:1-(TIME-g.f)/GL;P[n*4]=g.x;P[n*4+1]=.085+n*.0006;P[n*4+2]=g.z;P[n*4+3]=g.r*2.5*(.5+.5*u);D[n*4]=g.s+(g.bl||0);D[n*4+1]=u*o;D[n*4+2]=Math.max(0,Math.min(1,(g.f-TIME)/1.2));n++;});
  gnm.g.instanceCount=n;gnm.o.iP.needsUpdate=gnm.o.iD.needsUpdate=true;gnm.m.visible=n>0;
}
/* 불·연기. foe: 파란 불과 흰 냉기, 우리: 주황 불과 회색 연기 */
function fireAt(x,y,z,r,foe){var a=rnd(r*2),b=rnd(r);if(fxOn()){FS.blaze(x+a,y,z+b,foe);return;}puff(x+a,y,z+b+.3,rnd(.2),.9,0,.42,-.2,1.1,foe?"#5cc8ff":"#ff8a30",.6);puff(x+a,y+.5,z+b,rnd(.3),.8,0,.5,.55,2.4,foe?"#eaf4ff":"#5a5a68",.38);}
/* 성문·기지 */
function ownPlay(a,c,once){var k=a.m.clips[c];if(!k)return 0;var q=a.mx.clipAction(k);a.mx.stopAllAction();q.reset();q.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);q.clampWhenFinished=!!once;q.play();return k.duration;}
function ownReset(a){if(a&&a.mx){a.st=0;a.left=0;ownPlay(a,"idle");}}
/* 완성 모델이면 남은 체력에 맞춰 dmg1 → dmg2 → break. 사이에는 상한 채 쉬는 동작 */
function ownUpd(a,f,dt){
  a.mx.update(dt);var st=f<=0?3:f<.34?2:f<.67?1:0;if(a.st==null)ownReset(a);
  if(st>a.st){a.st=st;V.onbld&&V.onbld(a.n,st===3?"break":"dmg",st===3?0:st);a.left=ownPlay(a,st===3?"break":"dmg"+st,true);}
  else if(a.left>0&&a.st<3&&(a.left-=dt)<=0)ownPlay(a,"idle_d"+a.st);
  if(SOFT)ownFix(a);
}
/* 가속이 꺼진 컴퓨터: 멀쩡하거나 상한 채 가만히 있는 동안은 뼈 계산 없이 굳힌 모양으로 */
function ownFix(a){var q=a.st<3&&!(a.left>0);if(q&&a.fx!==a.st){a.mx.update(0);if(a.fb){a.o.remove(a.fb);a.fb.traverse(function(m){if(m.isMesh)m.geometry.dispose();});}var g=a.fb=baked(a.b);g.position.copy(a.b.position);g.quaternion.copy(a.b.quaternion);g.scale.copy(a.b.scale);a.o.add(g);a.fx=a.st;}
  a.b.visible=!q;if(a.fb)a.fb.visible=q;}
function gateReset(){ownReset(gateA);ownReset(baseA);if(!gateA||!gateA.b)return;gateA.shk=0;if(gateA.mx)return;gateA.b.rotation.set(0,0,0);gateA.b.position.y=0;gateA.k=0;}
function gateSync(dt){
  if(!gateA||!DEF.visible)return;var f=S.gate/SD.GATEHP,bf=S.base/SD.BASEHP;
  if(gateA.shk>0)gateA.shk-=dt;
  if(gateA.b&&!gateA.mx){var tk=f<=0?1:0;gateA.k=(gateA.k||0)+(tk-(gateA.k||0))*Math.min(1,dt*2.4);var e=gateA.k;gateA.b.rotation.x=e*1.42+(f<.34&&f>0?.1:f<.67&&f>0?.04:0)+Math.sin(gateA.shk*40)*Math.max(0,gateA.shk)*.06;gateA.b.position.y=e*.12;}
  else if(gateA.mx)ownUpd(gateA,f,dt);
  if(baseA&&baseA.mx)ownUpd(baseA,bf,dt);
  if(f<.67&&Math.random()<dt*(f<=0?3:f<.34?2.6:1.2))fireAt(rnd(2.6),f<=0?.2:1.3,9,.5,0);
  if(bf<.7&&Math.random()<dt*(bf<.35?3:1.3))fireAt(rnd(2.4),2.2,15.2,.8,0);
}
/* 주인공: 보드 게임의 동물 몸 + 무기별 동작 자료(hero/<동물>.json) */
var HJ={},HG={};
/* 레서판다는 기본 몸 파일이 panda, 완성 모델 파일이 redpanda */
function hrN(an,wp){return "hr_"+(an==="panda"?"redpanda":an)+"_"+wp;}
function heroLoad(an,wp){
  var one=hrN(an,wp);                       /* 옷과 무기까지 한 벌인 완성 모델이 있으면 그쪽을 씀. 발이 미끄러지지 않게 달리기 빠르기를 맞춤 */
  if(wp&&has(one))return model(one).then(function(m){
    if(!m)return heroLoad(an);var c=m.clips,cl={},n={idle_:"idle",run_:"move",atk_:"attack"};for(var k in n)if(c[n[k]])cl[k+wp]=c[n[k]];if(c.cheer)cl.cheer=c.cheer;["hit","down"].forEach(function(k){if(c[k])cl[k]=c[k];});var en=m.L.end&&c[m.L.end.attack]?m.L.end:null;if(en)cl["end_"+wp]=c[en.attack];
    if(c.attack){var t=(m.L.hit||{}).attack;c.attack.rel=t&&t.length?t[0]:t;}
    return {en:en&&en.from,g:m.g,cl:cl,h:m.h,s:m.s,ey:m.ey,sb:m.sb,full:1,run:4.6/((m.L.speed&&m.L.speed.move||4)*1.5)};});
  if(HG[an])return HG[an];
  return HG[an]=Promise.all([GLTF.loadAsync("../assets/board/chr2/"+an+".glb?v=1"),fetch(B+"hero/"+an+".json"+AV).then(function(r){return r.json();})].concat(["ball","sling","glaive","blaster","staff"].map(function(w){return model("pr_w_"+w);}))).then(function(a){
    var g=a[0].scene,j=a[1],cl={};g.traverse(function(m){if(m.isMesh){m.castShadow=!SOFT;m.frustumCulled=false;if(m.isSkinnedMesh)m.computeBoundingSphere();fixMat(m);}});
    var P=PAL[an];g.traverse(function(o){if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(function(m){if(P[m.name]!==undefined)m.color.setHex(P[m.name]);});});
    Object.keys(j.clips).forEach(function(n){var c=j.clips[n],t=Float32Array.from(c.i,function(i){return i/(c.n-1)*c.dur;}),tr=[];for(var b in c.q)tr.push(new T.QuaternionKeyframeTrack(b+".quaternion",c.q[b].length===4?[0]:t,c.q[b]));if(c.hips)tr.push(new T.VectorKeyframeTrack("hips.position",t,c.hips));var k=new T.AnimationClip(n,c.dur,tr);k.rel=c.rel;k.face=c.face;cl[n]=k;});
    return {g:g,cl:cl,so:j.socket,h:j.height};
  });
}
var PAL={fox:{coat:0xf4efe6,pants:0x2f3a55,gear:0xffb24a,trim:0xffffff},bear:{coat:0x2f7f6f,pants:0x4a3a33,gear:0xff8a3c,trim:0xfff3df},rabbit:{coat:0xe88fa5,pants:0x46558c,gear:0xffffff,trim:0xffe27a},panda:{coat:0xf0b429,pants:0x30343f,gear:0xd9483b,trim:0xffffff},leopard:{coat:0x7a5cc4,pants:0x2b2f45,gear:0x8ff6ff,trim:0xffe27a},husky:{coat:0x2e6fd0,pants:0x39414f,gear:0xff8a3c,trim:0xffffff}};
function heroBuild(an,wp){
  var h=heroA=heroA||{o:new T.Group(),h:1.6,ry:Math.PI,id:"hero"};if(!h.o.parent){sc.add(h.o);h.bl=blob(1.3);h.o.add(h.bl);h.o.scale.setScalar(1.5);}
  var key=an+(wp&&has(hrN(an,wp))?"_"+wp:"");if(h.an===key)return;h.an=key;heroLoad(an,wp).then(function(d){if(h.an!==key)return;h.dk=key;if(h.b)h.o.remove(h.b);h.b=SKU.clone(d.g);if(d.s)h.b.scale.multiplyScalar(d.s);h.wg=null;h.o.add(h.b);h.d=d;h.h=d.h;h.mx=new T.AnimationMixer(h.b);h.ac={};h.cur=null;h.sp=null;h.base="";h.wp="";h.one=0;
    h.ey=eyeRig(d,h.b);h.rg=NAT&&NAT.rig(d.sb,h.b);h.mo=[];if(!d.full)h.b.traverse(function(m){if(m.morphTargetDictionary)h.mo.push(m);});}).catch(function(e){h.dk=h.an;console.warn("주인공",e&&e.message);});
}
function heroWeapon(w){var h=heroA;if(!h.d||h.wp===w)return;h.wp=w;h.base="";if(h.d.full){h.wg=h.b.getObjectByName("sock_muzzle")||h.b.getObjectByName("w_muzzle")||null;return;}h.b.traverse(function(o){if(o.name==="__w")h._r=o;});if(h._r&&h._r.parent)h._r.parent.remove(h._r);h._r=null;
  var m=MD["pr_w_"+w],b=h.b.getObjectByName(h.d.so.bone);if(!m||!m.g||!b)return;var g=new T.Group();g.name="__w";g.position.fromArray(h.d.so.pos);g.quaternion.fromArray(h.d.so.quat);g.scale.setScalar(h.d.so.scale||1);g.add(SKU.clone(m.g));b.add(g);h.wg=g;}
function heroGo(n,lp,sp,at){var h=heroA,c=h.d.cl[n];if(!c)return;var a=h.ac[n]||(h.ac[n]=h.mx.clipAction(c));a.reset();a.setLoop(lp?T.LoopRepeat:T.LoopOnce,Infinity);a.clampWhenFinished=!lp;a.timeScale=sp||1;a.time=at||0;a.enabled=true;a.setEffectiveWeight(1);if(h.cur&&h.cur!==a)a.crossFadeFrom(h.cur,.14,false);a.play();h.cur=a;
  h.mo.forEach(function(m){for(var k in m.morphTargetDictionary)if(k!=="hat")m.morphTargetInfluences[m.morphTargetDictionary[k]]=k===c.face?1:0;});}
/* 달리면서 쏘기: 다리는 가는 쪽으로 달리고 허리 위만 맞힐 몹을 봄. 가는 쪽이 몹과 반대면 뒷걸음(달리기를 거꾸로)이라 발과 몸이 어긋나지 않음 */
var LEG=/^(hips|thigh|shin|foot|toe)/;
function part(c,leg){var k=leg?"_lg":"_up";return c[k]||(c[k]=new T.AnimationClip(c.name+k,c.duration,c.tracks.filter(function(t){return LEG.test(t.name)===leg;})));}
function wrapA(d){while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d;}
function heroSplit(n,sp,at){
  var h=heroA,cl=h.d.cl,run=cl["run_"+S.h.wp],old=h.sp,ph=h.cur&&h.base==="run_"+S.h.wp?h.cur.time:old?old.r.time:0;
  function act(c,lp){var a=h.mx.clipAction(c);a.reset();a.setLoop(lp?T.LoopRepeat:T.LoopOnce,Infinity);a.clampWhenFinished=!lp;a.enabled=true;a.play();return a;}
  if(old)[old.u,old.l].forEach(function(a){a.stop();});var c=cl[n],p={n:n,u:act(part(c,false)),l:act(part(c,true)),r:act(part(run,true),true),w:old?old.w:0,m:old?old.m:S.h.mv?1:0};p.u.time=p.l.time=at;p.r.time=ph;p.u.timeScale=p.l.timeScale=sp;
  if(h.cur)h.cur.fadeOut(.12);h.cur=null;h.sp=p;splitW(0);
}
function splitW(dt){var h=heroA,p=h.sp;if(!p)return;var on=h.one>0;p.w=clamp(p.w+(on?dt/.1:-dt/.14),0,1);p.m+=((S.h.mv?1:0)-p.m)*Math.min(1,dt*12);
  p.r.timeScale=h.d.run*(h.back?-1:1);p.u.setEffectiveWeight(p.w);p.l.setEffectiveWeight(p.w*(1-p.m));p.r.setEffectiveWeight(p.w*p.m);
  if(!on&&p.w<=0){p.u.stop();p.l.stop();p.r.stop();h.sp=null;}}
/* 이어 던지기: 놓고 난 뒤(d.en 초) 다음에 맞힐 것이 있으면 같은 동작을 그대로 되풀이하고, 없으면 마무리 동작으로 넘어감 */
function chain(h){var p=h.sp,w=S.h.wp;if(!p||h.d.en==null||p.n!=="atk_"+w||p.en||p.u.time<h.d.en||p.u.time>h.d.en+.3)return;p.en=1;
  var W=SD.WP[w],R=W.r*SD.C,o=h.o.position,far=function(m,rad){return m.hp>0&&Math.hypot(m.x-o.x,m.z-o.z)-(rad||0)<R;},L=S.ph==="off"&&S.off?S.off.G:S.M,
    on=!S.h.dn&&(S.ph==="def"||S.ph==="off")&&(L.some(function(m){return far(m);})||S.ph==="off"&&S.off.B.some(function(b){return far(b,SD.BK[b.k].rad);}));
  if(on){[p.u,p.l].forEach(function(a){a.setLoop(T.LoopRepeat,Infinity);});h.one+=.3;}else{var c=h.d.cl["end_"+w];h.one=c.duration-.1;heroSplit("end_"+w,1,0);}}
var tq,tp,tY;
function twist(h){if(!tq){tq=new T.Quaternion();tp=new T.Quaternion();tY=new T.Vector3(0,1,0);}if(Math.abs(h.tw||0)<.01)return;["spine","chest"].forEach(function(n){var b=h.b.getObjectByName(n),o;if(!b)return;tp.identity();for(o=b.parent;o&&o!==h.b;o=o.parent)tp.premultiply(o.quaternion);
  tq.setFromAxisAngle(tY,h.tw*.5);tq.multiply(tp);tp.invert();tq.premultiply(tp);b.quaternion.premultiply(tq);});}
var HREL={ball:.44,sling:.62,glaive:.5,blaster:.43,staff:.58};
/* 완성 모델의 눈삽: 공격 동작에서 날 끝이 지나는 길을 미리 재 두고, 휘두르는 동안 그 길을 따라 옅은 눈빛 띠를 그림 */
/* 여우 눈삽은 표시 뼈가 날 가운데에 있어(다른 동물은 날 끝에 있음) 손에서 잰 길이를 1.28배로 늘려야 날 끝 */
function swPath(d){if(d.sw)return d.sw;var c=d.cl.atk_glaive;if(!c)return d.sw={t0:0,st:1,p:[]};var o=d.sw={t0:c.rel-.1,st:1/90,p:[]},g=SKU.clone(d.g),mx,tip,hd;if(d.s)g.scale.multiplyScalar(d.s);tip=g.getObjectByName("sock_muzzle")||g.getObjectByName("w_muzzle");hd=g.getObjectByName("handL");if(!tip||!hd)return o;
  mx=new T.AnimationMixer(g);mx.clipAction(c).play();for(var i=0;i<=24;i++){mx.setTime(o.t0+i*o.st);g.updateMatrixWorld(true);var a=tip.getWorldPosition(new T.Vector3()),b=hd.getWorldPosition(new T.Vector3());a.sub(b).multiplyScalar(/^fox/.test(heroA.an)?1.28:1).add(b);o.p.push([a,a.clone().lerp(b,.14),a.clone().lerp(b,.3)]);}
  mx.stopAllAction();return o;}
/* 타워의 망치·깃발이 지나는 길: 맞는 순간 앞뒤를 재 둠. t0 부터 st 초마다 [끝, 14% 안, 30% 안] */
function toolPath(m,back,aft){if(m.tp)return m.tp;var c=m.clips.attack,ht=(m.L.hit||{}).attack,o=m.tp={t0:0,st:1/60,p:[]};if(Array.isArray(ht))ht=ht[0];if(!c||!ht)return o;var g=SKU.clone(m.g),n=Math.round((back+aft)*60),i,mx;o.t0=ht-back;o.ht=ht;g.scale.multiplyScalar(m.s||1);
  var tip=g.getObjectByName("sock_muzzle"),H=["handR","handL"].map(function(k){return g.getObjectByName(k);}).filter(Boolean),a=new T.Vector3(),b=new T.Vector3(),hd=null;if(!tip||!H.length)return o;mx=new T.AnimationMixer(g);mx.clipAction(c).play();mx.setTime(ht);g.updateMatrixWorld(true);tip.getWorldPosition(a);H.forEach(function(q){var d=q.getWorldPosition(b).distanceTo(a);if(hd==null||d<hd.d)hd={d:d,o:q};});
  for(i=0;i<=n;i++){mx.setTime(o.t0+i*o.st);g.updateMatrixWorld(true);a=tip.getWorldPosition(new T.Vector3());hd.o.getWorldPosition(b);o.p.push([a,a.clone().lerp(b,.14),a.clone().lerp(b,.3)]);}mx.stopAllAction();return o;}
function swing(){var h=heroA,a=h.sp?h.sp.u:h.cur;if(h.swi==null||!a||!h.d)return;var w=swPath(h.d);if(fxOn()){if(a.time<w.t0||!w.p.length)return;var L_=w.geo||(w.geo=FX.arcGeo(w.p.map(function(q){return [q[0],q[0].clone().lerp(q[2],1.75)];}))),ts=(w.p.length-1)*w.st/Math.max(.5,a.timeScale||1);FX.arc(L_,h.o,h.o.rotation.y+(h.tw||0),ts,ts+.3);h.swi=null;return;}var n=Math.min(w.p.length-1,Math.floor((a.time-w.t0)/w.st)),y=h.o.rotation.y+(h.tw||0),s=Math.sin(y)*h.o.scale.x,c=Math.cos(y)*h.o.scale.x,ox=h.o.position.x,oy=h.o.position.y,oz=h.o.position.z;
  for(;h.swi<n;h.swi++)for(var j=0;j<3;j++){var p=w.p[h.swi][j],q=w.p[h.swi+1][j],f=h.swi/w.p.length;rib(ox+p.x*c+p.z*s,oy+p.y*h.o.scale.y,oz-p.x*s+p.z*c,ox+q.x*c+q.z*s,oy+q.y*h.o.scale.y,oz-q.x*s+q.z*c,.3-j*.06,j?"#bfe0ff":"#ffffff",(.5-j*.13)*Math.sin(Math.PI*(.15+f*.75)),.24);}
  if(h.swi>=w.p.length-1)h.swi=null;}
/* 창 휘두르기: 날이 지나간 자리에 휜 자국(임시 동작의 동물) 또는 바닥의 눈이 쓸려 나감(완성 모델), 앞의 몹은 밀림 */
function slash(g){var h=heroA;if(!h)return;var x=h.o.position.x,z=h.o.position.z,R=(SD.WP.glaive.r||1.6)*2,n=[],i,j;
  if(fxOn())FS.sweep(x,z,g,R);
  else if(h.d&&h.d.full)for(i=0;i<(SOFT?7:14);i++){var an=g-1.1+2.2*Math.random(),v=R*(.9+Math.random()*.9);puff(x+Math.sin(an)*R*.45,.25,z+Math.cos(an)*R*.45,Math.sin(an)*v,.5+Math.random()*.5,Math.cos(an)*v,.3,1.1,.5,"#ffffff",.5);}
  else for(j=0;j<3;j++)for(i=0;i<12;i++){var a0=g-1.25+i*.21,a1=a0+.21,r=R*(.98-j*.12);rib(x+Math.sin(a0)*r,1,z+Math.cos(a0)*r,x+Math.sin(a1)*r,1,z+Math.cos(a1)*r,.26-j*.06,j===1?"#ffffff":"#bfe0ff",(.35+i*.05)*(1-j*.2),.2+i*.012,1);}
  crowd(function(m){var dx=m.o.position.x-x,dz=m.o.position.z-z;if(Math.hypot(dx,dz)<=R+.5&&Math.cos(Math.atan2(dx,dz)-g)>.2){m.kick(dx,dz,.5);n.push(m);}});if(n.length)Q.push([.045,function(){if(fxOn())n.forEach(function(m){FS.cut(m,x,z);});n.push(h);n.forEach(function(m){hold(m,.075);});}]);   /* 날이 몸에 닿는 것은 바로 다음 순간 */
  gust(x+Math.sin(g)*R*.4,z+Math.cos(g)*R*.4,R*1.3,3,Math.cos(g),-Math.sin(g));}
function heroAtk(e){var h=heroA;if(h){h.am=e.to;h.aT=(e.w||0)+.22;}   /* 달리면서 쏠 때도 쏘는 동안은 맞힐 몹을 봄 */
  if(S.h.wp==="glaive"){var q=who(e.to),g=q?Math.atan2(q.o.position.x-h.o.position.x,q.o.position.z-h.o.position.z):h.ry;Q.push([e.w,function(){slash(g);}]);if(fxOn()&&h&&h.d&&h.d.full)[.045,.08,.12].forEach(function(d,i){Q.push([e.w+d,function(){(h.tipQ=h.tipQ||[]).push([g,i]);}]);});}if(!h||!h.d)return;var n="atk_"+S.h.wp,c=h.d.cl[n];if(!c)return;var rel=(c.rel||HREL[S.h.wp]||.45),sp=clamp(rel/Math.max(.05,e.w),1,2);var at0=Math.max(0,rel-e.w*sp),o=h.sp;
  if(o&&o.en&&o.n===n&&h.one>0&&h.d.en!=null){var D=c.duration,t=o.u.time;sp=clamp((rel-t+(t>rel?D:0))/Math.max(.05,e.w),.7,1.8);o.u.timeScale=o.l.timeScale=sp;o.en=0;h.one=(D-t+(t>rel?D:0))/sp-.1;return;}
  h.one=(c.duration-at0)/sp-.1;if(h.d.full&&h.d.cl["run_"+S.h.wp])heroSplit(n,sp,at0);else heroGo(n,false,sp,at0);h.swi=S.h.wp==="glaive"&&h.d.full?0:null;}
/* 맞음·쓰러짐(오펜스에서만): 동작 파일(hit·down)이 있으면 그것을, 아직 없으면 몸 전체를 기울여 보여 줌 */
function heroHit(){var h=heroA,p=h.o.position;burst(p.x,h.h*.9,p.z,3,"#a8e8ff",1.3,.18,.4,-5);if(TIME-(h.hc||-9)<1.2||S.h.dn)return;h.hc=TIME;h.lt=.42;var c=h.d&&h.d.cl.hit;if(c&&!(h.one>0&&h.sp)){h.lt=0;h.sp=null;h.one=c.duration-.1;heroGo("hit",false,1);}}
function heroFall(h,dt){
  var dn=!!(S.h.dn&&S.off),c=h.d.cl.down,a=0;
  if(dn&&!h.dw){h.dw=1;h.fa=0;h.sp=null;h.aT=0;h.lt=0;if(c){h.one=1e6;heroGo("down",false,1);}else{h.one=0;}}
  if(!dn&&h.dw){h.dw=0;h.one=0;h.base="";}
  h.fl=dn||h.lt>0?1:0;h.fk=dn?1:h.lt>0?Math.sin(Math.PI*h.lt/.42):0;
  if(c){if(h.lt>0){h.lt-=dt;h.b.rotation.x=-.16*Math.sin(Math.PI*clamp(h.lt/.42,0,1));}else h.b.rotation.x=0;return dn;}   /* 던지는 중에 맞으면 던지기는 이어 가고 몸만 살짝 젖힘 */
  /* 뒤로 넘어감: 점점 빨라지다 등이 닿으면 살짝 되튐. 일어날 때는 천천히 */
  h.fa=clamp((h.fa||0)+(dn?dt/.62:-dt/.7),0,1.5);var t=h.fa,k=t<1?dn?t*t*t:t*t*(3-2*t):1-Math.sin((t-1)*6.283)*.05;a=-1.44*k;
  if(h.lt>0){h.lt-=dt;var u=1-Math.max(0,h.lt)/.42;a-=.3*Math.sin(Math.PI*Math.sqrt(u));}
  h.b.rotation.x=a;h.b.position.y=.2*k;h.b.position.z=.35*k;return dn;
}
function heroSync(dt){
  var q=S.h;heroBuild(q.an,q.wp);var h=heroA;h.o.visible=true;if(!SC)lerpTo(h,q.x,q.z,dt);var f=SC?h.jy==null||h.jy>0?h.jy==null?.12:h.ry:.12:S.ph==="place"?(mode==="menu"||mode==="look"?0:Math.PI*.9):S.ph==="plan"?Math.PI*.95:q.f;
  if(h.jy!=null){if(!SC||mode==="menu"||mode==="look"){h.jy=null;h.jt=0;if(h.ch)h.one=0;}else if(h.jy>0)h.jy-=dt;else{if(!h.jt&&h.d){h.jt=JN;h.ch=0;var jc=h.d.cl.cheer;if(jc){h.sp=null;h.one=jc.duration-.12;h.ch=1;h.jt=Math.max(1.6,h.one+.15);heroGo("cheer",false,1);}}h.jt-=dt;if(h.jt<=0){h.jt=0;h.jy=null;h.ch=0;}else f=.12;}}
  if(h.aT>0){h.aT-=dt;var mt=who(h.am);if(mt)h.af=Math.atan2(mt.o.position.x-h.o.position.x,mt.o.position.z-h.o.position.z);else if(h.aT>.3)h.aT=0;if(h.aT>0&&h.af!=null)f=h.af;}else h.af=null;
  if(S.ph==="plan"&&!SC){h.o.position.set(-9.5,0,17.5);}
  var tw=0;if(h.d&&h.d.full&&h.aT>0&&q.mv&&f!==q.f){var off=wrapA(f-q.f);h.back=Math.abs(off)>(h.back?1.4:1.8);f=h.back?q.f+Math.PI:q.f;tw=clamp(wrapA(off-(h.back?Math.PI:0)),-1.5,1.5);}else h.back=false;
  h.tw=(h.tw||0)+(tw-(h.tw||0))*Math.min(1,dt*14);
  h.ry+=wrapA(f-h.ry)*Math.min(1,dt*11);h.o.rotation.y=h.ry;
  if(!h.d)return;heroWeapon(q.wp);var md=held(h,dt);if(heroFall(h,dt)&&!h.d.cl.down)md*=Math.max(0,1-h.fa);if(h.one>0)h.one-=md;
  var want=(q.mv&&(S.ph==="def"||S.ph==="off")?"run_":"idle_")+q.wp;if(h.one<=0&&h.base!==want||h.base==="@"){var rt=h.sp&&q.mv?h.sp.r.time:0;h.base=want;heroGo(want,true,h.d.full&&q.mv?h.d.run:1,rt);if(h.sp&&h.cur)h.cur.fadeIn(.14);}else if(h.one>0)h.base="@1";
  chain(h);splitW(md);eyePre(h.ey);if(h.rg)h.rg.pre();h.mx.update(md);twist(h);if(h.rg&&!(h.dw&&h.d.cl.down)&&(ON.spring||h.rg.live))wind(h.rg,h.o.position),h.rg.post(dt,!!ON.spring,1);if(h.ey){var lk=h.aT>0&&who(h.am)||(S.ph==="def"?near(h,S.M,9):S.ph==="off"?near(h,S.off.G,9):null);eyePost(h.ey,h,dt,lk&&lk.o.position,lk?mid(lk):0,!!(h.ch&&h.one>0),h.aT>0||h.one>0);}if(h.tipQ){h.tipQ.forEach(function(q){FS.tip(q[0],q[1]);});h.tipQ=null;}crystalUpd(h,dt);if(h.swi!=null)swing();trail(h,dt,mode==="look"?lookT==="trail":q.mv&&(S.ph==="def"||S.ph==="off"));
}
/* heroA 도 다른 것처럼 자리를 물어볼 수 있게 */
function heroSock(n,out){var h=heroA;if(h.wg){h.wg.getWorldPosition(out);return out;}return out.set(h.o.position.x,h.h*.65,h.o.position.z);}

/* 특성이 힘을 낼 때 보이는 것. 모두 부드럽게 퍼지고 사라짐 */
var ICE_="#bfe9ff";
/* 휘두른 자국: 칼날이 지나간 쪽에서 옅어지는 초승달 */
var slashes=[],slM=[];
function slGeo(w){var n=22,p=[],c=[],ix=[],i;for(i=0;i<=n;i++){var u=i/n,an=(u-.5)*2*w,th=Math.sin(Math.PI*Math.min(1,u*1.02))*.2;p.push(Math.sin(an),0,Math.cos(an),Math.sin(an)*(1-th),0,Math.cos(an)*(1-th));c.push(1,.93,.8,u*u,1,.62,.2,0);if(i<n)ix.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);}var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("color",new T.Float32BufferAttribute(c,4));g.setIndex(ix);return g;}
function slUpd(dt){for(var i=slashes.length-1;i>=0;i--){var s=slashes[i];s.t+=dt;if(s.t<0)continue;if(!s.m){var w=Math.min(3.1,s.w||1),k=Math.round(w*10),m=slM.filter(function(q){return !q.visible&&q.userData.k===k;})[0];if(!m){m=new T.Mesh(slGeo(w),new T.MeshBasicMaterial({color:"#ffb550",vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));m.userData.k=k;slM.push(m);DYN.add(m);}m.visible=true;s.m=m;}
  var u=s.t/s.l;if(u>=1){s.m.visible=false;slashes.splice(i,1);continue;}s.m.position.set(s.x,1,s.z);s.m.rotation.y=(s.a||0)+(.5-u)*.5;s.m.scale.setScalar(s.r*(.82+.18*u));s.m.material.opacity=.8*Math.sin(Math.PI*Math.min(1,.18+u*.82));}}
function lift(a,c,n){var p=a.o.position;ring(p.x,p.z,.4,1.5,.6,c,.75,.12);for(var i=0;i<n;i++){var g=i/n*6.28;puff(p.x+Math.cos(g)*.8,.3,p.z+Math.sin(g)*.8,0,1.9+Math.random()*.7,0,.2,-.1,.75,c,.85);}}
function trait(e,a){var p=a&&a.o.position,i,g;switch(e.k){
  case "ice":case "b3":if(!p)return;if(e.k==="ice"){ring(p.x,p.z,.2,1.1,.4,ICE_,.8);burst(p.x,.7,p.z,7,ICE_,1.4,.2,.6,-3);if(fxOn())for(i=0;i<5;i++){g=i/5*6.28;FX.spire(p.x+Math.cos(g)*.55,p.z+Math.sin(g)*.55,.3,.8+Math.random()*.3,-g,-.25,.02*i,.8);}}else burst(p.x,.5,p.z,9,"#ffffff",1.2,.42,.8,-2,.9);break;
  case "s4":case "beat":case "oa":if(p){if(e.k==="beat"){puff(p.x,a.h*BIG+.2,p.z,0,.9,0,.26,0,.7,"#b48cff",.9);ring(p.x,p.z,.4,1.1,.4,"#b48cff",.55,.12);}else if(e.k==="s4")lift(a,"#ffc25a",7);else burst(p.x,.6,p.z,5,"#d8c68e",1,.2,.6);}break;
  case "sa":if(p&&a.sock){a.sock("sock_muzzle",tmp,.6,.5);puff(tmp.x,tmp.y,tmp.z,0,.6,0,.24,.2,.5,"#ff9a3c",.8);}break;
  case "aim":if(p)ring(p.x,p.z,1.5,.6,.4,"#ff8a4a",.9,.14);break;
  case "s3":if(p)burst(p.x,mid(a),p.z,3,"#9fdcff",1.6,.15,.45,-6);break;
  case "p4":if(p){ring(p.x,p.z,.3,1.7,.45,"#ffd27a",.9);burst(p.x,mid(a),p.z,8,"#ffe2b0",2.6,.2,.5,-4);}break;
  case "o2":if(p){tether(e.by,e.id,.7);for(i=0;i<5;i++)puff(p.x+rnd(.8),.25,p.z+rnd(.8),rnd(1),.6,rnd(1),.32,.4,.6,"#ffffff",.6);}break;
  case "w1":if(p)burst(p.x,mid(a),p.z,4,"#ffb27a",2,.16,.4,-5);break;
  case "w3":if(p){lift(a,"#ffd27a",12);ring(p.x,p.z,.3,2.6,.9,"#ffd27a",.8);}break;
  case "r2":ring(e.x,e.z,.8,e.r,.7,"#7a5ce0",.8,.13);crowd(function(m){if(Math.hypot(m.o.position.x-e.x,m.o.position.z-e.z)<=e.r)puff(m.o.position.x,m.h*(m.sc||1)+.3,m.o.position.z,0,.8,0,.24,.1,.6,"#c8b4ff",.85);});break;
  case "a4":ring(e.x,e.z,.6,e.r,.9,"#ff8a4a",.7,.12);break;
  case "ra":ring(e.x,e.z,.5,e.r,.8,"#8a6ae0",.9,.13);boomKick(e.x,e.z,e.r);if(fxOn())FX.mark("crack",e.x,e.z,e.r*1.7,Math.random()*6.28,2.4,{c:"#efe6ff",s:"#7a5fe0",a:.8});gust(e.x,e.z,e.r*1.3,4);break;
  case "db":case "w4":Q.push([e.w||0,function(){ring(e.x,e.z,.4,e.r,.55,e.k==="db"?"#ffb27a":"#bfe6ff",.9);boomKick(e.x,e.z,e.r);gust(e.x,e.z,e.r*1.3,4);for(i=0;i<12;i++){g=i/12*6.28;puff(e.x+Math.cos(g),.6,e.z+Math.sin(g),Math.cos(g)*e.r*1.5,.5,Math.sin(g)*e.r*1.5,.5,.7,.6,e.k==="db"?"#fff0dc":"#ffffff",.7);}}]);break;
  case "o4":case "ab":for(i=0;i<5;i++)puff(e.x+rnd(.7),.6,e.z+rnd(.7),0,1.6,0,.2,-.1,.7,"#ffc531",.9);break;
}}
/* 연계가 터지는 순간. 이름 글은 game.js(oncombo)가 붙임 */
var CBC={bash:"#ffc46a",steam:"#ffe6cf",snap:"#a8ecff",crack:"#bfeaff",dizzy:"#ffe27a"};
function comboFx(e,a){
  var x=a?a.o.position.x:e.x,z=a?a.o.position.z:e.z,y=a?mid(a):.8,i,g,c=CBC[e.k];ring(x,z,.3,e.r||1.5,.5,c,.9,.14);
  if(e.k==="bash"){if(a){a.kick&&a.kick(rnd(1),-1,1);hold(a,.08);}burst(x,y,z,10,"#ffffff",2.6,.24,.5,-5);burst(x,y,z,6,"#c98a52",2.4,.14,.6,-7);if(fxOn())FX.mark("crack",x,z,2.2,Math.random()*6.28,1.6,{c:"#fff1d8",s:"#8a6a4a",a:.7});}
  else if(e.k==="steam"){boomKick(x,z,e.r);gust(x,z,e.r*1.3,4);for(i=0;i<16;i++){g=i/16*6.28;puff(x+Math.cos(g)*.4,y+rnd(.5),z+Math.sin(g)*.4,Math.cos(g)*e.r*1.3,1.4+Math.random()*1.6,Math.sin(g)*e.r*1.3,.9,1.3,.9+Math.random()*.4,i%4?"#ffffff":"#ffd2a8",.75);}}
  else if(e.k==="snap"){if(a){hold(a,.08);a.icT=TIME+(e.t||1);}burst(x,y,z,9,ICE_,1.8,.2,.6,-3);if(fxOn())for(i=0;i<6;i++){g=i/6*6.28+.3;FX.spire(x+Math.cos(g)*.6,z+Math.sin(g)*.6,.34,1+Math.random()*.4,-g,-.25,.02*i,e.t||1);}}
  else if(e.k==="crack"){if(a){a.icT=0;hold(a,.1);}boomKick(x,z,e.r);burst(x,y,z,20,"#d6f4ff",4.4,.22,.75,-9,.95);burst(x,y,z,9,"#7fc8ff",3.2,.32,.6,-8,.9);gust(x,z,e.r*1.2,5);if(fxOn())FX.mark("crack",x,z,e.r*1.5,Math.random()*6.28,2,{c:"#f2fcff",s:"#7fb8f0",a:.8});}
  else if(e.k==="dizzy"&&a){a.dzT=TIME+(e.t||1.3);burst(x,y,z,5,c,1.4,.16,.5,-2);}
  V.oncombo&&V.oncombo(e);
}
/* 얼어붙은 몹을 감싸는 얼음 덩이(여섯 개까지) */
var IB=[];
function iceBlocks(L){var n=0,i;L.forEach(function(m){if(!(m.frz>0)||m.hp<=0||n>5)return;var a=who(m.id);if(!a)return;var b=IB[n];if(!b){var g=new T.IcosahedronGeometry(1,0);b=IB[n]=new T.Mesh(g,new T.MeshStandardMaterial({color:"#9fdcff",emissive:"#3f8fd0",emissiveIntensity:.35,roughness:.15,transparent:true,opacity:.66,flatShading:true,depthWrite:false}));sc.add(b);}
    n++;var h=a.h*(a.sc||1);b.visible=true;b.position.set(a.o.position.x,mid(a),a.o.position.z);b.scale.set(h*.42,h*.62,h*.42);b.rotation.y=(+String(m.id).slice(1)||0)*1.7;});for(i=n;i<IB.length;i++)IB[i].visible=false;}
/* 늘 켜져 있는 특성과 몹에 남은 상태: 한 장면씩 그림 */
function traitUpd(dt){genView();if(SD.ICE.length)iceView(dt);if(!S||S.ph!=="def"&&S.ph!=="off"){if(IB.length)iceBlocks([]);return;}
  var L=S.ph==="def"?S.M:S.off.G,own=S.ph==="def"?S.T:S.off.U;iceBlocks(L);
  L.forEach(function(m){var a=who(m.id);if(!a||m.hp<=0)return;var p=a.o.position,y;
    if(m.mkt>0){y=a.h*(a.sc||1)+(m.fly&&!(m.gr>0)?p.y*.2:0)+.75+Math.sin(TIME*4)*.06;var k=Math.min(1,m.mkt*2);rib(p.x-.34,y+.34,p.z,p.x,y,p.z,.15,"#ff8a4a",.95*k);rib(p.x+.34,y+.34,p.z,p.x,y,p.z,.15,"#ff8a4a",.95*k);}
    if(m.wet>0&&Math.random()<dt*6)puff(p.x+rnd(.8),mid(a)+rnd(.6),p.z+rnd(.5),0,-.5,0,.17,-.05,.5,"#8a4f2c",.95,-3);
    if(a.dzT>TIME)for(var j=0;j<3;j++){var g3=TIME*5+j*2.09;puff(p.x+Math.cos(g3)*.6,mid(a)+a.h*(a.sc||1)*.55,p.z+Math.sin(g3)*.4,0,0,0,.2,0,.09,"#ffe27a",.95);}
    if(m.stn>0&&Math.random()<dt*7)puff(p.x+rnd(.9),.2+Math.random()*1.1,p.z+rnd(.6),0,.12,0,.2,0,.55,ICE_,.9);});
  own.forEach(function(t){if(t.hp<=0)return;var s=SD.sOf(S,t),a=who(t.id),p=a&&a.o.position;if(!p)return;
    if(s.frost&&Math.random()<dt*9){var g=Math.random()*6.28,r=1.8*SD.C*Math.sqrt(Math.random());puff(p.x+Math.cos(g)*r,.15,p.z+Math.sin(g)*r,0,.16,0,.22,.05,1.1,ICE_,.8);}
    if(s.frost&&fxOn()&&(a.frT=(a.frT||0)-dt)<=0){a.frT=3;FX.mark("ripple",p.x,p.z,3.6*SD.C,Math.random()*6.28,3.6,{a:.5,c:"#eafaff",s:"#7fb8f0"});}
    if((s.nas||s.thaw||s.far||s.care)&&Math.random()<dt*(s.nas?5:3)){var g2=Math.random()*6.28,R=(s.nas?2.5*SD.C:s.R)*(.3+.6*Math.random());puff(p.x+Math.cos(g2)*R,.4,p.z+Math.sin(g2)*R,0,.6,0,.18,0,1,s.nas?"#ffcf9a":s.thaw?"#ff9a5c":s.care?"#a6f07a":"#8ff6ff",.8);}});
}
/* ───────── 엔진에서 온 일 ───────── */
var beams={},Q=[],healT=-9;
function events(ev){
  ev.forEach(function(e){var a=e.id&&who(e.id),b;if(e.k==="alp"&&e.e==="atk"||e.e==="pulse"&&e.cheer)e.w=Math.max(.5,e.w||0);   /* 알파카의 응원은 때리는 것이 없어, 깃대를 들었다 꽂는 모습이 다 보이게 보이는 때만 늦춤(규칙은 그대로). 때가 더 늦게 정해진 유닛(공작 2.05, 기러기 1.85, 봉황 1.25, 땅늘보 0.8초)은 그 때를 그대로 씀 */
    switch(e.e){
      case "atk":if(!a||a.n==="tw_crnb"&&a.mx)break;if(a.m&&a.m.L.dive){a.fT=TIME;a.lt=e.to;if(a.uv==="falA"||a.k_==="falA")a.once("attack",.62,2);break;}if(e.k==="loon"){a.once("attack",e.w,1);if(a.rd)a.rd.once("drop",null,1);break;}if(fxOn())FS.atk(e,a);if(e.k==="wal"&&e.v!=="b"&&e.to&&!/^tw_tig/.test(a.n)){var wh=a.m&&a.m.L.hit&&a.m.L.hit.attack,w2=wh&&wh.length>1?(wh[1]-wh[0])/clamp(wh[0]/Math.max(.05,e.w),1,2.5):0;[0].concat(w2?[w2]:[]).forEach(function(wd){Q.push([e.w+wd,function(){var m=who(e.to);if(!m||!who(e.id))return;var x=m.o.position.x,y=mid(m),z=m.o.position.z;m.kick&&m.kick(x-a.o.position.x,z-a.o.position.z,.6);hold(m,.09);hold(a,.09);gust(x,z,4,3.2);if(fxOn()){FS.maul(a,m,e.v);return;}ring(x,z,.2,1.5,.4,"#ffffff",.8);burst(x,y,z,10,e.v==="a"?"#bfe6ff":"#ffe2b0",2.8,.28,.5,-5,.9);}]);});}   /* 망치: 맞는 순간 몸이 밀리고 눈이 튐 */
        a.fT=TIME;a.wT=e.w;a.lt=e.to;if(a.tk==="squ"||e.k==="squ"){var iv=TIME-(a.lT||0);a.lT=TIME;a.rap=a.m&&a.m.shot?clamp(a.m.shot/Math.max(.08,iv),.2,2.5):clamp(.5/Math.max(.1,iv),1,2.5);if(a.m&&a.m.clips.fire){a.wob=1;a.sy=e.w;break;}}
        if(TIME-(a.oT||-9)>.18){a.oT=TIME;if(!onHit(a,e.w)){if(a.lp&&a.lp.e.y==="dash"&&e.k==="alp"&&e.w<=1)break;/* 봉황: 지도를 도는 것(1.25초)은 솟아 도는 동작, 도는 동안의 응원은 몸짓 없이 */a.once((e.k==="alp"&&e.w<=1||e.k==="racc")&&a.m&&a.m.clips.cast?"cast":"attack",e.w,2);}}break;
      case "matk":if(a&&!(a.rt>0)){var ak=a.mx&&a.m.clips.attack2&&Math.random()<.4?"attack2":"attack";a.once(ak,e.w,2);V.onmatk&&V.onmatk(a.n,ak);if(fxOn()){var mq=mobOf(e.id);if(mq&&mq.k==="spirit"&&healT===TIME)FS.cast(a);else FS.matk(a,e.w,mq&&mq.g,a.chF);a.chF=0;}}break;
      case "batk":if(a){a.wob=1;if(a.mx&&a.m.clips.attack)a.once("attack",e.w,2);if(fxOn()&&e.k!=="cata")FS.charge(a,e.w);}break;
      case "hatk":heroAtk(e);break;
      case "hskill":heroAtk({w:e.w,k:e.k});hsFly(e);break;
      case "clank":if(a&&!(a.ckT>TIME)){a.ckT=TIME+.25;if(a.gad){a.gad.kick=1;a.gad.getWorldPosition(tmp);burst(tmp.x,tmp.y,tmp.z,4,"#ffd9a0",1.8,.14,.35,-5);}V.onboss&&V.onboss("clank");}break;
      case "lampo":if(a){burst(a.o.position.x,a.h*a.sc*.6,a.o.position.z,10,"#dfe6ff",1.4,.3,.8,.4,.8);V.onboss&&V.onboss("lampo");}break;
      case "prick":if(a){if(TIME-(a.pkT||-9)>.35){a.pkT=TIME;a.once("prick",null,1);}b=who(e.to);if(b){b.kick&&b.kick(b.o.position.x-a.o.position.x,b.o.position.z-a.o.position.z,.35);burst(b.o.position.x,mid(b),b.o.position.z,4,"#cfe9ff",1.6,.12,.4,-5);}}break;
      case "slip":b=who(e.to);if(b){var up_=a&&/_up$/.test(a.nn);if(up_&&a.m&&a.m.clips.attack&&!(a.one>0))a.once("attack",null,1);burst(b.o.position.x,.25,b.o.position.z,up_?7:4,up_?"#a8dcff":"#e8f6ff",up_?2.2:1.4,.14,.5,-4);b.kick&&b.kick(rnd(1),rnd(1),.3);}break;
      case "net":if(a){a.hd=TIME+e.w;ring(a.o.position.x,a.o.position.z,.3,1.5,.45,/_up/.test(a.nn)?"#bfeaff":"#e8d3a6",.8);burst(a.o.position.x,.3,a.o.position.z,9,"#ffffff",2,.25,.6,-3,.8);if(a.m&&a.m.clips.attack)a.once("attack",null,2);}break;
      case "roll":if(a){a.rl=1;if(a.m&&a.m.clips.attack)a.once("attack",null,2);else a.sq=1;burst(a.o.position.x,1.2,a.o.position.z,6,"#ffffff",1.2,.25,.6,-2,.8);}break;
      case "swing":if(a)a.once("attack",null,2);break;
      case "sluice":if(a){a.fl=1;a.slT=TIME;a.once("attack",null,2);if(a.op)a.rd.once("attack",null,2);}break;
      case "wend":if(e.x!=null){burst(e.x,.4,e.z,12,"#d9f6f4",2.6,.36,.7,-3,.8);ring(e.x,e.z,.6,2.2,.8,"#d9f6f4",.6);}break;
      case "make":if(a){a.mkT=TIME;a.once("attack",null,2);if(a.op)a.rd.once(e.v?"attack_b":"attack",null,2);}break;
      case "hug":a=MEN[e.id];b=who(e.to);if(a)a.once("hug",null,2);if(b)burst(b.o.position.x,mid(b),b.o.position.z,8,"#ffffff",1.4,.24,.6,-2,.85);break;
      case "mfall":burst(e.x,.9,e.z,16,"#ffffff",2.6,.4,.8,-3.5,.95);ring(e.x,e.z,.5,1.9,.6,"#eef6ff",.7);break;
      case "heart":if(a){a.htT=TIME;a.once("attack",null,2);Q.push([.8,function(){var p=a.o.position;for(var hi=0;hi<3;hi++)(function(i){Q.push([.01+i*.22,function(){ring(p.x,p.z,1+i*.4,9+i*3,1.5,"#ffc36a",.5-i*.12);}]);})(hi);burst(p.x,.5,p.z,10,"#ffd59a",2.2,.24,.8,-1,.8);}]);}break;
      case "again":if(a){ring(a.o.position.x,a.o.position.z,.4,1.7,.8,"#ffc36a",.75);burst(a.o.position.x,.5,a.o.position.z,5,"#ffd59a",1.1,.16,.7,1,.85);a.sq=.6;}break;
      case "steam":if(a){a.stT=TIME+.7;a.once("attack",null,1);}break;
      case "turn":if(a){a.once("attack",null,2);if(a.op)a.rd.once("attack",null,2);Q.push([.4,function(){ring(a.o.position.x,a.o.position.z,.4,1.6,1.4,"#cfeeff",.55);}]);for(var ti=0;ti<9;ti++)(function(i){Q.push([.45+i*.17,function(){var g=i*.7,p=a.o.position;puff(p.x+Math.cos(g)*1.2,.25,p.z+Math.sin(g)*1.2,-Math.sin(g)*1.6,.4,Math.cos(g)*1.6,.2,.3,.6,"#ffffff",.6);}]);})(ti);}break;
      case "gopen":if(a){a.once("open",null,3);scorch({a:a.o.rotation.y,r:3.2,x:a.o.position.x,z:a.o.position.z});V.onsfx&&V.onsfx("sdfire");}break;
      case "gclose":if(a){a.one=0;a.once("close",null,3);}break;
      case "refill":if(a){burst(a.o.position.x,.6,a.o.position.z,7,"#ffd08a",1.2,.16,.6,-2,.9);ring(a.o.position.x,a.o.position.z,.3,1.1,.5,"#ffd27a",.7);}break;
      case "rage":if(a)burst(a.o.position.x,a.h*a.sc+.2,a.o.position.z,6,"#ffb59a",1.3,.2,.7,.6,.85);break;
      case "cloud":burst(e.x,3.1,e.z,12,"#ffffff",2.2,.5,1,-.4,.85);break;
      case "rend":burst(e.x,.7,e.z,e.r?26:14,"#ffffff",e.r?4.6:2.6,e.r?.4:.3,.8,-4,.95);if(e.r){ring(e.x,e.z,.6,e.r,.5,"#dff0ff",.85);gust(e.x,e.z,e.r*1.2,7,1,0);}break;
      case "shot":if(e.k==="aa")aaShot(a);if((e.k==="skynet"||e.k==="flak")&&a&&a.mx){aaOf(a);a.fT=TIME;if(e.to)a.lt=e.to;if(!a.rl||!(a.one>0)){a.rl=1;a.once("attack",null,2);}}if(shots.length<90)shots.push({id:e.id,to:e.to,k:e.k,kd:KIND[e.k]||"arrow",x:e.x,z:e.z,w:Math.max(.001,e.w),fl:Math.max(.05,e.fl),arc:e.arc,hi:e.hi,h2:e.h2,foe:/^e_/.test(e.k)});if(e.k==="pengb")twin(e);if(e.k==="beavb")salvo(a);if(e.k==="penga"&&a){var ps=shots[shots.length-1],pd=Math.hypot(e.x-a.o.position.x,e.z-a.o.position.z)||1,pr=Math.max(pd,SD.stat(S,"peng","a").R);b=who(e.to);if(ps&&b&&!b.b0){ps.y=mid(b);ps.x=a.o.position.x+(e.x-a.o.position.x)/pd*pr;ps.z=a.o.position.z+(e.z-a.o.position.z)/pd*pr;ps.to=null;ps.tg=e.to;ps.fh=pd/pr;ps.fl*=pr/pd;}}break;   /* 저격은 몹을 꿰뚫고 사거리 끝까지 */
      case "sty":if(ST_)ST_.sty(e);break;
      case "egg":if(a&&a.m&&a.m.clips.egg){a.lp=null;a.eg=.001;a.egu=0;a.one=0;a.once("egg",null,5);a.one=EGG+.3;if(ST_)ST_.sty({y:"egg",id:e.id,x:e.x,z:e.z});}break;
      case "skl":if(a){if(e.v==="phnx"&&ST_)ST_.sty({y:"hug",id:e.id,w:e.w});if(e.v==="mdrg"&&ST_)ST_.sty({y:"gath",id:e.id,w:e.w,a:e.a});if(e.v==="toad"&&ST_)ST_.sty({y:"toll",id:e.id});a.skT=1;a.one=0;if(a.m&&a.m.clips.cast)a.once("cast",e.w,3);else a.once(a.m&&a.m.clips.roar?"roar":"cheer",null,3);ring(a.o.position.x,a.o.position.z,2.6,.5,.9,"#ffc65a",.7);}break;
      case "echo":if(a){a.sq=1;puff(a.o.position.x,a.h*.7,a.o.position.z,0,.6,0,.7,.7,.4,"#ffd27a",.5);}break;
      case "leap":if(ST_&&a&&!(e.y==="fling"&&a.n==="tw_falc"))ST_.leap(e,a);break;
      case "hop":if(shots.length<90)shots.push({id:"",to:e.to,k:e.k==="wal"?"walb":e.k,kd:KIND[e.k]||"arrow",x:e.x,z:e.z,w:Math.max(.001,e.w||0),fl:Math.max(.08,e.fl),arc:e.arc,hop:{x:e.x0,z:e.z0,f:e.from,by:e.by,sk:e.sk}});break;
      case "tr":trait(e,a);break;
      case "combo":comboFx(e,a);break;
      case "beam":beams[e.id]={to:e.to,t:.45};if(a){a.fT=TIME;if(a.m&&a.m.clips.fire)a.rap=1;}break;   /* 붓는 동안은 fire 동작을 되풀이 */
      case "pulse":var hh=a&&a.m&&a.m.L.hit&&a.m.L.hit.attack,h2=hh&&hh.length>1&&!e.cheer?(hh[1]-hh[0])/clamp(hh[0]/Math.max(.05,e.w),1,2.5):0;Q.push([e.w,function(){var y=1.1,sx,p=e.id&&who(e.id);sx=null;if(p){p.sock("sock_muzzle",tmp,.55,.3);y=clamp(tmp.y,.5,e.cheer?3.2:2.4);sx={x:tmp.x,z:tmp.z};}if(fxOn())FS.pulse(e,p,y,sx);
        if(e.cheer){for(var i=0;i<4;i++)wave(e.x,e.z,i%2?y:y*.62,e.r,.5,.95,.8,2,(i>>1)*.39+(i&1)*.1,0,0,sx);if(fxOn())Q.push([.39,function(){if(p&&!p.dead&&!p.down){p.sock("sock_muzzle",tmp);FS.shout(p,tmp);}}]);ring(e.x,e.z,.6,e.r,1,"#ffc531",.8,.1);return;}
        if(e.v==="a"){for(i=0;i<(e.big?3:2);i++)wave(e.x,e.z,0,e.r,e.big?1.5:.95,e.big?1.1:.9,.8,1,h2?(i<2?i*h2:h2+.2):i*.24,!i,e.big?.6:.42,sx);ring(e.x,e.z,.6,e.r,1,"#5a5ce0",.8,.1);}
        else{for(i=0;i<4;i++)wave(e.x,e.z,y,e.r,.6,.85,.95,0,h2?(i>>1)*h2+(i&1)*.1:i*.13,!i,.34,sx);ring(e.x,e.z,.6,e.r,.9,"#b48cff",.6,.1);}}]);break;
      case "chain":if(!e.foe){(e.to||[]).forEach(function(id,i){ECH.push({a:i?e.to[i-1]:e.id,b:id,i:i,t:-(e.w-.1+.1*i),l:.2});});break;}if(fxOn()){Q.push([e.w,function(){FS.bolt(e);}]);break;}Q.push([e.w,function(){var p=who(e.id);if(!p)return;p.sock("sock_muzzle",tmp,e.foe?.85:.65,.4);var x=tmp.x,y=tmp.y,z=tmp.z;(e.to||[]).forEach(function(id){var q=who(id);if(!q)return;var x1=q.o.position.x,y1=q.o.position.y+q.h*.55,z1=q.o.position.z,n=5,px=x,py=y,pz=z;for(var i=1;i<=n;i++){var f=i/n,j=i<n?.45:0,nx=x+(x1-x)*f+rnd(j),ny=y+(y1-y)*f+rnd(j),nz=z+(z1-z)*f+rnd(j);rib(px,py,pz,nx,ny,nz,.16,e.foe?"#7fdcff":"#c8a0ff",.4,.38);rib(px,py,pz,nx,ny,nz,.05,"#ffffff",.85,.38);px=nx;py=ny;pz=nz;}x=x1;y=y1;z=z1;});}]);break;
      case "cone":if(e.k==="flame"){var fa=who(e.id);if(fa){fa.fT=TIME;for(var f4=0;f4<4;f4++)if(Math.random()<.5)scorch({u:e.u,a:e.a+f4*Math.PI/2,r:e.r,x:fa.o.position.x,z:fa.o.position.z});if(fxOn()){FS.flame(e,e.id);break;}fa.sock("sock_muzzle",tmp,.5,1.1);var fx=fa.o.position.x,fy=tmp.y,fz=fa.o.position.z;for(var fi=0;fi<(SOFT?4:8);fi++){var fn=e.a+fi*Math.PI/2+rnd(.7),fv=e.r*(1.5+Math.random()*.8);puff(fx+rnd(.2),fy+rnd(.2),fz+rnd(.2),Math.sin(fn)*fv,rnd(.5),Math.cos(fn)*fv,.28,1.5,.55+Math.random()*.2,e.u?fi%3?"#3f8df0":"#c4f4ff":fi%3?"#ff8a30":"#ffc25a",.5);}}break;}Q.push([e.w,function(){var p=who(e.id);if(!p)return;p.sock("sock_muzzle",tmp,.6,.5);var x=tmp.x,z=tmp.z,i;if(fxOn())FS.cone(e,x,tmp.y,z);else for(i=0;i<(SOFT?12:24);i++){var an=e.a+rnd(1.1),v=e.r*(.7+Math.random()*1.1);puff(x,tmp.y,z,Math.sin(an)*v,-.3+rnd(.5),Math.cos(an)*v,.42,1.7,.8,i%3?"#ffffff":"#ffd2a8",.62);}
        if(!fxOn())for(i=0;i<3;i++)(function(i){var g=.5+i*.55;for(var k=0;k<6;k++){var a0=e.a-.55+k*.183,a1=a0+.183,R=e.r*(.35+i*.27);rib(x+Math.sin(a0)*R,.9,z+Math.cos(a0)*R,x+Math.sin(a1)*R,.9,z+Math.cos(a1)*R,.12,"#ffffff",.75,.3+g*.12,1);}})(i);
        crowd(function(m){var dx=m.o.position.x-p.o.position.x,dz=m.o.position.z-p.o.position.z;if(Math.hypot(dx,dz)<=e.r+.4&&Math.cos(Math.atan2(dx,dz)-e.a)>.8)m.kick(dx,dz,.5);});}]);break;
      case "boom":boomKick(e.x,e.z,e.r);gust(e.x,e.z,e.r*1.8+1,2.6+e.r*.5);if(HEAVY.test(e.k))crowd(function(m){if(Math.hypot(m.o.position.x-e.x,m.o.position.z-e.z)<=e.r+.2)hold(m,.06);});var hb=e.hi&&who(e.hi),by=hb?mid(hb):.35,c={shell:"#ffffff",fw:"#ffb24a",burr:"#b9c96a",net:"#d8c68e",blaster:"#ffffff",staff:"#a8f0ff",ecata:"#dff0ff"}[e.k]||"#ffffff";if(fxOn()&&FS.boom(e,by))break;ring(e.x,e.z,.2,e.r,.5,c==="#ffffff"?"#cfe0ff":c,.7);burst(e.x,by,e.z,Math.round(5+e.r*3),c,1.6+e.r*.9,.36,.75,-5,.85);break;
      case "hit":if(a){a.hT=a.hT||0;if(TIME-a.hT>.12){a.hT=TIME;if(a.b0&&V.onbld)V.onbld(a.n,"hit");burst(a.o.position.x,a.o.position.y+a.h*.55,a.o.position.z,3,a.b0?"#cfeaff":"#ffffff",1.5,.17,.4,-5);}a.sq=Math.max(a.sq,.6);if(a.kick&&!a.b0&&!(a.kt<.3))a.kick(-Math.sin(a.ry),-Math.cos(a.ry),.24);if(!a.b0&&TIME-(a.hc||-9)>1.4&&(!a.big||Math.random()<.25)){a.hc=TIME;a.slT=.18;a.once("hit",null,1);V.onhit&&V.onhit(a.n);}}break;
      case "mdie":if(e.k==="gloom")FALL={x:e.x,z:e.z};if(a&&e.k==="ghand"){var sm_=S.gl&&S.gl.ph>1;GH.up.push({up:1,limp:sm_,x:e.x,z:e.z,t:0,i:a.hM,k:sm_?.6:1,bare:1});drop(MA,e.id);burst(e.x,1,e.z,22,"#8d97bd",3,.32,1,-6,.95);if(e.b)V.oncoin&&V.oncoin(e.x,e.z,e.b);break;}if(a){a.fellBy=1;if(a.twr)towerOff(a);}burst(e.x,.7,e.z,7,"#dff0ff",1.8,.24,.6,-4);if(e.b)V.oncoin&&V.oncoin(e.x,e.z,e.b);break;
      case "bdie":if(fxOn()){FS.fall(e.x,e.z,SD.BK[e.k].rad,e.k==="citadel",a);break;}burst(e.x,1.2,e.z,e.k==="citadel"?40:18,"#e8f4ff",e.k==="citadel"?5:3,.7,1.4,-4,.8);ring(e.x,e.z,.5,SD.BK[e.k].rad+3,.9,"#8ff6ff",.6);break;
      case "thit":if(a)a.sq=1;if(a&&TIME-(a.hc||-9)>1.2){a.hc=TIME;a.slT=.18;a.once("hit",null,1);V.onhit&&V.onhit(a.n);}break;
      case "uhit":if(a===heroA&&a){heroHit();break;}if(a){if(a.rd)a.rd.once("hit",null,1);a.sq=1;burst(a.o.position.x,a.h*.6,a.o.position.z,3,"#a8e8ff",1.3,.18,.4,-5);if(TIME-(a.hc||-9)>1.2){a.hc=TIME;a.slT=.18;a.once("hit",null,1);V.onhit&&V.onhit(a.n);}}break;
      case "ghit":if(gateA){gateA.shk=.4;if(fxOn()){FS.wood(rnd(2.4),1.2,8.6,4);break;}burst(rnd(2.4),1.2,8.6,5,"#d9a878",2,.16,.6);}break;
      case "gbreak":burst(0,1.2,9,26,"#c99a68",3.6,.3,1.2);burst(0,.6,9,14,"#ffffff",2.4,.8,1.4,-1,.6);break;
      case "bhit":if(fxOn()){FS.wood(rnd(3),1.4,13,4);break;}burst(rnd(3),1.4,13,5,"#d9a878",2,.18,.6);break;
      case "warn":ring(e.x,e.z,e.r,e.r,e.t+.2,"#ff5a5a",.95);break;
      case "gale":Q.push([e.w,function(){gust(e.x,e.z,e.r*1.6,7);boomKick(e.x,e.z,e.r);if(fxOn())FS.gale(e.x,e.z,e.r);else{ring(e.x,e.z,.4,e.r,.55,"#cfe4ff",.8);ring(e.x,e.z,.4,e.r*.7,.45,"#b9a2ff",.6);}}]);break;
      case "prize":ring(e.x,e.z,.4,e.k==="keg"?SD.BK.keg.ao*SD.C:3.4,.8,{store:"#ffd27a",cage:"#ffb27a",altar:"#b9a2ff",keg:"#8ff6ff"}[e.k],.8);if(e.k==="keg"){boomKick(e.x,e.z,6);gust(e.x,e.z,10,6);}V.onprize&&V.onprize(e);break;
      case "urise":if(a){burst(a.o.position.x,.5,a.o.position.z,12,"#ffd27a",1.6,.25,.9,1.5,.7);ring(a.o.position.x,a.o.position.z,.3,1.8,.7,"#ffd27a",.8);}break;
      case "nest":if(a){a.wob=1;if(a.mx&&a.m.clips.attack)a.once("attack",null,2);V.onbld&&V.onbld(a.n,"attack");if(fxOn()){FS.nest(a);break;}burst(a.o.position.x,1,a.o.position.z+1.4,8,"#8ff6ff",1.2,.3,.8,1,.6);}break;
      case "jam":if(a){a.wob=1;burst(b_x(a),a.h*.55,a.o.position.z,8,"#ffffff",1.8,.26,.7,-2.5,.85);ring(b_x(a),a.o.position.z,.5,2.6,.7,"#ffc65a",.55);}break;
      case "heal":if(Array.isArray(e.to)){if(a)e.to.forEach(function(id){mend(a,id);});break;}healT=TIME;if(a&&fxOn()){FS.heal(a);break;}if(a)for(var i=0;i<4;i++)puff(a.o.position.x+rnd(.7),.5+Math.random(),a.o.position.z+rnd(.5),0,1,0,.17,0,.8,"#9dffb0",.85);break;
      case "reel":if(a){tether(e.by,e.id,.85);a.dg=.9;if(fxOn())FS.drag(a,who(e.by));for(var ri=0;ri<8;ri++)puff(a.o.position.x+rnd(1.2),.2,a.o.position.z+rnd(1.2),rnd(1),.7,rnd(1),.4,.5,.8,"#ffffff",.65);if(b=who(e.by))a.kick(b.o.position.x-a.o.position.x,b.o.position.z-a.o.position.z,.8);}break;
      case "ground":if(a&&e.gw&&e.gw!=="n")tether(e.by,e.id,e.gw==="s"?.85:1.05);if(a&&e.gw&&(b=who(e.by)))a.kick(b.o.position.x-a.o.position.x,b.o.position.z-a.o.position.z,.6);if(a&&!(fxOn()&&FS.wet(a)))burst(a.o.position.x,1.2,a.o.position.z,8,"#d8c68e",1.4,.2,.6);break;
      case "skill":var sc_={guard:"#ffd27a",rage:"#ff7a3c",crack:"#8ff6ff",sleep:"#ffffff"}[e.k];ring(e.x,e.z,.4,e.r,.8,sc_,.9);burst(e.x,.4,e.z,14,sc_,3,.3,.9,-2);if(heroA&&heroA.d&&heroA.d.cl.cast){heroGo("cast",false,1);heroA.one=.9;}break;
      case "gcast":V.onboss&&V.onboss("palm");break;
      case "glift":GH.up.push({up:1,x:e.x,z:e.z,t:0,i:a?a.hM:0,k:e.sm?.6:1,bare:e.sm||a&&a.hB});if(MA[e.id])drop(MA,e.id);burst(e.x,.3,e.z,18,"#ffffff",2.6,.4,.9,-4,.85);V.onboss&&V.onboss("glift");break;
      case "ghold":if(a)ring(a.o.position.x,a.o.position.z,1,5,.8,"#ffd27a",.6,.2);V.onboss&&V.onboss("ghold");break;
      case "gcross":case "gturn":V.onboss&&V.onboss(e.e);break;
      case "gtwo":V.onboss&&V.onboss("gtwo");if(a)ring(a.o.position.x,a.o.position.z,1,6,1.2,"#cfd8ff",.5,.1);break;
      case "gmelt":if(a){burst(a.o.position.x,a.h*a.sc*.6,a.o.position.z,18,"#fff0dc",2.6,.35,1,-3,.85);V.onboss&&V.onboss("gmelt");}break;
      case "bcast":V.onboss&&V.onboss(e.k);break;
      case "bopen":if(a){a.op0=e.t;a.opW=e.why;a.bk_="";var bp=a.o.position;V.onboss&&V.onboss("open_"+e.why);if(/wall|wal|slip/.test(e.why)){burst(bp.x+Math.sin(a.ry)*1.6,1,bp.z+Math.cos(a.ry)*1.6,22,e.why==="slip"?"#dff4ff":"#c98a52",4,.3,.9,-7);boomKick(bp.x,bp.z,2);}else burst(bp.x,a.h*a.sc*.7,bp.z,20,e.why==="melt"?"#fff0dc":"#e6f4ff",3,.4,1,-3,.85);}break;
      case "bland":V.onboss&&V.onboss("hit_"+e.k);
        if(e.k==="palm"){burst(e.x,.3,e.z,46,"#ffffff",6,.6,1.1,-6,.95);ring(e.x,e.z,1,e.r*1.15,.7,"#ffffff",.6,.15);boomKick(e.x,e.z,e.r);gust(e.x,e.z,e.r*1.6,6);break;}
        if(e.k==="wind"){var wx=Math.sin(e.a),wz=Math.cos(e.a),w0=(e.x-wx*e.l),w1=(e.z-wz*e.l);for(var wn=0;wn<(SOFT?18:46);wn++)(function(i){var u=Math.random()*e.l*1.5,v=rnd(1.8)*e.w;Q.push([u/26,function(){puff(w0+wx*u+wz*v,.4+Math.random()*2,w1+wz*u-wx*v,wx*13,.3,wz*13,.26,.7,.6,i%4?"#e9f3ff":"#b9a6ff",.6,0);}]);})(wn);
          for(var wl=0;wl<(SOFT?5:9);wl++)(function(i){var v=((i*5)%9-4)/4*e.w,y=.6+(i%4)*.55,W=.5+Math.random()*.5,am=.25+Math.random()*.25;BFX.wnd.push({t:-.06*i,l:.75,f:function(f){   /* 휘어 흐르는 바람 줄기: 앞은 굵고 뒤는 사라짐 */
            var L=e.l*2.3,hd=L*f*1.15,X,Y,Z;for(var k=0;k<=9;k++){var u=hd-k*.55;if(u<0||u>L){X=null;continue;}var o=v+Math.sin(u*1.1+i*2)*am,x=w0+wx*u+wz*o,z=w1+wz*u-wx*o,yy=y+Math.sin(u*.8+i)*.18;if(X!=null)rib(X,Y,Z,x,yy,z,.2*W*(1-k/10),i%3?"#e4f1ff":"#c3b4ff",.75*(1-k/10)*Math.min(1,(1-f)*3),0);X=x;Y=yy;Z=z;}}});})(wl);gust(e.x,e.z,e.l,6,wx,wz);break;}
        if(e.k==="cut"){for(var ci=-5;ci<=5;ci++){var cd=ci/5*e.l;burst(e.x+Math.cos(e.a)*cd,.2,e.z-Math.sin(e.a)*cd,6,"#ffffff",3.2,.5,.9,-5,.92);}gust(e.x,e.z,e.l,5);break;}
        if(e.k==="winter"){for(var wi=0;wi<(SOFT?16:44);wi++){var wa=e.a+rnd(.8),ws=5+Math.random()*7;puff(e.x+Math.sin(wa),1.2+Math.random()*1.8,e.z+Math.cos(wa),Math.sin(wa)*ws,-.4,Math.cos(wa)*ws,.4,1.1,1.1,"#dff0ff",.6,0);}gust(e.x,e.z,e.r,6,Math.sin(e.a),Math.cos(e.a));break;}
        if(e.k==="beck"){ring(e.x,e.z,1,7.5,.8,"#cfd8ff",.45,.1);break;}
        if(e.k==="whip"){gust(e.x,e.z,e.r,5,Math.sin(e.a),Math.cos(e.a));if(e.h)boomKick(e.x,e.z,2);break;}
        if(e.k==="coil"||e.k==="tug"){burst(e.x,.9,e.z,16,"#e6f4ff",2.6,.3,.8,-5,.9);break;}
        if(e.k==="step"){burst(e.x,.4,e.z,34,"#c98a52",4.6,.34,1,-7);boomKick(e.x,e.z,2);break;}if(e.k==="ball"){if(BFX.ball&&a){BFX.fly={x0:BFX.ball.o.position.x,y0:BFX.ball.o.position.y,z0:BFX.ball.o.position.z,x:e.x,z:e.z,w:e.w,t:0,r:Math.max(.4,BFX.ball.r*(e.h||.3)),R:e.r};if(!(a.m&&a.m.clips.lift)){a.thr=.5;a.bk_="";a.one=0;a.once(a.m&&a.m.clips.attack2?"attack2":"attack",.12,3);}}break;}
        if(e.k==="bell"){for(b=0;b<3;b++)(function(i){Q.push([i*.22,function(){ring(e.x,e.z,.3,e.r*(1+i*.12),.9,"#bfe6ff",.7-.15*i,.1);}]);})(b);burst(e.x,.6,e.z,18,"#d6f0ff",3,.25,.9,-2,.8);break;}
        if(e.k==="roar"){if(a){a.rt=1.6;a.one=0;a.bk_="";a.once("roar",null,3);}ring(e.x,e.z,1,e.r,1.1,"#dff0ff",.55,.1);gust(e.x,e.z,e.r*.8,5);break;}
        if(e.k==="forge"){burst(e.x,1,e.z,16,"#ffd9a0",2.4,.16,.6,-6);break;}
        if(e.k==="pour"){shots.push({id:e.id,k:"e_pour",kd:"cocoa",x:e.x,z:e.z,w:.001,fl:e.fl,arc:1,foe:1});break;}
        if(e.k==="smash"){if(a&&a.m&&a.m.clips&&a.m.clips.smash){anvAt(a,tmp2);var ax_=tmp2.x,az_=tmp2.z;burst(ax_,tmp2.y,az_,12,"#ffd9a0",2.8,.14,.5,-6);[.3,.6,.85].forEach(function(f,i){Q.push([.05+i*.05,function(){burst(ax_+(e.x-ax_)*f,.2,az_+(e.z-az_)*f,6,"#8d7f86",2,.32,.6,-6,.85);}]);});}ring(e.x,e.z,.5,e.r,.7,"#ffb06a",.6);burst(e.x,.3,e.z,18,"#8d7f86",3.6,.4,.9,-7,.9);burst(e.x,.5,e.z,12,"#ffb870",3,.14,.7,-5,.9);boomKick(e.x,e.z,e.r);if(fxOn())FX.mark("crack",e.x,e.z,e.r*1.5,Math.random()*6.28,3,{c:"#ffb070",s:"#3a2028",a:.75});break;}
        ring(e.x,e.z,.5,e.r,.6,"#ffffff",.8);burst(e.x,.3,e.z,26,"#ffffff",4.4,.42,.9,-6,.95);boomKick(e.x,e.z,e.r);if(fxOn())FX.mark("crack",e.x,e.z,e.r*1.5,Math.random()*6.28,2.6,{c:"#f2fcff",s:"#7a8fc0",a:.7});break;
      case "numb":V.onboss&&V.onboss("numb_"+e.k);break;
      case "grave":burst(e.x,.25,e.z,e.off?10:5,"#ffffff",e.off?2.4:1.2,.3,.6,-4,.85);break;
      case "wakeup":burst(e.x,.4,e.z,12,"#cfe0ff",2.4,.3,.7,-3,.85);break;
      case "cradle":V.onboss&&V.onboss("clank");break;
      case "kcut":if(a&&a.sock)reelCut(a,e.to,!S.M.some(function(q){return q.id===e.id&&q.hp>0;}));if(a)burst(a.o.position.x,1.7,a.o.position.z,10,"#e6ecff",2,.2,.6,-4,.9);V.onboss&&V.onboss("kcut");break;
      case "dig":case "ladw":if(a&&a.mx&&a.m.clips[e.e==="dig"?"dig":"place"])a.once(e.e==="dig"?"dig":"place",null,4);V.onboss&&V.onboss(e.e);break;
      case "ladno":if(a){a.one=0;a.once("hit",null,4);}break;
      case "tilt":case "perch":V.onboss&&V.onboss(e.e);break;
      case "digup":if(a){a.o.visible=true;if(a.mx&&a.m.clips.rise){a.one=0;a.once("rise",null,5);}}burst(e.x,.2,e.z,e.hit?26:16,"#eef3ff",3.4,.32,.7,-8,.95);if(e.hit)ring(e.x,e.z,.4,2,.5,"#ffd27a",.75);V.onboss&&V.onboss("digup");break;
      case "lad":burst(e.x,1.6,e.z,8,"#ffffff",1.6,.24,.6,-5,.85);V.onboss&&V.onboss("lad");break;
      case "ladx":burst(e.x,1.2,e.z,14,"#c4e8f7",2.6,.2,.8,-7);V.onboss&&V.onboss("ladx");break;
      case "unhug":if(b=TA[e.to])burst(b.o.position.x,.9,b.o.position.z,16,"#e4f3ff",2.6,.26,.7,-5,.9);V.onboss&&V.onboss("unhug");break;
      case "capt":if(a)a.cH=1;break;
      case "capo":burst(e.x,2,e.z,26,"#c9b8ff",3.6,.32,.9,-6,.95);ring(e.x,e.z,.5,SD.IC.capR*SD.C,.6,"#c9b8ff",.6);V.onboss&&V.onboss("capo");break;
      case "merge2":burst(e.x,.5,e.z,14+e.n*8,"#ffffff",2.6+e.n*.6,.3,.7,-5,.95);ring(e.x,e.z,.4,1.4+e.n*.5,.5,"#dfeaff",.7);drop(MA,e.by);V.onboss&&V.onboss("merge2");break;
      case "steal":if(b=TA[e.to])burst(b.o.position.x,.5,b.o.position.z,12,"#ffc45a",2.4,.16,.8,-5);V.onboss&&V.onboss("steal");break;
      case "spring":burst(e.x,1.4,e.z,14,"#ffc45a",2.6,.18,.9,-7);if(b=TA[e.id])lift(b,"#ffd27a",5);V.onboss&&V.onboss("spring");break;
      case "thief":drop(MA,e.id);break;
      case "lava":V.onboss&&V.onboss("lava"+e.s);if(e.s===2){ring(e.x,e.z,.6,SD.CELL*1.3,.9,"#ffb06a",.55);for(b=0;b<12;b++)puff(e.x+rnd(3),.3,e.z+rnd(3),rnd(1.6),1.5,rnd(1.6),.3,.2,.9,"#ffa050",.7,-3);}else if(e.s===3){burst(e.x,.4,e.z,22,"#e4dde8",2.4,.6,1.4,.4,.7);ring(e.x,e.z,.6,SD.CELL*1.3,.9,e.b?"#ffc45e":"#e4dde8",.6);}break;
      case "soot":burst(e.x,1.2,e.z,18,"#3a3342",2.2,.34,1.1,-1.5,.8);V.onboss&&V.onboss("soot");break;
      case "crouch":if(a)a.sq=.4;break;
      case "hopf":if(a){burst(a.o.position.x,.2,a.o.position.z,6,"#cbc1d1",1.6,.26,.5,-3,.8);V.onboss&&V.onboss("hopf");}break;
      case "chill":if(a)burst(a.o.position.x,mid(a)+.3,a.o.position.z,9,"#e8f6ff",1.5,.3,.9,.6,.75);break;
      case "shat":if(a){burst(a.o.position.x,mid(a),a.o.position.z,20,"#5a4a5e",3.4,.26,.9,-7,.95);ring(a.o.position.x,a.o.position.z,.5,2.2,.6,"#ffd9a0",.7);V.onboss&&V.onboss("shat");}break;
      case "spill":burst(e.x,.9,e.z,22,"#ff9a4a",2.8,.3,.9,-6,.85);V.onboss&&V.onboss("spill");break;
      case "krise":V.onboss&&V.onboss("krise");break;
      case "bdrop":if(a)burst(a.o.position.x-Math.sin(a.ry)*1.4,1.2,a.o.position.z-Math.cos(a.ry)*1.4,8,"#ffffff",1.6,.3,.7,-5,.85);break;
      case "merge":if(a=TA[e.id]){var gc=SD.GD[Math.max(1,e.g||0)].c,gn=e.g||0;lift(a,gc,5+gn*2);ring(e.x,e.z,.5,2.2+gn*.45,.8,gc,.8);if(gn>3)Q.push([.22,function(){ring(e.x,e.z,.8,4.6,1.1,gc,.55);}]);(e.fr||(e.from?[e.from]:[])).forEach(function(f){for(var i=0;i<6;i++){var u=i/6;puff(f.x,.5+u*.6,f.z,(e.x-f.x)*(1.1+u*.3),.6,(e.z-f.z)*(1.1+u*.3),.22,-.12,.75,gc,.8);}});}break;
      case "slash":if(!a)break;slashes.push({x:e.x==null?a.o.position.x:e.x,z:e.z==null?a.o.position.z:e.z,a:e.a,r:e.r,w:e.wd,t:-(e.w||0),l:.34});break;
      case "swap":if(a=TA[e.id]){lift(a,"#ffd27a",6);}break;
      case "mgx":burst(e.x,1.2,e.z,8,"#c8d4f4",1.4,.25,.7,-2,.7);break;
      case "sup":for(b in TA)if(!SD.TK[TA[b].tk].dev)lift(TA[b],"#ffd27a",2);break;
      case "stand":burst(e.x,.25,e.z,8,"#ffffff",1.5,.32,.6,-2,.75);break;
      case "tdown":case "udown":if(e.k&&SD.TK[e.k]&&SD.isWall(e.k)){burst(e.x,.7,e.z,14,"#a06a45",2.4,.3,.9,-5,.95);burst(e.x,.4,e.z,8,"#ffffff",1.6,.4,.8,-2,.7);}else if(a)burst(a.o.position.x,.4,a.o.position.z,8,"#ffffff",1.6,.4,.8,-2,.7);break;
    }});
}

/* 고른 타워의 바깥 테두리: 몸 모양을 스텐실에 찍고, 화면에서 같은 굵기로 부풀린 몸을 그 바깥에만 칠함. 깜빡이지 않음. 창이 떠 있을 때만 그림 */
var OLM=null;
function olMat(){if(OLM)return OLM;
  var m=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,colorWrite:false,toneMapped:false,fog:false});m.stencilWrite=true;m.stencilRef=7;m.stencilFunc=T.AlwaysStencilFunc;m.stencilZPass=T.ReplaceStencilOp;
  function hull(c,w){var h=new T.MeshBasicMaterial({color:c,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,side:T.DoubleSide});h.stencilWrite=true;h.stencilRef=7;h.stencilFunc=T.NotEqualStencilFunc;h.stencilZPass=T.ReplaceStencilOp;
    h.onBeforeCompile=function(s){s.uniforms.olP=OLU;s.vertexShader="uniform vec3 olP;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvec3 oN=normal;").replace("#include <project_vertex>","#ifdef USE_SKINNING\nmat4 oS=skinWeight.x*boneMatX+skinWeight.y*boneMatY+skinWeight.z*boneMatZ+skinWeight.w*boneMatW;oN=(bindMatrixInverse*oS*bindMatrix*vec4(oN,0.)).xyz;\n#endif\n#include <project_vertex>\nvec2 oD=(projectionMatrix*vec4(normalMatrix*oN,0.)).xy*olP.xy;float oL=length(oD);if(oL>1e-6)gl_Position.xy+=oD/oL/olP.xy*olP.z*"+w.toFixed(1)+"*2.*gl_Position.w;");};
    h.customProgramCacheKey=function(){return "ol"+w;};return h;}
  return OLM={m:m,h:hull("#ff9a1f",3),on:hull("#ffc861",4.2)};}
var OLU={value:null};
/* 테두리 셰이더를 미리 만들어 둠: 조합 창을 처음 여는 순간에 만들면 태블릿에서 0.2초쯤 멈칫함 */
var olK={},olT=0,olB=null;
function olWarm(){
  if(++olT%6||mode==="menu"||mode==="look")return;var k,a,o,id;
  for(k in TA){a=TA[k];if(!a.b||!a.mx||a.olq===a.b)continue;o=null;a.b.traverse(function(q){if(o||!q.isMesh||!q.visible||!q.geometry||!q.geometry.attributes.normal||q.userData.ol||q.material.transparent)return;var m=q.geometry.morphAttributes,n=(m.position||m.normal||[]).length;if(!olK[id=(q.isSkinnedMesh?"s":"m")+n])o=q;});if(!o){a.olq=a.b;continue;}break;}   /* 뼈가 있는지, 표정이 몇 개인지마다 셰이더가 다름. 한 번에 하나씩 */
  if(!o)return;olK[id]=1;if(!OLU.value)OLU.value=new T.Vector3(W,H,1);var M=olMat(),g=new T.Group();[M.m,M.h,M.on].forEach(function(m){var c;if(o.isSkinnedMesh){c=new T.SkinnedMesh(o.geometry,m);c.bind(o.skeleton,o.bindMatrix);}else c=new T.Mesh(o.geometry,m);g.add(c);});
  if(!olB){olB=new T.MeshBasicMaterial({transparent:true,toneMapped:false});g.add(new T.Mesh(new T.PlaneGeometry(1,1),olB));}   /* 사거리 표시가 쓰는 것 */
  ren.compile(g,cam,sc);
}
function outl(L){
  if(L){if(!OLU.value)OLU.value=new T.Vector3();OLU.value.set(W,H,1);}
  var k,a,want={};if(L)L.forEach(function(q){want[q.id]=q.on?2:1;});
  for(k in TA){a=TA[k];var w=want[k]||0;if(!a||a.olw===w&&(!w||a.olb===a.b))continue;
    if(a.ols){a.ols.forEach(function(x){x.parent&&x.parent.remove(x);});a.ols=null;}
    a.olw=w;a.olb=a.b;if(!w||!a.b||!a.mx){if(w)a.olb=null;continue;}
    var O=olMat(),src=[];a.b.traverse(function(q){if(q.isMesh&&q.visible&&q.geometry&&q.geometry.attributes.normal&&!q.material.transparent)src.push(q);});
    a.ols=[];src.forEach(function(q){[[O.m,900],[w>1?O.on:O.h,901]].forEach(function(z){var c;if(q.isSkinnedMesh){c=new T.SkinnedMesh(q.geometry,z[0]);c.bind(q.skeleton,q.bindMatrix);c.bindMode=q.bindMode;}else c=new T.Mesh(q.geometry,z[0]);c.renderOrder=z[1];c.frustumCulled=false;c.castShadow=c.receiveShadow=false;c.userData.ol=1;q.add(c);a.ols.push(c);});});}
}
/* 가려진 몹 비쳐 보이기: 성문 둘레의 몹과 끝까지 남은 몇 마리는 지붕이나 큰 타워에 가려도 몸 모양이 옅은 색으로 보임.
   몸을 카메라 쪽으로 조금(자기 몸 두께만큼) 당겨 견주므로 제 팔다리나 바로 곁의 것에는 비치지 않고, 스텐실로 한 번만 칠함 */
var XRM=[];
function xrMat(i){if(XRM[i])return XRM[i];var m=new T.MeshBasicMaterial({color:"#ff5168",transparent:true,opacity:.72,depthWrite:false,toneMapped:false,fog:false});m.depthFunc=T.GreaterDepth;m.stencilWrite=true;m.stencilRef=9;m.stencilFunc=T.NotEqualStencilFunc;m.stencilZPass=T.ReplaceStencilOp;
  m.onBeforeCompile=function(s){s.vertexShader=s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nvec4 xP=projectionMatrix*(mvPosition+vec4(0.,0.,xPul,0.));gl_Position.z=xP.z/xP.w*gl_Position.w;").replace("#include <common>","#include <common>\nuniform float xPul;");s.uniforms.xPul={value:i};};m.customProgramCacheKey=function(){return "xr";};return XRM[i]=m;}
/* 당기는 거리는 몸의 키와 폭에서: 크거나 옆으로 두꺼운 몸(큰 구멍탄 등)이 제 몸에 가려진 것으로 잘못 보여 붉게 얼룩지지 않게 */
function xrPull(a){var m=a.m||{},k=a.o.scale.x,b;if(m.wd==null){m.wd=0;if(m.g){b=new T.Box3().setFromObject(m.g);m.wd=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)*(m.s||1);if(!isFinite(m.wd))m.wd=0;}}return Math.max(1.5,Math.ceil((a.h*.6+Math.min(m.wd,a.h*2)*.65)*k*2)/2);}
function lastFew(){if(!S||S.ph!=="def"||S.Q.length)return null;var L=S.M.filter(function(m){return m.hp>0&&m.k!=="ghand";});return L.length&&L.length<4?L:null;}
function xray(){var k,a,want={},n=0,L=lastFew();
  if(S&&S.ph==="def"&&!SC){(L||S.M).forEach(function(m){if(m.hp>0&&!(m.ug>0)&&n<8&&(L||Math.abs(m.x)<6&&m.z>SD.GATE.z-5)){want[m.id]=1;n++;}});}
  for(k in MA){a=MA[k];if(!a)continue;if(a.xr&&(!want[k]||a.xb!==a.b)){a.xr.forEach(function(x){x.parent&&x.parent.remove(x);});a.xr=null;}
    if(!want[k]||a.xr||!a.b||a.down)continue;var src=[],M=xrMat(xrPull(a));a.xb=a.b;a.xr=[];a.b.traverse(function(q){if(q.isMesh&&q.visible&&q.geometry&&!q.material.transparent&&!q.userData.ol&&!q.isInstancedMesh)src.push(q);});
    src.forEach(function(q){var c;if(q.isSkinnedMesh){c=new T.SkinnedMesh(q.geometry,M);c.bind(q.skeleton,q.bindMatrix);c.bindMode=q.bindMode;c.boundingSphere=q.boundingSphere;}else c=new T.Mesh(q.geometry,M);c.renderOrder=2;c.frustumCulled=false;c.userData.ol=1;q.add(c);a.xr.push(c);});}}
/* ───────── 이번 웨이브에 몹이 오는 길 ─────────
   화살표 하나가 네모 한 장이고, 모양을 지킨 채 길을 따라 미끄러짐(모퉁이에서 꺾이지 않음). 눈길에 묻히지 않게 짙은 테두리를 두름.
   성문까지 남은 거리로 자리를 맞춰서 길이 합쳐지면 화살표도 포개지고, 포개지거나 엇갈리는 곳에서는 앞의 길 것만 남기고 옅어짐 */
var LN={N:320,g:3.4,o:null};
function laneInit(){
  var g=new T.InstancedBufferGeometry(),N=LN.N;g.setAttribute("position",new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  LN.P=new T.InstancedBufferAttribute(new Float32Array(N*4),4).setUsage(T.DynamicDrawUsage);LN.D=new T.InstancedBufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage);g.setAttribute("iP",LN.P);g.setAttribute("iD",LN.D);
  var C=function(h){return {value:new T.Color(h).convertLinearToSRGB()};};
  var m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{c0:C("#c9f6ff"),k0:C("#1f3a9a"),c1:C("#e9dcff"),k1:C("#5a3fb8")},
    vertexShader:"attribute vec4 iP;attribute vec3 iD;varying vec2 q;varying float a,f;void main(){q=position.xy;a=iP.w;f=iD.z;vec2 s=q*1.05,r=vec2(-iD.y,iD.x);gl_Position=projectionMatrix*viewMatrix*vec4(iP.x+iD.x*s.y+r.x*s.x,iP.y,iP.z+iD.y*s.y+r.y*s.x,1.);}",
    fragmentShader:"uniform vec3 c0,k0,c1,k1;varying vec2 q;varying float a,f;void main(){float x=abs(q.x)*1.05,d=.42-q.y*1.05-x*.85,w=fwidth(d)+.02,"+
      "o=(1.-smoothstep(.42,.42+w,abs(d)))*(1.-smoothstep(.86,.98,x)),i=(1.-smoothstep(.2,.2+w,abs(d)))*(1.-smoothstep(.66,.76,x)),A=o*a;if(A<.02)discard;gl_FragColor=vec4(mix(mix(k0,k1,f),mix(c0,c1,f),i),A*mix(.72,.96,i));}"});
  LN.o=new T.Mesh(g,m);LN.o.frustumCulled=false;LN.o.renderOrder=3;sc.add(LN.o);}
function lanesUpd(L,def){
  if(!LN.o)laneInit();
  var n=0,A=LN.P.array,B=LN.D.array,g=LN.g,ph=TIME*.95%g,al=def?.6:1,i,k;   /* 싸우는 중에는 몹이 먼저 보이게 옅게 */
  if(L)L.forEach(function(r){var R=SD.RT[r],fly=r>=SD.NR?1:0,n0=n;
    for(var e=g-ph;e<R.L&&n<LN.N;e+=g){var s=R.L-e,a=Math.min(1,s/3,e/3)*al;if(a<=.02)continue;
      var p=SD.pos(r,s),b=SD.pos(r,s-.7),c=SD.pos(r,s+.7),dx=c.x-b.x,dz=c.z-b.z,l=Math.hypot(dx,dz)||1,m=9;
      for(k=0;k<n0;k++)if(B[k*3+2]===fly){var u=A[k*4]-p.x,v=A[k*4+2]-p.z,h=u*u+v*v;if(h<m)m=h;}
      a*=Math.max(0,Math.min(1,(Math.sqrt(m)-1.1)/.9));if(a<=.02)continue;
      i=n*4;A[i]=p.x;A[i+1]=fly?1.9:.17;A[i+2]=p.z;A[i+3]=a;i=n*3;B[i]=dx/l;B[i+1]=dz/l;B[i+2]=fly;n++;}});
  LN.o.visible=n>0;LN.o.geometry.instanceCount=n;if(n)LN.P.needsUpdate=LN.D.needsUpdate=true;
}
/* ───────── 표시(자리·사거리·길) ───────── */
var mark={spots:null,sel:null,range:null,paths:null,nodes:null,aim:null},markG=[];
/* 용암이 넘칠 네 칸: 준비할 때부터 테두리로 보여 줌. 부풀고 덮고 굳는 모습은 hell.js */
function lavaMark(){var L=null,a=1;if(helOn()&&!TR){if(S.ph==="place"){L=SD.lavaOf(S.seed,S.w);}else if(S.ph==="def"&&S.lv&&S.lv.st<3){L=S.lv;a=S.lv.st?1:.7;}}
  if(HV)HV.lava(helOn()&&S.ph==="def"?S.lv:null,LDT,TIME,S&&S.w>=SD.HLP.lava.w0);if(!L)return;var h=SD.CELL,x=L.x,z=L.z,n=5,i,j,u=h*2/n;   /* 끊긴 선 네 변. 붉은 땅에서도 보이게 상아색에 검은 테 */
  [["#14070a",.36,.75,.07,.13],["#fff0d2",.19,.95,0,.17]].forEach(function(k){for(i=0;i<n;i++){var p=-h+i*u+u*.18-k[3],q=p+u*.64+k[3]*2;for(j=-1;j<2;j+=2){rib(x+p,k[4],z+h*j,x+q,k[4],z+h*j,k[1],k[0],k[2]*a,0,1);rib(x+h*j,k[4],z+p,x+h*j,k[4],z+q,k[1],k[0],k[2]*a,0,1);}}});}
var LDT=.016,FALL=null,TR=null;
/* ───── 눈이 녹고 지옥 땅이 드러나는 장면 ───── 마왕이 쓰러진 자리에서 원이 퍼져 나감. 끝나면 cb */
function hellIn(cb,T_){
  if(HEL||!HV||!DEF){if(cb)cb();return;}var O=new T.Group(),f=FALL||{x:0,z:-14};sc.add(O);DEF.children.slice().forEach(function(o){O.add(o);if(!o.isMesh)o.visible=false;else o.castShadow=false;});HV.edge(O,true);
  DECO={};decoOn={};padK=cellK="";shutG=[];glows=[];LGL=[];CRK=[];LS=SD.landNo(S.w);HEL=true;buildDef();gateReset();DEF.children.forEach(function(o){if(o.isMesh&&o!==padG&&o!==cellM&&o.name!=="sea")HV.edge(o,false);});
  HV.U.r.value=0;HV.U.c.value.set(f.x,f.z);TR={t:0,T:T_||8,O:O,f:f,cb:cb};C.tx=f.x*.6;C.tz=f.z*.6+2;C.td=C.min+(C.max-C.min)*.34;}
function trUpd(dt){if(!TR)return;var q=TR,u,r,i,g;q.t+=dt;u=Math.min(1,q.t/q.T);r=1+u*u*(3-2*u)*108;HV.U.r.value=r;
  if(r<60)for(i=0;i<(SOFT?2:5);i++){g=Math.random()*6.283;var x=q.f.x+Math.cos(g)*r,z=q.f.z+Math.sin(g)*r;if(Math.abs(x)<46&&z<24&&z>-64)puff(x,.3,z,rnd(.6),1.5,rnd(.6),.6,.9,1.6,i%3?"#f3eef6":"#ffb98a",.5,0);}
  C.td+=(C.max*.86-C.td)*Math.min(1,dt*.35);
  if(u>=1){sc.remove(q.O);q.O.children.forEach(function(o){if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.material.map&&o.material.map.isCanvasTexture){o.material.map.dispose();o.geometry.dispose();}});HV.U.r.value=1e6;TR=null;if(q.cb)q.cb();}}
/* 하늘과 빛: 천천히 섞임 */
var SKA=null,SKN=0;
function skyUpd(dt){if(!HV)return;var to=HEL&&(TR?clamp(TR.t/TR.T*1.1,0,1):1)||0,A=HV.ICE,B=HV.SKY,k;if(!TR&&(!S||BZ.h!==HEL&&Math.abs(to-HK)>.5&&!BZ.tr))HK=to;BZ.tr=!!TR;BZ.h=HEL;HK+=(to-HK)*Math.min(1,dt*3);if(Math.abs(to-HK)<.002)HK=to;OC=HEL?"#fbf0dc":"#ff9a3c";
  if(CRK.length){k=.62+.2*Math.sin(TIME*1.55);CRK.forEach(function(m){m.material.emissiveIntensity=k;});}var sm=HV.seaMat();if(sm&&HEL){sm.uniforms.t.value=TIME;sm.uniforms.fc.value.copy(sc.fog.color);sm.uniforms.fn.value=sc.fog.near;sm.uniforms.ff.value=sc.fog.far;}HV.embers(sc,TIME,{x:C.x,z:C.z,d:C.d,h:ren.domElement.height},HK);
  if(SKA===HK&&SKN===B.n)return;SKA=HK;SKN=B.n;var c=SKC_=SKC_||new T.Color();function mix(t,a,b){t.set(a).lerp(c.set(b),HK);}
  mix(sc.background,A.bg,B.bg);mix(sc.fog.color,A.bg,B.bg);sc.fog.near=A.fogA+(B.fogA-A.fogA)*HK;sc.fog.far=A.fogB+(B.fogB-A.fogB)*HK;mix(hemi.color,A.hs,B.hs);mix(hemi.groundColor,A.hg,B.hg);hemi.intensity=A.hi+(B.hi-A.hi)*HK;mix(sun.color,A.sun,B.sun);SUNI=A.si+(B.si-A.si)*HK;sun.intensity=SUNI-1.15*BZ.k;}
var SKC_=null;
function marks(){
  var i,pul=.5+.5*Math.sin(TIME*2.2),M=mark,di=0,ri=0;
  discs.forEach(function(d){d.visible=false;});
  function disc(x,z,r,c,a){var d=discs[di++];if(!d)return;d.visible=true;d.position.set(x,.09,z);d.scale.setScalar(r);d.material.color.set(c);d.material.opacity=a;}
  markG.forEach(function(m){m.visible=false;});
  function mr(x,z,r,c,a,y){var m=markG[ri++];if(!m){m=new T.Mesh(rings[0].m.geometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));m.renderOrder=4;markG.push(m);sc.add(m);}m.visible=true;m.position.set(x,y||.14,z);m.scale.setScalar(r);m.geometry=r>3?rgT:rings[0].m.geometry;m.material.color.set(c);m.material.opacity=a;}
  lanesUpd(M.lanes,S&&S.ph==="def");
  if(cellM)cellSync(DEF.visible?M.spots:null,pul);
  if(M.me&&S&&S.ph==="def"){var bz=.5+.5*Math.sin(TIME*2.2);mr(S.h.x,S.h.z,1.25+bz*.12,"#ffc45e",.62+bz*.2,.3);}
  if(M.sel!=null){var q=SD.SPOT[M.sel];mr(q.x,q.z,1.4,"#ffffff",1,.32);if(M.sel2!=null){q=SD.SPOT[M.sel2];mr(q.x,q.z,1.4,"#ffffff",1,.32);}}
  if(S&&S.ph==="def")(S.bq||[]).forEach(function(b){var p=SD.SPOT[b.sp],f=Math.max(0,Math.min(1,b.t/SD.BLDT));mr(p.x,p.z,1.3,"#ffc45e",.85);mr(p.x,p.z,.25+1.05*f,"#fff1cf",.7);if(Math.random()<.12)puff(p.x+rnd(.8),.3,p.z+rnd(.8),0,.7,0,.3,.7,.8,"#ffffff",.5,0);});   /* 짓고 있는 함정: 안쪽 고리가 줄어들면 섬 */
  outl(M.ol);
  if(M.mg)M.mg.forEach(function(b){var u=(TIME*.45+b.x*.13)%1;mr(b.x,b.z,b.on?1.8:1.55,"#7df0ff",1,.36);mr(b.x,b.z,1.5-u*.25,"#7df0ff",.75*(1-u),.4+u*1.7);});   /* 합칠 수 있는 타워: 고리가 천천히 떠오름 */
  if(M.buf)M.buf.forEach(function(b){mr(b.x,b.z,1.2+pul*.1,"#a6f07a",1,.33);disc(b.x,b.z,1.15,"#a6f07a",.35);if(b.R)mr(b.x,b.z,b.R,"#a6f07a",.7);});   /* 응원을 받는 타워 */
  if(M.range){var R=M.range;disc(R.x,R.z,R.R,R.c||"#ffd27a",.16);mr(R.x,R.z,R.R,R.c||"#ffc24a",.95);if(R.MIN)mr(R.x,R.z,R.MIN,"#ff7a6a",.8);
    if(R.cover)R.cover.forEach(function(c){var P=SD.RT[c.r].p;for(var i=c.a;i<c.b;i+=2){var a=P[i],b=P[Math.min(i+2,c.b)];rib(a[0],.13,a[1],b[0],.13,b[1],1.5,"#ffb24a",.55,0,1);}});}
  if(M.nodes&&S&&S.off){var O=S.off;O.E.forEach(function(e){var a=O.N[e[0]],b=O.N[e[1]];rib(a.x,.1,a.z,b.x,.1,b.z,.16,"#7a86c8",.7,0,1);});
    O.N.forEach(function(n,i){mr(n.x,n.z,.62+(M.nodes.indexOf(i)>=0?pul*.22:0),M.nodes.indexOf(i)>=0?"#ffffff":"#8c98d6",M.nodes.indexOf(i)>=0?1:.6);});}
  if(M.pins&&S&&S.off)M.pins.forEach(function(q){mr(q.x,q.z,q.b?q.r:.95,q.c,1,.3);mr(q.x,q.z,(q.b?q.r:.95)+.28+pul*.2,"#ffffff",.75,.29);});
  if(M.paths&&S&&S.off)M.paths.forEach(function(p){var N=S.off.N,o=p.o||0;for(var i=0;i<p.p.length-1;i++){var a=N[p.p[i]],b=N[p.p[i+1]],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,ox=-dz/l*o,oz=dx/l*o;rib(a.x+ox,.16,a.z+oz,b.x+ox,.16,b.z+oz,.42,p.c,.9,0,1);
      for(var k=0;k<3;k++){var f=((k/3+TIME*.12)%1),x=a.x+dx*f+ox,z=a.z+dz*f+oz,ux=dx/l,uz=dz/l;rib(x-ux*.5-uz*.42,.2,z-uz*.5+ux*.42,x+ux*.1,.2,z+uz*.1,.2,"#ffffff",.85,0,1);rib(x-ux*.5+uz*.42,.2,z-uz*.5-ux*.42,x+ux*.1,.2,z+uz*.1,.2,"#ffffff",.85,0,1);}}});
  if(M.bad&&S&&S.off)M.bad.forEach(function(id){S.off.B.forEach(function(b){if(b.id===id)mr(b.x,b.z,SD.BK[b.k].rad+.7+pul*.2,"#ff6a5a",.95);});});
  if(M.info!=null&&S&&S.off)S.off.B.forEach(function(b){if(b.id===M.info){mr(b.x,b.z,SD.BK[b.k].rad+.6,"#ffffff",1);var R=SD.BK[b.k].r*SD.C;if(R){disc(b.x,b.z,R+SD.BK[b.k].rad,"#7fdcff",.13);mr(b.x,b.z,R+SD.BK[b.k].rad,"#7fdcff",.8);}}});
  bossMarks(disc,mr);lavaMark(disc);
  if(M.aim){disc(M.aim.x,M.aim.z,M.aim.r,M.aim.c,.25);mr(M.aim.x,M.aim.z,M.aim.r,M.aim.c,1);}
  if(M.dest&&S&&(S.ph==="def"||S.ph==="off"&&S.h.od>0&&!S.h.dn)&&Math.hypot(S.h.tx-S.h.x,S.h.tz-S.h.z)>.4)mr(S.h.tx,S.h.tz,.5+pul*.1,"#ffd27a",.9);
  if(S)S.Z.forEach(function(z){if(z.k==="spin"||z.k==="cloud"||SD.ZG[z.k])return;if((z.k==="ice"||z.k==="thorn")&&fxOn()&&!PUD.has(z)){PUD.add(z);if(z.sn)FX.mark("splat",z.x,z.z,z.r*2.2,Math.random()*6.28,z.t+.2,{a:.95,c:"#ffffff",s:"#b9cdf0"});else if(z.k==="ice")FX.mark("ripple",z.x,z.z,z.r*2.1,Math.random()*6.28,z.t+.2,{a:.7,c:"#f2fdff",s:"#7fc4f4"});else for(var j=0;j<6;j++){var g=j/6*6.28+Math.random(),q=z.r*(.35+Math.random()*.5);FX.spire(z.x+Math.cos(g)*q,z.z+Math.sin(g)*q,.16,.55+Math.random()*.25,g,rnd(.5),j*.03,z.t,"#c79a62","#6b4424");}}
    var wet=z.k==="pool"&&fxOn();if(wet&&!PUD.has(z)){PUD.add(z);FX.mark("splat",z.x,z.z,z.r*2.25,Math.random()*6.28,z.t+.2,{a:.95,c:"#ffa24d",s:"#a3481c"});FX.mark("melt",z.x,z.z,z.r*1.5,Math.random()*6.28,z.t,{a:.8,c:"#ffd08a",s:"#e8742c",y:.06});}var c={pool:"#ff8a3c",guard:"#ffd27a",rage:"#ff7a3c",crack:"#8ff6ff",sleep:"#eef4ff",ice:"#bfe9ff",thorn:"#b98a4a",lava:"#ff6a2a"}[z.k],a=Math.min(1,z.t*2);disc(z.x,z.z,z.r,c,(wet?.12:z.k==="pool"||z.k==="lava"?.5:.22)*a);mr(z.x,z.z,z.r,c,(wet?.4:.8)*a);if(Math.random()<.12)puff(z.x+rnd(z.r*1.5),.2,z.z+rnd(z.r*1.3),0,.7,0,.22,.1,1,c,.6);});
}
/* 붓는 줄기(순록). 향로를 앞으로 내민 만큼 굵게 나오고, 똑바로 서거나 당기면 끊김. 줄기의 앞쪽은 조금 전에 나온 것이라 굵기가 앞으로 흘러감 */
var potQ,potV;
function pot(a){if(a.potB===a.b)return;a.potB=a.b;a.pot=a.b&&a.b.getObjectByName("w_pot")||null;a.smk=a.b&&a.b.getObjectByName("w_smoke")||null;}   /* 모델이 늦게 와서 몸이 바뀌면 다시 찾음 */
/* 향로를 앞으로 내민 정도 0~1: 사슬에 매달려 앞으로 나가면 뚜껑이 몸 쪽으로 기움. (dx,dz)=맞을 몹 쪽 */
function tilt(a,dx,dz){pot(a);if(!a.pot)return 1;potQ=potQ||new T.Quaternion();potV=potV||new T.Vector3();potV.set(0,1,0).applyQuaternion(a.pot.getWorldQuaternion(potQ));return clamp((-(potV.x*dx+potV.z*dz)/(Math.hypot(dx,dz)||1)-.12)/.42,0,1);}
function beamUpd(dt){for(var k in beams){var b=beams[k];b.t-=dt;var a=who(k),q=who(b.to);if(b.t<=0||!a||!q){delete beams[k];continue;}a.sock("sock_muzzle",tmp,.55,.55);var x=q.o.position.x,y=q.kick?mid(q):q.o.position.y+q.h*.5,z=q.o.position.z,al=Math.min(1,b.t*4);
    var pq=tilt(a,x-tmp.x,z-tmp.z),pp=a.pp=TIME-(a.ppT||-9)>.6?[]:a.pp||[],hi=a.pot?.22:.5;a.ppT=TIME;pp.unshift([TIME,pq]);while(pp.length>2&&TIME-pp[pp.length-1][0]>.4)pp.pop();
    function at(f){if(!a.pot)return 1;var t=TIME-f*.26;for(var j=0;j<pp.length-1;j++)if(pp[j+1][0]<=t){var u=(pp[j][0]-t)/Math.max(1e-4,pp[j][0]-pp[j+1][0]);return pp[j][1]+(pp[j+1][1]-pp[j][1])*u;}return pp[pp.length-1][0]<=t?pp[pp.length-1][1]:0;}
    var N=a.pot?9:6,px=tmp.x,py=tmp.y,pz=tmp.z;for(var i=1;i<=N;i++){var f=i/N,nx=tmp.x+(x-tmp.x)*f,ny=tmp.y+(y-tmp.y)*f+Math.sin(f*Math.PI)*hi,nz=tmp.z+(z-tmp.z)*f,w=at(f-.5/N);if(w>.04){rib(px,py,pz,nx,ny,nz,(.22+f*.12)*(.35+.65*w),"#ff9a4a",.5*al*Math.min(1,w*2));rib(px,py,pz,nx,ny,nz,.08*(.4+.6*w),"#fff0c8",.8*al*Math.min(1,w*2));}px=nx;py=ny;pz=nz;}
    if(fxOn())FS.pour(b,x,y,z,dt);else if(Math.random()<dt*16)puff(x+rnd(.4),y+rnd(.4),z+.2,rnd(.4),1.1,0,.24,.4,.8,"#fff0dc",.5);}
  /* 쉴 때 향로 뚜껑에서 천천히 오르는 옅은 김 */
  for(k in TA){a=TA[k];if(a.down||beams[k]||SOFT)continue;pot(a);if(!a.smk||(a.smT=(a.smT||0)-dt)>0)continue;a.smT=MOB?1.1:.5;a.smk.getWorldPosition(tmp);if(fxOn())FX.flip("puff",tmp.x,tmp.y+.1,tmp.z+.05,.24,1.5,{vx:rnd(.08),vy:.36,gs:.2,a:.5,c:"#fffaf2",s:"#cfc3cf"});else puff(tmp.x+rnd(.05),tmp.y+.06,tmp.z+rnd(.05),rnd(.06),.36,0,.13,.17,2,"#fff4e6",.55,0);}
}
/* 체력 막대 */
function b_x(a){return a.o.position.x;}
/* 치유(공격하러 갈 때): 치유하는 유닛에게서 풀빛과 호박빛 불씨가 줄지어 날아가 닿으면 몸을 감고 오름 */
function mend(a,id){
  var q=who(id),n=SOFT?4:MOB?6:9,x=a.o.position.x,z=a.o.position.z,y=mid(a)+.3,i;if(!q||q.down)return;
  if(q!==a)for(i=0;i<n;i++)(function(i){Q.push([.05+i*.05,function(){var p=q.o.position,l=.55,dx=p.x-x,dz=p.z-z,dy=mid(q)-y;puff(x+rnd(.3),y+rnd(.3),z+rnd(.3),dx/l,dy/l+1.6,dz/l,.42,-.2,l,i%3?"#a4ee86":"#ffd27a",1,-3.2/l);}]);})(i);
  if(q!==a){var p1=q.o.position,m=SOFT?10:18,hx=function(k){return [x+(p1.x-x)*k,y+(mid(q)-y)*k+Math.sin(k*Math.PI)*1.1,z+(p1.z-z)*k];};for(i=0;i<m;i++)(function(i){Q.push([.05+i/m*.4,function(){var u=hx(i/m),v=hx((i+1)/m);rib(u[0],u[1],u[2],v[0],v[1],v[2],.09,i<m*.35?"#ffd98a":"#a4ee86",.85,.6);}]);})(i);}
  Q.push([q===a?.1:.55,function(){if(q.dead||q.down)return;var p=q.o.position;if(FX&&fxOn())FX.mark("rune",p.x,p.z,2.3,Math.random()*6,1.6,{a:.85,c:"#f3ffdf",s:"#7fd257"});ring(p.x,p.z,1.7,.6,1,"#8fe06e",.8);for(var k=0;k<n;k++){var g=k/n*6.28;puff(p.x+Math.cos(g)*.65,.2+k*.12+p.y,p.z+Math.sin(g)*.65,-Math.sin(g)*.7,1.15,Math.cos(g)*.7,.34,-.12,1.1,k%3?"#a4ee86":"#ffd27a",.95);}}]);
}
/* 온천에 들어가 앉은 몹: 머리에 수건 */
function sitUpd(){if(S&&S.ph==="def")S.M.forEach(function(m){if(m.sit>0&&m.stn>0){var a=MA[m.id];if(a&&a.o.visible)ST_.put("towel",a.o.position.x,a.o.position.y+a.h*a.sc*.98,a.o.position.z,.7+a.h*.3);}});}
function bars(){
  var n=0,P=hb.o.iP.array,D=hb.o.iD.array;if(!S){hb.g.instanceCount=0;return;}
  function bar(x,y,z,w,h,f,k){if(n>=HN||f>=.999&&k!==9)return;P[n*4]=x;P[n*4+1]=y;P[n*4+2]=z;P[n*4+3]=1;D[n*4]=w;D[n*4+1]=h;D[n*4+2]=clamp(f,0,1);D[n*4+3]=k===9?1:k;n++;}
  S.M.forEach(function(m){var a=MA[m.id];if(a&&m.cs&&m.pb>0&&m.pm)bar(a.o.position.x,a.h*a.sc+(m.fly?.3:0)+.75,a.o.position.z,2,.22,Math.min(.99,m.pb/m.pm),3);if(a)bar(a.o.position.x,a.h*a.sc+(m.fly&&!(m.gr>0)?.3:0)+.3,a.o.position.z,SD.MK[m.k].big===2?2.6:SD.MK[m.k].big?1.4:.95,.2,m.hp/m.mh,m.ar>.5?2:0);});
  S.T.forEach(function(t){var za=TA[t.id],ar=za&&airy(t),X=ar?za.o.position.x:t.x,Z=ar?za.o.position.z:t.z,Y=ar?za.o.position.y+(za.m&&za.m.L.fly?za.m.L.fly*za.m.s*za.sc:0):0;if(t.mg&&za)bar(X,(ar?Y:za.o.position.y)+za.h*BIG+.45,Z,1.5,.24,Math.min(.99,1-t.mg.t/t.mg.T),3);if(S.ph==="def"&&za&&(t.zz>0||t.lz>0))bar(X,(ar?Y:za.o.position.y)+za.h*BIG+(t.zz>0&&!/ice|snow/.test(t.zk)?.75:.35),Z,1.25,.2,t.zz>0?Math.min(.99,t.zz/t.zm):Math.min(.99,t.lz/t.lm),t.zz>0?3:2);if(S.ph==="def"&&za&&t.v==="rhin"&&!(t.dn>0))bar(t.x,za.h*BIG+.62,t.z,1.5,.18,Math.min(.99,t.en||0),3);if(S.ph==="def"&&za&&SD.SKL[t.v]&&!(t.dn>0))bar(X,Y+za.h*za.sc+(ar?1.15:.62),Z,1.6,.17,Math.min(.99,t.sc>0?1:t.sk||0),4);if(S.ph==="def"&&SD.TK[t.k].use){if(!t.gone)bar(t.x,(TA[t.id]?TA[t.id].h*BIG:1.4)+.25,t.z,1.1,.16,t.n/SD.TK[t.k].use,3);return;}if(t.k!=="wal"&&!SD.isWall(t.k)&&!ar&&!(SD.UN[t.v]&&SD.UN[t.v].g>3)||S.ph!=="def"||SD.TK[t.k].g&&t.dn>0)return;var a=TA[t.id];if(a&&!(ar&&t.hp>=t.mh&&SD.UN[t.v].g<4))bar(X,Y+a.h*(ar?a.sc:BIG)+.3,Z,1.5,.22,t.hp/t.mh,1);});
  if(S.off&&OFF.visible){S.off.U.forEach(function(u){var a=UA[u.id];if(a&&u.hp>0)bar(a.o.position.x,a.o.position.y+a.h*a.sc+.25,a.o.position.z,1.1,.2,u.hp/u.mh,1);});
    if(S.ph==="off"&&!S.h.dn&&heroA)bar(heroA.o.position.x,heroA.h*BIG+.35,heroA.o.position.z,1.3,.24,S.h.hp/S.h.mh,9);
    S.off.B.forEach(function(b){var a=bld[b.id];if(a&&b.hp>0)bar(b.x,a.h*.86+.5,b.z,b.k==="citadel"?4:1.8,.26,b.hp/b.mh,b.ar>.5?2:0);});S.off.G.forEach(function(g){var a=GA[g.id];if(a)bar(g.x,a.h*a.sc+.3,g.z,.95,.2,g.hp/g.mh,0);});}
  if(DEF.visible&&S.ph==="def"){bar(0,3.7,9,3.4,.34,S.gate/SD.GATEHP,9);bar(0,4.9,15.5,3.4,.34,S.base/SD.BASEHP,9);}
  hb.g.instanceCount=n;hb.o.iP.needsUpdate=hb.o.iD.needsUpdate=true;
}

/* ───────── 카메라 ───────── */
var C={x:0,z:-4,d:56,tx:0,tz:-4,td:56,min:20,max:80,pitch:PIT,tp:PIT};
function fitLimits(){var a=W/H;C.max=(a<.7?140:a<1.1?115:84)*(LS>2?1.25:LS?1.12:1);C.min=a<.7?26:18;if(mode==="look")view("look");else C.td=clamp(C.td,C.min,C.max);}   /* 상점의 가까운 화면은 창 크기가 바뀌어도 그대로 */
function wide(d){var a=W/H;return a<1.1?Math.min(C.max,Math.max(d,(W<600?54:WIDE)/a)):d;}var WIDE=79;   /* 세로로 긴 화면: 태블릿은 입구 쪽 끝 칸(x ±20)과 거기 놓은 방벽까지, 휴대폰은 인물이 너무 작아지지 않게 가운데 길까지 한 번에 보이는 거리 */
function view(k){                                  /* 정해 둔 보기 */
  var a=W/H,p=a<.7;
  if(k==="menu"){C.tx=p?0:-7;C.tz=2;C.td=p?66:46;}
  else if(k==="def"){C.tx=0;C.tz=p?-9:-9.5;C.td=wide(p?100:66);}
  else if(k==="place"){C.tx=0;C.tz=p?(H<740?-1.5:-6.5):-4.6;C.td=wide(p?110:70);}
  else if(k==="plan"){C.td=p?126:a<1.1?92:H<481?80:70;C.tx=p||a<1.1?0:176*2*C.td*Math.tan(cam.fov*D2R/2)/H;C.tz=p?7:a<1.1?4:-2.4;}   /* 옆 판(너비 352)이 가리는 만큼 지도를 왼쪽으로 */
  else if(k==="off"){C.tx=0;C.tz=p?1:2.6;C.td=p?104:67;}
  else if(k==="gate"){C.tx=0;C.tz=2;C.td=p?70:46;}
  else if(k==="look"){if(lookT==="lamp"){C.tx=8;C.tz=7.7;C.td=p?7:6;}else if(lookT==="pad"){C.tx=8;C.tz=-6;C.td=p?11:8.5;}else{C.tx=p?0:.6;C.tz=0;C.td=p?9:7.5;}}
}
var lookT="an";function lookTab(t){lookT=t;if(mode==="look")view("look");}
function clampCam(){var o=mode==="plan"||mode==="off";C.tx=clamp(C.tx,!o&&LS>1?-38:-20,!o&&LS>0?38:20);C.tz=clamp(C.tz,!o&&LS>2?-56:-30,18);}
/* 작은 지도에서 누른 곳으로 */
function go(x,z){C.tx=x;C.tz=z+C.td*.06;if(C.td>60)C.td=Math.max(C.min,W/H<.7?70:52);clampCam();}
/* 화면에 보이는 땅의 네 귀퉁이(작은 지도에 그림) */
function seen4(){return [[0,H*.12],[W,H*.12],[W,H*.86],[0,H*.86]].map(function(p){return pick(p[0],p[1]);});}
function pan(dx,dy,soft){var s=2*C.d*Math.tan(cam.fov*D2R/2)/H;C.tx-=dx*s;C.tz-=dy*s/Math.sin(C.pitch);clampCam();if(!soft){C.x=C.tx;C.z=C.tz;}}
function zoom(f,cx,cy){var o=C.td;C.td=clamp(C.td*f,mode==="look"?5:C.min,C.max);if(cx!=null&&o!==C.td){var p=pick(cx,cy);if(p){var k=1-C.td/o;C.tx+=(p.x-C.tx)*k;C.tz+=(p.z-C.tz)*k;clampCam();}}}
/* 큰 폭발에만 아주 약하게(멈춤 창에서 끔, 움직임 줄이기를 켠 기기는 처음부터 꺼짐). 1.5초에 한 번까지 */
var quk={t:0,a:0,l:-9};function quake(a){if(!ON.shake||TIME-quk.l<1.5&&TIME>=quk.l)return;quk.l=TIME;quk.t=.45;quk.a=a;}
function camUpd(dt){var k=Math.min(1,dt*(SC?3:7));C.pitch+=(C.tp-C.pitch)*k;C.x+=(C.tx-C.x)*k;C.z+=(C.tz-C.z)*k;C.d+=(C.td-C.d)*k;
  var pt=mode==="look"?(lookT==="pad"||lookT==="lamp"?46:14)*D2R:C.pitch,cy=Math.sin(pt)*C.d,cz=Math.cos(pt)*C.d;cam.position.set(C.x,cy+(mode==="look"?.6:0),C.z+cz);cam.lookAt(C.x,mode==="look"?.95:SC?1.5*Math.min(1,(PIT-C.pitch)/(PIT-C.tp||1)):0,C.z);if(quk.t>0){quk.t-=dt;if(ON.shake){var q_=quk.a*Math.pow(Math.max(0,quk.t)/.45,2)*C.d*.006;cam.position.x+=Math.sin(quk.t*46)*q_;cam.position.y+=Math.sin(quk.t*57+1)*q_*.7;}}cam.updateMatrixWorld();
  sc.fog.near=C.d+26-24*BZ.k;sc.fog.far=C.d+88-34*BZ.k;
  sun.target.position.set(C.x,0,C.z-2);sun.position.set(C.x-26,34,C.z+16);var s=sun.shadow.camera,r=clamp(C.d*.62,8,42);if(Math.abs(s.right-r)>1){s.left=-r;s.right=r;s.top=r;s.bottom=-r;s.updateProjectionMatrix();}
}
var ray,plane;
function pick(cx,cy,h){if(!cam)return null;ray=ray||new T.Raycaster();plane=plane||new T.Plane(new T.Vector3(0,1,0),0);plane.constant=-(h||0);ray.setFromCamera(new T.Vector2(cx/W*2-1,1-cy/H*2),cam);var o=new T.Vector3();return ray.ray.intersectPlane(plane,o)?{x:o.x,z:o.z}:null;}
function proj(x,y,z){tmp.set(x,y,z).project(cam);return {x:(tmp.x+1)*W/2,y:(1-tmp.y)*H/2,ok:tmp.z<1};}

/* ───────── 매 장 ───────── */
var last=0,frameCb=null,snow=[];
/* 이 이름을 그릴 때 실제로 쓰는 파일들(Actor.set 과 같은 규칙. 몹은 많이 나오면 _lo 도 씀) */
function real(n){return OPR[n]&&LIST.models[OPR[n]]?real_(n).concat(real_(OPR[n])):real_(n);}
function real_(n){var lo=n+"_lo";if(/^tw_roll(_up)?$/.test(n)&&LIST.models[n])return [n,n.replace("roll","roll_ball")];if(SOFT&&has(n+"_xs")||!has(lo))return [n];return SOFT||MOB?[lo]:/^mb_/.test(n)?[n,lo]:[n];}
/* 목록의 모델과 주인공이 모두 왔나: {n:온 것, all:모두}. 안 온 것은 받기 시작함 */
function need(L){var n=0,all=1;L.forEach(function(k){if(has(k))real(k).forEach(function(u){all++;model(u);if(MD[u].g||MD[u].none)n++;});});if(heroA&&heroA.d&&heroA.dk===heroA.an)n++;return {n:n,all:all};}
function loop(now){
  requestAnimationFrame(loop);if(document.hidden||V.pauseDraw)return;if(!GPU.go(now))return;
  if(MOB&&!SFT&&!SOFT)easeM(now-last);else if(QSET==="auto"||SFT)ease(now-last);
  draw(Math.min(.1,(now-last)/1000||.016));last=now;
}
/* 자동일 때만: 50장씩 재서 1초에 40장(가속이 꺼진 컴퓨터는 24장)보다 느리면 그리는 크기를 조금씩 낮춤(가장 낮게 64%).
   두 번 낮춰도 빨라지지 않으면(브라우저가 30장으로 묶었거나 그림 크기 탓이 아닐 때) 원래 크기로 되돌리고 그만둠.
   그러고도 1초에 28장보다 느린 때가 이어지면 다음에 열 때 한 단계 가벼운 판을 쓰게 적어 둠 */
var qn=0,qt=0,qa=0,qk=0,qend=0,qbad=0;
function ease(ms){if(mode==="menu"||mode==="look"||ms>400)return;qt+=ms;if(++qn<50)return;var a=qt/qn;qn=qt=0;
  if(!SFT){if(a>36&&(qend||qs<.65)){if(++qbad===6&&!SOFT){try{localStorage.setItem("sd-gfxA",MOB?"lo":"mid");}catch(e){}if(V.onslow)V.onslow();}}else if(a<=36)qbad=0;}
  if(qend)return;
  if(!SFT&&(qk===2&&a>qa*.93||qs<.65&&a>32&&a<35)){qend=1;qs=1;resize();return;}
  if(a>(SFT?42:25)&&qs>.65){if(!qk)qa=a;qk++;qs=Math.max(.64,qs*.86);resize();}}
/* 중 단계: 40장씩 재서 1초에 45장보다 느리면 그리는 크기를 5%씩 살며시 낮추고(화소 비율 1.1 까지), 넉넉한 때가 이어지면 3%씩 되돌림. 글자와 단추는 따로 그려서 그대로 또렷함.
   올렸다가 곧 다시 느려지면 다음에 올리기까지 두 배로 기다려 오르내리지 않게 함. 가장 낮춰도 빨라지지 않으면(그림 크기 탓이 아닐 때) 처음 크기로 되돌리고 그만둠 */
var MR={n:0,t:0,a0:0,ok:0,w:6,up:0,end:0,bad:0,no:0};
function easeM(ms){if(mode==="menu"||mode==="look"||ms>400||ms<1)return;MR.t+=ms;if(++MR.n<40)return;var a=MR.t/MR.n,b=ren.getPixelRatio()/qs,lo=Math.min(1,Math.max(.7,1.1/b));MR.n=MR.t=0;
  if(QSET==="auto"){if(a>36&&(MR.end||qs<=lo+.01)){if(++MR.bad===6){try{localStorage.setItem("sd-gfxA","lo");}catch(e){}if(V.onslow)V.onslow();}}else if(a<=36)MR.bad=0;}
  if(MR.end||lo>=1)return;
  if(a>22.3){MR.ok=0;if(MR.up){MR.up=0;MR.w=Math.min(60,MR.w*2);}
    if(qs>lo+.005){if(qs===1)MR.a0=a;qs=Math.max(lo,qs*.95);resize();}
    else if(MR.a0&&a>MR.a0*.97&&++MR.no>3){MR.end=1;qs=1;resize();}else if(!MR.no)MR.no=1;}
  else{MR.no=0;if(a<17.6&&qs<1&&++MR.ok>=MR.w){MR.ok=0;MR.up=1;qs=Math.min(1,qs*1.03);resize();}else if(a>=17.6)MR.ok=0;}}
/* 눈보라: 옆으로 흐르는 눈발과 낮게 지나가는 눈안개. 켜지고 꺼지는 것은 천천히, 번쩍임 없음 */
var BZ={k:0};
/* 바람에 길게 늘어난 눈송이(화면에서 오른쪽 아래로 흐름) */
function flakeTex(){var c=document.createElement("canvas"),g=c.getContext("2d"),r;c.width=c.height=64;g.translate(32,32);g.rotate(.45);g.scale(1,.2);r=g.createRadialGradient(8,0,0,0,0,31);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(.35,"rgba(255,255,255,.75)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.beginPath();g.arc(0,0,31,0,7);g.fill();return new T.CanvasTexture(c);}
function blizz(dt){var on=S&&mode!=="look"&&mode!=="menu"&&(S.ph==="def"||S.ph==="plan")&&SD.wxNow(S),to=on?(S.ph==="def"?1:.4):0;BZ.k+=(to-BZ.k)*Math.min(1,dt*.9);if(BZ.k<.01&&!to)BZ.k=0;if(NAT&&NAT.gale)NAT.gale(BZ.k);if(sun&&(BZ.k||BZ.d)){sun.intensity=SUNI-(HEL?.6:1.15)*BZ.k;BZ.d=BZ.k;}
  if(!BZ.k){if(BZ.a){BZ.a.visible=false;if(BZ.b)BZ.b.visible=false;}return;}
  if(!BZ.a){var mk_=function(n,sz,o,tx){var g=new T.BufferGeometry(),p=new Float32Array(n*3),i;for(i=0;i<n*3;i++)p[i]=Math.random();g.setAttribute("position",new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage));g.p=p;var m=new T.Points(g,new T.PointsMaterial({map:tx||softTex(),color:"#ffffff",size:sz,transparent:true,opacity:0,depthWrite:false,fog:false}));m.frustumCulled=false;m.renderOrder=3;sc.add(m);m.o=o;return m;};BZ.a=mk_(SOFT?240:MOB?480:1200,.95,1,flakeTex());if(!SOFT)BZ.b=mk_(MOB?12:22,11,.36);}
  [[BZ.a,7.5,2.5,2.7,10],[BZ.b,4.2,.05,1.5,2.4]].forEach(function(q,j){var m=q[0];if(!m)return;var W=Math.max(20,C.d*2.3),H=q[4],p=m.geometry.p,a=m.geometry.attributes.position,A=a.array,n=p.length/3,i,x,z,u,w=TIME*.6;m.visible=true;m.material.color.set(HEL?"#b9adc0":"#ffffff");m.material.opacity=m.o*BZ.k;m.material.size=C.d*(j?.3:.085);
    for(i=0;i<n;i++){u=.75+.5*((i*7)%11)/11;p[i*3]=(p[i*3]+dt*q[1]*u/W)%1;p[i*3+1]=(p[i*3+1]-dt*q[2]*u/H+1)%1;p[i*3+2]=(p[i*3+2]+dt*(q[3]*u+(j?0:1.1*Math.sin(w+i)))/W+1)%1;
      x=((p[i*3]*W-C.x)%W+W)%W-W/2;z=((p[i*3+2]*W-C.z)%W+W)%W-W/2;A[i*3]=C.x+x;A[i*3+1]=p[i*3+1]*H+(j?.4:0);A[i*3+2]=C.z+z;}a.needsUpdate=true;});}
V.tick=draw;                                              /* 시험용: 시계를 손으로 넘김. nr 이면 그리지 않음 */
var shF=true;
function draw(dt,nr){
  if(padG)padG.visible=!(mode==="look"&&(lookT==="an"||lookT==="trail"));   /* 상점에서 앞쪽 타워 받침이 주인공의 발을 가림 */
  var r=frameCb?frameCb(dt):null,sd=r?r.dt:dt;             /* sd: 게임 시간(두 배 빠르기·멈춤) */
  if(r){S=r.S;}TIME+=sd;
  if(r&&r.ev&&r.ev.length)events(r.ev);
  for(var i=Q.length-1;i>=0;i--){Q[i][0]-=sd;if(Q[i][0]<=0){var f=Q[i][1];Q.splice(i,1);f();}}
  if(S)sync(sd);
  if(mode!=="look"&&!SOFT&&Math.random()<dt*9){var fl=[C.x+rnd(C.d*.9),C.z+rnd(C.d*.7)];if(NAT)NAT.wind(fl[0],fl[1],TIME,WD);else WD.x=.9,WD.z=.35;puff(fl[0],9,fl[1],WD.x*.55,-1.3,WD.z*.55,.13,0,6,HEL?"#a99db2":"#ffffff",.75,0);}
  LDT=sd;trUpd(dt);skyUpd(dt);blizz(dt);beamUpd(sd);traitUpd(sd);camUpd(dt);if(SW)SW.upd(dt);marks();shotUpd(sd);fxUpd(Math.max(sd,.0001));bars();
  var g=performance.now()/1000;glows.forEach(function(q){q.m.material.opacity=q.o*(.88+.12*Math.sin(g*.9+q.p));});
  if(nr)return;if(SG)stageDraw(dt);
  xray();warmUpd();olWarm();crowdStep();cull();if(MOB&&!SOFT){sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=!(shF=!shF);}   /* 휴대 기기에서는 그림자를 두 장에 한 번만 다시 그림 */
  flatUpd();sc.matrixWorldAutoUpdate=false;ren.render(sc,cam);sc.matrixWorldAutoUpdate=true;
}
/* 관전·이어하기처럼 상태가 통째로 바뀔 때 */
function reset(){clearAll();LASTPH="";gateReset();offKey="";}

/* ───────── 작은 무대 ─────────
   게임과 같은 모델·빛으로 하나만 그림. 소개 카드의 움직이는 모습(open)과 목록 그림 찍기(snap, _ops/snowdef/cuts.mjs) */
var ST=null;
function stInit(){
  if(ST)return ST;var s=new T.Scene(),d=new T.DirectionalLight("#ffd9a6",2.5),k=new T.DirectionalLight("#b9c8ff",.7);
  s.add(new T.HemisphereLight("#c3d0ff","#8d86c8",1.55));d.position.set(-6,9,8);k.position.set(7,4,-5);s.add(d,k);if(sc.environment)s.environment=sc.environment;
  var p=new T.Mesh(new T.CylinderGeometry(.92,1.02,.16,40),lam(new T.MeshStandardMaterial({color:"#27325f",roughness:.95})));p.position.y=-.08;s.add(p);
  return ST={s:s,c:new T.PerspectiveCamera(24,1,.1,60),p:p,g:new T.Group(),bg:new T.Color("#1c2857"),b0:new T.Color(0,0,0),b1:new T.Color(1,1,1),box:new T.Box3()};
}
function stFit(o,asp,pad){                          /* 움직인 모습 그대로의 크기를 재서 화면에 꽉 차게 */
  var b=ST.box.setFromObject(o,true),v=b.getSize(tmp),f=Math.tan(ST.c.fov*D2R/2),c=b.getCenter(tmp2),h=v.y*pad,w=Math.max(v.x,v.z*.6)*pad,d=Math.max(h/(2*f),w/(2*f*asp))+v.z*.5;
  ST.c.aspect=asp;ST.c.position.set(c.x,c.y+d*.16,c.z+d*.987);ST.c.lookAt(c.x,c.y,c.z);ST.c.updateProjectionMatrix();return v.clone();
}
function stShot(w,h,bg){ST.s.background=bg;ren.render(ST.s,ST.c);}
function snap(n,o){                                 /* o: {c 동작, t 때, ry 도, h 높이}. 까만 바탕과 흰 바탕을 견줘 투명한 그림을 얻음 */
  return Promise.all([model(n),n==="vh_balloon"?model("tw_beav"):OPR[n]&&has(OPR[n])?model(OPR[n]):0]).then(function(r){var m=r[0];
    stInit();var a=new Actor(n);a.build(m);ST.s.add(a.o);ST.p.visible=false;var c=m.clips[o.c]?o.c:"idle";a.ry=0;a.o.rotation.y=(o.ry==null?-24:o.ry)*D2R;a.go(c,1,false,0);if(a.cur)a.cur.time=Math.min(o.t||0,m.clips[c]?m.clips[c].duration-.01:0);if(a.rd&&a.rd.mx){var rc=o.rc||(c==="attack"&&!a.op?"drop":c);a.rd.go(rc,1,false,0);a.rd.cur.time=Math.min(o.t||0,a.rd.cur.getClip().duration-.01);a.rd.mx.update(0);}if(a.mx)a.mx.update(0);a.o.updateMatrixWorld(true);
    var v=stFit(a.o,1,1.04);if(o.head){a.o.updateMatrixWorld(true);var hb=a.b.getObjectByName("head")||a.sk.sock_head,hp=hb.getWorldPosition(new T.Vector3()),r=a.h*o.head;hp.y+=a.h*(o.hy||.06);ST.c.position.set(hp.x,hp.y+r*.5,hp.z+r/Math.tan(ST.c.fov*D2R/2));ST.c.lookAt(hp);}var H_=o.h||1024,W_=H_,R=[];ren.setPixelRatio(1);ren.setSize(W_,H_,false);
    [ST.b0,ST.b1].forEach(function(b){stShot(W_,H_,b);var q=document.createElement("canvas");q.width=W_;q.height=H_;var g=q.getContext("2d",{willReadFrequently:true});g.drawImage(ren.domElement,0,0);R.push([q,g,g.getImageData(0,0,W_,H_)]);});
    var A=R[0][2].data,Bb=R[1][2].data;for(var i=0;i<A.length;i+=4){var al=255-Math.max(0,Math.min(Bb[i]-A[i],Bb[i+1]-A[i+1],Bb[i+2]-A[i+2]));for(var j=0;j<3;j++)A[i+j]=al?Math.min(255,A[i+j]*255/al):0;A[i+3]=al;}
    R[0][1].putImageData(R[0][2],0,0);ST.s.remove(a.o);ST.p.visible=true;resize();return R[0][0].toDataURL("image/png");});
}
var SG=null;
function stage(n,cv){                               /* 소개 카드: 서 있다가 되풀이해 공격 */
  if(SG){ST.s.remove(SG.a.o);SG=null;}if(!n||!cv)return;stInit();var a=new Actor(n);a.o.rotation.y=-.42;ST.s.add(a.o);SG={a:a,cv:cv,g:cv.getContext("2d"),t:.9,n:n,v:0};
}
function stageDraw(dt){
  var q=SG,a=q.a,m=a.m;if(!a.m||!q.cv.isConnected)return;
  if(q.m!==m){q.m=m;a.base="";a.loop("idle");if(a.mx)a.mx.update(0);a.o.updateMatrixWorld(true);q.r=Math.min(2,GPU.ratio(W,H,2));q.w=Math.max(2,Math.round(q.cv.clientWidth*q.r));q.h=Math.max(2,Math.round(q.cv.clientHeight*q.r));q.cv.width=q.w;q.cv.height=q.h;stFit(a.o,q.w/q.h,q.w>q.h?1.5:1.34);}
  q.t-=dt;if(a.one>0){a.one-=dt;if(a.one<=0)a.go(a.base||"idle",1,true,.25);}
  if(q.t<=0){var c=m.clips.fire&&/^tw_(squ|deer)/.test(q.n)?"fire":"attack",k=m.clips[c];q.t=3.1;if(k){if(c==="fire"){a.go(c,1,true,.15);a.one=1.5;}else{a.go(c,1,false,.12);a.one=k.duration-.15;if(a.op&&a.rd.mx)a.rd.once("attack",null,2);}}}
  if(a.mx)a.mx.update(dt);if(a.op)a.rd.upd(dt);a.o.rotation.y=-.42+Math.sin(TIME*.35)*.35;
  var pr=ren.getPixelRatio(),w=Math.min(q.w,ren.domElement.width),h=Math.min(q.h,ren.domElement.height);ren.setViewport(0,0,w/pr,h/pr);ren.setScissor(0,0,w/pr,h/pr);ren.setScissorTest(true);stShot(w,h,ST.bg);ren.setScissorTest(false);ren.setViewport(0,0,W,H);
  q.g.drawImage(ren.domElement,0,ren.domElement.height-h,w,h,0,0,q.w,q.h);
}

window.SV=Object.assign(V,{crowdN:function(){var n=0,b=0;for(var k in TA){if(TA[k].lite)n++;if(/_xs$/.test(TA[k].want))b++;}return n+'/'+b;},lastFew:lastFew,headOf:function(id){var a=MA[id];return a?a.o.position.y+a.h*a.sc:1.6;},mob:MOB,gfx:QSET,qual:QUAL,ease:ease,show:show,showOn:function(){return !!SW&&SW.on();},showSkip:function(){if(SW)SW.skip();},showOff:function(){if(SW)SW.stop();},go:go,seen4:seen4,mist:mist,landTo:landTo,mbn:mbn,snap:snap,stage:stage,load:load,fixMat:fixMat,dbg:function(){return {ren:ren,sc:sc,cam:cam,fx:FX,who:who,model:model,LIST:LIST,TA:TA,MA:MA,DEF:DEF,DYN:DYN};},set:function(m){mode=m;view(m);sweep();},sweep:sweep,frame:function(f){frameCb=f;},mark:mark,sceneOn:sceneOn,sceneOff:sceneOff,pan:pan,zoom:zoom,pick:pick,proj:proj,view:view,reset:reset,model:model,has:has,
  hero:function(an,wp){heroBuild(an,wp);},LAMPS:LAMPS,PADS:PADS,TRAILS:TRAILS,setLook:setLook,lookTab:lookTab,list:function(){return LIST;},draw:draw,cam:C,ebn:ebn,hellIn:hellIn,hellOn:function(){return !!TR;},hellSkip:function(){if(TR&&TR.t<TR.T-.7)TR.t=TR.T-.7;},cut:function(n,s){var m=LIST.models[n],o=m&&m.own||!m&&window.SDHN&&SDHN.indexOf(n)>=0;return (o||s?B1:B)+"cut/"+(s&&!o?"s/":"")+n+".webp"+AV;},need:need,heroPre:function(an,own){(own||["ball","sling","glaive","blaster","staff"]).forEach(function(w){if(has(hrN(an,w)))model(hrN(an,w));});},preload:preload_,
  look:function(ph){C.x=C.tx;C.z=C.tz;C.d=C.td;},stat:function(){return {calls:ren.info.render.calls,tris:ren.info.render.triangles,geo:ren.info.memory.geometries,tex:ren.info.memory.textures,pk:pk.length};}});
/* 주인공도 who() 로 찾을 수 있게 소켓 함수를 붙임 */
Object.defineProperty(V,"heroA",{get:function(){return heroA;}});
var _hb=heroBuild;heroBuild=function(an,wp){_hb(an,wp);if(heroA&&!heroA.sock)heroA.sock=function(n,out){return heroSock(n,out);};};
})();
