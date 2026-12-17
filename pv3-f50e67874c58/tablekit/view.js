/* 칩을 쓰는 카드 게임(블랙잭·홀덤)이 함께 쓰는 3D 탁자. 규칙은 모르고, "지금 탁자에 이렇게 놓여 있다"(카드·칩 목록)를 받아
   달라진 것만 움직여 줍니다. 새 카드는 덱에서 날아오고, 없어진 카드는 거둬 가고, 칩은 늘고 준 만큼 오갑니다.
   탁자·칩·덱은 모두 코드로 만든 도형입니다(받아 온 그림 없음). 한 단위 = 카드 폭. 가운데가 (0,0), 내 자리는 +z(앞). 번쩍이는 효과 없음. */
(function(){
"use strict";
var T=null,ren,scene,cam,cv,W=1,H=1,dirty=true,pad={top:60,bot:120},O={},geo,tableG,propG,cards={},stacks={},anims=[],texC={},glow,btn,rings=[],denM={},CC=window.OCARD,CH=1.4,flyers=[],ready=false,lastA=0,deckMs=[],deckKey="",sinkFn=null;
var DEN=[[500,"#6b3fa0","#e9dcff"],[100,"#23262b","#e7c873"],[50,"#1f62b8","#ffffff"],[10,"#b5342b","#ffffff"],[5,"#1f7a4a","#ffffff"],[1,"#e8e2d4","#8a7c62"]];
var CR=.3,CT=.082;
function ease(u){return u*u*(3-2*u);}
function rng(s){return function(){s=(s*9301+49297)%233280;return s/233280;};}
function hash(s){var h=7;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%233280;return h;}
function cvs(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;return c;}
function toTex(c){var t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());return t;}
function tex(c){var k=c.__k||(c.__k=Math.random().toString(36).slice(2));return texC[k]||(texC[k]=toTex(c));}
/* ── 탁자 모양: "oval"(홀덤) / "half"(블랙잭, 딜러 쪽이 반듯함) ── */
var G={P:false,RX:8,RZ:4.5};
function dims(){var P=W/H<.82,s=O.size[P?"p":"l"];G.P=P;G.RX=s[0];G.RZ=s[1];}
function outline(S,g){
  var rx=G.RX+g,rz=G.RZ+g,s=new S();
  if(O.shape==="half"){
    var z0=-.5,r=.9,i,n=72;s.moveTo(-rx,-z0);s.lineTo(-rx,rz-r);s.quadraticCurveTo(-rx,rz,-rx+r,rz);s.lineTo(rx-r,rz);s.quadraticCurveTo(rx,rz,rx,rz-r);s.lineTo(rx,-z0);
    for(i=1;i<n;i++){var a=-Math.PI*i/n;s.lineTo(Math.cos(a)*rx,-z0+Math.sin(a)*(rz+z0));}
  }else{s.moveTo(rx,0);for(var j=1;j<120;j++)s.lineTo(Math.cos(j*Math.PI/60)*rx,Math.sin(j*Math.PI/60)*rz);}
  return s;
}
function feltTex(){
  var U=G.P?118:104,w=Math.round(G.RX*2*U),h=Math.round(G.RZ*2*U),c=cvs(w,h),x=c.getContext("2d"),r=rng(4),i;
  var g=x.createRadialGradient(w/2,h*.46,10,w/2,h*.46,Math.max(w,h)*.58);g.addColorStop(0,O.felt[0]);g.addColorStop(1,O.felt[1]);x.fillStyle=g;x.fillRect(0,0,w,h);
  for(i=0;i<16000;i++){x.fillStyle="rgba("+(r()<.5?"0,0,0":"255,255,255")+","+(.02+r()*.03)+")";x.fillRect(r()*w,r()*h,1.6,1.6);}
  x.translate(w/2,h/2);x.scale(U,U);O.print(x,G);return toTex(c);
}
function woodTex(){
  var c=cvs(512,512),x=c.getContext("2d"),r=rng(3),i;x.fillStyle=O.rim;x.fillRect(0,0,512,512);
  for(i=0;i<150;i++){var y=r()*512;x.strokeStyle="rgba("+(r()<.5?"0,0,0":"255,220,180")+","+(.03+r()*.06)+")";x.lineWidth=.6+r()*2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(170,y+r()*10-5,340,y+r()*10-5,512,y);x.stroke();}
  var t=toTex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.2,.2);return t;
}
function rugTex(){
  var c=cvs(512,512),x=c.getContext("2d"),i,j;x.fillStyle=O.floor[0];x.fillRect(0,0,512,512);x.strokeStyle=O.floor[1];x.lineWidth=5;
  for(i=0;i<2;i++)for(j=0;j<2;j++){var a=i*256+128,b=j*256+128;x.save();x.translate(a,b);x.rotate(Math.PI/4);x.strokeRect(-62,-62,124,124);x.strokeRect(-30,-30,60,60);x.restore();x.beginPath();x.arc(a-128,b-128,20,0,7);x.arc(a+128,b+128,20,0,7);x.stroke();}
  var t=toTex(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(16,16);return t;
}
function buildTable(){
  if(tableG){scene.remove(tableG);tableG.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});}
  tableG=new T.Group();scene.add(tableG);
  var fg=new T.ShapeGeometry(outline(T.Shape,.02),48),p=fg.attributes.position,uv=fg.attributes.uv,i;
  for(i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)/G.RX+1)/2,(p.getY(i)/G.RZ+1)/2);
  var felt=new T.Mesh(fg,new T.MeshStandardMaterial({map:feltTex(),roughness:.94}));felt.rotation.x=-Math.PI/2;felt.receiveShadow=true;tableG.add(felt);
  function band(a,b,m,y,d,bev){var s=outline(T.Shape,b);s.holes.push(outline(T.Path,a));var e=new T.Mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelSize:bev,bevelThickness:bev,bevelSegments:4,curveSegments:72}),m);e.rotation.x=-Math.PI/2;e.position.y=y;e.receiveShadow=true;tableG.add(e);}
  band(.04,.12,new T.MeshStandardMaterial({color:"#c9a24e",metalness:.55,roughness:.35}),-.06,.1,0);
  band(.28,.72,new T.MeshStandardMaterial({color:O.pad,roughness:.6}),-.1,.12,.16);          /* 팔걸이(가죽) */
  band(.62,.9,new T.MeshStandardMaterial({map:woodTex(),roughness:.5}),-.75,.55,.06);
  var leg=new T.Mesh(new T.CylinderGeometry(1.5,2.2,2.6,28),new T.MeshStandardMaterial({color:O.rim,roughness:.7}));leg.position.y=-2;tableG.add(leg);
}
/* ── 칩 ── */
function chipFace(v,a,b){
  var c=cvs(128,128),x=c.getContext("2d"),i;x.fillStyle=a;x.fillRect(0,0,128,128);x.translate(64,64);x.fillStyle=b;
  for(i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);x.fillRect(-8,-64,16,18);x.restore();}
  x.strokeStyle=b;x.lineWidth=3;x.beginPath();x.arc(0,0,40,0,7);x.stroke();x.fillStyle=b;x.textAlign="center";x.textBaseline="middle";x.font="800 "+(v>99?32:40)+"px 'Arial Black',system-ui,sans-serif";x.fillText(v,0,3);return toTex(c);
}
function chipSide(a,b){var c=cvs(256,16),x=c.getContext("2d"),i;x.fillStyle=a;x.fillRect(0,0,256,16);x.fillStyle=b;for(i=0;i<8;i++)x.fillRect(i*32+10,0,12,16);x.fillStyle="rgba(0,0,0,.25)";x.fillRect(0,0,256,2);x.fillRect(0,14,256,2);return toTex(c);}
var chipG,CAP=220;
function buildChips(){
  chipG=new T.CylinderGeometry(CR,CR,CT,26);
  DEN.forEach(function(d){
    var top=new T.MeshStandardMaterial({map:chipFace(d[0],d[1],d[2]),roughness:.55}),side=new T.MeshStandardMaterial({map:chipSide(d[1],d[2]),roughness:.55}),mats=[side,top,top];
    var m=new T.InstancedMesh(chipG,mats,CAP);m.count=0;m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);denM[d[0]]={m:m,mats:mats};
  });
}
/* 금액 → 칩 종류별 개수. 너무 높으면 큰 칩 위주로 줄임 */
function split(n){var o=[],t=0;DEN.forEach(function(d){var k=Math.floor(n/d[0]);n-=k*d[0];if(k){k=Math.min(k,d[0]===500?8:9);o.push([d[0],k]);t+=k;}});return o;}
function drawChips(){
  var n={},M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),sc=new T.Vector3(),ps=new T.Vector3();DEN.forEach(function(d){n[d[0]]=0;});
  for(var k in stacks){
    var s=stacks[k],l=split(s.show),r=rng(hash(k)),cs=s.s||1,cols=l.length;
    l.forEach(function(p,ci){
      var row=cols>3?(ci<Math.ceil(cols/2)?0:1):0,per=cols>3?Math.ceil(cols/2):cols,cx=(ci-row*per)-((row?cols-per:per)-1)/2;
      for(var i=0;i<p[1];i++){
        if(n[p[0]]>=CAP)break;e.set(0,r()*6.28,0);q.setFromEuler(e);sc.setScalar(cs);
        ps.set(s.x+cx*CR*2.12*cs+(r()-.5)*.035,(CT/2+.004+i*CT)*cs,s.z+(row?1:cols>3?-1:0)*CR*1.08*cs+(r()-.5)*.035);
        M.compose(ps,q,sc);denM[p[0]].m.setMatrixAt(n[p[0]]++,M);
      }
    });
  }
  DEN.forEach(function(d){var m=denM[d[0]].m;m.count=n[d[0]];m.instanceMatrix.needsUpdate=true;});dirty=true;
}
function flyChips(a,b,amt,delay,end){
  var l=split(amt),list=[];l.forEach(function(p){for(var i=0;i<Math.min(3,p[1]);i++)list.push(p[0]);});list=list.slice(0,6);
  if(!list.length||document.hidden){if(end)end();return;}
  list.forEach(function(v,i){
    var m=new T.Mesh(chipG,denM[v].mats),r=rng(hash(v+"f"+i));m.castShadow=true;m.visible=false;scene.add(m);flyers.push(m);
    var ox=(r()-.5)*.35,oz=(r()-.5)*.35;
    anim(420,function(u){var k=ease(u);m.visible=true;m.position.set(a.x+(b.x-a.x)*k+ox,.12+i*CT*.6+Math.sin(u*Math.PI)*.75,a.z+(b.z-a.z)*k+oz);m.rotation.y=u*3;},
      function(){scene.remove(m);flyers.splice(flyers.indexOf(m),1);if(i===list.length-1&&end)end();},(delay||0)+i*38);
  });
  if(V.onEvent)setTimeout(function(){V.onEvent("chip");},(delay||0)+330);
}
function setChips(list,first){
  var seen={},ch=false;
  list.forEach(function(c){
    if(!(c.amt>0)) return;seen[c.k]=1;var s=stacks[c.k];
    if(!s){s=stacks[c.k]={x:c.x,z:c.z,s:c.s,show:0,amt:0,tok:0};}
    if(s.x!==c.x||s.z!==c.z||s.s!==c.s){s.x=c.x;s.z=c.z;s.s=c.s;ch=true;}
    if(s.amt===c.amt) return;
    var up=c.amt-s.amt;s.amt=c.amt;var tok=++s.tok;
    if(first||!c.src||up<0){s.show=c.amt;ch=true;}
    else flyChips(c.src,{x:c.x,z:c.z},up,c.delay||0,function(){if(stacks[c.k]===s&&s.tok===tok){s.show=c.amt;drawChips();}});
  });
  for(var k in stacks)if(!seen[k]){var s=stacks[k],to=!first&&sinkFn&&sinkFn(k);if(to&&s.show)flyChips(s,to,s.show,0);delete stacks[k];ch=true;}
  if(ch)drawChips();
}
/* ── 카드 ── */
function mkCard(c,face,back){
  var g=new T.Group(),o={alphaTest:.5,roughness:.6,metalness:0};
  var f=new T.Mesh(geo,new T.MeshStandardMaterial(Object.assign({map:tex(c?CC.face(c,face):CC.back(back))},o))),b=new T.Mesh(geo,new T.MeshStandardMaterial(Object.assign({map:tex(CC.back(back))},o)));
  b.rotation.y=Math.PI;f.castShadow=b.castShadow=true;f.receiveShadow=true;g.add(f,b);g.userData={f:f,b:b,c:c||null,fk:face,bk:back};return g;
}
function setFace(g,c,face){var u=g.userData;if(u.c===c&&u.fk===face)return;u.c=c;u.fk=face;u.f.material.map=tex(CC.face(c,face));}
/* 뒷면을 바꿔 끼었으면(상점에서 입혀 보기, 다른 사람 꾸미기가 늦게 옴) 놓여 있는 카드에도 입힘 */
function setBack(g,bk){var u=g.userData,t=tex(CC.back(bk));if(u.b.material.map===t)return;u.bk=bk;u.b.material.map=t;if(!u.c)u.f.material.map=t;}
function free(g){g.traverse(function(o){if(o.material)o.material.dispose();});if(g.parent)g.parent.remove(g);}
function quat(up,rot,tilt){return new T.Quaternion().setFromEuler(new T.Euler(up?-Math.PI/2+(tilt||0):Math.PI/2,0,up?rot||0:-(rot||0)));}
function anim(ms,step,end,delay,own){anims.push({t0:performance.now()+(delay||0),ms:Math.max(1,ms),step:step,end:end,own:own});dirty=true;}
function setCards(list,first){
  var seen={},born=0;
  list.forEach(function(c){
    seen[c.k]=1;var e=cards[c.k],up=!!(c.c&&c.up!==false),key=[c.x.toFixed(2),c.z.toFixed(2),(c.y||0).toFixed(2),(c.s||1).toFixed(2),(c.rot||0).toFixed(2),up?1:0,(c.tilt||0)].join(),isNew=!e;
    if(isNew){var m=mkCard(c.c,c.face||null,c.back||null);scene.add(m);e=cards[c.k]={m:m,key:null,up:up};
      if(!first){m.position.set(V.deck.x,.35,V.deck.z);m.quaternion.copy(quat(false,0));m.scale.setScalar(V.deck.s||1);m.visible=false;}}
    if(c.c&&(e.m.userData.c!==c.c||e.m.userData.fk!==(c.face||null)))setFace(e.m,c.c,c.face||null);
    setBack(e.m,c.back||null);
    e.m.userData.f.material.color.set(c.dim?"#7d7d7d":"#ffffff");e.m.userData.b.material.color.set(c.dim?"#8a8a8a":"#ffffff");
    if(e.key===key&&!first) return;
    var flip=!isNew&&e.up!==up;e.key=key;e.up=up;
    var to=new T.Vector3(c.x,(c.y||0)+.02,c.z),qt=quat(up,c.rot,c.tilt),st=c.s||1,M=e.m;
    anims=anims.filter(function(a){return a.own!==e;});
    if(first){M.position.copy(to);M.quaternion.copy(qt);M.scale.setScalar(st);M.visible=true;return;}
    var fp=M.position.clone(),fq=M.quaternion.clone(),fs=M.scale.x,dl=isNew?(c.wait||0)+(born++)*(c.gap||130):flip?(c.wait||0):0,arc=isNew?.9:flip?.75*st:.05;
    anim(isNew?360:flip?420:260,function(u){var k=ease(u);M.visible=true;M.position.lerpVectors(fp,to,k);M.position.y+=Math.sin(u*Math.PI)*arc;M.quaternion.slerpQuaternions(fq,qt,k);M.scale.setScalar(fs+(st-fs)*k);},null,dl,e);
    if(V.onEvent)(isNew||flip)&&setTimeout(function(){V.onEvent(isNew?"deal":"flip");},dl+(isNew?60:120));
  });
  var i=0;
  for(var k in cards)if(!seen[k])(function(e){
    delete cards[k];anims=anims.filter(function(a){return a.own!==e;});
    if(first){free(e.m);return;}
    var M=e.m,fp=M.position.clone(),fq=M.quaternion.clone(),to=new T.Vector3(V.muck.x,.3,V.muck.z),qt=quat(false,.3);if(!M.visible){free(M);return;}
    anim(380,function(u){var q=ease(u);M.position.lerpVectors(fp,to,q);M.position.y+=Math.sin(u*Math.PI)*.5;M.quaternion.slerpQuaternions(fq,qt,q);},function(){free(M);},(i++)*25);
  })(cards[k]);
}
/* 덱: 블랙잭은 슈(카드 상자), 홀덤은 쌓인 카드 */
function setDeck(back){
  var k=JSON.stringify([back,G.P,V.deck]);if(k===deckKey)return;deckKey=k;deckMs.forEach(free);deckMs=[];propG.clear();
  var s=V.deck.s||1,n=O.shoe?7:9,i,m;
  for(i=0;i<n;i++){m=mkCard(null,null,back);m.quaternion.copy(quat(false,(i%3-1)*.015));m.position.set(V.deck.x,.03+i*.03,V.deck.z);m.scale.setScalar(s);scene.add(m);deckMs.push(m);}
  if(O.shoe){
    var mt=new T.MeshStandardMaterial({color:"#1a1c20",roughness:.35,metalness:.2}),w=1.3*s,l=2*s;
    function bx(a,b,c,x,y,z){var q=new T.Mesh(new T.BoxGeometry(a,b,c),mt);q.position.set(V.deck.x+x,y,V.deck.z+z);q.castShadow=true;propG.add(q);}
    bx(.09,.62,l,-w/2,.31,-.12);bx(.09,.62,l,w/2,.31,-.12);bx(w,.62,.09,0,.31,-l/2-.12);bx(w,.07,l*.62,0,.62,-l*.19-.12);
  }
}
function buildScene(){
  scene=new T.Scene();scene.background=new T.Color(O.bg);scene.fog=new T.Fog(O.bg,38,95);
  cam=new T.PerspectiveCamera(34,1,.1,220);geo=new T.PlaneGeometry(1,CH);
  scene.add(new T.HemisphereLight("#fff3e2",O.floor[0],1.5));
  var sun=new T.DirectionalLight("#fff1da",2.1);sun.position.set(-3.5,15,5);sun.castShadow=true;sun.shadow.mapSize.setScalar(G3GPU.shadow(1536));
  var c=sun.shadow.camera;c.left=-10;c.right=10;c.top=9;c.bottom=-9;c.near=2;c.far=34;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun);
  var fl=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({map:rugTex(),roughness:1}));fl.rotation.x=-Math.PI/2;fl.position.y=-3.2;fl.receiveShadow=true;scene.add(fl);
  propG=new T.Group();scene.add(propG);buildChips();
  /* 차례인 자리: 은은하게 밝은 원(번쩍이지 않음) */
  var gc=cvs(128,128),x=gc.getContext("2d"),g=x.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,"rgba(255,206,110,.85)");g.addColorStop(1,"rgba(255,206,110,0)");x.fillStyle=g;x.fillRect(0,0,128,128);
  glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:toTex(gc),transparent:true,opacity:.5,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=.012;glow.visible=false;scene.add(glow);
  /* 딜러 버튼 */
  var bc=cvs(128,128),y=bc.getContext("2d");y.fillStyle="#fffaf0";y.fillRect(0,0,128,128);y.strokeStyle="#c9a24e";y.lineWidth=8;y.beginPath();y.arc(64,64,54,0,7);y.stroke();y.fillStyle="#2a1c10";y.font="900 64px 'Arial Black',sans-serif";y.textAlign="center";y.textBaseline="middle";y.fillText("D",64,68);
  var tm=new T.MeshStandardMaterial({map:toTex(bc),roughness:.5}),sm=new T.MeshStandardMaterial({color:"#efe6d2",roughness:.5});
  btn=new T.Mesh(new T.CylinderGeometry(.36,.36,.1,30),[sm,tm,tm]);btn.position.y=.06;btn.rotation.y=Math.PI/2;btn.castShadow=true;btn.visible=false;scene.add(btn);
}
function setRings(l){
  var k=JSON.stringify(l);if(setRings.k===k)return;setRings.k=k;rings.forEach(function(r){scene.remove(r);r.geometry.dispose();r.material.dispose();});
  rings=l.map(function(r){var m=new T.Mesh(new T.RingGeometry(r.r-.05,r.r,56),new T.MeshBasicMaterial({color:"#f3e3b8",transparent:true,opacity:r.on?.85:.4,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(r.x,.008,r.z);scene.add(m);return m;});
}
/* ── 카메라: 탁자가 위 띠와 아래 단추 사이에 다 들어오게 ── */
function fit(){
  cam.clearViewOffset();cam.aspect=W/H;
  var el=(G.P?68:56)*Math.PI/180,top=1-2*pad.top/H,bot=-1+2*pad.bot/H,v=new T.Vector3(),mx,mn,mw,x=G.RX+.75,z=G.RZ+.75,pts=[[-x,0,0],[x,0,0],[0,0,-z],[0,0,z],[-x*.75,0,-z*(O.shape==="half"?1:.66)],[x*.75,0,-z*(O.shape==="half"?1:.66)]];
  function test(d){cam.position.set(0,Math.sin(el)*d,Math.cos(el)*d);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);mx=-9;mn=9;mw=0;
    pts.forEach(function(p){v.set(p[0],p[1],p[2]).project(cam);mx=Math.max(mx,v.y);mn=Math.min(mn,v.y);mw=Math.max(mw,Math.abs(v.x));});return mw<=1&&mx-mn<=(top-bot)*.985;}
  var lo=6,hi=130,d,i;for(i=0;i<26;i++){d=(lo+hi)/2;if(test(d))hi=d;else lo=d;}test(hi);
  cam.setViewOffset(W,H,0,Math.round(((top+bot)/2-(mx+mn)/2)/2*H),W,H);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);dirty=true;
}
function layout(){
  var r=cv.getBoundingClientRect(),o=G.P,f=!tableG;W=Math.max(1,r.width);H=Math.max(1,r.height);dims();
  ren.setPixelRatio(G3GPU.ratio(W,H));ren.setSize(W,H,false);if(f||o!==G.P){buildTable();V.snapNext=true;}
  fit();if(V.onLayout)V.onLayout();
}
function frame(now){
  requestAnimationFrame(frame);if(document.hidden)return;
  var done=[],i,a;
  for(i=0;i<anims.length;i++){a=anims[i];if(now<a.t0)continue;var u=Math.min(1,(now-a.t0)/a.ms);a.step(u);if(u>=1)done.push(a);}
  if(done.length){anims=anims.filter(function(x){return done.indexOf(x)<0;});done.forEach(function(x){if(x.end)x.end();});}
  if(anims.length||done.length)dirty=true;
  if(glow.visible&&now-lastA>(G3GPU.soft?120:40)){lastA=now;glow.material.opacity=.5+.14*Math.cos(now/800);dirty=true;}
  if(dirty&&G3GPU.go(now)){dirty=false;ren.render(scene,cam);V.frames++;}
}
var V={
  frames:0,G:G,deck:{x:0,z:0,s:1},muck:{x:0,z:0},onEvent:null,onLayout:null,snapNext:true,
  init:function(el,o){
    cv=el;O=o;
    return import("three").then(function(m){
      T=m;ren=new T.WebGLRenderer(G3GPU.opts({canvas:cv,antialias:true,powerPreference:"high-performance"}));ren.outputColorSpace=T.SRGBColorSpace;
      ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;G3GPU.tune(ren,T);buildScene();ready=true;layout();window.addEventListener("resize",layout);requestAnimationFrame(frame);
    });
  },
  ready:function(){return ready;},
  busy:function(){return anims.length>0;},
  setPad:function(t,b){if(pad.top===t&&pad.bot===b)return;pad.top=t;pad.bot=b;if(ready)fit();},
  /* p={cards,chips,rings,glow:{x,z,r}|null,btn:{x,z}|null,deck:{x,z,s},muck,back,sink(k)} . first=움직임 없이 바로 */
  set:function(p,first){
    if(!ready) return;first=!!first||V.snapNext||document.hidden;V.snapNext=false;
    if(first){anims.forEach(function(a){if(!a.own){a.step(1);if(a.end)a.end();}});anims=[];}
    V.deck=p.deck;V.muck=p.muck||p.deck;sinkFn=p.sink||null;setDeck(p.back||null);setRings(p.rings||[]);setCards(p.cards,first);setChips(p.chips||[],first);
    if(p.glow){glow.visible=true;glow.position.x=p.glow.x;glow.position.z=p.glow.z;glow.scale.set(p.glow.w||4,p.glow.h||3.4,1);}else glow.visible=false;
    if(p.btn){var fx=btn.position.x,fz=btn.position.z,was=btn.visible&&!first;btn.visible=true;if(fx!==p.btn.x||fz!==p.btn.z){if(was)anim(500,function(u){var k=ease(u);btn.position.x=fx+(p.btn.x-fx)*k;btn.position.z=fz+(p.btn.z-fz)*k;});else{btn.position.x=p.btn.x;btn.position.z=p.btn.z;}}}else btn.visible=false;
    dirty=true;
  },
  at:function(x,z,y){var v=new T.Vector3(x,y||0,z).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*H];},
  size:function(){return [W,H];},
  dbg:function(){var n=0;for(var k in cards)n++;return {cards:n,kids:scene.children.length,fly:flyers.length,anims:anims.length,info:ren.info.memory,calls:ren.info.render.calls};}
};
window.TV=V;
})();
