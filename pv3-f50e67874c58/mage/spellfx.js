/* 견습 마법사의 할로윈 밤 · 덧그리기(view.js 의 MV.scene()·MV.onDraw 자리를 씀). window.MFX
   - 마법 효과: 떨어질 자리 표시(별똥별 등), 줄기(별빛 줄기), 터짐·퍼짐 고리, 핑 표시
   - 적 공격: 거미줄·저주 구슬·뼈 화살·호박 폭탄(떨어질 자리 표시), 휘두르기 표시
   - 맵: 물체(호박·묘비·나무…), 들어갈 수 있는 건물(둥근 벽+문, 안의 숨은 물건), 맵 가장자리 울타리
     view.js 가 직접 그리게 되면(MV.drawsProps / MV.drawsPlaces / MV.drawsEdge 를 true 로) 여기서는 그리지 않습니다.
   번쩍이지 않게: 모든 효과는 옅은 색(불투명도 0.5 아래)으로 부드럽게 커지고 사라집니다. 그리기 횟수를 늘리지 않게 종류마다 InstancedMesh 하나. */
(function(){
"use strict";
var V=window.MV,K=window.SV,T=null,S=null,ok=false;
var M={},tm,tq,tv,te,tc,one,rings=[],lines=[],pingEl=null,pingL=[];
function inst(geo,mat,n){var m=new T.InstancedMesh(geo,mat,n);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.count=0;m.frustumCulled=false;S.scene.add(m);return m;}
function std(c){return new T.MeshStandardMaterial({color:c||0xffffff,roughness:.85});}
function glow(){return new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false,blending:T.AdditiveBlending});}
function init(){
  if(ok)return true;if(!V.ready||!V.ready()||!V.scene)return false;
  S=V.scene();T=S.T;tm=new T.Matrix4();tq=new T.Quaternion();tv=new T.Vector3();te=new T.Euler();tc=new T.Color();one=new T.Vector3();
  /* 맵 물체: 모양 4가지(둥근 기둥·원뿔·공·상자)에 색을 입혀 맞춤 */
  M.cyl=inst(new T.CylinderGeometry(1,1,1,12),std(),260);M.cone=inst(new T.ConeGeometry(1,1,10),std(),200);
  M.sph=inst(new T.SphereGeometry(1,14,10),std(),200);M.box=inst(new T.BoxGeometry(1,1,1),std(),420);
  [M.cyl,M.cone,M.sph,M.box].forEach(function(m){m.castShadow=false;m.receiveShadow=true;});
  /* 바닥 고리(표시·퍼짐), 적 탄, 숨은 물건 */
  M.ring=inst(new T.RingGeometry(.82,1,40).rotateX(-Math.PI/2),glow(),120);
  M.fill=inst(new T.CircleGeometry(1,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.16,depthWrite:false}),80);
  M.eb=inst(new T.SphereGeometry(.18,10,8),new T.MeshBasicMaterial({color:0xffffff}),160);
  M.loot=inst(new T.OctahedronGeometry(.42,0),new T.MeshStandardMaterial({color:0xffffff,emissive:0x332200,roughness:.4}),40);
  var lg=new T.BufferGeometry();lg.setAttribute("position",new T.BufferAttribute(new Float32Array(64*2*3),3));lg.setAttribute("color",new T.BufferAttribute(new Float32Array(64*2*3),3));
  M.line=new T.LineSegments(lg,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending}));M.line.frustumCulled=false;S.scene.add(M.line);
  pingEl=document.createElement("div");pingEl.id="fxl";document.body.appendChild(pingEl);
  ok=true;return true;
}
function put(m,i,x,h,y,sx,sy,sz,ry,col){tv.set(x,h,-y);te.set(0,ry||0,0);tq.setFromEuler(te);one.set(sx,sy,sz);tm.compose(tv,tq,one);m.setMatrixAt(i,tm);if(col!=null){tc.set(col);m.setColorAt(i,tc);}}
/* 물체 모양 표: [모양, 높이 위치, 가로, 세로, 색] 여러 조각 */
var SHP={
  pumpkin:[["sph",.45,1,.75,"#e8822e"],["cyl",.95,.08,.25,"#4a7a2a"]],
  hay:[["cyl",.45,1,.9,"#d8b860"]],
  lantern:[["cyl",.8,.12,1.6,"#4a3a2a"],["sph",1.75,.32,.3,"#ffb44a"]],
  scarecrowpost:[["cyl",1,.1,2,"#7a5a3a"],["box",1.5,1.2,.12,"#7a5a3a"]],
  tree:[["cyl",.9,.25,1.8,"#5a3d2a"],["cone",2.4,1.3,2.2,"#2f5a3a"]],
  mushroom:[["cyl",.4,.18,.8,"#efe4d4"],["sph",.9,.7,.4,"#c0405a"]],
  cauldron:[["sph",.45,.75,.55,"#2a2a32"],["cyl",.85,.55,.06,"#6fe08a"]],
  stump:[["cyl",.3,.7,.6,"#6a4a30"]],
  tomb:[["box",.55,.9,1.1,"#8a8fa0"]],
  deadtree:[["cyl",1.1,.18,2.2,"#4a3a34"],["box",1.9,1,.1,"#4a3a34"]],
  statue:[["cyl",.3,.6,.6,"#9aa0b0"],["sph",1.15,.45,.6,"#b0b4c4"]],
  crypt:[["box",.8,2,1.6,"#6a6f80"],["cone",1.9,1.5,.7,"#4a4f60"]],
  pillar:[["cyl",1.1,.45,2.2,"#c8c0b0"]],
  well:[["cyl",.4,.95,.8,"#8a8478"],["cyl",.82,.78,.05,"#2a3a5a"]],
  bookpile:[["box",.25,1,.5,"#8a3a3a"],["box",.65,.85,.4,"#3a5a8a"]],
  lanterntower:[["cyl",1.6,.8,3.2,"#5a4030"],["sph",3.7,1.6,1.3,"#f08a2e"]],
  bigcauldron:[["sph",1.2,2,1.4,"#24242c"],["cyl",2.2,1.6,.1,"#8f6ad8"]],
  belltower:[["box",2.4,2.6,4.8,"#6a6f80"],["cone",5.4,2.1,1.6,"#3a3f50"]],
  clocktower:[["box",2.6,2.4,5.2,"#8a7a6a"],["cone",5.8,2,1.8,"#4a3a5a"],["cyl",4,.8,.1,"#f0e6c8"]]
};
var WALLC={hut:"#8a6a44",barn:"#a0522d",hollow:"#5a3d2a",witchhut:"#5a4a6a",crypthouse:"#7a7f90",chapel:"#9a9488",classroom:"#a8907a",greenhouse:"#7fb0a0"};
var LOOTC={chest:"#ffcf5a",page:"#f0e6c8",relic:"#b48cff",pile:"#ff8fb8"};
var EBC={web:"#e8e8f0",hex:"#b07ae8",bone:"#e8dcc0",bomb:"#f08a2e"};
var cnt;
function bump(m,x,h,y,sx,sy,sz,ry,col){var i=cnt[m]||0;if(i>=M[m].instanceMatrix.count)return;cnt[m]=i+1;put(M[m],i,x,h,y,sx,sy,sz,ry,col);}
function draw(st,now,dt){
  if(!init()||!st)return;
  cnt={};var t=now/1000,my=st.H&&st.H[me]||st.H&&st.H[0];
  /* 맵 물체 */
  if(!V.drawsProps)(st.P||[]).forEach(function(p){var sh=SHP[p.k];if(!sh)return;var s=p.s||1;
    sh.forEach(function(q){var w=q[2]*s*(p.k==="tomb"||p.k==="crypt"||p.k==="bookpile"?1:1),hh=q[3]*s;
      if(q[0]==="cone")bump("cone",p.x,q[1]*s,p.y,w,hh,w,p.a,q[4]);
      else if(q[0]==="sph")bump("sph",p.x,q[1]*s,p.y,w*.5*2,hh,w*.5*2,p.a,q[4]);
      else if(q[0]==="cyl")bump("cyl",p.x,q[1]*s,p.y,w,hh,w,p.a,q[4]);
      else bump("box",p.x,q[1]*s,p.y,w,hh,(p.k==="tomb"?.28:p.k==="scarecrowpost"||p.k==="deadtree"?.12:w*.8),p.a,q[4]);});});
  /* 건물: 둥근 벽(문 자리 비움) + 지붕(안에 있으면 숨김) + 숨은 물건 */
  if(!V.drawsPlaces)(st.PL||[]).forEach(function(p){
    if(!my||Math.abs(p.x-my.x)>26||Math.abs(p.y-my.y)>22)return;
    var col=WALLC[p.k]||"#888",n=16,inside=Math.hypot(my.x-p.x,my.y-p.y)<p.r;
    for(var i=0;i<n;i++){var a=i/n*Math.PI*2,da=Math.atan2(Math.sin(a-p.door),Math.cos(a-p.door));if(Math.abs(da)<.6)continue;
      bump("box",p.x+Math.cos(a)*p.r,inside?.45:1.1,p.y+Math.sin(a)*p.r,1.05,inside?.9:2.2,.3,a+Math.PI/2,col);}
    if(!inside)bump("cone",p.x,2.9,p.y,p.r*1.25,1.6,p.r*1.25,p.door,p.k==="greenhouse"?"#a8d8d0":"#4a3a4a");
    if(!p.got)bump("loot",p.x,.7+Math.sin(t*2+p.id)*.12,p.y,1,1,1,t*1.2,LOOTC[p.it]||"#fff");
  });
  /* 맵 가장자리 울타리 */
  if(!V.drawsEdge&&my&&K.MAPHALF){var H=K.MAPHALF,ec=["#5a3a2a","#2f4a34","#4a4f60","#6a5a4a"][st.map||0];
    for(var k=-12;k<=12;k++){var u=Math.round(my.x/3)*3+k*3,v=Math.round(my.y/3)*3+k*3;
      if(Math.abs(my.y-H)<24&&Math.abs(u)<=H)bump("box",u,.6,H+.3,2.8,1.2,.25,0,ec);
      if(Math.abs(my.y+H)<24&&Math.abs(u)<=H)bump("box",u,.6,-H-.3,2.8,1.2,.25,0,ec);
      if(Math.abs(my.x-H)<26&&Math.abs(v)<=H)bump("box",H+.3,.6,v,.25,1.2,2.8,0,ec);
      if(Math.abs(my.x+H)<26&&Math.abs(v)<=H)bump("box",-H-.3,.6,v,.25,1.2,2.8,0,ec);}}
  /* 둘레 장판 마법(불 망토·가시 털·꽃밭…): 은은한 원 + 천천히 숨쉬는 테두리 */
  if(st.H&&K.auras)K.auras({H:st.H}).forEach(function(a){var c=K.spellColor(a.sp),r=a.r*(1+.04*Math.sin(t*2.2+a.s));
    bump("fill",a.x,.05,a.y,a.r,1,a.r,0,c);bump("ring",a.x,.065,a.y,r,1,r,t*.6,c);});
  /* 떨어질 자리(내 마법): 안쪽이 차오름 */
  (st.W||[]).forEach(function(w){var f=1-Math.max(0,w.t)/(w.max||1),c=K.spellColor(w.sp);bump("ring",w.x,.07,w.y,w.r,1,w.r,0,c);bump("fill",w.x,.06,w.y,w.r*f,1,w.r*f,0,c);});
  /* 적 탄 · 폭탄 떨어질 자리 */
  (st.EB||[]).forEach(function(q){
    if(q.k==="bomb"){var f=1-Math.max(0,q.life);bump("ring",q.tx,.07,q.ty,q.r||1.4,1,q.r||1.4,0,"#ff7a4a");bump("fill",q.tx,.06,q.ty,(q.r||1.4)*f,1,(q.r||1.4)*f,0,"#ff7a4a");bump("eb",q.x,.5+Math.sin(f*Math.PI)*2.2,q.y,2,2,2,0,EBC.bomb);}
    else bump("eb",q.x,.6,q.y,q.k==="bone"?.9:1.2,q.k==="bone"?.9:1.2,q.k==="bone"?2.2:1.2,Math.atan2(q.vx||0,-(q.vy||0)),EBC[q.k]||"#fff");});
  /* 퍼지는 고리 */
  rings=rings.filter(function(g){g.t+=dt;return g.t<g.d;});
  rings.forEach(function(g){var f=g.t/g.d,r=g.grow?g.r*(.4+.6*f):g.r;tc.set(g.c).multiplyScalar(1-f);bump("ring",g.x,.08,g.y,r,1,r,0,null);M.ring.setColorAt(cnt.ring-1,tc);});
  ["cyl","cone","sph","box","ring","fill","eb","loot"].forEach(function(k){M[k].count=cnt[k]||0;M[k].instanceMatrix.needsUpdate=true;if(M[k].instanceColor)M[k].instanceColor.needsUpdate=true;});
  /* 줄기 */
  lines=lines.filter(function(l){l.t+=dt;return l.t<.32;});
  var pos=M.line.geometry.attributes.position.array,cl=M.line.geometry.attributes.color.array,n2=0;
  lines.forEach(function(l){var f=1-l.t/.32;tc.set(l.c).multiplyScalar(f);for(var i=0;i+1<l.pts.length&&n2<64;i++,n2++){var a=l.pts[i],b=l.pts[i+1];pos.set([a[0],.7,-a[1],b[0],.7,-b[1]],n2*6);cl.set([tc.r,tc.g,tc.b,tc.r,tc.g,tc.b],n2*6);}});
  M.line.geometry.setDrawRange(0,n2*2);M.line.geometry.attributes.position.needsUpdate=true;M.line.geometry.attributes.color.needsUpdate=true;
  /* 핑: 땅 고리 + 머리 위 그림(DOM) */
  pingL=pingL.filter(function(p){return now-p.at<6000;});
  if(pingEl.childElementCount!==pingL.length)pingEl.innerHTML=pingL.map(function(p){return '<span class="pg">'+p.e+'</span>';}).join("");
  pingL.forEach(function(p,i){var s=V.screen(p.x,p.y,1.6),d=pingEl.children[i];if(!s||!d)return;d.style.left=s.x+"px";d.style.top=s.y+"px";d.style.opacity=Math.min(1,(6000-(now-p.at))/1200);
    if(((now-p.at)/1000|0)!==p.lr){p.lr=(now-p.at)/1000|0;rings.push({x:p.x,y:p.y,r:1.6,c:p.c,t:0,d:1,grow:1});}});
}
var me=0,PE={here:"🐾",nogo:"😾",help:"😿",danger:"⚠️",item:"🍬",gather:"🎩"};
var prevDraw=V.onDraw;
V.onDraw=function(st,now,dt){if(prevDraw)prevDraw(st,now,dt);try{draw(st,now,dt);}catch(e){if(!draw.err){draw.err=1;console.warn("spellfx",e);}}};
window.MFX={
  reset:function(){rings=[];lines=[];pingL=[];if(pingEl)pingEl.innerHTML="";},
  draw:function(st,mi){me=mi|0;},
  ping:function(k,x,y,c){pingL.push({e:PE[k]||"❗",x:x,y:y,c:c||"#ffffff",at:performance.now(),lr:-1});if(pingL.length>6)pingL.shift();},
  ev:function(e){
    if(!ok)return;
    switch(e.k){
      case "line":lines.push({pts:e.pts,c:K.spellColor(e.sp),t:0});if(lines.length>20)lines.shift();break;
      case "pulse":rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.55,grow:1});break;
      case "impact":rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.45,grow:1});break;
      case "pop":rings.push({x:e.x,y:e.y,r:e.r,c:K.spellColor(e.sp),t:0,d:.35,grow:1});break;
      case "bomb":rings.push({x:e.x,y:e.y,r:e.r,c:"#ff8a4a",t:0,d:.45,grow:1});break;
      case "swing":rings.push({x:e.x,y:e.y,r:e.r,c:"#e8c060",t:0,d:.35,grow:1});break;
      case "warn":if(e.r)rings.push({x:e.x,y:e.y,r:e.r,c:"#ff6a6a",t:0,d:e.t||.7});else rings.push({x:e.x,y:e.y,r:1.2,c:"#ff6a6a",t:0,d:.6});break;
      case "blink":rings.push({x:e.x,y:e.y,r:.9,c:"#c8c0ff",t:0,d:.5,grow:1});break;
      case "loot":rings.push({x:e.x,y:e.y,r:1.8,c:"#ffd27a",t:0,d:.8,grow:1});break;
    }
    if(rings.length>60)rings.splice(0,rings.length-60);
  }
};
})();
