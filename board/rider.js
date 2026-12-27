/* 털뭉치 보더즈: 보더 한 명(동물 몸·옷·보드)과 몸짓. 몸은 assets/board/3d/<동물>.glb(뼈 23개), 움직임은 여기서 매 장 계산합니다.
   - 발은 늘 보드에 붙어 있고 무릎이 따라 굽습니다. 손은 기술마다 보드의 정해진 자리를 실제로 잡습니다(두 마디 역기구학).
   - 옷 색·무늬·보드 그림은 겉모습일 뿐이라 규칙에 영향이 없습니다.
   - 사람 기준: 앞 = +Z(가슴), 왼쪽 = +X. 보드 앞코 = +X. 바깥에서 90도 돌려 앞코가 나아가는 쪽을 봅니다. */
(function(){
"use strict";
var T,V3,Qn,loader,GL={},Z,X_,Y_;
var CH={
  fox:{n:"포포",k:"북극여우",d:"꼬리로 중심을 잡는 날쌘 보더",sp:"회오리 꼬리",c:"#eef3fb"},
  bear:{n:"뭉치",k:"북극곰",d:"느긋하지만 착지는 묵직하게",sp:"공중 벌러덩",c:"#f4ead2"},
  rabbit:{n:"솜이",k:"눈토끼",d:"귀가 먼저 날아오르는 점프 장인",sp:"토끼 발차기",c:"#e2dcd3"},
  panda:{n:"단풍",k:"레서판다",d:"만세를 부르면 기분이 최고",sp:"만세 뒤집기",c:"#c4592b"},
  leopard:{n:"설기",k:"눈표범",d:"소리 없이 미끄러지는 벼랑의 주인",sp:"표범 활공",c:"#cfcdca"},
  husky:{n:"보리",k:"허스키",d:"신나면 하늘에 대고 노래해요",sp:"달빛 하울링",c:"#6d7788"}};
/* 의상: [이름, 윗옷 색, 무늬 색, 무늬, 바지 색, 바지 무늬색, 장갑·부츠, 털깃]  무늬 0 어깨 덧댐 1 가로줄 2 체크 3 눈송이 점 4 물듦 5 얼룩 6 사선 띠 7 별밤 */
/* 동물별 기본 옷 색: 재킷, 바지, 장비, 포인트 */
var CHC={fox:["#2a2c33","#77787c","#1d1e23","#f0762b"],bear:["#cfc1b0","#292b2e","#17181b","#1f5dab"],rabbit:["#e9e3d6","#232126","#1c1b1f","#c03a78"],panda:["#2d2c2f","#4d553b","#1d1c1e","#dc9a34"],leopard:["#28282b","#6d6d73","#1c1c1e","#35b3aa"],husky:["#a8a9ae","#2f7d49","#1b1b1d","#2aa58a"]};
var H2=1,C2={fox:1,bear:1,rabbit:1,panda:1,leopard:1,husky:1};   /* 방향 1 새 모습(chr2)으로 바뀐 동물 */
var P2={fox:[.17,.8,0],bear:[.09,.6,.15],rabbit:[.13,.66,.03],panda:[.10,.7,.02],leopard:[.17,.72,.03],husky:[.13,.75,.02]},B2={bear:[1.3,1.1,1.35],leopard:[1.2,1.1,1.25]};   /* 새 모습의 타는 자세(엉덩이 낮춤, 숙임 배율, 팔 벌림)와 바인딩 크기 */
var SUIT={
  classic:["기본 옷","#e2483d","#f7e3c0",0,"#27405f","#38557a","#2b3040","#f6efe2"],
  mint:["박하 파카","#3fb8a0","#f5f0df",6,"#3a3f58","#4c5272","#e8a33d","#fbf7ec"],
  plaid:["나무꾼 체크","#b8432f","#2a2328",2,"#6b5237","#7a6044","#3b2c22","#efe3cc"],
  berry:["산딸기 줄무늬","#d94a7b","#ffe3ec",1,"#5b3560","#6d4373","#fff0f4","#fff7f9"],
  snow:["눈송이 스웨터","#2f62a8","#ffffff",3,"#e8edf5","#cfd9e8","#d7483f","#ffffff"],
  dawn:["새벽 물들임","#ff9a62","#7a5bd0",4,"#33305c","#443f78","#ffd27a","#fff1e2"],
  moss:["이끼 얼룩","#6f8a4a","#3e5331",5,"#4a4636","#5a5543","#2f2b22","#e9e2c9"],
  star:["별밤 우주복","#26295e","#ffe08a",7,"#1b1d42","#2a2d63","#e9e6ff","#cfd2ff"]};
var HAT={none:["모자 없음","#5a6478"],goggle:["주황 고글","#ff9d3b"],beanie:["방울 비니","#e2483d"],muff:["귀마개","#ffd166"],cap:["귀달이 모자","#8a5a36"],helmet:["둥근 헬멧","#3f7fc4"],flower:["눈꽃 화관","#dff3ff"],crown:["얼음 왕관","#9fe3ff"]};
/* 보드 그림: [이름, 바탕, 색2, 색3, 무늬] */
var DECK={classic:["붉은 산봉우리","#d8433a","#fff4de","#2c3e5c","peak"],wave:["푸른 물결","#2b7fc0","#e6f6ff","#103a66","wave"],check:["장기판","#f3ead8","#2b2a33","#e0a63a","check"],leafy:["단풍잎","#f0c15b","#c94f2c","#5b3220","leaf"],aurora:["오로라","#183a5a","#4fe0b0","#a47bf0","aurora"],moon:["달토끼","#262b55","#ffe9a8","#8f9be0","moon"],fire:["불꽃 꼬리","#2a1d22","#ff8a3c","#ffd05e","fire"],ice:["얼음 결정","#dff4ff","#6fc4ec","#2a78b0","ice"]};
var EM="float h_(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}";

function init(t,gl){T=t;loader=gl;V3=T.Vector3;Qn=T.Quaternion;Z=new V3(0,0,1);X_=new V3(1,0,0);Y_=new V3(0,1,0);}
/* 블렌더 캐릭터(assets/board/chr, list.json 의 chr 칸)가 있으면 그것을 쓰고, 없는 동물은 임시 모델(3d/) */
var GC={};
/* 동물마다 머리 곡면에 맞춰 만든 머리 아이템(assets/board/hat/<동물>-<이름>.glb): 쓸 때 한 번 받아 둠. 원점이 머리 뼈라 그대로 붙임 */
var HG={},HB="",HV="",HMAT={};
function hatGLB(ch,h){var k=ch+"-"+h,L=(window.BDLIST&&window.BDLIST.hat)||[];if(!GC[ch]||L.indexOf(k)<0)return null;
  if(!HG[k])HG[k]={p:loader.loadAsync(HB+(C2[k.split("-")[0]]?"hat2/":"hat/")+k+".glb"+HV).then(function(g){fixN(g.scene);HG[k].g=g;return g;},function(){HG[k].bad=1;return null;})};return HG[k];}
/* 귀 덮개(12-24): 뼈 무게가 든 부분은 머리·귀 뼈를 같이 따라감 */
function hatSkin(me){var a=[],sk=me.mesh&&me.mesh.skeleton;me.hm.traverse(function(q){if(q.isMesh&&!q.isSkinnedMesh&&q.geometry.attributes.skinIndex)a.push(q);});if(!a.length||!sk)return;var nm=["head","earL","w_earL","earR","w_earR","chest"],id=nm.map(function(n){for(var i=0;i<sk.bones.length;i++)if(sk.bones[i].name===n)return i;return -1;});if(id[0]<0)return;var hb=new T.Vector3().setFromMatrixPosition(sk.boneInverses[id[0]].clone().invert()),mv=new T.Matrix4().makeTranslation(hb.x,hb.y,hb.z);id=id.map(function(i){return i<0?id[0]:i;});var s=new T.Skeleton(id.map(function(i){return sk.bones[i];}),id.map(function(i){return sk.boneInverses[i].clone().multiply(mv);}));me.root.updateMatrixWorld(true);a.forEach(function(q){var m=new T.SkinnedMesh(q.geometry,q.material);m.castShadow=true;m.frustumCulled=false;m.name=q.name;q.parent.add(m);q.parent.remove(q);m.updateMatrixWorld(true);m.bind(s,new T.Matrix4());});me.hs=s;}
function hatMake(k,h){var o=HG[k].g.scene.clone(true),c=new T.Color(C2[k.split("-")[0]]&&HAT2[h]||HAT[h][1]);o.traverse(function(q){if(!q.isMesh)return;q.castShadow=true;q.frustumCulled=false;if(q.material&&q.material.name==="main"){var id=h;if(!HMAT[id]){HMAT[id]=q.material.clone();HMAT[id].name="main";HMAT[id].color.copy(c);}q.material=HMAT[id];}});return o;}
function load(base,v){HB=base;HV=v;var L=(window.BDLIST&&window.BDLIST.chr)||[];if(/[?&]nochr/.test(location.search))L=[];
  return Promise.all(Object.keys(CH).map(function(k){var old=function(){return loader.loadAsync(base+"3d/"+k+".glb"+v).then(function(g){GL[k]=g;});};
    return L.indexOf(k)<0?old():loader.loadAsync(base+(C2[k]?"chr2/":"chr/")+k+".glb"+v).then(function(g){fixN(g.scene);GL[k]=g;GC[k]=1;},old);}));}
/* 블렌더 모델 재질: 이름으로 옷 색을 곱하고(coat pants gear trim), 가까이 온 남은 반투명 무늬로 */
/* 길이 0 인 법선은 실제 그래픽 카드에서 NaN 이 되어 후처리에서 검은 네모로 번진다: 이웃 삼각형 법선으로 메움 */
function fixN(root){var done=new Set();root.traverse(function(q){var g=q.geometry;if(!g||done.has(g)||!g.attributes.normal)return;done.add(g);var n=g.attributes.normal,p=g.attributes.position,bad=[],i;for(i=0;i<n.count;i++){var x=n.getX(i),y=n.getY(i),z=n.getZ(i),l=x*x+y*y+z*z;if(!(l>1e-8))bad.push(i);}if(!bad.length)return;
  var acc={},ix=g.index,m=ix?ix.count:p.count,A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),key=function(i){return p.getX(i).toFixed(4)+","+p.getY(i).toFixed(4)+","+p.getZ(i).toFixed(4);};bad.forEach(function(i){acc[key(i)]=new T.Vector3();});
  for(i=0;i<m;i+=3){var a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,c);B.sub(A);C.sub(A);B.cross(C);[a,b,c].forEach(function(v){var o=acc[key(v)];if(o)o.add(B);});}
  bad.forEach(function(i){var o=acc[key(i)];if(o.lengthSq()>1e-16)o.normalize();else o.set(0,1,0);n.setXYZ(i,o.x,o.y,o.z);});n.needsUpdate=true;});}
/* 새 모습(C2)용 의상(12-24): 이름·가격·품목 키는 SUIT 그대로, 모양만 바꿈. [윗옷 A, B, C, 무늬, 바지, 바지 옆줄(없으면 0), 장갑·부츠, 포인트]
   무늬 1 어깨판 2 큰 체크 3 굵은 줄 4 눈송이 니트 5 계단 물듦 6 색 블록 7 잔별 */
var S2={mint:["#d3d5d0","#58a894","#24272c",1,"#33363c","#58a894","#1d1f24","#58a894"],plaid:["#8a3a30","#242226","#cfc2ab",2,"#2f2c2e",0,"#1c1a1b","#c1633f"],berry:["#2d2c32","#a83a60","#e6dfd6",3,"#4a4850","#a83a60","#1c1b1f","#a83a60"],
snow:["#2e3c54","#e6eaee","#a8423b",4,"#b9bfc8","#2e3c54","#22262f","#a8423b"],dawn:["#4b4660","#cf8266","#e6b79a",5,"#2a2832",0,"#1b1a20","#cf8266"],moss:["#4d5642","#aba086","#27292b",6,"#3b3c38","#aba086","#1f201f","#c0853c"],star:["#1f2236","#e4dfca","#8b93b5",7,"#2b2e3e","#8b93b5","#15161d","#b9bed6"]};
/* 새 모습용 머리 아이템 색(나머지 색은 glb 안에 있음) */
var HAT2={goggle:"#26282d",beanie:"#3b3d43",muff:"#3b3d43",cap:"#2b2c30",helmet:"#403f41",flower:"#f1f3f4",crown:"#a9d3e6",ballcap:"#34363d",bucket:"#d8cbb2",neck:"#3a3d46"},HAT3={ballcap:"볼캡",bucket:"버킷햇",neck:"넥워머"};
/* 무늬는 쉬는 자세의 뼈 자리(어깨·손·엉덩이·무릎)를 기준으로 그려서 여섯 몸에 같은 비율로 맞음. 그림 파일은 쓰지 않음 */
function s2mat(s,n,q,R){var B=q.skeleton.bones,I=q.skeleton.boneInverses,ix=function(k){return B.findIndex(function(b){return b.name===k;});},at=function(k){var e=I[ix(k)].clone().invert().elements;return new T.Vector3(e[12],e[13],e[14]);},
  u=at("uarL"),h=at("hanL"),t=at("thiL"),sh=at("shiL"),L=["uarL","farL","hanL","uarR","farR","hanR"].map(ix);
  Object.assign(s.uniforms,{sB:R.s2.B,sC:R.s2.C,sP:R.s2.P,sT:R.s2.T,uS:{value:u},uH:{value:h},uT:{value:new T.Vector4(t.x,t.y,sh.x,sh.y)}});
  s.vertexShader="varying vec3 vR;varying float vA;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvR=position;vA=0.;for(int i=0;i<4;i++){float b=skinIndex[i];if("+L.map(function(i){return "abs(b-"+i.toFixed(1)+")<.5";}).join("||")+")vA+=skinWeight[i];}");
  s.fragmentShader="varying vec3 vR;varying float vA;uniform vec3 sB,sC,uS,uH;uniform vec4 uT;uniform float sP,sT;\n"+EM+s.fragmentShader.replace("#include <map_fragment>",(n==="pants"?`
   if(sP>.5&&sT>.5){float lx=mix(uT.x,uT.z,clamp((uT.y-vR.y)/(uT.y-uT.w),0.,1.3)),a=atan(abs(vR.x)-lx,vR.z);diffuseColor.rgb=mix(diffuseColor.rgb,sB,step(abs(a-1.6),.2));}`:`
   if(sP>.5){vec3 p=vR,d=uH-uS;float al=length(d);d/=al;vec3 pm=vec3(abs(p.x),p.yz)-uS;float t=dot(pm,d),h=(p.y-uT.y)/(uS.y-uT.y),k=0.,c=0.;bool arm=vA>.5;t/=al;
    vec2 q=arm?vec2(p.z*1.+(pm.y-d.y*t*al)*.8,t*al):vec2(abs(p.x)>.12?p.z*.9+sign(p.x)*.12:p.x,p.y);
    if(sP<1.5){k=arm?step(t,.52):step(.60,h);c=arm?step(abs(t-.56),.028):step(abs(h-.575),.02);}
    else if(sP<2.5){vec2 g=step(.5,fract(q/.15+.25));k=(g.x+g.y)*.5;vec2 l=abs(fract(q/.15)-.5),r=clamp(sqrt(dFdx(q)*dFdx(q)+dFdy(q)*dFdy(q))/max(sqrt(dot(dFdx(p),dFdx(p))+dot(dFdy(p),dFdy(p))),1e-6),0.,1.);r*=smoothstep(.15,.5,r);c=max(step(l.x,.03*r.x),step(l.y,.03*r.y))*.55;}
    else if(sP<3.5){k=arm?step(abs(t-.40),.13):step(abs(h-.50),.105);c=arm?step(abs(t-.60),.035):step(abs(h-.335),.026);}
    else if(sP<4.5){float z=.0115;vec2 g=floor((arm?q-vec2(0.,al*.42):q-vec2(0.,mix(uT.y,uS.y,.52)))/z);float r=abs(g.y),x=abs(mod(g.x,14.)-7.);k=(abs(x-r)<.5&&r<5.)||(x<.5&&r<6.)||(r<.5&&x<6.)||(abs(r-8.)<.5&&mod(g.x,2.)<.5)||(abs(r-10.)<.5)?1.:0.;if(x>6.5&&r<.5)c=1.;if(abs(r-12.)<.5)c=1.;}
    else if(sP<5.5){float v=arm?1.-t:h;v=floor(v*7.+.5)/7.;k=smoothstep(.86,.02,v);}
    else if(sP<6.5){if(arm){if(p.x>0.)k=1.;else c=step(.5,t);}else{float e=h+p.x*1.5;k=step(.62,e);c=step(e,.62)*step(.585,e)+step(h,.12);}}
    else{vec2 g=q/.062,i=floor(g),f=fract(g)-.5-(vec2(h_(i),h_(i+7.))-.5)*.6;float s=.035+.05*h_(i+3.);k=step(.52,h_(i+9.))*max(step(abs(f.x)+abs(f.y),s),step(abs(f.x*f.y),.0006)*step(length(f),s*2.));if(arm)c=step(abs(p.z-mix(uS.z,uH.z,t)),.011)*step(.0,pm.y-d.y*t*al);else c=step(abs(h-.06),.018);}
    diffuseColor.rgb=mix(diffuseColor.rgb,sB,clamp(k,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,sC,clamp(c,0.,1.));}`)+"\n#include <map_fragment>");}
/* 새 모습용 보드 그림 */
function deck2(x,k,W,H,R){var i,j,F=function(c,p){x.fillStyle=c;x.beginPath();p.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.fill();},B=function(c){x.fillStyle=c;x.fillRect(0,0,W,H);};
  if(k==="classic"){B("#2b2d33");F("#a8443a",[[0,192],[0,120],[90,60],[150,96],[260,16],[360,110],[430,74],[560,192]]);F("#e4ddd0",[[205,57],[260,16],[318,70],[285,62],[262,84],[238,58]]);F("#8a8d94",[[560,192],[700,96],[770,140],[860,60],[960,150],[1024,110],[1024,192]]);x.fillStyle="#e4ddd0";x.fillRect(600,28,330,8);x.fillRect(600,46,190,8);}
  else if(k==="wave"){B("#22344a");x.lineWidth=5;for(j=0;j<13;j++){x.strokeStyle=j%4===1?"#d9e3ea":"#5e86a6";x.beginPath();for(i=-10;i<=W;i+=8){var y=-60+j*24+Math.sin(i*.006+1)*46+Math.sin(i*.017+j*.22)*14;i<0?x.moveTo(i,y):x.lineTo(i,y);}x.stroke();}}
  else if(k==="check"){B("#e2ddd2");var a=0,n=0;while(a<W){var z=14+a*.06;for(j=0;j*z<H;j++)if((n+j)%2){x.fillStyle="#2a2a2e";x.fillRect(a,j*z,z+.5,z);}a+=z;n++;}x.fillStyle="#c79340";x.fillRect(0,150,W,10);}
  else if(k==="leafy"){B("#cbb78f");[[150,110,2.1,-.4,"#9a4a30"],[470,70,1.5,.7,"#5a3a2c"],[800,110,2.5,2.6,"#9a4a30"]].forEach(function(l){x.save();x.translate(l[0],l[1]);x.rotate(l[3]);x.scale(l[2],l[2]);var P=[[0,-60],[10,-36],[24,-44],[20,-22],[48,-26],[38,-8],[54,2],[26,14],[30,26],[5,20],[3,52],[-3,52],[-5,20],[-30,26],[-26,14],[-54,2],[-38,-8],[-48,-26],[-20,-22],[-24,-44],[-10,-36]];F(l[4],P);x.restore();});}
  else if(k==="aurora"){B("#1c2433");["#3f8f7d","#6a5f97","#2f6470"].forEach(function(c,q){for(i=0;i<W;i+=26){var y=30+q*26+Math.sin(i*.008+q*1.7)*44;x.fillStyle=c;x.fillRect(i,y,20,64+Math.sin(i*.02+q)*22);}});x.fillStyle="#e8e6dc";x.fillRect(0,176,W,6);}
  else if(k==="moon"){B("#262a3e");x.fillStyle="#e3dcc2";x.beginPath();x.arc(250,96,84,0,7);x.fill();x.fillStyle="#262a3e";x.beginPath();x.ellipse(250,140,40,32,0,0,7);x.fill();[-.22,.2].forEach(function(r){x.save();x.translate(250,124);x.rotate(r);x.beginPath();x.ellipse(0,-42,10,38,0,0,7);x.fill();x.restore();});x.strokeStyle="#8088a8";x.lineWidth=5;[116,150,186,224].forEach(function(r){x.beginPath();x.arc(250,96,r,0,7);x.stroke();});x.fillStyle="#e3dcc2";for(i=0;i<16;i++)x.fillRect(520+R()*480,R()*180,6,6);}
  else if(k==="fire"){B("#222125");[["#8a3f2a",0,1],["#cf7436",26,.72]].forEach(function(l){x.fillStyle=l[0];x.beginPath();x.moveTo(0,l[1]);for(i=0;i<4;i++){var y=l[1]+i*(192-2*l[1])/4,h=(192-2*l[1])/4,e=[860,560,980,640][i]*l[2];x.bezierCurveTo(e*.45,y+h*.1,e*.6,y+h*.9,e,y+h*.35);x.bezierCurveTo(e*.7,y+h*1.1,e*.4,y+h*.7,e*.34,y+h);}x.lineTo(0,192-l[1]);x.fill();});}
  else{B("#cfd8de");for(i=0;i<15;i++){var a0=i*74-30;F(["#8fa9b8","#e8eef1","#5f7d90","#b3c5cf"][i%4],i%2?[[a0,0],[a0+130,0],[a0+50,150]]:[[a0,192],[a0+140,192],[a0+84,30]]);}F("#2f3a44",[[0,150],[1024,40],[1024,48],[0,160]]);}
}
/* 새 겉옷(assets/board/suit2/<동물>-<옷>.glb, 12-24): 몸통을 감싸는 옷 모형을 같은 뼈대에 입히고, 그 안에 가려지는 원래 옷 면은 숨김.
   [이름, 윗옷(소매), 바지, 장갑·부츠, 포인트]. 아직 상점 품목이 아니라 SUIT 와 따로 둠: 미리보기에서는 Object.assign(BDR.SUIT,BDR.SUIT3) */
var SUIT3={
  vest:["숏 패딩 조끼", "#e6e1d6", "#6f727a", "#25262b", "#e08a3a"],
  anorak:["아노락", "#a9abae", "#2f3034", "#1f2023", "#2f9c94"],
  knit:["니트와 롱 머플러", "#ded6c6", "#2f3034", "#26272b", "#c43a63"],
  parka:["롱 파카", "#3b3e44", "#33353a", "#232428", "#3f9a55"],
  jump:["점프슈트", "#2e3036", "#cbb998", "#232428", "#2f66dc"],
  poncho:["비대칭 판초", "#5b6046", "#3b3537", "#2a2526", "#d9a02e"],
  bib:["멜빵 빕", "#e0a63a", "#5c5c48", "#2b2826", "#5c5c48"],
  bomber:["크롭 봄버", "#2b2c31", "#a9abb0", "#232326", "#e8702a"],
  shearling:["무스탕", "#653a2a", "#3a3634", "#262322", "#2f66dc"],
  durumagi:["누빔 두루마기", "#ece6d8", "#2c3350", "#24252c", "#c9446c"]};
var WG={},WH={};
function wearGLB(ch,k){var n=ch+"-"+k,L=(window.BDLIST&&window.BDLIST.suit)||[];if(!SUIT3[k]||!GC[ch]||!C2[ch]||L.indexOf(n)<0)return null;
  if(!WG[n])WG[n]={p:loader.loadAsync(HB+"suit2/"+n+".glb"+HV).then(function(g){g.scene.traverse(function(q){if(q.isMesh)WG[n].m=q;});return WG[n].g=g;},function(){WG[n].bad=1;return null;})};return WG[n];}
function wearCut(g,h,id){if(WH[id])return WH[id];var ix=g.index,n=ix.count/3,b=atob(h[1]),o=[],i;if(n!==h[0])return g;for(i=0;i<n;i++)if(!(b.charCodeAt(i>>3)>>(i&7)&1))o.push(ix.getX(i*3),ix.getX(i*3+1),ix.getX(i*3+2));var c=new T.BufferGeometry();for(var k in g.attributes)c.setAttribute(k,g.attributes[k]);c.morphAttributes=g.morphAttributes;c.morphTargetsRelative=g.morphTargetsRelative;c.setIndex(o);return WH[id]=c;}
/* 날리는 천(12-24): 옷 모형에 적힌 뼈 사슬(ch: 머플러 끝, 옷자락)을 몸에 달고, 바람·중력·몸 충돌로 움직임. 바람은 진행 반대쪽(root +z), 오르내림(vy)도 반영 */
function flowOn(me,b,x){var bs=b.skeleton.bones.slice(),iv=b.skeleton.boneInverses.slice(),F={c:[],o:[],l:x.ln||[],m:[],t:me.t},v=function(p,i){return new T.Vector3(p[0],p[1],p[2]).applyMatrix4(iv[i]);},use=function(i){var k=F.m.findIndex(function(a){return a.b===bs[i];});if(k<0){k=F.m.length;F.m.push({b:bs[i],m:new T.Matrix4()});}return F.m[k].m;};
  x.ch.forEach(function(h){var pi=x.bones.indexOf(h.p),wi=iv[pi].clone().invert(),pr=bs[pi],pv=iv[pi],B=[],i;for(i=0;i<h.q.length-1;i++){var o=new T.Bone(),w=wi.clone().setPosition(h.q[i][0],h.q[i][1],h.q[i][2]);pv.clone().multiply(w).decompose(o.position,o.quaternion,o.scale);pr.add(o);B.push(o);bs.push(o);pr=o;pv=w.invert();iv.push(pv);}
    F.c.push({m:use(pi),q:h.q.map(function(p){return v(p,pi);}),B:B,k:h.k||0,d:h.d||2.2,f:h.f==null?1:h.f,w:h.w||0,g:0,s:h.s||0,R:h.q.map(function(){return new T.Vector3();}),P:null,V:h.q.map(function(){return new T.Vector3();})});});
  (x.co||[]).forEach(function(c){var i=x.bones.indexOf(c[0]),j=x.bones.indexOf(c[2]);F.o.push({a:v(c[1],i),b:v(c[3],j),ma:use(i),mb:use(j),r:c[4],A:new T.Vector3(),B:new T.Vector3()});});me.fl=F;return new T.Skeleton(bs,iv);}
function flowOff(me){if(me.fl)me.fl.c.forEach(function(c){if(c.B[0].parent)c.B[0].parent.remove(c.B[0]);});me.fl=null;}
var _f=null;
Rider.prototype.flow=function(st){var F=this.fl;if(!_f)_f={a:new T.Vector3(),b:new T.Vector3(),o:new T.Vector3(),w:new T.Vector3(),q:new T.Quaternion(),p:new T.Quaternion(),c:new T.Quaternion(),i:new T.Quaternion(),s:new T.Vector3(),t:new T.Vector3()};
  var me=this,dt=Math.min(.05,this.fd||.016),n=Math.max(1,Math.ceil(dt/.018)),h=dt/n,z=_f,k,i,j,s,calm=st.pod||st.idle,v=calm?.7:Math.min(15,st.v||0)*.85+.5,vy=calm?0:Math.max(-9,Math.min(9,st.vy||0))*.6,C=F.c;
  F.m.forEach(function(e){var o=e.b;e.m.identity();while(o&&o!==me.root){o.updateMatrix();e.m.premultiply(o.matrix);o=o.parent;}});
  C.forEach(function(c){for(i=0;i<c.q.length;i++)c.R[i].copy(c.q[i]).applyMatrix4(c.m);if(!c.P||c.P[0].distanceTo(c.R[0])>.9){c.P=c.R.map(function(p){return p.clone();});c.V.forEach(function(p){p.set(0,0,0);});}});
  F.o.forEach(function(o){o.A.copy(o.a).applyMatrix4(o.ma);o.B.copy(o.b).applyMatrix4(o.mb).sub(o.A);o.L=o.B.lengthSq()||1e-6;});
  for(s=0;s<n;s++){F.t+=h;
    for(k=0;k<C.length;k++){var c=C[k],P=c.P,e=1/(1+h*c.d);c.P0=P.map(function(p){return p.clone();});P[0].copy(c.R[0]);
      for(i=1;i<P.length;i++){var u=F.t*(calm?2.2:8+v*.35)-i*1.15+k*2.1,m=v*.3*c.f*Math.min(1,i/2);z.w.set(Math.sin(u)*m+Math.sin(u*.43+k)*m*.6,-vy+Math.sin(u*.8+1.3)*m*.8,calm?0:v);c.V[i].addScaledVector(z.w,h*c.d);c.V[i].y-=h*7;c.V[i].multiplyScalar(e);P[i].addScaledVector(c.V[i],h);var K=c.k*(c.s?Math.pow(c.s,i-1):1)+(calm?5:v<5?2:0);if(K)P[i].lerp(c.R[i],Math.min(1,K*h));}}
    for(j=0;j<7;j++){F.l.forEach(function(l){var a=C[l[0]],b=C[l[2]],p=a.P[l[1]],q=b.P[l[3]],r=a.R[l[1]].distanceTo(b.R[l[3]]);z.a.copy(q).sub(p);var d=z.a.length()||1e-6,g=(d-r)/d*.5;if(l[1])p.addScaledVector(z.a,l[3]?g:g*2);if(l[3])q.addScaledVector(z.a,l[1]?-g:-g*2);});
      for(k=0;k<C.length;k++){c=C[k];P=c.P;for(i=1;i<P.length;i++){z.a.copy(P[i]).sub(P[i-1]);var d=z.a.length()||1e-6,g=(d-c.R[i].distanceTo(c.R[i-1]))/d;if(i>1){P[i].addScaledVector(z.a,-g*.5);P[i-1].addScaledVector(z.a,g*.5);}else P[i].addScaledVector(z.a,-g);if(i>1){z.a.copy(P[i]).sub(P[i-2]);d=z.a.length()||1e-6;g=c.R[i].distanceTo(c.R[i-2])*.8;if(d<g){g=(g-d)/d;P[i].addScaledVector(z.a,g*.5);if(i>2)P[i-2].addScaledVector(z.a,-g*.5);}}if(j>3)me.hit(F,P[i]);}}}
    for(k=0;k<C.length;k++){c=C[k];for(i=1;i<c.P.length;i++){c.V[i].copy(c.P[i]).sub(c.P0[i]).divideScalar(h);var L=c.V[i].length();if(L>14)c.V[i].multiplyScalar(14/L);}
      for(i=1;i<c.P.length;i++){z.a.copy(c.P[i]).sub(c.P[i-1]);c.P[i].copy(c.P[i-1]).addScaledVector(z.a,c.R[i].distanceTo(c.R[i-1])/(z.a.length()||1e-6));}}}
  C.forEach(function(c){c.m.decompose(z.t,z.c,z.s);z.p.copy(z.c);for(i=0;i<c.B.length;i++){z.a.copy(c.R[i+1]).sub(c.R[i]).normalize();z.b.copy(c.P[i+1]).sub(c.P[i]).normalize();z.q.setFromUnitVectors(z.a,z.b).multiply(z.c);
      if(c.w){z.w.set(1,0,0).applyQuaternion(z.q);z.o.set(0,1,0).addScaledVector(z.b,-z.b.y);var U=z.o.length();if(U>.08){z.o.divideScalar(U);var e=z.w.dot(z.o);if(!c.g||e*c.g<-.35)c.g=e<0?-1:1;z.s.copy(z.w).cross(z.o);z.i.setFromAxisAngle(z.b,Math.atan2(z.s.dot(z.b)*c.g,e*c.g)*U*c.w*Math.min(1,(i+1)/3));z.q.premultiply(z.i);}}
      c.B[i].quaternion.copy(z.i.copy(z.p).invert()).multiply(z.q);z.p.copy(z.q);}});};
Rider.prototype.hit=function(F,p){var z=_f,g,o,y,D;for(g=0;g<F.o.length;g++){o=F.o[g];z.a.copy(p).sub(o.A);y=Math.max(0,Math.min(1,z.a.dot(o.B)/o.L));z.a.addScaledVector(o.B,-y);D=z.a.length();if(D<o.r&&D>1e-5)p.addScaledVector(z.a,(o.r-D)/D);}};
function wearOff(me){flowOff(me);(me.wp||[]).forEach(function(a){if(a[0].parent)a[0].geometry=a[1];});(me.wm||[]).forEach(function(q){if(q.parent)q.parent.remove(q);me.tint=me.tint.filter(function(t){return t[0]!==q.material;});q.material.dispose();});me.wp=[];me.wm=null;}
function wearOn(me,k){me._lt=null;var id=me.ch+"-"+k,src=WG[id].m,x=src.userData,b=null;me.sk.traverse(function(q){if(q.isSkinnedMesh&&q.name!=="outline"&&!b&&!q.morphTargetInfluences)b=q;});
  if(!b||!x.bones||x.bones.some(function(n,i){return !b.skeleton.bones[i]||b.skeleton.bones[i].name!==n;}))return;
  var m=new T.SkinnedMesh(src.geometry,chrMat(src.material,me.U,me));m.skeleton=x.ch?flowOn(me,b,x):b.skeleton;m.bindMatrix.copy(b.bindMatrix);m.bindMatrixInverse.copy(b.bindMatrixInverse);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;b.parent.add(m);me.wm=[m];var ol=outline(m,me.U,me);if(ol){b.parent.add(ol);me.wm.push(ol);}
  me.wp=[];var all=[];me.sk.traverse(function(q){all.push(q);});all.forEach(function(q){if(!q.isSkinnedMesh||me.wm.indexOf(q)>=0||q.name==="outline")return;var f=q.morphTargetInfluences,h=f?q.material.name==="fur"&&x.hf:x.hide[q.material.name],g=q.geometry;if(!h||f&&h[0]!==g.index.count/3)return;var c=wearCut(g,h,id+q.material.name+(f?"f":""));all.forEach(function(w){if(w.isSkinnedMesh&&w.geometry===g){me.wp.push([w,g]);w.geometry=c;}});});}
function chrMat(m,U,R,Q){var c=m.clone(),n=m.name;c.name=n;c.envMapIntensity=.7;R.tint.push([c,n]);
  c.onBeforeCompile=function(s){s.uniforms.ghost=U.ghost;s.fragmentShader="uniform float ghost;\n"+s.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\nif(ghost>0.){vec2 g=mod(floor(gl_FragCoord.xy),2.);if(g.x==g.y&&ghost>.4)discard;}");toon(s,n);if(Q)s2mat(s,n,Q,R);};if(Q){var bk=Q.skeleton.bones.map(function(b){return b.name;}).join();c.customProgramCacheKey=function(){return 's2'+n+bk;};}return c;}
/* 캐릭터만 카툰(12-23): 해 빛을 밝은 면/그늘 면 두 단계로 나누고 반짝임을 줄임. 배경 재질은 그대로 */
var TOON={on:!/[?&]notoon/.test(location.search),th:.3,sm:.035,lit:.92,sh:.1,spec:.25,ow:.006,oc:"#2a2f45"};
function toon(s,n){if(!TOON.on)return;var th=n==='fur'?.261:n==='eye'||n==='nose'?.13:.241,sm=n==='eye'||n==='nose'?.03:.012,sh=n==='eye'||n==='nose'?.55:TOON.sh;   /* 재질마다 그늘 경계: 털·옷은 또렷하게, 눈·코는 그늘을 옅게 */
  s.fragmentShader=s.fragmentShader.replace("vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;",
    "vec3 tnD=reflectedLight.directDiffuse;\n#if NUM_DIR_LIGHTS > 0\n{vec3 tnL=directionalLights[0].color*diffuseColor.rgb*RECIPROCAL_PI;float tnK=dot(tnD,vec3(.3,.59,.11))/max(dot(tnL,vec3(.3,.59,.11)),1e-4);tnD=tnL*mix("+sh.toFixed(3)+","+TOON.lit.toFixed(3)+","+(n==='fur'?".5*smoothstep("+(th-.11).toFixed(3)+","+(th-.05).toFixed(3)+",tnK)+.5*smoothstep("+(th+.03).toFixed(3)+","+(th+.09).toFixed(3)+",tnK)":"smoothstep("+(th-sm).toFixed(3)+","+(th+sm).toFixed(3)+",tnK)")+");}\n#endif\n"+(n==='fur'?"tnD+=diffuseColor.rgb*pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6)*.2;\n":"")+"vec3 totalDiffuse = tnD + reflectedLight.indirectDiffuse;")   /* 털은 밝음·중간·그늘 세 단계 + 가장자리 옅은 빛으로 둥근 느낌(너무 평면처럼 보이지 않게) */
   .replace("vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;","vec3 totalSpecular = (reflectedLight.directSpecular + reflectedLight.indirectSpecular)*"+TOON.spec.toFixed(3)+";");}
/* 외곽선: 같은 뼈대·같은 모양을 뒤집어 살짝 부풀려 한 번 더 그림(저사양에서는 생략) */
function outline(c,U,R){if(!TOON.on||(window.G3GPU&&G3GPU.soft))return null;var mn=c.material&&c.material.name;if(mn==="eye"||mn==="nose"||c.material.transparent||c.material.alphaTest>0)return null;   /* 눈·코·눈썹 판에는 외곽선을 두르지 않음(어두운 네모로 보임) */
  var OLM=new T.MeshBasicMaterial({color:TOON.oc,side:T.BackSide});R.tint.push([OLM,"ol"]);OLM.onBeforeCompile=function(s){s.uniforms.ghost=U.ghost;s.uniforms.hY=OLM.userData.hY;s.vertexShader="uniform float hY;\n"+s.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nif(position.y>hY){vec4 hb=projectionMatrix*(mvPosition-vec4(0.,0.,.07,0.));gl_Position.z=hb.z/hb.w*gl_Position.w;}");s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ntransformed+=normalize(objectNormal)*"+TOON.ow.toFixed(4)+";");s.fragmentShader="uniform float ghost;\n"+s.fragmentShader.replace("#include <dithering_fragment>","#include <dithering_fragment>\nif(ghost>0.)discard;");};
  var hi=c.skeleton.bones.findIndex(function(b){return b.name==="head";}),hY={value:hi<0?99:c.skeleton.boneInverses[hi].clone().invert().elements[13]-.02};OLM.userData.hY=hY;
  var o=new T.SkinnedMesh(c.geometry,OLM);o.skeleton=c.skeleton;o.bindMatrix.copy(c.bindMatrix);o.bindMatrixInverse.copy(c.bindMatrixInverse);o.frustumCulled=false;o.name="outline";
  if(c.morphTargetInfluences){o.morphTargetInfluences=c.morphTargetInfluences;o.morphTargetDictionary=c.morphTargetDictionary;}
  return o;}
/* 가벼운 그림: 멀리 있는 보더는 외곽선(far1)과 그림자(far2, 그림자 네모 밖)를 그리지 않음 */
function light(v,far1,far2){var k=(far1?1:0)+(far2?2:0);if(v._lt===k)return;v._lt=k;v.root.traverse(function(q){if(q.name==="outline")q.visible=!far1;else if(q.isMesh){if(q.userData.cs==null)q.userData.cs=q.castShadow;q.castShadow=q.userData.cs&&!far2;}});}
/* 옷·털 재질: 부위 번호(색의 네 번째 칸)로 색과 무늬를 고름 */
function mat(U){
  var m=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:0});
  m.onBeforeCompile=function(s){
    Object.assign(s.uniforms,U);
    s.vertexShader="varying vec3 vR;varying float vSl;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvR=position*2.;vSl=color.a*255./36.;");
    s.fragmentShader="varying vec3 vR;varying float vSl;uniform vec3 cA,cB,pA,pB,gA,tA,rimC;uniform float pat,ghost;\n"+EM+"\n"+s.fragmentShader
     .replace("#include <color_fragment>",`diffuseColor.rgb*=vColor.rgb;float sl=floor(vSl+.5);vec3 p=vR;float ang=atan(p.x,p.z);
      if(sl==1.){float k=0.;vec2 q=vec2(abs(p.x)>.17?dot(p.xy,vec2(.7*sign(p.x),-.7)):ang*.17,p.y);
        if(pat<.5)k=smoothstep(.955,.962,p.y+.03*cos(ang*2.));else if(pat<1.5)k=step(.5,fract(p.y*10.5));
        else if(pat<2.5){float a=step(.55,fract(q.x*9.)),b=step(.55,fract(p.y*9.));k=a*b*.95+(a+b)*.42*(1.-a*b);}
        else if(pat<3.5){vec2 g=vec2(q.x,p.y)*13.;vec2 c=fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5;float a=atan(c.y,c.x),r=length(c);k=smoothstep(.03,0.,r-.2-.12*cos(a*6.));k=max(k,step(abs(p.y-.67),.012));}
        else if(pat<4.5)k=smoothstep(1.02,.62,p.y+n_(q*7.)*.06);else if(pat<5.5)k=smoothstep(.5,.54,n_(q*13.)*.65+n_(q*27.+4.)*.35);
        else if(pat<6.5)k=smoothstep(.09,.082,abs(p.y-.84-p.x*.45))-smoothstep(.02,.012,abs(p.y-.84-p.x*.45));
        else{vec2 g=vec2(q.x,p.y)*20.,i=floor(g);vec2 c=fract(g)-.5-(vec2(h_(i),h_(i+7.))-.5)*.6;k=smoothstep(.13*h_(i+3.)+.03,0.,length(c))*step(.45,h_(i+9.));}
        diffuseColor.rgb*=mix(cA,cB,clamp(k,0.,1.));if(p.z>.05&&abs(p.x)<.0065)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75),.7);}
      else if(sl==2.){diffuseColor.rgb*=mix(pA,pB,max(smoothstep(.055,.05,abs(p.y-.36)),smoothstep(.012,.0,abs(abs(ang)-1.57)-.2)));}
      else if(sl==3.)diffuseColor.rgb*=mix(gA,gA*.6+.25,step(.17,p.y)*step(p.y,.2));else if(sl==4.)diffuseColor.rgb*=p.y<.8?mix(cA*.55,cB,.35):tA;
      if(sl==0.||sl==4.&&p.y>.8){float f=n_(vR.xy*vec2(150.,60.)+vR.z*90.)*.6+n_(vR.zy*vec2(210.,90.)+3.)*.4;diffuseColor.rgb*=.86+.24*f;}`)
     .replace("#include <roughnessmap_fragment>","float roughnessFactor=sl==5.?.06:sl==6.?.42:sl==3.?.55:sl==0.||sl==4.?.95:.72;")
     .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
      {float a=sl==0.||sl==4.?.34:sl==1.||sl==2.?.07:0.;if(a>0.){vec3 w=vR*(sl==0.||sl==4.?vec3(120.,46.,120.):vec3(420.));vec2 e=vec2(n_(w.xy+w.z)-.5,n_(w.zy+9.+w.x)-.5);normal=normalize(normal+vec3(e,0.)*a);}}`)
     .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
      {float r=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=rimC*r*(sl==0.||sl==4.?.55:.22);}`)
     .replace("#include <dithering_fragment>","#include <dithering_fragment>\nif(ghost>0.){vec2 g=mod(floor(gl_FragCoord.xy),2.);if(g.x==g.y&&ghost>.4)discard;}");
  };return m;
}
var DT={};
function deckTex(k,nw){   /* 보드 윗면·바닥 그림(코드로 그림) */
  k=DECK[k]?k:"classic";var dk=(nw?"2":"")+k;if(DT[dk])return DT[dk];var d=DECK[k],c=document.createElement("canvas"),i,j;c.width=1024;c.height=192;var x=c.getContext("2d"),W=1024,H=192,R=window.BDMAP.rng(77);
  x.fillStyle=d[1];x.fillRect(0,0,W,H);var a=d[2],b=d[3],p=d[4];
  if(nw)deck2(x,k,W,H,R);
  else if(p==="peak"){[[b,.62,1.5],[a,.86,1]].forEach(function(l,q){x.fillStyle=l[0];x.beginPath();x.moveTo(0,H);for(i=0;i<=16;i++)x.lineTo(i*64,H*(l[1]-(i%2?0:.42+.12*Math.sin(i*2+q))));x.lineTo(W,H);x.fill();});x.fillStyle=a;x.beginPath();x.arc(820,52,30,0,7);x.fill();}
  else if(p==="wave"){for(j=0;j<5;j++){x.strokeStyle=j%2?a:b;x.lineWidth=16;x.beginPath();for(i=0;i<=W;i+=8)x.lineTo(i,30+j*34+Math.sin(i*.021+j*.9)*16);x.stroke();}}
  else if(p==="check"){for(i=0;i<32;i++)for(j=0;j<6;j++)if((i+j)%2){x.fillStyle=a;x.fillRect(i*32,j*32,32,32);}x.fillStyle=b;x.fillRect(0,84,W,24);}
  else if(p==="leaf"){for(i=0;i<26;i++){x.save();x.translate(R()*W,R()*H);x.rotate(R()*6);x.scale(1.5,1.5);x.fillStyle=i%3?a:b;x.beginPath();for(j=0;j<11;j++){var t=j/10*Math.PI*2,r=j%2?9:22;x.lineTo(Math.sin(t)*r,-Math.cos(t)*r);}x.fill();x.fillRect(-1.5,0,3,30);x.restore();}}
  else if(p==="aurora"){for(j=0;j<3;j++){for(i=0;i<W;i+=3){var y=60+Math.sin(i*.009+j*2)*38,g=x.createLinearGradient(0,y-10,0,y+90);g.addColorStop(0,j%2?b:a);g.addColorStop(1,"rgba(0,0,0,0)");x.globalAlpha=.5;x.fillStyle=g;x.fillRect(i,y-10,3,100);}}x.globalAlpha=1;x.fillStyle="#fff";for(i=0;i<50;i++)x.fillRect(R()*W,R()*H,2.5,2.5);}
  else if(p==="moon"){x.fillStyle=a;x.beginPath();x.arc(512,96,70,0,7);x.fill();x.fillStyle=d[1];x.beginPath();x.arc(512,120,26,0,7);x.arc(500,82,18,0,7);x.fill();x.save();x.translate(500,58);[-.25,.12].forEach(function(r){x.save();x.rotate(r);x.beginPath();x.ellipse(0,-14,6,22,0,0,7);x.fill();x.restore();});x.restore();x.fillStyle=b;for(i=0;i<46;i++){x.beginPath();x.arc(R()*W,R()*H,1+R()*4,0,7);x.fill();}}
  else if(p==="fire"){[[a,1],[b,.6]].forEach(function(l,q){x.fillStyle=l[0];x.beginPath();x.moveTo(0,0);x.lineTo(0,H);for(i=0;i<=8;i++){var yy=H-i*24;x.quadraticCurveTo(240+q*20,yy+6,i%2?520*l[1]+R()*90:330*l[1],yy-12);x.lineTo(180*l[1],yy-20);}x.fill();});}
  else{for(i=0;i<9;i++){x.save();x.translate(60+i*115,96+(i%2?34:-34));x.strokeStyle=i%2?a:b;x.lineWidth=7;for(j=0;j<6;j++){x.rotate(Math.PI/3);x.beginPath();x.moveTo(0,0);x.lineTo(0,-50);x.moveTo(0,-28);x.lineTo(14,-42);x.moveTo(0,-28);x.lineTo(-14,-42);x.stroke();}x.restore();}}
  var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return DT[dk]=t;
}
var BG=null;
function boardGeo(){   /* 앞뒤 코가 올라간 판. 두께 있음 */
  if(BG)return BG;var L=.80,W=.142,n=44,m=8,v=[],uv=[],ix=[],i,j,s;
  function pt(q,r,top){var x=q*L,e=Math.min(1,(1-Math.abs(q))/.17),w=W*(e<1?Math.sqrt(1-(1-e)*(1-e)):1)*(1-.1*Math.pow(1-Math.abs(q),2)),u=Math.max(0,(Math.abs(q)-.72)/.28),y=.012+.105*u*u;return [x,y+(top?.0145:0)+(top?-.004*Math.pow(Math.abs(r),6):0),r*w];}
  for(s=0;s<2;s++)for(i=0;i<=n;i++)for(j=0;j<=m;j++){var q=i/n*2-1,r=j/m*2-1;q=Math.sign(q)*(1-Math.pow(1-Math.abs(q),1.25));v.push.apply(v,pt(q,r,s===0));uv.push(q*.5+.5,s===0?r*.5+.5:.5-r*.5);}
  var K=(n+1)*(m+1);for(s=0;s<2;s++)for(i=0;i<n;i++)for(j=0;j<m;j++){var a=s*K+i*(m+1)+j,b=a+m+1;if(s===0)ix.push(a,a+1,b,b,a+1,b+1);else ix.push(a,b,a+1,b,b+1,a+1);}
  for(i=0;i<n;i++)[0,m].forEach(function(j){var a=i*(m+1)+j,b=a+m+1,c=a+K,d=b+K;if(j)ix.push(a,c,b,b,c,d);else ix.push(a,b,c,b,d,c);});
  BG=new T.BufferGeometry();BG.setAttribute("position",new T.Float32BufferAttribute(v,3));BG.setAttribute("uv",new T.Float32BufferAttribute(uv,2));BG.setIndex(ix);BG.computeVertexNormals();return BG;
}
function std(c,r,o){return new T.MeshStandardMaterial(Object.assign({color:c,roughness:r==null?.6:r},o||{}));}
/* 모자·고글: 머리 뼈에 붙임. 머리 가운데는 뼈에서 (0,.265,.01), 반지름 약 .25 */
function hat(k,hd){
  var g=new T.Group(),m,c=HAT[k]?HAT[k][1]:"#fff",i;g.position.set(0,.265,.01);g.scale.setScalar(hd);
  function add(ge,mt,x,y,z,rx,rz,s){var o=new T.Mesh(ge,mt);o.position.set(x||0,y||0,z||0);o.rotation.set(rx||0,0,rz||0);if(s)o.scale.set(s[0],s[1],s[2]);o.castShadow=true;g.add(o);return o;}
  function goggles(y,tilt,lens){var q=new T.Group();q.position.y=y;q.rotation.x=tilt;var R=.224,a=1.0,ge=new T.CylinderGeometry(R+.016,R+.012,.088,28,1,true,-a/1.15,a*2/1.15),fr=new T.Mesh(ge,std("#2b3040",.5,{side:T.DoubleSide}));q.add(fr);
    var ln=new T.Mesh(new T.CylinderGeometry(R+.0205,R+.017,.066,28,1,true,-a/1.3,a*2/1.3),std(lens,.12,{metalness:.35,envMapIntensity:1.3}));q.add(ln);var st=new T.Mesh(new T.CylinderGeometry(R+.004,R+.004,.034,40,1,true),std("#3a4157",.8,{side:T.DoubleSide}));q.add(st);g.add(q);}
  if(k==="goggle")goggles(.125,-.34,c);
  else if(k==="beanie"){m=std(c,.95);add(new T.SphereGeometry(.262,30,14,0,6.3,0,1.32),m,0,.035,-.02,-.16,0,[1.0,.98,.96]);add(new T.TorusGeometry(.248,.034,10,40),std("#f7e9d2",.95),0,.092,-.035,Math.PI/2-.16,0,[1,.96,1]);add(new T.IcosahedronGeometry(.062,2),std("#f7e9d2",1),0,.325,-.06);}
  else if(k==="muff"){m=std(c,1);add(new T.TorusGeometry(.262,.015,8,30,Math.PI),std("#3a4157",.6),0,.0,-.02);[-1,1].forEach(function(s){add(new T.SphereGeometry(.082,20,14),m,s*.258,-.01,-.02,0,0,[.62,1,1]);});}
  else if(k==="cap"){m=std(c,.9);var f=std("#f3e6d0",1);add(new T.SphereGeometry(.26,28,14,0,6.3,0,1.35),m,0,.03,-.02,-.14);add(new T.SphereGeometry(.1,16,12),f,0,.15,.19,0,0,[1.75,.75,.42]);[-1,1].forEach(function(s){add(new T.SphereGeometry(.1,16,12),f,s*.245,-.04,-.03,0,s*.12,[.42,1.35,.8]);});}
  else if(k==="helmet"){m=std(c,.22,{metalness:.1});add(new T.SphereGeometry(.272,32,16,0,6.3,0,1.42),m,0,.03,-.025,-.2);add(new T.TorusGeometry(.268,.014,8,40),std("#22304a",.6),0,.07,-.035,Math.PI/2-.2);goggles(.125,-.34,"#7fd0ff");}
  else if(k==="flower"){for(i=0;i<12;i++){var t=i/12*6.283,r=.232;m=std(["#ffffff","#bfe6ff","#ffd3e2"][i%3],.7);for(var p=0;p<5;p++){var w=p/5*6.283;add(new T.SphereGeometry(.021,8,6),m,Math.sin(t)*r+Math.cos(t)*Math.cos(w)*.026,.165+Math.sin(w)*.026,Math.cos(t)*r-.02-Math.sin(t)*Math.cos(w)*.026);}add(new T.SphereGeometry(.014,8,6),std("#ffd166",.6),Math.sin(t)*(r+.016),.165,Math.cos(t)*(r+.016)-.02);}}
  else if(k==="crown"){m=std(c,.12,{metalness:.15,transparent:true,opacity:.9,emissive:"#3a8fb8",emissiveIntensity:.25});for(i=0;i<9;i++){var u=i/9*6.283;add(new T.ConeGeometry(.034,i%2?.12:.2,6),m,Math.sin(u)*.185,.235,Math.cos(u)*.185-.02,Math.cos(u)*.16,-Math.sin(u)*.16);}add(new T.TorusGeometry(.188,.02,8,32),m,0,.165,-.02,Math.PI/2);}
  return g;
}
/* 블렌더 모델의 머리에 모자를 맞춤: [옆 배율, 높이 배율, 앞뒤 배율, 높이, 앞뒤] (머리 뼈 기준). 모델에서 머리 둘레를 재서 정함 */
var HC={fox:[1.36,1.15,1.12,.19,.125],bear:[1.17,1.1,1.17,.185,.055],rabbit:[1,.95,1,.195,.072],panda:[1.5,1.27,1.32,.215,.012],leopard:[1.35,1.15,1.09,.19,.07],husky:[1.24,1.13,1.19,.2,.052]};
var HD={fox:1,bear:1.06,rabbit:.98,panda:1.05,leopard:1,husky:1};
var FX=[.245,-.245];   /* 발 자리(앞, 뒤) */

function Rider(ch,o){
  var me=this;this.root=new T.Group();this.turn=new T.Group();this.body=new T.Group();this.root.add(this.turn);this.turn.add(this.body);this.body.rotation.y=Math.PI/2;
  this.U={cA:{value:new T.Color()},cB:{value:new T.Color()},pA:{value:new T.Color()},pB:{value:new T.Color()},gA:{value:new T.Color()},tA:{value:new T.Color()},rimC:{value:new T.Color("#9cc4ee")},pat:{value:0},ghost:{value:0}};
  this.s2={B:{value:new T.Color()},C:{value:new T.Color()},P:{value:0},T:{value:0}};this.mt=mat(this.U);this.deck=new T.Group();this.dk=new T.Mesh(boardGeo(),std("#ffffff",.32,{envMapIntensity:.8}));this.dk.castShadow=true;this.deck.add(this.dk);
  var bm=std("#2b2f3d",.7);FX.forEach(function(x,i){var b=new T.Mesh(new T.BoxGeometry(.115,.022,.235),bm);b.position.set(0,.036,0);b.rotation.y=i?-.12:.16;var h=new T.Mesh(new T.CylinderGeometry(.082,.07,.13,16,1,true,Math.PI*.62,Math.PI*.76),std("#3b4154",.6,{side:T.DoubleSide}));h.position.set(0,.1,-.045);b.castShadow=h.castShadow=true;var bg=new T.Group();bg.position.x=x;bg.add(b,h);me.deck.add(bg);(me.bd=me.bd||[]).push(bg);[.055,.13].forEach(function(y,q){var s=new T.Mesh(new T.TorusGeometry(.078,.011,6,14,Math.PI),std("#e8ebf2",.5));s.position.set(0,y-.005,q?-.0:.075);s.rotation.set(q?-.9:-.25,0,0);s.scale.y=q?.75:.7;bg.add(s);});});
  this.body.add(this.deck);this.sm={};this.t=Math.random()*9;this.tail=[0,0];this.tv=[0,0];this.ear=0;this.ev=0;this.pR=0;this.set(ch,o||{});
}
Rider.prototype.set=function(ch,o){
  o=o||{};ch=CH[ch]?ch:"fox";var me=this;
  if(this.ch!==ch){
    if(this.sk){this.body.remove(this.sk);this.sk.traverse(function(q){if(q.skeleton)q.skeleton.dispose();});}(this.tint||[]).forEach(function(a){a[0].dispose();});this.tint=[];this.chr=!!GC[ch];
    var src=GL[ch].scene,map=new Map(),cl=src.clone(true);   /* 뼈대까지 복사 */
    (function par(a,b){map.set(a,b);for(var i=0;i<a.children.length;i++)par(a.children[i],b.children[i]);})(src,cl);
    this.b={};this.r={};this.mm=[];this.fc={};this.wb=[];cl.traverse(function(q){if(q.isBone){me.b[q.name]=q;me.r[q.name]=q.position.clone();if(q.name.indexOf("w_")===0){var m=/^w_([a-z]+?)([LR]?)(\d*)$/.exec(q.name)||[0,"x","",""];me.wb.push({b:q,q:q.quaternion.clone(),k:m[1],d:+(m[3]||1),ph:me.wb.length*1.7+(m[2]==="R"?.9:0)});}}});
    src.traverse(function(q){if(q.isSkinnedMesh){var c=map.get(q);c.skeleton=new T.Skeleton(q.skeleton.bones.map(function(b){return map.get(b);}),q.skeleton.boneInverses);c.bindMatrix.copy(q.bindMatrix);c.bindMatrixInverse.copy(q.bindMatrixInverse);c.material=me.chr?chrMat(q.material,me.U,me,C2[ch]&&(q.material.name==='coat'||q.material.name==='pants')?q:null):me.mt;c.castShadow=true;c.receiveShadow=true;c.frustumCulled=false;me.mesh=c;if(c.morphTargetDictionary)me.mm.push(c);if(me.chr){var ol=outline(c,me.U,me);if(ol)c.parent.add(ol);}}});
    this.p2=this.chr&&C2[ch]&&P2[ch]||null;var bz=this.p2&&B2[ch]||[1,1,1];this.bd.forEach(function(g){g.scale.set(bz[0],bz[1],bz[2]);});
    this.sk=cl;this.body.add(cl);this.ch=ch;this.hk=null;
    this.len={th:this.r.shiL.length(),sh:this.r.fooL.length(),ua:this.r.farL.length(),fa:this.r.hanL.length()};
  }
  var s=SUIT[o.suit]||SUIT.classic,U=this.U;U.cA.value.set(s[1]);U.cB.value.set(s[2]);U.pat.value=s[3];U.pA.value.set(s[4]);U.pB.value.set(s[5]);U.gA.value.set(s[6]);U.tA.value.set(s[7]);
  var hc=s===SUIT.classic&&this.chr&&CHC[ch];if(hc){U.cA.value.set(hc[0]);U.pA.value.set(hc[1]);U.gA.value.set(hc[2]);U.tA.value.set(hc[3]);}   /* 기본 옷은 동물마다 제 색 */
  var z=this.chr&&C2[ch]&&S2[o.suit],w=this.s2;w.P.value=z?z[3]:0;if(z){U.cA.value.set(z[0]);w.B.value.set(z[1]);w.C.value.set(z[2]);w.T.value=z[5]?1:0;U.pA.value.set(z[4]);U.gA.value.set(z[6]);U.tA.value.set(z[7]);if(ch==='bear'||ch==='panda')U.tA.value.lerp(new T.Color('#6e6a68'),.6);}   /* 뭉치·단풍은 포인트 색 자리가 넓어 차분하게 */
  var y=this.chr&&C2[ch]&&SUIT3[o.suit];if(y){U.cA.value.set(y[1]);U.pA.value.set(y[2]);U.gA.value.set(y[3]);U.tA.value.set(ch==='bear'||ch==='panda'?y[1]:ch==='rabbit'||ch==='leopard'?'#6b6a6c':y[4]);}
  (this.tint||[]).forEach(function(a){var n=a[1];if(n==="coat")a[0].color.copy(U.cA.value);else if(n==="pants")a[0].color.copy(U.pA.value);else if(n==="gear")a[0].color.copy(U.gA.value);else if(n==="trim")a[0].color.copy(U.tA.value);});
  if(me.wk!==ch+"-"+o.suit||me.ws!==this.sk){wearOff(this);this.wk=ch+"-"+o.suit;this.ws=this.sk;var wg=wearGLB(ch,o.suit),wn=this.wk,wb=this.sk;if(wg){if(wg.g)wearOn(this,o.suit);else wg.p.then(function(g){if(g&&me.wk===wn&&me.sk===wb&&!me.wm)wearOn(me,o.suit);});}}
  this.dk.material.map=deckTex(o.deck||"classic",this.chr&&C2[ch]);this.dk.material.needsUpdate=true;
  var h=o.hat||"goggle";if(C2[ch]&&!H2)h="none";   /* 새 머리에 맞춘 모자(hat2)가 올 때까지 새 모습은 맨머리 */
  if(this.hk!==h){if(this.hm)this.hm.parent&&this.hm.parent.remove(this.hm);this.hm=null;this.hk=h;
    var hg=h==="none"?null:hatGLB(ch,h),put=function(){if(me.hk!==h||me.ch!==ch)return;if(me.hm&&me.hm.parent)me.hm.parent.remove(me.hm);if(me.hs){me.hs.dispose();me.hs=null;}me.hm=hatMake(ch+"-"+h,h);me.b.head.add(me.hm);hatSkin(me);};
    if(hg&&hg.g)put();else{if(h!=="none"&&!(hg&&!hg.bad&&this.mm&&this.mm.length)){this.hm=hat(h,HD[ch]);if(this.chr&&HC[ch]){var hc=HC[ch];this.hm.scale.set(hc[0],hc[1],hc[2]);this.hm.position.set(0,hc[3],hc[4]);}this.b.head.add(this.hm);}if(hg&&!hg.bad)hg.p.then(function(g){if(g)put();});}
    var hv=h==="beanie"||h==="cap"||h==="helmet"||h==="crown"||h==="ballcap"||h==="bucket"?1:0;(this.mm||[]).forEach(function(m){var d=m.morphTargetDictionary;if(d.hat!=null)m.morphTargetInfluences[d.hat]=hv;});}
};
Rider.prototype.dispose=function(){if(this.root.parent)this.root.parent.remove(this.root);this.mt.dispose();(this.tint||[]).forEach(function(a){a[0].dispose();});if(this.sk)this.sk.traverse(function(q){if(q.skeleton)q.skeleton.dispose();});};

/* ── 두 마디 관절 ── a 시작점(부모 좌표), 목표 g, 굽는 쪽 p, 길이 l1 l2, 쉬는 방향 d1 d2(뼈 자리 벡터) */
var _a,_b,_c,_d,_q,_q2,_iv,_m;
function tmp(){if(_a)return;_a=new V3();_b=new V3();_c=new V3();_d=new V3();_q=new Qn();_q2=new Qn();_iv=new Qn();_m=new T.Matrix4();}
function limb(R,up,lo,end,g,pole,st){   /* g, pole: 몸(body) 좌표 */
  tmp();var B=R.b,p=B[up].parent;p.updateWorldMatrix(true,false);
  _m.copy(R.body.matrixWorld).invert().multiply(p.matrixWorld);_iv.setFromRotationMatrix(_m).invert();
  var a=R.r[up].clone().applyMatrix4(_m),l1=R.r[lo].length(),l2=R.r[end].length(),v=_a.copy(g).sub(a),d=v.length(),k=Math.max(1,Math.min(st||1,d/((l1+l2)*.995)));l1*=k;l2*=k;d=Math.min(d,(l1+l2)*.999);d=Math.max(d,Math.abs(l1-l2)+.01);v.normalize();
  var ca=(l1*l1+d*d-l2*l2)/(2*l1*d),h=l1*Math.sqrt(Math.max(0,1-ca*ca));_b.copy(pole).addScaledVector(v,-pole.dot(v)).normalize();
  _c.copy(a).addScaledVector(v,l1*ca).addScaledVector(_b,h);   /* 무릎·팔꿈치 */
  _d.copy(_c).sub(a).normalize().applyQuaternion(_iv);_q.setFromUnitVectors(R.r[lo].clone().normalize(),_d);B[up].quaternion.copy(_q);
  var e=_a.multiplyScalar(d).add(a).sub(_c).normalize().applyQuaternion(_iv).applyQuaternion(_q2.copy(_q).invert());B[lo].quaternion.setFromUnitVectors(R.r[end].clone().normalize(),e);
  B[lo].position.copy(R.r[lo]).multiplyScalar(k);B[end].position.copy(R.r[end]).multiplyScalar(k);
}
function mix(o,k,v,q){var a=o[k];o[k]=a==null?v:a+(v-a)*q;return o[k];}
/* 잡는 자리와 자세: h 손(0 앞손 1 뒷손) p 보드 위 자리 b 몸 숙임[앞, 옆] tw 보드 기울기[앞코 들림, 날 세움, 비틈] f 다리 접음[앞, 뒤] */
var GP=[null,
 {h:0,p:[.66,.09,.03],b:[.75,-.55],tw:[.42,0,.1],f:[1,.35],o:[-.5,.55,-.35]},
 {h:0,p:[.07,.03,.14],b:[1.05,.12],tw:[.05,.12,-.35],f:[1,1],o:[-.55,.45,-.4]},
 {h:0,p:[.12,.03,.13],b:[-.35,.25],tw:[.1,1.05,-.15],f:[1,1],o:[-.45,.75,-.3]},
 {h:0,p:[.04,.03,-.14],b:[.62,-.3],tw:[.0,-.42,.35],f:[1,1],o:[-.6,.35,.35]},
 {h:1,p:[-.04,.03,.14],b:[1.0,-.15],tw:[-.05,.2,.3],f:[1,1],o:[.6,.5,-.2]},
 {h:1,p:[-.66,.09,.02],b:[.7,.55],tw:[-.45,0,-.1],f:[.35,1],o:[.55,.6,.1]}];
/* st: {md, v, edge, skid, ch, up, air, gr, gt, sg, sp, fl, bal, crash(0~1), wob, brake, boost, idle, win} */
/* ───── 연기(12-24): 인사·승리 동작을 키프레임으로. 새 모습(C2)에서만 씀. 달리는 중 동작과 표에 없는 동작은 예전 방식 그대로 ─────
   키는 "보는 쪽에서 읽히는 값"으로 적고, 동물마다 다른 팔다리 길이는 limb() 이 맞춤. [초, 값…] 사이는 부드러운 곡선(머무는 자리에서 속도 0).
   hp 엉덩이 [옆,위,앞] m · hr 엉덩이 / sp 등 / ch 가슴 [숙임,돌림,기움]° · hd 고개(몸 기준, 윗몸이 움직여도 그대로 봄)
   aL aR 팔 [방향(0 앞, 90 옆), 높이(-90 아래, 90 위), 뻗음 0~1, 팔꿈치를 옆으로 0~100] · wL wR 손목 [손바닥 쪽 굽힘,좌우,비틂(-80 이면 든 손바닥이 앞을 봄)] · fL fR 발 [옆,위,앞,발끝 숙임]
   up 뛴 높이 m · fl 공중제비° · yw 몸 돌림° · tl 꼬리 [들기,옆] · er 귀 [뒤로,벌림,한쪽만] · ey 시선 [옆,위] · 나머지는 표정 모프 */
var DR=Math.PI/180,AB={hp:[0,0,0],hr:[0,0,0],sp:[0,0,0],ch:[0,0,0],hd:[0,0,0],aL:[52,-68,.93,0],aR:[52,-68,.93,0],wL:[0,0,0],wR:[0,0,0],fL:[0,0,0,0],fR:[0,0,0,0],up:[0],fl:[0],yw:[0],tl:[0,0],er:[0,0,0],ey:[0,0],kn:[0]};
/* 동물 성격: 빠르기, 크기, 꼬리·귀 세기. ae az: 든 팔을 낮추고 벌림(팔이 짧고 머리가 큰 단풍은 손이 귀를 가려서) */
var AS={fox:{v:1.04,m:.95,t:1},bear:{v:.86,m:.82,t:.6},rabbit:{v:1.08,m:.95,t:.7},panda:{v:1.1,m:1.06,t:1.15,ae:.70,az:10},leopard:{v:.94,m:.85,t:1.1,ae:.88},husky:{v:1.08,m:1.1,t:1.25}};
var ACT={
/* 빙글 점프: 도는 반대쪽으로 몸을 감으며 앉음 → 팔·어깨가 먼저 풀리며 뜀 → 팔을 가슴에 붙여 빠르게 두 바퀴 → 팔다리를 펴며 느려져 착지 → 어깨가 조금 더 돌아갔다 돌아옴 → 한 손 번쩍 */
spin:{T:6.4,air:[[.92,1.72,.62]],k:{
 yw:[[.86,0],[.98,30],[1.12,170],[1.46,590],[1.60,694],[1.74,720]],
 hp:[[0,-.01,-.006,0],[.2,.01,.018,0],[.62,-.03,-.155,-.045],[.76,-.03,-.15,-.045],[.92,0,.04,.01],[1.2,0,.015,0],[1.6,0,.01,0],[1.72,0,-.02,0],[1.9,.01,-.17,-.04],[2.06,.01,-.155,-.035],[2.42,-.045,.02,.01],[2.62,-.05,-.010,.01],[3.5,-.05,-.010,.01],[3.66,-.05,-.05,.01],[3.84,-.05,.004,.01],[4.8,-.05,-.010,.01],[5.5,-.01,-.006,0]],
 hr:[[0],[.2,-3,5,0],[.62,14,-24,0],[.76,13,-26,0],[.92,-5,8,0],[1.2,0,-14,0],[1.55,0,-8,0],[1.72,4,0,0],[1.9,15,14,0],[2.1,13,8,0],[2.45,-3,10,-6],[2.65,-2,12,-6],[4.8,-2,12,-6],[5.5]],
 sp:[[0,2,2,0],[.22,-4,6,0],[.64,17,-20,3],[.76,16,-22,3],[.90,-7,22,-2],[1.14,2,12,0],[1.55,0,6,0],[1.74,6,10,0],[1.93,19,16,0],[2.14,16,4,0],[2.5,-8,4,7],[2.7,-6,3,5],[3.66,-2,3,5],[3.86,-8,3,6],[4.8,-6,3,5],[5.5,2,0,0]],
 ch:[[0],[.24,-4,8,0],[.66,8,-24,3],[.76,8,-26,3],[.88,-6,30,-3],[1.12,6,16,0],[1.55,2,6,0],[1.76,4,16,0],[1.95,10,20,0],[2.18,8,-4,0],[2.54,-9,-4,4],[2.75,-7,-3,3],[3.66,-3,-3,3],[3.88,-9,-3,4],[4.8,-7,-3,3],[5.55]],
 hd:[[0,2,0,-2],[.18,-5,12,3],[.62,6,-22,2],[.74,2,10,0],[.88,-8,44,0],[1.12,4,18,0],[1.5,2,10,0],[1.72,8,4,0],[1.92,18,0,0],[2.1,14,0,0],[2.24,0,0,3],[2.56,-11,4,-9],[2.8,-6,4,-11],[3.62,3,4,-10],[3.86,-9,4,-12],[4.8,-5,4,-10],[5.5,2,0,-2]],
 aL:[[0,50,-68,.93,0],[.2,62,-30,.92,0],[.62,-22,-26,.86,0],[.76,-26,-24,.88,0],[.92,96,14,1,0],[1.04,60,10,.8,20],[1.14,-6,-14,.52,35],[1.44,-8,-16,.50,35],[1.58,70,4,.9,0],[1.72,92,8,1,0],[1.92,86,-22,.95,0],[2.1,78,-26,.92,0],[2.46,90,-48,.62,90],[2.66,88,-50,.60,100],[4.8,88,-50,.60,100],[5.5,50,-68,.93,0]],
 aR:[[0,50,-68,.93,0],[.2,30,-30,.88,0],[.62,112,-14,.98,0],[.76,118,-12,1,0],[.92,24,22,1,0],[1.04,6,6,.78,20],[1.14,-14,-6,.50,35],[1.44,-16,-8,.48,35],[1.6,74,8,.92,0],[1.74,94,10,1,0],[1.92,80,-24,.92,0],[2.12,40,-40,.66,0],[2.42,70,72,1,0],[2.62,64,62,.96,0],[3.5,64,62,.95,0],[3.66,60,44,.80,0],[3.84,66,70,1,0],[4.8,64,62,.95,0],[5.1,48,0,.72,0],[5.5,50,-68,.93,0]],
 wL:[[0],[.7,18,0,0],[.94,-20,0,0],[1.16,24,0,0],[1.44,24,0,0],[1.66,-16,0,0],[2.0,-22,0,0],[2.5,26,0,0],[4.8,26,0,0],[5.4]],wR:[[0],[.7,-18,0,0],[.94,18,0,0],[1.16,24,0,0],[1.44,24,0,0],[1.66,-16,0,0],[2.0,-20,0,0],[2.2,24,0,0],[2.46,-14,0,-70],[2.7,-4,-6,-76],[3.66,14,0,-70],[3.88,-12,-6,-76],[4.8,-4,-4,-76],[5.4]],
 fL:[[.3],[.62,0,.03,0,16],[.8,0,0,0,10],[.92,0,.02,-.02,40],[1.08,-.05,.10,-.02,42],[1.46,-.05,.08,-.01,40],[1.66,.04,.02,.02,10],[1.74,.05,0,0,0],[4.9,.05,0,0,0],[5.2,.02,.04,0,10],[5.4]],
 fR:[[.76],[.92,0,.02,-.02,40],[1.08,-.055,.17,-.10,50],[1.44,-.055,.15,-.09,48],[1.66,.04,.04,.0,14],[1.74,.05,0,0,0],[2.08,.05,0,0,0],[2.24,.04,.05,.02,16],[2.42,.07,0,.05,18],[4.8,.07,0,.05,18],[5.2]],
 er:[[0],[.6,14,4,0],[.95,-8,2,0],[1.2,16,14,0],[1.55,10,12,0],[1.8,-8,4,0],[2.0,20,4,0],[2.4,-10,3,0],[4.8,-4,3,0],[5.4]],
 tl:[[0],[.2,6,-16],[.66,-4,34],[.9,16,-20],[1.15,30,-42],[1.5,28,-36],[1.85,10,34],[2.15,22,-24],[2.5,26,18],[2.85,22,-18],[3.2,22,16],[3.6,16,-14],[3.9,26,18],[4.3,22,-14],[5.3]],
 ey:[[0],[.1,.5,.2],[.45,-.3,0],[.66,.7,.2],[.95,.8,0],[1.2,0,0],[1.9,0,-.4],[2.2,0,.3],[2.5,0,0]],
 browDown:[[.3,0],[.5,.8],[.8,.8],[.92,0]],effort:[[.45,0],[.62,.7],[.8,.8],[.92,0],[1.72,0],[1.84,.7],[2.0,.5],[2.12,0]],oh:[[.88,0],[1.0,.7],[1.5,.5],[1.66,0]],blink:[[.22,0],[.3,.9],[.4,0]],wide:[[.86,0],[.96,.6],[1.14,.2],[1.2,0]],browUp:[[.86,0],[1,.7],[1.6,.5],[1.7,0],[2.06,0],[2.2,1],[4.7,.7],[5,0]],
 laugh:[[2.02,0],[2.24,1],[3.2,.9],[3.6,.4],[3.84,1],[4.5,.7],[4.9,0]],eyeSmile:[[1.12,0],[1.2,.8],[1.46,.8],[1.58,0],[2.56,0],[2.7,1],[3.3,1],[3.44,0]],winkL:[[3.7,0],[3.82,1],[4.24,1],[4.38,0]],smile:[[0,.4],[.3,0],[4.6,.6],[5,1],[6,.4]],soft:[[0,.45],[2,.45],[2.3,.7],[6.4,.45]]},
 by:{leopard:{laugh:[[2.02,0],[2.24,.5],[2.7,.3],[3.0,0]],smirk:[[1.9,0],[2.1,1],[5,1],[5.6,0]],eyeSmile:[[0,0]],half:[[2.5,0],[2.8,.5],[4.6,.5],[5,0]]},bear:{oh:[[.88,0],[1.0,1],[1.6,.8],[1.7,0]]}}},
/* 주먹 불끈: 주먹을 높이 들었다가 힘껏 끌어내림(예스!) 두 번 → 앉았다가 하늘로 주먹을 지르며 뜀 → 든 채로 두 번 더 흔듦 */
pump:{T:6.0,air:[[2.02,2.46,.34]],k:{
 hp:[[0,-.01,-.006,0],[.26,.02,.02,.01],[.48,-.03,-.095,-.02],[.92,-.03,-.085,-.02],[1.12,.02,.012,.01],[1.30,-.035,-.115,-.03],[1.62,-.03,-.10,-.03],[1.80,0,-.155,-.05],[2.02,0,.022,.02],[2.24,0,0,0],[2.46,0,-.02,0],[2.62,0,-.14,-.03],[2.92,-.035,.014,.01],[3.1,-.04,-.012,.01],[3.42,-.04,-.05,.01],[3.58,-.04,.004,.01],[3.9,-.04,-.05,.01],[4.06,-.04,.004,.01],[4.8,-.04,-.012,.01],[5.4,-.01,-.006,0]],
 hr:[[0],[.26,-4,8,-3],[.48,10,-10,4],[.92,9,-9,4],[1.12,-4,9,-3],[1.30,13,-12,5],[1.62,12,-11,5],[1.84,15,-14,0],[2.04,-6,10,-3],[2.46,2,4,0],[2.64,12,0,0],[2.95,-3,10,-5],[4.8,-2,10,-5],[5.4]],
 sp:[[0,2,0,0],[.28,-7,8,-4],[.50,16,-10,7],[.94,14,-9,6],[1.14,-8,9,-4],[1.32,20,-12,8],[1.62,18,-11,7],[1.86,20,-14,2],[2.06,-10,12,-6],[2.4,-4,8,-3],[2.66,16,2,0],[3.0,-7,6,-6],[3.44,0,5,-4],[3.6,-8,6,-6],[3.92,0,5,-4],[4.08,-8,6,-6],[4.8,-6,5,-5],[5.45,2,0,0]],
 ch:[[0],[.3,-7,10,-4],[.52,12,-14,5],[.94,10,-12,4],[1.16,-8,12,-4],[1.34,15,-16,6],[1.62,13,-15,5],[1.88,10,-18,0],[2.08,-10,16,-6],[2.4,-6,10,-3],[2.68,9,0,0],[3.02,-9,8,-4],[3.46,-1,6,-2],[3.62,-10,8,-4],[3.94,-1,6,-2],[4.1,-10,8,-4],[4.8,-7,7,-4],[5.5]],
 hd:[[0,2,0,-2],[.24,-12,-6,5],[.50,12,6,-5],[.94,9,5,-5],[1.12,-10,-5,5],[1.33,15,7,-6],[1.62,12,6,-6],[1.84,10,0,0],[2.0,-10,-4,2],[2.16,-18,-8,4],[2.46,-4,0,0],[2.66,10,0,0],[2.98,-12,-4,6],[3.2,-7,-3,7],[3.44,1,-3,6],[3.62,-10,-4,8],[3.92,1,-3,6],[4.1,-10,-4,8],[4.8,-5,-2,6],[5.4,2,0,-2]],
 aR:[[0,50,-68,.93,0],[.14,60,-34,.75,0],[.32,62,60,.94,0],[.38,62,62,.95,0],[.50,74,-14,.50,0],[.56,78,-22,.46,0],[.92,78,-20,.47,0],[1.14,60,64,.97,0],[1.20,60,64,.97,0],[1.32,78,-22,.46,0],[1.38,82,-27,.43,0],[1.62,82,-27,.46,0],[1.80,78,-40,.60,0],[1.98,66,16,.80,0],[2.16,48,78,.98,0],[2.46,56,72,.97,0],[2.66,70,38,.72,0],[2.94,56,76,1,0],[3.14,58,70,.96,0],[3.42,80,42,.68,0],[3.58,56,76,1,0],[3.9,80,42,.68,0],[4.06,56,76,1,0],[4.8,58,70,.95,0],[5.1,56,0,.7,0],[5.5,50,-68,.93,0]],
 aL:[[0,50,-68,.93,0],[.3,56,-50,.88,0],[.50,38,-36,.60,20],[.92,40,-38,.62,20],[1.14,60,-48,.88,0],[1.32,36,-32,.56,20],[1.62,38,-34,.58,20],[1.86,30,-30,.62,0],[2.06,80,-44,.95,0],[2.46,84,-26,.95,0],[2.68,70,-40,.85,0],[2.98,88,-50,.60,100],[4.8,88,-50,.60,100],[5.5,50,-68,.93,0]],
 wR:[[0],[.3,30,0,0],[.46,-6,0,0],[.56,36,0,0],[.92,34,0,0],[1.14,30,0,0],[1.36,38,0,0],[1.7,34,0,0],[2.06,30,0,0],[2.5,26,0,0],[4.8,28,0,0],[5.4]],wL:[[0],[.5,30,0,0],[1.7,30,0,0],[2.1,-14,0,0],[2.5,-20,0,0],[3,26,0,0],[4.8,26,0,0],[5.4]],
 fL:[[.2],[.34,0,.03,0,14],[.48],[1.0],[1.14,0,.03,0,14],[1.3],[1.94],[2.04,0,.02,-.02,38],[2.2,.0,.18,-.12,46],[2.4,.02,.02,0,8],[2.46,.03,0,0,0],[4.9,.03,0,0,0],[5.2]],fR:[[.24],[.36,.0,.12,.06,-4],[.5,.05,0,.03,0],[1.02,.05,0,.03,0],[1.16,.04,.13,.07,-4],[1.32,.07,0,.05,0],[1.90,.07,0,.05,0],[2.04,.05,.03,.02,30],[2.24,.03,.28,.12,16],[2.4,.05,.03,.02,0],[2.46,.06,0,.02,0],[4.9,.06,0,.02,0],[5.2]],
 er:[[0],[.3,-8,2,0],[.52,20,4,0],[1.1,-6,2,0],[1.34,24,4,0],[1.85,20,2,0],[2.1,8,4,0],[2.4,-10,4,0],[2.65,14,2,0],[3,-8,3,0],[4.8,-5,3,0],[5.4]],tl:[[0],[.3,-6,8],[.54,26,-14],[.95,22,12],[1.16,2,-8],[1.36,30,14],[1.85,-8,0],[2.15,32,0],[2.6,12,14],[2.95,26,-20],[3.2,22,20],[3.45,18,-20],[3.7,24,20],[3.95,18,-20],[4.2,24,18],[4.6,20,-14],[5.3]],
 ey:[[0],[.12,-.4,.6],[.34,-.2,.5],[.5,0,0],[1.0,-.2,.5],[1.3,0,0],[1.84,0,.6],[2.3,-.2,.6],[2.6,0,0]],
 browDown:[[.34,0],[.48,1],[.9,.9],[1.06,.3],[1.3,1],[1.9,1],[2.04,0]],effort:[[.42,0],[.52,1],[.86,.8],[1.02,0],[1.24,0],[1.34,1],[1.66,.8],[1.94,.6],[2.02,0]],hurt:[[0,0]],laugh:[[2.0,0],[2.12,1],[2.6,.7],[2.9,1],[4.4,.9],[4.9,0]],browUp:[[.1,0],[.26,.8],[.4,0],[2.0,0],[2.12,1],[4.7,.7],[5,0]],
 eyeSmile:[[2.86,0],[3.0,1],[4.2,1],[4.34,0]],smile:[[0,.4],[.2,.2],[.4,0],[4.6,.6],[5,1],[5.8,.4]],soft:[[0,.45],[2.2,.45],[2.6,.7],[6,.45]]},
 by:{leopard:{laugh:[[2.0,0],[2.12,.6],[2.6,.3],[3.0,0]],smirk:[[2.6,0],[2.9,1],[5,1],[5.6,0]],eyeSmile:[[0,0]],half:[[3.0,0],[3.2,.45],[4.6,.45],[5,0]]}}},
/* 멋진 인사: 한 팔을 크게 돌려 가슴에 얹으며 한 발을 뒤로 → 깊이 숙여 머묾 → 고개가 가장 늦게 올라옴 → 팔을 펼쳐 마무리 */
bow:{T:6.2,k:{
 hp:[[0,-.01,-.006,0],[.24,.02,.012,.01],[.62,.03,.006,.01],[1.16,.02,-.085,-.085],[2.0,.02,-.09,-.09],[2.6,.0,.012,.01],[2.86,-.03,.014,.01],[3.1,-.035,-.012,.01],[4.9,-.035,-.012,.01],[5.6,-.01,-.006,0]],
 hr:[[0],[.26,-3,-6,3],[.62,-4,-10,4],[1.2,24,6,0],[2.0,26,6,0],[2.6,-3,0,0],[3.0,-2,8,-5],[4.9,-2,8,-5],[5.6]],
 sp:[[0,2,0,0],[.28,-6,-6,-3],[.66,-7,-10,-5],[1.24,26,5,2],[2.0,29,5,2],[2.66,-7,0,2],[3.06,-6,4,6],[4.9,-5,3,5],[5.65,2,0,0]],
 ch:[[0],[.3,-6,-8,-3],[.7,-8,-12,-4],[1.28,17,5,0],[2.0,19,5,0],[2.74,-9,0,0],[3.12,-7,-3,3],[4.9,-6,-3,3],[5.7]],
 hd:[[0,2,0,-2],[.22,-6,10,4],[.6,-9,16,6],[.86,2,8,2],[1.34,42,0,-2],[2.05,45,0,-4],[2.5,34,0,0],[2.82,-8,0,2],[3.12,-7,4,-10],[3.9,-5,4,-9],[4.14,3,4,-9],[4.4,-5,4,-9],[4.9,-4,3,-8],[5.6,2,0,-2]],
 aR:[[0,50,-68,.93,0],[.24,30,-30,.8,0],[.46,74,22,.95,0],[.66,100,34,1,0],[.88,84,16,.98,0],[1.16,10,-24,.62,40],[1.36,-26,-32,.46,60],[2.0,-28,-34,.45,60],[2.36,-10,-22,.55,40],[2.66,60,18,.92,0],[2.92,96,28,1,0],[3.2,92,20,.97,0],[4.8,92,18,.96,0],[5.2,70,-30,.88,0],[5.7,50,-68,.93,0]],
 aL:[[0,50,-68,.93,0],[.4,70,-46,.94,0],[.8,110,-42,.95,0],[1.24,112,-70,.88,0],[2.0,114,-70,.87,0],[2.5,100,-62,.82,20],[2.86,96,-50,.64,90],[3.1,88,-50,.60,100],[4.9,88,-50,.60,100],[5.7,50,-68,.93,0]],
 wR:[[0],[.3,24,0,0],[.6,-24,0,-40],[.9,-10,0,-20],[1.2,20,0,0],[1.4,34,0,0],[2.1,34,0,0],[2.5,24,0,-20],[2.94,-26,0,-60],[3.3,-12,0,-70],[4.8,-10,0,-70],[5.5]],wL:[[0],[.9,-18,0,0],[1.4,-28,0,0],[2.1,-28,0,0],[2.9,24,0,0],[4.9,26,0,0],[5.6]],
 fL:[[.5],[.7,0,.05,-.06,12],[.94,-.02,.03,-.22,34],[1.1,-.02,0,-.24,30],[2.1,-.02,0,-.24,30],[2.4,0,.05,-.10,18],[2.6,.03,0,0,0],[5.0,.03,0,0,0],[5.3,.01,.03,0,10],[5.5]],fR:[[2.56],[2.72,.04,.05,.02,14],[2.9,.06,0,.05,16],[4.9,.06,0,.05,16],[5.4]],
 er:[[0],[.3,-8,3,0],[.7,-4,4,0],[1.3,22,8,0],[2.0,26,12,0],[2.6,4,4,0],[2.86,-12,2,0],[3.2,-4,3,0],[4.9,-4,3,0],[5.6]],tl:[[0],[.4,10,-14],[.8,20,16],[1.3,40,0],[1.7,42,8],[2.1,42,-6],[2.7,14,0],[3.0,26,-18],[3.35,22,18],[3.7,22,-16],[4.05,22,16],[4.4,22,-12],[5.3]],
 ey:[[0],[.1,-.5,.2],[.5,-.7,.2],[.9,0,0],[1.2,0,-.3],[2.7,0,0]],blink:[[.72,0],[.8,.9],[.92,0]],browUp:[[.1,0],[.3,.8],[1,.2],[2.5,.2],[2.84,1],[4.8,.6],[5.2,0]],eyeSmile:[[1.0,0],[1.2,1],[2.5,1],[2.72,0],[4.0,0],[4.12,1],[4.6,1],[4.74,0]],
 laugh:[[2.6,0],[2.86,.8],[3.7,.6],[4.1,0]],winkR:[[3.1,0],[3.22,1],[3.64,1],[3.78,0]],smile:[[0,.4],[.3,.8],[2.4,.8],[2.8,.4],[4,1],[5.2,.8],[6.2,.4]],soft:[[0,.45],[.6,.7],[5,.7],[6.2,.45]]},
 by:{leopard:{laugh:[[0,0]],smirk:[[2.5,0],[2.8,1],[5,1],[5.6,0]],half:[[2.8,0],[3.1,.5],[4.8,.5],[5.2,0]],eyeSmile:[[1.0,0],[1.2,1],[2.5,1],[2.72,0]]}}},
/* 어깨춤: 한 박 0.5초, 12박. 1~4 두 팔 벌려 어깨·골반을 반대로 흔듦 → 5~8 한 팔씩 번갈아 위로 찌름 → 9~10 한 바퀴 돎 → 11~12 멈춰서 마무리 몸짓. 무릎은 박자마다 굽힘 */
dance:{T:6,air:[[4.14,4.5,.12]],k:{
 yw:[[4.0,0],[4.12,24],[4.42,310],[4.56,360]],
 hp:[[0,0,-.055,0],[.25,.045,-.008,0],[.5,.055,-.06,0],[.75,-.03,-.008,0],[1,-.055,-.06,0],[1.25,.03,-.008,0],[1.5,.055,-.06,0],[1.75,-.03,-.008,0],[2,-.055,-.06,0],[2.25,.03,-.004,0],[2.5,.05,-.07,-.01],[2.75,-.03,-.004,0],[3,-.05,-.07,-.01],[3.25,.03,-.004,0],[3.5,.05,-.07,-.01],[3.7,0,-.01,0],[4,-.02,-.13,-.03],[4.14,0,.03,0],[4.5,0,-.02,0],[4.66,0,-.12,-.03],[4.9,-.045,.01,.01],[5.1,-.05,-.014,.01],[5.5,-.05,-.03,.01],[5.75,0,0,0],[6,0,-.055,0]],
 hr:[[0,2,0,0],[.5,2,-10,8],[1,2,10,-8],[1.5,2,-10,8],[2,2,10,-8],[2.5,3,-14,7],[3,3,14,-7],[3.5,3,-14,7],[4,11,-20,0],[4.16,-4,8,0],[4.5,2,0,0],[4.68,12,10,0],[4.95,-3,12,-7],[5.5,-2,12,-7],[6,2,0,0]],
 sp:[[0,2,0,0],[.54,-3,8,-9],[1.04,-3,-8,9],[1.54,-3,8,-9],[2.04,-3,-8,9],[2.54,-4,14,-8],[3.04,-4,-14,8],[3.54,-4,14,-8],[4,14,-16,0],[4.14,-6,18,0],[4.5,0,8,0],[4.7,15,8,0],[5,-7,-2,8],[5.5,-6,-2,8],[6,2,0,0]],
 ch:[[0,0,0,0],[.58,-3,8,-11],[1.08,-3,-8,11],[1.58,-3,8,-11],[2.08,-3,-8,11],[2.58,-5,16,-8],[3.08,-5,-16,8],[3.58,-5,16,-8],[4,8,-18,0],[4.12,-6,24,0],[4.5,0,10,0],[4.72,9,6,0],[5.04,-8,-6,5],[5.5,-7,-6,5],[6]],
 hd:[[0,2,0,0],[.25,5,0,3],[.56,-3,4,9],[.75,5,0,0],[1.06,-3,-4,-9],[1.25,5,0,0],[1.56,-3,4,9],[1.75,5,0,0],[2.06,-3,-4,-9],[2.25,5,0,0],[2.56,-9,-10,7],[2.75,4,0,0],[3.06,-9,10,-7],[3.25,4,0,0],[3.56,-9,-10,7],[4,6,14,0],[4.12,-4,40,0],[4.45,2,12,0],[4.68,12,0,0],[4.98,-8,2,-12],[5.2,-4,2,-10],[5.5,-4,2,-10],[6,2,0,0]],
 aL:[[0,84,2,.86,0],[.25,84,-10,.84,0],[.5,88,30,.93,0],[.75,84,0,.85,0],[1,86,-20,.88,0],[1.25,84,-2,.85,0],[1.5,88,30,.93,0],[1.75,84,0,.85,0],[2,86,-20,.88,0],[2.25,40,-10,.6,20],[2.5,54,-36,.56,40],[2.75,40,20,.7,0],[3,60,70,1,0],[3.25,40,16,.66,0],[3.5,54,-36,.56,40],[3.75,30,-30,.7,0],[4,-20,-20,.8,0],[4.14,92,16,1,0],[4.28,60,0,.62,20],[4.5,84,6,.95,0],[4.68,74,-24,.9,0],[4.96,64,66,1,0],[5.14,62,58,.95,0],[5.5,62,58,.95,0],[6,84,2,.86,0]],
 aR:[[0,84,2,.86,0],[.25,84,-2,.85,0],[.5,86,-20,.88,0],[.75,84,0,.85,0],[1,88,30,.93,0],[1.25,84,0,.85,0],[1.5,86,-20,.88,0],[1.75,84,0,.85,0],[2,88,30,.93,0],[2.25,40,20,.7,0],[2.5,60,70,1,0],[2.75,40,16,.66,0],[3,54,-36,.56,40],[3.25,40,20,.7,0],[3.5,60,70,1,0],[3.75,70,10,.9,0],[4,110,-10,1,0],[4.14,30,16,1,0],[4.28,20,0,.6,20],[4.5,84,6,.95,0],[4.68,60,-34,.8,0],[4.98,88,-48,.60,100],[5.5,88,-50,.60,100],[6,84,2,.86,0]],
 wL:[[0,-10,0,-30],[.5,-24,0,-40],[.75,12,0,-30],[1,20,0,-30],[1.5,-24,0,-40],[1.75,12,0,-30],[2,20,0,-30],[2.5,20,0,0],[3,-8,0,-30],[3.5,20,0,0],[4.1,-14,0,0],[4.98,-10,-8,-76],[5.5,-6,-6,-76],[6,-10,0,-30]],wR:[[0,-10,0,-30],[.5,20,0,-30],[.75,12,0,-30],[1,-24,0,-40],[1.5,20,0,-30],[1.75,12,0,-30],[2,-24,0,-40],[2.5,-8,0,-30],[3,20,0,0],[3.5,-8,0,-30],[4.1,-14,0,0],[4.98,26,0,0],[5.5,26,0,0],[6,-10,0,-30]],
 fL:[[0],[.3],[.5,.01,.0,0,0],[.55],[.75,.0,.055,.02,14],[.98],[1.55],[1.75,.0,.055,.02,14],[1.98],[2.55],[2.75,.02,.07,.04,16],[2.98,.05,0,.04,0],[3.3,.05,0,.04,0],[3.5,.05,0,.04,14],[3.9,0,0,0,0],[4.14,0,.02,0,34],[4.32,-.03,.08,-.01,34],[4.5,.03,0,0,0],[5.5,.04,0,0,0],[5.75,.02,.04,0,12],[6]],
 fR:[[0],[.05],[.25,.0,.055,.02,14],[.48],[1.05],[1.25,.0,.055,.02,14],[1.48],[2.05],[2.25,.02,.07,.04,16],[2.48,.05,0,.04,0],[2.8,.05,0,.04,0],[3.05,.05,0,.04,14],[3.25,.02,.07,.02,16],[3.48],[4],[4.14,0,.02,0,34],[4.32,-.035,.14,-.07,46],[4.5,.03,0,0,0],[4.78,.05,.05,.03,16],[4.95,.07,0,.05,18],[5.5,.07,0,.05,18],[6]],
 er:[[0],[.25,8,0,0],[.5,-5,3,0],[.75,8,0,0],[1,-5,3,0],[1.25,8,0,0],[1.5,-5,3,0],[1.75,8,0,0],[2,-5,3,0],[2.5,-8,4,0],[3,-8,4,0],[3.5,-8,4,0],[4,14,2,0],[4.3,14,12,0],[4.7,16,3,0],[5,-10,3,0],[5.5,-4,3,0],[6]],
 tl:[[0,18,0],[.5,20,-28],[1,20,28],[1.5,20,-28],[2,20,28],[2.5,26,-30],[3,26,30],[3.5,26,-30],[4,4,34],[4.3,28,-40],[4.7,14,24],[5,26,-20],[5.3,24,18],[5.65,20,-12],[6,18,0]],
 ey:[[0],[.45,.3,0],[.95,-.3,0],[1.45,.3,0],[1.95,-.3,0],[2.4,-.3,.5],[2.9,.3,.5],[3.4,-.3,.5],[3.9,.6,0],[4.3,0,0],[6]],
 eyeSmile:[[0,1],[2.1,1],[2.24,0],[4.86,0],[5,1],[5.9,1],[6,1]],laugh:[[0,.6],[2.2,.6],[2.45,1],[3.6,1],[3.9,.3],[4.6,.3],[4.9,1],[5.6,.8],[6,.6]],smile:[[0,.6],[6,.6]],browUp:[[0,.3],[2.2,.3],[2.45,.9],[3.6,.9],[4,.2],[4.9,.9],[5.6,.6],[6,.3]],oh:[[4.0,0],[4.14,.6],[4.44,.5],[4.6,0]],soft:[[0,.6],[6,.6]]},
 by:{leopard:{laugh:[[0,0]],smirk:[[0,1],[6,1]],eyeSmile:[[0,0]],half:[[0,.45],[2.2,.45],[2.4,0],[3.8,0],[4.7,0],[5,.5],[6,.45]]}}},
/* 시무룩(pod 2): 어깨가 먼저 내려앉고 고개가 늦게 떨어짐 → 한숨(가슴이 부풀었다 꺼짐) → 발끝으로 바닥을 긁음 → 눈가를 훔치고 → 마음 다잡듯 고개를 한 번 들었다가 다시 처짐 */
pod2:{T:8,k:{
 hp:[[0,-.02,-.035,-.02],[1.1,-.02,-.02,-.015],[1.7,-.02,-.055,-.03],[2.4,-.045,-.04,-.02],[4.2,-.045,-.04,-.02],[4.8,-.02,-.035,-.02],[6.4,-.015,-.02,-.01],[7.2,-.02,-.04,-.02],[8,-.02,-.035,-.02]],
 hr:[[0,6,3,-2],[1.1,3,3,-2],[1.7,8,3,-2],[2.4,6,7,-4],[4.2,6,7,-4],[4.8,6,3,-2],[6.4,3,2,-1],[7.3,7,3,-2],[8,6,3,-2]],
 sp:[[0,14,2,1],[1.1,6,2,1],[1.75,19,2,1],[2.5,14,-2,3],[4.2,14,-2,3],[4.9,13,4,2],[6.4,6,2,0],[7.3,16,2,1],[8,14,2,1]],
 ch:[[0,12,0,0],[1.1,-2,0,0],[1.3,-3,0,0],[1.85,17,0,0],[2.6,12,-2,1],[4.3,12,-2,1],[4.9,11,4,1],[6.4,2,0,0],[7.4,14,0,0],[8,12,0,0]],
 hd:[[0,30,4,3],[1.05,18,3,3],[1.35,14,3,3],[2.05,36,4,4],[2.7,31,14,6],[3.3,33,12,6],[3.9,31,14,6],[4.5,26,4,3],[4.9,20,-8,-6],[5.3,22,-3,-6],[5.6,20,-9,-6],[6.0,18,-4,-3],[6.45,2,0,0],[6.9,3,0,0],[7.6,31,4,4],[8,30,4,3]],
 aL:[[0,30,-80,.95,0],[1.1,40,-74,.93,0],[1.8,18,-82,.97,0],[2.6,30,-80,.95,0],[6.4,40,-68,.86,10],[7.3,24,-81,.96,0],[8,30,-80,.95,0]],
 aR:[[0,30,-80,.95,0],[1.1,40,-74,.93,0],[1.8,18,-82,.97,0],[2.6,30,-80,.95,0],[4.3,28,-74,.90,0],[4.65,16,-14,.55,10],[4.9,2,33,.50,8],[5.15,8,31,.49,8],[5.4,1,34,.50,8],[5.65,12,30,.50,8],[6.0,24,-40,.68,20],[6.4,40,-68,.86,10],[7.3,24,-81,.96,0],[8,30,-80,.95,0]],
 wL:[[0,10,0,0],[6.4,24,0,0],[7.2,10,0,0],[8,10,0,0]],wR:[[0,10,0,0],[4.5,10,0,0],[4.9,26,0,0],[5.7,26,0,0],[6.4,24,0,0],[7.2,10,0,0],[8,10,0,0]],
 fL:[[0,-.02,0,0,0],[8,-.02,0,0,0]],fR:[[0,-.02,0,0,0],[2.3,-.02,0,0,0],[2.55,-.01,.02,.04,20],[2.85,.0,.012,.10,24],[3.15,-.01,.012,.02,24],[3.45,.0,.012,.10,24],[3.75,-.01,.012,.02,24],[4.05,-.01,.02,.03,16],[4.3,-.02,0,0,0],[8,-.02,0,0,0]],
 er:[[0,34,14,0],[1.1,24,12,0],[1.9,40,16,0],[5,34,14,0],[6.45,12,6,0],[7.4,38,15,0],[8,34,14,0]],tl:[[0,-26,0],[1.1,-20,0],[1.9,-32,0],[3,-26,8],[4,-26,-6],[5.2,-26,0],[6.5,-6,0],[7.5,-30,0],[8,-26,0]],
 ey:[[0,0,-.7],[1.1,0,-.3],[1.9,0,-.8],[2.7,-.2,-.8],[4.2,-.2,-.8],[5,0,-.3],[6.4,0,.2],[7,0,.1],[7.5,0,-.7],[8,0,-.7]],
 browSad:[[0,1],[6.2,1],[6.5,.5],[7.1,.5],[7.5,1],[8,1]],pout:[[0,.5],[1.2,.5],[1.4,0],[2.2,0],[2.5,.6],[8,.5]],half:[[0,.45],[4.7,.45],[6.3,0],[7.1,0],[7.6,.45],[8,.45]],oh:[[1.2,0],[1.45,.5],[1.9,.35],[2.2,0]],blink:[[1.0,0],[1.2,.9],[1.9,.9],[2.1,0],[4.7,0],[4.9,1],[5.7,1],[5.95,0]],soft:[[0,.5],[8,.5]]}},
/* 분함(pod 3): 주먹을 쥐고 부르르 떪 → 발을 두 번 구름 → 두 주먹을 아래로 내리꽂음 → 팔짱 끼듯 모으고 고개를 홱 돌림 → 곁눈으로 1등을 봤다가 다시 홱 */
pod3:{T:6.4,k:{
 hp:[[0,0,-.03,0],[.5,0,-.06,-.02],[.95,0,-.055,-.02],[1.15,.05,.0,.01],[1.32,.03,-.07,-.01],[1.58,.05,.0,.01],[1.75,.03,-.075,-.01],[2.0,0,.02,.0],[2.2,0,-.11,-.03],[2.6,0,-.09,-.03],[3.0,-.04,-.012,.0],[5.8,-.04,-.012,.0],[6.4,0,-.03,0]],
 hr:[[0,4,0,0],[.5,9,0,0],[.95,9,0,0],[1.15,0,0,-6],[1.32,6,0,-2],[1.58,0,0,-6],[1.75,7,0,-2],[2.0,-3,0,0],[2.2,13,0,0],[2.6,12,0,0],[3.0,-2,14,-4],[5.8,-2,14,-4],[6.4,4,0,0]],
 sp:[[0,6,0,0],[.52,14,0,0],[1.0,13,0,0],[1.17,0,2,5],[1.36,12,0,2],[1.6,0,2,5],[1.78,13,0,2],[2.02,-8,0,0],[2.24,19,0,0],[2.6,17,0,0],[3.06,-3,8,4],[5.8,-3,8,4],[6.4,6,0,0]],
 ch:[[0,4,0,0],[.55,10,0,0],[.62,10,3,0],[.69,10,-3,0],[.76,10,3,0],[.83,10,-3,0],[.90,10,3,0],[1.0,9,0,0],[1.2,-4,4,3],[1.4,9,0,0],[1.62,-4,-4,3],[1.8,10,0,0],[2.04,-9,0,0],[2.26,14,0,0],[2.6,12,0,0],[3.1,-6,8,2],[5.8,-5,8,2],[6.4,4,0,0]],
 hd:[[0,8,0,0],[.5,16,0,0],[.62,17,3,2],[.69,17,-3,-2],[.76,17,3,2],[.83,17,-3,-2],[.95,14,0,0],[1.17,-4,0,4],[1.36,14,0,-3],[1.6,-4,0,4],[1.8,15,0,-3],[2.02,-12,0,0],[2.28,18,0,0],[2.6,14,0,0],[2.82,10,-8,0],[3.0,-10,40,-6],[3.2,-7,34,-7],[4.0,-7,34,-7],[4.25,-2,20,-4],[4.8,-2,20,-4],[4.98,-12,42,-7],[5.2,-8,35,-7],[5.8,-7,34,-7],[6.4,8,0,0]],
 aL:[[0,46,-56,.76,20],[.5,34,-46,.60,30],[1.0,34,-46,.60,30],[1.17,46,-20,.60,30],[1.36,40,-52,.64,20],[1.6,46,-20,.60,30],[1.8,40,-52,.64,20],[2.02,40,24,.62,10],[2.22,44,-70,.96,0],[2.6,42,-68,.92,0],[2.86,20,-30,.6,20],[3.06,-30,-52,.52,45],[5.8,-30,-52,.52,45],[6.4,46,-56,.76,20]],
 aR:[[0,46,-56,.76,20],[.5,34,-46,.60,30],[1.0,34,-46,.60,30],[1.17,46,-20,.60,30],[1.36,40,-52,.64,20],[1.6,46,-20,.60,30],[1.8,40,-52,.64,20],[2.02,40,24,.62,10],[2.22,44,-70,.96,0],[2.6,42,-68,.92,0],[2.9,20,-26,.62,20],[3.1,-26,-42,.56,45],[5.8,-26,-42,.56,45],[6.4,46,-56,.76,20]],
 wL:[[0,30,0,0],[2.6,34,0,0],[3.1,20,0,0],[5.8,20,0,0],[6.4,30,0,0]],wR:[[0,30,0,0],[2.6,34,0,0],[3.1,20,0,0],[5.8,20,0,0],[6.4,30,0,0]],
 fL:[[0,.02,0,0,0],[2.9,.02,0,0,0],[6.4,.02,0,0,0]],fR:[[0,.02,0,0,0],[1.0,.02,0,0,0],[1.17,.03,.17,.07,-8],[1.30,.02,0,.03,0],[1.42,.02,0,.03,0],[1.59,.03,.18,.07,-8],[1.72,.02,0,.03,0],[2.8,.02,0,.03,0],[3.0,.06,0,.05,-14],[3.25,.06,0,.05,0],[3.5,.06,0,.05,-16],[3.7,.06,0,.05,0],[3.95,.06,0,.05,-16],[4.15,.06,0,.05,0],[5.8,.06,0,.05,0],[6.1,.03,.03,.02,8],[6.4,.02,0,0,0]],
 er:[[0,16,6,0],[.5,30,8,0],[1.2,6,4,0],[1.38,26,6,0],[1.62,6,4,0],[1.8,26,6,0],[2.05,2,2,0],[2.3,34,8,0],[3.05,14,10,0],[4.2,10,6,14],[5,20,10,0],[6.4,16,6,0]],
 tl:[[0,8,0],[.5,20,10],[.8,20,-10],[1.15,6,14],[1.4,26,-14],[1.65,6,14],[1.9,26,-14],[2.3,34,0],[3,14,26],[3.4,14,-24],[3.8,14,24],[4.2,10,-16],[5,16,24],[5.5,12,-14],[6.4,8,0]],
 ey:[[0],[.5,0,-.2],[2.0,0,.3],[2.3,0,-.2],[2.7,.2,0],[3.0,.7,0],[4.05,.7,0],[4.2,-1,0],[4.75,-1,0],[4.9,.7,0],[5.8,.6,0],[6.4]],
 browDown:[[0,.8],[.4,1],[2.7,1],[3.0,.7],[6.4,.8]],effort:[[.3,0],[.5,.8],[1.0,.7],[1.2,.2],[2.0,0],[2.2,1],[2.6,.7],[2.85,0]],pout:[[2.8,0],[3.05,1],[5.9,1],[6.4,0]],blink:[[2.86,0],[2.96,1],[3.5,1],[4.0,1],[4.12,0],[4.86,0],[4.96,1],[5.5,1],[5.8,0]],soft:[[0,.4],[6.4,.4]]}},

/* 서 있기: 한쪽 골반에 무게를 싣고, 가끔 딴 데를 봄 */
idle:{T:9,k:{hp:[[0,-.018,-.006,0],[3.6,-.018,-.006,0],[4.5,.016,-.006,0],[8.2,.016,-.006,0],[9,-.018,-.006,0]],hr:[[0,0,4,-2],[3.6,0,4,-2],[4.5,0,-4,2],[8.2,0,-4,2],[9,0,4,-2]],sp:[[0,2,2,2],[3.7,2,2,2],[4.7,2,-2,-2],[8.2,2,-2,-2],[9,2,2,2]],
 hd:[[0,2,0,-2],[1.2,2,0,-2],[1.55,0,18,-4],[2.7,0,16,-4],[3.05,2,0,1],[5.6,2,0,2],[5.95,3,-15,3],[7,3,-14,3],[7.35,2,0,-2],[9,2,0,-2]],ey:[[1.05,0,0],[1.2,.8,0],[1.6,.3,0],[2.6,.3,0],[2.75,-.3,0],[3.05,0,0],[5.45,0,0],[5.6,-.8,0],[6,-.3,0],[6.95,-.3,0],[7.1,.3,0],[7.4,0,0]],
 aL:[[0,48,-70,.92,0],[4.5,52,-66,.93,0],[8.4,52,-66,.93,0],[9,48,-70,.92,0]],aR:[[0,52,-66,.93,0],[3.8,52,-66,.93,0],[4.7,48,-70,.92,0],[8.4,48,-70,.92,0],[9,52,-66,.93,0]],soft:[[0,.45],[9,.45]],smile:[[0,.35],[9,.35]]}},
/* 인사: 손이 반대쪽으로 살짝 갔다가(준비) 크게 돌아 올라가고, 몸은 반대로 기울고, 고개는 손 쪽으로. 눈·눈썹이 손보다 먼저 */
wave:{T:4.4,k:{hp:[[0,-.018,-.006,0],[.24,.012,-.03,0],[.56,-.036,.008,.012],[2.5,-.034,.004,.012],[3.2,-.018,-.006,0]],hr:[[0,0,4,-2],[.24,4,-9,1],[.56,-2,8,-3],[2.5,-2,7,-3],[3.2,0,4,-2]],sp:[[0,2,2,2],[.28,6,-7,-2],[.62,-3,6,5],[.98,-2,5,3],[1.34,-3,6,5.5],[1.7,-2,5,3],[2.06,-3,6,5],[2.6,-1,5,4],[3.3,2,2,2]],
 ch:[[0],[.28,3,-7,-1],[.62,-4,5,3],[2.5,-3,4,2],[3.25]],hd:[[0,2,0,-2],[.2,8,-7,3],[.66,-5,3,-10],[1.02,-3,1,-6],[1.38,-5,3,-11],[1.74,-3,1,-7],[2.1,-4,2,-10],[2.7,-3,1,-7],[3.4,2,0,-2]],
 aL:[[0,48,-70,.92,0],[.24,12,-38,.66,0],[.42,14,0,.86,0],[.58,38,30,.96,0],[.8,8,33,.88,0],[1.02,38,28,.96,0],[1.24,8,33,.88,0],[1.46,37,28,.96,0],[1.68,9,33,.88,0],[1.9,36,28,.95,0],[2.16,24,31,.9,0],[2.55,26,26,.84,0],[2.85,28,-12,.74,0],[3.2,44,-62,.9,0],[3.5,48,-70,.92,0]],
 wL:[[0],[.26,16,0,0],[.6,-10,-22,-80],[.9,-10,20,-80],[1.12,-10,-22,-80],[1.34,-10,20,-80],[1.56,-10,-22,-80],[1.78,-10,20,-80],[2.0,-10,-20,-80],[2.3,-6,6,-80],[2.6,0,0,-70],[2.95,18,0,0],[3.3]],
 aR:[[0,52,-66,.93,0],[.3,40,-58,.84,0],[.68,64,-60,.9,0],[2.5,60,-61,.9,0],[3.3,52,-66,.93,0]],er:[[0],[.12,-10,4,0],[.5,6,8,0],[.8,-6,2,0],[2.6,-3,3,0],[3.2]],tl:[[0],[.3,-4,-12],[.65,16,22],[1.0,16,-20],[1.35,16,22],[1.7,16,-20],[2.05,16,20],[2.5,10,-10],[3.2]],
 ey:[[0],[.06,0,.1],[.2,.5,.15],[.5,0,0]],browUp:[[0,0],[.12,1],[2.2,.8],[2.8,0]],wide:[[0,0],[.1,.4],[.3,.1],[.42,0]],soft:[[0,.45],[.4,.7],[2.4,.7],[3.2,.45]],eyeSmile:[[.34,0],[.5,1],[1.7,1],[1.86,0]],laugh:[[.1,0],[.34,.85],[1.8,.8],[2.3,0]],smile:[[0,.35],[.12,.8],[2.4,1],[3.4,.35]]},
 by:{leopard:{laugh:[[0,0]],eyeSmile:[[0,0]],smirk:[[.1,0],[.35,1],[2.6,.9],[3.3,0]],half:[[.5,0],[.8,.5],[2.4,.5],[2.8,0]],winkL:[[1.3,0],[1.42,1],[1.68,1],[1.82,0]]},bear:{laugh:[[0,0]],eyeSmile:[[.5,0],[.7,1],[2.3,1],[2.5,0]]},fox:{laugh:[[.1,0],[.34,.7],[1.2,.6],[1.6,0]],eyeSmile:[[.34,0],[.5,1],[1.25,1],[1.4,0]],winkL:[[1.75,0],[1.87,1],[2.15,1],[2.3,0]],smirk:[[1.5,0],[1.8,.8],[2.7,.7],[3.3,0]]}}},
/* 기본 만세: 움츠림 → 뛰어오름 → 착지해 눌림 → 작은 두 번째 뜀 → 두 팔 벌려 좌우로 흔들림 → 주먹 꼭 → 제자리 */
cheer:{T:5.8,air:[[.46,.9,.34],[1.26,1.56,.15]],k:{hp:[[0,-.01,-.006,0],[.14,-.01,.012,0],[.34,0,-.125,-.03],[.46,0,.03,.01],[.7,0,-.02,0],[.88,0,-.022,0],[1.02,0,-.12,-.02],[1.22,0,.015,0],[1.42,0,-.01,0],[1.56,0,-.022,0],[1.68,0,-.07,-.01],[1.9,.03,.01,0],[2.3,-.035,-.012,0],[2.7,.035,-.008,0],[3.1,-.03,-.012,0],[3.45,0,0,0],[3.7,0,-.06,-.02],[4.4,0,-.05,-.02],[5.1,-.01,-.006,0]],
 hr:[[0],[.34,10,0,0],[.5,-4,0,0],[1.02,9,0,0],[1.24,-3,0,0],[1.66,6,0,0],[1.9,-3,5,-4],[2.3,-3,-5,4],[2.7,-3,5,-4],[3.1,-3,-5,4],[3.5],[3.72,8,0,0],[4.4,6,0,0],[5.1]],sp:[[0,2,0,0],[.36,18,0,0],[.54,-9,0,0],[.9,-3,0,0],[1.06,13,0,0],[1.3,-7,0,0],[1.7,8,0,0],[1.96,-7,0,-5],[2.36,-7,0,5],[2.76,-7,0,-5],[3.16,-6,0,5],[3.5,-2,0,0],[3.76,13,0,0],[4.4,10,0,0],[5.15,2,0,0]],
 ch:[[0],[.38,10,0,0],[.58,-10,0,0],[1.08,7,0,0],[1.34,-8,0,0],[1.98,-8,3,-3],[2.38,-8,-3,3],[2.78,-8,3,-3],[3.18,-7,-3,3],[3.8,8,0,0],[4.4,6,0,0],[5.2]],hd:[[0,2,0,-2],[.32,14,0,0],[.6,-14,0,3],[.92,-6,0,0],[1.1,6,0,0],[1.4,-10,0,-4],[1.72,2,0,0],[2.02,-9,4,7],[2.42,-9,-4,-7],[2.82,-9,4,7],[3.22,-8,-4,-6],[3.55,-4,0,0],[3.86,6,0,5],[4.12,3,0,5],[4.4,6,0,5],[5.2,2,0,-2]],
 aL:[[0,50,-68,.93,0],[.18,40,-40,.75,0],[.36,34,-34,.56,-10],[.46,44,20,.8,0],[.6,82,68,1,0],[.94,66,66,1,0],[1.12,70,40,.86,0],[1.38,80,70,1,0],[1.72,68,52,.92,0],[1.98,92,58,1,0],[2.38,84,68,.96,0],[2.78,92,58,1,0],[3.2,84,67,.96,0],[3.5,50,40,.8,0],[3.8,26,-14,.58,45],[4.4,26,-16,.58,45],[4.8,40,-50,.8,0],[5.2,50,-68,.93,0]],
 aR:[[0,50,-68,.93,0],[.2,40,-40,.75,0],[.38,34,-34,.56,-10],[.48,44,20,.8,0],[.63,82,68,1,0],[.96,66,67,1,0],[1.15,70,42,.86,0],[1.41,80,70,1,0],[1.75,68,54,.92,0],[1.98,84,68,.96,0],[2.38,92,58,1,0],[2.78,84,68,.96,0],[3.2,92,58,1,0],[3.53,50,40,.8,0],[3.83,26,-16,.58,45],[4.4,26,-14,.58,45],[4.84,40,-50,.8,0],[5.2,50,-68,.93,0]],
 wL:[[0],[.36,20,0,0],[.66,-14,-8,-70],[1.12,14,0,-60],[1.44,-14,-8,-70],[2.06,-8,-14,-75],[2.46,-8,12,-75],[2.86,-8,-14,-75],[3.26,-8,12,-75],[3.8,22,0,0],[4.4,22,0,0],[5]],wR:[[0],[.36,20,0,0],[.68,-14,-8,-70],[1.14,14,0,-60],[1.46,-14,-8,-70],[2.06,-8,12,-75],[2.46,-8,-14,-75],[2.86,-8,12,-75],[3.26,-8,-14,-75],[3.8,22,0,0],[4.4,22,0,0],[5]],
 fL:[[.44],[.54,0,.0,-.02,34],[.68,.03,.15,-.12,46],[.84,0,.02,0,8],[.9],[1.25],[1.33,0,0,0,26],[1.42,0,.05,-.05,30],[1.55]],fR:[[.44],[.54,0,.0,-.02,34],[.66,.02,.07,-.05,40],[.84,0,.02,0,8],[.9],[1.25],[1.33,0,0,0,26],[1.42,.02,.10,-.09,40],[1.55]],
 er:[[0],[.3,24,0,0],[.6,-8,4,0],[1.05,14,4,0],[1.3,-6,2,0],[3.4,-4,3,0],[3.8,14,6,0],[4.4,10,6,0],[5.1]],tl:[[0],[.34,-14,0],[.62,30,0],[1.05,8,10],[1.4,26,-14],[1.7,20,20],[1.95,24,-24],[2.2,24,24],[2.45,24,-24],[2.7,24,24],[2.95,24,-24],[3.2,24,22],[3.6,14,-12],[3.9,18,14],[4.3,14,-8],[5.1]],
 ey:[[0],[.12,0,-.5],[.3,0,-.4],[.42,0,.6],[.8,0,.3],[1,0,0]],blink:[[.2,0],[.27,.9],[.36,.9],[.42,0],[.9,0],[.97,.8],[1.08,0]],browUp:[[.34,0],[.44,1],[3.2,.9],[3.5,.2],[4.4,.2],[4.8,0]],wide:[[.4,0],[.48,.7],[.8,.5],[.9,0]],laugh:[[.32,0],[.46,1],[1.0,.7],[1.3,1],[3.3,.95],[3.55,0]],eyeSmile:[[1.6,0],[1.76,1],[3.2,1],[3.36,0],[3.7,0],[3.84,1],[4.5,1],[4.66,0]],smile:[[0,.4],[.2,0],[3.4,.6],[3.6,1],[4.7,1],[5.4,.4]],soft:[[0,.45],[3.4,.7],[5.8,.45]]},
 by:{leopard:{laugh:[[.36,0],[.5,.6],[1.0,.3],[1.3,.6],[2.0,.4],[2.5,0]],smirk:[[2.3,0],[2.6,1],[4.8,1],[5.4,0]],eyeSmile:[[3.7,0],[3.9,1],[4.3,1],[4.5,0]],half:[[1.8,0],[2.1,.4],[3.4,.4],[3.7,0]]}}},
/* 뒤로 돌기: 팔을 앞으로 → 뒤로 빼며 깊이 앉음 → 팔을 차올려 도약 → 웅크려 돎 → 펴서 발부터 착지 → 눌림에서 잠깐 멈춤 → 일어나며 한 팔 번쩍 */
flip:{T:7,air:[[.8,1.5,1.0]],k:{hp:[[0,-.01,-.006,0],[.22,0,.02,.02],[.56,0,-.18,-.075],[.68,0,-.17,-.065],[.8,0,.04,.02],[1.1,0,-.03,0],[1.4,0,.01,0],[1.5,0,-.03,0],[1.65,0,-.2,-.05],[1.86,0,-.185,-.05],[2.2,-.02,.02,.01],[2.42,-.045,-.012,.01],[4.7,-.045,-.012,.01],[5.4,-.01,-.006,0]],
 hr:[[0],[.22,-4,0,0],[.58,20,0,0],[.7,18,0,0],[.82,-8,0,0],[1.1,4,0,0],[1.5,4,0,0],[1.66,18,0,0],[1.86,17,0,0],[2.24,-4,8,-4],[2.44,-2,12,-5],[4.7,-2,12,-5],[5.4]],sp:[[0,2,0,0],[.24,-5,0,0],[.6,24,0,0],[.7,23,0,0],[.86,-10,0,0],[1.08,26,0,0],[1.24,20,0,0],[1.44,2,0,0],[1.68,24,0,0],[1.9,22,0,0],[2.3,-9,6,5],[2.5,-6,5,4],[4.7,-6,5,4],[5.45,2,0,0]],
 ch:[[0],[.26,-4,0,0],[.62,10,0,0],[.88,-10,0,0],[1.08,18,0,0],[1.24,14,0,0],[1.46,0,0,0],[1.7,12,0,0],[1.92,11,0,0],[2.34,-10,4,4],[2.55,-7,3,3],[4.7,-7,3,3],[5.5]],hd:[[0,2,0,-2],[.2,-4,0,0],[.6,8,0,0],[.7,-4,0,0],[.88,-22,0,0],[1.08,30,0,0],[1.26,14,0,0],[1.46,10,0,0],[1.7,22,0,0],[1.88,20,0,0],[2.02,2,2,2],[2.36,-12,6,-6],[2.6,-7,5,-9],[3.3,-7,5,-9],[3.5,2,5,-9],[3.72,-7,5,-9],[4.7,-6,4,-8],[5.5,2,0,-2]],
 aL:[[0,50,-68,.93,0],[.22,14,4,.92,0],[.4,60,-78,.96,0],[.58,138,-42,.97,0],[.64,138,-42,.97,0],[.74,60,-74,.97,0],[.88,22,70,1,0],[1.06,16,-30,.72,0],[1.24,16,-34,.72,0],[1.42,84,0,.95,0],[1.54,86,18,.98,0],[1.7,74,-28,.9,0],[1.9,72,-32,.88,0],[2.3,88,-50,.60,100],[4.7,88,-50,.60,100],[5.4,50,-68,.93,0]],
 aR:[[0,50,-68,.93,0],[.22,14,4,.92,0],[.4,60,-78,.96,0],[.58,138,-42,.97,0],[.64,138,-42,.97,0],[.74,60,-74,.97,0],[.89,22,72,1,0],[1.06,16,-30,.72,0],[1.24,16,-34,.72,0],[1.43,84,0,.95,0],[1.55,86,18,.98,0],[1.7,62,-46,.9,0],[1.92,40,-46,.62,0],[2.06,40,-20,.62,0],[2.26,84,66,1,0],[2.42,84,60,.96,0],[3.3,84,60,.96,0],[3.48,80,50,.84,0],[3.68,84,64,.98,0],[4.7,84,60,.95,0],[5.0,46,10,.75,0],[5.4,50,-68,.93,0]],
 wL:[[0],[.6,-16,0,0],[.9,14,0,0],[1.5,-16,0,0],[2.3,26,0,0],[4.7,26,0,0],[5.4]],wR:[[0],[.6,-16,0,0],[.9,14,0,0],[1.5,-16,0,0],[1.95,30,0,0],[2.34,-14,0,-70],[2.6,-4,0,-75],[4.7,-4,0,-75],[5.4]],
 fL:[[.7],[.82,0,.02,-.02,40],[.92,0,.1,.02,40],[1.08,-.01,.33,.12,22],[1.22,-.01,.32,.12,18],[1.42,.03,.02,.05,-12],[1.5,.05,0,0,0],[4.8,.05,0,0,0],[5.1,.02,.04,0,10],[5.3]],fR:[[.7],[.82,0,.02,-.02,40],[.92,0,.1,.02,40],[1.08,-.01,.31,.1,22],[1.22,-.01,.3,.1,18],[1.42,.03,.02,.03,-12],[1.5,.05,0,0,0],[2.0,.05,0,0,0],[2.2,.05,0,.02,20],[2.4,.05,0,.02,20],[4.7,.05,0,.02,20],[5.4]],
 fl:[[.78,0],[.88,-26],[1.36,-338],[1.5,-360]],er:[[0],[.6,18,0,0],[.9,26,0,0],[1.4,10,0,0],[1.7,22,4,0],[2.2,-10,4,0],[4.7,-4,4,0],[5.4]],tl:[[0],[.6,-12,0],[.9,26,0],[1.2,34,0],[1.6,16,0],[2.2,26,16],[2.6,20,-16],[3.0,20,16],[3.4,20,-16],[3.8,20,14],[4.2,20,-12],[5.2]],
 ey:[[0],[.08,0,.3],[.4,0,-.2],[.62,0,.6],[.8,0,.5],[1.0,0,0]],browDown:[[.1,0],[.3,1],[.74,1],[.84,0]],effort:[[.4,0],[.56,.8],[.76,.8],[.84,0],[1.5,0],[1.6,.7],[1.82,.6],[1.94,0]],oh:[[.8,0],[.92,.8],[1.3,.6],[1.46,0]],wide:[[.76,0],[.9,.7],[1.3,.7],[1.46,0]],browUp:[[.84,0],[.94,.8],[1.4,.6],[1.56,0],[1.86,0],[2.0,1],[4.6,.7],[5,0]],blink:[[.24,0],[.32,.9],[.42,0]],
 laugh:[[1.9,0],[2.08,1],[3.1,.9],[3.4,.3],[3.6,.9],[4.4,.7],[4.8,0]],smirk:[[1.8,0],[1.92,1],[2.1,0]],eyeSmile:[[2.5,0],[2.64,1],[3.2,1],[3.34,0]],winkL:[[3.4,0],[3.52,1],[3.9,1],[4.04,0]],smile:[[0,.4],[.3,0],[4.4,.6],[4.9,1],[6,.4]],soft:[[0,.45],[1.9,.45],[2.1,.7],[7,.45]]},
 by:{leopard:{laugh:[[1.9,0],[2.08,.5],[2.6,.3],[2.9,0]],smirk:[[1.8,0],[1.92,1],[5,1],[5.6,0]],eyeSmile:[[0,0]],half:[[2.3,0],[2.6,.5],[4.6,.5],[5,0]]}}}
};
/* 곡선 값: 앞뒤 키를 넘지 않는 허밋 곡선(블렌더의 자동 고정 손잡이와 같은 방식) */
function actV(K,t,o,B){var n=K.length,i=0,j,a,b,h,u,m=function(i,c){if(i<=0||i>=n-1)return 0;var p=(K[i][c]-K[i-1][c])/(K[i][0]-K[i-1][0]),q=(K[i+1][c]-K[i][c])/(K[i+1][0]-K[i][0]);return p*q<=0?0:2*p*q/(p+q);};
  if(t<=K[0][0]){for(j=0;j<B.length;j++)o[j]=K[0][j+1];return o;}if(t>=K[n-1][0]){for(j=0;j<B.length;j++)o[j]=K[n-1][j+1];return o;}
  while(t>K[i+1][0])i++;a=K[i];b=K[i+1];h=b[0]-a[0];u=(t-a[0])/h;for(j=0;j<B.length;j++){var c=j+1,u2=u*u,u3=u2*u;o[j]=(2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*m(i,c)+(3*u2-2*u3)*b[c]+(u3-u2)*h*m(i+1,c);}return o;}
function actGet(ch,k){var A=ACT[k];if(!A)return null;if(!A.C)A.C={};if(A.C[ch])return A.C[ch];var o={},x=A.by&&A.by[ch]||{},n,c={T:A.T,k:{},air:A.air||[]};
  for(n in A.k)o[n]=A.k[n];for(n in x)o[n]=x[n];   /* by: 동물마다 바꾸는 줄 */
  for(n in o){var B=AB[n]||[0],K=o[n].map(function(r){return r.length>1?r:[r[0]].concat(B);});c.k[n]=K;}return A.C[ch]=c;}
var _ae,_aq=[],_av=[];
function qe(i,x,y,z){return _aq[i].setFromEuler(_ae.set(x*DR,y*DR,z*DR,"YXZ"));}
/* 지금 상태에 맞는 연기 이름 */
function actName(R,st){if(!R.p2||st.gr||st.md==="air"||/[?&]noact/.test(location.search))return "";if(st.pod===1){var k=st.vm||"cheer",a1=R.ch+(R.sgn?2:1),ac=R.ac;if(k==="cheer"&&ACT[a1]){if(ac&&ac.k===a1&&ac.t*AS[R.ch].v>=ACT[a1].T){R.sgn=!R.sgn;a1=R.ch+(R.sgn?2:1);}return a1;}return ACT[k]?k:"";}if(st.pod===2&&ACT[R.ch+"l"])return R.ch+"l";if(st.pod)return ACT["pod"+st.pod]?"pod"+st.pod:"";if(st.idle)return st.idle>1&&ACT.wave?"wave":ACT.idle?"idle":"";return "";}
Rider.prototype.act=function(k,st,dt){
  var A=this.ac,me=this,B=this.b,r=this.r,S=AS[this.ch],i,n;
  if(!_ae){_ae=new T.Euler();for(i=0;i<8;i++){_aq.push(new Qn());_av.push(new V3());}}
  if(!A||A.ch!==this.ch){A=this.ac={ch:this.ch,k:"",t:0,sp:{},hv:new V3(),ps:new V3(),bt:Math.random()*2+1.5};}
  this.psd=1;if(A.k!==k||!this.acOn){if(A.k!==k&&this.acOn)this.mixFrom();A.k=k;A.t=0;}var C=actGet(this.ch,k),t=(A.t+=dt)*S.v,T_=C.T;if(t>=T_&&ACT[k].once)t=T_;else t%=T_;
  var g=function(n){return C.k[n]?actV(C.k[n],t,[],AB[n]||[0]):(AB[n]||[0]).slice();},c={},m=S.m,br=Math.sin(this.t*1.9),sw=Math.sin(this.t*.8);
  for(n in AB)c[n]=g(n);var rd=k==="ride";if(rd)this.rideK(c,st,dt,A);else A.k0="";
  /* 뛰는 구간: 포물선. air [[떠나는 때, 닿는 때, 높이]] */
  C.air.forEach(function(a){if(t>a[0]&&t<a[1]){var u=(t-a[0])/(a[1]-a[0]);c.up[0]+=4*u*(1-u)*a[2]*(S.v<.9?.8:1);}});
  var L=r.shiL.length()+r.fooL.length(),fy=.128,w=st.pod?.5:1,H=B.hips,PZ=this.p2,sy=.60+(.128-(this.fh==null?(this.fh=this.footY()):this.fh))-.012;
  /* 숨쉬기·무게 이동은 늘 깔림 */
  H.position.set(c.hp[0]*m+.004*sw,sy+c.hp[1]*(L/.63)+.003*br,c.hp[2]-.02);
  H.quaternion.copy(qe(0,c.hr[0],c.hr[1],c.hr[2]));B.spine.quaternion.copy(qe(0,c.sp[0]+.8*br,c.sp[1],c.sp[2]+.6*sw));B.chest.quaternion.copy(qe(0,c.ch[0]-1.3*br,c.ch[1],c.ch[2]+.5*sw));
  _aq[1].copy(H.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion);
  B.head.quaternion.copy(_aq[2].copy(_aq[1]).invert()).multiply(qe(0,c.hd[0]+.5*Math.sin(this.t*1.9-.6),c.hd[1]+1.2*Math.sin(this.t*.63),c.hd[2]-.7*sw));B.head.position.copy(r.head);
  /* 몸 전체: 돌기·공중제비·뛰기 */
  _aq[3].setFromEuler(_ae.set(c.fl[0]*DR,c.yw[0]*DR,0,"YXZ"));_aq[4].setFromAxisAngle(Y_,Math.PI/2);   /* 몸이 옆으로 서 있으므로 몸 기준으로 바꿈 */
  _aq[5].copy(_aq[4]).multiply(_aq[3]).multiply(_aq[4].invert());if(!st.pod)_aq[5].identity();var pc=_av[0].set(0,.80,0);if(!rd){this.turn.quaternion.copy(_aq[5]);this.turn.position.copy(pc).sub(_av[1].copy(pc).applyQuaternion(_aq[5]));this.turn.position.y+=c.up[0];}
  var bd=this.body,dk=c.dk,D=this.deck;bd.rotation.order="YXZ";bd.rotation.set(rd?c.rl*DR:0,Math.PI/2+(rd?c.yb*DR:0),0);bd.position.y=rd?c.lf:st.pod?0:.03;
  this.deck.visible=!st.pod;if(!st.pod){D.rotation.set(0,0,0);D.position.set(0,0,0);if(rd){D.rotation.set(dk[0]*DR,dk[1]*DR,dk[2]*DR,"ZXY");D.position.set(dk[3],dk[4],dk[5]);}}D.updateMatrix();
  var sh=rd?this.show(c,st,dt,A):0,SV=sh?A.SV:null;if(SV&&SV.id===15){c.er[0]+=(this.ch==="rabbit"?82:55)*SV.k;}this.body.updateWorldMatrix(true,true);if(rd&&c.hold&&!sh)this.reach(c,L,dt);
  for(i=0;i<2;i++){var s=i?"R":"L",x=i?-1:1,f=c["f"+s],p=_av[2],q=_av[3];q.set(FX[i]*w+f[0]*x,fy+f[1]*(L/.63),-.012+f[2]*(L/.63));if(rd)q.applyMatrix4(D.matrix);if(SV&&SV.ft>.01){var lg=SV["l"+s],la=lg[0]*DR,lb=lg[1]*DR;q.lerp(_av[4].set(x*Math.sin(lb),-Math.cos(lb)*Math.cos(la),Math.cos(lb)*Math.sin(la)).multiplyScalar(L*lg[2]).applyQuaternion(H.quaternion).add(_av[5].copy(r["thi"+s]).applyQuaternion(H.quaternion)).add(H.position),SV.ft);}p.set(x*(st.pod?.28:.42),.05,1);if(rd&&A.rs.trk&&A.rs.trk[0]>.01){var kw=Math.min(1,A.rs.trk[0]),kd=_av[4].copy(r["thi"+s]).applyQuaternion(H.quaternion).add(H.position).sub(q).negate().normalize();p.lerp(_av[5].set(x*.42,Math.max(.05,kd.z),Math.max(.12,-kd.y)),kw);}if(c.kn[0]>.01)p.lerp(_av[5].set(x*.35,1,.25),c.kn[0]);limb(this,"thi"+s,"shi"+s,"foo"+s,q,p,1.12);
    var pb=B["shi"+s];pb.updateWorldMatrix(true,false);_m.copy(this.body.matrixWorld).invert().multiply(pb.matrixWorld);_iv.setFromRotationMatrix(_m).invert();if(rd)_iv.multiply(D.quaternion);B["foo"+s].quaternion.copy(_iv).multiply(qe(0,f[3],st.pod?x*14:(i?-7:9),0));if(SV&&SV.ft>.01)B["foo"+s].quaternion.slerp(qe(1,SV.id===14?6:24,0,0),SV.ft);}
  /* 팔: 어깨에서 방향·높이·뻗음으로. 방향으로 섞으므로 손이 저절로 호를 그림 */
  _m.copy(this.body.matrixWorld).invert().multiply(B.chest.matrixWorld);_aq[6].setFromRotationMatrix(_m);
  for(i=0;i<2;i++){s=i?"R":"L";x=i?-1:1;var a=c["a"+s],W=c["w"+s];if(a[1]>0){a[0]+=(S.az||0)*Math.min(1,a[1]/40);a[1]*=S.ae||1;}var az=a[0]*DR,el=a[1]*DR,le=(r["far"+s].length()+r["han"+s].length())*a[2],S0=_av[4].copy(r["uar"+s]).applyMatrix4(_m);
    var d=_av[5].set(x*Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));p=_av[2].set(x*(.55+.3*Math.max(0,a[1]/90)),-1,-.55);p.lerp(_av[6].set(x*.4,-.1,-1),Math.max(0,Math.min(1,(-a[1]-25)/40)));p.lerp(_av[6].set(x,.15,-.45),a[3]/100);   /* 내린 팔은 팔꿈치가 뒤로, a[3] 이면 옆으로(허리 손) */
   p.applyQuaternion(_aq[6]);d.applyQuaternion(_aq[6]);
    q=_av[3].copy(S0).addScaledVector(d,le);if(PZ&&PZ[2]>.1)q.x+=x*PZ[2]*.35*Math.max(0,1-Math.abs(a[1]+90)/60);var hw=rd&&c.hold?c.hold[i]:0;if(hw>.02){var gq=_av[6].fromArray(c.gp[i]).applyMatrix4(D.matrix),gl=_av[5].copy(S0).sub(gq);gq.addScaledVector(gl.normalize(),.075*(L/.63));handArc(S0,q,gq,hw);}limb(this,"uar"+s,"far"+s,"han"+s,q,p,1+(SV?.45:.18)*hw);
    /* 비틂은 아래팔과 손이 나눠 가짐 */
    var ax=_av[6].copy(r["han"+s]).normalize();B["far"+s].quaternion.multiply(_aq[7].setFromAxisAngle(ax,x*W[2]*.5*DR));B["han"+s].quaternion.setFromAxisAngle(ax,x*W[2]*.5*DR).multiply(qe(0,0,x*W[1],-x*W[0]));}
  /* 꼬리·귀: 연기 + 몸의 움직임을 뒤늦게 따라오는 용수철 */
  var hs=_av[7].copy(H.position);hs.y+=c.up[0];if(dt>0){var vx=(hs.x-A.ps.x)/dt,vy=(hs.y-A.ps.y)/dt,vf=(c.fl[0]-(A.pf||0))/dt*DR;if(Math.abs(vf)>30)vf=0;A.ps.copy(hs);A.pf=c.fl[0];
    var spr=function(n,to,k,dm){var s=A.sp[n]||(A.sp[n]=[to,0]),h=dt/2,j;for(j=0;j<2;j++){s[1]+=((to-s[0])*k-s[1]*dm)*h;s[0]+=s[1]*h;}return s[0];},cl=function(v,l){return v<-l?-l:v>l?l:v;};
    var wag=c.tl[1]*DR+.10*Math.sin(this.t*1.7),tp=c.tl[0]*DR,h1=(c.hr[1]+c.sp[1])*DR;
    var y1=spr("y1",wag*S.t-cl(vx*.5,.5),60,7),y2=spr("y2",y1*1.05,48,6),y3=spr("y3",y2*1.05,40,5.5),p1=spr("p1",tp-cl(vy*.22,.6)+cl(vf*.10,.7),60,8),p2=spr("p2",p1,48,6.5),p3=spr("p3",p2,40,6);
    B.tai1.rotation.set(p1*.55-c.hr[0]*DR*.5,y1*.65,0);B.tai2.rotation.set(p2*.45,y2*.6,0);B.tai3.rotation.set(p3*.45,y3*.65,0);
    var eb=spr("eb",c.er[0]*DR-cl(vy*.12,.5)-c.hd[0]*DR*.10,130,10),eo=spr("eo",c.er[1]*DR+cl(vx*.12,.15),110,11),es=c.er[2]*DR,ef=this.ch==="rabbit"?1.35:1,tw=A.tw>0?Math.sin((A.tw-=dt)*50)*.16*Math.min(1,A.tw*8):0;if(A.tw<=0||A.tw==null){A.tn=(A.tn==null?2:A.tn)-dt;if(A.tn<0){A.tw=.28;A.tn=2.5+Math.random()*4;}}
    B.earL.rotation.set(-eb*ef,0,-eo+tw);B.earR.rotation.set((-eb-es)*ef,0,eo);}
  this.wind(st);
  /* 표정: 모프마다 따로. 눈을 감는 표정일 때는 깜빡이지 않음 */
  var F={},cz=0;for(n in C.k)if(!AB[n]){F[n]=Math.max(0,Math.min(1,g(n)[0]));if(/^(eyeSmile|happy|blink|hurt|wink)/.test(n))cz=Math.max(cz,F[n]);}
  if(c.F){F=c.F;["eyeSmile","happy","hurt","dizzy","winkL"].forEach(function(n){cz=Math.max(cz,F[n]||0);});}
  F.soft=(F.soft||0)*(1-cz);F.half=(F.half||0)*(1-cz);F.wide=(F.wide||0)*(1-cz);F.smile=(F.smile||0)*(1-(F.laugh||0));   /* 겹치면 안 되는 표정끼리는 하나만 */
  A.bt-=dt;if(A.bt<-.16)A.bt=1.8+Math.random()*2.8;if(A.bt<0&&cz<.15){var bu=-A.bt/.16;F.blink=Math.max(F.blink||0,bu<.4?bu/.4:1-(bu-.4)/.6);}
  var gx=c.ey[0],gy=c.ey[1];F.lookL=Math.max(0,gx);F.lookR=Math.max(0,-gx);F.lookU=Math.max(0,gy);F.lookD=Math.max(0,-gy);this.fc={};
  (this.mm||[]).forEach(function(q){var d=q.morphTargetDictionary,f=q.morphTargetInfluences,n;if(d.happy!=null&&d.eyeSmile==null)F.happy=Math.max(F.eyeSmile||0,F.laugh||0);   /* 부분 표정이 없는 예전 모델 */
    for(n in d)if(n!=="hat")f[d[n]]=(F[n]||0);});
};
/* 쉬는 자세의 발목 높이(엉덩이를 .6 에 두었을 때) */
Rider.prototype.footY=function(){var r=this.r;return .6+r.thiL.y+r.shiL.y+r.fooL.y;};
/* 연기와 달리는 자세 사이를 0.25초 섞음 */
Rider.prototype.mixIn=function(dt){var M=this.xm;if(!M)return;M.t+=dt;var k=Math.min(1,M.t/.28);k=k*k*(3-2*k);for(var n in M.q){var b=this.b[n];if(!b)continue;_q.copy(M.q[n]);b.quaternion.copy(_q.slerp(b.quaternion,k));if(M.p[n])b.position.lerp(M.p[n],1-k);}if(k>=1)this.xm=null;};
Rider.prototype.mixFrom=function(){var o={t:0,q:{},p:{}},n;for(n in this.b){if(n.indexOf("w_")===0)continue;o.q[n]=this.b[n].quaternion.clone();o.p[n]=this.b[n].position.clone();}this.xm=o;};
/* ───── 달리는 자세(12-24): 상태(빠르기·날 세움·웅크림·공중 시간)를 용수철로 따라가 자세를 섞음. 물리·판정 값은 읽기만 함 ─────
   날을 세우면 발끝 쪽 돌기는 골반을 앞으로 밀고, 뒤꿈치 쪽 돌기는 앉음. 날이 바뀌는 순간 몸이 떴다가 다시 눌림. 눈 → 고개 → 어깨 → 골반 순서로 따라감 */
/* ───── 동물별 전용 동작(12-24): 승리 둘(이름+1, +2)·아쉬움 하나(이름+l). 컨셉 그림의 세 컷을 이어지는 동작으로 옮김 ─────
   sig(길이, 뛰는 구간, [[때, 머무는 시간, 자세], …]): 적지 않은 부위는 앞 자세를 그대로 씀. 가슴 → 팔 → 고개 → 손목 → 꼬리 순서로 조금씩 늦게 따라옴 */
function sig(T_,air,L){var LG={ch:.03,aL:.045,aR:.045,hd:.07,wL:.08,wR:.08,er:.05,tl:.11,ey:-.05},k={},c={},f0,M={},n;
  for(n in AB)c[n]=AB[n].slice();L.forEach(function(l){for(var m in l[2].fc||{})M[m]=1;});var first=null,fc={};
  L.forEach(function(l,i){var t=l[0],h=l[1],p=l[2],z=t<=0||t>=T_,n;if(t>=T_){for(n in AB)c[n]=first[n];fc=f0;}
    for(n in p)if(n!=="fc")c[n]=typeof p[n]==="number"?[p[n]]:p[n].concat(AB[n].slice(p[n].length));if(p.fc)fc=p.fc;if(!i){first={};for(n in c)first[n]=c[n];f0=fc;}
    var put=function(n,v,g){(k[n]=k[n]||[]).push([t+(z?0:g)].concat(v));if(h>0)k[n].push([t+h+(z?0:g)].concat(v));};
    for(n in AB)put(n,c[n],LG[n]||0);for(n in M)put(n,[fc[n]||0],.02);});
  return {T:T_,air:air,k:k};}
(function(){
var HL={aL:[88,-50,.6,100],wL:[26,0,0]},HR={aR:[88,-50,.6,100],wR:[26,0,0]},DN={aL:[46,-70,.93,0],aR:[46,-70,.93,0],wL:[6,0,0],wR:[6,0,0]},CX={aL:[-30,-46,.52,45],aR:[-34,-36,.50,50],wL:[0,0,0],wR:[0,0,0]},
 CR={aL:[-12,-30,.70,62],aR:[-14,-20,.72,62],wL:[8,0,0],wR:[8,0,0]},CP={aL:[-4,-34,.80,60],aR:[-4,-22,.82,60],wL:[22,0,0],wR:[22,0,0]},
 P=function(){var o={},i,n;for(i=0;i<arguments.length;i++)for(n in arguments[i])o[n]=arguments[i][n];return o;},Z={hp:[0,-.012,0],hr:[2,0,0],sp:[2,0,0],ch:[0,0,0],hd:[2,0,0],fL:[0,0,0,0],fR:[0,0,0,0],tl:[8,0],er:[0,0,0],ey:[0,0]},
 WA={aR:[84,52,.94,0],wR:[-8,-18,-75]},WB={aR:[66,58,.88,0],wR:[-8,16,-75]},SL={hp:[0,-.04,-.02],hr:[7,0,0],sp:[16,0,0],ch:[13,0,0],hd:[30,0,3],aL:[24,-80,.95,0],aR:[24,-80,.95,0],tl:[-28,0],er:[34,12,0],ey:[0,-.6]};
/* 포포 1: 냅다 뛰어올라 하늘 찌르기 */
ACT.fox1=sig(4.6,[[.46,.92,.32]],[[0,0,P(Z,DN,{fc:{smile:.6}})],[.32,.04,{hp:[0,-.16,-.04],hr:[16,0,0],sp:[22,0,0],ch:[12,0,0],hd:[-10,0,0],aL:[104,-38,.8,90],aR:[104,-38,.8,90],tl:[-16,0],er:[20,0,0],fc:{effort:.6,smile:1}}],
 [.50,0,{hp:[0,.03,.01],hr:[-6,-8,0],sp:[-8,-6,-4],ch:[-8,-4,-6],hd:[-16,0,4],aL:[104,-22,.8,80],aR:[76,48,.9,60],wR:[0,0,0],fL:[0,.05,0,34],fR:[0,.03,-.02,36],tl:[30,0],er:[-10,0,0],fc:{laugh:1,oh:.3}}],
 [.70,0,{aR:[46,84,1,0],fL:[0,.24,.10,16],fR:[0,.10,-.12,48],tl:[6,-18],ey:[0,.7]}],[.92,0,{fL:[.02,0,0,4],fR:[.02,0,0,4],aR:[56,70,1,0]}],
 [1.06,0,{hp:[0,-.13,-.03],hr:[12,0,0],sp:[13,0,0],ch:[6,0,0],hd:[2,0,0],aR:[50,30,.7,20],aL:[80,-30,.8,30],fL:[.03,0,0,0],fR:[.03,0,0,0],tl:[34,0],ey:[0,0],fc:{laugh:.8}}],
 [1.42,.5,P(HL,{hp:[.045,.0,.01],hr:[-3,8,-5],sp:[-5,4,7],ch:[-7,4,6],hd:[-9,4,-6],aR:[42,82,1,0],wR:[-6,0,-30],fR:[.03,.0,.03,8],tl:[24,22],er:[-6,0,0],ey:[0,.3],fc:{smile:1,browUp:.5,laugh:.5}})],
 [2.3,.9,{hp:[.05,-.012,.01],hd:[-4,10,-10],sp:[-3,4,7],aR:[40,78,.98,0],tl:[24,-20],ey:[0,0],fc:{winkL:1,smile:1}}],[3.6,.1,{hd:[-6,-4,4],aR:[60,40,.7,20],tl:[20,14],fc:{smile:1,browUp:.3}}],[4.6,0,{}]]);
/* 포포 2: 허리에 손 얹고 으스대며 손 흔들기 */
ACT.fox2=sig(5.2,[],[[0,0,P(Z,DN,{fc:{smile:.6}})],[.3,0,{hp:[-.02,-.05,-.01],hr:[6,0,0],sp:[7,0,0],hd:[10,-6,0],aL:[70,-30,.75,40]}],
 [.62,.45,P(HL,{hp:[.05,.006,.01],hr:[-3,10,-6],sp:[-6,4,8],ch:[-9,4,5],hd:[-14,2,-5],fR:[.04,0,.04,10],tl:[26,18],er:[-8,0,0],fc:{smirk:1,half:.35,browUp:.5}})],
 [1.38,0,P(WA,{hd:[-6,12,-12],tl:[24,-18],fc:{smile:1,eyeSmile:1}})],[1.62,0,WB],[1.86,0,P(WA,{hd:[-5,8,-10]})],[2.1,0,WB],[2.34,0,WA],[2.58,0,P(WB,{hd:[-5,-8,8],tl:[24,20],fc:{laugh:.9,eyeSmile:.8}})],[2.82,0,WA],[3.06,0,WB],
 [3.5,.75,P(HR,{hp:[-.045,.004,.01],hr:[-4,-8,5],sp:[-7,-4,-6],ch:[-11,0,-4],hd:[-15,-6,6],fR:[.0,0,0,0],fL:[.04,0,.04,10],tl:[30,-20],fc:{smirk:1,half:.3}})],[5.2,0,{}]]);
/* 포포 아쉬움: 고개 숙였다가 머리 긁적, 어깨 으쓱 */
ACT.foxl=sig(6.4,[],[[0,.5,P(Z,SL,{fc:{browSad:1,half:.4}})],[1.2,.35,{sp:[17,0,0],ch:[15,0,0],hd:[33,0,4],fc:{browSad:1,blink:1,oh:.3}}],
 [2.0,0,{hp:[.02,-.02,-.01],hr:[4,4,-2],sp:[8,4,4],ch:[5,4,4],hd:[14,10,10],aR:[76,44,.50,70],wR:[34,0,-40],tl:[-8,10],er:[18,6,0],ey:[.6,-.2],fc:{browSad:.8,smile:.5}}],[2.18,0,{aR:[72,49,.47,70],wR:[14,0,-40]}],[2.36,0,{aR:[76,44,.50,70],wR:[34,0,-40]}],[2.54,0,{aR:[72,49,.47,70],wR:[14,0,-40],hd:[13,6,11]}],[2.72,0,{aR:[76,44,.50,70],wR:[34,0,-40]}],[2.9,.2,{aR:[72,49,.47,70],wR:[14,0,-40]}],
 [3.6,.9,{hp:[0,-.006,0],hr:[0,0,0],sp:[-1,0,0],ch:[-6,0,0],hd:[-2,-4,13],aL:[66,-22,.66,0],aR:[66,-22,.66,0],wL:[-30,0,95],wR:[-30,0,95],tl:[8,-16],er:[6,8,0],ey:[0,.1],fc:{smile:1,eyeSmile:.7,browSad:.7}}],
 [5.0,.3,P(DN,{sp:[6,0,0],ch:[4,0,0],hd:[8,2,4],tl:[2,8],fc:{smile:.7,browSad:.5}})],[6.4,0,{}]]);
/* 뭉치 1: 배를 번갈아 두드리며 껄껄 */
var B1={aL:[-4,-58,.60,55],aR:[-4,-46,.60,55],wL:[10,0,0],wR:[-14,0,0]},B2={aL:[-4,-46,.60,55],aR:[-4,-58,.60,55],wL:[-14,0,0],wR:[10,0,0]};
ACT.bear1=sig(5.4,[],[[0,0,P(Z,DN,{fL:[.05,0,0,0],fR:[.05,0,0,0],fc:{smile:.6}})],[.5,0,P(B1,{hp:[0,-.03,0],hr:[4,0,0],sp:[8,0,0],hd:[16,0,0],ey:[0,-.5],fc:{smile:1}})],[.78,0,P(B2,{hp:[.02,-.02,0],hd:[13,0,4]})],[1.06,0,P(B1,{hp:[-.02,-.03,0],hd:[16,0,-4]})],[1.34,0,P(B2,{hp:[.02,-.02,0],hd:[8,0,0]})],
 [1.7,0,P(B1,{hp:[0,.0,.03],hr:[-6,0,0],sp:[-9,0,0],ch:[-9,0,0],hd:[-15,0,0],ey:[0,0],er:[-6,4,0],fc:{laugh:1,eyeSmile:1}})],[1.92,0,{sp:[-5,0,3],hd:[-9,0,3]}],[2.14,0,{sp:[-9,0,0],hd:[-15,0,0]}],[2.36,0,{sp:[-5,0,-3],hd:[-9,0,-3]}],[2.58,0,{sp:[-9,0,0],hd:[-15,0,0]}],[2.8,0,{sp:[-5,0,2],hd:[-9,0,2]}],[3.02,.1,{sp:[-9,0,0],hd:[-14,0,0]}],
 [3.6,.9,{hp:[.03,-.02,0],hr:[0,6,-3],sp:[-2,4,4],ch:[-3,4,3],hd:[0,6,-8],aR:[78,-6,.8,10],wR:[-20,0,60],aL:[-4,-54,.60,55],fc:{smile:1,eyeSmile:.8}}],[5.4,0,{}]]);
/* 뭉치 2: 두 팔 만세 */
ACT.bear2=sig(5,[[.62,.96,.15]],[[0,0,P(Z,DN,{fL:[.05,0,0,0],fR:[.05,0,0,0],fc:{smile:.6}})],[.44,.06,{hp:[0,-.13,-.04],hr:[16,0,0],sp:[20,0,0],ch:[10,0,0],hd:[-6,0,0],aL:[104,-36,.85,90],aR:[104,-36,.85,90],fc:{effort:.7,smile:.6}}],
 [.72,0,{hp:[0,.02,0],hr:[-6,0,0],sp:[-9,0,0],ch:[-9,0,0],hd:[-14,0,0],aL:[78,70,1,50],aR:[78,70,1,50],wL:[-14,0,-50],wR:[-14,0,-50],fL:[.08,.03,0,24],fR:[.08,.03,0,24],er:[-10,0,0],fc:{laugh:1,browUp:1}}],[.96,0,{fL:[.09,0,0,0],fR:[.09,0,0,0]}],
 [1.12,0,{hp:[0,-.11,-.02],hr:[8,0,0],sp:[6,0,0],ch:[0,0,0],hd:[2,0,0],aL:[80,46,.95,0],aR:[80,46,.95,0]}],[1.5,.1,{hp:[.03,.0,.01],hr:[-3,0,-3],sp:[-6,0,5],ch:[-8,0,4],hd:[-10,0,-6],aL:[80,70,1,0],aR:[80,62,1,0],fc:{laugh:1,eyeSmile:1}}],
 [2.0,.1,{hp:[-.03,-.01,.01],hr:[-3,0,3],sp:[-6,0,-5],ch:[-8,0,-4],hd:[-10,0,6],aL:[80,62,1,0],aR:[80,70,1,0]}],[2.5,.1,{hp:[.03,.0,.01],hr:[-3,0,-3],sp:[-6,0,5],ch:[-8,0,4],hd:[-10,0,-6],aL:[80,70,1,0],aR:[80,62,1,0]}],[3.0,.4,{hp:[0,-.01,.01],hr:[-3,0,0],sp:[-7,0,0],ch:[-8,0,0],hd:[-12,0,0],aL:[80,66,1,0],aR:[80,66,1,0]}],
 [3.9,.2,{hp:[0,-.03,0],hr:[3,0,0],sp:[4,0,0],ch:[2,0,0],hd:[6,0,0],aL:[60,-40,.85,0],aR:[60,-40,.85,0],wL:[6,0,0],wR:[6,0,0],fc:{smile:1,eyeSmile:.5}}],[5,0,{}]]);
/* 뭉치 아쉬움: 털썩 주저앉아 배를 만짐 */
var ST={hp:[0,-.43,-.12],hr:[-8,0,0],sp:[18,0,0],ch:[10,0,0],fL:[.10,.02,.40,-34],fR:[.10,.02,.40,-34],kn:1};
ACT.bearl=sig(8,[],[[0,.5,P(Z,SL,{fL:[.04,0,0,0],fR:[.04,0,0,0],fc:{browSad:1}})],[.95,0,{hp:[0,-.16,-.06],hr:[22,0,0],sp:[18,0,0],hd:[4,0,0],aL:[110,-40,.9,0],aR:[110,-40,.9,0],fc:{oh:.7,wide:.6}}],[1.22,0,P(ST,{hp:[0,-.46,-.12],hd:[24,0,0],aL:[96,-34,.9,0],aR:[96,-34,.9,0],er:[24,8,0],fc:{hurt:.8}})],[1.42,.9,{hp:[0,-.42,-.12],sp:[13,0,0],hd:[8,0,0],aL:[70,-66,.86,0],aR:[70,-66,.86,0],er:[10,8,0],ey:[0,0],fc:{browSad:1,oh:.45,browUp:.4}}],
 [2.9,.3,{sp:[20,0,0],ch:[14,0,0],hd:[24,0,5],aL:[-4,-60,.58,45],aR:[-4,-54,.60,45],er:[34,12,0],ey:[0,-.7],fc:{browSad:1,half:.4,pout:.6}}],[3.7,.2,{hd:[22,10,7],sp:[19,0,3]}],[4.5,.2,{hd:[22,-10,-7],sp:[19,0,-3]}],[5.3,.5,{hd:[30,0,3],sp:[23,0,0],fc:{browSad:1,blink:1,oh:.35}}],
 [6.5,0,{hp:[0,-.22,-.05],hr:[26,0,0],sp:[22,0,0],ch:[8,0,0],hd:[4,0,0],aL:[40,-50,.9,0],aR:[40,-50,.9,0],fL:[.07,0,.05,0],fR:[.07,0,.05,0],kn:.4,fc:{effort:.6,browSad:.6}}],[8,0,{}]]);
/* 솜이 1: 돌아섰다가 어깨 너머로 보고, 돌아 나와 인사 */
ACT.rabbit1=sig(6.6,[],[[0,0,P(Z,DN,{fc:{soft:.6,smile:.4}})],[.25,0,{hp:[0,-.03,0],ch:[0,-10,0],hd:[2,-16,0],fL:[0,.05,.02,12]}],[.55,0,{yw:-90,fL:[0,0,0,0],fR:[0,.05,.02,12],hd:[2,-10,0]}],[.85,.5,{yw:-150,hp:[0,0,0],ch:[-3,0,0],hd:[-3,0,0],fR:[0,0,0,0],er:[-8,0,0],fc:{blink:1}}],
 [1.75,.7,P(HL,{hp:[.04,0,0],hr:[0,8,-5],sp:[-2,18,6],ch:[-2,22,4],hd:[-4,60,-6],ey:[.5,0],er:[0,0,14],fc:{smirk:1,half:.3}})],[2.75,0,{yw:-250,hp:[0,-.02,0],hr:[2,0,0],sp:[2,8,0],ch:[0,10,0],hd:[0,30,0],aL:[80,-24,.95,0],aR:[70,-40,.9,0],wL:[0,0,0],fR:[0,.05,.02,14],ey:[0,0]}],[3.05,.05,{yw:-360,sp:[-2,0,0],ch:[-4,0,0],hd:[-6,0,0],fR:[0,0,0,0],fc:{smile:.8}}],
 [3.6,1.1,{hp:[0,-.07,-.05],hr:[16,0,0],sp:[18,0,0],ch:[10,0,0],hd:[10,8,4],aR:[-26,-30,.50,45],wR:[10,0,0],aL:[128,-26,.96,0],wL:[-24,0,0],fR:[-.03,.02,-.13,22],er:[-16,8,0],fc:{blink:1,smile:.8}}],[5.3,.3,{hp:[0,.004,0],hr:[0,0,0],sp:[-3,0,0],ch:[-4,0,0],hd:[-5,-4,-5],aL:[60,-60,.93,0],aR:[52,-62,.92,0],fR:[0,0,0,0],er:[-4,0,12],fc:{smile:1,soft:.6}}],[6.6,0,{yw:-360}]]);
/* 솜이 2: 가장 높이 뛰고 새침하게 착지 */
ACT.rabbit2=sig(5,[[.56,1.2,.56]],[[0,0,P(Z,DN,{fc:{soft:.5,smile:.3}})],[.42,.04,{hp:[0,-.20,-.05],hr:[20,0,0],sp:[24,0,0],ch:[12,0,0],hd:[-10,0,0],aL:[106,-34,.85,90],aR:[106,-34,.85,90],er:[34,0,0],ey:[0,.5],fc:{browDown:.4,smile:.4}}],
 [.60,0,{hp:[0,.03,.01],hr:[-6,0,0],sp:[-9,0,0],ch:[-8,0,0],hd:[-12,0,0],aL:[92,26,.95,60],aR:[92,26,.95,60],fL:[0,.03,-.02,46],fR:[0,.03,-.02,46],er:[24,0,0]}],[.86,.06,{aL:[90,14,1,0],aR:[90,14,1,0],wL:[-20,0,0],wR:[-20,0,0],fL:[.12,.12,-.05,44],fR:[.12,.12,-.05,44],er:[-18,14,0],fc:{laugh:1,eyeSmile:.6}}],[1.2,0,{fL:[0,0,0,8],fR:[0,0,0,8]}],
 [1.36,0,{hp:[0,-.12,-.03],hr:[10,0,0],sp:[10,0,0],ch:[4,0,0],hd:[6,0,0],aL:[88,-20,.9,0],aR:[88,-20,.9,0],fL:[0,0,0,0],fR:[0,0,0,0],er:[14,0,0],fc:{smile:.5}}],
 [1.85,.5,P(CR,{hp:[.045,.004,.01],hr:[-2,-10,-5],sp:[-4,-6,6],ch:[-6,-4,4],hd:[-10,-28,6],fR:[.02,0,.04,10],er:[-4,0,0],fc:{blink:1,smile:.6}})],[2.7,.45,{hd:[-6,6,-4],ey:[.5,0],fc:{half:.4,smirk:1}}],[3.5,.35,{hd:[-11,-30,6],ey:[0,0],fc:{blink:1,smile:.7}}],[5,0,{}]]);
/* 솜이 아쉬움: 발을 구르고 홱 돌아섬 */
var FF={aL:[60,-56,.78,30],aR:[60,-56,.78,30],wL:[20,0,0],wR:[20,0,0]};
ACT.rabbitl=sig(6.8,[],[[0,.3,P(Z,FF,{hp:[0,-.03,0],hr:[6,0,0],sp:[9,0,0],ch:[6,0,0],hd:[12,0,0],er:[24,0,0],ey:[0,-.2],fc:{angry:.7,pout:.6}})],[.62,0,{hp:[-.05,.004,0],hr:[0,0,5],sp:[2,0,-5],ch:[-4,0,-4],hd:[-2,0,-5],fL:[0,.22,.08,6],er:[-14,0,0]}],[.80,0,{hp:[-.02,-.07,0],hr:[8,0,2],sp:[13,0,-2],ch:[8,0,0],hd:[14,0,3],fL:[0,0,0,0],er:[32,0,0]}],
 [1.10,0,{hp:[-.05,.004,0],hr:[0,0,5],sp:[2,0,-5],ch:[-4,0,-4],hd:[-2,0,-5],fL:[0,.24,.08,6],er:[-14,0,0]}],[1.28,.35,{hp:[-.02,-.08,0],hr:[9,0,2],sp:[14,0,-2],ch:[9,0,0],hd:[15,0,3],fL:[0,0,0,0],er:[34,0,0]}],
 [1.95,0,{yw:-60,hp:[0,-.01,0],hr:[0,0,0],sp:[0,-8,0],ch:[-3,-12,0],hd:[-8,-40,0],fR:[0,.05,0,10],er:[-6,0,0]}],[2.25,1.0,P(CR,{yw:-140,hp:[.03,.004,0],sp:[-3,0,4],ch:[-5,0,3],hd:[-9,-6,4],fR:[0,0,0,0],er:[-12,0,0],fc:{blink:1,pout:.8}})],
 [3.7,.55,{sp:[-1,14,3],ch:[-3,20,2],hd:[2,56,-4],ey:[.7,0],er:[4,0,20],fc:{browSad:.6,half:.3,pout:.4}}],[4.6,.5,{sp:[-3,0,4],ch:[-5,-4,3],hd:[-10,-14,5],ey:[0,0],er:[-12,0,0],fc:{blink:1,pout:.8}}],[5.6,0,{yw:-60,hp:[0,-.02,0],hr:[2,0,0],sp:[4,0,0],ch:[2,0,0],hd:[8,10,0],fL:[0,.05,0,10],aL:[60,-56,.8,20],aR:[60,-56,.8,20],fc:{angry:.4,pout:.6}}],[6.0,.1,{yw:0,fL:[0,0,0,0],hd:[12,0,0]}],[6.8,0,{}]]);
/* 단풍 1: 두 팔 벌려 꼭 안기 */
ACT.panda1=sig(5.8,[],[[0,0,P(Z,DN,{fc:{smile:.6,soft:.4}})],[.5,.25,{hd:[4,0,15],sp:[2,0,-3],hp:[-.02,-.01,0],tl:[20,16],fc:{smile:1,eyeSmile:.6}}],[1.15,.5,{hp:[.02,.0,.02],hr:[-3,0,-2],sp:[-7,0,2],ch:[-8,0,0],hd:[-6,0,-8],aL:[62,4,1,0],aR:[62,4,1,0],wL:[-24,0,40],wR:[-24,0,40],fL:[.02,0,.05,0],tl:[34,-16],er:[-8,6,0],fc:{laugh:1,browUp:.6}}],
 [2.1,.25,P(CP,{hp:[0,-.03,0],hr:[4,0,0],sp:[9,0,0],ch:[8,0,0],hd:[13,0,-10],fL:[.02,0,.0,0],tl:[26,10],er:[16,0,0],fc:{eyeSmile:1,smile:1}})],[2.75,.05,{hp:[-.03,-.03,0],sp:[9,8,-5],hd:[13,6,12],tl:[26,-14]}],[3.3,.05,{hp:[.03,-.03,0],sp:[9,-8,5],hd:[13,-6,-12],tl:[26,14]}],[3.85,.3,{hp:[0,-.03,0],sp:[9,0,-2],hd:[13,0,14],tl:[26,-10]}],[5.8,0,{}]]);
/* 단풍 2: 늘어지게 기지개 켜고 손 흔들기 */
ACT.panda2=sig(6.4,[],[[0,0,P(Z,DN,{fc:{half:.5,smile:.4}})],[.5,0,{hp:[0,-.05,-.01],sp:[10,0,0],ch:[6,0,0],hd:[14,0,0],aL:[30,-20,.6,30],aR:[30,-20,.6,30],fc:{half:.7,oh:.3}}],
 [1.25,.55,{hp:[0,.03,.02],hr:[-5,0,0],sp:[-9,0,5],ch:[-12,0,4],hd:[-18,0,8],aL:[40,84,1,0],aR:[46,78,1,0],wL:[-24,0,-40],wR:[-24,0,-40],fL:[0,.01,0,18],fR:[0,.01,0,18],tl:[40,0],er:[20,8,0],fc:{blink:1,oh:1}}],[2.25,.15,{hp:[0,-.05,-.01],hr:[5,0,0],sp:[9,0,0],ch:[6,0,0],hd:[13,0,0],aL:[60,-50,.9,0],aR:[60,-50,.9,0],wL:[6,0,0],wR:[6,0,0],fL:[0,0,0,0],fR:[0,0,0,0],tl:[0,10],er:[10,6,0],fc:{half:.7}}],
 [2.8,.15,{hd:[2,0,0],sp:[0,0,0],ch:[-2,0,0],hp:[0,-.004,0],ey:[0,.2],fc:{wide:.7,oh:.4,browUp:1}}],[3.35,0,P(HL,WA,{hp:[.04,0,.01],hr:[-2,6,-4],sp:[-3,4,5],ch:[-4,4,4],hd:[0,6,-10],tl:[24,-14],ey:[0,0],fc:{smile:1,half:.3}})],[3.65,0,WB],[3.95,0,WA],[4.25,0,P(WB,{hd:[0,2,10],tl:[24,14],fc:{laugh:.8,eyeSmile:1}})],[4.55,0,WA],[4.85,.1,WB],[5.5,.1,P(DN,{hp:[0,-.02,0],hr:[2,0,0],sp:[4,0,0],ch:[0,0,0],hd:[4,0,4],fc:{half:.4,smile:.7}})],[6.4,0,{}]]);
/* 단풍 아쉬움: 축 늘어져 앉아 꾸벅 */
ACT.pandal=sig(8.4,[],[[0,.5,P(Z,SL,{fc:{browSad:1,half:.4}})],[1.1,0,{hp:[0,-.2,-.06],hr:[22,0,0],sp:[18,0,0],hd:[10,0,0],aL:[100,-46,.9,0],aR:[100,-46,.9,0],fc:{browSad:1,half:.6}}],[1.5,.7,P(ST,{hd:[12,0,4],aL:[34,-70,.8,0],aR:[34,-70,.8,0],tl:[10,14],er:[20,10,0],fc:{browSad:1,pout:.5}})],
 [2.9,.3,{sp:[24,0,8],ch:[14,0,4],hd:[20,0,14],er:[30,14,0],ey:[0,-.6],fc:{half:.8,browSad:.6}}],[3.9,.2,{sp:[28,0,9],hd:[34,0,16],fc:{blink:1,browSad:.4}}],[4.35,0,{sp:[18,0,4],hd:[4,0,4],er:[-6,0,0],ey:[0,.2],fc:{wide:.8,browUp:.8,oh:.3}}],[4.8,.3,{hd:[8,-14,0],er:[8,4,0],fc:{half:.4,pout:.4}}],[5.8,.7,{sp:[27,0,9],hd:[32,0,16],er:[32,14,0],ey:[0,-.6],fc:{blink:1,browSad:.4}}],
 [7.1,0,{hp:[0,-.22,-.05],hr:[26,0,0],sp:[22,0,0],ch:[8,0,0],hd:[6,0,0],aL:[40,-50,.9,0],aR:[40,-50,.9,0],fL:[.05,0,.05,0],fR:[.05,0,.05,0],kn:.4,fc:{effort:.4,half:.4,browSad:.6}}],[8.4,0,{}]]);
/* 설기 1: 팔짱 끼고 한 번 끄덕 */
ACT.leopard1=sig(6,[],[[0,0,P(Z,DN,{fc:{half:.2}})],[.35,0,{hp:[0,-.03,0],sp:[5,0,0],hd:[6,0,0],aL:[40,-30,.75,20],aR:[40,-30,.75,20]}],[.8,.6,P(CX,{hp:[.03,.004,0],hr:[-2,4,-3],sp:[-4,4,4],ch:[-6,4,3],hd:[-5,4,-3],fR:[.03,0,.03,6],tl:[10,-24],fc:{half:.3}})],[1.75,0,{hd:[-9,4,-3],tl:[10,24]}],[2.05,.3,{hd:[17,4,-2],ch:[-2,4,3],er:[8,0,0],fc:{blink:1,smile:.3}}],
 [2.75,.45,{hd:[-6,4,-3],ch:[-6,4,3],er:[0,0,0],tl:[12,-20],fc:{half:.35,smirk:.9}}],[3.7,1.0,{hp:[.04,0,0],hd:[-9,-34,5],ey:[-.3,.2],tl:[12,22],er:[0,0,10],fc:{half:.4,smirk:.8}}],[6,0,{}]]);
/* 설기 2: 손 들어 보이고 뒤돌아 감 */
ACT.leopard2=sig(7,[],[[0,0,P(Z,DN,{fc:{half:.2}})],[.55,.45,{sp:[5,0,0],ch:[3,-4,0],hd:[17,-10,4],aR:[14,-16,.56,20],wR:[-10,0,80],ey:[-.2,-.5],tl:[8,-16],fc:{half:.4}}],[1.35,.6,{hp:[.03,0,0],hr:[-2,6,-4],sp:[-4,4,5],ch:[-6,2,3],hd:[-7,4,-5],aR:[56,42,.58,20],wR:[14,0,-30],ey:[0,0],tl:[12,18],fc:{smirk:1,half:.3}}],
 [2.25,0,{yw:60,hp:[0,-.02,0],hr:[0,0,0],sp:[0,10,0],ch:[0,14,0],hd:[-2,30,0],fL:[0,.06,.03,12],aR:[60,20,.8,0]}],[2.6,0,{yw:130,sp:[0,4,0],ch:[0,6,0],hd:[-2,10,0],fL:[0,0,0,0],fR:[0,.06,.03,12]}],[2.95,0,{yw:180,hp:[.03,0,0],hr:[0,0,-4],sp:[-2,0,4],ch:[-4,0,4],hd:[-4,0,-4],fR:[0,0,0,0],aR:[84,52,.90,0],wR:[-6,-14,-60],tl:[16,-26]}],
 [3.3,0,{wR:[-6,14,-60],aR:[76,56,.88,0],hp:[-.03,-.01,0],hr:[0,0,4],fL:[0,.05,.05,12]}],[3.65,0,{wR:[-6,-14,-60],aR:[84,52,.90,0],hp:[.03,0,0],hr:[0,0,-4],fL:[0,0,0,0],fR:[0,.05,.05,12],tl:[16,26]}],[4.0,0,{wR:[-6,14,-60],aR:[76,56,.88,0],hp:[-.03,-.01,0],hr:[0,0,4],fR:[0,0,0,0],fL:[0,.05,.05,12]}],[4.35,.5,{wR:[0,0,-40],aR:[70,50,.8,0],hp:[0,0,0],hr:[0,0,0],sp:[-2,0,0],ch:[-3,0,0],fL:[0,0,0,0],tl:[14,-20]}],
 [5.4,0,{yw:250,hd:[0,24,0],ch:[0,12,0],aR:[60,-40,.9,0],wR:[6,0,0],fR:[0,.06,.03,12]}],[5.8,0,{yw:330,fR:[0,0,0,0],fL:[0,.05,.02,10],hd:[0,8,0],ch:[0,4,0]}],[6.1,.2,{yw:360,fL:[0,0,0,0],hd:[2,0,0],ch:[0,0,0],aR:[46,-70,.93,0],tl:[8,14]}],[7,0,{yw:360}]]);
/* 설기 아쉬움: 깃에 얼굴을 묻고 한숨 */
ACT.leopardl=sig(7,[],[[0,.4,P(Z,DN,{hp:[0,-.02,0],sp:[7,0,0],ch:[5,0,0],hd:[20,0,0],tl:[-14,0],er:[16,6,0],fc:{half:.5}})],[1.1,.5,{sp:[8,0,0],ch:[6,0,0],hd:[22,0,3],aR:[4,26,.40,50],wR:[34,0,0],ey:[0,-.5],fc:{half:.6,browSad:.4}}],[2.1,.2,{sp:[2,0,0],ch:[-3,0,0],hd:[14,0,3],fc:{blink:1,browSad:.4}}],[2.75,.7,{hp:[0,-.045,-.01],sp:[13,0,0],ch:[13,0,0],hd:[27,0,4],er:[30,10,0],tl:[-24,0],fc:{blink:1,browSad:.6}}],
 [4.2,1.1,P(HL,{hp:[-.035,-.004,0],hr:[0,-6,4],sp:[1,-4,-4],ch:[-2,-6,-3],hd:[4,-40,-3],aR:[40,-72,.94,0],wR:[6,0,0],er:[8,4,0],ey:[-.4,.1],tl:[-4,20],fc:{half:.5,browSad:.3}})],[7,0,{}]]);
/* 보리 1: 뛰어올라 주먹, 두 팔 알통 */
var FX={aL:[88,8,.62,-55],aR:[88,8,.62,-55],wL:[34,0,-70],wR:[34,0,-70]};
ACT.husky1=sig(5,[[.52,.98,.36]],[[0,0,P(Z,DN,{fL:[.03,0,0,0],fR:[.03,0,0,0],fc:{smile:.6}})],[.36,.05,{hp:[0,-.17,-.04],hr:[18,8,0],sp:[20,10,0],ch:[10,12,0],hd:[-8,-16,0],aL:[40,-10,.7,20],aR:[104,-34,.72,90],wR:[20,0,0],tl:[-10,0],er:[24,0,0],fc:{angry:.4,effort:1}}],
 [.57,0,{hp:[0,.03,.01],hr:[-6,-8,0],sp:[-8,-8,-4],ch:[-9,-8,-4],hd:[-16,0,0],aR:[76,48,.9,60],aL:[60,-30,.6,30],fL:[0,.05,0,34],fR:[0,.03,0,34],fc:{laugh:1}}],[.78,0,{aR:[44,84,1,0],fL:[0,.24,.10,16],fR:[0,.10,-.12,46],tl:[26,0],er:[-12,0,0]}],[.98,0,{fL:[.07,0,0,4],fR:[.07,0,0,4],aR:[50,66,1,0]}],[1.14,0,{hp:[0,-.13,-.03],hr:[12,0,0],sp:[14,0,0],ch:[8,0,0],hd:[2,0,0],aL:[70,-20,.8,10],aR:[70,-20,.8,10],fL:[.08,0,0,0],fR:[.08,0,0,0],tl:[34,0]}],
 [1.55,.4,P(FX,{hp:[0,.0,.01],hr:[-4,0,0],sp:[-6,0,0],ch:[-9,0,0],hd:[-6,0,0],tl:[28,30],er:[-4,0,0],fc:{laugh:1,browUp:.4}})],[2.25,0,{ch:[-5,0,0],hp:[0,-.03,0],aL:[88,4,.72,-40],aR:[88,4,.72,-40],tl:[28,-30]}],[2.5,.35,P(FX,{hp:[.03,.0,.01],sp:[-6,8,4],ch:[-10,8,4],hd:[-6,14,-4],tl:[28,30],fc:{smile:1,browDown:.3}})],[3.1,0,{hp:[0,-.03,0],ch:[-5,0,0],hd:[-2,0,0],aL:[88,4,.72,-40],aR:[88,4,.72,-40],tl:[28,-30]}],[3.35,.45,P(FX,{hp:[-.03,.0,.01],sp:[-6,-8,-4],ch:[-10,-8,-4],hd:[-6,-14,4],tl:[28,30],fc:{laugh:1,eyeSmile:.7}})],[5,0,{}]]);
/* 보리 2: 차렷하고 경례 */
var AT={aL:[70,-86,.98,0],aR:[70,-86,.98,0],wL:[0,0,0],wR:[0,0,0]};
ACT.husky2=sig(5.6,[],[[0,0,P(Z,DN,{fc:{smile:.4}})],[.3,0,{hp:[0,-.03,0],sp:[4,0,0],fR:[.05,.05,0,10],aL:[80,-60,.95,0],aR:[80,-60,.95,0]}],[.52,.35,P(AT,{hp:[0,.012,0],hr:[-2,0,0],sp:[-4,0,0],ch:[-6,0,0],hd:[-1,0,0],fL:[-.03,0,0,0],fR:[-.03,0,0,0],tl:[18,0],er:[-8,0,0],fc:{browDown:.4}})],[1.15,1.1,{aR:[54,50,.52,70],wR:[-16,0,-20],hd:[-1,0,0],ch:[-8,0,0],fc:{browDown:.3,smile:1}}],
 [2.5,.12,{aR:[34,10,.92,0],wR:[-10,0,-30],hd:[4,4,-2],sp:[0,0,0],fc:{smile:1}}],[3.05,.1,{hp:[.03,-.01,0],hr:[0,6,-3],sp:[-3,4,4],ch:[-4,4,3],hd:[-4,8,-8],aR:[60,-56,.9,0],aL:[60,-66,.93,0],wR:[6,0,0],fL:[0,0,0,0],fR:[.02,0,.03,6],tl:[28,34],er:[4,4,0],fc:{laugh:1,eyeSmile:1}}],[3.35,0,{tl:[28,-34]}],[3.65,0,{tl:[28,34],hd:[-4,4,8]}],[3.95,0,{tl:[28,-34]}],[4.25,.2,{tl:[28,30]}],[5.6,0,{}]]);
/* 보리 아쉬움: 숙였다가 다시 다짐 */
ACT.huskyl=sig(7,[],[[0,.6,P(Z,SL,{fc:{browSad:1}})],[1.4,.2,{hp:[0,-.05,-.02],sp:[17,0,0],ch:[14,0,0],hd:[32,0,0],aL:[-10,-22,.48,45],aR:[-10,-22,.48,45],wL:[30,0,-60],wR:[30,0,-60],fc:{blink:1,browSad:.7}}],[2.0,.5,{ch:[16,0,0],hd:[34,0,0],hp:[0,-.055,-.02],aL:[-10,-24,.46,45],aR:[-10,-24,.46,45],fc:{blink:1,effort:.6,browDown:.5}}],
 [3.0,.3,{hp:[0,.0,0],hr:[0,0,0],sp:[-2,0,0],ch:[-6,0,0],hd:[-3,0,0],er:[0,0,0],tl:[4,0],aL:[50,-66,.92,0],aR:[36,-30,.6,20],ey:[0,0],wL:[10,0,0],fc:{browDown:.6,half:.1}}],[3.6,.8,{hp:[0,-.01,.01],hr:[-1,-4,0],sp:[-3,-4,0],ch:[-7,-4,0],hd:[-5,2,0],aR:[20,8,.70,10],wR:[24,0,-40],fL:[.05,0,.02,0],fR:[.05,0,0,0],tl:[20,14],er:[-6,0,0],fc:{browDown:.8,smile:.5}}],[4.75,.5,{hd:[8,2,0],aR:[24,16,.52,20],fc:{browDown:.6,smile:.6}}],[7,0,{}]]);
})();
ACT.ride={T:1e9,k:{}};
function rideOK(R,st){return !!R.p2&&(st.md==="gnd"||st.md==="air"||st.md==="rail"||st.md==="crash")&&!st.idle&&!st.pod&&!/[?&]noact/.test(location.search);}
/* 자세 표: 덧셈으로 섞임. hp m, 나머지 °. fa ba 앞손·뒷손 [방향, 높이, 뻗음, 팔꿈치] */
var RP={
 base:{hp:[0,0,-.012],hr:[4,12,0],sp:[5,15,0],ch:[2,16,0],hd:[3,80,0],fa:[60,-36,.86,10],ba:[74,-42,.80,12]},
 tuck:{hp:[.02,-.075,-.035],hr:[20,4,0],sp:[18,3,0],ch:[8,4,0],hd:[0,3,0],fa:[-34,8,-.18,10],ba:[42,-6,-.02,-10]},
 bst:{hp:[.055,-.05,-.02],hr:[14,6,6],sp:[12,5,5],ch:[6,4,4],hd:[-2,2,0],fa:[-20,14,-.12,10],ba:[46,6,.10,0]},
 crch:{hp:[-.01,-.215,-.055],hr:[17,0,0],sp:[15,0,0],ch:[5,0,0],hd:[-1,0,0],fa:[-6,-12,-.04,0],ba:[22,-14,.06,0]},
 toe:{hp:[.01,-.012,.060],hr:[-5,-6,0],sp:[-6,-8,-3],ch:[-5,-8,-2],hd:[0,0,0],fa:[4,6,.04,0],ba:[14,20,.06,0]},
 heel:{hp:[0,-.075,-.085],hr:[13,8,0],sp:[11,8,2],ch:[3,8,2],hd:[0,0,0],fa:[-8,12,.04,0],ba:[-34,12,-.02,0]},
 brk:{hp:[-.01,-.10,-.11],hr:[12,0,0],sp:[4,8,-3],ch:[-2,10,-3],hd:[0,-40,0],fa:[14,30,.06,0],ba:[18,34,.06,0]},
 pop:{hp:[.02,-.012,.01],hr:[-6,0,4],sp:[-7,0,3],ch:[-6,0,3],hd:[-6,0,0],fa:[10,62,.06,0],ba:[8,46,.08,0]},
 tck:{hp:[0,-.03,-.035],hr:[17,0,0],sp:[15,0,-3],ch:[6,-4,-3],hd:[2,0,0],fa:[2,16,-.06,10],ba:[26,58,.0,20]},
 rch:{hp:[0,.02,-.01],hr:[5,0,0],sp:[7,0,0],ch:[3,0,0],hd:[12,0,0],fa:[14,30,-.02,10],ba:[22,46,.02,15]},
 rot:{hp:[0,-.02,0],hr:[4,0,0],sp:[6,0,0],ch:[4,0,0],hd:[0,0,0],fa:[-48,-14,-.26,20],ba:[-52,-14,-.24,20]}
};
var _rw=null;
function sprg(A,n,to,k,d,dt,imp){var s=A.rs[n]||(A.rs[n]=[to,0]),h=dt/2,j;if(imp)s[1]+=imp;for(j=0;j<2;j++){s[1]+=((to-s[0])*k-s[1]*d)*h;s[0]+=s[1]*h;}return s[0];}
Rider.prototype.rideK=function(c,st,dt,A){
  var me=this,t=this.t,S=AS[this.ch],m=S.m,air=st.md==="air",i,j,n,cl=function(v,a,b){return v<a?a:v>b?b:v;},sm=function(a,b,v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);};
  if(!_rw)_rw=[new Qn(),new Qn(),new V3(),new Qn()];
  if(A.k0!=="ride"||!A.rs){A.rs={};A.at=air?.3:0;A.pm=st.md;A.pvy=st.vy||0;A.pop=0;A.ew=0;A.tq=null;A.w=[0,0,0];A.eg=0;A.F={};A.lt=9;A.f=st.sw?-1:1;}A.k0="ride";
  /* 돌고 있는 속도(몸 기준) */
  var tq=_rw[0].copy(this.turn.quaternion);if(A.tq&&dt>0){var dq=_rw[1].copy(A.tq).invert().multiply(tq),sg=dq.w<0?-1:1,wx=2*dq.x*sg/dt,wy=2*dq.y*sg/dt,wz=2*dq.z*sg/dt,wl=Math.hypot(wx,wy,wz);if(!air||wl>25)wx=wy=wz=0;var qk=1-Math.exp(-dt*12);A.w[0]+=(wx-A.w[0])*qk;A.w[1]+=(wy-A.w[1])*qk;A.w[2]+=(wz-A.w[2])*qk;}A.tq=(A.tq||new Qn()).copy(tq);
  var wm=Math.hypot(A.w[0],A.w[1],A.w[2]),rot=sprg(A,"rot",air?sm(1.2,5,wm):0,150,22,dt);
  /* 떠남·닿음 */
  var vy=st.vy||0,land=0;
  if(air){if(A.pm!=="air"){A.at=0;A.pop=cl((A.pch||0)*.75+.4,.4,1);}A.at+=dt;}
  else{if(A.pm==="air"){land=A.at>.12?cl(Math.max(0,-A.pvy)*1.5+3,4,13)*(.6+.4*Math.min(1,A.at/.5)):2.5;A.lt=0;A.lh=land;}A.at=0;A.lt+=dt;}
  var aw=sprg(A,"aw",air?sm(.02,.14,A.at):0,air?260:300,air?30:32,dt),spd=sprg(A,"v",Math.min(1,(st.v||0)/28),30,11,dt),up=sprg(A,"up",st.up>.3&&!air?1:0,70,14,dt),bk=sprg(A,"bk",st.brake&&!air&&st.v>2?1:0,60,13,dt),bo=sprg(A,"bo",st.bon?1:0,60,13,dt);
  A.pch=air?0:st.ch||0;
  /* 앞쪽: 뒤로 탈 때는 반대. 공중에서는 몸이 실제로 향한 쪽 */
  var fv=_rw[2].set(0,0,-1).applyQuaternion(_rw[1].copy(tq).multiply(_rw[3].setFromAxisAngle(Y_,Math.PI/2)).invert());if(air){if(rot<.3&&Math.abs(fv.x)>.5)A.f=fv.x>0?1:-1;}else if(st.md!=="crash"&&(st.md!=="rail"||Math.abs(fv.x)>.4))A.f=fv.x>=0?1:-1;var f=cl(sprg(A,"f",A.f,70,15,dt),-1.05,1.05);
  /* 날: e>0 발끝 쪽. 다리가 먼저, 윗몸은 조금 늦게 */
  var e0=air?0:(st.edge||0)*A.f,sk=.45+.55*Math.min(1,(st.v||0)/9),e=sprg(A,"e",e0*sk,190,25,dt),eu=sprg(A,"eu",e0*sk,95,15,dt),eh=sprg(A,"eh",e0,260,30,dt),ev=A.rs.e[1],toe=Math.max(0,e),heel=Math.max(0,-e),tu=Math.max(0,eu),hu=Math.max(0,-eu);
  /* 날이 바뀌는 순간 가벼워짐 */
  var un=cl(Math.abs(ev)*.16,0,1)*Math.exp(-e*e*9);
  /* 웅크림: 땅의 오르내림과 착지 충격을 무릎이 받음 */
  if(land)A.li=land;if(A.li>.05){var lp=A.li*(1-Math.exp(-dt*28));A.li-=lp;if(A.rs.cr)A.rs.cr[1]+=lp;}
  var dv=air||A.pm==="air"?0:cl(vy-A.pvy,-1.2,1.2),ch=air?0:st.ch||0,crT=air?.12:.42+.14*spd+.75*ch+.20*Math.abs(e)+.22*bo-.30*un,cr=cl(sprg(A,"cr",crT,170,17,dt,dv*2.6),-.25,1.5),cv=A.rs.cr[1];if(cr>1.25)A.rs.cr[1]*=.6;
  A.pvy=vy;A.pm=st.md;
  /* 공중: 차올림 → 무릎 당김 → 떨어지며 다리를 뻗어 눈을 찾음 */
  var pop=air?A.pop*Math.exp(-Math.pow((A.at-.10)/.11,2)):0,rc=sprg(A,"rc",air?sm(-3.5,-9.5,vy)*(1-rot):0,90,17,dt),tk=sprg(A,"tk",air?sm(.10,.32,A.at)*(1-rc)*(.75+.25*A.pop):0,85,16,dt),po=sprg(A,"po",pop,400,38,dt);
  tk=cl(tk+rot*.35,0,1.25);
  var W=[["base",1],["tuck",up*(1-ch*.6)*(1-aw)],["bst",bo*(1-ch)*(1-up*.6)],["crch",Math.max(-.25,cr)*(1-.0*aw)],["toe",tu],["heel",hu],["brk",bk],["pop",po],["tck",tk*aw],["rch",rc*aw],["rot",rot]],K={hp:[0,0,0],hr:[0,0,0],sp:[0,0,0],ch:[0,0,0],hd:[0,0,0],fa:[0,0,0,0],ba:[0,0,0,0]};
  W.forEach(function(w){var p=RP[w[0]],q=w[0]==="base"?1:w[1]*(w[0]==="crch"?1:.55+.45*m);for(n in K)for(j=0;j<K[n].length;j++)K[n][j]+=p[n][j]*q;});
  /* 앞뒤 뒤집기: 옆·돌림·기움은 앞쪽 부호를 따라감 */
  ["hr","sp","ch","hd"].forEach(function(n){c[n][0]=K[n][0];c[n][1]=K[n][1]*f;c[n][2]=K[n][2]*f;});
  /* 설원의 잔떨림 */
  var ch1=(air?0:spd)*(1+1.2*bk),nz=Math.sin(t*31)*.5+Math.sin(t*47.3+1)*.3+Math.sin(t*19.1)*.4;
  c.hp[0]=K.hp[0]*f+.010*spd*f;c.hp[1]=K.hp[1]+.0035*nz*ch1+(air?.02:0);c.hp[2]=K.hp[2]+.02;
  /* 몸 전체 기울기(보드 가장자리 기준) */
  var rl=e*13*Math.min(1,(st.v||0)/9)-bk*19;c.rl=rl;c.yb=bk*62*(A.f>0?1:-1);c.dk=[toe*5-heel*5,0,0,0,0,0];
  var tl=Math.abs(rl*DR+e*.36*Math.min(1,(st.v||0)/9));c.lf=air?.03*(1-aw):.03+Math.sin(tl)*.115;
  c.hr[0]-=rl*.30;c.sp[0]-=rl*.22;   /* 다리는 많이, 윗몸은 덜 기울임 */
  /* 보드: 차오를 때 앞코 들림, 무릎 당기면 발밑으로 올라옴, 떨어지면 내려가며 앞코를 살짝 눌러 받음 */
  c.dk[2]=(po*14-rc*aw*3+tk*aw*4)*f;c.dk[4]=(tk*.20-rc*.02)*aw+po*.03;c.dk[0]+=tk*aw*7;c.dk[5]=-.02*tk*aw;
  /* 팔: 균형. 몸이 내려가면 팔이 뜨고, 올라오면 처짐 */
  var fl_=sprg(A,"fl",cl(cv*3.6,-22,32),240,26,dt),wob=sprg(A,"wob",st.wob>0?Math.min(1,st.wob*1.8):0,160,22,dt),re=st.re,rk=re?re.k:"",rt=re?re.t:9,wp=(A.wp=wob>.02?(A.wp||0)+dt:0),wv=wob*Math.sin(wp*12),sway=Math.sin(t*1.6)*2.5+nz*1.6*ch1;
  for(i=0;i<2;i++){var fr=.5+.5*(i?-f:f),a=i?c.aR:c.aL,o=i?-1:1;for(j=0;j<4;j++)a[j]=K.ba[j]+(K.fa[j]-K.ba[j])*fr;a[1]+=fl_*(.8+.4*(1-fr))+sway*o+wv*32*o+wob*22;a[0]+=wob*12*Math.sin(wp*12+.8)*o;a[1]=cl(a[1],-82,78);a[2]=cl(a[2],.42,1);
    var wr=i?c.wR:c.wL;wr[0]=8-fl_*.8+tk*aw*-14+rc*-16;wr[2]=-18-34*aw*(1-rot);}
  c.sp[2]+=wv*9;c.hr[2]-=wv*5;c.hp[0]+=wv*.02;
  /* 고개: 나아가는 쪽. 돌 때는 도는 방향을 먼저 보고, 공중에서 돌 때는 앞을 놓치지 않으려다 휙 돌림 */
  var fwd=Math.atan2(fv.x,fv.z)/DR,hy=c.hd[1]-Math.sign(A.f)*eh*0;hy=80*f-eh*17-(bk*30*f);
  if(air&&rot>.02){var ty=cl(fwd,-84,84);if(Math.abs(fwd)>140)ty=cl(-A.w[1]*0+Math.sign(A.w[1])*60,-84,84);hy+=(ty-hy)*rot;}
  hy=sprg(A,"hy",hy,air?170:210,24,dt);c.hd[1]=hy;c.hd[0]+=-6*up+(air?cl(-A.w[0]*0,-1,1):0)+nz*.5*ch1;c.hd[2]+=-eh*5+wv*-7;
  /* 공중제비: 뒤로 돌 때는 고개를 젖혀 먼저 바닥을 보고, 앞으로 돌 때는 턱을 당김 */
  var pz=sprg(A,"fx",air?cl(A.w[0]/5,-1.2,1.2):0,120,20,dt);c.hd[2]+=pz*16*f;c.ch[2]+=pz*8*f;c.sp[2]+=pz*7*f;
  /* 귀·꼬리: 바람과 도는 힘 */
  var ty_=air?cl(-A.w[1]*9,-60,60):cl(-ev*7-eu*26,-55,55);c.tl[0]=6+26*spd+18*aw*(1-rc)+30*rc-14*cr;c.tl[1]=ty_+5*Math.sin(t*3.1);
  c.er[0]=16*spd+cl(-vy*(air?3.2:0),-20,14)*-1*0+(air?(vy>0?14:-14*rc):0)+10*up+cl(cv*2.2,-14,18);c.er[1]=2+4*spd;
  /* 시선: 고개보다 먼저 */
  c.ey[0]=cl(-(e0-eu)*1.6,-1,1)*(1-bk);c.ey[1]=cl((air?(vy>1?.25:-.5*rc):0)-.15*ch,-1,1);
  var rl_=this.railK(c,st,dt,A,fv,f),tw=this.trick(c,st,dt,A);
  /* 표정 */
  var F={},cool=this.ch==="leopard",big=this.ch==="husky"||this.ch==="panda"||this.ch==="rabbit";
  F.soft=.35*(1-spd*.6);F.browDown=cl(.30*spd+.6*ch+.5*up+.55*Math.abs(e)*spd+.7*bk,0,1);F.smile=cl(.45-.4*ch,0,1);
  if(ch>.25)F.effort=cl(ch*.55,0,.5);
  if(air){var hi=sm(.22,.45,A.at)*(1-rc);F.browDown*=1-aw;F.browUp=.75*aw;F.wide=(.55*po+.45*rc)*(cool?.4:1);F.oh=po*.55*(cool?0:1);if(A.at>.3||st.vy>5||hi>.3){if(cool)F.smirk=hi;else if(big)F.laugh=hi*.8;else F.laugh=hi*.45;}if(rot>.4){F.effort=rot*.45;F.laugh=0;}}
  else if(A.lt<.9&&A.lh>7){var L1=1-sm(.12,.26,A.lt);F.effort=Math.max(F.effort||0,L1*.8);if(A.lt>.18&&!wob){var L2=sm(.18,.34,A.lt)*(1-sm(.7,.9,A.lt));if(cool)F.smirk=L2;else F.laugh=L2*(big?.7:.4);}}
  if(bo>.3){F.browDown=.8*bo;if(cool)F.smirk=bo;else F.laugh=bo*.55;F.smile=0;}
  if(wob>.15){F.oh=.8*wob;F.wide=.6*wob;F.browUp=wob;F.laugh=F.smirk=F.browDown=0;F.effort=.2;}
  if(rl_>.02&&A.rk)railF(F,A.rk,this.ch);
  if(tw>.02&&A.tc){for(n in F)F[n]*=1-Math.min(1,tw);for(n in A.tc){var tv=A.tc[n]*Math.min(1,tw),tn=n;if(cool&&n==="laugh"){tn="smirk";}if(cool&&n==="eyeSmile"){tn="half";tv*=.6;}F[tn]=Math.max(F[tn]||0,tv);}}
  /* 반응: 부딪힘, 어질어질, 잘 내려섬 */
  if(rk==="bump"&&rt<.55){var b1=Math.sin(Math.PI*Math.min(1,rt/.55)),b2=sm(0,.07,rt)*Math.exp(-rt*6);c.ch[0]-=20*b2;c.hd[0]+=16*b1;c.aL[0]+=(24-c.aL[0])*b1;c.aR[0]+=(24-c.aR[0])*b1;c.aL[1]+=(6-c.aL[1])*b1;c.aR[1]+=(6-c.aR[1])*b1;c.aL[2]+=(.6-c.aL[2])*b1;c.aR[2]+=(.6-c.aR[2])*b1;c.hp[2]-=.05*b1;F={hurt:b1};}
  else if(rk==="dizzy"&&rt<1.3){var d1=(1-sm(.7,1.3,rt));c.hd[2]+=15*d1*Math.sin(rt*7.5);c.hd[0]+=9*d1*Math.cos(rt*7.5);c.sp[2]+=6*d1*Math.sin(rt*7.5-.7);var h=f>0?c.aR:c.aL;h[0]+=(34-h[0])*d1;h[1]+=(52-h[1])*d1;h[2]+=(.55-h[2])*d1;F={dizzy:d1};}
  else if(rk==="yay"&&rt<1.0&&!air){var y1=sm(.06,.22,rt)*(1-sm(.62,1,rt)),h2=f>0?c.aR:c.aL,w2=f>0?c.wR:c.wL;h2[0]+=(50-h2[0])*y1;h2[1]+=(58+10*Math.sin(rt*15)*Math.exp(-rt*3)-h2[1])*y1;h2[2]+=(.72-h2[2])*y1;w2[0]+=(24-w2[0])*y1;c.sp[2]+=5*f*y1;F.effort=0;if(cool){F.smirk=y1;F.winkL=sm(.25,.33,rt)*(1-sm(.5,.6,rt));}else{F.eyeSmile=y1;F.laugh=y1;}}
  var qf=1-Math.exp(-dt*16);for(n in F)if(A.F[n]==null)A.F[n]=0;for(n in A.F){A.F[n]+=((F[n]||0)-A.F[n])*qf;if(A.F[n]<.004)A.F[n]=0;}c.F={};for(n in A.F)c.F[n]=A.F[n];
  if(re&&rk!=="yay"&&rk!=="bump"&&rk!=="dizzy"&&rk!=="wob")c.F.happy=0;
};
/* ───── 레일·와이어 균형(12-24): 기운 쪽의 반대로 골반·윗몸·팔을 보내 버팀. st.bal(-1~1, + 오른쪽)만 읽음 ─────
   d = 버티는 쪽(몸 기준 x 왼손 쪽, z 앞). 앞보고 넓게 탈 때는 옆으로, 와이어를 정면으로 탈 때는 발끝·뒤꿈치 쪽으로 버팀 */
Rider.prototype.railK=function(c,st,dt,A,fv,f){
  var t=this.t,m=AS[this.ch].m,i,j,cl=function(v,a,b){return v<a?a:v>b?b:v;},sm=function(a,b,v){v=cl((v-a)/(b-a),0,1);return v*v*(3-2*v);},on=sprg(A,"on",st.md==="rail"?1:0,120,22,dt);
  if(on<.01&&st.md!=="rail"){A.ra0=A.ra1=null;A.pb=0;A.rel=9;A.rk=null;return 0;}
  var bl=st.md==="rail"?cl(st.bal||0,-1,1):0,bv=dt>0?(bl-(A.pb||0))/dt:0;A.pb=bl;bv=sprg(A,"bv",cl(bv,-5,5),150,22,dt);
  /* 몸이 보드보다 조금 늦게, 조금 지나치게 따라가 버팀 */
  var b=sprg(A,"b",bl,150,17,dt),ab=Math.min(1.15,Math.abs(b)),dg=sm(.62,.9,Math.abs(bl)),dgs=sprg(A,"dg",dg,120,18,dt),fl=sprg(A,"flap",cl((Math.abs(bv)-.75)*.9+dg*.75,0,1),fl_up(bv,dg),18,dt);A.wq=(A.wq||0)+dt*(11+4*dgs);
  if(Math.abs(bl)>.5)A.hot=1;if(A.hot&&Math.abs(bl)<.22){A.hot=0;A.rel=0;}A.rel=(A.rel==null?9:A.rel)+dt;var rel=A.rel<1?sm(0,.16,A.rel)*(1-sm(.45,1,A.rel)):0;
  /* 오른쪽(+u)을 몸 기준으로: 앞쪽 fv 를 세로축으로 돌린 것 */
  var rx=-fv.z,rz=fv.x,l=Math.hypot(rx,rz)||1;rx/=l;rz/=l;var dx=-rx*b,dz=-rz*b,F=Math.atan2(fv.x,fv.z)/DR;if(Math.abs(F)>140)F=(A.fs||1)*Math.abs(F);else if(Math.abs(F)>20)A.fs=F>0?1:-1;
  var bkw=sm(100,150,Math.abs(F)),yb=cl(F*.52,-50,50)*(1-.45*bkw),hy=cl(F,-98,98),K={hp:[dx*.115,-.075-.05*ab-.03*dgs+.02*rel,-.02+dz*.10],hr:[9+dz*17,yb*.26,-dx*15],sp:[8+dz*17,yb*.36,-dx*17],ch:[2+dz*9,yb*.38,-dx*11]},n;
  for(n in K)for(j=0;j<3;j++)c[n][j]+=(K[n][j]-c[n][j])*on;
  c.hd[0]+=(2-dz*7+5*rel-c.hd[0])*on;c.hd[1]+=(hy-c.hd[1])*on;c.hd[2]+=(dx*13-c.hd[2])*on;
  /* 팔: 버티는 쪽은 멀리 뻗고, 기우는 쪽은 높이 들어 무게를 넘김. 급하면 번갈아 휘저음 */
  for(i=0;i<2;i++){var o=i?-1:1,a=i?c.aR:c.aL,w=i?c.wR:c.wL,al=dx*o,p=Math.max(0,al),q=Math.max(0,-al),wv=Math.sin(A.wq+i*2.6),wc=Math.cos(A.wq+i*2.6),B=[88-dz*52-2*q+fl*24*wc,2+12*p+40*q+14*Math.abs(dz)+fl*30*wv+3*Math.sin(t*1.9+i*2)-16*rel,.90+.10*p+.04*q-.10*rel,8+4*q*m+14*rel];
    var Z=A["ra"+i]||(A["ra"+i]=B.slice()),zk=1-Math.exp(-dt*13);for(j=0;j<4;j++){Z[j]+=(B[j]-Z[j])*zk;a[j]+=(Z[j]-a[j])*on;}a[1]=cl(a[1],-82,80);a[2]=cl(a[2],.42,1);w[0]+=((14+14*p-26*q-fl*24*wv)-w[0])*on;w[2]+=(-10-w[2])*on;}
  /* 거의 떨어질 때: 보드가 시소처럼 더 들리고 다리 하나가 접힘 */
  var te=(dgs*7+fl*2.5*Math.sin(A.wq*1.3))*Math.sign(b);c.dk[2]+=-rx*te*on;c.dk[0]+=rz*te*on;c.rl*=1-on;c.yb*=1-on;
  c.tl[0]+=(16+14*ab-c.tl[0])*on;c.tl[1]+=(cl(dx*62+bv*9*rx,-70,70)-c.tl[1])*on;c.er[0]+=(8*fl-10*dgs-6*rel)*on;c.er[1]+=10*dgs*on;
  c.ey[0]+=(cl(-dx*.35,-1,1)*(1-dgs)-c.ey[0])*on;c.ey[1]+=(-.28-.35*dgs-c.ey[1])*on;
  A.rk={on:on,dg:dgs,ab:ab,fl:fl,rel:rel};return on;
};
function fl_up(v,d){return Math.abs(v)>.75||d>.1?260:60;}
/* 균형 표정: 집중 → 놀람 → 안도 */
function railF(F,q,ch){var o=q.on,cool=ch==="leopard",n;for(n in F)F[n]*=1-o;F.browDown=(.35+.35*q.ab)*(1-q.dg)*o*(1-q.rel);F.soft=.2*o;F.smile=(.35*(1-q.ab))*o*(1-q.rel);F.effort=.35*q.ab*(1-q.dg)*o*(1-q.rel);
  F.wide=q.dg*(cool?.5:.9)*o;F.browUp=q.dg*o;F.oh=q.dg*(cool?.25:.85)*o;if(q.rel>.02){if(cool)F.smirk=q.rel*o;else{F.eyeSmile=q.rel*.8*o;F.laugh=q.rel*.45*o;}F.browSad=q.rel*.45*o;}}
/* ───── 공중 기술 자세(12-24): 그랩 g1~g6, 조합 c1~c12, 특기 s_동물. 앞발이 왼발일 때 기준이고 뒤로 탈 때는 좌우를 뒤집음 ─────
   dk 보드 [날 세움, 비틈, 앞코 들림°, 위, 앞 m] · g 손이 잡는 보드 위 자리 {L,R} · rb 몸 전체 [젖힘, 돌림]° · fc 표정 · 나머지는 연기 표와 같음. 여러 장이면 [진행, 자세] 사이를 섞음 */
var TK={
g1:{hp:[.03,-.09,-.04],hr:[20,6,-10],sp:[26,8,-12],ch:[14,8,-8],hd:[14,52,-6],aR:[78,62,.98,0],dk:[4,0,30,.20,-.02],g:{L:[.62,.09,.05]},fc:{smirk:.8,browDown:.4}},
g2:{hp:[.02,-.10,-.07],hr:[22,-2,2],sp:[22,-8,4],ch:[14,-14,5],hd:[4,58,8],aR:[84,52,1,0],dk:[10,-16,6,.27,.02],g:{L:[.06,.03,.14]},rb:[0,-10],fc:{browDown:.5,smirk:.9}},
g3:{hp:[0,-.03,.06],hr:[2,8,-3],sp:[-6,8,-7],ch:[-12,8,-7],hd:[-16,66,-4],aR:[70,72,1,0],aL:[40,-80,1,0],dk:[46,-6,6,.26,-.16],g:{L:[.12,.03,.14]},rb:[-6,6],fc:{browUp:.7,laugh:.7}},
g4:{hp:[.02,-.11,-.02],hr:[14,16,0],sp:[14,16,-10],ch:[4,18,-10],hd:[2,78,-6],aR:[92,34,1,0],dk:[-24,14,8,.24,.06],g:{L:[.04,.03,-.14]},rb:[8,14],fc:{soft:.4,smirk:1}},
g5:{hp:[-.02,-.12,-.07],hr:[24,14,-2],sp:[22,16,-8],ch:[12,16,-8],hd:[2,78,-6],aL:[78,22,1,0],dk:[12,12,-4,.26,.02],g:{R:[-.05,.03,.14]},fc:{browDown:.6,smile:.8}},
g6:{hp:[-.04,-.09,-.03],hr:[14,14,12],sp:[18,14,14],ch:[8,14,10],hd:[2,80,4],aL:[82,58,1,0],dk:[-4,0,-30,.20,-.02],g:{R:[-.62,.09,.03]},rb:[0,10],fc:{laugh:.6,browUp:.5}},
/* 로켓: 앞코를 두 손으로 잡고 뒷다리를 쭉 */
c1:{hp:[-.05,-.03,-.03],hr:[14,34,8],sp:[20,18,2],ch:[14,14,0],hd:[-10,84,0],dk:[0,0,26,.17,0],g:{L:[.58,.09,.10],R:[.56,.09,-.08]},fc:{effort:.35,browDown:.8}},
/* 프로펠러: 팔을 끝까지 펴 비스듬한 날개 */
c2:[[.0,{hr:[8,-22,0],sp:[8,-20,0],ch:[4,-18,0],aL:[20,6,.9,0],aR:[120,-6,.9,0]}],[.16,{hp:[0,-.05,-.02],hr:[8,0,0],sp:[2,0,9],ch:[-6,0,9],aL:[88,20,1,0],aR:[88,-14,1,0],dk:[4,0,0,.19,0],fc:{laugh:.7,wide:.3}}],[.84,{hp:[0,-.05,-.02],hr:[8,0,0],sp:[2,0,-9],ch:[-6,0,-9],aL:[88,-14,1,0],aR:[88,20,1,0],dk:[4,0,0,.19,0],fc:{laugh:.7,wide:.3}}]],
/* 별똥별: 한 팔은 앞으로 뻗고 한 팔은 몸 옆, 온몸을 길게 */
c3:[[0,{hp:[0,-.06,-.03],hr:[10,-10,0],sp:[12,-10,0],ch:[8,-8,0],hd:[-6,40,0],aL:[40,-20,.7,0],aR:[60,-40,.8,0],fc:{effort:.6,browDown:.6}}],[.22,{hp:[0,.05,.02],hr:[-8,0,0],sp:[-12,4,0],ch:[-14,6,0],hd:[-28,24,0],aL:[14,84,1,0],aR:[96,-66,1,0],dk:[34,0,0,-.01,-.05],fc:{browDown:.5,smile:1}}],[.55,{hp:[0,.05,.02],hr:[-9,4,0],sp:[-14,8,3],ch:[-16,9,3],hd:[-30,34,4],aL:[20,80,1,0],aR:[100,-52,1,0],dk:[38,4,5,.0,-.06],fc:{smile:1,laugh:.5}}],[.78,{hp:[0,.0,0],hr:[-2,0,0],sp:[-4,0,0],ch:[-6,0,0],hd:[-10,40,0],aL:[74,40,1,0],aR:[86,4,1,0],dk:[12,0,0,.10,-.02],fc:{laugh:.8,browUp:.5}}]],
/* 동그랗게: 두 손으로 보드 날을 안고 턱을 당김 */
c4:[[0,{sp:[-6,0,0],aL:[50,60,1,0],aR:[50,60,1,0],fc:{wide:.5}}],[.14,{hp:[0,-.12,-.09],hr:[34,0,0],sp:[36,0,0],ch:[22,0,0],hd:[70,0,0],dk:[14,0,0,.34,.03],g:{L:[.16,.03,.13],R:[-.16,.03,.13]},fc:{blink:1,effort:.5}}],[.86,{hp:[0,-.12,-.09],hr:[34,0,0],sp:[36,0,0],ch:[22,0,0],hd:[66,20,0],dk:[14,0,0,.34,.03],g:{L:[.16,.03,.13],R:[-.16,.03,.13]},fc:{blink:.6,effort:.3}}]],
/* 만세: 무릎을 당기며 두 팔과 가슴을 엶 */
c5:[[0,{hp:[0,-.03,0],sp:[12,0,0],ch:[8,0,0],hd:[10,40,0],aL:[30,-50,.7,0],aR:[30,-50,.7,0]}],[.28,{hp:[0,-.03,0],hr:[-2,0,0],sp:[-10,0,-3],ch:[-16,0,-3],hd:[-22,26,6],aL:[72,66,1,0],aR:[72,72,1,0],wL:[-14,0,-70],wR:[-14,0,-70],dk:[8,0,4,.30,-.05],fc:{laugh:1,browUp:.9}}],[.7,{hp:[0,-.03,0],hr:[-2,0,0],sp:[-10,0,4],ch:[-16,0,4],hd:[-22,26,-7],aL:[72,74,1,0],aR:[72,64,1,0],wL:[-14,0,-70],wR:[-14,0,-70],dk:[8,0,-4,.30,-.05],fc:{laugh:1,browUp:.9,eyeSmile:1}}]],
/* 회오리: 한 팔은 하늘, 한 팔은 가슴에 감음 */
c6:[[0,{hp:[0,-.06,-.02],hr:[8,-18,0],sp:[8,-20,0],ch:[4,-20,0],hd:[0,56,0],aL:[24,-6,.85,0],aR:[118,-6,.9,0],fc:{browDown:.6}}],[.2,{hp:[0,.0,0],hr:[2,12,0],sp:[-2,20,-6],ch:[-6,22,-6],hd:[-8,40,-8],aL:[50,82,1,0],aR:[14,-20,.52,40],dk:[10,-10,0,.10,-.02],fc:{half:.4,smile:1}}],[.55,{hp:[0,.02,0],hr:[-2,4,0],sp:[-6,8,4],ch:[-10,8,4],hd:[-12,28,6],aL:[34,86,1,0],aR:[14,-8,.50,40],dk:[14,8,5,.12,-.03],fc:{eyeSmile:1,smile:1}}],[.78,{hp:[0,-.03,0],hr:[2,-4,0],sp:[0,-6,0],ch:[-4,-6,0],hd:[-4,44,0],aL:[84,30,1,0],aR:[86,-6,1,0],dk:[6,0,0,.14,0],fc:{laugh:.6,browUp:.4}}]],
/* 구름 침대: 머리 뒤에 두 손, 한쪽 무릎만 접고 느긋하게 */
c7:[[0,{hp:[0,-.06,-.04],hr:[10,0,0],sp:[12,0,0],ch:[8,0,0],hd:[6,30,0],aL:[50,-10,.8,0],aR:[50,-10,.8,0],fc:{browUp:.5}}],[.22,{hp:[0,-.02,.02],hr:[-6,0,0],sp:[4,0,0],ch:[6,0,0],hd:[16,8,8],aL:[118,58,.50,100],aR:[118,58,.50,100],dk:[-8,8,12,.07,.10],fc:{eyeSmile:1,smile:1,soft:.6}}],[.55,{hp:[0,-.02,.02],hr:[-7,3,3],sp:[2,3,3],ch:[4,3,3],hd:[12,2,-10],aL:[118,58,.50,100],aR:[118,58,.50,100],dk:[-6,-6,-8,.07,.10],fc:{blink:1,smile:1,soft:1}}],[.78,{hp:[0,-.04,0],hr:[0,0,0],sp:[-2,0,0],ch:[-5,0,0],hd:[-2,30,0],aL:[82,36,1,0],aR:[82,36,1,0],dk:[0,0,0,.14,.04],fc:{laugh:.6,wide:.3}}]],
/* 물구나무: 두 팔로 하늘을 짚듯 버팀 */
c8:[[0,{sp:[16,0,0],ch:[10,0,0],aL:[30,-30,.8,0],aR:[30,-30,.8,0]}],[.28,{hp:[0,.05,0],hr:[-2,0,0],sp:[-6,0,2],ch:[-8,0,2],hd:[-40,10,0],aL:[34,84,1,0],aR:[34,84,1,0],wL:[-60,0,0],wR:[-60,0,0],dk:[-4,0,3,-.01,0],fc:{effort:.8,browDown:.5}}],[.5,{hp:[0,.05,0],hr:[2,0,3],sp:[-6,0,-5],ch:[-8,0,-4],hd:[-40,-6,0],aL:[34,84,1,0],aR:[34,84,1,0],wL:[-60,0,0],wR:[-60,0,0],dk:[6,8,-4,.03,0],fc:{oh:.6,browUp:.8}}],[.72,{hp:[0,.05,0],hr:[-2,0,0],sp:[-6,0,2],ch:[-8,0,2],hd:[-40,10,0],aL:[34,84,1,0],aR:[34,84,1,0],wL:[-60,0,0],wR:[-60,0,0],dk:[-4,0,3,-.01,0],fc:{laugh:.7}}]],
/* 독수리: 가슴을 젖히고 날개를 크게 두 번 */
c9:[[0,{hp:[0,-.06,-.04],sp:[20,0,0],ch:[14,0,0],hd:[10,40,0],aL:[24,-30,.7,0],aR:[24,-30,.7,0]}],[.22,{hp:[0,.03,.04],hr:[-12,0,0],sp:[-16,0,0],ch:[-18,0,0],hd:[-30,16,0],aL:[96,34,1,0],aR:[96,34,1,0],wL:[-20,0,0],wR:[-20,0,0],dk:[30,0,0,.10,-.12],fc:{smile:1,browUp:.5}}],[.45,{hp:[0,.05,.04],hr:[-12,0,0],sp:[-16,0,0],ch:[-20,0,0],hd:[-30,16,0],aL:[92,-10,1,0],aR:[92,-10,1,0],wL:[18,0,0],wR:[18,0,0],dk:[34,0,0,.12,-.14],fc:{laugh:.6,browUp:.7}}],[.72,{hp:[0,.03,.04],hr:[-12,0,0],sp:[-16,0,0],ch:[-18,0,0],hd:[-28,20,0],aL:[96,40,1,0],aR:[96,40,1,0],wL:[-20,0,0],wR:[-20,0,0],dk:[26,0,0,.10,-.10],fc:{laugh:.9,browUp:.7}}]],
/* 팽이: 웅크려 빨라졌다가 펴고, 다시 웅크림 */
c10:[[0,{hr:[10,-20,0],sp:[10,-20,0],ch:[4,-20,0],aL:[20,0,.95,0],aR:[126,0,.95,0]}],[.2,{hp:[0,-.12,-.06],hr:[20,0,0],sp:[22,0,0],ch:[12,0,0],hd:[8,40,0],aL:[12,-26,.46,30],aR:[8,-14,.46,30],dk:[6,0,0,.28,0],fc:{effort:.6,browDown:.6}}],[.5,{hp:[0,.04,0],hr:[-2,0,0],sp:[-6,0,0],ch:[-8,0,0],hd:[-8,40,0],aL:[60,80,1,0],aR:[60,80,1,0],dk:[0,0,0,.03,0],fc:{laugh:.8,wide:.4}}],[.8,{hp:[0,-.12,-.06],hr:[20,0,0],sp:[22,0,0],ch:[12,0,0],hd:[8,40,0],aL:[12,-26,.46,30],aR:[8,-14,.46,30],dk:[6,0,0,.28,0],fc:{effort:.6,browDown:.6}}]],
/* 꽈배기: 한 팔 위 한 팔 아래로 감아 쥐었다가 반대로 */
c11:[[0,{sp:[12,-14,0],ch:[6,-14,0],aL:[40,-50,.7,0],aR:[100,40,.9,0]}],[.22,{hp:[0,-.06,-.03],hr:[12,14,0],sp:[8,20,-6],ch:[2,20,-6],hd:[-4,60,-6],aL:[40,78,.98,0],aR:[20,-34,.56,30],dk:[10,-12,8,.20,0],fc:{browDown:.5,effort:.4}}],[.62,{hp:[0,-.06,-.03],hr:[12,-8,0],sp:[8,-16,6],ch:[2,-16,6],hd:[-4,30,6],aL:[20,-34,.56,30],aR:[40,78,.98,0],dk:[10,12,-8,.20,0],fc:{browDown:.4,smile:1}}],[.84,{hp:[0,-.04,-.02],hr:[8,8,0],sp:[4,8,0],ch:[-4,8,0],hd:[0,60,0],aL:[84,30,1,0],aR:[84,30,1,0],dk:[4,0,0,.16,0],fc:{laugh:.7}}]],
/* 눈사태: 동그랗게 구르다 마지막에 활짝 */
/* 13 보드 물구나무: 웅크려 두 손으로 보드를 짚음 → 차올라 거꾸로 섬 → 접어 내려와 다시 섬 */
c13:[[0,{hp:[0,-.03,0],hr:[4,0,0],sp:[0,0,0],ch:[-6,0,0],hd:[6,30,0],aL:[40,64,.95,0],aR:[40,64,.95,0],fc:{browDown:.6,effort:.3}}],[.13,{hp:[0,-.27,-.05],hr:[56,0,0],sp:[34,0,0],ch:[18,0,0],hd:[24,0,0],aL:[20,-10,1,0],aR:[20,-10,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{effort:.8,browDown:.7}}],[.27,{hp:[0,-.10,0],hr:[24,0,0],sp:[14,0,0],ch:[4,0,0],hd:[-40,0,0],aL:[8,80,1,0],aR:[8,80,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{effort:1}}],[.40,{hp:[0,0,0],hr:[-4,0,0],sp:[-7,0,2],ch:[-6,0,2],hd:[-74,0,0],aL:[8,88,1,0],aR:[8,88,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{oh:.5,browUp:.8}}],[.52,{hp:[0,0,0],hr:[-2,0,3],sp:[-7,0,-3],ch:[-6,0,-2],hd:[-74,0,8],aL:[8,88,1,0],aR:[8,88,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{laugh:1,browUp:.6}}],[.64,{hp:[0,0,0],hr:[4,0,0],sp:[-3,0,0],ch:[-4,0,0],hd:[-70,0,0],aL:[8,88,1,0],aR:[8,88,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{laugh:.7}}],[.79,{hp:[0,-.27,-.05],hr:[54,0,0],sp:[34,0,0],ch:[18,0,0],hd:[10,0,0],aL:[20,-10,1,0],aR:[20,-10,1,0],g:{L:[.21,.045,.05],R:[-.21,.045,.05]},fc:{effort:.8}}],[.92,{hp:[0,.03,0],hr:[-4,0,0],sp:[-6,0,0],ch:[-10,0,0],hd:[-8,40,0],aL:[84,50,1,0],aR:[84,50,1,0],fc:{laugh:1,browUp:.6}}]],
/* 14 보드 돌리기: 눌러 앉음 → 무릎을 당겨 뜨고 앞발로 보드를 휘돌림 → 두 바퀴 돈 보드를 다시 밟음 */
c14:[[0,{hp:[0,-.13,-.03],hr:[18,-14,0],sp:[14,-14,0],ch:[6,-12,0],hd:[16,30,0],aL:[40,-34,.8,0],aR:[70,-30,.9,0],fc:{effort:.6,browDown:.7}}],[.22,{hp:[0,.10,-.05],hr:[10,12,4],sp:[8,14,3],ch:[2,12,2],hd:[34,16,0],aL:[92,34,1,0],aR:[92,10,1,0],wL:[-16,0,0],wR:[-16,0,0],fc:{oh:.6,browUp:.7}}],[.62,{hp:[0,.11,-.05],hr:[12,-8,-4],sp:[10,-8,-3],ch:[4,-6,-2],hd:[38,10,0],aL:[92,12,1,0],aR:[92,36,1,0],wL:[-16,0,0],wR:[-16,0,0],fc:{laugh:.8,browUp:.8}}],[.86,{hp:[0,-.08,-.02],hr:[16,0,0],sp:[12,0,0],ch:[6,0,0],hd:[14,34,0],aL:[80,-6,.95,0],aR:[80,-6,.95,0],fc:{effort:.5,smile:1}}]],
/* 15 헤드스핀: 두 손과 머리를 보드에 댐 → 다리를 벌리고 팔을 펴 세 바퀴 돎 → 다리를 모아 내려와 일어섬 */
c15:[[0,{hp:[0,-.05,0],hr:[8,0,0],sp:[4,0,0],ch:[0,0,0],hd:[8,30,0],aL:[40,40,.9,0],aR:[40,40,.9,0],fc:{browDown:.7,effort:.4}}],[.10,{hp:[0,-.24,-.05],hr:[44,0,0],sp:[26,0,0],ch:[12,0,0],hd:[60,0,0],aL:[30,-10,.8,0],aR:[30,-10,.8,0],g:{L:[.26,.045,.10],R:[-.26,.045,.10]},fc:{effort:.9,browDown:.6}}],[.24,{hp:[0,0,0],hr:[10,0,0],sp:[4,0,0],ch:[0,0,0],hd:[4,0,0],aL:[50,60,.7,0],aR:[50,60,.7,0],g:{L:[.30,.045,.12],R:[-.30,.045,.12]},fc:{effort:.8}}],[.36,{hp:[0,0,0],hr:[0,0,0],sp:[-2,0,0],ch:[-2,0,0],hd:[4,0,0],aL:[88,14,1,0],aR:[88,14,1,0],wL:[-14,0,0],wR:[-14,0,0],fc:{laugh:1,browUp:.7}}],[.66,{hp:[0,0,0],hr:[0,0,0],sp:[-2,0,0],ch:[-2,0,0],hd:[4,0,0],aL:[88,18,1,0],aR:[88,18,1,0],wL:[-14,0,0],wR:[-14,0,0],fc:{laugh:1,eyeSmile:.8}}],[.77,{hp:[0,0,0],hr:[14,0,0],sp:[6,0,0],ch:[0,0,0],hd:[6,0,0],aL:[50,60,.7,0],aR:[50,60,.7,0],g:{L:[.30,.045,.12],R:[-.30,.045,.12]},fc:{effort:.6}}],[.88,{hp:[0,-.22,-.05],hr:[42,0,0],sp:[24,0,0],ch:[10,0,0],hd:[20,0,0],aL:[30,-10,.8,0],aR:[30,-10,.8,0],g:{L:[.26,.045,.10],R:[-.26,.045,.10]},fc:{effort:.6}}],[1,{hp:[0,.03,0],hr:[-4,0,0],sp:[-8,0,0],ch:[-10,0,0],hd:[-8,40,0],aL:[84,46,1,0],aR:[84,46,1,0],fc:{laugh:1,browUp:.8}}]],
c12:[[0,{sp:[-8,0,0],ch:[-6,0,0],aL:[50,70,1,0],aR:[50,70,1,0],fc:{wide:.6}}],[.10,{hp:[0,-.12,-.09],hr:[34,0,0],sp:[36,0,0],ch:[22,0,0],hd:[70,0,0],dk:[14,0,0,.34,.03],g:{L:[.16,.03,.13],R:[-.16,.03,.13]},fc:{blink:1,effort:.6}}],[.76,{hp:[0,-.12,-.09],hr:[34,0,0],sp:[36,0,0],ch:[22,0,0],hd:[70,0,0],dk:[14,0,0,.34,.03],g:{L:[.16,.03,.13],R:[-.16,.03,.13]},fc:{blink:1,effort:.6}}],[.86,{hp:[0,.03,.02],hr:[-6,0,0],sp:[-10,0,0],ch:[-14,0,0],hd:[-14,30,0],aL:[84,46,1,0],aR:[84,46,1,0],dk:[4,0,0,.04,0],fc:{laugh:1,browUp:.9}}]],
/* 특기 */
s_fox:[[0,{hp:[0,-.07,-.03],hr:[10,-24,0],sp:[10,-22,0],ch:[5,-20,0],hd:[2,56,0],aL:[24,8,.92,0],aR:[122,-4,.92,0],fc:{browDown:.6,effort:.4}}],[.2,{hp:[0,.02,0],hr:[0,14,0],sp:[0,14,0],ch:[-2,12,0],hd:[-4,46,0],aL:[16,-22,.48,25],aR:[10,-12,.48,25],dk:[4,0,0,.13,0],fc:{half:.3,smirk:1}}],[.5,{hp:[0,.03,0],hr:[-2,6,0],sp:[-5,6,0],ch:[-7,4,0],hd:[-8,36,4],aL:[14,-10,.50,25],aR:[12,-26,.50,25],dk:[2,5,3,.08,0],fc:{half:.2,smirk:1}}],[.72,{hp:[0,.0,0],hr:[-3,-8,0],sp:[-7,-10,-5],ch:[-10,-10,-5],hd:[-10,44,6],aL:[58,68,1,0],aR:[90,-16,1,0],wL:[-14,0,-60],dk:[4,-6,0,.15,0],fc:{smirk:.6,laugh:.5,browUp:.5}}]],
s_bear:[[0,{hp:[0,-.09,-.05],hr:[16,0,0],sp:[16,0,0],ch:[8,0,0],hd:[4,30,0],aL:[36,-26,.8,0],aR:[36,-26,.8,0],fc:{effort:.6,browDown:.4}}],[.2,{hp:[0,-.03,-.10],hr:[-24,0,0],sp:[-2,0,0],ch:[4,0,0],hd:[-2,20,8],aL:[118,58,.52,100],aR:[118,58,.52,100],dk:[-64,0,0,.34,.24],fc:{eyeSmile:1,smile:1}}],[.5,{hp:[0,-.03,-.10],hr:[-22,5,3],sp:[-4,4,4],ch:[2,4,4],hd:[-8,12,-10],aL:[118,58,.52,100],aR:[118,58,.52,100],dk:[-56,10,8,.32,.22],fc:{blink:1,oh:.9}}],[.76,{hp:[0,-.05,-.05],hr:[-8,0,0],sp:[-6,0,0],ch:[-8,0,0],hd:[-4,30,0],aL:[84,34,1,0],aR:[84,34,1,0],wL:[-12,0,-40],wR:[-12,0,-40],dk:[-20,0,0,.24,.08],fc:{laugh:.9,browUp:.5}}]],
s_rabbit:[[0,{sp:[14,-10,0],aL:[30,-40,.7,0],aR:[30,-40,.7,0]}],[.2,{hp:[0,-.03,-.04],hr:[-6,20,0],sp:[-6,14,-6],ch:[-8,10,-6],hd:[-6,40,8],aL:[74,66,1,0],aR:[92,20,1,0],dk:[-30,34,6,.24,.16],fc:{laugh:1,browUp:.7}}],[.5,{hp:[0,-.03,-.04],hr:[-6,-20,0],sp:[-6,-14,6],ch:[-8,-10,6],hd:[-6,20,-8],aL:[92,20,1,0],aR:[74,66,1,0],dk:[-30,-34,-6,.24,.16],fc:{laugh:1,browUp:.7}}],[.8,{hp:[0,-.03,-.04],hr:[-6,16,0],sp:[-6,10,-4],ch:[-8,8,-4],hd:[-6,40,6],aL:[74,66,1,0],aR:[84,40,1,0],dk:[-24,24,4,.22,.12],fc:{eyeSmile:1,laugh:1}}]],
s_panda:[[0,{hp:[0,-.09,-.03],hr:[14,0,0],sp:[18,0,0],ch:[12,0,0],hd:[10,34,0],aL:[30,-44,.72,0],aR:[30,-44,.72,0],fc:{effort:.7,browDown:.5}}],[.2,{hp:[0,.0,.02],hr:[-8,0,0],sp:[-8,0,0],ch:[-12,0,0],hd:[-20,14,0],aL:[50,74,1,0],aR:[50,74,1,0],wL:[-10,0,-70],wR:[-10,0,-70],dk:[14,0,0,.16,-.08],fc:{laugh:1,browUp:1}}],[.42,{hp:[0,.01,.02],hr:[-8,0,5],sp:[-9,0,8],ch:[-12,0,7],hd:[-18,14,-10],aL:[80,58,1,0],aR:[34,80,1,0],wL:[-10,-14,-70],wR:[-10,14,-70],dk:[16,0,6,.18,-.08],fc:{laugh:1,eyeSmile:1}}],[.62,{hp:[0,.01,.02],hr:[-8,0,-5],sp:[-9,0,-8],ch:[-12,0,-7],hd:[-18,14,10],aL:[34,80,1,0],aR:[80,58,1,0],wL:[-10,14,-70],wR:[-10,-14,-70],dk:[16,0,-6,.18,-.08],fc:{laugh:1,eyeSmile:1}}],[.8,{hp:[0,-.05,0],hr:[4,0,0],sp:[2,0,0],ch:[-4,0,0],hd:[-4,34,0],aL:[88,22,1,0],aR:[88,22,1,0],dk:[8,0,0,.20,0],fc:{laugh:.7,browUp:.6}}]],
s_leopard:[[0,{hp:[0,-.09,-.05],hr:[16,-8,0],sp:[18,-10,4],ch:[10,-10,4],hd:[4,56,0],aL:[26,-46,.7,0],aR:[96,-50,.9,0],fc:{browDown:.7}}],[.22,{hp:[0,.02,.05],hr:[-10,10,0],sp:[-14,16,-4],ch:[-16,14,-4],hd:[-28,36,-8],aL:[40,82,1,0],aR:[96,-30,1,0],dk:[44,0,6,.18,-.18],fc:{half:.5,smirk:1}}],[.55,{hp:[0,.03,.05],hr:[-12,2,0],sp:[-17,4,2],ch:[-19,4,2],hd:[-32,24,4],aL:[78,56,1,0],aR:[92,16,1,0],dk:[52,0,-6,.20,-.20],fc:{blink:.8,smirk:1}}],[.78,{hp:[0,-.05,0],hr:[2,-6,0],sp:[2,-8,0],ch:[-2,-8,0],hd:[-6,52,0],aL:[70,-6,.96,0],aR:[92,-34,.96,0],dk:[12,0,0,.18,-.04],fc:{half:.4,smirk:1}}]],
s_husky:[[0,{hp:[0,-.08,-.03],hr:[14,0,0],sp:[18,0,0],ch:[12,0,0],hd:[20,24,0],aL:[34,-30,.6,20],aR:[34,-30,.6,20],fc:{effort:.5,browDown:.8}}],[.22,{hp:[0,.02,.03],hr:[-6,0,0],sp:[-8,0,0],ch:[-11,0,0],hd:[-30,20,0],aL:[110,-14,1,0],aR:[110,-14,1,0],dk:[20,0,0,.14,-.10],fc:{oh:1,blink:.8,browUp:1}}],[.56,{hp:[0,.03,.03],hr:[-8,0,0],sp:[-12,0,3],ch:[-15,0,3],hd:[-36,12,6],aL:[98,8,1,0],aR:[98,8,1,0],wL:[-14,0,0],wR:[-14,0,0],dk:[26,0,4,.17,-.12],fc:{oh:1,blink:1,browUp:1}}],[.78,{hp:[0,-.04,0],hr:[2,0,0],sp:[-2,0,0],ch:[-6,0,0],hd:[-6,36,0],aL:[62,62,.95,0],aR:[84,-4,.95,0],dk:[8,0,0,.20,0],fc:{laugh:1,browUp:.6}}]],
/* 넘어짐: 놀라 팔이 벌어짐 → 머리를 감싸고 웅크려 구름 → 눈밭에 털썩 앉음(.6) → 고개를 털고 → 손으로 짚고 일어남(1) */
fall:[[0,{hp:[0,.0,.02],hr:[-4,0,0],sp:[-12,0,6],ch:[-14,0,6],hd:[-14,40,8],aL:[84,46,1,0],aR:[84,58,1,0],dk:[0,0,0,.02,0],fc:{wide:1,oh:.9,browUp:1}}],
 [.10,{hp:[0,-.10,-.06],hr:[26,0,0],sp:[30,0,0],ch:[18,0,0],hd:[52,0,0],aL:[24,34,.52,70],aR:[24,34,.52,70],dk:[8,0,0,.22,0],fc:{hurt:1}}],
 [.44,{hp:[0,-.10,-.06],hr:[24,0,4],sp:[28,0,4],ch:[16,0,0],hd:[48,10,0],aL:[24,34,.52,70],aR:[24,34,.52,70],dk:[8,0,0,.20,0],fc:{hurt:1}}],
 [.58,{hp:[0,-.40,-.32],hr:[-16,4,0],sp:[14,4,0],ch:[14,2,0],hd:[24,10,0],aL:[128,-52,.86,10],aR:[128,-52,.86,10],wL:[-50,0,0],wR:[-50,0,0],dk:[-10,0,0,.01,0],fc:{hurt:1}}],
 [.71,{hp:[0,-.40,-.32],hr:[-16,-4,0],sp:[12,-6,0],ch:[12,-6,0],hd:[16,-26,-8],aL:[128,-52,.86,10],aR:[128,-52,.86,10],wL:[-50,0,0],wR:[-50,0,0],dk:[-10,0,0,.01,0],fc:{blink:1,pout:.6}}],
 [.80,{hp:[0,-.34,-.25],hr:[-4,4,0],sp:[18,6,0],ch:[14,6,0],hd:[14,34,8],aL:[40,-40,.9,0],aR:[126,-60,.94,0],wR:[-50,0,0],dk:[-8,0,0,.01,0],fc:{blink:1,pout:.6}}],
 [.89,{hp:[0,-.20,-.09],hr:[26,0,0],sp:[24,6,0],ch:[10,6,0],hd:[4,50,0],aL:[34,-34,.86,10],aR:[96,-62,.92,0],dk:[-2,0,0,0,0],fc:{effort:.9,browDown:.6}}],
 [1,{hp:[0,-.05,0],hr:[8,8,0],sp:[8,10,0],ch:[2,10,0],hd:[2,66,0],aL:[66,-14,.88,10],aR:[78,-20,.86,10],dk:[0,0,0,0,0],fc:{half:.5,oh:.3}}]],
/* 물에 빠짐: 놀라 두 팔을 번쩍 → 번갈아 허우적 → 숨을 참고 턱을 듦 */
sink:[[0,{hp:[0,.0,0],sp:[-8,0,0],ch:[-10,0,0],hd:[-6,40,0],aL:[84,40,1,0],aR:[84,40,1,0],fc:{wide:1,oh:1,browUp:1}}],
 [.22,{hp:[0,-.10,-.02],hr:[10,8,0],sp:[4,8,6],ch:[-4,8,6],hd:[-18,40,-6],aL:[50,78,1,0],aR:[80,6,.8,20],wL:[-20,0,0],dk:[-8,-8,-12,.05,0],fc:{wide:1,oh:.9,browSad:.6}}],
 [.44,{hp:[0,-.06,-.02],hr:[8,-8,0],sp:[2,-8,-6],ch:[-6,-8,-6],hd:[-20,20,6],aL:[80,6,.8,20],aR:[50,78,1,0],wR:[-20,0,0],dk:[-8,8,10,.05,0],fc:{wide:.8,oh:.9,browSad:.8}}],
 [.66,{hp:[0,-.10,-.02],hr:[10,8,0],sp:[2,8,6],ch:[-6,8,6],hd:[-24,30,-6],aL:[50,80,1,0],aR:[80,16,.8,20],dk:[-8,-8,-10,.05,0],fc:{blink:.8,oh:.4,browSad:1}}],
 [.9,{hp:[0,.02,0],hr:[0,0,0],sp:[-6,0,0],ch:[-8,0,0],hd:[-34,20,0],aL:[36,86,1,0],aR:[36,86,1,0],dk:[-6,0,0,0,0],fc:{blink:1,pout:1}}]],
/* 도착해 멈춘 뒤: 두 팔을 번쩍 → 주먹을 당기고 → 한 손은 허리, 한 손은 흔듦. 되풀이 */
win:[[0,{hp:[0,-.10,-.02],hr:[14,0,0],sp:[12,0,0],ch:[6,0,0],hd:[8,30,0],aL:[40,-30,.6,20],aR:[40,-30,.6,20],wL:[20,0,0],wR:[20,0,0],fc:{browDown:.4,smile:1}}],
 [.08,{hp:[0,.035,.01],hr:[-5,0,0],sp:[-8,0,0],ch:[-10,0,0],hd:[-14,30,4],aL:[80,68,1,0],aR:[80,68,1,0],wL:[-12,0,-60],wR:[-12,0,-60],fc:{laugh:1,browUp:1}}],
 [.24,{hp:[0,.02,.01],hr:[-4,0,3],sp:[-6,0,5],ch:[-8,0,5],hd:[-12,30,-5],aL:[80,74,1,0],aR:[80,62,1,0],wL:[-12,0,-60],wR:[-12,0,-60],fc:{laugh:1,eyeSmile:1}}],
 [.33,{hp:[0,-.09,-.02],hr:[12,0,0],sp:[12,6,0],ch:[6,6,0],hd:[6,36,0],aL:[40,-10,.52,30],aR:[40,-10,.52,30],wL:[24,0,0],wR:[24,0,0],fc:{effort:.6,smile:1}}],
 [.44,{hp:[.02,.0,0],hr:[-2,8,-3],sp:[-3,8,4],ch:[-5,8,3],hd:[-6,44,-6],aL:[82,56,.95,0],aR:[88,-50,.6,100],wL:[-8,-16,-75],wR:[26,0,0],fc:{eyeSmile:1,laugh:.8}}],
 [.54,{hp:[.02,-.012,0],hr:[-2,8,-3],sp:[-2,8,2],ch:[-4,8,2],hd:[-3,44,-3],aL:[66,60,.88,0],aR:[88,-50,.6,100],wL:[-8,16,-75],wR:[26,0,0],fc:{eyeSmile:1,laugh:.8}}],
 [.64,{hp:[.02,.0,0],hr:[-2,8,-3],sp:[-3,8,4],ch:[-5,8,3],hd:[-6,44,-6],aL:[82,56,.95,0],aR:[88,-50,.6,100],wL:[-8,-16,-75],wR:[26,0,0],fc:{laugh:.8,browUp:.5}}],
 [.74,{hp:[.02,-.012,0],hr:[-2,8,-3],sp:[-2,8,2],ch:[-4,8,2],hd:[-3,44,-3],aL:[66,60,.88,0],aR:[88,-50,.6,100],wL:[-8,16,-75],wR:[26,0,0],fc:{laugh:.6,browUp:.5}}],
 [.88,{hp:[0,-.02,0],hr:[2,6,0],sp:[2,8,0],ch:[0,8,0],hd:[2,50,0],aL:[60,-40,.86,10],aR:[74,-44,.82,12],fc:{smile:1,soft:.5}}],
 [1,{hp:[0,-.10,-.02],hr:[14,0,0],sp:[12,0,0],ch:[6,0,0],hd:[8,30,0],aL:[40,-30,.6,20],aR:[40,-30,.6,20],wL:[20,0,0],wR:[20,0,0],fc:{browDown:.4,smile:1}}]]
};
var TB={hp:3,hr:3,sp:3,ch:3,hd:3,aL:4,aR:4,wL:3,wR:3,dk:5,rb:2};
function tkAt(k,p){var a=TK[k];if(!a)return null;if(!Array.isArray(a))return [a,a,0];var i=0;while(i<a.length-1&&p>a[i+1][0])i++;if(i===a.length-1)return [a[i][1],a[i][1],0];if(p<a[0][0])p=a[0][0];var u=(p-a[i][0])/(a[i+1][0]-a[i][0]);return [a[i][1],a[i+1][1],u*u*(3-2*u)];}
/* 달리는 자세 위에 기술 자세를 얹음. 값마다 부드럽게 따라가므로 기술을 바꾸거나 놓아도 이어짐 */
Rider.prototype.trick=function(c,st,dt,A){
  var sg=st.sg>0&&st.sg<1?st.sg:0,sp_=st.md==="crash"?"fall":st.sink?"sink":st.win?"win":"",k=sp_||(st.gr?"g"+st.gr:sg?"s_"+this.ch:st.cm?"c"+st.cm:""),p=sg||(st.cm?st.ct||0:0),n,j,t=this.t,T=A.T||(A.T={}),me=this;
  if(k&&k!==A.tk){if(!(A.rs.trk&&A.rs.trk[0]>.05)){A.T=T={};}A.tf=A.f>=0?1:-1;A.tt=0;A.tk=k;}if(k)A.tt+=dt;
  if(sp_==="fall"){if((st.cp||0)<.8)A.gu=0;else A.gu=(A.gu||0)+dt;p=.6*Math.min(1,(st.cp||0)/.8)+.4*Math.min(1,(A.gu||0)/.56);}else if(sp_==="sink")p=Math.min(1,A.tt);else if(sp_==="win")p=A.tt%3.6/3.6;
  var on=k&&(sp_||st.gr||p<.86)?1:0,w=sprg(A,"trk",on,on?(st.gr?210:260):150,on?25:23,dt),q=k?1-Math.exp(-dt*(sp_==="fall"?26:15)):0;c.hold=[0,0];c.gp=[null,null];if(!A.tk||w<.004&&!on){if(!on)A.T={};return 0;}w=Math.max(0,Math.min(1.06,w));
  var P=k?tkAt(k,p):null,f=A.tf,G=A.G||(A.G={L:[0,0,0,0],R:[0,0,0,0]});
  if(P){var a=P[0],b=P[1],u=P[2],pk=st.gr?.80+.20*Math.min(1,A.tt/.45):1;
    for(n in TB){var x=a[n],y=b[n];if(!x&&!y)continue;x=x||y;y=y||x;var v=T[n]||(T[n]=[]);for(j=0;j<TB[n];j++){var z=x[j]+(y[j]-x[j])*u;if(n==="dk"||n==="rb")z*=pk;v[j]=v[j]==null?z:v[j]+(z-v[j])*q;}}
    ["L","R"].forEach(function(s){var x=a.g&&a.g[s],y=b.g&&b.g[s],h=(x?1-u:0)+(y?u:0),o=y||x,g=G[s];if(o){g[0]=o[0];g[1]=o[1];g[2]=o[2];}g[3]+=((o?h:0)-g[3])*(1-Math.exp(-dt*14));});
    A.tc={};for(n in (a.fc||{}))A.tc[n]=(1-u)*a.fc[n];for(n in (b.fc||{}))A.tc[n]=(A.tc[n]||0)+u*b.fc[n];}
  else{G.L[3]*=Math.exp(-dt*8);G.R[3]*=Math.exp(-dt*8);}
  /* 숨 쉬듯 조금씩 움직임 */
  var fl=Math.sin(t*3.4),f2=Math.sin(t*2.3+1);
  for(n in T){var m=n,v=T[n],o=v.slice();if(f<0&&(n==="aL"||n==="aR"||n==="wL"||n==="wR"))m=n[0]+(n[1]==="L"?"R":"L");
    if(n==="dk"){o[0]+=fl*2.2;o[2]+=f2*2;if(f<0){o[1]=-o[1];o[2]=-o[2];}var d=[o[0],o[1],o[2],0,o[3],o[4]];for(j=0;j<6;j++)c.dk[j]+=(d[j]-c.dk[j])*w;continue;}
    if(n==="rb"){c.rl+=(o[0]-c.rl)*w;c.yb+=(o[1]*f-c.yb)*w;continue;}
    if(f<0){if(n==="hr"||n==="sp"||n==="ch"||n==="hd"){o[1]=-o[1];o[2]=-o[2];}if(n==="hp")o[0]=-o[0];}
    if(n==="aL"||n==="aR"){o[1]+=(n==="aL"?fl:f2)*3;}
    for(j=0;j<o.length;j++)c[m][j]+=(o[j]-c[m][j])*w;}
  for(j=0;j<2;j++){var g=G[(j?-f:f)>0?"L":"R"];c.hold[j]=g[3]*Math.min(1,w);c.gp[j]=[g[0]*f,g[1],g[2]];}
  return w;
};
/* ───── 보드 위 재주(13·14·15): 몸만 뒤집거나 보드만 돌림 ─────
   몸은 turn 묶음을 돌려 뒤집고, 보드는 그만큼 거꾸로 돌려 제자리에 둠. th 뒤집힘(도), k 보드에 받쳐진 정도, ft 발이 보드에서 떨어진 정도, sp 몸 돌기, bs 보드 돌기, lL·lR 떨어진 다리[앞, 옆, 뻗음] */
var SHOW={
 13:{th:[[.09,0],[.41,180],[.60,180],[.86,0]],k:[[.05,0],[.18,1],[.78,1],[.90,0]],ft:[[.11,0],[.20,1],[.76,1],[.86,0]],lL:[[.10,60,6,.6],[.26,6,8,.92],[.42,-8,5,1],[.51,10,9,1],[.60,20,6,.95],[.76,86,6,.62]],lR:[[.10,60,6,.6],[.26,56,8,.72],[.42,-4,5,1],[.51,-30,12,.80],[.60,20,6,.95],[.76,86,6,.62]]},
 14:{bs:[[.13,0],[.80,720]],dy:[[.10,0],[.26,-.15],[.62,-.12],[.84,0]],tl:[[.12,0],[.30,26],[.55,-20],[.80,0]],ft:[[.08,0],[.17,1],[.72,1],[.86,0]],lL:[[.10,24,10,.82],[.22,6,58,.98],[.36,70,18,.56],[.58,64,22,.60],[.74,26,18,.84]],lR:[[.10,24,10,.82],[.24,66,20,.56],[.40,58,20,.60],[.54,8,52,.92],[.66,50,20,.66],[.76,26,18,.84]]},
 15:{th:[[.06,0],[.28,180],[.74,180],[.94,0]],k:[[.03,0],[.15,1],[.85,1],[.96,0]],ft:[[.09,0],[.16,1],[.84,1],[.92,0]],sp:[[.24,0],[.78,1080]],lL:[[.10,70,6,.6],[.22,40,10,.7],[.35,6,62,1],[.68,-6,62,1],[.77,50,14,.66],[.84,90,8,.6]],lR:[[.10,70,6,.6],[.22,40,10,.7],[.35,-6,62,1],[.68,6,62,1],[.77,50,14,.66],[.84,90,8,.6]]}};
var PALM={bear:.03},CROWN={fox:.27,bear:.30,rabbit:.315,panda:.345,leopard:.31,husky:.355},_sw=null;
function showAt(K,p){var n=K.length,i=0,j,o=[],u;if(p<=K[0][0])return K[0].slice(1);if(p>=K[n-1][0])return K[n-1].slice(1);while(p>K[i+1][0])i++;u=(p-K[i][0])/(K[i+1][0]-K[i][0]);u=u*u*(3-2*u);for(j=1;j<K[i].length;j++)o.push(K[i][j]+(K[i+1][j]-K[i][j])*u);return o;}
Rider.prototype.show=function(c,st,dt,A){
  var S=SHOW[st.md==="air"?st.cm:0],V=A.SV,n,p=st.ct||0,f=A.f>=0?1:-1,B=this.b,D=this.deck,r=this.r,bd=this.body;
  if(!S&&!V){return 0;}
  if(!_sw){_sw=[];for(n=0;n<5;n++)_sw.push(new Qn());for(n=0;n<4;n++)_sw.push(new V3());}
  if(!V||S&&V.id!==st.cm)V=A.SV={id:st.cm,f:f,th:0,k:0,ft:0,sp:0,bs:0,dy:0,tl:0,lL:[60,8,.7],lR:[60,8,.7]};
  if(S){V.z=null;V.f=A.tf||f;["th","k","ft","bs","dy","tl"].forEach(function(n){V[n]=S[n]?showAt(S[n],p)[0]:0;});
    if(S.sp){var u=(p-S.sp[0][0])/(S.sp[1][0]-S.sp[0][0]);u=u<0?0:u>1?1:u;V.sp=S.sp[1][1]*(u<.16?u*u/.32:u>.84?.84-(1-u)*(1-u)/.32:u-.08)/.84;}else V.sp=0;V.lL=showAt(S[V.f>0?"lL":"lR"],p);V.lR=showAt(S[V.f>0?"lR":"lL"],p);}
  else{if(!V.z){V.z={t:0};V.sp=((V.sp+180)%360+360)%360-180;V.bs=((V.bs+180)%360+360)%360-180;for(n in V)if(typeof V[n]==="number")V.z[n]=V[n];V.z.t=0;}V.z.t+=dt;var e=Math.min(1,V.z.t/.30);e=1-e*e*(3-2*e);for(n in V)if(typeof V[n]==="number"&&n!=="id"&&n!=="f")V[n]=V.z[n]*e;if(Math.abs(V.th)+Math.abs(V.sp)+Math.abs(V.bs)<.4&&V.ft<.01&&V.k<.01){A.SV=null;this.turn.quaternion.identity();this.turn.position.set(0,0,0);return 0;}}
  /* 보드가 있어야 할 자리: 받쳐진 동안에는 평평하게 */
  D.quaternion.slerp(_sw[0].identity(),V.k);D.position.multiplyScalar(1-V.k);
  if(V.bs||V.tl||V.dy){D.quaternion.multiply(_sw[0].setFromEuler(new T.Euler(0,V.bs*DR*V.f,V.tl*DR,"XYZ")));D.position.y+=V.dy;}
  for(n=0;n<2;n++){var hd=c.hold[n];if(c.gp[n]&&V.id!==14){c.gp[n][1]+=PALM[this.ch]||-.028;var W=n?c.wR:c.wL;W[0]+=(-70-W[0])*Math.min(1,hd);}}
  bd.updateMatrix();
  /* 몸 뒤집기: 손(13) 또는 정수리(15)가 보드 위에 오도록 옮김 */
  var q=_sw[1].copy(bd.quaternion).multiply(_sw[0].setFromAxisAngle(_sw[5].set(1,0,0),V.th*DR)).multiply(_sw[2].copy(bd.quaternion).invert()),a=_sw[6],arm=r.farL.length()+r.hanL.length(),hy;
  q.premultiply(_sw[0].setFromAxisAngle(_sw[5].set(0,1,0),V.sp*DR*V.f));this.turn.quaternion.identity();this.turn.position.set(0,0,0);this.body.updateWorldMatrix(true,true);_m.copy(bd.matrixWorld).invert();
  if(V.id===15){a.set(0,CROWN[this.ch]+(this.hm||this.o&&this.o.hat&&this.o.hat!=="none"?.012:0),.03).applyMatrix4(B.head.matrixWorld).applyMatrix4(_m);hy=.045+.40*Math.sin(V.th*DR);}
  else{a.copy(r.uarL).add(r.uarR).multiplyScalar(.5).applyMatrix4(B.chest.matrixWorld).applyMatrix4(_m);hy=Math.max(arm*1.16+.05,CROWN[this.ch]*.8+.20)+.16*Math.sin(V.th*DR);}
  a.applyMatrix4(bd.matrix);
  var g=_sw[7].set(0,hy,0).addScaledVector(_sw[8].set(0,0,V.id===15?0:.04).applyQuaternion(bd.quaternion),1);
  this.turn.quaternion.copy(q);this.turn.position.copy(g).sub(a.applyQuaternion(q)).multiplyScalar(V.k);this.turn.updateMatrix();
  D.updateMatrix();_m.copy(bd.matrix).invert().multiply(_iv4().copy(this.turn.matrix).invert()).multiply(bd.matrix).multiply(D.matrix);_m.decompose(D.position,D.quaternion,_sw[8]);D.updateMatrix();
  return 1;
};
var _i4=null;function _iv4(){return _i4||(_i4=new T.Matrix4());}
/* 손을 어깨 둘레로 호를 그리며 옮김. 똑바로 옮기면 어깨 가까이를 지나며 팔꿈치가 튐 */
var _h1,_h2,_hq;
function handArc(S,q,g,k){if(!_h1){_h1=new V3();_h2=new V3();_hq=new Qn();}k=k>1?1:k;k=k*k*(3-2*k);_h1.copy(q).sub(S);_h2.copy(g).sub(S);var a=_h1.length(),b=_h2.length();if(a<.01||b<.01){q.lerp(g,k);return;}_h1.divideScalar(a);_h2.divideScalar(b);_hq.setFromUnitVectors(_h1,_h2);_q.identity().slerp(_hq,k);q.copy(S).addScaledVector(_h1.applyQuaternion(_q),a+(b-a)*k);}
/* 손이 보드에 닿도록: 1) 허리를 굽힘 2) 보드를 당김 3) 발이 골반에 너무 붙으면 보드를 내림 */
var _r0=null;
Rider.prototype.reach=function(c,L,dt){
  tmp();if(!_r0)_r0=[new Qn(),new Qn(),new Qn(),new V3(),new V3()];var A=this.ac,B=this.b,D=this.deck,r=this.r,H=B.hips,i,k,Z=A.rz||(A.rz={b:0,d:new V3()}),on=c.hold[0]>.02||c.hold[1]>.02,sum=0,
  cap=function(){var i,mx=0;for(i=0;i<2;i++){var u=i?"thiR":"thiL",h=_c.copy(r[u]).applyQuaternion(H.quaternion).add(H.position),g=_d.set(FX[i],.128,-.012).applyMatrix4(D.matrix);mx=Math.max(mx,g.y-(h.y-.50*L));}if(mx>0){D.position.y-=mx;D.updateMatrix();}},
  bend=function(b){H.quaternion.multiply(_q.setFromAxisAngle(_a.set(1,0,0),b*.5));B.spine.quaternion.multiply(_q.setFromAxisAngle(_a.set(1,0,0),b*.5));B.head.quaternion.premultiply(_q.setFromAxisAngle(_a.set(1,0,0),-b));};
  _r0[0].copy(H.quaternion);_r0[1].copy(B.spine.quaternion);_r0[2].copy(B.head.quaternion);_r0[3].copy(D.position);
  if(on)for(k=0;k<3;k++){this.body.updateWorldMatrix(true,true);_m.copy(this.body.matrixWorld).invert().multiply(B.chest.matrixWorld);var de=0;
    for(i=0;i<2;i++)if(c.hold[i]>.02){var s=i?"R":"L",sh=_a.copy(r["uar"+s]).applyMatrix4(_m),pt=_b.fromArray(c.gp[i]).applyMatrix4(D.matrix),rc=(r["far"+s].length()+r["han"+s].length())*1.0+.07*(L/.63);sh.sub(pt);var d=sh.length();
      if(d>rc){de=Math.max(de,(d-rc)*c.hold[i]);D.position.addScaledVector(sh,Math.min(.10,(d-rc)*.45)/d*c.hold[i]);}}
    D.updateMatrix();var b=Math.min(.22,de*1.5);sum+=b;bend(b);}
  /* 구한 값을 바로 쓰지 않고 시간에 따라 부드럽게 따라감: 한 장 사이에 다리가 튀지 않음 */
  _r0[4].copy(D.position).sub(_r0[3]);var q=1-Math.exp(-dt*16);Z.b+=(sum-Z.b)*q;Z.d.lerp(_r0[4],q);
  H.quaternion.copy(_r0[0]);B.spine.quaternion.copy(_r0[1]);B.head.quaternion.copy(_r0[2]);D.position.copy(_r0[3]).add(Z.d);D.updateMatrix();if(Z.b>.0005)bend(Z.b);cap();
  this.body.updateWorldMatrix(true,true);
};
Rider.prototype.pose=function(st,dt){this.fd=dt;
  var an=actName(this,st)||(rideOK(this,st)?"ride":""),dA=Math.min(.05,dt);if(an){if(!this.acOn&&this.psd)this.mixFrom();this.t+=dA;this.act(an,st,dA);this.acOn=1;this.mixIn(dA);return;}this.psd=1;if(this.acOn){this.acOn=0;this.mixFrom();this.body.rotation.set(0,Math.PI/2,0);this.body.position.y=0;this.ac.k0="";(this.mm||[]).forEach(function(q){var d=q.morphTargetDictionary,n;for(n in d)if(n!=="hat")q.morphTargetInfluences[d[n]]=0;});}
  dt=Math.min(.05,dt);this.t+=dt;var B=this.b,r=this.r,s=this.sm,t=this.t,q=1-Math.exp(-dt*11),qf=1-Math.exp(-dt*18),air=st.md==="air",rail=st.md==="rail",cr=st.md==="crash",G=st.gr?GP[st.gr]:null,sg=st.sg>0&&st.sg<1?st.sg:0,e=st.edge||0,w=st.wob>0?Math.sin(t*22)*st.wob:0;
  if(s.gk!==st.gr&&st.gr)s.gk=st.gr;var gh=mix(s,"gh",G?1:0,qf),P=GP[s.gk||1];
  var spd=Math.min(1,(st.v||0)/30),cz=air?.42:rail?.5:.24+.3*(st.ch||0)*1.5+(st.up>.3?.3:0)+Math.abs(e)*.16+(st.land||0)*.55+spd*.08;if(sg)cz=.35;if(st.idle)cz=.1+.03*Math.sin(t*2);if(st.win)cz=.08+.1*Math.abs(Math.sin(t*6));
  var c=mix(s,"c",Math.min(1,cz),st.land>.3?qf:q),be=mix(s,"e",air||rail?0:e,q),br=mix(s,"br",st.brake?1:0,q),bal=st.bal||0;
  /* 보드 기울기(기술) */
  var tp=mix(s,"tp",G?P.tw[0]:0,q),tr=mix(s,"tr",G?P.tw[1]:0,q),ty=mix(s,"ty",G?P.tw[2]:0,q),f0=mix(s,"f0",G?P.f[0]:air?.35:0,q),f1=mix(s,"f1",G?P.f[1]:air?.35:0,q);
  var D=this.deck;D.rotation.set(tr,ty,tp,"ZXY");D.position.set(0,.0,0);
  var lift=.13*Math.max(gh,air?.35:0)+.0;D.position.y=lift+(tr>0?tr*.09:0);D.position.z=-Math.max(0,tr)*.22+Math.max(0,-tr)*.12;
  /* 엉덩이·등 */
  var bf=mix(s,"bf",G?P.b[0]:.18+.62*c+(st.up>.3&&!air?.3:0)-be*.0,q),bs=mix(s,"bs",G?P.b[1]:0,q),PZ=this.p2,hy=.60-(PZ?PZ[0]+(.27-PZ[0])*gh:.27)*c-.05*gh+(air?.04:0),H=B.hips;
  var lean=be*.34;   /* 도는 쪽으로 기울임: 가슴 쪽(+Z)이 오른쪽 돌기 */
  H.position.set(-.02*spd+bal*.0,hy,-.10*c-.035+lean*.22+(tr>0?-.03:0));var wa_=rail?st.wa||0:0,yw=mix(s,"yw",st.idle||cr?.55:(st.sw?-1:1)*(1-wa_),q)*(1-gh);   /* 내려가는 쪽으로 윗몸을 엶(뒤로 탈 때는 반대로) */
  if(PZ)bf*=PZ[1]+(1-PZ[1])*gh;
  H.rotation.set(bf*.42-lean*.25,.22+.14*(yw-.4),bs*.3+bal*.22+w*.12);
  if(st.pod){H.rotation.y=0;if(st.pod===1&&st.vm==="dance"){var dj=Math.sin(t*6);H.rotation.y=.35*dj;H.position.x+=.05*dj;}if(st.pod===2)H.position.y-=.015+.012*Math.sin(t*1.2);}
  B.spine.rotation.set(bf*.36-lean*.35,.42*yw,bs*.42-bal*.35);B.chest.rotation.set(bf*.3-lean*.25,.52*yw+(air?Math.max(-.4,Math.min(.4,(st.sv||0)*.07)):be*.22),bs*.4-bal*.35-w*.1);
  /* 머리: 나아가는 쪽을 봄 */
  var hy_=mix(s,"hy",G?.55:cr?0:st.idle?.3:(st.sw?-.6:.46)*(1-wa_)+(rail?.55*(st.wb||0):0),q);B.head.rotation.set(-bf*.48+(air&&!G?.12:0)+.05*Math.sin(t*1.7),hy_,-bs*.5+.04*Math.sin(t*1.3),"YXZ");
  /* 고개 바로 세우기(12-23): 윗몸이 숙고 기운 만큼을 몸 기준으로 되돌려, 고개가 옆으로 눕지 않고 내려가는 쪽을 똑바로 봄 */
  if(!G&&!cr&&!st.pod&&B.head.parent===B.chest){tmp();H.updateMatrix();_q.copy(H.quaternion).multiply(B.spine.quaternion).multiply(B.chest.quaternion).invert();
    _q2.setFromEuler(new T.Euler(.1+(air?.1:0)+.04*Math.sin(t*1.7),H.rotation.y+B.spine.rotation.y+B.chest.rotation.y+hy_,.03*Math.sin(t*1.3),"YXZ"));B.head.quaternion.slerp(_q.multiply(_q2),.85);}
  var g=new V3(),p=new V3(),arm=[new V3(),new V3()],i;
  if(sg)this.special(sg,st);else if(st.cm)this.comboPose(st.cm,st.ct||0);
  this.wind(st);
  D.visible=!st.pod;   /* 시상식에서는 보드를 벗고 섬 */
  D.updateMatrix();
  /* 다리: 발목이 보드에 붙어 있음 */
  this.body.updateWorldMatrix(true,true);
  for(i=0;i<2;i++){var L=i?"R":"L";g.set(FX[i]*(st.pod?.5:1),.128,-.012).applyMatrix4(D.matrix);p.set(i?-.45:.45,.05,1);if(tr>.4)p.set(i?-.3:.3,-1.2,.6);limb(this,"thi"+L,"shi"+L,"foo"+L,g,p,1.35);
    var pb=B["shi"+L];pb.updateWorldMatrix(true,false);_m.copy(this.body.matrixWorld).invert().multiply(pb.matrixWorld);_iv.setFromRotationMatrix(_m).invert();B["foo"+L].quaternion.copy(_iv).multiply(_q.setFromEuler(D.rotation)).multiply(_q2.setFromAxisAngle(Y_,i?-.12:.16));}
  /* 팔 */
  var sw=Math.sin(t*2.1)*.03,sp=air?.1+Math.min(.12,Math.abs(st.sv||0)*.02):0;
  arm[0].set(.40+sp,.80-.2*c+sw+sp*.8+be*.06,.12+.05*c-be*.12);arm[1].set(-.40-sp,.84-.2*c-sw+sp-be*.02,.05-be*.16);
  if(st.up>.3&&!air&&!rail){arm[0].set(.22,.60-.1*c,.25);arm[1].set(-.3,.62-.1*c,-.12);}
  if(rail){arm[0].set(.42,.86+bal*.25+.03*Math.sin(t*5),.1);arm[1].set(-.44,.92-bal*.25,-.02);}
  if(st.idle){arm[0].set(.3,.60+.012*Math.sin(t*2),.12);arm[1].set(-.3,.60+.012*Math.sin(t*2),.1);if(st.idle>1){var wv=Math.sin(t*6.5);arm[0].set(.42-.07*wv,1.20+.015*Math.sin(t*3),.38+.11*wv);}   /* 바라보는 쪽(앞손)으로 뻗어 좌우로 흔듦 */}
  if(st.win){arm[0].set(.33,1.36+.05*Math.sin(t*8),.08);arm[1].set(-.33,1.36+.05*Math.sin(t*8+1),.08);}
  if(cr){var z=t*9;arm[0].set(.42,.9+.2*Math.sin(z),.12*Math.cos(z));arm[1].set(-.42,.9+.2*Math.cos(z*1.1),.12*Math.sin(z));}
  /* 시상식: 1 기뻐함(승리 모션 vm) · 2 슬퍼함 · 3 분해함 */
  var pd=st.pod||0,hop=0,trn=0,flp=0,u=t,ph,j;
  if(pd){B.head.rotation.y=0;B.spine.rotation.y=0;B.chest.rotation.y=0;}
  if(pd===1){var vm=st.vm||"cheer";
    if(vm==="pump"){j=Math.abs(Math.sin(u*5));arm[1].set(-.36,1.05+.32*j,.16);arm[0].set(.3,.62,.14);hop=.06*j;B.chest.rotation.z-=.08;}
    else if(vm==="dance"){j=Math.sin(u*6);arm[0].set(.44,.95+.24*j,.16);arm[1].set(-.44,.95-.24*j,.16);B.chest.rotation.z+=.18*j;B.head.rotation.z-=.14*j;hop=.04*Math.abs(Math.cos(u*6));}
    else if(vm==="spin"){ph=(u%2.4)/2.4;j=ph<.5?Math.sin(ph*2*Math.PI):0;hop=.42*Math.max(0,j);trn=ph<.5?ph*4*Math.PI:0;arm[0].set(.36,1.2+.12*j,.06);arm[1].set(-.36,1.2+.12*j,.06);}
    else if(vm==="bow"){ph=(u%3.2)/3.2;j=ph<.5?Math.max(0,Math.sin(ph*2*Math.PI)):0;B.spine.rotation.x+=.6*j;B.chest.rotation.x+=.35*j;B.head.rotation.x+=.2*j;arm[0].set(.5-.22*j,.8-.25*j,.14+.22*j);arm[1].set(-.24,.66,.1+.24*j);if(ph>=.5)arm[1].set(-.4,1.3,.14+.1*Math.sin(u*9));}
    else if(vm==="flip"){ph=(u%2.6)/2.6;j=ph<.45?Math.sin(ph/.45*Math.PI):0;hop=.7*j;flp=ph<.45?-(ph/.45)*2*Math.PI:0;arm[0].set(.34,1+.3*j,.1);arm[1].set(-.34,1+.3*j,.1);}
    else{arm[0].set(.33,1.36+.05*Math.sin(u*8),.08);arm[1].set(-.33,1.36+.05*Math.sin(u*8+1),.08);hop=.05*Math.abs(Math.sin(u*6));}
  }else if(pd===2){j=(u%4.6)<1.3?Math.sin((u%4.6)/1.3*Math.PI):0;B.spine.rotation.x+=.22;B.chest.rotation.x+=.2;B.head.rotation.x+=.5+.04*Math.sin(u*1.5);B.head.rotation.z+=.05*Math.sin(u*.9);arm[0].set(.2,.5,.1);arm[1].set(-.2,.5,.1);g.set(-.1,hy+.62,.22);arm[1].lerp(g,j);}
  else if(pd===3){j=Math.sin(u*14);arm[0].set(.3,.56+.05*j,.2);arm[1].set(-.3,.56-.05*j,.2);B.head.rotation.z+=.12*Math.sin(u*9);B.head.rotation.x+=.18;B.chest.rotation.y+=.1*Math.sin(u*9);hop=.035*Math.abs(Math.sin(u*7));}
  if(pd){_q.setFromEuler(new T.Euler(flp,trn,0));this.turn.quaternion.copy(_q);this.turn.position.set(0,.72,0).sub(new V3(0,.72,0).applyQuaternion(_q));this.turn.position.y+=hop;}
  /* 반응 몸짓 */
  var re=st.re,rk=re?re.k:"",rt=re?re.t:9,k2=0,hurt=0,fk="",hh=hy+.7;
  if(cr){hurt=1;fk=st.cp<.3?"shock":"hurt";}
  else if(st.sink){fk="shock";hurt=1;arm[0].set(.12,hh-.22,.2+.02*Math.sin(t*38));arm[1].set(-.12,hh-.22,.2-.02*Math.sin(t*38));H.position.x+=.012*Math.sin(t*40);}
  else if(rk==="dizzy"&&rt<.3){k2=1-rt/.3;hurt=k2;fk="dizzy";B.head.rotation.z+=.28*k2*Math.sin(t*7);B.head.rotation.x+=.12*k2*Math.cos(t*7);H.rotation.z+=.1*k2*Math.sin(t*5);g.set(-.15,hh+.08+.03*Math.sin(t*15),.1);arm[1].lerp(g,Math.min(1,k2*2));}
  else if(rk==="bump"&&rt<.5){k2=Math.sin(Math.PI*rt/.5);hurt=k2;fk="hurt";B.chest.rotation.x-=.3*k2;B.head.rotation.x+=.3*k2;g.set(.24,hh-.08,.3);arm[0].lerp(g,k2);g.set(-.24,hh-.08,.3);arm[1].lerp(g,k2);}
  else if(rk==="wob"&&rt<.7&&!air){k2=1-rt/.7;fk="effort";arm[0].y+=.28*k2*Math.sin(t*19);arm[1].y-=.28*k2*Math.sin(t*19);arm[0].x+=.08*k2;arm[1].x-=.08*k2;B.chest.rotation.z+=.16*k2*Math.sin(t*19);}
  else if(rk==="yay"&&rt<.9&&!air&&!rail&&!G){k2=Math.sin(Math.PI*Math.min(1,rt/.9));fk="happy";g.set(-.36,hh+.3+.04*Math.sin(t*16),.1);arm[1].lerp(g,k2);B.head.rotation.x-=.15*k2;}
  if(pd){fk=pd===1?"happy":pd===2?"sad":"angry";hurt=pd===2?.8:0;}
  if(!fk)fk=st.win||sg||rk==="yay"&&rt<1.4?"happy":G||st.boost||rail?"effort":air&&(st.vy||0)<-10?"mouthOpen":"";
  this.face(fk,dt);this.hurt=mix(s,"hu",hurt,q);
  if(PZ){arm[0].x+=PZ[2];arm[1].x-=PZ[2];}
  if(this.sa){arm[0].copy(this.sa[0]);arm[1].copy(this.sa[1]);}
  if(gh>.02&&!sg){var hi=P.h;g.fromArray(P.p).applyMatrix4(D.matrix);arm[hi].lerp(g,gh);p.fromArray(P.o).add(H.position).add(new V3(0,.22,0));arm[1-hi].lerp(p,gh*.9);}
  for(i=0;i<2;i++){var A=i?"R":"L",k="a"+i;s[k]=s[k]||arm[i].clone();s[k].lerp(arm[i],qf);p.set(i?-.5:.5,-.7,-.55);limb(this,"uar"+A,"far"+A,"han"+A,s[k],p,1.0+.75*gh);}
  this.sa=null;
  /* 꼬리·귀: 움직임보다 늦게 따라옴 */
  var turn=st.sv||0,wag=(st.win||st.idle?Math.sin(t*(st.win?11:3))*.35:Math.sin(t*4)*.08*(1-spd))-(air?turn*.09:be*.5),lif=air?.35:-.05+.3*spd-c*.1,ta=this.tail,tv=this.tv;
  tv[0]+=((wag-ta[0])*70-tv[0]*9)*dt;ta[0]+=tv[0]*dt;tv[1]+=((lif-ta[1])*70-tv[1]*9)*dt;ta[1]+=tv[1]*dt;
  B.tai1.rotation.set(ta[1]*.5+bf*.35,ta[0]*.6,0);B.tai2.rotation.set(ta[1]*.5,ta[0]*.6+Math.sin(t*3)*.05,0);B.tai3.rotation.set(ta[1]*.4,ta[0]*.7+Math.sin(t*3-1)*.07,0);
  var et=(air?-Math.max(-.6,Math.min(.6,(st.vy||0)*.045)):-spd*.4)+(st.win?.12*Math.sin(t*12):0)-.7*(this.hurt||0);this.ev+=((et-this.ear)*120-this.ev*11)*dt;this.ear+=this.ev*dt;var ef=this.ch==="rabbit"?1.5:.7;B.earL.rotation.set(this.ear*ef,0,-.04-.05*Math.sin(t*2.3));B.earR.rotation.set(this.ear*ef,0,.04+.05*Math.sin(t*2.3+1));if(this.xm)this.mixIn(dt);
};
/* 표정: 모델에 같은 이름의 모프가 있으면 움직임(blink happy hurt shock effort mouthOpen dizzy). 없으면 몸짓만 */
var FN=["blink","happy","hurt","shock","effort","mouthOpen","dizzy","sad","angry"];
Rider.prototype.face=function(k,dt){
  var mm=this.mm;if(!mm||!mm.length)return;var f=this.fc,q=1-Math.exp(-dt*14),i,j;this.bl=(this.bl==null?2:this.bl)-dt;if(this.bl<0)this.bl=2+Math.random()*3.5;var bl=this.bl<.13&&k!=="hurt"&&k!=="happy"&&k!=="dizzy"?1:0;
  for(i=0;i<FN.length;i++){var n=FN[i],w=n==="blink"?bl:n===k?1:0;f[n]=(f[n]||0)+(w-(f[n]||0))*(n==="blink"?Math.min(1,q*2):q);}
  for(j=0;j<mm.length;j++){var d=mm[j].morphTargetDictionary,inf=mm[j].morphTargetInfluences;for(i=0;i<FN.length;i++)if(d[FN[i]]!=null)inf[d[FN[i]]]=f[FN[i]];}
};
/* 동물마다 다른 특기 몸짓. 몸 전체 돌리기는 spin() 이 돌려줌 */
Rider.prototype.special=function(p,st){
  var B=this.b,D=this.deck,k=Math.sin(Math.min(1,p/.18)*Math.PI/2)*Math.sin(Math.min(1,(1-p)/.18)*Math.PI/2),a=[new V3(),new V3()],H=B.hips,t=this.t;
  if(this.ch==="fox"){a[0].set(.12,.72,.2);a[1].set(-.12,.7,.2);H.rotation.x+=.2*k;}
  else if(this.ch==="bear"){D.position.set(0,.55*k,.34*k);D.rotation.set(-1.45*k,0,0);H.rotation.x=-.5*k;B.spine.rotation.x=-.2*k;B.chest.rotation.x=.1;a[0].set(.42,1.0,-.2);a[1].set(-.42,1.0,-.2);}
  else if(this.ch==="rabbit"){D.position.set(.1*k,.12+.16*k,.3*k);D.rotation.set(-.6*k,.9*k*Math.sin(p*12),0);a[0].set(.4,1.15,-.1);a[1].set(-.4,1.15,-.1);}
  else if(this.ch==="panda"){D.position.y=.05;a[0].set(.26,1.42,.08+.05*Math.sin(t*14));a[1].set(-.26,1.42,.08-.05*Math.sin(t*14));H.rotation.x=-.12*k;B.spine.rotation.x=-.12*k;B.chest.rotation.x=-.18*k;B.head.rotation.set(-.35*k,.2,0);}
  else if(this.ch==="leopard"){H.rotation.x=.25*k;D.position.set(0,.02,-.12*k);D.rotation.x=.75*k;a[0].set(.12,1.45,.22);a[1].set(-.12,1.45,.22);B.head.rotation.set(-.8*k,0,0);}
  else{a[0].set(.42,.82,-.22);a[1].set(-.42,.82,-.22);H.rotation.x=-.2*k;B.spine.rotation.x=-.2*k;B.chest.rotation.x=-.28*k;B.head.rotation.set(-.75*k,.3,.08*Math.sin(t*16));}
  this.sa=a;
};
var SPIN={fox:function(e){return [0,0,-e*4*Math.PI];},bear:function(e){return [e*2*Math.PI,0,0];},rabbit:function(e){return [0,e*6*Math.PI,0];},panda:function(e){return [e*4*Math.PI,0,0];},leopard:function(e){return [-Math.sin(e*Math.PI)*1.25,0,e*2*Math.PI];},husky:function(e){return [0,e*4*Math.PI,Math.sin(e*Math.PI)*.7];}};
Rider.prototype.spin=function(p){var e=p*p*(3-2*p);return SPIN[this.ch](e);};
/* 바람에 흔들림(12-23): 이름이 w_ 로 시작하는 뼈(귀·꼬리·앞머리·볼 털·옷자락)를 쉬는 자세에서 속도만큼 뒤로 눕히고 살랑거림 */
var WAMP={ear:.13,tail:.2,tuft:.2,cheek:.1,cloth:.26,x:.12},_we,_wq;
Rider.prototype.wind=function(st){if(this.fl)this.flow(st);
  var w=this.wb;if(!w||!w.length)return;if(!_we){_we=new T.Euler();_wq=new Qn();}
  var v=Math.min(1,(st.v||0)/24),air=st.md==="air"?1.25:1,t=this.t,i,k=.18+.82*v;if(st.pod||st.idle)k=.16;
  for(i=0;i<w.length;i++){var o=w[i],a=(WAMP[o.k]||WAMP.x)*k*air*(1+.25*(o.d-1)),f=o.k==="tail"?7:o.k==="cloth"?9:12,p=t*f+o.ph-o.d*.8;
    _we.set(a*(.55*v+.6*Math.sin(p)+.25*Math.sin(p*2.3+1)),0,a*.6*Math.sin(p*.77+2));o.b.quaternion.copy(o.q).multiply(_wq.setFromEuler(_we));}
};
/* 조합 기술 몸짓(engine COMBO 1~12). 표: [앞팔 xyz, 뒷팔 xyz, 엉덩이·등·가슴·고개 숙임(+앞), 몸 낮춤]. 몸 전체 돌리기는 combo() */
var CMP=[null,
  [[.34,.74,.16],[.12,.7,.2],-.25,.3,.25,-.3,0],
  [[.72,1.0,.04],[-.72,1.0,.04],0,-.12,-.1,-.1,0],
  [[.3,1.34,.3],[-.3,1.34,.3],-.3,-.28,-.22,-.35,0],
  [[.2,.5,.3],[-.2,.5,.3],.35,.5,.4,.45,.12],
  [[.4,1.5,.05],[-.4,1.5,.05],0,-.1,-.15,-.25,.14],
  [[.6,1.25,.1],[-.5,.6,.1],0,-.15,-.12,0,0],
  [[.22,1.22,-.16],[-.22,1.22,-.16],-.35,-.3,-.22,-.2,0],
  [[.34,.2,.25],[-.34,.2,.25],.2,.25,.15,-.5,0],
  [[.8,1.1,-.12],[-.8,1.1,-.12],-.3,-.35,-.3,-.4,0],
  [[.25,.9,.28],[-.25,.9,.28],.15,.2,.15,.1,.08],
  [[.5,1.4,.1],[-.5,.55,.1],0,-.2,-.15,-.1,0],
  [[.2,.5,.3],[-.2,.5,.3],.35,.5,.4,.45,.12]];
Rider.prototype.comboPose=function(id,p){
  var B=this.b,c=CMP[id]||CMP[1],k=Math.sin(Math.min(1,p/.16)*Math.PI/2)*Math.sin(Math.min(1,(1-p)/.16)*Math.PI/2),a=[new V3().fromArray(c[0]),new V3().fromArray(c[1])],H=B.hips,o=1;
  if(id===10)o=.5-.5*Math.cos(p*Math.PI*2);   /* 웅크렸다 폄 */
  if(id===12&&p>.8){o=1-(p-.8)/.2;a[0].set(.75,1.2,.05).lerp(new V3().fromArray(c[0]),o);a[1].set(-.75,1.2,.05).lerp(new V3().fromArray(c[1]),o);}
  H.rotation.x+=c[2]*k*o;B.spine.rotation.x+=c[3]*k*o;B.chest.rotation.x+=c[4]*k*o;B.head.rotation.x+=c[5]*k*o;H.position.y-=c[6]*k*o;
  this.sa=a;
};
Rider.prototype.combo=function(id,p){var o=this.combo_(id,p);if(this.p2&&this.ac&&this.ac.tf<0)o[0]=-o[0];return o;};
Rider.prototype.combo_=function(id,p){var e=p*p*(3-2*p),b=Math.sin(p*Math.PI),PI=Math.PI,h=p<.3?p/.3:p>.7?(1-p)/.3:1;h=h*h*(3-2*h);
  switch(id){case 1:return [.95*b,0,0];case 2:return [.3*b,e*4*PI,0];case 3:return [1.15*b,0,e*2*PI];case 4:return [e*6*PI,0,0];
    case 5:return [-.2*b,0,0];case 6:return [.6*b,e*2*PI,e*2*PI];case 7:return this.p2?[.12*h,0,1.35*h]:[-1.35*h,0,0];case 8:return [p<.5?PI*h:2*PI-PI*h,0,0];
    case 9:return [e*2*PI,0,0];case 10:return [0,e*8*PI,.2*b];case 11:return [e*2*PI,0,e*4*PI];case 13:case 14:case 15:return [0,0,0];default:return [Math.min(1,p/.8)*10*PI,0,0];}};
/* 승리 모션(시상식 단상에서): [이름, 견본 색] */
var WIN={cheer:["만세","#ffd866"],pump:["주먹 불끈","#ff9d5c"],bow:["멋진 인사","#9ad0ff"],dance:["어깨춤","#ff8fc7"],spin:["빙글 점프","#9be29b"],flip:["뒤로 공중제비","#c9a0ff"]};
window.BDR={init:init,load:load,Rider:Rider,CH:CH,SUIT:SUIT,SUIT3:SUIT3,SUIT2:S2,HAT:HAT,HAT3:HAT3,DECK:DECK,WIN:WIN,deckTex:deckTex,light:light,ready:function(){return Object.keys(GL).length===6;}};
})();
